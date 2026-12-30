import { useMemo, useState } from "react";
import { ArrowUpRight, ExternalLink } from "lucide-react";
import { resolveMediaUrl } from "../api/client";
import { useScrollReveal } from "../hooks/useScrollReveal";
import { getWebsiteLabel } from "../utils/websiteLabels";
import { ProjectModal } from "./ProjectModal";

const CATEGORIES = ["All", "Maker Space Lab", "Hackathon Projects", "Software Projects", "Academic Work"];

export function ProjectsSection({ projects }) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [activeProject, setActiveProject] = useState(null);
  const [ref, visible] = useScrollReveal();

  const availableCategories = useMemo(() => {
    const dynamic = Array.from(new Set(projects.map((p) => p.category)));
    const merged = ["All", ...CATEGORIES.slice(1), ...dynamic.filter((c) => !CATEGORIES.includes(c))];
    return Array.from(new Set(merged));
  }, [projects]);

  const filtered = useMemo(() => {
    if (selectedCategory === "All") return projects;
    return projects.filter((p) => p.category === selectedCategory);
  }, [projects, selectedCategory]);

  return (
    <section id="projects" className="section">
      <div className={`container reveal ${visible ? "is-visible" : ""}`} ref={ref}>
        <div className="section-header">
          <span className="section-eyebrow">Technical Projects</span>
          <h2 className="section-title">Lab Builds, Hackathon Concepts &amp; Academic Work</h2>
          <p className="section-subtitle">
            Hands-on hardware models built in the Maker Space Lab alongside collaborative hackathon concepts and technical seminar studies.
          </p>
        </div>

        <div className="filter-bar" role="tablist" aria-label="Filter projects by category">
          {availableCategories.map((cat) => (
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

        <div className="projects-grid">
          {filtered.map((project) => (
            <article key={project.id || project.slug} className="glass-card project-card">
              <div className="project-card__media">
                {project.image_url ? (
                  <img
                    src={resolveMediaUrl(project.image_url)}
                    alt={`${project.title} visual`}
                    loading="lazy"
                  />
                ) : (
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      display: "grid",
                      placeItems: "center",
                      color: "var(--text-muted)",
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.82rem",
                    }}
                  >
                    {project.title}
                  </div>
                )}
                <span className="project-card__category">{project.category}</span>
              </div>

              <div className="project-card__body">
                <div>
                  {project.badge && (
                    <div
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.72rem",
                        color: "var(--electric-blue)",
                        marginBottom: "0.25rem",
                      }}
                    >
                      {project.badge}
                    </div>
                  )}
                  <h3 className="project-card__title">{project.title}</h3>
                </div>

                <p className="project-card__summary">{project.summary}</p>

                <div className="tag-list">
                  {(project.technologies || []).slice(0, 3).map((tech, idx) => (
                    <span key={idx} className="tech-tag">
                      {tech}
                    </span>
                  ))}
                </div>

                <div className="project-card__footer">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setActiveProject(project)}
                  >
                    View Project
                    <ArrowUpRight size={15} />
                  </button>

                  {project.demo_url && (
                    <a
                      href={project.demo_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline-blue btn-sm"
                      aria-label={`Open ${project.title} live website`}
                    >
                      {getWebsiteLabel(project.demo_url)}
                      <ExternalLink size={13} />
                    </a>
                  )}

                  {project.repo_url && (
                    <a
                      href={project.repo_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-ghost btn-sm"
                      aria-label={`Open ${project.title} GitHub repository`}
                    >
                      Repo
                      <ExternalLink size={13} />
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      <ProjectModal project={activeProject} onClose={() => setActiveProject(null)} />
    </section>
  );
}
