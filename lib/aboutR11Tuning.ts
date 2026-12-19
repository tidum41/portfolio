import type { R11AudioTuning } from "@/lib/aboutR11Audio";

/**
 * Live parameters for /about's silk halftone visuals (r19).
 *
 * Defaults are the shipped production look: ~80% ambient blend into --color-bg,
 * an ordered circular dot lattice driven by silk strands, per-dot phase shimmer,
 * density-only keyboard & Marías moon easter eggs, and cover-edge colour on the
 * player. DialKit 3.0.1 is internal only (gated by R11DialGate).
 */

export type R19PresetId = "silk-halftone" | "xmb-whisper" | "keyboard-focus" | "dense-core";

export type R11Tuning = R11AudioTuning & {
  // ── Look
  preset: R19PresetId;
  /** 0 = vivid, 1 = completely dissolved into --color-bg. Shipped default: 0.80. */
  ambientBlend: number;

  // ── Halftone lattice
  /** Dot lattice cell, CSS px (phones add 0.75). */
  pitch: number;
  /** Per-dot phase shimmer amplitude (opacity-only in light mode, capped low on mobile). */
  shimmerAmplitude: number;
  /** Silk strand drift speed, rad/s. */
  strandDrift: number;
  /** How much page scroll advances silk strand phase & subtle parallax. */
  scrollPhase: number;
  /** Pinpoint dust: size of the smallest dots and density between strands, 0..1. */
  dustTail: number;
  /** Eased lens that pulls intersecting dots toward the cursor (no ripples). */
  pointerLens: boolean;
  /** Pointer lens radius, CSS px. */
  pointerRadius: number;
  /** Peak dot shift toward the cursor, CSS px. */
  cursorPull: number;

  // ── Easter Eggs (Page Patches)
  patchesVisible: boolean;
  /** Density contrast of the career keyboard & intro Marías moon easter eggs, 0..1. */
  easterEggContrast: number;
  /** Base opacity multiplier for the 2 page patches. */
  patchOpacity: number;

  // ── Player & Audio
  /** Low-frequency core radius expansion multiplier. */
  audioCoreSwell: number;
  /** Treble-driven fine outer dots multiplier. */
  highFreqDust: number;
  /** Blend between authored track accent (0) and spatial cover-edge sampling (1). */
  coverColorMix: number;
};

export type R19PresetValues = Pick<
  R11Tuning,
  | "ambientBlend"
  | "pitch"
  | "shimmerAmplitude"
  | "strandDrift"
  | "scrollPhase"
  | "dustTail"
  | "easterEggContrast"
  | "patchOpacity"
  | "audioCoreSwell"
  | "highFreqDust"
  | "coverColorMix"
>;

export const R19_PRESETS: Record<R19PresetId, R19PresetValues> = {
  "silk-halftone": {
    pitch: 6,
    ambientBlend: 0.8,
    shimmerAmplitude: 0.28,
    strandDrift: 0.32,
    scrollPhase: 0.55,
    dustTail: 0.72,
    easterEggContrast: 0.52,
    patchOpacity: 0.78,
    audioCoreSwell: 0.58,
    highFreqDust: 0.55,
    coverColorMix: 0.65,
  },
  "xmb-whisper": {
    pitch: 7,
    ambientBlend: 0.86,
    shimmerAmplitude: 0.2,
    strandDrift: 0.22,
    scrollPhase: 0.7,
    dustTail: 0.82,
    easterEggContrast: 0.35,
    patchOpacity: 0.62,
    audioCoreSwell: 0.42,
    highFreqDust: 0.45,
    coverColorMix: 0.55,
  },
  "keyboard-focus": {
    pitch: 5,
    ambientBlend: 0.74,
    shimmerAmplitude: 0.2,
    strandDrift: 0.22,
    scrollPhase: 0.5,
    dustTail: 0.64,
    easterEggContrast: 0.88,
    patchOpacity: 0.92,
    audioCoreSwell: 0.5,
    highFreqDust: 0.5,
    coverColorMix: 0.65,
  },
  "dense-core": {
    pitch: 5,
    ambientBlend: 0.72,
    shimmerAmplitude: 0.32,
    strandDrift: 0.4,
    scrollPhase: 0.6,
    dustTail: 0.88,
    easterEggContrast: 0.58,
    patchOpacity: 0.86,
    audioCoreSwell: 0.85,
    highFreqDust: 0.78,
    coverColorMix: 0.8,
  },
};

export const R11_TUNING_DEFAULTS: R11Tuning = {
  // Audio analyser defaults (lib/aboutR11Audio.ts)
  gain: 0.85,
  bassGain: 1.05,
  midGain: 1,
  trebleGain: 0.95,
  attackMs: 40,
  releaseMs: 220,
  reactive: true,
  contrast: 1.2,
  fluxGain: 0.7,
  kickThreshold: 0.62,
  kickDecayMs: 260,
  snapThreshold: 0.78,

  preset: "silk-halftone",
  ...R19_PRESETS["silk-halftone"],
  pointerLens: true,
  pointerRadius: 84,
  cursorPull: 5,
  patchesVisible: true,
};

/** Shape of the DialKit 3 panel values (see components/AboutR11Dial.tsx). */
export type R11DialValues = {
  look: {
    preset: R19PresetId;
    ambientBlend: number;
  };
  field: {
    pitch: number;
    shimmerAmplitude: number;
    strandDrift: number;
    scrollPhase: number;
    dustTail: number;
    pointerLens: boolean;
    pointerRadius: number;
    cursorPull: number;
  };
  patches: {
    patchesVisible: boolean;
    easterEggContrast: number;
    patchOpacity: number;
  };
  player: {
    reactive: boolean;
    audioGain: number;
    audioCoreSwell: number;
    highFreqDust: number;
    coverColorMix: number;
  };
};

export function tuningFromDial(v: R11DialValues): R11Tuning {
  return {
    ...R11_TUNING_DEFAULTS,
    preset: v.look.preset,
    ambientBlend: v.look.ambientBlend,
    pitch: v.field.pitch,
    shimmerAmplitude: v.field.shimmerAmplitude,
    strandDrift: v.field.strandDrift,
    scrollPhase: v.field.scrollPhase,
    dustTail: v.field.dustTail,
    pointerLens: v.field.pointerLens,
    pointerRadius: v.field.pointerRadius,
    cursorPull: v.field.cursorPull,
    patchesVisible: v.patches.patchesVisible,
    easterEggContrast: v.patches.easterEggContrast,
    patchOpacity: v.patches.patchOpacity,
    reactive: v.player.reactive,
    gain: v.player.audioGain,
    audioCoreSwell: v.player.audioCoreSwell,
    highFreqDust: v.player.highFreqDust,
    coverColorMix: v.player.coverColorMix,
  };
}
