/** Pure client-safe Sanity CDN responsive URL helpers for /archive tiles. */

export function sanitySizedUrl(src: string, width: number, quality = 80): string {
  try {
    const u = new URL(src);
    if (!u.hostname.includes("sanity.io")) return src;
    u.searchParams.set("w", String(width));
    u.searchParams.set("q", String(quality));
    u.searchParams.set("auto", "format");
    return u.toString();
  } catch {
    return src;
  }
}

export function archiveImgSrcSet(
  src: string,
  colSpan = 1,
  zoomed = false,
): string | undefined {
  if (!src.includes("cdn.sanity.io")) return undefined;
  const widths = colSpan > 1 || zoomed ? [400, 640, 900, 1280, 1600] : [400, 640, 900, 1280];
  return widths.map((w) => `${sanitySizedUrl(src, w, zoomed ? 85 : 80)} ${w}w`).join(", ");
}

export function archiveImgSizes(colSpan = 1, zoomed = false): string {
  if (zoomed) return "(max-width: 767px) 95vw, 75vw";
  if (colSpan > 1) return "(max-width: 767px) 92vw, 48vw";
  return "(max-width: 767px) 46vw, 24vw";
}
