import type { GospelEvent } from "@/lib/types";

/**
 * Questions are built only from GospelEvent values already loaded through `@/lib/events`.
 * This module does not read the JSON and does not add a second account.
 */

export type QuizMode = "place" | "order" | "account";
export type QuizScope = "opened" | "all";

export type QuizQuestion =
  | {
      kind: "place";
      eventId: number;
      caution: boolean;
      choices: string[];
      correct: string;
    }
  | {
      kind: "order-neighbor";
      eventId: number;
      direction: "next" | "prev";
      choiceIds: number[];
      correctId: number;
    }
  | {
      kind: "order-four";
      correctIds: number[];
    }
  | {
      kind: "account-summary";
      eventId: number;
      choiceIds: number[];
    }
  | {
      kind: "account-scripture";
      eventId: number;
      scriptureIndex: number;
      choiceIds: number[];
    };

export type RandomSource = () => number;

const ROUND_SIZE = 5;

export function placeCaution(event: GospelEvent): boolean {
  return event.flags.tradicional || event.flags.debatida || event.flags.indeterminada || event.flags.aproximada;
}

export function poolFor(events: GospelEvent[], visited: readonly number[], scope: QuizScope): GospelEvent[] {
  if (scope === "all") return events;
  const opened = new Set(visited);
  return events.filter((event) => opened.has(event.id));
}

export function revealedEventId(question: QuizQuestion): number {
  if (question.kind === "order-neighbor") return question.correctId;
  if (question.kind === "order-four") return question.correctIds[0] ?? 0;
  return question.eventId;
}

export function buildRound(
  events: GospelEvent[],
  pool: GospelEvent[],
  mode: QuizMode,
  random: RandomSource = Math.random,
): QuizQuestion[] {
  if (pool.length === 0 || events.length === 0) return [];
  const target = Math.min(ROUND_SIZE, Math.max(pool.length, mode === "place" ? 1 : 3));
  const questions: QuizQuestion[] = [];
  const used = new Set<string>();
  let guard = 0;
  while (questions.length < target && guard < 48) {
    guard += 1;
    const anchor = pool[Math.floor(random() * pool.length)];
    if (!anchor) break;
    const question = makeQuestion(events, anchor, mode, random, used);
    if (!question) continue;
    questions.push(question);
  }
  return questions;
}

function makeQuestion(
  events: GospelEvent[],
  anchor: GospelEvent,
  mode: QuizMode,
  random: RandomSource,
  used: Set<string>,
): QuizQuestion | null {
  if (mode === "place") return placeQuestion(events, anchor, random, used);
  if (mode === "order") {
    if (random() < 0.5) {
      const four = orderFourQuestion(events, anchor, random, used);
      if (four) return four;
    }
    return neighborQuestion(events, anchor, random, used);
  }
  if (random() < 0.5) return scriptureQuestion(events, anchor, random, used);
  return summaryQuestion(events, anchor, random, used);
}

function placeQuestion(
  events: GospelEvent[],
  anchor: GospelEvent,
  random: RandomSource,
  used: Set<string>,
): QuizQuestion | null {
  const key = `place:${anchor.id}`;
  if (used.has(key)) return null;
  const correct = anchor.place;
  const distractors = shuffle(
    [...new Set(events.map((event) => event.place))].filter((place) => place !== correct),
    random,
  ).slice(0, 3);
  if (distractors.length < 3) return null;
  used.add(key);
  return {
    kind: "place",
    eventId: anchor.id,
    caution: placeCaution(anchor),
    choices: shuffle([correct, ...distractors], random),
    correct,
  };
}

