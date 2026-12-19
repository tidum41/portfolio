"use client";

import "./AboutHalftonePatches.css";
import { useEffect, useRef, type MutableRefObject } from "react";
import { useTdCanvas, type TdDraw } from "@/components/aboutR11Canvas";
import type { R11AudioBands } from "@/lib/aboutR11Audio";
import { mixRgb, smoothstep, type RGB } from "@/lib/aboutR11Color";
import {
  SoftDiscSprite,
  createDustField,
  createDustPointer,
  keyboardDensityField,
  mariasCrescentField,
  patchEnvelope,
  silkStrandDensity,
  stepDustPointer,
  type DustPoint,
} from "@/lib/aboutR18StarDust";
import type { R11Tuning } from "@/lib/aboutR11Tuning";

export type TdPatchKind = "intro" | "career";

/**
 * Per-patch geometry & character. `quietSide` faces page copy so the dust
 * dissolves well before body text.
 */
const PATCH_META: Record<TdPatchKind, { seed: number; dustSeed: number; quietSide: "left" | "right" }> = {
  intro: { seed: 1.15, dustSeed: 4109, quietSide: "left" },
  career: { seed: 4.85, dustSeed: 7321, quietSide: "right" },
};

/** Warm gray ink on #FBFBFB light mode (never dirty or harsh). */
const NEUTRAL_LIGHT: RGB = [104, 98, 92];
/** Pale warm star-dust ink on #101214 dark mode (closer to PS3 XMB). */
const NEUTRAL_DARK: RGB = [218, 214, 206];

const PHONE_W = 780;
const FRAME_INTERVAL_S = 1 / 30; // Strict 30fps cap for calm, low-power star dust

