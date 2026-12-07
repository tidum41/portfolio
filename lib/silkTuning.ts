/** Look + reactivity tuning for PS3Silk. Production renders SILK_DEFAULTS;
 *  the ?silk=dial playground swaps in other values at runtime. */

export const REACTIVITY_MODES = ["Shift toward cursor", "Local glow", "Bend", "Parallax tilt", "Off"] as const;
export type Reactivity = (typeof REACTIVITY_MODES)[number];

export const LATTICE_TYPES = ["Square", "Hex"] as const;
export type Lattice = (typeof LATTICE_TYPES)[number];

export const CELL_CLIP_OPTIONS = ["On", "Off"] as const;
export type CellClip = (typeof CELL_CLIP_OPTIONS)[number];

export interface SilkTuning {
  // pattern
  amplitude: number;
  frequency: number;
  speed: number;
  thickness: number;
  layerMix: number;
  // halftone (live-compatible)
  dotSize: number;
  intensity: number;
  pitch: number;
  softness: number;
  gamma: number;
  // variable screen (identity values keep the live grid)
  rMin: number;
  rMax: number;
  toneContrast: number;
  screenAngle: number;
  lattice: Lattice;
  jitter: number;
  cellClip: CellClip;
  secondAngle: number;
  secondAmount: number;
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

/** New-screen identity: existing presets stay on the live axis-aligned grid. */
const LIVE_SCREEN = {
  rMin: 0,
  rMax: 1.2,
  toneContrast: 1,
  screenAngle: 0,
  lattice: "Square" as Lattice,
  jitter: 0,
  cellClip: "On" as CellClip,
  secondAngle: 15,
  secondAmount: 0,
};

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
  ...LIVE_SCREEN,
  colorSource: "Theme",
  customColor: "#8aa4ff",
  brightness: 1,      // live dot alpha
  reactivity: "Shift toward cursor", // taste: intersecting points shift toward the cursor
  strength: 0.6,      // about 5px peak shift: noticeable but subtle
  radius: 140,        // px; roughly half the hero height
  smoothing: 0.12,    // follow per 30fps tick; settles in about half a second
  liveWarp: 0,        // live's wave phase nudge, off so only the chosen reactivity moves
};

export const PRESET_NAMES = [
  "Current PS3 silk",
  "Moment-like",
  "Halftone silk",
  "Soft film",
  "Fine mesh",
  "Print halftone",
] as const;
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
  // AM print screen: tone-driven radius, 45° lattice, no cell clip, light rosette
  "Print halftone": {
    ...SILK_DEFAULTS,
    pitch: 5.5,
    dotSize: 1,
    softness: 0.55,
    gamma: 1.05,
    intensity: 0.22,
    rMin: 0.08,
    rMax: 1.2,
    toneContrast: 1.55,
    screenAngle: 45,
    lattice: "Square",
    jitter: 0.12,
    cellClip: "Off",
    secondAngle: 15,
    secondAmount: 0.32,
  },
};

/** True when the variable-screen uniforms must not change the live point path. */
export function isLiveGrid(t: SilkTuning): boolean {
  return (
    t.screenAngle === 0 &&
    t.lattice === "Square" &&
    t.jitter === 0 &&
    t.secondAmount === 0 &&
    t.rMin === 0 &&
    t.rMax === 1.2 &&
    t.toneContrast === 1 &&
    t.cellClip === "On"
  );
}
