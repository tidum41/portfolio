"use client";

import { useEffect, useLayoutEffect as _useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { layoutWithLines, prepareWithSegments, type PreparedTextWithSegments } from "@chenglou/pretext";

const useLayoutEffect = typeof window !== "undefined" ? _useLayoutEffect : useEffect;

const preparedCache = new Map<string, PreparedTextWithSegments>();

function getPrepared(text: string, font: string, letterSpacing: number): PreparedTextWithSegments {
  const key = `${text}|${font}|${letterSpacing}`;
  let prepared = preparedCache.get(key);
  if (!prepared) {
    prepared = prepareWithSegments(
      text,
      font,
      Number.isFinite(letterSpacing) && letterSpacing !== 0 ? { letterSpacing } : undefined,
    );
    preparedCache.set(key, prepared);
  }
  return prepared;
}

type MeasuredLines = {
  widths: number[];
  lineHeightPx: number;
};

/**
 * Route-level loading silhouette while a case-study chunk/RSC arrives.
 * Uses `@chenglou/pretext` to measure exact wrapped title line widths and count
 * without DOM text reflow, and reserves the exact hero media aspect box +
 * viewport height so the real page swaps in with zero CLS.
 */
export default function CaseStudyLoadingSilhouette({
  contentOnly = false,
  title,
  heroAspectRatio,
  heroFluid = false,
}: {
  contentOnly?: boolean;
  /** Exact case-study hero title so Pretext sizes each wrapped skeleton line accurately. */
  title?: string;
  /** Exact hero media aspect ratio (width / height) matching the destination CaseStudyOpen. */
  heroAspectRatio?: number;
  /** True when the hero fills .cs-hero-media-wrap directly (e.g. JOOLA HeroStage). */
  heroFluid?: boolean;
}) {
  const titleWrapRef = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<MeasuredLines | null>(null);

  useLayoutEffect(() => {
    if (!title) return;
    const wrap = titleWrapRef.current;
    if (!wrap) return;

    const compute = () => {
      const maxWidth = wrap.clientWidth;
      if (!maxWidth) return;
      // All typography tokens (including nested var()/clamp() chains under data-ds="1")
      // resolve to exact pixel values via getComputedStyle on the wrapper — no text DOM layout.
      const wrapCs = getComputedStyle(wrap);
      const fontSize = parseFloat(wrapCs.fontSize) || 36;
      const fontWeight = wrapCs.fontWeight || "500";
      const fontFamily = wrapCs.fontFamily || "Helvetica Neue, Arial, sans-serif";
      const parsedLh = parseFloat(wrapCs.lineHeight);
      const lineHeightPx = Number.isFinite(parsedLh) && parsedLh > 0 ? parsedLh : fontSize * 1.1;
      const parsedLs = parseFloat(wrapCs.letterSpacing);
      const letterSpacing = Number.isFinite(parsedLs) ? parsedLs : 0;

      const font = `${fontWeight} ${fontSize}px ${fontFamily}`;
      const prepared = getPrepared(title, font, letterSpacing);
      const result = layoutWithLines(prepared, maxWidth, lineHeightPx);
      if (result.lines.length > 0) {
        setMeasured({
          widths: result.lines.map((l) => Math.min(maxWidth, Math.ceil(l.width))),
          lineHeightPx,
        });
      }
    };

    compute();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(compute);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [title]);

  const titleBarHeight = measured ? measured.lineHeightPx : undefined;
  const hero = (
    <header className="cs-hero-header" data-cs-skeleton="true">
      <div className="cs-hero-pre-media">
        <div
          ref={titleWrapRef}
          className="cs-hero-title-wrap"
          style={{
            // Mirror CaseStudyOpen <h1> tokens so getComputedStyle(wrap) resolves
            // exact px for fontSize, lineHeight, letterSpacing, fontFamily & weight.
            fontFamily: "var(--font-doc-title)",
            fontSize: "var(--fs-hero)",
            fontWeight: "var(--fw-hero)" as CSSProperties["fontWeight"],
            lineHeight: "var(--type-title-lh, 1.1)",
            letterSpacing: "var(--ls-hero)",
            margin: "0 0 var(--space-4)",
          }}
        >
          {measured ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
              {measured.widths.map((w, i) => (
                <div
                  key={i}
                  style={{
                    height: titleBarHeight,
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <div
                    style={{
                      width: w,
                      maxWidth: "100%",
                      height: "72%",
                      borderRadius: 6,
                      background: "var(--color-border-subtle)",
                      opacity: 0.45,
                    }}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{
                width: "78%",
                maxWidth: 420,
                height: "calc(var(--fs-hero) * var(--type-title-lh, 1.1))",
                borderRadius: 6,
                background: "var(--color-border-subtle)",
                opacity: 0.45,
              }}
            />
          )}
        </div>
      </div>
      {heroAspectRatio ? (
        <div className="cs-hero-media-wrap">
          {heroFluid ? (
            <div
              style={{
                width: "100%",
                aspectRatio: String(heroAspectRatio),
                borderRadius: "var(--jf-radius, 8px)",
                background: "var(--color-border-subtle)",
                opacity: 0.28,
              }}
            />
          ) : (
            <div
              className="cs-hero-media-frame"
              style={
                {
                  "--cs-hero-ar": heroAspectRatio,
                  aspectRatio: String(heroAspectRatio),
                  width: "100%",
                  background: "var(--color-border-subtle)",
                  opacity: 0.28,
                } as CSSProperties
              }
            />
          )}
        </div>
      ) : null}
    </header>
  );

  if (contentOnly) return <div aria-hidden>{hero}</div>;

  return (
    <div
      style={{
        fontFamily: "var(--font-sans)",
        background: "var(--color-bg)",
        // Keep the global footer below the fold during loading so it never
        // jumps into view and causes CLS when the full case study swaps in.
        minHeight: "100dvh",
      }}
      aria-hidden
    >
      <div className="cs-layout">
        <aside className="cs-aside">
          <div style={{ height: 120 }} />
        </aside>

        <div className="cs-content" style={{ minWidth: 0 }}>
          {hero}
        </div>
      </div>
    </div>
  );
}
