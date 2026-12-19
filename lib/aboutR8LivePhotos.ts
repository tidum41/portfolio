/**
 * Real concert photography shot by Mudit, previewed on /about while a mouse hovers
 * a track row or the album cover (never on touch: the album cover is the default).
 *
 * Only real, verified live photos live here, never generated or faked. Keyed by
 * ABOUT_D_TRACKS id. Ecco2K ("3"), Joji ("7") and keshi ("9") have no photo yet:
 * to add one, drop a compressed WebP in public/music/live/ and add one entry.
 *
 * Files are pre-compressed (about 294 KB for all six) and pre-mounted + decoded by
 * the player on load, so the first hover never shows an undecoded blank frame.
 */

export type AboutR8LivePhoto = {
  readonly src: string;
  /** Intrinsic pixel size. Landscape (5:4) and portrait (4:5) get their own slot. */
  readonly width: number;
  readonly height: number;
  readonly alt: string;
  /** Calibrated stage-lighting anchor tint (used before canvas color extraction settles). */
  readonly stageTint: string;
  /** object-position inside the slot (keeps the performer framed). */
  readonly focus?: string;
};

export const ABOUT_R8_LIVE_PHOTOS: Readonly<Record<string, AboutR8LivePhoto>> = {
  // Cool white LED pillars through haze.
  "1": {
    src: "/music/live/jane-remover.webp",
    width: 1200,
    height: 960,
    alt: "Jane Remover performing live, photographed by Mudit",
    stageTint: "#6F8A87",
  },
  // Blue LED wall, cold haze.
  "2": {
    src: "/music/live/bladee.webp",
    width: 1200,
    height: 960,
    alt: "Bladee performing live, photographed by Mudit",
    stageTint: "#3F6E9E",
  },
  // Icy cyan smoke.
  "4": {
    src: "/music/live/the-marias.webp",
    width: 880,
    height: 1100,
    alt: "The Marías performing live, photographed by Mudit",
    stageTint: "#4E9AAA",
  },
  // Warm amber spots with a red rim light.
  "5": {
    src: "/music/live/yeule.webp",
    width: 880,
    height: 1100,
    alt: "yeule performing live, photographed by Mudit",
    stageTint: "#C07A3A",
  },
  // Black and white: stays neutral graphite.
  "6": {
    src: "/music/live/yung-lean-bladee.webp",
    width: 1200,
    height: 960,
    alt: "Yung Lean and Bladee performing live, photographed by Mudit",
    stageTint: "#8A8A88",
  },
  // Ember orange flame bars on brick.
  "8": {
    src: "/music/live/playboi-carti.webp",
    width: 880,
    height: 1100,
    alt: "Playboi Carti performing live, photographed by Mudit",
    stageTint: "#C9662A",
    focus: "50% 30%",
  },
};
