"""Secure CLI management utility for configuring the administrator password and secrets."""

from __future__ import annotations

import argparse
import getpass
import secrets
from pathlib import Path

from app.database import get_db, init_db
from app.rate_limit import reset_login_failures
from app.security import hash_password, utc_now_iso

ENV_PATH = Path(__file__).resolve().parent / ".env"


def _write_env_updates(updates: dict[str, str]) -> None:
    lines: list[str] = []
    if ENV_PATH.exists():
        lines = ENV_PATH.read_text(encoding="utf-8").splitlines()

    updated_keys = set()
    new_lines: list[str] = []
    for line in lines:
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or "=" not in line:
            new_lines.append(line)
            continue
        key, _ = line.split("=", 1)
        key = key.strip()
        if key in updates:
            new_lines.append(f'{key}="{updates[key]}"')
            updated_keys.add(key)
        else:
            new_lines.append(line)

    for key, value in updates.items():
        if key not in updated_keys:
            new_lines.append(f'{key}="{value}"')

    ENV_PATH.write_text("\n".join(new_lines) + "\n", encoding="utf-8")


def cmd_init_secrets() -> None:
    updates = {
        "ADMIN_USERNAME": "Kavin M",
        "JWT_SECRET": secrets.token_urlsafe(48),
        "RECOVERY_SECRET": secrets.token_urlsafe(48),
        "WEBHOOK_SYNC_SECRET": secrets.token_urlsafe(36),
        "ALERT_EMAIL": "kavin236k@gmail.com",
    }
    _write_env_updates(updates)
    print(f"Generated fresh JWT_SECRET and RECOVERY_SECRET in {ENV_PATH}")


def cmd_set_password() -> None:
    pw1 = getpass.getpass("Enter new private admin password (min 8 chars): ")
    if len(pw1) < 8:
        raise SystemExit("Error: Password must be at least 8 characters long.")
    pw2 = getpass.getpass("Confirm admin password: ")
    if pw1 != pw2:
        raise SystemExit("Error: Passwords do not match.")

    pw_hash = hash_password(pw1)
    init_db()
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO admin_credentials (id, username, password_hash, updated_at)
            VALUES (1, 'Kavin M', ?, ?)
            ON CONFLICT(id) DO UPDATE SET password_hash = excluded.password_hash, updated_at = excluded.updated_at
            """,
            (pw_hash, utc_now_iso()),
        )
        reset_login_failures(conn)

    _write_env_updates({"ADMIN_PASSWORD_HASH": pw_hash})
    print("Administrator password hash updated securely (never stored in plaintext).")


def cmd_unlock() -> None:
    init_db()
    with get_db() as conn:
        reset_login_failures(conn)
    print("Administrator login lockout cleared on server.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Kavin M Portfolio Admin Security Utility")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("init-secrets", help="Generate cryptographic JWT & recovery secrets in .env")
    sub.add_parser("set-password", help="Interactively hash and store private administrator password")
    sub.add_parser("unlock", help="Clear active server-side login lockout")

    args = parser.parse_args()
    if args.command == "init-secrets":
        cmd_init_secrets()
    elif args.command == "set-password":
        cmd_set_password()
    elif args.command == "unlock":
        cmd_unlock()


if __name__ == "__main__":
    main()
