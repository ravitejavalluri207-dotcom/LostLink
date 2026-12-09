"""Unit tests for Milestone 1 API health and CORS configuration."""

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_endpoint_returns_ok():
    response = client.get("/api/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["message"] == "LostLink API is running"
    assert payload["mode"] in {"demo", "live"}
    assert {"firebase", "firestore", "gemini", "cloudinary"}.issubset(payload["services"].keys())


def test_cors_allows_configured_local_frontend():
    response = client.options(
        "/api/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"
