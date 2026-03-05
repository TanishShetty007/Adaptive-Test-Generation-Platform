from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import Question, TestResult, TestSession, TestSessionQuestion, User
from app.schemas.question import QuestionOut
from app.schemas.test import AttemptReviewItem, TestReviewResponse

TOTAL_QUESTIONS = 10


def _question_to_out(question: Question) -> QuestionOut:
    return QuestionOut(
        id=question.id,
        subject_name=question.subject_name,
        topic_name=question.topic_name,
        question_text=question.question_text,
        options=[question.option1, question.option2, question.option3, question.option4],
    )


async def _pick_question(
    db: AsyncSession,
    subject_name: str,
    excluded_ids: set[int],
    topic_name: str | None = None,
) -> Question | None:
    stmt: Select = select(Question).where(Question.subject_name == subject_name)
    if topic_name:
        stmt = stmt.where(Question.topic_name == topic_name)
    if excluded_ids:
        stmt = stmt.where(~Question.id.in_(excluded_ids))

    stmt = stmt.order_by(func.random()).limit(1)
    result = await db.execute(stmt)
    return result.scalar_one_or_none()


async def start_test_session(
    db: AsyncSession,
    user: User,
    subject_name: str,
    topic_name: str | None,
) -> tuple[TestSession, QuestionOut]:
    first_question = await _pick_question(db, subject_name, set(), topic_name)
    if not first_question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No questions found for the selected subject/topic",
        )

    session = TestSession(
        user_id=user.id,
        subject_name=subject_name,
        topic_name=topic_name,
        current_index=0,
        total_questions=TOTAL_QUESTIONS,
        status="active",
    )
    db.add(session)
    await db.flush()

    db.add(
        TestSessionQuestion(
            session_id=session.id,
            question_id=first_question.id,
            order_index=0,
        )
    )
    await db.commit()
    await db.refresh(session)

    return session, _question_to_out(first_question)


async def _asked_question_ids(db: AsyncSession, session_id: int) -> set[int]:
    result = await db.execute(
        select(TestSessionQuestion.question_id).where(TestSessionQuestion.session_id == session_id)
    )
    return set(result.scalars().all())


async def _current_session_question(db: AsyncSession, session: TestSession) -> TestSessionQuestion:
    result = await db.execute(
        select(TestSessionQuestion).where(
            TestSessionQuestion.session_id == session.id,
            TestSessionQuestion.order_index == session.current_index,
        )
    )
    current = result.scalar_one_or_none()
    if not current:
        raise HTTPException(status_code=400, detail="Session state is invalid")
    return current


async def _find_priority_topic(db: AsyncSession, session: TestSession) -> str | None:
    if session.topic_name:
        return session.topic_name

    stmt = (
        select(Question.topic_name, func.count())
        .select_from(TestSessionQuestion)
        .join(Question, Question.id == TestSessionQuestion.question_id)
        .where(
            TestSessionQuestion.session_id == session.id,
            TestSessionQuestion.is_correct == False,  # noqa: E712
        )
        .group_by(Question.topic_name)
        .order_by(func.count().desc())
        .limit(1)
    )
    result = await db.execute(stmt)
    row = result.first()
    return row[0] if row else None


async def submit_answer(
    db: AsyncSession,
    session: TestSession,
    selected_option_index: int,
) -> tuple[str, QuestionOut | None, float | None, int]:
    if session.status != "active":
        raise HTTPException(status_code=400, detail="Session is not active")

    current = await _current_session_question(db, session)
    q_result = await db.execute(select(Question).where(Question.id == current.question_id))
    question = q_result.scalar_one_or_none()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    current.selected_option = selected_option_index
    current.is_correct = selected_option_index == question.correct_option_index

    is_last = session.current_index >= (session.total_questions - 1)
    if is_last:
        session.status = "completed"
        session.completed_at = datetime.now(timezone.utc)

        score_row = await db.execute(
            select(func.count())
            .select_from(TestSessionQuestion)
            .where(
                TestSessionQuestion.session_id == session.id,
                TestSessionQuestion.is_correct == True,  # noqa: E712
            )
        )
        correct_count = int(score_row.scalar_one() or 0)
        score = round((correct_count / session.total_questions) * 100, 2)

        db.add(
            TestResult(
                user_id=session.user_id,
                subject_name=session.subject_name,
                topic_name=session.topic_name,
                score=score,
            )
        )
        await db.commit()

        from app.services.analytics_service import refresh_metrics_for_user

        await refresh_metrics_for_user(db, session.user_id)
        return "completed", None, score, session.current_index

    asked_ids = await _asked_question_ids(db, session.id)
    preferred_topic = await _find_priority_topic(db, session)

    next_question = await _pick_question(
        db=db,
        subject_name=session.subject_name,
        topic_name=preferred_topic,
        excluded_ids=asked_ids,
    )

    if not next_question:
        next_question = await _pick_question(
            db=db,
            subject_name=session.subject_name,
            topic_name=session.topic_name,
            excluded_ids=asked_ids,
        )

    if not next_question:
        raise HTTPException(status_code=400, detail="Not enough unique questions available")

    next_index = session.current_index + 1
    db.add(
        TestSessionQuestion(
            session_id=session.id,
            question_id=next_question.id,
            order_index=next_index,
        )
    )
    session.current_index = next_index
    await db.commit()

    return "active", _question_to_out(next_question), None, next_index


async def get_session_for_user(db: AsyncSession, session_id: int, user_id: int) -> TestSession:
    result = await db.execute(
        select(TestSession).where(TestSession.id == session_id, TestSession.user_id == user_id)
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session


async def get_test_review(db: AsyncSession, session_id: int, user_id: int) -> TestReviewResponse:
    session = await get_session_for_user(db, session_id, user_id)
    if session.status != "completed":
        raise HTTPException(status_code=400, detail="Test is not completed yet")

    rows_result = await db.execute(
        select(TestSessionQuestion, Question)
        .join(Question, Question.id == TestSessionQuestion.question_id)
        .where(TestSessionQuestion.session_id == session_id)
        .order_by(TestSessionQuestion.order_index.asc())
    )

    rows = rows_result.all()
    attempts: list[AttemptReviewItem] = []
    correct_count = 0

    for session_q, question in rows:
        is_correct = session_q.is_correct
        if is_correct:
            correct_count += 1

        attempts.append(
            AttemptReviewItem(
                order_index=session_q.order_index,
                question_text=question.question_text,
                options=[question.option1, question.option2, question.option3, question.option4],
                selected_option_index=session_q.selected_option,
                correct_option_index=question.correct_option_index,
                is_correct=is_correct,
                subject_name=question.subject_name,
                topic_name=question.topic_name,
            )
        )

    score = round((correct_count / session.total_questions) * 100, 2)
    return TestReviewResponse(
        session_id=session.id,
        total_questions=session.total_questions,
        score=score,
        attempts=attempts,
    )
