import { useEffect } from "react";
import { Award, Calendar, Download, ExternalLink, FileText, Linkedin, ShieldCheck, X } from "lucide-react";
import { resolveMediaUrl } from "../api/client";
import { getWebsiteLabel } from "../utils/websiteLabels";
import { ShieldEmblem } from "./ShieldEmblem";

function isPdfUrl(url) {
  return (url || "").toLowerCase().split("?")[0].endsWith(".pdf");
}

export function CertificateModal({ certificate, onClose }) {
  useEffect(() => {
    if (!certificate) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [certificate, onClose]);

  if (!certificate) return null;

  const fileUrl = certificate.image_url ? resolveMediaUrl(certificate.image_url) : "";
  const isPdf = isPdfUrl(certificate.image_url);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cert-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="modal-header">
          <div>
            <div className="section-eyebrow" style={{ marginBottom: "0.35rem" }}>
              {certificate.category}
            </div>
            <h3 id="cert-modal-title" style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.45rem" }}>
              {certificate.title}
            </h3>
            {certificate.issuer && (
              <div style={{ color: "var(--electric-blue)", fontSize: "0.9rem", marginTop: "0.25rem" }}>
                Issuing Organization: {certificate.issuer}
              </div>
            )}
            {certificate.issued_date && (
              <div style={{ color: "var(--text-muted)", fontSize: "0.84rem", marginTop: "0.2rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                <Calendar size={13} />
                Issued: {certificate.issued_date}
              </div>
            )}
          </div>
          <button type="button" className="modal-close" aria-label="Close certificate preview" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {fileUrl ? (
          isPdf ? (
            <div style={{ marginBottom: "1.15rem" }}>
              <div
                style={{
                  borderRadius: "var(--radius-md)",
                  overflow: "hidden",
                  border: "1px solid var(--border-strong)",
                  background: "#050b18",
                  marginBottom: "0.75rem",
                }}
              >
                <iframe
                  title={`${certificate.title} PDF preview`}
                  src={fileUrl}
                  style={{ width: "100%", height: "54vh", border: "none", display: "block" }}
                />
              </div>
            </div>
          ) : (
            <div
              style={{
                borderRadius: "var(--radius-md)",
                overflow: "hidden",
                border: "1px solid var(--border-strong)",
                marginBottom: "1.15rem",
                background: "#050b18",
              }}
            >
              <img
                src={fileUrl}
                alt={`${certificate.title} certificate`}
                style={{ width: "100%", maxHeight: "60vh", objectFit: "contain" }}
              />
            </div>
          )
        ) : (
          <div
            style={{
              borderRadius: "var(--radius-md)",
              border: "1px dashed var(--border-strong)",
              background: "linear-gradient(145deg, rgba(16, 32, 64, 0.72), rgba(5, 10, 24, 0.92))",
              padding: "2.2rem 1.5rem",
              textAlign: "center",
              marginBottom: "1.15rem",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "0.75rem",
            }}
          >
            <ShieldEmblem size={64} detailed={false} />
            <div style={{ fontFamily: "var(--font-display)", fontSize: "1.2rem", fontWeight: 700 }}>
              {certificate.title}
            </div>
            {certificate.issuer && (
              <div style={{ fontSize: "0.92rem", color: "var(--electric-blue)" }}>
                {certificate.issuer}
              </div>
            )}
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.4rem",
                fontFamily: "var(--font-mono)",
                fontSize: "0.76rem",
                color: "var(--text-silver)",
                padding: "0.35rem 0.75rem",
                borderRadius: "999px",
                background: "rgba(255,255,255,0.06)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <ShieldCheck size={14} color="#38bdf8" />
              Recipient: Kavin M · Original file awaiting upload
            </div>
          </div>
        )}

        {certificate.description && (
          <p style={{ margin: "0 0 0.85rem", color: "var(--text-silver)", fontSize: "0.94rem" }}>
            {certificate.description}
          </p>
        )}

        {(fileUrl || certificate.website_url || certificate.repo_url || certificate.linkedin_post_url) && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem", marginBottom: "0.9rem" }}>
            {fileUrl && (
              <a
                href={fileUrl}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline-blue btn-sm"
              >
                {isPdf ? <FileText size={14} /> : <Download size={14} />}
                Download Certificate
              </a>
            )}
            {certificate.website_url && (
              <a
                href={certificate.website_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-sm"
              >
                {getWebsiteLabel(certificate.website_url, { openPrefix: true })}
                <ExternalLink size={13} />
              </a>
            )}
            {certificate.repo_url && (
              <a
                href={certificate.repo_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                View GitHub Repo
                <ExternalLink size={13} />
              </a>
            )}
            {certificate.linkedin_post_url && (
              <a
                href={certificate.linkedin_post_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                <Linkedin size={14} color="#38bdf8" />
                View Original LinkedIn Post
                <ExternalLink size={13} />
              </a>
            )}
          </div>
        )}

        {certificate.verified_note && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              fontSize: "0.82rem",
              color: "var(--text-muted)",
              paddingTop: "0.65rem",
              borderTop: "1px solid var(--border-subtle)",
            }}
          >
            <Award size={15} color="#c81d25" />
            <span>{certificate.verified_note}</span>
          </div>
        )}
      </div>
    </div>
  );
}
