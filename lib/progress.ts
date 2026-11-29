const STORAGE_KEY = "jesus-life-progress";

export type JourneyProgress = {
  visited: number[];
  current: number | null;
  quizCorrect: number;
  quizAnswered: number;
};

function count(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return 0;
  return Math.floor(value);
}

export function readProgress(validIds: ReadonlySet<number>): JourneyProgress {
  if (typeof window === "undefined") return { visited: [], current: null, quizCorrect: 0, quizAnswered: 0 };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { visited: [], current: null, quizCorrect: 0, quizAnswered: 0 };
    const parsed = JSON.parse(raw) as {
      visited?: unknown;
      current?: unknown;
      quizCorrect?: unknown;
      quizAnswered?: unknown;
    };
    const visited = Array.isArray(parsed.visited)
      ? parsed.visited.filter((id): id is number => typeof id === "number" && validIds.has(id))
      : [];
    const current = typeof parsed.current === "number" && validIds.has(parsed.current) ? parsed.current : null;
    return {
      visited,
      current,
      quizCorrect: count(parsed.quizCorrect),
      quizAnswered: count(parsed.quizAnswered),
    };
  } catch {
    return { visited: [], current: null, quizCorrect: 0, quizAnswered: 0 };
  }
}

export function writeProgress(progress: JourneyProgress): void {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      visited: progress.visited,
      current: progress.current,
      quizCorrect: progress.quizCorrect,
      quizAnswered: progress.quizAnswered,
    }),
  );
}

export function clearProgress(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}
