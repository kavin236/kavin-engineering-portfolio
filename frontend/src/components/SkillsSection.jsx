import { useMemo, useState } from "react";
import { Code2, Cpu, Users } from "lucide-react";
import { useScrollReveal } from "../hooks/useScrollReveal";

const CATEGORY_ORDER = ["All", "Electronics", "Programming & Technology", "Professional Skills"];

function getCategoryIcon(category) {
  if (category === "Electronics") return <Cpu size={16} color="#38bdf8" />;
  if (category === "Programming & Technology") return <Code2 size={16} color="#c81d25" />;
  return <Users size={16} color="#cbd5e1" />;
}

function getLevelClass(level) {
  const lower = (level || "").toLowerCase();
  if (lower.includes("learn")) return "level-badge--learning";
  if (lower.includes("foundational") || lower.includes("core")) return "level-badge--foundational";
  return "level-badge--beginner";
}

export function SkillsSection({ skills }) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [ref, visible] = useScrollReveal();

  const categories = useMemo(() => {
    const existing = Array.from(new Set(skills.map((s) => s.category)));
    const combined = [...CATEGORY_ORDER, ...existing.filter((c) => !CATEGORY_ORDER.includes(c))];
    return Array.from(new Set(combined));
  }, [skills]);

  const filtered = useMemo(() => {
    if (selectedCategory === "All") return skills;
    return skills.filter((s) => s.category === selectedCategory);
  }, [skills, selectedCategory]);

  return (
    <section id="skills" className="section">
      <div className={`container reveal ${visible ? "is-visible" : ""}`} ref={ref}>
        <div className="section-header">
          <span className="section-eyebrow">Technical Skills</span>
          <h2 className="section-title">Foundational Capabilities &amp; Active Learning</h2>
          <p className="section-subtitle">
            An honest snapshot of my first-year electronics foundations, programming practice, and professional skills—explicitly distinguishing beginner and actively learning areas.
          </p>
        </div>

        <div className="filter-bar" role="tablist" aria-label="Filter skills by category">
          {categories.map((cat) => (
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

        <div className="skills-grid">
          {filtered.map((skill) => (
            <div key={skill.id} className="glass-card skill-card">
              <div className="skill-card__top">
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  {getCategoryIcon(skill.category)}
                  <h3 className="skill-card__name">{skill.name}</h3>
                </div>
                <span className={`level-badge ${getLevelClass(skill.level)}`}>{skill.level}</span>
              </div>

              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.72rem",
                  color: "var(--text-muted)",
                }}
              >
                {skill.category}
              </div>

              {skill.notes && (
                <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--text-silver)" }}>
                  {skill.notes}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
