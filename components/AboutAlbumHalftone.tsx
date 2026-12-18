"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { useTdCanvas, type TdDraw } from "@/components/aboutR11Canvas";
import type { R11AudioBands } from "@/lib/aboutR11Audio";
import { smoothstep, type RGB } from "@/lib/aboutR11Color";
import type { R11Tuning } from "@/lib/aboutR11Tuning";

const TAU = Math.PI * 2;

/**
 * Silk sheets, in the order they are added as `silkLayers` grows (so any count
 * stays balanced). Positions are in band units: v = -1 is the top of the band,
 * +1 the bottom, and the cover covers roughly |v| < 0.7, so the two hems run
 * above and below the sleeve and the inner sheets thread behind it, showing in
 * the side margins. Same recipe as the homepage PS3 strands: a slow sine with a
 * crisp lit edge and a shaded side, mirrored between the upper and lower group
 * so the sheets fold toward each other.
 *
 *   cy     resting height          amp    crest height        freq   waves across
 *   spd    laminar speed           w      shaded-side width   c      luminance
 *   depth  pointer parallax depth  lower  mirrored group      ph/h2  phase, 2nd-harmonic phase
 */
const STRANDS = [
  { cy: -0.48, amp: 0.15, freq: 0.7, spd: 1.0, w: 0.16, c: 0.95, depth: 0.62, lower: false, ph: 2.1, h2: 0.9 },
  { cy: 0.28, amp: 0.17, freq: 0.85, spd: 0.85, w: 0.15, c: 0.88, depth: 0.8, lower: true, ph: 1.2, h2: 2.6 },
  { cy: -0.87, amp: 0.05, freq: 0.55, spd: 0.6, w: 0.11, c: 0.82, depth: 0.32, lower: false, ph: 0.4, h2: 4.1 },
  { cy: 0.87, amp: 0.05, freq: 0.6, spd: 0.55, w: 0.11, c: 0.82, depth: 0.4, lower: true, ph: 5.1, h2: 1.7 },
  { cy: -0.14, amp: 0.2, freq: 1.15, spd: 0.75, w: 0.1, c: 0.58, depth: 1.0, lower: false, ph: 4.0, h2: 3.3 },
  { cy: 0.58, amp: 0.12, freq: 1.35, spd: 1.2, w: 0.09, c: 0.52, depth: 0.9, lower: true, ph: 3.3, h2: 0.2 },
] as const;
const NS = STRANDS.length;

/** Alpha levels the dots are batched into: one fill() per level, not per dot. */
const ALPHA_LEVELS = 24;
/** Deepest sheet's parallax travel at the band edge, pointerTilt 1, px. */
const PARALLAX_PX = 10;
/** r * exp(-r^2 / R^2) peaks at 0.4289R, so the pull's peak equals pointerPull. */
const PULL_PEAK = 0.4289;

type Audio = { level: number; bass: number; lowMid: number; mid: number; treble: number };

