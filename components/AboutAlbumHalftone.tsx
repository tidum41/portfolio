"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { useTdCanvas, type TdDraw } from "@/components/aboutR11Canvas";
import type { R11AudioBands } from "@/lib/aboutR11Audio";
import { mixRgb, smoothstep, type RGB } from "@/lib/aboutR11Color";
import {
  DotBatch,
  EDGE_SECTORS,
  cellHash,
  createDustAudio,
  createDustPointer,
  dotRadius,
  dotShimmer,
  getCoverEdgeColors,
  haloEnvelope,
  haloRibbons,
  lensOffset,
  refineDustColor,
  stepDustAudio,
  stepDustPointer,
} from "@/lib/aboutR19SilkLattice";
import type { R11Tuning } from "@/lib/aboutR11Tuning";

const TAU = Math.PI * 2;
/** Angular colour steps, interpolated between the 8 sampled cover edge sectors. */
const INK_STEPS = 32;

/**
 * Album reactive silk halftone (/about, r19).
 *
 * The same ordered circular lattice as the page patches, around the album cover.
 * Diagonal silk sheets set each dot's size and opacity inside a soft, irregular
 * falloff. Dot colour is sampled spatially from the cover edges, blended with the authored
 * track ink, and dissolves into --color-bg with distance.
 *
 * - Fades to zero before the desktop tracklist title column.
 * - Bass slowly swells the core radius and reach, loudness lifts opacity, treble
 *   adds fine outer dots; pausing settles back to idle over ~3s.
 * - A hovered concert photo quiets the field.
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
    flow: number;
    rgb: RGB | null;
    edges: RGB[] | null;
    hw: number;
    hh: number;
    photoHover: number;
    scrollY: number | null;
    audio: ReturnType<typeof createDustAudio>;
    batch: DotBatch;
  } | null>(null);

  const drawRef = useRef<TdDraw>(() => {});

  // Called by useTdCanvas right after it clears, so this always paints.
  drawRef.current = (ctx, w, h, dt, reduced, compact) => {
    const { rgb: tgtRgb, dark, cover: coverPx, coverSrc: src, frame: f, boost: isHoverPhoto } = targetRef.current;
    const sim = (simRef.current ??= {
      t: 0,
      flow: 0,
      rgb: null,
      edges: null,
      hw: f.w / 2,
      hh: f.h / 2,
      photoHover: 0,
      scrollY: null,
      audio: createDustAudio(),
      batch: new DotBatch(),
    });
    const tune = tuningRef.current;

    // Reduced motion redraws a still field: dt is 0, so changes snap.
    const ease = (rate: number) => (reduced ? 1 : 1 - Math.exp(-dt * rate));

    const rgb = (sim.rgb = mixRgb(sim.rgb ?? tgtRgb, tgtRgb, ease(5)));
    sim.hw += (f.w / 2 - sim.hw) * ease(8);
    sim.hh += (f.h / 2 - sim.hh) * ease(8);
    sim.photoHover += ((isHoverPhoto ? 1 : 0) - sim.photoHover) * ease(6);
    sim.scrollY = sim.scrollY === null ? window.scrollY : sim.scrollY + (window.scrollY - sim.scrollY) * ease(7);

    const audio = sim.audio;
    stepDustAudio(audio, bandsRef.current, dt, tune.gain, Boolean(tune.reactive), reduced);

    const ptr = pointerRef.current;
    if (compact || reduced) ptr.active = 0;
    else stepDustPointer(ptr, dt);

    sim.t += dt;
    sim.flow += dt * tune.strandDrift * (1 + audio.level * 0.8);

    // Cover edge inks, eased so a new cover cross-fades instead of popping.
    const raw = getCoverEdgeColors(src, rgb);
    const prevEdges = sim.edges;
    const edges = (sim.edges = Array.from({ length: EDGE_SECTORS }, (_, s) => {
      const target = refineDustColor(raw[s], rgb, dark, tune.coverColorMix);
      return prevEdges ? mixRgb(prevEdges[s], target, ease(5)) : target;
    }));
    const inks = Array.from({ length: INK_STEPS }, (_, i) => {
      const at = (((i + 0.5) / INK_STEPS) * EDGE_SECTORS - 0.5 + EDGE_SECTORS) % EDGE_SECTORS;
      const s = Math.floor(at);
      return mixRgb(edges[s], edges[(s + 1) % EDGE_SECTORS], at - s);
    });

    const cx = w / 2;
    const cy = h / 2;
    const pitch = tune.pitch + (compact ? 0.75 : 0);
    // Lattice registered to the resting cover's top-left corner.
    const originX = cx - coverPx / 2 + pitch / 2;
    const originY = cy - coverPx / 2 + pitch / 2;

    const peak =
      (1 - tune.ambientBlend) *
      2.25 *
      (dark ? 1.12 : 1) *
      (compact ? 0.82 : 1) *
      (1 + audio.level * 0.5) *
      (1 - sim.photoHover * 0.3);
    const ceiling = dark ? 0.58 : 0.46;

    const bassSwell = audio.bass * tune.audioCoreSwell;
    const reach = (compact ? 34 : 32) + bassSwell * (compact ? 22 : 24);

    // Desktop clearance: zero before the tracklist's playing marker and titles.
    const rightLimit = Math.min(w - 4, cx + sim.hw + 40);
    const rightFadeStart = cx + sim.hw + 8;

    const scrollY = reduced ? 0 : sim.scrollY;
    const phase = (reduced ? 0.6 : sim.flow) + (scrollY / 420) * tune.scrollPhase;
    const parallaxY = Math.sin(scrollY / 520) * 6 * tune.scrollPhase;
    const shimmerAmp = reduced ? 0 : tune.shimmerAmplitude * (compact ? 0.35 : 1);
    const useLens = !compact && !reduced && tune.pointerLens && ptr.active > 0.001;
    const lensR = Math.max(48, tune.pointerRadius);

    const colFrom = Math.floor(-originX / pitch);
    const colTo = Math.ceil((w - originX) / pitch);
    const rowFrom = Math.floor(-originY / pitch);
    const rowTo = Math.ceil((h - originY) / pitch);

    for (let row = rowFrom; row <= rowTo; row++) {
      for (let col = colFrom; col <= colTo; col++) {
        const x = originX + col * pitch;
        const y = originY + row * pitch;

        // Distance outside the cover (or photo) rectangle; skip what it hides.
        const distOut = Math.hypot(Math.max(0, Math.abs(x - cx) - sim.hw), Math.max(0, Math.abs(y - cy) - sim.hh));
        if (distOut < 1) continue;

        let mask = smoothstep(0, 18, Math.min(x, w - x, y, h - y));
        if (!compact && x > rightFadeStart) mask *= 1 - smoothstep(rightFadeStart, rightLimit, x);
        if (mask < 0.01) continue;

        const silk = haloRibbons(x - cx, y - cy + parallaxY, phase);
        const env = haloEnvelope(x - cx, y - cy, sim.hw, sim.hh, reach, phase);
        let density = env * (0.08 * tune.dustTail + 0.98 * silk);
        // Treble: extra fine dots in the outer field, each cell with its own weight.
        density +=
          audio.treble *
          tune.highFreqDust *
          smoothstep(reach * 0.5, reach * 1.2, distOut) *
          (1 - smoothstep(reach * 1.2, reach * 2, distOut)) *
          smoothstep(0.5, 1, cellHash(col, row, 3)) *
          0.4;
        density = Math.min(1, density);

        const vis = smoothstep(0.015, 0.11, density);
        if (vis <= 0) continue;

        const tone = Math.pow(density, 1.2);
        const wave = shimmerAmp ? dotShimmer(col, row, sim.t) : 0;
        const r = dotRadius(pitch, tone, tune.dustTail) * (0.45 + 0.55 * smoothstep(0, 0.4, env)) * (dark ? 1 + shimmerAmp * 0.3 * wave : 1);
        const alpha = Math.min(ceiling, peak * mask * vis * (0.55 + 0.45 * tone) * (1 + shimmerAmp * wave));
        const turn = (Math.atan2(y - cy, x - cx) / TAU + 1) % 1;
        const [ox, oy] = useLens ? lensOffset(ptr, x, y, lensR, tune.cursorPull) : [0, 0];
        sim.batch.add(x + ox, y + oy, r, alpha, Math.floor(turn * INK_STEPS) % INK_STEPS);
      }
    }

    sim.batch.flush(ctx, inks);
  };

  const hotRef = useRef(() => bandsRef.current.playing > 0.01 || pointerRef.current.active > 0.01);
  useTdCanvas(canvasRef, drawRef, hotRef, enabled);

  return <canvas ref={canvasRef} className="r11-album-halftone" aria-hidden="true" />;
}
