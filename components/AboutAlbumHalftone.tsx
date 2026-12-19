"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { useTdCanvas, type TdDraw } from "@/components/aboutR11Canvas";
import type { R11AudioBands } from "@/lib/aboutR11Audio";
import { smoothstep, type RGB } from "@/lib/aboutR11Color";
import {
  EDGE_SECTORS,
  SectorSpriteBank,
  createDustAudio,
  createDustField,
  createDustPointer,
  getCoverEdgeColors,
  refineDustColor,
  stepDustAudio,
  stepDustPointer,
  type DustPoint,
} from "@/lib/aboutR18StarDust";
import type { R11Tuning } from "@/lib/aboutR11Tuning";

const TAU = Math.PI * 2;
const PHONE_W = 780;
const FRAME_INTERVAL_S = 1 / 30; // Calm 30fps cap

/**
 * Album reactive Star dust silk field (/about, r18).
 *
 * Strictly soft-edged circles at mixed scales around the album cover, with each
 * point's color sampled spatially from the nearest cover edge and dissolved into
 * --color-bg with distance.
 *
 * - Fades completely to zero well before the desktop tracklist title column so
 *   track titles stay 100% crisp and unobstructed.
 * - Audio reactivity (no bars, no jumping dots, no rotating rows):
 *     * low-frequency energy slowly expands the dense core radius
 *     * overall loudness gently lifts dust opacity
 *     * high-frequency energy adds only the finest pinpoint dust
 *     * calm capped phase drift; settles smoothly back to idle over ~3s on pause.
 * - Hovering the album cover to reveal Mudit's concert photo keeps the photo
 *   crisp and unobstructed.
 */
