"""Tests for open-access report submission, image upload, privacy boundaries, and moderation."""

from datetime import datetime, timezone
from fastapi.testclient import TestClient
import pytest

from app.main import app
from app.services import storage_service


@pytest.fixture(autouse=True)
def isolated_demo_env(tmp_path, monkeypatch):
    db_file = tmp_path / "demo_db.json"
    uploads_dir = tmp_path / "uploads"
    uploads_dir.mkdir(parents=True, exist_ok=True)
    monkeypatch.setenv("LOSTLINK_DEMO_DB_PATH", str(db_file))
    monkeypatch.setattr(storage_service, "UPLOADS_DIR", uploads_dir)
    yield


client = TestClient(app)


def test_direct_guest_access_without_login():
    me = client.get("/api/auth/me")
    assert me.status_code == 200
    assert me.json()["uid"] == "public-guest"

    post_resp = client.post(
        "/api/reports/lost",
        data={
            "category": "Electronics",
            "title": "Wireless Earbuds",
            "publicDescription": "Lost white earbuds case near lab.",
            "venueName": "Science Block",
            "occurredAt": datetime.now(timezone.utc).isoformat(),
        },
    )
    assert post_resp.status_code == 201


def test_found_report_hides_private_details_in_public_api():
    finder_headers = {"X-LostLink-Client": "finder-client-1"}
    other_headers = {"X-LostLink-Client": "visitor-client-2"}

    create_resp = client.post(
        "/api/reports/found",
        headers=finder_headers,
        data={
            "category": "Wallet / Purse",
            "title": "Brown Leather Wallet",
            "publicDescription": "Found a brown wallet near cafeteria entrance.",
            "privateDetails": "Contains Metro Card ending 4812 and gym pass.",
            "venueName": "Main Cafeteria",
            "locationType": "campus",
            "occurredAt": datetime.now(timezone.utc).isoformat(),
        },
        files={"image": ("wallet.png", b"\x89PNG\r\n\x1a\nfake-png-bytes", "image/png")},
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    report_id = created["reportId"]
    assert created["privateDetails"] == "Contains Metro Card ending 4812 and gym pass."
    assert len(created["imageUrls"]) == 1
    assert created["imageUrls"][0].startswith("/uploads/")

    # Public listing must NEVER expose privateDetails or exact coordinates
    public_list = client.get("/api/reports", params={"type": "found"})
    assert public_list.status_code == 200
    matching = [r for r in public_list.json() if r["reportId"] == report_id]
    assert len(matching) == 1
    assert "privateDetails" not in matching[0]
    assert "coordinates" not in matching[0]
    assert matching[0]["hasPrivateVerificationDetails"] is True

    # Other visitor inspecting detail must NOT receive privateDetails
    other_detail = client.get(f"/api/reports/{report_id}", headers=other_headers)
    assert other_detail.status_code == 200
    assert "privateDetails" not in other_detail.json()


def test_open_access_moderation_and_status_update():
    admin_list = client.get("/api/admin/reports")
    assert admin_list.status_code == 200
    assert len(admin_list.json()) >= 1
    target_id = admin_list.json()[0]["reportId"]

    mod_resp = client.patch(
        f"/api/admin/reports/{target_id}/moderate",
        json={"status": "under_review"},
    )
    assert mod_resp.status_code == 200
    assert mod_resp.json()["status"] == "under_review"
