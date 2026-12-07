"use client";

import { useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import CaseStudyLightbox from "@/components/CaseStudyLightbox";
import { preloadLightboxImage } from "@/lib/lightboxPreload";

/**
 * v30 frame: one real prototype capture on the #EFEEEA plate.
 * Every size is in 1x CSS px at a 910px column; the plate keeps its aspect and
 * scales as one unit, so all frames share one UI scale per breakpoint.
 */
export type Still = {
  readonly src: string;
  /** Asset size in 2x px (the crop rect). */
  readonly w: number;
  readonly h: number;
  readonly alt: string;
  /** Phone capture, shown below 768px. w and h in 2x layout px; the file may be denser. */
  readonly m?: { readonly src: string; readonly w: number; readonly h: number };
};

export type PlateMode = "page" | "dialog" | "bleed-top" | "bleed-bottom";

export type Note = {
  readonly text: string;
  /** Outline rect on the exact spot, plate px at 1440: [x, y, w, h]. */
  readonly spot: readonly [number, number, number, number];
};

export const PLATE_W = 910;
const PAD = 40;

export function placement(still: Still, plateH: number, mode: PlateMode) {
  const w = still.w / 2;
  const h = still.h / 2;
  const left = (PLATE_W - w) / 2;
  const top = mode === "bleed-top" ? 0 : mode === "bleed-bottom" ? plateH - h : (plateH - h) / 2;
  return { left, top, w, h };
}

const pct = (n: number, of: number) => `${(n / of) * 100}%`;

export function Plate({
  still,
  plateH,
  mode,
  note,
  eager = false,
  hint = true,
}: {
  still: Still;
  plateH: number;
  mode: PlateMode;
  note?: Note;
  eager?: boolean;
  hint?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const { left, top, w } = placement(still, plateH, mode);
  const style: CSSProperties = {
    left: pct(left, PLATE_W),
    top: pct(top, plateH),
    width: pct(w, PLATE_W),
  };
  return (
    <div className="jv-figure">
      {note ? <p className="jv-note jv-note--above">{note.text}</p> : null}
      <div className={`jv-plate${still.m ? " jv-plate--phone" : ""}`} style={{ aspectRatio: `${PLATE_W} / ${plateH}`, ...(still.m ? { "--jv-m-w": `${still.m.w / 2}px` } : {}) } as CSSProperties}>
        <button
          ref={trigger}
          type="button"
          className={`jv-shot jv-shot--${mode}`}
          style={style}
          onPointerEnter={() => preloadLightboxImage(still.src)}
          onPointerDown={() => preloadLightboxImage(still.src)}
          onFocus={() => preloadLightboxImage(still.src)}
          onClick={() => setOpen(true)}
          aria-label={`Enlarge: ${still.alt}`}
        >
          <picture>
            {still.m ? <source media="(max-width: 767px)" srcSet={still.m.src} width={still.m.w / 2} height={still.m.h / 2} /> : null}
            <Image
              src={still.src}
              alt={still.alt}
              width={still.w}
              height={still.h}
              unoptimized
              loading={eager ? "eager" : "lazy"}
              fetchPriority={eager ? "high" : "auto"}
            />
          </picture>
        </button>
        {note ? (
          <>
            <span
              aria-hidden
              className="jv-spot"
              style={{
                left: pct(note.spot[0], PLATE_W),
                top: pct(note.spot[1], plateH),
                width: pct(note.spot[2], PLATE_W),
                height: pct(note.spot[3], plateH),
              }}
            />
            <p
              aria-hidden
              className="jv-note jv-note--side"
              style={{ top: pct(note.spot[1] + note.spot[3] / 2, plateH) }}
            >
              {note.text}
            </p>
          </>
        ) : null}
      </div>
      {note ? <p className="jv-note jv-note--below">{note.text}</p> : null}
      {hint ? <p className="jp-zoom-hint">Tap to see the full screen</p> : null}
      <CaseStudyLightbox
        src={still.src}
        alt={still.alt}
        open={open}
        onClose={() => setOpen(false)}
        returnFocusRef={trigger}
      />
    </div>
  );
}

export { PAD };
