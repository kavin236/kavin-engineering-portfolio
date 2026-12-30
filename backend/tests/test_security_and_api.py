"""End-to-end automated verification of all 10 security & CMS test scenarios."""

from __future__ import annotations

import base64
import io
import secrets
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.database import get_db, init_db
from app.main import create_app
from app.security import hash_password


@pytest.fixture()
def isolated_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    test_password = f"EngPass_{secrets.token_urlsafe(12)}!"
    pw_hash = hash_password(test_password)
    db_file = tmp_path / "test_portfolio.db"
    uploads = tmp_path / "uploads"

    monkeypatch.setenv("ENVIRONMENT", "test")
    monkeypatch.setenv("DATABASE_PATH", str(db_file))
    monkeypatch.setenv("UPLOADS_DIR", str(uploads))
    monkeypatch.setenv("ADMIN_USERNAME", "Kavin M")
    monkeypatch.setenv("ADMIN_PASSWORD_HASH", pw_hash)
    monkeypatch.setenv("JWT_SECRET", secrets.token_urlsafe(32))
    monkeypatch.setenv("RECOVERY_SECRET", secrets.token_urlsafe(32))
    monkeypatch.setenv("WEBHOOK_SYNC_SECRET", secrets.token_urlsafe(24))
    monkeypatch.setenv("MIN_AUTH_RESPONSE_MS", "0")
    monkeypatch.setenv("IP_RATE_LIMIT_MAX_REQUESTS", "50")
    monkeypatch.setenv("ALERT_EMAIL", "kavin236k@gmail.com")
    monkeypatch.setenv("RESEND_API_KEY", "")
    monkeypatch.setenv("SMTP_HOST", "")

    app = create_app()
    init_db()
    with TestClient(app) as client:
        yield client, test_password, db_file


def test_1_public_visitor_reads_portfolio_without_login(isolated_env):
    client, _, _ = isolated_env
    res = client.get("/api/portfolio")
    assert res.status_code == 200
    data = res.json()
    assert data["profile"]["name"] == "Kavin M"
    assert data["profile"]["institution"] == "KPR Institute of Engineering and Technology"
    assert len(data["projects"]) == 8
    assert any(
        p["slug"] == "smart-library-management-system"
        and p["demo_url"] == "https://kavin236.github.io/library-website/"
        for p in data["projects"]
    )
    assert any(
        p["slug"] == "forestguard-ai"
        and p["demo_url"] == "https://kavin236.github.io/forest-guard-ai/"
        and p["repo_url"] == "https://github.com/kavin236/forest-guard-ai"
        for p in data["projects"]
    )
    assert any(p["slug"] == "cap-smart-hostel-attendance" for p in data["projects"])
    assert any(
        p["slug"] == "cropguard-ai"
        and p["demo_url"] == "https://cropguard-ai-ngae.onrender.com"
        and p["repo_url"] == "https://github.com/kavin236/cropguard-ai"
        and p["is_concept"] is False
        for p in data["projects"]
    )
    assert len(data["certificates"]) == 14
    assert any("Certificate of Participation" in c["title"] and c["website_url"] for c in data["certificates"])
    assert any(
        c["title"] == "Data Fundamentals"
        and c["issuer"] == "IBM SkillsBuild"
        and c["category"] == "Programming & Technology"
        and c["website_url"] == "https://www.credly.com/badges/080736c6-863a-4152-ac00-53130bc967f6"
        and c["image_url"] == "/certificates/ibm-data-fundamentals.jpg"
        for c in data["certificates"]
    )
    assert any(
        c["title"] == "Simulink Onramp"
        and c["issuer"] == "MathWorks"
        and c["category"] == "Engineering & Electronics"
        and c["image_url"] == "/certificates/simulink-onramp.jpg"
        for c in data["certificates"]
    )
    assert any(
        c["title"] == "Salesforce Administrator & App Builder"
        and c["issuer"] == "Simplilearn SkillUP"
        and c["category"] == "Programming & Technology"
        and c["image_url"] == "/certificates/simplilearn-salesforce-admin-app-builder.jpg"
        for c in data["certificates"]
    )
    assert sum(1 for c in data["certificates"] if c["category"] == "Webinars" and c["issuer"] == "EC-Council") == 2
    assert any(
        "KIT International Hackathon 5.0" in c["title"]
        and c["website_url"] == "https://kavin236.github.io/forest-guard-ai/"
        and c["repo_url"] == "https://github.com/kavin236/forest-guard-ai"
        for c in data["certificates"]
    )
    assert len(data["skills"]) == 12
    assert len(data["activities"]) == 16
    assert len(data["achievements"]) == 4
    assert not any("Smart Move" in a["title"] or "Smart Move" in a["context"] for a in data["achievements"])
    assert any(
        "CropGuard AI" in c["title"]
        and c["website_url"] == "https://cropguard-ai-ngae.onrender.com"
        and c["repo_url"] == "https://github.com/kavin236/cropguard-ai"
        for c in data["certificates"]
    )
    assert any(
        "ECO DRIP" in c["title"]
        and c["website_url"] == "https://eco-drip.onrender.com"
        and c["repo_url"] == "https://github.com/kavin236/eco-drip"
        for c in data["certificates"]
    )
    assert any(a["website_url"] == "https://cap-hostel-attendance-production.up.railway.app" for a in data["achievements"])
    assert any(
        "Smart India Hackathon" in a["title"]
        and a["website_url"] == "https://cropguard-ai-ngae.onrender.com"
        and a["repo_url"] == "https://github.com/kavin236/cropguard-ai"
        for a in data["achievements"]
    )
    assert any(
        "ECO DRIP" in a["title"]
        and a["website_url"] == "https://eco-drip.onrender.com"
        and a["repo_url"] == "https://github.com/kavin236/eco-drip"
        for a in data["achievements"]
    )
    assert any(
        "KIT International Hackathon 5.0" in a["title"]
        and a["website_url"] == "https://kavin236.github.io/forest-guard-ai/"
        and a["repo_url"] == "https://github.com/kavin236/forest-guard-ai"
        for a in data["achievements"]
    )
    assert data["profile"]["has_resume"] is False
    assert client.get("/api/resume").status_code == 404


