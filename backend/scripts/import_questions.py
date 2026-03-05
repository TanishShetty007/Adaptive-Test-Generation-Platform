import asyncio
import csv
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.append(str(ROOT))

from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import Question
from app.db.session import SessionLocal

CSV_PATH = ROOT.parent / "data" / "questions.csv"


def _read(row: dict[str, str], *keys: str, default: str = "") -> str:
    for key in keys:
        if key in row and row[key] is not None:
            return str(row[key]).strip()
    return default


def _normalize_option_index(value: str) -> int:
    value = value.strip()
    if value.isdigit():
        idx = int(value)
        if idx in (1, 2, 3, 4):
            return idx - 1
        return max(0, min(3, idx))
    mapping = {"a": 0, "b": 1, "c": 2, "d": 3}
    return mapping.get(value.lower(), 0)


async def import_csv(session: AsyncSession) -> int:
    if not CSV_PATH.exists():
        raise FileNotFoundError(f"CSV not found: {CSV_PATH}")

    inserted = 0
    with CSV_PATH.open("r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            question = Question(
                subject_name=_read(row, "subject_name", "Subject", default="General"),
                topic_name=_read(row, "topic_name", "Topic", default="General"),
                question_text=_read(row, "question_text", "Question"),
                option1=_read(row, "option1", "Option1"),
                option2=_read(row, "option2", "Option2"),
                option3=_read(row, "option3", "Option3"),
                option4=_read(row, "option4", "Option4"),
                correct_option_index=_normalize_option_index(
                    _read(row, "correct_option_index", "CorrectOption", default="1")
                ),
            )
            session.add(question)
            inserted += 1

    await session.commit()
    return inserted


async def main() -> None:
    async with SessionLocal() as session:
        count = await import_csv(session)
        print(f"Imported {count} questions")


if __name__ == "__main__":
    asyncio.run(main())
