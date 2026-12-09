"""Idempotent Notification Agent node."""

from __future__ import annotations

from typing import Any


def dispatch_match_notifications(
    persisted_matches: list[dict[str, Any]],
    reports_by_id: dict[str, dict[str, Any]],
    store: Any,
) -> list[str]:
    """Send idempotent notifications for high/medium candidate matches."""
    sent_ids: list[str] = []
    for match in persisted_matches:
        if match.get("triageBand") not in {"high", "medium"}:
            continue
        lost_rep = reports_by_id.get(match["lostReportId"])
        if not lost_rep:
            continue
        notif = store.add_notification(
            recipient_uid=lost_rep["reporterUid"],
            event_type="match_candidate_found",
            title="Potential Match Lead Found",
            message=(
                f"A {match['triageBand']}-confidence candidate ({match['totalScore']:.0f}/100) "
                f"was found for '{lost_rep['title']}'. Complete private ownership verification."
            ),
            related_report_id=lost_rep["reportId"],
            related_match_id=match["matchId"],
            idempotency_key=f"match-lead:{match['matchId']}:{lost_rep['reporterUid']}",
        )
        sent_ids.append(notif["notificationId"])
    return sent_ids
