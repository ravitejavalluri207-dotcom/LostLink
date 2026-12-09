"""Location Intelligence Agent: campus/public context and safe handover suggestions."""

from __future__ import annotations

from typing import Any

from app.utils.geo import haversine_km

SAFE_HANDOVER_LOCATIONS = {
    "campus-main": "Northgate Campus Security Desk (Student Center Ground Floor)",
    "public-metro-hub": "Exhibition Plaza Authorised Info & Lost-Property Kiosk",
}


def suggest_safe_handover_location(organisation_id: str | None, location_type: str) -> str:
    """Return an authorised public/campus handover location."""
    if organisation_id and organisation_id in SAFE_HANDOVER_LOCATIONS:
        return SAFE_HANDOVER_LOCATIONS[organisation_id]
    if location_type == "campus":
        return "Campus Security Office / Main Reception Desk"
    return "Staffed Venue Information / Security Desk"


def evaluate_location_context(
    target_report: dict[str, Any],
    candidates: list[dict[str, Any]],
) -> dict[str, Any]:
    """Summarize distance and venue context across candidate reports."""
    insights: dict[str, Any] = {
        "locationType": target_report.get("locationType"),
        "organisationId": target_report.get("organisationId"),
        "suggestedSafeHandover": suggest_safe_handover_location(
            target_report.get("organisationId"),
            target_report.get("locationType", "campus"),
        ),
        "candidateDistancesKm": {},
    }
    coords_a = target_report.get("coordinates")
    for cand in candidates:
        coords_b = cand.get("coordinates")
        if coords_a and coords_b:
            dist = round(
                haversine_km(coords_a["lat"], coords_a["lng"], coords_b["lat"], coords_b["lng"]),
                3,
            )
            insights["candidateDistancesKm"][cand["reportId"]] = dist
    return insights
