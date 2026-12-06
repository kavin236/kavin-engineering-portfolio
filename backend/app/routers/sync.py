"""LinkedIn post importer, auto-classifier, JPG certificate pipeline, and automation webhook."""

from __future__ import annotations

import base64
import hmac
import html as html_lib
import json
import re
import uuid
from typing import Literal

import httpx
from fastapi import APIRouter, Depends, File, Form, Header, HTTPException, Request, UploadFile, status
from pydantic import BaseModel, Field

from ..config import get_settings
from ..database import get_db
from ..deps import require_admin
from ..media_converter import convert_certificate_to_jpg, is_safe_external_https_url
from ..rate_limit import check_and_record_ip_rate_limit, extract_client_ip, log_security_event, mask_ip
from ..security import utc_now_iso

router = APIRouter(tags=["sync"])

MAX_SYNC_BYTES = 15 * 1024 * 1024


class WebhookSyncPayload(BaseModel):
    item_type: Literal["auto", "certification", "participation", "project"] = "auto"
    title: str = Field(..., min_length=2, max_length=200)
    summary: str = Field(default="", max_length=1200)
    issuer: str = Field(default="", max_length=200)
    category: str = Field(default="", max_length=100)
    issued_date: str = Field(default="", max_length=80)
    linkedin_post_url: str = Field(default="", max_length=400)
    image_url: str = Field(default="", max_length=600)
    image_base64: str = Field(default="", max_length=12_000_000)
    technologies: list[str] = Field(default_factory=list, max_length=15)


def _classify_item(
    requested_type: str, title: str, summary: str, explicit_category: str
) -> tuple[str, str]:
    """Return (resolved_kind, category) where resolved_kind is 'project' | 'certificate'."""
    text = f"{title} {summary} {explicit_category}".lower()

    if requested_type == "project":
        cat = explicit_category.strip() or (
            "Hackathon Projects" if "hackathon" in text else "Maker Space Lab"
        )
        return "project", cat

    if requested_type == "auto":
        project_markers = ("prototype", "built a", "project build", "hardware model", "github.com", "demo")
        cert_markers = ("certificate", "certification", "onramp", "completed", "cisco", "cpr", "hackathon", "expo", "sih", "participation", "award")
        if any(m in text for m in project_markers) and not any(m in text for m in cert_markers):
            return "project", explicit_category.strip() or "Maker Space Lab"

    if explicit_category.strip():
        return "certificate", explicit_category.strip()

    if requested_type == "participation" or any(
        k in text for k in ("hackathon", "sih", "competition", "kit ", "smart move", "participant", "round ")
    ):
        return "certificate", "Hackathons & Competitions"
    if any(k in text for k in ("cyber", "iot", "cisco", "network", "security")):
        return "certificate", "Cybersecurity & IoT"
    if any(k in text for k in ("matlab", "python", "c++", "javascript", "programming", "software", "html")):
        return "certificate", "Programming & Technology"
    if any(k in text for k in ("circuit", "oscilloscope", "electronics", "pcb", "maker space", "electrical")):
        return "certificate", "Engineering & Electronics"
    return "certificate", "Workshops & Other Achievements"


def _fetch_public_linkedin_og(post_url: str) -> dict:
    """Safely inspect ONLY publicly accessible OpenGraph tags; never bypass authwalls."""
    if not post_url or not is_safe_external_https_url(post_url):
        return {"status": "invalid_or_unsafe_url"}

    try:
        resp = httpx.get(
            post_url,
            headers={
                "User-Agent": "Mozilla/5.0 (compatible; PortfolioSync/1.0)",
                "Accept-Language": "en-US,en;q=0.9",
            },
            follow_redirects=False,
            timeout=6.0,
        )
        if resp.status_code in (301, 302, 303, 307, 308):
            loc = resp.headers.get("location", "")
            if "authwall" in loc or "login" in loc or "uas/" in loc:
                return {"status": "auth_required"}
        if resp.status_code == 999 or resp.status_code in (401, 403):
            return {"status": "auth_required"}
        if resp.status_code != 200:
            return {"status": f"http_{resp.status_code}"}

        html_body = resp.text[:250_000]
        if "authwall" in html_body.lower() and "og:title" not in html_body.lower():
            return {"status": "auth_required"}

        def _meta(prop: str) -> str:
            m = re.search(
                rf'<meta[^>]+property=["\']{re.escape(prop)}["\'][^>]+content=["\']([^"\']+)["\']',
                html_body,
                flags=re.IGNORECASE,
            )
            return html_lib.unescape(m.group(1)).strip() if m else ""

        return {
            "status": "ok",
            "title": _meta("og:title"),
            "description": _meta("og:description"),
            "image": _meta("og:image"),
        }
    except Exception as exc:
        return {"status": f"fetch_error_{type(exc).__name__}"}


