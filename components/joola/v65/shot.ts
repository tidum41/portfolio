/* t452u-#9: shots keep their 2x coordinate units (w, h, crops); scale = file px per unit (1.5 = a DPR 3 capture). */
export type ScaledShot = { readonly w: number; readonly h: number; readonly scale?: number };
export const fileW = (s: ScaledShot) => Math.round(s.w * (s.scale ?? 1));
export const fileH = (s: ScaledShot) => Math.round(s.h * (s.scale ?? 1));
