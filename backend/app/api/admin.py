"""Administrator moderation and verification review endpoints."""

from datetime import datetime, timezone
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, status

from app.agents.location_agent import suggest_safe_handover_location
from app.schemas.report import AuthorisedReportResponse, ReportStatusUpdate
from app.schemas.verification import VerificationAdminDecision, VerificationAdminView
from app.services.firestore_store import get_store
from app.utils.auth_deps import require_roles

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/reports", response_model=list[AuthorisedReportResponse])
def list_admin_reports(
    current_user: dict[str, Any] = Depends(require_roles("org_admin", "platform_admin")),
) -> list[dict[str, Any]]:
    """List reports accessible to the authenticated administrator."""
    reports = get_store().list_reports()
    role = current_user.get("role")
    org_ids = set(current_user.get("organisationIds", []))

    scoped = []
    for item in reports:
        if role == "platform_admin" or item.get("organisationId") in org_ids:
            scoped.append(
                {
                    **item,
                    "hasPrivateVerificationDetails": bool(item.get("privateDetails")),
                }
            )
    return scoped


@router.patch("/reports/{report_id}/moderate", response_model=AuthorisedReportResponse)
def moderate_report(
    report_id: str,
    payload: ReportStatusUpdate,
    current_user: dict[str, Any] = Depends(require_roles("org_admin", "platform_admin")),
) -> dict[str, Any]:
    """Allow an authorised administrator to update a report's review/moderation status."""
    store = get_store()
    report = store.get_report(report_id)
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found.")

    if (
        current_user.get("role") == "org_admin"
        and report.get("organisationId") not in current_user.get("organisationIds", [])
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Organisation admins may only moderate reports in their assigned organisations.",
        )

    updated = store.update_report_status(report_id, payload.status)
    store.add_notification(
        recipient_uid=report["reporterUid"],
        event_type="report_moderated",
        title="Report Status Updated",
        message=f"An administrator updated '{report['title']}' status to '{payload.status}'.",
        related_report_id=report_id,
    )
    return {
        **updated,
        "hasPrivateVerificationDetails": bool(updated.get("privateDetails")),
    }


@router.get("/verifications", response_model=list[VerificationAdminView])
def list_admin_verifications(
    current_user: dict[str, Any] = Depends(require_roles("org_admin", "platform_admin")),
) -> list[dict[str, Any]]:
    """List verification cases with finder private details for authorised human review."""
    store = get_store()
    role = current_user.get("role")
    org_ids = set(current_user.get("organisationIds", []))
    results: list[dict[str, Any]] = []

    for ver in store.list_verifications():
        match = store.get_match(ver["matchId"])
        if not match:
            continue
        if role == "org_admin" and match.get("organisationId") not in org_ids:
            continue

        lost_rep = store.get_report(match["lostReportId"])
        found_rep = store.get_report(match["foundReportId"])
        if not lost_rep or not found_rep:
            continue

        results.append(
            {
                **ver,
                "lostReportTitle": lost_rep["title"],
                "foundReportTitle": found_rep["title"],
                "foundPrivateDetails": found_rep.get("privateDetails"),
            }
        )
    return results


@router.post("/verifications/{verification_id}/decision", response_model=VerificationAdminView)
def decide_verification(
    verification_id: str,
    payload: VerificationAdminDecision,
    current_user: dict[str, Any] = Depends(require_roles("org_admin", "platform_admin")),
) -> dict[str, Any]:
    """Approve or reject an ownership verification claim after human review."""
    store = get_store()
    ver = store.get_verification(verification_id)
    if not ver:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Verification case not found.")

    match = store.get_match(ver["matchId"])
    if not match:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match not found.")

    if (
        current_user.get("role") == "org_admin"
        and match.get("organisationId") not in current_user.get("organisationIds", [])
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Organisation admins may only decide cases in their assigned organisations.",
        )

    lost_rep = store.get_report(match["lostReportId"])
    found_rep = store.get_report(match["foundReportId"])
    if not lost_rep or not found_rep:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Related reports missing.")

    handover_loc = payload.safeHandoverLocation or ver.get("safeHandoverLocation") or suggest_safe_handover_location(
        found_rep.get("organisationId"), found_rep.get("locationType", "campus")
    )

    ver["reviewStatus"] = payload.decision
    ver["reviewerUid"] = current_user["uid"]
    ver["reviewNote"] = payload.reviewNote
    ver["safeHandoverLocation"] = handover_loc
    ver["updatedAt"] = datetime.now(timezone.utc).isoformat()
    store.upsert_verification(ver)

    store.update_match_status(match["matchId"], payload.decision)
    if payload.decision == "approved":
        store.update_report_status(lost_rep["reportId"], "approved")
        store.update_report_status(found_rep["reportId"], "approved")
        for uid in {match["lostReporterUid"], match["foundReporterUid"]}:
            store.add_notification(
                recipient_uid=uid,
                event_type="verification_approved",
                title="Ownership Verification Approved",
                message=f"Claim approved for '{lost_rep['title']}'. Safe handover location: {handover_loc}.",
                related_match_id=match["matchId"],
                idempotency_key=f"ver-approved:{verification_id}:{uid}",
            )
    else:
        store.add_notification(
            recipient_uid=match["lostReporterUid"],
            event_type="verification_rejected",
            title="Verification Not Approved",
            message=f"Claim for '{lost_rep['title']}' was not approved after review.",
            related_match_id=match["matchId"],
            idempotency_key=f"ver-rejected:{verification_id}:{match['lostReporterUid']}",
        )

    return {
        **ver,
        "lostReportTitle": lost_rep["title"],
        "foundReportTitle": found_rep["title"],
        "foundPrivateDetails": found_rep.get("privateDetails"),
    }
