/**
 * Shared perforated-plate engine for /about (r16).
 *
 * One grammar, two hosts: the album plate (components/AboutAlbumHalftone.tsx) and
 * the page patches (components/AboutHalftonePatches.tsx). Both draw the same thing:
 * a fixed, strictly orthogonal lattice of round apertures, like a Braun speaker
 * grille or a Nothing Glyph Matrix, blended into --color-bg.
 *
 * Rules (Direction B under Direction A's Metro constraints):
 *   - The lattice never rotates, never re-lays out, never ripples. Hosts only set
 *     per-dot targets: aperture radius, opacity, ink tone and a small offset.
 *   - Apertures move in quantized steps (Game Boy tonal quantization), and each
 *     step is smoothed over ~160ms so it reads as a manufactured display, never a
 *     cheap LED toy.
 *   - Gooey necks are a coverage event: drawn as crisp tapered bridges between two
 *     orthogonal neighbours only when both are already near full aperture. No blur
 *     filter anywhere; necks share a fill path with their dots, so the union is one
 *     clean shape with no double-alpha seam.
 *   - Dots are batched by (ink tone, opacity level): one fill() per batch.
 */

import { R11_SPECTRUM_BANDS, type R11AudioBands } from "@/lib/aboutR11Audio";
import { smoothstep } from "@/lib/aboutR11Color";
import type { R11Tuning } from "@/lib/aboutR11Tuning";

const TAU = Math.PI * 2;
/** Opacity levels per ink tone. */
const LEVELS = 24;
/** Ink tones a host may use (inner ring, middle, outer, ...). */
export const PLATE_TONES = 4;
/** Idle breath period, s. */
const BREATH_PERIOD = 6;

// ─────────────────────────────────────────────────────────────────────────────
// Audio: analyser envelopes -> calm plate pressure
// ─────────────────────────────────────────────────────────────────────────────

export type PlateAudio = {
  /** Bass pressure (calm attack / release from tuning). */
  bass: number;
  /** Mids: how far the opening propagates outward. */
  mid: number;
  /** Treble: outer-ring opacity step. */
  treble: number;
  level: number;
  /** Smoothed spectrum, low -> high. */
  spec: Float32Array;
  /** Running clock for the idle breath, s. */
  t: number;
};

export function createPlateAudio(seed = 0): PlateAudio {
  return {
    bass: 0,
    mid: 0,
    treble: 0,
    level: 0,
    spec: new Float32Array(R11_SPECTRUM_BANDS),
    t: seed * BREATH_PERIOD,
  };
}

const easeAR = (cur: number, tgt: number, dt: number, up: number, down: number) =>
  cur + (tgt - cur) * (1 - Math.exp(-dt / Math.max(0.001, tgt > cur ? up : down)));

/** Advance the plate's audio state one frame. `gain` scales every term. */
export function stepPlateAudio(
  a: PlateAudio,
  bands: R11AudioBands,
  dt: number,
  tune: R11Tuning,
  gain: number,
  reduced: boolean,
) {
  if (dt <= 0) return;
  a.t += dt;
  const g = (reduced ? 0 : bands.playing) * gain;
  const up = Math.max(10, tune.bassAttackMs) / 1000;
  const down = Math.max(20, tune.bassReleaseMs) / 1000;
  a.bass = easeAR(a.bass, Math.min(1.2, bands.bass) * g, dt, up, down);
  a.mid = easeAR(a.mid, Math.min(1.2, bands.mid) * g, dt, 0.14, 0.6);
  a.treble = easeAR(a.treble, Math.min(1.2, bands.treble) * g, dt, 0.06, 0.3);
  a.level = easeAR(a.level, Math.min(1.2, bands.level) * g, dt, 0.12, 0.5);
  const spec = bands.spectrum;
  for (let i = 0; i < R11_SPECTRUM_BANDS; i++) {
    a.spec[i] = easeAR(a.spec[i], Math.min(1.2, spec[i] ?? 0) * g, dt, 0.1, 0.45);
  }
}

