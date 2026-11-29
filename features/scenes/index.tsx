/**
 * Empty plate for a later historical illustration of one event.
 * It draws land, not people, and does not replace the Gospel summary.
 * The place name is the full string from the file, wrapping instead of being cut off.
 */

export function ScenePlate({ place }: { place: string }) {
  return (
    <figure className="scene-plate">
      <svg viewBox="0 0 640 160" className="scene-plate-land" role="img" aria-label={place}>
        <rect width="640" height="160" fill="#efe2c8" />
        <path d="M0 112 C80 102 120 80 180 88 C250 98 280 62 340 70 C410 80 450 54 520 74 C570 86 600 80 640 92 L640 160 L0 160 Z" fill="#e2d1ae" />
        <path d="M0 132 C90 122 150 136 230 128 C320 118 380 142 470 132 C540 124 590 136 640 128 L640 160 L0 160 Z" fill="#d5c29a" />
        <path d="M48 136 H592" stroke="#c4b089" strokeWidth="1" />
        <circle cx="520" cy="36" r="12" fill="none" stroke="#c4a15a" strokeWidth="1.25" />
      </svg>
      <figcaption className="scene-plate-caption">{place}</figcaption>
    </figure>
  );
}
