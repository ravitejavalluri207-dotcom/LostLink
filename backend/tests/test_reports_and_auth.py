"""Tests for authentication, report submission, privacy boundaries, and RBAC."""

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


def _demo_login(email: str, name: str, role: str = "user") -> tuple[str, dict]:
    resp = client.post(
        "/api/auth/demo-login",
        json={"email": email, "displayName": name, "role": role, "organisationId": "campus-main"},
    )
    assert resp.status_code == 200
    data = resp.json()
    return data["token"], data["user"]


def test_register_login_and_me():
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "newstudent@northgate.edu",
            "password": "password123",
            "displayName": "Priya Patel",
            "role": "user",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["token"]

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "newstudent@northgate.edu"
    assert me.json()["role"] == "user"


def test_unauthenticated_cannot_create_report_or_view_admin():
    resp = client.get("/api/admin/reports")
    assert resp.status_code == 401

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
    assert post_resp.status_code == 401


def test_found_report_hides_private_details_in_public_api():
    finder_token, _ = _demo_login("finder1@northgate.edu", "Sam Finder", "finder")
    other_token, _ = _demo_login("other@northgate.edu", "Other User", "user")

    create_resp = client.post(
        "/api/reports/found",
        headers={"Authorization": f"Bearer {finder_token}"},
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

    # Non-owner user inspecting detail must NOT receive privateDetails
    other_detail = client.get(
        f"/api/reports/{report_id}",
        headers={"Authorization": f"Bearer {other_token}"},
    )
    assert other_detail.status_code == 200
    assert "privateDetails" not in other_detail.json()


def test_rbac_admin_review_and_ownership_checks():
    user_token, _ = _demo_login("student@northgate.edu", "Student A", "user")
    admin_token, _ = _demo_login("security@northgate.edu", "Campus Security Desk", "org_admin")

    # Regular user cannot access admin queue
    forbidden = client.get(
        "/api/admin/reports",
        headers={"Authorization": f"Bearer {user_token}"},
    )
    assert forbidden.status_code == 403

    # Org admin can list and moderate campus reports
    admin_list = client.get(
        "/api/admin/reports",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert admin_list.status_code == 200
    assert len(admin_list.json()) >= 1
    target_id = admin_list.json()[0]["reportId"]

    mod_resp = client.patch(
        f"/api/admin/reports/{target_id}/moderate",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"status": "under_review"},
    )
    assert mod_resp.status_code == 200
    assert mod_resp.json()["status"] == "under_review"
