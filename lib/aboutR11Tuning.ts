/**
 * /about Trash Machine tuning (r17).
 *
 * The defaults below ARE the design. The DialKit 3 panel on /about
 * (components/AboutR11Dial.tsx, internal only) edits a live copy so Mudit can
 * tune by eye; chosen values get copied back here. Hosts: the page patches
 * (components/AboutHalftonePatches.tsx) and the player halo
 * (components/AboutAlbumHalftone.tsx), both printed by
 * lib/aboutR17TrashMachine.ts.
 */

import type { InkInfill, InkStyle } from "@/lib/aboutR17TrashMachine";

export type R17SubjectChoice =
  | "auto"
  | "keyboard-blueprint"
  | "gskt-00"
  | "the-marias"
  | "london"
  | "getty-villa"
  | "table-tennis"
  | "sf-christmas"
  | "silk-wave";

export type R17PresetId =
  | "trash-machine"
  | "technical-outline"
  | "heavy-stamp"
  | "keyboard-echo"
  | "whisper-ambient";

export type R11Tuning = {
  // ── Audio analysis (lib/aboutR11Audio.ts)
  gain: number;
  bassGain: number;
  midGain: number;
  trebleGain: number;
  attackMs: number;
  releaseMs: number;
  reactive: boolean;
  contrast: number;
  fluxGain: number;
  kickThreshold: number;
  kickDecayMs: number;
  snapThreshold: number;

  // ── Print
  infill: InkInfill;
  /** Share of the ink blended into --color-bg (0.8 = 80% ambient). */
  ambientBlend: number;
  gooey: boolean;
  inkBleed: number;
  stampThreshold: number;
  inkCrispness: number;
  pitch: number;
  dotScale: number;
  outlineMix: number;
  outlineWidth: number;
  toneRange: [number, number];

  // ── Page patches
  patchesVisible: boolean;
  autoMorph: boolean;
  morphSpeed: number;
  subject: R17SubjectChoice;
  /** Picked or uploaded image URL; "" = off. Overrides `subject`. */
  customImage: string;
  patchOpacity: number;
  /** Bumped by the "Morph to next subject" action. */
  morphStep: number;

  // ── Player and interaction
  /** How strongly bass pushes dots into each other. */
  bassMelt: number;
  cursorReveal: boolean;
  cursorRadius: number;
  /** Share of the album ink (the rest is warm neutral). */
  coverTint: number;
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

  infill: "mixed",
  ambientBlend: 0.8,
  gooey: true,
  inkBleed: 2.6,
  stampThreshold: 0.5,
  inkCrispness: 0.86,
  pitch: 8,
  dotScale: 1,
  outlineMix: 0.5,
  outlineWidth: 0.95,
  toneRange: [18, 86],

  patchesVisible: true,
  autoMorph: true,
  morphSpeed: 1,
  subject: "auto",
  customImage: "",
  patchOpacity: 1,
  morphStep: 0,

  bassMelt: 0.6,
  cursorReveal: true,
  cursorRadius: 108,
  coverTint: 0.85,
};

/** The print parameters each preset sets. Everything stays editable afterwards. */
export type R17Preset = {
  infill: InkInfill;
  ambientBlend: number;
  gooey: boolean;
  inkBleed: number;
  stampThreshold: number;
  inkCrispness: number;
  pitch: number;
  dotScale: number;
  outlineMix: number;
  outlineWidth: number;
  toneRange: [number, number];
  subject: R17SubjectChoice;
  morphSpeed: number;
};

const pickPreset = (t: R11Tuning): R17Preset => ({
  infill: t.infill,
  ambientBlend: t.ambientBlend,
  gooey: t.gooey,
  inkBleed: t.inkBleed,
  stampThreshold: t.stampThreshold,
  inkCrispness: t.inkCrispness,
  pitch: t.pitch,
  dotScale: t.dotScale,
  outlineMix: t.outlineMix,
  outlineWidth: t.outlineWidth,
  toneRange: t.toneRange,
  subject: t.subject,
  morphSpeed: t.morphSpeed,
});

const BASE = pickPreset(R11_TUNING_DEFAULTS);

export const R17_PRESETS: Record<R17PresetId, R17Preset> = {
  "trash-machine": BASE,
  "technical-outline": {
    ...BASE,
    ambientBlend: 0.72,
    inkBleed: 1.6,
    stampThreshold: 0.56,
    inkCrispness: 1,
    pitch: 8.5,
    outlineMix: 0.82,
    outlineWidth: 0.75,
    toneRange: [14, 90],
  },
  "heavy-stamp": {
    ...BASE,
    ambientBlend: 0.82,
    inkBleed: 5.4,
    stampThreshold: 0.3,
    inkCrispness: 0.8,
    pitch: 8.5,
    dotScale: 1.14,
    outlineMix: 0.22,
    outlineWidth: 1.2,
    toneRange: [22, 76],
  },
  "keyboard-echo": {
    ...BASE,
    ambientBlend: 0.76,
    inkBleed: 1.9,
    stampThreshold: 0.52,
    pitch: 6.5,
    outlineMix: 0.56,
    outlineWidth: 0.8,
    toneRange: [12, 80],
    subject: "keyboard-blueprint",
  },
  "whisper-ambient": {
    ...BASE,
    ambientBlend: 0.9,
    inkBleed: 2.6,
    pitch: 9.5,
    dotScale: 0.9,
    outlineMix: 0.6,
    outlineWidth: 0.8,
    toneRange: [22, 92],
    morphSpeed: 0.6,
  },
};

/** The engine's view of the tuning. */
export function inkStyle(t: R11Tuning): InkStyle {
  return {
    infill: t.infill,
    outlineMix: t.outlineMix,
    outlineWidth: t.outlineWidth,
    dotScale: t.dotScale,
    gooey: t.gooey,
    bleed: t.inkBleed,
    threshold: t.stampThreshold,
    crispness: t.inkCrispness,
    time: 0,
  };
}
