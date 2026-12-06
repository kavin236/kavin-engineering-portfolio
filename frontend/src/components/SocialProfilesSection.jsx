import { Code, ExternalLink, FolderGit2, Github, Globe, Linkedin } from "lucide-react";
import { useScrollReveal } from "../hooks/useScrollReveal";

export function SocialProfilesSection({ profile, repositories }) {
  const [ref, visible] = useScrollReveal();

  return (
    <section id="profiles" className="section">
      <div className={`container reveal ${visible ? "is-visible" : ""}`} ref={ref}>
        <div className="section-header">
          <span className="section-eyebrow">Social &amp; Engineering Profiles</span>
          <h2 className="section-title">GitHub &amp; LinkedIn Presence</h2>
          <p className="section-subtitle">
            Connect directly with my developer repositories and professional engineering updates.
          </p>
        </div>

        <div className="social-grid">
          <div className="glass-card social-card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: "12px",
                  display: "grid",
                  placeItems: "center",
                  background: "rgba(203, 213, 225, 0.1)",
                  border: "1px solid var(--border-strong)",
                }}
              >
                <Github size={24} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.25rem" }}>
                  GitHub Profile
                </h3>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem", color: "var(--electric-blue)" }}>
                  @kavin236
                </div>
              </div>
            </div>

            <p style={{ margin: 0, fontSize: "0.94rem", color: "var(--text-silver)" }}>
              Public codebase hosting web prototypes, hackathon engineering concepts, and ongoing programming experiments as I build my software foundation.
            </p>

            <div style={{ marginTop: "auto" }}>
              <a
                href={profile.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
              >
                <Github size={16} />
                Open GitHub Profile
                <ExternalLink size={14} />
              </a>
            </div>
          </div>

          <div className="glass-card social-card">
            <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: "12px",
                  display: "grid",
                  placeItems: "center",
                  background: "var(--electric-blue-soft)",
                  border: "1px solid var(--border-electric)",
                }}
              >
                <Linkedin size={24} color="#38bdf8" />
              </div>
              <div>
                <h3 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.25rem" }}>
                  LinkedIn Profile
                </h3>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem", color: "var(--electric-blue)" }}>
                  Kavin M · KPRIET ECE
                </div>
              </div>
            </div>

            <p style={{ margin: 0, fontSize: "0.94rem", color: "var(--text-silver)" }}>
              Professional network showcasing lab milestones, hackathon participation, technical certifications, and academic engineering growth.
            </p>

            <div style={{ marginTop: "auto" }}>
              <a
                href={profile.linkedin_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline-blue"
              >
                <Linkedin size={16} />
                Open LinkedIn Profile
                <ExternalLink size={14} />
              </a>
            </div>
          </div>
        </div>

        {repositories?.length > 0 && (
          <div>
            <h3
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "1.22rem",
                margin: "0 0 1rem",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
              }}
            >
              <FolderGit2 size={18} color="#c81d25" />
              Public GitHub Repositories
            </h3>

            <div className="repos-grid">
              {repositories.map((repo) => (
                <article key={repo.id || repo.name} className="glass-card repo-card">
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem" }}>
                    <h4 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.08rem" }}>
                      {repo.name}
                    </h4>
                    <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                      {repo.language && (
                        <span className="tech-tag" style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                          <Code size={11} />
                          {repo.language}
                        </span>
                      )}
                      {repo.has_pages && (
                        <span className="tech-tag" style={{ color: "var(--electric-blue)", borderColor: "var(--border-electric)" }}>
                          <Globe size={11} style={{ marginRight: "4px", verticalAlign: "-1px" }} />
                          Pages
                        </span>
                      )}
                    </div>
                  </div>

                  <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--text-silver)", lineHeight: 1.55 }}>
                    {repo.description || "Public repository hosted on GitHub."}
                  </p>

                  <div style={{ marginTop: "auto", paddingTop: "0.35rem" }}>
                    <a
                      href={repo.html_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-ghost btn-sm"
                    >
                      View on GitHub
                      <ExternalLink size={13} />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
