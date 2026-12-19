/**
 * The things the /about page patches reminisce about (r17).
 *
 * Every subject becomes the same thing: a small "ink density" field (0..1) on one
 * shared frame, already cut to its own organic silhouette. So the patch is never
 * a rectangle: The Marías is the stage moon, Getty Villa an arch, London a
 * tower, table tennis a paddle, the Christmas square a tree, the GSKT-00 a
 * tilted slab. Photos are read once at 112x90; the keyboard blueprint and the
 * silk wave are procedural, so there is something to draw on the very first frame.
 */

import { smoothstep } from "@/lib/aboutR11Color";
import { noise2 } from "@/lib/aboutR17TrashMachine";

export const FIELD_W = 112;
export const FIELD_H = 90;
/** Half width of the shared frame; y runs -1..1, x runs -ASPECT..ASPECT. */
export const FIELD_ASPECT = FIELD_W / FIELD_H;

export const R17_SUBJECT_IDS = [
  "keyboard-blueprint",
  "the-marias",
  "gskt-00",
  "getty-villa",
  "silk-wave",
  "london",
  "sf-christmas",
  "table-tennis",
] as const;
export type R17SubjectId = (typeof R17_SUBJECT_IDS)[number];

/** Also the DialKit image picker's choices. */
export const R17_PHOTO_SRC = {
  "gskt-00": "/images/about/r10/gskt-00.webp",
  "the-marias": "/images/about/r10/the-marias.webp",
  london: "/images/about/r10/london.webp",
  "getty-villa": "/images/about/bento-top-right.webp",
  "table-tennis": "/images/about/r10/table-tennis.webp",
  "sf-christmas": "/images/about/r10/san-francisco-christmas.webp",
} as const;

type Sdf = (x: number, y: number) => number;

const circle = (x: number, y: number, cx: number, cy: number, r: number) => Math.hypot(x - cx, y - cy) - r;

function capsule(x: number, y: number, ax: number, ay: number, bx: number, by: number, r: number) {
  const px = x - ax;
  const py = y - ay;
  const vx = bx - ax;
  const vy = by - ay;
  const h = Math.max(0, Math.min(1, (px * vx + py * vy) / (vx * vx + vy * vy)));
  return Math.hypot(px - vx * h, py - vy * h) - r;
}

