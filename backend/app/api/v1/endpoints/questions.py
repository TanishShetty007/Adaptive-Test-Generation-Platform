from fastapi import APIRouter, Depends, Query
from sqlalchemy import distinct, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.models import Question, User
from app.db.session import get_db
from app.schemas.question import QuestionOut

router = APIRouter(prefix="/questions", tags=["questions"])


@router.get("/subjects", response_model=list[str])
async def list_subjects(
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[str]:
    result = await db.execute(select(distinct(Question.subject_name)).order_by(Question.subject_name))
    return list(result.scalars().all())


@router.get("/topics", response_model=list[str])
async def list_topics(
    subject_name: str = Query(...),
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[str]:
    result = await db.execute(
        select(distinct(Question.topic_name))
        .where(Question.subject_name == subject_name)
        .order_by(Question.topic_name)
    )
    return list(result.scalars().all())


@router.get("/sample", response_model=list[QuestionOut])
async def sample_questions(
    subject_name: str | None = None,
    limit: int = 5,
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[QuestionOut]:
    stmt = select(Question)
    if subject_name:
        stmt = stmt.where(Question.subject_name == subject_name)
    result = await db.execute(stmt.limit(limit))
    rows = result.scalars().all()
    return [
        QuestionOut(
            id=r.id,
            subject_name=r.subject_name,
            topic_name=r.topic_name,
            question_text=r.question_text,
            options=[r.option1, r.option2, r.option3, r.option4],
        )
        for r in rows
    ]
