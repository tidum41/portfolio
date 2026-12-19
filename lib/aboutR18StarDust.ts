/**
 * Star dust silk engine for /about (r18).
 *
 * Strictly soft-edged circles only — zero outlines, zero rings, zero harsh lines,
 * zero 2-tone photo cutouts. Built as a direct relative of components/PS3Silk.tsx,
 * combining Q-Games' XMB star dust, VOT core-to-dust density falloff, and subtle
 * per-point phase shimmer.
 *
 * Performance: soft radial-alpha disc sprites are pre-baked on tiny offscreen
 * canvases and blitted with drawImage + globalAlpha (sub-millisecond per frame),
 * capped at 30fps and frozen under prefers-reduced-motion.
 */

import type { R11AudioBands } from "@/lib/aboutR11Audio";
import { mixRgb, smoothstep, type RGB } from "@/lib/aboutR11Color";

const TAU = Math.PI * 2;

export type DustTier = 0 | 1 | 2; // 0 = large soft presence, 1 = medium silk dust, 2 = pinpoint dust

export type DustPoint = {
  /** Normalized coordinates inside the patch or halo, 0..1. */
  u: number;
  v: number;
  /** Scale hierarchy tier: 0 (large soft), 1 (medium), 2 (pinpoint tail). */
  tier: DustTier;
  /** Base radius multiplier inside its tier, 0.7..1.35. */
  sizeJitter: number;
  /** Individual per-point shimmer phase offset, 0..TAU. */
  phase: number;
  /** Individual shimmer frequency, rad/s (calm, non-uniform). */
  freq: number;
  /** Individual base opacity weight, 0.55..1.0. */
  weight: number;
  /** Small organic drift seed. */
  driftSeed: number;
};

/** Deterministic mulberry32 PRNG so fields never flicker or jump across mounts. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Van der Corput radical inverse for low-discrepancy stratified dust placement. */
function halton(index: number, base: number): number {
  let f = 1;
  let r = 0;
  let i = index;
  while (i > 0) {
    f /= base;
    r += f * (i % base);
    i = Math.floor(i / base);
  }
  return r;
}

/**
 * Generates a stratified mixed-scale dust cloud:
 * ~8% large soft presences, ~30% medium points, ~62% pinpoint dust tail.
 */
export function createDustField(count: number, seed: number): DustPoint[] {
  const rng = mulberry32(seed);
  const pts: DustPoint[] = new Array(count);
  const offset = Math.floor(rng() * 120) + 17;

  for (let i = 0; i < count; i++) {
    const h = i + offset;
    // Stratified Halton with gentle organic jitter so there is zero visible lattice.
    const u = Math.min(0.995, Math.max(0.005, halton(h, 2) + (rng() - 0.5) * 0.045));
    const v = Math.min(0.995, Math.max(0.005, halton(h, 3) + (rng() - 0.5) * 0.045));

    const rTier = rng();
    const tier: DustTier = rTier < 0.085 ? 0 : rTier < 0.385 ? 1 : 2;

    pts[i] = {
      u,
      v,
      tier,
      sizeJitter: 0.72 + rng() * 0.62,
      phase: rng() * TAU,
      freq: 0.34 + rng() * 0.44,
      weight: 0.58 + rng() * 0.42,
      driftSeed: rng() * TAU,
    };
  }
  return pts;
}

/**
 * Pre-baked soft radial-alpha circle sprite (zero hard edge, zero outline).
 * Uses a smooth cubic-Gaussian falloff so even large presences dissolve softly
 * into --color-bg without looking like hard discs or stage bloom.
 */
export class SoftDiscSprite {
  private canvas: HTMLCanvasElement | null = null;
  private lastKey = "";

