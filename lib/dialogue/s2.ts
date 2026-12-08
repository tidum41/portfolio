import { useSyncExternalStore } from "react";
import MOTION_VERSIONS from "./motionVersions.json";

/** Sprint option switches (dev and preview only, off in production): ?s2=<id>-<a|b|c>[,...] and ?s2pal=1|2|3 (sprint 2),
 *  ?s3=<id>-<a|b>[,...] (sprint 3), ?s4=ann-a (sprint 4), ?s5=hero-b (sprint 5), ?s6=side-b (sprint 6), ?s8=close-a (sprint 8; close-b was removed in the S8 fix pass). With no params the page renders its default.
 *  Same pattern as rebuild2's ?r2 (decisions.md 2026-11-30). Delete each option and its rules once Mudit picks. */
export const S2_OPTIONS = { ink: ["a", "b", "c"], claim: ["a", "b", "c"] } as const;
export const S3_OPTIONS = { rule: ["a"], h2: ["a", "b"] } as const;
export const S4_OPTIONS = { ann: ["a"] } as const;
export const S5_OPTIONS = { hero: ["b"] } as const;
export const S6_OPTIONS = { side: ["b"] } as const;
export const S8_OPTIONS = { close: ["a"] } as const;
export type S2Id = keyof typeof S2_OPTIONS;
export type S3Id = keyof typeof S3_OPTIONS;
export type S4Id = keyof typeof S4_OPTIONS;
export type S5Id = keyof typeof S5_OPTIONS;
export type S6Id = keyof typeof S6_OPTIONS;
export type S8Id = keyof typeof S8_OPTIONS;
export type S2Picks = Partial<Record<S2Id, string>>;
export type S3Picks = Partial<Record<S3Id, string>>;
export type S4Picks = Partial<Record<S4Id, string>>;
export type S5Picks = Partial<Record<S5Id, string>>;
export type S6Picks = Partial<Record<S6Id, string>>;
export type S8Picks = Partial<Record<S8Id, string>>;
export type S2State = {
  picks: S2Picks;
  tokens: string;
  pal?: "1" | "2" | "3";
  s3: S3Picks;
  s3Tokens: string;
  s4: S4Picks;
  s4Tokens: string;
  s5: S5Picks;
  s5Tokens: string;
  s6: S6Picks;
  s6Tokens: string;
  s8: S8Picks;
  s8Tokens: string;
};

/** Sprint 5: the held hero take exists only once its recording job (S5-BUILD-SPEC Part B) has run and versioned it, so
 *  ?s5=hero-b falls back to today's take until then. */
export const HERO_HELD_READY = Object.prototype.hasOwnProperty.call(MOTION_VERSIONS, "live-hero-held.mp4");
/** Sprint 6: the held Counts take, same rule. ?s6=side-b falls back to today's take until its recording job has run. */
export const SIDE_HELD_READY = Object.prototype.hasOwnProperty.call(MOTION_VERSIONS, "live-side-held.mp4");

const PALS = ["1", "2", "3"] as const;
const subscribe = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};
const readSearch = () => (process.env.NEXT_PUBLIC_VERCEL_ENV === "production" ? "" : window.location.search);
const serverSearch = () => "";

function parseList(raw: string | null, opts: Record<string, readonly string[]>) {
  const picks: Record<string, string> = {};
  for (const tok of (raw ?? "").split(",")) {
    const m = tok.trim().match(/^([a-z0-9]+)-([abc])$/);
    if (!m || !Object.prototype.hasOwnProperty.call(opts, m[1])) continue;
    if (opts[m[1]].includes(m[2])) picks[m[1]] = m[2];
  }
  return { picks, tokens: Object.entries(picks).map(([k, v]) => `${k}-${v}`).join(" ") };
}

export function parseS2(search: string): S2State {
  const q = new URLSearchParams(search);
  const s2 = parseList(q.get("s2"), S2_OPTIONS);
  const s3 = parseList(q.get("s3"), S3_OPTIONS);
  const s4 = parseList(q.get("s4"), S4_OPTIONS);
  const s5 = parseList(q.get("s5"), S5_OPTIONS);
  const s6 = parseList(q.get("s6"), S6_OPTIONS);
  const s8 = parseList(q.get("s8"), S8_OPTIONS);
  const raw = q.get("s2pal");
  const pal = PALS.find((p) => p === raw);
  return {
    picks: s2.picks as S2Picks,
    tokens: s2.tokens,
    pal,
    s3: s3.picks as S3Picks,
    s3Tokens: s3.tokens,
    s4: s4.picks as S4Picks,
    s4Tokens: s4.tokens,
    s5: s5.picks as S5Picks,
    s5Tokens: s5.tokens,
    s6: s6.picks as S6Picks,
    s6Tokens: s6.tokens,
    s8: s8.picks as S8Picks,
    s8Tokens: s8.tokens,
  };
}

export function useS2(): S2State {
  return parseS2(useSyncExternalStore(subscribe, readSearch, serverSearch));
}
