import type { R11AudioTuning } from "@/lib/aboutR11Audio";

/**
 * Live parameters for /about's r20 Sunflower Silk (components/AboutSunflowerSilk.tsx).
 *
 * Defaults are the shipped look: an ordered circular dot lattice, ~80% ambient
 * into --color-bg, silk strands in the two egg cells and a faint sunflower at the
 * player while idle; with music, counter-rotating Fibonacci spiral families bloom
 * out of the album cover across the viewport, kicks travel outward along the
 * petals, and text zones dim so prose stays crisp. DialKit 3.0.1 is internal
 * only (gated by R11DialGate).
 *
 * Audio gain is applied exactly once, in lib/aboutR11Audio.ts. Visuals read the
 * band envelopes directly (no second gain, no second lag).
 */

export type R20PresetId = "sunflower-silk" | "xmb-whisper" | "dense-core";
/** Which Fibonacci pair forms the florets (8 petals and 34 fine arms stay as accents). */
export type R20Families = "8-13" | "13-21" | "21-34";

export type R11Tuning = R11AudioTuning & {
  // ── Look
  preset: R20PresetId;
  /** 0 = vivid, 1 = completely dissolved into --color-bg. Shipped default: 0.80. */
  ambientBlend: number;

  // ── Field (lattice + silk)
  /** Dot lattice cell, CSS px (phones add 0.75). */
  pitch: number;
  /** Silk strand drift speed, rad/s (also the flower's growth speed). */
  strandDrift: number;
  /** How much page scroll advances silk phase and opens the flower. */
  scrollPhase: number;
  /** Pinpoint dust: size of the smallest dots and density between strands, 0..1. */
  dustTail: number;
  /** Calm per-dot phase shimmer amplitude. */
  shimmerAmplitude: number;
  /** Eased lens that pulls dots toward the cursor (no ripples). */
  pointerLens: boolean;
  /** Pointer lens radius, CSS px. */
  pointerRadius: number;
  /** Peak dot shift toward the cursor, CSS px. */
  cursorPull: number;

  // ── Flower
  families: R20Families;
  /** Log-spiral pitch angle, degrees (tighter or looser arms). */
  spiralPitch: number;
  /** Floret / petal visibility while silent. */
  idleFlower: number;
  /** Floret contrast cap relative to the silk (anti-mandala). */
  floretContrast: number;

  // ── Music (reactive + gain come from R11AudioTuning)
  /** Peak kick dot growth ≈ 1.4px × value at the heart. */
  kickBloom: number;
  /** Kick pulse travel speed along the petals, px/s. */
  pulseSpeed: number;
  /** Kick pulse fade time, s. */
  pulseDecay: number;
  /** Spectrum → spiral family weights. */
  bandPetals: number;
  /** Snare / hat transients → seed glints (0 disables). */
  seedGlints: number;
  /** How far loud passages spread the flower into the viewport. */
  wakeReach: number;
  /** Far-field opacity swing from the track's loudness regime. */
  phraseBreath: number;
  /** Opacity ceiling near the player while playing (dark adds 0.1). */
  playCeiling: number;
  /** Blend between authored track ink (0) and sampled cover-edge colour (1). */
  coverColorMix: number;

  // ── Safety
  /** Opacity removed inside text zones. */
  textGuard: number;
  /** Text zone feather, CSS px. */
  textFeather: number;

  // ── Easter eggs
  patchesVisible: boolean;
  /** Contrast of the 3D camera (intro) and keyboard (career). */
  easterEggContrast: number;
  /** Opacity of the silk strands in the two egg cells. */
  patchOpacity: number;
  /** Cursor-driven light azimuth (× 25°). */
  eggLightFollow: number;
  /** Camera lens extends after a short dwell (GR III power-on). */
  cameraPowerOn: boolean;

  // ── Debug
  showSafeZones: boolean;
};

export type R20PresetValues = Pick<
  R11Tuning,
  | "ambientBlend"
  | "pitch"
  | "strandDrift"
  | "scrollPhase"
  | "dustTail"
  | "shimmerAmplitude"
  | "idleFlower"
  | "floretContrast"
  | "kickBloom"
  | "bandPetals"
  | "wakeReach"
  | "easterEggContrast"
  | "patchOpacity"
  | "coverColorMix"
>;

