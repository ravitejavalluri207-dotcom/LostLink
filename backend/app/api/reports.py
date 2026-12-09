"""Lost and found report endpoints with public-safe projections."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status

from app.schemas.report import (
    AuthorisedReportResponse,
    Coordinates,
    ITEM_CATEGORIES,
    LocationType,
    PublicReportResponse,
    ReportCreatePayload,
    ReportStatusUpdate,
    ReportType,
)
from app.agents.coordinator import run_report_workflow
from app.services.firestore_store import get_store
from app.services.storage_service import save_report_image
from app.utils.auth_deps import get_current_user, get_optional_user

router = APIRouter(prefix="/api/reports", tags=["reports"])


def to_public_report(report: dict[str, Any]) -> dict[str, Any]:
    """Strip private identifying details and exact coordinates for public listings."""
    return {
        "reportId": report["reportId"],
        "reporterUid": report["reporterUid"],
        "type": report["type"],
        "category": report["category"],
        "title": report["title"],
        "publicDescription": report["publicDescription"],
        "imageUrls": report.get("imageUrls", []),
        "imageAttributes": report.get("imageAttributes", {}),
        "locationType": report["locationType"],
        "organisationId": report.get("organisationId"),
        "venueName": report["venueName"],
        "occurredAt": report["occurredAt"],
        "createdAt": report["createdAt"],
        "status": report["status"],
        "hasPrivateVerificationDetails": bool(report.get("privateDetails")),
    }


def _can_view_private(report: dict[str, Any], user: dict[str, Any] | None) -> bool:
    if not user:
        return False
    if report["reporterUid"] == user["uid"]:
        return True
    role = user.get("role")
    if role == "platform_admin":
        return True
    if role == "org_admin" and report.get("organisationId") in user.get("organisationIds", []):
        return True
    return False


async def _create_report_record(
    report_type: ReportType,
    current_user: dict[str, Any],
    category: str,
    title: str,
    public_description: str,
    venue_name: str,
    occurred_at: datetime,
    location_type: LocationType,
    organisation_id: str | None,
    private_details: str | None,
    lat: float | None,
    lng: float | None,
    image: UploadFile | None,
) -> dict[str, Any]:
    coords = Coordinates(lat=lat, lng=lng) if lat is not None and lng is not None else None
    payload = ReportCreatePayload(
        category=category,
        title=title,
        publicDescription=public_description,
        privateDetails=private_details,
        locationType=location_type,
        organisationId=organisation_id,
        venueName=venue_name,
        coordinates=coords,
        occurredAt=occurred_at,
    )

    image_urls: list[str] = []
    if image is not None and image.filename:
        image_urls.append(await save_report_image(image))

    now_iso = datetime.now(timezone.utc).isoformat()
    report = {
        "reportId": f"rep-{report_type}-{uuid.uuid4().hex[:10]}",
        "reporterUid": current_user["uid"],
        "type": report_type,
        "category": payload.category,
        "title": payload.title,
        "publicDescription": payload.publicDescription,
        "privateDetails": payload.privateDetails,
        "imageUrls": image_urls,
        "imageAttributes": {},
        "locationType": payload.locationType,
        "organisationId": payload.organisationId,
        "venueName": payload.venueName,
        "coordinates": payload.coordinates.model_dump() if payload.coordinates else None,
        "occurredAt": payload.occurredAt.isoformat(),
        "createdAt": now_iso,
        "status": "active",
    }
    store = get_store()
    store.create_report(report)
    store.add_notification(
        recipient_uid=current_user["uid"],
        event_type=f"{report_type}_report_created",
        title=f"{report_type.capitalize()} Report Submitted",
        message=f"Your {report_type} report '{payload.title}' has been saved and queued for matching.",
        related_report_id=report["reportId"],
    )
    run_report_workflow(report["reportId"])
    return store.get_report(report["reportId"]) or report


@router.get("/categories", response_model=list[str])
def list_categories() -> list[str]:
    """Return supported item categories."""
    return ITEM_CATEGORIES


@router.post("/lost", response_model=AuthorisedReportResponse, status_code=status.HTTP_201_CREATED)
async def create_lost_report(
    category: str = Form(...),
    title: str = Form(...),
    publicDescription: str = Form(...),
    venueName: str = Form(...),
    occurredAt: datetime = Form(...),
    locationType: LocationType = Form("campus"),
    organisationId: str | None = Form("campus-main"),
    privateDetails: str | None = Form(None),
    lat: float | None = Form(None),
    lng: float | None = Form(None),
    image: UploadFile | None = File(None),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    """Create a lost-item report."""
    return await _create_report_record(
        report_type="lost",
        current_user=current_user,
        category=category,
        title=title,
        public_description=publicDescription,
        venue_name=venueName,
        occurred_at=occurredAt,
        location_type=locationType,
        organisation_id=organisationId,
        private_details=privateDetails,
        lat=lat,
        lng=lng,
        image=image,
    )


@router.post("/found", response_model=AuthorisedReportResponse, status_code=status.HTTP_201_CREATED)
async def create_found_report(
    category: str = Form(...),
    title: str = Form(...),
    publicDescription: str = Form(...),
    venueName: str = Form(...),
    occurredAt: datetime = Form(...),
    locationType: LocationType = Form("campus"),
    organisationId: str | None = Form("campus-main"),
    privateDetails: str | None = Form(None),
    lat: float | None = Form(None),
    lng: float | None = Form(None),
    image: UploadFile | None = File(None),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    """Create a found-item report with private verification details stored separately from public fields."""
    return await _create_report_record(
        report_type="found",
        current_user=current_user,
        category=category,
        title=title,
        public_description=publicDescription,
        venue_name=venueName,
        occurred_at=occurredAt,
        location_type=locationType,
        organisation_id=organisationId,
        private_details=privateDetails,
        lat=lat,
        lng=lng,
        image=image,
    )


@router.get("", response_model=list[PublicReportResponse])
def list_public_reports(
    type: ReportType | None = Query(default=None),
    category: str | None = Query(default=None),
    locationType: LocationType | None = Query(default=None),
    search: str | None = Query(default=None),
    mine: bool = Query(default=False),
    current_user: dict[str, Any] | None = Depends(get_optional_user),
) -> list[dict[str, Any]]:
    """Browse and filter public-safe reports. Never exposes private details."""
    if mine and not current_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sign in to view your personal reports.",
        )

    reports = get_store().list_reports()
    filtered: list[dict[str, Any]] = []
    search_lower = search.strip().lower() if search else None

    for item in reports:
        if mine and current_user and item["reporterUid"] != current_user["uid"]:
            continue
        if type and item["type"] != type:
            continue
        if category and item["category"] != category:
            continue
        if locationType and item["locationType"] != locationType:
            continue
        if search_lower:
            haystack = " ".join(
                [
                    item.get("title", ""),
                    item.get("publicDescription", ""),
                    item.get("venueName", ""),
                    item.get("category", ""),
                ]
            ).lower()
            if search_lower not in haystack:
                continue
        filtered.append(to_public_report(item))

    return filtered


@router.get("/{report_id}")
def get_report_detail(
    report_id: str,
    current_user: dict[str, Any] | None = Depends(get_optional_user),
) -> dict[str, Any]:
    """Return full authorised report details to owner/admin, or public-safe projection to others."""
    report = get_store().get_report(report_id)
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found.")

    if _can_view_private(report, current_user):
        return AuthorisedReportResponse(**report, hasPrivateVerificationDetails=bool(report.get("privateDetails"))).model_dump()
    return PublicReportResponse(**to_public_report(report)).model_dump()


@router.patch("/{report_id}/status", response_model=AuthorisedReportResponse)
def update_report_status(
    report_id: str,
    payload: ReportStatusUpdate,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    """Update a report's status with ownership and role checks."""
    report = get_store().get_report(report_id)
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found.")

    role = current_user.get("role")
    is_owner = report["reporterUid"] == current_user["uid"]
    is_platform_admin = role == "platform_admin"
    is_org_admin = role == "org_admin" and report.get("organisationId") in current_user.get(
        "organisationIds", []
    )

    if not (is_owner or is_platform_admin or is_org_admin):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorised to update this report.",
        )

    if is_owner and not (is_platform_admin or is_org_admin):
        allowed_owner_statuses = {"active", "returned", "closed"}
        if payload.status not in allowed_owner_statuses:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only authorised administrators can set review or approval statuses.",
            )

    updated = get_store().update_report_status(report_id, payload.status)
    return {
        **updated,
        "hasPrivateVerificationDetails": bool(updated.get("privateDetails")),
    }
