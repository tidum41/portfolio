"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { useTdCanvas, type TdDraw } from "@/components/aboutR11Canvas";
import type { R11AudioBands } from "@/lib/aboutR11Audio";
import { mixRgb, rgbCss, smoothstep, type RGB } from "@/lib/aboutR11Color";
import {
  PlateRenderer,
  createPlateAudio,
  createPlatePointer,
  plateAudioActive,
  plateBreath,
  plateReveal,
  sampleSpectrum,
  stepPlateAudio,
  stepPlatePointer,
} from "@/lib/aboutR16Plate";
import type { R11Tuning } from "@/lib/aboutR11Tuning";

/** Warm neutral ink the outer rings fall back to (Braun / Nothing restraint). */
const NEUTRAL_LIGHT: RGB = [92, 88, 82];
const NEUTRAL_DARK: RGB = [192, 188, 180];
/** Share of the cover ink per ring tone, as a fraction of tuning.coverTint. */
const TONE_TINT = [1, 0.4, 0.12] as const;
/** Spectrum bands mapped along each edge: middle of the edge = bass, corners = upper mids. */
const EDGE_BANDS = 14;

/**
 * Album perforated plate (/about, r16).
 *
 * A fixed orthogonal lattice whose origin is the cover's top-left corner, so the
 * cover edges are grid lines and the first ring sits exactly one cell outside them
 * (the cover is snapped to a whole number of cells in CSS: 168px / 12px = 14).
 * The field is rectangular (Chebyshev distance from the edge of whatever sits on
 * the stage), never a round blob: at most `reachX` rings beside the cover, so it
 * never reaches the tracklist, and `reachY` above / below. Phones: `mobileReach`
 * rings on every side.
 *
 * At rest it is an architectural whisper blended into --color-bg. Playing, bass
 * opens the apertures in smoothed quantized steps near the cover edge, mids carry
 * the opening outward, treble lifts the outer ring one opacity step, bass slightly
 * compresses the pitch next to the cover (no rotation), and adjacent inner-ring
 * apertures that peak together form a crisp neck. The pointer is Fluent Reveal:
 * nearby apertures gain a little opacity and lean at most 2px toward it.
 *
 * Reduced motion: one still frame at rest (no audio, pointer or breath).
 */
