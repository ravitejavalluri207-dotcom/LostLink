"""Validation tests for Vercel multi-service configuration and serverless runtime compatibility."""

import importlib
import json
from pathlib import Path

from app.config import Settings
from app.services import demo_store, storage_service


def test_vercel_json_multi_service_layout():
    root_dir = Path(__file__).resolve().parents[2]
    vercel_file = root_dir / "vercel.json"
    assert vercel_file.exists()

    cfg = json.loads(vercel_file.read_text(encoding="utf-8"))
    assert "services" in cfg and "rewrites" in cfg

    # Services mode forbids top-level build/runtime keys
    for forbidden in (
        "functions",
        "installCommand",
        "buildCommand",
        "devCommand",
        "ignoreCommand",
        "outputDirectory",
        "framework",
    ):
        assert forbidden not in cfg

    backend = cfg["services"]["backend"]
    assert backend["root"] == "backend"
    assert backend["framework"] == "fastapi"
    module_path, attr_name = backend["entrypoint"].split(":")
    mod = importlib.import_module(module_path)
    assert hasattr(mod, attr_name)

    frontend = cfg["services"]["frontend"]
    assert frontend["root"] == "frontend"
    assert frontend["framework"] == "vite"

    rewrites = cfg["rewrites"]
    assert rewrites[0] == {"source": "/api/(.*)", "destination": {"service": "backend"}}
    assert rewrites[-1] == {"source": "/(.*)", "destination": {"service": "frontend"}}


def test_vercel_serverless_tmp_paths_and_env(monkeypatch):
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.delenv("LOSTLINK_DEMO_DB_PATH", raising=False)
    monkeypatch.setenv("VERCEL_URL", "lostlink-preview.vercel.app")
    monkeypatch.setenv("FIREBASE_PROJECT_ID", "lostlink-68b05")
    monkeypatch.setenv("FIREBASE_SERVICE_ACCOUNT_JSON", '{"type":"service_account"}')

    assert str(demo_store._default_db_path()).replace("\\", "/").startswith("/tmp/")
    assert str(storage_service._default_uploads_dir()).replace("\\", "/").startswith("/tmp/")

    runtime_settings = Settings()
    assert "https://lostlink-preview.vercel.app" in runtime_settings.cors_origins
    assert runtime_settings.service_status["firestore"] is True
