"""Protected administrator CMS endpoints (requires valid HttpOnly session + CSRF)."""

from __future__ import annotations

import json
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from ..config import get_settings
from ..database import get_db
from ..deps import AdminPrincipal, require_admin
from ..media_converter import convert_certificate_to_jpg
from ..models import (
    AboutUpdateRequest,
    AchievementPayload,
    ActivityPayload,
    CertificatePayload,
    PasswordChangeRequest,
    ProjectPayload,
    SkillPayload,
)
from ..rate_limit import log_security_event
from ..security import hash_password, utc_now_iso, verify_password

router = APIRouter(
    prefix="/api/admin",
    tags=["admin"],
    dependencies=[Depends(require_admin)],
)

MAX_IMAGE_BYTES = 15 * 1024 * 1024
MAX_CERTIFICATE_BYTES = 15 * 1024 * 1024
MAX_RESUME_BYTES = 15 * 1024 * 1024


def _detect_image_extension(data: bytes) -> str | None:
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if data.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ".webp"
    if data.startswith((b"GIF87a", b"GIF89a")):
        return ".gif"
    if data.startswith(b"BM"):
        return ".bmp"
    if len(data) >= 12 and data[4:8] == b"ftyp" and data[8:12] in (b"avif", b"avis"):
        return ".avif"
    return None


def _detect_certificate_extension(data: bytes) -> str | None:
    if b"%PDF-" in data[:1024]:
        return ".pdf"
    return _detect_image_extension(data)


@router.put("/about")
def update_about(payload: AboutUpdateRequest, principal: AdminPrincipal = Depends(require_admin)) -> dict:
    now = utc_now_iso()
    with get_db() as conn:
        conn.execute(
            """
            UPDATE portfolio_profile
            SET name = ?, headline = ?, description = ?, institution = ?, degree = ?,
                academic_year = ?, about_intro = ?, about_highlights = ?, github_url = ?,
                linkedin_url = ?, public_email = ?, contact_message = ?, updated_at = ?
            WHERE id = 1
            """,
            (
                payload.name.strip(),
                payload.headline.strip(),
                payload.description.strip(),
                payload.institution.strip(),
                payload.degree.strip(),
                payload.academic_year.strip(),
                payload.about_intro.strip(),
                json.dumps([h.strip() for h in payload.about_highlights if h.strip()]),
                payload.github_url.strip(),
                payload.linkedin_url.strip(),
                payload.public_email.strip(),
                payload.contact_message.strip(),
                now,
            ),
        )
        log_security_event(conn, "ADMIN_EDIT_ABOUT", f"Profile updated by {principal.username}")
    return {"status": "updated", "updated_at": now}