export default function AboutAlbumHalftone({
  rgb,
  dark,
  cover,
  frame,
  boost,
  bandsRef,
  tuningRef,
  enabled,
}: {
  /** Theme ink of the album on the stage (authored palette or live-photo light). */
  rgb: RGB;
  dark: boolean;
  /** Album cover edge, CSS px (the lattice is built from it and never moves). */
  cover: number;
  /** Size of whatever sits on the stage now (cover or live photo), CSS px. */
  frame: { w: number; h: number };
  /** Photographed artist hovered: a touch more presence. */
  boost: boolean;
  bandsRef: MutableRefObject<R11AudioBands>;
  tuningRef: MutableRefObject<R11Tuning>;
  enabled: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetRef = useRef({ rgb, dark, cover, frame, boost });
  useEffect(() => {
    targetRef.current = { rgb, dark, cover, frame, boost };
  }, [rgb, dark, cover, frame, boost]);

  /** Cursor relative to the canvas centre, CSS px (fine pointers only). */
  const pointer = useRef(createPlatePointer());

  const sim = useRef({
    rgb: [...rgb] as RGB,
    hw: frame.w / 2,
    hh: frame.h / 2,
    boost: boost ? 1 : 0,
    audio: createPlateAudio(0),
    renderer: new PlateRenderer(),
    reveal: { rv: 0, dx: 0, dy: 0 },
    inks: ["", "", ""],
  });

  // Fluent Reveal: listen on the whole deck (the canvas ignores the pointer), and
  // light the plate within revealRadius of the cursor.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const p = pointer.current;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !fine.matches) return;
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - (r.left + r.width / 2);
      const y = e.clientY - (r.top + r.height / 2);
      const reach = tuningRef.current.revealRadius;
      p.on = Math.abs(x) < r.width / 2 + reach && Math.abs(y) < r.height / 2 + reach;
      p.tx = x;
      p.ty = y;
    };
    const onLeave = () => {
      p.on = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      p.on = false;
    };
  }, [enabled, tuningRef]);

  const drawRef = useRef<TdDraw>(() => {});
  const hotRef = useRef<() => boolean>(() => false);

  useEffect(() => {
    hotRef.current = () =>
      bandsRef.current.playing > 0.01 ||
      pointer.current.on ||
      pointer.current.presence > 0.01 ||
      plateAudioActive(sim.current.audio) ||
      sim.current.renderer.settling;

    drawRef.current = (ctx, w, h, dt, reduced, compact) => {
      const s = sim.current;
      const target = targetRef.current;
      const tune = tuningRef.current;

      // ── Ink, frame and boost ease (snap under reduced motion).
      const k = reduced ? 1 : 1 - Math.exp(-dt / 0.3);
      s.rgb = mixRgb(s.rgb, target.rgb, k);
      const kf = reduced ? 1 : 1 - Math.exp(-dt / 0.14);
      s.hw += (target.frame.w / 2 - s.hw) * kf;
      s.hh += (target.frame.h / 2 - s.hh) * kf;
      s.boost += ((target.boost ? 1 : 0) - s.boost) * (reduced ? 1 : 1 - Math.exp(-dt / 0.25));

      const a = s.audio;
      stepPlateAudio(a, bandsRef.current, dt, tune, compact ? tune.mobileGain : 1, reduced);
      stepPlatePointer(pointer.current, dt, !reduced && !compact);

      // ── Lattice: origin on the cover's top-left corner, whole cells across it.
      const pitch = Math.max(6, compact ? tune.mobilePitch : tune.pitch);
      const coverW = Math.max(pitch, target.cover);
      const cells = Math.max(1, Math.round(coverW / pitch));
      const cell = coverW / cells;
      const cx = w / 2;
      const cy = h / 2;
      const left = cx - coverW / 2;
      const top = cy - coverW / 2;
      const reachX = Math.max(1, compact ? tune.mobileReach : tune.reachX);
      const reachY = Math.max(1, compact ? tune.mobileReach : tune.reachY);
      const maxR = Math.max(tune.openDot, tune.idleDotMax) + tune.revealDot + 1;
      const kx = Math.max(0, Math.min(Math.floor((left - maxR) / cell), Math.ceil(reachX) + 1));
      const ky = Math.max(0, Math.min(Math.floor((top - maxR) / cell), Math.ceil(reachY) + 1));
      const cols = cells + 1 + kx * 2;
      const rows = cells + 1 + ky * 2;
      const x0 = left - kx * cell;
      const y0 = top - ky * cell;
      const R = s.renderer;
      R.layoutGrid(`${cols}x${rows}@${cell.toFixed(3)}:${x0.toFixed(2)},${y0.toFixed(2)}`, cols, rows, x0, y0, cell);

      // ── Inks: only the inner ring carries a whisper of the cover's colour.
      const neutral = target.dark ? NEUTRAL_DARK : NEUTRAL_LIGHT;
      const tint = Math.max(0, Math.min(1, tune.coverTint));
      for (let t = 0; t < TONE_TINT.length; t++) s.inks[t] = rgbCss(mixRgb(neutral, s.rgb, tint * TONE_TINT[t]));

      // ── Per-aperture targets.
      const hw = s.hw;
      const hh = s.hh;
      const coverHalf = coverW / 2;
      const half = cell * 0.5;
      const invX = 1 / (reachX * cell);
      const invY = 1 / (reachY * cell);
      const spanX = hw + reachX * cell;
      const spanY = hh + reachY * cell;
      const alphaM = (compact ? tune.mobileAlpha : 1) * (1 + 0.15 * s.boost) * (target.dark ? 0.92 : 1);
      const breathK = plateBreath(a, tune.breath);
      const idleLo = tune.idleDotMin;
      const idleHi = Math.max(idleLo, tune.idleDotMax);
      const reachOut = 0.7 + 1.4 * Math.max(0, tune.propagation) * a.mid;
      const spectral = Math.max(0, Math.min(1, tune.spectral));
      const trebleLift = tune.trebleStep * smoothstep(0.3, 0.55, a.treble);
      const warp = a.bass * tune.warpPx * (compact ? 0.6 : 1);
      const ptr = pointer.current;
      const rev = s.reveal;
      const lean = Math.min(2, tune.revealLean);

      for (let d = 0; d < R.n; d++) {
        const x = R.hx[d] - cx;
        const y = R.hy[d] - cy;
        const ax = Math.abs(x);
        const ay = Math.abs(y);
        const qx = ax - hw;
        const qy = ay - hh;
        R.dx[d] = 0;
        R.dy[d] = 0;
        R.bridgeable[d] = 0;
        // Under whatever sits on the stage (plus half a cell): closed.
        if (qx < half && qy < half) {
          R.tr[d] = 0;
          R.ta[d] = 0;
          continue;
        }
        // Rectangular falloff from the edge: corners get exactly what edges get.
        // Measured from whatever is on the stage, and capped by the same reach from
        // the cover itself, so a wider live photo never pushes the plate toward the
        // tracklist.
        const ex = Math.max(0, qx - cell) * invX;
        const ey = Math.max(0, qy - cell) * invY;
        const exC = Math.max(0, ax - coverHalf - cell) * invX;
        const eyC = Math.max(0, ay - coverHalf - cell) * invY;
        const env = 1 - smoothstep(0, 1, Math.max(ex, ey, exC, eyC));
        if (env <= 0.002) {
          R.tr[d] = 0;
          R.ta[d] = 0;
          continue;
        }
        const ring = Math.max(0, Math.max(qx, qy) / cell - 1);
        R.tone[d] = ring < 0.5 ? 0 : ring < 1.5 ? 1 : 2;

        // Pressure behind the plate: bass at the cover edge, carried out by mids,
        // textured along each edge by the spectrum (bass mid-edge, highs at corners).
        const prop = Math.exp(-ring / reachOut);
        const sideS = qx >= qy ? ay / spanY : ax / spanX;
        const sp = sampleSpectrum(a, Math.min(1, sideS) * EDGE_BANDS);
        const texture = 1 - spectral + spectral * Math.min(1, sp * 1.4);
        const open = Math.min(1, a.bass * 1.15 * prop * texture);

        const rIdle = idleLo + (idleHi - idleLo) * env;
        let rad = rIdle + Math.max(0, tune.openDot - rIdle) * open * env;
        let alpha = tune.idleAlpha * env * breathK + tune.openAlpha * open * env;
        if (ring >= 1.5) alpha += trebleLift * env;

        // Slight pitch compression toward the cover (axis-aligned, never rotated).
        if (warp > 0.01) {
          if (qx > half) R.dx[d] -= Math.sign(x) * warp * Math.exp(-Math.max(0, qx - cell) / (cell * 1.2));
          if (qy > half) R.dy[d] -= Math.sign(y) * warp * Math.exp(-Math.max(0, qy - cell) / (cell * 1.2));
        }

        // Fluent Reveal: light, not attraction.
        plateReveal(ptr, x, y, tune.revealRadius, lean, rev);
        if (rev.rv > 0) {
          alpha += tune.revealAlpha * rev.rv * (0.35 + 0.65 * env);
          rad += tune.revealDot * rev.rv;
          R.dx[d] += rev.dx;
          R.dy[d] += rev.dy;
        }

        R.tr[d] = rad;
        R.ta[d] = alpha * alphaM;
        R.bridgeable[d] = ring < 0.5 && tune.bridges && !reduced ? 1 : 0;
      }

      R.draw(ctx, dt, {
        inks: s.inks,
        step: tune.apertureStep,
        tau: Math.max(20, tune.apertureSmoothMs) / 1000,
        maxAlpha: 0.5,
        bridgeMin: tune.bridges && !reduced ? tune.bridgeThreshold * tune.openDot : 0,
        bridgeMax: tune.openDot + tune.revealDot,
        snap: reduced,
      });
    };
  }, [bandsRef, tuningRef]);

  useTdCanvas(canvasRef, drawRef, hotRef, enabled);

  return <canvas ref={canvasRef} className="r11-album-halftone" aria-hidden="true" />;
}
