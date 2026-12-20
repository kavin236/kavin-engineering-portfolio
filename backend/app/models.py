"""Pydantic request and response models for portfolio and admin APIs."""

from __future__ import annotations

from pydantic import BaseModel, Field, field_validator


class LoginRequest(BaseModel):
    username: str = Field(..., min_length=1, max_length=100)
    password: str = Field(..., min_length=1, max_length=256)
    website: str = Field(default="", max_length=128)  # Honeypot against automated bots


class RecoveryRequest(BaseModel):
    username: str = Field(default="", max_length=100)
    email: str = Field(default="", max_length=200)


class RecoveryConfirmRequest(BaseModel):
    token: str = Field(..., min_length=6, max_length=256)
    new_password: str = Field(..., min_length=8, max_length=256)


class PasswordChangeRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=256)
    new_password: str = Field(..., min_length=8, max_length=256)


def _validate_safe_url(value: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        return ""
    lower = cleaned.lower()
    if lower.startswith(("https://", "http://", "/")):
        return cleaned
    raise ValueError("URLs must start with https://, http://, or /")


class AboutUpdateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    headline: str = Field(..., min_length=1, max_length=250)
    description: str = Field(..., min_length=1, max_length=600)
    institution: str = Field(..., min_length=1, max_length=200)
    degree: str = Field(..., min_length=1, max_length=200)
    academic_year: str = Field(..., min_length=1, max_length=80)
    about_intro: str = Field(..., min_length=1, max_length=2500)
    about_highlights: list[str] = Field(default_factory=list, max_length=15)
    github_url: str = Field(..., min_length=1, max_length=300)
    linkedin_url: str = Field(..., min_length=1, max_length=300)
    public_email: str = Field(default="", max_length=200)
    contact_message: str = Field(..., min_length=1, max_length=800)

    @field_validator("github_url", "linkedin_url")
    @classmethod
    def check_urls(cls, value: str) -> str:
        return _validate_safe_url(value)


class ProjectPayload(BaseModel):
    slug: str = Field(..., min_length=2, max_length=120)
    title: str = Field(..., min_length=2, max_length=160)
    category: str = Field(..., min_length=2, max_length=80)
    badge: str = Field(default="", max_length=80)
    summary: str = Field(..., min_length=5, max_length=1000)
    working_principle: str = Field(..., min_length=5, max_length=3000)
    applications: list[str] = Field(default_factory=list, max_length=15)
    technologies: list[str] = Field(default_factory=list, max_length=20)
    context_note: str = Field(default="", max_length=400)
    image_url: str = Field(default="", max_length=500)
    repo_url: str = Field(default="", max_length=400)
    demo_url: str = Field(default="", max_length=400)
    is_concept: bool = False
    display_order: int = 0

    @field_validator("slug")
    @classmethod
    def clean_slug(cls, value: str) -> str:
        return value.strip().lower().replace(" ", "-")


class CertificatePayload(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    issuer: str = Field(default="", max_length=200)
    category: str = Field(..., min_length=2, max_length=100)
    issued_date: str = Field(default="", max_length=80)
    linkedin_post_url: str = Field(default="", max_length=400)
    website_url: str = Field(default="", max_length=400)
    repo_url: str = Field(default="", max_length=400)
    description: str = Field(default="", max_length=800)
    image_url: str = Field(default="", max_length=500)
    verified_note: str = Field(default="", max_length=300)
    display_order: int = 0

    @field_validator("image_url", "linkedin_post_url", "website_url", "repo_url")
    @classmethod
    def check_cert_urls(cls, value: str) -> str:
        return _validate_safe_url(value)


class SkillPayload(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    category: str = Field(..., min_length=2, max_length=100)
    level: str = Field(..., min_length=2, max_length=60)
    notes: str = Field(default="", max_length=300)
    display_order: int = 0


class ActivityPayload(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    topic_type: str = Field(..., min_length=2, max_length=80)
    summary: str = Field(..., min_length=4, max_length=800)
    linkedin_post_url: str = Field(default="", max_length=400)
    date_label: str = Field(default="", max_length=80)
    display_order: int = 0


class AchievementPayload(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    category: str = Field(..., min_length=2, max_length=100)
    summary: str = Field(..., min_length=4, max_length=800)
    context: str = Field(default="", max_length=300)
    website_url: str = Field(default="", max_length=400)
    repo_url: str = Field(default="", max_length=400)
    display_order: int = 0

    @field_validator("website_url", "repo_url")
    @classmethod
    def check_achievement_urls(cls, value: str) -> str:
        return _validate_safe_url(value)
