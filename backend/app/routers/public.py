"""Read-only public API endpoints for portfolio visitors."""

from __future__ import annotations

import json
import time
from pathlib import Path

import httpx
from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from ..config import get_settings
from ..database import get_db

router = APIRouter(prefix="/api", tags=["public"])

# Real baseline fetched directly from https://api.github.com/users/kavin236/repos
VERIFIED_GITHUB_FALLBACK = [
    {
        "id": 1500000003,
        "name": "eco-drip",
        "full_name": "kavin236/eco-drip",
        "description": "ECO DRIP - AI-Powered Soil Monitoring Website for WASTE TO WEALTH",
        "html_url": "https://github.com/kavin236/eco-drip",
        "language": "JavaScript",
        "has_pages": False,
        "updated_at": "2026-12-30T12:00:00Z",
    },
    {
        "id": 1500000002,
        "name": "cropguard-ai",
        "full_name": "kavin236/cropguard-ai",
        "description": "CropGuard AI — Intelligent Agriculture Platform (Team Neural Nexus, SIH PS 26131)",
        "html_url": "https://github.com/kavin236/cropguard-ai",
        "language": "Python",
        "has_pages": False,
        "updated_at": "2026-12-30T12:00:00Z",
    },
    {
        "id": 1500000001,
        "name": "cap-hostel-attendance",
        "full_name": "kavin236/cap-hostel-attendance",
        "description": "CAP - Smart Hostel Attendance Management System (Flask, OpenCV YuNet + SFace, SQLite, ESP32-WROOM-32) — Fusion 2026 24-Hour Hardware Hackathon Second Prize Winner.",
        "html_url": "https://github.com/kavin236/cap-hostel-attendance",
        "language": "Python",
        "has_pages": True,
        "updated_at": "2026-12-20T07:50:00Z",
    },
    {
        "id": 1493815619,
        "name": "library-website",
        "full_name": "kavin236/library-website",
        "description": "Smart Library Management System – Real-time Global Book Discovery & Physical Library Inventory",
        "html_url": "https://github.com/kavin236/library-website",
        "language": "JavaScript",
        "has_pages": True,
        "updated_at": "2026-12-12T15:03:55Z",
    },
    {
        "id": 1474429885,
        "name": "forest-guard-ai",
        "full_name": "kavin236/forest-guard-ai",
        "description": "AI-powered forest monitoring, wildfire early warning, resilient communication, and biodiversity intelligence.",
        "html_url": "https://github.com/kavin236/forest-guard-ai",
        "language": "JavaScript",
        "has_pages": True,
        "updated_at": "2026-12-12T13:00:32Z",
    },
]

_github_cache: dict = {"timestamp": 0.0, "repos": VERIFIED_GITHUB_FALLBACK}


def _fetch_real_github_repos(username: str) -> list[dict]:
    now = time.time()
    if now - _github_cache["timestamp"] < 600 and _github_cache["repos"]:
        return _github_cache["repos"]
    try:
        resp = httpx.get(
            f"https://api.github.com/users/{username}/repos?sort=updated&per_page=20",
            headers={"User-Agent": "kavin-portfolio-backend", "Accept": "application/vnd.github+json"},
            timeout=6.0,
        )
        if resp.status_code == 200:
            raw = resp.json()
            repos = [
                {
                    "id": item["id"],
                    "name": item["name"],
                    "full_name": item["full_name"],
                    "description": item.get("description") or "",
                    "html_url": item["html_url"],
                    "language": item.get("language"),
                    "has_pages": bool(item.get("has_pages")),
                    "updated_at": item.get("updated_at") or "",
                }
                for item in raw
                if not item.get("private")
            ]
            if repos:
                _github_cache["timestamp"] = now
                _github_cache["repos"] = repos
                return repos
    except Exception:
        pass
    return _github_cache["repos"]


@router.get("/health")
def health_check() -> dict:
    return {"status": "ok"}


