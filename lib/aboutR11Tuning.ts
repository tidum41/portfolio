/**
 * /about TouchDesigner visual tuning.
 *
 * The defaults below ARE the design. The DialKit 3 panel on /about
 * (components/AboutR11Dial.tsx, internal only) edits a live copy so Mudit can tune
 * by eye, then copy the chosen values back here. Every field maps to one real
 * parameter of the network: the analysis in lib/aboutR11Audio.ts, the shared silk
 * engine in lib/aboutR11Silk.ts, and its two hosts (the album silk in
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
  /** Envelope attack / release, ms. The only lag in the chain: the silk adds none. */
  attackMs: number;
  releaseMs: number;
  /** Audio reactivity on/off (off = visuals stay in their resting state). */
  reactive: boolean;
  /** Contrast curve exponent: quiet passages sink, peaks open up (1 = linear). */
  contrast: number;
  /** Spectral flux (onset sharpness) gain: feeds the lit-edge sheen. */
  fluxGain: number;

  // ── Transient detection
  /** Sub-bass onset needed to fire a kick, as a fraction of the strongest recent
   * onset. Lower = more kicks. Kicks drive the heave spring. */
  kickThreshold: number;
  /** Kick impulse decay, ms. */
  kickDecayMs: number;
  /** High-band transient (hat / snare) trigger, fraction of recent peak flux. */
  snapThreshold: number;

  // ── Halftone lattice (shared: album + patches)
  /** Grid pitch, CSS px. The lattice is strictly orthogonal and never rotates. */
  pitch: number;
  /** Largest / smallest dot diameter as a fraction of the pitch. */
  dotSize: number;
  minDot: number;

  // ── Silk geometry (PS3 XMB strands as a TouchDesigner heightfield)
  albumIntensity: number;
  /** How much of the room around the cover the silk field fills (0..1). */
  albumReach: number;
  /** Vertical reach as a fraction of the horizontal reach. */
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
  /** Tone curve from silk light to dot radius. */
  silkGamma: number;
  /** Resting contour terraces (TD Limit / Quantize), 0 = continuous. */
  silkTerrace: number;
  /** Screen-composite exposure: light -> 1 - exp(-light * exposure). */
  silkExposure: number;

  // ── Sculpt: how the music bends the silk (no extra lag, no per-dot noise)
  /** Bass + kicks drive a damped spring that heaves the strands (amplitude). */
  heave: number;
  /** Heave spring frequency, Hz. Higher = tighter, more percussive. */
  heaveHz: number;
  /** Heave spring damping ratio (0.3 bouncy .. 1 no overshoot). */
  heaveDamping: number;
  /** Heave also opens the sheets apart vertically. */
  open: number;
  /** Bass bows the band: strand ends flare away from the centre line. */
  bow: number;
  /** Mids raise a counter-flowing harmonic: standing interference crests. */
  weave: number;
  /** Mids add laminar velocity. */
  phaseVelocity: number;
  /** Low-mids breathe the strand widths along their length. */
  breath: number;
  /** Treble + flux light the crisp edge of each strand (lit-edge sheen). */
  sheen: number;
  /** Treble carves contour terraces into the heightfield. */
  contour: number;
  /** Each strand follows its own slice of the spectrum (per-song choreography). */
  spectral: number;
  /** Spectral centroid shifts wave frequency: bright mixes ripple, dark ones swell. */
  character: number;
  /** Loud sections open the field (reach, contrast); quiet ones stay restrained. */
  dynamicsOpen: number;

  // ── Pointer coupling (fine pointers only; no ripples)
  /** Depth parallax: nearer sheets lean further toward the cursor. */
  pointerTilt: number;
  /** Strands near the cursor fold toward it (0..0.6 of the way). */
  pointerFold: number;
  /** Peak lattice pull toward the cursor, as a fraction of the pitch. */
  pointerPull: number;
  /** Radius of the fold and pull lens, px. */
  pointerRadius: number;

  // ── Page patches (same silk engine, calmer)
  patchesVisible: boolean;
  patchOpacity: number;
  /** Patch sculpt as a fraction of the album's. */
  patchReactivity: number;
  /** Pointer tilt / fold / pull inside the patches. */
  pointerLens: boolean;
  /** Patch laminar speed as a fraction of the album's. */
  patchSpeed: number;
  /** Ribbon height as a fraction of the patch height. */
  patchBand: number;
  /** How much of the album ink the patches take (rest is neutral graphite). */
  patchTint: number;

  // ── Phone (<= 780px)
  /** Sculpt gain on phones. */
  mobileGain: number;
  /** Dot size on phones. */
  mobileDot: number;
  /** Extra patch attenuation on phones, where they sit close to text. */
  mobilePatch: number;
};

