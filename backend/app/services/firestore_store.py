"""Cloud Firestore persistence store matching DemoStore's interface.

Activated automatically when FIREBASE_PROJECT_ID and FIREBASE_SERVICE_ACCOUNT_PATH
are configured in backend/.env.
"""

from __future__ import annotations

import threading
import uuid
from datetime import datetime, timezone
from typing import Any

from app.config import settings
from app.services.demo_store import DemoStore, build_seed_data, demo_store
from app.services.firebase_admin_helper import get_firebase_admin_app


class FirestoreStore:
    """Firestore-backed repository with the same contract as DemoStore."""

    def __init__(self) -> None:
        self._db = None
        self._seeded = False
        self._lock = threading.RLock()

    def _client(self):
        with self._lock:
            if self._db is None:
                from firebase_admin import firestore

                get_firebase_admin_app()
                self._db = firestore.client()
            if not self._seeded:
                self._ensure_seeded_locked()
            return self._db

    def _ensure_seeded_locked(self) -> None:
        """Seed default example reports once if Firestore is empty."""
        self._seeded = True
        seed_marker = self._db.collection("metadata").document("seed_v1").get()
        if seed_marker.exists:
            return

        existing_reports = list(self._db.collection("reports").limit(1).stream())
        if existing_reports:
            self._db.collection("metadata").document("seed_v1").set(
                {"version": 1, "seededAt": datetime.now(timezone.utc).isoformat()}
            )
            return

        seed = build_seed_data()
        batch = self._db.batch()

        for org in seed["organisations"]:
            ref = self._db.collection("organisations").document(org["organisationId"])
            batch.set(ref, org)

        for uid, user in seed["users"].items():
            ref = self._db.collection("users").document(uid)
            batch.set(ref, user)

        for report in seed["reports"]:
            ref = self._db.collection("reports").document(report["reportId"])
            batch.set(ref, report)

        for notif in seed["notifications"]:
            ref = self._db.collection("notifications").document(notif["notificationId"])
            batch.set(ref, notif)

        marker_ref = self._db.collection("metadata").document("seed_v1")
        batch.set(
            marker_ref,
            {"version": 1, "seededAt": datetime.now(timezone.utc).isoformat()},
        )
        batch.commit()

    def get_user(self, uid: str) -> dict[str, Any] | None:
        doc = self._client().collection("users").document(uid).get()
        return doc.to_dict() if doc.exists else None

    def get_user_by_email(self, email: str) -> dict[str, Any] | None:
        target = email.strip().lower()
        docs = self._client().collection("users").where("email", "==", target).limit(1).stream()
        for doc in docs:
            return doc.to_dict()
        return None

    def upsert_user(self, user: dict[str, Any]) -> dict[str, Any]:
        self._client().collection("users").document(user["uid"]).set(user, merge=True)
        return user

    def list_reports(self) -> list[dict[str, Any]]:
        docs = self._client().collection("reports").stream()
        items = [d.to_dict() for d in docs]
        items.sort(key=lambda r: r.get("createdAt", ""), reverse=True)
        return items

    def get_report(self, report_id: str) -> dict[str, Any] | None:
        doc = self._client().collection("reports").document(report_id).get()
        return doc.to_dict() if doc.exists else None

    def create_report(self, report: dict[str, Any]) -> dict[str, Any]:
        self._client().collection("reports").document(report["reportId"]).set(report)
        return report

    def update_report_image_attributes(
        self, report_id: str, attributes: dict[str, Any]
    ) -> dict[str, Any] | None:
        ref = self._client().collection("reports").document(report_id)
        if not ref.get().exists:
            return None
        ref.update({"imageAttributes": attributes})
        return ref.get().to_dict()

    def update_report_status(self, report_id: str, status: str) -> dict[str, Any] | None:
        ref = self._client().collection("reports").document(report_id)
        if not ref.get().exists:
            return None
        ref.update({"status": status})
        return ref.get().to_dict()

    def list_notifications(self, recipient_uid: str) -> list[dict[str, Any]]:
        docs = (
            self._client()
            .collection("notifications")
            .where("recipientUid", "==", recipient_uid)
            .stream()
        )
        items = [d.to_dict() for d in docs]
        items.sort(key=lambda n: n.get("createdAt", ""), reverse=True)
        return items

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
        col = self._client().collection("notifications")
        if idempotency_key:
            existing = (
                col.where("recipientUid", "==", recipient_uid)
                .where("idempotencyKey", "==", idempotency_key)
                .limit(1)
                .stream()
            )
            for doc in existing:
                return doc.to_dict()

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
        col.document(notif["notificationId"]).set(notif)
        return notif

    def mark_notification_read(self, notification_id: str, recipient_uid: str) -> dict[str, Any] | None:
        ref = self._client().collection("notifications").document(notification_id)
        doc = ref.get()
        if not doc.exists:
            return None
        data = doc.to_dict()
        if data.get("recipientUid") != recipient_uid:
            return None
        ref.update({"readAt": datetime.now(timezone.utc).isoformat()})
        return ref.get().to_dict()

    def list_matches(self) -> list[dict[str, Any]]:
        docs = self._client().collection("matches").stream()
        items = [d.to_dict() for d in docs]
        items.sort(key=lambda m: m.get("totalScore", 0), reverse=True)
        return items

    def get_match(self, match_id: str) -> dict[str, Any] | None:
        doc = self._client().collection("matches").document(match_id).get()
        return doc.to_dict() if doc.exists else None

    def upsert_match(self, match: dict[str, Any]) -> dict[str, Any]:
        col = self._client().collection("matches")
        existing = (
            col.where("lostReportId", "==", match["lostReportId"])
            .where("foundReportId", "==", match["foundReportId"])
            .limit(1)
            .stream()
        )
        for doc in existing:
            data = doc.to_dict()
            updated = {
                **data,
                "componentScores": match["componentScores"],
                "totalScore": match["totalScore"],
                "triageBand": match["triageBand"],
                "reasons": match["reasons"],
                "updatedAt": match["updatedAt"],
            }
            col.document(data["matchId"]).set(updated)
            return updated
        col.document(match["matchId"]).set(match)
        return match

    def update_match_status(self, match_id: str, status: str) -> dict[str, Any] | None:
        ref = self._client().collection("matches").document(match_id)
        if not ref.get().exists:
            return None
        ref.update({"status": status, "updatedAt": datetime.now(timezone.utc).isoformat()})
        return ref.get().to_dict()

    def get_verification_by_match(self, match_id: str) -> dict[str, Any] | None:
        docs = self._client().collection("verifications").where("matchId", "==", match_id).limit(1).stream()
        for doc in docs:
            return doc.to_dict()
        return None

    def get_verification(self, verification_id: str) -> dict[str, Any] | None:
        doc = self._client().collection("verifications").document(verification_id).get()
        return doc.to_dict() if doc.exists else None

    def list_verifications(self) -> list[dict[str, Any]]:
        docs = self._client().collection("verifications").stream()
        items = [d.to_dict() for d in docs]
        items.sort(key=lambda v: v.get("updatedAt", ""), reverse=True)
        return items

    def upsert_verification(self, record: dict[str, Any]) -> dict[str, Any]:
        self._client().collection("verifications").document(record["verificationId"]).set(record)
        return record

    def save_agent_run(self, run: dict[str, Any]) -> dict[str, Any]:
        self._client().collection("agent_runs").document(run["runId"]).set(run)
        return run

    def get_agent_run(self, run_id: str) -> dict[str, Any] | None:
        doc = self._client().collection("agent_runs").document(run_id).get()
        return doc.to_dict() if doc.exists else None

    def list_agent_runs(self, report_id: str | None = None) -> list[dict[str, Any]]:
        col = self._client().collection("agent_runs")
        query = col.where("reportId", "==", report_id) if report_id else col
        items = [d.to_dict() for d in query.stream()]
        items.sort(key=lambda r: r.get("startedAt", ""), reverse=True)
        return items


_firestore_store = FirestoreStore()


def get_store() -> DemoStore | FirestoreStore:
    """Return FirestoreStore when Firebase service account is configured, else local DemoStore."""
    if settings.service_status["firestore"]:
        return _firestore_store
    return demo_store
