import type { StyleSpecification } from "maplibre-gl";

const LIBERTY = "https://tiles.openfreemap.org/styles/liberty";

const HILLSHADE_ATTRIBUTION = "Hillshade © Esri, USGS, NASA";

type StyleLayer = StyleSpecification["layers"][number];

let cached: Promise<StyleSpecification> | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * OpenFreeMap Liberty already paints Natural Earth shaded relief (no key).
 * A public Esri hillshade adds relief after that raster runs out, also with no key.
 * Vector colors are shifted to parchment so the close zoom stays an earth-tone map.
 */
export function loadParchmentStyle(): Promise<StyleSpecification> {
  if (!cached) {
    cached = fetch(LIBERTY)
      .then((response) => {
        if (!response.ok) throw new Error(`Map style ${response.status}`);
        return response.json() as Promise<StyleSpecification>;
      })
      .then((style) => parchmentFrom(style))
      .catch((error: unknown) => {
        cached = null;
        throw error;
      });
  }
  return cached;
}

function hideModern(layer: StyleLayer): void {
  const id = layer.id;
  const modern =
    layer.type === "symbol" ||
    id === "building" ||
    /road|bridge|rail|highway|tunnel|aeroway|boundary|landuse|landcover|park|building/.test(id);
  if (!modern) return;
  const layout = (layer.layout ?? {}) as Record<string, unknown>;
  layout.visibility = "none";
  layer.layout = layout as typeof layer.layout;
}

function parchmentFrom(input: StyleSpecification): StyleSpecification {
  const style = structuredClone(input);
  style.sources["esri-hillshade"] = {
    type: "raster",
    tiles: [
      "https://server.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}",
    ],
    tileSize: 256,
    maxzoom: 16,
    attribution: HILLSHADE_ATTRIBUTION,
  };

  for (const layer of style.layers) {
    hideModern(layer);
    recolor(layer);
  }

  if (!style.layers.some((layer) => layer.id === "natural_earth") && style.sources.ne2_shaded) {
    style.layers.splice(1, 0, {
      id: "natural_earth",
      type: "raster",
      source: "ne2_shaded",
      paint: {
        "raster-opacity": ["interpolate", ["linear"], ["zoom"], 0, 0.95, 6, 0.82, 8, 0.4, 11, 0.08],
      },
    });
  }

  const reliefIndex = style.layers.findIndex((layer) => layer.id === "natural_earth");
  const insertAt = reliefIndex >= 0 ? reliefIndex + 1 : 1;
  style.layers.splice(insertAt, 0, {
    id: "relief-hillshade",
    type: "raster",
    source: "esri-hillshade",
    paint: {
      "raster-opacity": ["interpolate", ["linear"], ["zoom"], 4, 0.7, 7, 0.82, 11, 0.74, 14, 0.62],
      "raster-saturation": -0.45,
      "raster-contrast": 0.35,
    },
  });

  return style;
}

function recolor(layer: StyleLayer): void {
  if (!isRecord(layer.paint)) return;
  const paint = layer.paint as Record<string, unknown>;
  const id = layer.id;

  if (id === "background") {
    paint["background-color"] = "#a67c4e";
    return;
  }
  if (id === "natural_earth") {
    paint["raster-opacity"] = ["interpolate", ["linear"], ["zoom"], 0, 0.45, 7, 0.28, 11, 0.08];
    paint["raster-saturation"] = -0.2;
    paint["raster-contrast"] = 0.25;
    return;
  }
  if (id === "water") {
    paint["fill-color"] = "#6e8fa3";
    paint["fill-opacity"] = 0.92;
    return;
  }
  if (id.startsWith("waterway") && paint["line-color"] !== undefined) {
    paint["line-color"] = "#4d7384";
    paint["line-width"] = 1.4;
    return;
  }
  if (id === "park" || id.startsWith("landcover") || id.startsWith("landuse")) {
    if (paint["fill-color"] !== undefined) paint["fill-color"] = "#ddd4bc";
    if (typeof paint["fill-opacity"] === "number") paint["fill-opacity"] = Math.min(paint["fill-opacity"], 0.28);
    return;
  }
  if (id === "building") {
    paint["fill-color"] = "#e6dcc8";
    paint["fill-opacity"] = 0.45;
    return;
  }
  if (layer.type === "line" && /road|bridge|rail|highway|tunnel|aeroway/.test(id)) {
    if (paint["line-color"] !== undefined) {
      paint["line-color"] = id.includes("casing") ? "#b6a68c" : "#f0e6d4";
    }
    return;
  }
  if (id.startsWith("boundary") && paint["line-color"] !== undefined) {
    paint["line-color"] = "#8d7b64";
    return;
  }
  if (layer.type === "symbol") {
    if (paint["text-color"] !== undefined) paint["text-color"] = "#3c3226";
    if (paint["text-halo-color"] !== undefined) paint["text-halo-color"] = "#f3ead8";
  }
}
