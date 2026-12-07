// Shared lightbox image intent-preloading & async decode cache.
// Preloading + decoding on pointerenter/pointerdown/focus keeps the full-resolution
// bitmap ready off the click task so opening the lightbox paints immediately with
// zero main-thread decode jank and zero preview->full re-render flicker.

const inflight = new Map<string, Promise<void>>();
const decoded = new Set<string>();

/**
 * Sanity upscales to the requested width unless told otherwise; `fit=max` keeps
 * the delivered file at or below the asset's own pixels.
 */
export function withoutUpscale(src: string): string {
  if (!src.startsWith("https://cdn.sanity.io/")) return src;
  const url = new URL(src);
  url.searchParams.set("fit", "max");
  return url.toString();
}

export function isLightboxImageDecoded(src: string): boolean {
  return decoded.has(withoutUpscale(src));
}

export function markLightboxImageDecoded(src: string): void {
  decoded.add(withoutUpscale(src));
}

export function preloadLightboxImage(src: string): void {
  if (typeof window === "undefined" || !src) return;
  const url = withoutUpscale(src);
  if (decoded.has(url) || inflight.has(url)) return;

  const img = new window.Image();
  img.decoding = "async";
  const p = new Promise<void>((resolve) => {
    const finish = () => {
      if (typeof img.decode === "function") {
        img.decode().then(
          () => {
            decoded.add(url);
            resolve();
          },
          () => {
            if (img.naturalWidth > 0) decoded.add(url);
            resolve();
          },
        );
      } else {
        if (img.naturalWidth > 0) decoded.add(url);
        resolve();
      }
    };
    img.onload = finish;
    img.onerror = () => resolve();
    img.src = url;
    if (img.complete && img.naturalWidth > 0) {
      finish();
    }
  }).finally(() => {
    inflight.delete(url);
  });

  inflight.set(url, p);
}
