/** Geometric knot frame. Floral corners only: no animals. */

function Rosette() {
  const petals = Array.from({ length: 8 }, (_, index) => index);
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden>
      <rect width="64" height="64" fill="#1a3c5e" />
      <circle cx="32" cy="32" r="22" fill="none" stroke="#e6c36a" strokeWidth="2" />
      {petals.map((petal) => (
        <ellipse
          key={petal}
          cx="32"
          cy="16"
          rx="4.2"
          ry="9"
          fill="#d7b15e"
          stroke="#14324f"
          strokeWidth="0.6"
          transform={`rotate(${petal * 45} 32 32)`}
        />
      ))}
      <circle cx="32" cy="32" r="6.5" fill="#1a3c5e" stroke="#f0d48a" strokeWidth="1.6" />
      <circle cx="32" cy="32" r="2.4" fill="#f0d48a" />
    </svg>
  );
}

export function BoardFrame() {
  return (
    <div className="board-frame" aria-hidden>
      <svg className="board-edge-svg" width="100%" height="100%">
        <defs>
          <pattern id="pilgrim-knot" width="52" height="52" patternUnits="userSpaceOnUse">
            <rect width="52" height="52" fill="#1a3c5e" />
            <path d="M0 26 H19" stroke="#e4c56b" strokeWidth="6" />
            <path d="M33 26 H52" stroke="#e4c56b" strokeWidth="6" />
            <path d="M26 0 V19" stroke="#c9a15a" strokeWidth="6" />
            <path d="M26 33 V52" stroke="#c9a15a" strokeWidth="6" />
            <circle cx="26" cy="26" r="9" fill="none" stroke="#f0d48a" strokeWidth="2.6" />
            <circle cx="26" cy="26" r="3" fill="#f2d78a" />
            <circle cx="0" cy="0" r="3.2" fill="#e4c56b" />
            <circle cx="52" cy="0" r="3.2" fill="#e4c56b" />
            <circle cx="0" cy="52" r="3.2" fill="#e4c56b" />
            <circle cx="52" cy="52" r="3.2" fill="#e4c56b" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="100%" height="52" fill="url(#pilgrim-knot)" />
        <rect x="0" y="calc(100% - 52px)" width="100%" height="52" fill="url(#pilgrim-knot)" />
        <rect x="0" y="0" width="52" height="100%" fill="url(#pilgrim-knot)" />
        <rect x="calc(100% - 52px)" y="0" width="52" height="100%" fill="url(#pilgrim-knot)" />
        <rect x="1.5" y="1.5" width="calc(100% - 3px)" height="calc(100% - 3px)" fill="none" stroke="#e6c36a" strokeWidth="3" />
        <rect x="49" y="49" width="calc(100% - 98px)" height="calc(100% - 98px)" fill="none" stroke="#e6c36a" strokeWidth="2" />
      </svg>
      <div className="board-corner board-corner-tl">
        <Rosette />
      </div>
      <div className="board-corner board-corner-tr">
        <Rosette />
      </div>
      <div className="board-corner board-corner-bl">
        <Rosette />
      </div>
      <div className="board-corner board-corner-br">
        <Rosette />
      </div>
    </div>
  );
}