function roundBox(x: number, y: number, hw: number, hh: number, r: number) {
  const qx = Math.abs(x) - hw + r;
  const qy = Math.abs(y) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

type PhotoSpec = {
  /** Crop of the source, fractions [x, y, w, h]. */
  crop: readonly [number, number, number, number];
  /** Which end of the tonal scale is printed (same in both themes: it is one print). */
  ink: "dark" | "light";
  /** Tone window on the inked luminance, 0..1. */
  curve: readonly [number, number];
  /** Sobel edge emphasis. */
  edge: number;
  /** Faint screen inside the silhouette so the shape reads where the photo is empty. */
  floor: number;
  shape: Sdf;
};

const PHOTOS: Record<keyof typeof R17_PHOTO_SRC, PhotoSpec> = {
  // The stage moon and the singer's silhouette inside it.
  "the-marias": {
    crop: [0.06, 0.0, 0.88, 0.72],
    ink: "light",
    curve: [0.42, 1.08],
    edge: 0.75,
    floor: 0.05,
    shape: (x, y) => circle(x, y, 0.02, -0.02, 0.94),
  },
  "gskt-00": {
    crop: [0.06, 0.2, 0.88, 0.52],
    ink: "dark",
    curve: [0.3, 0.72],
    edge: 0.95,
    floor: 0.07,
    shape: (x, y) => roundBox(x * 0.99 + y * 0.14, y * 0.99 - x * 0.14, 1.16, 0.62, 0.3),
  },
  // A tower with a clock face: Big Ben, very abstractly.
  london: {
    crop: [0.22, 0.04, 0.6, 0.92],
    ink: "light",
    curve: [0.1, 0.56],
    edge: 0.7,
    floor: 0.13,
    shape: (x, y) => Math.min(capsule(x, y, 0.02, -0.56, 0.02, 0.9, 0.42), circle(x, y, 0.02, -0.34, 0.6), roundBox(x, y - 0.62, 0.98, 0.34, 0.3)),
  },
  "getty-villa": {
    crop: [0.06, 0.02, 0.84, 0.96],
    ink: "dark",
    curve: [0.34, 0.9],
    edge: 0.6,
    floor: 0.06,
    // Arch: semicircle over a plinth.
    shape: (x, y) => Math.min(circle(x, y, 0, -0.12, 0.8), roundBox(x, y - 0.38, 0.8, 0.52, 0.04)),
  },
  // A paddle and its handle.
  "table-tennis": {
    crop: [0.2, 0.16, 0.66, 0.62],
    ink: "dark",
    curve: [0.52, 1.0],
    edge: 0.55,
    floor: 0.07,
    shape: (x, y) => Math.min(circle(x, y, 0.14, -0.14, 0.82), capsule(x, y, -0.3, 0.38, -0.8, 0.86, 0.17)),
  },
  // A soft tree over the square.
  "sf-christmas": {
    crop: [0.3, 0.02, 0.7, 0.96],
    ink: "dark",
    curve: [0.44, 1.02],
    edge: 0.75,
    floor: 0.07,
    shape: (x, y) => {
      const t = Math.max(0, Math.min(1, (y + 0.95) / 1.85));
      return Math.max(Math.abs(x) - (0.08 + 1.1 * Math.pow(t, 0.85)), Math.abs(y) - 0.93);
    },
  },
};

const CUSTOM_SHAPE: Sdf = (x, y) => Math.pow(Math.pow(Math.abs(x) / 1.14, 2.6) + Math.pow(Math.abs(y) / 0.9, 2.6), 1 / 2.6) - 1;

/**
 * Silhouette at (x, y): `env` is the soft fill with a slightly hand-pulled edge
 * (never the frame's box), `rim` a thin contour just inside it, so the moon, the
 * arch or the paddle still reads where the photo itself is empty.
 */
function silhouette(shape: Sdf, x: number, y: number): { env: number; rim: number } {
  const d = shape(x, y) + (noise2(x * 2.3 + 7.1, y * 2.3 + 3.7) - 0.5) * 0.12;
  const frame = smoothstep(1.02, 0.86, Math.max(Math.abs(x) / FIELD_ASPECT, Math.abs(y)));
  const q = (d + 0.07) / 0.045;
  return { env: smoothstep(0.08, -0.18, d) * frame, rim: Math.exp(-q * q) * frame };
}

/** Read one image into an ink density field. Returns null if it cannot be read. */
function fieldFromImage(img: HTMLImageElement, spec: PhotoSpec | null): Float32Array | null {
  const c = document.createElement("canvas");
  c.width = FIELD_W;
  c.height = FIELD_H;
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g || !img.naturalWidth) return null;
  const [cx, cy, cw, ch] = spec?.crop ?? [0, 0, 1, 1];
  // Cover-fit the crop into the frame.
  let sw = img.naturalWidth * cw;
  let sh = img.naturalHeight * ch;
  let sx = img.naturalWidth * cx;
  let sy = img.naturalHeight * cy;
  if (sw / sh > FIELD_ASPECT) {
    sx += (sw - sh * FIELD_ASPECT) / 2;
    sw = sh * FIELD_ASPECT;
  } else {
    sy += (sh - sw / FIELD_ASPECT) / 2;
    sh = sw / FIELD_ASPECT;
  }
  let data: Uint8ClampedArray;
  try {
    g.drawImage(img, sx, sy, sw, sh, 0, 0, FIELD_W, FIELD_H);
    data = g.getImageData(0, 0, FIELD_W, FIELD_H).data;
  } catch {
    return null;
  }

  const n = FIELD_W * FIELD_H;
  const lum = new Float32Array(n);
  const hist = new Uint32Array(256);
  let mean = 0;
  for (let i = 0; i < n; i++) {
    const v = (data[i * 4] * 0.2126 + data[i * 4 + 1] * 0.7152 + data[i * 4 + 2] * 0.0722) | 0;
    lum[i] = v / 255;
    hist[v]++;
    mean += v / 255;
  }
  mean /= n;
  // Local contrast: stretch the 2nd..98th percentiles to 0..1.
  const at = (q: number) => {
    let acc = 0;
    for (let v = 0; v < 256; v++) {
      acc += hist[v];
      if (acc >= n * q) return v / 255;
    }
    return 1;
  };
  const lo = at(0.02);
  const span = Math.max(0.12, at(0.98) - lo);
  for (let i = 0; i < n; i++) lum[i] = Math.max(0, Math.min(1, (lum[i] - lo) / span));

  // Uploads: print whichever end of the scale is the minority.
  const ink = spec?.ink ?? (mean > 0.5 ? "dark" : "light");
  const [c0, c1] = spec?.curve ?? [0.22, 0.8];
  const edgeK = spec?.edge ?? 0.6;
  const floor = spec?.floor ?? 0.06;
  const shape = spec?.shape ?? CUSTOM_SHAPE;

  const out = new Float32Array(n);
  for (let j = 0; j < FIELD_H; j++) {
    for (let i = 0; i < FIELD_W; i++) {
      const d = j * FIELD_W + i;
      const x = ((i + 0.5) / FIELD_W) * 2 * FIELD_ASPECT - FIELD_ASPECT;
      const y = ((j + 0.5) / FIELD_H) * 2 - 1;
      const { env, rim } = silhouette(shape, x, y);
      if (env <= 0 && rim <= 0.02) continue;
      const l = lum[d];
      let t = smoothstep(c0, c1, ink === "dark" ? 1 - l : l);
      if (i > 0 && j > 0 && i < FIELD_W - 1 && j < FIELD_H - 1) {
        const u = d - FIELD_W;
        const b = d + FIELD_W;
        const gx = lum[u + 1] + 2 * lum[d + 1] + lum[b + 1] - lum[u - 1] - 2 * lum[d - 1] - lum[b - 1];
        const gy = lum[b - 1] + 2 * lum[b] + lum[b + 1] - lum[u - 1] - 2 * lum[u] - lum[u + 1];
        t += edgeK * Math.min(1, Math.max(0, Math.hypot(gx, gy) - 0.22) * 0.55);
      }
      out[d] = Math.max(Math.min(1, floor + t * (1 - floor)) * env, rim * 0.5);
    }
  }
  return out;
}

