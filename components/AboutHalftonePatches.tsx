"use client";

import "./AboutHalftonePatches.css";
import { useEffect, useRef, type MutableRefObject } from "react";
import { useTdCanvas, type TdDraw } from "@/components/aboutR11Canvas";
import type { R11AudioBands } from "@/lib/aboutR11Audio";
import { mixRgb, smoothstep, type RGB } from "@/lib/aboutR11Color";
import type { R11Tuning } from "@/lib/aboutR11Tuning";

export type TdPatchKind = "intro" | "career";

const PATCH_SHAPE: Record<
  TdPatchKind,
  { angle: number; freq: number; seed: number; rx: number; ry: number; tint: number }
> = {
  // Beside the bio, in the empty grid cell to its right.
  intro: { angle: 0.52, freq: 5.4, seed: 0.7, rx: 0.62, ry: 0.5, tint: 0.4 },
  // In the left rail beside the lower photos / Experience.
  career: { angle: -0.6, freq: 4.8, seed: 2.6, rx: 0.5, ry: 0.62, tint: 0.32 },
};

/** A kick's sweep: a crest that travels across the patch along its own heading. */
type Sweep = { age: number; life: number; strength: number; ca: number; sa: number };
const MAX_SWEEPS = 3;
/** Extra dimming on phones, where the patches sit close to text. */
const COMPACT_PATCH_ATTENUATION = 0.6;

