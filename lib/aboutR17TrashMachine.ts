/**
 * Trash Machine 2-tone halftone engine for /about (r17).
 *
 * One grammar, two hosts (the page patches and the player halo): a fixed
 * orthogonal screen in which every cell carries a tone, and the tone picks the
 * mark, the way a Photoshop Stamp / "Trash Machine" print does:
 *
 *   dense      solid ink dot. These go through the stamp pass: each dot adds a
 *              soft compact kernel to a field, and one hard (anti-aliased)
 *              threshold turns the field back into ink. Isolated dots keep their
 *              exact radius and a razor edge; close neighbours melt into each
 *              other through liquid necks. No canvas/SVG blur filter, so it is
 *              identical in every browser.
 *   transition concentric mark: a hairline ring with a small solid core.
 *   lighter    hollow outline ring.
 *   fringe     pinpoint, or a tiny diamond.
 *
 * Both layers are printed opaque on one offscreen plate and composited once at
 * the ambient opacity, so ink never double-darkens where marks overlap.
 *
 * The screen never rotates, re-lays out or ripples. Hosts write per-cell tone,
 * opacity and a small offset; the engine does the rest.
 */

import { R11_SPECTRUM_BANDS, type R11AudioBands } from "@/lib/aboutR11Audio";
import { smoothstep, type RGB } from "@/lib/aboutR11Color";

const TAU = Math.PI * 2;
/** Opacity buckets for the vector marks. */
const LEVELS = 8;
/** Largest stamp buffer, device px. Past this the plate renders slightly softer. */
const MAX_PIXELS = 640_000;

export type InkInfill = "mixed" | "solid-ink" | "hollow-rings" | "concentric";

export type InkStyle = {
  infill: InkInfill;
  /** 0 = every mark is solid ink, 1 = every mark is a hollow ring (mixed only). */
  outlineMix: number;
  /** Ring stroke weight, px. */
  outlineWidth: number;
  dotScale: number;
  /** Stamp pass on/off (off = plain crisp dots). */
  gooey: boolean;
  /** How far a dot's ink reaches for its neighbours, px. */
  bleed: number;
  /** Stamp cutoff, 0..1. Lower = more dot gain and more melting. */
  threshold: number;
  /** Edge sharpness, 0..1. */
  crispness: number;
  /** Clock, s: the wet patches drift with it (0 = still). */
  time: number;
};

// ─────────────────────────────────────────────────────────────────────────────
// Small deterministic noise helpers (shared with the hosts)
// ─────────────────────────────────────────────────────────────────────────────

export function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Smooth value noise, 0..1. */
export function noise2(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** 4x4 ordered dither, -0.5..0.5: transitions interleave like a screen, not like static. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);

// ─────────────────────────────────────────────────────────────────────────────
// Screen + renderer
// ─────────────────────────────────────────────────────────────────────────────

export class TrashMachine {
  private key = "";
  n = 0;
  cols = 0;
  /** Cell size, px. */
  pitch = 8;
  /** Cell home positions, canvas CSS px. */
  x = new Float32Array(0);
  y = new Float32Array(0);
  /** Per-frame targets written by the host. */
  tone = new Float32Array(0);
  alpha = new Float32Array(0);
  dx = new Float32Array(0);
  dy = new Float32Array(0);

  private dither = new Float32Array(0);

  private plate: HTMLCanvasElement | null = null;
  private plateCtx: CanvasRenderingContext2D | null = null;
  private image: ImageData | null = null;
  private pixels = new Uint32Array(0);
  private field = new Float32Array(0);

  // Mark lists, rebuilt each frame: [x, y, r] triples.
  private solid = new Float32Array(0);
  private solidN = 0;
  private rings: number[][] = Array.from({ length: LEVELS }, () => []);
  private cores: number[][] = Array.from({ length: LEVELS }, () => []);
  private points: number[][] = Array.from({ length: LEVELS }, () => []);
  private diamonds: number[][] = Array.from({ length: LEVELS }, () => []);

