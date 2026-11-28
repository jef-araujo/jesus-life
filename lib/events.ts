import rawDataset from "@/data/events.json";
import { toGatewayQuery } from "@/lib/scripture";
import type {
  CertaintyFlags,
  Dataset,
  EventTranslation,
  GospelEvent,
  Locale,
  MapTone,
  ReviewMeta,
  ScriptureRef,
  SuggestedEvent,
  TranslatableKey,
} from "@/lib/types";

const TRANSLATABLE: TranslatableKey[] = [
  "title",
  "place",
  "summary",
  "approx_period",
  "jewish_context",
  "historical_notes",
  "review_notes",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function pickCoordinates(raw: Record<string, unknown>): { lat: number; lng: number } | null {
  const lat = asNumber(raw.lat ?? raw.latitude);
  const lng = asNumber(raw.lng ?? raw.lon ?? raw.longitude);
  if (lat !== null && lng !== null) return { lat, lng };

  const coordinates = raw.coordinates ?? raw.coordinate;
  if (isRecord(coordinates)) {
    const nestedLat = asNumber(coordinates.lat ?? coordinates.latitude);
    const nestedLng = asNumber(coordinates.lng ?? coordinates.lon ?? coordinates.longitude);
    if (nestedLat !== null && nestedLng !== null) return { lat: nestedLat, lng: nestedLng };
  }
  if (Array.isArray(coordinates) && coordinates.length >= 2) {
    const first = asNumber(coordinates[0]);
    const second = asNumber(coordinates[1]);
    if (first === null || second === null) return null;
    if (Math.abs(first) <= 90 && Math.abs(second) > 90) return { lat: first, lng: second };
    if (first >= 34 && first <= 36.5 && second >= 29 && second <= 34) return { lng: first, lat: second };
    if (second >= 34 && second <= 36.5 && first >= 29 && first <= 34) return { lat: first, lng: second };
    return { lng: first, lat: second };
  }
  return null;
}

function normalizeScripture(raw: Record<string, unknown>): ScriptureRef[] {
  const source =
    raw.scripture_references ?? raw.scripture ?? raw.scriptures ?? raw.references ?? [];
  const list = Array.isArray(source) ? source : [source];
  const refs: ScriptureRef[] = [];
  for (const item of list) {
    if (typeof item === "string" && item.trim()) {
      refs.push({ display: item.trim(), gateway: toGatewayQuery(item) });
      continue;
    }
    if (!isRecord(item)) continue;
    const display = asString(item.display ?? item.ref ?? item.reference ?? item.text ?? item.citation);
    const gateway = asString(item.gateway ?? item.query ?? item.osis) || toGatewayQuery(display);
    if (display) refs.push({ display, gateway });
  }
  return refs;
}

function certaintyFlags(value: string): CertaintyFlags {
  const parts = value
    .toLowerCase()
    .split("/")
    .map((part) => part.trim());
  const has = (word: string) => parts.some((part) => part.includes(word));
  return {
    alta: has("alta") || has("bíblic") || has("biblic") || has("gospel") || has("evangel"),
    tradicional: has("tradi"),
    debatida: has("debat"),
    indeterminada: has("indetermin") || has("incert") || has("uncertain"),
    aproximada: has("aproxim"),
  };
}

function mapTone(flags: CertaintyFlags): MapTone {
  if (flags.debatida || flags.indeterminada || flags.aproximada) return "incerto";
  if (flags.tradicional) return "tradicional";
  return "alta";
}

function normalizeCompanions(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(asString).filter(Boolean);
  }
  const text = asString(value);
  if (!text) return [];
  return text
    .split(/[;,]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function normalizeTranslation(value: unknown): EventTranslation | null {
  if (!isRecord(value)) return null;
  const translation: EventTranslation = {};
  for (const key of TRANSLATABLE) {
    const text = asString(value[key]);
    if (text) translation[key] = text;
  }
  if (value.companions !== undefined) {
    translation.companions = normalizeCompanions(value.companions);
  }
  return Object.keys(translation).length > 0 ? translation : null;
}

function normalizeTranslations(value: unknown): GospelEvent["translations"] {
  if (!isRecord(value)) return undefined;
  const translations: NonNullable<GospelEvent["translations"]> = {};
  for (const locale of ["pt-BR", "en"] as const) {
    const translation = normalizeTranslation(value[locale]);
    if (translation) translations[locale] = translation;
  }
  return Object.keys(translations).length > 0 ? translations : undefined;
}

function notesList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(asString).filter(Boolean);
  const text = asString(value);
  return text ? [text] : [];
}

function suggestedList(value: unknown): SuggestedEvent[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).flatMap((item) => {
    const title = asString(item.title);
    if (!title) return [];
    const eventId = asNumber(item.event_id ?? item.eventId);
    return [
      {
        title,
        scriptures: asString(item.scriptures ?? item.scripture),
        placement: asString(item.placement),
        reason: asString(item.reason),
        added: item.added === true,
        eventId,
      },
    ];
  });
}

