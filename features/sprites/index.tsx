/**
 * Silhouettes for the journey. One bust for every person: the Gospels do not
 * describe a face, so the figure is not a portrait and not a character design.
 */

export function Bust({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <circle cx="32" cy="22" r="10" fill="currentColor" />
      <path fill="currentColor" d="M14 56c2-13 8-20 18-20s16 7 18 20H14z" />
    </svg>
  );
}

export function AngelMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <path fill="currentColor" d="M32 8l4.2 16.2L52 32l-15.8 7.8L32 56l-4.2-16.2L12 32l15.8-7.8z" />
    </svg>
  );
}

function drawRobe(
  context: CanvasRenderingContext2D,
  x: number,
  scale: number,
  color: string,
) {
  context.save();
  context.translate(x, 40);
  context.scale(scale, scale);
  context.fillStyle = color;
  context.beginPath();
  context.ellipse(0, -16, 4.2, 5, 0, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.moveTo(-7, 14);
  context.quadraticCurveTo(-6, 0, -2.2, -8);
  context.lineTo(2.2, -8);
  context.quadraticCurveTo(6, 0, 7, 14);
  context.closePath();
  context.fill();
  context.restore();
}

/** Small company token for the route. Robes only, no faces. */
export function paintCompanyToken(): ImageData {
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = 64 * scale;
  canvas.height = 64 * scale;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas");
  context.scale(scale, scale);
  context.beginPath();
  context.arc(32, 36, 20, 0, Math.PI * 2);
  context.fillStyle = "#f6ecd4";
  context.fill();
  context.lineWidth = 1.6;
  context.strokeStyle = "#8d6b2f";
  context.stroke();
  drawRobe(context, 24, 0.86, "#6a5344");
  drawRobe(context, 33, 1, "#3f3228");
  drawRobe(context, 42, 0.86, "#6a5344");
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

export function paintStar(): ImageData {
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = 16 * scale;
  canvas.height = 16 * scale;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas");
  context.scale(scale, scale);
  context.fillStyle = "#2f3b2e";
  context.beginPath();
  const cx = 8;
  const cy = 8;
  const spikes = 5;
  const outer = 7;
  const inner = 3;
  for (let i = 0; i < spikes * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (Math.PI / spikes) * i - Math.PI / 2;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  }
  context.closePath();
  context.fill();
  return context.getImageData(0, 0, canvas.width, canvas.height);
}
