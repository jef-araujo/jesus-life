import type { StyleSpecification } from "maplibre-gl";

const LIBERTY = "https://tiles.openfreemap.org/styles/liberty";

const HILLSHADE_ATTRIBUTION = "Hillshade © Esri, USGS, NASA";

type StyleLayer = StyleSpecification["layers"][number];

let cached: Promise<StyleSpecification> | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * OpenFreeMap supplies the real coast, lake, and river. Esri hillshade supplies relief.
 * Everything that reads as a street map — roads, buildings, parcels, borders, names — is hidden.
 * What remains is parchment, painted hills, and gouache water. Biblical names are added separately.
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
    maxzoom: 13,
    attribution: HILLSHADE_ATTRIBUTION,
  };

  for (const layer of style.layers) {
    if (shouldHide(layer)) {
      hideLayer(layer);
      continue;
    }
    recolor(layer);
  }

  const background = style.layers.findIndex((layer) => layer.id === "background");
  const insertAt = background >= 0 ? background + 1 : 1;
  style.layers.splice(insertAt, 0, {
    id: "relief-hillshade",
    type: "raster",
    source: "esri-hillshade",
    maxzoom: 13.5,
    paint: {
      "raster-opacity": 0.78,
      "raster-saturation": -0.25,
      "raster-contrast": 0.42,
      "raster-brightness-min": 0.08,
      "raster-brightness-max": 0.92,
      "raster-hue-rotate": 12,
      "raster-layer-blend": "multiply",
    },
  });

  style.layers.push({
    id: "water-shore",
    type: "line",
    source: "openmaptiles",
    "source-layer": "water",
    paint: {
      "line-color": "#1d5164",
      "line-width": ["interpolate", ["linear"], ["zoom"], 6, 0.6, 11, 1.4, 14, 2],
      "line-opacity": 0.45,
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
    from === "housenumber" ||
    from === "landcover" ||
    from === "landuse"
  ) {
    return true;
  }
  if (layer.type === "symbol") return true;
  if (layer.id === "natural_earth") return true;
  if (/^(landuse_|landcover_|park|building|aeroway|boundary|poi_|label_|highway-|road_|tunnel_|bridge_)/.test(layer.id)) {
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
    paint["background-color"] = "#e4c98a";
    return;
  }
  if (id === "water") {
    paint["fill-color"] = "#2f7f93";
    paint["fill-opacity"] = 0.94;
    return;
  }
  if (id.startsWith("waterway") && paint["line-color"] !== undefined) {
    paint["line-color"] = "#247196";
    paint["line-width"] = ["interpolate", ["linear"], ["zoom"], 6, 1.1, 9, 1.8, 12, 2.6, 14, 3.4];
    paint["line-opacity"] = 0.92;
  }
}
