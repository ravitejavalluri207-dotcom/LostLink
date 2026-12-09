# LostLink Architecture

## Overview
LostLink connects lost-item owners with finders across college campuses and public places:
- **Frontend**: React + Vite + Tailwind CSS + React Router + Axios + Leaflet/OpenStreetMap (`frontend/`)
- **Backend**: Python + FastAPI + Pydantic + LangGraph (`backend/`)
- **Persistence Abstraction**: `get_store()` in `backend/app/services/firestore_store.py` routes to Cloud Firestore when `FIREBASE_PROJECT_ID` and `FIREBASE_SERVICE_ACCOUNT_PATH` are configured, and falls back to `DemoStore` (`backend/data/demo_db.json`) in local demo mode.
- **Media Storage**: `storage_service.py` uploads to Cloudinary when configured, or stores validated images under `backend/uploads/` in demo mode.
- **Security**: All mutations, role checks, and private detail projections run in FastAPI; [firestore.rules](../firestore.rules) prevents direct browser access to private verification fields and privileged statuses.
