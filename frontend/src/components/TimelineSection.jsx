import { ExternalLink, Linkedin } from "lucide-react";
import { useScrollReveal } from "../hooks/useScrollReveal";

export function TimelineSection({ activities, linkedinUrl }) {
  const [ref, visible] = useScrollReveal();

  return (
    <section id="updates" className="section">
      <div className={`container reveal ${visible ? "is-visible" : ""}`} ref={ref}>
        <div className="section-header">
          <span className="section-eyebrow">LinkedIn Activity</span>
          <h2 className="section-title">Learning &amp; Professional Journey</h2>
          <p className="section-subtitle">
            Technical milestones, lab builds, certifications, and hackathon participation documented along my first-year engineering journey.
          </p>
        </div>

        <div className="timeline">
          {activities.map((item) => {
            const targetUrl = item.linkedin_post_url || linkedinUrl;
            const hasDirectPost = Boolean(item.linkedin_post_url);
            return (
              <article key={item.id} className="glass-card timeline-item">
                <span className="timeline-item__dot" aria-hidden="true" />
                <div className="timeline-item__meta">
                  <span className="tech-tag" style={{ color: "var(--electric-blue)", borderColor: "var(--border-electric)" }}>
                    {item.topic_type}
                  </span>
                  {item.date_label && (
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem", color: "var(--text-muted)" }}>
                      {item.date_label}
                    </span>
                  )}
                </div>

                <h3 style={{ margin: "0 0 0.35rem", fontFamily: "var(--font-display)", fontSize: "1.12rem" }}>
                  {item.title}
                </h3>
                <p style={{ margin: "0 0 0.85rem", fontSize: "0.92rem", color: "var(--text-silver)" }}>
                  {item.summary}
                </p>

                <a
                  href={targetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-ghost btn-sm"
                >
                  <Linkedin size={14} color="#38bdf8" />
                  {hasDirectPost ? "View LinkedIn Post" : "View LinkedIn Profile"}
                  <ExternalLink size={13} />
                </a>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
