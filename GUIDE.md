# CivicLine: City Service Request Analytics — Build, Demo & Presentation Guide

## 1. Project Structure
```text
D:\Sivarama\
├── dataverse_r2_oct2026.csv        # Raw competition dataset (229,172 rows, 17 columns)
├── analyze_civicline.py            # Reproducible standalone Python EDA script
├── GUIDE.md                        # This step-by-step build & presentation guide
├── backend/
│   ├── requirements.txt            # FastAPI, Uvicorn, Pandas, NumPy, Scikit-Learn
│   ├── analytics_engine.py         # Weighted/unweighted metrics, spatial bins & SLA triage
│   ├── main.py                     # FastAPI REST API + Static SPA serving + Ticket CRUD
│   ├── cache_analytics.json        # Auto-generated precomputed analytics cache
│   └── demo_tickets.json           # Persisted queue for the interactive Live Demo
└── frontend/
    ├── package.json                # React 18, Vite 6, Tailwind CSS v4, Framer Motion, Lucide
    ├── vite.config.js              # Dev proxy (/api -> 127.0.0.1:8000)
    └── src/
        ├── App.jsx                 # Main shell, glass navbar, scroll progress bar
        ├── api.js                  # Typed fetch client for FastAPI endpoints
        └── components/
            ├── AnimatedCounter.jsx # Spring count-up numbers & section headers
            ├── HeroSection.jsx     # NYPD 4x Sample Weight toggle & animated KPIs
            ├── DataHygieneSection.jsx  # Missingness, 0h anomalies & taxonomy collapser
            ├── InsightsShowcase.jsx    # 5 interactive insight tabs + SVG time charts
            ├── SpatialAgencySection.jsx # Animated NYC Canvas geo-map + 14 agencies
            ├── LiveDemoSection.jsx     # Smart Triage Simulator + live ticket queue
            ├── DatasetExplorerSection.jsx # Real-time 229,172-row CSV filter table
            └── RecommendationsAndGuideSection.jsx # P0–P2 roadmap & build guide
```

---

## 2. How to Run the Full-Stack App

### Option A: Single-Command Production Server (Recommended)
FastAPI automatically serves the compiled React app from `frontend/dist` alongside the `/api/*` backend:
```powershell
cd D:\Sivarama
python -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8000
```
Open **http://127.0.0.1:8000** in your browser.

### Option B: Developer Mode (Hot Reload Frontend + Backend)
Terminal 1 (Backend):
```powershell
cd D:\Sivarama
python -m uvicorn main:app --app-dir backend --reload --port 8000
```
Terminal 2 (Frontend):
```powershell
cd D:\Sivarama\frontend
npm run dev
```
Open **http://localhost:5173** in your browser.

---

## 3. Step-by-Step Guide: How We Built This

### Step 1: Forensic Data Analysis (`analyze_civicline.py`)
1. **Account for NYPD 25% Sampling (`Sample Weight = 4`)**:
   - Raw rows = `229,172` → Weighted estimated requests = `347,156`.
   - NYPD jumps from `17.16%` of raw rows (`39,328`) to `45.31%` of true city demand (`157,312`).
   - Citywide closure rate shifts from `87.41%` (raw) to `91.68%` (weighted).
   - Citywide median resolution shifts **7.1×** from `44.43h` (unweighted) to `6.24h` (weighted).
2. **Audit Real-World Quirks**:
   - Missing values: `Closed Date` & `Resolution Hours` (`12.59%`, all non-closed), `Location Type` (`11.31%`), `Resolution Summary` (`4.22%`), `Lat/Lon` (`2.07%`), `Descriptor` (`1.98%`), `Zip Code` (`1.18%`).
   - Zero-hour (`0.00h`) closures: `1,707` total (`DOB 11.13%`, `DOT 3.27%`, `HPD 154` status contradictions).
   - Overlapping taxonomy: `132` Location Types (`Street/Sidewalk`, `Street`, `Sidewalk`, `Residential Building`, `Residential Building/House`) and `4` complaint types split across agencies (`Elevator`, `Plumbing`, `Graffiti`, `Highway Condition`), plus `8` `Noise*` categories across 3 agencies.

### Step 2: Backend Analytics & Live Smart Triage (`backend/`)
- `CivicLineEngine` loads the CSV once, computes stratified statistics, and writes `backend/cache_analytics.json` so subsequent boots are instant.
- `POST /api/demo/triage` predicts the responsible agency, closure probability, and P25/Median/P75 SLA hours from stratified empirical distributions `(Complaint Type, Borough)` + channel adjustments, and emits automated risk flags (`PHANTOM_CLOSURE_RISK`, `ACCESS_DENIED_RISK`, `MULTI_AGENCY_SPLIT`, `SLA_BLACK_HOLE`, `BURST_DEDUP_TRIGGERED`).
- Tickets persist in `backend/demo_tickets.json` with `PATCH` status transitions and `DELETE` support.

