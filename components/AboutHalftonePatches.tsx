"use client";

import "./AboutHalftonePatches.css";
import { useEffect, useRef, type MutableRefObject } from "react";
import { useTdCanvas, type TdDraw } from "@/components/aboutR11Canvas";
import type { R11AudioBands } from "@/lib/aboutR11Audio";
import { mixRgb, smoothstep, type RGB } from "@/lib/aboutR11Color";
import {
  SilkRenderer,
  createSilkMotion,
  silkMotionActive,
  stepSilkMotion,
  stepSilkPointer,
} from "@/lib/aboutR11Silk";
import type { R11Tuning } from "@/lib/aboutR11Tuning";

export type TdPatchKind = "intro" | "career";

/**
 * Per-patch character, same grammar. `seed` offsets every strand phase so the two
 * patches never move in lockstep with each other or the album; `bandY` sits the
 * ribbon a little off-centre in its cell; `layers` keeps the smaller patch sparer.
 */
const PATCH_SHAPE: Record<TdPatchKind, { seed: number; bandY: number; layers: number }> = {
  // Beside the bio, in the empty grid cell to its right.
  intro: { seed: 0.9, bandY: -0.04, layers: 5 },
  // In the left rail beside the lower photo rows.
  career: { seed: 3.4, bandY: 0.06, layers: 4 },
};

/** Deepest sheet's parallax travel inside a patch, pointerTilt 1, px. */
const PATCH_PARALLAX_PX = 8;

/**
 * One localized TouchDesigner silk patch (/about).
 *
 * The exact grammar of the album silk (lib/aboutR11Silk.ts: horizontal PS3 strands,
 * spring-heaved by bass, mid counter-flow, lit-edge sheen, screen-composited
 * heightfield on an orthogonal lattice) inside a feathered rectangular ribbon, not a
 * blob. It listens to the same analyser at `patchReactivity` of the album's sculpt
 * and `patchSpeed` of its flow, so when music plays the whole page breathes as one
 * piece while the player stays the loudest voice. Phones add `mobilePatch`
 * attenuation. The pointer tilts and folds the strands and pulls nearby lattice
 * points; nothing ripples.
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

  // Album ink, partly neutralised so the patches frame the text instead of
  // competing with the cover. Monochrome albums stay monochrome.
  const targetRef = useRef<{ rgb: RGB; dark: boolean }>({ rgb, dark });
  useEffect(() => {
    targetRef.current = { rgb, dark };
  }, [rgb, dark]);

  const sim = useRef({
    rgb: [...rgb] as RGB,
    motion: createSilkMotion(shape.seed),
    renderer: new SilkRenderer(),
  });
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0, on: false, presence: 0 });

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
      const p = pointer.current;
      p.on = x > -24 && y > -24 && x < r.width + 24 && y < r.height + 24;
      p.tx = x - r.width / 2;
      p.ty = y - r.height / 2;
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
  }, [enabled]);

  const drawRef = useRef<TdDraw>(() => {});
  const hotRef = useRef<() => boolean>(() => false);

  useEffect(() => {
    hotRef.current = () =>
      bandsRef.current.playing > 0.01 ||
      pointer.current.on ||
      pointer.current.presence > 0.01 ||
      silkMotionActive(sim.current.motion);

    drawRef.current = (ctx, w, h, dt, reduced, compact) => {
      const s = sim.current;
      const tune = tuningRef.current;
      const tgt = targetRef.current;

      const neutral: RGB = tgt.dark ? [178, 178, 174] : [86, 86, 84];
      const ink = mixRgb(neutral, tgt.rgb, Math.max(0, Math.min(1, tune.patchTint)));
      const k = reduced ? 1 : 1 - Math.exp(-dt / 0.3);
      s.rgb = [s.rgb[0] + (ink[0] - s.rgb[0]) * k, s.rgb[1] + (ink[1] - s.rgb[1]) * k, s.rgb[2] + (ink[2] - s.rgb[2]) * k];

      const gain = tune.patchReactivity * (compact ? tune.mobileGain : 1);
      const m = s.motion;
      stepSilkMotion(m, bandsRef.current, dt, tune, gain, tune.patchSpeed, reduced);
      stepSilkPointer(pointer.current, dt, tune.pointerLens && !reduced);

      // Feathered rectangular ribbon: separable smoothsteps give near-square, soft
      // corners (never an ellipse). Loud sections widen the ribbon a touch.
      const halfW = w / 2;
      const ribbon = Math.max(0.3, Math.min(1, tune.patchBand)) * (0.94 + 0.06 * m.dyn);
      const bandV = (h / 2) * ribbon;
      const bandY = shape.bandY * h;
      const invW = 1 / halfW;
      const invV = 1 / bandV;
      const envelope = (x: number, y: number) => {
        const u = Math.abs(x) * invW;
        const v = Math.abs(y - bandY) * invV;
        if (u >= 1 || v >= 1.15) return 0;
        return (1 - smoothstep(0.46, 0.98, u)) * (1 - smoothstep(0.5, 1.15, v));
      };

      const pitch = Math.max(3, tune.pitch);
      const dotM = compact ? tune.mobileDot : 1;
      const dim = compact ? tune.mobilePatch : 1;
      const alpha = Math.min(1, tune.patchOpacity) * dim;
      s.renderer.draw(ctx, {
        w,
        h,
        bandU: halfW,
        bandV,
        bandY,
        envelope,
        rgb: s.rgb,
        layers: Math.min(tune.silkLayers, shape.layers),
        pitch,
        maxD: pitch * tune.dotSize * dotM,
        minD: pitch * tune.minDot * dotM,
        dotScale: 1,
        alphaScale: alpha,
        pointer: pointer.current,
        parallaxPx: PATCH_PARALLAX_PX,
        tune,
        motion: m,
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
