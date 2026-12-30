import { useEffect, useRef, useState } from "react";
import {
  Camera,
  FileText,
  KeyRound,
  Linkedin,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  Shield,
  Trash2,
  Upload,
} from "lucide-react";
import { apiFetch, resolveMediaUrl, setCsrfToken } from "../api/client";
import { ShieldEmblem } from "./ShieldEmblem";

const TABS = [
  { id: "about", label: "About & Resume" },
  { id: "projects", label: "Projects" },
  { id: "certificates", label: "Certificates (JPG)" },
  { id: "linkedin_sync", label: "LinkedIn Auto-Sync" },
  { id: "skills", label: "Skills" },
  { id: "activities", label: "LinkedIn Updates" },
  { id: "achievements", label: "Achievements" },
  { id: "security", label: "Security & Password" },
];

export function AdminDashboard({
  portfolio,
  adminUser,
  onRefreshPortfolio,
  onLogout,
  onBackHome,
}) {
  const [activeTab, setActiveTab] = useState("about");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const certTitleInputRef = useRef(null);

  // About Form State
  const [aboutForm, setAboutForm] = useState(() => ({
    ...portfolio.profile,
    highlightsText: (portfolio.profile.about_highlights || []).join("\n"),
  }));

  // Project Form State
  const emptyProject = {
    id: null,
    slug: "",
    title: "",
    category: "Maker Space Lab",
    badge: "",
    summary: "",
    working_principle: "",
    applicationsText: "",
    technologiesText: "",
    context_note: "",
    image_url: "",
    repo_url: "",
    demo_url: "",
    is_concept: false,
    display_order: 0,
  };
  const [projForm, setProjForm] = useState(emptyProject);

  // Certificate Form State
  const emptyCert = {
    id: null,
    title: "",
    issuer: "",
    category: "Programming & Technology",
    issued_date: "",
    linkedin_post_url: "",
    website_url: "",
    repo_url: "",
    description: "",
    image_url: "",
    verified_note: "",
    display_order: 0,
  };
  const [certForm, setCertForm] = useState(emptyCert);

  // Skill Form State
  const emptySkill = {
    id: null,
    name: "",
    category: "Electronics",
    level: "Beginner",
    notes: "",
    display_order: 0,
  };
  const [skillForm, setSkillForm] = useState(emptySkill);

  // Activity Form State
  const emptyActivity = {
    id: null,
    title: "",
    topic_type: "Maker Space",
    summary: "",
    linkedin_post_url: "",
    date_label: "",
    display_order: 0,
  };
  const [actForm, setActForm] = useState(emptyActivity);

  // Achievement Form State
  const emptyAchievement = {
    id: null,
    title: "",
    category: "Hackathon",
    summary: "",
    context: "",
    display_order: 0,
  };
  const [achForm, setAchForm] = useState(emptyAchievement);

  // Security Logs & Password State
  const [securityLogs, setSecurityLogs] = useState({ audit_logs: [], security_emails: [] });
  const [pwForm, setPwForm] = useState({ current_password: "", new_password: "" });

  // LinkedIn Sync State
  const emptySync = {
    item_type: "auto",
    title: "",
    issuer: "",
    category: "",
    issued_date: "",
    linkedin_post_url: "",
    summary: "",
  };
  const [syncForm, setSyncForm] = useState(emptySync);
  const [syncFile, setSyncFile] = useState(null);

  useEffect(() => {
    setAboutForm({
      ...portfolio.profile,
      highlightsText: (portfolio.profile.about_highlights || []).join("\n"),
    });
  }, [portfolio.profile]);

  useEffect(() => {
    if (activeTab === "security") {
      apiFetch("/api/admin/security-logs")
        .then(setSecurityLogs)
        .catch(() => {});
    }
  }, [activeTab]);

  const flash = (msg) => {
    setError("");
    setNotice(msg);
  };

  const handleAction = async (fn, successMsg) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await fn();
      await onRefreshPortfolio();
      if (successMsg) flash(successMsg);
    } catch (err) {
      if (err.status === 401) {
        onLogout();
        return;
      }
      setError(err.message || "Operation failed.");
    } finally {
      setBusy(false);
    }
  };

  const uploadImageFile = async (e, onSuccessUrl) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    await handleAction(async () => {
      const res = await apiFetch("/api/admin/upload-image", {
        method: "POST",
        body: formData,
      });
      onSuccessUrl(res.image_url);
    }, "Image uploaded securely.");
  };

  const uploadCertificateFile = async (e, targetCert = null) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);

    const activeTarget = targetCert || certForm;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await apiFetch("/api/admin/upload-certificate", {
        method: "POST",
        body: formData,
      });
      const nextUrl = res.image_url;

      if (!targetCert || targetCert.id === certForm.id) {
        setCertForm((prev) => ({ ...prev, image_url: nextUrl }));
      }

      if (activeTarget.id && activeTarget.title.trim()) {
        await apiFetch(`/api/admin/certificates/${activeTarget.id}`, {
          method: "PUT",
          body: JSON.stringify({
            title: activeTarget.title,
            issuer: activeTarget.issuer || "",
            category: activeTarget.category || "Programming & Technology",
            issued_date: activeTarget.issued_date || "",
            linkedin_post_url: activeTarget.linkedin_post_url || "",
            website_url: activeTarget.website_url || "",
            repo_url: activeTarget.repo_url || "",
            description: activeTarget.description || "",
            image_url: nextUrl,
            verified_note: activeTarget.verified_note || "",
            display_order: Number(activeTarget.display_order) || 0,
          }),
        });
        await onRefreshPortfolio();
        flash(`Photo uploaded & converted to JPG for "${activeTarget.title}".`);
      } else {
        flash("Certificate photo uploaded & converted to JPG. Fill in details and click + Add Certificate.");
      }
    } catch (err) {
      if (err.status === 401) {
        onLogout();
        return;
      }
      setError(err.message || "Certificate upload failed.");
    } finally {
      setBusy(false);
    }
  };

  const saveAbout = (e) => {
    e.preventDefault();
    handleAction(
      () =>
        apiFetch("/api/admin/about", {
          method: "PUT",
          body: JSON.stringify({
            name: aboutForm.name,
            headline: aboutForm.headline,
            description: aboutForm.description,
            institution: aboutForm.institution,
            degree: aboutForm.degree,
            academic_year: aboutForm.academic_year,
            about_intro: aboutForm.about_intro,
            about_highlights: aboutForm.highlightsText
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean),
            github_url: aboutForm.github_url,
            linkedin_url: aboutForm.linkedin_url,
            public_email: aboutForm.public_email || "",
            contact_message: aboutForm.contact_message,
          }),
        }),
      "About Me & Profile details saved."
    );
  };

  const handleResumeUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    handleAction(
      () => apiFetch("/api/admin/resume", { method: "POST", body: fd }),
      "Resume PDF uploaded and enabled on Hero section."
    );
  };

  const saveProject = (e) => {
    e.preventDefault();
    const payload = {
      slug: projForm.slug || projForm.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title: projForm.title,
      category: projForm.category,
      badge: projForm.badge,
      summary: projForm.summary,
      working_principle: projForm.working_principle,
      applications: projForm.applicationsText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      technologies: projForm.technologiesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      context_note: projForm.context_note,
      image_url: projForm.image_url,
      repo_url: projForm.repo_url,
      demo_url: projForm.demo_url,
      is_concept: Boolean(projForm.is_concept),
      display_order: Number(projForm.display_order) || 0,
    };

    const req = projForm.id
      ? () => apiFetch(`/api/admin/projects/${projForm.id}`, { method: "PUT", body: JSON.stringify(payload) })
      : () => apiFetch("/api/admin/projects", { method: "POST", body: JSON.stringify(payload) });

    handleAction(async () => {
      await req();
      setProjForm(emptyProject);
    }, projForm.id ? "Project updated." : "Project added.");
  };

  const saveCertificate = (e) => {
    e.preventDefault();
    const payload = {
      title: certForm.title,
      issuer: certForm.issuer,
      category: certForm.category,
      issued_date: certForm.issued_date || "",
      linkedin_post_url: certForm.linkedin_post_url || "",
      website_url: certForm.website_url || "",
      repo_url: certForm.repo_url || "",
      description: certForm.description,
      image_url: certForm.image_url,
      verified_note: certForm.verified_note,
      display_order: Number(certForm.display_order) || 0,
    };
    const req = certForm.id
      ? () => apiFetch(`/api/admin/certificates/${certForm.id}`, { method: "PUT", body: JSON.stringify(payload) })
      : () => apiFetch("/api/admin/certificates", { method: "POST", body: JSON.stringify(payload) });

    handleAction(async () => {
      await req();
      setCertForm(emptyCert);
    }, certForm.id ? "Certificate updated." : "Certificate added.");
  };

  const saveSkill = (e) => {
    e.preventDefault();
    const payload = {
      name: skillForm.name,
      category: skillForm.category,
      level: skillForm.level,
      notes: skillForm.notes,
      display_order: Number(skillForm.display_order) || 0,
    };
    const req = skillForm.id
      ? () => apiFetch(`/api/admin/skills/${skillForm.id}`, { method: "PUT", body: JSON.stringify(payload) })
      : () => apiFetch("/api/admin/skills", { method: "POST", body: JSON.stringify(payload) });

    handleAction(async () => {
      await req();
      setSkillForm(emptySkill);
    }, skillForm.id ? "Skill updated." : "Skill added.");
  };

  const saveActivity = (e) => {
    e.preventDefault();
    const payload = {
      title: actForm.title,
      topic_type: actForm.topic_type,
      summary: actForm.summary,
      linkedin_post_url: actForm.linkedin_post_url,
      date_label: actForm.date_label,
      display_order: Number(actForm.display_order) || 0,
    };
    const req = actForm.id
      ? () => apiFetch(`/api/admin/activities/${actForm.id}`, { method: "PUT", body: JSON.stringify(payload) })
      : () => apiFetch("/api/admin/activities", { method: "POST", body: JSON.stringify(payload) });

    handleAction(async () => {
      await req();
      setActForm(emptyActivity);
    }, actForm.id ? "LinkedIn activity updated." : "LinkedIn activity added.");
  };

  const saveAchievement = (e) => {
    e.preventDefault();
    const payload = {
      title: achForm.title,
      category: achForm.category,
      summary: achForm.summary,
      context: achForm.context,
      display_order: Number(achForm.display_order) || 0,
    };
    const req = achForm.id
      ? () => apiFetch(`/api/admin/achievements/${achForm.id}`, { method: "PUT", body: JSON.stringify(payload) })
      : () => apiFetch("/api/admin/achievements", { method: "POST", body: JSON.stringify(payload) });

    handleAction(async () => {
      await req();
      setAchForm(emptyAchievement);
    }, achForm.id ? "Achievement updated." : "Achievement added.");
  };

  const handleLogoutClick = async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore network error on logout
    }
    setCsrfToken("");
    onLogout();
  };

  return (
    <section className="admin-shell">
      <div className="container">
        <div
          className="glass-card"
          style={{
            padding: "1.5rem",
            marginBottom: "1.5rem",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.9rem" }}>
            <ShieldEmblem size={46} detailed={false} />
            <div>
              <div className="section-eyebrow" style={{ marginBottom: "0.1rem" }}>
                Authenticated Administrator
              </div>
              <h1 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.4rem" }}>
                {adminUser.username} · Portfolio Content Studio
              </h1>
            </div>
          </div>

          <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onBackHome}>
              View Live Site
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleLogoutClick}>
              <LogOut size={14} />
              Sign Out
            </button>
          </div>
        </div>

        <div className="admin-tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              className={`filter-pill ${activeTab === t.id ? "is-active" : ""}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {notice && <div className="alert-banner alert-banner--info">{notice}</div>}
        {error && <div className="alert-banner alert-banner--error">{error}</div>}

        {/* ABOUT & RESUME */}
        {activeTab === "about" && (
          <div className="glass-card" style={{ padding: "1.6rem" }}>
            <h2 style={{ marginTop: 0, fontFamily: "var(--font-display)" }}>Edit Profile &amp; About Me</h2>
            <form onSubmit={saveAbout}>
              <div className="admin-grid-2">
                <div className="form-field">
                  <label className="form-label">Display Name</label>
                  <input className="form-input" value={aboutForm.name} onChange={(e) => setAboutForm({ ...aboutForm, name: e.target.value })} required />
                </div>
                <div className="form-field">
                  <label className="form-label">Institution</label>
                  <input className="form-input" value={aboutForm.institution} onChange={(e) => setAboutForm({ ...aboutForm, institution: e.target.value })} required />
                </div>
                <div className="form-field">
                  <label className="form-label">Degree</label>
                  <input className="form-input" value={aboutForm.degree} onChange={(e) => setAboutForm({ ...aboutForm, degree: e.target.value })} required />
                </div>
                <div className="form-field">
                  <label className="form-label">Academic Year</label>
                  <input className="form-input" value={aboutForm.academic_year} onChange={(e) => setAboutForm({ ...aboutForm, academic_year: e.target.value })} required />
                </div>
              </div>

              <div className="form-field">
                <label className="form-label">Hero Subheading</label>
                <input className="form-input" value={aboutForm.headline} onChange={(e) => setAboutForm({ ...aboutForm, headline: e.target.value })} required />
              </div>

              <div className="form-field">
                <label className="form-label">Hero Description</label>
                <textarea className="form-textarea" value={aboutForm.description} onChange={(e) => setAboutForm({ ...aboutForm, description: e.target.value })} required />
              </div>

              <div className="form-field">
                <label className="form-label">About Me Introduction</label>
                <textarea className="form-textarea" style={{ minHeight: 130 }} value={aboutForm.about_intro} onChange={(e) => setAboutForm({ ...aboutForm, about_intro: e.target.value })} required />
              </div>

              <div className="form-field">
                <label className="form-label">Key Highlights (one per line)</label>
                <textarea className="form-textarea" style={{ minHeight: 130 }} value={aboutForm.highlightsText} onChange={(e) => setAboutForm({ ...aboutForm, highlightsText: e.target.value })} />
              </div>

              <div className="admin-grid-2">
                <div className="form-field">
                  <label className="form-label">GitHub URL</label>
                  <input className="form-input" value={aboutForm.github_url} onChange={(e) => setAboutForm({ ...aboutForm, github_url: e.target.value })} required />
                </div>
                <div className="form-field">
                  <label className="form-label">LinkedIn URL</label>
                  <input className="form-input" value={aboutForm.linkedin_url} onChange={(e) => setAboutForm({ ...aboutForm, linkedin_url: e.target.value })} required />
                </div>
                <div className="form-field">
                  <label className="form-label">Public Contact Email (optional)</label>
                  <input className="form-input" value={aboutForm.public_email || ""} onChange={(e) => setAboutForm({ ...aboutForm, public_email: e.target.value })} placeholder="Leave blank to keep private" />
                </div>
                <div className="form-field">
                  <label className="form-label">Contact Closing Message</label>
                  <input className="form-input" value={aboutForm.contact_message} onChange={(e) => setAboutForm({ ...aboutForm, contact_message: e.target.value })} required />
                </div>
              </div>

              <button type="submit" className="btn btn-primary" disabled={busy}>
                <Save size={15} />
                Save Profile &amp; About Changes
              </button>
            </form>

            <hr style={{ borderColor: "var(--border-subtle)", margin: "1.75rem 0" }} />

            <h3 style={{ marginTop: 0, fontFamily: "var(--font-display)", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <FileText size={18} color="#38bdf8" />
              Resume PDF Management
            </h3>
            <p style={{ fontSize: "0.9rem", color: "var(--text-silver)" }}>
              The &ldquo;Download Resume&rdquo; button appears in your Hero section ONLY when a real PDF resume is uploaded here.
            </p>
            <div style={{ display: "flex", alignItems: "center", gap: "0.8rem", flexWrap: "wrap" }}>
              <label className="btn btn-outline-blue btn-sm" style={{ cursor: "pointer" }}>
                <Upload size={14} />
                Upload Resume PDF
                <input type="file" accept="application/pdf" style={{ display: "none" }} onChange={handleResumeUpload} />
              </label>
              {portfolio.profile.has_resume && (
                <>
                  <span className="tech-tag">Active: {portfolio.profile.resume_original_name}</span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleAction(() => apiFetch("/api/admin/resume", { method: "DELETE" }), "Resume removed.")}
                  >
                    <Trash2 size={14} />
                    Remove Resume
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* PROJECTS */}
        {activeTab === "projects" && (
          <div className="admin-grid-2" style={{ alignItems: "start" }}>
            <div className="glass-card" style={{ padding: "1.5rem" }}>
              <h2 style={{ marginTop: 0, fontFamily: "var(--font-display)", fontSize: "1.2rem" }}>
                {projForm.id ? `Edit Project: ${projForm.title}` : "Add New Project"}
              </h2>
              <form onSubmit={saveProject}>
                <div className="form-field">
                  <label className="form-label">Project Title</label>
                  <input className="form-input" value={projForm.title} onChange={(e) => setProjForm({ ...projForm, title: e.target.value })} required />
                </div>
                <div className="admin-grid-2">
                  <div className="form-field">
                    <label className="form-label">Category</label>
                    <select className="form-select" value={projForm.category} onChange={(e) => setProjForm({ ...projForm, category: e.target.value })}>
                      <option>Maker Space Lab</option>
                      <option>Hackathon Projects</option>
                      <option>Academic Work</option>
                    </select>
                  </div>
                  <div className="form-field">
                    <label className="form-label">Badge Label</label>
                    <input className="form-input" value={projForm.badge} onChange={(e) => setProjForm({ ...projForm, badge: e.target.value })} placeholder="Hardware Build / Concept" />
                  </div>
                </div>
                <div className="form-field">
                  <label className="form-label">Short Summary</label>
                  <textarea className="form-textarea" value={projForm.summary} onChange={(e) => setProjForm({ ...projForm, summary: e.target.value })} required />
                </div>
                <div className="form-field">
                  <label className="form-label">Working Principle / Architecture</label>
                  <textarea className="form-textarea" value={projForm.working_principle} onChange={(e) => setProjForm({ ...projForm, working_principle: e.target.value })} required />
                </div>
                <div className="form-field">
                  <label className="form-label">Practical Applications (one per line)</label>
                  <textarea className="form-textarea" value={projForm.applicationsText} onChange={(e) => setProjForm({ ...projForm, applicationsText: e.target.value })} />
                </div>
                <div className="form-field">
                  <label className="form-label">Technologies / Concepts (comma-separated)</label>
                  <input className="form-input" value={projForm.technologiesText} onChange={(e) => setProjForm({ ...projForm, technologiesText: e.target.value })} />
                </div>
                <div className="form-field">
                  <label className="form-label">Context Note</label>
                  <input className="form-input" value={projForm.context_note} onChange={(e) => setProjForm({ ...projForm, context_note: e.target.value })} />
                </div>
                <div className="form-field">
                  <label className="form-label">GitHub Repository URL (optional)</label>
                  <input className="form-input" value={projForm.repo_url} onChange={(e) => setProjForm({ ...projForm, repo_url: e.target.value })} />
                </div>
                <div className="form-field">
                  <label className="form-label">Project Image URL or Upload</label>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <input className="form-input" value={projForm.image_url} onChange={(e) => setProjForm({ ...projForm, image_url: e.target.value })} placeholder="/images/..." />
                    <label className="btn btn-outline-blue btn-sm" style={{ cursor: "pointer", whiteSpace: "nowrap" }}>
                      <Upload size={14} /> Upload
                      <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif" style={{ display: "none" }} onChange={(e) => uploadImageFile(e, (url) => setProjForm((p) => ({ ...p, image_url: url })))} />
                    </label>
                  </div>
                  {projForm.image_url && (
                    <img src={resolveMediaUrl(projForm.image_url)} alt="Project preview" style={{ marginTop: "0.5rem", maxHeight: 120, borderRadius: 8 }} />
                  )}
                </div>
                <div style={{ display: "flex", gap: "0.6rem" }}>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                    {projForm.id ? <Save size={14} /> : <Plus size={14} />}
                    {projForm.id ? "Save Changes" : "Add Project"}
                  </button>
                  {projForm.id && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setProjForm(emptyProject)}>
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="glass-card" style={{ padding: "1.5rem", display: "grid", gap: "0.75rem" }}>
              <h2 style={{ marginTop: 0, fontFamily: "var(--font-display)", fontSize: "1.2rem" }}>
                Existing Projects ({portfolio.projects.length})
              </h2>
              {portfolio.projects.map((p) => (
                <div key={p.id} className="admin-item-row">
                  <div>
                    <strong>{p.title}</strong>
                    <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{p.category}</div>
                  </div>
                  <div style={{ display: "flex", gap: "0.45rem" }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        setProjForm({
                          ...p,
                          applicationsText: (p.applications || []).join("\n"),
                          technologiesText: (p.technologies || []).join(", "),
                        })
                      }
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label={`Delete ${p.title}`}
                      onClick={() => handleAction(() => apiFetch(`/api/admin/projects/${p.id}`, { method: "DELETE" }), "Project deleted.")}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CERTIFICATES */}
        {activeTab === "certificates" && (
          <div className="admin-grid-2" style={{ alignItems: "start" }}>
            <div className="glass-card" style={{ padding: "1.5rem" }}>
              <h2 style={{ marginTop: 0, fontFamily: "var(--font-display)", fontSize: "1.2rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                {certForm.id ? <Save size={18} color="#38bdf8" /> : <Plus size={18} color="#38bdf8" />}
                {certForm.id ? `Edit Certificate: ${certForm.title}` : "Add New Certificate"}
              </h2>
              <form onSubmit={saveCertificate}>
                <div className="form-field">
                  <label className="form-label">Certificate Title</label>
                  <input
                    ref={certTitleInputRef}
                    className="form-input"
                    value={certForm.title}
                    onChange={(e) => setCertForm({ ...certForm, title: e.target.value })}
                    placeholder="e.g. Embedded Systems Workshop"
                    required
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Issuing Organization</label>
                  <input className="form-input" value={certForm.issuer} onChange={(e) => setCertForm({ ...certForm, issuer: e.target.value })} />
                </div>
                <div className="form-field">
                  <label className="form-label">Category (select preset or type custom)</label>
                  <input
                    className="form-input"
                    list="cert-category-options"
                    value={certForm.category}
                    onChange={(e) => setCertForm({ ...certForm, category: e.target.value })}
                    required
                  />
                  <datalist id="cert-category-options">
                    <option value="Programming & Technology" />
                    <option value="Cybersecurity & IoT" />
                    <option value="Engineering & Electronics" />
                    <option value="Hackathons & Competitions" />
                    <option value="Webinars" />
                    <option value="Workshops & Other Achievements" />
                  </datalist>
                </div>
                <div className="admin-grid-2">
                  <div className="form-field">
                    <label className="form-label">Issued Date (only when verified)</label>
                    <input className="form-input" value={certForm.issued_date || ""} onChange={(e) => setCertForm({ ...certForm, issued_date: e.target.value })} placeholder="e.g. Nov 2026" />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Original LinkedIn Post URL (optional)</label>
                    <input className="form-input" value={certForm.linkedin_post_url || ""} onChange={(e) => setCertForm({ ...certForm, linkedin_post_url: e.target.value })} placeholder="https://www.linkedin.com/posts/..." />
                  </div>
                </div>
                <div className="form-field">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={certForm.description} onChange={(e) => setCertForm({ ...certForm, description: e.target.value })} />
                </div>
                <div className="form-field">
                  <label className="form-label">Verification Note</label>
                  <input className="form-input" value={certForm.verified_note} onChange={(e) => setCertForm({ ...certForm, verified_note: e.target.value })} placeholder="Verified credential / participation note" />
                </div>
                <div className="form-field">
                  <label className="form-label">Certificate Photo (Auto-Converted to JPG for View Certificate)</label>
                  <label className="plus-upload-tile" aria-label="Upload certificate photo">
                    <span className="plus-upload-tile__icon">
                      <Plus size={22} />
                    </span>
                    <span style={{ fontWeight: 600, fontSize: "0.9rem", color: "var(--text-white)" }}>
                      {busy ? "Uploading & Converting to JPG..." : "+ Upload Certificate Photo"}
                    </span>
                    <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                      Supports JPG, PNG, WEBP, GIF, BMP, or PDF (saved as .jpg)
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,application/pdf,.pdf"
                      style={{ display: "none" }}
                      onChange={(e) => uploadCertificateFile(e)}
                    />
                  </label>
                  <input
                    className="form-input"
                    style={{ marginTop: "0.55rem" }}
                    value={certForm.image_url}
                    onChange={(e) => setCertForm({ ...certForm, image_url: e.target.value })}
                    placeholder="Uploaded .jpg path appears here automatically"
                  />
                  {certForm.image_url && (
                    certForm.image_url.toLowerCase().endsWith(".pdf") ? (
                      <div style={{ marginTop: "0.5rem", display: "flex", alignItems: "center", gap: "0.6rem" }}>
                        <span className="tech-tag" style={{ color: "var(--electric-blue)", borderColor: "var(--border-electric)" }}>
                          <FileText size={13} style={{ marginRight: "4px", verticalAlign: "-2px" }} />
                          PDF Certificate Attached
                        </span>
                        <a href={resolveMediaUrl(certForm.image_url)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
                          Preview PDF
                        </a>
                      </div>
                    ) : (
                      <img src={resolveMediaUrl(certForm.image_url)} alt="Certificate preview" style={{ marginTop: "0.5rem", maxHeight: 140, borderRadius: 8, border: "1px solid var(--border-subtle)" }} />
                    )
                  )}
                </div>
                {notice && <div className="alert-banner alert-banner--info">{notice}</div>}
                {error && <div className="alert-banner alert-banner--error">{error}</div>}
                <div style={{ display: "flex", gap: "0.6rem" }}>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                    {certForm.id ? <Save size={14} /> : <Plus size={14} />}
                    {certForm.id ? "Update Certificate" : "Add Certificate"}
                  </button>
                  {certForm.id && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCertForm(emptyCert)}>
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="glass-card" style={{ padding: "1.5rem", display: "grid", gap: "0.75rem" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem", flexWrap: "wrap" }}>
                <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.2rem" }}>
                  Certificates ({portfolio.certificates.length})
                </h2>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setCertForm(emptyCert);
                    setNotice("");
                    setError("");
                    certTitleInputRef.current?.focus();
                  }}
                >
                  <Plus size={15} />
                  Add Certificate
                </button>
              </div>
              {portfolio.certificates.map((c) => {
                const fileBadge = c.image_url
                  ? c.image_url.toLowerCase().endsWith(".pdf")
                    ? "PDF attached"
                    : "JPG photo attached"
                  : "No photo yet";
                return (
                <div key={c.id} className="admin-item-row">
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", minWidth: 0 }}>
                    <div className="cert-row-thumb">
                      {c.image_url && !c.image_url.toLowerCase().endsWith(".pdf") ? (
                        <img src={resolveMediaUrl(c.image_url)} alt={c.title} />
                      ) : (
                        <Camera size={16} />
                      )}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ display: "block" }}>{c.title}</strong>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                        {c.issuer || c.category} · <span style={{ color: c.image_url ? "var(--electric-blue)" : "var(--text-muted)" }}>{fileBadge}</span>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
                    <label
                      className="btn btn-outline-blue btn-sm"
                      style={{ cursor: "pointer" }}
                      title={`Upload JPG photo for ${c.title}`}
                    >
                      <Plus size={14} />
                      Photo
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,application/pdf,.pdf"
                        style={{ display: "none" }}
                        onChange={(e) => uploadCertificateFile(e, c)}
                      />
                    </label>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCertForm(c)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label={`Delete ${c.title}`}
                      onClick={() => handleAction(() => apiFetch(`/api/admin/certificates/${c.id}`, { method: "DELETE" }), "Certificate deleted.")}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SKILLS */}
        {activeTab === "skills" && (
          <div className="admin-grid-2" style={{ alignItems: "start" }}>
            <div className="glass-card" style={{ padding: "1.5rem" }}>
              <h2 style={{ marginTop: 0, fontFamily: "var(--font-display)", fontSize: "1.2rem" }}>
                {skillForm.id ? "Edit Skill" : "Add Skill"}
              </h2>
              <form onSubmit={saveSkill}>
                <div className="form-field">
                  <label className="form-label">Skill Name</label>
                  <input className="form-input" value={skillForm.name} onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })} required />
                </div>
                <div className="admin-grid-2">
                  <div className="form-field">
                    <label className="form-label">Category</label>
                    <select className="form-select" value={skillForm.category} onChange={(e) => setSkillForm({ ...skillForm, category: e.target.value })}>
                      <option>Electronics</option>
                      <option>Programming &amp; Technology</option>
                      <option>Professional Skills</option>
                    </select>
                  </div>
                  <div className="form-field">
                    <label className="form-label">Honest Proficiency Level</label>
                    <select className="form-select" value={skillForm.level} onChange={(e) => setSkillForm({ ...skillForm, level: e.target.value })}>
                      <option>Foundational</option>
                      <option>Beginner</option>
                      <option>Learning</option>
                      <option>Developing</option>
                      <option>Core Habit</option>
                    </select>
                  </div>
                </div>
                <div className="form-field">
                  <label className="form-label">Notes</label>
                  <input className="form-input" value={skillForm.notes} onChange={(e) => setSkillForm({ ...skillForm, notes: e.target.value })} />
                </div>
                <div style={{ display: "flex", gap: "0.6rem" }}>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                    <Save size={14} />
                    {skillForm.id ? "Update Skill" : "Add Skill"}
                  </button>
                  {skillForm.id && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSkillForm(emptySkill)}>
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="glass-card" style={{ padding: "1.5rem", display: "grid", gap: "0.75rem" }}>
              <h2 style={{ marginTop: 0, fontFamily: "var(--font-display)", fontSize: "1.2rem" }}>
                Technical Skills ({portfolio.skills.length})
              </h2>
              {portfolio.skills.map((s) => (
                <div key={s.id} className="admin-item-row">
                  <div>
                    <strong>{s.name}</strong>
                    <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                      {s.category} · {s.level}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "0.45rem" }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSkillForm(s)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleAction(() => apiFetch(`/api/admin/skills/${s.id}`, { method: "DELETE" }), "Skill deleted.")}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* LINKEDIN ACTIVITIES */}
        {activeTab === "activities" && (
          <div className="admin-grid-2" style={{ alignItems: "start" }}>
            <div className="glass-card" style={{ padding: "1.5rem" }}>
              <h2 style={{ marginTop: 0, fontFamily: "var(--font-display)", fontSize: "1.2rem" }}>
                {actForm.id ? "Edit LinkedIn Activity" : "Add LinkedIn Activity"}
              </h2>
              <form onSubmit={saveActivity}>
                <div className="form-field">
                  <label className="form-label">Update Title</label>
                  <input className="form-input" value={actForm.title} onChange={(e) => setActForm({ ...actForm, title: e.target.value })} required />
                </div>
                <div className="admin-grid-2">
                  <div className="form-field">
                    <label className="form-label">Topic Type</label>
                    <select className="form-select" value={actForm.topic_type} onChange={(e) => setActForm({ ...actForm, topic_type: e.target.value })}>
                      <option>Maker Space</option>
                      <option>Certification</option>
                      <option>Webinar</option>
                      <option>Hackathon</option>
                      <option>Project Expo</option>
                    </select>
                  </div>
                  <div className="form-field">
                    <label className="form-label">Context / Date Label</label>
                    <input className="form-input" value={actForm.date_label} onChange={(e) => setActForm({ ...actForm, date_label: e.target.value })} />
                  </div>
                </div>
                <div className="form-field">
                  <label className="form-label">Summary</label>
                  <textarea className="form-textarea" value={actForm.summary} onChange={(e) => setActForm({ ...actForm, summary: e.target.value })} required />
                </div>
                <div className="form-field">
                  <label className="form-label">Actual LinkedIn Post URL (optional)</label>
                  <input className="form-input" value={actForm.linkedin_post_url} onChange={(e) => setActForm({ ...actForm, linkedin_post_url: e.target.value })} placeholder="https://www.linkedin.com/posts/..." />
                </div>
                <div style={{ display: "flex", gap: "0.6rem" }}>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                    <Save size={14} />
                    {actForm.id ? "Update Activity" : "Add Activity"}
                  </button>
                  {actForm.id && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setActForm(emptyActivity)}>
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="glass-card" style={{ padding: "1.5rem", display: "grid", gap: "0.75rem" }}>
              <h2 style={{ marginTop: 0, fontFamily: "var(--font-display)", fontSize: "1.2rem" }}>
                Timeline Updates ({portfolio.activities.length})
              </h2>
              {portfolio.activities.map((a) => (
                <div key={a.id} className="admin-item-row">
                  <div>
                    <strong>{a.title}</strong>
                    <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{a.topic_type}</div>
                  </div>
                  <div style={{ display: "flex", gap: "0.45rem" }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActForm(a)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleAction(() => apiFetch(`/api/admin/activities/${a.id}`, { method: "DELETE" }), "Activity removed.")}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ACHIEVEMENTS */}
        {activeTab === "achievements" && (
          <div className="admin-grid-2" style={{ alignItems: "start" }}>
            <div className="glass-card" style={{ padding: "1.5rem" }}>
              <h2 style={{ marginTop: 0, fontFamily: "var(--font-display)", fontSize: "1.2rem" }}>
                {achForm.id ? "Edit Achievement" : "Add Achievement"}
              </h2>
              <form onSubmit={saveAchievement}>
                <div className="form-field">
                  <label className="form-label">Achievement Title</label>
                  <input className="form-input" value={achForm.title} onChange={(e) => setAchForm({ ...achForm, title: e.target.value })} required />
                </div>
                <div className="admin-grid-2">
                  <div className="form-field">
                    <label className="form-label">Category</label>
                    <input className="form-input" value={achForm.category} onChange={(e) => setAchForm({ ...achForm, category: e.target.value })} required />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Event Context</label>
                    <input className="form-input" value={achForm.context} onChange={(e) => setAchForm({ ...achForm, context: e.target.value })} />
                  </div>
                </div>
                <div className="form-field">
                  <label className="form-label">Summary</label>
                  <textarea className="form-textarea" value={achForm.summary} onChange={(e) => setAchForm({ ...achForm, summary: e.target.value })} required />
                </div>
                <div style={{ display: "flex", gap: "0.6rem" }}>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                    <Save size={14} />
                    {achForm.id ? "Update Achievement" : "Add Achievement"}
                  </button>
                  {achForm.id && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAchForm(emptyAchievement)}>
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="glass-card" style={{ padding: "1.5rem", display: "grid", gap: "0.75rem" }}>
              <h2 style={{ marginTop: 0, fontFamily: "var(--font-display)", fontSize: "1.2rem" }}>
                Achievements ({portfolio.achievements.length})
              </h2>
              {portfolio.achievements.map((ach) => (
                <div key={ach.id} className="admin-item-row">
                  <div>
                    <strong>{ach.title}</strong>
                    <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{ach.category}</div>
                  </div>
                  <div style={{ display: "flex", gap: "0.45rem" }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAchForm(ach)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleAction(() => apiFetch(`/api/admin/achievements/${ach.id}`, { method: "DELETE" }), "Achievement deleted.")}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* LINKEDIN AUTO-SYNC & JPG IMPORTER */}
        {activeTab === "linkedin_sync" && (
          <div className="admin-grid-2" style={{ alignItems: "start" }}>
            <div className="glass-card" style={{ padding: "1.5rem" }}>
              <h2 style={{ marginTop: 0, fontFamily: "var(--font-display)", fontSize: "1.2rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Linkedin size={18} color="#38bdf8" />
                Import LinkedIn Post &amp; Convert Certificate to JPG
              </h2>
              <p style={{ fontSize: "0.86rem", color: "var(--text-silver)", marginTop: 0 }}>
                Automatically categorizes your Certification, Participation, or Project, converts the attached image or PDF into an optimized <code>.jpg</code> for <strong>View Certificate</strong>, and adds an update to <strong>Learning &amp; Professional Journey</strong>.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData();
                  fd.append("item_type", syncForm.item_type);
                  fd.append("title", syncForm.title);
                  fd.append("issuer", syncForm.issuer);
                  fd.append("category", syncForm.category);
                  fd.append("issued_date", syncForm.issued_date);
                  fd.append("linkedin_post_url", syncForm.linkedin_post_url);
                  fd.append("summary", syncForm.summary);
                  if (syncFile) {
                    fd.append("file", syncFile);
                  }
                  handleAction(async () => {
                    const res = await apiFetch("/api/admin/linkedin-import", {
                      method: "POST",
                      body: fd,
                    });
                    setSyncForm(emptySync);
                    setSyncFile(null);
                    if (res.linkedin_fetch_status === "auth_required") {
                      flash(`Synced ${res.kind} in JPG format (${res.category}) using your provided details (LinkedIn blocked unauthenticated scrape).`);
                    }
                  }, "Synced LinkedIn item & JPG certificate to live portfolio and Journey timeline!");
                }}
              >
                <div className="admin-grid-2">
                  <div className="form-field">
                    <label className="form-label">Post Type</label>
                    <select className="form-select" value={syncForm.item_type} onChange={(e) => setSyncForm({ ...syncForm, item_type: e.target.value })}>
                      <option value="auto">Auto-Detect (Certification / Participation / Project)</option>
                      <option value="certification">Certification</option>
                      <option value="participation">Hackathon / Participation</option>
                      <option value="project">Project Showcase</option>
                    </select>
                  </div>
                  <div className="form-field">
                    <label className="form-label">Issued Date (optional)</label>
                    <input className="form-input" value={syncForm.issued_date} onChange={(e) => setSyncForm({ ...syncForm, issued_date: e.target.value })} placeholder="e.g. Dec 2026" />
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">LinkedIn Post URL (optional)</label>
                  <input className="form-input" value={syncForm.linkedin_post_url} onChange={(e) => setSyncForm({ ...syncForm, linkedin_post_url: e.target.value })} placeholder="https://www.linkedin.com/posts/..." />
                </div>

                <div className="form-field">
                  <label className="form-label">Title (or leave blank if post URL is public)</label>
                  <input className="form-input" value={syncForm.title} onChange={(e) => setSyncForm({ ...syncForm, title: e.target.value })} placeholder="e.g. Cisco Introduction to IoT" />
                </div>

                <div className="admin-grid-2">
                  <div className="form-field">
                    <label className="form-label">Issuing Organization</label>
                    <input className="form-input" value={syncForm.issuer} onChange={(e) => setSyncForm({ ...syncForm, issuer: e.target.value })} placeholder="e.g. MathWorks / Cisco" />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Category Override (optional)</label>
                    <input className="form-input" list="cert-category-options" value={syncForm.category} onChange={(e) => setSyncForm({ ...syncForm, category: e.target.value })} placeholder="Auto-categorized if blank" />
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">Post Summary / Description</label>
                  <textarea className="form-textarea" value={syncForm.summary} onChange={(e) => setSyncForm({ ...syncForm, summary: e.target.value })} placeholder="Summary for Certificate card and Journey timeline" />
                </div>

                <div className="form-field">
                  <label className="form-label">Certificate Image or PDF (automatically saved as JPG)</label>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.7rem", flexWrap: "wrap" }}>
                    <label className="btn btn-outline-blue btn-sm" style={{ cursor: "pointer" }}>
                      <Upload size={14} /> Choose Image / PDF
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,application/pdf,.pdf"
                        style={{ display: "none" }}
                        onChange={(e) => setSyncFile(e.target.files?.[0] || null)}
                      />
                    </label>
                    {syncFile && <span className="tech-tag">{syncFile.name} → converts to .jpg</span>}
                  </div>
                </div>

                <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                  <RefreshCw size={14} />
                  {busy ? "Syncing & Converting to JPG..." : "Sync to Portfolio & Journey"}
                </button>
              </form>
            </div>

            <div className="glass-card" style={{ padding: "1.5rem" }}>
              <h2 style={{ marginTop: 0, fontFamily: "var(--font-display)", fontSize: "1.2rem" }}>
                Automated Webhook Setup (Zapier / Make / n8n)
              </h2>
              <p style={{ fontSize: "0.88rem", color: "var(--text-silver)", lineHeight: 1.6 }}>
                LinkedIn blocks unauthenticated scraping of private personal feeds and restricts personal post-reading APIs to approved partners. To trigger automatic uploads whenever you share a new LinkedIn post, connect an automation tool like <strong>Zapier</strong> or <strong>Make</strong> to this server-authenticated webhook:
              </p>
              <div className="alert-banner alert-banner--info" style={{ fontFamily: "var(--font-mono)", fontSize: "0.78rem" }}>
                <div><strong>POST</strong> /api/webhooks/linkedin-sync</div>
                <div><strong>Header:</strong> X-Webhook-Secret: &lt;WEBHOOK_SYNC_SECRET from backend .env&gt;</div>
                <div><strong>Payload JSON:</strong> {`{ "item_type": "auto", "title": "...", "issuer": "...", "summary": "...", "linkedin_post_url": "...", "image_url": "https://..." }`}</div>
              </div>
              <p style={{ fontSize: "0.84rem", color: "var(--text-muted)", marginBottom: 0 }}>
                All incoming webhook images are SSRF-checked, converted into optimized <code>.jpg</code> files on the server, auto-categorized, and logged in your Security Audit Log.
              </p>
            </div>
          </div>
        )}

        {/* SECURITY LOGS & PASSWORD */}
        {activeTab === "security" && (
          <div className="admin-grid-2" style={{ alignItems: "start" }}>
            <div className="glass-card" style={{ padding: "1.5rem" }}>
              <h2 style={{ marginTop: 0, fontFamily: "var(--font-display)", fontSize: "1.2rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <KeyRound size={18} color="#38bdf8" />
                Rotate Administrator Password
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAction(async () => {
                    await apiFetch("/api/admin/change-password", {
                      method: "POST",
                      body: JSON.stringify(pwForm),
                    });
                    setPwForm({ current_password: "", new_password: "" });
                  }, "Administrator password updated cleanly.");
                }}
              >
                <div className="form-field">
                  <label className="form-label">Current Password</label>
                  <input
                    type="password"
                    className="form-input"
                    value={pwForm.current_password}
                    onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
                    required
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">New Password (min 8 chars)</label>
                  <input
                    type="password"
                    className="form-input"
                    minLength={8}
                    value={pwForm.new_password}
                    onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                  Update Password
                </button>
              </form>
            </div>

            <div className="glass-card" style={{ padding: "1.5rem" }}>
              <h2 style={{ marginTop: 0, fontFamily: "var(--font-display)", fontSize: "1.2rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Shield size={18} color="#c81d25" />
                Recent Security Audit &amp; Alert Log
              </h2>
              <div style={{ display: "grid", gap: "0.55rem", maxHeight: "340px", overflowY: "auto" }}>
                {securityLogs.audit_logs.map((log) => (
                  <div key={log.id} className="admin-item-row" style={{ padding: "0.7rem 0.9rem" }}>
                    <div>
                      <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem", color: "var(--electric-blue)" }}>
                        {log.event_type}
                      </div>
                      <div style={{ fontSize: "0.84rem" }}>{log.details}</div>
                    </div>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.7rem", color: "var(--text-muted)", textAlign: "right" }}>
                      {log.ip_address || "server"}
                      <br />
                      {log.created_at.slice(0, 19).replace("T", " ")}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
