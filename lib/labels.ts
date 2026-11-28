import type { FeatureCollection, Point } from "geojson";
import type { GospelEvent, Locale } from "@/lib/types";

type Name = { "pt-BR": string; en: string };

const PLACE_RULES: Array<{ test: RegExp; name: Name }> = [
  { test: /Nazaré/i, name: { "pt-BR": "Nazaré", en: "Nazareth" } },
  { test: /Ein Karem|montanhosa da Judeia/i, name: { "pt-BR": "Ein Karem", en: "Ein Karem" } },
  { test: /Caná/i, name: { "pt-BR": "Caná", en: "Cana" } },
  { test: /Cafarnaum/i, name: { "pt-BR": "Cafarnaum", en: "Capernaum" } },
  { test: /Sicar/i, name: { "pt-BR": "Sicar", en: "Sychar" } },
  { test: /Naim/i, name: { "pt-BR": "Naim", en: "Nain" } },
  { test: /Betsaida/i, name: { "pt-BR": "Betsaida", en: "Bethsaida" } },
  { test: /Cesareia/i, name: { "pt-BR": "Cesareia de Filipe", en: "Caesarea Philippi" } },
  { test: /Maquero|Prisão de João/i, name: { "pt-BR": "Maquero", en: "Machaerus" } },
  { test: /Tabor|Monte alto/i, name: { "pt-BR": "Tabor", en: "Tabor" } },
  { test: /Emaús/i, name: { "pt-BR": "Emaús", en: "Emmaus" } },
  { test: /Jericó/i, name: { "pt-BR": "Jericó", en: "Jericho" } },
  { test: /Betânia/i, name: { "pt-BR": "Betânia", en: "Bethany" } },
  { test: /Getsêmani/i, name: { "pt-BR": "Getsêmani", en: "Gethsemane" } },
  { test: /Gólgota|túmulo|Túmulo/i, name: { "pt-BR": "Jerusalém", en: "Jerusalem" } },
  { test: /Belém/i, name: { "pt-BR": "Belém", en: "Bethlehem" } },
  { test: /Jerusalém|Betfagé|Siloé|Oliveiras/i, name: { "pt-BR": "Jerusalém", en: "Jerusalem" } },
  { test: /Deserto/i, name: { "pt-BR": "Deserto", en: "Wilderness" } },
  { test: /Egito/i, name: { "pt-BR": "Egito", en: "Egypt" } },
];

const REGIONS: Array<{ name: Name; lng: number; lat: number; kind: "region" | "water" }> = [
  { name: { "pt-BR": "Galileia", en: "Galilee" }, lng: 35.12, lat: 33.02, kind: "region" },
  { name: { "pt-BR": "Samaria", en: "Samaria" }, lng: 35.02, lat: 32.22, kind: "region" },
  { name: { "pt-BR": "Judeia", en: "Judea" }, lng: 34.98, lat: 31.62, kind: "region" },
  { name: { "pt-BR": "Pereia", en: "Perea" }, lng: 35.7, lat: 31.72, kind: "region" },
  { name: { "pt-BR": "Decápole", en: "Decapolis" }, lng: 35.78, lat: 32.55, kind: "region" },
  { name: { "pt-BR": "Mar da Galileia", en: "Sea of Galilee" }, lng: 35.59, lat: 32.82, kind: "water" },
  { name: { "pt-BR": "Rio Jordão", en: "Jordan River" }, lng: 35.55, lat: 31.98, kind: "water" },
  { name: { "pt-BR": "Mar Morto", en: "Dead Sea" }, lng: 35.48, lat: 31.32, kind: "water" },
  { name: { "pt-BR": "Mar Mediterrâneo", en: "Mediterranean Sea" }, lng: 34.58, lat: 32.55, kind: "water" },
];

function shortName(location: string): Name | null {
  for (const rule of PLACE_RULES) {
    if (rule.test.test(location)) return rule.name;
  }
  return null;
}

export function placeLabelCollection(events: GospelEvent[], locale: Locale): FeatureCollection<Point> {
  const groups = new Map<string, { name: string; lng: number; lat: number; n: number }>();
  for (const event of events) {
    const name = shortName(event.place);
    if (!name) continue;
    const label = name[locale];
    if (label === "Egito" || label === "Egypt") continue;
    const current = groups.get(label);
    if (current) {
      current.lng += event.lng;
      current.lat += event.lat;
      current.n += 1;
    } else {
      groups.set(label, { name: label, lng: event.lng, lat: event.lat, n: 1 });
    }
  }
  return {
    type: "FeatureCollection",
    features: [...groups.values()].map((group) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [group.lng / group.n, group.lat / group.n] },
      properties: { name: group.name, kind: "place" },
    })),
  };
}

export function regionLabelCollection(locale: Locale): FeatureCollection<Point> {
  return {
    type: "FeatureCollection",
    features: REGIONS.map((region) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [region.lng, region.lat] },
      properties: { name: region.name[locale], kind: region.kind },
    })),
  };
}