function neighborQuestion(
  events: GospelEvent[],
  anchor: GospelEvent,
  random: RandomSource,
  used: Set<string>,
): QuizQuestion | null {
  const index = events.findIndex((event) => event.id === anchor.id);
  if (index < 0) return null;
  const directions: Array<"next" | "prev"> = [];
  if (index < events.length - 1) directions.push("next");
  if (index > 0) directions.push("prev");
  const pending = directions.filter((direction) => !used.has(`neighbor:${anchor.id}:${direction}`));
  if (pending.length === 0) return null;
  const direction = pending[Math.floor(random() * pending.length)] ?? pending[0];
  if (!direction) return null;
  const correct = events[index + (direction === "next" ? 1 : -1)];
  if (!correct) return null;
  const distractors = shuffle(
    events.filter((event) => event.id !== correct.id && event.id !== anchor.id),
    random,
  ).slice(0, 3);
  if (distractors.length < 3) return null;
  used.add(`neighbor:${anchor.id}:${direction}`);
  return {
    kind: "order-neighbor",
    eventId: anchor.id,
    direction,
    choiceIds: shuffle([correct, ...distractors], random).map((event) => event.id),
    correctId: correct.id,
  };
}

function orderFourQuestion(
  events: GospelEvent[],
  anchor: GospelEvent,
  random: RandomSource,
  used: Set<string>,
): QuizQuestion | null {
  const phase = events.filter((event) => event.phase === anchor.phase);
  const source = phase.length >= 4 ? phase : events;
  const index = source.findIndex((event) => event.id === anchor.id);
  if (index < 0 || source.length < 4) return null;
  const startMin = Math.max(0, index - 3);
  const startMax = Math.min(index, source.length - 4);
  if (startMax < startMin) return null;
  const start = startMin + Math.floor(random() * (startMax - startMin + 1));
  const window = source.slice(start, start + 4);
  if (window.length < 4) return null;
  const correctIds = window.map((event) => event.id);
  const key = `four:${correctIds.join("-")}`;
  if (used.has(key)) return null;
  used.add(key);
  return { kind: "order-four", correctIds };
}

function summaryQuestion(
  events: GospelEvent[],
  anchor: GospelEvent,
  random: RandomSource,
  used: Set<string>,
): QuizQuestion | null {
  const key = `sum:${anchor.id}`;
  if (used.has(key) || !anchor.summary.trim()) return null;
  const distractors = shuffle(
    events.filter((event) => event.id !== anchor.id),
    random,
  ).slice(0, 3);
  if (distractors.length < 3) return null;
  used.add(key);
  return {
    kind: "account-summary",
    eventId: anchor.id,
    choiceIds: shuffle([anchor, ...distractors], random).map((event) => event.id),
  };
}

function scriptureQuestion(
  events: GospelEvent[],
  anchor: GospelEvent,
  random: RandomSource,
  used: Set<string>,
): QuizQuestion | null {
  if (anchor.scripture.length === 0) return null;
  const scriptureIndex = Math.floor(random() * anchor.scripture.length);
  const key = `scr:${anchor.id}:${scriptureIndex}`;
  if (used.has(key)) return null;
  const distractors = shuffle(
    events.filter((event) => event.id !== anchor.id),
    random,
  ).slice(0, 3);
  if (distractors.length < 3) return null;
  used.add(key);
  return {
    kind: "account-scripture",
    eventId: anchor.id,
    scriptureIndex,
    choiceIds: shuffle([anchor, ...distractors], random).map((event) => event.id),
  };
}

export function shuffle<T>(items: readonly T[], random: RandomSource): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    const current = copy[index];
    const other = copy[swap];
    if (current === undefined || other === undefined) continue;
    copy[index] = other;
    copy[swap] = current;
  }
  return copy;
}

/** A shuffled order that is not already the right one, so confirming without looking is not a free point. */
export function shuffledOrder(ids: readonly number[], random: RandomSource = Math.random): number[] {
  const copy = shuffle(ids, random);
  if (copy.join("-") === ids.join("-") && copy.length > 1) {
    const first = copy[0];
    const second = copy[1];
    if (first !== undefined && second !== undefined) {
      copy[0] = second;
      copy[1] = first;
    }
  }
  return copy;
}
