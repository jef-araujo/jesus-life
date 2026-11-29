import type { StyleSpecification } from "maplibre-gl";

const LIBERTY = "https://tiles.openfreemap.org/styles/liberty";

const HILLSHADE_ATTRIBUTION = "Hillshade © Esri, USGS, NASA";

type StyleLayer = StyleSpecification["layers"][number];

let cached: Promise<StyleSpecification> | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * OpenFreeMap Liberty supplies terrain and water with no key.
 * Modern roads, shields, POIs, buildings, borders, and place names are hidden.
 * Biblical names are drawn separately from the reviewed events.
 * A public Esri hillshade adds relief. Both attributions stay on the map.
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
    if (shouldHide(layer)) {
      hideLayer(layer);
      continue;
    }
    recolor(layer);
  }

  if (!style.layers.some((layer) => layer.id === "natural_earth") && style.sources.ne2_shaded) {
    style.layers.splice(1, 0, {
      id: "natural_earth",
      type: "raster",
      source: "ne2_shaded",
      paint: {
        "raster-opacity": ["interpolate", ["linear"], ["zoom"], 0, 0.28, 7, 0.22, 9, 0.1, 12, 0],
        "raster-saturation": -0.55,
        "raster-contrast": -0.1,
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
      "raster-opacity": ["interpolate", ["linear"], ["zoom"], 4, 0.18, 7, 0.34, 10, 0.46, 14, 0.4],
      "raster-saturation": -1,
      "raster-contrast": 0.18,
      "raster-brightness-min": 0.28,
      "raster-brightness-max": 1,
    },
  });

  return style;
}

function sourceLayer(layer: StyleLayer): string {
  return "source-layer" in layer && typeof layer["source-layer"] === "string" ? layer["source-layer"] : "";
}

function shouldHide(layer: StyleLayer): boolean {
  const from = sourceLayer(layer);
  if (
    from === "transportation" ||
    from === "transportation_name" ||
    from === "poi" ||
    from === "place" ||
    from === "building" ||
    from === "aeroway" ||
    from === "aerodrome_label" ||
    from === "boundary" ||
    from === "park" ||
    from === "housenumber"
  ) {
    return true;
  }
  if (layer.type === "symbol") return true;
  if (/^(landuse_|park|building|aeroway|boundary|poi_|label_|highway-|road_|tunnel_|bridge_)/.test(layer.id)) {
    return true;
  }
  return false;
}

function hideLayer(layer: StyleLayer): void {
  const record = layer as StyleLayer & { layout?: Record<string, unknown> };
  record.layout = { ...(record.layout ?? {}), visibility: "none" };
}

function recolor(layer: StyleLayer): void {
  if (!isRecord(layer.paint)) return;
  const paint = layer.paint as Record<string, unknown>;
  const id = layer.id;

  if (id === "background") {
    paint["background-color"] = "#e5d2aa";
    return;
  }
  if (id === "natural_earth") {
    paint["raster-opacity"] = ["interpolate", ["linear"], ["zoom"], 0, 0.28, 7, 0.22, 9, 0.1, 12, 0];
    paint["raster-saturation"] = -0.55;
    paint["raster-contrast"] = -0.1;
    return;
  }
  if (id === "water") {
    paint["fill-color"] = "#6e8b5c";
    paint["fill-opacity"] = 0.92;
    return;
  }
  if (id.startsWith("waterway") && paint["line-color"] !== undefined) {
    paint["line-color"] = "#2f5f86";
    if (typeof paint["line-opacity"] === "number") paint["line-opacity"] = 0.9;
    return;
  }
  if (id.startsWith("landcover") && paint["fill-color"] !== undefined) {
    paint["fill-color"] = id.includes("sand") ? "#e4d0a4" : id.includes("wetland") ? "#b7c4a4" : "#d2c29a";
    paint["fill-opacity"] = 0.28;
  }
}