  get(rgb: RGB, softness: "core" | "soft" = "soft"): HTMLCanvasElement | null {
    if (typeof document === "undefined") return null;
    const r = Math.round(rgb[0]);
    const g = Math.round(rgb[1]);
    const b = Math.round(rgb[2]);
    const key = `${r},${g},${b},${softness}`;
    if (this.canvas && this.lastKey === key) return this.canvas;

    const size = 64;
    const c = this.canvas ?? document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    if (!ctx) return null;

    ctx.clearRect(0, 0, size, size);
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    if (softness === "core") {
      grad.addColorStop(0, `rgba(${r},${g},${b},1)`);
      grad.addColorStop(0.28, `rgba(${r},${g},${b},0.82)`);
      grad.addColorStop(0.58, `rgba(${r},${g},${b},0.28)`);
      grad.addColorStop(0.84, `rgba(${r},${g},${b},0.05)`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    } else {
      grad.addColorStop(0, `rgba(${r},${g},${b},0.88)`);
      grad.addColorStop(0.24, `rgba(${r},${g},${b},0.56)`);
      grad.addColorStop(0.55, `rgba(${r},${g},${b},0.18)`);
      grad.addColorStop(0.82, `rgba(${r},${g},${b},0.03)`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    this.canvas = c;
    this.lastKey = key;
    return c;
  }
}

/**
 * Evaluates 3 invisible PS3-style laminar silk strand curves at normalized (u, v).
 * Returns 0..1 proximity density — highest along the curves, smoothly falling off
 * into atmospheric dust.
 */
export function silkStrandDensity(
  u: number,
  v: number,
  phase: number,
  seed: number,
): number {
  let acc = 0;
  // Three related laminar strands (echoing PS3Silk's horizontal flowing sheets)
  for (let s = 0; s < 3; s++) {
    const baseV = 0.28 + s * 0.22;
    const amp = 0.085 + s * 0.022;
    const freq = 3.1 + s * 0.85;
    const spd = 0.85 + s * 0.22;
    const curveV =
      baseV +
      amp * Math.sin(u * freq + phase * spd + seed + s * 1.9) +
      0.035 * Math.cos(u * (freq * 1.65) - phase * 0.55 + seed * 1.4 + s);
    const dv = v - curveV;
    const sigma = 0.125 + s * 0.025;
    const g = Math.exp(-(dv * dv) / (2 * sigma * sigma));
    acc = Math.max(acc, g);
  }
  return acc;
}

/**
 * Career patch easter egg: a 5-row keyboard expressed purely as soft blurred
 * Gaussian density (zero key outlines, zero rectangles), with a wide sparse gap
 * at the bottom center reading as the spacebar.
 */
export function keyboardDensityField(u: number, v: number): number {
  // Slight organic tilt (-6 deg) centered at (0.5, 0.52)
  const cx = u - 0.5;
  const cy = v - 0.52;
  const cos = 0.9945;
  const sin = -0.1045;
  const lx = cx * cos - cy * sin;
  const ly = cx * sin + cy * cos;

  // Soft outer keyboard envelope (never a hard rectangle)
  const envX = Math.exp(-Math.pow(lx / 0.34, 4));
  const envY = Math.exp(-Math.pow(ly / 0.22, 4));
  const env = envX * envY;
  if (env < 0.01) return 0;

  // Five soft rows across ly in [-0.16, +0.16]
  const rowCenters = [-0.145, -0.072, 0.0, 0.072, 0.145];
  const rowCounts = [11, 10, 10, 9, 7];
  let best = 0;

  for (let r = 0; r < 5; r++) {
    const dy = ly - rowCenters[r];
    if (Math.abs(dy) > 0.09) continue;
    const rowEnv = Math.exp(-(dy * dy) / (2 * 0.026 * 0.026));

    if (r === 4) {
      // Bottom row: wide sparse gap in the center reading as the spacebar,
      // framed by soft modifier clusters on the left & right.
      const leftMods = Math.exp(-Math.pow((lx + 0.23) / 0.085, 2));
      const rightMods = Math.exp(-Math.pow((lx - 0.23) / 0.085, 2));
      // Very faint soft bar ridge below/around the sparse spacebar pocket
      const spaceGap = 1 - 0.85 * Math.exp(-Math.pow(lx / 0.13, 2));
      best = Math.max(best, rowEnv * Math.max(leftMods, rightMods) * 0.92 * spaceGap);
      continue;
    }

    const cols = rowCounts[r];
    const span = 0.56;
    const stagger = (r % 2) * 0.018;
    const step = span / (cols - 1);
    const localU = lx + span * 0.5 - stagger;
    const nearest = Math.round(localU / step);
    if (nearest >= 0 && nearest < cols) {
      const dx = localU - nearest * step;
      // Blurred enough that keys read as soft density clusters, never diagrams
      const keyBump = Math.exp(-(dx * dx) / (2 * 0.022 * 0.022));
      best = Math.max(best, rowEnv * keyBump);
    }
  }

  return best * env;
}

/**
 * Intro patch easter egg: The Marías moon as a soft crescent of negative space
 * where dust is absent, framed by slightly denser atmospheric dust around it.
 * Returns { absence: 0..1 (1 = clear crescent void), rim: 0..1 (1 = denser halo) }.
 */
export function mariasCrescentField(u: number, v: number): { absence: number; rim: number } {
  // Centered gently in the right-of-bio patch
  const dx = (u - 0.56) * 1.15;
  const dy = v - 0.48;
  const rOuter = Math.hypot(dx, dy);

  // Offset inner disc carves the crescent void
  const dxIn = dx - 0.11;
  const dyIn = dy + 0.035;
  const rInner = Math.hypot(dxIn, dyIn);

  // Soft outer moon disc minus soft offset inner disc = smooth negative-space crescent
  const outerMoon = 1 - smoothstep(0.14, 0.25, rOuter);
  const innerCut = 1 - smoothstep(0.11, 0.21, rInner);
  const absence = Math.max(0, outerMoon * (1 - innerCut * 0.92));

  // Slightly denser dust halo hugging the outer edge of the crescent
  const rimBand =
    Math.exp(-Math.pow((rOuter - 0.24) / 0.085, 2)) *
    (1 - smoothstep(0.08, 0.22, innerCut));

  return { absence, rim: rimBand };
}

/**
 * Smooth radial-elliptical patch dissolution mask (zero rectangular edges).
 * Fades softly to 0 well before the canvas boundary and fades along `quietSide`
 * so page copy stays 100% crisp and unobstructed.
 */
export function patchEnvelope(u: number, v: number, quietSide: "left" | "right"): number {
  const dx = (u - 0.5) * 2;
  const dy = (v - 0.5) * 2;
  const r = Math.hypot(dx * 0.95, dy * 1.02);
  const radial = 1 - smoothstep(0.42, 0.98, r);
  const quiet =
    quietSide === "left"
      ? smoothstep(0.04, 0.34, u)
      : 1 - smoothstep(0.66, 0.96, u);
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

/** Smoothed calm audio state for the player star-dust field (settles over ~3s on pause). */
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

  // Calm rise, slow ~2.8s settle when paused so the dust never snaps dead.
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
 * canvas so dust particles around each side of the cover inherit the true local edge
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
    // Lift very dark cover edges slightly so they read as star dust on #101214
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

/** Soft-disc sprite bank for 8 angular cover-edge sectors on the player. */
export class SectorSpriteBank {
  private sprites: SoftDiscSprite[] = Array.from({ length: EDGE_SECTORS }, () => new SoftDiscSprite());

  get(sectorIndex: number, rgb: RGB, softness: "core" | "soft" = "soft"): HTMLCanvasElement | null {
    const i = ((sectorIndex % EDGE_SECTORS) + EDGE_SECTORS) % EDGE_SECTORS;
    return this.sprites[i].get(rgb, softness);
  }
}

export { EDGE_SECTORS };
