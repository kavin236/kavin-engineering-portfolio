import { Suspense, lazy, useEffect, useRef } from "react";
import { ArrowDownRight, Award, Cpu, Download, Github, Linkedin } from "lucide-react";
import { getApiUrl } from "../api/client";
import { PortfolioPdfButton } from "./PortfolioPdfButton";
import { ShieldEmblem } from "./ShieldEmblem";
import { WebGLGuard } from "./three/WebGLGuard";

const Shield3DCanvas = lazy(() =>
  import("./three/Shield3DCanvas").then((mod) => ({ default: mod.Shield3DCanvas }))
);

export function HeroSection({ profile }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const nodes = Array.from({ length: 24 }, (_, i) => ({
      x: ((i * 137) % 100) / 100,
      y: ((i * 73) % 100) / 100,
      vx: ((i % 5) - 2) * 0.00018,
      vy: (((i + 2) % 5) - 2) * 0.00018,
      r: (i % 3) + 1.2,
      accent: i % 6 === 0 ? "rgba(200, 29, 37, 0.5)" : "rgba(56, 189, 248, 0.42)",
    }));

    const renderFrame = () => {
      ctx.clearRect(0, 0, width, height);

      for (const n of nodes) {
        if (!prefersReduced) {
          n.x = (n.x + n.vx + 1) % 1;
          n.y = (n.y + n.vy + 1) % 1;
        }
        const px = n.x * width;
        const py = n.y * height;
        ctx.beginPath();
        ctx.arc(px, py, n.r, 0, Math.PI * 2);
        ctx.fillStyle = n.accent;
        ctx.fill();
      }

      ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = (nodes[i].x - nodes[j].x) * width;
          const dy = (nodes[i].y - nodes[j].y) * height;
          const dist = Math.hypot(dx, dy);
          if (dist < 135) {
            ctx.beginPath();
            ctx.moveTo(nodes[i].x * width, nodes[i].y * height);
            ctx.lineTo(nodes[j].x * width, nodes[j].y * height);
            ctx.stroke();
          }
        }
      }

      if (!prefersReduced) {
        animId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const scrollToSection = (selector) => {
    document.querySelector(selector)?.scrollIntoView({ behavior: "smooth" });
  };

  const fallbackEmblem = (
    <div className="hero__emblem-frame">
      <div className="hero__emblem-orbit" />
      <ShieldEmblem size={310} className="hero__emblem-svg" detailed />
    </div>
  );

  return (
    <section id="top" className="hero">
      <canvas ref={canvasRef} className="hero__canvas" aria-hidden="true" />
      <div className="hero__circuit-overlay" aria-hidden="true" />

      <div className="container hero__grid">
        <div>
          <div className="hero__badge">
            <Cpu size={14} />
            <span>{profile.degree} · {profile.academic_year}</span>
          </div>

          <h1 className="hero__title">
            <span className="hero__title-accent">Hi, I&apos;m {profile.name}</span>
          </h1>

          <p className="hero__subheading">{profile.headline}</p>
          <p className="hero__description">{profile.description}</p>

          <div className="hero__cta-row">
            <button type="button" className="btn btn-primary" onClick={() => scrollToSection("#projects")}>
              Explore My Work
              <ArrowDownRight size={17} />
            </button>

            <button type="button" className="btn btn-outline-blue" onClick={() => scrollToSection("#certificates")}>
              <Award size={16} />
              View Certifications
            </button>

            <PortfolioPdfButton className="btn btn-outline-blue" label="Download Portfolio PDF" />

            {profile.has_resume && (
              <a
                href={getApiUrl("/api/resume")}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
              >
                <Download size={16} />
                Download Resume
              </a>
            )}

            <a
              href={profile.github_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
            >
              <Github size={16} />
              GitHub
            </a>

            <a
              href={profile.linkedin_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
            >
              <Linkedin size={16} />
              LinkedIn
            </a>
          </div>

          <div className="hero__meta-strip">
            <div className="hero__meta-item">
              <span className="hero__meta-label">Institution</span>
              <span className="hero__meta-value">{profile.institution}</span>
            </div>
            <div className="hero__meta-item">
              <span className="hero__meta-label">Academic Focus</span>
              <span className="hero__meta-value">Electronics, Circuits &amp; Code</span>
            </div>
            <div className="hero__meta-item">
              <span className="hero__meta-label">Engineering Lab</span>
              <span className="hero__meta-value">Maker Space &amp; Hackathons</span>
            </div>
          </div>
        </div>

        <div className="hero__emblem-wrap">
          <WebGLGuard fallback={fallbackEmblem}>
            <Suspense fallback={fallbackEmblem}>
              <Shield3DCanvas />
            </Suspense>
          </WebGLGuard>
        </div>
      </div>
    </section>
  );
}
