from collections import defaultdict

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import PerformanceMetric, TestResult
from app.schemas.analytics import AnalyticsResponse, MetricOut


def _categorize(avg: float) -> str:
    if avg < 60:
        return "weak"
    if avg > 85:
        return "strong"
    return "neutral"


async def refresh_metrics_for_user(db: AsyncSession, user_id: int) -> None:
    result = await db.execute(
        select(TestResult)
        .where(TestResult.user_id == user_id)
        .order_by(TestResult.timestamp.desc())
    )
    all_results = result.scalars().all()

    by_subject: dict[str, list[float]] = defaultdict(list)
    by_topic: dict[tuple[str, str], list[float]] = defaultdict(list)

    for row in all_results:
        if len(by_subject[row.subject_name]) < 3:
            by_subject[row.subject_name].append(row.score)
        if row.topic_name:
            key = (row.subject_name, row.topic_name)
            if len(by_topic[key]) < 3:
                by_topic[key].append(row.score)

    await db.execute(delete(PerformanceMetric).where(PerformanceMetric.user_id == user_id))

    metrics: list[PerformanceMetric] = []
    for subject, scores in by_subject.items():
        avg = round(sum(scores) / len(scores), 2)
        metrics.append(
            PerformanceMetric(
                user_id=user_id,
                subject_name=subject,
                topic_name=None,
                average_score=avg,
                categorization=_categorize(avg),
            )
        )

    for (subject, topic), scores in by_topic.items():
        avg = round(sum(scores) / len(scores), 2)
        metrics.append(
            PerformanceMetric(
                user_id=user_id,
                subject_name=subject,
                topic_name=topic,
                average_score=avg,
                categorization=_categorize(avg),
            )
        )

    db.add_all(metrics)
    await db.commit()


async def get_analytics(db: AsyncSession, user_id: int) -> AnalyticsResponse:
    result = await db.execute(select(PerformanceMetric).where(PerformanceMetric.user_id == user_id))
    rows = result.scalars().all()

    subject_overview = [
        MetricOut(
            subject_name=row.subject_name,
            topic_name=row.topic_name,
            average_score=row.average_score,
            categorization=row.categorization,
        )
        for row in rows
        if row.topic_name is None
    ]

    topic_overview = [
        MetricOut(
            subject_name=row.subject_name,
            topic_name=row.topic_name,
            average_score=row.average_score,
            categorization=row.categorization,
        )
        for row in rows
        if row.topic_name is not None
    ]

    weak_areas = [m for m in topic_overview + subject_overview if m.categorization == "weak"]
    strong_areas = [m for m in topic_overview + subject_overview if m.categorization == "strong"]

    return AnalyticsResponse(
        subject_overview=subject_overview,
        topic_overview=topic_overview,
        weak_areas=weak_areas,
        strong_areas=strong_areas,
    )
