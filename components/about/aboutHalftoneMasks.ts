// Mask-only copies + clone-inner strings for About-page icon halftone morphs.
// Matches the exact Feather stroke weight (2px on 24x24 viewBox) used by
// ThemeToggle.tsx and components/halftoneIconMasks.ts.

export const CAMERA_CLONE_INNER =
  `<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" />`;

export const CAMERA_MASK_SVG =
  `<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${CAMERA_CLONE_INNER}</svg>`;

export const PLAY_CLONE_INNER =
  `<polygon points="6 4 20 12 6 20 6 4" />`;

export const PLAY_MASK_SVG =
  `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${PLAY_CLONE_INNER}</svg>`;

export const PAUSE_CLONE_INNER =
  `<line x1="8" y1="5" x2="8" y2="19" /><line x1="16" y1="5" x2="16" y2="19" />`;

export const PAUSE_MASK_SVG =
  `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${PAUSE_CLONE_INNER}</svg>`;

/** Shared calm halftone parameters matching the site's nav halftone system. */
export const ABOUT_TEXT_HALFTONE_DK = {
  enabled: true,
  dotShape: {
    dotSpacing: 2.6,
    dotSize: 1.4,
    sizeContrast: 0.85,
    minVisibility: 0.05,
    gridShiftX: 0,
    gridShiftY: 0,
  },
  ripple: {
    rippleRandomness: 0.35,
    rippleOutward: true,
    rippleSpread: 0.42,
  },
  meltEffect: {
    extraSoftness: 0,
    blurStrength: 0.32,
    meltPeakTiming: 0.45,
    dotOverlapAmount: 1.22,
    edgeSharpness: 14,
    fusionTightness: 7,
    textMeltDuration: 0.4,
  },
  bouncePhysics: {
    activateSpeed: 150,
    activateSmoothness: 15,
    settleSpeed: 40,
    settleWobbleControl: 12,
  },
  showHideSpeed: {
    showDurationMs: 250,
    hideDurationMs: 250,
    slowMotion: 1,
  },
} as const;

export const ABOUT_ICON_HALFTONE_DK = {
  ...ABOUT_TEXT_HALFTONE_DK,
  dotShape: {
    dotSpacing: 2.5,
    dotSize: 1.35,
    sizeContrast: 0.85,
    minVisibility: 0.04,
    gridShiftX: 0,
    gridShiftY: 0,
  },
  showHideSpeed: {
    showDurationMs: 220,
    hideDurationMs: 250,
    slowMotion: 1,
  },
} as const;
