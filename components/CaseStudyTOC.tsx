"use client";

import { useEffect, useLayoutEffect as _useLayoutEffect, useCallback, useRef, useMemo } from "react";
import { createTocTrail } from "./tocTrail";

// SSR-safe useLayoutEffect, matching the pattern used elsewhere in this codebase.
const useLayoutEffect = typeof window !== "undefined" ? _useLayoutEffect : useEffect;

interface TocItem {
  id: string;
  label: string;
}

interface CachedRow {
  targetX: number;
  targetY: number;
}

interface CachedSections {
  tops: number[];
  halfH: number;
  bottomThreshold: number;
}

const DEFAULT_MARK = 5;
const DEFAULT_GAP = 12;
const CAP_RATIO = 11.8 / 16.5; // Helvetica Neue cap / em, from the type CSS
const SCROLL_IDLE_MS = 180;
const NO_SCROLL_MS = 120;
const CLICK_LOCK_MAX_MS = 1800;

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

let metricsCanvas: HTMLCanvasElement | null = null;

/** Desktop (>=1200) section rail. Back lives in the nav row frame (CaseStudyBack). */
export default function CaseStudyTOC({
  items = [],
}: {
  items?: TocItem[];
}) {
  const scrollRafRef = useRef<number | null>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const squareRef = useRef<HTMLSpanElement>(null);
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const labelRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const trailRef = useRef<ReturnType<typeof createTocTrail> | null>(null);
  const rowCacheRef = useRef<CachedRow[]>([]);
  const sectionCacheRef = useRef<CachedSections>({
    tops: [],
    halfH: 0,
    bottomThreshold: Infinity,
  });
  const reducedRef = useRef<boolean>(false);
  const activeIdxRef = useRef<number>(0);
  const clickLockRef = useRef<boolean>(false);
  const lockCleanupRef = useRef<(() => void) | null>(null);

  const activeSections = useMemo(() => items.filter((s) => s.label.trim()), [items]);

  const hideSquare = useCallback(() => {
    const sq = squareRef.current;
    if (sq) sq.style.opacity = "0";
    trailRef.current?.moveTo(0, 0, false);
  }, []);

  const moveToIndex = useCallback(
    (idx: number, glide: boolean) => {
      const sq = squareRef.current;
      const entry = rowCacheRef.current[idx];
      if (!sq || !entry) {
        hideSquare();
        return;
      }
      sq.style.opacity = "1";
      trailRef.current?.moveTo(entry.targetX, entry.targetY, glide && !reducedRef.current);
    },
    [hideSquare]
  );

  /** Update active row attributes directly on DOM nodes — zero React re-renders. */
  const setActiveIndex = useCallback(
    (nextIdx: number, glide: boolean) => {
      const clamped = Math.max(0, Math.min(nextIdx, activeSections.length - 1));
      const prevIdx = activeIdxRef.current;
      if (prevIdx !== clamped) {
        const prevBtn = btnRefs.current[prevIdx];
        if (prevBtn) {
          prevBtn.removeAttribute("data-active");
          prevBtn.removeAttribute("aria-current");
        }
        const nextBtn = btnRefs.current[clamped];
        if (nextBtn) {
          nextBtn.setAttribute("data-active", "true");
          nextBtn.setAttribute("aria-current", "location");
        }
        activeIdxRef.current = clamped;
      }
      moveToIndex(clamped, glide);
    },
    [activeSections.length, moveToIndex]
  );

  /** Measure and cache TOC row square coordinates once per layout/font/resize. */
  const measureRowCache = useCallback(() => {
    const stack = stackRef.current;
    if (!stack || activeSections.length === 0) {
      rowCacheRef.current = [];
      return false;
    }

    const firstBtn = btnRefs.current[0];
    const firstLbl = labelRefs.current[0];
    // Below 1200 the aside is display:none: nothing to measure.
    if (!firstBtn || !firstLbl || firstLbl.offsetHeight === 0) {
      rowCacheRef.current = [];
      return false;
    }

    const stackCs = getComputedStyle(stack);
    const mark = parseFloat(stackCs.getPropertyValue("--toc-mark")) || DEFAULT_MARK;
    // Read resolved calc() padding-left on the full-width row button.
    const rowPadLeft = parseFloat(getComputedStyle(firstBtn).paddingLeft);
    const gap = Number.isFinite(rowPadLeft) ? rowPadLeft - mark : DEFAULT_GAP;
    const sr = stack.getBoundingClientRect();

    // All TOC labels share one font/size/line-height: read computed style + "H" cap once.
    const firstCs = getComputedStyle(firstLbl);
    const fs = parseFloat(firstCs.fontSize) || 14;
    const lh = parseFloat(firstCs.lineHeight) || fs * 1.5;
    if (!metricsCanvas) metricsCanvas = document.createElement("canvas");
    const ctx = metricsCanvas.getContext("2d");
    let sharedCap = fs * CAP_RATIO;
    let sharedAscent = fs * 0.975;
    let sharedDescent = fs * 0.217;
    if (ctx) {
      ctx.font = `${firstCs.fontWeight} ${firstCs.fontSize} ${firstCs.fontFamily}`;
      const mh = ctx.measureText("H");
      sharedCap = mh.actualBoundingBoxAscent || sharedCap;
      sharedAscent = mh.fontBoundingBoxAscent || sharedAscent;
      sharedDescent = mh.fontBoundingBoxDescent || sharedDescent;
    }

    const nextCache: CachedRow[] = [];
    for (let i = 0; i < activeSections.length; i++) {
      const lbl = labelRefs.current[i];
      if (!lbl || lbl.offsetHeight === 0) {
        rowCacheRef.current = [];
        return false;
      }
      const br = lbl.getBoundingClientRect();
      let left = 0;
      let ascent = sharedAscent;
      let descent = sharedDescent;
      if (ctx) {
        const m = ctx.measureText(lbl.textContent ?? "H");
        left = m.actualBoundingBoxLeft;
        ascent = m.fontBoundingBoxAscent || sharedAscent;
        descent = m.fontBoundingBoxDescent || sharedDescent;
      }

      // Square sits left of the first-line ink with even gap, centred on cap height.
      const inkLeft = br.left - left;
      const targetX = inkLeft - sr.left - mark - gap;
      const capTopInLine = (lh + ascent - descent) / 2 - sharedCap;
      const targetY = br.top - sr.top + capTopInLine + (sharedCap - mark) / 2;

      nextCache.push({ targetX, targetY });
    }

    rowCacheRef.current = nextCache;
    return true;
  }, [activeSections]);

  /** Cache document-relative section top offsets and scroll bounds (no reads during scroll). */
  const measureSectionOffsets = useCallback(() => {
    const sy = window.scrollY;
    const vh = window.innerHeight;
    const tops: number[] = new Array(activeSections.length);
    for (let i = 0; i < activeSections.length; i++) {
      const el = document.getElementById(activeSections[i].id);
      tops[i] = el ? el.getBoundingClientRect().top + sy : Infinity;
    }
    sectionCacheRef.current = {
      tops,
      halfH: vh * 0.5,
      bottomThreshold: document.documentElement.scrollHeight - 80,
    };
  }, [activeSections]);

  /** Compute active section from cached offsets + window.scrollY only (zero layout reads). */
  const updateActiveFromScroll = useCallback(
    (glide: boolean) => {
      if (clickLockRef.current || activeSections.length === 0) return;
      const { tops, halfH, bottomThreshold } = sectionCacheRef.current;
      if (tops.length === 0) return;

      const sy = window.scrollY;
      let nextIdx = 0;
      if (halfH * 2 + sy >= bottomThreshold) {
        nextIdx = tops.length - 1;
      } else {
        const target = sy + halfH;
        for (let i = 0; i < tops.length; i++) {
          if (tops[i] <= target) nextIdx = i;
        }
      }

      if (nextIdx !== activeIdxRef.current) {
        setActiveIndex(nextIdx, glide);
      }
    },
    [activeSections.length, setActiveIndex]
  );

  const clearClickLock = useCallback(() => {
    if (lockCleanupRef.current) {
      lockCleanupRef.current();
      lockCleanupRef.current = null;
    }
    clickLockRef.current = false;
  }, []);

  const refreshAndPlace = useCallback(
    (glide: boolean) => {
      if (!measureRowCache()) {
        hideSquare();
        return;
      }
      moveToIndex(activeIdxRef.current, glide);
    },
    [measureRowCache, hideSquare, moveToIndex]
  );

  const refreshRef = useRef({
    refreshAndPlace,
    measureSectionOffsets,
    updateActiveFromScroll,
  });
  useLayoutEffect(() => {
    refreshRef.current = {
      refreshAndPlace,
      measureSectionOffsets,
      updateActiveFromScroll,
    };
  }, [refreshAndPlace, measureSectionOffsets, updateActiveFromScroll]);

  // Initialize reduced-motion listener and tear down trail on unmount.
  // Below 1200px the TOC aside is display:none — do NOT create the spring
  // engine, read document.fonts.ready (which forces a full synchronous
  // style/layout flush on the newly-mounted case study), or measure DOM boxes
  // until the desktop media query actually matches.
  useLayoutEffect(() => {
    const mqReduced = window.matchMedia(REDUCED_QUERY);
    reducedRef.current = mqReduced.matches;
    const onReducedMq = () => {
      reducedRef.current = mqReduced.matches;
    };
    mqReduced.addEventListener("change", onReducedMq);

    return () => {
      mqReduced.removeEventListener("change", onReducedMq);
      clearClickLock();
      trailRef.current?.destroy();
      trailRef.current = null;
    };
  }, [clearClickLock]);

  // Sync active section, cached geometry, and ResizeObserver for desktop (>=1200).
  useLayoutEffect(() => {
    // Ensure initial DOM state matches activeIdxRef if items changed.
    activeIdxRef.current = 0;
    for (let i = 0; i < activeSections.length; i++) {
      const btn = btnRefs.current[i];
      if (!btn) continue;
      if (i === 0) {
        btn.setAttribute("data-active", "true");
        btn.setAttribute("aria-current", "location");
      } else {
        btn.removeAttribute("data-active");
        btn.removeAttribute("aria-current");
      }
    }

    const mqDesktop = window.matchMedia("(min-width: 1200px)");
    let ro: ResizeObserver | null = null;
    let roRaf: number | null = null;
    let cancelled = false;
    let fontsSubscribed = false;

    const handleScroll = () => {
      if (!mqDesktop.matches || clickLockRef.current || scrollRafRef.current !== null) return;
      scrollRafRef.current = requestAnimationFrame(() => {
        scrollRafRef.current = null;
        updateActiveFromScroll(true);
      });
    };

    const handleResize = () => {
      if (!mqDesktop.matches) {
        rowCacheRef.current = [];
        hideSquare();
        return;
      }
      measureSectionOffsets();
      updateActiveFromScroll(false);
      refreshRef.current.refreshAndPlace(false);
    };

    const syncDesktop = () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      if (ro) {
        ro.disconnect();
        ro = null;
      }
      if (mqDesktop.matches) {
        const head = squareRef.current;
        if (head && !trailRef.current) {
          trailRef.current = createTocTrail(head);
        }
        measureSectionOffsets();
        updateActiveFromScroll(false);
        refreshRef.current.refreshAndPlace(false);
        window.addEventListener("scroll", handleScroll, { passive: true });
        window.addEventListener("resize", handleResize, { passive: true });

        // Re-measure after webfonts settle on desktop (>=1200px) so the square
        // aligns to Helvetica Neue cap height; skipped completely below 1200px
        // where TOC is hidden so mobile commits avoid the forced font layout.
        if (!fontsSubscribed && document.fonts?.ready) {
          fontsSubscribed = true;
          document.fonts.ready.then(() => {
            if (cancelled || !mqDesktop.matches) return;
            refreshRef.current.measureSectionOffsets();
            refreshRef.current.refreshAndPlace(false);
          });
        }

        const contentEl = document.querySelector(".cs-content") ?? document.body;
        if (typeof ResizeObserver !== "undefined" && contentEl) {
          ro = new ResizeObserver(() => {
            if (roRaf !== null) return;
            roRaf = requestAnimationFrame(() => {
              roRaf = null;
              if (!mqDesktop.matches) return;
              measureSectionOffsets();
              updateActiveFromScroll(false);
            });
          });
          ro.observe(contentEl);
        }
      } else {
        clearClickLock();
        rowCacheRef.current = [];
      }
    };

    syncDesktop();
    mqDesktop.addEventListener("change", syncDesktop);

    return () => {
      cancelled = true;
      mqDesktop.removeEventListener("change", syncDesktop);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      if (ro) ro.disconnect();
      if (roRaf !== null) cancelAnimationFrame(roRaf);
      if (scrollRafRef.current !== null) {
        cancelAnimationFrame(scrollRafRef.current);
        scrollRafRef.current = null;
      }
    };
  }, [activeSections, measureSectionOffsets, updateActiveFromScroll, clearClickLock, hideSquare]);

  const scrollTo = (idx: number) => {
    const item = activeSections[idx];
    if (!item) return;

    // Trigger scroll before mutating active DOM attributes so scrollIntoView
    // never forces a synchronous style/layout flush after setActiveIndex().
    const el = document.getElementById(item.id);
    if (el) {
      el.scrollIntoView({
        behavior: reducedRef.current ? "auto" : "smooth",
        block: "start",
      });
    }

    clearClickLock();
    clickLockRef.current = true;
    setActiveIndex(idx, !reducedRef.current);

    let sawScroll = false;
    let idleTimer: number | null = null;
    let noScrollTimer: number | null = null;
    let maxTimer: number | null = null;

    const finish = () => {
      clearClickLock();
    };

    const onLockScroll = () => {
      sawScroll = true;
      if (noScrollTimer !== null) {
        window.clearTimeout(noScrollTimer);
        noScrollTimer = null;
      }
      if (idleTimer !== null) window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(finish, SCROLL_IDLE_MS);
    };

    const onScrollEnd = () => finish();
    const onUserInterrupt = () => clearClickLock();

    window.addEventListener("scrollend", onScrollEnd, { once: true });
    window.addEventListener("scroll", onLockScroll, { passive: true });
    window.addEventListener("wheel", onUserInterrupt, { passive: true, once: true });
    window.addEventListener("touchstart", onUserInterrupt, { passive: true, once: true });

    noScrollTimer = window.setTimeout(() => {
      if (!sawScroll) finish();
    }, NO_SCROLL_MS);
    maxTimer = window.setTimeout(finish, CLICK_LOCK_MAX_MS);

    lockCleanupRef.current = () => {
      window.removeEventListener("scrollend", onScrollEnd);
      window.removeEventListener("scroll", onLockScroll);
      window.removeEventListener("wheel", onUserInterrupt);
      window.removeEventListener("touchstart", onUserInterrupt);
      if (idleTimer !== null) window.clearTimeout(idleTimer);
      if (noScrollTimer !== null) window.clearTimeout(noScrollTimer);
      if (maxTimer !== null) window.clearTimeout(maxTimer);
    };
  };

  if (activeSections.length === 0) return null;

  // Sticky sidebar (the aside owns the stick point)
  return (
    <div className="cs-toc-root">
      <nav className="cs-toc-nav" aria-label="Table of contents">
        <div ref={stackRef} className="cs-toc-stack">
          {activeSections.map(({ id, label }, i) => {
            const isActive = i === 0;
            return (
              <button
                key={id}
                type="button"
                ref={(el) => { btnRefs.current[i] = el; }}
                className="cs-toc-row"
                data-active={isActive ? "true" : undefined}
                aria-current={isActive ? "location" : undefined}
                onClick={() => scrollTo(i)}
              >
                <span
                  ref={(el) => { labelRefs.current[i] = el; }}
                  className="cs-toc-label"
                  data-label={label}
                >
                  {label}
                </span>
              </button>
            );
          })}
          <span ref={squareRef} className="cs-toc-square" aria-hidden="true" />
        </div>
      </nav>
    </div>
  );
}