/** Is there still audio pressure on the plate (so the host keeps 60fps)? */
export function plateAudioActive(a: PlateAudio): boolean {
  return a.bass + a.mid + a.treble + a.level > 0.004;
}

/** Idle breath multiplier, 1 +/- amount over a 6s period. */
export function plateBreath(a: PlateAudio, amount: number): number {
  return 1 + amount * Math.sin((a.t * TAU) / BREATH_PERIOD);
}

/** Linear sample of the smoothed spectrum at band position `b` (0..BANDS-1). */
export function sampleSpectrum(a: PlateAudio, b: number): number {
  const i = Math.max(0, Math.min(R11_SPECTRUM_BANDS - 1, b));
  const i0 = Math.floor(i);
  const i1 = Math.min(R11_SPECTRUM_BANDS - 1, i0 + 1);
  const f = i - i0;
  return a.spec[i0] * (1 - f) + a.spec[i1] * f;
}

// ─────────────────────────────────────────────────────────────────────────────
// Pointer: Fluent Reveal (presence + eased position), identical for every host
// ─────────────────────────────────────────────────────────────────────────────

export type PlatePointer = { on: boolean; tx: number; ty: number; x: number; y: number; presence: number };

export function createPlatePointer(): PlatePointer {
  return { on: false, tx: 0, ty: 0, x: 0, y: 0, presence: 0 };
}

export function stepPlatePointer(p: PlatePointer, dt: number, allowed: boolean) {
  const on = p.on && allowed;
  if (dt <= 0) {
    if (!allowed) p.presence = 0;
    return;
  }
  p.presence += ((on ? 1 : 0) - p.presence) * (1 - Math.exp(-dt / (on ? 0.25 : 0.7)));
  if (p.presence < 0.01) {
    p.x = p.tx;
    p.y = p.ty;
  } else {
    const k = 1 - Math.exp(-dt / 0.12);
    p.x += (p.tx - p.x) * k;
    p.y += (p.ty - p.y) * k;
  }
}

/**
 * Fluent Reveal at one dot: 0..1 illumination (smoothstep falloff), plus the lean
 * toward the cursor, capped at `lean` px. Writes the lean into `out`.
 */