def _download_safe_image(url: str) -> bytes:
    if not is_safe_external_https_url(url):
        raise HTTPException(
            status_code=400,
            detail="Image URL must be a valid public HTTPS URL.",
        )
    try:
        resp = httpx.get(url, follow_redirects=False, timeout=8.0)
        if resp.status_code != 200:
            raise HTTPException(
                status_code=400,
                detail=f"Could not download remote image (HTTP {resp.status_code}).",
            )
        if len(resp.content) > MAX_SYNC_BYTES:
            raise HTTPException(status_code=413, detail="Remote image exceeds 15 MB limit.")
        return resp.content
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=400, detail=f"Failed to retrieve image: {type(exc).__name__}"
        )


def _save_as_jpg(raw_bytes: bytes, folder: str) -> str:
    settings = get_settings()
    try:
        jpg_bytes = convert_certificate_to_jpg(raw_bytes)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    target_dir = settings.uploads_dir / folder
    target_dir.mkdir(parents=True, exist_ok=True)
    safe_name = f"{uuid.uuid4().hex}.jpg"
    (target_dir / safe_name).write_bytes(jpg_bytes)
    return f"/uploads/{folder}/{safe_name}"


def _persist_synced_item(
    *,
    kind: str,
    category: str,
    title: str,
    summary: str,
    issuer: str,
    issued_date: str,
    linkedin_post_url: str,
    stored_jpg_url: str,
    technologies: list[str],
    source_event: str,
) -> dict:
    now = utc_now_iso()
    with get_db() as conn:
        if kind == "project":
            base_slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-") or "project"
            slug = base_slug
            suffix = 2
            while conn.execute("SELECT 1 FROM projects WHERE slug = ?", (slug,)).fetchone():
                slug = f"{base_slug}-{suffix}"
                suffix += 1

            cur = conn.execute(
                """
                INSERT INTO projects (
                    slug, title, category, badge, summary, working_principle,
                    applications, technologies, context_note, image_url,
                    repo_url, demo_url, is_concept, display_order, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', '', 0, 99, ?)
                """,
                (
                    slug,
                    title.strip(),
                    category,
                    "LinkedIn Synced",
                    summary.strip() or f"{title.strip()} engineering showcase synced from LinkedIn.",
                    summary.strip() or f"Engineering build and technical summary for {title.strip()}.",
                    json.dumps([]),
                    json.dumps(technologies),
                    "Synced via LinkedIn Post Importer",
                    stored_jpg_url,
                    now,
                ),
            )
            created_id = cur.lastrowid
            topic_type = "Maker Space" if "Maker" in category else "Hackathon"
        else:
            cur = conn.execute(
                """
                INSERT INTO certificates (
                    title, issuer, category, issued_date, linkedin_post_url,
                    description, image_url, verified_note, display_order, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 99, ?)
                """,
                (
                    title.strip(),
                    issuer.strip(),
                    category,
                    issued_date.strip(),
                    linkedin_post_url.strip(),
                    summary.strip(),
                    stored_jpg_url,
                    "Uploaded in JPG format via LinkedIn Sync.",
                    now,
                ),
            )
            created_id = cur.lastrowid
            topic_type = "Hackathon" if "Hackathon" in category else "Certification"

        # Mirror into Learning & Professional Journey timeline
        conn.execute(
            """
            INSERT INTO activities (title, topic_type, summary, linkedin_post_url, date_label, display_order)
            VALUES (?, ?, ?, ?, ?, 99)
            """,
            (
                title.strip(),
                topic_type,
                summary.strip() or f"Published update: {title.strip()}",
                linkedin_post_url.strip(),
                issued_date.strip() or "LinkedIn Update",
            ),
        )
        log_security_event(conn, source_event, f"Synced {kind}: '{title.strip()}' ({category})")

    return {
        "status": "synced",
        "kind": kind,
        "id": created_id,
        "category": category,
        "image_url": stored_jpg_url,
    }


