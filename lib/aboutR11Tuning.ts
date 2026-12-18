/**
 * /about TouchDesigner visual tuning.
 *
 * The defaults below ARE the design. The DialKit 3 panel on /about
 * (components/AboutR11Dial.tsx) edits a live copy so Mudit can tune by eye,
 * then copy the chosen values back here. Every field maps to one real parameter
 * of the audio-reactive network (lib/aboutR11Audio.ts, the album silk in
 * components/AboutAlbumHalftone.tsx and the page patches in
 * components/AboutHalftonePatches.tsx).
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
  /** Audio reactivity on/off (off = visuals stay in their resting state). */
  reactive: boolean;
  /** Contrast curve exponent: quiet passages sink, peaks open up (1 = linear). */
  contrast: number;
  /** Spectral flux (onset sharpness) gain. */
  fluxGain: number;

  // ── Transient detection (feeds the page patches)
  /** Sub-bass onset (rise over its moving average) needed to fire a kick, as a
   * fraction of the strongest recent onset. Lower = more kicks. */
  kickThreshold: number;
  /** Kick impulse decay, ms. */
  kickDecayMs: number;
  /** High-band transient (hat / snare) trigger, as a fraction of the strongest
   * recent high-band flux. Lower = more sparks. */
  snapThreshold: number;

  // ── Halftone grid (album silk + patches)
  /** Grid pitch, CSS px. */
  pitch: number;
  /** Largest / smallest dot diameter as a fraction of the pitch. */
  dotSize: number;
  minDot: number;

  // ── Album silk: PS3 XMB strands as a TouchDesigner heightfield
  albumIntensity: number;
  /** How far the silk band reaches past the cover's left / right edges, px. */
  albumReach: number;
  /** Vertical reach as a fraction of `albumReach`: < 1 reads as a horizontal band. */
  silkBand: number;
  /** Envelope corner rounding: 0 = architectural square corners, 1 = ellipse. */
  silkCorner: number;
  /** Silk sheets drawn (3..6). */
  silkLayers: number;
  /** Laminar phase velocity at rest (strands travel horizontally, never rotate). */
  silkSpeed: number;
  /** Crest height of every strand. */
  silkAmplitude: number;
  /** Horizontal wave frequency across the band. */
  silkFrequency: number;
  /** Strand width (soft, shaded side of each fold). */
  silkThickness: number;
  /** Fold asymmetry: how much crisper the lit edge is than the shaded side. */
  silkFold: number;
  /** Tone curve from silk light to dot radius (topographic modulation). */
  silkGamma: number;
  /** Quantises the heightfield into soft contour terraces (0 = continuous). */
  silkTerrace: number;

  // ── Silk sculpting by audio (gallery-paced)
  /** Extra lag on the audio envelopes before they touch the silk, ms. */
  sculptLagMs: number;
  /** Bass tightens the folds (crisper lit edge, stronger 2nd harmonic). */
  foldTension: number;
  /** Mids speed up the laminar flow. */
  phaseVelocity: number;
  /** Overall level lifts the crests. */
  crestLift: number;
  /** Treble raises ridge luminance and tonal contrast. */
  ridgeContrast: number;
  /** Low-mids spread the silk sheets apart vertically. */
  harmonicSeparation: number;

  // ── Silk pointer coupling (fine pointers only; no ripples)
  /** Depth parallax: nearer sheets lean further toward the cursor. */
  pointerTilt: number;
  /** Strands near the cursor fold toward it (0..0.6 of the way). */
  pointerFold: number;
  /** Peak lattice pull toward the cursor, as a fraction of the pitch. */
  pointerPull: number;
  /** Radius of the fold and pull lens, px. */
  pointerRadius: number;

  // ── Page patches (AboutHalftonePatches)
  patchesVisible: boolean;
  patchOpacity: number;
  /** Patch sympathy to the audio. */
  patchReactivity: number;
  /** Soft pointer light inside the patches (no ripples). */
  pointerLens: boolean;
  /** Feedback trail: time for audio-driven dot energy to fall to ~37%, ms. */
  trailMs: number;
  /** Patch idle flow speed multiplier; 0 freezes it. */
  idleSpeed: number;
  /** Curl-noise advection of the patch field, in grid cells. */
  curl: number;
  /** Patch ridge travel speed while playing. */
  ridgeSpeed: number;
  /** How far one kick throws the patch ridge phase forward. */
  kickBurst: number;
  /** Mid-driven curl shear of the patch dots. */
  shear: number;
  /** One crest sweep across each patch per kick. */
  patchSweeps: boolean;
  /** Sparse oversized dots on hi-hat / snare transients. */
  patchSparks: number;

  // ── Phone (<= 780px)
  /** Reactivity gain on phones, where the silk and patches are physically smaller. */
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

  pitch: 6,
  dotSize: 0.84,
  minDot: 0.12,

  albumIntensity: 0.78,
  albumReach: 40,
  silkBand: 0.62,
  silkCorner: 0.16,
  silkLayers: 6,
  silkSpeed: 0.2,
  silkAmplitude: 1,
  silkFrequency: 1,
  silkThickness: 1,
  silkFold: 2.4,
  silkGamma: 1.1,
  silkTerrace: 0.18,

  sculptLagMs: 420,
  foldTension: 0.6,
  phaseVelocity: 1.4,
  crestLift: 0.55,
  ridgeContrast: 0.5,
  harmonicSeparation: 0.35,

  pointerTilt: 0.45,
  pointerFold: 0.32,
  pointerPull: 0.45,
  pointerRadius: 72,

  patchesVisible: true,
  patchOpacity: 0.42,
  patchReactivity: 0.4,
  pointerLens: true,
  trailMs: 680,
  idleSpeed: 0.65,
  curl: 0.75,
  ridgeSpeed: 0.65,
  kickBurst: 0.42,
  shear: 0.45,
  patchSweeps: true,
  patchSparks: 0.2,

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
  transients: { kickThreshold: number; kickDecay: number; snapThreshold: number };
  halftone: { pitch: number; dotSize: number; minDot: number };
  silk: {
    intensity: number;
    reach: number;
    band: number;
    corner: number;
    layers: number;
    speed: number;
    amplitude: number;
    frequency: number;
    thickness: number;
    fold: number;
    gamma: number;
    terrace: number;
  };
  sculpt: {
    lag: number;
    foldTension: number;
    phaseVelocity: number;
    crestLift: number;
    ridgeContrast: number;
    separation: number;
  };
  pointer: { tilt: number; fold: number; pull: number; radius: number };
  patches: {
    visible: boolean;
    opacity: number;
    reactivity: number;
    pointerLens: boolean;
    trail: number;
    flow: number;
    curl: number;
    shear: number;
    ridgeSpeed: number;
    kickBurst: number;
    sweeps: boolean;
    sparks: number;
  };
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
    kickThreshold: v.transients.kickThreshold,
    kickDecayMs: v.transients.kickDecay,
    snapThreshold: v.transients.snapThreshold,
    pitch: v.halftone.pitch,
    dotSize: v.halftone.dotSize,
    minDot: v.halftone.minDot,
    albumIntensity: v.silk.intensity,
    albumReach: v.silk.reach,
    silkBand: v.silk.band,
    silkCorner: v.silk.corner,
    silkLayers: v.silk.layers,
    silkSpeed: v.silk.speed,
    silkAmplitude: v.silk.amplitude,
    silkFrequency: v.silk.frequency,
    silkThickness: v.silk.thickness,
    silkFold: v.silk.fold,
    silkGamma: v.silk.gamma,
    silkTerrace: v.silk.terrace,
    sculptLagMs: v.sculpt.lag,
    foldTension: v.sculpt.foldTension,
    phaseVelocity: v.sculpt.phaseVelocity,
    crestLift: v.sculpt.crestLift,
    ridgeContrast: v.sculpt.ridgeContrast,
    harmonicSeparation: v.sculpt.separation,
    pointerTilt: v.pointer.tilt,
    pointerFold: v.pointer.fold,
    pointerPull: v.pointer.pull,
    pointerRadius: v.pointer.radius,
    patchesVisible: v.patches.visible,
    patchOpacity: v.patches.opacity,
    patchReactivity: v.patches.reactivity,
    pointerLens: v.patches.pointerLens,
    trailMs: v.patches.trail,
    idleSpeed: v.patches.flow,
    curl: v.patches.curl,
    shear: v.patches.shear,
    ridgeSpeed: v.patches.ridgeSpeed,
    kickBurst: v.patches.kickBurst,
    patchSweeps: v.patches.sweeps,
    patchSparks: v.patches.sparks,
    mobileGain: v.phone.gain,
    mobileDot: v.phone.dot,
  };
}
