from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.models import User
from app.db.session import get_db
from app.schemas.test import (
    SessionStartResponse,
    StartTestRequest,
    SubmitAnswerRequest,
    TestProgressResponse,
    TestReviewResponse,
)
from app.services.adaptive_engine import (
    get_session_for_user,
    get_test_review,
    start_test_session,
    submit_answer,
)

router = APIRouter(prefix="/tests", tags=["tests"])


@router.post("/start", response_model=SessionStartResponse)
async def start_test(
    payload: StartTestRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> SessionStartResponse:
    session, question = await start_test_session(db, user, payload.subject_name, payload.topic_name)
    return SessionStartResponse(
        session_id=session.id,
        total_questions=session.total_questions,
        current_question=question,
    )


@router.post("/{session_id}/answer", response_model=TestProgressResponse)
async def answer_question(
    session_id: int,
    payload: SubmitAnswerRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> TestProgressResponse:
    session = await get_session_for_user(db, session_id, user.id)
    status_value, next_question, score, current_index = await submit_answer(
        db, session, payload.selected_option_index
    )
    if status_value == "completed":
        return TestProgressResponse(
            session_id=session.id,
            status="completed",
            current_index=current_index,
            score=score,
            message="Test completed",
        )

    return TestProgressResponse(
        session_id=session.id,
        status="active",
        current_index=current_index,
        next_question=next_question,
    )


@router.get("/{session_id}/review", response_model=TestReviewResponse)
async def test_review(
    session_id: int,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> TestReviewResponse:
    return await get_test_review(db, session_id, user.id)
