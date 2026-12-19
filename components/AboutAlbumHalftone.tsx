"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { TD_COMPACT_QUERY, useTdCanvas, type TdDraw } from "@/components/aboutR11Canvas";
import type { R11AudioBands } from "@/lib/aboutR11Audio";
import { mixRgb, smoothstep, type RGB } from "@/lib/aboutR11Color";
import {
  TrashMachine,
  applyInkPointer,
  createInkAudio,
  createInkPointer,
  inkAudioActive,
  noise2,
  sampleInkSpectrum,
  stepInkAudio,
  stepInkPointer,
  windowTone,
} from "@/lib/aboutR17TrashMachine";
import { inkStyle, type R11Tuning } from "@/lib/aboutR11Tuning";

const NEUTRAL_LIGHT: RGB = [70, 66, 60];
const NEUTRAL_DARK: RGB = [208, 204, 196];
/** Must match the canvas bleed past the stage in AboutPlayerR10.css. */
const BLEED_DESKTOP = 32;
const BLEED_PHONE = 36;
/** Desktop: ink stops this far inside the canvas's right edge, clear of the list. */
const LIST_CLEARANCE = 28;
/** Side of the luminance map read from each cover. */
const MAP = 24;

const coverMaps = new Map<string, Float32Array | null>();

/** A tiny luminance map of the cover, so each sleeve prints its own texture. */
function coverMap(src: string): Float32Array | null {
  const hit = coverMaps.get(src);
  if (hit !== undefined) return hit;
  coverMaps.set(src, null);
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.decoding = "async";
  img.onload = () => {
    const c = document.createElement("canvas");
    c.width = c.height = MAP;
    const g = c.getContext("2d", { willReadFrequently: true });
    if (!g) return;
    try {
      g.drawImage(img, 0, 0, MAP, MAP);
      const px = g.getImageData(0, 0, MAP, MAP).data;
      const out = new Float32Array(MAP * MAP);
      let lo = 1;
      let hi = 0;
      for (let i = 0; i < out.length; i++) {
        out[i] = (px[i * 4] * 0.2126 + px[i * 4 + 1] * 0.7152 + px[i * 4 + 2] * 0.0722) / 255;
        lo = Math.min(lo, out[i]);
        hi = Math.max(hi, out[i]);
      }
      const span = Math.max(0.2, hi - lo);
      for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / span;
      coverMaps.set(src, out);
    } catch {
      // A cover that cannot be read just prints without its texture.
    }
  };
  img.src = src;
  return null;
}

