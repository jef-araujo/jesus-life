import type { GospelEvent } from "@/lib/types";

export const ISRAEL_VIEW = {
  center: [35.18, 31.95] as [number, number],
  zoom: 6.65,
};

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

export function routeBounds(events: GospelEvent[]): [[number, number], [number, number]] {
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const event of events) {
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
