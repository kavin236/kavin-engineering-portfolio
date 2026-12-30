import { useMemo, useState } from "react";
import { Award, Calendar, ExternalLink, Eye, FileText } from "lucide-react";
import { resolveMediaUrl } from "../api/client";
import { useScrollReveal } from "../hooks/useScrollReveal";
import { getWebsiteLabel } from "../utils/websiteLabels";
import { CertificateModal } from "./CertificateModal";

const CERT_CATEGORIES = [
  "All",
  "Programming & Technology",
  "Cybersecurity & IoT",
  "Engineering & Electronics",
  "Hackathons & Competitions",
  "Webinars",
  "Workshops & Other Achievements",
];

function isPdfUrl(url) {
  return (url || "").toLowerCase().split("?")[0].endsWith(".pdf");
}

export function CertificatesSection({ certificates, achievements }) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [activeCert, setActiveCert] = useState(null);
  const [ref, visible] = useScrollReveal();

  const categories = useMemo(() => {
    const dynamic = Array.from(new Set(certificates.map((c) => c.category)));
    return Array.from(new Set([...CERT_CATEGORIES, ...dynamic]));
  }, [certificates]);

  const filtered = useMemo(() => {
    if (selectedCategory === "All") return certificates;
    return certificates.filter((c) => c.category === selectedCategory);
  }, [certificates, selectedCategory]);

  return (
    <section id="certificates" className="section">
      <div className={`container reveal ${visible ? "is-visible" : ""}`} ref={ref}>
        <div className="section-header">
          <span className="section-eyebrow">Certifications &amp; Achievements</span>
          <h2 className="section-title">Verified Certifications &amp; Technical Events</h2>
          <p className="section-subtitle">
            Continuous skill development across programming, engineering simulation, data fundamentals, cybersecurity, IoT, AI webinars, safety workshops, hackathons, and project expos. Original certificate files uploaded through the Admin Dashboard appear automatically here.
          </p>
        </div>

        <div className="filter-bar" role="tablist" aria-label="Filter certificates by category">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat}
              className={`filter-pill ${selectedCategory === cat ? "is-active" : ""}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="glass-card" style={{ padding: "1.75rem", textAlign: "center", color: "var(--text-muted)" }}>
            No certificates in <strong>{selectedCategory}</strong> yet. Upload or categorize certificates in the Admin Dashboard.
          </div>
        ) : (
          <div className="certs-grid">
            {filtered.map((cert) => (
              <article key={cert.id} className="glass-card cert-card">
                <div className="cert-card__thumb">
                  {cert.image_url ? (
                    isPdfUrl(cert.image_url) ? (
                      <>
                        <FileText size={28} color="#38bdf8" />
                        <div style={{ fontWeight: 600, fontSize: "0.9rem", color: "var(--text-white)" }}>
                          {cert.title}
                        </div>
                        <div className="cert-card__issuer">PDF Certificate Attached</div>
                      </>
                    ) : (
                      <img
                        src={resolveMediaUrl(cert.image_url)}
                        alt={cert.title}
                        loading="lazy"
                        style={
                          cert.image_url.includes("trophy")
                            ? { objectFit: "contain", background: "#050b18" }
                            : undefined
                        }
                      />
                    )
                  ) : (
                    <>
                      <Award size={26} color="#38bdf8" />
                      <div style={{ fontWeight: 600, fontSize: "0.9rem", color: "var(--text-white)" }}>
                        {cert.title}
                      </div>
                      {cert.issuer && <div className="cert-card__issuer">{cert.issuer}</div>}
                    </>
                  )}
                </div>

                <div>
                  <div
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.7rem",
                      color: "var(--text-muted)",
                      marginBottom: "0.25rem",
                    }}
                  >
                    {cert.category}
                  </div>
                  <h3 style={{ margin: "0 0 0.25rem", fontFamily: "var(--font-display)", fontSize: "1.08rem" }}>
                    {cert.title}
                  </h3>
                  {cert.issuer && (
                    <div style={{ fontSize: "0.84rem", color: "var(--electric-blue)", fontWeight: 500 }}>
                      {cert.issuer}
                    </div>
                  )}
                  {cert.issued_date && (
                    <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.2rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                      <Calendar size={12} />
                      {cert.issued_date}
                    </div>
                  )}
                </div>

                {cert.description && (
                  <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-silver)", lineHeight: 1.55 }}>
                    {cert.description}
                  </p>
                )}

                <div style={{ marginTop: "auto", paddingTop: "0.4rem", display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                  <button
                    type="button"
                    className="btn btn-outline-blue btn-sm"
                    onClick={() => setActiveCert(cert)}
                  >
                    <Eye size={14} />
                    View Certificate
                  </button>
                  {cert.website_url && (
                    <a
                      href={cert.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary btn-sm"
                    >
                      {getWebsiteLabel(cert.website_url)}
                      <ExternalLink size={12} />
                    </a>
                  )}
                  {cert.repo_url && (
                    <a
                      href={cert.repo_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-ghost btn-sm"
                    >
                      Repo
                      <ExternalLink size={12} />
                    </a>
                  )}
                  {cert.linkedin_post_url && (
                    <a
                      href={cert.linkedin_post_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-ghost btn-sm"
                    >
                      LinkedIn Post
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        {achievements?.length > 0 && (
          <div style={{ marginTop: "3rem" }}>
            <h3 style={{ fontFamily: "var(--font-display)", fontSize: "1.25rem", marginBottom: "1rem" }}>
              Event &amp; Hackathon Participation Highlights
            </h3>
            <div className="repos-grid">
              {achievements.map((ach) => (
                <div key={ach.id} className="glass-card" style={{ padding: "1.15rem 1.35rem" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: "0.75rem",
                      marginBottom: "0.35rem",
                    }}
                  >
                    <strong style={{ fontFamily: "var(--font-display)" }}>{ach.title}</strong>
                    <span className="tech-tag" style={{ flexShrink: 0 }}>{ach.category}</span>
                  </div>
                  {ach.context && (
                    <div
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.72rem",
                        color: "var(--electric-blue)",
                        marginBottom: "0.35rem",
                      }}
                    >
                      {ach.context}
                    </div>
                  )}
                  <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-silver)" }}>
                    {ach.summary}
                  </p>
                  {(ach.website_url || ach.repo_url) && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.55rem", marginTop: "0.85rem" }}>
                      {ach.website_url && (
                        <a
                          href={ach.website_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-primary btn-sm"
                        >
                          {getWebsiteLabel(ach.website_url, { openPrefix: true })}
                          <ExternalLink size={13} />
                        </a>
                      )}
                      {ach.repo_url && (
                        <a
                          href={ach.repo_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-outline-blue btn-sm"
                        >
                          GitHub Repo
                          <ExternalLink size={13} />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <CertificateModal certificate={activeCert} onClose={() => setActiveCert(null)} />
    </section>
  );
}
