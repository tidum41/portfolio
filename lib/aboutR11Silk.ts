/**
 * Shared PS3 silk + TouchDesigner engine for /about.
 *
 * One grammar, two hosts: the album silk (components/AboutAlbumHalftone.tsx) and
 * the page patches (components/AboutHalftonePatches.tsx) both run this motion model
 * and this renderer, so the whole page speaks one visual language. Hosts only
 * differ in their envelope (sleeve band vs. feathered ribbon), their sculpt gain
 * and their opacity.
 *
 * TD network, in canvas form:
 *   strands      (Noise CHOP -> Ramp)   six horizontal silk sheets (the homepage
 *                                       PS3 recipe: slow sine, crisp lit edge, soft
 *                                       shaded side, mirrored upper / lower group)
 *                                       travel laminarly. The lattice never rotates.
 *   sculpt       (Lag + Spring CHOP)    the analyser's envelopes go straight in (no
 *                                       second lag). Bass + kicks drive a damped
 *                                       spring: the strands heave, open apart and the
 *                                       band bows, with momentum and a settle, never
 *                                       a jump. Mids raise a counter-flowing harmonic
 *                                       (standing interference crests) and add flow.
 *                                       Low-mids breathe strand widths. Treble + flux
 *                                       light the crisp edges and carve terraces.
 *   choreography (Audio Spectrum)       each strand follows its own slice of the
 *                                       spectrum and the spectral centroid sets wave
 *                                       frequency, so two songs never move alike.
 *   composite    (Composite TOP screen) sheets are summed then tone-mapped with
 *                                       1 - exp(-light), so overlaps keep depth
 *                                       instead of clipping flat at 1.
 *   heightfield  (Lookup / Limit TOP)   tone -> dot radius through gamma, loudness-
 *                                       driven contrast and soft contour terraces.
 *   pointer                             depth parallax tilt, local fold tension and
 *                                       lattice points easing toward the cursor. A
 *                                       static lens: nothing ripples outward.
 */

import { R11_SPECTRUM_BANDS, type R11AudioBands } from "@/lib/aboutR11Audio";
import { smoothstep, type RGB } from "@/lib/aboutR11Color";
import type { R11Tuning } from "@/lib/aboutR11Tuning";

const TAU = Math.PI * 2;

/**
 * Silk sheets, in the order they are added as `silkLayers` grows. Positions are in
 * band units (v = -1 top of the band, +1 bottom).
 *
 *   cy     resting height          amp    crest height        freq   waves across
 *   spd    laminar speed           w      shaded-side width   c      luminance
 *   depth  pointer parallax depth  lower  mirrored group      ph/h2  phase, harmonic phase
 *   lo/hi  spectrum slice (of R11_SPECTRUM_BANDS log bands) this sheet dances to
 */
export const SILK_STRANDS = [
  { cy: -0.5, amp: 0.15, freq: 0.7, spd: 1.0, w: 0.16, c: 0.95, depth: 0.62, lower: false, ph: 2.1, h2: 0.9, lo: 6, hi: 11 },
  { cy: 0.3, amp: 0.17, freq: 0.85, spd: 0.85, w: 0.15, c: 0.88, depth: 0.8, lower: true, ph: 1.2, h2: 2.6, lo: 4, hi: 10 },
  { cy: -0.86, amp: 0.06, freq: 0.55, spd: 0.6, w: 0.11, c: 0.84, depth: 0.32, lower: false, ph: 0.4, h2: 4.1, lo: 0, hi: 4 },
  { cy: 0.86, amp: 0.06, freq: 0.6, spd: 0.55, w: 0.11, c: 0.84, depth: 0.4, lower: true, ph: 5.1, h2: 1.7, lo: 0, hi: 5 },
  { cy: -0.16, amp: 0.2, freq: 1.15, spd: 0.75, w: 0.1, c: 0.6, depth: 1.0, lower: false, ph: 4.0, h2: 3.3, lo: 11, hi: 17 },
  { cy: 0.6, amp: 0.12, freq: 1.35, spd: 1.2, w: 0.09, c: 0.54, depth: 0.9, lower: true, ph: 3.3, h2: 0.2, lo: 13, hi: 20 },
] as const;
export const SILK_NS = SILK_STRANDS.length;

