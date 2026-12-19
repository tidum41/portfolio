"use client";

import "./AboutHalftonePatches.css";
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
  stepPlateAudio,
  stepPlatePointer,
} from "@/lib/aboutR16Plate";
import type { R11Tuning } from "@/lib/aboutR11Tuning";

export type TdPatchKind = "intro" | "career";

/**
 * Per-patch character, same plate. `quietSide` is the side that faces page text:
 * the plate fades toward it so it never sits on top of words. `seed` offsets the
 * idle breath so the two patches never breathe in lockstep with the album.
 */
const PATCH_SHAPE: Record<TdPatchKind, { seed: number; quietSide: "left" | "right" }> = {
  // Beside the bio, bleeding into the right margin: quiet toward the bio.
  intro: { seed: 0.35, quietSide: "left" },
  // In the left rail beside the lower photo rows: quiet toward the photos.
  career: { seed: 0.7, quietSide: "right" },
};

const NEUTRAL_LIGHT: RGB = [92, 88, 82];
const NEUTRAL_DARK: RGB = [192, 188, 180];
/** Patch apertures under the pointer lean at most this far, px. */
const PATCH_LEAN = 1.5;

/**
 * One page patch (/about, r16): the album's perforated plate, nothing else.
 *
 * A crisp orthogonal dot grid at the same pitch as the album plate, with a clean
 * rectangular edge feather into --color-bg (Chebyshev distance from the patch edge,
 * so iso-lines are rectangles with square corners: no blobs, no wavy silhouettes).
 * At rest it is an ambient easter egg you only find by looking. Fluent Reveal
 * lights it under a fine pointer; when music plays it breathes with a small,
 * quantized sympathetic aperture pulse. Phones: quieter still, no pointer, no
 * positional movement at all.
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

  const targetRef = useRef<{ rgb: RGB; dark: boolean }>({ rgb, dark });
  useEffect(() => {
    targetRef.current = { rgb, dark };
  }, [rgb, dark]);

  const sim = useRef({
    rgb: [...rgb] as RGB,
    audio: createPlateAudio(shape.seed),
    renderer: new PlateRenderer(),
    reveal: { rv: 0, dx: 0, dy: 0 },
    inks: [""],
  });
  const pointer = useRef(createPlatePointer());

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !fine.matches) return;
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const reach = tuningRef.current.revealRadius;
      const p = pointer.current;
      p.on = x > -reach && y > -reach && x < r.width + reach && y < r.height + reach;
      p.tx = x;
      p.ty = y;
    };
    const onLeave = () => {
      pointer.current.on = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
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
      const tune = tuningRef.current;
      const tgt = targetRef.current;

      const neutral = tgt.dark ? NEUTRAL_DARK : NEUTRAL_LIGHT;
      const k = reduced ? 1 : 1 - Math.exp(-dt / 0.3);
      s.rgb = mixRgb(s.rgb, tgt.rgb, k);
      s.inks[0] = rgbCss(mixRgb(neutral, s.rgb, Math.max(0, Math.min(1, tune.patchTint))));

      const a = s.audio;
      stepPlateAudio(a, bandsRef.current, dt, tune, compact ? tune.mobileGain : 1, reduced);
      stepPlatePointer(pointer.current, dt, tune.patchReveal && !reduced && !compact);

      // ── Lattice: same pitch as the album plate, centred in the patch.
      const pitch = Math.max(6, compact ? tune.mobilePitch : tune.pitch);
      const cols = Math.max(1, Math.floor((w - pitch) / pitch) + 1);
      const rows = Math.max(1, Math.floor((h - pitch) / pitch) + 1);
      const x0 = (w - (cols - 1) * pitch) / 2;
      const y0 = (h - (rows - 1) * pitch) / 2;
      const R = s.renderer;
      R.layoutGrid(`${cols}x${rows}@${pitch}:${x0.toFixed(2)},${y0.toFixed(2)}`, cols, rows, x0, y0, pitch);

      const feather = Math.max(1, tune.patchFeather) * pitch;
      const inset = pitch * 0.5;
      const alphaM = (compact ? tune.mobilePatch : 1) * (tgt.dark ? 0.92 : 1);
      const breathK = plateBreath(a, tune.breath);
      // Sympathetic pulse: bass and overall level, one gentle breath for the patch.
      const pulse = Math.min(1, Math.max(0, tune.patchPulse) * (0.65 * a.bass + 0.35 * a.level));
      const dot = Math.max(0.5, tune.patchDot);
      const ptr = pointer.current;
      const rev = s.reveal;
      const lean = compact ? 0 : Math.min(PATCH_LEAN, tune.revealLean);

      for (let d = 0; d < R.n; d++) {
        const x = R.hx[d];
        const y = R.hy[d];
        R.dx[d] = 0;
        R.dy[d] = 0;
        // Rectangular feather (square corners), then a quiet side facing the text.
        const edge = Math.min(x, w - x, y, h - y);
        const env = smoothstep(inset, feather, edge);
        const u = x / w;
        const toward = shape.quietSide === "left" ? u : 1 - u;
        const weight = 0.45 + 0.55 * smoothstep(0, 0.85, toward);
        const e = env * weight;
        if (e <= 0.002) {
          R.tr[d] = 0;
          R.ta[d] = 0;
          continue;
        }
        let rad = dot * (0.75 + 0.25 * env) + 0.5 * pulse * env;
        let alpha = tune.patchOpacity * e * breathK + 0.04 * pulse * e;

        plateReveal(ptr, x, y, tune.revealRadius, lean, rev);
        if (rev.rv > 0) {
          alpha += tune.revealAlpha * 0.9 * rev.rv * env;
          rad += tune.revealDot * rev.rv;
          R.dx[d] = rev.dx;
          R.dy[d] = rev.dy;
        }

        R.tr[d] = rad;
        R.ta[d] = alpha * alphaM;
        R.tone[d] = 0;
      }

      R.draw(ctx, dt, {
        inks: s.inks,
        step: tune.apertureStep,
        tau: Math.max(20, tune.apertureSmoothMs) / 1000,
        maxAlpha: 0.4,
        bridgeMin: 0,
        bridgeMax: 0,
        snap: reduced,
      });
    };
  }, [bandsRef, tuningRef, shape]);

  useTdCanvas(canvasRef, drawRef, hotRef, enabled);

  return (
    <div className={`r11-patch r11-patch--${kind}`} aria-hidden="true">
      <canvas ref={canvasRef} className="r11-patch-canvas" />
    </div>
  );
}
