"""SQLite database initialization and connection management."""

from __future__ import annotations

import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator

from .config import get_settings

SCHEMA_SQL = """
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS portfolio_profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    name TEXT NOT NULL,
    headline TEXT NOT NULL,
    description TEXT NOT NULL,
    institution TEXT NOT NULL,
    degree TEXT NOT NULL,
    academic_year TEXT NOT NULL,
    about_intro TEXT NOT NULL,
    about_highlights TEXT NOT NULL, -- JSON array
    github_url TEXT NOT NULL,
    linkedin_url TEXT NOT NULL,
    public_email TEXT NOT NULL DEFAULT '',
    contact_message TEXT NOT NULL,
    resume_filename TEXT NOT NULL DEFAULT '',
    resume_original_name TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,          -- 'Maker Space Lab' | 'Hackathon Projects' | 'Academic Work'
    badge TEXT NOT NULL DEFAULT '',
    summary TEXT NOT NULL,
    working_principle TEXT NOT NULL,
    applications TEXT NOT NULL,      -- JSON array
    technologies TEXT NOT NULL,      -- JSON array
    context_note TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    repo_url TEXT NOT NULL DEFAULT '',
    demo_url TEXT NOT NULL DEFAULT '',
    is_concept INTEGER NOT NULL DEFAULT 0,
    display_order INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS certificates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    issuer TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL,          -- 'Programming & Technology' | 'Cybersecurity & IoT' | 'Engineering & Electronics' | 'Hackathons & Competitions' | 'Workshops & Other Achievements'
    issued_date TEXT NOT NULL DEFAULT '',
    linkedin_post_url TEXT NOT NULL DEFAULT '',
    website_url TEXT NOT NULL DEFAULT '',
    repo_url TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    verified_note TEXT NOT NULL DEFAULT '',
    display_order INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS skills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,          -- 'Electronics' | 'Programming & Technology' | 'Professional Skills'
    level TEXT NOT NULL,             -- 'Foundational' | 'Beginner' | 'Learning' | 'Developing'
    notes TEXT NOT NULL DEFAULT '',
    display_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS activities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    topic_type TEXT NOT NULL,        -- 'Maker Space' | 'Certification' | 'Hackathon' | 'Project Expo'
    summary TEXT NOT NULL,
    linkedin_post_url TEXT NOT NULL DEFAULT '',
    date_label TEXT NOT NULL DEFAULT '',
    display_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS achievements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    summary TEXT NOT NULL,
    context TEXT NOT NULL DEFAULT '',
    website_url TEXT NOT NULL DEFAULT '',
    repo_url TEXT NOT NULL DEFAULT '',
    display_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS admin_credentials (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    username TEXT NOT NULL,
    password_hash TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS login_security_state (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    consecutive_failures INTEGER NOT NULL DEFAULT 0,
    locked_until TEXT DEFAULT NULL,
    alert_sent_for_lock INTEGER NOT NULL DEFAULT 0,
    last_failed_at TEXT DEFAULT NULL,
    last_failed_ip TEXT DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS rate_limit_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ip_address TEXT NOT NULL,
    endpoint TEXT NOT NULL,
    created_at_epoch REAL NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_ip_time
    ON rate_limit_events(ip_address, endpoint, created_at_epoch);

CREATE TABLE IF NOT EXISTS recovery_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    token_hash TEXT UNIQUE NOT NULL,
    expires_at TEXT NOT NULL,
    used INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS security_audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_type TEXT NOT NULL,
    details TEXT NOT NULL,
    ip_address TEXT NOT NULL DEFAULT '',
    user_agent TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS security_email_outbox (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recipient TEXT NOT NULL,
    subject TEXT NOT NULL,
    body_text TEXT NOT NULL,
    delivery_status TEXT NOT NULL,   -- 'sent_resend' | 'sent_smtp' | 'logged_only' | 'failed'
    provider_info TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS revoked_sessions (
    jti TEXT PRIMARY KEY,
    expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS seed_migrations (
    migration_key TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL
);
"""


def get_db_path() -> Path:
    db_path = get_settings().database_path
    db_path.parent.mkdir(parents=True, exist_ok=True)
    return db_path


def init_db() -> None:
    db_path = get_db_path()
    with sqlite3.connect(db_path, timeout=30.0) as conn:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.executescript(SCHEMA_SQL)
        # Safe incremental column migrations for existing databases
        cert_cols = {
            row[1]
            for row in conn.execute("PRAGMA table_info(certificates)").fetchall()
        }
        if "issued_date" not in cert_cols:
            conn.execute("ALTER TABLE certificates ADD COLUMN issued_date TEXT NOT NULL DEFAULT ''")
        if "linkedin_post_url" not in cert_cols:
            conn.execute("ALTER TABLE certificates ADD COLUMN linkedin_post_url TEXT NOT NULL DEFAULT ''")
        if "website_url" not in cert_cols:
            conn.execute("ALTER TABLE certificates ADD COLUMN website_url TEXT NOT NULL DEFAULT ''")
        if "repo_url" not in cert_cols:
            conn.execute("ALTER TABLE certificates ADD COLUMN repo_url TEXT NOT NULL DEFAULT ''")

        ach_cols = {
            row[1]
            for row in conn.execute("PRAGMA table_info(achievements)").fetchall()
        }
        if "website_url" not in ach_cols:
            conn.execute("ALTER TABLE achievements ADD COLUMN website_url TEXT NOT NULL DEFAULT ''")
        if "repo_url" not in ach_cols:
            conn.execute("ALTER TABLE achievements ADD COLUMN repo_url TEXT NOT NULL DEFAULT ''")
        conn.commit()


@contextmanager
def get_db() -> Iterator[sqlite3.Connection]:
    db_path = get_db_path()
    conn = sqlite3.connect(db_path, timeout=30.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    try:
        conn.execute("PRAGMA foreign_keys = ON;")
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()