/** Alpha levels the dots are batched into: one fill() per level, not per dot. */
const ALPHA_LEVELS = 24;
/** r * exp(-r^2 / R^2) peaks at 0.4289R, so the pull's peak equals pointerPull. */
const PULL_PEAK = 0.4289;
/** Spring integration step, s (sub-steps keep the spring stable at 30fps). */
const SPRING_STEP = 1 / 120;

// ─────────────────────────────────────────────────────────────────────────────
// Motion: audio -> sculpt state
// ─────────────────────────────────────────────────────────────────────────────

export type SilkMotion = {
  /** Integrated laminar phase per sheet. */
  phase: number[];
  /** Counter-flowing harmonic phase (mids). */
  counter: number;
  /** Width-breathing phase (low-mids). */
  breath: number;
  /** Heave spring (bass + kicks): position and velocity. */
  heave: number;
  heaveV: number;
  /** Bow spring (bass + level): slower, wider gesture. */
  bow: number;
  bowV: number;
  mid: number;
  lowMid: number;
  treble: number;
  /** Lit-edge sheen (treble + spectral flux). */
  sheen: number;
  /** Loudness regime (quiet section 0 .. loudest 1). */
  dyn: number;
  /** Spectral centroid, 0 (dark) .. 1 (bright); 0.45 at rest. */
  centroid: number;
  /** Per-sheet spectral energy. */
  sheet: Float32Array;
};

export function createSilkMotion(seed = 0): SilkMotion {
  return {
    phase: SILK_STRANDS.map((s) => s.ph + seed),
    counter: seed * 1.7,
    breath: seed * 0.9,
    heave: 0,
    heaveV: 0,
    bow: 0,
    bowV: 0,
    mid: 0,
    lowMid: 0,
    treble: 0,
    sheen: 0,
    dyn: 0,
    centroid: 0.45,
    sheet: new Float32Array(SILK_NS),
  };
}

const ease = (cur: number, tgt: number, dt: number, tau: number) =>
  cur + (tgt - cur) * (1 - Math.exp(-dt / Math.max(0.001, tau)));
const easeAR = (cur: number, tgt: number, dt: number, up: number, down: number) =>
  ease(cur, tgt, dt, tgt > cur ? up : down);

/**
 * Advance the sculpt state one frame. `gain` scales every audio term (album 1,
 * patches calmer, phones by mobileGain); `speed` scales laminar flow.
 */
export function stepSilkMotion(
  m: SilkMotion,
  bands: R11AudioBands,
  dt: number,
  tune: R11Tuning,
  gain: number,
  speed: number,
  reduced: boolean,
) {
  if (dt <= 0) return;
  const play = reduced ? 0 : bands.playing;
  const g = gain * play;
  const bass = Math.min(1.4, bands.bass) * g;
  const kick = bands.kick * g;

  // Heave: damped spring toward bass + kick. Momentum and overshoot make every
  // kick read as the sheet being struck and settling, not a value snapping.
  const heaveTarget = Math.min(1.6, bass * 0.7 + kick * 0.6) * tune.heave;
  const bowTarget = Math.min(1.4, bass * 0.55 + Math.min(1.4, bands.level) * g * 0.45) * tune.bow;
  const w = TAU * Math.max(0.3, tune.heaveHz);
  const z = Math.max(0.2, Math.min(1.2, tune.heaveDamping));
  const wb = w * 0.55;
  const steps = Math.max(1, Math.ceil(dt / SPRING_STEP));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    m.heaveV += (w * w * (heaveTarget - m.heave) - 2 * z * w * m.heaveV) * h;
    m.heave += m.heaveV * h;
    m.bowV += (wb * wb * (bowTarget - m.bow) - 2 * 0.75 * wb * m.bowV) * h;
    m.bow += m.bowV * h;
  }

  // Band envelopes arrive already enveloped (40ms / 220ms): only a 40ms de-jitter.
  m.mid = ease(m.mid, Math.min(1.4, bands.mid) * g, dt, 0.04);
  m.lowMid = ease(m.lowMid, Math.min(1.4, bands.lowMid) * g, dt, 0.05);
  m.treble = ease(m.treble, Math.min(1.4, bands.treble) * g, dt, 0.04);
  m.sheen = easeAR(m.sheen, Math.min(1.4, Math.max(bands.flux, bands.treble * 0.6)) * g, dt, 0.02, 0.18);
  m.dyn = ease(m.dyn, bands.dynamics * play, dt, 0.4);

  // Per-sheet spectral choreography and the slow spectral centroid.
  const spec = bands.spectrum;
  let num = 0;
  let den = 0;
  for (let i = 0; i < R11_SPECTRUM_BANDS; i++) {
    num += spec[i] * i;
    den += spec[i];
  }
  const centroidTgt = play > 0.05 && den > 0.05 ? num / den / (R11_SPECTRUM_BANDS - 1) : 0.45;
  m.centroid = ease(m.centroid, centroidTgt, dt, 1.2);
  for (let L = 0; L < SILK_NS; L++) {
    const st = SILK_STRANDS[L];
    let e = 0;
    for (let i = st.lo; i < st.hi; i++) e += spec[i];
    e = (e / (st.hi - st.lo)) * g;
    m.sheet[L] = easeAR(m.sheet[L], Math.min(1.4, e), dt, 0.04, 0.2);
  }

  // Laminar flow (mids add velocity; brighter mixes flow a touch quicker).
  const flow = tune.silkSpeed * speed * (1 + tune.phaseVelocity * m.mid) * (0.85 + 0.3 * m.centroid);
  for (let L = 0; L < SILK_NS; L++) m.phase[L] += dt * SILK_STRANDS[L].spd * flow;
  m.counter += dt * speed * (0.3 + 1.4 * m.mid);
  m.breath += dt * speed * (0.22 + 0.8 * m.lowMid);
}

