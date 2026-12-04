/** Look + reactivity tuning for PS3Silk. Production renders SILK_DEFAULTS;
 *  the ?silk=dial playground swaps in other values at runtime. */

export const REACTIVITY_MODES = ["Shift toward cursor", "Local glow", "Bend", "Parallax tilt", "Off"] as const;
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

export const SILK_DEFAULTS: SilkTuning = {
  amplitude: 1,       // live strand amplitudes
  frequency: 1,       // live spatial frequency
  speed: 1.2,         // live speed
  thickness: 1,       // live strand widths
  layerMix: 0.5,      // 0.5 = both strand groups at live weight
  dotSize: 1,         // live radius: half cell * (waveLight - 0.05)
  intensity: 0.22,    // taste: halftone default
  pitch: 3,           // live grid pitch in CSS px
  softness: 0.8,      // live dot feather: r +/- 0.8px
  gamma: 1,           // live linear radius ramp
  colorSource: "Theme",
  customColor: "#8aa4ff",
  brightness: 1,      // live dot alpha
  reactivity: "Shift toward cursor", // taste: intersecting points shift toward cursor
  strength: 0.6,      // about 5px peak shift: noticeable but subtle
  radius: 140,        // px; roughly half the hero height
  smoothing: 0.12,    // follow per 30fps tick; settles in about half a second
  liveWarp: 0,        // live's wave phase nudge, off so only the chosen reactivity moves
};

export const PRESET_NAMES = ["Current PS3 silk", "Moment-like", "Halftone silk", "Soft film", "Fine mesh"] as const;
export type PresetName = (typeof PRESET_NAMES)[number];
export const DEFAULT_PRESET: PresetName = "Halftone silk";

export const SILK_PRESETS: Record<PresetName, SilkTuning> = {
  // live main: same dots, cursor only warps the wave phase
  "Current PS3 silk": { ...SILK_DEFAULTS, reactivity: "Off", liveWarp: 1 },
  // two-pass reference: dimmer, crisper dots (ripple/trail intentionally gone)
  "Moment-like": { ...SILK_DEFAULTS, intensity: 0.1, softness: 0.35, dotSize: 1.15, reactivity: "Off", liveWarp: 1 },
  "Halftone silk": { ...SILK_DEFAULTS },
  // larger, softer, lower contrast
  "Soft film": { ...SILK_DEFAULTS, pitch: 5, dotSize: 1.15, softness: 1.8, gamma: 0.75, intensity: 0.2, brightness: 0.85, speed: 1 },
  // small dense dots
  "Fine mesh": { ...SILK_DEFAULTS, pitch: 2, dotSize: 0.95, softness: 0.55, intensity: 0.24 },
};
