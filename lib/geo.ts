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

/**
 * Interior of the Sea of Galilee, inset from the shore so Capernaum and the other
 * lakeside coordinates stay on land. A stone path must not be drawn across this water.
 */
const GALILEE_WATER: Array<[number, number]> = [
  [35.6, 32.89],
  [35.638, 32.855],
  [35.655, 32.81],
  [35.648, 32.748],
  [35.605, 32.716],
  [35.555, 32.73],
  [35.532, 32.79],
  [35.548, 32.85],
  [35.575, 32.878],
];

function ringContains(lng: number, lat: number, ring: Array<[number, number]>): boolean {
  let inside = false;
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index, index += 1) {
    const current = ring[index];
    const before = ring[previous];
    if (!current || !before) continue;
    const [xi, yi] = current;
    const [xj, yj] = before;
    const crosses = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi + 0.0000001) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

export function inSeaOfGalilee(lng: number, lat: number): boolean {
  return ringContains(lng, lat, GALILEE_WATER);
}

function shorePoint(land: [number, number], water: [number, number]): [number, number] {
  let outside = land;
  let inside = water;
  for (let step = 0; step < 14; step += 1) {
    const mid: [number, number] = [(outside[0] + inside[0]) / 2, (outside[1] + inside[1]) / 2];
    if (inSeaOfGalilee(mid[0], mid[1])) inside = mid;
    else outside = mid;
  }
  return outside;
}

/**
 * Stone-path geometry for one step of the journey.
 * Segments that would cross the lake stop at the shore, or go around it when both ends are on land.
 */
export function shoreLeg(from: [number, number], to: [number, number]): [number, number][] {
  const fromWater = inSeaOfGalilee(from[0], from[1]);
  const toWater = inSeaOfGalilee(to[0], to[1]);
  if (fromWater && toWater) return [from, to];
  if (fromWater) return [from, shorePoint(to, from)];
  if (toWater) return [from, shorePoint(from, to)];

  let crosses = false;
  for (let step = 1; step < 10; step += 1) {
    const t = step / 10;
    const lng = from[0] + (to[0] - from[0]) * t;
    const lat = from[1] + (to[1] - from[1]) * t;
    if (inSeaOfGalilee(lng, lat)) {
      crosses = true;
      break;
    }
  }
  if (!crosses) return [from, to];

  const north = (from[1] + to[1]) / 2 > 32.81;
  const skirtLat = north ? 32.918 : 32.7;
  const west: [number, number] = [35.52, skirtLat];
  const east: [number, number] = [35.67, skirtLat];
  const fromWest = from[0] < 35.59;
  return fromWest ? [from, west, east, to] : [from, east, west, to];
}

export function journeyCoordinates(events: GospelEvent[], fromId: number, toId: number): [number, number][] {
  const list = [...events].sort((a, b) => a.id - b.id);
  const from = list.findIndex((event) => event.id === fromId);
  const to = list.findIndex((event) => event.id === toId);
  if (from < 0 || to < 0) return [];
  const slice = from <= to ? list.slice(from, to + 1) : list.slice(to, from + 1).reverse();
  const coordinates: [number, number][] = [];
  for (let index = 0; index < slice.length - 1; index += 1) {
    const start = slice[index];
    const end = slice[index + 1];
    if (!start || !end) continue;
    const leg = shoreLeg([start.lng, start.lat], [end.lng, end.lat]);
    if (coordinates.length === 0) coordinates.push(...leg);
    else coordinates.push(...leg.slice(1));
  }
  return coordinates;
}