# --- Projects ---
@router.post("/projects", status_code=status.HTTP_201_CREATED)
def create_project(payload: ProjectPayload) -> dict:
    now = utc_now_iso()
    with get_db() as conn:
        existing = conn.execute("SELECT 1 FROM projects WHERE slug = ?", (payload.slug,)).fetchone()
        if existing:
            raise HTTPException(status_code=409, detail="A project with this slug already exists.")
        cur = conn.execute(
            """
            INSERT INTO projects (
                slug, title, category, badge, summary, working_principle,
                applications, technologies, context_note, image_url,
                repo_url, demo_url, is_concept, display_order, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.slug,
                payload.title.strip(),
                payload.category.strip(),
                payload.badge.strip(),
                payload.summary.strip(),
                payload.working_principle.strip(),
                json.dumps([a.strip() for a in payload.applications if a.strip()]),
                json.dumps([t.strip() for t in payload.technologies if t.strip()]),
                payload.context_note.strip(),
                payload.image_url.strip(),
                payload.repo_url.strip(),
                payload.demo_url.strip(),
                1 if payload.is_concept else 0,
                payload.display_order,
                now,
            ),
        )
        project_id = cur.lastrowid
        log_security_event(conn, "ADMIN_CREATE_PROJECT", f"Created project '{payload.title}'")
    return {"id": project_id, "status": "created"}


@router.put("/projects/{project_id}")
def update_project(project_id: int, payload: ProjectPayload) -> dict:
    now = utc_now_iso()
    with get_db() as conn:
        row = conn.execute("SELECT id FROM projects WHERE id = ?", (project_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Project not found.")
        clash = conn.execute(
            "SELECT 1 FROM projects WHERE slug = ? AND id != ?", (payload.slug, project_id)
        ).fetchone()
        if clash:
            raise HTTPException(status_code=409, detail="Slug is already used by another project.")
        conn.execute(
            """
            UPDATE projects
            SET slug = ?, title = ?, category = ?, badge = ?, summary = ?, working_principle = ?,
                applications = ?, technologies = ?, context_note = ?, image_url = ?,
                repo_url = ?, demo_url = ?, is_concept = ?, display_order = ?, updated_at = ?
            WHERE id = ?
            """,
            (
                payload.slug,
                payload.title.strip(),
                payload.category.strip(),
                payload.badge.strip(),
                payload.summary.strip(),
                payload.working_principle.strip(),
                json.dumps([a.strip() for a in payload.applications if a.strip()]),
                json.dumps([t.strip() for t in payload.technologies if t.strip()]),
                payload.context_note.strip(),
                payload.image_url.strip(),
                payload.repo_url.strip(),
                payload.demo_url.strip(),
                1 if payload.is_concept else 0,
                payload.display_order,
                now,
                project_id,
            ),
        )
        log_security_event(conn, "ADMIN_EDIT_PROJECT", f"Updated project #{project_id} ({payload.title})")
    return {"id": project_id, "status": "updated"}


@router.delete("/projects/{project_id}")
def delete_project(project_id: int) -> dict:
    with get_db() as conn:
        cur = conn.execute("DELETE FROM projects WHERE id = ?", (project_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Project not found.")
        log_security_event(conn, "ADMIN_DELETE_PROJECT", f"Deleted project #{project_id}")
    return {"id": project_id, "status": "deleted"}


# --- Certificates ---
@router.post("/certificates", status_code=status.HTTP_201_CREATED)
def create_certificate(payload: CertificatePayload) -> dict:
    now = utc_now_iso()
    with get_db() as conn:
        cur = conn.execute(
            """
            INSERT INTO certificates (
                title, issuer, category, issued_date, linkedin_post_url,
                website_url, repo_url, description, image_url, verified_note, display_order, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.title.strip(),
                payload.issuer.strip(),
                payload.category.strip(),
                payload.issued_date.strip(),
                payload.linkedin_post_url.strip(),
                payload.website_url.strip(),
                payload.repo_url.strip(),
                payload.description.strip(),
                payload.image_url.strip(),
                payload.verified_note.strip(),
                payload.display_order,
                now,
            ),
        )
        cert_id = cur.lastrowid
        log_security_event(conn, "ADMIN_CREATE_CERT", f"Added certificate '{payload.title}'")
    return {"id": cert_id, "status": "created"}


