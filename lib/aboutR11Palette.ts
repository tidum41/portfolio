/**
 * /about track inks, authored from the real cover art in public/music/ (sampled
 * pixel by pixel, r15). Each track has one ink per theme: the halftone dots, the
 * selection gradient, the fader fill and the play LED all use it.
 *
 * Why curated instead of extracted at runtime: the canvas extractor returns the most
 * frequent mid-tone bucket, which for dark or monochrome covers is noise (Jane
 * Remover's charcoal cover fell through to a purple fallback; Calcium and Lean 4 Real
 * are pure black and white). Authored inks are faithful, deterministic and land on
 * the first frame, with no flash while the extractor runs.
 *
 *   light  dot ink on the light page: deep enough to read at small dot sizes
 *   dark   dot ink on the dark page: lifted to the cover's own light tone
 *   mono   cover is black and white: graphite in light mode, silver-chalk in dark
 */
export type R11TrackInk = {
  readonly light: string;
  readonly dark: string;
  readonly mono?: boolean;
  /** What the cover actually is, for whoever tunes these next. */
  readonly source: string;
};

export const R11_TRACK_INKS: Readonly<Record<string, R11TrackInk>> = {
  // Jane Remover, Flash in the Pan: avg #151411, saturated #554530 / #524430.
  "1": { light: "#6B5235", dark: "#B8956A", source: "charcoal + warm sepia bronze" },
  // Bladee, Noblest Strive: #b6b09d, #938071, #b1cab5, #e2e1d7.
  "2": { light: "#5E7262", dark: "#B0C6B4", source: "parchment stone + muted sage" },
  // Ecco2K, Calcium: SVG of #000000, #ffffff, #666666 only.
  "3": { light: "#3E3F3F", dark: "#D9D8D3", mono: true, source: "pure black and white" },
  // The Marías, Jupiter: #912e1b, #bc6d42, #69030b, #531b13.
  "4": { light: "#93321D", dark: "#CF7A52", source: "deep ember crimson + burnt rust" },
  // yeule, dazies: #8eaebe, #99b5bf, #5e5867.
  "5": { light: "#55707F", dark: "#9DB8C5", source: "misty slate-cyan" },
  // Yung Lean & Bladee, Hennessy & Sailor Moon: #7999e1, #a9bbdf.
  "6": { light: "#4C69AE", dark: "#98B0E4", source: "periwinkle sky" },
  // Joji, Can't Get Over You: #c9a8a1, #91655a, #5d4a45.
  "7": { light: "#875B50", dark: "#CCA79F", source: "dusty rose + clay" },
  // Playboi Carti, Lean 4 Real: #000000, #b9b9b9, #383838, no saturated pixels.
  "8": { light: "#2B2B2B", dark: "#C4C4C4", mono: true, source: "pure black and white" },
  // keshi, B.Y.S.: #c18938, #f3cb88, #e2ba78.
  "9": { light: "#94652A", dark: "#E0B673", source: "honey amber" },
};

/** Neutral ink for anything without an entry (never a random hue). */
export const R11_NEUTRAL_INK: R11TrackInk = {
  light: "#4A4A48",
  dark: "#C9C8C3",
  mono: true,
  source: "neutral",
};

export function trackInk(id: string | undefined): R11TrackInk {
  return (id && R11_TRACK_INKS[id]) || R11_NEUTRAL_INK;
}
