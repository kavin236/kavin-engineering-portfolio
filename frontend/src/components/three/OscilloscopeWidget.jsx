import { useEffect, useRef, useState } from "react";

export function OscilloscopeWidget({ compact = false }) {
  const canvasRef = useRef(null);
  const [waveform, setWaveform] = useState("sine");
  const [freq, setFreq] = useState(2);
  const [amp, setAmp] = useState(0.72);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    let animId = 0;
    let phase = 0;

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Phosphor dark background
      ctx.fillStyle = "#04111d";
      ctx.fillRect(0, 0, w, h);

      // Calibrated graticule grid
      ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
      ctx.lineWidth = 1;
      const cols = 10;
      const rows = 8;
      for (let c = 1; c < cols; c++) {
        const x = (w / cols) * c;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let r = 1; r < rows; r++) {
        const y = (h / rows) * r;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Center axes
      ctx.strokeStyle = "rgba(203, 213, 225, 0.25)";
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.stroke();

      const drawTrace = (color, offsetPhase, amplitudeScale) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 2) {
          const t = (x / w) * Math.PI * 2 * freq + phase + offsetPhase;
          let normY = 0;
          if (waveform === "sine" || waveform === "dual") {
            normY = Math.sin(t);
          } else if (waveform === "square") {
            normY = Math.sin(t) >= 0 ? 0.92 : -0.92;
          } else {
            normY = (2 / Math.PI) * Math.asin(Math.sin(t));
          }
          const y = h / 2 - normY * (h * 0.36 * amp * amplitudeScale);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      };

      drawTrace("#38bdf8", 0, 1);
      if (waveform === "dual") {
        drawTrace("#ef4444", Math.PI / 3, 0.72);
      }

      if (!prefersReduced) {
        phase += 0.045;
        animId = requestAnimationFrame(render);
      }
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [waveform, freq, amp]);

  return (
    <div
      className="glass-card"
      style={{
        padding: compact ? "1rem" : "1.25rem",
        background: "rgba(6, 14, 30, 0.9)",
        borderColor: "var(--border-electric)",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.5rem",
          marginBottom: "0.75rem",
        }}
      >
        <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.76rem", color: "var(--electric-blue)" }}>
          CRO TIME-DOMAIN WAVEFORM MONITOR
        </div>
        <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
          {[
            { id: "sine", label: "Sine" },
            { id: "square", label: "Square" },
            { id: "triangle", label: "Triangle" },
            { id: "dual", label: "Dual RC" },
          ].map((mode) => (
            <button
              key={mode.id}
              type="button"
              className={`filter-pill ${waveform === mode.id ? "is-active" : ""}`}
              style={{ padding: "0.24rem 0.65rem", fontSize: "0.75rem" }}
              onClick={() => setWaveform(mode.id)}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={560}
        height={compact ? 170 : 210}
        style={{
          width: "100%",
          height: "auto",
          borderRadius: "8px",
          border: "1px solid rgba(56, 189, 248, 0.3)",
          display: "block",
        }}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: "0.85rem",
          marginTop: "0.75rem",
          fontFamily: "var(--font-mono)",
          fontSize: "0.74rem",
          color: "var(--text-silver)",
        }}
      >
        <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
          <span>Timebase Cycles: {freq}x</span>
          <input
            type="range"
            min="1"
            max="5"
            step="0.5"
            value={freq}
            onChange={(e) => setFreq(Number(e.target.value))}
          />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
          <span>Vertical Gain: {Math.round(amp * 100)}%</span>
          <input
            type="range"
            min="0.3"
            max="1"
            step="0.05"
            value={amp}
            onChange={(e) => setAmp(Number(e.target.value))}
          />
        </label>
      </div>
    </div>
  );
}
