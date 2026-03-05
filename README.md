# Adaptive Test System (Full Stack MVP)

## Stack
- Backend: FastAPI (async), SQLAlchemy async, Alembic, SQLite
- Frontend: Next.js 14 (App Router), TypeScript, Tailwind, Framer Motion, Recharts
- PDF: pdfkit (`wkhtmltopdf` required on system)

## Project Layout
- `backend/` FastAPI service and DB
- `frontend/` Next.js app
- `data/questions.csv` source question bank

## Backend Setup
```bash
cd backend
python -m venv .venv
# PowerShell
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
alembic upgrade head
python scripts/import_questions.py
uvicorn app.main:app --reload --port 8000
```

Backend API base URL: `http://localhost:8000/api/v1`

## Frontend Setup
```bash
cd frontend
npm install
# copy env example
copy .env.local.example .env.local
npm run dev
```

Frontend URL: `http://localhost:3000`

## Implemented Features
- JWT auth (`/auth/register`, `/auth/login`)
- Question discovery (`/questions/subjects`, `/questions/topics`)
- Adaptive 10-question session engine
  - Subject or topic-focused test start
  - Dynamic follow-up question prioritization from wrong-topic pattern in-session
- Test scoring + result persistence
- Rule-based metrics (<60 weak, >85 strong using latest 3 attempts)
- Analytics endpoint (`/analytics/me`)
- PDF study guide endpoint (`/pdf/study-guide/{session_id}`)

## Important Notes
- PDF generation needs `wkhtmltopdf` installed and available in PATH.
- `scripts/import_questions.py` currently appends questions; if rerun, it will duplicate rows.
