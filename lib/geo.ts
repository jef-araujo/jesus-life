import type { GospelEvent } from "@/lib/types";

/** Galilee through Judea. Egypt stays outside this frame. */
export const HOLY_LAND_BOUNDS: [[number, number], [number, number]] = [
  [34.42, 31.18],
  [35.82, 33.32],
];

export const ISRAEL_VIEW = {
  center: [35.12, 32.22] as [number, number],
  zoom: 7.35,
};

export function isOutsideHolyLand(lat: number, lng: number): boolean {
  const [[west, south], [east, north]] = HOLY_LAND_BOUNDS;
  return lng < west || lng > east || lat < south || lat > north;
}

/** Pixel radius of a spiderfy ring, converted to degrees at the current zoom. */
export function spiderRadiusDegrees(zoom: number, count: number): number {
  if (count <= 1) return 0;
  const pixels = count > 10 ? 20 : count > 5 ? 16 : 12;
  const degreesPerPixel = 360 / (256 * 2 ** zoom);
  return pixels * degreesPerPixel;
}

export function withDisplayPoints(
  events: GospelEvent[],
  zoom = 8,
): Array<GospelEvent & { displayLng: number; displayLat: number }> {
  const groups = new Map<string, GospelEvent[]>();
  for (const event of events) {
    const key = event.placeId || `${event.lat.toFixed(3)},${event.lng.toFixed(3)}`;
    const group = groups.get(key);
    if (group) group.push(event);
    else groups.set(key, [event]);
  }
  const positioned = new Map<number, [number, number]>();
  for (const group of groups.values()) {
    const radius = spiderRadiusDegrees(zoom, group.length);
    group.forEach((event, index) => {
      if (radius === 0) {
        positioned.set(event.id, [event.lng, event.lat]);
        return;
      }
      const angle = (2 * Math.PI * index) / group.length - Math.PI / 2;
      const lngRadius = radius / Math.cos((event.lat * Math.PI) / 180);
      positioned.set(event.id, [event.lng + Math.cos(angle) * lngRadius, event.lat + Math.sin(angle) * radius]);
    });
  }
  return events.map((event) => {
    const [displayLng, displayLat] = positioned.get(event.id) ?? [event.lng, event.lat];
    return { ...event, displayLng, displayLat };
  });
}

function catmull(p0: number[], p1: number[], p2: number[], p3: number[], t: number): [number, number] {
  const t2 = t * t;
  const t3 = t2 * t;
  const x =
    0.5 *
    (2 * p1[0] +
      (-p0[0] + p2[0]) * t +
      (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
      (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
  const y =
    0.5 *
    (2 * p1[1] +
      (-p0[1] + p2[1]) * t +
      (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
      (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
  return [x, y];
}

export function smoothSegment(
  prev: [number, number],
  start: [number, number],
  end: [number, number],
  next: [number, number],
): [number, number][] {
  const distance = Math.hypot(end[0] - start[0], end[1] - start[1]);
  if (distance > 0.85) return [start, end];
  const out: [number, number][] = [];
  for (let step = 0; step <= 6; step += 1) out.push(catmull(prev, start, end, next, step / 6));
  return out;
}

/** Smooth the route, but keep long legs (the flight to Egypt) straight so the curve does not swing wide. */
export function smoothRoute(points: [number, number][]): [number, number][] {
  if (points.length < 2) return points;
  const out: [number, number][] = [];
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[Math.max(0, index - 1)];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[Math.min(points.length - 1, index + 2)];
    const distance = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    if (distance > 0.85) {
      out.push(p1);
      continue;
    }
    const steps = 6;
    for (let step = 0; step < steps; step += 1) out.push(catmull(p0, p1, p2, p3, step / steps));
  }
  out.push(points[points.length - 1]);
  return out;
}

export function routeBounds(events: GospelEvent[]): [[number, number], [number, number]] {
  const framed = events.filter((event) => !isOutsideHolyLand(event.lat, event.lng));
  const source = framed.length > 0 ? framed : events;
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const event of source) {
    west = Math.min(west, event.lng);
    south = Math.min(south, event.lat);
    east = Math.max(east, event.lng);
    north = Math.max(north, event.lat);
  }
  return [
    [west, south],
    [east, north],
  ];
}
