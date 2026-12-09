"""Thread-safe local JSON store used in demo mode when Firestore is unconfigured."""

from __future__ import annotations

import json
import os
import threading
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any


def _default_db_path() -> Path:
    custom = os.getenv("LOSTLINK_DEMO_DB_PATH")
    if custom:
        return Path(custom)
    if os.getenv("VERCEL"):
        return Path("/tmp/lostlink_demo_db.json")
    return Path(__file__).resolve().parents[2] / "data" / "demo_db.json"


def build_seed_data() -> dict[str, Any]:
    now = datetime.now(timezone.utc)
    return {
        "organisations": [
            {
                "organisationId": "campus-main",
                "name": "Northgate University Campus",
                "type": "campus",
                "approvedDomains": ["northgate.edu"],
                "location": {"lat": 17.4449, "lng": 78.3498, "label": "Central Campus"},
                "adminUids": ["demo-org-admin"],
            },
            {
                "organisationId": "public-metro-hub",
                "name": "City Convention & Transit Hub",
                "type": "public",
                "approvedDomains": [],
                "location": {"lat": 17.4325, "lng": 78.3872, "label": "Exhibition Plaza"},
                "adminUids": ["demo-platform-admin"],
            },
        ],
        "users": {
            "demo-user-1": {
                "uid": "demo-user-1",
                "displayName": "Aarav Sharma",
                "email": "aarav@northgate.edu",
                "role": "user",
                "organisationIds": ["campus-main"],
                "createdAt": (now - timedelta(days=10)).isoformat(),
                "accountStatus": "active",
            },
            "demo-finder-1": {
                "uid": "demo-finder-1",
                "displayName": "Meera Nair",
                "email": "meera@northgate.edu",
                "role": "finder",
                "organisationIds": ["campus-main"],
                "createdAt": (now - timedelta(days=8)).isoformat(),
                "accountStatus": "active",
            },
            "demo-org-admin": {
                "uid": "demo-org-admin",
                "displayName": "Campus Security Desk",
                "email": "security@northgate.edu",
                "role": "org_admin",
                "organisationIds": ["campus-main"],
                "createdAt": (now - timedelta(days=30)).isoformat(),
                "accountStatus": "active",
            },
            "demo-platform-admin": {
                "uid": "demo-platform-admin",
                "displayName": "LostLink Operations",
                "email": "ops@lostlink.local",
                "role": "platform_admin",
                "organisationIds": ["campus-main", "public-metro-hub"],
                "createdAt": (now - timedelta(days=30)).isoformat(),
                "accountStatus": "active",
            },
        },
        "reports": [
            {
                "reportId": "rep-lost-backpack-1",
                "reporterUid": "demo-user-1",
                "type": "lost",
                "category": "Backpack / Bag",
                "title": "Navy Blue Laptop Backpack",
                "publicDescription": "Lost a navy canvas backpack with two front zippers near the Engineering Lecture Hall around afternoon.",
                "privateDetails": "Has a silver keychain with initials A.S. on the inner pocket and a calculus notebook inside.",
                "imageUrls": [],
                "imageAttributes": {},
                "locationType": "campus",
                "organisationId": "campus-main",
                "venueName": "Engineering Block B",
                "coordinates": {"lat": 17.4455, "lng": 78.3489},
                "occurredAt": (now - timedelta(hours=18)).isoformat(),
                "createdAt": (now - timedelta(hours=17)).isoformat(),
                "status": "active",
            },
            {
                "reportId": "rep-found-backpack-1",
                "reporterUid": "demo-finder-1",
                "type": "found",
                "category": "Backpack / Bag",
                "title": "Dark Blue Backpack Found at Library",
                "publicDescription": "Found an unattended dark blue backpack placed on a study table on the second floor of the Central Library.",
                "privateDetails": "Contains a blue spiral calculus notebook and a metal keychain engraved A.S. Handed to library front desk.",
                "imageUrls": [],
                "imageAttributes": {},
                "locationType": "campus",
                "organisationId": "campus-main",
                "venueName": "Central Campus Library",
                "coordinates": {"lat": 17.4461, "lng": 78.3502},
                "occurredAt": (now - timedelta(hours=15)).isoformat(),
                "createdAt": (now - timedelta(hours=14)).isoformat(),
                "status": "active",
            },
            {
                "reportId": "rep-lost-bottle-1",
                "reporterUid": "demo-user-1",
                "type": "lost",
                "category": "Bottle / Tumbler",
                "title": "Matte Black Insulated Water Bottle",
                "publicDescription": "Left a 750ml matte black stainless steel bottle near the Main Stage seating area after the tech meetup.",
                "privateDetails": "Small dent on the bottom rim and a cyan mountain sticker under the lid.",
                "imageUrls": [],
                "imageAttributes": {},
                "locationType": "public",
                "organisationId": "public-metro-hub",
                "venueName": "Exhibition Plaza Main Stage",
                "coordinates": {"lat": 17.4325, "lng": 78.3872},
                "occurredAt": (now - timedelta(days=1, hours=4)).isoformat(),
                "createdAt": (now - timedelta(days=1, hours=2)).isoformat(),
                "status": "active",
            },
            {
                "reportId": "rep-found-bottle-1",
                "reporterUid": "demo-finder-1",
                "type": "found",
                "category": "Bottle / Tumbler",
                "title": "Black Metal Flask Found at Transit Gate",
                "publicDescription": "Picked up a black insulated flask left on the bench outside Gate 3 near the food court.",
                "privateDetails": "Dented base and cyan sticker inside cap. Dropped off at Plaza Info Kiosk.",
                "imageUrls": [],
                "imageAttributes": {},
                "locationType": "public",
                "organisationId": "public-metro-hub",
                "venueName": "Transit Gate 3 Food Court",
                "coordinates": {"lat": 17.4331, "lng": 78.3881},
                "occurredAt": (now - timedelta(days=1, hours=1)).isoformat(),
                "createdAt": (now - timedelta(days=1)).isoformat(),
                "status": "active",
            },
            {
                "reportId": "rep-found-backpack-decoy",
                "reporterUid": "demo-finder-1",
                "type": "found",
                "category": "Backpack / Bag",
                "title": "Blue Gym Backpack Found Near Sports Complex",
                "publicDescription": "Found a blue drawstring/gym backpack outside the Sports Complex locker entrance.",
                "privateDetails": "Contains running shoes and a yellow towel; no notebooks or keychain.",
                "imageUrls": [],
                "imageAttributes": {},
                "locationType": "campus",
                "organisationId": "campus-main",
                "venueName": "Campus Sports Complex",
                "coordinates": {"lat": 17.4422, "lng": 78.3461},
                "occurredAt": (now - timedelta(hours=12)).isoformat(),
                "createdAt": (now - timedelta(hours=11)).isoformat(),
                "status": "active",
            },
        ],
        "matches": [],
        "verifications": [],
        "agent_runs": [],
        "notifications": [
            {
                "notificationId": "notif-welcome-1",
                "recipientUid": "demo-user-1",
                "eventType": "system_demo",
                "title": "Local Demo Mode Active",
                "message": "Your reports are saved locally in demo storage. Configure Firebase & Gemini keys later for cloud persistence.",
                "relatedReportId": "rep-lost-backpack-1",
                "relatedMatchId": None,
                "readAt": None,
                "deliveryStatus": "delivered",
                "createdAt": (now - timedelta(hours=16)).isoformat(),
            }
        ],
    }