export function plateReveal(
  p: PlatePointer,
  x: number,
  y: number,
  radius: number,
  lean: number,
  out: { rv: number; dx: number; dy: number },
) {
  out.rv = 0;
  out.dx = 0;
  out.dy = 0;
  if (p.presence <= 0.005) return;
  const ddx = p.x - x;
  const ddy = p.y - y;
  const d2 = ddx * ddx + ddy * ddy;
  if (d2 >= radius * radius) return;
  const d = Math.sqrt(d2);
  const rv = p.presence * (1 - smoothstep(0, radius, d));
  out.rv = rv;
  if (d > 0.5 && lean > 0) {
    const L = Math.min(d * 0.5, lean * rv);
    out.dx = (ddx / d) * L;
    out.dy = (ddy / d) * L;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Renderer
// ─────────────────────────────────────────────────────────────────────────────

export type PlateDrawOptions = {
  /** rgb() strings per ink tone (index = tone). */
  inks: readonly string[];
  /** Aperture quantization step, px (0 = continuous). */
  step: number;
  /** Smoothing time constant of each step, s. */
  tau: number;
  /** Opacity of the top level (levels are spread over 0..maxAlpha). */
  maxAlpha: number;
  /** Necks form when both bridgeable neighbours reach this radius (0 = never). */
  bridgeMin: number;
  /** Radius at which a neck reaches full width. */
  bridgeMax: number;
  /** Snap to targets (reduced motion: time is frozen). */
  snap: boolean;
};

export class PlateRenderer {
  private key = "";
  n = 0;
  cols = 0;
  rows = 0;
  /** Lattice home positions, canvas px. Fixed for the life of a layout. */
  hx = new Float32Array(0);
  hy = new Float32Array(0);
  /** Per-frame targets, written by the host. */
  tr = new Float32Array(0);
  ta = new Float32Array(0);
  dx = new Float32Array(0);
  dy = new Float32Array(0);
  tone = new Uint8Array(0);
  bridgeable = new Uint8Array(0);
  /** Still easing toward a step (host keeps its 60fps loop while true). */
  settling = false;

  private r = new Float32Array(0);
  private a = new Float32Array(0);
  private fresh = true;
  private bin = new Int16Array(0);
  private order = new Uint32Array(0);
  private counts = new Uint32Array(PLATE_TONES * LEVELS + 1);
  /** Neck state per dot: bit 1 = to the right neighbour, bit 2 = to the one below. */
  private neck = new Uint8Array(0);
  private bA = new Uint32Array(0);
  private bB = new Uint32Array(0);
  private bS = new Float32Array(0);
  private bBin = new Int16Array(0);

  /** (Re)build a regular cols x rows lattice from (x0, y0) at `cell` px. */
  layoutGrid(key: string, cols: number, rows: number, x0: number, y0: number, cell: number) {
    if (key === this.key) return;
    this.key = key;
    const n = Math.max(0, cols * rows);
    this.n = n;
    this.cols = cols;
    this.rows = rows;
    this.hx = new Float32Array(n);
    this.hy = new Float32Array(n);
    this.tr = new Float32Array(n);
    this.ta = new Float32Array(n);
    this.dx = new Float32Array(n);
    this.dy = new Float32Array(n);
    this.tone = new Uint8Array(n);
    this.bridgeable = new Uint8Array(n);
    this.r = new Float32Array(n);
    this.a = new Float32Array(n);
    this.bin = new Int16Array(n);
    this.order = new Uint32Array(n);
    this.neck = new Uint8Array(n);
    this.bA = new Uint32Array(n * 2);
    this.bB = new Uint32Array(n * 2);
    this.bS = new Float32Array(n * 2);
    this.bBin = new Int16Array(n * 2);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const d = j * cols + i;
        this.hx[d] = x0 + i * cell;
        this.hy[d] = y0 + j * cell;
      }
    }
    // First frame after a (re)layout lands on its targets: no pop-in, no flash.
    this.fresh = true;
  }

  draw(ctx: CanvasRenderingContext2D, dt: number, o: PlateDrawOptions) {
    const { n, cols, tr, ta, r, a, bin } = this;
    if (n === 0) return;
    const tones = Math.max(1, Math.min(PLATE_TONES, o.inks.length));
    const k = this.fresh || o.snap ? 1 : 1 - Math.exp(-Math.max(0, dt) / Math.max(0.001, o.tau));
    this.fresh = false;
    const step = o.step;
    const invA = (LEVELS - 1) / Math.max(0.001, o.maxAlpha);
    const counts = this.counts;
    counts.fill(0);
    let settling = false;

    // ── Ease every aperture toward its quantized target.
    for (let d = 0; d < n; d++) {
      const rq = step > 0 ? Math.round(tr[d] / step) * step : tr[d];
      const er = rq - r[d];
      r[d] += er * k;
      const ea = ta[d] - a[d];
      a[d] += ea * k;
      if (er > 0.01 || er < -0.01 || ea > 0.002 || ea < -0.002) settling = true;
      let lvl = Math.round(a[d] * invA);
      if (lvl > LEVELS - 1) lvl = LEVELS - 1;
      bin[d] = r[d] < 0.35 || lvl <= 0 ? -1 : Math.min(tones - 1, this.tone[d]) * LEVELS + lvl;
    }
    this.settling = settling;

    // ── Necks: orthogonal neighbours only, both bridgeable and near full aperture.
    // A small hysteresis keeps a neck from flickering on a quantization boundary.
    let nb = 0;
    if (o.bridgeMin > 0) {
      const lo = o.bridgeMin;
      const span = Math.max(0.05, o.bridgeMax - lo);
      const hyst = Math.max(0.05, step * 0.6);
      const { bridgeable, neck, bA, bB, bS } = this;
      for (let d = 0; d < n; d++) {
        if (!bridgeable[d] || bin[d] < 0) {
          neck[d] = 0;
          continue;
        }
        const col = d % cols;
        let state = 0;
        for (let side = 0; side < 2; side++) {
          const e = side === 0 ? (col + 1 < cols ? d + 1 : -1) : d + cols < n ? d + cols : -1;
          if (e < 0 || !bridgeable[e] || bin[e] < 0) continue;
          const bit = side === 0 ? 1 : 2;
          const thr = neck[d] & bit ? lo - hyst : lo;
          const m = Math.min(r[d], r[e]);
          if (m < thr) continue;
          state |= bit;
          bA[nb] = d;
          bB[nb] = e;
          bS[nb] = Math.max(0, Math.min(1, (m - lo) / span));
          nb++;
        }
        neck[d] = state;
      }
      // One fill per neck + its two dots: unify their opacity bin (two passes settle
      // short chains along the ring).
      for (let pass = 0; pass < 2; pass++) {
        for (let q = 0; q < nb; q++) {
          const m = Math.min(bin[bA[q]], bin[bB[q]]);
          bin[bA[q]] = m;
          bin[bB[q]] = m;
        }
      }
      for (let q = 0; q < nb; q++) this.bBin[q] = bin[bA[q]];
    } else if (this.neck.length) {
      this.neck.fill(0);
    }

    // ── Counting sort by bin; one path + fill per (tone, level).
    const bins = tones * LEVELS;
    let drawn = 0;
    for (let d = 0; d < n; d++) {
      if (bin[d] >= 0) {
        counts[bin[d] + 1]++;
        drawn++;
      }
    }
    if (drawn === 0) return;
    for (let b = 1; b <= bins; b++) counts[b] += counts[b - 1];
    const order = this.order;
    for (let d = 0; d < n; d++) if (bin[d] >= 0) order[counts[bin[d]]++] = d;

    const { hx, hy, dx, dy, bA, bB, bS, bBin } = this;
    let start = 0;
    for (let b = 0; b < bins; b++) {
      const end = counts[b];
      if (end <= start) {
        start = end;
        continue;
      }
      const tone = Math.floor(b / LEVELS);
      const lvl = b % LEVELS;
      ctx.fillStyle = o.inks[tone];
      ctx.globalAlpha = (lvl / (LEVELS - 1)) * o.maxAlpha;
      ctx.beginPath();
      for (let q = start; q < end; q++) {
        const d = order[q];
        const x = hx[d] + dx[d];
        const y = hy[d] + dy[d];
        ctx.moveTo(x + r[d], y);
        ctx.arc(x, y, r[d], 0, TAU);
      }
      for (let q = 0; q < nb; q++) {
        if (bBin[q] !== b) continue;
        const d = bA[q];
        const e = bB[q];
        neckPath(
          ctx,
          hx[d] + dx[d],
          hy[d] + dy[d],
          r[d],
          hx[e] + dx[e],
          hy[e] + dy[e],
          r[e],
          bS[q],
        );
      }
      ctx.fill();
      start = end;
    }
  }
}

