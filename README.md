# VoltGo — On-Demand Home Electrical Services

Full-stack Ola/Uber-inspired web application for booking certified home electricians with **100% free open-source maps, geocoding, and routing**.

## Tech Stack
- **Frontend:** React 18 (Vite), Tailwind CSS, Lucide-React, React-Leaflet / Leaflet.js, Socket.io-client
- **Backend:** Node.js, Express.js, Socket.io, JWT, bcryptjs
- **Database:** MySQL 8.0+ (`mysql2/promise` connection pool)
- **Maps & Routing (Free):** OpenStreetMap (OSM) tiles, Nominatim API (search & reverse geocode), OSRM API (road route polyline & ETA)

## Quick Start (Windows / PowerShell)

> **Note:** `backend/.env`, `frontend/.env`, and `docker-compose.yml` are already configured for local development.
> If PowerShell blocks `npm` (`npm.ps1 cannot be loaded`), either use `npm.cmd` instead of `npm`, or run once:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
> ```

### 1. Start MySQL 8.0 (via Docker Desktop)
Make sure **Docker Desktop is running and unpaused**, then from the project root (`voltgo`):
```powershell
docker compose up -d
```
Wait ~10–15 seconds until `voltgo-mysql` is healthy (it automatically loads `database/schema.sql`).
Check status:
```powershell
docker compose ps
```

*(Alternatively, with local MySQL Server instead of Docker: `Get-Content database\schema.sql | mysql -u root -p` and update `DB_PASSWORD` in `backend/.env`.)*

### 2. Seed Database & Start Backend (Terminal 1)
```powershell
cd backend
npm.cmd run seed
npm.cmd run dev
```
Backend runs at `http://localhost:5000` (health check: `http://localhost:5000/api/health`).

### 3. Start Frontend (Terminal 2)
Open a new terminal from the project root:
```powershell
cd frontend
npm.cmd run dev
```

Open `http://localhost:5173`.

## Demo Credentials (after `npm run seed`)
- **Password:** `password123`
- **Customer:** `customer@voltgo.in`
- **Electricians:** `rajesh@voltgo.in`, `imran@voltgo.in`, `karthik@voltgo.in`

## Manual Setup From Scratch (Reference)
If cloning fresh without `.env` files:
1. Copy `backend/.env.example` → `backend/.env` and update `DB_PASSWORD` and `JWT_SECRET`.
2. Copy `frontend/.env.example` → `frontend/.env`.
3. Run `npm install` in both `backend/` and `frontend/`.
4. Follow steps 1–3 above.
