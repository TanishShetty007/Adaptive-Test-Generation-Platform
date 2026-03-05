from pydantic import BaseModel

from app.schemas.question import QuestionOut


class StartTestRequest(BaseModel):
    subject_name: str
    topic_name: str | None = None


class SessionStartResponse(BaseModel):
    session_id: int
    total_questions: int
    current_question: QuestionOut


class SubmitAnswerRequest(BaseModel):
    selected_option_index: int


class TestProgressResponse(BaseModel):
    session_id: int
    status: str
    current_index: int
    next_question: QuestionOut | None = None
    score: float | None = None
    message: str | None = None


class AttemptReviewItem(BaseModel):
    order_index: int
    question_text: str
    options: list[str]
    selected_option_index: int | None
    correct_option_index: int
    is_correct: bool | None
    subject_name: str
    topic_name: str


class TestReviewResponse(BaseModel):
    session_id: int
    total_questions: int
    score: float
    attempts: list[AttemptReviewItem]
