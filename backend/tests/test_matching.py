"""Tests for baseline deterministic matching, scoring explanations, and privacy boundaries."""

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


def _demo_login(email: str, name: str, role: str = "user") -> str:
    resp = client.post(
        "/api/auth/demo-login",
        json={"email": email, "displayName": name, "role": role, "organisationId": "campus-main"},
    )
    assert resp.status_code == 200
    return resp.json()["token"]


def test_seeded_campus_backpack_and_public_bottle_produce_ranked_matches():
    token = _demo_login("aarav@northgate.edu", "Aarav Sharma", "user")

    run_resp = client.post(
        "/api/matches/run",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert run_resp.status_code == 200
    matches = run_resp.json()
    assert len(matches) >= 2

    # Verify ranked order descending and explainable structure
    scores = [m["totalScore"] for m in matches]
    assert scores == sorted(scores, reverse=True)

    for match in matches:
        assert match["totalScore"] >= 35.0
        assert match["triageBand"] in {"high", "medium", "low"}
        assert len(match["reasons"]) >= 4
        assert set(match["componentScores"].keys()) == {
            "imageSimilarity",
            "descriptionSimilarity",
            "categoryAgreement",
            "locationRelevance",
            "timeRelevance",
        }
        # Privacy: privateDetails and exact coordinates must NEVER appear in match response
        assert "privateDetails" not in match["lostReport"]
        assert "privateDetails" not in match["foundReport"]
        assert "coordinates" not in match["lostReport"]
        assert "coordinates" not in match["foundReport"]


def test_creating_opposite_report_auto_discovers_match_without_duplicates():
    owner_token = _demo_login("owner2@northgate.edu", "Owner Two", "user")
    finder_token = _demo_login("finder2@northgate.edu", "Finder Two", "finder")
    now = datetime.now(timezone.utc).isoformat()

    lost_resp = client.post(
        "/api/reports/lost",
        headers={"Authorization": f"Bearer {owner_token}"},
        data={
            "category": "Electronics",
            "title": "Silver Noise Cancelling Headphones",
            "publicDescription": "Lost silver over-ear wireless headphones in the Student Union lounge.",
            "venueName": "Student Union Lounge",
            "locationType": "campus",
            "lat": "17.4450",
            "lng": "78.3495",
            "occurredAt": now,
        },
    )
    assert lost_resp.status_code == 201
    lost_id = lost_resp.json()["reportId"]

    found_resp = client.post(
        "/api/reports/found",
        headers={"Authorization": f"Bearer {finder_token}"},
        data={
            "category": "Electronics",
            "title": "Wireless Over-Ear Silver Headphones Found",
            "publicDescription": "Found silver wireless headphones left on sofa in Student Union.",
            "privateDetails": "Small scratch on left earcup and braided red aux cable inside case.",
            "venueName": "Student Union Second Floor",
            "locationType": "campus",
            "lat": "17.4452",
            "lng": "78.3496",
            "occurredAt": now,
        },
    )
    assert found_resp.status_code == 201
    found_id = found_resp.json()["reportId"]

    # Auto-matching should have created the candidate lead
    list_resp = client.get(
        "/api/matches",
        headers={"Authorization": f"Bearer {owner_token}"},
        params={"reportId": lost_id},
    )
    assert list_resp.status_code == 200
    results = list_resp.json()
    assert len(results) == 1
    assert results[0]["foundReportId"] == found_id
    assert results[0]["componentScores"]["categoryAgreement"] == 100.0
    assert results[0]["componentScores"]["locationRelevance"] > 70.0
    assert "privateDetails" not in results[0]["foundReport"]

    # Re-running matching must upsert (not duplicate) the match and notifications
    notif_before = client.get(
        "/api/notifications",
        headers={"Authorization": f"Bearer {owner_token}"},
    ).json()
    rerun = client.post(
        "/api/matches/run",
        headers={"Authorization": f"Bearer {owner_token}"},
        json={"reportId": lost_id},
    )
    assert rerun.status_code == 200
    after_list = client.get(
        "/api/matches",
        headers={"Authorization": f"Bearer {owner_token}"},
        params={"reportId": lost_id},
    ).json()
    assert len(after_list) == 1

    notif_after = client.get(
        "/api/notifications",
        headers={"Authorization": f"Bearer {owner_token}"},
    ).json()
    assert len(notif_after) == len(notif_before)


def test_unrelated_category_does_not_create_false_match():
    owner_token = _demo_login("eyewear@northgate.edu", "Eyewear Owner", "user")
    now = datetime.now(timezone.utc).isoformat()

    lost_resp = client.post(
        "/api/reports/lost",
        headers={"Authorization": f"Bearer {owner_token}"},
        data={
            "category": "Eyewear",
            "title": "Black Frame Reading Glasses",
            "publicDescription": "Misplaced rectangular black reading glasses in hard case.",
            "venueName": "Central Campus Library",
            "locationType": "campus",
            "occurredAt": now,
        },
    )
    assert lost_resp.status_code == 201
    lost_id = lost_resp.json()["reportId"]

    matches = client.get(
        "/api/matches",
        headers={"Authorization": f"Bearer {owner_token}"},
        params={"reportId": lost_id},
    ).json()
    assert matches == []