def test_2_and_9_public_visitor_blocked_from_all_admin_apis(isolated_env):
    client, _, _ = isolated_env
    # Scenario 2 & 9: Every protected admin route denies unauthenticated public callers
    assert client.put("/api/admin/about", json={"name": "Fake"}).status_code == 401
    assert client.post("/api/admin/projects", json={"slug": "hack", "title": "Hack", "category": "Maker Space Lab", "summary": "Unauthorized", "working_principle": "Blocked"}).status_code == 401
    assert client.put("/api/admin/projects/1", json={"slug": "staircase-lamp", "title": "Tampered", "category": "Maker Space Lab", "summary": "Tampered summary", "working_principle": "Tampered principle"}).status_code == 401
    assert client.delete("/api/admin/projects/1").status_code == 401
    assert client.post("/api/admin/certificates", json={"title": "Fake", "category": "Tech"}).status_code == 401
    assert client.put("/api/admin/certificates/1", json={"title": "Fake", "category": "Tech"}).status_code == 401
    assert client.delete("/api/admin/certificates/1").status_code == 401
    assert client.post("/api/admin/skills", json={"name": "Fake", "category": "Electronics", "level": "Beginner"}).status_code == 401
    assert client.put("/api/admin/skills/1", json={"name": "Fake", "category": "Electronics", "level": "Beginner"}).status_code == 401
    assert client.delete("/api/admin/skills/1").status_code == 401
    assert client.post("/api/admin/activities", json={"title": "Fake", "topic_type": "Maker Space", "summary": "Fake summary"}).status_code == 401
    assert client.delete("/api/admin/activities/1").status_code == 401
    assert client.post("/api/admin/achievements", json={"title": "Fake", "category": "Hackathon", "summary": "Fake summary"}).status_code == 401
    assert client.delete("/api/admin/achievements/1").status_code == 401
    assert client.post("/api/admin/upload-image", files={"file": ("a.png", b"\x89PNG\r\n\x1a\n", "image/png")}).status_code == 401
    assert client.post("/api/admin/upload-certificate", files={"file": ("a.pdf", b"%PDF-1.4", "application/pdf")}).status_code == 401
    assert client.post("/api/admin/resume", files={"file": ("a.pdf", b"%PDF-1.4", "application/pdf")}).status_code == 401
    assert client.delete("/api/admin/resume").status_code == 401
    assert client.post("/api/admin/change-password", json={"current_password": "a", "new_password": "b"*12}).status_code == 401
    assert client.get("/api/admin/security-logs").status_code == 401
    assert client.get("/api/auth/me").status_code == 401


