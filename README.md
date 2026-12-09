# LostLink
Deployment link: https://lostlink-lial.vercel.app/
**Lost Something? Find Your Way Back.**

AI-powered lost-and-found and controlled recovery platform for college campuses and public places.

## Key Features
- **Direct Open Access**: Visitors can browse listings, submit lost or found reports, scan for matches, verify ownership, and review recovery cases directly without a login wall (sessions are tracked via an anonymous `X-LostLink-Client` browser ID).
- **Public-Safe Reporting**: Submit item photos, category, date/time, and Leaflet/OpenStreetMap location context. Private identifying details (`privateDetails`) and exact coordinates are never exposed in public listings or candidate cards.
- **Hybrid Matching Engine**: Deterministic candidate filtering and explainable multi-signal scoring (`0.35I + 0.25D + 0.15C + 0.15L + 0.10T`) across image attributes, descriptions, categories, location distance/context, and time decay.
- **LangGraph Multi-Agent Workflow**: Controlled `StateGraph` coordinator (`validate` → `image_intelligence` → `smart_matching` → `location_intelligence` → `persist_matches` → `notification`) using Gemini (`gemini-3.5-flash-lite`) when configured, with deterministic fallback when offline/unconfigured.
- **Private Ownership Verification & Safe Handover**: Neutral verification questions (max 3 attempts), conservative evaluation, human review queue (`/admin`), safe handover venue assignment, and `returned` confirmation.
- **Automatic Default Seeding**: When Cloud Firestore is connected and empty, LostLink automatically seeds 5 sample campus and public reports (`metadata/seed_v1`) once, while persisting all new user-submitted reports alongside them.

## Tech Stack
- **Frontend**: React 19, Vite, Tailwind CSS, React Router, Axios, Leaflet (OpenStreetMap), Lucide React
- **Backend**: Python, FastAPI, Pydantic, LangGraph, Google GenAI (`google-genai`)
- **Cloud Services**: Cloud Firestore (`firebase-admin`), Cloudinary (`cloudinary`), Google Gemini API
- **Deployment**: Vercel Multi-Service (`vercel.json` routing `/api/(.*)` → FastAPI `backend` and `/(.*)` → Vite `frontend`)

## Repository Structure
- `frontend/` — Mobile-first React + Vite web application
- `backend/` — FastAPI REST API, LangGraph multi-agent coordinator, and tests
- `docs/` — Architecture, API, and workflow documentation
- `firestore.rules` — Cloud Firestore security rules
- `vercel.json` — Vercel multi-service configuration

## Local Development Setup

### 1. Backend (Windows PowerShell)

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Configure `backend/.env` with your keys (or leave blank to run in local demo mode):
- `GEMINI_API_KEY` and `GEMINI_MODEL=gemini-3.5-flash-lite`
- `FIREBASE_PROJECT_ID` and `FIREBASE_SERVICE_ACCOUNT_PATH=./service-account.json` (or `FIREBASE_SERVICE_ACCOUNT_JSON`)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

Start the backend:
```powershell
.\venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

- Health check: `http://127.0.0.1:8000/api/health`
- Interactive API docs: `http://127.0.0.1:8000/docs`
- Run backend test suite: `.\venv\Scripts\pytest.exe -v`

### 2. Frontend

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

- Local app URL: `http://localhost:5173` (Vite proxies `/api` and `/uploads` to `http://127.0.0.1:8000`)
- Production build: `npm run build`

## Verification & Recovery Flow
1. **Browse & Report**: Open **Browse Items**, **Report Lost**, or **Report Found** to submit an item with photo and location context.
2. **Scan for Matches**: Open **Matches** and click **Scan for Matches** to view ranked candidate leads and explainable component scores.
3. **Private Ownership Check**: Open **Inspect Match → Open Verification** and answer the private questions:
   - Uncertain or mismatched answers route to `human_review_required` (max 3 attempts).
   - Matching private details move to `ready_for_approval` (ownership is never transferred silently).
4. **Review & Handover**: Open **Review Queue** (`/admin`) to inspect private finder details alongside claimant answers and **Approve** (assigns a safe handover location) or **Reject**.
5. **Confirm Return**: Once approved, click **Confirm Item Was Returned** to mark the match and both reports as `returned`.

## Deploying to Vercel
This repository includes a root `vercel.json` configured for Vercel Services:
- `backend` (`root: "backend"`, `framework: "fastapi"`, `entrypoint: "app.main:app"`) mounted at `/api/(.*)`
- `frontend` (`root: "frontend"`, `framework: "vite"`) mounted at `/(.*)`

Set these Environment Variables in your Vercel project settings before deploying:
- `GEMINI_API_KEY` (and optional `GEMINI_MODEL=gemini-3.5-flash-lite`)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `FIREBASE_PROJECT_ID`
- `FIREBASE_SERVICE_ACCOUNT_JSON` *(paste the full JSON content of your Firebase service-account key)*

Deploy Firestore security rules separately via Firebase CLI:
```powershell
firebase deploy --only firestore:rules
```

> Never commit `.env` files, `backend/service-account.json`, or any API keys.
