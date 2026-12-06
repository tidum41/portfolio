"use client";

import { useState, useEffect, useLayoutEffect as _useLayoutEffect, useCallback, useRef, useMemo } from "react";
import { createTocTrail } from "./tocTrail";

// SSR-safe useLayoutEffect, matching the pattern used elsewhere in this codebase.
const useLayoutEffect = typeof window !== "undefined" ? _useLayoutEffect : useEffect;

interface TocItem {
  id: string;
  label: string;
}

interface CachedRow {
  midY: number;
  relMidY: number;
  targetX: number;
  targetY: number;
}

const DEFAULT_MARK = 5;
const DEFAULT_GAP  = 12;
const TRAIL_POOL   = 6;
const CAP_RATIO    = 11.8 / 16.5; // Helvetica Neue cap / em, from the type CSS
const PIN_MS       = 1800;

// Touch devices fire pointer/mouse events on tap with no matching leave, which
// would otherwise leave links/buttons stuck in their "hovered" color until
// the next tap elsewhere. Guard every hover-driven update with this media query.
const HOVER_QUERY = "(hover: hover) and (pointer: fine)";
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

let metricsCanvas: HTMLCanvasElement | null = null;
function measureInk(btn: HTMLButtonElement, fs: number, cs: CSSStyleDeclaration) {
  if (!metricsCanvas) metricsCanvas = document.createElement("canvas");
  const ctx = metricsCanvas.getContext("2d");
  if (!ctx) {
    return { left: 0, ascent: fs * 0.975, descent: fs * 0.217, cap: fs * CAP_RATIO };
  }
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
  const rafRef          = useRef<number | null>(null);
  const stackRef        = useRef<HTMLDivElement>(null);
  const squareRef       = useRef<HTMLSpanElement>(null);
  const btnRefs         = useRef<Array<HTMLButtonElement | null>>([]);
  const posRef          = useRef<{ x: number; y: number } | null>(null);
  const trailRefs       = useRef<Array<HTMLSpanElement | null>>([]);
  const trailRef        = useRef<ReturnType<typeof createTocTrail> | null>(null);
  const cacheRef        = useRef<CachedRow[]>([]);
  const stackTopRef     = useRef<number>(0);
  const hoveredIdxRef   = useRef<number | null>(null);
  const canHoverRef     = useRef<boolean>(false);
  const reducedRef      = useRef<boolean>(false);
  const activeIdxRef    = useRef<number>(0);
  const lastActiveRef   = useRef<number>(-1);
  const pinnedRef       = useRef<string | null>(null);
  const pinTimerRef     = useRef<number | null>(null);

  // Defaults to the first section rather than "" — a fresh mount (client nav
  // or hard reload) is essentially always scrolled to the top, so this
  // matches what updateActive() would compute anyway. Without it, first
  // paint shows nothing highlighted, which is the other half of the flicker
  // the layout effect below can't reach.
  const [activeSection, setActiveSection] = useState(() => items.find((s) => s.label.trim())?.label ?? "");

  const activeSections = useMemo(() => items.filter((s) => s.label.trim()), [items]);
  const activeIdx = useMemo(() => {
    const idx = activeSections.findIndex((s) => s.label === activeSection);
    return idx >= 0 ? idx : 0;
  }, [activeSections, activeSection]);
  activeIdxRef.current = activeIdx;

  const ensureTrail = useCallback(() => {
    if (!trailRef.current && squareRef.current) {
      const nodes = trailRefs.current.filter((n): n is HTMLSpanElement => n !== null);
      trailRef.current = createTocTrail(squareRef.current, nodes);
    }
    return trailRef.current;
  }, []);

  const hideSquare = useCallback(() => {
    const sq = squareRef.current;
    if (sq) sq.style.opacity = "0";
    posRef.current = null;
    trailRef.current?.moveTo(0, 0, false);
  }, []);

  /** Measure and cache all label rects + square targets once per layout/active change. */
  const measureCache = useCallback(() => {
    const stack = stackRef.current;
    if (!stack || activeSections.length === 0) {
      cacheRef.current = [];
      return false;
    }

    const firstBtn = btnRefs.current[0];
    // Below 1200 the aside is display:none: nothing to measure.
    if (!firstBtn || firstBtn.offsetHeight === 0) {
      cacheRef.current = [];
      return false;
    }

    const stackCs = getComputedStyle(stack);
    const mark = parseFloat(stackCs.getPropertyValue("--toc-mark")) || DEFAULT_MARK;
    // Read resolved calc() padding-left rather than raw custom property string.
    const padLeft = parseFloat(stackCs.paddingLeft);
    const gap = Number.isFinite(padLeft) ? padLeft - mark : DEFAULT_GAP;
    const sr = stack.getBoundingClientRect();
    stackTopRef.current = sr.top;

    const nextCache: CachedRow[] = [];
    for (let i = 0; i < activeSections.length; i++) {
      const btn = btnRefs.current[i];
      if (!btn || btn.offsetHeight === 0) {
        cacheRef.current = [];
        return false;
      }
      const br = btn.getBoundingClientRect();
      const cs = getComputedStyle(btn);
      const fs = parseFloat(cs.fontSize) || 14;
      const lh = parseFloat(cs.lineHeight) || fs * 1.5;
      const ink = measureInk(btn, fs, cs);

      // Square sits left of the first-line ink with even gap, centred on cap height.
      const inkLeft = br.left - ink.left;
      const targetX = inkLeft - sr.left - mark - gap;
      const capTopInLine = (lh + ink.ascent - ink.descent) / 2 - ink.cap;
      const targetY = (br.top - sr.top) + capTopInLine + (ink.cap - mark) / 2;
      const midY = br.top + br.height / 2;

      nextCache.push({
        midY,
        relMidY: midY - sr.top,
        targetX,
        targetY,
      });
    }

    cacheRef.current = nextCache;
    return true;
  }, [activeSections]);

  /** Shift cached viewport midY values on scroll using a single stack rect read. */
  const refreshViewportRects = useCallback(() => {
    const stack = stackRef.current;
    const rows = cacheRef.current;
    if (!stack || rows.length === 0) return;
    const srTop = stack.getBoundingClientRect().top;
    if (srTop === stackTopRef.current) return;
    stackTopRef.current = srTop;
    for (let i = 0; i < rows.length; i++) {
      rows[i].midY = srTop + rows[i].relMidY;
    }
  }, []);

  const moveToIndex = useCallback((idx: number, glide: boolean) => {
    const sq = squareRef.current;
    const entry = cacheRef.current[idx];
    if (!sq || !entry) {
      hideSquare();
      return;
    }
    sq.style.opacity = "1";
    const prev = posRef.current;
    posRef.current = { x: entry.targetX, y: entry.targetY };
    const animate = glide && prev !== null && !reducedRef.current;
    ensureTrail()?.moveTo(entry.targetX, entry.targetY, animate);
  }, [ensureTrail, hideSquare]);

  const clearHovered = useCallback(() => {
    const prevIdx = hoveredIdxRef.current;
    if (prevIdx !== null) {
      btnRefs.current[prevIdx]?.classList.remove("is-hovered");
      hoveredIdxRef.current = null;
    }
  }, []);

  const measureAndPlace = useCallback((glide: boolean) => {
    if (!measureCache()) {
      hideSquare();
      return;
    }
    const targetIdx = hoveredIdxRef.current ?? activeIdxRef.current;
    moveToIndex(targetIdx, glide);
  }, [measureCache, hideSquare, moveToIndex]);

  const measureAndPlaceRef = useRef(measureAndPlace);
  useLayoutEffect(() => {
    measureAndPlaceRef.current = measureAndPlace;
  }, [measureAndPlace]);

  const updateActive = useCallback(() => {
    const target = window.innerHeight * 0.5;
    const nearBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 80;

    let current = "";
    if (nearBottom && activeSections.length > 0) {
      current = activeSections[activeSections.length - 1].label;
    } else {
      for (let i = 0; i < activeSections.length; i++) {
        const { id, label } = activeSections[i];
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= target) current = label;
      }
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

  // Initialize trail engine, font-ready measurement, and stack pointer listeners once.
  useLayoutEffect(() => {
    const head = squareRef.current;
    const nodes = trailRefs.current.filter((n): n is HTMLSpanElement => n !== null);
    if (head && nodes.length) {
      trailRef.current?.destroy();
      trailRef.current = createTocTrail(head, nodes);
    }

    const mqHover = window.matchMedia(HOVER_QUERY);
    const mqReduced = window.matchMedia(REDUCED_QUERY);
    canHoverRef.current = mqHover.matches;
    reducedRef.current = mqReduced.matches;
    const onHoverMq = () => {
      canHoverRef.current = mqHover.matches;
      if (!mqHover.matches) clearHovered();
    };
    const onReducedMq = () => {
      reducedRef.current = mqReduced.matches;
    };
    mqHover.addEventListener("change", onHoverMq);
    mqReduced.addEventListener("change", onReducedMq);

    const stack = stackRef.current;
    const onPointerMove = (e: PointerEvent) => {
      if (!canHoverRef.current || e.pointerType === "touch") return;
      const rows = cacheRef.current;
      if (rows.length === 0) return;

      let bestIdx = -1;
      let bestDist = Infinity;
      for (let i = 0; i < rows.length; i++) {
        const dist = Math.abs(e.clientY - rows[i].midY);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      if (bestIdx < 0 || bestIdx === hoveredIdxRef.current) return;

      if (hoveredIdxRef.current !== null) {
        btnRefs.current[hoveredIdxRef.current]?.classList.remove("is-hovered");
      }
      hoveredIdxRef.current = bestIdx;
      btnRefs.current[bestIdx]?.classList.add("is-hovered");
      moveToIndex(bestIdx, true);
    };

    const onPointerLeave = () => {
      if (hoveredIdxRef.current === null) return;
      btnRefs.current[hoveredIdxRef.current]?.classList.remove("is-hovered");
      hoveredIdxRef.current = null;
      moveToIndex(activeIdxRef.current, true);
    };

    if (stack) {
      stack.addEventListener("pointermove", onPointerMove, { passive: true });
      stack.addEventListener("pointerleave", onPointerLeave, { passive: true });
    }

    let cancelled = false;
    document.fonts?.ready?.then(() => {
      if (!cancelled) measureAndPlaceRef.current(false);
    });

    return () => {
      cancelled = true;
      mqHover.removeEventListener("change", onHoverMq);
      mqReduced.removeEventListener("change", onReducedMq);
      if (stack) {
        stack.removeEventListener("pointermove", onPointerMove);
        stack.removeEventListener("pointerleave", onPointerLeave);
      }
      trailRef.current?.destroy();
      trailRef.current = null;
      if (pinTimerRef.current !== null) {
        window.clearTimeout(pinTimerRef.current);
        pinTimerRef.current = null;
      }
    };
  }, [moveToIndex, clearHovered]);

  // Layout effect so the initial `updateActive()` call resolves synchronously
  // before first paint. Below 1200 the aside is display:none, so scroll/resize
  // work is gated.
  useLayoutEffect(() => {
    const mqDesktop = window.matchMedia("(min-width: 1200px)");

    const handleScroll = () => {
      if (!mqDesktop.matches || rafRef.current !== null) return;
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        updateActive();
        refreshViewportRects();
      });
    };
    const handleResize = () => {
      if (!mqDesktop.matches) {
        measureAndPlaceRef.current(false);
        return;
      }
      handleScroll();
      measureAndPlaceRef.current(false);
    };

    const syncListeners = () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      if (mqDesktop.matches) {
        updateActive();
        window.addEventListener("scroll", handleScroll, { passive: true });
        window.addEventListener("resize", handleResize, { passive: true });
      } else {
        clearHovered();
      }
      measureAndPlaceRef.current(false);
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
  }, [updateActive, refreshViewportRects, clearHovered]);

  // Re-measure and move square when active section or section list changes (never runs on hover).
  useLayoutEffect(() => {
    const moved = lastActiveRef.current !== -1 && lastActiveRef.current !== activeIdx;
    lastActiveRef.current = activeIdx;
    measureAndPlace(moved && hoveredIdxRef.current === null);
  }, [activeIdx, activeSections, measureAndPlace]);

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
        <div ref={stackRef} className="cs-toc-stack">
          {activeSections.map(({ id, label }, i) => {
            const isActive = activeSection === label;
            return (
              <button
                key={label}
                ref={(el) => { btnRefs.current[i] = el; }}
                className="cs-toc-label"
                data-label={label}
                data-active={isActive ? "true" : undefined}
                onClick={() => scrollTo(id, label)}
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