def test_3_4_10_admin_login_full_cms_crud_and_refresh_persistence(isolated_env):
    client, test_password, _ = isolated_env

    # Scenario 3: Correct password login
    login_res = client.post(
        "/api/auth/login",
        json={"username": "Kavin M", "password": test_password},
    )
    assert login_res.status_code == 200
    login_body = login_res.json()
    assert login_body["authenticated"] is True
    assert login_body["username"] == "Kavin M"
    csrf = login_body["csrf_token"]
    assert csrf

    # Scenario 10: Simulate page refresh calling /api/auth/me with HttpOnly cookie
    me_res = client.get("/api/auth/me")
    assert me_res.status_code == 200
    assert me_res.json()["authenticated"] is True

    # CSRF must be enforced on state-changing admin routes
    no_csrf = client.put(
        "/api/admin/projects/1",
        json={
            "slug": "staircase-lamp",
            "title": "Staircase Lamp Updated",
            "category": "Maker Space Lab",
            "summary": "Updated summary without csrf",
            "working_principle": "Updated principle",
        },
    )
    assert no_csrf.status_code == 403

    # Scenario 4: Administrator edits About Me, Projects, Certificates, Skills, Activities, Achievements
    headers = {"X-CSRF-Token": csrf}

    # Edit About Me
    about_res = client.put(
        "/api/admin/about",
        headers=headers,
        json={
            "name": "Kavin M",
            "headline": "ECE Student | Hardware & Software Explorer",
            "description": "Updated engineering mission.",
            "institution": "KPR Institute of Engineering and Technology",
            "degree": "B.E. Electronics and Communication Engineering (ECE)",
            "academic_year": "First Year",
            "about_intro": "Updated About Me paragraph via Admin Dashboard.",
            "about_highlights": ["Maker Space Lab Builds", "Hackathon Prototypes"],
            "github_url": "https://github.com/kavin236",
            "linkedin_url": "https://www.linkedin.com/in/kavin-m-50b594438",
            "public_email": "",
            "contact_message": "Updated contact note.",
        },
    )
    assert about_res.status_code == 200

    # Edit Project
    edit_res = client.put(
        "/api/admin/projects/1",
        headers=headers,
        json={
            "slug": "staircase-lamp",
            "title": "Staircase Lamp (Verified Lab Build)",
            "category": "Maker Space Lab",
            "badge": "Hardware Build",
            "summary": "Two-way SPDT switching lighting circuit updated via Admin Dashboard.",
            "working_principle": "Two SPDT switches control a single lamp load via twin traveler lines.",
            "applications": ["Stairwells", "Corridors"],
            "technologies": ["SPDT Switches", "AC Circuit"],
            "context_note": "Maker Space Lab",
            "image_url": "/images/staircase-lamp.jpg",
            "repo_url": "",
            "demo_url": "",
            "is_concept": False,
            "display_order": 1,
        },
    )
    assert edit_res.status_code == 200

    # Add & Delete Project
    new_proj = client.post(
        "/api/admin/projects",
        headers=headers,
        json={
            "slug": "temp-sensor-test",
            "title": "Temp Sensor Test",
            "category": "Maker Space Lab",
            "summary": "Temporary test project.",
            "working_principle": "Reads thermistor voltage divider.",
        },
    )
    assert new_proj.status_code == 201
    assert client.delete(f"/api/admin/projects/{new_proj.json()['id']}", headers=headers).status_code == 200

    # Add & Edit Skill
    new_skill = client.post(
        "/api/admin/skills",
        headers=headers,
        json={"name": "Soldering", "category": "Electronics", "level": "Beginner", "notes": "Lab board assembly"},
    )
    assert new_skill.status_code == 201

    # Add & Remove LinkedIn Activity
    new_act = client.post(
        "/api/admin/activities",
        headers=headers,
        json={"title": "Lab Reflection", "topic_type": "Maker Space", "summary": "Completed circuit check."},
    )
    assert new_act.status_code == 201
    assert client.delete(f"/api/admin/activities/{new_act.json()['id']}", headers=headers).status_code == 200

    # Add & Edit Achievement
    new_ach = client.post(
        "/api/admin/achievements",
        headers=headers,
        json={"title": "Lab Showcase", "category": "Expo", "summary": "Demonstrated lab circuit."},
    )
    assert new_ach.status_code == 201

    # Confirm public view reflects saved changes
    public_data = client.get("/api/portfolio").json()
    assert public_data["profile"]["about_intro"] == "Updated About Me paragraph via Admin Dashboard."
    assert public_data["projects"][0]["title"] == "Staircase Lamp (Verified Lab Build)"
    assert any(s["name"] == "Soldering" for s in public_data["skills"])
    assert any(a["title"] == "Lab Showcase" for a in public_data["achievements"])

    # Logout revokes session & refresh remains unauthenticated (Scenario 10)
    assert client.post("/api/auth/logout").status_code == 200
    assert client.get("/api/auth/me").status_code == 401


