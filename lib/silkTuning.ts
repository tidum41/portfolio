/** Look + reactivity tuning for PS3Silk. Production renders SILK_DEFAULTS;
 *  the ?silk=dial playground swaps in other values at runtime. */

export const REACTIVITY_MODES = ["Parallax tilt", "Off"] as const;
export type Reactivity = (typeof REACTIVITY_MODES)[number];

export interface SilkTuning {
  // pattern
  amplitude: number;
  frequency: number;
  speed: number;
  thickness: number;
  layerMix: number;
  // halftone
  dotSize: number;
  intensity: number;
  pitch: number;
  softness: number;
  gamma: number;
  // screen (tone -> dot radius)
  rMin: number;
  rMax: number;
  toneContrast: number;
  // color
  colorSource: "Theme" | "Custom";
  customColor: string;
  brightness: number;
  // mouse
  reactivity: Reactivity;
  strength: number;
  radius: number;
  smoothing: number;
  liveWarp: number;
}

/** Mudit's "Halftone silk" pick (t450u, Dec 7 2026). Production hero values. */
export const SILK_DEFAULTS: SilkTuning = {
  amplitude: 1,
  frequency: 1,
  speed: 1.2,
  thickness: 1.45,
  layerMix: 0.44,
  dotSize: 0.81,
  intensity: 0.13,
  pitch: 3.5,
  softness: 1.05,
  gamma: 0.95,
  rMin: 0,
  rMax: 1.67,
  toneContrast: 1,
  colorSource: "Theme",
  customColor: "#8aa4ff",
  brightness: 1,
  reactivity: "Parallax tilt",
  strength: 0.15,
  radius: 265,
  smoothing: 0.12,
  liveWarp: 0.35,
};

export const PRESET_NAMES = ["Halftone silk", "Soft film", "Fine mesh"] as const;
export type PresetName = (typeof PRESET_NAMES)[number];
export const DEFAULT_PRESET: PresetName = "Halftone silk";

export const SILK_PRESETS: Record<PresetName, SilkTuning> = {
  "Halftone silk": { ...SILK_DEFAULTS },
  // larger, softer, lower contrast
  "Soft film": { ...SILK_DEFAULTS, pitch: 5, dotSize: 1.15, softness: 1.8, gamma: 0.75, intensity: 0.2, brightness: 0.85, speed: 1 },
  // small dense dots
  "Fine mesh": { ...SILK_DEFAULTS, pitch: 2, dotSize: 0.95, softness: 0.55, intensity: 0.24 },
};
