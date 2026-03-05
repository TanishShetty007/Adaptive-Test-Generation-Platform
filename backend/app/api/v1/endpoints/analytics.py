from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.models import User
from app.db.session import get_db
from app.schemas.analytics import AnalyticsResponse
from app.services.analytics_service import get_analytics, refresh_metrics_for_user

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/me", response_model=AnalyticsResponse)
async def analytics_me(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> AnalyticsResponse:
    await refresh_metrics_for_user(db, user.id)
    return await get_analytics(db, user.id)
