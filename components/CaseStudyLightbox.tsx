"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { fitContainedRect, runLightboxTransition } from "@/lib/lightboxTransition";
import { lockScroll, unlockScroll } from "@/lib/scrollLock";
import { usePinchZoom } from "@/lib/usePinchZoom";

const FINE_POINTER = "(hover: hover) and (pointer: fine)";

// Keep Close glued to the visual viewport so a native (or in-page) pinch
// cannot change its on-screen size or corner. In-lightbox zoom only
// transforms `.cs-lightbox-pan`; this covers visualViewport.scale as well.
function pinToVisualViewport(el: HTMLElement) {
  const vv = window.visualViewport;
  const sync = () => {
    const view = window.visualViewport;
    if (!view || (view.scale === 1 && view.offsetLeft === 0 && view.offsetTop === 0)) {
      el.style.transform = "";
      return;
    }
    // The button is laid out against the layout viewport; move its top-right corner to
    // the visual viewport's, keeping the same on-screen gap, then counter-scale it.
    const k = 1 / view.scale;
    const layoutWidth = el.offsetParent?.clientWidth ?? window.innerWidth;
    const gapRight = layoutWidth - el.offsetLeft - el.offsetWidth;
    const x = view.offsetLeft + view.width - layoutWidth + gapRight * (1 - k);
    const y = view.offsetTop - el.offsetTop * (1 - k);
    el.style.transformOrigin = "top right";
    el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${k})`;
  };
  sync();
  vv?.addEventListener("resize", sync);
  vv?.addEventListener("scroll", sync);
  window.addEventListener("resize", sync);
  return () => {
    vv?.removeEventListener("resize", sync);
    vv?.removeEventListener("scroll", sync);
    window.removeEventListener("resize", sync);
    el.style.transform = "";
  };
}

function isPanZoomed(pan: HTMLElement | null): boolean {
  if (!pan) return false;
  if (pan.dataset.zoomed === "true") return true;
  const t = getComputedStyle(pan).transform;
  if (!t || t === "none" || typeof DOMMatrixReadOnly !== "function") return false;
  const m = new DOMMatrixReadOnly(t);
  return Math.abs(m.a - 1) > 0.01 || Math.abs(m.d - 1) > 0.01 || Math.abs(m.e) > 1 || Math.abs(m.f) > 1;
}

type Props = {
  src: string;
  alt: string;
  open: boolean;
  onClose: () => void;
  /** The in-page (already loaded) image URL: shown at once while the large version loads. */
  previewSrc?: string;
  /** Natural pixel dimensions of the in-page preview so the hero wrapper fits before the large image loads. */
  previewSize?: { width: number; height: number };
  /** Element that opened the lightbox; focus returns here on close. */
  returnFocusRef?: RefObject<HTMLElement | null>;
  /** In-page visible-image wrapper to morph back to on close. */
  sourceRef?: RefObject<HTMLElement | null>;
  /** True when this open uses a View Transition morph; suppresses the fallback enter fade until unmount. */
  morph?: boolean;
};

const FOCUSABLE = 'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

// Sanity upscales to the requested width unless told otherwise; `fit=max` keeps
// the delivered file at or below the asset's own pixels.
function withoutUpscale(src: string): string {
  if (!src.startsWith("https://cdn.sanity.io/")) return src;
  const url = new URL(src);
  url.searchParams.set("fit", "max");
  return url.toString();
}

const preloadedLightboxUrls = new Set<string>();

/** Warm and decode the full-size lightbox image before click so open avoids a mid-flight swap. */
export function preloadLightboxImage(src: string): void {
  if (typeof window === "undefined" || !src) return;
  const url = withoutUpscale(src);
  if (preloadedLightboxUrls.has(url)) return;
  preloadedLightboxUrls.add(url);
  const img = new window.Image();
  img.src = url;
  if (typeof img.decode === "function") {
    void img.decode().catch(() => {});
  }
}

// Full-screen image viewer: portal to <body> (escapes transformed ancestors that would
// break `position: fixed`), page frozen behind it, pinch / double-tap zoom, Close in its
// own corner outside the image area. Layout + tokens: .cs-lightbox* in app/globals.css.
export default function CaseStudyLightbox({ open, ...rest }: Props) {
  // The dialog is its own component so its effects (scroll lock, focus, zoom gestures)
  // run on mount, when every ref is attached, and clean up on close.
  if (!open || typeof document === "undefined") return null;
  return createPortal(<LightboxDialog {...rest} />, document.body);
}

function LightboxDialog({ src, alt, onClose, returnFocusRef, sourceRef, previewSrc, previewSize, morph }: Omit<Props, "open">) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const panRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const onCloseRef = useRef(onClose);
  const sourceRefLatest = useRef(sourceRef);
  useEffect(() => {
    onCloseRef.current = onClose;
    sourceRefLatest.current = sourceRef;
  });
  const opener = useRef<HTMLElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  // If the full image is already cached/decoded (e.g. from hover/focus preload),
  // promote synchronously on mount inside `flushSync` before the VT captures the new state.
  useLayoutEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0) {
      setLoaded(true);
    }
  }, []);

  const requestClose = useCallback(() => {
    const sourceEl = isPanZoomed(panRef.current) ? null : (sourceRefLatest.current?.current ?? null);
    runLightboxTransition(sourceEl, () => onCloseRef.current(), { direction: "close" });
  }, []);

  // Layout effect so `lockScroll` runs before the open VT snapshot measures the stage,
  // and `unlockScroll` restores body layout + scrollY synchronously inside `flushSync`
  // before the close VT snapshot measures the in-page target.
  useLayoutEffect(() => {
    opener.current = returnFocusRef?.current ?? (document.activeElement as HTMLElement | null);
    lockScroll();
    // Fine pointer: focus Close (keyboard / hover). Coarse: focus the dialog
    // so iOS Safari does not paint :focus-visible chrome on the X at open.
    if (window.matchMedia(FINE_POINTER).matches) {
      closeRef.current?.focus({ preventScroll: true });
    } else {
      dialogRef.current?.focus({ preventScroll: true });
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        requestClose();
      }
    };
    // Keep focus inside the dialog even if something outside grabs it.
    const onFocusIn = (e: FocusEvent) => {
      const d = dialogRef.current;
      if (d && e.target instanceof Node && !d.contains(e.target)) {
        if (window.matchMedia(FINE_POINTER).matches) closeRef.current?.focus({ preventScroll: true });
        else d.focus({ preventScroll: true });
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocusIn);
      unlockScroll();
      opener.current?.focus({ preventScroll: true });
    };
  }, [requestClose, returnFocusRef]);

  const previewW = previewSize?.width ?? 0;
  const previewH = previewSize?.height ?? 0;

  // Size `.cs-lightbox-hero` to the exact visible image rect inside the stage so the
  // View Transition morph matches the image's aspect ratio without stretching or cropping.
  useLayoutEffect(() => {
    const pan = panRef.current;
    const hero = heroRef.current;
    if (!pan || !hero) return;

    const sync = () => {
      const w = pan.offsetWidth;
      const h = pan.offsetHeight;
      const main = imgRef.current;
      const previewEl = pan.querySelector<HTMLImageElement>("img.cs-lightbox-img--preview");
      const mainW = main?.naturalWidth || 0;
      const mainH = main?.naturalHeight || 0;
      const pW = previewW || previewEl?.naturalWidth || 0;
      const pH = previewH || previewEl?.naturalHeight || 0;

      const rect =
        mainW && mainH
          ? fitContainedRect(w, h, mainW, mainH, 1)
          : pW && pH
            ? fitContainedRect(w, h, pW, pH)
            : null;

      if (rect) {
        hero.style.width = `${rect.width}px`;
        hero.style.height = `${rect.height}px`;
      } else {
        hero.style.width = "";
        hero.style.height = "";
      }
    };

    sync();
    window.addEventListener("resize", sync);
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(sync) : null;
    ro?.observe(pan);
    return () => {
      window.removeEventListener("resize", sync);
      ro?.disconnect();
    };
  }, [loaded, previewW, previewH]);

  usePinchZoom({ stageRef, panRef, imgRef, onTapOutside: requestClose });

  useEffect(() => {
    const el = closeRef.current;
    if (!el) return;
    return pinToVisualViewport(el);
  }, []);

  const onDialogKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab") return;
    const items = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || !dialogRef.current?.contains(active))) {
      e.preventDefault();
      last.focus({ preventScroll: true });
    } else if (!e.shiftKey && (active === last || !dialogRef.current?.contains(active))) {
      e.preventDefault();
      first.focus({ preventScroll: true });
    }
  };

  return (
    <div
      ref={dialogRef}
      className="cs-lightbox"
      data-morph={morph ? "true" : undefined}
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      tabIndex={-1}
      onKeyDown={onDialogKeyDown}
    >
      <div ref={stageRef} className="cs-lightbox-stage">
        <div ref={panRef} className="cs-lightbox-pan">
          <div ref={heroRef} className="cs-lightbox-hero">
            {previewSrc && !loaded ? (
              // eslint-disable-next-line @next/next/no-img-element -- plain <img>: the exact URL the page already has cached
              <img
                src={previewSrc}
                alt=""
                aria-hidden
                decoding="sync"
                className="cs-lightbox-img cs-lightbox-img--preview"
                draggable={false}
              />
            ) : null}
            <Image
              ref={imgRef}
              data-loaded={loaded ? "true" : "false"}
              onLoad={() => setLoaded(true)}
              src={withoutUpscale(src)}
              alt={alt}
              fill
              // No srcset: width descriptors rescale `naturalWidth`, and `scale-down`
              // (never upscale) plus the zoom hit test need the file's real pixels.
              unoptimized
              draggable={false}
              className="cs-lightbox-img"
            />
          </div>
        </div>
      </div>
      <button
        ref={closeRef}
        type="button"
        className="cs-lightbox-close"
        // Inline: Lightning CSS drops `-webkit-appearance` from the stylesheet.
        style={{ WebkitAppearance: "none", appearance: "none" }}
        onClick={requestClose}
        aria-label="Close enlarged image"
      >
        <svg viewBox="0 0 16 16" width={14} height={14} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
          <line x1="2" y1="2" x2="14" y2="14" />
          <line x1="14" y1="2" x2="2" y2="14" />
        </svg>
      </button>
    </div>
  );
}