/** Is the sculpt still settling (so the host keeps its 60fps loop)? */
export function silkMotionActive(m: SilkMotion): boolean {
  return (
    Math.abs(m.heave) + Math.abs(m.heaveV) * 0.1 + Math.abs(m.bow) + m.mid + m.sheen + m.treble + m.lowMid >
    0.004
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Renderer: silk heightfield on an orthogonal dot lattice
// ─────────────────────────────────────────────────────────────────────────────

export type SilkFrame = {
  /** Canvas size, CSS px. The lattice is centred on the canvas. */
  w: number;
  h: number;
  /** Half extents of the strand coordinate band, px (band units -> px). */
  bandU: number;
  bandV: number;
  /** Vertical offset of the band centre from the canvas centre, px. */
  bandY: number;
  /** 0..1 envelope at (x, y), relative to the canvas centre; <= 0 skips the dot. */
  envelope: (x: number, y: number) => number;
  rgb: RGB;
  layers: number;
  pitch: number;
  maxD: number;
  minD: number;
  /** Multiplies the tone -> diameter range (intensity). */
  dotScale: number;
  alphaScale: number;
  /** Cursor relative to the canvas centre, px, and its eased presence. */
  pointer: { x: number; y: number; presence: number };
  /** Depth parallax travel of the deepest sheet, px at the band edge. */
  parallaxPx: number;
  tune: R11Tuning;
  motion: SilkMotion;
};

export class SilkRenderer {
  private key = "";
  private colY = new Float32Array(0);
  private colRidge = new Float32Array(0);
  private colCrest = new Float32Array(0);
  private colW = new Float32Array(0);
  private dots = new Float32Array(0);
  private dotLevel = new Uint8Array(0);
  private order = new Uint32Array(0);
  private counts = new Uint32Array(ALPHA_LEVELS + 1);

  draw(ctx: CanvasRenderingContext2D, f: SilkFrame) {
    const { tune, motion: m, pitch } = f;
    const cx = f.w / 2;
    const cy = f.h / 2;
    const NS = SILK_NS;
    const layers = Math.max(1, Math.min(NS, Math.round(f.layers)));
    const bandU = Math.max(8, f.bandU);
    const bandV = Math.max(8, f.bandV);

    // ── Sculpt terms (all continuous functions of the motion state).
    const heaveP = Math.max(0, m.heave);
    const ampK = tune.silkAmplitude * Math.max(0.35, 1 + 0.95 * m.heave);
    const sep = Math.max(0.85, 1 + tune.open * m.heave);
    const h2Amp = 0.22 * (1 + 0.9 * heaveP);
    const weaveAmp = tune.weave * m.mid * 0.55;
    const bowAmt = m.bow * 0.2;
    const breathAmt = Math.min(0.7, tune.breath * m.lowMid * 0.5);
    const spectral = tune.spectral;
    const charK = Math.max(0.6, Math.min(1.8, 1 + tune.character * (m.centroid - 0.45) * 1.4));
    const freqK = tune.silkFrequency * Math.PI * charK;
    const ridgeGain = 0.24;

    // ── Pointer terms.
    const p = f.pointer;
    const pres = p.presence;
    const R = Math.max(8, tune.pointerRadius);
    const invR2 = 1 / (R * R);
    const invRv2 = 1 / (R * R * 1.96);
    const foldAmt = Math.min(0.6, tune.pointerFold) * pres;
    const pullPx = tune.pointerPull * pitch * pres;
    const pullK = pullPx / (R * PULL_PEAK);
    const nudgeMax = pitch * 0.5;
    const pxN = Math.max(-1, Math.min(1, p.x / bandU)) * pres * tune.pointerTilt;
    const pyN = Math.max(-1, Math.min(1, (p.y - f.bandY) / bandV)) * pres * tune.pointerTilt;

    // ── Lattice (centred, orthogonal, fixed).
    const nx = Math.floor(cx / pitch);
    const ny = Math.floor(cy / pitch);
    const cols = nx * 2 + 1;
    const rows = ny * 2 + 1;
    const key = `${cols}x${rows}`;
    if (this.key !== key) {
      this.key = key;
      this.colY = new Float32Array(cols * NS);
      this.colRidge = new Float32Array(cols * NS);
      this.colCrest = new Float32Array(cols * NS);
      this.colW = new Float32Array(cols * NS);
      this.dots = new Float32Array(cols * rows * 3);
      this.dotLevel = new Uint8Array(cols * rows);
      this.order = new Uint32Array(cols * rows);
    }
    const { colY, colRidge, colCrest, colW } = this;

    // ── Pass 1: strand geometry per column (strands only vary along x).
    for (let i = -nx; i <= nx; i++) {
      const x = i * pitch;
      const u = x / bandU;
      const gx = foldAmt > 0 ? Math.exp(-(x - p.x) * (x - p.x) * invR2) : 0;
      const base = (i + nx) * NS;
      for (let L = 0; L < layers; L++) {
        const st = SILK_STRANDS[L];
        const sg = 1 + spectral * m.sheet[L] * 1.3;
        const k = u * st.freq * freqK;
        const ang = k - m.phase[L] + pxN * st.depth * 0.5;
        const sa = Math.sin(ang);
        // Counter-flowing harmonic: travels against the laminar flow, so the two
        // interfere into crests that stand, swell and slide as the mids move.
        const wv = weaveAmp * Math.sin(k * 1.8 + m.counter + st.h2);
        const dir = st.cy < 0 ? -1 : 1;
        const v =
          st.cy * sep +
          st.amp * ampK * sg * (sa + h2Amp * Math.sin(2 * ang + st.h2)) +
          st.amp * 1.6 * wv +
          dir * bowAmt * u * u;
        let y = f.bandY + v * bandV + pyN * st.depth * f.parallaxPx;
        if (gx > 0.001) {
          const dy = p.y - y;
          y += dy * foldAmt * gx * Math.exp(-dy * dy * invRv2);
        }
        const o = base + L;
        colY[o] = y;
        colRidge[o] = st.c * (1 - ridgeGain + ridgeGain * sa * sa) * (0.88 + 0.3 * spectral * m.sheet[L]);
        colCrest[o] = 0.35 + 0.65 * (0.5 + 0.5 * sa);
        colW[o] = 1 + breathAmt * Math.sin(u * 2.4 + m.breath + L * 1.3);
      }
    }

    // ── Pass 2: heightfield per lattice point.
    const widthK = tune.silkThickness * bandV;
    const fold = Math.max(1, tune.silkFold * (1 + 0.45 * heaveP));
    const sheenK = tune.sheen * m.sheen * 0.6;
    const exposure = tune.silkExposure * (1 + tune.dynamicsOpen * m.dyn * 0.5);
    const contrast = 1 + tune.dynamicsOpen * m.dyn * 0.9;
    const terrace = Math.max(0, Math.min(0.85, tune.silkTerrace + tune.contour * m.treble * 0.6));
    const gamma = Math.max(0.2, tune.silkGamma);
    const maxD = f.maxD;
    const minD = Math.min(maxD, f.minD);
    const edgeSoft = pitch * 1.5;

    const dots = this.dots;
    const dotLevel = this.dotLevel;
    const counts = this.counts;
    counts.fill(0);
    let n = 0;

    for (let j = -ny; j <= ny; j++) {
      const y = j * pitch;
      const roomY = cy - Math.abs(y);
      for (let i = -nx; i <= nx; i++) {
        const x = i * pitch;
        const env0 = f.envelope(x, y);
        if (env0 <= 0) continue;
        const edge = Math.min(roomY, cx - Math.abs(x));
        const env = edge < edgeSoft ? env0 * smoothstep(0, edgeSoft, edge) : env0;
        if (env <= 0.002) continue;

        const base = (i + nx) * NS;
        let light = 0;
        let lit = 0;
        for (let L = 0; L < layers; L++) {
          const o = base + L;
          const st = SILK_STRANDS[L];
          const wSoft = st.w * widthK * colW[o];
          const dy = y - colY[o];
          if (dy > wSoft * 3 || dy < -wSoft * 3) continue;
          const crisp = st.lower ? dy > 0 : dy < 0;
          const q = crisp ? (dy * fold) / wSoft : dy / wSoft;
          const gq = Math.exp(-q * q);
          light += colRidge[o] * gq;
          // Lit edge: a thin bright seam right on the crest line, strongest on crests.
          if (sheenK > 0 && crisp) lit += gq * gq * colCrest[o];
        }
        if (light <= 0.004) continue;

        // Screen composite: overlaps keep their depth instead of clipping flat.
        let hgt = 1 - Math.exp(-light * exposure) + lit * sheenK;
        if (hgt > 1) hgt = 1;
        hgt *= env;
        const vis = smoothstep(0.03, 0.1, hgt);
        if (vis <= 0) continue;

        let t = Math.pow(hgt, gamma);
        if (contrast !== 1) t = Math.max(0, Math.min(1, (t - 0.42) * contrast + 0.42));
        if (terrace > 0) t += (Math.round(t * 6) / 6 - t) * terrace;

        const dia = minD + (maxD - minD) * t * f.dotScale;
        if (dia < 0.6) continue;
        const alpha = Math.min(1, vis * (0.22 + 0.74 * t) * f.alphaScale);
        const level = Math.round(alpha * (ALPHA_LEVELS - 1));
        if (level <= 0) continue;

        // Intersecting points near the cursor lean toward it (eased lens).
        let ox = 0;
        let oy = 0;
        if (pullK > 0) {
          const ddx = p.x - x;
          const ddy = p.y - y;
          const fp = pullK * Math.exp(-(ddx * ddx + ddy * ddy) * invR2);
          ox = Math.max(-nudgeMax, Math.min(nudgeMax, ddx * fp));
          oy = Math.max(-nudgeMax, Math.min(nudgeMax, ddy * fp));
        }

        const o3 = n * 3;
        dots[o3] = cx + x + ox;
        dots[o3 + 1] = cy + y + oy;
        dots[o3 + 2] = dia / 2;
        dotLevel[n] = level;
        counts[level + 1]++;
        n++;
      }
    }
    if (n === 0) return;

    // ── Pass 3: counting sort by alpha level, one path + fill per level.
    for (let l = 1; l <= ALPHA_LEVELS; l++) counts[l] += counts[l - 1];
    const order = this.order;
    for (let d = 0; d < n; d++) order[counts[dotLevel[d]]++] = d;
    ctx.fillStyle = `rgb(${Math.round(f.rgb[0])}, ${Math.round(f.rgb[1])}, ${Math.round(f.rgb[2])})`;
    let start = 0;
    for (let l = 0; l < ALPHA_LEVELS; l++) {
      const end = counts[l];
      if (end > start) {
        ctx.globalAlpha = l / (ALPHA_LEVELS - 1);
        ctx.beginPath();
        for (let q = start; q < end; q++) {
          const o3 = order[q] * 3;
          const r = dots[o3 + 2];
          ctx.moveTo(dots[o3] + r, dots[o3 + 1]);
          ctx.arc(dots[o3], dots[o3 + 1], r, 0, TAU);
        }
        ctx.fill();
      }
      start = end;
    }
  }
}

/** Shared pointer easing (presence + position), identical for every host. */
export function stepSilkPointer(
  p: { on: boolean; tx: number; ty: number; x: number; y: number; presence: number },
  dt: number,
  allowed: boolean,
) {
  const on = p.on && allowed;
  p.presence += ((on ? 1 : 0) - p.presence) * (1 - Math.exp(-dt / (on ? 0.22 : 0.6)));
  if (p.presence < 0.01) {
    p.x = p.tx;
    p.y = p.ty;
  } else {
    const pk = 1 - Math.exp(-dt / 0.12);
    p.x += (p.tx - p.x) * pk;
    p.y += (p.ty - p.y) * pk;
  }
}
