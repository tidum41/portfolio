import { useSyncExternalStore } from "react";

/** Round 1214 part 1: accordion C is the default depth entry, for every data type.
 *  ?acc=a (the r1213 approved look) and ?acc=b (persistent chevron, open tray, live "+N more") still work in dev and preview, for comparison.
 *  Production always returns c. Missing or unknown = c. */
export type AccOption = "a" | "b" | "c";

/** `env` is NEXT_PUBLIC_VERCEL_ENV; in production the query is ignored. */
export function parseAcc(search: string, env: string | undefined): AccOption {
  if (env === "production") return "c";
  const v = new URLSearchParams(search).get("acc");
  return v === "a" || v === "b" ? v : "c";
}

const subscribe = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};
const read = (): AccOption => parseAcc(window.location.search, process.env.NEXT_PUBLIC_VERCEL_ENV);

/** The page's accordion option; "c" on the server and before hydration. */
export function useAcc(): AccOption {
  return useSyncExternalStore(subscribe, read, () => "c");
}