def test_5_6_7_8_three_failed_attempts_lockout_and_security_email_alert(isolated_env):
    client, test_password, _ = isolated_env

    # Scenario 5: Incorrect password entered once
    r1 = client.post("/api/auth/login", json={"username": "Kavin M", "password": "wrong-attempt-1"})
    assert r1.status_code == 401
    d1 = r1.json()["detail"]
    assert d1["consecutive_failures"] == 1
    assert d1["remaining_attempts"] == 2
    assert d1["locked"] is False

    # Scenario 6: Incorrect password entered twice (even from a brand new browser tab/client!)
    fresh_tab_client = TestClient(client.app)
    r2 = fresh_tab_client.post("/api/auth/login", json={"username": "Kavin M", "password": "wrong-attempt-2"})
    assert r2.status_code == 401
    d2 = r2.json()["detail"]
    assert d2["consecutive_failures"] == 2
    assert d2["remaining_attempts"] == 1
    assert d2["locked"] is False

    # Scenario 7: Third incorrect attempt triggers server-side temporary lockout
    r3 = client.post("/api/auth/login", json={"username": "Kavin M", "password": "wrong-attempt-3"})
    assert r3.status_code == 423
    d3 = r3.json()["detail"]
    assert d3["locked"] is True
    assert d3["remaining_seconds"] > 0

    # Refresh / new tab CANNOT bypass lockout and even correct password is blocked while locked
    status_res = fresh_tab_client.get("/api/auth/status").json()
    assert status_res["locked"] is True
    assert status_res["remaining_seconds"] > 0

    blocked_correct = fresh_tab_client.post(
        "/api/auth/login", json={"username": "Kavin M", "password": test_password}
    )
    assert blocked_correct.status_code == 423

    # Scenario 8: Verify security email notification was generated cleanly without leaked password
    with get_db() as conn:
        emails = conn.execute("SELECT * FROM security_email_outbox").fetchall()
        assert len(emails) == 1
        email = emails[0]
        assert email["recipient"] == "kavin236k@gmail.com"
        assert email["subject"] == "Security Alert – Portfolio Admin Login"
        assert "Kavin M Engineering Portfolio" in email["body_text"]
        assert "Three incorrect login attempts" in email["body_text"]
        assert "Attempt Count: 3" in email["body_text"]
        assert "wrong-attempt-" not in email["body_text"]

    # Repeated attempt during active lockout must NOT spam duplicate emails
    r4 = fresh_tab_client.post("/api/auth/login", json={"username": "Kavin M", "password": "wrong-attempt-4"})
    assert r4.status_code == 423
    with get_db() as conn:
        assert conn.execute("SELECT COUNT(*) FROM security_email_outbox").fetchone()[0] == 1


