"use client";

import "./AboutHalftonePatches.css";
import { useEffect, useRef, type MutableRefObject } from "react";
import { r20Store, useR20Mode } from "@/lib/aboutR20Store";
import { useTdCanvas, type TdDraw } from "@/components/aboutR11Canvas";
import type { R11AudioBands } from "@/lib/aboutR11Audio";
import { mixRgb, smoothstep, type RGB } from "@/lib/aboutR11Color";
import {
  DotBatch,
  createDustPointer,
  dotRadius,
  dotShimmer,
  keyboardDensityField,
  lensOffset,
  patchEnvelope,
  silkDensity,
  stepDustPointer,
} from "@/lib/aboutR19SilkLattice";
import type { R11Tuning } from "@/lib/aboutR11Tuning";

export type TdPatchKind = "intro" | "career";

/**
 * Per-patch geometry & character. `quietSide` faces page copy so the dust
 * dissolves well before body text.
 */
const PATCH_META: Record<TdPatchKind, { seed: number; quietSide: "left" | "right" }> = {
  intro: { seed: 1.15, quietSide: "left" },
  career: { seed: 4.85, quietSide: "right" },
};

/** Warm gray ink on #FBFBFB light mode (never dirty or harsh). */
const NEUTRAL_LIGHT: RGB = [104, 98, 92];
/** Pale warm ink on #101214 dark mode (closer to PS3 XMB). */
const NEUTRAL_DARK: RGB = [218, 214, 206];

