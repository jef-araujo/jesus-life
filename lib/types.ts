export const LOCALES = ["pt-BR", "en"] as const;

export type Locale = (typeof LOCALES)[number];

/** Map color. The reviewed file keeps the full certainty sentence separately. */
export type MapTone = "alta" | "tradicional" | "incerto";

export type ScriptureRef = {
  display: string;
  gateway: string;
};

export type TranslatableKey =
  | "title"
  | "place"
  | "summary"
  | "approx_period"
  | "jewish_context"
  | "historical_notes"
  | "review_notes";

export type EventTranslation = Partial<Record<TranslatableKey, string>> & {
  companions?: string[];
  characters?: string[];
};

export type CertaintyFlags = {
  alta: boolean;
  tradicional: boolean;
  debatida: boolean;
  indeterminada: boolean;
  aproximada: boolean;
};

export type GospelEvent = {
  id: number;
  title: string;
  place: string;
  region: string;
  phase: string;
  placeId: string;
  lat: number;
  lng: number;
  scripture: ScriptureRef[];
  summary: string;
  approxPeriod: string;
  jewishContext: string;
  historicalNotes: string;
  characters: string[];
  companions: string[];
  /** Certainty text exactly as stored in the reviewed file. */
  certainty: string;
  flags: CertaintyFlags;
  mapTone: MapTone;
  reviewNotes: string[];
  translations?: Partial<Record<Locale, EventTranslation>>;
};

export type SuggestedEvent = {
  title: string;
  scriptures: string;
  placement: string;
  reason: string;
  added: boolean;
  eventId: number | null;
};

export type ReviewMeta = {
  provisional: boolean;
  contentLanguage: string | null;
  warning: string | null;
  principle: string | null;
  reviewedBy: string | null;
  reviewDate: string | null;
  chronologyBasis: string | null;
  certaintyValues: string | null;
  textPolicy: string | null;
  project: string | null;
  description: string | null;
  source: string | null;
  version: string | null;
  suggestedMissing: SuggestedEvent[];
  raw: Record<string, unknown>;
};

export type Dataset = {
  reviewMeta: ReviewMeta;
  events: GospelEvent[];
};