def test_rate_limiting_honeypot_recovery_and_uploads(isolated_env, monkeypatch: pytest.MonkeyPatch):
    client, test_password, _ = isolated_env

    # Honeypot filled by automated bot must reject even with correct credentials
    bot_res = client.post(
        "/api/auth/login",
        json={"username": "Kavin M", "password": test_password, "website": "https://spam.example"},
    )
    assert bot_res.status_code == 401

    # Trigger lockout cleanly with 2 more wrong attempts
    client.post("/api/auth/login", json={"username": "Kavin M", "password": "bad-2"})
    client.post("/api/auth/login", json={"username": "Kavin M", "password": "bad-3"})
    assert client.get("/api/auth/status").json()["locked"] is True

    # Request recovery (never leaks token in HTTP response)
    rec = client.post("/api/auth/recovery-request", json={"username": "Kavin M"})
    assert rec.status_code == 200
    assert "instructions" in rec.text.lower()

    with get_db() as conn:
        email_row = conn.execute(
            "SELECT body_text FROM security_email_outbox ORDER BY id DESC LIMIT 1"
        ).fetchone()
        assert email_row is not None
        lines = email_row["body_text"].splitlines()
        token_idx = next(
            idx + 1 for idx, line in enumerate(lines) if "One-Time Recovery Token" in line
        )
        raw_token = lines[token_idx].strip()

    new_pw = f"Recovered_{secrets.token_urlsafe(12)}!"
    confirm = client.post(
        "/api/auth/recovery-confirm",
        json={"token": raw_token, "new_password": new_pw},
    )
    assert confirm.status_code == 200
    assert client.get("/api/auth/status").json()["locked"] is False

    # Sign in with recovered password and test safe PDF resume + image upload
    login_res = client.post("/api/auth/login", json={"username": "Kavin M", "password": new_pw})
    assert login_res.status_code == 200
    csrf = login_res.json()["csrf_token"]

    bad_img = client.post(
        "/api/admin/upload-image",
        headers={"X-CSRF-Token": csrf},
        files={"file": ("evil.png", b"<svg onload=alert(1)>", "image/png")},
    )
    assert bad_img.status_code == 400

    png_bytes = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32
    good_img = client.post(
        "/api/admin/upload-image",
        headers={"X-CSRF-Token": csrf},
        files={"file": ("cert.png", png_bytes, "image/png")},
    )
    assert good_img.status_code == 200
    assert good_img.json()["image_url"].startswith("/uploads/images/")

    # Certificate upload supports PNG & PDF and automatically converts to JPG
    bad_cert = client.post(
        "/api/admin/upload-certificate",
        headers={"X-CSRF-Token": csrf},
        files={"file": ("evil.svg", b"<svg onload=alert(1)>", "image/svg+xml")},
    )
    assert bad_cert.status_code == 400

    # Generate valid in-memory PNG and 1-page PDF certificates
    png_buf = io.BytesIO()
    Image.new("RGBA", (320, 200), (14, 38, 82, 255)).save(png_buf, format="PNG")
    real_png = png_buf.getvalue()

    pdf_buf = io.BytesIO()
    Image.new("RGB", (320, 200), (245, 248, 252)).save(pdf_buf, format="PDF")
    real_pdf = pdf_buf.getvalue()

    cert_png = client.post(
        "/api/admin/upload-certificate",
        headers={"X-CSRF-Token": csrf},
        files={"file": ("matlab_onramp.png", real_png, "image/png")},
    )
    assert cert_png.status_code == 200
    assert cert_png.json()["image_url"].endswith(".jpg")
    assert cert_png.json()["file_type"] == "jpg"

    cert_pdf = client.post(
        "/api/admin/upload-certificate",
        headers={"X-CSRF-Token": csrf},
        files={"file": ("matlab_onramp.pdf", real_pdf, "application/pdf")},
    )
    assert cert_pdf.status_code == 200
    assert cert_pdf.json()["image_url"].endswith(".jpg")
    assert cert_pdf.json()["file_type"] == "jpg"

    cert_update = client.put(
        "/api/admin/certificates/1",
        headers={"X-CSRF-Token": csrf},
        json={
            "title": "MATLAB Onramp",
            "issuer": "MathWorks",
            "category": "Programming & Technology",
            "issued_date": "Nov 2026",
            "linkedin_post_url": "https://www.linkedin.com/in/kavin-m-50b594438",
            "description": "Updated with JPG-converted certificate",
            "image_url": cert_pdf.json()["image_url"],
            "verified_note": "Verified JPG certificate uploaded",
            "display_order": 1,
        },
    )
    assert cert_update.status_code == 200
    updated_cert = client.get("/api/portfolio").json()["certificates"][0]
    assert updated_cert["image_url"] == cert_pdf.json()["image_url"]
    assert updated_cert["issued_date"] == "Nov 2026"

    # LinkedIn 1-click import converts attachment to JPG and adds to Journey timeline
    sync_import = client.post(
        "/api/admin/linkedin-import",
        headers={"X-CSRF-Token": csrf},
        data={
            "item_type": "auto",
            "title": "Cisco Cyber Threat Management",
            "issuer": "Cisco Networking Academy",
            "summary": "Completed certification module.",
            "linkedin_post_url": "https://www.linkedin.com/in/kavin-m-50b594438",
        },
        files={"file": ("cisco.png", real_png, "image/png")},
    )
    assert sync_import.status_code == 200
    assert sync_import.json()["category"] == "Cybersecurity & IoT"
    assert sync_import.json()["image_url"].endswith(".jpg")

    # Webhook enforces X-Webhook-Secret, blocks SSRF, and accepts authorized sync
    import os
    assert client.post("/api/webhooks/linkedin-sync", json={"title": "Unauth"}).status_code == 401
    assert (
        client.post(
            "/api/webhooks/linkedin-sync",
            headers={"X-Webhook-Secret": os.environ["WEBHOOK_SYNC_SECRET"]},
            json={"title": "SSRF Test", "image_url": "https://127.0.0.1/secret.png"},
        ).status_code
        == 400
    )
    wh_ok = client.post(
        "/api/webhooks/linkedin-sync",
        headers={"X-Webhook-Secret": os.environ["WEBHOOK_SYNC_SECRET"]},
        json={
            "item_type": "participation",
            "title": "National Embedded Hackathon",
            "summary": "Participated with hardware concept.",
            "image_base64": base64.b64encode(real_png).decode("ascii"),
        },
    )
    assert wh_ok.status_code == 200
    assert wh_ok.json()["category"] == "Hackathons & Competitions"
    assert wh_ok.json()["image_url"].endswith(".jpg")

    up_res = client.post(
        "/api/admin/resume",
        headers={"X-CSRF-Token": csrf},
        files={"file": ("Kavin_Resume.pdf", real_pdf, "application/pdf")},
    )
    assert up_res.status_code == 200
    assert client.get("/api/portfolio").json()["profile"]["has_resume"] is True
    assert client.get("/api/resume").status_code == 200

    # Verify strict server-side IP rate limiter (429 Too Many Requests)
    monkeypatch.setenv("IP_RATE_LIMIT_MAX_REQUESTS", "1")
    r_ok = client.post("/api/auth/login", json={"username": "Kavin M", "password": new_pw})
    assert r_ok.status_code in (200, 429)
    r_limited = client.post("/api/auth/login", json={"username": "Kavin M", "password": new_pw})
    assert r_limited.status_code == 429
    assert "Retry-After" in r_limited.headers


