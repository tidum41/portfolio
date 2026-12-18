/**
 * Real concert photography shot by Mudit, previewed on /about while a mouse hovers a
 * track row (never on touch, never on selection: the album cover is the default).
 *
 * Only real, verified live photos live here — never generated or faked.
 * To add any of the 6 remaining photographed artists later (Jane Remover, Bladee,
 * yeule, Yung Lean & Bladee, Joji, keshi), drop the photo in public/music/live/
 * and add one entry keyed by ABOUT_D_TRACKS id.
 */

export type AboutR8LivePhoto = {
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly alt: string;
  /** Calibrated stage-lighting anchor tint (used immediately before canvas color extraction settles). */
  readonly stageTint: string;
};

export const ABOUT_R8_LIVE_PHOTOS: Readonly<Record<string, AboutR8LivePhoto>> = {
  "4": {
    src: "/music/live/the-marias.webp",
    width: 1760,
    height: 2200,
    alt: "The Marías performing live, photographed by Mudit",
    stageTint: "#3D92A8",
  },
  "8": {
    src: "/music/live/playboi-carti.webp",
    width: 1760,
    height: 2200,
    alt: "Playboi Carti performing live, photographed by Mudit",
    stageTint: "#C9662A",
  },
};
