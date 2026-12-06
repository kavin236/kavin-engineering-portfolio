"""FastAPI dependencies enforcing server-side admin authentication and CSRF verification."""

from __future__ import annotations

import hmac
from dataclasses import dataclass

import jwt
from fastapi import Depends, HTTPException, Request, status

from .config import get_settings
from .database import get_db
from .security import decode_admin_session_token, utc_now_iso


@dataclass(frozen=True)
class AdminPrincipal:
    username: str
    jti: str


def require_admin(request: Request) -> AdminPrincipal:
    """Validate HttpOnly JWT cookie, revocation status, and double-submit CSRF header."""
    settings = get_settings()
    token = request.cookies.get(settings.cookie_name)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Administrator authentication required.",
        )

    try:
        payload = decode_admin_session_token(token)
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Administrator session expired. Please sign in again.",
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid administrator session.",
        )

    jti = str(payload.get("jti", ""))
    username = str(payload.get("sub", ""))
    token_csrf = str(payload.get("csrf", ""))

    # Enforce CSRF verification on all state-changing requests
    if request.method.upper() in {"POST", "PUT", "PATCH", "DELETE"}:
        header_csrf = request.headers.get("x-csrf-token", "")
        cookie_csrf = request.cookies.get(settings.csrf_cookie_name, "")
        if (
            not header_csrf
            or not cookie_csrf
            or not hmac.compare_digest(header_csrf, token_csrf)
            or not hmac.compare_digest(cookie_csrf, token_csrf)
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="CSRF security verification failed.",
            )

    with get_db() as conn:
        revoked = conn.execute(
            "SELECT 1 FROM revoked_sessions WHERE jti = ?", (jti,)
        ).fetchone()
        if revoked:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Session has been revoked.",
            )
        # Ensure clean removal of expired revocations occasionally
        conn.execute(
            "DELETE FROM revoked_sessions WHERE expires_at < ?", (utc_now_iso(),)
        )

    return AdminPrincipal(username=username, jti=jti)
