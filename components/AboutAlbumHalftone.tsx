"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { useTdCanvas, type TdDraw } from "@/components/aboutR11Canvas";
import type { R11AudioBands } from "@/lib/aboutR11Audio";
import { R11_SPECTRUM_BANDS } from "@/lib/aboutR11Audio";
import { smoothstep, type RGB } from "@/lib/aboutR11Color";
import type { R11Tuning } from "@/lib/aboutR11Tuning";

/** A kick's travelling wave front: its own origin, harmonic and phase, so no two
 * beats draw the same shape. */
type Front = {
  age: number;
  life: number;
  strength: number;
  /** Origin offset from the cover centre, px. */
  ox: number;
  oy: number;
  /** Angular harmonic (2..5 lobes on the front) and its phase. */
  k: number;
  phase: number;
};

/** A hi-hat / snare spark: a few oversized, crisp dots that die in ~0.2s. */
type Glint = { x: number; y: number; age: number; life: number; strength: number };

const MAX_FRONTS = 3;
const MAX_GLINTS = 18;
const TAU = Math.PI * 2;
const GOLDEN = 2.399963229728653;

/** Deterministic 0..1 hash (per dot / per event), no allocation. */
function hash(n: number): number {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/** Shortest signed angle between two angles, radians. */
function angleDelta(a: number, b: number): number {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  else if (d < -Math.PI) d += TAU;
  return d;
}

/** Three orbiting lobes: base orbit speed, start angle, and which band feeds them. */
const LOBES = [
  { speed: 0.21, offset: 0.4, feed: "bass" },
  { speed: -0.13, offset: 2.5, feed: "lowMid" },
  { speed: 0.08, offset: 4.4, feed: "mid" },
] as const;

/**
 * Album-colour halftone behind the cover (/about).
 *
 * A square dot grid centred on the cover, read as a small TouchDesigner network.
 * Dots stay on their lattice; their scale, luminance and a sub-cell displacement move:
 *
 *   idle pool   (Ramp TOP)      an off-centre light pool behind the sleeve. Three
 *                               eccentric lobes orbit it at different speeds, so even
 *                               paused the silhouette is never a static circle.
 *   lobes       (Noise CHOP)    low-mids push the lobes' orbit and swell them (bass /
 *                               low-mid / mid each own one), dragging the pool off-axis.
 *   shear       (Displace TOP)  a curl-noise velocity field, stirred by the mids,
 *                               displaces the field and nudges the dots, so rows
 *                               ripple and warp across the canvas.
 *   radial EQ   (CHOP to TOP)   the 24 log bands wrap the pool, bass at the bottom.
 *   feedback    (Feedback TOP)  audio-driven dot energy decays over `trailMs`.
 *   fronts      (Trigger CHOP)  each kick launches a travelling wave front from an
 *                               offset origin with its own harmonic and phase, so
 *                               each beat looks different; dots ride the crest outward.
 *   glints      (flux trigger)  hi-hat / snare transients spark short-lived, oversized,
 *                               radially jittered accent dots; continuous spectral
 *                               flux adds a fine scatter while the mix is busy.
 * Under 780px the phone calibration (tuning.mobileGain / mobileDot) applies.
 */
export default function AboutAlbumHalftone({
  rgb,
  frame,
  boost,
  bandsRef,
  tuningRef,
  enabled,
}: {
  /** Theme-adapted album accent. */
  rgb: RGB;
  /** Size of whatever sits on the stage (cover or live photo), CSS px. */
  frame: { w: number; h: number };
  /** Photographed artist hovered: a little more presence. */
  boost: boolean;
  bandsRef: MutableRefObject<R11AudioBands>;
  tuningRef: MutableRefObject<R11Tuning>;
  enabled: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetRef = useRef({ rgb, frame, boost });
  useEffect(() => {
    targetRef.current = { rgb, frame, boost };
  }, [rgb, frame, boost]);

  const sim = useRef({
    t: 0,
    rgb: [...rgb] as RGB,
    hw: frame.w / 2,
    hh: frame.h / 2,
    boost: boost ? 1 : 0,
    /** Feedback buffer: one energy value per grid dot. */
    energy: new Float32Array(0),
    gridKey: "",
    fronts: [] as Front[],
    glints: [] as Glint[],
    lastKickSeq: 0,
    lastSnapSeq: 0,
    /** Integrated lobe orbit (low-mid driven) and shear phase (mid driven). */
    lobeDrift: 0,
    shearPhase: 0,
    /** Flux scatter re-rolls every ~45ms, not every frame, so it sparkles, not hisses. */
    scatterClock: 0,
    scatterSeed: 1,
  });

  const drawRef = useRef<TdDraw>(() => {});
  const hotRef = useRef<() => boolean>(() => false);

  useEffect(() => {
    hotRef.current = () =>
      bandsRef.current.playing > 0.01 || sim.current.fronts.length > 0 || sim.current.glints.length > 0;
    drawRef.current = (ctx, w, h, dt, reduced, compact) => {
      const s = sim.current;
      const target = targetRef.current;
      const tune = tuningRef.current;
      const bands = bandsRef.current;
      const k = reduced ? 1 : 1 - Math.exp(-dt / 0.22);

      s.t += dt * tune.idleSpeed;
      s.rgb = [
        s.rgb[0] + (target.rgb[0] - s.rgb[0]) * k,
        s.rgb[1] + (target.rgb[1] - s.rgb[1]) * k,
        s.rgb[2] + (target.rgb[2] - s.rgb[2]) * k,
      ];
      const kf = reduced ? 1 : 1 - Math.exp(-dt / 0.12);
      s.hw += (target.frame.w / 2 - s.hw) * kf;
      s.hh += (target.frame.h / 2 - s.hh) * kf;
      s.boost += ((target.boost ? 1 : 0) - s.boost) * (reduced ? 1 : 1 - Math.exp(-dt / 0.2));

      // Phone calibration: smaller halo, so more gain and slightly fuller dots.
      const gainM = compact ? tune.mobileGain : 1;
      const dotM = compact ? tune.mobileDot : 1;
      const play = bands.playing;
      const bass = Math.min(1.4, bands.bass * gainM);
      const mid = Math.min(1.4, bands.mid * gainM);
      const lowMid = Math.min(1.4, bands.lowMid * gainM);
      const treble = Math.min(1.4, bands.treble * gainM);
      const level = Math.min(1.4, bands.level * gainM);
      const flux = Math.min(1, bands.flux * gainM);
      const dyn = bands.dynamics;
      const intensity = tune.albumIntensity * (1 + s.boost * 0.22);
      const reach = tune.albumReach * (compact ? 1.12 : 1);
      const pitch = Math.max(3, tune.pitch);
      const maxD = pitch * tune.dotSize * dotM;
      const minD = Math.min(maxD, pitch * tune.minDot * dotM);
      const trailK = Math.exp(-dt / Math.max(0.02, tune.trailMs / 1000));
      const lumLift = (dotM - 1) * 0.4;

      const cx = w / 2;
      const cy = h / 2;
      const spec = bands.spectrum;
      const last = R11_SPECTRUM_BANDS - 1;
      const t = s.t;
      const half = Math.max(s.hw, s.hh);
      const ringFrom = half * 1.02;
      const maxR = half * 1.42 + reach + pitch;
      // Fronts die before the canvas edge, so they are never cut into a square.
      const ringTo = Math.max(ringFrom + pitch * 4, Math.min(maxR + pitch * 2, Math.min(w, h) / 2 - pitch * 1.5));

      // ── Integrators: lobes orbit with low-mids (and lurch on kicks); shear with mids.
      s.lobeDrift += dt * (0.12 * tune.idleSpeed + (lowMid * 0.9 + bands.kick * 0.7) * play);
      s.shearPhase += dt * (0.22 * tune.idleSpeed + mid * 2.1 * play * tune.shear);

      // ── Kick -> one travelling wave front, each with its own origin / harmonic / phase.
      if (bands.kickSeq !== s.lastKickSeq) {
        s.lastKickSeq = bands.kickSeq;
        if (tune.albumKickRing && play > 0.3 && !reduced) {
          const seq = bands.kickSeq;
          const a = seq * GOLDEN + s.lobeDrift;
          const off = pitch * (1.5 + 3.5 * hash(seq * 3.1)) * (0.6 + bands.kickStrength);
          s.fronts.push({
            age: 0,
            life: Math.max(0.32, (tune.kickDecayMs / 1000) * (1.3 + 0.5 * hash(seq * 7.7))),
            strength: bands.kickStrength * (0.75 + 0.5 * dyn),
            ox: Math.cos(a) * off,
            oy: Math.sin(a) * off,
            k: 2 + Math.floor(hash(seq * 1.3) * 4),
            phase: hash(seq * 5.9) * TAU,
          });
          if (s.fronts.length > MAX_FRONTS) s.fronts.shift();
        }
      }
      for (const f of s.fronts) f.age += dt;
      s.fronts = s.fronts.filter((f) => f.age < f.life);

      // ── Hi-hat / snare -> a cluster of glints around the halo.
      if (bands.snapSeq !== s.lastSnapSeq) {
        s.lastSnapSeq = bands.snapSeq;
        if (tune.albumGlint > 0 && play > 0.3 && !reduced) {
          const seq = bands.snapSeq;
          const n = Math.round((2 + bands.snapStrength * 4) * Math.min(2, tune.albumGlint));
          const a0 = hash(seq * 2.3) * TAU;
          for (let g = 0; g < n; g++) {
            const a = a0 + (hash(seq * 11 + g) - 0.5) * 2.4;
            const r = ringFrom + pitch + hash(seq * 17 + g * 3) * (reach * 0.95);
            s.glints.push({
              x: Math.cos(a) * r,
              y: Math.sin(a) * r,
              age: 0,
              life: 0.12 + 0.12 * hash(seq * 23 + g),
              strength: bands.snapStrength * (0.7 + 0.3 * hash(seq * 29 + g)),
            });
          }
          if (s.glints.length > MAX_GLINTS) s.glints.splice(0, s.glints.length - MAX_GLINTS);
        }
      }
      for (const g of s.glints) g.age += dt;
      s.glints = s.glints.filter((g) => g.age < g.life);

      s.scatterClock += dt;
      if (s.scatterClock > 0.045) {
        s.scatterClock = 0;
        s.scatterSeed = (s.scatterSeed * 1.618 + 0.731) % 1000;
      }
      const scatterP = reduced ? 0 : flux * 0.06 * tune.albumGlint * play;

      let specMean = 0;
      for (let i = 0; i <= last; i++) specMean += spec[i];
      specMean /= R11_SPECTRUM_BANDS;

      // ── Lobes: angle, angular width and amplitude per lobe (radians / px).
      const lobeAmt = tune.albumLobes;
      const feeds = { bass, lowMid, mid };
      const lobeA = [0, 0, 0];
      const lobeW = [0, 0, 0];
      const lobeAmp = [0, 0, 0];
      let ecx = 0;
      let ecy = 0;
      for (let i = 0; i < LOBES.length; i++) {
        const L = LOBES[i];
        lobeA[i] = L.offset + s.lobeDrift * (L.speed * 6) + 0.6 * Math.sin(t * 0.17 * (i + 1) + i * 1.9);
        lobeW[i] = 0.5 + 0.22 * Math.sin(t * 0.23 + i * 1.7) + 0.25 * feeds[L.feed] * play;
        lobeAmp[i] =
          lobeAmt * reach * (0.16 + 0.06 * Math.sin(t * 0.31 + i * 2.2) + play * (0.55 * feeds[L.feed] + 0.25 * dyn));
        // Eccentricity: the pool centre leans toward the strongest lobes.
        ecx += Math.cos(lobeA[i]) * lobeAmp[i];
        ecy += Math.sin(lobeA[i]) * lobeAmp[i];
      }
      const pcx = ecx * 0.22 + Math.cos(t * 0.16 + 0.9) * (5 + 2 * Math.sin(t * 0.37));
      const pcy = ecy * 0.22 + Math.sin(t * 0.16 + 0.9) * (5 + 2 * Math.sin(t * 0.37));

      const baseR = half * 1.12 + reach * (0.28 + 0.04 * Math.sin(t * 0.5)) * (1 + s.boost * 0.35);
      const pumpR = play * (reach * 0.42 * Math.min(1.2, level) + bass * pitch * 1.5);
      const inner = half * 0.92;

      // Curl-noise shear (px at peak). Idle: a slow breath; playing: mids stir it hard.
      const shearAmt = tune.shear * pitch * (0.35 + play * (0.5 + 2.6 * mid + 1.2 * flux));
      const S = 1 / Math.max(1, half * 1.6);
      const sp = s.shearPhase;
      const nudgeMax = pitch * 0.45;

      const nx = Math.floor(cx / pitch);
      const ny = Math.floor(cy / pitch);
      const cols = nx * 2 + 1;
      const key = `${cols}x${ny * 2 + 1}`;
      if (s.gridKey !== key) {
        s.gridKey = key;
        s.energy = new Float32Array(cols * (ny * 2 + 1));
      }
      const energy = s.energy;
      const spectrumOn = tune.albumSpectrum && play > 0.001;
      const fronts = s.fronts;
      const glints = s.glints;
      const glintR2 = pitch * pitch * 1.6;

      ctx.fillStyle = `rgb(${Math.round(s.rgb[0])}, ${Math.round(s.rgb[1])}, ${Math.round(s.rgb[2])})`;

      for (let j = -ny; j <= ny; j++) {
        const dy = j * pitch;
        const qy = Math.abs(dy) - s.hh;
        const row = (j + ny) * cols;
        for (let i = -nx; i <= nx; i++) {
          const dx = i * pitch;
          const qx = Math.abs(dx) - s.hw;
          const idx = row + i + nx;
          // Under the sleeve, plus a hair of breathing room off its edge.
          if (qx <= 3 && qy <= 3) {
            energy[idx] = 0;
            continue;
          }
          const rc = Math.sqrt(dx * dx + dy * dy);
          if (rc > ringTo + pitch * 2) {
            energy[idx] = 0;
            continue;
          }

          // Soft canvas-edge falloff: the field always fades before the canvas bounds.
          const edgeRoom = Math.min(cx - Math.abs(dx), cy - Math.abs(dy));
          const edgeFade = smoothstep(pitch * 0.5, pitch * 4.5, edgeRoom);
          if (edgeFade <= 0) {
            energy[idx] = 0;
            continue;
          }

          // Curl-noise shear: psi = sin(1.9u + p) cos(1.4v - 0.7p) + 0.5 sin(2.7u - 2.2v + 1.3p).
          const u = dx * S;
          const v = dy * S;
          const s1 = Math.sin(1.9 * u + sp), c1 = Math.cos(1.9 * u + sp);
          const s2 = Math.sin(1.4 * v - sp * 0.7), c2 = Math.cos(1.4 * v - sp * 0.7);
          const c3 = Math.cos(2.7 * u - 2.2 * v + sp * 1.3);
          const dpsiDu = 1.9 * c1 * c2 + 1.35 * c3;
          const dpsiDv = -1.4 * s1 * s2 - 1.1 * c3;
          const vx = dpsiDv;
          const vy = -dpsiDu;
          const sx = dx + vx * shearAmt;
          const sy = dy + vy * shearAmt;

          const px = sx - pcx;
          const py = sy - pcy;
          const r = Math.sqrt(px * px + py * py);
          const theta = Math.atan2(py, px);

          // Lobes bulge the pool's silhouette in their direction.
          let lobeR = 0;
          for (let L = 0; L < 3; L++) {
            const d = angleDelta(theta, lobeA[L]) / lobeW[L];
            lobeR += lobeAmp[L] * Math.exp(-d * d);
          }

          // Idle pool (asymmetric even when paused: the idle lobes are always on).
          const idleR = baseR + lobeR * (1 - play * 0.4);
          const fall0 = Math.max(0, Math.min(1, (idleR - r) / Math.max(1, idleR - inner)));
          const base = fall0 * Math.sqrt(fall0);

          // Audio drive: pump + lobes + radial EQ, through the feedback buffer.
          let drive = 0;
          let band = 0;
          if (play > 0.001) {
            let R = baseR + pumpR + lobeR;
            if (spectrumOn) {
              const uu = Math.atan2(Math.abs(dx), dy) / Math.PI;
              const f = uu * last;
              const i0 = Math.floor(f);
              const i1 = Math.min(last, i0 + 1);
              band = spec[i0] + (spec[i1] - spec[i0]) * (f - i0);
              R += (band - specMean) * reach * 1.1 * play;
            }
            R = Math.min(maxR, R);
            const fall = Math.max(0, Math.min(1, (R - r) / Math.max(1, R - inner)));
            drive = Math.max(0, fall * Math.sqrt(fall) - base) * play;
          }
          const e = Math.max(energy[idx] * trailK, drive);
          energy[idx] = e < 0.002 ? 0 : e;

          // Kick wave fronts: a crisp, harmonically bent crest from an offset origin,
          // phase-displaced around the circle so each beat draws its own shape.
          let crest = 0;
          let push = 0;
          for (const f of fronts) {
            const p = f.age / f.life;
            const fx = dx - f.ox;
            const fy = dy - f.oy;
            const fr = Math.sqrt(fx * fx + fy * fy);
            const fa = Math.atan2(fy, fx);
            const travel = ringFrom + (ringTo - ringFrom) * (1 - (1 - p) * (1 - p));
            const bend = Math.sin(f.k * fa + f.phase + p * 3) * pitch * 1.6 * (1 - p);
            const d = (fr - travel - bend) / pitch;
            const prof = d > 0 ? Math.exp(-d * d * 1.6) : Math.exp(-d * d * 0.3);
            const amt = prof * f.strength * (1 - p) * (1 - p);
            crest += amt * 0.85;
            push += amt;
          }
          if (crest > 0) crest *= 1 - smoothstep(ringTo - pitch * 2, ringTo + pitch, rc);

          // Glints: crisp oversized sparks with radial jitter.
          let glint = 0;
          for (const g of glints) {
            const gx = dx - g.x;
            const gy = dy - g.y;
            const d2 = gx * gx + gy * gy;
            if (d2 > glintR2 * 4) continue;
            const p = g.age / g.life;
            glint += Math.exp(-d2 / glintR2) * g.strength * (1 - p) * (1 - p);
          }
          // Busy-mix scatter: a sparse, re-rolled sprinkle inside the lit halo.
          if (scatterP > 0 && (base > 0.08 || e > 0.08) && hash(idx * 0.618 + s.scatterSeed) < scatterP) {
            glint = Math.max(glint, 0.45 + 0.4 * flux);
          }
          glint = Math.min(1.2, glint * tune.albumGlint);

          const edgeD = Math.max(qx, qy);
          const rim = 1 - smoothstep(0, pitch * 2.5, edgeD);
          let tone =
            base * (0.86 + bass * 0.18 * play) + e + crest + rim * treble * 0.16 * play + glint * 0.6;
          tone = Math.min(1, tone) * edgeFade;
          if (tone < 0.05) continue;

          let dia = minD + (maxD - minD) * Math.sqrt(tone) * Math.min(1.3, intensity);
          if (glint > 0.05) {
            // The jump to an oversized dot scales with albumGlint too (full at >= 1).
            const spark = maxD * (1 + 0.45 * Math.min(1, glint));
            if (spark > dia) dia += (spark - dia) * Math.min(1, tune.albumGlint);
          }
          if (dia < 0.6) continue;

          // Sub-cell displacement: rows ripple with the shear, crests ride outward,
          // glints jitter radially. Capped so the lattice still reads as a grid.
          let ox = vx * shearAmt * 0.22;
          let oy = vy * shearAmt * 0.22;
          if (push > 0 || glint > 0) {
            const inv = rc > 0 ? 1 / rc : 0;
            const radial = push * pitch * 0.5 + glint * pitch * 0.4 * (hash(idx + s.lastSnapSeq) - 0.3);
            ox += dx * inv * radial;
            oy += dy * inv * radial;
          }
          if (ox > nudgeMax) ox = nudgeMax;
          else if (ox < -nudgeMax) ox = -nudgeMax;
          if (oy > nudgeMax) oy = nudgeMax;
          else if (oy < -nudgeMax) oy = -nudgeMax;

          const lum = 0.2 + lumLift + 0.62 * tone + band * 0.18 * play + glint * 0.35;
          ctx.globalAlpha = Math.min(1, lum * Math.min(1, intensity));
          ctx.beginPath();
          ctx.arc(cx + dx + ox, cy + dy + oy, dia / 2, 0, TAU);
          ctx.fill();
        }
      }
    };
  }, [bandsRef, tuningRef]);

  useTdCanvas(canvasRef, drawRef, hotRef, enabled);

  return <canvas ref={canvasRef} className="r11-album-halftone" aria-hidden="true" />;
}
