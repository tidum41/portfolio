/**
 * Recording stages for the /dialogue demos (app/dialogue/motion, scripts/record-dialogue-motion.mjs).
 * P16, one visual system: every panel renders at zoom 1.0 (the real 423px chat panel) with a 56px well gutter on
 * every side. 56px also clears the play button (44px at an 8px inset). Stages are 1:1; the annotated still is
 * 4:3 with a 176px right gutter that holds the note. First try and kept share one stage so they read as before and after.
 */
export const STAGE_PANEL_W = 423;
export const STAGE_GUTTER = 56;
export const STAGE_NOTE_GUTTER = 176;
/** P16 round 3: phone takes are cropped to the card (no gutter, no notes). A 320px panel shown about 358px wide keeps
 *  the smallest 12px product text at 12px or more on a 390px screen. */
export const MOBILE_PANEL_W = 320;
export const MOBILE_PANEL_H = 520;
/** The 640px well over the 535px recording stage: the scale every desktop recording plays at. Rebuild2 D3. */
export const RECORDING_SCALE = 640 / (STAGE_PANEL_W + 2 * STAGE_GUTTER);
/** Extra panel height for a stage whose content would otherwise run past the card (the picker holds a composer
 *  with its depth chips under the answer, and Round 16's quotes line names the group on a second line, so no UI is cropped).
 *  Desktop and phone differ. */
/* Round 1211 fix 1: hero +20 for the subtitle row (543 to 563). */
const EXTRA_H: Partial<Record<string, { d: number; m: number }>> = { picker: { d: 4, m: -28 }, toggles: { d: 80, m: 96 }, hero: { d: 140, m: 180 }, side: { d: 24, m: 24 }, clip: { d: 24, m: 24 }, every: { d: 24, m: 24 } };

export const STAGES = {
  hero: { shape: "square", tone: "solution", note: false },
  side: { shape: "square", tone: "solution", note: false },
  clip: { shape: "square", tone: "solution", note: false },
  before: { shape: "wide", tone: "problem", note: true },
  every: { shape: "square", tone: "problem", note: false },
  picker: { shape: "square", tone: "problem", note: false },
  toggles: { shape: "square", tone: "solution", note: false },
  thin: { shape: "square", tone: "system", note: false },
} as const;
export type MotionDemo = keyof typeof STAGES;
export const MOTION_DEMOS = Object.keys(STAGES) as MotionDemo[];
/** Frame geometry in css px. Square: 535 x 535. Wide (annotated): 655 x 491, 4:3. */
export function stageBox(d: MotionDemo, mobile = false) {
  const extra = EXTRA_H[d];
  if (mobile) { const h = MOBILE_PANEL_H + (extra?.m ?? 0); return { w: MOBILE_PANEL_W, h, top: 0, panelH: h, note: false, panelW: MOBILE_PANEL_W }; }
  const note = STAGES[d].note;
  const w = STAGE_GUTTER + STAGE_PANEL_W + (note ? STAGE_NOTE_GUTTER : STAGE_GUTTER);
  const h = (STAGES[d].shape === "square" ? w : Math.round((w * 3) / 4)) + (extra?.d ?? 0);
  return { w, h, top: STAGE_GUTTER, panelH: h - 2 * STAGE_GUTTER, note, panelW: STAGE_PANEL_W };
}

const FILES: Record<string, MotionDemo> = {
  "live-hero-ask": "hero", "live-hero-held": "hero", "live-side": "side", "live-side-held": "side", "live-clip": "clip", "variant-before-full": "before",
  "variant-every-full": "every", "variant-picker-full": "picker", "variant-toggles-full": "toggles", "live-thin": "thin",
};
/** CSS aspect-ratio of a recording, from its file name, so the video box always matches the take (no crop, no letterbox). */
export function recordingAspect(src: string): string | undefined {
  const raw = src.split("/").pop()?.replace(/(-dark)?\.(mp4|jpg)$/, "") ?? "";
  const mobile = raw.endsWith("-m");
  const d = FILES[raw.replace(/-m$/, "")];
  if (!d) return undefined;
  const b = stageBox(d, mobile);
  return `${b.w} / ${b.h}`;
}