/**
 * One localized easter egg cell (/about, r20).
 *
 * With WebGL2 (the normal case) this element only marks the cell for the fixed
 * Sunflower Silk canvas (components/AboutSunflowerSilk.tsx), which draws the silk
 * strands plus the 3D egg here on the shared lattice:
 *   - intro:  a sphere-traced Ricoh GR III whose lens extends on dwell
 *   - career: a ray-marched corner of the GSKT-00 60% keyboard
 * Position and size come from AboutHalftonePatches.css.
 *
 * Without WebGL2 it draws the r19 Canvas2D silk patch (ordered circular lattice,
 * per-dot shimmer, eased cursor lens; career keeps the density-only keyboard).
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
  /** Subtle track tint blended minimally into the neutral star dust. */
  rgb: RGB;
  dark: boolean;
  bandsRef: MutableRefObject<R11AudioBands>;
  tuningRef: MutableRefObject<R11Tuning>;
  enabled: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cellRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef({ rgb, dark });

  useEffect(() => {
    r20Store.setPatch(kind, cellRef.current);
    return () => r20Store.setPatch(kind, null);
  }, [kind]);
  const fallback = useR20Mode() === "fallback";
  useEffect(() => {
    targetRef.current = { rgb, dark };
  }, [rgb, dark]);

  const pointerRef = useRef(createDustPointer());

  // Track window pointer + scroll smoothly without React re-renders.
  const scrollRef = useRef({ y: 0, smoothY: 0, vel: 0 });

  useEffect(() => {
    if (!enabled || !fallback) return;
    scrollRef.current.y = window.scrollY;
    scrollRef.current.smoothY = window.scrollY;

    const onScroll = () => {
      scrollRef.current.y = window.scrollY;
    };

    const finePointer =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(pointer: fine)").matches;

    const onMove = (e: PointerEvent) => {
      if (!finePointer) return;
      const el = canvasRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const pad = 48;
      const inside =
        e.clientX >= rect.left - pad &&
        e.clientX <= rect.right + pad &&
        e.clientY >= rect.top - pad &&
        e.clientY <= rect.bottom + pad;
      pointerRef.current.inside = inside;
      if (inside) {
        pointerRef.current.tx = e.clientX - rect.left;
        pointerRef.current.ty = e.clientY - rect.top;
      }
    };

    const onLeave = () => {
      pointerRef.current.inside = false;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    if (finePointer) {
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerleave", onLeave, { passive: true });
    }

    return () => {
      window.removeEventListener("scroll", onScroll);
      if (finePointer) {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerleave", onLeave);
      }
    };
  }, [enabled, fallback]);

  const stateRef = useRef<{ t: number; rgb: RGB | null; eggReveal: number; batch: DotBatch } | null>(null);

  const drawRef = useRef<TdDraw>(() => {});

  // Called by useTdCanvas right after it clears, so every path below paints
  // (the only blank frame is the deliberate patchesVisible=false).
  drawRef.current = (ctx, w, h, dt, reduced, compact) => {
    const meta = PATCH_META[kind];
    const st = (stateRef.current ??= { t: 0, rgb: null, eggReveal: 0, batch: new DotBatch() });
    const tune = tuningRef.current;
    if (!tune.patchesVisible) return;

    // Reduced motion redraws a still field: dt is 0, so changes snap.
    const ease = (rate: number) => (reduced ? 1 : 1 - Math.exp(-dt * rate));

    const { rgb: tgtRgb, dark } = targetRef.current;
    const rgb = (st.rgb = mixRgb(st.rgb ?? tgtRgb, tgtRgb, ease(3.5)));

    // Smoothed scroll: advances strand phase and drifts the field slightly.
    const sc = scrollRef.current;
    const prevSmooth = sc.smoothY;
    sc.smoothY += (sc.y - sc.smoothY) * ease(7);
    const instantVel = reduced ? 0 : Math.abs(sc.smoothY - prevSmooth) / Math.max(0.008, dt);
    sc.vel += (instantVel - sc.vel) * ease(5);

    const ptr = pointerRef.current;
    if (compact || reduced) {
      ptr.active = 0;
      ptr.dwell = 0;
    } else {
      stepDustPointer(ptr, dt);
    }
    st.t += dt;

    // Lingering pointer or slow deliberate scroll raises the egg, then it relaxes.
    const slowScroll =
      sc.vel > 18 && sc.vel < 420 ? smoothstep(18, 120, sc.vel) * (1 - smoothstep(260, 420, sc.vel)) : 0;
    const targetEgg = reduced
      ? 0
      : Math.min(1, Math.max(smoothstep(0.25, 1.35, ptr.dwell), slowScroll * 0.65));
    st.eggReveal += (targetEgg - st.eggReveal) * ease(targetEgg > st.eggReveal ? 1.8 : 0.9);
    const egg = Math.min(0.92, tune.easterEggContrast * (kind === "career" ? 0.8 + st.eggReveal : 1.3 + st.eggReveal * 0.45));

    // Neutral ink with a whisper of the track accent.
    const ink = mixRgb(dark ? NEUTRAL_DARK : NEUTRAL_LIGHT, rgb, dark ? 0.14 : 0.1);

    const bands = bandsRef.current;
    const audioLift = tune.reactive && !reduced ? Math.min(0.14, bands.level * bands.playing * 0.12) : 0;
    const peak =
      (1 - tune.ambientBlend) * 2.5 * tune.patchOpacity * (dark ? 1.12 : 1) * (compact ? 0.78 : 1) * (1 + audioLift);
    const ceiling = dark ? 0.5 : 0.42; // strict contrast ceiling behind copy

    const pitch = tune.pitch + (compact ? 0.75 : 0);
    const scrollY = reduced ? 0 : sc.smoothY;
    const phase = (reduced ? 0.6 : st.t * tune.strandDrift) + (scrollY / 420) * tune.scrollPhase;
    // Bounded and continuous, so long pages never wrap the parallax.
    const parallaxV = (Math.sin(scrollY / 520) * 9 * tune.scrollPhase) / h;
    const shimmerAmp = reduced ? 0 : tune.shimmerAmplitude * (compact ? 0.35 : 1);
    const useLens = !compact && !reduced && tune.pointerLens && ptr.active > 0.001;
    const lensR = Math.max(48, tune.pointerRadius);

    const halfCols = Math.ceil(w / pitch / 2);
    const halfRows = Math.ceil(h / pitch / 2);

    for (let row = -halfRows; row <= halfRows; row++) {
      for (let col = -halfCols; col <= halfCols; col++) {
        const x = w / 2 + col * pitch;
        const y = h / 2 + row * pitch;
        const u = x / w;
        const v = y / h;
        const env = patchEnvelope(u, v, meta.quietSide, meta.seed);
        if (env < 0.01) continue;

        // A faint floor keeps pinpoint dust between the strands.
        let density = 0.09 * tune.dustTail + 0.91 * silkDensity(u, v + parallaxV, phase, meta.seed);
        if (kind === "career") {
          const kb = keyboardDensityField(u, v, w < 300);
          const zone = Math.exp(-Math.pow(Math.pow((u - 0.5) / 0.36, 2) + Math.pow((v - 0.52) / 0.28, 2), 2));
          density = density * (1 - egg * zone) + kb * egg;
        }

        // The outline shrinks dots as well as fading them.
        const shaped = density * Math.pow(env, 0.6);
        const vis = smoothstep(0.015, 0.11, shaped);
        if (vis <= 0) continue;

        const tone = Math.pow(shaped, 1.2);
        const wave = shimmerAmp ? dotShimmer(col, row, st.t) : 0;
        // Light mode shimmers in opacity only; dark mode adds a slight radius breath.
        const r = dotRadius(pitch, tone, tune.dustTail) * (0.45 + 0.55 * smoothstep(0, 0.45, env)) * (dark ? 1 + shimmerAmp * 0.3 * wave : 1);
        const alpha = Math.min(ceiling, peak * Math.sqrt(env) * vis * (0.55 + 0.45 * tone) * (1 + shimmerAmp * wave));
        const [ox, oy] = useLens ? lensOffset(ptr, x, y, lensR, tune.cursorPull) : [0, 0];
        st.batch.add(x + ox, y + oy, r, alpha);
      }
    }

    st.batch.flush(ctx, [ink]);
  };

  const hotRef = useRef(() => pointerRef.current.active > 0.01 || scrollRef.current.vel > 5);
  useTdCanvas(canvasRef, drawRef, hotRef, enabled && fallback);

  return (
    <div ref={cellRef} className={`r11-patch r11-patch--${kind}`} aria-hidden="true">
      {fallback ? <canvas ref={canvasRef} className="r11-patch-canvas" /> : null}
    </div>
  );
}
