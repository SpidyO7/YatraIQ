# YatraIQ — Smart Travel Intelligence Platform
https://yatraiq-07.onrender.com

A full-stack travel intelligence web application optimised for India, combining **predictive road traffic analytics**, **7-day railway reliability tracking**, **disruption monitoring**, and an **Emergency Alternative Journey Engine (`A → C → B` interchange recovery)**.

> **Data Transparency Notice:** When external API credentials are not configured, YatraIQ runs in clearly labelled **Demo Mode** using sample datasets (`server/src/data/demoRoadData.ts` and `server/src/data/demoRailData.ts`). It never fabricates live NTES status or pretends demo data is real-time.

## Architecture

```
smart-travel-intelligence/
├── client/                  # React 18 + TypeScript + Tailwind CSS v4 + Leaflet + Recharts
├── server/                  # Node.js + Express + TypeScript REST API + Provider Adapters
│   └── src/
│       ├── adapters/        # Swappable Road (Google Routes), Rail (NTES partner), Weather adapters
│       ├── data/            # Clearly labelled India demo corridors & railway network
│       ├── services/        # trafficEngine, railEngine, emergencyEngine, auth/store
│       └── routes/          # REST endpoints with Zod validation
├── database/
│   └── schema.sql           # PostgreSQL + PostGIS schema (14 tables, indexes, freshness tracking)
├── analytics/
│   ├── traffic_predictor.py # Pandas + Scikit-learn weekday/time-slot regression predictor
│   └── train_reliability.py # Pandas 7-day OTP & reliability scoring pipeline
└── .env.example
```

## Key Features

- **Explore Journey Planner**: Search Road or Train journeys with departure date/time, preferences, interactive OpenStreetMap/Leaflet map, advisories, and one-click saving.
- **Road Traffic Intelligence**:
  - Forecasts travel duration at your *planned* departure time (not just current traffic).
  - Strictly compares **weekday vs weekend parity** (Monday ≠ Sunday).
  - Seven-day trend & weekday-vs-weekend comparison charts (Recharts).
  - Departure-window recommendation matrix (`-2h`, `-1h`, selected, `+1h`, `+2h`).
  - Fastest, least congested, and alternative route comparisons.
- **Railway Intelligence**:
  - Train search by number, name, origin, or destination.
  - 7-day delay bar chart, OTP (≤15 min), avg/max delay, cancellations, diversions, reliability score.
  - Disruption Centre with filters, source attribution, timestamps, and direct recovery action.
- **Emergency Alternative Route Engine (`FIND ALTERNATIVE JOURNEY`)**:
  - Evaluates direct fallback trains and **1-transfer interchange journeys (`A → C → B`)**.
  - Checks minimum feasible transfer time, historical delay buffer impact, reliability, total remaining duration, and displays explicit **ticket eligibility warnings** + official NTES/IRCTC links.
- **My Trips & Alerts**: Saved journeys, saved trains, upcoming vs historical filter, monitoring toggles, and disruption notifications.
- **Light & Dark Modes**: Clean Linear/Stripe/Notion aesthetic with automatic light/dark basemap switching.
- **Auth & Settings**: scrypt-hashed password auth with HMAC-signed tokens and a live Provider Integration Status view.

## Run Locally

### 1. Install dependencies
```bash
cd server
npm install

cd ../client
npm install
```

### 2. Start the backend API (port `4000`)
```bash
cd server
npm run dev
```

### 3. Start the frontend app (port `5173`)
```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

### Optional: Production single-server build
```bash
cd client && npm run build
cd ../server && npm run build && npm start
```
The Express server automatically serves `client/dist` alongside `/api/*` on `http://localhost:4000`.

### Demo Credentials
- **Email:** `traveller@yatraiq.demo`
- **Password:** `demo1234`

### Try These Scenarios
- **Road:** `Guwahati → Shillong` at `6:30 PM` (toggle weekday vs Saturday/Sunday to see parity shift!)
- **Road:** `Delhi → Jaipur` (`NH48` vs `NE4` expressway)
- **Railway:** `12346` Saraighat Express (`GHY → HWH`) or `12302` Howrah Rajdhani (`NDLS → HWH`)
- **Emergency Engine:** Click `FIND ALTERNATIVE JOURNEY` on `12346` to inspect `NJP` / `MLDT` interchange recovery options!

## Deploying to Render

### Option A — Full-Stack Web Service (Recommended, uses `render.yaml`)
1. On Render, click **New → Blueprint** (or **Web Service**) and connect `https://github.com/SpidyO7/YatraIQ`.
2. Build Command: `npm run build`
3. Start Command: `npm start`
4. Health Check Path: `/api/health`

### Option B — Static Site
1. Root Directory: *(leave blank)*
2. Build Command: `npm run build:client` *(or `npm run build`)*
3. Publish Directory: `client/dist`
> When hosted as a static site without `/api/*`, YatraIQ automatically activates its clearly labelled browser demo engine (`localStorage` persistence for My Trips).

## Connecting Live APIs & PostgreSQL

Copy `.env.example` to `server/.env` and set:
- `DATABASE_URL` (apply `database/schema.sql` with PostGIS enabled)
- `GOOGLE_MAPS_API_KEY` (Google Routes API)
- `RAILWAY_API_PROVIDER`, `RAILWAY_API_BASE_URL`, `RAILWAY_API_KEY` (authorised Indian Railways data partner)
- `OPENWEATHER_API_KEY` (OpenWeather API)
- `DATA_MODE=live`