def test_email_based_6digit_recovery_flow(isolated_env):
    client, _, _ = isolated_env

    # Auth status exposes email_configured flag cleanly
    st = client.get("/api/auth/status")
    assert st.status_code == 200
    assert st.json()["email_configured"] is False

    # Wrong email must not issue any recovery code
    wrong_rec = client.post("/api/auth/recovery-request", json={"email": "wrong@example.com"})
    assert wrong_rec.status_code == 200
    with get_db() as conn:
        assert conn.execute("SELECT COUNT(*) FROM recovery_tokens").fetchone()[0] == 0

    # Registered email generates a 6-digit numeric code (never leaked in HTTP response)
    ok_rec = client.post("/api/auth/recovery-request", json={"email": "kavin236k@gmail.com"})
    assert ok_rec.status_code == 200
    assert "instructions" in ok_rec.text.lower()
    with get_db() as conn:
        row = conn.execute(
            "SELECT body_text FROM security_email_outbox ORDER BY id DESC LIMIT 1"
        ).fetchone()
        assert row is not None
        lines = row["body_text"].splitlines()
        idx = next(i + 1 for i, l in enumerate(lines) if "One-Time Recovery Token" in l)
        code = lines[idx].strip()
        assert len(code) == 6 and code.isdigit()
        assert code not in ok_rec.text

    # Reset password using the 6-digit code
    updated_pw = f"EmailReset_{secrets.token_urlsafe(8)}!"
    conf = client.post(
        "/api/auth/recovery-confirm",
        json={"token": code, "new_password": updated_pw},
    )
    assert conf.status_code == 200

    # Reusing the same 6-digit code must fail
    reuse = client.post(
        "/api/auth/recovery-confirm",
        json={"token": code, "new_password": updated_pw + "2"},
    )
    assert reuse.status_code == 400

    # Sign in with the newly reset password succeeds
    login_ok = client.post(
        "/api/auth/login",
        json={"username": "Kavin M", "password": updated_pw},
    )
    assert login_ok.status_code == 200
    assert login_ok.json()["authenticated"] is True


