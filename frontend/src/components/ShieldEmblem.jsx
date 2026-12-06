/**
 * Precision concentric shield-inspired geometric SVG emblem.
 * Strictly architectural & engineering-themed (no superhero logos or characters).
 */
export function ShieldEmblem({ size = 320, className = "", detailed = true }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 320 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="shieldCoreGrad" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#1e4b8f" />
          <stop offset="65%" stopColor="#0e244c" />
          <stop offset="100%" stopColor="#071226" />
        </radialGradient>
        <linearGradient id="crimsonRingGrad" x1="0" y1="0" x2="320" y2="320" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d9262e" />
          <stop offset="50%" stopColor="#b0161e" />
          <stop offset="100%" stopColor="#7f1016" />
        </linearGradient>
        <linearGradient id="silverRingGrad" x1="40" y1="30" x2="280" y2="290" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f1f5f9" />
          <stop offset="50%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
      </defs>

      {detailed && (
        <g opacity="0.32" stroke="#38bdf8" strokeWidth="1">
          <circle cx="160" cy="160" r="154" strokeDasharray="4 8" />
          <line x1="160" y1="4" x2="160" y2="22" />
          <line x1="160" y1="298" x2="160" y2="316" />
          <line x1="4" y1="160" x2="22" y2="160" />
          <line x1="298" y1="160" x2="316" y2="160" />
        </g>
      )}

      {/* Concentric Shield Rings */}
      <circle cx="160" cy="160" r="136" stroke="url(#crimsonRingGrad)" strokeWidth="22" />
      <circle cx="160" cy="160" r="113" stroke="url(#silverRingGrad)" strokeWidth="20" />
      <circle cx="160" cy="160" r="91" stroke="url(#crimsonRingGrad)" strokeWidth="20" />
      <circle cx="160" cy="160" r="79" fill="url(#shieldCoreGrad)" stroke="#cbd5e1" strokeWidth="1.5" strokeOpacity="0.4" />

      {detailed && (
        <g opacity="0.22" stroke="#38bdf8" strokeWidth="1">
          <circle cx="160" cy="160" r="64" strokeDasharray="3 5" />
          <line x1="88" y1="160" x2="232" y2="160" />
          <line x1="160" y1="88" x2="160" y2="232" />
        </g>
      )}

      {/* Precision 5-Point Star */}
      <path
        d="M160 105L173.4 142.3L213 143.1L181.4 167L192.9 205L160 182.3L127.1 205L138.6 167L107 143.1L146.6 142.3L160 105Z"
        fill="url(#silverRingGrad)"
        stroke="#f8fafc"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
