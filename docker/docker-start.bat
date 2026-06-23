@echo off
cd /d %~dp0
set COMPOSE_FILE=docker-compose.yml
set ENV_FILE=.env.docker
echo ========================================
echo   Docker Quick Start - FYP Project
echo ========================================
echo.

REM Check if Docker is running
docker info >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker is not running!
    echo Please start Docker Desktop and try again.
    pause
    exit /b 1
)

echo [1/3] Building and starting all services...
echo This may take 5-10 minutes on first run...
echo.

docker compose --env-file %ENV_FILE% -f %COMPOSE_FILE% up --build -d

if errorlevel 1 (
    echo [ERROR] Failed to start containers!
    pause
    exit /b 1
)

echo.
echo [2/3] Waiting for services to be ready...
timeout /t 10 /nobreak >nul

echo.
echo [3/3] Running database migrations...
docker compose --env-file %ENV_FILE% -f %COMPOSE_FILE% exec -T frontend npx prisma migrate deploy

echo.
echo ========================================
echo   Services are starting!
echo ========================================
echo.
echo Frontend:  http://localhost:3001
echo Backend:   http://localhost:8002
echo API Docs:  http://localhost:8002/docs
echo.
echo To view logs: docker compose --env-file %ENV_FILE% -f %COMPOSE_FILE% logs -f
echo To stop:     docker compose --env-file %ENV_FILE% -f %COMPOSE_FILE% down
echo.
pause