### Step 3: Animated React & Canvas Frontend (`frontend/`)
- **Framer Motion** drives spring-interpolated KPIs, layout-animated tab transitions (`layoutId`), and scroll-triggered reveals.
- **HTML5 Canvas Map** (`NycMapCanvas`) projects 300 aggregated NYC geo-clusters with pulsing nodes switchable by Borough, Closure Rate, or Resolution Speed.
- **Live Explorer** queries the full 229,172-row DataFrame in real time via `/api/explorer`.

---

## 4. Dataverse Round 2 — 3-Slide PPTX Blueprint
- **Slide 1 (Data Understanding)**: 229,172 rows → 347,156 weighted (`Sample Weight = 4` for NYPD); missingness kept as explicit categories; 1,707 zero-hour auto-closures flagged; 132 overlapping Location Types normalized.
- **Slide 2 (Key Insights)**:
  1. *Speed vs. Substance Paradox*: NYPD closes 99.99% in 1.34h, yet **81.29%** close with *"No Violation / No Action Needed"* (only 13.03% enforcement). HPD loses **31.01%** of closed inspections to *"Unable to Gain Access"* + **7.94%** duplicates.
  2. *Channel Simpson's Paradox*: Mobile looks 9× faster overall (5.49h vs 50.23h) only because 78.6% of Mobile is NYPD; within HPD, **100% of Mobile volume (4,677 rows) is Heat/Hot Water**.
  3. *Backlog Black Holes & Burst Storms*: EDC has **0.0% closure** (526 helicopter noise tickets), TLC **20.39%**, DPR **51.54%**; Bronx CB-12 saw **254 Water Maintenance reports in 3 hours** on Oct 26; Heat/Hot Water surged **7.3×** in October.
- **Slide 3 (Recommendations)**: Quality-of-closure verification (NYPD/HPD), geo-temporal burst deduplication, canonical taxonomy + DOB/DOT channel metadata fix, expanding Mobile beyond Heat/Hot Water into outer boroughs, and milestone SLAs for EDC/TLC/DPR.


---

## 5. Hosting on Render (Backend) + Vercel (Frontend)

The project is pre-configured for zero-friction cloud hosting:
- `backend/dataverse_r2_oct2026.csv.gz` (**8.68 MB**) replaces the 58.65 MB raw CSV for Git pushes (`.gitignore` excludes the uncompressed CSV and `node_modules`).
- `backend/analytics_engine.py` loads only Explorer columns with `category` dtypes (**~85 MB** DataFrame RAM) using `backend/cache_analytics.json`, fitting comfortably within Render's 512 MB Free tier.
- `render.yaml` configures Render automatically; `frontend/vercel.json` + `VITE_API_URL` configure Vercel.

### Step A: Push Project to GitHub
```powershell
cd D:\Sivarama
git init
git add .
git commit -m "CivicLine NYC 311 Showcase + FastAPI Backend"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
```

### Step B: Deploy Backend on Render
1. Go to [https://dashboard.render.com](https://dashboard.render.com) → **New +** → **Blueprint** (or **Web Service**).
2. Connect your GitHub repository.
   - If using **Blueprint**, Render reads `render.yaml` automatically (`rootDir: backend`, `buildCommand: pip install -r requirements.txt`, `startCommand: uvicorn main:app --host 0.0.0.0 --port $PORT`, `healthCheckPath: /api/health`).
   - If setting up manually as a **Web Service**:
     - **Root Directory:** `backend`
     - **Runtime:** Python 3 (`PYTHON_VERSION = 3.11.11`)
     - **Build Command:** `pip install -r requirements.txt`
     - **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
     - **Health Check Path:** `/api/health`
3. Wait for deploy to finish and copy your Render URL, e.g. `https://civicline-api.onrender.com`.
4. Verify `https://civicline-api.onrender.com/api/health` returns `{"status":"ok","rows_loaded":229172,"weighted_total":347156}`.

### Step C: Deploy Frontend on Vercel
1. Go to [https://vercel.com/new](https://vercel.com/new) and import the same GitHub repository.
2. Configure the project:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Under **Environment Variables**, add:
   - **Name:** `VITE_API_URL`
   - **Value:** `https://civicline-api.onrender.com` *(your exact Render URL, no trailing slash)*
4. Click **Deploy**. Once live, open your Vercel URL (`https://your-project.vercel.app`)!
5. *(Optional hardening)*: Back in Render → **Environment**, set `ALLOWED_ORIGINS` to `https://your-project.vercel.app` so only your Vercel site can call the API.
