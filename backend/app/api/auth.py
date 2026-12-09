"""Authentication endpoints."""

from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.schemas.auth import (
    AuthResponse,
    DemoLoginRequest,
    FirebaseSyncRequest,
    LoginRequest,
    RegisterRequest,
    UserProfile,
)
from app.services.firebase_service import firebase_service
from app.utils.auth_deps import get_current_user

router = APIRouter(prefix="/api/auth", tags=["auth"])
_bearer = HTTPBearer(auto_error=False)


def _ensure_demo_auth_enabled() -> None:
    if firebase_service.is_live_firebase():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Demo auth endpoints are disabled when Firebase Auth is active.",
        )


@router.get("/me", response_model=UserProfile)
def get_me(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    """Return the authenticated user's profile."""
    return current_user


@router.post("/firebase-sync", response_model=UserProfile)
def firebase_sync(
    payload: FirebaseSyncRequest,
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer),
) -> dict[str, Any]:
    """Verify a Firebase ID token and create/update the user's LostLink profile."""
    if not firebase_service.is_live_firebase():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Firebase Auth is not configured on the backend.",
        )
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Firebase Bearer token.",
        )
    user = firebase_service.sync_firebase_user(
        token=credentials.credentials,
        display_name=payload.displayName,
        role=payload.role,
        organisation_id=payload.organisationId,
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired Firebase ID token.",
        )
    return user


@router.post("/demo-login", response_model=AuthResponse)
def demo_login(payload: DemoLoginRequest) -> dict[str, Any]:
    """Sign in using a demo persona (local/demo mode only)."""
    _ensure_demo_auth_enabled()
    token, user = firebase_service.create_demo_session(
        email=payload.email,
        display_name=payload.displayName,
        role=payload.role,
        organisation_id=payload.organisationId,
    )
    return {"token": token, "mode": "demo", "user": user}


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest) -> dict[str, Any]:
    """Register a new local demo user account (non-admin roles only)."""
    _ensure_demo_auth_enabled()
    try:
        token, user = firebase_service.register_demo_user(
            email=payload.email,
            display_name=payload.displayName,
            role=payload.role,
            organisation_id=payload.organisationId,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    return {"token": token, "mode": "demo", "user": user}


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest) -> dict[str, Any]:
    """Sign in an existing local demo user account."""
    _ensure_demo_auth_enabled()
    result = firebase_service.login_demo_user(payload.email)
    if not result:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No demo account found for that email. Register or use a Demo Persona.",
        )
    token, user = result
    return {"token": token, "mode": "demo", "user": user}
