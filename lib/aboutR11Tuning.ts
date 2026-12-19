import type { R11AudioTuning } from "@/lib/aboutR11Audio";

/**
 * Live parameters for /about's Star dust silk visuals (r18).
 *
 * Defaults are the shipped production look — ~80% ambient blend into --color-bg,
 * strictly soft circles with mixed scale hierarchy, subtle per-point phase shimmer,
 * density-only keyboard & Marías moon easter eggs, and faithful cover-edge color
 * sampling on the player. DialKit 3.0.1 is internal only (gated by R11DialGate).
 */

export type R18PresetId = "star-dust-silk" | "xmb-whisper" | "keyboard-focus" | "dense-core";

export type R11Tuning = R11AudioTuning & {
  // ── Look
  preset: R18PresetId;
  /** 0 = vivid, 1 = completely dissolved into --color-bg. Shipped default: 0.80. */
  ambientBlend: number;

  // ── Star Dust Field
  /** Per-point phase shimmer amplitude (opacity-only in light mode, capped low on mobile). */
  shimmerAmplitude: number;
  /** Slow laminar silk strand drift speed, rad/s. */
  strandDrift: number;
  /** How much page scroll advances silk strand phase & subtle parallax. */
  scrollPhase: number;
  /** Scale hierarchy / pinpoint dust tail presence, 0..1. */
  dustTail: number;
  /** Soft pointer lens that gathers intersecting dust toward cursor (no ripples). */
  pointerLens: boolean;
  /** Pointer lens radius, CSS px. */
  pointerRadius: number;

  // ── Easter Eggs (Page Patches)
  patchesVisible: boolean;
  /** Density contrast of the career keyboard & intro Marías moon easter eggs, 0..1. */
  easterEggContrast: number;
  /** Base opacity multiplier for the 2 page patches. */
  patchOpacity: number;

  // ── Player & Audio
  /** Low-frequency core radius expansion multiplier. */
  audioCoreSwell: number;
  /** High-frequency pinpoint dust lift multiplier. */
  highFreqDust: number;
  /** Blend between authored track accent (0) and spatial cover-edge sampling (1). */
  coverColorMix: number;
};

export type R18PresetValues = Pick<
  R11Tuning,
  | "ambientBlend"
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

export const R18_PRESETS: Record<R18PresetId, R18PresetValues> = {
  "star-dust-silk": {
    ambientBlend: 0.8,
    shimmerAmplitude: 0.24,
    strandDrift: 0.16,
    scrollPhase: 0.55,
    dustTail: 0.72,
    easterEggContrast: 0.52,
    patchOpacity: 0.78,
    audioCoreSwell: 0.58,
    highFreqDust: 0.55,
    coverColorMix: 0.65,
  },
  "xmb-whisper": {
    ambientBlend: 0.86,
    shimmerAmplitude: 0.16,
    strandDrift: 0.11,
    scrollPhase: 0.7,
    dustTail: 0.82,
    easterEggContrast: 0.35,
    patchOpacity: 0.62,
    audioCoreSwell: 0.42,
    highFreqDust: 0.45,
    coverColorMix: 0.55,
  },
  "keyboard-focus": {
    ambientBlend: 0.74,
    shimmerAmplitude: 0.2,
    strandDrift: 0.12,
    scrollPhase: 0.5,
    dustTail: 0.64,
    easterEggContrast: 0.88,
    patchOpacity: 0.92,
    audioCoreSwell: 0.5,
    highFreqDust: 0.5,
    coverColorMix: 0.65,
  },
  "dense-core": {
    ambientBlend: 0.72,
    shimmerAmplitude: 0.3,
    strandDrift: 0.2,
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

  preset: "star-dust-silk",
  ...R18_PRESETS["star-dust-silk"],
  pointerLens: true,
  pointerRadius: 132,
  patchesVisible: true,
};

/** Shape of the DialKit 3 panel values (see components/AboutR11Dial.tsx). */
export type R11DialValues = {
  look: {
    preset: R18PresetId;
    ambientBlend: number;
  };
  field: {
    shimmerAmplitude: number;
    strandDrift: number;
    scrollPhase: number;
    dustTail: number;
    pointerLens: boolean;
    pointerRadius: number;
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
    shimmerAmplitude: v.field.shimmerAmplitude,
    strandDrift: v.field.strandDrift,
    scrollPhase: v.field.scrollPhase,
    dustTail: v.field.dustTail,
    pointerLens: v.field.pointerLens,
    pointerRadius: v.field.pointerRadius,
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