/**
 * Album-colour halftone behind the cover (/about): the homepage's PS3 XMB silk,
 * rendered as a TouchDesigner heightfield on a fixed orthogonal dot grid.
 *
 *   strands     (Noise CHOP -> Ramp)  six horizontal silk sheets travel
 *                                     laminarly left to right; each has a crisp lit
 *                                     edge, a shaded side and a quiet 2nd harmonic.
 *                                     The grid never rotates or drifts.
 *   envelope    (Rectangle TOP)       a feathered rectangular band around the
 *                                     sleeve: wider at the sides than above and
 *                                     below, with near-square corners.
 *   heightfield (Lookup TOP)          summed silk light -> dot radius through a
 *                                     gamma curve and soft contour terraces; crests
 *                                     catch extra ridge luminance.
 *   sculpt      (Lag CHOP)            heavily lagged audio bends the silk itself:
 *                                     bass tightens the folds, mids speed the flow,
 *                                     level lifts the crests, treble sharpens ridge
 *                                     contrast, low-mids separate the sheets. No
 *                                     rings, bursts or popping dots.
 *   pointer     (fine pointers)       sheets lean toward the cursor by depth,
 *                                     nearby strands fold toward it, and the
 *                                     lattice points close to it shift toward it.
 *                                     A static, eased lens: never a ripple.
 * Under 780px the phone calibration (tuning.mobileGain / mobileDot) applies.
 * Reduced motion: one still frame of the silk (no flow, audio or pointer).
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

  /** Cursor relative to the canvas centre, CSS px (fine pointers only). */
  const pointer = useRef({ on: false, tx: 0, ty: 0, x: 0, y: 0, presence: 0 });

  const sim = useRef({
    rgb: [...rgb] as RGB,
    hw: frame.w / 2,
    hh: frame.h / 2,
    boost: boost ? 1 : 0,
    /** Integrated laminar phase per sheet. */
    phase: STRANDS.map((s) => s.ph),
    audio: { level: 0, bass: 0, lowMid: 0, mid: 0, treble: 0 } as Audio,
    // Reusable buffers (resized only when the grid changes).
    gridKey: "",
    colY: new Float32Array(0),
    colRidge: new Float32Array(0),
    dots: new Float32Array(0),
    dotLevel: new Uint8Array(0),
    order: new Uint32Array(0),
    levelStart: new Uint32Array(ALPHA_LEVELS + 1),
  });

  // Pointer coupling: listen on the stage (the canvas itself ignores the pointer).
  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host || !enabled) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const p = pointer.current;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !fine.matches) return;
      const r = canvas.getBoundingClientRect();
      p.tx = e.clientX - (r.left + r.width / 2);
      p.ty = e.clientY - (r.top + r.height / 2);
      p.on = true;
    };
    const onLeave = () => {
      p.on = false;
    };
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    return () => {
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      p.on = false;
    };
  }, [enabled]);

  const drawRef = useRef<TdDraw>(() => {});
  const hotRef = useRef<() => boolean>(() => false);

  useEffect(() => {
    hotRef.current = () => {
      const a = sim.current.audio;
      return (
        bandsRef.current.playing > 0.01 ||
        pointer.current.on ||
        pointer.current.presence > 0.01 ||
        a.level + a.bass + a.mid > 0.004
      );
    };

    drawRef.current = (ctx, w, h, dt, reduced, compact) => {
      const s = sim.current;
      const target = targetRef.current;
      const tune = tuningRef.current;
      const bands = bandsRef.current;
      const p = pointer.current;

      // ── Colour, frame and boost ease (snap under reduced motion).
      const k = reduced ? 1 : 1 - Math.exp(-dt / 0.22);
      s.rgb = [
        s.rgb[0] + (target.rgb[0] - s.rgb[0]) * k,
        s.rgb[1] + (target.rgb[1] - s.rgb[1]) * k,
        s.rgb[2] + (target.rgb[2] - s.rgb[2]) * k,
      ];
      const kf = reduced ? 1 : 1 - Math.exp(-dt / 0.12);
      s.hw += (target.frame.w / 2 - s.hw) * kf;
      s.hh += (target.frame.h / 2 - s.hh) * kf;
      s.boost += ((target.boost ? 1 : 0) - s.boost) * (reduced ? 1 : 1 - Math.exp(-dt / 0.2));

      // ── Sculpt envelopes: a second, slower Lag CHOP on top of the analyser's
      // envelopes, so the silk is shaped by phrasing, never by individual hits.
      const gainM = compact ? tune.mobileGain : 1;
      const play = reduced ? 0 : bands.playing;
      const a = s.audio;
      const lag = Math.max(0.06, tune.sculptLagMs / 1000);
      const kUp = 1 - Math.exp(-dt / lag);
      const kDown = 1 - Math.exp(-dt / (lag * 1.6));
      const follow = (cur: number, raw: number) => {
        const tgt = Math.min(1.2, raw * gainM) * play;
        return cur + (tgt - cur) * (tgt > cur ? kUp : kDown);
      };
      a.level = follow(a.level, bands.level);
      a.bass = follow(a.bass, bands.bass);
      a.lowMid = follow(a.lowMid, bands.lowMid);
      a.mid = follow(a.mid, bands.mid);
      a.treble = follow(a.treble, bands.treble);

      // ── Pointer lens: eased presence and position (off under reduced motion).
      const lensOn = p.on && !reduced;
      p.presence += ((lensOn ? 1 : 0) - p.presence) * (1 - Math.exp(-dt / (lensOn ? 0.22 : 0.6)));
      if (p.presence < 0.01) {
        p.x = p.tx;
        p.y = p.ty;
      } else {
        const pk = 1 - Math.exp(-dt / 0.12);
        p.x += (p.tx - p.x) * pk;
        p.y += (p.ty - p.y) * pk;
      }
      const pres = reduced ? 0 : p.presence;

      // ── Laminar flow: every sheet travels horizontally; mids add velocity.
      const speed = tune.silkSpeed * (1 + tune.phaseVelocity * a.mid);
      for (let i = 0; i < NS; i++) s.phase[i] += dt * STRANDS[i].spd * speed;

      // ── Geometry
      const cx = w / 2;
      const cy = h / 2;
      const pitch = Math.max(3, tune.pitch);
      const dotM = compact ? tune.mobileDot : 1;
      const maxD = pitch * tune.dotSize * dotM;
      const minD = Math.min(maxD, pitch * tune.minDot * dotM);
      const lumLift = (dotM - 1) * 0.4;
      const intensity = tune.albumIntensity * (1 + s.boost * 0.18);
      const dotScale = Math.min(1.3, intensity);
      const alphaScale = Math.min(1, intensity);

      const reachX = Math.max(4, tune.albumReach * (compact ? 1.1 : 1));
      const reachY = Math.max(4, reachX * tune.silkBand);
      const bandU = s.hw + reachX; // half-width of the band, px
      const bandV = s.hh + reachY; // half-height of the band, px
      // Superellipse exponent: corner 0 -> ~16 (square), 1 -> 2 (ellipse).
      const cornerN = 2 + (1 - tune.silkCorner) * (1 - tune.silkCorner) * 14;
      const invRx = 1 / reachX;
      const invRy = 1 / reachY;

      // Audio sculpting of the silk.
      const layers = Math.max(1, Math.min(NS, Math.round(tune.silkLayers)));
      const ampK = tune.silkAmplitude * (1 + tune.crestLift * a.level);
      const sep = 1 + tune.harmonicSeparation * a.lowMid * 0.3;
      const fold = Math.max(1, tune.silkFold * (1 + tune.foldTension * a.bass * 0.6));
      const h2Amp = 0.22 * (1 + tune.foldTension * a.bass * 0.8);
      const ridgeGain = 0.22 * (1 + tune.ridgeContrast * a.treble * 1.5);
      const toneContrast = 1 + tune.ridgeContrast * a.treble * 0.6;
      const terrace = Math.max(0, Math.min(1, tune.silkTerrace));
      const freqK = tune.silkFrequency * Math.PI;
      const gamma = Math.max(0.2, tune.silkGamma);

      // Pointer terms (px, canvas-centre space).
      const R = Math.max(8, tune.pointerRadius);
      const invR2 = 1 / (R * R);
      const invRv2 = 1 / (R * R * 1.96);
      const foldAmt = Math.min(0.6, tune.pointerFold) * pres;
      const pullPx = tune.pointerPull * pitch * pres;
      const pullK = pullPx / (R * PULL_PEAK);
      const nudgeMax = pitch * 0.5;
      const pxN = Math.max(-1, Math.min(1, p.x / bandU)) * pres * tune.pointerTilt;
      const pyN = Math.max(-1, Math.min(1, p.y / bandV)) * pres * tune.pointerTilt;

      // ── Grid buffers
      const nx = Math.floor(cx / pitch);
      const ny = Math.floor(cy / pitch);
      const cols = nx * 2 + 1;
      const rows = ny * 2 + 1;
      const key = `${cols}x${rows}`;
      if (s.gridKey !== key) {
        s.gridKey = key;
        s.colY = new Float32Array(cols * NS);
        s.colRidge = new Float32Array(cols * NS);
        s.dots = new Float32Array(cols * rows * 3);
        s.dotLevel = new Uint8Array(cols * rows);
        s.order = new Uint32Array(cols * rows);
      }
      const colY = s.colY;
      const colRidge = s.colRidge;

      // ── Pass 1: each sheet's height and ridge per column (the strands only
      // vary along x, so this is cols x layers, not one per dot).
      for (let i = -nx; i <= nx; i++) {
        const x = i * pitch;
        const u = x / bandU;
        const gx = foldAmt > 0 ? Math.exp(-(x - p.x) * (x - p.x) * invR2) : 0;
        const base = (i + nx) * NS;
        for (let L = 0; L < layers; L++) {
          const st = STRANDS[L];
          const ang = u * st.freq * freqK - s.phase[L] + pxN * st.depth * 0.5;
          const sa = Math.sin(ang);
          const v = st.cy * sep + st.amp * ampK * (sa + h2Amp * Math.sin(2 * ang + st.h2));
          let y = v * bandV + pyN * st.depth * PARALLAX_PX;
          if (gx > 0.001) {
            const dy = p.y - y;
            y += dy * foldAmt * gx * Math.exp(-dy * dy * invRv2);
          }
          colY[base + L] = y;
          colRidge[base + L] = 1 - ridgeGain + ridgeGain * sa * sa;
        }
      }

      // ── Pass 2: heightfield per lattice point.
      const dots = s.dots;
      const dotLevel = s.dotLevel;
      const counts = s.levelStart;
      counts.fill(0);
      let n = 0;
      const widthK = tune.silkThickness * bandV;

      for (let j = -ny; j <= ny; j++) {
        const y = j * pitch;
        const qy = Math.abs(y) - s.hh;
        const ay = qy > 0 ? qy * invRy : 0;
        if (ay >= 1) continue;
        for (let i = -nx; i <= nx; i++) {
          const x = i * pitch;
          const qx = Math.abs(x) - s.hw;
          // Under the sleeve, plus a hair of breathing room off its edge.
          if (qx <= 3 && qy <= 3) continue;
          const ax = qx > 0 ? qx * invRx : 0;
          if (ax >= 1) continue;

          // Rectangular band envelope with near-square, feathered corners.
          const d =
            ax === 0 ? ay : ay === 0 ? ax : Math.pow(Math.pow(ax, cornerN) + Math.pow(ay, cornerN), 1 / cornerN);
          const env = 1 - smoothstep(0.5, 1, d);
          if (env <= 0) continue;
          const edgeRoom = Math.min(cx - Math.abs(x), cy - Math.abs(y));
          const edgeFade = smoothstep(pitch * 0.5, pitch * 4, edgeRoom);
          if (edgeFade <= 0) continue;

          // Silk light: crisp on the lit edge, soft on the shaded side.
          const base = (i + nx) * NS;
          let light = 0;
          for (let L = 0; L < layers; L++) {
            const st = STRANDS[L];
            const wSoft = st.w * widthK;
            const dy = y - colY[base + L];
            if (dy > wSoft * 3 || dy < -wSoft * 3) continue;
            const crisp = st.lower ? dy > 0 : dy < 0;
            const q = dy / (crisp ? wSoft / fold : wSoft);
            light += st.c * colRidge[base + L] * Math.exp(-q * q);
          }
          const hgt = Math.min(1, light) * env * edgeFade;
          const vis = smoothstep(0.03, 0.1, hgt);
          if (vis <= 0) continue;

          let t = Math.pow(hgt, gamma);
          if (toneContrast !== 1) t = Math.max(0, Math.min(1, (t - 0.5) * toneContrast + 0.5));
          if (terrace > 0) t += (Math.round(t * 5) / 5 - t) * terrace;

          const dia = minD + (maxD - minD) * t * dotScale;
          if (dia < 0.6) continue;
          const alpha = Math.min(1, vis * (0.24 + lumLift + 0.7 * t) * alphaScale);
          const level = Math.round(alpha * (ALPHA_LEVELS - 1));
          if (level <= 0) continue;

          // Intersecting points near the cursor lean toward it (eased lens).
          let ox = 0;
          let oy = 0;
          if (pullK > 0) {
            const ddx = p.x - x;
            const ddy = p.y - y;
            const f = pullK * Math.exp(-(ddx * ddx + ddy * ddy) * invR2);
            ox = Math.max(-nudgeMax, Math.min(nudgeMax, ddx * f));
            oy = Math.max(-nudgeMax, Math.min(nudgeMax, ddy * f));
          }

          const o = n * 3;
          dots[o] = cx + x + ox;
          dots[o + 1] = cy + y + oy;
          dots[o + 2] = dia / 2;
          dotLevel[n] = level;
          counts[level + 1]++;
          n++;
        }
      }
      if (n === 0) return;

      // ── Pass 3: counting-sort by alpha level, one path + fill per level.
      for (let l = 1; l <= ALPHA_LEVELS; l++) counts[l] += counts[l - 1];
      const order = s.order;
      for (let d = 0; d < n; d++) order[counts[dotLevel[d]]++] = d;
      // counts[l] now holds the end of level l; level l starts at counts[l - 1] (0 for l = 0).
      ctx.fillStyle = `rgb(${Math.round(s.rgb[0])}, ${Math.round(s.rgb[1])}, ${Math.round(s.rgb[2])})`;
      let start = 0;
      for (let l = 0; l < ALPHA_LEVELS; l++) {
        const end = counts[l];
        if (end > start) {
          ctx.globalAlpha = l / (ALPHA_LEVELS - 1);
          ctx.beginPath();
          for (let m = start; m < end; m++) {
            const o = order[m] * 3;
            const r = dots[o + 2];
            ctx.moveTo(dots[o] + r, dots[o + 1]);
            ctx.arc(dots[o], dots[o + 1], r, 0, TAU);
          }
          ctx.fill();
        }
        start = end;
      }
    };
  }, [bandsRef, tuningRef]);

  useTdCanvas(canvasRef, drawRef, hotRef, enabled);

  return <canvas ref={canvasRef} className="r11-album-halftone" aria-hidden="true" />;
}