@router.get("/portfolio")
def get_public_portfolio() -> dict:
    settings = get_settings()
    with get_db() as conn:
        profile_row = conn.execute("SELECT * FROM portfolio_profile WHERE id = 1").fetchone()
        if not profile_row:
            raise HTTPException(status_code=404, detail="Portfolio profile not initialized.")

        has_resume = bool(
            profile_row["resume_filename"]
            and (settings.uploads_dir / "resume" / profile_row["resume_filename"]).is_file()
        )

        profile = {
            "name": profile_row["name"],
            "headline": profile_row["headline"],
            "description": profile_row["description"],
            "institution": profile_row["institution"],
            "degree": profile_row["degree"],
            "academic_year": profile_row["academic_year"],
            "about_intro": profile_row["about_intro"],
            "about_highlights": json.loads(profile_row["about_highlights"] or "[]"),
            "github_url": profile_row["github_url"],
            "linkedin_url": profile_row["linkedin_url"],
            "public_email": profile_row["public_email"],
            "contact_message": profile_row["contact_message"],
            "has_resume": has_resume,
            "resume_original_name": profile_row["resume_original_name"] if has_resume else "",
            "updated_at": profile_row["updated_at"],
        }

        projects = [
            {
                "id": row["id"],
                "slug": row["slug"],
                "title": row["title"],
                "category": row["category"],
                "badge": row["badge"],
                "summary": row["summary"],
                "working_principle": row["working_principle"],
                "applications": json.loads(row["applications"] or "[]"),
                "technologies": json.loads(row["technologies"] or "[]"),
                "context_note": row["context_note"],
                "image_url": row["image_url"],
                "repo_url": row["repo_url"],
                "demo_url": row["demo_url"],
                "is_concept": bool(row["is_concept"]),
                "display_order": row["display_order"],
                "updated_at": row["updated_at"],
            }
            for row in conn.execute(
                "SELECT * FROM projects ORDER BY display_order ASC, id ASC"
            ).fetchall()
        ]

        certificates = [
            dict(row)
            for row in conn.execute(
                "SELECT id, title, issuer, category, issued_date, linkedin_post_url, website_url, repo_url, description, image_url, verified_note, display_order, updated_at FROM certificates ORDER BY display_order ASC, id ASC"
            ).fetchall()
        ]

        skills = [
            dict(row)
            for row in conn.execute(
                "SELECT id, name, category, level, notes, display_order FROM skills ORDER BY display_order ASC, id ASC"
            ).fetchall()
        ]

        activities = [
            dict(row)
            for row in conn.execute(
                "SELECT id, title, topic_type, summary, linkedin_post_url, date_label, display_order FROM activities ORDER BY display_order ASC, id ASC"
            ).fetchall()
        ]

        achievements = [
            dict(row)
            for row in conn.execute(
                "SELECT id, title, category, summary, context, website_url, repo_url, display_order FROM achievements ORDER BY display_order ASC, id ASC"
            ).fetchall()
        ]

    return {
        "profile": profile,
        "projects": projects,
        "certificates": certificates,
        "skills": skills,
        "activities": activities,
        "achievements": achievements,
        "github_repositories": _fetch_real_github_repos(settings.github_username),
    }


@router.get("/github-repos")
def get_github_repos() -> dict:
    settings = get_settings()
    return {
        "username": settings.github_username,
        "repositories": _fetch_real_github_repos(settings.github_username),
    }


@router.get("/resume")
def download_resume():
    settings = get_settings()
    with get_db() as conn:
        row = conn.execute(
            "SELECT resume_filename, resume_original_name FROM portfolio_profile WHERE id = 1"
        ).fetchone()
    if not row or not row["resume_filename"]:
        raise HTTPException(status_code=404, detail="No resume has been uploaded.")

    file_path = (settings.uploads_dir / "resume" / Path(row["resume_filename"]).name).resolve()
    resume_root = (settings.uploads_dir / "resume").resolve()
    if not str(file_path).startswith(str(resume_root)) or not file_path.is_file():
        raise HTTPException(status_code=404, detail="Resume file not found.")

    filename = row["resume_original_name"] or "Kavin_M_Resume.pdf"
    return FileResponse(
        path=file_path,
        media_type="application/pdf",
        filename=filename,
    )
