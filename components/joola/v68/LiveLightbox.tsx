"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { lockScroll, unlockScroll } from "@/lib/scrollLock";
import { usePinchZoom } from "@/lib/usePinchZoom";

/*
 * The site lightbox (components/CaseStudyLightbox.tsx) for a live JOOLA figure instead of one image:
 * same scrim, stage, bare X, scroll lock, focus trap and pinch zoom. Only the content differs.
 * Keep the dialog behaviour in step with that file.
 */

const FINE_POINTER = "(hover: hover) and (pointer: fine)";
const FOCUSABLE = 'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/* Same as CaseStudyLightbox: Close stays the same size in the visual viewport's corner under a native pinch. */
function pinToVisualViewport(el: HTMLElement) {
  const vv = window.visualViewport;
  const sync = () => {
    const view = window.visualViewport;
    if (!view || (view.scale === 1 && view.offsetLeft === 0 && view.offsetTop === 0)) {
      if (el.style.transform) el.style.transform = "";
      return;
    }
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
  /** Accessible name of the dialog. */
  label: string;
  /** Width / height of the visual, so it fits the stage with no scroll. */
  aspectRatio: number;
  onClose: () => void;
  /** Element that opened the lightbox; focus returns here on close. */
  returnFocusRef: RefObject<HTMLElement | null>;
  /** Opened by pointer: return focus without painting a ring on the opener (t468u #0). */
  quietReturn: boolean;
  children: ReactNode;
};

/** Mounted only while open. */
export default function LiveLightbox({ label, aspectRatio, onClose, returnFocusRef, quietReturn, children }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const panRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  const requestClose = useCallback(() => onCloseRef.current(), []);

  /* usePinchZoom sizes its pan clamp and tap-outside test from an image's natural size.
     A live visual is already fitted to the stage, so its layout box is that size. */
  const [sizeRef] = useState(() => ({
    current: {
      get naturalWidth() {
        return mediaRef.current?.offsetWidth ?? 0;
      },
      get naturalHeight() {
        return mediaRef.current?.offsetHeight ?? 0;
      },
    } as HTMLImageElement,
  }));

  useEffect(() => {
    const opener = returnFocusRef.current;
    // Focus before lockScroll() so focus() never forces a synchronous layout flush
    // on a freshly mutated <body>/<html> scroll-lock style.
    if (window.matchMedia(FINE_POINTER).matches) closeRef.current?.focus({ preventScroll: true });
    else dialogRef.current?.focus({ preventScroll: true });
    lockScroll();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        requestClose();
      }
    };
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
      if (opener && quietReturn) {
        opener.setAttribute("data-quiet-focus", "");
        opener.addEventListener("blur", () => opener.removeAttribute("data-quiet-focus"), { once: true });
      }
      opener?.focus({ preventScroll: true });
    };
  }, [requestClose, returnFocusRef, quietReturn]);

  usePinchZoom({ stageRef, panRef, imgRef: sizeRef, onTapOutside: requestClose });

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

  return createPortal(
    <div ref={dialogRef} className="cs-lightbox" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} onKeyDown={onDialogKeyDown}>
      <div className="cs-lightbox-backdrop" aria-hidden="true" />
      <div ref={stageRef} className="cs-lightbox-stage">
        <div ref={panRef} className="cs-lightbox-pan jf-live">
          <div ref={mediaRef} className="jf-live__media" style={{ "--jf-live-ar": aspectRatio } as CSSProperties}>
            {children}
          </div>
        </div>
      </div>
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
    </div>,
    document.body,
  );
}
