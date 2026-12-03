"use client";

import { useState, useEffect, useLayoutEffect as _useLayoutEffect, useCallback, useRef, useMemo, type MouseEvent } from "react";
import { createTocTrail } from "./tocTrail";

// SSR-safe useLayoutEffect, matching the pattern used elsewhere in this codebase.
const useLayoutEffect = typeof window !== "undefined" ? _useLayoutEffect : useEffect;

interface TocItem {
  id: string;
  label: string;
}

const COLOR_ACTIVE   = "var(--color-text-primary)";
const COLOR_INACTIVE = "var(--color-text-tertiary)";
const DEFAULT_MARK   = 5;
const DEFAULT_GAP    = 8;
const TRAIL_POOL     = 6;
const CAP_RATIO      = 11.8 / 16.5; // Helvetica Neue cap / em, from the type CSS
const PIN_MS         = 1800;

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
function measureInk(btn: HTMLButtonElement, fs: number) {
  if (!metricsCanvas) metricsCanvas = document.createElement("canvas");
  const ctx = metricsCanvas.getContext("2d");
  if (!ctx) {
    return { left: 0, ascent: fs * 0.975, descent: fs * 0.217, cap: fs * CAP_RATIO };
  }
  const cs = getComputedStyle(btn);
  ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const m = ctx.measureText(btn.textContent ?? "H");
  const mh = ctx.measureText("H");
  return {
    // actualBoundingBoxLeft is distance leftward from origin, so inkStart = x - left
    left: m.actualBoundingBoxLeft,
    ascent: m.fontBoundingBoxAscent || fs * 0.975,
    descent: m.fontBoundingBoxDescent || fs * 0.217,
    cap: mh.actualBoundingBoxAscent || fs * CAP_RATIO,
  };
}

