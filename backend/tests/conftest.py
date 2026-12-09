"""Pytest configuration isolating unit tests from live .env cloud credentials."""

import pytest

from app.config import settings


@pytest.fixture(autouse=True)
def force_isolated_test_settings(monkeypatch):
    monkeypatch.setattr(settings, "gemini_api_key", "")
    monkeypatch.setattr(settings, "firebase_project_id", "")
    monkeypatch.setattr(settings, "firebase_service_account_path", "")
    monkeypatch.setattr(settings, "firebase_service_account_json", "")
    monkeypatch.setattr(settings, "cloudinary_cloud_name", "")
    monkeypatch.setattr(settings, "cloudinary_api_key", "")
    monkeypatch.setattr(settings, "cloudinary_api_secret", "")
    yield
