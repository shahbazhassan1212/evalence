# Quick Start Guide

## Prerequisites

Before running setup, ensure you have:

1. **Python 3.11**
   - Check with `python --version`
2. **Node.js 22+**
3. **PostgreSQL 15+**

## Current Stable Scope

The current stable runtime path is:
- Next.js frontend
- PostgreSQL + Prisma for authentication and history
- Python unified API for gesture analysis

Gesture analysis is the primary supported production output right now. Facial and voice analysis code exists in the repository, but it is not the main stable pipeline.

## Setup Steps

### 1. Run Automated Setup

In the project directory:

```bash
setup.bat
```

This will:
- Create the Python virtual environment
- Install Python dependencies
- Install Node.js dependencies
- Generate the Prisma client

### 2. Set Up Database

Create the database and user:

```sql
CREATE DATABASE fyp_database;
CREATE USER fyp_user WITH PASSWORD 'ABCDEFGHIJ';
GRANT ALL PRIVILEGES ON DATABASE fyp_database TO fyp_user;
```

Then run:

```bash
npx prisma migrate dev --name init
```

### 3. Start Development Servers

Recommended:

```bash
start_dev.bat
```

Manual option:

Terminal 1:

```bash
venv\Scripts\activate
python unified_models_api.py
```

Terminal 2:

```bash
npm run dev
```

### 4. Access the Application

- Frontend: `http://localhost:3000`
- Python API: `http://localhost:8000`
- API Docs: `http://localhost:8000/docs`

## What To Expect

- Upload a short interview video
- Receive gesture-focused analysis
- Track completed, in-progress, and failed runs in the dashboard/history

## Project Structure

```text
app/                         Next.js frontend
components/                  React components
Models/                      Gesture and smile model assets
voice_confidence_production/ Experimental voice analysis code
prisma/                      Database schema and migrations
unified_models_api.py        Main Python analysis server
package.json                 Node.js dependencies
requirements.txt             Python dependencies
```

## Troubleshooting

### Python not found
- Add Python to PATH
- Restart the terminal

### PostgreSQL connection error
- Verify PostgreSQL is running
- Verify `DATABASE_URL`
- Run `npx prisma generate` if needed

### Python API unavailable
- Ensure `unified_models_api.py` is running on port `8000`

### Long analysis runs
- The app now tracks request IDs for long-running uploads
- If a live response is interrupted, check the dashboard/history or retry status polling in the UI

## Need Help?

- `SETUP_INSTRUCTIONS.md` - backend integration notes
- `AUTHENTICATION_SETUP.md` - auth system details
- `UNIFIED_API_QUICKSTART.md` - unified API notes
