# LostLink

**Lost Something? Find Your Way Back.**

AI-powered lost-and-found and controlled recovery platform for college campuses and public places.

## Implemented Capabilities
- **Authentication & RBAC**: Local demo accounts + role switcher (`user`, `finder`, `org_admin`, `platform_admin`) and Firebase ID token verification when configured.
- **Public-Safe Reporting**: Lost & found report submission with photo uploads, category/date/time, Leaflet/OpenStreetMap location selection, and separate private verification details (`privateDetails` never exposed in public APIs).
- **Hybrid Matching Engine**: Deterministic candidate filtering and explainable multi-signal scoring (`0.35I + 0.25D + 0.15C + 0.15L + 0.10T`).
- **LangGraph Multi-Agent Workflow**: Single controlled `StateGraph` coordinator running `validate` → `image_intelligence` (Gemini Vision when `GEMINI_API_KEY` is set, deterministic fallback in demo mode) → `smart_matching` → `location_intelligence` → `persist_matches` → idempotent `notification`.
- **Private Ownership Verification & Safe Handover**: Neutral ownership questions (max 3 attempts), conservative evaluation, authorised admin review queue, safe handover location assignment, and `returned` confirmation.
- **Security Rules**: [firestore.rules](firestore.rules) locks down direct client reads/writes on sensitive collections (`reports`, `matches`, `verifications`, `agent_runs`).

## Repository Structure
- `frontend/` — React + Vite + Tailwind CSS + React Router + Axios + Leaflet
- `backend/` — Python + FastAPI + Pydantic + LangGraph + Google GenAI
- `docs/` — Architecture, API, and workflow documentation
- `firestore.rules` — Cloud Firestore security rules

## Local Development Setup

### 1. Backend (Windows PowerShell)

```powershell
cd backend
.\venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

First-time setup (if creating a fresh virtual environment):

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

- Health check: `http://127.0.0.1:8000/api/health`
- Interactive API docs: `http://127.0.0.1:8000/docs`
- Run full backend test suite: `.\venv\Scripts\pytest.exe -v`

### 2. Frontend

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

- Local app URL: `http://localhost:5173`
- Production build check: `npm run build`

## Demo Scenarios Walkthrough
1. **Sign In** with the **Campus Student (User)** demo persona (`aarav@northgate.edu`).
2. Open **Matches** and click **Run Baseline Matching** to inspect ranked matches for the seeded Campus Backpack (Scenario A) and Public Event Water Bottle (Scenario B), plus the Sports Complex decoy (Scenario C).
3. Open **Inspect Match → Open Verification** and submit answers:
   - Wrong answers route to `human_review_required` (Scenario D).
   - Accurate private details (`silver keychain engraved A.S.`, `blue spiral calculus notebook`) move to `ready_for_approval`.
4. Sign in as **Campus Security (Org Admin)** (`security@northgate.edu`), open **Admin → Verification Queue**, inspect finder private notes, and **Approve** or **Reject**.
5. Once approved, confirm **Item Was Returned** to close the recovery case.

## Enabling Live Cloud Services Later
1. Copy `backend/.env.example` to `backend/.env` and set `GEMINI_API_KEY`, `FIREBASE_PROJECT_ID`, `FIREBASE_SERVICE_ACCOUNT_PATH`, and `CLOUDINARY_*`.
2. Ensure `firebase-admin` and `cloudinary` are installed in `backend\venv` (`pip install -r requirements.txt`).
3. Deploy `firestore.rules` to your Firebase project (`firebase deploy --only firestore:rules`).
4. Never commit `.env` files or Firebase service-account JSON credentials.
