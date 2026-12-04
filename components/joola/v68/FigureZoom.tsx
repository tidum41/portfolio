"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import CaseStudyLightbox from "@/components/CaseStudyLightbox";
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
  name,
  caption,
  fluid,
  pad = PAD,
  children,
}: {
  /** The visual's desktop layout width in CSS px. */
  width: number;
  /** Short accessible name for the trigger and the dialog. */
  name: string;
  caption?: string;
  /** The visual sizes itself in percentages: it fills any column inline, and only the lightbox lays it out at `width`. */
  fluid?: boolean;
  /** Ground inset in the lightbox; 0 for a visual that already carries its own ground. */
  pad?: number;
  children: ReactNode;
}) {
  const canvas = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState<number | null>(null);

  const open = () => {
    const r = canvas.current?.getBoundingClientRect();
    if (!r || !r.height) return;
    const height = (width * r.height) / r.width;
    setRatio((width + 2 * pad) / (height + 2 * pad));
  };

  return (
    <div className={fluid ? "jf-fit jf-fit--fluid" : "jf-fit"} style={fit(width)}>
      <div className="jf-fit__scale">
        <div ref={canvas} className="jf-fit__canvas">{children}</div>
      </div>
      <button type="button" className="jf-zoom" aria-haspopup="dialog" aria-label={`Enlarge: ${name}`} onClick={open} />
      {ratio !== null ? (
        <CaseStudyLightbox alt={name} caption={caption} open onClose={() => setRatio(null)} aspectRatio={ratio}>
          <div className="jo-cs jv jf-zoomed">
            <div className="jf-fit jf-fit--zoomed" style={fit(width + 2 * pad)}>
              <div className="jf-fit__scale">
                <div className="jf-fit__canvas" style={{ padding: pad }}>{children}</div>
              </div>
            </div>
          </div>
        </CaseStudyLightbox>
      ) : null}
    </div>
  );
}
