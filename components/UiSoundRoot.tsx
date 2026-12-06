"use client";

import { useEffect } from "react";
import { afterIntroIdle } from "@/lib/introReady";
import {
  isUiAudioRunning,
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
 *
 * Audio rule (locked by tests/playwright/audio-guard.test.mjs): hosts are
 * matched by selector / data-grid-card id, never by array index or DOM
 * order, so reordering case studies cannot change which cards are silent.
 * Media stays muted unless a component explicitly opts in.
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
    const cancelIdle = afterIntroIdle(() => warmUiSounds({ allowContext: false }), 6000);

    let lastPlayAt = 0;
    let lastHost: Element | null = null;
    // After a pointerdown play, skip the synthetic click for the same gesture
    // so we don't double-fire confirm/cancel.
    let suppressClickUntil = 0;
    let currentGesture: { played: boolean; at: number } | null = null;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      // Clear any suppression from a previous tap so a fast follow-up tap's
      // click fallback is never blocked if AudioContext is still suspended.
      suppressClickUntil = 0;

      unlockUiSounds();
      warmUiSounds({ allowContext: true });

      // Volume slider stays silent (data-ui-sound="off"); unmute plays
      // confirm itself. Cancel hosts play cancel. Everything else,
      // including empty space, plays confirm once.
      const t = e.target;
      if (
        t instanceof Element &&
        t.closest("[data-ui-sound='off'], [data-sound='off']")
      ) {
        currentGesture = null;
        return;
      }
      const id = resolveUiSoundFromEventTarget(t) ?? "confirm";
      const gesture = { played: false, at: performance.now() };
      currentGesture = gesture;
      const playedSync = playUiSound(id, {
        shouldPlay: () => !gesture.played && currentGesture === gesture,
        onPlay: () => {
          gesture.played = true;
          suppressClickUntil = performance.now() + 450;
        },
      });
      if (playedSync) {
        suppressClickUntil = performance.now() + 450;
      }
    };

    const onTouchEnd = () => {
      // iOS WebKit ignores AudioContext.resume() during pointerdown/touchstart
      // but honors touchend/click. Resume synchronously here so click and
      // subsequent taps run with an unlocked AudioContext.
      if (!isUiAudioRunning()) {
        unlockUiSounds();
      }
    };

    const onPointerCancel = () => {
      currentGesture = null;
    };

    const onClick = (e: MouseEvent) => {
      if (e.button !== 0) return;
      const now = performance.now();
      if (now < suppressClickUntil) return;

      const t = e.target;
      if (
        t instanceof Element &&
        t.closest("[data-ui-sound='off'], [data-sound='off']")
      ) {
        return;
      }

      const activeGesture =
        e.detail !== 0 && currentGesture && now - currentGesture.at < 1500
          ? currentGesture
          : null;
      if (activeGesture?.played) return;

      // Fallback when pointerdown did not play (e.g. iOS Safari where
      // pointerdown cannot unlock Web Audio) OR keyboard activation (detail === 0).
      const id = activeGesture
        ? (resolveUiSoundFromEventTarget(t) ?? "confirm")
        : resolveUiSoundFromEventTarget(t);
      if (!id) return;

      unlockUiSounds();
      const gesture = activeGesture ?? { played: false, at: now };
      currentGesture = gesture;
      playUiSound(id, {
        shouldPlay: () => !gesture.played && currentGesture === gesture,
        onPlay: () => {
          gesture.played = true;
          suppressClickUntil = performance.now() + 450;
        },
      });
    };

    const onPointerOver = (e: PointerEvent) => {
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
    document.addEventListener("touchend", onTouchEnd, { capture: true, passive: true });
    document.addEventListener("pointercancel", onPointerCancel, { capture: true, passive: true });
    document.addEventListener("click", onClick, true);
    document.addEventListener("pointerover", onPointerOver, { capture: true, passive: true });
    document.addEventListener("pointerout", onPointerOut, { capture: true, passive: true });
    return () => {
      cancelIdle();
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("touchend", onTouchEnd, true);
      document.removeEventListener("pointercancel", onPointerCancel, true);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("pointerover", onPointerOver, true);
      document.removeEventListener("pointerout", onPointerOut, true);
    };
  }, []);

  return null;
}
