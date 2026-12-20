"""Secure server-side admin authentication, lockout enforcement, and recovery."""

from __future__ import annotations

import hmac
import secrets
import time
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status

from ..config import get_settings
from ..database import get_db
from ..deps import AdminPrincipal, require_admin
from ..email_service import send_recovery_email, send_three_attempt_security_alert
from ..models import LoginRequest, RecoveryConfirmRequest, RecoveryRequest
from ..rate_limit import (
    check_and_record_ip_rate_limit,
    extract_client_ip,
    extract_user_agent,
    get_lockout_status,
    log_security_event,
    mask_ip,
    record_failed_login,
    reset_login_failures,
)
from ..security import (
    create_admin_session_token,
    decode_admin_session_token,
    hash_password,
    hash_token,
    utc_now,
    utc_now_iso,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _enforce_min_delay(start_perf: float, min_ms: int) -> None:
    elapsed_ms = (time.perf_counter() - start_perf) * 1000.0
    remaining = min_ms - elapsed_ms
    if remaining > 0:
        time.sleep(remaining / 1000.0)


@router.get("/status")
def auth_status() -> dict:
    """Return server-side lockout status and whether admin credentials are configured."""
    settings = get_settings()
    with get_db() as conn:
        status_data = get_lockout_status(conn)
        cred = conn.execute(
            "SELECT username, password_hash FROM admin_credentials WHERE id = 1"
        ).fetchone()
    status_data["configured"] = bool(cred and cred["password_hash"])
    status_data["email_configured"] = bool(
        settings.resend_api_key
        or (settings.smtp_host and settings.smtp_user and settings.smtp_pass)
    )
    return status_data


@router.get("/me")
def get_current_admin(request: Request, principal: AdminPrincipal = Depends(require_admin)) -> dict:
    settings = get_settings()
    csrf_cookie = request.cookies.get(settings.csrf_cookie_name, "")
    return {
        "authenticated": True,
        "username": principal.username,
        "csrf_token": csrf_cookie,
    }


@router.post("/login")
def admin_login(payload: LoginRequest, request: Request, response: Response) -> dict:
    settings = get_settings()
    start_perf = time.perf_counter()
    ip_address = extract_client_ip(request)
    user_agent = extract_user_agent(request)

    error_status: int | None = None
    error_detail: dict | str | None = None
    error_headers: dict[str, str] | None = None
    authenticated_username: str | None = None

    # Commit security state mutations cleanly before raising any HTTP error response
    with get_db() as conn:
        allowed, retry_after = check_and_record_ip_rate_limit(
            conn, ip_address, "auth_login"
        )
        if not allowed:
            log_security_event(
                conn,
                "RATE_LIMIT_BLOCKED",
                "Login rate limit exceeded",
                ip_address=mask_ip(ip_address),
                user_agent=user_agent,
            )
            error_status = status.HTTP_429_TOO_MANY_REQUESTS
            error_detail = f"Too many login requests. Please wait {retry_after} seconds."
            error_headers = {"Retry-After": str(retry_after)}
        else:
            lock_state = get_lockout_status(conn)
            if lock_state["locked"]:
                error_status = status.HTTP_423_LOCKED
                error_detail = {
                    "message": "Administrator login is temporarily locked due to consecutive failed attempts.",
                    **lock_state,
                }
            else:
                cred = conn.execute(
                    "SELECT username, password_hash FROM admin_credentials WHERE id = 1"
                ).fetchone()
                if not cred or not cred["password_hash"]:
                    error_status = status.HTTP_503_SERVICE_UNAVAILABLE
                    error_detail = "Administrator password has not been configured on the server yet."
                else:
                    honeypot_tripped = bool(payload.website.strip())
                    username_match = hmac.compare_digest(
                        payload.username.strip().casefold(),
                        str(cred["username"]).strip().casefold(),
                    )
                    password_ok = (
                        not honeypot_tripped
                        and username_match
                        and verify_password(payload.password, str(cred["password_hash"]))
                    )

                    if not password_ok:
                        updated_lock, should_alert = record_failed_login(
                            conn, ip_address, user_agent
                        )
                        if should_alert:
                            send_three_attempt_security_alert(
                                conn,
                                attempt_count=updated_lock["consecutive_failures"],
                                ip_address=ip_address,
                                user_agent=user_agent,
                            )
                        if updated_lock["locked"]:
                            error_status = status.HTTP_423_LOCKED
                            error_detail = {
                                "message": "Three consecutive incorrect login attempts detected. Login is temporarily locked and a security alert has been triggered.",
                                **updated_lock,
                            }
                        else:
                            error_status = status.HTTP_401_UNAUTHORIZED
                            error_detail = {
                                "message": "Invalid administrator credentials.",
                                **updated_lock,
                            }
                    else:
                        reset_login_failures(conn)
                        log_security_event(
                            conn,
                            event_type="LOGIN_SUCCESS",
                            details="Administrator authenticated successfully",
                            ip_address=mask_ip(ip_address),
                            user_agent=user_agent,
                        )
                        authenticated_username = str(cred["username"])

    _enforce_min_delay(start_perf, settings.min_auth_response_ms)

    if error_status is not None:
        raise HTTPException(
            status_code=error_status,
            detail=error_detail,
            headers=error_headers,
        )

    assert authenticated_username is not None
    token, csrf_token, _ = create_admin_session_token(authenticated_username)
    cookie_kwargs = {
        "max_age": settings.session_ttl_seconds,
        "path": "/",
        "secure": settings.cookie_secure,
        "samesite": settings.cookie_samesite,
    }
    response.set_cookie(
        key=settings.cookie_name,
        value=token,
        httponly=True,
        **cookie_kwargs,
    )
    response.set_cookie(
        key=settings.csrf_cookie_name,
        value=csrf_token,
        httponly=False,
        **cookie_kwargs,
    )
    return {
        "authenticated": True,
        "username": authenticated_username,
        "csrf_token": csrf_token,
    }


@router.post("/logout")
def admin_logout(request: Request, response: Response) -> dict:
    settings = get_settings()
    token = request.cookies.get(settings.cookie_name)
    if token:
        try:
            payload = decode_admin_session_token(token)
            jti = str(payload.get("jti", ""))
            exp_ts = int(payload.get("exp", 0))
            expires_iso = utc_now().isoformat()
            if exp_ts:
                expires_iso = datetime.fromtimestamp(exp_ts, tz=timezone.utc).isoformat()
            if jti:
                with get_db() as conn:
                    conn.execute(
                        "INSERT OR IGNORE INTO revoked_sessions (jti, expires_at) VALUES (?, ?)",
                        (jti, expires_iso),
                    )
                    log_security_event(
                        conn,
                        event_type="LOGOUT",
                        details="Administrator signed out",
                        ip_address=mask_ip(extract_client_ip(request)),
                        user_agent=extract_user_agent(request),
                    )
        except Exception:
            pass

    response.delete_cookie(settings.cookie_name, path="/")
    response.delete_cookie(settings.csrf_cookie_name, path="/")
    return {"authenticated": False}


@router.post("/recovery-request")
def request_admin_recovery(payload: RecoveryRequest, request: Request) -> dict:
    """Issue a one-time 6-digit verification code exclusively to the registered admin email."""
    settings = get_settings()
    ip_address = extract_client_ip(request)
    user_agent = extract_user_agent(request)
    rate_error: str | None = None
    email_configured = bool(
        settings.resend_api_key
        or (settings.smtp_host and settings.smtp_user and settings.smtp_pass)
    )
    delivery_status: str | None = None

    with get_db() as conn:
        allowed, retry_after = check_and_record_ip_rate_limit(
            conn,
            ip_address,
            "auth_recovery",
            max_requests=3,
            window_seconds=600,
        )
        if not allowed:
            rate_error = f"Recovery rate limit reached. Try again in {retry_after} seconds."
        else:
            cred = conn.execute(
                "SELECT username FROM admin_credentials WHERE id = 1"
            ).fetchone()
            entered_email = payload.email.strip().casefold()
            entered_username = payload.username.strip().casefold()

            email_matches = bool(
                entered_email
                and settings.alert_email
                and hmac.compare_digest(
                    entered_email, settings.alert_email.strip().casefold()
                )
            )
            username_matches = bool(
                entered_username
                and cred
                and hmac.compare_digest(
                    entered_username, str(cred["username"]).strip().casefold()
                )
            )

            if email_matches or username_matches:
                raw_code = f"{secrets.randbelow(1_000_000):06d}"
                expires_at = (utc_now() + timedelta(minutes=15)).isoformat()
                conn.execute("UPDATE recovery_tokens SET used = 1 WHERE used = 0")
                conn.execute(
                    """
                    INSERT INTO recovery_tokens (token_hash, expires_at, used, created_at)
                    VALUES (?, ?, 0, ?)
                    """,
                    (hash_token(raw_code), expires_at, utc_now_iso()),
                )
                email_res = send_recovery_email(conn, raw_code)
                delivery_status = email_res.get("delivery_status")
                log_security_event(
                    conn,
                    event_type="RECOVERY_REQUESTED",
                    details="Administrator 6-digit recovery code issued to registered email",
                    ip_address=mask_ip(ip_address),
                    user_agent=user_agent,
                )

    if rate_error:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=rate_error)

    if not email_configured:
        return {
            "email_configured": False,
            "email_delivered": False,
            "message": "Recovery instructions generated on the server, but external SMTP / Resend email delivery is not configured on the backend yet.",
        }

    return {
        "email_configured": True,
        "email_delivered": delivery_status in ("sent_resend", "sent_smtp"),
        "message": "If the registered email or username matches, recovery instructions and a 6-digit verification code have been sent to your email.",
    }


