# Evalence — Objective interview insights

Evalence is a full-stack interview analysis application combining a Next.js frontend with a Python FastAPI backend and ML models (MediaPipe / OpenCV) for gesture, facial and voice-based scoring.

Key components
- Frontend: Next.js (TypeScript) in the `app/` folder
- Backend: Python FastAPI in `unified_models_api.py` and `voice_confidence_*` scripts
- Database: PostgreSQL + Prisma (`prisma/schema.prisma`)
- Models: ML model files under `Models/`
- Orchestration: Docker + docker-compose (`docker/docker-compose.yml`)

Status
- Core features implemented: auth, upload, gesture/facial analysis, analysis history and PDF export.
- Known gaps: no automated tests, CI, and several frontend deps pinned to `latest` (see `package.json`).

Quick Start (Docker - recommended)
1. Copy environment variables into a `.env` file from `.env.example` and fill secrets.
2. Build and start everything with Docker Compose (from repository root):

```bash
docker compose -f docker/docker-compose.yml up --build
```

3. Frontend will be available at `http://localhost:3001` (default), backend at `http://localhost:8002`.

Local frontend development (without Docker)
```bash
pnpm install
pnpm dev
```

Local backend development (without Docker)
1. Create a virtualenv and install Python requirements:
```bash
python -m venv .venv
.venv\Scripts\activate  # Windows
pip install -r requirements.txt
```
2. Run the FastAPI app (example):
```bash
uvicorn unified_models_api:app --reload --host 0.0.0.0 --port 8000
```

Environment variables
See `.env.example` for variables required by Docker and local runs. Do NOT commit your real `.env` to source control.

What I added in this change
- `.env.example` — template for required environment variables
- `README.md` — project overview, quickstart, and guidance for publishing

Recommendations before publishing
- Add a short CI workflow that builds the frontend and runs a backend lint/test job.
- Pin frontend dependencies to reduce build flakiness.
- Add a `LICENSE` (MIT or your preferred license) and `CONTRIBUTING.md`.

How to publish to GitHub
1. Create a new repository on GitHub.
2. From the project root:
```bash
git init
git add .
git commit -m "chore: add README and .env example"
git branch -M main
git remote add origin <your-repo-url>
git push -u origin main
```

Contact
If you want, I can also add a GitHub Actions workflow and a basic `LICENSE` and `CONTRIBUTING.md` so the repo is ready for recruiters.
