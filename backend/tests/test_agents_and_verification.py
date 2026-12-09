"""Tests for LangGraph agent workflow runs, private ownership verification, and safe handover."""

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


def test_langgraph_workflow_runs_and_persists_node_telemetry():
    token = _demo_login("aarav@northgate.edu", "Aarav Sharma", "user")
    now = datetime.now(timezone.utc).isoformat()

    create_resp = client.post(
        "/api/reports/lost",
        headers={"Authorization": f"Bearer {token}"},
        data={
            "category": "Backpack / Bag",
            "title": "Black Canvas Backpack",
            "publicDescription": "Lost a black canvas backpack near the campus library.",
            "venueName": "Central Campus Library",
            "locationType": "campus",
            "occurredAt": now,
        },
    )
    assert create_resp.status_code == 201
    report = create_resp.json()
    assert report["imageAttributes"]["source"] == "demo_deterministic"

    runs_resp = client.get(
        "/api/agents/runs",
        headers={"Authorization": f"Bearer {token}"},
        params={"reportId": report["reportId"]},
    )
    assert runs_resp.status_code == 200
    runs = runs_resp.json()
    assert len(runs) == 1
    run = runs[0]
    assert run["workflowStatus"] == "completed"
    assert set(run["nodeStatuses"].keys()) == {
        "validate",
        "image_intelligence",
        "smart_matching",
        "location_intelligence",
        "persist_matches",
        "notification",
    }

    single_run = client.get(
        f"/api/agents/runs/{run['runId']}",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert single_run.status_code == 200
    assert single_run.json()["runId"] == run["runId"]


def test_verification_never_leaks_answers_and_routes_through_admin_before_return():
    owner_token = _demo_login("aarav@northgate.edu", "Aarav Sharma", "user")
    admin_token = _demo_login("security@northgate.edu", "Campus Security Desk", "org_admin")

    # Trigger matching on seeded backpack pair
    run_matches = client.post(
        "/api/matches/run",
        headers={"Authorization": f"Bearer {owner_token}"},
    ).json()
    backpack_match = next(
        m for m in run_matches if m["lostReportId"] == "rep-lost-backpack-1"
    )
    match_id = backpack_match["matchId"]

    # Fetch verification questions — must NOT leak 'calculus' or 'silver keychain'
    ver_resp = client.get(
        f"/api/matches/{match_id}/verification",
        headers={"Authorization": f"Bearer {owner_token}"},
    )
    assert ver_resp.status_code == 200
    ver = ver_resp.json()
    assert ver["reviewStatus"] == "awaiting_answers"
    prompts_text = " ".join(q["prompt"] for q in ver["questions"]).lower()
    assert "calculus" not in prompts_text
    assert "keychain" not in prompts_text

    # Handover confirmation BEFORE admin approval must fail
    premature_handover = client.post(
        f"/api/matches/{match_id}/handover/confirm",
        headers={"Authorization": f"Bearer {owner_token}"},
    )
    assert premature_handover.status_code == 409

    # Submit wrong answer first -> routed to human_review_required
    wrong_submit = client.post(
        f"/api/matches/{match_id}/verify",
        headers={"Authorization": f"Bearer {owner_token}"},
        json={
            "answers": [
                {"questionId": "q_identifying_marks", "answer": "red dragon sticker"},
                {"questionId": "q_contents_or_accessories", "answer": "umbrella only"},
            ]
        },
    )
    assert wrong_submit.status_code == 200
    assert wrong_submit.json()["reviewStatus"] == "human_review_required"
    assert wrong_submit.json()["attempts"] == 1

    # Submit accurate private answer -> moves to ready_for_approval (NOT silently approved)
    good_submit = client.post(
        f"/api/matches/{match_id}/verify",
        headers={"Authorization": f"Bearer {owner_token}"},
        json={
            "answers": [
                {"questionId": "q_identifying_marks", "answer": "silver keychain engraved A.S."},
                {"questionId": "q_contents_or_accessories", "answer": "blue spiral calculus notebook"},
            ]
        },
    )
    assert good_submit.status_code == 200
    assert good_submit.json()["reviewStatus"] == "ready_for_approval"
    assert good_submit.json()["attempts"] == 2
    verification_id = good_submit.json()["verificationId"]

    # Regular user cannot access admin verification review queue
    assert (
        client.get(
            "/api/admin/verifications",
            headers={"Authorization": f"Bearer {owner_token}"},
        ).status_code
        == 403
    )

    # Admin inspects queue and approves
    admin_queue = client.get(
        "/api/admin/verifications",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert admin_queue.status_code == 200
    assert any(v["verificationId"] == verification_id for v in admin_queue.json())

    decision = client.post(
        f"/api/admin/verifications/{verification_id}/decision",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "decision": "approved",
            "safeHandoverLocation": "Northgate Campus Security Desk",
            "reviewNote": "Private details verified.",
        },
    )
    assert decision.status_code == 200
    assert decision.json()["reviewStatus"] == "approved"

    # Claimant confirms safe handover -> match & reports marked returned
    confirm = client.post(
        f"/api/matches/{match_id}/handover/confirm",
        headers={"Authorization": f"Bearer {owner_token}"},
    )
    assert confirm.status_code == 200
    updated_match = client.get(
        f"/api/matches/{match_id}",
        headers={"Authorization": f"Bearer {owner_token}"},
    ).json()
    assert updated_match["status"] == "returned"
    assert updated_match["lostReport"]["status"] == "returned"
    assert updated_match["foundReport"]["status"] == "returned"


def test_verification_attempt_limit_enforced():
    owner_token = _demo_login("aarav@northgate.edu", "Aarav Sharma", "user")
    matches = client.post(
        "/api/matches/run",
        headers={"Authorization": f"Bearer {owner_token}"},
    ).json()
    match_id = matches[0]["matchId"]

    for _ in range(3):
        resp = client.post(
            f"/api/matches/{match_id}/verify",
            headers={"Authorization": f"Bearer {owner_token}"},
            json={"answers": [{"questionId": "q_identifying_marks", "answer": "unrelated guess"}]},
        )
        assert resp.status_code == 200

    fourth = client.post(
        f"/api/matches/{match_id}/verify",
        headers={"Authorization": f"Bearer {owner_token}"},
        json={"answers": [{"questionId": "q_identifying_marks", "answer": "another guess"}]},
    )
    assert fourth.status_code == 429
