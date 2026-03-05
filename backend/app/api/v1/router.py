from fastapi import APIRouter

from app.api.v1.endpoints.analytics import router as analytics_router
from app.api.v1.endpoints.auth import router as auth_router
from app.api.v1.endpoints.pdf import router as pdf_router
from app.api.v1.endpoints.questions import router as questions_router
from app.api.v1.endpoints.tests import router as tests_router

api_router = APIRouter()
api_router.include_router(auth_router)
api_router.include_router(questions_router)
api_router.include_router(tests_router)
api_router.include_router(analytics_router)
api_router.include_router(pdf_router)


@api_router.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}
