"use client";

import { useEffect, useRef, type MutableRefObject, type RefObject } from "react";

export type TdDraw = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dtSec: number,
  reduced: boolean,
  /** Phone layout (<= 780px): draws use the phone gain / dot calibration. */
  compact: boolean,
) => void;

export const TD_COMPACT_QUERY = "(max-width: 780px)";

/**
 * Shared canvas loop for the /about TouchDesigner visuals: DPR <= 2 sizing to the
 * canvas's CSS box, pauses off-screen / in background tabs, 60fps when `hotRef` says
 * something is moving (audio, pointer) and 30fps otherwise. Under
 * prefers-reduced-motion time is frozen (dt = 0) and frames redraw at a low rate so
 * color / track changes still land.
 *
 * This hook is the only frame cadence: it clears right before every draw call, so
 * a draw function must never skip a frame of its own (that blanks the canvas).
 */
export function useTdCanvas(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  drawRef: MutableRefObject<TdDraw>,
  hotRef: MutableRefObject<() => boolean>,
  enabled: boolean,
) {
  const stateRef = useRef({ inView: true });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const compactMq = window.matchMedia(TD_COMPACT_QUERY);
    let raf = 0;
    let last = 0;
    let lastDraw = 0;
    const state = stateRef.current;
    state.inView = true;

    const frame = (now: number) => {
      raf = 0;
      if (!state.inView || document.visibilityState === "hidden") {
        last = 0;
        return;
      }
      const reduced = mq.matches;
      const hot = !reduced && hotRef.current();
      const interval = reduced ? 1000 / 6 : hot ? 1000 / 60 : 1000 / 30;
      if (lastDraw > 0 && now - lastDraw < interval - 2) {
        raf = requestAnimationFrame(frame);
        return;
      }
      const dt = last > 0 ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      lastDraw = now;

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w > 0 && h > 0) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const pw = Math.round(w * dpr);
        const ph = Math.round(h * dpr);
        if (canvas.width !== pw || canvas.height !== ph) {
          canvas.width = pw;
          canvas.height = ph;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        drawRef.current(ctx, w, h, reduced ? 0 : dt, reduced, compactMq.matches);
        ctx.globalAlpha = 1;
      }
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (!raf && state.inView && document.visibilityState !== "hidden") {
        raf = requestAnimationFrame(frame);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        state.inView = entries[0]?.isIntersecting ?? true;
        if (state.inView) start();
      },
      { rootMargin: "120px 0px" },
    );
    io.observe(canvas);
    const onVis = () => start();
    document.addEventListener("visibilitychange", onVis);
    start();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [canvasRef, drawRef, hotRef, enabled]);
}