@router.put("/certificates/{cert_id}")
def update_certificate(cert_id: int, payload: CertificatePayload) -> dict:
    now = utc_now_iso()
    with get_db() as conn:
        cur = conn.execute(
            """
            UPDATE certificates
            SET title = ?, issuer = ?, category = ?, issued_date = ?, linkedin_post_url = ?,
                website_url = ?, repo_url = ?, description = ?, image_url = ?, verified_note = ?,
                display_order = ?, updated_at = ?
            WHERE id = ?
            """,
            (
                payload.title.strip(),
                payload.issuer.strip(),
                payload.category.strip(),
                payload.issued_date.strip(),
                payload.linkedin_post_url.strip(),
                payload.website_url.strip(),
                payload.repo_url.strip(),
                payload.description.strip(),
                payload.image_url.strip(),
                payload.verified_note.strip(),
                payload.display_order,
                now,
                cert_id,
            ),
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Certificate not found.")
        log_security_event(conn, "ADMIN_EDIT_CERT", f"Updated certificate #{cert_id}")
    return {"id": cert_id, "status": "updated"}


@router.delete("/certificates/{cert_id}")
def delete_certificate(cert_id: int) -> dict:
    with get_db() as conn:
        cur = conn.execute("DELETE FROM certificates WHERE id = ?", (cert_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Certificate not found.")
        log_security_event(conn, "ADMIN_DELETE_CERT", f"Deleted certificate #{cert_id}")
    return {"id": cert_id, "status": "deleted"}


# --- Skills ---
@router.post("/skills", status_code=status.HTTP_201_CREATED)
def create_skill(payload: SkillPayload) -> dict:
    with get_db() as conn:
        cur = conn.execute(
            "INSERT INTO skills (name, category, level, notes, display_order) VALUES (?, ?, ?, ?, ?)",
            (payload.name.strip(), payload.category.strip(), payload.level.strip(), payload.notes.strip(), payload.display_order),
        )
        skill_id = cur.lastrowid
        log_security_event(conn, "ADMIN_CREATE_SKILL", f"Added skill '{payload.name}'")
    return {"id": skill_id, "status": "created"}


@router.put("/skills/{skill_id}")
def update_skill(skill_id: int, payload: SkillPayload) -> dict:
    with get_db() as conn:
        cur = conn.execute(
            "UPDATE skills SET name = ?, category = ?, level = ?, notes = ?, display_order = ? WHERE id = ?",
            (payload.name.strip(), payload.category.strip(), payload.level.strip(), payload.notes.strip(), payload.display_order, skill_id),
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Skill not found.")
        log_security_event(conn, "ADMIN_EDIT_SKILL", f"Updated skill #{skill_id}")
    return {"id": skill_id, "status": "updated"}


@router.delete("/skills/{skill_id}")
def delete_skill(skill_id: int) -> dict:
    with get_db() as conn:
        cur = conn.execute("DELETE FROM skills WHERE id = ?", (skill_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Skill not found.")
        log_security_event(conn, "ADMIN_DELETE_SKILL", f"Deleted skill #{skill_id}")
    return {"id": skill_id, "status": "deleted"}


# --- LinkedIn Activities ---
@router.post("/activities", status_code=status.HTTP_201_CREATED)
def create_activity(payload: ActivityPayload) -> dict:
    with get_db() as conn:
        cur = conn.execute(
            """
            INSERT INTO activities (title, topic_type, summary, linkedin_post_url, date_label, display_order)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                payload.title.strip(),
                payload.topic_type.strip(),
                payload.summary.strip(),
                payload.linkedin_post_url.strip(),
                payload.date_label.strip(),
                payload.display_order,
            ),
        )
        act_id = cur.lastrowid
        log_security_event(conn, "ADMIN_CREATE_ACTIVITY", f"Added activity '{payload.title}'")
    return {"id": act_id, "status": "created"}


@router.put("/activities/{activity_id}")
def update_activity(activity_id: int, payload: ActivityPayload) -> dict:
    with get_db() as conn:
        cur = conn.execute(
            """
            UPDATE activities
            SET title = ?, topic_type = ?, summary = ?, linkedin_post_url = ?, date_label = ?, display_order = ?
            WHERE id = ?
            """,
            (
                payload.title.strip(),
                payload.topic_type.strip(),
                payload.summary.strip(),
                payload.linkedin_post_url.strip(),
                payload.date_label.strip(),
                payload.display_order,
                activity_id,
            ),
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Activity not found.")
        log_security_event(conn, "ADMIN_EDIT_ACTIVITY", f"Updated activity #{activity_id}")
    return {"id": activity_id, "status": "updated"}


@router.delete("/activities/{activity_id}")
def delete_activity(activity_id: int) -> dict:
    with get_db() as conn:
        cur = conn.execute("DELETE FROM activities WHERE id = ?", (activity_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Activity not found.")
        log_security_event(conn, "ADMIN_DELETE_ACTIVITY", f"Deleted activity #{activity_id}")
    return {"id": activity_id, "status": "deleted"}


# --- Achievements ---
@router.post("/achievements", status_code=status.HTTP_201_CREATED)
def create_achievement(payload: AchievementPayload) -> dict:
    with get_db() as conn:
        cur = conn.execute(
            "INSERT INTO achievements (title, category, summary, context, website_url, repo_url, display_order) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (
                payload.title.strip(),
                payload.category.strip(),
                payload.summary.strip(),
                payload.context.strip(),
                payload.website_url.strip(),
                payload.repo_url.strip(),
                payload.display_order,
            ),
        )
        ach_id = cur.lastrowid
        log_security_event(conn, "ADMIN_CREATE_ACHIEVEMENT", f"Added achievement '{payload.title}'")
    return {"id": ach_id, "status": "created"}


@router.put("/achievements/{ach_id}")
def update_achievement(ach_id: int, payload: AchievementPayload) -> dict:
    with get_db() as conn:
        cur = conn.execute(
            "UPDATE achievements SET title = ?, category = ?, summary = ?, context = ?, website_url = ?, repo_url = ?, display_order = ? WHERE id = ?",
            (
                payload.title.strip(),
                payload.category.strip(),
                payload.summary.strip(),
                payload.context.strip(),
                payload.website_url.strip(),
                payload.repo_url.strip(),
                payload.display_order,
                ach_id,
            ),
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Achievement not found.")
        log_security_event(conn, "ADMIN_EDIT_ACHIEVEMENT", f"Updated achievement #{ach_id}")
    return {"id": ach_id, "status": "updated"}


@router.delete("/achievements/{ach_id}")
def delete_achievement(ach_id: int) -> dict:
    with get_db() as conn:
        cur = conn.execute("DELETE FROM achievements WHERE id = ?", (ach_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Achievement not found.")
        log_security_event(conn, "ADMIN_DELETE_ACHIEVEMENT", f"Deleted achievement #{ach_id}")
    return {"id": ach_id, "status": "deleted"}


# --- File Uploads (Images, Certificates & Resume PDF) ---
@router.post("/upload-image")
async def upload_image(file: UploadFile = File(...)) -> dict:
    settings = get_settings()
    data = await file.read(MAX_IMAGE_BYTES + 1)
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image exceeds 15 MB limit.")
    ext = _detect_image_extension(data)
    if not ext:
        raise HTTPException(
            status_code=400,
            detail="Unsupported image format. Allowed: PNG, JPEG, WEBP, GIF, BMP, AVIF.",
        )

    img_dir = settings.uploads_dir / "images"
    img_dir.mkdir(parents=True, exist_ok=True)
    safe_name = f"{uuid.uuid4().hex}{ext}"
    (img_dir / safe_name).write_bytes(data)

    with get_db() as conn:
        log_security_event(conn, "ADMIN_UPLOAD_IMAGE", f"Uploaded image {safe_name}")

    return {"image_url": f"/uploads/images/{safe_name}"}


@router.post("/upload-certificate")
async def upload_certificate_file(file: UploadFile = File(...)) -> dict:
    settings = get_settings()
    data = await file.read(MAX_CERTIFICATE_BYTES + 1)
    if len(data) > MAX_CERTIFICATE_BYTES:
        raise HTTPException(status_code=413, detail="Certificate file exceeds 15 MB limit.")
    try:
        jpg_bytes = convert_certificate_to_jpg(data)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    cert_dir = settings.uploads_dir / "certificates"
    cert_dir.mkdir(parents=True, exist_ok=True)
    safe_name = f"{uuid.uuid4().hex}.jpg"
    (cert_dir / safe_name).write_bytes(jpg_bytes)

    with get_db() as conn:
        log_security_event(
            conn, "ADMIN_UPLOAD_CERT_JPG", f"Converted & uploaded certificate JPG {safe_name}"
        )

    return {"image_url": f"/uploads/certificates/{safe_name}", "file_type": "jpg"}


@router.post("/resume")
async def upload_resume(file: UploadFile = File(...)) -> dict:
    settings = get_settings()
    data = await file.read(MAX_RESUME_BYTES + 1)
    if len(data) > MAX_RESUME_BYTES:
        raise HTTPException(status_code=413, detail="Resume PDF exceeds 15 MB limit.")
    if b"%PDF-" not in data[:1024]:
        raise HTTPException(status_code=400, detail="Only valid PDF files are accepted.")

    resume_dir = settings.uploads_dir / "resume"
    resume_dir.mkdir(parents=True, exist_ok=True)
    safe_name = f"resume_{uuid.uuid4().hex}.pdf"
    (resume_dir / safe_name).write_bytes(data)

    original = Path(file.filename or "Kavin_M_Resume.pdf").name[:120]
    with get_db() as conn:
        old = conn.execute("SELECT resume_filename FROM portfolio_profile WHERE id = 1").fetchone()
        if old and old["resume_filename"]:
            old_path = resume_dir / Path(old["resume_filename"]).name
            if old_path.is_file():
                old_path.unlink(missing_ok=True)
        conn.execute(
            "UPDATE portfolio_profile SET resume_filename = ?, resume_original_name = ?, updated_at = ? WHERE id = 1",
            (safe_name, original, utc_now_iso()),
        )
        log_security_event(conn, "ADMIN_UPLOAD_RESUME", f"Uploaded resume '{original}'")

    return {"has_resume": True, "resume_original_name": original}


@router.delete("/resume")
def remove_resume() -> dict:
    settings = get_settings()
    resume_dir = settings.uploads_dir / "resume"
    with get_db() as conn:
        old = conn.execute("SELECT resume_filename FROM portfolio_profile WHERE id = 1").fetchone()
        if old and old["resume_filename"]:
            old_path = resume_dir / Path(old["resume_filename"]).name
            if old_path.is_file():
                old_path.unlink(missing_ok=True)
        conn.execute(
            "UPDATE portfolio_profile SET resume_filename = '', resume_original_name = '', updated_at = ? WHERE id = 1",
            (utc_now_iso(),),
        )
        log_security_event(conn, "ADMIN_DELETE_RESUME", "Removed resume")
    return {"has_resume": False}


@router.post("/change-password")
def change_admin_password(payload: PasswordChangeRequest) -> dict:
    with get_db() as conn:
        cred = conn.execute("SELECT password_hash FROM admin_credentials WHERE id = 1").fetchone()
        if not cred or not verify_password(payload.current_password, str(cred["password_hash"])):
            raise HTTPException(status_code=401, detail="Current password is incorrect.")
        new_hash = hash_password(payload.new_password)
        conn.execute(
            "UPDATE admin_credentials SET password_hash = ?, updated_at = ? WHERE id = 1",
            (new_hash, utc_now_iso()),
        )
        log_security_event(conn, "ADMIN_PASSWORD_CHANGED", "Administrator password rotated")
    return {"status": "password_updated"}


@router.get("/security-logs")
def get_security_logs() -> dict:
    with get_db() as conn:
        audit = [
            dict(row)
            for row in conn.execute(
                "SELECT id, event_type, details, ip_address, user_agent, created_at FROM security_audit_logs ORDER BY id DESC LIMIT 40"
            ).fetchall()
        ]
        emails = [
            dict(row)
            for row in conn.execute(
                "SELECT id, recipient, subject, delivery_status, provider_info, created_at FROM security_email_outbox ORDER BY id DESC LIMIT 20"
            ).fetchall()
        ]
    return {"audit_logs": audit, "security_emails": emails}
