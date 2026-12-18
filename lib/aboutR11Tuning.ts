/**
 * /about TouchDesigner visual tuning.
 *
 * The defaults below ARE the design. The DialKit 3 panel on /about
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
  /** Contrast curve exponent: quiet passages sink, peaks open up (1 = linear). */
  contrast: number;
  /** Spectral flux (onset sharpness) gain. */
  fluxGain: number;

  // ── Transient (kick trigger)
  /** Sub-bass onset (rise over its moving average) needed to fire a kick, as a
   * fraction of the strongest recent onset. Lower = more kicks. */
  kickThreshold: number;
  /** Kick impulse decay, ms. */
  kickDecayMs: number;
  /** High-band transient (hat / snare) trigger, as a fraction of the strongest
   * recent high-band flux. Lower = more glints. */
  snapThreshold: number;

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
  /** Mid-driven curl-noise shear that ripples and warps the dot rows. */
  shear: number;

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
  /** One travelling, phase-displaced wave front per kick (each beat distinct). */
  albumKickRing: boolean;
  /** Orbiting eccentric lobes that pull the halo off-centre (low-mid driven). */
  albumLobes: number;
  /** Crisp oversized accent dots sparked by hi-hat / snare transients. */
  albumGlint: number;

  // ── Page patches
  patchesVisible: boolean;
  patchOpacity: number;
  /** Patch sympathy to the audio, relative to the album halo. */
  patchReactivity: number;
  /** Soft pointer light inside the patches (no ripples). */
  pointerLens: boolean;

  // ── Phone (<= 780px)
  /** Reactivity gain on phones, where the halo and patches are physically smaller. */
  mobileGain: number;
  /** Dot size / luminance lift on phones so the field reads at arm's length. */
  mobileDot: number;
};

export const R11_TUNING_DEFAULTS: R11Tuning = {
  gain: 0.72,
  bassGain: 1,
  midGain: 1,
  trebleGain: 0.9,
  attackMs: 120,
  releaseMs: 520,
  reactive: true,
  contrast: 1.25,
  fluxGain: 0.45,

  kickThreshold: 0.72,
  kickDecayMs: 420,
  snapThreshold: 0.78,

  trailMs: 680,
  idleSpeed: 0.65,
  curl: 0.75,
  ridgeSpeed: 0.65,
  kickBurst: 0.42,
  shear: 0.45,

  pitch: 6,
  dotSize: 0.84,
  minDot: 0.12,

  albumIntensity: 0.74,
  albumReach: 34,
  albumSpectrum: true,
  albumKickRing: true,
  albumLobes: 0.55,
  albumGlint: 0.2,

  patchesVisible: true,
  patchOpacity: 0.42,
  patchReactivity: 0.4,
  pointerLens: true,

  mobileGain: 0.85,
  mobileDot: 0.95,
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
    contrast: number;
    flux: number;
  };
  kick: { threshold: number; decay: number; burst: number; ring: boolean };
  transient: { threshold: number; glint: number };
  motion: { trail: number; idleDrift: number; curl: number; shear: number; ridgeSpeed: number };
  halftone: { pitch: number; dotSize: number; minDot: number };
  album: { intensity: number; reach: number; lobes: number; spectrum: boolean };
  patches: { visible: boolean; opacity: number; reactivity: number; pointerLens: boolean };
  phone: { gain: number; dot: number };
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
    contrast: v.audio.contrast,
    fluxGain: v.audio.flux,
    snapThreshold: v.transient.threshold,
    albumGlint: v.transient.glint,
    kickThreshold: v.kick.threshold,
    kickDecayMs: v.kick.decay,
    kickBurst: v.kick.burst,
    albumKickRing: v.kick.ring,
    trailMs: v.motion.trail,
    idleSpeed: v.motion.idleDrift,
    curl: v.motion.curl,
    shear: v.motion.shear,
    ridgeSpeed: v.motion.ridgeSpeed,
    pitch: v.halftone.pitch,
    dotSize: v.halftone.dotSize,
    minDot: v.halftone.minDot,
    albumIntensity: v.album.intensity,
    albumReach: v.album.reach,
    albumLobes: v.album.lobes,
    albumSpectrum: v.album.spectrum,
    patchesVisible: v.patches.visible,
    patchOpacity: v.patches.opacity,
    patchReactivity: v.patches.reactivity,
    pointerLens: v.patches.pointerLens,
    mobileGain: v.phone.gain,
    mobileDot: v.phone.dot,
  };
}
