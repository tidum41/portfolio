"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { useTdCanvas, type TdDraw } from "@/components/aboutR11Canvas";
import type { R11AudioBands } from "@/lib/aboutR11Audio";
import { smoothstep, type RGB } from "@/lib/aboutR11Color";
import {
  SilkRenderer,
  createSilkMotion,
  silkMotionActive,
  stepSilkMotion,
  stepSilkPointer,
} from "@/lib/aboutR11Silk";
import type { R11Tuning } from "@/lib/aboutR11Tuning";

/** Deepest sheet's parallax travel at the band edge, pointerTilt 1, px. */
const PARALLAX_PX = 12;

/**
 * Album-ink silk behind the cover (/about): the homepage's PS3 XMB strands as a
 * TouchDesigner heightfield on a fixed orthogonal dot lattice. The motion model and
 * renderer are shared with the page patches (lib/aboutR11Silk.ts); this host only
 * supplies the envelope: a feathered, near-square band that fills the stage around
 * the sleeve (whose outer edges are the deck's grid lines) and feathers out into
 * the gutter. Never a round aura.
 *
 * Sculpt here runs at full gain. Under 780px tuning.mobileGain / mobileDot apply.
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
  /** Theme ink for the album on the stage. */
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
    motion: createSilkMotion(0),
    renderer: new SilkRenderer(),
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
    hotRef.current = () =>
      bandsRef.current.playing > 0.01 ||
      pointer.current.on ||
      pointer.current.presence > 0.01 ||
      silkMotionActive(sim.current.motion);

    drawRef.current = (ctx, w, h, dt, reduced, compact) => {
      const s = sim.current;
      const target = targetRef.current;
      const tune = tuningRef.current;

      // ── Ink, frame and boost ease (snap under reduced motion).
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

      // ── Sculpt (full gain) and pointer.
      const m = s.motion;
      stepSilkMotion(m, bandsRef.current, dt, tune, compact ? tune.mobileGain : 1, 1, reduced);
      stepSilkPointer(pointer.current, dt, !reduced);

      // ── Envelope: the room between the sleeve and the canvas edge. Loud sections
      // let the field open to its full reach; quiet ones hold it a little closer.
      const pitch = Math.max(3, tune.pitch);
      const open = 0.86 + 0.14 * Math.min(1, m.dyn * tune.dynamicsOpen * 2.5);
      const roomX = Math.max(6, w / 2 - s.hw - pitch * 0.5);
      const roomY = Math.max(6, h / 2 - s.hh - pitch * 0.5);
      const reach = Math.max(0.2, Math.min(1, tune.albumReach)) * open;
      const reachX = roomX * reach;
      const reachY = Math.min(roomY, roomX * tune.silkBand) * reach;
      const hw = s.hw;
      const hh = s.hh;
      const invRx = 1 / reachX;
      const invRy = 1 / reachY;
      // Superellipse exponent: corner 0 -> ~16 (square), 1 -> 2 (ellipse).
      const cornerN = 2 + (1 - tune.silkCorner) * (1 - tune.silkCorner) * 14;
      const envelope = (x: number, y: number) => {
        const qx = Math.abs(x) - hw;
        const qy = Math.abs(y) - hh;
        // Under the sleeve, plus a hair of breathing room off its edge.
        if (qx <= 3 && qy <= 3) return 0;
        const ax = qx > 0 ? qx * invRx : 0;
        const ay = qy > 0 ? qy * invRy : 0;
        if (ax >= 1 || ay >= 1) return 0;
        const d = ax === 0 ? ay : ay === 0 ? ax : Math.pow(ax ** cornerN + ay ** cornerN, 1 / cornerN);
        return 1 - smoothstep(0.42, 1, d);
      };

      const dotM = compact ? tune.mobileDot : 1;
      const intensity = tune.albumIntensity * (1 + s.boost * 0.15);
      s.renderer.draw(ctx, {
        w,
        h,
        bandU: hw + reachX,
        bandV: hh + reachY,
        bandY: 0,
        envelope,
        rgb: s.rgb,
        layers: tune.silkLayers,
        pitch,
        maxD: pitch * tune.dotSize * dotM,
        minD: pitch * tune.minDot * dotM,
        dotScale: Math.min(1.3, intensity),
        alphaScale: Math.min(1, intensity),
        pointer: pointer.current,
        parallaxPx: PARALLAX_PX,
        tune,
        motion: m,
      });
    };
  }, [bandsRef, tuningRef]);

  useTdCanvas(canvasRef, drawRef, hotRef, enabled);

  return <canvas ref={canvasRef} className="r11-album-halftone" aria-hidden="true" />;
}
