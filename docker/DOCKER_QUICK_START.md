# 🐳 Docker Quick Start Guide

**Fastest way to run your entire project!**

## ⚡ Quick Start (3 Steps)

### Step 1: Install Docker Desktop
- Download from: https://www.docker.com/products/docker-desktop
- Install and start Docker Desktop
- Make sure it's running (green icon in system tray)

### Step 2: Review Docker Environment Variables
This stack uses [`docker/.env.docker`](D:\ML-CV Project\FINAL_YEAR_PROJECT\docker\.env.docker) so it doesn't clash with your local `.env` or other Docker projects:

```env
POSTGRES_USER=postgres
POSTGRES_PASSWORD=admin
POSTGRES_DB=fyp_database
FRONTEND_HOST_PORT=3001
BACKEND_HOST_PORT=8002
POSTGRES_HOST_PORT=5434
NEXTAUTH_URL=http://localhost:3001
NEXTAUTH_SECRET=change-this-to-a-long-random-string
JWT_SECRET=change-this-to-a-long-random-string
EMAIL_USER=
EMAIL_PASS=
```

### Step 3: Run Everything!

**Option A: Use the batch script (Windows)**
```bash
docker-start.bat
```

**Option B: Use Docker Compose directly**
```bash
docker compose --env-file docker/.env.docker -f docker/docker-compose.yml up --build
```

That's it! 🎉

## 📍 Access Your Services

Once running, access:
- **Frontend**: http://localhost:3000
- **Frontend**: http://localhost:3001
- **Backend API**: http://localhost:8002
- **API Docs**: http://localhost:8002/docs
- **Database**: localhost:5434 (user: postgres, password: admin)

## 🛑 Stop Everything

**Option A: Use the batch script**
```bash
docker-stop.bat
```

**Option B: Use Docker Compose**
```bash
docker compose --env-file docker/.env.docker -f docker/docker-compose.yml down
```

## 📊 Check Status

```bash
# View all running containers
docker compose --env-file docker/.env.docker -f docker/docker-compose.yml ps

# View logs
docker compose --env-file docker/.env.docker -f docker/docker-compose.yml logs -f

# View logs for specific service
docker compose --env-file docker/.env.docker -f docker/docker-compose.yml logs -f frontend
docker compose --env-file docker/.env.docker -f docker/docker-compose.yml logs -f backend
docker compose --env-file docker/.env.docker -f docker/docker-compose.yml logs -f postgres
```

## 🔧 Common Commands

### Rebuild After Code Changes
```bash
docker compose --env-file docker/.env.docker -f docker/docker-compose.yml up --build
```

### Restart a Specific Service
```bash
docker compose --env-file docker/.env.docker -f docker/docker-compose.yml restart frontend
docker compose --env-file docker/.env.docker -f docker/docker-compose.yml restart backend
```

### Access Container Shell
```bash
# Frontend
docker compose --env-file docker/.env.docker -f docker/docker-compose.yml exec frontend sh

# Backend
docker compose --env-file docker/.env.docker -f docker/docker-compose.yml exec backend bash

# Database
docker compose --env-file docker/.env.docker -f docker/docker-compose.yml exec postgres psql -U postgres -d fyp_database
```

### Clean Everything (Fresh Start)
```bash
# Stop and remove containers, networks, and volumes
docker compose --env-file docker/.env.docker -f docker/docker-compose.yml down -v

# Then rebuild
docker compose --env-file docker/.env.docker -f docker/docker-compose.yml up --build
```

## ⚠️ Troubleshooting

### Port Already in Use
If ports 3001, 8002, or 5434 are already in use:
1. Stop the conflicting service, OR
2. Edit `docker-compose.yml` and change the port mappings

### Docker Not Running
- Make sure Docker Desktop is running
- Check system tray for Docker icon

### Build Fails
```bash
# Clean build (no cache)
docker compose --env-file docker/.env.docker -f docker/docker-compose.yml build --no-cache

# Then start
docker compose --env-file docker/.env.docker -f docker/docker-compose.yml up
```

### Database Connection Issues
```bash
# Check if postgres is healthy
docker compose --env-file docker/.env.docker -f docker/docker-compose.yml ps postgres

# Check database logs
docker compose --env-file docker/.env.docker -f docker/docker-compose.yml logs postgres
```

### Out of Memory
- Increase Docker Desktop memory limit:
  - Docker Desktop → Settings → Resources → Memory
  - Set to at least 4GB (8GB recommended)

## 📁 What Gets Dockerized?

- ✅ **Frontend** (Next.js) - Port 3001
- ✅ **Backend** (Python FastAPI) - Port 8002
- ✅ **PostgreSQL Database** - Port 5434
- ✅ **All Models** (mounted as volumes)
- ✅ **Uploads Directory** (persistent storage)

## 🚀 Production Deployment

For production:
1. Update `.env` with production secrets
2. Change `NEXTAUTH_URL` to your domain
3. Use strong passwords for database
4. Enable HTTPS (use reverse proxy like Nginx)

## 📝 Notes

- First build takes 5-10 minutes (downloading dependencies)
- Subsequent builds are much faster (cached layers)
- Database data persists in Docker volume
- Model files are mounted from your local directory
- Uploads are stored in `./uploads` directory

---

**That's it! Your entire project is now containerized and ready to run with one command!** 🎉

