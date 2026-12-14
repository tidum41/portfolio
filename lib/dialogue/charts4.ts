import { useSyncExternalStore } from "react";

/** Round 1213 part 5: ?charts=4 adds chart 4 (preference rows) to the #ask demo: a fifth prompt chip and its keyword route.
 *  Dev and preview only, off in production. Without it the demo keeps its four chips and no preference route. */
export function parseCharts4(search: string, env: string | undefined): boolean {
  if (env === "production") return false;
  return new URLSearchParams(search).get("charts") === "4";
}

const subscribe = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};
const read = () => parseCharts4(window.location.search, process.env.NEXT_PUBLIC_VERCEL_ENV);

/** True when ?charts=4 is on; false on the server and before hydration. */
export function useCharts4(): boolean {
  return useSyncExternalStore(subscribe, read, () => false);
}
