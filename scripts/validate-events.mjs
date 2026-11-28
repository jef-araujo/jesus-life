import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const data = JSON.parse(readFileSync(join(root, "data/events.json"), "utf8"));
const problems = [];
const events = data.events;
const expectedCount = 58;

if (!data.review_meta || typeof data.review_meta !== "object") {
  problems.push("review_meta ausente");
} else {
  for (const key of ["reviewed_by", "review_date", "chronology_basis", "certainty_values", "text_policy"]) {
    if (typeof data.review_meta[key] !== "string" || data.review_meta[key].trim() === "") {
      problems.push(`review_meta.${key} ausente`);
    }
  }
  if (!Array.isArray(data.review_meta.suggested_missing_events)) {
    problems.push("review_meta.suggested_missing_events não é uma lista");
  }
}

if (data.review_meta?.provisional === true) {
  problems.push("o arquivo ainda está marcado como provisório");
}

if (!Array.isArray(events)) {
  problems.push("events não é uma lista");
} else if (events.length !== expectedCount) {
  problems.push(`esperados ${expectedCount} acontecimentos, encontrados ${events.length}`);
}

const ids = new Set();
const required = ["title", "location", "region", "phase", "summary", "approx_period", "jewish_context", "historical_notes", "certainty"];

for (const event of events ?? []) {
  const label = event?.id ?? "?";
  if (!Number.isInteger(event.id) || ids.has(event.id)) problems.push(`id repetido ou inválido: ${label}`);
  ids.add(event.id);
  for (const key of required) {
    if (typeof event[key] !== "string" || event[key].trim() === "") {
      problems.push(`${label}: campo vazio ${key}`);
    }
  }
  const lat = event.coordinates?.lat;
  const lng = event.coordinates?.lng;
  if (typeof lat !== "number" || typeof lng !== "number" || lat < 29 || lat > 34.5 || lng < 30 || lng > 36.8) {
    problems.push(`${label}: coordenadas fora da região ${lat}, ${lng}`);
  }
  if (!Array.isArray(event.scriptures) || event.scriptures.length === 0) {
    problems.push(`${label}: sem scriptures`);
  } else if (event.scriptures.some((item) => typeof item !== "string" || item.trim() === "")) {
    problems.push(`${label}: scripture vazia`);
  }
  if (!Array.isArray(event.review_notes)) {
    problems.push(`${label}: review_notes não é uma lista`);
  } else if (event.review_notes.some((note) => typeof note !== "string")) {
    problems.push(`${label}: review_notes com item que não é texto`);
  }
  if (!Array.isArray(event.companions)) problems.push(`${label}: companions não é lista`);
  if (!Array.isArray(event.characters)) problems.push(`${label}: characters não é lista`);
}

const expected = Array.from({ length: expectedCount }, (_, index) => index + 1);
if (JSON.stringify([...ids].sort((a, b) => a - b)) !== JSON.stringify(expected)) {
  problems.push(`os ids não são 1..${expectedCount}`);
}

for (const item of data.review_meta?.suggested_missing_events ?? []) {
  const title = typeof item?.title === "string" ? item.title : "?";
  if (item?.added !== true) {
    problems.push(`sugestão não marcada como acrescentada: ${title}`);
    continue;
  }
  const match = (events ?? []).find((event) => event.id === item.event_id);
  if (!match) {
    problems.push(`sugestão sem event_id válido: ${title}`);
  } else if (match.title !== title) {
    problems.push(`título da sugestão não bate com o acontecimento ${item.event_id}: ${title}`);
  }
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}

console.log(`ok: ${expectedCount} acontecimentos do arquivo revisado`);