def test_resend_provider_delivery_and_gmail_sender_fallback(isolated_env, monkeypatch: pytest.MonkeyPatch):
    client, _, _ = isolated_env
    captured: dict = {}

    class FakeResp:
        status_code = 200

    def fake_post(url, headers=None, json=None, timeout=10.0):
        captured["url"] = url
        captured["json"] = json
        return FakeResp()

    monkeypatch.setenv("RESEND_API_KEY", "re_test_dummy_key_123456")
    monkeypatch.setenv("EMAIL_FROM", "Portfolio Security <kavin236k@gmail.com>")
    monkeypatch.setattr("app.email_service.httpx.post", fake_post)

    assert client.get("/api/auth/status").json()["email_configured"] is True

    res = client.post("/api/auth/recovery-request", json={"email": "kavin236k@gmail.com"})
    assert res.status_code == 200
    assert res.json()["email_configured"] is True
    assert res.json()["email_delivered"] is True
    assert captured["json"]["from"] == "Portfolio Security <onboarding@resend.dev>"
    assert captured["json"]["to"] == ["kavin236k@gmail.com"]


def test_seed_backfills_forestguard_links_on_existing_db(isolated_env):
    from app.seed import seed_initial_data

    client, _, _ = isolated_env
    with get_db() as conn:
        conn.execute(
            """
            UPDATE projects
            SET demo_url = '', repo_url = 'https://github.com/kavin236/FOREST-GUARD-AI'
            WHERE slug = 'forestguard-ai'
            """
        )
        conn.execute(
            """
            UPDATE certificates
            SET website_url = '', repo_url = ''
            WHERE title = 'KIT International Hackathon 5.0 – Round 1 Participation'
            """
        )
        conn.execute(
            """
            UPDATE achievements
            SET website_url = '', repo_url = ''
            WHERE title = 'KIT International Hackathon 5.0 – Round 1 Participant'
            """
        )
        conn.execute(
            """
            UPDATE projects
            SET demo_url = 'https://custom.example.com/override'
            WHERE slug = 'smart-library-management-system'
            """
        )

    seed_initial_data()

    data = client.get("/api/portfolio").json()
    fg_project = next(p for p in data["projects"] if p["slug"] == "forestguard-ai")
    assert fg_project["demo_url"] == "https://kavin236.github.io/forest-guard-ai/"
    assert fg_project["repo_url"] == "https://github.com/kavin236/forest-guard-ai"

    lib_project = next(p for p in data["projects"] if p["slug"] == "smart-library-management-system")
    assert lib_project["demo_url"] == "https://custom.example.com/override"

    kit_cert = next(c for c in data["certificates"] if "KIT International Hackathon 5.0" in c["title"])
    assert kit_cert["website_url"] == "https://kavin236.github.io/forest-guard-ai/"
    assert kit_cert["repo_url"] == "https://github.com/kavin236/forest-guard-ai"

    kit_ach = next(a for a in data["achievements"] if "KIT International Hackathon 5.0" in a["title"])
    assert kit_ach["website_url"] == "https://kavin236.github.io/forest-guard-ai/"
    assert kit_ach["repo_url"] == "https://github.com/kavin236/forest-guard-ai"


