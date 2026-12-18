/**
 * About r11 (?about=h&player=k) TouchDesigner visual tuning.
 *
 * The defaults below ARE the design. The DialKit 3 panel on the r11 view
 * (components/AboutR11Dial.tsx) edits a live copy so Mudit can tune by eye,
 * then copy the chosen values back here. Every field maps to one real parameter
 * of the audio-reactive network (see lib/aboutR11Audio.ts and the two canvases).
 */

export type R11Tuning = {
  // ── Audio (Math + Lag CHOP)
  /** Master reactivity gain applied to every band. */
  gain: number;
  bassGain: number;
  midGain: number;
  trebleGain: number;
  /** Envelope attack / release, ms. */
  attackMs: number;
  releaseMs: number;
  /** Audio reactivity on/off (off = visuals stay in their idle state). */
  reactive: boolean;

  // ── Transient (kick trigger)
  /** Sub-bass onset (rise over its moving average) needed to fire a kick, as a
   * fraction of the strongest recent onset. Lower = more kicks. */
  kickThreshold: number;
  /** Kick impulse decay, ms. */
  kickDecayMs: number;

  // ── Feedback + motion
  /** Feedback trail: time for audio-driven dot energy to fall to ~37%, ms. */
  trailMs: number;
  /** Idle (paused) drift speed multiplier; 0 freezes the drift. */
  idleSpeed: number;
  /** Curl-noise advection (displacement) of the patch field, in grid cells. */
  curl: number;
  /** Ridge travel speed while playing (mids push it, kicks burst it). */
  ridgeSpeed: number;
  /** How far one kick throws the ridge phase forward. */
  kickBurst: number;

  // ── Halftone grid
  /** Grid pitch, CSS px (album halo + patches). */
  pitch: number;
  /** Largest / smallest dot diameter as a fraction of the pitch. */
  dotSize: number;
  minDot: number;

  // ── Album halo
  albumIntensity: number;
  /** How far the halo can reach beyond the cover, px. */
  albumReach: number;
  /** Spectrum wrapped around the cover (radial EQ). */
  albumSpectrum: boolean;
  /** One expanding ring of enlarged dots per kick. */
  albumKickRing: boolean;

  // ── Page patches
  patchesVisible: boolean;
  patchOpacity: number;
  /** Patch sympathy to the audio, relative to the album halo. */
  patchReactivity: number;
  /** Soft pointer light inside the patches (no ripples). */
  pointerLens: boolean;
};

export const R11_TUNING_DEFAULTS: R11Tuning = {
  gain: 1,
  bassGain: 1,
  midGain: 1,
  trebleGain: 0.9,
  attackMs: 45,
  releaseMs: 320,
  reactive: true,

  kickThreshold: 0.6,
  kickDecayMs: 420,

  trailMs: 520,
  idleSpeed: 1,
  curl: 1.4,
  ridgeSpeed: 1,
  kickBurst: 0.9,

  pitch: 6,
  dotSize: 0.84,
  minDot: 0.12,

  albumIntensity: 1,
  albumReach: 34,
  albumSpectrum: true,
  albumKickRing: true,

  patchesVisible: true,
  patchOpacity: 0.8,
  patchReactivity: 0.7,
  pointerLens: true,
};

/** Shape of the DialKit 3 panel values (see components/AboutR11Dial.tsx). */
export type R11DialValues = {
  audio: {
    reactive: boolean;
    master: number;
    bass: number;
    mid: number;
    treble: number;
    attack: number;
    release: number;
  };
  kick: { threshold: number; decay: number; burst: number; ring: boolean };
  motion: { trail: number; idleDrift: number; curl: number; ridgeSpeed: number };
  halftone: { pitch: number; dotSize: number; minDot: number };
  album: { intensity: number; reach: number; spectrum: boolean };
  patches: { visible: boolean; opacity: number; reactivity: number; pointerLens: boolean };
};

export function tuningFromDial(v: R11DialValues): R11Tuning {
  return {
    gain: v.audio.master,
    bassGain: v.audio.bass,
    midGain: v.audio.mid,
    trebleGain: v.audio.treble,
    attackMs: v.audio.attack,
    releaseMs: v.audio.release,
    reactive: v.audio.reactive,
    kickThreshold: v.kick.threshold,
    kickDecayMs: v.kick.decay,
    kickBurst: v.kick.burst,
    albumKickRing: v.kick.ring,
    trailMs: v.motion.trail,
    idleSpeed: v.motion.idleDrift,
    curl: v.motion.curl,
    ridgeSpeed: v.motion.ridgeSpeed,
    pitch: v.halftone.pitch,
    dotSize: v.halftone.dotSize,
    minDot: v.halftone.minDot,
    albumIntensity: v.album.intensity,
    albumReach: v.album.reach,
    albumSpectrum: v.album.spectrum,
    patchesVisible: v.patches.visible,
    patchOpacity: v.patches.opacity,
    patchReactivity: v.patches.reactivity,
    pointerLens: v.patches.pointerLens,
  };
}
