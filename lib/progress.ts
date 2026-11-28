const STORAGE_KEY = "jesus-life-progress";

export type JourneyProgress = {
  visited: number[];
  current: number | null;
};

export function readProgress(validIds: ReadonlySet<number>): JourneyProgress {
  if (typeof window === "undefined") return { visited: [], current: null };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { visited: [], current: null };
    const parsed = JSON.parse(raw) as { visited?: unknown; current?: unknown };
    const visited = Array.isArray(parsed.visited)
      ? parsed.visited.filter((id): id is number => typeof id === "number" && validIds.has(id))
      : [];
    const current = typeof parsed.current === "number" && validIds.has(parsed.current) ? parsed.current : null;
    return { visited, current };
  } catch {
    return { visited: [], current: null };
  }
}

export function writeProgress(progress: JourneyProgress): void {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ visited: progress.visited, current: progress.current }),
  );
}

export function clearProgress(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}