def test_seed_backfills_new_course_and_webinar_certificates_idempotently(isolated_env):
    from app.seed import SEED_MIGRATIONS, seed_initial_data

    client, _, _ = isolated_env
    with get_db() as conn:
        # Simulate an older persistent DB (like production) before the Dec 30 backfills
        conn.execute(
            "DELETE FROM seed_migrations WHERE migration_key IN ({})".format(
                ",".join("?" for _ in SEED_MIGRATIONS)
            ),
            [m[0] for m in SEED_MIGRATIONS],
        )
        conn.execute("DELETE FROM certificates WHERE title LIKE '%Runner%' OR display_order >= 10")
        conn.execute("DELETE FROM activities WHERE display_order >= 12")

    seed_initial_data()

    data = client.get("/api/portfolio").json()
    cert_titles = {c["title"] for c in data["certificates"]}
    assert "Data Fundamentals" in cert_titles
    assert "AI|E Workshop (Webinar)" in cert_titles
    assert "Anatomy of an AI Agent Hijack: Breaking Multi-Agent Workflows (Webinar)" in cert_titles
    assert "Simulink Onramp" in cert_titles
    assert "Salesforce Administrator & App Builder" in cert_titles
    # Must not resurrect previously deleted certificates
    assert not any("Runner" in t for t in cert_titles)

    act_titles = {a["title"] for a in data["activities"]}
    assert "IBM SkillsBuild – Data Fundamentals Certification" in act_titles
    assert "EC-Council Webinar: AI|E Workshop" in act_titles
    assert "EC-Council Webinar: Anatomy of an AI Agent Hijack" in act_titles
    assert "MathWorks Simulink Onramp Certification" in act_titles
    assert "Simplilearn SkillUP – Salesforce Administrator & App Builder" in act_titles

    # Subsequent restarts must stay idempotent even if an admin deletes a backfilled cert later
    with get_db() as conn:
        conn.execute("DELETE FROM certificates WHERE title = 'Simulink Onramp'")
    seed_initial_data()
    data_after = client.get("/api/portfolio").json()
    assert not any(c["title"] == "Simulink Onramp" for c in data_after["certificates"])


def test_seed_migrates_ecodrip_cropguard_and_removes_smart_move_on_existing_db(isolated_env):
    import json
    from app.seed import SEED_MIGRATION_ECODRIP_CROPGUARD, seed_initial_data

    client, _, _ = isolated_env
    with get_db() as conn:
        conn.execute("DELETE FROM seed_migrations WHERE migration_key = ?", (SEED_MIGRATION_ECODRIP_CROPGUARD,))
        conn.execute(
            "UPDATE portfolio_profile SET about_highlights = ? WHERE id = 1",
            (json.dumps(["Active participant in hackathons including Fusion 2026, Smart India Hackathon (SIH), Smart Move, and KIT International Hackathon 5.0"]),),
        )
        conn.execute(
            "UPDATE projects SET badge = 'Hackathon Concept', demo_url = '', repo_url = '', is_concept = 1, context_note = 'Developed as a concept for Smart Move Hackathon' WHERE slug = 'cropguard-ai'"
        )
        conn.execute(
            "UPDATE certificates SET title = 'Smart India Hackathon (SIH) Participation', website_url = '', repo_url = '' WHERE title LIKE 'Smart India Hackathon%'"
        )
        conn.execute(
            "UPDATE certificates SET title = 'Waste to Health Project Expo Certificate', website_url = '', repo_url = '' WHERE title LIKE 'Waste to Health%'"
        )
        conn.execute(
            "UPDATE achievements SET title = 'Smart India Hackathon (SIH) Participant', website_url = '', repo_url = '' WHERE title LIKE 'Smart India Hackathon%'"
        )
        conn.execute(
            "UPDATE achievements SET title = 'Waste to Health Project Expo Participant', website_url = '', repo_url = '' WHERE title LIKE 'Waste to Health%'"
        )
        conn.execute(
            "INSERT INTO achievements (title, category, summary, context, website_url, repo_url, display_order) VALUES ('Smart Move Hackathon Concept Contributor', 'Hackathon', 'Formulated CropGuard AI concept.', 'Smart Move Hackathon', '', '', 4)"
        )

    seed_initial_data()

    data = client.get("/api/portfolio").json()
    assert not any("Smart Move" in h for h in data["profile"]["about_highlights"])
    assert not any("Smart Move" in a["title"] for a in data["achievements"])

    crop_proj = next(p for p in data["projects"] if p["slug"] == "cropguard-ai")
    assert crop_proj["demo_url"] == "https://cropguard-ai-ngae.onrender.com"
    assert crop_proj["repo_url"] == "https://github.com/kavin236/cropguard-ai"
    assert "Smart Move" not in crop_proj["context_note"]

    sih_ach = next(a for a in data["achievements"] if "Smart India Hackathon" in a["title"])
    assert sih_ach["website_url"] == "https://cropguard-ai-ngae.onrender.com"
    eco_ach = next(a for a in data["achievements"] if "ECO DRIP" in a["title"])
    assert eco_ach["website_url"] == "https://eco-drip.onrender.com"

