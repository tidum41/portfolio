"use client";

import { useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import LiveLightbox from "@/components/joola/v68/LiveLightbox";
import "./figure-zoom.css";

/* Ground inset around the visual in the lightbox, in the visual's own layout px. */
const PAD = 32;

const fit = (w: number) => ({ "--jf-fit-w": `${w}px` }) as CSSProperties;

/*
 * t462u: every case-study visual is laid out once, at its desktop width, and scales uniformly (UI, outlines, leaders and
 * labels together) when the column is narrower. No phone layout. Tapping it opens the same desktop composition in the
 * lightbox, where phones can pinch to zoom. The scale is CSS only (figure-zoom.css), so it is right before hydration.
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
  const canvas = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [zoom, setZoom] = useState<{ ratio: number; byPointer: boolean } | null>(null);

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
    <div className={fluid ? "jf-fit jf-fit--fluid" : "jf-fit"} style={fit(frame ?? width)}>
      <div className="jf-fit__scale">
        <div ref={canvas} className="jf-fit__canvas">{children}</div>
      </div>
      <button ref={trigger} type="button" className="jf-zoom" aria-haspopup="dialog" aria-label={`Enlarge: ${name}`} onClick={open} />
      {zoom ? (
        <LiveLightbox label={name} aspectRatio={zoom.ratio} onClose={() => setZoom(null)} returnFocusRef={trigger} quietReturn={zoom.byPointer}>
          <div className="jo-cs jv jf-zoomed">
            <div className="jf-fit jf-fit--zoomed" style={fit(width + 2 * pad)}>
              <div className="jf-fit__scale">
                <div className="jf-fit__canvas" style={{ padding: pad }}>{children}</div>
              </div>
            </div>
          </div>
        </LiveLightbox>
      ) : null}
    </div>
  );
}