/**
 * One localized Star dust silk patch (/about, r18).
 *
 * Strictly soft-edged circles at mixed scales denser along 3 invisible silk
 * strands, dissolving seamlessly into --color-bg. Carries subtle per-point phase
 * shimmer, scroll-driven strand phase + parallax, pointer gathering (no ripples),
 * and density-only easter eggs:
 *   - intro:  Marías moon crescent of negative space framed by slightly denser dust
 *   - career: 5-row keyboard density with wide sparse spacebar gap (no outlines),
 *             gently revealed on pointer dwell or slow scroll, then relaxing.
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
  const targetRef = useRef({ rgb, dark });
  useEffect(() => {
    targetRef.current = { rgb, dark };
  }, [rgb, dark]);

  const pointerRef = useRef(createDustPointer());

  // Track window pointer + scroll smoothly without React re-renders.
  const scrollRef = useRef({ y: 0, smoothY: 0, vel: 0 });

  useEffect(() => {
    if (!enabled) return;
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
  }, [enabled]);

  const stateRef = useRef<{
    t: number;
    accum: number;
    renderedOnce: boolean;
    rgb: RGB;
    eggReveal: number;
    desktopDust: DustPoint[];
    mobileDust: DustPoint[];
    spriteSoft: SoftDiscSprite;
    spriteCore: SoftDiscSprite;
  } | null>(null);

  const drawRef = useRef<TdDraw>(() => {});

  drawRef.current = (ctx, w, h, dt, reduced) => {
    const meta = PATCH_META[kind];
    if (!stateRef.current) {
      stateRef.current = {
        t: 0,
        accum: FRAME_INTERVAL_S,
        renderedOnce: false,
        rgb: [...targetRef.current.rgb] as RGB,
        eggReveal: 0,
        desktopDust: createDustField(540, meta.dustSeed),
        mobileDust: createDustField(210, meta.dustSeed + 97),
        spriteSoft: new SoftDiscSprite(),
        spriteCore: new SoftDiscSprite(),
      };
    }

    const st = stateRef.current;
    const tune = tuningRef.current;

    if (!tune.patchesVisible) {
      ctx.clearRect(0, 0, w, h);
      return;
    }

    // Frozen still frame when prefers-reduced-motion is active.
    if (reduced && st.renderedOnce) return;

    // 30fps cap so motion stays serene and low-power.
    st.accum += dt;
    if (st.renderedOnce && st.accum < FRAME_INTERVAL_S) return;
    const stepDt = Math.min(0.08, st.accum);
    st.accum = 0;
    st.renderedOnce = true;

    const { rgb: tgtRgb, dark } = targetRef.current;
    const colorK = 1 - Math.exp(-stepDt * 3.5);
    st.rgb[0] += (tgtRgb[0] - st.rgb[0]) * colorK;
    st.rgb[1] += (tgtRgb[1] - st.rgb[1]) * colorK;
    st.rgb[2] += (tgtRgb[2] - st.rgb[2]) * colorK;

    // Smooth scroll parallax & phase advance (Q-Games XMB feel).
    const sc = scrollRef.current;
    const prevSmooth = sc.smoothY;
    const scrollK = 1 - Math.exp(-stepDt * 7);
    sc.smoothY += (sc.y - sc.smoothY) * scrollK;
    const instantVel = Math.abs(sc.smoothY - prevSmooth) / Math.max(0.016, stepDt);
    sc.vel += (instantVel - sc.vel) * (1 - Math.exp(-stepDt * 5));

    const isMobile = typeof window !== "undefined" && window.innerWidth <= PHONE_W;

    if (!reduced) {
      st.t += stepDt;
      if (!isMobile) {
        stepDustPointer(pointerRef.current, stepDt);
      } else {
        pointerRef.current.active = 0;
        pointerRef.current.dwell = 0;
      }
    }

    // Subtle career keyboard density reveal: lingering pointer or slow deliberate scroll
    // gently raises contrast just enough to recognize the 5-row keyboard, then relaxes.
    const slowScrollBoost =
      sc.vel > 18 && sc.vel < 420 ? smoothstep(18, 120, sc.vel) * (1 - smoothstep(260, 420, sc.vel)) : 0;
    const dwellBoost = smoothstep(0.25, 1.35, pointerRef.current.dwell);
    const targetEgg = Math.min(1, Math.max(dwellBoost, slowScrollBoost * 0.65));
    const eggK = 1 - Math.exp(-stepDt * (targetEgg > st.eggReveal ? 1.8 : 0.9));
    st.eggReveal += (targetEgg - st.eggReveal) * eggK;

    // Neutral ink derived from theme text color, with a tiny whisper of track accent.
    const baseNeutral = dark ? NEUTRAL_DARK : NEUTRAL_LIGHT;
    const ink = mixRgb(baseNeutral, st.rgb, dark ? 0.14 : 0.1);
    const softDisc = st.spriteSoft.get(ink, "soft");
    const coreDisc = st.spriteCore.get(ink, "core");
    if (!softDisc || !coreDisc) return;

    ctx.clearRect(0, 0, w, h);

    // Overall ambient blend (~80% dissolved into --color-bg at default 0.80).
    const presence = Math.max(0.08, (1 - tune.ambientBlend) * 2.9);
    const themeGain = dark ? 1.15 : 1.05;
    const mobileGain = isMobile ? 0.72 : 1;
    const baseAlpha = presence * tune.patchOpacity * themeGain * mobileGain;

    // Gentle sympathetic audio breath (almost imperceptible, never jumping).
    const bands = bandsRef.current;
    const audioLift =
      tune.reactive && !reduced ? Math.min(0.18, bands.level * bands.playing * 0.14) : 0;

    // Strand phase advances slowly at idle + smoothly with scroll distance.
    const scrollPhaseShift = (sc.smoothY / 680) * tune.scrollPhase;
    const parallaxY = ((sc.smoothY % 1200) / 1200 - 0.5) * 14 * tune.scrollPhase;
    const strandPhase = (reduced ? 0.6 : st.t * tune.strandDrift) + scrollPhaseShift;

    // Shimmer amplitude: tightest on mobile, opacity-only on light mode.
    const shimmerAmp = reduced
      ? 0
      : tune.shimmerAmplitude * (isMobile ? 0.35 : dark ? 1.0 : 0.68);

    const dust = isMobile ? st.mobileDust : st.desktopDust;
    const ptr = pointerRef.current;
    const usePtr = !isMobile && !reduced && tune.pointerLens && ptr.active > 0.01;
    const lensR = Math.max(48, tune.pointerRadius);

    // Easter egg strength: subtle ambient texture at rest, gently clearer on dwell/scroll.
    const eggWeight =
      tune.easterEggContrast * (kind === "career" ? 0.42 + st.eggReveal * 0.58 : 0.62 + st.eggReveal * 0.28);

    for (let i = 0; i < dust.length; i++) {
      const p = dust[i];

      // Subtle organic position breath (positions stay almost still; phase does the work).
      const u = p.u;
      const v = p.v;

      const env = patchEnvelope(u, v, meta.quietSide);
      if (env < 0.02) continue;

      const strand = silkStrandDensity(u, v, strandPhase, meta.seed);
      // Density floor keeps a sparse ambient star-dust cloud between strands.
      let density = 0.14 + strand * 0.86;

      if (kind === "career" && eggWeight > 0.01) {
        // 5-row keyboard density easter egg (zero outlines, blurred Gaussian clusters + spacebar gap).
        const kb = keyboardDensityField(u, v);
        // Gently bias dust density toward the keyboard rows while preserving soft silk feel.
        density = density * (1 - eggWeight * 0.42) + kb * eggWeight * 1.18;
      } else if (kind === "intro" && eggWeight > 0.01) {
        // Marías moon: soft crescent of negative space framed by slightly denser dust.
        const moon = mariasCrescentField(u, v);
        density = density * (1 - moon.absence * Math.min(0.92, 0.55 + eggWeight * 0.42));
        density += moon.rim * eggWeight * 0.48;
      }

      if (density < 0.04) continue;

      let x = u * w;
      let y = v * h + parallaxY * (p.tier === 0 ? 0.55 : p.tier === 1 ? 0.9 : 1.15);

      // Pointer lens: intersecting points shift gently toward cursor & grow marginally larger.
      // Locally synchronizes shimmer phase slightly so a calm luminous pocket forms.
      let lensLift = 0;
      let syncMix = 0;
      if (usePtr) {
        const dx = ptr.x - x;
        const dy = ptr.y - y;
        const dist = Math.hypot(dx, dy);
        if (dist < lensR && dist > 0.001) {
          const f = (1 - smoothstep(0, lensR, dist)) * ptr.active;
          const pull = f * f * 10.5;
          x += (dx / dist) * pull;
          y += (dy / dist) * pull;
          lensLift = f * 0.18;
          syncMix = f * 0.55;
        }
      }

      // Per-point phase shimmer (borrowed from Direction 4).
      const phaseAngle =
        (reduced ? 0 : st.t * p.freq + scrollPhaseShift * 0.65) + p.phase * (1 - syncMix);
      const shimmerWave = Math.sin(phaseAngle);
      const shimmerAlpha = 1 + shimmerAmp * shimmerWave;

      // Scale hierarchy: Tier 0 large soft presences, Tier 1 medium silk, Tier 2 pinpoint tail.
      let radius: number;
      let tierAlpha: number;
      if (p.tier === 0) {
        radius = (isMobile ? 5.6 : dark ? 7.8 : 8.6) * p.sizeJitter * (0.72 + density * 0.48);
        tierAlpha = 0.42;
      } else if (p.tier === 1) {
        radius = (isMobile ? 2.8 : dark ? 3.2 : 3.6) * p.sizeJitter * (0.68 + density * 0.58);
        tierAlpha = 0.78;
      } else {
        // Pinpoint tail: raised minimum radius on light mode & mobile so it never reads as dirt.
        const minPin = isMobile ? 1.55 : dark ? 1.15 : 1.55;
        radius = minPin * p.sizeJitter * (0.72 + density * 0.45);
        tierAlpha = 0.68 * tune.dustTail;
      }

      // Dark mode gets a tiny radius breath with shimmer; light mode is opacity-only.
      if (dark && !isMobile && !reduced) {
        radius *= 1 + shimmerAmp * 0.16 * shimmerWave;
      }
      radius *= 1 + lensLift;

      const alpha = Math.min(
        dark ? 0.56 : 0.42, // Strict contrast ceiling behind body copy
        baseAlpha * (1 + audioLift) * env * density * p.weight * tierAlpha * shimmerAlpha * (1 + lensLift * 0.7),
      );
      if (alpha < 0.008) continue;

      const img = p.tier === 0 ? softDisc : coreDisc;
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, x - radius, y - radius, radius * 2, radius * 2);
    }

    ctx.globalAlpha = 1;
  };

  const hotRef = useRef(() => pointerRef.current.active > 0.01 || scrollRef.current.vel > 5);
  useTdCanvas(canvasRef, drawRef, hotRef, enabled);

  return (
    <div className={`r11-patch r11-patch--${kind}`} aria-hidden="true">
      <canvas ref={canvasRef} className="r11-patch-canvas" />
    </div>
  );
}
