import { Suspense, lazy, useEffect, useState } from "react";
import { Box, ExternalLink, Image as ImageIcon, Layers, Wrench, X } from "lucide-react";
import { resolveMediaUrl } from "../api/client";
import { getWebsiteLabel } from "../utils/websiteLabels";
import { WebGLGuard } from "./three/WebGLGuard";

const ProjectHardware3D = lazy(() =>
  import("./three/ProjectHardware3D").then((mod) => ({ default: mod.ProjectHardware3D }))
);

export function ProjectModal({ project, onClose }) {
  const [viewMode, setViewMode] = useState("visual");

  useEffect(() => {
    setViewMode("visual");
  }, [project?.slug]);

  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="modal-header">
          <div>
            <div className="section-eyebrow" style={{ marginBottom: "0.35rem" }}>
              {project.category} {project.badge ? `· ${project.badge}` : ""}
            </div>
            <h3 id="project-modal-title" style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.55rem" }}>
              {project.title}
            </h3>
            {project.context_note && (
              <div style={{ color: "var(--text-muted)", fontSize: "0.86rem", marginTop: "0.25rem" }}>
                {project.context_note}
              </div>
            )}
          </div>
          <button type="button" className="modal-close" aria-label="Close project details" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.9rem", flexWrap: "wrap" }}>
          <button
            type="button"
            className={`filter-pill ${viewMode === "visual" ? "is-active" : ""}`}
            style={{ padding: "0.32rem 0.85rem", fontSize: "0.8rem" }}
            onClick={() => setViewMode("visual")}
          >
            <ImageIcon size={13} style={{ marginRight: "5px", verticalAlign: "-2px" }} />
            Project Visual
          </button>
          <button
            type="button"
            className={`filter-pill ${viewMode === "3d" ? "is-active" : ""}`}
            style={{ padding: "0.32rem 0.85rem", fontSize: "0.8rem" }}
            onClick={() => setViewMode("3d")}
          >
            <Box size={13} style={{ marginRight: "5px", verticalAlign: "-2px" }} />
            Interactive 3D / Lab View
          </button>
        </div>

        {viewMode === "3d" ? (
          <div style={{ marginBottom: "1.25rem" }}>
            <WebGLGuard
              fallback={
                <div
                  style={{
                    borderRadius: "var(--radius-md)",
                    border: "1px solid var(--border-subtle)",
                    background: "rgba(9, 17, 34, 0.85)",
                    padding: "1.5rem",
                    textAlign: "center",
                    color: "var(--text-silver)",
                  }}
                >
                  <p style={{ margin: "0 0 0.85rem", fontSize: "0.92rem" }}>
                    Interactive 3D hardware simulation requires WebGL and active motion settings on this device.
                  </p>
                  <button
                    type="button"
                    className="btn btn-outline-blue btn-sm"
                    onClick={() => setViewMode("visual")}
                  >
                    Switch to Project Visual
                  </button>
                </div>
              }
            >
              <Suspense fallback={<div style={{ height: 240, display: "grid", placeItems: "center", color: "var(--text-muted)" }}>Loading 3D simulation...</div>}>
                <ProjectHardware3D slug={project.slug} />
              </Suspense>
            </WebGLGuard>
          </div>
        ) : (
          project.image_url && (
            <div
              style={{
                borderRadius: "var(--radius-md)",
                overflow: "hidden",
                border: "1px solid var(--border-subtle)",
                marginBottom: "1.25rem",
                aspectRatio: "16 / 9",
                background: "#050b18",
              }}
            >
              <img
                src={resolveMediaUrl(project.image_url)}
                alt={project.title}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </div>
          )
        )}

        <div style={{ display: "grid", gap: "1.15rem" }}>
          <div>
            <h4 style={{ margin: "0 0 0.4rem", display: "flex", alignItems: "center", gap: "0.45rem", color: "var(--electric-blue)" }}>
              <Wrench size={16} />
              Working Principle &amp; Architecture
            </h4>
            <p style={{ margin: 0, color: "var(--text-silver)", fontSize: "0.95rem", lineHeight: 1.7 }}>
              {project.working_principle}
            </p>
          </div>

          {project.applications?.length > 0 && (
            <div>
              <h4 style={{ margin: "0 0 0.5rem", display: "flex", alignItems: "center", gap: "0.45rem", color: "var(--text-white)" }}>
                <Layers size={16} color="#c81d25" />
                Practical Applications
              </h4>
              <ul style={{ margin: 0, paddingLeft: "1.25rem", color: "var(--text-silver)", display: "grid", gap: "0.35rem" }}>
                {project.applications.map((app, i) => (
                  <li key={i}>{app}</li>
                ))}
              </ul>
            </div>
          )}

          {project.technologies?.length > 0 && (
            <div>
              <h4 style={{ margin: "0 0 0.5rem", fontSize: "0.9rem", color: "var(--text-muted)" }}>
                Key Concepts &amp; Technologies
              </h4>
              <div className="tag-list">
                {project.technologies.map((tech, i) => (
                  <span key={i} className="tech-tag">
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          )}

          {(project.repo_url || project.demo_url) && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", paddingTop: "0.4rem" }}>
              {project.repo_url && (
                <a
                  href={project.repo_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline-blue btn-sm"
                >
                  View GitHub Repository
                  <ExternalLink size={14} />
                </a>
              )}
              {project.demo_url && (
                <a
                  href={project.demo_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary btn-sm"
                >
                  {getWebsiteLabel(project.demo_url, { openPrefix: true })}
                  <ExternalLink size={14} />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