  /** (Re)build the screen: cells every `pitch` px from (x0, y0). */
  layout(cols: number, rows: number, x0: number, y0: number, pitch: number) {
    const key = `${cols}x${rows}@${pitch.toFixed(3)}:${x0.toFixed(2)},${y0.toFixed(2)}`;
    if (key === this.key) return;
    this.key = key;
    const n = Math.max(0, cols * rows);
    this.n = n;
    this.cols = cols;
    this.pitch = pitch;
    this.x = new Float32Array(n);
    this.y = new Float32Array(n);
    this.tone = new Float32Array(n);
    this.alpha = new Float32Array(n);
    this.dx = new Float32Array(n);
    this.dy = new Float32Array(n);
    this.dither = new Float32Array(n);
    this.solid = new Float32Array(n * 3);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const d = j * cols + i;
        this.x[d] = x0 + i * pitch;
        this.y[d] = y0 + j * pitch;
        this.dither[d] = BAYER[(j & 3) * 4 + (i & 3)];
      }
    }
  }

  /** Sort every cell into a mark according to its tone and the infill style. */
  private classify(s: InkStyle) {
    const p = this.pitch;
    const { n, x, y, tone, alpha, dx, dy, dither, solid } = this;
    for (let l = 0; l < LEVELS; l++) {
      this.rings[l].length = 0;
      this.cores[l].length = 0;
      this.points[l].length = 0;
      this.diamonds[l].length = 0;
    }
    let ns = 0;
    const scale = Math.max(0.2, s.dotScale);
    const mix = Math.max(0, Math.min(1, s.outlineMix));
    const solidAt = mix * 1.22;
    const band = Math.min(0.2, Math.min(mix, 1 - mix) * 0.6);
    const ringMax = p * 0.46;

    for (let d = 0; d < n; d++) {
      const t = Math.min(1, tone[d]);
      const a = Math.min(1, alpha[d]);
      if (t < 0.035 || a <= 0.03) continue;
      const lv = Math.max(0, Math.min(LEVELS - 1, Math.round(a * LEVELS) - 1));
      const px = x[d] + dx[d];
      const py = y[d] + dy[d];
      const h = dither[d];
      // Wet and dry patches a few cells wide, drifting slowly. In dry ink dense
      // dots stay separate, in wet ink they neck and pool: one tone, many infills.
      const wet = smoothstep(
        0.28,
        0.72,
        noise2(x[d] / (p * 4.6) + s.time * 0.045, y[d] / (p * 4.6) - s.time * 0.03),
      );
      const solidR = p * scale * (0.2 + 0.19 * Math.sqrt(t) + 0.17 * wet * t);

      // Faint cells are always the fringe: the field dissolves, it never ends.
      if (t < 0.13 && s.infill !== "hollow-rings") {
        const r = (0.5 + 3.2 * t) * Math.min(1.4, scale) * (p / 8);
        if (h > 0.22) this.diamonds[lv].push(px, py, r * 1.45);
        else this.points[lv].push(px, py, r);
        continue;
      }

      let mark: 0 | 1 | 2; // solid | concentric | ring
      if (s.infill === "solid-ink") mark = 0;
      else if (s.infill === "hollow-rings") mark = 2;
      else if (s.infill === "concentric") mark = 1;
      // The driest dense cells knock out to concentric marks inside the ink.
      else if (t + h * 0.12 >= solidAt) mark = wet < 0.05 && band > 0.05 && h > 0 ? 1 : 0;
      else if (t + h * 0.1 >= solidAt - band) mark = 1;
      else mark = 2;

      if (mark === 0) {
        const o = ns * 3;
        solid[o] = px;
        solid[o + 1] = py;
        // Opacity is a print property: fading ink shrinks, it does not turn grey.
        solid[o + 2] = solidR * (0.55 + 0.45 * a);
        ns++;
      } else if (mark === 1) {
        const rr = Math.min(ringMax, p * (0.3 + 0.2 * t) * Math.min(1.2, scale));
        this.rings[lv].push(px, py, rr);
        const core = Math.min(rr - s.outlineWidth * 1.25, p * 0.3 * Math.sqrt(t) * scale);
        if (core > 0.45) this.cores[lv].push(px, py, core);
      } else {
        this.rings[lv].push(px, py, Math.min(ringMax, p * (0.17 + 0.33 * Math.sqrt(t)) * Math.min(1.2, scale)));
      }
    }
    this.solidN = ns;
  }

  /** The stamp pass: kernel field -> hard anti-aliased threshold -> ink pixels. */
  private stamp(rgb: RGB, s: InkStyle, W: number, H: number, k: number) {
    const { field, pixels, solid, solidN } = this;
    field.fill(0);
    pixels.fill(0);
    if (solidN === 0) return false;

    const bleed = Math.max(0.6, s.bleed) * k;
    let bx0 = W;
    let by0 = H;
    let bx1 = 0;
    let by1 = 0;
    let sumR = 0;

    for (let q = 0; q < solidN; q++) {
      const cx = solid[q * 3] * k;
      const cy = solid[q * 3 + 1] * k;
      const r = Math.max(0.5, solid[q * 3 + 2] * k);
      sumR += r;
      // Compact kernel (1 - d²/R²)², normalised to exactly 1 at d = r, so a lone
      // dot prints at its true radius; only the tails of neighbours add up.
      const R = r + bleed;
      const R2 = R * R;
      const edge = 1 - (r * r) / R2;
      const amp = 1 / (edge * edge);
      const invR2 = 1 / R2;
      const x0 = Math.max(0, Math.floor(cx - R));
      const x1 = Math.min(W, Math.ceil(cx + R));
      const y0 = Math.max(0, Math.floor(cy - R));
      const y1 = Math.min(H, Math.ceil(cy + R));
      if (x0 >= x1 || y0 >= y1) continue;
      if (x0 < bx0) bx0 = x0;
      if (y0 < by0) by0 = y0;
      if (x1 > bx1) bx1 = x1;
      if (y1 > by1) by1 = y1;
      for (let py = y0; py < y1; py++) {
        const ddy = py + 0.5 - cy;
        const dy2 = ddy * ddy;
        if (dy2 >= R2) continue;
        const row = py * W;
        for (let px = x0; px < x1; px++) {
          const ddx = px + 0.5 - cx;
          const f = 1 - (ddx * ddx + dy2) * invR2;
          if (f > 0) field[row + px] += amp * f * f;
        }
      }
    }

    // Edge width in field units, from the slope of a typical dot at its rim.
    const r = sumR / solidN;
    const R = r + bleed;
    const slope = (4 * r) / (R * R * Math.max(0.05, 1 - (r * r) / (R * R)));
    const aa = 1.7 - 1.25 * Math.max(0, Math.min(1, s.crispness)); // device px
    const iso = 0.45 + 1.1 * Math.max(0, Math.min(1, s.threshold));
    const half = Math.max(0.004, slope * aa * 0.5);
    const lo = iso - half;
    const inv = 1 / (half * 2);
    const base = (Math.round(rgb[0]) | (Math.round(rgb[1]) << 8) | (Math.round(rgb[2]) << 16)) >>> 0;

    for (let py = by0; py < by1; py++) {
      const row = py * W;
      for (let px = bx0; px < bx1; px++) {
        const v = field[row + px];
        if (v <= lo) continue;
        const m = (v - lo) * inv;
        const al = m >= 1 ? 255 : (m * m * (3 - 2 * m) * 255) | 0;
        pixels[row + px] = (base | (al << 24)) >>> 0;
      }
    }
    return true;
  }

  /**
   * Print the current screen onto `ctx` (CSS px space, already cleared) at the
   * given ambient `opacity`. `ink` is the solid ink, `lineInk` the ring ink.
   */
  render(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    ink: RGB,
    lineInk: RGB,
    opacity: number,
    style: InkStyle,
  ) {
    if (this.n === 0 || w <= 0 || h <= 0 || opacity <= 0.002) return;
    let k = Math.min(window.devicePixelRatio || 1, 2);
    if (w * h * k * k > MAX_PIXELS) k = Math.sqrt(MAX_PIXELS / (w * h));
    const W = Math.max(1, Math.round(w * k));
    const H = Math.max(1, Math.round(h * k));

    if (!this.plate) {
      this.plate = document.createElement("canvas");
      this.plateCtx = this.plate.getContext("2d");
    }
    const plate = this.plate;
    const g = this.plateCtx;
    if (!g) return;
    if (plate.width !== W || plate.height !== H || !this.image) {
      plate.width = W;
      plate.height = H;
      this.image = g.createImageData(W, H);
      this.pixels = new Uint32Array(this.image.data.buffer);
      this.field = new Float32Array(W * H);
    }

    this.classify(style);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.clearRect(0, 0, W, H);

    const gooey = style.gooey && this.stamp(ink, style, W, H, k);
    if (gooey) g.putImageData(this.image, 0, 0);
    g.setTransform(k, 0, 0, k, 0, 0);

    const inkCss = `rgb(${Math.round(ink[0])}, ${Math.round(ink[1])}, ${Math.round(ink[2])})`;
    const lineCss = `rgb(${Math.round(lineInk[0])}, ${Math.round(lineInk[1])}, ${Math.round(lineInk[2])})`;

    if (!style.gooey && this.solidN > 0) {
      g.fillStyle = inkCss;
      g.beginPath();
      for (let q = 0; q < this.solidN; q++) {
        const x = this.solid[q * 3];
        const y = this.solid[q * 3 + 1];
        const r = this.solid[q * 3 + 2];
        g.moveTo(x + r, y);
        g.arc(x, y, r, 0, TAU);
      }
      g.fill();
    }

    g.lineWidth = style.outlineWidth;
    for (let l = 0; l < LEVELS; l++) {
      const level = (l + 1) / LEVELS;
      g.globalAlpha = level;

      const rings = this.rings[l];
      if (rings.length) {
        g.strokeStyle = lineCss;
        g.beginPath();
        for (let q = 0; q < rings.length; q += 3) {
          const r = Math.max(0.4, rings[q + 2] - style.outlineWidth / 2);
          g.moveTo(rings[q] + r, rings[q + 1]);
          g.arc(rings[q], rings[q + 1], r, 0, TAU);
        }
        g.stroke();
      }

      g.fillStyle = inkCss;
      g.beginPath();
      for (const list of [this.cores[l], this.points[l]]) {
        for (let q = 0; q < list.length; q += 3) {
          g.moveTo(list[q] + list[q + 2], list[q + 1]);
          g.arc(list[q], list[q + 1], list[q + 2], 0, TAU);
        }
      }
      const dia = this.diamonds[l];
      for (let q = 0; q < dia.length; q += 3) {
        const x = dia[q];
        const y = dia[q + 1];
        const r = dia[q + 2];
        g.moveTo(x, y - r);
        g.lineTo(x + r, y);
        g.lineTo(x, y + r);
        g.lineTo(x - r, y);
        g.closePath();
      }
      g.fill();
    }
    g.globalAlpha = 1;

    ctx.globalAlpha = Math.min(1, opacity);
    ctx.drawImage(plate, 0, 0, w, h);
    ctx.globalAlpha = 1;
  }
}

