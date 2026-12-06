import { Suspense, lazy, useState } from "react";
import { Activity, CheckCircle2, Cpu, GraduationCap } from "lucide-react";
import { useScrollReveal } from "../hooks/useScrollReveal";
import { OscilloscopeWidget } from "./three/OscilloscopeWidget";
import { WebGLGuard } from "./three/WebGLGuard";

const CircuitBoard3D = lazy(() =>
  import("./three/CircuitBoard3D").then((mod) => ({ default: mod.CircuitBoard3D }))
);

export function AboutSection({ profile }) {
  const [ref, visible] = useScrollReveal();
  const [labView, setLabView] = useState("pcb");

  return (
    <section id="about" className="section">
      <div className={`container reveal ${visible ? "is-visible" : ""}`} ref={ref}>
        <div className="section-header">
          <span className="section-eyebrow">About Me</span>
          <h2 className="section-title">Engineering Foundations &amp; Interactive Hardware</h2>
          <p className="section-subtitle">
            Building practical electronics intuition while exploring software, embedded systems, and collaborative problem solving.
          </p>
        </div>

        <div className="about__grid">
          <div style={{ display: "grid", gap: "1.35rem" }}>
            <div className="glass-card about__card">
              <p className="about__intro">{profile.about_intro}</p>

              <div className="about__edu-badge">
                <GraduationCap size={20} color="#38bdf8" style={{ flexShrink: 0, marginTop: "2px" }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.96rem" }}>{profile.degree}</div>
                  <div style={{ color: "var(--text-silver)", fontSize: "0.88rem" }}>
                    {profile.academic_year} · {profile.institution}
                  </div>
                </div>
              </div>
            </div>

            <div className="glass-card" style={{ padding: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.6rem", marginBottom: "0.9rem" }}>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem", color: "var(--electric-blue)" }}>
                  INTERACTIVE ENGINEERING LAB STAGE
                </span>
                <div style={{ display: "flex", gap: "0.45rem" }}>
                  <button
                    type="button"
                    className={`filter-pill ${labView === "pcb" ? "is-active" : ""}`}
                    style={{ padding: "0.28rem 0.75rem", fontSize: "0.78rem" }}
                    onClick={() => setLabView("pcb")}
                  >
                    <Cpu size={13} style={{ marginRight: "5px", verticalAlign: "-2px" }} />
                    3D Circuit Board
                  </button>
                  <button
                    type="button"
                    className={`filter-pill ${labView === "scope" ? "is-active" : ""}`}
                    style={{ padding: "0.28rem 0.75rem", fontSize: "0.78rem" }}
                    onClick={() => setLabView("scope")}
                  >
                    <Activity size={13} style={{ marginRight: "5px", verticalAlign: "-2px" }} />
                    Oscilloscope
                  </button>
                </div>
              </div>

              {labView === "pcb" ? (
                <WebGLGuard fallback={<OscilloscopeWidget compact />}>
                  <Suspense fallback={<div style={{ height: 260, display: "grid", placeItems: "center", color: "var(--text-muted)" }}>Loading 3D PCB...</div>}>
                    <CircuitBoard3D height={260} />
                  </Suspense>
                </WebGLGuard>
              ) : (
                <OscilloscopeWidget compact />
              )}
            </div>
          </div>

          <div className="about__highlights">
            {(profile.about_highlights || []).map((item, idx) => (
              <div key={idx} className="glass-card about__highlight-item">
                <div className="about__highlight-icon" aria-hidden="true">
                  <CheckCircle2 size={16} />
                </div>
                <div style={{ fontSize: "0.94rem", color: "var(--text-silver)" }}>{item}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
