"""Pydantic schemas for authentication and user profiles."""

import re
from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field, field_validator

UserRole = Literal["user", "finder", "org_admin", "platform_admin"]
_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _validate_email(value: str) -> str:
    cleaned = value.strip().lower()
    if not _EMAIL_RE.match(cleaned):
        raise ValueError("Invalid email address format.")
    return cleaned


class DemoLoginRequest(BaseModel):
    email: str
    displayName: str = Field(min_length=2, max_length=80)
    role: UserRole = "user"
    organisationId: str | None = None

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        return _validate_email(v)


class RegisterRequest(BaseModel):
    email: str
    password: str = Field(min_length=6, max_length=128)
    displayName: str = Field(min_length=2, max_length=80)
    role: Literal["user", "finder"] = "user"
    organisationId: str | None = None

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        return _validate_email(v)


class LoginRequest(BaseModel):
    email: str
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        return _validate_email(v)


class UserProfile(BaseModel):
    uid: str
    displayName: str
    email: str
    role: UserRole
    organisationIds: list[str] = Field(default_factory=list)
    createdAt: datetime
    accountStatus: str = "active"


class AuthResponse(BaseModel):
    token: str
    mode: Literal["demo", "live"]
    user: UserProfile


class FirebaseSyncRequest(BaseModel):
    displayName: str | None = Field(default=None, max_length=80)
    role: Literal["user", "finder"] = "user"
    organisationId: str | None = "campus-main"