/**
 * Album halo (/about, r17): the sleeve's ink bleeding into the page.
 *
 * A Trash Machine print whose contour grows out of the cover (never a box, never
 * a floating blob): solid melted ink hugs the edge, then concentric marks, hollow
 * rings and pinpoints toward a slowly breathing outline. Ink is the track's
 * authored cover palette; the cover's own light and shade, mirrored past its
 * edges, gives each record a different grain.
 *
 * Bass swells the cores until they melt together, mids move the contour and tip
 * outlines into solids, treble lifts the outer rings, the cursor gathers nearby
 * dots. On desktop the right side is short and masked well before the tracklist.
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
  /** Theme ink of the album on the stage (authored palette or live-photo light). */
  rgb: RGB;
  dark: boolean;
  /** Album cover edge, CSS px. */
  cover: number;
  coverSrc: string;
  /** Size of whatever sits on the stage now (cover or live photo), CSS px. */
  frame: { w: number; h: number };
  /** Photographed artist hovered: a touch more presence. */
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

  /** Cursor in canvas px (fine pointers only). */
  const pointer = useRef(createInkPointer());

  const simRef = useRef<{
    rgb: RGB;
    hw: number;
    hh: number;
    boost: number;
    audio: ReturnType<typeof createInkAudio>;
    press: TrashMachine;
    map: Float32Array;
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const p = pointer.current;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !fine.matches) return;
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      p.on = x > -24 && y > -24 && x < r.width + 24 && y < r.height + 24;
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
  }, [enabled]);

  const drawRef = useRef<TdDraw>(() => {});
  const hotRef = useRef<() => boolean>(() => false);

  useEffect(() => {
    const phone = window.matchMedia(TD_COMPACT_QUERY);
    hotRef.current = () => {
      // Phones stay at 30fps: the ink moves slowly and the frames go to the page.
      if (phone.matches) return false;
      const s = simRef.current;
      return (
        bandsRef.current.playing > 0.01 ||
        pointer.current.on ||
        pointer.current.presence > 0.01 ||
        (s !== null && inkAudioActive(s.audio))
      );
    };

    drawRef.current = (ctx, w, h, dt, reduced, compact) => {
      const target = targetRef.current;
      const tune = tuningRef.current;
      const s = (simRef.current ??= {
        rgb: [...target.rgb] as RGB,
        hw: target.frame.w / 2,
        hh: target.frame.h / 2,
        boost: 0,
        audio: createInkAudio(2.4),
        press: new TrashMachine(),
        map: new Float32Array(MAP * MAP).fill(0.5),
      });

      // ── Ink, frame, boost and cover grain ease (snap under reduced motion).
      const ease = (tau: number) => (reduced ? 1 : 1 - Math.exp(-dt / tau));
      s.rgb = mixRgb(s.rgb, target.rgb, ease(0.35));
      s.hw += (target.frame.w / 2 - s.hw) * ease(0.14);
      s.hh += (target.frame.h / 2 - s.hh) * ease(0.14);
      s.boost += ((target.boost ? 1 : 0) - s.boost) * ease(0.25);
      const map = coverMap(target.coverSrc);
      if (map) {
        const k = ease(0.5);
        for (let i = 0; i < map.length; i++) s.map[i] += (map[i] - s.map[i]) * k;
      }

      const a = s.audio;
      stepInkAudio(a, bandsRef.current, dt, reduced ? 0 : compact ? 0.75 : 1);
      stepInkPointer(pointer.current, dt, tune.cursorReveal && !reduced && !compact);

      // ── Screen, aligned to the cover's top-left corner.
      const coverW = Math.max(40, target.cover);
      const want = Math.max(5, tune.pitch * (compact ? 1 : 1.04));
      const pitch = coverW / Math.max(1, Math.round(coverW / want));
      const cx = w / 2;
      const cy = h / 2;
      const left = cx - coverW / 2;
      const top = cy - coverW / 2;
      const kx = Math.max(0, Math.floor(left / pitch));
      const ky = Math.max(0, Math.floor(top / pitch));
      const x0 = left + pitch / 2 - kx * pitch;
      const y0 = top + pitch / 2 - ky * pitch;
      const press = s.press;
      press.layout(
        Math.floor((w - x0) / pitch) + 1,
        Math.floor((h - y0) / pitch) + 1,
        x0,
        y0,
        pitch,
      );

      const bleedPx = compact ? BLEED_PHONE : BLEED_DESKTOP;
      // Hard limits of the halo: the list on the right, the transport below.
      const maxRight = compact ? w - 6 : w - LIST_CLEARANCE;
      const maxBottom = h - bleedPx + (compact ? 6 : 12);
      const margin = Math.max(16, (w - coverW) / 2);
      const reach = margin * (0.86 + 0.1 * a.mid);
      const hw = s.hw;
      const hh = s.hh;
      const corner = 18;
      const t = a.t;
      const clock = reduced ? 0 : performance.now() / 1000;
      const lift = 1 + 0.12 * s.boost;

      for (let d = 0; d < press.n; d++) {
        const px = press.x[d];
        const py = press.y[d];
        const x = px - cx;
        const y = py - cy;
        press.dx[d] = 0;
        press.dy[d] = 0;
        press.tone[d] = 0;

        // Distance outside whatever is on the stage, rounded at the corners.
        const qx = Math.abs(x) - hw + corner;
        const qy = Math.abs(y) - hh + corner;
        const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - corner;
        if (Math.abs(x) < hw + 1 && Math.abs(y) < hh + 1) continue;

        // Organic contour: a few slow lobes walked around the sleeve, deep bays
        // between them, so it reads as ink that ran, never as a frame.
        const ang = Math.atan2(y, x);
        const ax = Math.cos(ang);
        const ay = Math.sin(ang);
        const lobe = smoothstep(0.24, 0.76, noise2(ax * 2.1 + 5 + clock * 0.045, ay * 2.1 - clock * 0.03));
        const fine = noise2(ax * 5 - clock * 0.05 + a.mid * 0.9, ay * 5 + 9);
        // Bass sits at the foot of the sleeve, highs at the crown.
        const sp = sampleInkSpectrum(a, ((1 - ay) / 2) * 15);
        const len = reach * (0.2 + 0.95 * lobe + 0.4 * (fine - 0.5)) + 12 * sp + 4 * a.mid;
        let env = 1 - smoothstep(len * 0.25, len, out);
        // Never past the list, the fader or the canvas edge: thin out into them.
        env *= smoothstep(0, 14, maxRight - px) * smoothstep(0, 10, maxBottom - py);
        env *= smoothstep(0, 8, Math.min(px, py));
        if (env <= 0.01) continue;

        // The sleeve's own tones, mirrored past its edges.
        const mirror = (v: number) => {
          const u = ((((v / coverW) % 2) + 2) % 2);
          return u > 1 ? 2 - u : u;
        };
        const mi = Math.min(MAP - 1, (mirror(px - left) * MAP) | 0);
        const mj = Math.min(MAP - 1, (mirror(py - top) * MAP) | 0);
        const lum = s.map[mj * MAP + mi];
        const grain = target.dark ? lum : 1 - lum;
        // Wet patches where ink pools and melts; dry ones stay open line work.
        const pool = smoothstep(0.34, 0.72, noise2(x * 0.028 + t * 0.05, y * 0.028 - t * 0.035));

        const near = 1 - smoothstep(0, Math.max(12, len * 0.7), out);
        const melt = tune.bassMelt * a.bass;
        let tone = env * (0.2 + 0.26 * grain + 0.62 * pool);
        // Audio only thickens ink that is already pooling; dry patches stay line work.
        tone += melt * 0.32 * near * pool + (0.07 * a.mid + 0.07 * sp) * env;
        press.tone[d] = windowTone(Math.max(0, Math.min(1, tone * lift)), tune.toneRange) * Math.min(1, env * 1.6);
        const outer = 1 - near;
        press.alpha[d] = Math.min(1, (0.5 + 0.5 * env) * (0.82 + 0.6 * a.treble * outer));
      }
      applyInkPointer(press, pointer.current, tune.cursorRadius * 0.8, 3.5);

      // Two tones of one record: the sleeve ink, and a quieter cut of it for line work.
      const neutral = target.dark ? NEUTRAL_DARK : NEUTRAL_LIGHT;
      const tint = Math.max(0, Math.min(1, tune.coverTint));
      const ink = mixRgb(neutral, s.rgb, tint);
      const line = mixRgb(neutral, s.rgb, tint * 0.6);
      // The halo frames the record, so it may sit a step above the page patches.
      const opacity =
        (1 - tune.ambientBlend) * (1.75 + 0.45 * a.level + 0.25 * s.boost) * (target.dark ? 0.86 : 1) * (compact ? 0.9 : 1);
      const style = inkStyle(tune);
      style.time = t;
      style.bleed *= 1 + 0.6 * tune.bassMelt * a.bass;
      style.threshold = Math.max(0, style.threshold - 0.08 * tune.bassMelt * a.bass);
      style.outlineMix = Math.max(0, Math.min(1, style.outlineMix - 0.1 * a.mid + 0.06));
      press.render(ctx, w, h, ink, line, opacity, style);
    };
  }, [bandsRef, tuningRef]);

  useTdCanvas(canvasRef, drawRef, hotRef, enabled);

  return <canvas ref={canvasRef} className="r11-album-halftone" aria-hidden="true" />;
}
