"use client";
/* Rebuild2 round 1 (dialogue-claude/rebuild2/BUILD-SPEC-1.md): design options switched by ?r2=<id>-<a|b>, comma separated
   (?r2=D1-a,S6-b). No param, or production, renders today's page. Each option leaves once Mudit picks. */
import { useSyncExternalStore } from "react";

export const R2_IDS = ["D1", "D2", "D3", "D4", "S1", "S6"] as const;
export type R2Id = (typeof R2_IDS)[number];
export type R2Pick = "a" | "b";
const TOKEN = new RegExp(`^(${R2_IDS.join("|")})-(a|b)$`);

const subscribe = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};
const readRaw = () =>
  process.env.NEXT_PUBLIC_VERCEL_ENV === "production" ? "" : new URLSearchParams(window.location.search).get("r2") ?? "";
const serverRaw = () => "";

/** Valid tokens only, in URL order, e.g. ["D1-a", "S6-b"]. */
export function parseR2(raw: string): string[] {
  return raw.split(",").map((s) => s.trim()).filter((s) => TOKEN.test(s));
}
function useR2Raw() {
  return useSyncExternalStore(subscribe, readRaw, serverRaw);
}
/** For the page root: data-r2="D2-a S6-b", which the [data-r2~="..."] rules in dialogue-product.css read. */
export function useR2Attr(): string | undefined {
  const t = parseR2(useR2Raw());
  return t.length ? t.join(" ") : undefined;
}
export function useR2(id: R2Id): R2Pick | undefined {
  const hit = parseR2(useR2Raw()).find((t) => t.startsWith(`${id}-`));
  return hit ? (hit.slice(id.length + 1) as R2Pick) : undefined;
}
