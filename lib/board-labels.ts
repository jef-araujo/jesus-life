import type { FeatureCollection, Point } from "geojson";
import type { GospelEvent } from "@/lib/types";

export type RegionNames = {
  galilee: string;
  samaria: string;
  judea: string;
  perea: string;
  decapolis: string;
  sea: string;
  jordan: string;
  dead: string;
};

type LabelProps = {
  text: string;
  short: string;
  full: string;
  kind: "region" | "water" | "place" | "detail";
};

/**
 * Short label taken from the place string in the file.
 * Parenthetical notes stay out of the overview name and return at closer zoom.
 */
export function shortPlace(location: string): string {
  const withoutNotes = location.replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
  return withoutNotes || location.trim();
}

/**
 * Regional names for the board. These are not event coordinates and not modern states.
 * Positions sit on the land or the water they name, clear of the numbered spaces where that is possible.
 */
const REGIONS: Array<{ key: keyof RegionNames; lng: number; lat: number; kind: "region" | "water" }> = [
  { key: "galilee", lng: 35.26, lat: 32.98, kind: "region" },
  { key: "samaria", lng: 35.16, lat: 32.02, kind: "region" },
  { key: "judea", lng: 35.08, lat: 31.58, kind: "region" },
  { key: "perea", lng: 35.7, lat: 31.95, kind: "region" },
  { key: "decapolis", lng: 35.9, lat: 32.48, kind: "region" },
  { key: "sea", lng: 35.59, lat: 32.8, kind: "water" },
  { key: "jordan", lng: 35.58, lat: 32.32, kind: "water" },
  { key: "dead", lng: 35.52, lat: 31.48, kind: "water" },
];

function feature(lng: number, lat: number, props: LabelProps): FeatureCollection<Point>["features"][number] {
  return {
    type: "Feature",
    geometry: { type: "Point", coordinates: [lng, lat] },
    properties: props,
  };
}

export function boardLabelCollection(events: GospelEvent[], names: RegionNames): FeatureCollection<Point> {
  const features: FeatureCollection<Point>["features"] = REGIONS.map((region) =>
    feature(region.lng, region.lat, {
      text: names[region.key],
      short: names[region.key],
      full: names[region.key],
      kind: region.kind,
    }),
  );

  const reserved = new Set(REGIONS.map((region) => names[region.key].toLowerCase()));
  const overview: Array<{ short: string; lng: number; lat: number }> = [];
  const seenPlace = new Set<string>();

  for (const event of events) {
    if (seenPlace.has(event.placeId)) continue;
    seenPlace.add(event.placeId);
    const full = event.place.trim();
    const short = shortPlace(full);
    if (!short) continue;

    const near = overview.some(
      (item) => item.short === short && Math.hypot(item.lng - event.lng, item.lat - event.lat) < 0.06,
    );
    if (!near && !reserved.has(short.toLowerCase())) {
      overview.push({ short, lng: event.lng, lat: event.lat });
      features.push(
        feature(event.lng, event.lat, {
          text: short,
          short,
          full,
          kind: "place",
        }),
      );
    }

    if (full !== short) {
      features.push(
        feature(event.lng, event.lat, {
          text: full,
          short,
          full,
          kind: "detail",
        }),
      );
    }
  }

  return { type: "FeatureCollection", features };
}
