"""End-to-end tests covering all 4 LostLink Demo Scenarios (A, B, C, D)."""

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


def _demo_login(email: str, name: str, role: str = "user") -> str:
    resp = client.post(
        "/api/auth/demo-login",
        json={"email": email, "displayName": name, "role": role, "organisationId": "campus-main"},
    )
    assert resp.status_code == 200
    return resp.json()["token"]


def test_scenario_a_b_c_and_d_end_to_end():
    owner_token = _demo_login("aarav@northgate.edu", "Aarav Sharma", "user")
    admin_token = _demo_login("security@northgate.edu", "Campus Security Desk", "org_admin")

    # Run matching over seeded reports
    matches = client.post(
        "/api/matches/run",
        headers={"Authorization": f"Bearer {owner_token}"},
    ).json()

    # Scenario A: Lost backpack on campus matches Central Library found backpack higher than Sports Complex decoy
    backpack_matches = [m for m in matches if m["lostReportId"] == "rep-lost-backpack-1"]
    assert len(backpack_matches) == 2
    assert backpack_matches[0]["foundReportId"] == "rep-found-backpack-1"
    assert backpack_matches[0]["totalScore"] > backpack_matches[1]["totalScore"]

    # Scenario B: Lost water bottle at public event matches nearby Transit Gate flask
    bottle_matches = [m for m in matches if m["lostReportId"] == "rep-lost-bottle-1"]
    assert len(bottle_matches) == 1
    assert bottle_matches[0]["foundReportId"] == "rep-found-bottle-1"

    # Scenario C: Visually/categorically similar decoy backpack with wrong private answers must NOT transfer ownership
    decoy_match_id = backpack_matches[1]["matchId"]
    decoy_verify = client.post(
        f"/api/matches/{decoy_match_id}/verify",
        headers={"Authorization": f"Bearer {owner_token}"},
        json={
            "answers": [
                {"questionId": "q_identifying_marks", "answer": "silver keychain engraved A.S."},
                {"questionId": "q_contents_or_accessories", "answer": "calculus notebook"},
            ]
        },
    )
    assert decoy_verify.status_code == 200
    assert decoy_verify.json()["reviewStatus"] == "human_review_required"

    # Scenario D: Uncertain verification is routed to admin review and can be rejected/approved safely
    admin_queue = client.get(
        "/api/admin/verifications",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert admin_queue.status_code == 200
    decoy_ver = next(v for v in admin_queue.json() if v["matchId"] == decoy_match_id)
    reject_resp = client.post(
        f"/api/admin/verifications/{decoy_ver['verificationId']}/decision",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"decision": "rejected", "reviewNote": "Contents mismatch decoy item."},
    )
    assert reject_resp.status_code == 200
    assert reject_resp.json()["reviewStatus"] == "rejected"