// ─────────────────────────────────────────────────────────────────────────────
// GSKT-00 blueprint: a 60% layout, tilted like a model on a desk
// ─────────────────────────────────────────────────────────────────────────────

/** Key widths in units, row by row (15u wide, 5 rows). */
const ROWS: readonly (readonly number[])[] = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
  [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
  [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
  [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75],
  [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25],
];

/** Keys as [x, y, w, h] in units, origin at the board centre. */
export const R17_KEYS: readonly (readonly [number, number, number, number])[] = ROWS.flatMap((row, j) => {
  let x = -7.5;
  return row.map((w) => {
    const key = [x + 0.1, j - 2.5 + 0.1, w - 0.2, 0.8] as const;
    x += w;
    return key;
  });
});

/** Board units -> shared frame: scale, a gentle turn and a little shear. */
export const R17_KB_TRANSFORM = (() => {
  const s = (FIELD_ASPECT * 2 * 0.9) / 16;
  const rot = -0.2;
  const skew = -0.16;
  const sy = 1.22;
  const a = Math.cos(rot) * s;
  const b = Math.sin(rot) * s;
  const c = (Math.cos(rot) * skew - Math.sin(rot) * sy) * s;
  const d = (Math.sin(rot) * skew + Math.cos(rot) * sy) * s;
  return { a, b, c, d };
})();

function keyboardField(): Float32Array {
  const out = new Float32Array(FIELD_W * FIELD_H);
  const { a, b, c, d } = R17_KB_TRANSFORM;
  const det = a * d - b * c;
  const at = (x: number, y: number) => {
    const u = (d * x - c * y) / det;
    const v = (-b * x + a * y) / det;
    const board = roundBox(u, v, 7.95, 2.95, 0.7);
    if (board > 0.5) return 0;
    // Case rim.
    if (Math.abs(board) < 0.22) return 0.66;
    if (board > 0) return 0;
    const row = Math.floor(v + 2.5);
    if (row < 0 || row > 4) return 0;
    let kx = -7.5;
    for (const w of ROWS[row]) {
      if (u < kx + w) {
        if (u < kx) break;
        const q = roundBox(u - (kx + w / 2), v - (row - 2), w / 2 - 0.08, 0.42, 0.18);
        if (q > 0) return 0;
        // Spacebar and modifiers print solid; alphas vary like a worn set.
        return w > 6 ? 0.92 : w > 1.1 ? 0.72 : 0.3 + 0.55 * noise2(kx * 0.9, row * 1.7);
      }
      kx += w;
    }
    return 0;
  };
  for (let j = 0; j < FIELD_H; j++) {
    for (let i = 0; i < FIELD_W; i++) {
      let sum = 0;
      for (let sj = 0; sj < 3; sj++) {
        for (let si = 0; si < 3; si++) {
          const x = ((i + (si + 0.5) / 3) / FIELD_W) * 2 * FIELD_ASPECT - FIELD_ASPECT;
          const y = ((j + (sj + 0.5) / 3) / FIELD_H) * 2 - 1;
          sum += at(x, y);
        }
      }
      out[j * FIELD_W + i] = sum / 9;
    }
  }
  return out;
}

/** PS3 silk: three interfering ribbons, drifting. Written in place each frame. */
export function writeSilkField(out: Float32Array, t: number) {
  for (let j = 0; j < FIELD_H; j++) {
    const y = ((j + 0.5) / FIELD_H) * 2 - 1;
    for (let i = 0; i < FIELD_W; i++) {
      const x = ((i + 0.5) / FIELD_W) * 2 * FIELD_ASPECT - FIELD_ASPECT;
      const taper = smoothstep(FIELD_ASPECT, FIELD_ASPECT * 0.45, Math.abs(x));
      const a = 0.34 * Math.sin(x * 1.9 + t * 0.21) + 0.1 * Math.sin(x * 4.1 - t * 0.13);
      const b = 0.42 * Math.sin(x * 1.35 - t * 0.16 + 2.2) + 0.08;
      const c = 0.26 * Math.sin(x * 2.6 + t * 0.11 + 4.0) - 0.3;
      const ribbon = (cy: number, w: number) => {
        const q = (y - cy) / w;
        // Crisp lit edge on top, soft shaded side below.
        return Math.exp(-(q < 0 ? q * q * 5 : q * q));
      };
      const light = ribbon(a, 0.3) * 0.95 + ribbon(b, 0.24) * 0.7 + ribbon(c, 0.15) * 0.45;
      out[j * FIELD_W + i] = Math.min(1, light) * taper * smoothstep(1, 0.72, Math.abs(y));
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared cache
// ─────────────────────────────────────────────────────────────────────────────

const cache = new Map<string, Float32Array | "loading" | "failed">();

function load(key: string, src: string, spec: PhotoSpec | null) {
  cache.set(key, "loading");
  const img = new Image();
  img.decoding = "async";
  img.onload = () => cache.set(key, fieldFromImage(img, spec) ?? "failed");
  img.onerror = () => cache.set(key, "failed");
  img.src = src;
}

/**
 * The field for a subject (or `custom:<src>`), or null while it is still loading.
 * The first request starts the load; nothing is ever fetched twice.
 */
export function subjectField(id: string): Float32Array | null {
  let hit = cache.get(id);
  if (hit === undefined) {
    if (id === "keyboard-blueprint") {
      cache.set(id, keyboardField());
    } else if (id === "silk-wave") {
      const f = new Float32Array(FIELD_W * FIELD_H);
      writeSilkField(f, 0);
      cache.set(id, f);
    } else if (id.startsWith("custom:")) {
      // Keep only the last few picks so data URLs do not pile up. Never just one:
      // a morph reads the outgoing and incoming image in the same frame.
      const custom = [...cache.keys()].filter((k) => k.startsWith("custom:"));
      for (const k of custom.slice(0, -3)) cache.delete(k);
      const src = id.slice(7);
      const known = (Object.keys(R17_PHOTO_SRC) as (keyof typeof R17_PHOTO_SRC)[]).find((k) => R17_PHOTO_SRC[k] === src);
      load(id, src, known ? PHOTOS[known] : null);
    } else if (id in PHOTOS) {
      const k = id as keyof typeof PHOTOS;
      load(id, R17_PHOTO_SRC[k], PHOTOS[k]);
    } else {
      cache.set(id, "failed");
    }
    hit = cache.get(id);
  }
  return hit instanceof Float32Array ? hit : null;
}

/** Bilinear sample at frame coords (x in -ASPECT..ASPECT, y in -1..1). */
export function sampleField(f: Float32Array, x: number, y: number): number {
  const gx = ((x + FIELD_ASPECT) / (2 * FIELD_ASPECT)) * FIELD_W - 0.5;
  const gy = ((y + 1) / 2) * FIELD_H - 0.5;
  if (gx < 0 || gy < 0 || gx >= FIELD_W - 1 || gy >= FIELD_H - 1) return 0;
  const i = gx | 0;
  const j = gy | 0;
  const fx = gx - i;
  const fy = gy - j;
  const d = j * FIELD_W + i;
  const top = f[d] + (f[d + 1] - f[d]) * fx;
  const bot = f[d + FIELD_W] + (f[d + FIELD_W + 1] - f[d + FIELD_W]) * fx;
  return top + (bot - top) * fy;
}
