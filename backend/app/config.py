"""Application configuration loaded strictly from environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


def _split_csv(value: str) -> list[str]:
    return [item.strip() for item in value.split(",") if item.strip()]


@dataclass(frozen=True)
class Settings:
    app_name: str = "Kavin M Engineering Portfolio API"
    environment: str = os.getenv("ENVIRONMENT", "development")
    database_path: Path = Path(
        os.getenv("DATABASE_PATH", str(BASE_DIR / "data" / "portfolio.db"))
    )
    uploads_dir: Path = Path(
        os.getenv("UPLOADS_DIR", str(BASE_DIR / "uploads"))
    )

    # Admin identity (password hash MUST NEVER be hardcoded in source code)
    admin_username: str = os.getenv("ADMIN_USERNAME", "Kavin M")
    admin_password_hash: str = os.getenv("ADMIN_PASSWORD_HASH", "")

    # Session, webhook & recovery secrets
    jwt_secret: str = os.getenv("JWT_SECRET", "")
    recovery_secret: str = os.getenv("RECOVERY_SECRET", "")
    webhook_sync_secret: str = os.getenv("WEBHOOK_SYNC_SECRET", "")
    session_ttl_seconds: int = int(os.getenv("SESSION_TTL_SECONDS", str(60 * 60 * 4)))

    # Cookie settings
    cookie_name: str = "portfolio_admin_session"
    csrf_cookie_name: str = "portfolio_csrf_token"
    cookie_secure: bool = os.getenv("COOKIE_SECURE", "false").lower() == "true"
    cookie_samesite: str = os.getenv("COOKIE_SAMESITE", "lax")
    trust_proxy_headers: bool = os.getenv("TRUST_PROXY_HEADERS", "false").lower() == "true"

    # Lockout & rate limiting
    max_failed_attempts: int = int(os.getenv("MAX_FAILED_ATTEMPTS", "3"))
    lockout_seconds: int = int(os.getenv("LOCKOUT_SECONDS", "900"))  # 15 minutes
    ip_rate_limit_window_seconds: int = int(os.getenv("IP_RATE_LIMIT_WINDOW_SECONDS", "60"))
    ip_rate_limit_max_requests: int = int(os.getenv("IP_RATE_LIMIT_MAX_REQUESTS", "10"))
    min_auth_response_ms: int = int(os.getenv("MIN_AUTH_RESPONSE_MS", "250"))

    # Security alert email configuration
    alert_email: str = os.getenv("ALERT_EMAIL", "kavin236k@gmail.com")
    email_from: str = os.getenv("EMAIL_FROM", "Portfolio Security <security@localhost>")
    resend_api_key: str = os.getenv("RESEND_API_KEY", "")
    smtp_host: str = os.getenv("SMTP_HOST", "")
    smtp_port: int = int(os.getenv("SMTP_PORT", "587"))
    smtp_user: str = os.getenv("SMTP_USER", "")
    smtp_pass: str = os.getenv("SMTP_PASS", "")
    smtp_use_tls: bool = os.getenv("SMTP_USE_TLS", "true").lower() == "true"
    max_alerts_per_hour: int = int(os.getenv("MAX_ALERTS_PER_HOUR", "4"))

    # CORS & frontend
    allowed_origins: tuple[str, ...] = tuple(
        _split_csv(
            os.getenv(
                "ALLOWED_ORIGINS",
                "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
            )
        )
    )
    frontend_admin_url: str = os.getenv(
        "FRONTEND_ADMIN_URL", "http://localhost:5173/#/admin"
    )
    github_username: str = os.getenv("GITHUB_USERNAME", "kavin236")


def get_settings() -> Settings:
    """Return freshly evaluated settings (helpful for tests overriding env)."""
    return Settings(
        environment=os.getenv("ENVIRONMENT", "development"),
        database_path=Path(
            os.getenv("DATABASE_PATH", str(BASE_DIR / "data" / "portfolio.db"))
        ),
        uploads_dir=Path(os.getenv("UPLOADS_DIR", str(BASE_DIR / "uploads"))),
        admin_username=os.getenv("ADMIN_USERNAME", "Kavin M"),
        admin_password_hash=os.getenv("ADMIN_PASSWORD_HASH", ""),
        jwt_secret=os.getenv("JWT_SECRET", ""),
        recovery_secret=os.getenv("RECOVERY_SECRET", ""),
        webhook_sync_secret=os.getenv("WEBHOOK_SYNC_SECRET", ""),
        session_ttl_seconds=int(os.getenv("SESSION_TTL_SECONDS", str(60 * 60 * 4))),
        cookie_secure=os.getenv("COOKIE_SECURE", "false").lower() == "true",
        cookie_samesite=os.getenv("COOKIE_SAMESITE", "lax"),
        trust_proxy_headers=os.getenv("TRUST_PROXY_HEADERS", "false").lower() == "true",
        max_failed_attempts=int(os.getenv("MAX_FAILED_ATTEMPTS", "3")),
        lockout_seconds=int(os.getenv("LOCKOUT_SECONDS", "900")),
        ip_rate_limit_window_seconds=int(os.getenv("IP_RATE_LIMIT_WINDOW_SECONDS", "60")),
        ip_rate_limit_max_requests=int(os.getenv("IP_RATE_LIMIT_MAX_REQUESTS", "10")),
        min_auth_response_ms=int(os.getenv("MIN_AUTH_RESPONSE_MS", "250")),
        alert_email=os.getenv("ALERT_EMAIL", "kavin236k@gmail.com"),
        email_from=os.getenv("EMAIL_FROM", "Portfolio Security <security@localhost>"),
        resend_api_key=os.getenv("RESEND_API_KEY", ""),
        smtp_host=os.getenv("SMTP_HOST", ""),
        smtp_port=int(os.getenv("SMTP_PORT", "587")),
        smtp_user=os.getenv("SMTP_USER", ""),
        smtp_pass=os.getenv("SMTP_PASS", ""),
        smtp_use_tls=os.getenv("SMTP_USE_TLS", "true").lower() == "true",
        max_alerts_per_hour=int(os.getenv("MAX_ALERTS_PER_HOUR", "4")),
        allowed_origins=tuple(
            _split_csv(
                os.getenv(
                    "ALLOWED_ORIGINS",
                    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
                )
            )
        ),
        frontend_admin_url=os.getenv(
            "FRONTEND_ADMIN_URL", "http://localhost:5173/#/admin"
        ),
        github_username=os.getenv("GITHUB_USERNAME", "kavin236"),
    )
