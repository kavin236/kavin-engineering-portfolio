"""Server-side login lockout, IP rate limiting, and audit logging."""

from __future__ import annotations

import sqlite3
import time
from datetime import datetime, timedelta, timezone

from fastapi import Request

from .config import get_settings
from .security import utc_now, utc_now_iso


def extract_client_ip(request: Request) -> str:
    settings = get_settings()
    if settings.trust_proxy_headers:
        forwarded = request.headers.get("x-forwarded-for", "").strip()
        if forwarded:
            return forwarded.split(",")[0].strip()[:64]
    if request.client and request.client.host:
        return request.client.host[:64]
    return "unknown"


def extract_user_agent(request: Request) -> str:
    return (request.headers.get("user-agent") or "unknown")[:200]


def mask_ip(ip_address: str) -> str:
    if "." in ip_address:
        parts = ip_address.split(".")
        if len(parts) == 4:
            return f"{parts[0]}.{parts[1]}.*.*"
    if ":" in ip_address:
        return ip_address.split(":")[0] + ":****"
    return ip_address


def log_security_event(
    conn: sqlite3.Connection,
    event_type: str,
    details: str,
    ip_address: str = "",
    user_agent: str = "",
) -> None:
    conn.execute(
        """
        INSERT INTO security_audit_logs (event_type, details, ip_address, user_agent, created_at)
        VALUES (?, ?, ?, ?, ?)
        """,
        (event_type, details, ip_address, user_agent, utc_now_iso()),
    )


def check_and_record_ip_rate_limit(
    conn: sqlite3.Connection, ip_address: str, endpoint: str, max_requests: int | None = None, window_seconds: int | None = None
) -> tuple[bool, int]:
    """Sliding-window rate limiter stored in SQLite. Returns (allowed, retry_after_seconds)."""
    settings = get_settings()
    window = window_seconds or settings.ip_rate_limit_window_seconds
    limit = max_requests or settings.ip_rate_limit_max_requests
    now_epoch = time.time()
    cutoff = now_epoch - window

    conn.execute(
        "DELETE FROM rate_limit_events WHERE created_at_epoch < ?",
        (cutoff,),
    )
    row = conn.execute(
        """
        SELECT COUNT(*) AS cnt, MIN(created_at_epoch) AS oldest
        FROM rate_limit_events
        WHERE ip_address = ? AND endpoint = ? AND created_at_epoch >= ?
        """,
        (ip_address, endpoint, cutoff),
    ).fetchone()

    count = int(row["cnt"]) if row else 0
    if count >= limit:
        oldest = float(row["oldest"] or now_epoch)
        retry_after = max(1, int(window - (now_epoch - oldest)))
        return False, retry_after

    conn.execute(
        "INSERT INTO rate_limit_events (ip_address, endpoint, created_at_epoch) VALUES (?, ?, ?)",
        (ip_address, endpoint, now_epoch),
    )
    return True, 0


def get_lockout_status(conn: sqlite3.Connection) -> dict:
    """Return current server-side lockout status for the admin account."""
    settings = get_settings()
    row = conn.execute(
        "SELECT consecutive_failures, locked_until, alert_sent_for_lock FROM login_security_state WHERE id = 1"
    ).fetchone()

    if not row:
        return {
            "locked": False,
            "consecutive_failures": 0,
            "max_attempts": settings.max_failed_attempts,
            "remaining_attempts": settings.max_failed_attempts,
            "remaining_seconds": 0,
            "locked_until": None,
        }

    locked_until_str = row["locked_until"]
    failures = int(row["consecutive_failures"])
    if locked_until_str:
        locked_until_dt = datetime.fromisoformat(locked_until_str)
        if locked_until_dt.tzinfo is None:
            locked_until_dt = locked_until_dt.replace(tzinfo=timezone.utc)
        now = utc_now()
        if locked_until_dt > now:
            remaining_sec = max(1, int((locked_until_dt - now).total_seconds()))
            return {
                "locked": True,
                "consecutive_failures": failures,
                "max_attempts": settings.max_failed_attempts,
                "remaining_attempts": 0,
                "remaining_seconds": remaining_sec,
                "locked_until": locked_until_dt.isoformat(),
            }
        # Lock expired naturally; reset counter cleanly
        conn.execute(
            """
            UPDATE login_security_state
            SET consecutive_failures = 0, locked_until = NULL, alert_sent_for_lock = 0
            WHERE id = 1
            """
        )
        failures = 0

    return {
        "locked": False,
        "consecutive_failures": failures,
        "max_attempts": settings.max_failed_attempts,
        "remaining_attempts": max(0, settings.max_failed_attempts - failures),
        "remaining_seconds": 0,
        "locked_until": None,
    }


def record_failed_login(
    conn: sqlite3.Connection, ip_address: str, user_agent: str
) -> tuple[dict, bool]:
    """
    Increment failure count on server.
    Returns (updated_status, should_send_security_alert).
    """
    settings = get_settings()
    status = get_lockout_status(conn)
    if status["locked"]:
        return status, False

    row = conn.execute(
        "SELECT consecutive_failures, alert_sent_for_lock FROM login_security_state WHERE id = 1"
    ).fetchone()
    failures = int(row["consecutive_failures"]) + 1 if row else 1
    alert_already_sent = bool(row["alert_sent_for_lock"]) if row else False

    now = utc_now()
    locked_until_iso: str | None = None
    should_alert = False

    if failures >= settings.max_failed_attempts:
        locked_until_dt = now + timedelta(seconds=settings.lockout_seconds)
        locked_until_iso = locked_until_dt.isoformat()
        if not alert_already_sent:
            should_alert = True

    conn.execute(
        """
        UPDATE login_security_state
        SET consecutive_failures = ?,
            locked_until = ?,
            alert_sent_for_lock = CASE WHEN ? THEN 1 ELSE alert_sent_for_lock END,
            last_failed_at = ?,
            last_failed_ip = ?
        WHERE id = 1
        """,
        (failures, locked_until_iso, 1 if should_alert else 0, now.isoformat(), ip_address),
    )

    log_security_event(
        conn,
        event_type="LOGIN_LOCKED" if locked_until_iso else "LOGIN_FAILED",
        details=f"Failed admin login attempt {failures}/{settings.max_failed_attempts}",
        ip_address=mask_ip(ip_address),
        user_agent=user_agent,
    )

    return get_lockout_status(conn), should_alert


def reset_login_failures(conn: sqlite3.Connection) -> None:
    conn.execute(
        """
        UPDATE login_security_state
        SET consecutive_failures = 0, locked_until = NULL, alert_sent_for_lock = 0
        WHERE id = 1
        """
    )
