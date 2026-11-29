import type { FeatureCollection, Point } from "geojson";
import { shortPlace } from "@/lib/board-labels";
import { inSeaOfGalilee } from "@/lib/geo";
import type { GospelEvent } from "@/lib/types";

/**
 * Decorative marks for the painted board. They are not events and not scripture.
 * Towns use the reviewed coordinates. Trees and boats only mark land and the lake.
 */

const TOWN_NAMES = [
  "Cesareia de Filipe",
  "Caná da Galileia",
  "Cafarnaum",
  "Jerusalém",
  "Nazaré",
  "Belém",
  "Jericó",
  "Betânia",
  "Sicar",
  "Naim",
];

function townKey(place: string): string | null {
  const short = shortPlace(place);
  return TOWN_NAMES.find((name) => short === name || short.startsWith(`${name} `) || short.startsWith(`${name}/`)) ?? null;
}

function hash(index: number): number {
  const value = Math.sin(index * 127.1 + 9.3) * 43758.5453;
  return value - Math.floor(value);
}

const TREE_PATCHES = [
  { lng0: 35.14, lng1: 35.46, lat0: 32.64, lat1: 33.15, count: 22 },
  { lng0: 35.1, lng1: 35.36, lat0: 32.02, lat1: 32.48, count: 12 },
  { lng0: 35.06, lng1: 35.3, lat0: 31.52, lat1: 31.95, count: 14 },
];

const BOATS: Array<[number, number]> = [
  [35.61, 32.8],
  [35.63, 32.76],
  [35.59, 32.84],
];

export function townCollection(events: GospelEvent[]): FeatureCollection<Point> {
  const seen = new Set<string>();
  const features: FeatureCollection<Point>["features"] = [];
  for (const event of events) {
    const key = townKey(event.place);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    features.push({
      type: "Feature",
      geometry: { type: "Point", coordinates: [event.lng, event.lat] },
      properties: { name: key, shore: key === "Cafarnaum" ? 1 : 0 },
    });
  }
  return { type: "FeatureCollection", features };
}

export function treeCollection(events: GospelEvent[]): FeatureCollection<Point> {
  const features: FeatureCollection<Point>["features"] = [];
  let seed = 1;
  for (const patch of TREE_PATCHES) {
    for (let index = 0; index < patch.count; index += 1) {
      const lng = patch.lng0 + hash(seed) * (patch.lng1 - patch.lng0);
      seed += 1;
      const lat = patch.lat0 + hash(seed) * (patch.lat1 - patch.lat0);
      seed += 1;
      if (inSeaOfGalilee(lng, lat)) continue;
      if (lng < 34.98) continue;
      const nearEvent = events.some((event) => Math.hypot(event.lng - lng, event.lat - lat) < 0.012);
      if (nearEvent) continue;
      features.push({
        type: "Feature",
        geometry: { type: "Point", coordinates: [lng, lat] },
        properties: { scale: 0.75 + hash(seed) * 0.5 },
      });
      seed += 1;
    }
  }
  return { type: "FeatureCollection", features };
}

export function boatCollection(): FeatureCollection<Point> {
  return {
    type: "FeatureCollection",
    features: BOATS.filter(([lng, lat]) => inSeaOfGalilee(lng, lat)).map(([lng, lat], index) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [lng, lat] },
      properties: { turn: index * 28 - 20 },
    })),
  };
}