export const R20_PRESETS: Record<R20PresetId, R20PresetValues> = {
  "sunflower-silk": {
    ambientBlend: 0.8,
    pitch: 6,
    strandDrift: 0.32,
    scrollPhase: 0.55,
    dustTail: 0.72,
    shimmerAmplitude: 0.2,
    idleFlower: 0.15,
    floretContrast: 0.6,
    kickBloom: 0.8,
    bandPetals: 0.6,
    wakeReach: 0.6,
    easterEggContrast: 0.6,
    patchOpacity: 0.78,
    coverColorMix: 0.5,
  },
  "xmb-whisper": {
    ambientBlend: 0.86,
    pitch: 7,
    strandDrift: 0.22,
    scrollPhase: 0.7,
    dustTail: 0.82,
    shimmerAmplitude: 0.16,
    idleFlower: 0.1,
    floretContrast: 0.45,
    kickBloom: 0.55,
    bandPetals: 0.45,
    wakeReach: 0.4,
    easterEggContrast: 0.5,
    patchOpacity: 0.62,
    coverColorMix: 0.55,
  },
  "dense-core": {
    ambientBlend: 0.72,
    pitch: 5,
    strandDrift: 0.4,
    scrollPhase: 0.6,
    dustTail: 0.88,
    shimmerAmplitude: 0.26,
    idleFlower: 0.22,
    floretContrast: 0.75,
    kickBloom: 1.15,
    bandPetals: 0.85,
    wakeReach: 0.85,
    easterEggContrast: 0.75,
    patchOpacity: 0.9,
    coverColorMix: 0.75,
  },
};

export const R11_TUNING_DEFAULTS: R11Tuning = {
  // Audio analyser (lib/aboutR11Audio.ts). `gain` is the only master gain in the
  // chain now: 1.0 here is ~2× r19's effective 0.49 (0.7 applied twice).
  gain: 1,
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

  preset: "sunflower-silk",
  ...R20_PRESETS["sunflower-silk"],
  pointerLens: true,
  pointerRadius: 84,
  cursorPull: 5,
  families: "13-21",
  spiralPitch: 38,
  pulseSpeed: 260,
  pulseDecay: 0.9,
  seedGlints: 0.3,
  phraseBreath: 0.08,
  playCeiling: 0.62,
  textGuard: 0.82,
  textFeather: 32,
  patchesVisible: true,
  eggLightFollow: 0.5,
  cameraPowerOn: true,
  showSafeZones: false,
};

/** Shape of the DialKit 3 panel values (see components/AboutR11Dial.tsx). */
export type R11DialValues = {
  look: {
    preset: R20PresetId;
    ambientBlend: number;
  };
  field: {
    pitch: number;
    strandDrift: number;
    scrollPhase: number;
    dustTail: number;
    shimmerAmplitude: number;
    pointerLens: boolean;
    pointerRadius: number;
    cursorPull: number;
  };
  flower: {
    families: R20Families;
    spiralPitch: number;
    idleFlower: number;
    floretContrast: number;
  };
  music: {
    reactive: boolean;
    audioGain: number;
    kickBloom: number;
    pulseSpeed: number;
    pulseDecay: number;
    bandPetals: number;
    seedGlints: number;
    wakeReach: number;
    phraseBreath: number;
    playCeiling: number;
    coverColorMix: number;
  };
  safety: {
    textGuard: number;
    textFeather: number;
    showSafeZones: boolean;
  };
  eggs: {
    patchesVisible: boolean;
    easterEggContrast: number;
    patchOpacity: number;
    eggLightFollow: number;
    cameraPowerOn: boolean;
  };
};

export function tuningFromDial(v: R11DialValues): R11Tuning {
  return {
    ...R11_TUNING_DEFAULTS,
    preset: v.look.preset,
    ambientBlend: v.look.ambientBlend,
    pitch: v.field.pitch,
    strandDrift: v.field.strandDrift,
    scrollPhase: v.field.scrollPhase,
    dustTail: v.field.dustTail,
    shimmerAmplitude: v.field.shimmerAmplitude,
    pointerLens: v.field.pointerLens,
    pointerRadius: v.field.pointerRadius,
    cursorPull: v.field.cursorPull,
    families: v.flower.families,
    spiralPitch: v.flower.spiralPitch,
    idleFlower: v.flower.idleFlower,
    floretContrast: v.flower.floretContrast,
    reactive: v.music.reactive,
    gain: v.music.audioGain,
    kickBloom: v.music.kickBloom,
    pulseSpeed: v.music.pulseSpeed,
    pulseDecay: v.music.pulseDecay,
    bandPetals: v.music.bandPetals,
    seedGlints: v.music.seedGlints,
    wakeReach: v.music.wakeReach,
    phraseBreath: v.music.phraseBreath,
    playCeiling: v.music.playCeiling,
    coverColorMix: v.music.coverColorMix,
    textGuard: v.safety.textGuard,
    textFeather: v.safety.textFeather,
    showSafeZones: v.safety.showSafeZones,
    patchesVisible: v.eggs.patchesVisible,
    easterEggContrast: v.eggs.easterEggContrast,
    patchOpacity: v.eggs.patchOpacity,
    eggLightFollow: v.eggs.eggLightFollow,
    cameraPowerOn: v.eggs.cameraPowerOn,
  };
}
