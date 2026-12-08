import { useSyncExternalStore } from "react";

/** Sprint 2 option switch (dev and preview only, off in production): ?s2=<id>-<a|b|c>[,<id>-<a|b|c>] and ?s2pal=1|2|3.
 *  With no params the page renders its default. Same pattern as rebuild2's ?r2 (decisions.md 2026-11-30).
 *  Delete this file and every [data-s2~=...] rule once Mudit picks. */
export const S2_OPTIONS = { ranked: ["a", "b"], ink: ["a", "b", "c"], claim: ["a", "b", "c"], more: ["a", "b"] } as const;
export type S2Id = keyof typeof S2_OPTIONS;
export type S2Picks = Partial<Record<S2Id, string>>;
export type S2State = { picks: S2Picks; tokens: string; pal?: "1" | "2" | "3" };

const PALS = ["1", "2", "3"] as const;
const subscribe = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};
const readSearch = () => (process.env.NEXT_PUBLIC_VERCEL_ENV === "production" ? "" : window.location.search);
const serverSearch = () => "";

export function parseS2(search: string): S2State {
  const q = new URLSearchParams(search);
  const picks: S2Picks = {};
  for (const tok of (q.get("s2") ?? "").split(",")) {
    const m = tok.trim().match(/^([a-z]+)-([abc])$/);
    if (!m || !Object.prototype.hasOwnProperty.call(S2_OPTIONS, m[1])) continue;
    const id = m[1] as S2Id;
    if ((S2_OPTIONS[id] as readonly string[]).includes(m[2])) picks[id] = m[2];
  }
  const raw = q.get("s2pal");
  const pal = PALS.find((p) => p === raw);
  return { picks, tokens: Object.entries(picks).map(([k, v]) => `${k}-${v}`).join(" "), pal };
}

export function useS2(): S2State {
  return parseS2(useSyncExternalStore(subscribe, readSearch, serverSearch));
}
