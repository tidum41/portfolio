"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode, type RefObject } from "react";
import dynamic from "next/dynamic";
import "./figure-zoom.css";

const LiveLightbox = dynamic(() => import("@/components/joola/v68/LiveLightbox"), { ssr: false });

/* Ground inset around the visual in the lightbox, in the visual's own layout px. */
const PAD = 32;

const fit = (w: number) => ({ "--jf-fit-w": `${w}px` }) as CSSProperties;

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/* Writes the measured --jf-k for one .jf-fit; falls back to a transform where CSS zoom misses the asked width. */
function useFitScale(ref: RefObject<HTMLDivElement | null>, fitW: number, cap: number) {
  useIsoLayoutEffect(() => {
    const root = ref.current;
    const scale = root?.querySelector<HTMLElement>(":scope > .jf-fit__scale");
    const canvas = scale?.querySelector<HTMLElement>(":scope > .jf-fit__canvas");
    /* A fluid figure is not zoomed inline. */
    if (!root || !scale || !canvas || root.classList.contains("jf-fit--fluid")) return;
    const apply = () => {
      const box = root.getBoundingClientRect().width;
      if (!box) return;
      /* A transform above (the lightbox pinch) scales rects but not layout: divide it out. */
      const outer = box / (parseFloat(getComputedStyle(root).width) || box);
      const k = Math.min(cap, box / outer / fitW);
      /* Test zoom afresh each time, so leave any earlier fallback first. */
      root.removeAttribute("data-jf-fit");
      scale.style.removeProperty("height");
      /* "important": the measured value outranks any stylesheet value. */
      scale.style.setProperty("--jf-k", String(k), "important");
      if (Math.abs(canvas.getBoundingClientRect().width / outer - fitW * k) <= 1.5) return;
      root.setAttribute("data-jf-fit", "transform");
      scale.style.height = `${canvas.offsetHeight * k}px`;
    };
    /* CSS computes --jf-k on first paint; defer the verification pass off the
       hydration task so 9+ figures on /joola don't force 18 synchronous layouts. */
    let frameId = requestAnimationFrame(apply);
    if (typeof ResizeObserver === "undefined") {
      return () => cancelAnimationFrame(frameId);
    }
    /* Next frame: writing k inside the callback resizes the observed box and trips the "ResizeObserver loop" error. */
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(apply);
    });
    observer.observe(root);
    /* The fallback sets the flow height by hand, so it also has to see the canvas grow. */
    observer.observe(canvas);
    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
    };
  }, [ref, fitW, cap]);
}

/* The lightbox copy: mounted with the dialog, and free to scale past 1. */
function ZoomedFit({ fitW, pad, children }: { fitW: number; pad: number; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useFitScale(root, fitW, Infinity);
  return (
    <div ref={root} className="jf-fit jf-fit--zoomed" style={fit(fitW)}>
      <div className="jf-fit__scale">
        <div className="jf-fit__canvas" style={{ padding: pad }}>{children}</div>
      </div>
    </div>
  );
}

/*
 * t462u: every case-study visual is laid out once, at its desktop width, and scales uniformly (UI, outlines, leaders and
 * labels together) when the column is narrower. No phone layout. Tapping it opens the same desktop composition in the
 * lightbox, where phones can pinch to zoom.
 * Scale (t499): CSS gives the first paint (figure-zoom.css); after hydration --jf-k is measured; if zoom does not size the
 * canvas to match, a transform does; .jf-fit__scale clips sideways as a last net.
 */
export default function FigureZoom({
  width,
  frame,
  name,
  fluid,
  pad = PAD,
  children,
}: {
  /** The visual's desktop layout width in CSS px. */
  width: number;
  /** Desktop width of the inline canvas; the visual is centered inside it. Defaults to width. */
  frame?: number;
  /** Short accessible name for the trigger and the dialog. */
  name: string;
  /** The visual sizes itself in percentages: it fills any column inline, and only the lightbox lays it out at `width`. */
  fluid?: boolean;
  /** Ground inset in the lightbox; 0 for a visual that already carries its own ground. */
  pad?: number;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [zoom, setZoom] = useState<{ ratio: number; byPointer: boolean } | null>(null);
  useFitScale(root, frame ?? width, 1);

  const open = (e: MouseEvent) => {
    /* The canvas height keeps the visual's own margins (leader room); the visual's width sets the scale. */
    const c = canvas.current?.getBoundingClientRect();
    const v = (frame ? canvas.current?.firstElementChild : canvas.current)?.getBoundingClientRect();
    if (!c || !v || !c.height || !v.width) return;
    const height = (width * c.height) / v.width;
    /* detail is 0 for a click made from the keyboard. */
    setZoom({ ratio: (width + 2 * pad) / (height + 2 * pad), byPointer: e.detail > 0 });
  };

  return (
    <div ref={root} className={fluid ? "jf-fit jf-fit--fluid" : "jf-fit"} style={fit(frame ?? width)}>
      <div className="jf-fit__scale">
        <div ref={canvas} className="jf-fit__canvas">{children}</div>
      </div>
      <button ref={trigger} type="button" className="jf-zoom" aria-haspopup="dialog" aria-label={`Enlarge: ${name}`} onClick={open} />
      {zoom ? (
        <LiveLightbox label={name} aspectRatio={zoom.ratio} onClose={() => setZoom(null)} returnFocusRef={trigger} quietReturn={zoom.byPointer}>
          <div className="jo-cs jv jf-zoomed">
            <ZoomedFit fitW={width + 2 * pad} pad={pad}>{children}</ZoomedFit>
          </div>
        </LiveLightbox>
      ) : null}
    </div>
  );
}
