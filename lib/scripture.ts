import type { Locale, ScriptureRef } from "@/lib/types";

const BOOK_TO_ENGLISH: Array<[RegExp, string]> = [
  [/^(mateus|mt|matthew)\b/i, "Matthew"],
  [/^(marcos|mc|mk|mark)\b/i, "Mark"],
  [/^(lucas|lc|luke)\b/i, "Luke"],
  [/^(jo[aã]o|jo|jn|john)\b/i, "John"],
  [/^(atos|at|acts)\b/i, "Acts"],
];

export function toGatewayQuery(reference: string): string {
  const trimmed = reference.trim();
  if (!trimmed) return trimmed;
  for (const [pattern, english] of BOOK_TO_ENGLISH) {
    if (pattern.test(trimmed)) {
      return trimmed.replace(pattern, english);
    }
  }
  return trimmed;
}

export function bibleGatewayUrl(reference: ScriptureRef, locale: Locale): string {
  const version = locale === "en" ? "NIV" : "NVI";
  const query = reference.gateway || toGatewayQuery(reference.display);
  const url = new URL("https://www.biblegateway.com/passage/");
  url.searchParams.set("search", query);
  url.searchParams.set("version", version);
  return url.toString();
}
