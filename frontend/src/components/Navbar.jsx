import { useState } from "react";
import { Lock, Menu, ShieldCheck, X } from "lucide-react";
import { PortfolioPdfButton } from "./PortfolioPdfButton";
import { ShieldEmblem } from "./ShieldEmblem";

const NAV_ITEMS = [
  { label: "About", href: "#about" },
  { label: "Projects", href: "#projects" },
  { label: "Certificates", href: "#certificates" },
  { label: "Skills", href: "#skills" },
  { label: "Updates", href: "#updates" },
  { label: "Profiles", href: "#profiles" },
  { label: "Contact", href: "#contact" },
];

export function Navbar({ route, onNavigateAdmin, onNavigateHome }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (href) => {
    setMobileOpen(false);
    if (route === "admin") {
      onNavigateHome(href);
      return;
    }
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <>
      <header className="navbar">
        <div className="container navbar__inner">
          <a
            href="#top"
            className="navbar__brand"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome("#top");
            }}
          >
            <ShieldEmblem size={36} detailed={false} />
            <span>
              Kavin M
              <span className="navbar__brand-sub">ECE Engineering Portfolio</span>
            </span>
          </a>

          <nav className="navbar__links" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="navbar__link"
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(item.href);
                }}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="navbar__actions">
            <PortfolioPdfButton
              className="btn btn-secondary btn-sm btn-desktop-only"
              label="Portfolio PDF"
              iconSize={14}
            />

            {route === "admin" ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onNavigateHome("#top")}
              >
                Public View
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-outline-blue btn-sm btn-desktop-only"
                onClick={onNavigateAdmin}
                aria-label="Administrator Login"
              >
                <Lock size={14} />
                Admin
              </button>
            )}

            <button
              type="button"
              className="navbar__mobile-toggle"
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      <div className={`mobile-drawer ${mobileOpen ? "is-open" : ""}`}>
        {NAV_ITEMS.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="mobile-drawer__link"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick(item.href);
            }}
          >
            {item.label}
          </a>
        ))}
        <PortfolioPdfButton
          className="btn btn-primary"
          label="Download Portfolio PDF"
          onClick={() => setMobileOpen(false)}
        />
        <button
          type="button"
          className="btn btn-outline-blue"
          style={{ marginTop: "0.35rem" }}
          onClick={() => {
            setMobileOpen(false);
            if (route === "admin") onNavigateHome("#top");
            else onNavigateAdmin();
          }}
        >
          <ShieldCheck size={16} />
          {route === "admin" ? "Return to Public Portfolio" : "Admin Portal"}
        </button>
      </div>
    </>
  );
}