function hash(n: number): number {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * One localized TouchDesigner-style halftone patch (/about).
 *
 * TD network, in canvas form (dots stay on a fixed grid; only scale/luminance move):
 *   Ramp TOP      soft elliptical mask, so the patch has no hard box.
 *   Noise TOP     travelling ridges: stripes along the patch's own angle.
 *   Displace TOP  the ridge field is sampled through a curl-noise velocity field
 *                 (divergence-free, so it swirls instead of smearing). Paused: slow
 *                 drift. Playing: mids stir the flow harder.
 *   audio         bass swells the dots on the crests, treble lifts crest luminance,
 *                 mids push the ridge phase (integrated, so it never jumps) and shear
 *                 the dot rows, low-mids pull the mask off-centre, each kick throws
 *                 the phase forward and sends a crest sweeping across the patch on
 *                 a new heading, and hi-hat / snare transients spark a sprinkle of
 *                 oversized dots.
 *   Feedback TOP  the audio-driven part of each dot decays over `trailMs`.
 * Under 780px the phone calibration (tuning.mobileGain / mobileDot) applies, and the
 * whole patch is dimmed further so it stays behind the text.
 * The pointer is a soft local light inside the mask; nothing ripples outward.
 */
export default function AboutHalftonePatch({
  kind,
  rgb,
  dark,
  bandsRef,
  tuningRef,
  enabled,
}: {
  kind: TdPatchKind;
  rgb: RGB;
  dark: boolean;
  bandsRef: MutableRefObject<R11AudioBands>;
  tuningRef: MutableRefObject<R11Tuning>;
  enabled: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shape = PATCH_SHAPE[kind];

  const targetRef = useRef<RGB>(rgb);
  useEffect(() => {
    const neutral: RGB = dark ? [170, 176, 190] : [92, 96, 110];
    targetRef.current = mixRgb(neutral, rgb, shape.tint);
  }, [rgb, dark, shape.tint]);

  const sim = useRef({
    phase: shape.seed,
    flow: shape.seed * 3,
    burst: 0,
    lastKickSeq: 0,
    lastSnapSeq: 0,
    sweeps: [] as Sweep[],
    spark: 0,
    sparkSeed: 0,
    rgb: [...rgb] as RGB,
    energy: new Float32Array(0),
    gridKey: "",
  });
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0, on: false, presence: 0 });

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const p = pointer.current;
      p.on = x > -40 && y > -40 && x < r.width + 40 && y < r.height + 40;
      p.tx = x;
      p.ty = y;
    };
    const onLeave = () => {
      pointer.current.on = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [enabled]);

  const drawRef = useRef<TdDraw>(() => {});
  const hotRef = useRef<() => boolean>(() => false);

  useEffect(() => {
    hotRef.current = () =>
      bandsRef.current.playing > 0.01 ||
      sim.current.burst > 0.01 ||
      sim.current.sweeps.length > 0 ||
      sim.current.spark > 0.01 ||
      pointer.current.on ||
      pointer.current.presence > 0.01;

    drawRef.current = (ctx, w, h, dt, reduced, compact) => {
      const s = sim.current;
      const tune = tuningRef.current;
      const bands = bandsRef.current;
      const p = pointer.current;
      const react = tune.patchReactivity * (compact ? tune.mobileGain : 1);
      const dotM = compact ? tune.mobileDot : 1;
      const play = bands.playing;
      const bass = Math.min(1.3, bands.bass * react);
      const mid = Math.min(1.3, bands.mid * react);
      const lowMid = Math.min(1.3, bands.lowMid * react);
      const treble = Math.min(1.3, bands.treble * react);

      // Kick -> phase burst (a velocity impulse that decays in ~180ms) and a crest
      // sweeping across the patch on a heading that rotates by the golden angle.
      if (bands.kickSeq !== s.lastKickSeq) {
        s.lastKickSeq = bands.kickSeq;
        if (play > 0.3 && !reduced) {
          s.burst += tune.kickBurst * bands.kickStrength * react * 5.5;
          if (tune.patchSweeps) {
            const a = shape.angle + bands.kickSeq * 2.399963 + (hash(bands.kickSeq) - 0.5) * 0.8;
            s.sweeps.push({
              age: 0,
              life: 0.5 + 0.25 * hash(bands.kickSeq * 3.3),
              strength: bands.kickStrength * Math.min(1.3, react),
              ca: Math.cos(a),
              sa: Math.sin(a),
            });
            if (s.sweeps.length > MAX_SWEEPS) s.sweeps.shift();
          }
        }
      }
      s.burst *= Math.exp(-dt / 0.18);
      if (s.burst < 0.001) s.burst = 0;
      for (const sw of s.sweeps) sw.age += dt;
      s.sweeps = s.sweeps.filter((sw) => sw.age < sw.life);

      // Hi-hat / snare -> a sparse sprinkle of oversized dots, re-seeded per hit.
      if (bands.snapSeq !== s.lastSnapSeq) {
        s.lastSnapSeq = bands.snapSeq;
        if (play > 0.3 && !reduced && tune.patchSparks > 0) {
          s.spark = Math.max(s.spark, bands.snapStrength * Math.min(1.3, react));
          s.sparkSeed = bands.snapSeq * 7.31;
        }
      }
      s.spark *= Math.exp(-dt / 0.11);
      if (s.spark < 0.002) s.spark = 0;

      // Integrated phase: idle drift + mid-driven push + kick bursts.
      s.phase += dt * (0.38 * tune.idleSpeed + tune.ridgeSpeed * mid * 1.6 * play + s.burst);
      s.flow += dt * (0.16 * tune.idleSpeed + mid * 0.5 * play);
      const k = reduced ? 1 : 1 - Math.exp(-dt / 0.3);
      const tgt = targetRef.current;
      s.rgb = [
        s.rgb[0] + (tgt[0] - s.rgb[0]) * k,
        s.rgb[1] + (tgt[1] - s.rgb[1]) * k,
        s.rgb[2] + (tgt[2] - s.rgb[2]) * k,
      ];

      const lensOn = tune.pointerLens && !reduced && p.on;
      p.presence += ((lensOn ? 1 : 0) - p.presence) * (1 - Math.exp(-dt / (lensOn ? 0.18 : 0.45)));
      if (p.presence < 0.01) {
        p.x = p.tx;
        p.y = p.ty;
      } else {
        const pk = 1 - Math.exp(-dt / 0.09);
        p.x += (p.tx - p.x) * pk;
        p.y += (p.ty - p.y) * pk;
      }

      ctx.fillStyle = `rgb(${Math.round(s.rgb[0])}, ${Math.round(s.rgb[1])}, ${Math.round(s.rgb[2])})`;

      const pitch = Math.max(3, tune.pitch);
      const maxD = pitch * tune.dotSize * dotM;
      const minD = Math.min(maxD, pitch * tune.minDot * dotM);
      const opacity = Math.min(1, tune.patchOpacity * (compact ? 1 + (dotM - 1) * 1.5 : 1));
      const trailK = Math.exp(-dt / Math.max(0.02, tune.trailMs / 1000));
      // Applied to the final alpha, so treble and spark highlights are dimmed too.
      const dim = compact ? COMPACT_PATCH_ATTENUATION : 1;
      const ca = Math.cos(shape.angle);
      const sa = Math.sin(shape.angle);
      // Mask centre: idle drift, pulled further off-centre by the low-mids.
      const lean = 0.07 + 0.14 * lowMid * play;
      const ox = lean * Math.sin(s.flow * 0.8 + shape.seed);
      const oy = lean * 0.85 * Math.cos(s.flow * 0.6 + shape.seed * 0.7);
      const invRx = 1 / (shape.rx * shape.rx);
      const invRy = 1 / (shape.ry * shape.ry);
      const lensR2 = 2 * 64 * 64;
      const sx = (w % pitch) / 2 + pitch / 2;
      const sy = (h % pitch) / 2 + pitch / 2;
      const cols = Math.ceil((w - sx) / pitch);
      const rows = Math.ceil((h - sy) / pitch);
      const key = `${cols}x${rows}`;
      if (s.gridKey !== key) {
        s.gridKey = key;
        s.energy = new Float32Array(cols * rows);
      }
      const energy = s.energy;

      // Curl-noise displacement, in normalised units: `curl` grid cells at peak.
      const curlAmt = (tune.curl * pitch * (1 + mid * 1.1 * play)) / Math.max(w, h);
      // Visible shear of the dots themselves (px), capped under half a cell.
      const shearPx = tune.shear * pitch * (0.08 + 0.5 * mid * play);
      const nudgeMax = pitch * 0.42;
      const sweeps = s.sweeps;
      const sparkP = s.spark * 0.14 * tune.patchSparks;
      const ft = s.flow;
      const a1 = 1.7, b1 = 1.3, a2 = 2.6, b2 = -2.1;
      const t1 = ft * 0.9 + shape.seed, t2 = -ft * 0.7, t3 = ft * 1.2 + shape.seed * 2;

      for (let row = 0; row < rows; row++) {
        const y = sy + row * pitch;
        const v = (y / h) * 2 - 1;
        for (let col = 0; col < cols; col++) {
          const x = sx + col * pitch;
          const idx = row * cols + col;
          const u = (x / w) * 2 - 1;
          const edge = 1 - smoothstep(0.78, 0.97, Math.max(Math.abs(u), Math.abs(v)));
          if (edge <= 0) {
            energy[idx] = 0;
            continue;
          }
          const mu = u - ox;
          const mv = v - oy;
          const mask = Math.exp(-(mu * mu * invRx + mv * mv * invRy) * 1.7) * edge;
          if (mask < 0.03) {
            energy[idx] = 0;
            continue;
          }

          // psi = sin(a1 u + t1) cos(b1 v + t2) + 0.5 sin(a2 u + b2 v + t3); vel = curl(psi).
          const s1 = Math.sin(a1 * u + t1), c1 = Math.cos(a1 * u + t1);
          const s2 = Math.sin(b1 * v + t2), c2 = Math.cos(b1 * v + t2);
          const c3 = Math.cos(a2 * u + b2 * v + t3);
          const dpsiDu = a1 * c1 * c2 + 0.5 * a2 * c3;
          const dpsiDv = -b1 * s1 * s2 + 0.5 * b2 * c3;
          const du = u - dpsiDv * curlAmt;
          const dv = v + dpsiDu * curlAmt;

          const along = du * ca + dv * sa;
          const across = -du * sa + dv * ca;
          const wave = 0.5 + 0.5 * Math.sin(along * shape.freq + s.phase + 0.6 * Math.sin(across * 1.8 + s.phase * 0.37));
          const band = smoothstep(0.12, 0.95, wave);

          const idle = mask * (0.24 + 0.76 * band);
          // Kick sweeps: a crest crossing the patch along its own heading.
          let sweep = 0;
          for (const sw of sweeps) {
            const q = sw.age / sw.life;
            const pos = -1.3 + 2.6 * (1 - (1 - q) * (1 - q));
            const d = (u * sw.ca + v * sw.sa - pos) / 0.16;
            sweep += Math.exp(-d * d) * sw.strength * (1 - q);
          }
          // Audio drive, through the feedback buffer.
          const drive = mask * (band * (bass * 0.55 + bands.kick * react * 0.22) + sweep * 0.7) * play;
          const e = Math.max(energy[idx] * trailK, drive);
          energy[idx] = e < 0.002 ? 0 : e;

          const spark =
            sparkP > 0 && mask > 0.12 && hash(idx * 0.618 + s.sparkSeed) < sparkP ? s.spark : 0;

          let tone = idle + e + spark * 0.5;
          if (p.presence > 0.01) {
            const ddx = x - p.x;
            const ddy = y - p.y;
            tone += 0.32 * p.presence * Math.exp(-(ddx * ddx + ddy * ddy) / lensR2) * smoothstep(0.03, 0.25, mask);
          }
          tone = Math.min(1, tone);
          if (tone < 0.05) continue;

          let dia = minD + (maxD - minD) * Math.sqrt(tone);
          if (spark > 0) dia = Math.max(dia, maxD * (1 + 0.35 * spark));
          if (dia < 0.6) continue;
          let nx = -dpsiDv * shearPx;
          let ny = dpsiDu * shearPx;
          if (nx > nudgeMax) nx = nudgeMax;
          else if (nx < -nudgeMax) nx = -nudgeMax;
          if (ny > nudgeMax) ny = nudgeMax;
          else if (ny < -nudgeMax) ny = -nudgeMax;
          ctx.globalAlpha =
            dim * Math.min(1, opacity * (0.42 + 0.5 * tone) + treble * 0.24 * band * mask * play + spark * 0.3);
          ctx.beginPath();
          ctx.arc(x + nx, y + ny, dia / 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };
  }, [bandsRef, tuningRef, shape]);

  useTdCanvas(canvasRef, drawRef, hotRef, enabled);

  return (
    <div className={`r11-patch r11-patch--${kind}`} aria-hidden="true">
      <canvas ref={canvasRef} className="r11-patch-canvas" />
    </div>
  );
}
