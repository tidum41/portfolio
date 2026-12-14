import { useSyncExternalStore } from "react";

/** Round 1213 part 4: ?acc=a|b|c picks the depth-entry accordion option (dev and preview only, off in production).
 *  a (default, approved), b (persistent chevron, open tray, live "+N more"), c (b with a paged quote tray). Missing or unknown = a.
 *  Delete the losing options and their rules once Mudit picks. */
export type AccOption = "a" | "b" | "c";

/** `env` is NEXT_PUBLIC_VERCEL_ENV; in production the query is ignored. */
export function parseAcc(search: string, env: string | undefined): AccOption {
  if (env === "production") return "a";
  const v = new URLSearchParams(search).get("acc");
  return v === "b" || v === "c" ? v : "a";
}

const subscribe = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};
const read = (): AccOption => parseAcc(window.location.search, process.env.NEXT_PUBLIC_VERCEL_ENV);

/** The page's accordion option; "a" on the server and before hydration. */
export function useAcc(): AccOption {
  return useSyncExternalStore(subscribe, read, () => "a");
}
