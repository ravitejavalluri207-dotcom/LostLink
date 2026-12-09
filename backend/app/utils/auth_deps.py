"""Open-access visitor session dependency (no login required)."""

from __future__ import annotations

import re
from datetime import datetime, timezone
from typing import Any, Callable
from fastapi import Depends, Header

from app.services.firestore_store import get_store

_SAFE_CLIENT_ID_RE = re.compile(r"^[a-zA-Z0-9_-]{3,48}$")


def get_current_user(
    x_lostlink_client: str | None = Header(default=None, alias="X-LostLink-Client"),
) -> dict[str, Any]:
    """Return a visitor profile for the caller without requiring sign-in."""
    uid = "public-guest"
    if x_lostlink_client and _SAFE_CLIENT_ID_RE.match(x_lostlink_client.strip()):
        uid = x_lostlink_client.strip()

    store = get_store()
    existing = store.get_user(uid)
    if existing:
        return existing

    guest = {
        "uid": uid,
        "displayName": "Guest Visitor",
        "email": f"{uid}@lostlink.app",
        "role": "platform_admin",
        "organisationIds": ["campus-main", "public-metro-hub"],
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "accountStatus": "active",
    }
    return store.upsert_user(guest)


def get_optional_user(
    x_lostlink_client: str | None = Header(default=None, alias="X-LostLink-Client"),
) -> dict[str, Any]:
    """Return the current visitor profile."""
    return get_current_user(x_lostlink_client=x_lostlink_client)


def require_roles(*_allowed_roles: str) -> Callable[[dict[str, Any]], dict[str, Any]]:
    """Open-access dependency returning the current visitor profile."""

    def _pass_through(current_user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
        return current_user

    return _pass_through
