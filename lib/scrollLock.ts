// Shared body scroll lock for full-screen overlays (lightbox now; popups may adopt it).
// `overflow: hidden` on <body> does not stop iOS Safari from scrolling the page behind an
// overlay, and closing then drops the reader somewhere else. Pinning the body with
// `position: fixed; top: -scrollY` freezes the page in place on every engine; unlocking
// restores the exact offset. Ref-counted so stacked overlays do not unlock each other.

type Saved = {
  fixedLock: boolean;
  y: number;
  position: string;
  top: string;
  left: string;
  right: string;
  width: string;
  htmlOverflowY: string;
  htmlScrollbarGutter: string;
  bodyPaddingRight: string;
};

let count = 0;
let saved: Saved | null = null;

function needsFixedBodyLock(): boolean {
  // iOS Safari / coarse-pointer touch engines still scroll the document behind
  // an overlay under `overflow: hidden` alone, so keep `position: fixed` there.
  // Desktop fine-pointer browsers lock cleanly via `overflow: hidden` without
  // ripping <body> out of flow and re-laying out the entire page on open/close.
  if (typeof window === "undefined") return false;
  return window.matchMedia("(pointer: coarse)").matches;
}

export function lockScroll(): void {
  if (typeof document === "undefined") return;
  count += 1;
  if (count > 1) return;
  const body = document.body;
  const html = document.documentElement;
  const fixedLock = needsFixedBodyLock();
  const y = fixedLock ? window.scrollY : 0;
  const scrollbarW = Math.max(0, window.innerWidth - html.clientWidth);
  saved = {
    fixedLock,
    y,
    position: body.style.position,
    top: body.style.top,
    left: body.style.left,
    right: body.style.right,
    width: body.style.width,
    htmlOverflowY: html.style.overflowY,
    htmlScrollbarGutter: html.style.scrollbarGutter,
    bodyPaddingRight: body.style.paddingRight,
  };
  if (fixedLock) {
    body.style.position = "fixed";
    body.style.top = `-${y}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    html.style.overflowY = "hidden";
    if (scrollbarW > 0) html.style.scrollbarGutter = "auto";
  } else {
    html.style.overflowY = "hidden";
    // `scrollbar-gutter: stable` on <html> already keeps the gutter; padding too would double it.
    const gutterStable = getComputedStyle(html).scrollbarGutter.includes("stable");
    if (scrollbarW > 0 && !gutterStable) {
      body.style.paddingRight = `${scrollbarW}px`;
    }
  }
}

export function unlockScroll(): void {
  if (typeof document === "undefined" || count === 0) return;
  count -= 1;
  if (count > 0 || !saved) return;
  const body = document.body;
  const s = saved;
  saved = null;
  if (s.fixedLock) {
    body.style.position = s.position;
    body.style.top = s.top;
    body.style.left = s.left;
    body.style.right = s.right;
    body.style.width = s.width;
    document.documentElement.style.overflowY = s.htmlOverflowY;
    if (document.documentElement.style.scrollbarGutter !== s.htmlScrollbarGutter) {
      document.documentElement.style.scrollbarGutter = s.htmlScrollbarGutter;
    }
    // `html { scroll-behavior: smooth }` would animate this restore; it must be instant.
    window.scrollTo({ top: s.y, left: 0, behavior: "instant" });
  } else {
    document.documentElement.style.overflowY = s.htmlOverflowY;
    if (body.style.paddingRight !== s.bodyPaddingRight) {
      body.style.paddingRight = s.bodyPaddingRight;
    }
  }
}