class DemoStore:
    """Thread-safe JSON persistence for local/demo mode."""

    def __init__(self) -> None:
        self._lock = threading.RLock()

    @property
    def db_path(self) -> Path:
        return _default_db_path()

    def _read_db(self) -> dict[str, Any]:
        path = self.db_path
        if not path.exists():
            path.parent.mkdir(parents=True, exist_ok=True)
            data = build_seed_data()
            self._write_db(data)
            return data
        with path.open("r", encoding="utf-8") as fh:
            return json.load(fh)

    def _write_db(self, data: dict[str, Any]) -> None:
        path = self.db_path
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp_path = path.with_suffix(".tmp")
        with tmp_path.open("w", encoding="utf-8") as fh:
            json.dump(data, fh, indent=2)
        tmp_path.replace(path)

    def get_user(self, uid: str) -> dict[str, Any] | None:
        with self._lock:
            db = self._read_db()
            return db["users"].get(uid)

    def get_user_by_email(self, email: str) -> dict[str, Any] | None:
        target = email.strip().lower()
        with self._lock:
            db = self._read_db()
            for user in db["users"].values():
                if user["email"].lower() == target:
                    return user
            return None

    def upsert_user(self, user: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            db = self._read_db()
            db["users"][user["uid"]] = user
            self._write_db(db)
            return user

    def list_reports(self) -> list[dict[str, Any]]:
        with self._lock:
            db = self._read_db()
            return list(db["reports"])

    def get_report(self, report_id: str) -> dict[str, Any] | None:
        with self._lock:
            db = self._read_db()
            for item in db["reports"]:
                if item["reportId"] == report_id:
                    return item
            return None

    def create_report(self, report: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            db = self._read_db()
            db["reports"].insert(0, report)
            self._write_db(db)
            return report

    def update_report_image_attributes(
        self, report_id: str, attributes: dict[str, Any]
    ) -> dict[str, Any] | None:
        with self._lock:
            db = self._read_db()
            for item in db["reports"]:
                if item["reportId"] == report_id:
                    item["imageAttributes"] = attributes
                    self._write_db(db)
                    return item
            return None

    def update_report_status(self, report_id: str, status: str) -> dict[str, Any] | None:
        with self._lock:
            db = self._read_db()
            for item in db["reports"]:
                if item["reportId"] == report_id:
                    item["status"] = status
                    self._write_db(db)
                    return item
            return None

    def list_notifications(self, recipient_uid: str) -> list[dict[str, Any]]:
        with self._lock:
            db = self._read_db()
            return [n for n in db["notifications"] if n["recipientUid"] == recipient_uid]

    def add_notification(
        self,
        recipient_uid: str,
        event_type: str,
        title: str,
        message: str,
        related_report_id: str | None = None,
        related_match_id: str | None = None,
        idempotency_key: str | None = None,
    ) -> dict[str, Any]:
        with self._lock:
            db = self._read_db()
            if idempotency_key:
                for existing in db["notifications"]:
                    if (
                        existing["recipientUid"] == recipient_uid
                        and existing.get("idempotencyKey") == idempotency_key
                    ):
                        return existing
            notif = {
                "notificationId": f"notif-{uuid.uuid4().hex[:10]}",
                "recipientUid": recipient_uid,
                "eventType": event_type,
                "title": title,
                "message": message,
                "relatedReportId": related_report_id,
                "relatedMatchId": related_match_id,
                "idempotencyKey": idempotency_key,
                "readAt": None,
                "deliveryStatus": "delivered",
                "createdAt": datetime.now(timezone.utc).isoformat(),
            }
            db["notifications"].insert(0, notif)
            self._write_db(db)
            return notif

    def mark_notification_read(self, notification_id: str, recipient_uid: str) -> dict[str, Any] | None:
        with self._lock:
            db = self._read_db()
            for item in db["notifications"]:
                if item["notificationId"] == notification_id and item["recipientUid"] == recipient_uid:
                    item["readAt"] = datetime.now(timezone.utc).isoformat()
                    self._write_db(db)
                    return item
            return None

    def list_matches(self) -> list[dict[str, Any]]:
        with self._lock:
            db = self._read_db()
            return list(db.setdefault("matches", []))

    def get_match(self, match_id: str) -> dict[str, Any] | None:
        with self._lock:
            db = self._read_db()
            for item in db.setdefault("matches", []):
                if item["matchId"] == match_id:
                    return item
            return None

    def upsert_match(self, match: dict[str, Any]) -> dict[str, Any]:
        """Insert or update a candidate match keyed by (lostReportId, foundReportId)."""
        with self._lock:
            db = self._read_db()
            matches = db.setdefault("matches", [])
            for idx, existing in enumerate(matches):
                if (
                    existing["lostReportId"] == match["lostReportId"]
                    and existing["foundReportId"] == match["foundReportId"]
                ):
                    updated = {
                        **existing,
                        "componentScores": match["componentScores"],
                        "totalScore": match["totalScore"],
                        "triageBand": match["triageBand"],
                        "reasons": match["reasons"],
                        "updatedAt": match["updatedAt"],
                    }
                    matches[idx] = updated
                    self._write_db(db)
                    return updated
            matches.insert(0, match)
            self._write_db(db)
            return match

    def update_match_status(self, match_id: str, status: str) -> dict[str, Any] | None:
        with self._lock:
            db = self._read_db()
            for item in db.setdefault("matches", []):
                if item["matchId"] == match_id:
                    item["status"] = status
                    item["updatedAt"] = datetime.now(timezone.utc).isoformat()
                    self._write_db(db)
                    return item
            return None

    def get_verification_by_match(self, match_id: str) -> dict[str, Any] | None:
        with self._lock:
            db = self._read_db()
            for item in db.setdefault("verifications", []):
                if item["matchId"] == match_id:
                    return item
            return None

    def get_verification(self, verification_id: str) -> dict[str, Any] | None:
        with self._lock:
            db = self._read_db()
            for item in db.setdefault("verifications", []):
                if item["verificationId"] == verification_id:
                    return item
            return None

    def list_verifications(self) -> list[dict[str, Any]]:
        with self._lock:
            db = self._read_db()
            return list(db.setdefault("verifications", []))

    def upsert_verification(self, record: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            db = self._read_db()
            verifications = db.setdefault("verifications", [])
            for idx, existing in enumerate(verifications):
                if existing["verificationId"] == record["verificationId"]:
                    verifications[idx] = record
                    self._write_db(db)
                    return record
            verifications.insert(0, record)
            self._write_db(db)
            return record

    def save_agent_run(self, run: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            db = self._read_db()
            runs = db.setdefault("agent_runs", [])
            for idx, existing in enumerate(runs):
                if existing["runId"] == run["runId"]:
                    runs[idx] = run
                    self._write_db(db)
                    return run
            runs.insert(0, run)
            self._write_db(db)
            return run

    def get_agent_run(self, run_id: str) -> dict[str, Any] | None:
        with self._lock:
            db = self._read_db()
            for item in db.setdefault("agent_runs", []):
                if item["runId"] == run_id:
                    return item
            return None

    def list_agent_runs(self, report_id: str | None = None) -> list[dict[str, Any]]:
        with self._lock:
            db = self._read_db()
            runs = list(db.setdefault("agent_runs", []))
            if report_id:
                return [r for r in runs if r["reportId"] == report_id]
            return runs


demo_store = DemoStore()
