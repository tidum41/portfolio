/**
 * Hints from the Network Information API. Safari doesn't implement it;
 * a missing API is treated as a normal connection so those browsers still
 * warm the next page. saveData, 2g, and 3g opt out.
 */

type NetInfo = {
  saveData?: boolean;
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
};

function connection(): NetInfo | null {
  if (typeof navigator === "undefined") return null;
  const nav = navigator as Navigator & { connection?: NetInfo };
  return nav.connection ?? null;
}

/** Low downlink plus a round trip at or above this reads as a slow connection. */
const SLOW_RTT_WITH_LOW_DOWNLINK_MS = 150;

/** Slow, metered, or offline. Unknown API → false. */
export function constrainedNetwork(): boolean {
  if (typeof navigator === "undefined") return false;
  if (navigator.onLine === false) return true;
  const info = connection();
  if (!info) return false;
  if (info.saveData) return true;
  const kind = info.effectiveType;
  if (kind === "slow-2g" || kind === "2g" || kind === "3g") return true;
  if (typeof info.rtt === "number" && info.rtt >= 250) return true;
  // Chrome's downlink estimate is coarse (rounded, capped at 10 Mbps) and can
  // read under 2 on a healthy connection, so a low downlink only counts as
  // slow when the round trip is also elevated.
  if (
    typeof info.downlink === "number" &&
    info.downlink > 0 &&
    info.downlink < 2 &&
    typeof info.rtt === "number" &&
    info.rtt >= SLOW_RTT_WITH_LOW_DOWNLINK_MS
  ) {
    return true;
  }
  return false;
}

/** Background work (About album art, archive) after the intro. */
export function allowIdlePrefetch(): boolean {
  return !constrainedNetwork();
}

/**
 * How early an off-screen video may start loading.
 * A fast flick still reaches the next row on a normal connection.
 * On a tight connection the file waits until it is close.
 */
export function warmRootMargin(): string {
  return constrainedNetwork() ? "160px 0px" : "70% 0px";
}
