# Gesture Analysis Integration Guide

This guide reflects the current supported architecture for the project.

## Overview

The supported integration path is:
- Next.js frontend
- Next.js API route at `app/api/analyze-video/route.ts`
- Python unified backend in `unified_models_api.py`
- PostgreSQL/Prisma persistence for users and analysis history

## Important Scope Note

The current production-ready path is **gesture-first**.

- Stable: gesture analysis and tracked analysis history
- Experimental / not primary pipeline: facial analysis, voice analysis, legacy alternate backends

If you are presenting or deploying the project, describe it as a gesture-focused interview feedback platform unless you have separately validated the other modalities end to end.

## Main Files

- `unified_models_api.py` - main Python analysis backend
- `app/api/analyze-video/route.ts` - web-to-backend bridge and persistence logic
- `app/api/check-analysis-status/route.ts` - tracked request polling
- `app/upload/page.tsx` - upload UI with request-ID based recovery flow
- `app/dashboard/page.tsx` - results dashboard
- `app/history/page.tsx` - stored run history and statuses

## Setup

### Python dependencies

```bash
pip install -r requirements.txt
```

### Start the Python backend

```bash
python unified_models_api.py
```

### Start the Next.js app

```bash
npm run dev
```

## Runtime Flow

1. User signs in
2. User uploads a video
3. Frontend creates a tracked request ID
4. Next.js API route creates a processing record in the database
5. Python backend runs gesture analysis
6. Results are saved back to `analysis_history`
7. Dashboard and history pages show completed, processing, or failed states

## API Expectations

### Frontend route

- `POST /api/analyze-video`
  - accepts multipart video upload
  - accepts a client-generated `requestId`
  - persists progress state

- `POST /api/check-analysis-status`
  - checks a tracked request by `requestId`
  - returns `PROCESSING`, `COMPLETED`, or `FAILED`

### Python route

- `POST /api/analyze-all`
  - current primary backend endpoint
  - returns gesture analysis
  - may return supplemental smile data when available

## Recommendations For Development

- Prefer the unified backend path over legacy alternate API routes
- Validate the gesture pipeline first before iterating on facial/voice work
- Keep product copy aligned with the stable supported features
- Treat long-running video analysis as a tracked job rather than a fire-and-forget request
