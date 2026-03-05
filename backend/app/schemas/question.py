from pydantic import BaseModel


class QuestionOut(BaseModel):
    id: int
    subject_name: str
    topic_name: str
    question_text: str
    options: list[str]

    class Config:
        from_attributes = True
