"use client";

import { useState, useEffect, useLayoutEffect as _useLayoutEffect, useCallback, useRef, useMemo } from "react";
import { useProtoParam } from "@/lib/protoPreview";

// SSR-safe useLayoutEffect, matching the pattern used elsewhere in this codebase.
const useLayoutEffect = typeof window !== "undefined" ? _useLayoutEffect : useEffect;

interface TocItem {
  id: string;
  label: string;
}

const COLOR_ACTIVE   = "var(--color-text-primary)";
const COLOR_INACTIVE = "var(--color-text-tertiary)";
const SQ = 6;
const TOC_MS = 260;
const TOC_EASE = "cubic-bezier(0.23, 1, 0.32, 1)";

const NO_TAP_HIGHLIGHT = {
  WebkitTapHighlightColor: "transparent",
} as const;

function canHover() {
  return typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function tocVariant(raw: string | null): "default" | "a" | "b" | "c" {
  return raw === "a" || raw === "b" || raw === "c" ? raw : "default";
}

function readingProgress(id: string, nextId?: string) {
  const el = document.getElementById(id);
  if (!el) return 0;
  const start = el.getBoundingClientRect().top + window.scrollY;
  const next = nextId ? document.getElementById(nextId) : null;
  const end = next
    ? next.getBoundingClientRect().top + window.scrollY
    : Math.max(start + el.offsetHeight, document.documentElement.scrollHeight - window.innerHeight);
  const line = window.scrollY + window.innerHeight * 0.5;
  if (end <= start) return 1;
  return Math.min(1, Math.max(0, (line - start) / (end - start)));
}

type Pos = { x: number; y: number };

/** Desktop (>=1200) section rail. Back lives in the nav row frame (CaseStudyBack). */
export default function CaseStudyTOC({
  items = [],
}: {
  items?: TocItem[];
}) {
  const variant = tocVariant(useProtoParam("toc"));
  const rafRef  = useRef<number | null>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const squareRef = useRef<HTMLSpanElement>(null);
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const posRef = useRef<Pos | null>(null);
  const lastActiveRef = useRef<string>("");
  const pinnedRef = useRef<string | null>(null);
  const trailGenRef = useRef(0);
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

  const writeFill = useCallback((label: string) => {
    if (variant !== "c") return;
    const idx = activeSections.findIndex((s) => s.label === label);
    if (idx < 0) return;
    const p = readingProgress(activeSections[idx].id, activeSections[idx + 1]?.id);
    squareRef.current?.style.setProperty("--toc-fill", String(p));
  }, [activeSections, variant]);

  const placeSquare = useCallback((glide: boolean) => {
    const stack = stackRef.current;
    const sq = squareRef.current;
    const idx = activeSections.findIndex((s) => s.label === activeSection);
    const btn = idx >= 0 ? btnRefs.current[idx] : null;
    if (!stack || !sq) return;
    if (!btn) {
      sq.style.opacity = "0";
      return;
    }
    sq.style.opacity = "1";
    const br = btn.getBoundingClientRect();
    const sr = stack.getBoundingClientRect();
    const next: Pos = {
      x: br.right - sr.left + 6,
      y: br.top - sr.top + (br.height - SQ) / 2,
    };
    const prev = posRef.current;
    posRef.current = next;
    sq.getAnimations().forEach((a) => a.cancel());
    trailGenRef.current += 1;
    sq.style.transform = `translate(${next.x}px, ${next.y}px)`;
    writeFill(activeSection);

    const canGlide = glide && prev && (variant === "a" || variant === "b") && !reducedMotion();
    if (!canGlide || !prev) return;

    const anim = sq.animate(
      [
        { transform: `translate(${prev.x}px, ${prev.y}px) scale(1, 1)` },
        { transform: `translate(${(prev.x + next.x) / 2}px, ${(prev.y + next.y) / 2}px) scale(0.85, 1.55)`, offset: 0.45 },
        { transform: `translate(${next.x}px, ${next.y}px) scale(1, 1)` },
      ],
      { duration: TOC_MS, easing: TOC_EASE }
    );

    if (variant !== "b") return;

    stack.querySelectorAll(".cs-toc-trail").forEach((node) => node.remove());
    const dist = Math.hypot(next.x - prev.x, next.y - prev.y);
    if (dist < 8) return;

    const wanted = dist > 72 ? 3 : 2;
    const gap = dist / (wanted + 0.35);
    const gen = trailGenRef.current;
    let travelled = 0;
    let lastX = prev.x;
    let lastY = prev.y;
    let left = wanted;

    const stampAt = (x: number, y: number) => {
      const trail = document.createElement("span");
      trail.className = "cs-toc-trail";
      trail.setAttribute("aria-hidden", "true");
      trail.style.transform = `translate(${x}px, ${y}px)`;
      stack.appendChild(trail);
      trail
        .animate(
          [{ opacity: 0.45 }, { opacity: 0 }],
          { duration: 280, easing: TOC_EASE, fill: "forwards" }
        )
        .finished.then(() => trail.remove())
        .catch(() => trail.remove());
    };

    const tick = () => {
      if (gen !== trailGenRef.current || left <= 0 || !sq.isConnected) return;
      const m = new DOMMatrix(getComputedStyle(sq).transform);
      travelled += Math.hypot(m.e - lastX, m.f - lastY);
      lastX = m.e;
      lastY = m.f;
      while (travelled >= gap && left > 0) {
        travelled -= gap;
        left -= 1;
        stampAt(m.e, m.f);
      }
      if (left > 0 && anim.playState !== "finished") requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [activeSection, activeSections, variant, writeFill]);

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
    if (pinnedRef.current && current !== pinnedRef.current) {
      writeFill(pinnedRef.current);
      return;
    }
    pinnedRef.current = null;
    if (current) {
      setActiveSection((prev) => (prev !== current ? current : prev));
      writeFill(current);
    }
  }, [activeSections, writeFill]);

  useLayoutEffect(() => {
    pinnedRef.current = null;
    posRef.current = null;
    lastActiveRef.current = "";
    trailGenRef.current += 1;
    stackRef.current?.querySelectorAll(".cs-toc-trail").forEach((node) => node.remove());
    updateActive();
  }, [variant, updateActive]);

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
  }, [activeSection, variant, placeSquare]);

  const scrollTo = (id: string, label: string) => {
    pinnedRef.current = label;
    setActiveSection(label);
    window.setTimeout(() => {
      if (pinnedRef.current === label) pinnedRef.current = null;
    }, 1200);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (activeSections.length === 0) return null;

  // Sticky sidebar (the aside owns the stick point)
  return (
    <div className="cs-toc-root">
      <nav className="cs-toc-nav" aria-label="Table of contents">
        <div ref={stackRef} className="cs-toc-stack" data-toc={variant}>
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
          <span ref={squareRef} className="cs-toc-square" aria-hidden>
            <span className="cs-toc-square-fill" />
          </span>
        </div>
      </nav>
    </div>
  );
}
