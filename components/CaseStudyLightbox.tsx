"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { lockScroll, unlockScroll } from "@/lib/scrollLock";
import { usePinchZoom } from "@/lib/usePinchZoom";
import { isLightboxImageDecoded, markLightboxImageDecoded, withoutUpscale } from "@/lib/lightboxPreload";

const FINE_POINTER = "(hover: hover) and (pointer: fine)";

// Keep Close glued to the visual viewport so a native (or in-page) pinch
// cannot change its on-screen size or corner. In-lightbox zoom only
// transforms `.cs-lightbox-pan`; this covers visualViewport.scale as well.
function pinToVisualViewport(el: HTMLElement) {
  const vv = window.visualViewport;
  const sync = () => {
    const view = window.visualViewport;
    if (!view || (view.scale === 1 && view.offsetLeft === 0 && view.offsetTop === 0)) {
      if (el.style.transform) el.style.transform = "";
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
    if (el.style.transform) el.style.transform = "";
  };
}

type Props = {
  src: string;
  alt: string;
  open: boolean;
  onClose: () => void;
  /** The in-page (already loaded) image URL: shown at once while the large version loads. */
  previewSrc?: string;
  /** Element that opened the lightbox; focus returns here on close. */
  returnFocusRef?: RefObject<HTMLElement | null>;
  /** Optional caption, pinned bottom-center over the backdrop. */
  caption?: string;
};

const FOCUSABLE = 'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

// Full-screen image viewer: portal to <body> (escapes transformed ancestors that would
// break `position: fixed`), page frozen behind it, pinch / double-tap zoom, Close in its
// own corner outside the image area. Layout + tokens: .cs-lightbox* in app/globals.css.
export default function CaseStudyLightbox({ open, ...rest }: Props) {
  // The dialog is its own component so its effects (scroll lock, focus, zoom gestures)
  // run on mount, when every ref is attached, and clean up on close.
  if (!open || typeof document === "undefined") return null;
  return createPortal(<LightboxDialog {...rest} />, document.body);
}

function LightboxDialog({ src, alt, onClose, returnFocusRef, previewSrc, caption }: Omit<Props, "open">) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const panRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  const opener = useRef<HTMLElement | null>(null);
  const fullSrc = withoutUpscale(src);
  const [loaded, setLoaded] = useState(() => isLightboxImageDecoded(src));

  const requestClose = useCallback(() => onCloseRef.current(), []);

  useEffect(() => {
    opener.current = returnFocusRef?.current ?? (document.activeElement as HTMLElement | null);
    // Focus before lockScroll() so focus() never forces a synchronous layout flush
    // on a freshly mutated <body>/<html> scroll-lock style.
    // Fine pointer: focus Close (keyboard / hover). Coarse: focus the dialog
    // so iOS Safari does not paint :focus-visible chrome on the X at open.
    if (window.matchMedia(FINE_POINTER).matches) {
      closeRef.current?.focus({ preventScroll: true });
    } else {
      dialogRef.current?.focus({ preventScroll: true });
    }
    lockScroll();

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
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      aria-describedby={caption ? "cs-lightbox-caption" : undefined}
      tabIndex={-1}
      onKeyDown={onDialogKeyDown}
    >
      <div className="cs-lightbox-backdrop" aria-hidden="true" />
      <div ref={stageRef} className="cs-lightbox-stage">
        <div ref={panRef} className="cs-lightbox-pan">
          {previewSrc && !loaded ? (
            // eslint-disable-next-line @next/next/no-img-element -- plain <img>: the exact URL the page already has cached
            <img src={previewSrc} alt="" aria-hidden className="cs-lightbox-img cs-lightbox-img--preview" draggable={false} />
          ) : null}
          <Image
            ref={imgRef}
            data-loaded={loaded ? "true" : "false"}
            onLoad={() => {
              markLightboxImageDecoded(src);
              setLoaded(true);
            }}
            src={fullSrc}
            alt={alt}
            fill
            // No srcset: width descriptors rescale `naturalWidth`, and `scale-down`
            // (never upscale) plus the zoom hit test need the file's real pixels.
            unoptimized
            decoding="async"
            draggable={false}
            className="cs-lightbox-img"
          />
        </div>
      </div>
      {caption ? (
        <p id="cs-lightbox-caption" className="cs-lightbox-caption">
          {caption}
        </p>
      ) : null}
      <button
        ref={closeRef}
        type="button"
        className="cs-lightbox-close"
        data-ui-sound="cancel"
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
