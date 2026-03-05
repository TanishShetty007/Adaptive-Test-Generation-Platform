from fastapi import APIRouter, Depends
from fastapi.responses import Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.models import User
from app.db.session import get_db
from app.services.pdf_service import generate_study_guide_pdf

router = APIRouter(prefix="/pdf", tags=["pdf"])


@router.get("/study-guide/{session_id}")
async def study_guide(
    session_id: int,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Response:
    pdf_bytes = await generate_study_guide_pdf(db, user.id, session_id)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=study_guide_{session_id}.pdf"},
    )