@router.post("/recovery-confirm")
def confirm_admin_recovery(payload: RecoveryConfirmRequest, request: Request) -> dict:
    """Verify one-time recovery token, rotate admin password hash, and clear lockouts."""
    ip_address = extract_client_ip(request)
    user_agent = extract_user_agent(request)
    token_digest = hash_token(payload.token.strip())

    error_status: int | None = None
    error_detail: str | None = None

    with get_db() as conn:
        allowed, retry_after = check_and_record_ip_rate_limit(
            conn, ip_address, "auth_recovery_confirm", max_requests=5, window_seconds=600
        )
        if not allowed:
            error_status = status.HTTP_429_TOO_MANY_REQUESTS
            error_detail = f"Too many recovery attempts. Wait {retry_after} seconds."
        else:
            row = conn.execute(
                "SELECT id, expires_at, used FROM recovery_tokens WHERE token_hash = ?",
                (token_digest,),
            ).fetchone()
            if not row or row["used"] or row["expires_at"] < utc_now_iso():
                log_security_event(
                    conn,
                    event_type="RECOVERY_FAILED",
                    details="Invalid or expired recovery token attempted",
                    ip_address=mask_ip(ip_address),
                    user_agent=user_agent,
                )
                error_status = status.HTTP_400_BAD_REQUEST
                error_detail = "Invalid or expired recovery token."
            else:
                new_hash = hash_password(payload.new_password)
                conn.execute(
                    "UPDATE recovery_tokens SET used = 1 WHERE id = ?",
                    (row["id"],),
                )
                conn.execute(
                    "UPDATE admin_credentials SET password_hash = ?, updated_at = ? WHERE id = 1",
                    (new_hash, utc_now_iso()),
                )
                reset_login_failures(conn)
                log_security_event(
                    conn,
                    event_type="RECOVERY_COMPLETED",
                    details="Admin password reset and lockout cleared via recovery token",
                    ip_address=mask_ip(ip_address),
                    user_agent=user_agent,
                )

    if error_status is not None:
        raise HTTPException(status_code=error_status, detail=error_detail)

    return {"message": "Administrator password updated and account unlocked. You may now sign in."}
