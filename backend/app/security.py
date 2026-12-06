"""Cryptographic password hashing, JWT session signing, and CSRF helpers."""

from __future__ import annotations

import base64
import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any

import jwt

from .config import get_settings

SCRYPT_N = 16384
SCRYPT_R = 8
SCRYPT_P = 1
SCRYPT_DKLEN = 32


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def utc_now_iso() -> str:
    return utc_now().isoformat()


def hash_password(password: str) -> str:
    """Hash a password with memory-hard scrypt and a random 16-byte salt."""
    if not password or len(password) < 8:
        raise ValueError("Password must be at least 8 characters long.")
    salt = os.urandom(16)
    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=SCRYPT_N,
        r=SCRYPT_R,
        p=SCRYPT_P,
        dklen=SCRYPT_DKLEN,
    )
    salt_b64 = base64.b64encode(salt).decode("ascii")
    hash_b64 = base64.b64encode(derived).decode("ascii")
    return f"scrypt${SCRYPT_N}${SCRYPT_R}${SCRYPT_P}${salt_b64}${hash_b64}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Constant-time verification of a password against a stored scrypt hash."""
    if not password or not stored_hash:
        return False
    try:
        scheme, n_str, r_str, p_str, salt_b64, expected_b64 = stored_hash.split("$")
        if scheme != "scrypt":
            return False
        salt = base64.b64decode(salt_b64.encode("ascii"))
        expected = base64.b64decode(expected_b64.encode("ascii"))
        derived = hashlib.scrypt(
            password.encode("utf-8"),
            salt=salt,
            n=int(n_str),
            r=int(r_str),
            p=int(p_str),
            dklen=len(expected),
        )
        return hmac.compare_digest(derived, expected)
    except Exception:
        return False


def hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def _require_jwt_secret() -> str:
    secret = get_settings().jwt_secret
    if not secret or len(secret) < 24:
        raise RuntimeError(
            "JWT_SECRET environment variable must be configured (>= 24 characters)."
        )
    return secret


def create_admin_session_token(username: str) -> tuple[str, str, str]:
    """Return (jwt_token, csrf_token, jti)."""
    settings = get_settings()
    secret = _require_jwt_secret()
    now = utc_now()
    exp = now + timedelta(seconds=settings.session_ttl_seconds)
    jti = secrets.token_urlsafe(24)
    csrf_token = secrets.token_urlsafe(32)
    payload: dict[str, Any] = {
        "sub": username,
        "role": "admin",
        "jti": jti,
        "csrf": csrf_token,
        "iat": int(now.timestamp()),
        "exp": int(exp.timestamp()),
    }
    token = jwt.encode(payload, secret, algorithm="HS256")
    return token, csrf_token, jti


def decode_admin_session_token(token: str) -> dict[str, Any]:
    secret = _require_jwt_secret()
    payload = jwt.decode(token, secret, algorithms=["HS256"])
    if payload.get("role") != "admin" or not payload.get("sub"):
        raise jwt.InvalidTokenError("Invalid admin token claims")
    return payload
