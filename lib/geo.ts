import type { GospelEvent } from "@/lib/types";

/**
 * Fallback camera before the journey bounds are fitted.
 * Tight on Galilee–Judea so the first frame does not open on Sinai.
 */
export const ISRAEL_VIEW = {
  center: [35.45, 32.35] as [number, number],
  zoom: 8.2,
};

/**
 * The flight to Egypt is the only reviewed point south of this parallel.
 * Fitting it would pull the opening view down across Sinai.
 */
export const JOURNEY_SOUTH = 31.15;

export function isOffBoard(event: Pick<GospelEvent, "lat">): boolean {
  return event.lat < JOURNEY_SOUTH;
}

export function displayCoordinate(
  lat: number,
  lng: number,
  indexInGroup: number,
  count: number,
): [number, number] {
  if (count <= 1) return [lng, lat];
  const radius = count <= 2 ? 0.00075 : count <= 4 ? 0.0014 : count <= 6 ? 0.0016 : 0.0019;
  const angle = (2 * Math.PI * indexInGroup) / count - Math.PI / 2;
  const lngRadius = radius / Math.cos((lat * Math.PI) / 180);
  return [lng + Math.cos(angle) * lngRadius, lat + Math.sin(angle) * radius];
}

export function withDisplayPoints(events: GospelEvent[]): Array<GospelEvent & { displayLng: number; displayLat: number }> {
  const groups = new Map<string, GospelEvent[]>();
  for (const event of events) {
    const key = event.placeId || `${event.lat.toFixed(3)},${event.lng.toFixed(3)}`;
    const group = groups.get(key);
    if (group) group.push(event);
    else groups.set(key, [event]);
  }
  const positioned = new Map<number, [number, number]>();
  for (const group of groups.values()) {
    group.forEach((event, index) => {
      positioned.set(event.id, displayCoordinate(event.lat, event.lng, index, group.length));
    });
  }
  return events.map((event) => {
    const [displayLng, displayLat] = positioned.get(event.id) ?? [event.lng, event.lat];
    return { ...event, displayLng, displayLat };
  });
}

/** Bounds of the journey on the board. The Egypt point stays off this frame. */
export function journeyBounds(events: GospelEvent[]): [[number, number], [number, number]] {
  const onBoard = events.filter((event) => !isOffBoard(event));
  const source = onBoard.length > 0 ? onBoard : events;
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
    [west - 0.22, south - 0.28],
    [east + 0.32, north + 0.16],
  ];
}

export function routeBounds(events: GospelEvent[]): [[number, number], [number, number]] {
  return journeyBounds(events);
}