export const R11_TUNING_DEFAULTS: R11Tuning = {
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

  pitch: 6,
  dotSize: 0.86,
  minDot: 0.1,

  albumIntensity: 0.9,
  albumReach: 1,
  silkBand: 0.9,
  silkCorner: 0.12,
  silkLayers: 6,
  silkSpeed: 0.22,
  silkAmplitude: 1,
  silkFrequency: 1,
  silkThickness: 1,
  silkFold: 2.4,
  silkGamma: 1.05,
  silkTerrace: 0.12,
  silkExposure: 1.7,

  heave: 1,
  heaveHz: 1.9,
  heaveDamping: 0.5,
  open: 0.22,
  bow: 0.6,
  weave: 1.25,
  phaseVelocity: 1.2,
  breath: 0.5,
  sheen: 0.8,
  contour: 0.55,
  spectral: 0.8,
  character: 0.6,
  dynamicsOpen: 0.35,

  pointerTilt: 0.45,
  pointerFold: 0.32,
  pointerPull: 0.45,
  pointerRadius: 72,

  patchesVisible: true,
  patchOpacity: 0.5,
  patchReactivity: 0.55,
  pointerLens: true,
  patchSpeed: 0.8,
  patchBand: 0.66,
  patchTint: 0.6,

  mobileGain: 0.8,
  mobileDot: 1,
  mobilePatch: 0.6,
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
    exposure: number;
  };
  sculpt: {
    heave: number;
    heaveHz: number;
    heaveDamping: number;
    open: number;
    bow: number;
    weave: number;
    phaseVelocity: number;
    breath: number;
    sheen: number;
    contour: number;
    spectral: number;
    character: number;
    dynamicsOpen: number;
  };
  pointer: { tilt: number; fold: number; pull: number; radius: number };
  patches: {
    visible: boolean;
    opacity: number;
    reactivity: number;
    pointerLens: boolean;
    speed: number;
    band: number;
    tint: number;
  };
  phone: { gain: number; dot: number; patch: number };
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
    silkExposure: v.silk.exposure,
    heave: v.sculpt.heave,
    heaveHz: v.sculpt.heaveHz,
    heaveDamping: v.sculpt.heaveDamping,
    open: v.sculpt.open,
    bow: v.sculpt.bow,
    weave: v.sculpt.weave,
    phaseVelocity: v.sculpt.phaseVelocity,
    breath: v.sculpt.breath,
    sheen: v.sculpt.sheen,
    contour: v.sculpt.contour,
    spectral: v.sculpt.spectral,
    character: v.sculpt.character,
    dynamicsOpen: v.sculpt.dynamicsOpen,
    pointerTilt: v.pointer.tilt,
    pointerFold: v.pointer.fold,
    pointerPull: v.pointer.pull,
    pointerRadius: v.pointer.radius,
    patchesVisible: v.patches.visible,
    patchOpacity: v.patches.opacity,
    patchReactivity: v.patches.reactivity,
    pointerLens: v.patches.pointerLens,
    patchSpeed: v.patches.speed,
    patchBand: v.patches.band,
    patchTint: v.patches.tint,
    mobileGain: v.phone.gain,
    mobileDot: v.phone.dot,
    mobilePatch: v.phone.patch,
  };
}
