from io import BytesIO

import pdfkit
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import Question, TestSession, TestSessionQuestion


def _build_html(session: TestSession, wrong_questions: list[Question]) -> str:
    blocks = "".join(
        [
            f"<li><strong>{q.topic_name}</strong>: {q.question_text}<br/><em>Key note:</em> Revise the core concept and solve 5 similar problems.</li>"
            for q in wrong_questions
        ]
    )

    return f"""
    <html>
      <head>
        <style>
          body {{ font-family: Arial, sans-serif; padding: 24px; }}
          h1 {{ color: #0f172a; }}
          .pill {{ display:inline-block; background:#e2e8f0; padding:6px 10px; border-radius:999px; margin-right:8px; }}
          li {{ margin-bottom: 12px; }}
        </style>
      </head>
      <body>
        <h1>Post-Test Study Guide</h1>
        <p><span class='pill'>Subject: {session.subject_name}</span><span class='pill'>Topic: {session.topic_name or 'Mixed'}</span></p>
        <h2>Questions To Review</h2>
        <ol>{blocks or '<li>No wrong answers. Great job.</li>'}</ol>
        <h2>Action Notes</h2>
        <ul>
          <li>Revisit missed concepts and attempt spaced revision in 24 hours.</li>
          <li>Practice topic-wise mixed drills before the next adaptive test.</li>
        </ul>
      </body>
    </html>
    """


async def generate_study_guide_pdf(db: AsyncSession, user_id: int, session_id: int) -> bytes:
    s_result = await db.execute(
        select(TestSession).where(
            TestSession.id == session_id,
            TestSession.user_id == user_id,
            TestSession.status == "completed",
        )
    )
    session = s_result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Completed session not found")

    wrong_result = await db.execute(
        select(Question)
        .select_from(TestSessionQuestion)
        .join(Question, Question.id == TestSessionQuestion.question_id)
        .where(
            TestSessionQuestion.session_id == session_id,
            TestSessionQuestion.is_correct == False,  # noqa: E712
        )
    )
    wrong_questions = wrong_result.scalars().all()

    html = _build_html(session, wrong_questions)
    options = {"quiet": "", "encoding": "UTF-8"}

    try:
        pdf_bytes = pdfkit.from_string(html, False, options=options)
    except Exception as exc:  # pragma: no cover
        # pdfkit requires wkhtmltopdf installed on host.
        raise HTTPException(status_code=500, detail=f"PDF generation failed: {exc}")

    if not pdf_bytes:
        raise HTTPException(status_code=500, detail="PDF generation returned empty content")

    return BytesIO(pdf_bytes).getvalue()
