"use client";

import { flushSync } from "react-dom";

export const LIGHTBOX_HERO_VT_NAME = "cs-lightbox-hero";
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

export type RectSize = {
  width: number;
  height: number;
  left: number;
  top: number;
};

export type LightboxTransitionOptions = {
  direction: "open" | "close";
};

let inFlight = false;

/**
 * Compute the centred box of an image fitted inside (containerW, containerH)
 * while preserving natural aspect ratio. Use `maxScale = 1` for `scale-down`
 * (never upscale) or `Infinity` for `contain`.
 */
export function fitContainedRect(
  containerW: number,
  containerH: number,
  naturalW: number,
  naturalH: number,
  maxScale = Infinity,
): RectSize | null {
  if (containerW <= 0 || containerH <= 0 || naturalW <= 0 || naturalH <= 0) return null;
  const scale = Math.min(containerW / naturalW, containerH / naturalH, maxScale);
  const width = naturalW * scale;
  const height = naturalH * scale;
  return {
    width,
    height,
    left: (containerW - width) / 2,
    top: (containerH - height) / 2,
  };
}

/**
 * For `fill` figures using `object-fit: contain`, temporarily size the inner
 * wrapper to the exact visible image rect so the View Transition morph does
 * not stretch or include letterbox strips. Returns a cleanup restoring CSS
 * defaults once capture / animation is done.
 */
function tightenFillSource(el: HTMLElement): (() => void) | undefined {
  if (!el.classList.contains("cs-figure-fill-inner")) return undefined;
  const container = el.parentElement;
  const img = el.querySelector("img");
  if (!container || !img || !img.naturalWidth || !img.naturalHeight) return undefined;

  const rect = fitContainedRect(
    container.clientWidth,
    container.clientHeight,
    img.naturalWidth,
    img.naturalHeight,
  );
  if (!rect) return undefined;

  el.style.inset = "auto";
  el.style.left = `${rect.left}px`;
  el.style.top = `${rect.top}px`;
  el.style.width = `${rect.width}px`;
  el.style.height = `${rect.height}px`;

  return () => {
    el.style.inset = "";
    el.style.left = "";
    el.style.top = "";
    el.style.width = "";
    el.style.height = "";
  };
}

/**
 * Whether `runLightboxTransition` will morph via the View Transition API for
 * `sourceEl` right now (as opposed to falling back to a direct `update()`).
 */
export function canMorphLightbox(sourceEl: HTMLElement | null): boolean {
  return Boolean(
    !inFlight &&
      sourceEl &&
      sourceEl.isConnected &&
      typeof document !== "undefined" &&
      typeof document.startViewTransition === "function" &&
      !(typeof window !== "undefined" && window.matchMedia(REDUCED_MOTION).matches),
  );
}

/**
 * Run a lightbox open or close inside `document.startViewTransition` so the
 * visible image box morphs smoothly between the in-page figure and the
 * lightbox stage. Falls back to calling `update()` directly when View
 * Transitions are unsupported, reduced motion is requested, no source element
 * is available, another transition is already running, or an error occurs.
 */
export function runLightboxTransition(
  sourceEl: HTMLElement | null,
  update: () => void,
  opts: LightboxTransitionOptions,
): void {
  if (!sourceEl || !canMorphLightbox(sourceEl)) {
    update();
    return;
  }

  const root = document.documentElement;
  let restoreSource: (() => void) | undefined;
  let updated = false;

  const releaseSourceRect = () => {
    if (!restoreSource) return;
    const fn = restoreSource;
    restoreSource = undefined;
    try {
      fn();
    } catch {
      /* ignore cleanup errors */
    }
  };

  const cleanup = () => {
    inFlight = false;
    sourceEl.style.viewTransitionName = "";
    releaseSourceRect();
    delete root.dataset.lightboxVt;
  };

  inFlight = true;
  root.dataset.lightboxVt = opts.direction;

  try {
    if (opts.direction === "open") {
      restoreSource = tightenFillSource(sourceEl);
      sourceEl.style.viewTransitionName = LIGHTBOX_HERO_VT_NAME;
    }

    const transition = document.startViewTransition(() => {
      if (opts.direction === "open") {
        // Clear before mounting the lightbox so `cs-lightbox-hero` stays unique.
        sourceEl.style.viewTransitionName = "";
        releaseSourceRect();
      }

      updated = true;
      flushSync(update);

      if (opts.direction === "close" && sourceEl.isConnected) {
        // Lightbox has unmounted and `unlockScroll()` has restored body layout
        // and scroll position; measure and name the in-page target now.
        try {
          restoreSource = tightenFillSource(sourceEl);
        } catch {
          /* ignore measure errors; fall back to current box */
        }
        sourceEl.style.viewTransitionName = LIGHTBOX_HERO_VT_NAME;
      }
    });

    void transition.ready.catch(() => {});
    void transition.finished.catch(() => {}).finally(cleanup);
  } catch {
    cleanup();
    if (!updated) {
      update();
    }
  }
}
