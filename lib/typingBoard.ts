// SEEDED PLACEHOLDER DATA, replace with a real route before this ships

export const TYPING_PASSAGE =
  "I would rather get one detail right than add another one. The rest is knowing when to leave the page alone.";

export interface BoardEntry {
  id: string;
  handle: string;
  wpm: number;
  accuracy: number;
  isVisitor?: boolean;
}

export interface LocalBestRun {
  wpm: number;
  accuracy: number;
}

export const LOCAL_BEST_KEY = "muditm-typing-best-v1";

export const SEEDED_TYPING_BOARD: readonly BoardEntry[] = [
  { id: "seed-1", handle: "kael", wpm: 112, accuracy: 99 },
  { id: "seed-2", handle: "mira", wpm: 96, accuracy: 98 },
  { id: "seed-3", handle: "sora", wpm: 84, accuracy: 97 },
  { id: "seed-4", handle: "tavi", wpm: 68, accuracy: 96 },
  { id: "seed-5", handle: "nori", wpm: 52, accuracy: 95 },
  { id: "seed-6", handle: "bren", wpm: 38, accuracy: 94 },
];

export function computeTypingStats(
  elapsedMs: number,
  charCount: number,
  totalKeystrokes: number,
  errorKeystrokes: number,
): { wpm: number; accuracy: number } {
  const words = charCount / 5;
  const minutes = Math.max(elapsedMs / 60000, 1 / 60);
  const wpm = Math.round(words / minutes);
  const accuracy =
    totalKeystrokes > 0
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round(((totalKeystrokes - errorKeystrokes) / totalKeystrokes) * 100),
          ),
        )
      : 100;
  return { wpm, accuracy };
}

export function rankVisitorRun(
  wpm: number,
  accuracy: number,
  board: readonly BoardEntry[] = SEEDED_TYPING_BOARD,
): { rank: number; rows: Array<BoardEntry & { rank: number }> } {
  const visitorEntry: BoardEntry = {
    id: "visitor-run",
    handle: "you",
    wpm,
    accuracy,
    isVisitor: true,
  };

  const combined = [...board, visitorEntry].sort((a, b) => {
    if (b.wpm !== a.wpm) return b.wpm - a.wpm;
    if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
    if (a.isVisitor && !b.isVisitor) return -1;
    if (!a.isVisitor && b.isVisitor) return 1;
    return 0;
  });

  const rows = combined.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
  const visitorRow = rows.find((r) => r.isVisitor);
  return {
    rank: visitorRow ? visitorRow.rank : rows.length,
    rows,
  };
}

export function readLocalBest(): LocalBestRun | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_BEST_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalBestRun>;
    if (
      typeof parsed.wpm === "number" &&
      Number.isFinite(parsed.wpm) &&
      typeof parsed.accuracy === "number" &&
      Number.isFinite(parsed.accuracy)
    ) {
      return { wpm: parsed.wpm, accuracy: parsed.accuracy };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveLocalBest(wpm: number, accuracy: number): LocalBestRun {
  const current = readLocalBest();
  const next: LocalBestRun =
    !current ||
    wpm > current.wpm ||
    (wpm === current.wpm && accuracy > current.accuracy)
      ? { wpm, accuracy }
      : current;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LOCAL_BEST_KEY, JSON.stringify(next));
    } catch {
      /* ignore storage quota / privacy mode errors */
    }
  }
  return next;
}
