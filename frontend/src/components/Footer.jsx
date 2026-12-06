import { ArrowUp, Lock } from "lucide-react";

export function Footer({ onNavigateAdmin }) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>
          &copy; {new Date().getFullYear()} Kavin M · B.E. Electronics &amp; Communication Engineering
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onNavigateAdmin}>
            <Lock size={13} />
            Admin Access
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={scrollToTop}
            aria-label="Back to top"
          >
            <ArrowUp size={14} />
            Back to Top
          </button>
        </div>
      </div>
    </footer>
  );
}