/** Map a raw tone through the 2-tone luminance window (percentages). */
export function windowTone(t: number, range: readonly [number, number]): number {
  const lo = range[0] / 100;
  const hi = Math.max(lo + 0.04, range[1] / 100);
  // A soft toe keeps a whisper of fringe below the window instead of a hard cut.
  return t <= lo ? (t / Math.max(0.001, lo)) * 0.12 : 0.12 + 0.88 * smoothstep(lo, hi, t);
}

// ─────────────────────────────────────────────────────────────────────────────
// Audio: analyser envelopes -> calm ink pressure
// ─────────────────────────────────────────────────────────────────────────────

export type InkAudio = {
  bass: number;
  mid: number;
  treble: number;
  level: number;
  /** Smoothed spectrum, low -> high. */
  spec: Float32Array;
  /** Running clock, s. */
  t: number;
};

export function createInkAudio(seed = 0): InkAudio {
  return { bass: 0, mid: 0, treble: 0, level: 0, spec: new Float32Array(R11_SPECTRUM_BANDS), t: seed };
}

const easeAR = (cur: number, tgt: number, dt: number, up: number, down: number) =>
  cur + (tgt - cur) * (1 - Math.exp(-dt / (tgt > cur ? up : down)));

/** Advance one frame. Slow attack / release on purpose: ink swells, it never twitches. */
export function stepInkAudio(a: InkAudio, bands: R11AudioBands, dt: number, gain: number) {
  if (dt <= 0) return;
  a.t += dt;
  const g = bands.playing * gain;
  a.bass = easeAR(a.bass, Math.min(1, bands.bass * g), dt, 0.1, 0.46);
  a.mid = easeAR(a.mid, Math.min(1, bands.mid * g), dt, 0.18, 0.65);
  a.treble = easeAR(a.treble, Math.min(1, bands.treble * g), dt, 0.09, 0.36);
  a.level = easeAR(a.level, Math.min(1, bands.level * g), dt, 0.14, 0.55);
  for (let i = 0; i < R11_SPECTRUM_BANDS; i++) {
    a.spec[i] = easeAR(a.spec[i], Math.min(1, (bands.spectrum[i] ?? 0) * g), dt, 0.12, 0.5);
  }
}