export default function AboutAlbumHalftone({
  rgb,
  dark,
  cover,
  coverSrc,
  frame,
  boost,
  bandsRef,
  tuningRef,
  enabled,
}: {
  /** Authored theme ink of the track on the stage (fallback + blend anchor). */
  rgb: RGB;
  dark: boolean;
  /** Album cover edge, CSS px. */
  cover: number;
  coverSrc: string;
  /** Size of whatever sits on the stage now (cover or live photo), CSS px. */
  frame: { w: number; h: number };
  /** Photographed artist hovered (concert photo showing): keep photo unobstructed. */
  boost: boolean;
  bandsRef: MutableRefObject<R11AudioBands>;
  tuningRef: MutableRefObject<R11Tuning>;
  enabled: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetRef = useRef({ rgb, dark, cover, coverSrc, frame, boost });
  useEffect(() => {
    targetRef.current = { rgb, dark, cover, coverSrc, frame, boost };
  }, [rgb, dark, cover, coverSrc, frame, boost]);

  const pointerRef = useRef(createDustPointer());

  useEffect(() => {
    if (!enabled) return;
    const finePointer =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(pointer: fine)").matches;
    if (!finePointer) return;

    const onMove = (e: PointerEvent) => {
      const el = canvasRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const pad = 36;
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

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
    };
  }, [enabled]);

  const simRef = useRef<{
    t: number;
    accum: number;
    renderedOnce: boolean;
    rgb: RGB;
    hw: number;
    hh: number;
    photoHover: number;
    audio: ReturnType<typeof createDustAudio>;
    desktopDust: DustPoint[];
    mobileDust: DustPoint[];
    softBank: SectorSpriteBank;
    coreBank: SectorSpriteBank;
  } | null>(null);

  const drawRef = useRef<TdDraw>(() => {});

  drawRef.current = (ctx, w, h, dt, reduced) => {
    if (!simRef.current) {
      simRef.current = {
        t: 0,
        accum: FRAME_INTERVAL_S,
        renderedOnce: false,
        rgb: [...targetRef.current.rgb] as RGB,
        hw: targetRef.current.frame.w / 2,
        hh: targetRef.current.frame.h / 2,
        photoHover: 0,
        audio: createDustAudio(),
        desktopDust: createDustField(560, 9137),
        mobileDust: createDustField(220, 9241),
        softBank: new SectorSpriteBank(),
        coreBank: new SectorSpriteBank(),
      };
    }

    const sim = simRef.current;
    const tune = tuningRef.current;

    if (reduced && sim.renderedOnce) return;

    sim.accum += dt;
    if (sim.renderedOnce && sim.accum < FRAME_INTERVAL_S) return;
    const stepDt = Math.min(0.08, sim.accum);
    sim.accum = 0;
    sim.renderedOnce = true;

    const { rgb: tgtRgb, dark, coverSrc: src, frame: f, boost: isHoverPhoto } = targetRef.current;
    const isMobile = typeof window !== "undefined" && window.innerWidth <= PHONE_W;

    const smoothK = 1 - Math.exp(-stepDt * 5);
    sim.rgb[0] += (tgtRgb[0] - sim.rgb[0]) * smoothK;
    sim.rgb[1] += (tgtRgb[1] - sim.rgb[1]) * smoothK;
    sim.rgb[2] += (tgtRgb[2] - sim.rgb[2]) * smoothK;
    sim.hw += (f.w / 2 - sim.hw) * (1 - Math.exp(-stepDt * 8));
    sim.hh += (f.h / 2 - sim.hh) * (1 - Math.exp(-stepDt * 8));
    sim.photoHover += ((isHoverPhoto ? 1 : 0) - sim.photoHover) * (1 - Math.exp(-stepDt * 6));

    // Calm smoothed audio state (settles gracefully over ~3s when paused).
    stepDustAudio(sim.audio, bandsRef.current, stepDt, tune.gain, Boolean(tune.reactive), reduced);

    if (!reduced) {
      // Capped calm drift rate so tracks never feel frantic.
      const driftRate = Math.min(0.32, tune.strandDrift * (1 + sim.audio.level * 0.45));
      sim.t += stepDt * (0.85 + driftRate);
      if (!isMobile) {
        stepDustPointer(pointerRef.current, stepDt);
      } else {
        pointerRef.current.active = 0;
      }
    }

    // Spatial edge colors from the real cover, refined for dark / light legibility.
    const rawEdges = getCoverEdgeColors(src, sim.rgb);
    const refinedEdges: RGB[] = new Array(EDGE_SECTORS);
    for (let s = 0; s < EDGE_SECTORS; s++) {
      refinedEdges[s] = refineDustColor(rawEdges[s], sim.rgb, dark, tune.coverColorMix);
    }

    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;

    // Ambient blend (~80% dissolved into --color-bg by default).
    const presence = Math.max(0.1, (1 - tune.ambientBlend) * 3.2);
    const loudnessLift = 1 + sim.audio.level * 0.65;
    // Slightly quieter when concert photo is hovered so the photo stays crisp and dominant.
    const hoverQuiet = 1 - sim.photoHover * 0.28;
    const themeGain = dark ? 1.18 : 1.08;
    const mobileGain = isMobile ? 0.78 : 1;
    const baseAlpha = presence * loudnessLift * hoverQuiet * themeGain * mobileGain;

    // Low-frequency energy slowly expands the dense core reach outward from the cover edge.
    const bassSwell = sim.audio.bass * tune.audioCoreSwell;
    const coreReach = (isMobile ? 48 : 58) + bassSwell * (isMobile ? 16 : 24);
    const outerReach = (isMobile ? 92 : 124) + bassSwell * (isMobile ? 18 : 28);

    // Desktop right-side hard clearance so dust fades to 0 before the tracklist titles.
    const rightLimit = isMobile ? w : Math.min(w - 8, cx + sim.hw + 26);
    const rightFadeStart = isMobile ? w : cx + sim.hw + 4;

    const shimmerAmp = reduced
      ? 0
      : tune.shimmerAmplitude * (isMobile ? 0.32 : dark ? 1.0 : 0.65);

    const dust = isMobile ? sim.mobileDust : sim.desktopDust;
    const ptr = pointerRef.current;
    const usePtr = !isMobile && !reduced && tune.pointerLens && ptr.active > 0.01;
    const lensR = Math.max(48, tune.pointerRadius);

    for (let i = 0; i < dust.length; i++) {
      const p = dust[i];
      let x = p.u * w;
      let y = p.v * h;

      // Signed distance outside the album cover rectangle (0 on cover edge, >0 outside).
      const dxRect = Math.max(0, Math.abs(x - cx) - sim.hw);
      const dyRect = Math.max(0, Math.abs(y - cy) - sim.hh);
      const distOut = Math.hypot(dxRect, dyRect);

      // Skip points deeply hidden behind the opaque cover itself.
      if (distOut < 1.5) continue;
      if (distOut > outerReach) continue;

      // Hard desktop right-side fade so tracklist titles remain 100% clear.
      let rightMask = 1;
      if (!isMobile && x > rightFadeStart) {
        if (x >= rightLimit) continue;
        rightMask = 1 - smoothstep(rightFadeStart, rightLimit, x);
      }

      // Also dissolve softly before canvas edges so no box boundary ever shows.
      const edgePad = 14;
      const canvasMask =
        smoothstep(0, edgePad, x) *
        smoothstep(0, edgePad, w - x) *
        smoothstep(0, edgePad, y) *
        smoothstep(0, edgePad, h - y);
      if (canvasMask < 0.02) continue;

      // Organic VOT core-to-dust radial falloff around the cover, modulated by slow silk wave.
      const ang = Math.atan2(y - cy, x - cx);
      const organicWave =
        0.86 +
        0.14 * Math.sin(ang * 2 + sim.t * 0.55 + p.driftSeed * 0.3) +
        0.09 * Math.cos(ang * 3 - sim.t * 0.38);

      const coreFalloff = Math.exp(-Math.pow(distOut / (coreReach * organicWave), 1.65));
      const outerFalloff = 1 - smoothstep(coreReach * 0.55, outerReach, distOut);
      const density = coreFalloff * 0.72 + outerFalloff * 0.28;
      if (density < 0.03) continue;

      // Pointer lens: intersecting dust shifts gently toward cursor (no ripples).
      let lensLift = 0;
      let syncMix = 0;
      if (usePtr) {
        const pdx = ptr.x - x;
        const pdy = ptr.y - y;
        const pdist = Math.hypot(pdx, pdy);
        if (pdist < lensR && pdist > 0.001) {
          const fl = (1 - smoothstep(0, lensR, pdist)) * ptr.active;
          const pull = fl * fl * 9.5;
          x += (pdx / pdist) * pull;
          y += (pdy / pdist) * pull;
          lensLift = fl * 0.16;
          syncMix = fl * 0.5;
        }
      }

      // Per-point phase shimmer.
      const phaseAngle = (reduced ? 0 : sim.t * p.freq) + p.phase * (1 - syncMix);
      const shimmerWave = Math.sin(phaseAngle);
      const shimmerAlpha = 1 + shimmerAmp * shimmerWave;

      // Scale hierarchy & audio mapping:
      //   Tier 0: large soft presences near the core (swell gently with bass)
      //   Tier 1: medium silk dust
      //   Tier 2: finest pinpoint dust (lifted subtly by high-frequency treble)
      let radius: number;
      let tierAlpha: number;
      if (p.tier === 0) {
        radius = (isMobile ? 5.8 : dark ? 8.2 : 8.8) * p.sizeJitter * (0.72 + coreFalloff * 0.52 + bassSwell * 0.22);
        tierAlpha = 0.44 * (0.65 + coreFalloff * 0.5);
      } else if (p.tier === 1) {
        radius = (isMobile ? 2.7 : dark ? 3.2 : 3.6) * p.sizeJitter * (0.65 + density * 0.55 + bassSwell * 0.12);
        tierAlpha = 0.8;
      } else {
        const minPin = isMobile ? 1.55 : dark ? 1.1 : 1.5;
        radius = minPin * p.sizeJitter * (0.7 + density * 0.42);
        const trebleLift = 1 + sim.audio.treble * tune.highFreqDust * 0.9;
        tierAlpha = 0.66 * tune.dustTail * trebleLift;
      }

      if (dark && !isMobile && !reduced) {
        radius *= 1 + shimmerAmp * 0.14 * shimmerWave;
      }
      radius *= 1 + lensLift;

      // Distance fade from cover edge into --color-bg.
      const alpha = Math.min(
        dark ? 0.62 : 0.46,
        baseAlpha * density * rightMask * canvasMask * p.weight * tierAlpha * shimmerAlpha * (1 + lensLift * 0.6),
      );
      if (alpha < 0.008) continue;

      const sector = Math.floor((((ang + TAU) % TAU) / TAU) * EDGE_SECTORS) % EDGE_SECTORS;
      const bank = p.tier === 0 ? sim.softBank : sim.coreBank;
      const img = bank.get(sector, refinedEdges[sector], p.tier === 0 ? "soft" : "core");
      if (!img) continue;

      ctx.globalAlpha = alpha;
      ctx.drawImage(img, x - radius, y - radius, radius * 2, radius * 2);
    }

    ctx.globalAlpha = 1;
  };

  const hotRef = useRef(() => bandsRef.current.playing > 0.01 || pointerRef.current.active > 0.01);
  useTdCanvas(canvasRef, drawRef, hotRef, enabled);

  return <canvas ref={canvasRef} className="r11-album-halftone" aria-hidden="true" />;
}
