"""Authentication and token verification for Firebase Auth (live) and local demo mode."""

from __future__ import annotations

import hashlib
import hmac
import os
import uuid
from datetime import datetime, timezone
from typing import Any

from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token

from app.config import settings
from app.services.firestore_store import get_store

_DEMO_TOKEN_SECRET = os.getenv("LOSTLINK_DEMO_SECRET", "lostlink-local-demo-signing-key")
_GOOGLE_REQUEST = google_requests.Request()


def _sign_demo_token(uid: str) -> str:
    sig = hmac.new(
        _DEMO_TOKEN_SECRET.encode("utf-8"),
        uid.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()[:24]
    return f"demo.{uid}.{sig}"


def verify_demo_token(token: str) -> str | None:
    """Verify HMAC-signed demo token and return uid if valid."""
    parts = token.split(".")
    if len(parts) != 3 or parts[0] != "demo":
        return None
    _, uid, sig = parts
    expected = hmac.new(
        _DEMO_TOKEN_SECRET.encode("utf-8"),
        uid.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()[:24]
    if hmac.compare_digest(sig, expected):
        return uid
    return None


class FirebaseService:
    """Handles token verification with Firebase Admin SDK or Google public Firebase certs."""

    def is_live_firebase(self) -> bool:
        return settings.service_status["firebase"]

    def _decode_firebase_token(self, token: str) -> dict[str, Any] | None:
        try:
            if settings.service_status["firestore"]:
                import firebase_admin
                from firebase_admin import auth as fb_auth, credentials

                if not firebase_admin._apps:
                    cred = credentials.Certificate(settings.firebase_service_account_path)
                    firebase_admin.initialize_app(
                        cred, {"projectId": settings.firebase_project_id}
                    )
                return fb_auth.verify_id_token(token)

            decoded = google_id_token.verify_firebase_token(
                token,
                _GOOGLE_REQUEST,
                audience=settings.firebase_project_id,
            )
            if not decoded:
                return None
            return decoded
        except Exception:
            return None

    def _provision_firebase_user(
        self,
        decoded: dict[str, Any],
        display_name: str | None = None,
        role: str = "user",
        organisation_id: str | None = "campus-main",
    ) -> dict[str, Any]:
        uid = decoded.get("uid") or decoded.get("user_id") or decoded.get("sub")
        store = get_store()
        existing = store.get_user(uid)
        if existing:
            if display_name and existing.get("displayName") != display_name:
                existing["displayName"] = display_name
                store.upsert_user(existing)
            return existing

        email = (decoded.get("email") or "").lower()
        resolved_name = (
            display_name
            or decoded.get("name")
            or (email.split("@")[0] if email else "LostLink User")
        )
        safe_role = role if role in {"user", "finder"} else "user"
        user = {
            "uid": uid,
            "displayName": resolved_name,
            "email": email,
            "role": decoded.get("role") or safe_role,
            "organisationIds": [organisation_id] if organisation_id else ["campus-main"],
            "createdAt": datetime.now(timezone.utc).isoformat(),
            "accountStatus": "active",
        }
        return store.upsert_user(user)

    def verify_token(self, token: str) -> dict[str, Any] | None:
        """Verify Firebase ID token (when configured) or signed demo token."""
        if self.is_live_firebase():
            decoded = self._decode_firebase_token(token)
            if not decoded:
                return None
            return self._provision_firebase_user(decoded)

        uid = verify_demo_token(token)
        if not uid:
            return None
        return get_store().get_user(uid)

    def sync_firebase_user(
        self,
        token: str,
        display_name: str | None = None,
        role: str = "user",
        organisation_id: str | None = "campus-main",
    ) -> dict[str, Any] | None:
        """Verify Firebase ID token and upsert user profile in active store."""
        decoded = self._decode_firebase_token(token)
        if not decoded:
            return None
        return self._provision_firebase_user(
            decoded,
            display_name=display_name,
            role=role,
            organisation_id=organisation_id,
        )

    def create_demo_session(
        self,
        email: str,
        display_name: str,
        role: str,
        organisation_id: str | None = None,
    ) -> tuple[str, dict[str, Any]]:
        """Create or load a local demo user and return (token, user_dict)."""
        existing = get_store().get_user_by_email(email)
        if existing:
            return _sign_demo_token(existing["uid"]), existing

        uid = f"user-{uuid.uuid4().hex[:10]}"
        org_ids = [organisation_id] if organisation_id else ["campus-main"]
        user = {
            "uid": uid,
            "displayName": display_name,
            "email": email.lower(),
            "role": role,
            "organisationIds": org_ids,
            "createdAt": datetime.now(timezone.utc).isoformat(),
            "accountStatus": "active",
        }
        get_store().upsert_user(user)
        return _sign_demo_token(uid), user

    def register_demo_user(
        self,
        email: str,
        display_name: str,
        role: str,
        organisation_id: str | None = None,
    ) -> tuple[str, dict[str, Any]]:
        """Register a brand-new demo user (raises ValueError if email already exists)."""
        if get_store().get_user_by_email(email):
            raise ValueError("An account with this email already exists.")
        return self.create_demo_session(email, display_name, role, organisation_id)

    def login_demo_user(self, email: str) -> tuple[str, dict[str, Any]] | None:
        """Sign in an existing demo user by email."""
        user = get_store().get_user_by_email(email)
        if not user:
            return None
        return _sign_demo_token(user["uid"]), user


firebase_service = FirebaseService()