export function inkAudioActive(a: InkAudio): boolean {
  return a.bass + a.mid + a.treble + a.level > 0.004;
}

/** Linear sample of the smoothed spectrum at band position `b`. */
export function sampleInkSpectrum(a: InkAudio, b: number): number {
  const i = Math.max(0, Math.min(R11_SPECTRUM_BANDS - 1, b));
  const i0 = Math.floor(i);
  const i1 = Math.min(R11_SPECTRUM_BANDS - 1, i0 + 1);
  return a.spec[i0] + (a.spec[i1] - a.spec[i0]) * (i - i0);
}

// ─────────────────────────────────────────────────────────────────────────────
// Pointer: dots lean toward the cursor and sharpen. Nothing ripples.
// ─────────────────────────────────────────────────────────────────────────────

export type InkPointer = { on: boolean; tx: number; ty: number; x: number; y: number; presence: number };

export function createInkPointer(): InkPointer {
  return { on: false, tx: 0, ty: 0, x: 0, y: 0, presence: 0 };
}

export function stepInkPointer(p: InkPointer, dt: number, allowed: boolean) {
  if (!allowed) {
    p.presence = 0;
    return;
  }
  if (dt <= 0) return;
  p.presence += ((p.on ? 1 : 0) - p.presence) * (1 - Math.exp(-dt / (p.on ? 0.28 : 0.7)));
  if (p.presence < 0.01) {
    p.x = p.tx;
    p.y = p.ty;
  } else {
    const k = 1 - Math.exp(-dt / 0.14);
    p.x += (p.tx - p.x) * k;
    p.y += (p.ty - p.y) * k;
  }
}

/** Lean + reveal for every cell near the pointer (adds to dx/dy; returns nothing). */
export function applyInkPointer(m: TrashMachine, p: InkPointer, radius: number, maxLean: number) {
  if (p.presence <= 0.005) return;
  const r2 = radius * radius;
  for (let d = 0; d < m.n; d++) {
    const ddx = p.x - m.x[d];
    const ddy = p.y - m.y[d];
    const d2 = ddx * ddx + ddy * ddy;
    if (d2 >= r2 || m.tone[d] <= 0) continue;
    const dist = Math.sqrt(d2);
    const rv = p.presence * (1 - smoothstep(0, radius, dist));
    if (dist > 0.5) {
      const lean = Math.min(dist * 0.5, maxLean * rv);
      m.dx[d] += (ddx / dist) * lean;
      m.dy[d] += (ddy / dist) * lean;
    }
    m.tone[d] = Math.min(1, m.tone[d] * (1 + 0.55 * rv));
    m.alpha[d] = Math.min(1, m.alpha[d] + 0.45 * rv);
  }
}
