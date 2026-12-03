"use client";

import { useEffect } from "react";
import { afterIntroIdle } from "@/lib/introReady";
import {
  playUiSound,
  resolveUiSoundFromEventTarget,
  unlockUiSounds,
  warmUiSounds,
} from "@/lib/uiSound";

const HOVER_THROTTLE_MS = 80;

function canFineHover() {
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

/**
 * Closest card or primary-nav word for hover ticks. Back, theme, volume,
 * footer, and everything else stay silent on hover.
 */
function findHoverSoundHost(target: EventTarget | null): Element | null {
  if (!(target instanceof Element)) return null;
  if (target.closest("[data-ui-sound='off'], [data-sound='off'], .cs-back")) {
    return null;
  }
  const card = target.closest(".portfolio-grid-card, [data-grid-card]");
  if (card) return card;
  return target.closest("[data-nav-word]");
}

/**
 * PS3 XMB ticks: cursor on card/nav hover (desktop only), confirm on any
 * click or tap (including empty space), cancel on Back and close. Unlock
 * on the first pointerdown. No sounds on page load. No hover ticks on touch.
 */
export default function UiSoundRoot() {
  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const cancelIdle = afterIntroIdle(() => warmUiSounds({ allowContext: false }), 6000);

    let lastPlayAt = 0;
    let lastHost: Element | null = null;
    // After a pointerdown play, skip the synthetic click for the same gesture
    // so we don't double-fire confirm/cancel.
    let suppressClickUntil = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;

      if (!reducedMotion) unlockUiSounds();
      warmUiSounds({ allowContext: true });

      if (reducedMotion) return;
      // Volume slider stays silent (data-ui-sound="off"); unmute plays
      // confirm itself. Cancel hosts play cancel. Everything else,
      // including empty space, plays confirm once.
      const t = e.target;
      if (
        t instanceof Element &&
        t.closest("[data-ui-sound='off'], [data-sound='off']")
      ) {
        return;
      }
      const id = resolveUiSoundFromEventTarget(t) ?? "confirm";
      playUiSound(id);
      suppressClickUntil = performance.now() + 450;
    };

    const onClick = (e: MouseEvent) => {
      if (e.button !== 0) return;
      if (performance.now() < suppressClickUntil) return;
      // Keyboard / assistive activation — no preceding pointerdown.
      if (reducedMotion) return;
      const id = resolveUiSoundFromEventTarget(e.target);
      if (!id) return;
      playUiSound(id);
    };

    const onPointerOver = (e: PointerEvent) => {
      if (reducedMotion) return;
      if (e.pointerType === "touch") return;
      if (!canFineHover()) return;

      const host = findHoverSoundHost(e.target);
      if (!host || host === lastHost) return;
      lastHost = host;

      const now = performance.now();
      if (now - lastPlayAt < HOVER_THROTTLE_MS) return;
      lastPlayAt = now;
      playUiSound("cursor");
    };

    const onPointerOut = (e: PointerEvent) => {
      if (!lastHost) return;
      const related = e.relatedTarget;
      if (related instanceof Node && lastHost.contains(related)) return;
      const t = e.target;
      if (t instanceof Node && lastHost.contains(t)) lastHost = null;
    };

    document.addEventListener("pointerdown", onPointerDown, { capture: true, passive: true });
    document.addEventListener("click", onClick, true);
    document.addEventListener("pointerover", onPointerOver, { capture: true, passive: true });
    document.addEventListener("pointerout", onPointerOut, { capture: true, passive: true });
    return () => {
      cancelIdle();
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("pointerover", onPointerOver, true);
      document.removeEventListener("pointerout", onPointerOut, true);
    };
  }, []);

  return null;
}
