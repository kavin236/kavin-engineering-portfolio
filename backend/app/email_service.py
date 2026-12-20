"""Transactional security email notification service with abuse throttling."""

from __future__ import annotations

import smtplib
import sqlite3
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage

import httpx

from .config import get_settings
from .rate_limit import mask_ip
from .security import utc_now, utc_now_iso


def _count_recent_alerts(conn: sqlite3.Connection, hours: int = 1) -> int:
    cutoff = (utc_now() - timedelta(hours=hours)).isoformat()
    row = conn.execute(
        "SELECT COUNT(*) AS cnt FROM security_email_outbox WHERE created_at >= ?",
        (cutoff,),
    ).fetchone()
    return int(row["cnt"]) if row else 0


def _resolve_resend_from(configured_from: str) -> str:
    """Use Resend's onboarding sender unless a custom non-free domain is configured."""
    raw = (configured_from or "").strip()
    lowered = raw.lower()
    if (
        not raw
        or "@localhost" in lowered
        or "@yourdomain.com" in lowered
        or "@gmail.com" in lowered
        or "@yahoo.com" in lowered
        or "@outlook.com" in lowered
    ):
        return "Portfolio Security <onboarding@resend.dev>"
    return raw


def _dispatch_email(recipient: str, subject: str, body_text: str) -> tuple[str, str]:
    """Send email via Resend HTTP API or SMTP if configured; else persist securely in audit outbox."""
    settings = get_settings()

    if settings.resend_api_key:
        try:
            resp = httpx.post(
                "https://api.resend.com/emails",
                headers={
                    "Authorization": f"Bearer {settings.resend_api_key.strip()}",
                    "Content-Type": "application/json",
                },
                json={
                    "from": _resolve_resend_from(settings.email_from),
                    "to": [recipient],
                    "subject": subject,
                    "text": body_text,
                },
                timeout=10.0,
            )
            if 200 <= resp.status_code < 300:
                return "sent_resend", f"Resend status {resp.status_code}"
            return "failed", f"Resend HTTP {resp.status_code}"
        except Exception as exc:
            return "failed", f"Resend exception: {type(exc).__name__}"

    if settings.smtp_host and settings.smtp_user and settings.smtp_pass:
        try:
            smtp_user = settings.smtp_user.strip()
            smtp_pass = settings.smtp_pass.replace(" ", "").strip()
            msg = EmailMessage()
            msg["Subject"] = subject
            msg["From"] = settings.email_from or smtp_user
            msg["To"] = recipient
            msg.set_content(body_text)

            if settings.smtp_port == 465:
                with smtplib.SMTP_SSL(settings.smtp_host.strip(), settings.smtp_port, timeout=10) as server:
                    server.login(smtp_user, smtp_pass)
                    server.send_message(msg)
            else:
                with smtplib.SMTP(settings.smtp_host.strip(), settings.smtp_port, timeout=10) as server:
                    if settings.smtp_use_tls:
                        server.starttls()
                    server.login(smtp_user, smtp_pass)
                    server.send_message(msg)
            return "sent_smtp", f"SMTP sent via {settings.smtp_host}"
        except Exception as exc:
            return "failed", f"SMTP exception: {type(exc).__name__}"

    return (
        "logged_only",
        "No external SMTP or RESEND_API_KEY configured; security alert persisted to server outbox.",
    )


def send_three_attempt_security_alert(
    conn: sqlite3.Connection,
    attempt_count: int,
    ip_address: str,
    user_agent: str,
) -> dict:
    """
    Generate and send the required security alert email to kavin236k@gmail.com.
    Never includes entered passwords and strictly throttles hourly email volume.
    """
    settings = get_settings()

    if _count_recent_alerts(conn, hours=1) >= settings.max_alerts_per_hour:
        return {
            "sent": False,
            "reason": "Hourly security email rate limit reached; alert suppressed to prevent abuse.",
        }

    now_utc = utc_now()
    ist_tz = timezone(timedelta(hours=5, minutes=30))
    now_ist = now_utc.astimezone(ist_tz)

    subject = "Security Alert – Portfolio Admin Login"
    body_text = (
        f"Portfolio Name: Kavin M Engineering Portfolio\n"
        f"Alert Type: Three incorrect login attempts\n"
        f"Incident Timestamp (UTC): {now_utc.strftime('%Y-%m-%d %H:%M:%S UTC')}\n"
        f"Incident Timestamp (IST): {now_ist.strftime('%Y-%m-%d %H:%M:%S IST')}\n"
        f"Attempt Count: {attempt_count}\n"
        f"Lockout Duration: {settings.lockout_seconds // 60} minutes\n"
        f"Source Network (Masked): {mask_ip(ip_address)}\n"
        f"Client User-Agent: {user_agent}\n\n"
        "Security Action Taken:\n"
        "- Administrator login has been temporarily locked on the server.\n"
        "- No entered passwords are recorded or included in this alert.\n"
        "- If this was not you, keep the lockout active and verify your admin credentials.\n"
    )

    status, info = _dispatch_email(settings.alert_email, subject, body_text)
    conn.execute(
        """
        INSERT INTO security_email_outbox
            (recipient, subject, body_text, delivery_status, provider_info, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (settings.alert_email, subject, body_text, status, info, utc_now_iso()),
    )
    return {"sent": True, "delivery_status": status, "recipient": settings.alert_email}


def send_recovery_email(conn: sqlite3.Connection, recovery_token: str) -> dict:
    """Send a one-time recovery token exclusively to kavin236k@gmail.com."""
    settings = get_settings()
    if _count_recent_alerts(conn, hours=1) >= settings.max_alerts_per_hour + 2:
        return {"sent": False, "reason": "Email rate limit reached."}

    subject = "Password Reset Code – Kavin M Engineering Portfolio"
    body_text = (
        "Portfolio Name: Kavin M Engineering Portfolio\n"
        "Action: Administrator Password Reset Requested\n\n"
        "One-Time Recovery Token / Verification Code (valid for 15 minutes):\n"
        f"{recovery_token}\n\n"
        f"Admin Portal URL: {settings.frontend_admin_url}\n"
        "Enter or upload this code in the Admin Recovery form to reset your password.\n"
        "If you did not request this recovery code, please ignore this email.\n"
    )
    status, info = _dispatch_email(settings.alert_email, subject, body_text)
    conn.execute(
        """
        INSERT INTO security_email_outbox
            (recipient, subject, body_text, delivery_status, provider_info, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (settings.alert_email, subject, body_text, status, info, utc_now_iso()),
    )
    return {"sent": True, "delivery_status": status}
