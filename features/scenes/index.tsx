/**
 * Empty plate for a later historical illustration of one event.
 * It draws land, not people, and does not replace the Gospel summary.
 */

export function ScenePlate({ place }: { place: string }) {
  return (
    <figure className="scene-plate">
      <svg viewBox="0 0 640 180" className="h-full w-full" role="img" aria-label={place}>
        <rect width="640" height="180" fill="#efe2c8" />
        <path d="M0 128 C80 118 120 96 180 104 C250 114 280 78 340 86 C410 96 450 70 520 90 C570 102 600 96 640 108 L640 180 L0 180 Z" fill="#e2d1ae" />
        <path d="M0 146 C90 136 150 150 230 142 C320 132 380 156 470 146 C540 138 590 150 640 142 L640 180 L0 180 Z" fill="#d5c29a" />
        <path d="M48 150 H592" stroke="#c4b089" strokeWidth="1" />
        <circle cx="520" cy="42" r="14" fill="none" stroke="#c4a15a" strokeWidth="1.25" />
      </svg>
      <figcaption className="scene-plate-caption">{place}</figcaption>
    </figure>
  );
}