/** Desktop (>=1200) section rail. Back lives in the nav row frame (CaseStudyBack). */
export default function CaseStudyTOC({
  items = [],
}: {
  items?: TocItem[];
}) {
  const rafRef        = useRef<number | null>(null);
  const stackRef      = useRef<HTMLDivElement>(null);
  const squareRef     = useRef<HTMLSpanElement>(null);
  const btnRefs       = useRef<Array<HTMLButtonElement | null>>([]);
  const posRef        = useRef<{ x: number; y: number } | null>(null);
  const trailRefs     = useRef<Array<HTMLSpanElement | null>>([]);
  const trailRef      = useRef<ReturnType<typeof createTocTrail> | null>(null);
  const lastTargetRef = useRef<string>("");
  const pinnedRef     = useRef<string | null>(null);
  const pinTimerRef   = useRef<number | null>(null);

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
  const targetSection = hoveredSection ?? activeSection;

  const placeSquare = useCallback((glide: boolean) => {
    const stack = stackRef.current;
    const sq = squareRef.current;
    const idx = activeSections.findIndex((s) => s.label === targetSection);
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

    const stackCs = getComputedStyle(stack);
    const mark = parseFloat(stackCs.getPropertyValue("--toc-mark")) || DEFAULT_MARK;
    const gap = parseFloat(stackCs.getPropertyValue("--toc-gap")) || DEFAULT_GAP;

    const sr = stack.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    const cs = getComputedStyle(btn);
    const fs = parseFloat(cs.fontSize) || 14;
    const lh = parseFloat(cs.lineHeight) || fs * 1.5;
    const ink = measureInk(btn, fs);

    // Square sits left of the first-line ink with even gap, centred on cap height.
    const inkLeft = br.left - ink.left;
    const nextX = inkLeft - sr.left - mark - gap;
    const capTopInLine = (lh + ink.ascent - ink.descent) / 2 - ink.cap;
    const nextY = (br.top - sr.top) + capTopInLine + (ink.cap - mark) / 2;

    const prev = posRef.current;
    posRef.current = { x: nextX, y: nextY };
    const animate = glide && prev !== null && !reducedMotion();

    if (!trailRef.current) {
      const nodes = trailRefs.current.filter((n): n is HTMLSpanElement => n !== null);
      trailRef.current = createTocTrail(sq, nodes);
    }
    trailRef.current.moveTo(nextX, nextY, animate);
  }, [targetSection, activeSections]);

  const placeSquareRef = useRef(placeSquare);
  useLayoutEffect(() => {
    placeSquareRef.current = placeSquare;
  }, [placeSquare]);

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

    let cancelled = false;
    document.fonts?.ready?.then(() => {
      if (!cancelled) placeSquareRef.current(false);
    });

    return () => {
      cancelled = true;
      trailRef.current?.destroy();
      trailRef.current = null;
      if (pinTimerRef.current !== null) {
        window.clearTimeout(pinTimerRef.current);
        pinTimerRef.current = null;
      }
    };
  }, []);

  // Layout effect (not a regular effect) so the initial `updateActive()` call
  // resolves the correct active section synchronously, before the browser
  // paints — a regular effect runs after paint, so the TOC would render with
  // nothing highlighted for one frame, then visibly snap to the right item
  // once the effect caught up. That was the flicker on page load.
  // Below 1200 the aside is display:none, so scroll/resize work is gated.
  useLayoutEffect(() => {
    const mqDesktop = window.matchMedia("(min-width: 1200px)");

    const handleScroll = () => {
      if (!mqDesktop.matches || rafRef.current !== null) return;
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        updateActive();
      });
    };
    const handleResize = () => {
      if (!mqDesktop.matches) {
        placeSquareRef.current(false);
        return;
      }
      handleScroll();
      placeSquareRef.current(false);
    };

    const syncListeners = () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      if (mqDesktop.matches) {
        updateActive();
        window.addEventListener("scroll", handleScroll, { passive: true });
        window.addEventListener("resize", handleResize, { passive: true });
      } else {
        setHoveredSection(null);
      }
      placeSquareRef.current(false);
    };

    syncListeners();
    mqDesktop.addEventListener("change", syncListeners);

    return () => {
      mqDesktop.removeEventListener("change", syncListeners);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [updateActive]);

  useLayoutEffect(() => {
    const moved = lastTargetRef.current !== "" && lastTargetRef.current !== targetSection;
    lastTargetRef.current = targetSection;
    placeSquare(moved);
  }, [targetSection, placeSquare]);

  const handleStackMouseMove = useCallback((e: MouseEvent<HTMLDivElement>) => {
    if (!canHover() || activeSections.length === 0) return;
    let bestLabel: string | null = null;
    let bestDist = Infinity;
    for (let i = 0; i < activeSections.length; i++) {
      const btn = btnRefs.current[i];
      if (!btn || btn.offsetHeight === 0) continue;
      const r = btn.getBoundingClientRect();
      const dist = Math.abs(e.clientY - (r.top + r.height / 2));
      if (dist < bestDist) {
        bestDist = dist;
        bestLabel = activeSections[i].label;
      }
    }
    if (bestLabel) {
      setHoveredSection((prev) => (prev !== bestLabel ? bestLabel : prev));
    }
  }, [activeSections]);

  const scrollTo = (id: string, label: string) => {
    pinnedRef.current = label;
    if (pinTimerRef.current !== null) window.clearTimeout(pinTimerRef.current);
    pinTimerRef.current = window.setTimeout(() => {
      pinTimerRef.current = null;
      if (pinnedRef.current === label) pinnedRef.current = null;
    }, PIN_MS);
    setActiveSection(label);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (activeSections.length === 0) return null;

  // Sticky sidebar (the aside owns the stick point)
  return (
    <div className="cs-toc-root">
      <nav className="cs-toc-nav" aria-label="Table of contents">
        <div
          ref={stackRef}
          className="cs-toc-stack"
          onMouseMove={handleStackMouseMove}
          onMouseLeave={() => setHoveredSection(null)}
        >
          {activeSections.map(({ id, label }, i) => {
            const isActive  = activeSection === label;
            const isHovered = hoveredSection === label;
            return (
              <button
                key={label}
                ref={(el) => { btnRefs.current[i] = el; }}
                className="cs-toc-label"
                data-label={label}
                onClick={() => scrollTo(id, label)}
                onMouseEnter={() => { if (canHover()) setHoveredSection(label); }}
                style={{
                  ...NO_TAP_HIGHLIGHT,
                  background: "none", border: "none", padding: 0,
                  cursor: "pointer", textAlign: "left",
                  color: (isActive || isHovered) ? COLOR_ACTIVE : COLOR_INACTIVE,
                  fontWeight: isActive ? 500 : 400,
                  transition: "color var(--ds-chrome-t, 0.25s) ease",
                  whiteSpace: "normal",
                }}
              >
                {label}
              </button>
            );
          })}
          {Array.from({ length: TRAIL_POOL }, (_, i) => (
            <span key={`trail-${i}`} ref={(el) => { trailRefs.current[i] = el; }} className="cs-toc-trail" aria-hidden="true" />
          ))}
          <span ref={squareRef} className="cs-toc-square" aria-hidden="true" />
        </div>
      </nav>
    </div>
  );
}
