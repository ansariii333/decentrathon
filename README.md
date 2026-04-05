# Gold Student Club

Gold Student Club is a hackathon-ready AI career operating system for high-potential students in Kazakhstan. The project combines a dynamic `Next.js + TypeScript` frontend with a `FastAPI` backend, an `Ollama`-ready AI layer, a verification system, a recommendation engine, and a local fallback storage mode for demos.

## What is included

- `frontend/` - dynamic landing + dashboard UI built on Next.js App Router
- `backend/` - FastAPI API with extraction, recommendations, explanations, verification, and CSV export
- `Supabase-ready` persistence if env vars are provided
- `Local demo mode` with seeded opportunities and JSON storage fallback
- `Ollama-ready` extraction and explanation layer with deterministic fallback when Ollama is unavailable

## Product modules

1. Student Profile System
2. Opportunity Engine
3. AI Scraper + Extractor
4. Recommendation System
5. Trust & Verification Layer
6. Student Success Graph
7. Community Module
8. Explanation AI ("Copilot reasonability" layer)

## Architecture

```text
Next.js Frontend
    ->
FastAPI API Layer
    ->
OCR / Text Intake
    ->
Ollama Extraction Layer
    ->
Opportunity Store (Supabase or local JSON cache)
    ->
Recommendation + Explanation Engine
    ->
Personalized feed / trust score / success graph
```

### AI flow

1. User uploads a screenshot or pastes raw text.
2. Backend optionally performs OCR if image dependencies are installed.
3. Extraction layer normalizes text into structured JSON.
4. Opportunity is stored with confidence and verification status.
5. Recommendation engine scores the opportunity against the student's profile.
6. Explanation AI describes why the item was recommended and how the extractor behaved.

### About "training on 100 screenshots"

For this MVP, the correct approach is not full model training. Instead, use a screenshot dataset to improve:

- OCR quality
- prompt quality for Ollama extraction
- confidence heuristics
- validation and anti-fake checks

The `/api/ingest` endpoint is designed for repeated ingestion of screenshot examples, so the team can build a private dataset without exposing source site URLs on the UI.

## Why FastAPI over Django

- Better fit for async APIs and AI pipelines
- Lower boilerplate for hackathon speed
- Easier to connect OCR, Ollama, Supabase, and custom scoring logic
- Cleaner separation between frontend and backend for Vercel deployment

## Storage strategy

- Primary target: `Supabase / PostgreSQL`
- Demo-safe fallback: local JSON cache
- Export fallback for juries and ops teams: CSV files that open directly in Excel

## Local run

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Windows PowerShell:

```powershell
cd C:\Users\diamo\Downloads\decentrathon\frontend
npm.cmd install
npm.cmd run dev
```

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

## Environment variables

### Frontend `.env.local`

```env
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

### Backend `.env`

```env
APP_NAME=Gold Student Club API
ALLOW_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
OLLAMA_URL=http://127.0.0.1:11434/api/generate
OLLAMA_MODEL=llama3.1:8b
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
```

## Deploy

### Frontend

1. Push the repo to GitHub.
2. Go to Vercel and import the repository.
3. Set the Vercel root directory to `frontend`.
4. Add environment variable `NEXT_PUBLIC_API_BASE_URL` with your deployed backend URL.
5. Build command: `npm run build`
6. Output setting: default Next.js output
7. Deploy

For local verification before deploy:

```bash
cd frontend
npm run build
```

### Backend

Recommended: Railway or Render.

1. Create a new service from the repo.
2. Set root directory to `backend`.
3. Start command:

```bash
uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

4. Add environment variables:

```env
APP_NAME=Gold Student Club API
ALLOW_ORIGINS=https://your-vercel-domain.vercel.app
OLLAMA_URL=http://127.0.0.1:11434/api/generate
OLLAMA_MODEL=llama3.1:8b
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
```

5. After deploy, copy the backend public URL and set it in Vercel as `NEXT_PUBLIC_API_BASE_URL`.

Important:

- Vercel should host the `frontend` only.
- FastAPI should be deployed separately on Railway, Render, or a VPS.
- If Ollama is needed in production, the easiest path is a VPS where FastAPI and Ollama run on the same machine.
- If Ollama is not available in production yet, the app still works in local fallback mode.

### Fast deploy path

If you want the fastest hackathon deploy:

1. Deploy `frontend` to Vercel
2. Deploy `backend` to Railway
3. Keep Ollama local for demo day or move it later to a VPS
4. Use Supabase only if you have keys ready; otherwise keep the current local/demo flow

## Hackathon positioning

This project should be presented not as a simple website, but as:

`Gold Student Club = AI system that predicts, guides and executes student career trajectories using verified opportunity intelligence.`
