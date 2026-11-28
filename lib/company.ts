import companyData from "@/data/company.json";

export type Presence = "future" | "called" | "group" | "named" | "withdrawn";

export type FamilyPresence = "present" | "unnamed" | "hidden";

type ApostleRecord = {
  id: string;
  callEvent: number;
  call: string;
  nameNote?: string;
  namedEvents: number[];
};

const apostles = companyData.apostles as ApostleRecord[];
const groupEvents = new Set<number>(companyData.groupEvents);
const maryPresent = new Set<number>(companyData.maryPresent);
const josephPresent = new Set<number>(companyData.josephPresent);
const josephUnnamed = new Set<number>(companyData.josephUnnamedEvents);
const angelEvents = new Set<number>(companyData.angelEvents);
const belovedEvents = new Set<number>(companyData.belovedEvents);
const sceneTitleEvents = new Set<number>(companyData.sceneTitleEvents);

export type ApostleView = {
  id: string;
  call: string;
  nameNote: string | null;
  presence: Presence;
};

export type CompanyView = {
  apostles: ApostleView[];
  mary: FamilyPresence;
  joseph: FamilyPresence;
  angel: boolean;
  beloved: boolean;
  sceneTitle: boolean;
  showUnnamedDisciple: boolean;
  showGroupNote: boolean;
  showJudasNote: boolean;
  showThomasNote: boolean;
  showJosephAfter: boolean;
  anyFuture: boolean;
};

function apostlePresence(apostle: ApostleRecord, eventId: number): Presence {
  if (apostle.id === "judas" && eventId > companyData.judasWithdrawnAfter) return "withdrawn";
  if (eventId < apostle.callEvent) return "future";
  if (apostle.namedEvents.includes(eventId)) return "named";
  if (groupEvents.has(eventId)) return "group";
  return "called";
}

export function companyAt(eventId: number): CompanyView {
  const roster: ApostleView[] = apostles.map((apostle) => ({
    id: apostle.id,
    call: apostle.call,
    nameNote: apostle.nameNote ?? null,
    presence: apostlePresence(apostle, eventId),
  }));
  const joseph: FamilyPresence = josephPresent.has(eventId)
    ? "present"
    : eventId <= companyData.josephLastEvent && josephUnnamed.has(eventId)
      ? "unnamed"
      : "hidden";
  return {
    apostles: roster,
    mary: maryPresent.has(eventId) ? "present" : "hidden",
    joseph,
    angel: angelEvents.has(eventId),
    beloved: belovedEvents.has(eventId),
    sceneTitle: sceneTitleEvents.has(eventId),
    showUnnamedDisciple: eventId >= 13 && eventId <= companyData.unnamedDiscipleUntil,
    showGroupNote: roster.some((apostle) => apostle.presence === "group"),
    showJudasNote: eventId >= companyData.judasWithdrawnAfter,
    showThomasNote: eventId === 56,
    showJosephAfter: eventId > companyData.josephLastEvent,
    anyFuture: roster.some((apostle) => apostle.presence === "future"),
  };
}

export function apostleIds(): string[] {
  return apostles.map((apostle) => apostle.id);
}
