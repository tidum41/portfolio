"use client";

import { useRef, useState, type CSSProperties } from "react";
import CaseStudyLightbox from "@/components/CaseStudyLightbox";
import { preloadLightboxImage } from "@/lib/lightboxPreload";

/**
 * BruinLease problem figure: three real sublease posts as a matched 3-up,
 * cut from the 1920x922 collage (public/images/ucla-sublease/problem-*.jpg).
 * Each post gets the same mark on the same issue, its move-in dates: a solid
 * box where they are written, a dashed box where a listing has none. Below
 * 600px the three stack and switch to a crop of the text block.
 * Each crop is the same zoom trigger CaseStudyFigure uses and opens the full
 * collage in the shared lightbox, so the originals stay one tap away.
 */

// Crop windows in collage pixels: [x, y]. Sizes are shared by all three.
const WIDE = { w: 612, h: 765 };
const NARROW = { w: 592, h: 200 };
type Box = [x: number, y: number, w: number, h: number]; // collage pixels

const POSTS: { key: string; source: string; what: string; wide: [number, number]; narrow: [number, number]; marks: Box[]; missing?: boolean; alt: string }[] = [
  { key: "fb", source: "Facebook group", what: "\u201cJune 15- September 15th\u201d, mid-paragraph", wide: [19, 60], narrow: [23, 125], marks: [[449, 161, 80, 25], [32, 186, 140, 25]], alt: "Facebook post: Subleasing a double bedroom $1100/ month (or can be made a single $2000/ month, price negotiable) available June 15 to September 15th" },
  { key: "uloop", source: "ULoop", what: "No dates on the listing", wide: [646, 93], narrow: [655, 515], marks: [[782, 583, 150, 24]], missing: true, alt: "ULoop listing: $1,800 / month, 1917 12th street, santa monica, CA, 1 bed, 1 baths, with no dates" },
  { key: "reddit", source: "Reddit", what: "\u201cmid-December (or early Jan) to mid June 2026\u201d", wide: [1288, 18], narrow: [1296, 612], marks: [[1498, 661, 298, 19]], alt: "Reddit post: Looking for a female to take over my private single den available starting mid-December (or early Jan) to mid June 2026" },
];

const pct = (n: number, of: number) => `${((n / of) * 100).toFixed(2)}%`;

// Each mark carries both crops' positions; CSS picks the pair for the width.
function markStyle([x, y, w, h]: Box, wide: [number, number], narrow: [number, number]) {
  return {
    "--x": pct(x - wide[0], WIDE.w), "--y": pct(y - wide[1], WIDE.h), "--w": pct(w, WIDE.w), "--h": pct(h, WIDE.h),
    "--sx": pct(x - narrow[0], NARROW.w), "--sy": pct(y - narrow[1], NARROW.h), "--sw": pct(w, NARROW.w), "--sh": pct(h, NARROW.h),
  } as CSSProperties;
}

const FULL_ALT = "Sublease posts on Facebook, ULoop and Reddit";

export default function ProblemPosts({ caption, fullSrc }: { caption?: string; fullSrc?: string }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const warm = () => { if (fullSrc) preloadLightboxImage(fullSrc); };

  return (
    <figure className="cs-figure">
      <div className="cs-posts">
        {POSTS.map((p) => {
          const picture = (
            <span className="cs-post-shot">
              <picture>
                <source media="(max-width: 600px)" srcSet={`/images/ucla-sublease/problem-${p.key}-sm.jpg`} width={NARROW.w} height={NARROW.h} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/images/ucla-sublease/problem-${p.key}.jpg`} alt={p.alt} width={WIDE.w} height={WIDE.h} loading="lazy" decoding="async" />
              </picture>
              {p.marks.map((m) => (
                <span key={m[1]} aria-hidden="true" className={p.missing ? "cs-post-mark cs-post-mark-missing" : "cs-post-mark"} style={markStyle(m, p.wide, p.narrow)} />
              ))}
            </span>
          );
          return (
            <div key={p.key} className="cs-post">
              {fullSrc ? (
                <button
                  type="button"
                  className="cs-figure-zoom-trigger cs-post-zoom"
                  onPointerEnter={warm}
                  onPointerDown={warm}
                  onFocus={warm}
                  onClick={(e) => { triggerRef.current = e.currentTarget; setOpen(true); }}
                  aria-label={`Enlarge the full collage: ${FULL_ALT}`}
                >
                  {picture}
                </button>
              ) : picture}
              <div className="cs-post-note">
                <p className="cs-post-source">{p.source}</p>
                <p className="cs-post-what">{p.what}</p>
              </div>
            </div>
          );
        })}
      </div>
      {caption ? <figcaption className="cs-figcaption">{caption}</figcaption> : null}
      {fullSrc && (
        <CaseStudyLightbox src={fullSrc} alt={FULL_ALT} open={open} onClose={() => setOpen(false)} returnFocusRef={triggerRef} />
      )}
    </figure>
  );
}
