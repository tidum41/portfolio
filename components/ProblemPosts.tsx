"use client";

import { useRef, useState } from "react";
import CaseStudyLightbox from "@/components/CaseStudyLightbox";
import { preloadLightboxImage } from "@/lib/lightboxPreload";

/**
 * BruinLease problem figure: three real sublease posts, cropped at native
 * size from the 1920x922 collage (public/images/ucla-sublease/problem-*.png),
 * one per row, each with what its format does to price and dates. Below
 * 600px a narrower crop keeps the post text near its original size.
 * Each crop is the same zoom trigger CaseStudyFigure uses and opens the full
 * collage in the shared lightbox, so the originals stay one tap away.
 */

const POSTS = [
  { key: "fb",     source: "Facebook group", what: "Price and dates inside a paragraph",  w: 600, h: 80, sw: 400, sh: 54, alt: "Facebook post: Subleasing a double bedroom $1100/ month (or can be made a single $2000/ month, price negotiable) available June 15 to September 15th" },
  { key: "uloop",  source: "ULoop",          what: "Price in a field, no dates shown",     w: 600, h: 84, sw: 300, sh: 84, alt: "ULoop listing: $1,800 / month, 1917 12th street, santa monica, CA, 1 bed, 1 baths" },
  { key: "reddit", source: "Reddit",         what: "Dates as mid-December (or early Jan)", w: 560, h: 50, sw: 420, sh: 23, alt: "Reddit post: Looking for a female to take over my private single den available starting mid-December (or early Jan) to mid June 2026" },
];

const FULL_ALT = "Sublease posts on Facebook, ULoop and Reddit";

export default function ProblemPosts({ caption, fullSrc }: { caption: string; fullSrc?: string }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const warm = () => { if (fullSrc) preloadLightboxImage(fullSrc); };

  return (
    <figure className="cs-figure">
      <div className="cs-posts">
        {POSTS.map((p) => {
          const picture = (
            <picture>
              <source media="(max-width: 600px)" srcSet={`/images/ucla-sublease/problem-${p.key}-sm.png`} width={p.sw} height={p.sh} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/images/ucla-sublease/problem-${p.key}.png`} alt={p.alt} width={p.w} height={p.h} loading="lazy" decoding="async" />
            </picture>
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
      <figcaption className="cs-figcaption">{caption}</figcaption>
      {fullSrc && (
        <CaseStudyLightbox src={fullSrc} alt={FULL_ALT} open={open} onClose={() => setOpen(false)} returnFocusRef={triggerRef} />
      )}
    </figure>
  );
}
