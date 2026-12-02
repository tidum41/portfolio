"use client";

import Link from "next/link";
import { preload } from "react-dom";
import { useEffect, useState, type CSSProperties } from "react";
import { CASE_STUDY_PAGES } from "@/lib/caseStudyRegistry";
import MuxMediaSlot, { muxPosterUrl, preloadHlsModule } from "@/components/MuxMediaSlot";
import Icon from "./Icon";

const FINE_POINTER = "(hover: hover) and (pointer: fine)";

type Page = (typeof CASE_STUDY_PAGES)[number];

function PagerLink({ page, dir }: { page: Page; dir: "back" | "next" }) {
  const [canHover, setCanHover] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [armed, setArmed] = useState(false);
  const poster = muxPosterUrl(page.muxPlaybackId, 480);

  preload(poster, { as: "image" });

  useEffect(() => {
    const mq = window.matchMedia(FINE_POINTER);
    const sync = () => setCanHover(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (canHover) preloadHlsModule();
  }, [canHover]);

  return (
    <Link
      href={page.href}
      className={`cs-pager-link cs-pager-link--${dir}`}
      style={{ "--cs-pager-preview-ar": page.aspect } as CSSProperties}
      onMouseEnter={
        canHover
          ? () => {
              setHovered(true);
              if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                setArmed(true);
              }
            }
          : undefined
      }
      onMouseLeave={canHover ? () => setHovered(false) : undefined}
    >
      {dir === "back" ? <Icon name="chevron-left" className="cs-pager-chevron" /> : null}
      <span className="cs-pager-kicker">{dir === "back" ? "Back:" : "Next:"}</span>
      <span>{page.crumb}</span>
      {dir === "next" ? <Icon name="chevron-right" className="cs-pager-chevron" /> : null}
      <span className="cs-pager-preview" aria-hidden>
        {/* Poster is always in the tree so the hover frame is cached before first open. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="cs-pager-preview-poster" src={poster} alt="" decoding="async" />
        {armed ? (
          <MuxMediaSlot
            playbackId={page.muxPlaybackId}
            fill
            playing={hovered}
            objectFit="contain"
          />
        ) : null}
      </span>
    </Link>
  );
}

/**
 * End of a case study: Back + Next to neighbors in home-grid order, wrapping
 * last → first. Chevrons stay put; fine-pointer hover shows a sharp preview
 * of the destination's home-grid card film.
 */
export default function CaseStudyPager({ href }: { href: string }) {
  const i = CASE_STUDY_PAGES.findIndex((p) => p.href === href);
  const n = CASE_STUDY_PAGES.length;
  if (i < 0 || n < 2) return null;
  const prev = CASE_STUDY_PAGES[(i - 1 + n) % n];
  const next = CASE_STUDY_PAGES[(i + 1) % n];
  return (
    <nav className="cs-pager" aria-label="Case study">
      <PagerLink page={prev} dir="back" />
      <PagerLink page={next} dir="next" />
    </nav>
  );
}
