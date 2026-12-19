"use client";

import { useSyncExternalStore } from "react";
import type { RGB } from "@/lib/aboutR11Color";

/**
 * Shared state between /about's r20 Sunflower Silk renderer (one fixed WebGL2
 * canvas, components/AboutSunflowerSilk.tsx) and the in-flow anchors it reads:
 *
 *   - AboutAlbumHalftone (inside the player) publishes the cover element, the
 *     stage frame, the cover art URL and the track ink. The cover is the
 *     sunflower's heart.
 *   - AboutHalftonePatch ×2 publish the easter egg cells (intro: camera,
 *     career: keyboard).
 *
 * `mode` decides who paints: "gl" = the fixed canvas draws everything and the
 * anchors stay blank; "fallback" = no WebGL2, so the anchors draw their own
 * Canvas2D silk (r19 lineage). "pending" = neither yet (first frames only).
 * Nothing here triggers React renders per frame; the renderer reads it directly.
 */

export type R20Mode = "pending" | "gl" | "fallback";
export type R20PatchKind = "intro" | "career";

export type R20Cover = {
  /** Element centred on the cover (the stage-sized halftone anchor). */
  el: HTMLElement;
  /** Authored track ink (fallback + blend anchor for the cover-edge colours). */
  rgb: RGB;
  /** Album cover edge, CSS px. */
  cover: number;
  coverSrc: string;
  /** Size of whatever sits on the stage now (cover or live photo), CSS px. */
  frame: { w: number; h: number };
  /** A photographed artist's row is hovered: quiet the field around the photo. */
  boost: boolean;
};

type State = {
  mode: R20Mode;
  cover: R20Cover | null;
  patches: Record<R20PatchKind, HTMLElement | null>;
  /** Bumped whenever an anchor element changes, so the renderer re-measures. */
  layoutSeq: number;
};

const state: State = {
  mode: "pending",
  cover: null,
  patches: { intro: null, career: null },
  layoutSeq: 0,
};

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

export const r20Store = {
  get: (): Readonly<State> => state,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  setMode(mode: R20Mode) {
    if (state.mode === mode) return;
    state.mode = mode;
    emit();
  },
  /** Cover props change often (hover, track); only element swaps bump layout. */
  setCover(cover: R20Cover | null) {
    const elChanged = state.cover?.el !== cover?.el || state.cover?.cover !== cover?.cover;
    state.cover = cover;
    if (elChanged) {
      state.layoutSeq += 1;
      emit();
    }
  },
  setPatch(kind: R20PatchKind, el: HTMLElement | null) {
    if (state.patches[kind] === el) return;
    state.patches[kind] = el;
    state.layoutSeq += 1;
    emit();
  },
};

const getMode = () => state.mode;
const getServerMode = (): R20Mode => "pending";

/** Which renderer owns the dots right now (anchors subscribe to this). */
export function useR20Mode(): R20Mode {
  return useSyncExternalStore(r20Store.subscribe, getMode, getServerMode);
}
