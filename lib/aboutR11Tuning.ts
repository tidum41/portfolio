/**
 * /about perforated-plate tuning (r16).
 *
 * The defaults below ARE the design. The DialKit 3 panel on /about
 * (components/AboutR11Dial.tsx, internal only) edits a live copy so Mudit can tune
 * by eye, then copy the chosen values back here. Every field maps to one real
 * parameter: the analysis in lib/aboutR11Audio.ts, the shared plate engine in
 * lib/aboutR16Plate.ts, and its two hosts (the album plate in
 * components/AboutAlbumHalftone.tsx and the page patches in
 * components/AboutHalftonePatches.tsx).
 *
 * Direction B (Braun speaker grille + Nothing Glyph Matrix) under Direction A's
 * Metro constraints: one fixed orthogonal lattice, rectangular cover-aligned
 * falloff, quantized apertures, Fluent Reveal under the pointer. At rest it is an
 * architectural whisper in --color-bg; it only opens a little when music plays.
 */

export type R11Tuning = {
  // ── Audio (Math + Lag CHOP)
  /** Master reactivity gain applied to every band. */
  gain: number;
  bassGain: number;
  midGain: number;
  trebleGain: number;
  /** Analyser envelope attack / release, ms. */
  attackMs: number;
  releaseMs: number;
  /** Audio reactivity on/off (off = the plate stays at rest). */
  reactive: boolean;
  /** Contrast curve exponent: quiet passages sink, peaks open up (1 = linear). */
  contrast: number;
  /** Spectral flux (onset sharpness) gain. */
  fluxGain: number;

  // ── Transient detection
  kickThreshold: number;
  kickDecayMs: number;
  snapThreshold: number;

  // ── Plate lattice (shared: album + patches). Never rotates, never re-lays out.
  /** Grid pitch, CSS px (desktop). The cover is snapped to a whole number of cells. */
  pitch: number;
  /** Grid pitch on phones, CSS px. */
  mobilePitch: number;
  /** Resting aperture radius at the outer / inner ring, px. */
  idleDotMin: number;
  idleDotMax: number;
  /** Resting opacity at the inner ring (decays to 0 at the boundary). */
  idleAlpha: number;
  /** Very slow idle opacity breath, fraction of idleAlpha (6s period). */
  breath: number;

  // ── Album plate
  /** Rings drawn beside the cover (left / right) on desktop. Never reaches the list. */
  reachX: number;
  /** Rings drawn above / below the cover on desktop. */
  reachY: number;
  /** Rings per side on phones. */
  mobileReach: number;
  /** Largest aperture radius at the inner ring while playing, px. */
  openDot: number;
  /** Extra inner-ring opacity at full aperture. */
  openAlpha: number;
  /** Aperture quantization step, px (Game Boy steps, smoothed). */
  apertureStep: number;
  /** Smoothing of each quantized step, ms. */
  apertureSmoothMs: number;
  /** Bass -> aperture attack / release, ms (calm, never twitchy). */
  bassAttackMs: number;
  bassReleaseMs: number;
  /** Mids push the opening outward through the plate (pressure propagation). */
  propagation: number;
  /** Per-edge spectrum texture: bass at the middle of each edge, highs toward corners. */
  spectral: number;
  /** Treble lifts the outer rings by one opacity step. */
  trebleStep: number;
  /** Bass compresses the pitch next to the cover, px of warp (no rotation). */
  warpPx: number;
  /** Crisp necks between adjacent inner-ring dots that peak together. */
  bridges: boolean;
  /** Both dots must reach this fraction of openDot before a neck forms. */
  bridgeThreshold: number;
  /** Share of the cover ink on the inner ring (outer rings fall to neutral ink). */
  coverTint: number;

  // ── Pointer (Fluent Reveal; fine pointers only)
  revealRadius: number;
  /** Opacity lift at the pointer. */
  revealAlpha: number;
  /** Aperture lift at the pointer, px. */
  revealDot: number;
  /** Maximum lean toward the pointer, px. */
  revealLean: number;

  // ── Page patches (same plate, quieter)
  patchesVisible: boolean;
  /** Patch plateau opacity at rest. */
  patchOpacity: number;
  /** Patch resting aperture radius, px. */
  patchDot: number;
  /** Rectangular edge feather, in cells. */
  patchFeather: number;
  /** Sympathetic aperture pulse with the music (0 = still). */
  patchPulse: number;
  /** Fluent Reveal inside the patches. */
  patchReveal: boolean;
  /** Share of the album ink in the patches (rest is warm neutral). */
  patchTint: number;

  // ── Phone (<= 780px)
  /** Audio gain on phones. */
  mobileGain: number;
  /** Album plate opacity on phones. */
  mobileAlpha: number;
  /** Patch opacity on phones. */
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

  pitch: 12,
  mobilePitch: 11,
  idleDotMin: 1,
  idleDotMax: 1.6,
  idleAlpha: 0.12,
  breath: 0.12,

  reachX: 2,
  reachY: 4,
  mobileReach: 3,
  openDot: 2.8,
  openAlpha: 0.16,
  apertureStep: 0.3,
  apertureSmoothMs: 160,
  bassAttackMs: 90,
  bassReleaseMs: 420,
  propagation: 1,
  spectral: 0.45,
  trebleStep: 0.03,
  warpPx: 2.4,
  bridges: true,
  bridgeThreshold: 0.86,
  coverTint: 0.6,

  revealRadius: 136,
  revealAlpha: 0.12,
  revealDot: 0.35,
  revealLean: 2,

  patchesVisible: true,
  patchOpacity: 0.09,
  patchDot: 1.35,
  patchFeather: 4,
  patchPulse: 0.5,
  patchReveal: true,
  patchTint: 0.25,

  mobileGain: 0.7,
  mobileAlpha: 0.85,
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
  plate: {
    pitch: number;
    mobilePitch: number;
    idleDotMin: number;
    idleDotMax: number;
    idleAlpha: number;
    breath: number;
  };
  album: {
    reachX: number;
    reachY: number;
    mobileReach: number;
    coverTint: number;
  };
  aperture: {
    openDot: number;
    openAlpha: number;
    step: number;
    smooth: number;
    bassAttack: number;
    bassRelease: number;
    propagation: number;
    spectral: number;
    trebleStep: number;
    warp: number;
    bridges: boolean;
    bridgeThreshold: number;
  };
  reveal: { radius: number; alpha: number; dot: number; lean: number };
  patches: {
    visible: boolean;
    opacity: number;
    dot: number;
    feather: number;
    pulse: number;
    reveal: boolean;
    tint: number;
  };
  phone: { gain: number; alpha: number; patch: number };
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
    pitch: v.plate.pitch,
    mobilePitch: v.plate.mobilePitch,
    idleDotMin: v.plate.idleDotMin,
    idleDotMax: v.plate.idleDotMax,
    idleAlpha: v.plate.idleAlpha,
    breath: v.plate.breath,
    reachX: v.album.reachX,
    reachY: v.album.reachY,
    mobileReach: v.album.mobileReach,
    coverTint: v.album.coverTint,
    openDot: v.aperture.openDot,
    openAlpha: v.aperture.openAlpha,
    apertureStep: v.aperture.step,
    apertureSmoothMs: v.aperture.smooth,
    bassAttackMs: v.aperture.bassAttack,
    bassReleaseMs: v.aperture.bassRelease,
    propagation: v.aperture.propagation,
    spectral: v.aperture.spectral,
    trebleStep: v.aperture.trebleStep,
    warpPx: v.aperture.warp,
    bridges: v.aperture.bridges,
    bridgeThreshold: v.aperture.bridgeThreshold,
    revealRadius: v.reveal.radius,
    revealAlpha: v.reveal.alpha,
    revealDot: v.reveal.dot,
    revealLean: v.reveal.lean,
    patchesVisible: v.patches.visible,
    patchOpacity: v.patches.opacity,
    patchDot: v.patches.dot,
    patchFeather: v.patches.feather,
    patchPulse: v.patches.pulse,
    patchReveal: v.patches.reveal,
    patchTint: v.patches.tint,
    mobileGain: v.phone.gain,
    mobileAlpha: v.phone.alpha,
    mobilePatch: v.phone.patch,
  };
}
