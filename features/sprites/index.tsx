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

type Robe = { cloth: string; fold: string; staff?: boolean; scale: number };

const PILGRIMS: Robe[] = [
  { cloth: "#3c6ea8", fold: "#9ec0e4", staff: true, scale: 1 },
  { cloth: "#a34538", fold: "#e0a090", scale: 0.96 },
  { cloth: "#4e7a46", fold: "#a4c48e", scale: 0.98 },
  { cloth: "#c9b48a", fold: "#f3e6c8", scale: 0.9 },
  { cloth: "#3a4e78", fold: "#8ea2c4", scale: 0.92 },
];

/**
 * One hooded walker. The hood opening is a shadow: no eyes, no mouth, no portrait.
 * `frame` 0–3 is a stride. Hands are generic; the figure is not a person from the text.
 */
function drawPilgrim(
  context: CanvasRenderingContext2D,
  x: number,
  ground: number,
  robe: Robe,
  frame: number,
) {
  const stride = [0, 1, 0, -1][frame] ?? 0;
  const lift = [0, 1.6, 0, 1.4][frame] ?? 0;
  context.save();
  context.translate(x, ground);
  context.scale(robe.scale, robe.scale);

  context.fillStyle = "rgba(80, 56, 28, 0.22)";
  context.beginPath();
  context.ellipse(0, 3, 9, 2.3, 0, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#8d6a42";
  context.beginPath();
  context.ellipse(-3.4 - stride, 1.2, 2.5, 1.15, 0, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.ellipse(3.6 + stride, 1.2 - lift * 0.35, 2.5, 1.15, 0, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = robe.cloth;
  context.beginPath();
  context.moveTo(-8, 1);
  context.quadraticCurveTo(-9.5, -12, -4.5, -20);
  context.lineTo(4.8, -20);
  context.quadraticCurveTo(9.2, -12, 8, 1);
  context.quadraticCurveTo(1, -2, -8, 1);
  context.fill();

  context.strokeStyle = robe.fold;
  context.lineWidth = 1.15;
  context.beginPath();
  context.moveTo(-1.2, -18);
  context.quadraticCurveTo(-2.6, -8, 0.6, 0);
  context.stroke();
  context.beginPath();
  context.moveTo(2.4, -17);
  context.quadraticCurveTo(3.6, -8, 1.4, 0);
  context.stroke();

  context.strokeStyle = "#e6d3a4";
  context.lineWidth = 1.25;
  context.beginPath();
  context.moveTo(-4.6, -13);
  context.quadraticCurveTo(0, -11.2, 4.6, -13);
  context.stroke();

  context.fillStyle = robe.cloth;
  context.beginPath();
  context.moveTo(-5.4, -18);
  context.quadraticCurveTo(-7.2, -32, 0.2, -34);
  context.quadraticCurveTo(7.2, -32, 5.4, -18);
  context.quadraticCurveTo(0, -22, -5.4, -18);
  context.fill();
  context.fillStyle = "#140e0b";
  context.beginPath();
  context.ellipse(0.3, -25.2, 2.5, 3.1, 0, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#c4a07a";
  if (robe.staff) {
    context.beginPath();
    context.ellipse(-6.2, -8, 1.35, 1.15, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#6a4a2c";
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(-6.4, 2);
    context.lineTo(-8.2, -30);
    context.stroke();
    context.beginPath();
    context.moveTo(-8.2, -30);
    context.quadraticCurveTo(-5.2, -32, -4.4, -28);
    context.stroke();
  } else {
    context.beginPath();
    context.ellipse(6, -9 + stride * 0.4, 1.3, 1.1, 0, 0, Math.PI * 2);
    context.fill();
  }

  context.restore();
}

/** Four stride frames of the one walking group. Not a second group, and not a face. */
export function paintPilgrimFrame(frame: number): ImageData {
  const scale = 2;
  const width = 168;
  const height = 86;
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas");
  context.scale(scale, scale);
  const step = frame % 4;
  PILGRIMS.forEach((robe, index) => {
    const bob = step === 1 || step === 3 ? -1.2 : 0;
    drawPilgrim(context, 22 + index * 30, 74 + bob, robe, (step + index) % 4);
  });
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

export function paintCompanyToken(): ImageData {
  return paintPilgrimFrame(0);
}

/** Number drawn inside the gold rim, so the digit cannot drift off the token. */
export function paintNumberedToken(number: number, kind: "current" | "plain"): ImageData {
  const scale = 2;
  const size = 44;
  const canvas = document.createElement("canvas");
  canvas.width = size * scale;
  canvas.height = size * scale;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas");
  context.scale(scale, scale);
  context.beginPath();
  context.arc(22, 22, 19, 0, Math.PI * 2);
  context.fillStyle = kind === "current" ? "#f6dc8e" : "#f8f0dc";
  context.fill();
  context.lineWidth = 3.4;
  context.strokeStyle = kind === "current" ? "#8a5a12" : "#c4963a";
  context.stroke();
  context.fillStyle = "#3a2a18";
  context.font = number >= 10 ? "700 14px sans-serif" : "700 16px sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(String(number), 22, 23);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

/** A few flat-roofed stone houses. Not a castle, and not a portrait. */
export function paintVillage(): ImageData {
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = 54 * scale;
  canvas.height = 36 * scale;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas");
  context.scale(scale, scale);
  const house = (x: number, y: number, width: number, height: number, wall: string) => {
    context.fillStyle = "rgba(70,48,24,0.2)";
    context.fillRect(x + 1, y + height, width, 2);
    context.fillStyle = wall;
    context.fillRect(x, y, width, height);
    context.fillStyle = "#8d7350";
    context.fillRect(x - 1, y, width + 2, 3);
    context.fillStyle = "#3a2a1c";
    context.fillRect(x + width / 2 - 1.4, y + height - 6, 2.8, 6);
    context.fillRect(x + 2.2, y + 6, 2.2, 2.2);
  };
  house(4, 16, 14, 16, "#d7c3a0");
  house(18, 10, 16, 22, "#cbb892");
  house(34, 15, 14, 17, "#e2d0ae");
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

export function paintTree(): ImageData {
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = 18 * scale;
  canvas.height = 22 * scale;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas");
  context.scale(scale, scale);
  context.fillStyle = "#6b5132";
  context.fillRect(8, 12, 2, 7);
  context.fillStyle = "#6d8344";
  context.beginPath();
  context.ellipse(9, 10, 6, 4.5, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#557038";
  context.beginPath();
  context.ellipse(6.5, 8, 3.4, 2.8, 0, 0, Math.PI * 2);
  context.fill();
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

export function paintBoat(): ImageData {
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = 22 * scale;
  canvas.height = 18 * scale;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas");
  context.scale(scale, scale);
  context.fillStyle = "#6b4428";
  context.beginPath();
  context.moveTo(2, 11);
  context.quadraticCurveTo(11, 17, 20, 11);
  context.lineTo(16, 9);
  context.lineTo(6, 9);
  context.closePath();
  context.fill();
  context.strokeStyle = "#4a301c";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(11, 9);
  context.lineTo(11, 2);
  context.stroke();
  context.fillStyle = "#f3ead4";
  context.beginPath();
  context.moveTo(11, 2);
  context.lineTo(17, 8);
  context.lineTo(11, 8);
  context.closePath();
  context.fill();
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