/**
 * A crisp tapered neck between two dots (halftone dot gain): two quadratic edges
 * pinched at the midpoint. Wound the same way as ctx.arc so the nonzero fill unions
 * it with both dots. At strength 0 the waist is ~62% of the smaller dot; at 1, ~90%.
 */
function neckPath(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  ra: number,
  bx: number,
  by: number,
  rb: number,
  strength: number,
) {
  const vx = bx - ax;
  const vy = by - ay;
  const len = Math.hypot(vx, vy);
  if (len < 0.5) return;
  const ux = vx / len;
  const uy = vy / len;
  // Normal chosen so the outline winds like ctx.arc (clockwise on screen).
  const nx = uy;
  const ny = -ux;
  const ha = ra * 0.62;
  const hb = rb * 0.62;
  const waist = Math.min(ra, rb) * (0.31 + 0.14 * strength);
  const c = Math.max(0, 2 * waist - (ha + hb) / 2);
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  ctx.moveTo(ax + nx * ha, ay + ny * ha);
  ctx.quadraticCurveTo(mx + nx * c, my + ny * c, bx + nx * hb, by + ny * hb);
  ctx.lineTo(bx - nx * hb, by - ny * hb);
  ctx.quadraticCurveTo(mx - nx * c, my - ny * c, ax - nx * ha, ay - ny * ha);
  ctx.closePath();
}