@router.post("/api/admin/linkedin-import", dependencies=[Depends(require_admin)])
async def admin_linkedin_import(
    title: str = Form(default=""),
    summary: str = Form(default=""),
    issuer: str = Form(default=""),
    category: str = Form(default=""),
    issued_date: str = Form(default=""),
    linkedin_post_url: str = Form(default=""),
    item_type: str = Form(default="auto"),
    file: UploadFile | None = File(default=None),
) -> dict:
    """
    Import a LinkedIn certification, participation, or project into the portfolio:
    - Inspects public LinkedIn OG metadata if URL is publicly accessible (no auth bypass).
    - Converts uploaded certificate image/PDF to clean JPG for the View Certificate modal.
    - Auto-classifies and updates Certificates/Projects + Learning & Professional Journey.
    """
    og_info: dict = {}
    if linkedin_post_url.strip() and (not title.strip() or file is None):
        og_info = _fetch_public_linkedin_og(linkedin_post_url.strip())

    resolved_title = title.strip() or og_info.get("title", "").strip()
    resolved_summary = summary.strip() or og_info.get("description", "").strip()

    if not resolved_title:
        detail_msg = (
            "LinkedIn blocked automated public preview (sign-in wall). Enter the title and upload your certificate image/PDF below."
            if og_info.get("status") == "auth_required"
            else "Please provide a Title (or a publicly readable LinkedIn post URL)."
        )
        raise HTTPException(status_code=400, detail=detail_msg)

    kind, resolved_category = _classify_item(item_type, resolved_title, resolved_summary, category)
    folder = "images" if kind == "project" else "certificates"

    stored_jpg_url = ""
    if file is not None and file.filename:
        raw = await file.read(MAX_SYNC_BYTES + 1)
        if len(raw) > MAX_SYNC_BYTES:
            raise HTTPException(status_code=413, detail="Uploaded file exceeds 15 MB limit.")
        if raw:
            stored_jpg_url = _save_as_jpg(raw, folder)
    elif og_info.get("image"):
        try:
            remote_bytes = _download_safe_image(og_info["image"])
            stored_jpg_url = _save_as_jpg(remote_bytes, folder)
        except HTTPException:
            stored_jpg_url = ""

    result = _persist_synced_item(
        kind=kind,
        category=resolved_category,
        title=resolved_title,
        summary=resolved_summary,
        issuer=issuer,
        issued_date=issued_date,
        linkedin_post_url=linkedin_post_url,
        stored_jpg_url=stored_jpg_url,
        technologies=[],
        source_event="ADMIN_LINKEDIN_IMPORT",
    )
    result["linkedin_fetch_status"] = og_info.get("status", "manual_input")
    return result


@router.post("/api/webhooks/linkedin-sync")
def webhook_linkedin_sync(
    payload: WebhookSyncPayload,
    request: Request,
    x_webhook_secret: str = Header(default=""),
) -> dict:
    """
    Server-to-server webhook for external automation (Zapier, Make, n8n).
    Automatically saves attached/remote certificate files as JPG into the portfolio.
    """
    settings = get_settings()
    ip_address = extract_client_ip(request)

    if not settings.webhook_sync_secret or len(settings.webhook_sync_secret) < 16:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="WEBHOOK_SYNC_SECRET is not configured on the server.",
        )

    with get_db() as conn:
        allowed, retry_after = check_and_record_ip_rate_limit(
            conn, ip_address, "webhook_linkedin_sync", max_requests=10, window_seconds=60
        )
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Webhook rate limit exceeded. Wait {retry_after}s.",
            headers={"Retry-After": str(retry_after)},
        )

    if not x_webhook_secret or not hmac.compare_digest(x_webhook_secret, settings.webhook_sync_secret):
        with get_db() as conn:
            log_security_event(
                conn,
                "WEBHOOK_UNAUTHORIZED",
                "Rejected LinkedIn sync webhook with invalid secret",
                ip_address=mask_ip(ip_address),
            )
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid webhook secret.")

    kind, resolved_category = _classify_item(
        payload.item_type, payload.title, payload.summary, payload.category
    )
    folder = "images" if kind == "project" else "certificates"

    stored_jpg_url = ""
    if payload.image_base64.strip():
        try:
            b64_data = payload.image_base64.split(",")[-1]
            raw_bytes = base64.b64decode(b64_data, validate=True)
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid base64 image payload.")
        if len(raw_bytes) > MAX_SYNC_BYTES:
            raise HTTPException(status_code=413, detail="Image exceeds 15 MB limit.")
        stored_jpg_url = _save_as_jpg(raw_bytes, folder)
    elif payload.image_url.strip():
        remote_bytes = _download_safe_image(payload.image_url.strip())
        stored_jpg_url = _save_as_jpg(remote_bytes, folder)

    return _persist_synced_item(
        kind=kind,
        category=resolved_category,
        title=payload.title,
        summary=payload.summary,
        issuer=payload.issuer,
        issued_date=payload.issued_date,
        linkedin_post_url=payload.linkedin_post_url,
        stored_jpg_url=stored_jpg_url,
        technologies=payload.technologies,
        source_event="WEBHOOK_LINKEDIN_SYNC",
    )
