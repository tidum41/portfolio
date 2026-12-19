/**
 * Silk halftone lattice for /about (r19).
 *
 * A relative of components/PS3Silk.tsx: an ordered square lattice of crisp
 * circular dots whose radius and opacity are driven by flowing silk strands.
 * The lattice never moves on its own; the field moves through it. Only the
 * cursor lens displaces dots. No sprites, outlines, rings or lines.
 *
 * Draw cadence belongs to useTdCanvas, which clears before every draw call, so
 * callers must paint on every call (no frame skipping of their own).
 */

import type { R11AudioBands } from "@/lib/aboutR11Audio";
import { mixRgb, rgbCss, smoothstep, type RGB } from "@/lib/aboutR11Color";

const TAU = Math.PI * 2;

/** Deterministic 0..1 hash of a lattice cell, so each dot keeps its own phase. */
export function cellHash(col: number, row: number, salt: number): number {
  let h = Math.imul(col | 0, 374761393) ^ Math.imul(row | 0, 668265263) ^ Math.imul(salt | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Slow per-dot sine, -1..1. Continuous in time: nothing ever switches on or off. */
export function dotShimmer(col: number, row: number, t: number): number {
  return Math.sin(t * (0.5 + cellHash(col, row, 2) * 0.6) + cellHash(col, row, 1) * TAU);
}

const ALPHA_STEP = 0.008;

/**
 * Collects dots by (ink, quantised alpha) and fills each group as one path, so a
 * few thousand anti-aliased circles cost a few dozen fills.
 */
export class DotBatch {
  private groups = new Map<number, number[]>();

  add(x: number, y: number, r: number, alpha: number, ink = 0): void {
    const bin = Math.round(alpha / ALPHA_STEP);
    if (bin < 1 || r < 0.2) return;
    const key = ink * 256 + Math.min(255, bin);
    let g = this.groups.get(key);
    if (!g) this.groups.set(key, (g = []));
    g.push(x, y, r);
  }

  flush(ctx: CanvasRenderingContext2D, inks: readonly RGB[]): void {
    for (const [key, g] of this.groups) {
      if (g.length === 0) continue;
      ctx.fillStyle = rgbCss(inks[Math.floor(key / 256)]);
      ctx.globalAlpha = (key % 256) * ALPHA_STEP;
      ctx.beginPath();
      for (let i = 0; i < g.length; i += 3) {
        ctx.moveTo(g[i] + g[i + 2], g[i + 1]);
        ctx.arc(g[i], g[i + 1], g[i + 2], 0, TAU);
      }
      ctx.fill();
      g.length = 0;
    }
    ctx.globalAlpha = 1;
  }
}

/** Radius as a fraction of the half pitch: fine pinpoint dust up to a dense core. */
export function dotRadius(pitch: number, tone: number, dustTail: number): number {
  const rMin = 0.14 + 0.16 * dustTail;
  return pitch * 0.5 * (rMin + (0.94 - rMin) * Math.max(0, Math.min(1, tone)));
}

/** [centre v, amplitude, frequency, speed, gain, crisp side (1 above, -1 below)] */
const STRANDS = [
  [0.27, 0.1, 3.0, 0.85, 0.92, 1],
  [0.43, 0.13, 4.1, 1.05, 0.62, -1],
  [0.6, 0.09, 5.2, 1.3, 1.0, 1],
  [0.74, 0.075, 3.6, 0.7, 0.55, -1],
] as const;

/**
 * Four flowing silk strands at normalised (u, v), 0..1. As in PS3Silk each sheet
 * is asymmetric: it gathers quickly on one side and trails off on the other.
 */
export function silkDensity(u: number, v: number, phase: number, seed: number): number {
  let empty = 1;
  for (let s = 0; s < STRANDS.length; s++) {
    const [cy, amp, freq, spd, gain, side] = STRANDS[s];
    const curve =
      cy +
      amp * Math.sin(u * freq + phase * spd + seed + s * 1.9) +
      0.035 * Math.cos(u * freq * 1.65 - phase * 0.55 + seed * 1.4 + s);
    const dv = v - curve;
    const swell = 0.8 + 0.3 * Math.sin(u * 2.4 - phase * 0.6 + s * 2.1 + seed);
    const sigma = (dv * side < 0 ? 0.048 : 0.125) * swell;
    empty *= 1 - gain * Math.exp(-(dv * dv) / (sigma * sigma));
  }
  return 1 - empty;
}

/**
 * The player's silk: diagonal, domain-warped sheets in px (relative to the cover
 * centre), so crests cross the cover's edges instead of running along them. Same
 * asymmetry as the page strands: a quick gather, then a long trail. 0..1.
 */
export function haloRibbons(dx: number, dy: number, phase: number): number {
  const warp = 17 * Math.sin(dx * 0.027 + phase * 0.8) + 9 * Math.sin((dx - dy) * 0.043 - phase * 0.55);
  const sheet = (along: number, period: number) => {
    const f = along / period;
    const d = f - Math.floor(f) - 0.5;
    const sigma = d < 0 ? 0.11 : 0.27;
    return Math.exp(-(d * d) / (sigma * sigma));
  };
  const a = sheet(dy + dx * 0.55 + warp - phase * 14, 58);
  const b = sheet(dy - dx * 0.9 - warp * 0.7 + phase * 9, 93);
  return 1 - (1 - 0.95 * a) * (1 - 0.55 * b);
}

/**
 * Soft, irregular falloff around the cover (or photo). Distance is mostly measured
 * from an ellipse, so corners recede, and the reach breathes slowly with angle, so
 * the outline never settles into a square. `dx`, `dy` are from the cover centre.
 */
export function haloEnvelope(
  dx: number,
  dy: number,
  hw: number,
  hh: number,
  reach: number,
  phase: number,
): number {
  const boxDist = Math.hypot(Math.max(0, Math.abs(dx) - hw), Math.max(0, Math.abs(dy) - hh));
  const roundDist = Math.max(0, Math.hypot(dx / hw, dy / hh) - 1.06) * Math.sqrt(hw * hh);
  const a = Math.atan2(dy, dx);
  const lobe =
    1 +
    0.3 * Math.sin(2 * a + phase * 0.5 + 0.8) +
    0.22 * Math.sin(3 * a - phase * 0.35 + 2.1) +
    0.14 * Math.sin(5 * a + phase * 0.6);
  return Math.exp(-Math.pow((0.3 * boxDist + 0.7 * roundDist) / (reach * lobe), 1.8));
}

/** Eased cursor lens (PS3Silk's point pull): peaks at `pull` px, no ripples. */
export function lensOffset(
  p: DustPointer,
  x: number,
  y: number,
  radius: number,
  pull: number,
): [number, number] {
  const dx = p.x - x;
  const dy = p.y - y;
  const k = (Math.exp(-(dx * dx + dy * dy) / (radius * radius)) * pull * p.active) / (radius * 0.4289);
  return [dx * k, dy * k];
}

/**
 * Career easter egg: a 5-row keyboard as dot density only, with a wide sparse
 * gap in the bottom row for the spacebar. Narrow patches carry fewer columns so
 * keys stay resolvable on the lattice.
 */
export function keyboardDensityField(u: number, v: number, narrow: boolean): number {
  const cx = u - 0.5;
  const cy = v - 0.52;
  const cos = 0.9945;
  const sin = -0.1045;
  const lx = cx * cos - cy * sin;
  const ly = cx * sin + cy * cos;

  const env = Math.exp(-Math.pow(lx / 0.34, 6)) * Math.exp(-Math.pow(ly / 0.24, 6));
  if (env < 0.01) return 0;

  const rowStep = 0.082;
  const r = Math.round(ly / rowStep) + 2;
  if (r < 0 || r > 4) return 0;
  const dy = ly - (r - 2) * rowStep;
  const rowEnv = Math.exp(-(dy * dy) / (2 * 0.021 * 0.021));

  if (r === 4) {
    const mods = Math.exp(-Math.pow((Math.abs(lx) - 0.235) / 0.055, 4));
    return mods * rowEnv * env;
  }

  const cols = (narrow ? [7, 7, 6, 6] : [10, 9, 9, 8])[r];
  const span = 0.56;
  const step = span / (cols - 1);
  const localU = lx + span * 0.5 - (r % 2) * 0.014;
  const nearest = Math.max(0, Math.min(cols - 1, Math.round(localU / step)));
  const dx = (localU - nearest * step) / (step * 0.3);
  return Math.exp(-dx * dx) * rowEnv * env;
}

/**
 * Intro easter egg: The Marías moon as a crescent of negative space, inside a
 * broad soft gathering of dots. Computed in px so it stays round at any size.
 * Returns { absence: 0..1 (1 = crescent void), halo: 0..1 (denser surround) }.
 */
export function mariasCrescentField(
  x: number,
  y: number,
  w: number,
  h: number,
): { absence: number; halo: number } {
  const R = Math.min(w, h) * 0.24;
  const dx = x - w * 0.57;
  const dy = y - h * 0.48;
  const d = Math.hypot(dx, dy);
  const disc = 1 - smoothstep(R * 0.84, R * 1.12, d);
  const cut = 1 - smoothstep(R * 0.7, R * 1.02, Math.hypot(dx - R * 0.5, dy + R * 0.2));
  return { absence: disc * (1 - cut), halo: Math.exp(-Math.pow(d / (R * 1.55), 4)) };
}

/**
 * Organic patch dissolution mask. The outline is an ellipse whose radius wanders
 * with angle (always inside the canvas, so no edge is ever cut), and `quietSide`
 * fades early so page copy stays crisp. Callers scale dot size by it as well as
 * opacity, so the lattice thins to nothing instead of ending at a border.
 */
export function patchEnvelope(u: number, v: number, quietSide: "left" | "right", seed: number): number {
  const dx = (u - 0.5) * 2;
  const dy = (v - 0.5) * 2;
  const a = Math.atan2(dy, dx);
  const edge = 0.8 + 0.11 * Math.sin(2 * a + seed) + 0.07 * Math.sin(3 * a + seed * 2.3) + 0.04 * Math.sin(7 * a - seed);
  const radial = 1 - smoothstep(edge * 0.08, edge, Math.hypot(dx, dy));
  // The quiet side wavers too, so it never reads as a straight cut.
  const wu = u + 0.07 * Math.sin(v * 8 + seed);
  const quiet =
    quietSide === "left"
      ? smoothstep(0.04, 0.4, wu)
      : 1 - smoothstep(0.56, 0.96, wu);
  return radial * quiet;
}

/** Pointer lens state (eased attraction toward cursor, zero ripples). */
export type DustPointer = {
  /** Target cursor position in canvas CSS px. */
  tx: number;
  ty: number;
  /** Smoothed cursor position. */
  x: number;
  y: number;
  /** 0..1 active presence. */
  active: number;
  inside: boolean;
  /** Dwell time in seconds while cursor lingers over the patch (for subtle egg reveal). */
  dwell: number;
};

export function createDustPointer(): DustPointer {
  return { tx: 0, ty: 0, x: 0, y: 0, active: 0, inside: false, dwell: 0 };
}

export function stepDustPointer(p: DustPointer, dt: number): void {
  const target = p.inside ? 1 : 0;
  const k = 1 - Math.exp(-dt * (p.inside ? 6.5 : 3.2));
  p.active += (target - p.active) * k;
  if (p.inside) {
    const moveK = 1 - Math.exp(-dt * 9);
    p.x += (p.tx - p.x) * moveK;
    p.y += (p.ty - p.y) * moveK;
    p.dwell = Math.min(4, p.dwell + dt);
  } else {
    p.dwell = Math.max(0, p.dwell - dt * 1.4);
  }
}

/** Smoothed calm audio state for the player halftone field (settles over ~3s on pause). */
export type DustAudioState = {
  bass: number;
  level: number;
  treble: number;
  active: number;
};

export function createDustAudio(): DustAudioState {
  return { bass: 0, level: 0, treble: 0, active: 0 };
}

export function stepDustAudio(
  s: DustAudioState,
  bands: R11AudioBands,
  dt: number,
  gain: number,
  reactive: boolean,
  reduced: boolean,
): void {
  const enabled = reactive && !reduced ? bands.playing : 0;
  const targetBass = enabled * Math.min(1.3, bands.bass) * gain;
  const targetLevel = enabled * Math.min(1.3, bands.level) * gain;
  const targetTreble = enabled * Math.min(1.3, bands.treble) * gain;

  // Calm rise, slow ~2.8s settle when paused so the dots never snap dead.
  const riseK = 1 - Math.exp(-dt * 3.8);
  const settleK = 1 - Math.exp(-dt * 0.95);

  s.bass += (targetBass - s.bass) * (targetBass > s.bass ? riseK : settleK);
  s.level += (targetLevel - s.level) * (targetLevel > s.level ? riseK : settleK);
  s.treble += (targetTreble - s.treble) * (targetTreble > s.treble ? riseK : settleK);
  s.active += (enabled - s.active) * (enabled > s.active ? riseK : settleK);
}

/**
 * Spatial edge color sampler for the album cover.
 * Samples 8 angular edge sectors around the cover's perimeter onto a 16x16 offscreen
 * canvas so dots around each side of the cover inherit the true local edge
 * color (falling back smoothly to `fallbackRgb` while decoding or if unavailable).
 */
const EDGE_SECTORS = 8;
const edgeColorCache = new Map<string, RGB[]>();
const edgeColorLoading = new Set<string>();

export function getCoverEdgeColors(src: string, fallbackRgb: RGB): RGB[] {
  const cached = edgeColorCache.get(src);
  if (cached) return cached;

  if (typeof window !== "undefined" && src && !edgeColorLoading.has(src)) {
    edgeColorLoading.add(src);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = 16;
        c.height = 16;
        const ctx = c.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, 16, 16);
        const data = ctx.getImageData(0, 0, 16, 16).data;

        const sums = Array.from({ length: EDGE_SECTORS }, () => [0, 0, 0, 0]);
        for (let y = 0; y < 16; y++) {
          for (let x = 0; x < 16; x++) {
            // Only perimeter pixels (outer 3px ring of the 16x16 sample)
            if (x >= 3 && x <= 12 && y >= 3 && y <= 12) continue;
            const ang = Math.atan2(y - 7.5, x - 7.5);
            const norm = ((ang + TAU) % TAU) / TAU;
            const idx = Math.floor(norm * EDGE_SECTORS) % EDGE_SECTORS;
            const off = (y * 16 + x) * 4;
            sums[idx][0] += data[off];
            sums[idx][1] += data[off + 1];
            sums[idx][2] += data[off + 2];
            sums[idx][3] += 1;
          }
        }

        const palette: RGB[] = sums.map(([r, g, b, n]) => {
          if (n === 0) return fallbackRgb;
          return [r / n, g / n, b / n];
        });
        edgeColorCache.set(src, palette);
      } catch {
        // Ignore tainted canvas; keep authored palette fallback
      } finally {
        edgeColorLoading.delete(src);
      }
    };
    img.onerror = () => {
      edgeColorLoading.delete(src);
    };
    img.src = src;
  }

  return Array.from({ length: EDGE_SECTORS }, () => fallbackRgb);
}

/**
 * Ensures edge colors stay legible and refined on dark (#101214) or light (#FBFBFB)
 * backgrounds by blending gently with the authored track palette and lifting overly
 * dark samples on dark mode (or dampening blown-out white on light mode).
 */
export function refineDustColor(
  edgeRgb: RGB,
  authoredRgb: RGB,
  dark: boolean,
  coverColorMix: number,
): RGB {
  const mixed = mixRgb(authoredRgb, edgeRgb, Math.max(0, Math.min(1, coverColorMix)));
  const luma = 0.2126 * mixed[0] + 0.7152 * mixed[1] + 0.0722 * mixed[2];
  if (dark && luma < 72) {
    // Lift very dark cover edges slightly so they read on #101214
    const t = smoothstep(0, 72, 72 - luma) * 0.52;
    return mixRgb(mixed, [196, 192, 184], t);
  }
  if (!dark && luma > 188) {
    // Warm-mute near-white cover edges on #FBFBFB so they stay visible without dirtiness
    const t = smoothstep(0, 68, luma - 188) * 0.55;
    return mixRgb(mixed, [104, 98, 92], t);
  }
  return mixed;
}

export { EDGE_SECTORS };
