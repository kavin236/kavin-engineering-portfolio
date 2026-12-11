import { ArrowUpRight, Github, Linkedin, Mail } from "lucide-react";
import { useScrollReveal } from "../hooks/useScrollReveal";
import { PortfolioPdfButton } from "./PortfolioPdfButton";
import { ShieldEmblem } from "./ShieldEmblem";

export function ContactSection({ profile }) {
  const [ref, visible] = useScrollReveal();

  return (
    <section id="contact" className="section">
      <div className={`container reveal ${visible ? "is-visible" : ""}`} ref={ref}>
        <div className="glass-card contact-panel">
          <div>
            <span className="section-eyebrow" style={{ marginBottom: "0.65rem" }}>
              Contact
            </span>
            <h2 className="section-title" style={{ marginBottom: "0.85rem" }}>
              Let&apos;s Connect
            </h2>
            <p style={{ margin: "0 0 1.6rem", color: "var(--text-silver)", maxWidth: "560px" }}>
              {profile.contact_message}
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.8rem" }}>
              <a
                href={profile.linkedin_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
              >
                <Linkedin size={16} />
                Connect on LinkedIn
                <ArrowUpRight size={15} />
              </a>

              <a
                href={profile.github_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
              >
                <Github size={16} />
                Follow on GitHub
                <ArrowUpRight size={15} />
              </a>

              {profile.public_email && (
                <a href={`mailto:${profile.public_email}`} className="btn btn-outline-blue">
                  <Mail size={16} />
                  {profile.public_email}
                </a>
              )}

              <PortfolioPdfButton className="btn btn-secondary" label="Download Portfolio PDF" />
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.85rem",
              textAlign: "center",
              padding: "1rem",
              borderRadius: "var(--radius-md)",
              background: "rgba(5, 11, 24, 0.55)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <ShieldEmblem size={96} detailed={false} />
            <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "1.05rem" }}>
              {profile.name}
            </div>
            <div style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>
              {profile.degree}
              <br />
              {profile.institution}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
