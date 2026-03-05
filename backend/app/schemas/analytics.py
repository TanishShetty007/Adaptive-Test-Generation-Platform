from pydantic import BaseModel


class MetricOut(BaseModel):
    subject_name: str
    topic_name: str | None = None
    average_score: float
    categorization: str


class AnalyticsResponse(BaseModel):
    subject_overview: list[MetricOut]
    topic_overview: list[MetricOut]
    weak_areas: list[MetricOut]
    strong_areas: list[MetricOut]
