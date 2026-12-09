"""Application configuration loaded from environment variables."""

import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()


class Settings:
    """Runtime settings for the LostLink API."""

    def __init__(self) -> None:
        self.app_title: str = "LostLink API"
        self.app_description: str = "AI-powered lost and found platform"
        self.app_version: str = "1.0.0"
        self.frontend_url: str = os.getenv("FRONTEND_URL", "http://localhost:5173")
        self.gemini_api_key: str = os.getenv("GEMINI_API_KEY", "")
        self.gemini_model: str = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
        self.firebase_project_id: str = os.getenv("FIREBASE_PROJECT_ID", "")
        self.firebase_service_account_path: str = os.getenv("FIREBASE_SERVICE_ACCOUNT_PATH", "")
        self.cloudinary_cloud_name: str = os.getenv("CLOUDINARY_CLOUD_NAME", "")
        self.cloudinary_api_key: str = os.getenv("CLOUDINARY_API_KEY", "")
        self.cloudinary_api_secret: str = os.getenv("CLOUDINARY_API_SECRET", "")

    @property
    def cors_origins(self) -> list[str]:
        """Parse comma-separated allowed frontend origins."""
        origins = [o.strip() for o in self.frontend_url.split(",") if o.strip()]
        if "http://localhost:5173" in origins and "http://127.0.0.1:5173" not in origins:
            origins.append("http://127.0.0.1:5173")
        return origins

    @property
    def service_status(self) -> dict[str, bool]:
        """Report whether external service credentials are configured."""
        has_sa = bool(
            self.firebase_service_account_path
            and Path(self.firebase_service_account_path).exists()
        )
        return {
            "firebase": bool(self.firebase_project_id),
            "firestore": bool(self.firebase_project_id and has_sa),
            "gemini": bool(self.gemini_api_key),
            "cloudinary": bool(
                self.cloudinary_cloud_name
                and self.cloudinary_api_key
                and self.cloudinary_api_secret
            ),
        }

    @property
    def is_demo_mode(self) -> bool:
        """Return True when Firebase Auth is not configured."""
        return not self.service_status["firebase"]


settings = Settings()
