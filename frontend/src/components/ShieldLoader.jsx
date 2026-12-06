import { useEffect, useState } from "react";
import { ShieldEmblem } from "./ShieldEmblem";

export function ShieldLoader({ onFinish }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const stayMs = prefersReduced ? 150 : 850;
    const t1 = setTimeout(() => setLeaving(true), stayMs);
    const t2 = setTimeout(() => onFinish(), stayMs + 420);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onFinish]);

  return (
    <div
      className={`shield-loader ${leaving ? "is-leaving" : ""}`}
      role="status"
      aria-label="Loading Kavin M Engineering Portfolio"
    >
      <div className="shield-loader__ring">
        <ShieldEmblem size={108} detailed={false} />
      </div>
      <div className="shield-loader__label">Kavin M · ECE Portfolio</div>
      <button
        type="button"
        className="shield-loader__skip"
        onClick={() => {
          setLeaving(true);
          onFinish();
        }}
      >
        Skip Intro
      </button>
    </div>
  );
}
