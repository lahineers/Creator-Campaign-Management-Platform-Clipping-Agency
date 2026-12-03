# Podcast Campaign Platform

A starter MVP for a podcast clipping / distribution agency.

## Included
- React + Vite frontend
- FastAPI backend
- SQLite database by default (easy local setup)
- Campaign listing and campaign creation
- Clipper submission form
- Admin review: approve / reject submissions
- Dashboard metrics and clipper progress indicators
- Demo role switcher (clipper / admin / creator) for development

> This is a development starter, not production-ready authentication or payout infrastructure.
> Do not collect real payment details or promise automatic view verification with this version.

## Requirements
- Node.js 20+
- Python 3.10+

## Run locally

### 1. Backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```
API: http://127.0.0.1:8000  
Swagger docs: http://127.0.0.1:8000/docs

### 2. Frontend
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the URL printed by Vite, usually http://localhost:5173.

The frontend expects the API at `http://127.0.0.1:8000`. Override with:
```bash
VITE_API_URL=http://127.0.0.1:8000 npm run dev
```

## Main workflow
1. Switch to **Admin** and create a campaign.
2. Switch to **Clipper** and submit a public post URL against that campaign.
3. Switch back to **Admin** and approve or reject the submission.
4. The clipper dashboard updates approved clip count, verified views, and progress.

## Important MVP limitations
- Role switcher is a demo convenience, not secure authentication.
- View counts are entered/verified manually by an admin.
- Payouts are tracked as estimates only; no money movement is implemented.
- SQLite is used locally. For production, use PostgreSQL, migrations, secure auth, audit logs, rate limiting, and a proper payment provider.
- Get creator and clipper permissions in writing before publishing clips.
