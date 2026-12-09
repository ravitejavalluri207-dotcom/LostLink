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
        self.firebase_service_account_json: str = os.getenv("FIREBASE_SERVICE_ACCOUNT_JSON", "")
        self.cloudinary_cloud_name: str = os.getenv("CLOUDINARY_CLOUD_NAME", "")
        self.cloudinary_api_key: str = os.getenv("CLOUDINARY_API_KEY", "")
        self.cloudinary_api_secret: str = os.getenv("CLOUDINARY_API_SECRET", "")

    @property
    def is_vercel(self) -> bool:
        return bool(os.getenv("VERCEL"))

    @property
    def cors_origins(self) -> list[str]:
        """Parse comma-separated allowed frontend origins plus Vercel deployment URLs."""
        origins = [o.strip() for o in self.frontend_url.split(",") if o.strip()]
        if "http://localhost:5173" in origins and "http://127.0.0.1:5173" not in origins:
            origins.append("http://127.0.0.1:5173")
        for env_key in ("VERCEL_URL", "VERCEL_BRANCH_URL", "VERCEL_PROJECT_PRODUCTION_URL"):
            host = os.getenv(env_key, "").strip()
            if host:
                url = host if host.startswith("https://") else f"https://{host}"
                if url not in origins:
                    origins.append(url)
        return origins

    @property
    def service_status(self) -> dict[str, bool]:
        """Report whether external service credentials are configured."""
        has_sa_file = bool(
            self.firebase_service_account_path
            and Path(self.firebase_service_account_path).exists()
        )
        has_sa_json = bool(self.firebase_service_account_json.strip())
        return {
            "firebase": bool(self.firebase_project_id),
            "firestore": bool(self.firebase_project_id and (has_sa_file or has_sa_json)),
            "gemini": bool(self.gemini_api_key),
            "cloudinary": bool(
                self.cloudinary_cloud_name
                and self.cloudinary_api_key
                and self.cloudinary_api_secret
            ),
        }

    @property
    def is_demo_mode(self) -> bool:
        """Return True when no external cloud service credentials are configured."""
        return not (
            self.service_status["firestore"]
            or self.service_status["gemini"]
            or self.service_status["cloudinary"]
        )


settings = Settings()