function normalizeEvent(raw: unknown, index: number): GospelEvent {
  if (!isRecord(raw)) {
    throw new Error(`O acontecimento ${index + 1} não é um objeto.`);
  }
  const coordinates = pickCoordinates(raw);
  if (!coordinates) {
    throw new Error(`O acontecimento ${index + 1} não tem coordenadas.`);
  }
  const id = asNumber(raw.id ?? raw.order ?? raw.number) ?? index + 1;
  const title = asString(raw.title ?? raw.name ?? raw.event);
  if (!title) throw new Error(`O acontecimento ${id} não tem título.`);
  const certainty = asString(raw.certainty);
  const flags = certaintyFlags(certainty);
  return {
    id,
    title,
    place: asString(raw.place ?? raw.location ?? raw.location_name ?? raw.place_name),
    region: asString(raw.region),
    phase: asString(raw.phase),
    placeId: asString(raw.place_id ?? raw.placeId) || `${coordinates.lat.toFixed(4)},${coordinates.lng.toFixed(4)}`,
    lat: coordinates.lat,
    lng: coordinates.lng,
    scripture: normalizeScripture(raw),
    summary: asString(raw.summary ?? raw.narrative),
    approxPeriod: asString(raw.approx_period ?? raw.approxPeriod ?? raw.period),
    jewishContext: asString(raw.jewish_context ?? raw.jewishContext),
    historicalNotes: asString(raw.historical_notes ?? raw.historicalNotes),
    characters: normalizeCompanions(raw.characters),
    companions: normalizeCompanions(raw.companions),
    certainty,
    flags,
    mapTone: mapTone(flags),
    reviewNotes: notesList(raw.review_notes ?? raw.reviewNotes),
    translations: normalizeTranslations(raw.translations ?? raw.i18n),
  };
}

function normalizeMeta(value: unknown, root: Record<string, unknown>): ReviewMeta {
  const raw = isRecord(value) ? value : {};
  return {
    provisional: raw.provisional === true,
    contentLanguage: asString(root.language ?? raw.content_language ?? raw.language) || null,
    warning: asString(raw.warning) || null,
    principle: asString(raw.principle ?? raw.text_policy) || null,
    reviewedBy: asString(raw.reviewed_by) || null,
    reviewDate: asString(raw.review_date) || null,
    chronologyBasis: asString(raw.chronology_basis) || null,
    certaintyValues: asString(raw.certainty_values) || null,
    textPolicy: asString(raw.text_policy) || null,
    project: asString(root.project) || null,
    description: asString(root.description) || null,
    source: asString(root.source) || null,
    version: asString(root.version) || null,
    suggestedMissing: suggestedList(raw.suggested_missing_events),
    raw,
  };
}

export function normalizeDataset(input: unknown): Dataset {
  const root = isRecord(input) ? input : {};
  const source = Array.isArray(input) ? input : root.events ?? root.items;
  if (!Array.isArray(source)) {
    throw new Error("O arquivo de acontecimentos não contém a lista events.");
  }
  const events = source
    .map((item, index) => normalizeEvent(item, index))
    .sort((a, b) => a.id - b.id);
  return {
    reviewMeta: normalizeMeta(root.review_meta ?? root.reviewMeta ?? root.meta, root),
    events,
  };
}

export const dataset = normalizeDataset(rawDataset);

const FIELD_BY_KEY = {
  title: "title",
  place: "place",
  summary: "summary",
  approx_period: "approxPeriod",
  jewish_context: "jewishContext",
  historical_notes: "historicalNotes",
} as const;

export function eventField(event: GospelEvent, key: Exclude<TranslatableKey, "review_notes">, locale: Locale): string {
  const translated = event.translations?.[locale]?.[key];
  if (translated && translated.trim()) return translated;
  return event[FIELD_BY_KEY[key]];
}

export function eventNotes(event: GospelEvent, locale: Locale): string[] {
  const translated = event.translations?.[locale]?.review_notes;
  if (translated && translated.trim()) {
    return translated
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  }
  return event.reviewNotes;
}

export function eventCompanions(event: GospelEvent, locale: Locale): string[] {
  const translated = event.translations?.[locale]?.companions;
  if (translated && translated.length > 0) return translated;
  return event.companions;
}

export function eventCharacters(event: GospelEvent, locale: Locale): string[] {
  const translated = event.translations?.[locale]?.characters;
  if (translated && translated.length > 0) return translated;
  return event.characters;
}

export function eventsAtPlace(events: GospelEvent[], event: GospelEvent): GospelEvent[] {
  return events.filter((item) => item.id !== event.id && item.placeId === event.placeId);
}
