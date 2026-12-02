"use client";

import { useState, useEffect, useLayoutEffect as _useLayoutEffect, useCallback, useRef, useMemo } from "react";
import { createTocTrail } from "./tocTrail";

// SSR-safe useLayoutEffect, matching the pattern used elsewhere in this codebase.
const useLayoutEffect = typeof window !== "undefined" ? _useLayoutEffect : useEffect;

interface TocItem {
  id: string;
  label: string;
}

const COLOR_ACTIVE   = "var(--color-text-primary)";
const COLOR_INACTIVE = "var(--color-text-tertiary)";
const SQ = 6;
const GAP = 6; // even air between square right edge and label ink
const TRAIL_POOL = 6;
const CAP_RATIO = 11.8 / 16.5; // Helvetica Neue cap / em, from the type CSS
const PIN_MS = 1800;

const NO_TAP_HIGHLIGHT = {
  WebkitTapHighlightColor: "transparent",
} as const;

// Touch devices fire mouseenter on tap with no matching mouseleave, which
// would otherwise leave links/buttons stuck in their "hovered" color until
// the next tap elsewhere. Guard every hover-driven state set with this.
function canHover() {
  return typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

let metricsCanvas: HTMLCanvasElement | null = null;
function measureInk(btn: HTMLButtonElement) {
  if (!metricsCanvas) metricsCanvas = document.createElement("canvas");
  const ctx = metricsCanvas.getContext("2d");
  if (!ctx) return { left: 0, ascent: 0 };
  const cs = getComputedStyle(btn);
  ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const m = ctx.measureText(btn.textContent ?? "H");
  return {
    left: m.actualBoundingBoxLeft,
    ascent: m.actualBoundingBoxAscent,
  };
}

/** Desktop (>=1200) section rail. Back lives in the nav row frame (CaseStudyBack). */
export default function CaseStudyTOC({
  items = [],
}: {
  items?: TocItem[];
}) {
  const rafRef  = useRef<number | null>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const squareRef = useRef<HTMLSpanElement>(null);
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const posRef = useRef<{ x: number; y: number } | null>(null);
  const trailRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const trailRef = useRef<ReturnType<typeof createTocTrail> | null>(null);
  const lastActiveRef = useRef<string>("");
  const pinnedRef = useRef<string | null>(null);
  // Defaults to the first section rather than "" — a fresh mount (client nav
  // or hard reload) is essentially always scrolled to the top, so this
  // matches what updateActive() would compute anyway. Without it, first
  // paint shows nothing highlighted, which is the other half of the flicker
  // the layout effect below can't reach (it only prevents flicker within the
  // client-side render/hydration pipeline, not the SSR-HTML-to-hydration gap
  // on a hard reload).
  const [activeSection,  setActiveSection]  = useState(() => items.find((s) => s.label.trim())?.label ?? "");
  const [hoveredSection, setHoveredSection] = useState<string | null>(null);

  const activeSections = useMemo(() => items.filter((s) => s.label.trim()), [items]);

  const placeSquare = useCallback((glide: boolean) => {
    const stack = stackRef.current;
    const sq = squareRef.current;
    const idx = activeSections.findIndex((s) => s.label === activeSection);
    const btn = idx >= 0 ? btnRefs.current[idx] : null;
    if (!stack || !sq) return;
    // No button, or the aside is hidden (<1200): nothing to measure.
    if (!btn || btn.offsetHeight === 0) {
      sq.style.opacity = "0";
      posRef.current = null;
      trailRef.current?.moveTo(0, 0, false);
      return;
    }
    sq.style.opacity = "1";

    const sr = stack.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    const cs = getComputedStyle(btn);
    const fs = parseFloat(cs.fontSize) || 14;
    const lh = parseFloat(cs.lineHeight) || fs * 1.5;
    const cap = fs * CAP_RATIO;
    const ink = measureInk(btn);
    // Square sits left of the first-line ink, even GAP of air, cap-centred.
    const inkLeft = br.left + ink.left;
    const nextX = inkLeft - sr.left - SQ - GAP;
    const lead = (lh - fs) / 2;
    const nextY = btn.offsetTop + lead + (cap - SQ) / 2;
    const prev = posRef.current;
    posRef.current = { x: nextX, y: nextY };
    const animate = glide && prev !== null && !reducedMotion();

    if (!trailRef.current) {
      const nodes = trailRefs.current.filter((n): n is HTMLSpanElement => n !== null);
      trailRef.current = createTocTrail(sq, nodes);
    }
    trailRef.current.moveTo(nextX, nextY, animate);
  }, [activeSection, activeSections]);

  const updateActive = useCallback(() => {
    const target = window.innerHeight * 0.5;
    const nearBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 80;

    let current = "";
    if (nearBottom && activeSections.length > 0) {
      current = activeSections[activeSections.length - 1].label;
    } else {
      activeSections.forEach(({ id, label }) => {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= target) current = label;
      });
      if (!current && activeSections.length > 0) {
        current = activeSections[0].label;
      }
    }
    if (pinnedRef.current && current !== pinnedRef.current) return;
    pinnedRef.current = null;
    if (current) {
      setActiveSection((prev) => (prev !== current ? current : prev));
    }
  }, [activeSections]);

  useLayoutEffect(() => {
    const head = squareRef.current;
    const nodes = trailRefs.current.filter((n): n is HTMLSpanElement => n !== null);
    if (head && nodes.length) {
      trailRef.current?.destroy();
      trailRef.current = createTocTrail(head, nodes);
    }
    updateActive();
    return () => {
      trailRef.current?.destroy();
      trailRef.current = null;
    };
  }, [updateActive]);

  // Layout effect (not a regular effect) so the initial `updateActive()` call
  // resolves the correct active section synchronously, before the browser
  // paints — a regular effect runs after paint, so the TOC would render with
  // nothing highlighted for one frame, then visibly snap to the right item
  // once the effect caught up. That was the flicker on page load.
  // Below 1200 the aside is display:none, so this costs only a listener.
  useLayoutEffect(() => {

    // Synchronous initial calculation before paint to avoid first-frame flicker
    updateActive();

    const handleScroll = () => {
      if (rafRef.current !== null) return;
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        updateActive();
      });
    };
    const handleResize = () => {
      handleScroll();
      placeSquare(false);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [updateActive, placeSquare]);

  useLayoutEffect(() => {
    const moved = lastActiveRef.current !== "" && lastActiveRef.current !== activeSection;
    lastActiveRef.current = activeSection;
    placeSquare(moved);
  }, [activeSection, placeSquare]);

  const scrollTo = (id: string, label: string) => {
    pinnedRef.current = label;
    setActiveSection(label);
    window.setTimeout(() => {
      if (pinnedRef.current === label) pinnedRef.current = null;
    }, PIN_MS);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (activeSections.length === 0) return null;

  // Sticky sidebar (the aside owns the stick point)
  return (
    <div className="cs-toc-root">
      <nav className="cs-toc-nav" aria-label="Table of contents">
        <div ref={stackRef} className="cs-toc-stack">
          {activeSections.map(({ id, label }, i) => {
            const isActive  = activeSection === label;
            const isHovered = hoveredSection === label;
            return (
              <button
                key={label}
                ref={(el) => { btnRefs.current[i] = el; }}
                className="cs-toc-label"
                onClick={() => scrollTo(id, label)}
                onMouseEnter={() => { if (canHover()) setHoveredSection(label); }}
                onMouseLeave={() => setHoveredSection(null)}
                style={{
                  ...NO_TAP_HIGHLIGHT,
                  background: "none", border: "none", padding: 0,
                  cursor: "pointer", textAlign: "left",
                  color: (isActive || isHovered) ? COLOR_ACTIVE : COLOR_INACTIVE,
                  fontWeight: isActive ? 500 : 400,
                  transition: "color 0.15s ease, font-weight 0.15s ease",
                  whiteSpace: "normal",
                }}
              >
                {label}
              </button>
            );
          })}
          {Array.from({ length: TRAIL_POOL }, (_, i) => (
            <span key={`trail-${i}`} ref={(el) => { trailRefs.current[i] = el; }} className="cs-toc-trail" aria-hidden />
          ))}
          <span ref={squareRef} className="cs-toc-square" aria-hidden />
        </div>
      </nav>
    </div>
  );
}
