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

/** One hooded robe. The hood is a shadow, not a face, and not a portrait. */
function drawHooded(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  color: string,
) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(-8, 18);
  context.quadraticCurveTo(-9, 4, -3.2, -4);
  context.lineTo(3.2, -4);
  context.quadraticCurveTo(9, 4, 8, 18);
  context.closePath();
  context.fill();
  context.beginPath();
  context.moveTo(-5.2, -2);
  context.quadraticCurveTo(-6.4, -14, 0, -16);
  context.quadraticCurveTo(6.4, -14, 5.2, -2);
  context.quadraticCurveTo(0, -6, -5.2, -2);
  context.closePath();
  context.fill();
  context.fillStyle = "rgba(18, 12, 8, 0.72)";
  context.beginPath();
  context.ellipse(0, -7.2, 2.1, 2.5, 0, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

/**
 * One group of generic hooded pawns for the path.
 * Colored robes only: no faces, no names, no second copy of the group.
 */
export function paintCompanyToken(): ImageData {
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = 112 * scale;
  canvas.height = 64 * scale;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas");
  context.scale(scale, scale);
  context.fillStyle = "rgba(74, 52, 28, 0.16)";
  context.beginPath();
  context.ellipse(56, 56, 36, 5, 0, 0, Math.PI * 2);
  context.fill();
  drawHooded(context, 22, 40, 0.92, "#3d5270");
  drawHooded(context, 40, 38, 0.84, "#8a4e3a");
  drawHooded(context, 58, 36, 1.05, "#2c241e");
  drawHooded(context, 78, 40, 0.9, "#5d6a42");
  drawHooded(context, 94, 42, 0.76, "#6b5344");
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
