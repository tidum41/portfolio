"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { markInstantBack } from "@/lib/instantNav";

/**
 * The one case-study Back: thin left arrow + "Back", in meta type, at the nav
 * row's page margin. It lives in a fixed frame that copies the nav row's frame
 * (site band, page margin, 16px top pad, 44px row), so at the top of the page
 * it sits exactly in the nav row and it never moves when the row scrolls away:
 * no stick jump. Only Back (and the desktop TOC) stay; the rest of the nav
 * scrolls normally. Once the nav row has left the viewport (IntersectionObserver
 * on the header, no scroll listener) a page-colour feather fades in along the
 * top edge below 1200px, where content runs under Back. Under 480px Back is
 * the arrow alone.
 *
 * Phones (<480, the arrow-only layout): Back and its feather step aside
 * while you scroll down and come back on any scroll up, so the reading column
 * is clear. Intent needs --scroll-intent of travel past the last turn, so
 * small jitters don't flicker; at the top (nav row in view) it always shows,
 * and overscroll past either end (iOS rubber-band) is ignored. One passive
 * scroll listener, one rAF read of scrollY per frame, no layout writes. The
 * CSS only applies the hide under 480px; tablet and desktop are unchanged.
 */
export default function CaseStudyBack() {
  const router = useRouter();
  const [overContent, setOverContent] = useState(false);
  const [scrolledAway, setScrolledAway] = useState(false);

  useEffect(() => {
    const header = document.querySelector(".site-header");
    if (!header) return;
    const io = new IntersectionObserver(([e]) => setOverContent(!e.isIntersecting));
    io.observe(header);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 479px)");
    const root = document.documentElement;
    let raf = 0;
    let hidden = false;
    let turn = window.scrollY; // furthest point in the current direction
    let intent = 0;
    let navRow = 0;
    let measured = false;
    const measure = () => {
      measured = true;
      intent = parseFloat(getComputedStyle(root).getPropertyValue("--scroll-intent")) || 0;
      navRow = document.querySelector(".site-header")?.getBoundingClientRect().height ?? 0;
    };
    const set = (h: boolean) => { if (h !== hidden) { hidden = h; setScrolledAway(h); } };
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      // At the top (including Next.js scroll-to-top on route change), skip
      // getComputedStyle / getBoundingClientRect / scrollHeight layout reads.
      if (y <= 0) { set(false); turn = 0; return; }
      if (!measured) measure();
      if (y <= navRow) { set(false); turn = y; return; }
      // Rubber-band past either end (iOS) reports y outside [0, max]: hold
      // state. 1px of slack absorbs fractional scrollY at the true bottom.
      const max = root.scrollHeight - root.clientHeight;
      if (y > max + 1) return;
      if (hidden) {
        if (y > turn) turn = y;
        else if (turn - y >= intent) { set(false); turn = y; }
      } else {
        if (y < turn) turn = y;
        else if (y - turn >= intent) { set(true); turn = y; }
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    const attach = () => {
      window.removeEventListener("scroll", onScroll);
      if (mq.matches) { measured = false; turn = window.scrollY; window.addEventListener("scroll", onScroll, { passive: true }); }
      else set(false);
    };
    attach();
    mq.addEventListener("change", attach);
    return () => { mq.removeEventListener("change", attach); window.removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, []);

  // Instant, in-place back: push with { scroll: false } so PersistentWorkShell
  // restores the home scroll itself (not router.back()).
  const onClick = useCallback((e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    markInstantBack();
    router.push("/", { scroll: false });
  }, [router]);

  return (
    <div className="cs-back-frame intro-hide" data-over-content={overContent ? "" : undefined}
      data-scrolled-away={scrolledAway ? "" : undefined}>
      <div className="cs-back-band">
        <nav className="site-nav cs-back-row" aria-label="Case study">
          <Link href="/" onClick={onClick} className="nav-link cs-back" aria-label="Back to work" data-ui-sound="cancel">
            <svg
              className="cs-back-icon"
              viewBox="0 0 12 10"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              focusable="false"
            >
              <line x1="1" y1="5" x2="11.25" y2="5" />
              <polyline points="4.5 1.25 0.75 5 4.5 8.75" />
            </svg>
            <span className="cs-back-label">Back</span>
          </Link>
        </nav>
      </div>
    </div>
  );
}
