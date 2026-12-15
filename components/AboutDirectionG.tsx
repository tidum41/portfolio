"use client";

import "./AboutDirectionG.css";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import CopyEmail from "@/components/CopyEmail";
import { createTocTrail } from "@/components/tocTrail";
import {
  FRAME_RECTS,
  FRAME_VIEWBOX,
  type RabbitFrame,
} from "@/components/rabbitSpriteData";
import { ABOUT_BIO, EXPERIENCE, ORGS, SOCIALS } from "@/lib/about";
import { ABOUT_D_TRACKS, ARCHIVE_IG_URL, type AboutDTrack } from "@/lib/aboutDirectionD";

/** Plain editorial interest lines (exact existing facts, no emojis). */
const EDITORIAL_INTERESTS = [
  "Shooting concerts for artists and venues",
  "Building keyboards on YouTube (1M+ views)",
  "Winning a national table tennis title",
  "3D printing functional art",
  "Running",
] as const;

type ContactPhoto = {
  readonly id: string;
  readonly src: string;
  readonly alt: string;
  readonly objectPosition: string;
};

/** Six existing same-size photos (3x2 desktop, 2x3 phone). Zero title/copy/lightbox. */
const CONTACT_PHOTOS: readonly ContactPhoto[] = [
  {
    id: "window",
    src: "/images/about/bento-bottom-right.avif",
    alt: "Mudit sitting by a window",
    objectPosition: "24% 34%",
  },
  {
    id: "sold-out",
    src: "/images/about/d/sold-out.jpg",
    alt: "Mudit photographing a sold-out concert from stage",
    objectPosition: "50% 44%",
  },
  {
    id: "table-tennis",
    src: "/images/about/d/table-tennis.jpg",
    alt: "Mudit playing table tennis",
    objectPosition: "50% 34%",
  },
  {
    id: "london",
    src: "/images/about/bento-large.jpg",
    alt: "Mudit in London at night near Big Ben",
    objectPosition: "50% 42%",
  },
  {
    id: "cec",
    src: "/images/about/d/cec.jpg",
    alt: "Campus Events Commission team",
    objectPosition: "46% 36%",
  },
  {
    id: "getty",
    src: "/images/about/bento-top-right.webp",
    alt: "Getty Villa courtyard",
    objectPosition: "50% 50%",
  },
];

type PlayerConcept = "a" | "b" | "c";

const DOT_COUNT = 20;
const RABBIT_TARGET = "rabbit holes";
const RABBIT_HOP_SEQUENCE: readonly RabbitFrame[] = [2, 3, 0, 1];
const RABBIT_CANVAS_W = Math.max(...FRAME_VIEWBOX.map(([w]) => w));
const RABBIT_CANVAS_H = Math.max(...FRAME_VIEWBOX.map(([, h]) => h));

/** 3px-pitch halftone dot coordinates matching halftoneMask.ts grammar (18x18 viewBox). */
const PLAY_HALFTONE_DOTS: readonly { x: number; y: number; r: number; delay: number }[] = [
  { x: 4.5, y: 3, r: 1.08, delay: 48 },
  { x: 4.5, y: 6, r: 1.2, delay: 28 },
  { x: 4.5, y: 9, r: 1.24, delay: 18 },
  { x: 4.5, y: 12, r: 1.2, delay: 28 },
  { x: 4.5, y: 15, r: 1.08, delay: 48 },
  { x: 7.5, y: 4.5, r: 1.18, delay: 24 },
  { x: 7.5, y: 7.5, r: 1.26, delay: 8 },
  { x: 7.5, y: 10.5, r: 1.26, delay: 8 },
  { x: 7.5, y: 13.5, r: 1.18, delay: 24 },
  { x: 10.5, y: 6, r: 1.18, delay: 16 },
  { x: 10.5, y: 9, r: 1.28, delay: 0 },
  { x: 10.5, y: 12, r: 1.18, delay: 16 },
  { x: 13.5, y: 7.5, r: 1.12, delay: 32 },
  { x: 13.5, y: 10.5, r: 1.12, delay: 32 },
  { x: 15.8, y: 9, r: 1.0, delay: 56 },
];

const PAUSE_HALFTONE_DOTS: readonly { x: number; y: number; r: number; delay: number }[] = [
  // Left bar
  { x: 5.5, y: 3.5, r: 1.18, delay: 38 },
  { x: 5.5, y: 6.25, r: 1.22, delay: 18 },
  { x: 5.5, y: 9, r: 1.24, delay: 0 },
  { x: 5.5, y: 11.75, r: 1.22, delay: 18 },
  { x: 5.5, y: 14.5, r: 1.18, delay: 38 },
  // Right bar
  { x: 12.5, y: 3.5, r: 1.18, delay: 38 },
  { x: 12.5, y: 6.25, r: 1.22, delay: 18 },
  { x: 12.5, y: 9, r: 1.24, delay: 0 },
  { x: 12.5, y: 11.75, r: 1.22, delay: 18 },
  { x: 12.5, y: 14.5, r: 1.18, delay: 38 },
];

/** Concentric monochrome halftone disc SVG (Teenage Engineering / Nothing discipline). */
function HalftoneDiscSvg({ className }: { className?: string }) {
  const rings = useMemo(() => {
    const out: { cx: number; cy: number; r: number; op: number }[] = [];
    const specs = [
      { radius: 74, count: 44, dotR: 1.35, op: 0.44 },
      { radius: 64, count: 38, dotR: 1.25, op: 0.36 },
      { radius: 54, count: 32, dotR: 1.15, op: 0.28 },
      { radius: 44, count: 26, dotR: 1.05, op: 0.22 },
      { radius: 34, count: 20, dotR: 0.95, op: 0.32 },
    ];
    for (const s of specs) {
      for (let i = 0; i < s.count; i++) {
        const angle = (i / s.count) * Math.PI * 2;
        out.push({
          cx: 88 + Math.cos(angle) * s.radius,
          cy: 88 + Math.sin(angle) * s.radius,
          r: s.dotR,
          op: s.op,
        });
      }
    }
    return out;
  }, []);

  return (
    <svg
      className={className}
      viewBox="0 0 176 176"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="88"
        cy="88"
        r="86"
        fill="var(--color-surface-1, var(--color-placeholder))"
        stroke="currentColor"
        strokeOpacity="0.18"
        strokeWidth="1"
      />
      {rings.map((d, idx) => (
        <circle
          key={idx}
          cx={d.cx.toFixed(1)}
          cy={d.cy.toFixed(1)}
          r={d.r}
          fill="currentColor"
          fillOpacity={d.op}
        />
      ))}
      <circle
        cx="88"
        cy="88"
        r="24"
        fill="var(--color-bg)"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="1"
      />
      <circle
        cx="88"
        cy="88"
        r="11"
        fill="var(--color-bg)"
        stroke="currentColor"
        strokeOpacity="0.34"
        strokeWidth="1"
      />
    </svg>
  );
}

/** Halftone Aperture Ring for Concept A (3px-pitch circular field behind hero cover). */
function HalftoneApertureRing({ playing }: { playing: boolean }) {
  const dots = useMemo(() => {
    const out: { cx: number; cy: number; r: number; op: number }[] = [];
    const specs = [
      { radius: 118, count: 48, dotR: 1.5, op: 0.34 },
      { radius: 130, count: 54, dotR: 1.25, op: 0.22 },
      { radius: 142, count: 60, dotR: 0.95, op: 0.13 },
    ];
    for (const s of specs) {
      for (let i = 0; i < s.count; i++) {
        const a = (i / s.count) * Math.PI * 2;
        out.push({
          cx: 150 + Math.cos(a) * s.radius,
          cy: 150 + Math.sin(a) * s.radius,
          r: s.dotR,
          op: s.op,
        });
      }
    }
    return out;
  }, []);

  return (
    <svg
      className="about-g-cf-ring"
      data-playing={playing ? "true" : "false"}
      viewBox="0 0 300 300"
      fill="none"
      aria-hidden="true"
    >
      {dots.map((d, i) => (
        <circle
          key={i}
          cx={d.cx.toFixed(1)}
          cy={d.cy.toFixed(1)}
          r={d.r}
          fill="currentColor"
          fillOpacity={d.op}
        />
      ))}
    </svg>
  );
}

/** Play/Pause control whose glyph morphs into 3px-pitch halftone dots on hover
 *  and settles into an active halftone dot-matrix when playing (matching HalftoneNavLink). */
function HalftonePlayButton({
  isPlaying,
  trackTitle,
  onClick,
}: {
  isPlaying: boolean;
  trackTitle: string;
  onClick: () => void;
}) {
  const dots = isPlaying ? PAUSE_HALFTONE_DOTS : PLAY_HALFTONE_DOTS;

  return (
    <button
      type="button"
      className="about-g-play-btn"
      data-playing={isPlaying ? "true" : "false"}
      aria-label={isPlaying ? `Pause ${trackTitle}` : `Play ${trackTitle}`}
      onClick={onClick}
    >
      {/* Crisp resting glyph (softens out on hover; active playing shows settled dot matrix) */}
      <svg
        className="about-g-play-solid"
        width="18"
        height="18"
        viewBox="0 0 18 18"
        fill="none"
        aria-hidden="true"
      >
        {isPlaying ? (
          <>
            <rect x="4.5" y="3" width="3" height="12" rx="0.75" fill="currentColor" />
            <rect x="10.5" y="3" width="3" height="12" rx="0.75" fill="currentColor" />
          </>
        ) : (
          <path d="M4.5 2.5L15.5 9L4.5 15.5V2.5Z" fill="currentColor" />
        )}
      </svg>

      {/* 3px-pitch halftone dot-matrix glyph */}
      <svg
        className="about-g-play-dots"
        width="18"
        height="18"
        viewBox="0 0 18 18"
        fill="none"
        aria-hidden="true"
      >
        {dots.map((dot, idx) => (
          <circle
            key={`${isPlaying ? "p" : "s"}-${idx}`}
            className="about-g-play-dot"
            cx={dot.x}
            cy={dot.y}
            r={dot.r}
            fill="currentColor"
            style={{ "--ht-delay": `${dot.delay}ms` } as CSSProperties}
          />
        ))}
      </svg>
    </button>
  );
}

/** Easter Egg #2: Live monochrome halftone dot-screen renderer using halftoneMask.ts
 *  sqrt(coverage^gamma) dot-radius math over the real cover artwork. */
function HalftoneCoverOverlay({
  src,
  active,
}: {
  src: string;
  active: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;

    const renderHalftone = (img: HTMLImageElement) => {
      if (cancelled) return;
      const rect = canvas.getBoundingClientRect();
      const cssW = Math.max(120, Math.round(rect.width || 198));
      const cssH = Math.max(120, Math.round(rect.height || 198));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const styles = getComputedStyle(document.documentElement);
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      const bg = styles.getPropertyValue("--color-bg").trim() || (isDark ? "#0d0d0d" : "#faf9f7");
      const ink =
        styles.getPropertyValue("--color-text-1").trim() ||
        styles.getPropertyValue("--color-text-primary").trim() ||
        (isDark ? "#f4f4f2" : "#141414");

      const pitch = 4.5;
      const cols = Math.floor(cssW / pitch);
      const rows = Math.floor(cssH / pitch);

      const scratch = document.createElement("canvas");
      scratch.width = cols;
      scratch.height = rows;
      const sctx = scratch.getContext("2d", { willReadFrequently: true });
      if (!sctx) return;

      // Center-crop cover into square sample grid
      const iw = img.naturalWidth || cssW;
      const ih = img.naturalHeight || cssH;
      const side = Math.min(iw, ih);
      const sx = (iw - side) / 2;
      const sy = (ih - side) / 2;
      sctx.drawImage(img, sx, sy, side, side, 0, 0, cols, rows);

      const { data } = sctx.getImageData(0, 0, cols, rows);

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cssW, cssH);
      ctx.fillStyle = ink;

      const maxR = pitch * 0.48;
      const gamma = 0.92;

      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          const i = (gy * cols + gx) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3] / 255;
          const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          // In light mode, darker pixels -> larger dark ink dots; in dark mode, brighter pixels -> larger light dots
          const rawCoverage = isDark ? luma * a : (1 - luma) * a;
          const coverage = Math.min(1, Math.max(0, rawCoverage));
          if (coverage < 0.06) continue;
          const dotR = maxR * Math.sqrt(Math.pow(coverage, gamma));
          const cx = (gx + 0.5) * pitch;
          const cy = (gy + 0.5) * pitch;
          ctx.beginPath();
          ctx.arc(cx, cy, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    };

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => renderHalftone(img);
    img.src = src;

    // Re-render if theme toggles while halftone proof is active
    const mo = new MutationObserver(() => {
      if (img.complete && img.naturalWidth > 0) renderHalftone(img);
    });
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => {
      cancelled = true;
      mo.disconnect();
    };
  }, [active, src]);

  return (
    <canvas
      ref={canvasRef}
      className="about-g-halftone-canvas"
      data-active={active ? "true" : "false"}
      aria-hidden="true"
    />
  );
}

/** Easter Egg #1: Pixel-art rabbit from rabbitSpriteData.ts hopping across the intro hairline. */
function RabbitBaselineHop({
  runId,
  onDone,
}: {
  runId: number;
  onDone: () => void;
}) {
  const [frameIdx, setFrameIdx] = useState(0);

  useEffect(() => {
    if (runId === 0) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setFrameIdx(0);
      const t = window.setTimeout(onDone, 1200);
      return () => window.clearTimeout(t);
    }

    setFrameIdx(0);
    const interval = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % RABBIT_HOP_SEQUENCE.length);
    }, 115);
    const doneTimer = window.setTimeout(onDone, 1950);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(doneTimer);
    };
  }, [runId, onDone]);

  if (runId === 0) return null;

  const pose = RABBIT_HOP_SEQUENCE[frameIdx] ?? 2;
  const rects = FRAME_RECTS[pose] ?? FRAME_RECTS[0];
  const [vw, vh] = FRAME_VIEWBOX[pose] ?? [RABBIT_CANVAS_W, RABBIT_CANVAS_H];
  const ox = Math.round((RABBIT_CANVAS_W - vw) / 2);
  const oy = RABBIT_CANVAS_H - vh;

  return (
    <div key={runId} className="about-g-rabbit-lane" aria-hidden="true">
      <div className="about-g-rabbit-runner">
        <svg
          className="about-g-rabbit-svg"
          viewBox={`0 0 ${RABBIT_CANVAS_W} ${RABBIT_CANVAS_H}`}
          fill="currentColor"
        >
          <g transform={`translate(${ox} ${oy})`}>
            {rects.map(([x, y, w, h], idx) => (
              <rect key={idx} x={x} y={y} width={w} height={h} />
            ))}
          </g>
        </svg>
      </div>
    </div>
  );
}

function ChevronLeftIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path
        d="M9 3L5 7L9 11"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path
        d="M5 3L9 7L5 11"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SocialLinks({ className }: { className: string }) {
  return (
    <nav aria-label="Social links" className={className}>
      {SOCIALS.map((item) =>
        "copyEmail" in item ? (
          <CopyEmail
            key={item.label}
            unstyled
            className="about-g-social-link"
            style={{ color: "var(--color-text-3, var(--color-text-muted))" }}
          >
            {item.label}
          </CopyEmail>
        ) : (
          <a
            key={item.label}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className="about-g-social-link"
          >
            {item.label}
          </a>
        ),
      )}
    </nav>
  );
}

/** Shared 20-dot halftone proximity seek scrubber used across player concepts. */
function HalftoneDotScrubber({
  visibleProgress,
  isPlaying,
  onSeek,
  onScrubStart,
  onScrubMove,
  onScrubEnd,
}: {
  visibleProgress: number;
  isPlaying: boolean;
  onSeek: (ratio: number) => void;
  onScrubStart: (ratio: number) => void;
  onScrubMove: (ratio: number) => void;
  onScrubEnd: (ratio: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const scrubbingRef = useRef(false);
  const [hoverDotPos, setHoverDotPos] = useState<number | null>(null);

  const ratioFromClientX = useCallback((clientX: number) => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  }, []);

  const onPointerDown = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      scrubbingRef.current = true;
      const r = ratioFromClientX(e.clientX);
      setHoverDotPos(r * (DOT_COUNT - 1));
      onScrubStart(r);
    },
    [onScrubStart, ratioFromClientX],
  );

  const onPointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const r = ratioFromClientX(e.clientX);
      setHoverDotPos(r * (DOT_COUNT - 1));
      if (!scrubbingRef.current) return;
      onScrubMove(r);
    },
    [onScrubMove, ratioFromClientX],
  );

  const onPointerLeave = useCallback(() => {
    if (!scrubbingRef.current) setHoverDotPos(null);
  }, []);

  const onPointerUp = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (!scrubbingRef.current) return;
      scrubbingRef.current = false;
      const r = ratioFromClientX(e.clientX);
      setHoverDotPos(null);
      onScrubEnd(r);
    },
    [onScrubEnd, ratioFromClientX],
  );

  const litDots =
    visibleProgress > 0 ? Math.max(1, Math.round(visibleProgress * DOT_COUNT)) : 0;

  return (
    <div
      ref={trackRef}
      className="about-g-dot-track"
      role="slider"
      tabIndex={0}
      aria-label="Track progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(visibleProgress * 100)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          e.stopPropagation();
          onSeek(Math.min(1, visibleProgress + 1 / DOT_COUNT));
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          e.stopPropagation();
          onSeek(Math.max(0, visibleProgress - 1 / DOT_COUNT));
        }
      }}
    >
      {Array.from({ length: DOT_COUNT }, (_, i) => {
        const isLit = i < litDots;
        const isHead = isPlaying && litDots > 0 && i === litDots - 1;
        let proximityScale = isLit ? 1.24 : 1;
        if (hoverDotPos !== null) {
          const d = Math.abs(i - hoverDotPos);
          if (d < 2.8) {
            const lift = 0.85 * Math.cos((d / 2.8) * (Math.PI / 2));
            proximityScale = Math.max(proximityScale, 1 + lift);
          }
        }
        const isNearCursor = hoverDotPos !== null && Math.abs(i - hoverDotPos) < 0.75;
        return (
          <span
            key={i}
            className="about-g-dot"
            data-lit={isLit ? "true" : "false"}
            data-head={isHead ? "true" : "false"}
            data-hover={isNearCursor ? "true" : "false"}
            style={{ "--dot-scale": proximityScale.toFixed(3) } as CSSProperties}
          />
        );
      })}
    </div>
  );
}

export default function AboutDirectionG({ visible = true }: { visible?: boolean }) {
  // Player concept selector via URL ?player=a|b|c (default = b, recommended)
  const [playerConcept, setPlayerConcept] = useState<PlayerConcept>("b");

  useEffect(() => {
    const readPlayer = () => {
      const p = new URLSearchParams(window.location.search).get("player")?.toLowerCase();
      setPlayerConcept(p === "a" ? "a" : p === "c" ? "c" : "b");
    };
    readPlayer();
    window.addEventListener("popstate", readPlayer);
    return () => window.removeEventListener("popstate", readPlayer);
  }, [visible]);

  // Easter Egg #1: Rabbit sprite hop along intro hairline
  const [rabbitRunId, setRabbitRunId] = useState(0);
  const triggerRabbit = useCallback(() => {
    setRabbitRunId((n) => n + 1);
  }, []);
  const clearRabbit = useCallback(() => {
    setRabbitRunId(0);
  }, []);

  // Easter Egg #2: Halftone dot-screen proof on active cover (double-click cover or press H)
  const [halftoneCoverMode, setHalftoneCoverMode] = useState(false);

  // Easter Egg #3: Live-photographed artist spotlight filter (click legend)
  const [photoFilterOn, setPhotoFilterOn] = useState(false);

  // Shared Audio & Track State (silent on load)
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [scrubRatio, setScrubRatio] = useState<number | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const scrubbingRef = useRef(false);

  // Concept B shelf refs + tocTrail spring-gliding focus bar
  const shelfRef = useRef<HTMLDivElement | null>(null);
  const shelfInnerRef = useRef<HTMLDivElement | null>(null);
  const focusBarRef = useRef<HTMLDivElement | null>(null);
  const focusTrailRef = useRef<ReturnType<typeof createTocTrail> | null>(null);
  const slotRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [shelfEdges, setShelfEdges] = useState<{ left: boolean; right: boolean }>({
    left: false,
    right: true,
  });

  // Concept C track-list tocTrail spring square
  const listRowRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const listSquareRef = useRef<HTMLSpanElement | null>(null);
  const listTrailRef = useRef<ReturnType<typeof createTocTrail> | null>(null);

  const activeTrack: AboutDTrack = ABOUT_D_TRACKS[selectedIdx] ?? ABOUT_D_TRACKS[0];
  const photographedCount = useMemo(
    () => ABOUT_D_TRACKS.filter((t) => t.photographed).length,
    [],
  );

  // Split ABOUT_BIO around exact existing phrase "rabbit holes" with zero wording change
  const bioParts = useMemo(() => {
    const idx = ABOUT_BIO.indexOf(RABBIT_TARGET);
    if (idx === -1) return { before: ABOUT_BIO, match: "", after: "" };
    return {
      before: ABOUT_BIO.slice(0, idx),
      match: RABBIT_TARGET,
      after: ABOUT_BIO.slice(idx + RABBIT_TARGET.length),
    };
  }, []);

  const syncShelfEdges = useCallback(() => {
    const el = shelfRef.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setShelfEdges((prev) =>
      prev.left === left && prev.right === right ? prev : { left, right },
    );
  }, []);

  // Mount tocTrail spring for Concept B focus dot-bar
  useEffect(() => {
    if (playerConcept !== "b") return;
    const bar = focusBarRef.current;
    if (!bar) return;
    const trail = createTocTrail(bar);
    focusTrailRef.current = trail;

    const positionBar = (animate: boolean) => {
      const slot = slotRefs.current[selectedIdx];
      if (!slot) return;
      const box = slot.querySelector<HTMLElement>(".about-g-xmb-cover-box");
      const targetCenter = box
        ? slot.offsetLeft + box.offsetLeft + box.offsetWidth / 2
        : slot.offsetLeft + slot.offsetWidth / 2;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      trail.moveTo(Math.round(targetCenter - 13), 0, animate && !reduced);
    };

    positionBar(false);
    const onResize = () => {
      syncShelfEdges();
      positionBar(false);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      trail.destroy();
      focusTrailRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerConcept]);

  // Glide Concept B focus dot-bar whenever selectedIdx or playing disc-shift changes
  useEffect(() => {
    if (playerConcept !== "b") return;
    syncShelfEdges();
    const trail = focusTrailRef.current;
    if (!trail) return;
    const update = () => {
      const slot = slotRefs.current[selectedIdx];
      if (!slot) return;
      const box = slot.querySelector<HTMLElement>(".about-g-xmb-cover-box");
      const targetCenter = box
        ? slot.offsetLeft + box.offsetLeft + box.offsetWidth / 2
        : slot.offsetLeft + slot.offsetWidth / 2;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      trail.moveTo(Math.round(targetCenter - 13), 0, !reduced);
    };
    // Immediate + post-transition settle so width growth aligns exactly
    const r1 = requestAnimationFrame(update);
    const t1 = window.setTimeout(update, 180);
    const t2 = window.setTimeout(update, 350);
    return () => {
      cancelAnimationFrame(r1);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [playerConcept, selectedIdx, isPlaying, syncShelfEdges]);

  // Mount tocTrail spring for Concept C track list focus square
  useEffect(() => {
    if (playerConcept !== "c") return;
    const sq = listSquareRef.current;
    if (!sq) return;
    const trail = createTocTrail(sq);
    listTrailRef.current = trail;

    const place = (animate: boolean) => {
      const row = listRowRefs.current[selectedIdx];
      if (!row) return;
      const y = Math.round(row.offsetTop + row.offsetHeight / 2 - 2.5);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      trail.moveTo(0, y, animate && !reduced);
    };
    place(false);
    const onResize = () => place(false);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      trail.destroy();
      listTrailRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerConcept]);

  useEffect(() => {
    if (playerConcept !== "c") return;
    const trail = listTrailRef.current;
    const row = listRowRefs.current[selectedIdx];
    if (!trail || !row) return;
    const y = Math.round(row.offsetTop + row.offsetHeight / 2 - 2.5);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    trail.moveTo(0, y, !reduced);
  }, [playerConcept, selectedIdx]);

  // Pause audio if hidden or unmounted
  useEffect(() => {
    if (!visible && audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }, [visible]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
      }
    };
  }, []);

  const ensureAudio = useCallback(() => {
    if (!audioRef.current) {
      const a = new Audio();
      a.preload = "none";
      a.addEventListener("timeupdate", () => {
        if (scrubbingRef.current) return;
        setProgress(a.duration ? a.currentTime / a.duration : 0);
      });
      a.addEventListener("ended", () => {
        setIsPlaying(false);
        setProgress(0);
      });
      audioRef.current = a;
    }
    return audioRef.current;
  }, []);

  const selectTrack = useCallback(
    (idx: number, opts?: { autoplay?: boolean; scrollIntoView?: boolean }) => {
      const count = ABOUT_D_TRACKS.length;
      const wrapped = ((idx % count) + count) % count;
      const track = ABOUT_D_TRACKS[wrapped];
      if (!track) return;

      const a = ensureAudio();
      const same = wrapped === selectedIdx && a.src.endsWith(encodeURI(track.audioUrl));

      if (same && opts?.autoplay) {
        if (!a.paused) {
          a.pause();
          setIsPlaying(false);
        } else {
          void a.play().then(
            () => setIsPlaying(true),
            () => setIsPlaying(false),
          );
        }
        return;
      }

      setSelectedIdx(wrapped);
      setProgress(0);

      if (opts?.scrollIntoView && playerConcept === "b") {
        requestAnimationFrame(() => {
          slotRefs.current[wrapped]?.scrollIntoView({
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "auto"
              : "smooth",
            block: "nearest",
            inline: "center",
          });
        });
      }

      if (opts?.autoplay) {
        a.src = track.audioUrl;
        a.currentTime = 0;
        void a.play().then(
          () => setIsPlaying(true),
          () => setIsPlaying(false),
        );
      } else {
        a.pause();
        a.src = track.audioUrl;
        setIsPlaying(false);
      }
    },
    [ensureAudio, playerConcept, selectedIdx],
  );

  const togglePlay = useCallback(() => {
    const track = ABOUT_D_TRACKS[selectedIdx];
    if (!track) return;
    const a = ensureAudio();
    if (!a.src || !a.src.endsWith(encodeURI(track.audioUrl))) {
      a.src = track.audioUrl;
    }
    if (!a.paused) {
      a.pause();
      setIsPlaying(false);
    } else {
      void a.play().then(
        () => setIsPlaying(true),
        () => setIsPlaying(false),
      );
    }
  }, [ensureAudio, selectedIdx]);

  const stepTrack = useCallback(
    (delta: 1 | -1) => {
      selectTrack(selectedIdx + delta, {
        autoplay: isPlaying,
        scrollIntoView: true,
      });
    },
    [isPlaying, selectTrack, selectedIdx],
  );

  const commitSeek = useCallback(
    (ratio: number) => {
      const a = ensureAudio();
      const track = ABOUT_D_TRACKS[selectedIdx];
      if (track && (!a.src || !a.src.endsWith(encodeURI(track.audioUrl)))) {
        a.src = track.audioUrl;
      }
      if (Number.isFinite(a.duration) && a.duration > 0) {
        a.currentTime = ratio * a.duration;
      }
      setProgress(ratio);
    },
    [ensureAudio, selectedIdx],
  );

  const onScrubStart = useCallback((r: number) => {
    scrubbingRef.current = true;
    setScrubRatio(r);
    setProgress(r);
  }, []);

  const onScrubMove = useCallback((r: number) => {
    setScrubRatio(r);
    setProgress(r);
  }, []);

  const onScrubEnd = useCallback(
    (r: number) => {
      scrubbingRef.current = false;
      setScrubRatio(null);
      commitSeek(r);
    },
    [commitSeek],
  );

  const onPlayerKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        stepTrack(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepTrack(-1);
      } else if (e.key === " ") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "h" || e.key === "H") {
        e.preventDefault();
        setHalftoneCoverMode((v) => !v);
      } else if (e.key === "Escape" && halftoneCoverMode) {
        e.preventDefault();
        setHalftoneCoverMode(false);
      }
    },
    [halftoneCoverMode, stepTrack, togglePlay],
  );

  const visibleProgress = scrubRatio ?? progress;

  // Concept A cover flow offsets (-2, -1, 0, +1, +2)
  const coverFlowItems = useMemo(() => {
    const count = ABOUT_D_TRACKS.length;
    return [-2, -1, 0, 1, 2].map((offset) => {
      const idx = ((selectedIdx + offset) % count + count) % count;
      return { offset, idx, track: ABOUT_D_TRACKS[idx] };
    });
  }, [selectedIdx]);

  return (
    <div className="about-g-root" data-about-variant="g" data-player-concept={playerConcept}>
      <div className="about-g-page">
        {/* ── Chapter 1: Intro (Who & What I Care About) ── */}
        <section
          aria-label="Introduction"
          className="about-g-grid about-g-intro"
          data-rabbit-active={rabbitRunId > 0 ? "true" : "false"}
        >
          <aside className="about-g-intro-rail">
            <div className="about-g-intro-school">
              <p className="about-g-intro-school-primary">
                Cognitive Science &amp; Computing
              </p>
              <p className="about-g-meta">UCLA · Los Angeles</p>
            </div>
            <SocialLinks className="about-g-socials" />
          </aside>

          <div className="about-g-intro-prose">
            <h1 className="about-g-title">Hello, I&apos;m Mudit</h1>
            <p className="about-g-mobile-school">
              Cognitive Science &amp; Computing · UCLA
            </p>
            <p className="about-g-body">
              {bioParts.before}
              {bioParts.match ? (
                <button
                  type="button"
                  className="about-g-rabbit-trigger"
                  onClick={triggerRabbit}
                >
                  {bioParts.match}
                </button>
              ) : null}
              {bioParts.after}
            </p>

            <div className="about-g-interests-wrap">
              <p className="about-g-meta">Outside of design</p>
              <ol className="about-g-interests">
                {EDITORIAL_INTERESTS.map((item, idx) => (
                  <li key={item} className="about-g-interest-row">
                    <span className="about-g-interest-idx" aria-hidden="true">
                      0{idx + 1}
                    </span>
                    <span className="about-g-interest-text">{item}</span>
                  </li>
                ))}
              </ol>
            </div>

            <SocialLinks className="about-g-mobile-socials" />
          </div>

          {/* Easter Egg #1 runner perched on intro bottom boundary */}
          <RabbitBaselineHop runId={rabbitRunId} onDone={clearRabbit} />
        </section>

        {/* ── Chapter 2: Pure 6-Photo Contact Grid (NO title, NO copy, HOVER ONLY) ── */}
        <section aria-label="Photos" className="about-g-chapter about-g-photos">
          <div className="about-g-photo-grid">
            {CONTACT_PHOTOS.map((photo, idx) => (
              <div key={photo.id} className="about-g-photo-tile">
                <img
                  src={photo.src}
                  alt={photo.alt}
                  loading={idx < 3 ? "eager" : "lazy"}
                  decoding="async"
                  className="about-g-photo-img"
                  style={{ objectPosition: photo.objectPosition }}
                />
              </div>
            ))}
          </div>
        </section>

        {/* ── Chapter 3: Proof (Experience & Organizations) ── */}
        <section
          aria-labelledby="about-g-exp-title"
          className="about-g-chapter about-g-career"
        >
          <div className="about-g-grid">
            <h2 id="about-g-exp-title" className="about-g-h2 about-g-rail-col">
              Experience
            </h2>
            <div className="about-g-field-col about-g-exp-list">
              {EXPERIENCE.filter((e) => !("hidden" in e && e.hidden)).map((exp) => {
                const href = "href" in exp ? exp.href : undefined;
                return (
                  <div key={exp.company} className="about-g-exp-row">
                    <div className="about-g-exp-identity">
                      <p className="about-g-exp-company">
                        {href ? (
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="about-g-inline-link"
                          >
                            <span>{exp.company}</span>
                            <span className="about-g-ext-arrow" aria-hidden="true">
                              ↗
                            </span>
                          </a>
                        ) : (
                          exp.company
                        )}
                      </p>
                      <p className="about-g-exp-role">{exp.role}</p>
                    </div>
                    <p className="about-g-exp-desc">{exp.description}</p>
                    <p className="about-g-exp-dates">{exp.dates}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="about-g-grid">
            <h3 className="about-g-h3 about-g-rail-col">Organizations</h3>
            <div className="about-g-field-col about-g-org-list">
              {ORGS.map((org) => (
                <div key={org.name} className="about-g-org-row">
                  <p className="about-g-org-name">
                    <a
                      href={org.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="about-g-inline-link"
                    >
                      <span>{org.name}</span>
                      <span className="about-g-ext-arrow" aria-hidden="true">
                        ↗
                      </span>
                    </a>
                  </p>
                  <p className="about-g-org-role">{org.role}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Chapter 4: Listening (The Star — CD Player on Existing Halftone + XMB Grammar) ── */}
        <section
          aria-labelledby="about-g-music-title"
          className="about-g-chapter about-g-grid about-g-music-grid"
        >
          <div className="about-g-rail-col about-g-music-rail-meta">
            <h2 id="about-g-music-title" className="about-g-h2">
              Listening
            </h2>
            <p className="about-g-music-copy">
              I&apos;m a{" "}
              <a
                href={ARCHIVE_IG_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="about-g-music-copy-link"
              >
                music photographer
              </a>
              , working with my favorite artists and venues.
            </p>
            {/* Easter Egg #3: Click existing legend to spotlight live-photographed artists */}
            <button
              type="button"
              className="about-g-meta about-g-music-legend"
              aria-pressed={photoFilterOn}
              data-active={photoFilterOn ? "true" : "false"}
              data-ui-sound={photoFilterOn ? "cancel" : "confirm"}
              onClick={() => setPhotoFilterOn((v) => !v)}
            >
              <span
                className="about-g-photo-dot about-g-photo-dot--legend"
                data-active={photoFilterOn ? "true" : "false"}
                aria-hidden="true"
              />
              <span>
                {photographedCount} of {ABOUT_D_TRACKS.length} artists photographed live.
              </span>
            </button>
          </div>

          <div
            className="about-g-field-col about-g-player"
            tabIndex={0}
            aria-label="Music player"
            onKeyDown={onPlayerKeyDown}
            data-playing={isPlaying ? "true" : "false"}
            data-halftone-cover={halftoneCoverMode ? "true" : "false"}
            data-photo-filter={photoFilterOn ? "true" : "false"}
          >
            {/* ═══ CONCEPT B (RECOMMENDED): XMB Halftone Focus Rail ═══ */}
            {playerConcept === "b" ? (
              <>
                <div
                  ref={shelfRef}
                  className="about-g-xmb-shelf"
                  role="listbox"
                  aria-label="Favorite tracks"
                  aria-activedescendant={`about-g-track-${activeTrack.id}`}
                  data-fade-left={shelfEdges.left ? "true" : "false"}
                  data-fade-right={shelfEdges.right ? "true" : "false"}
                  onScroll={syncShelfEdges}
                >
                  <div ref={shelfInnerRef} className="about-g-xmb-shelf-inner">
                    {ABOUT_D_TRACKS.map((track, idx) => {
                      const isActive = idx === selectedIdx;
                      const dist = Math.abs(idx - selectedIdx);
                      const distTier = dist === 0 ? "0" : dist === 1 ? "1" : "far";
                      const filteredOut = photoFilterOn && !track.photographed;

                      return (
                        <button
                          key={track.id}
                          id={`about-g-track-${track.id}`}
                          ref={(el) => {
                            slotRefs.current[idx] = el;
                          }}
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          aria-label={`${track.title} by ${track.artist}${track.photographed ? ", photographed live" : ""}${isActive ? (isPlaying ? ", pause" : ", play") : ""}`}
                          className="about-g-xmb-slot"
                          data-active={isActive ? "true" : "false"}
                          data-playing={isActive && isPlaying ? "true" : "false"}
                          data-dist={distTier}
                          data-filtered-out={filteredOut ? "true" : "false"}
                          onClick={() =>
                            selectTrack(idx, {
                              autoplay: true,
                              scrollIntoView: true,
                            })
                          }
                          onDoubleClick={(e) => {
                            if (!isActive) return;
                            e.preventDefault();
                            setHalftoneCoverMode((v) => !v);
                          }}
                        >
                          <span className="about-g-xmb-hint" aria-hidden="true">
                            {track.artist}
                          </span>
                          <span className="about-g-xmb-stage">
                            {isActive ? (
                              <span
                                className="about-g-disc-peek"
                                data-playing={isPlaying ? "true" : "false"}
                                aria-hidden="true"
                              >
                                <HalftoneDiscSvg className="about-g-disc-svg" />
                              </span>
                            ) : null}
                            <span className="about-g-xmb-cover-box">
                              <img
                                src={track.cover}
                                alt=""
                                loading="eager"
                                decoding="sync"
                                className="about-g-xmb-cover-img"
                              />
                              {isActive ? (
                                <HalftoneCoverOverlay
                                  src={track.cover}
                                  active={halftoneCoverMode}
                                />
                              ) : null}
                            </span>
                          </span>
                          <span className="about-g-xmb-slot-foot" aria-hidden="true">
                            {!isActive && track.photographed ? (
                              <span
                                className="about-g-photo-dot"
                                data-highlighted={photoFilterOn ? "true" : "false"}
                              />
                            ) : null}
                          </span>
                        </button>
                      );
                    })}

                    {/* Spring-gliding 5-dot halftone XMB focus bar (tocTrail physics) */}
                    <div
                      ref={focusBarRef}
                      className="about-g-xmb-focus-bar"
                      data-playing={isPlaying ? "true" : "false"}
                      aria-hidden="true"
                    >
                      <span className="about-g-xmb-focus-dot" />
                      <span className="about-g-xmb-focus-dot" />
                      <span className="about-g-xmb-focus-dot" />
                      <span className="about-g-xmb-focus-dot" />
                      <span className="about-g-xmb-focus-dot" />
                    </div>
                  </div>
                </div>

                <div className="about-g-now-bar">
                  <div className="about-g-now-left">
                    <HalftonePlayButton
                      isPlaying={isPlaying}
                      trackTitle={activeTrack.title}
                      onClick={togglePlay}
                    />
                    <div className="about-g-now-meta">
                      <p className="about-g-now-title">{activeTrack.title}</p>
                      <p className="about-g-now-sub">
                        {activeTrack.artist}
                        {activeTrack.photographed ? " · Photographed live" : ""}
                      </p>
                    </div>
                  </div>

                  <div className="about-g-now-right">
                    <HalftoneDotScrubber
                      visibleProgress={visibleProgress}
                      isPlaying={isPlaying}
                      onSeek={commitSeek}
                      onScrubStart={onScrubStart}
                      onScrubMove={onScrubMove}
                      onScrubEnd={onScrubEnd}
                    />

                    <span
                      className="about-g-track-index"
                      data-playing={isPlaying ? "true" : "false"}
                    >
                      {activeTrack.n} / 0{ABOUT_D_TRACKS.length}
                    </span>

                    <div className="about-g-step-group">
                      <button
                        type="button"
                        className="about-g-step-btn"
                        aria-label="Previous track"
                        onClick={() => stepTrack(-1)}
                      >
                        <ChevronLeftIcon />
                      </button>
                      <button
                        type="button"
                        className="about-g-step-btn"
                        aria-label="Next track"
                        onClick={() => stepTrack(1)}
                      >
                        <ChevronRightIcon />
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : null}

            {/* ═══ CONCEPT A (?player=a): Halftone Cover Flow Deck ═══ */}
            {playerConcept === "a" ? (
              <div className="about-g-cf-root">
                <div
                  className="about-g-cf-stage"
                  role="listbox"
                  aria-label="Favorite tracks"
                >
                  <HalftoneApertureRing playing={isPlaying} />

                  {coverFlowItems.map(({ offset, idx, track }) => {
                    const isActive = offset === 0;
                    const filteredOut = photoFilterOn && !track.photographed;
                    return (
                      <button
                        key={`${track.id}-${offset}`}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        aria-label={`${track.title} by ${track.artist}`}
                        className="about-g-cf-card"
                        data-offset={String(offset)}
                        data-active={isActive ? "true" : "false"}
                        data-filtered-out={filteredOut ? "true" : "false"}
                        onClick={() =>
                          selectTrack(idx, {
                            autoplay: true,
                          })
                        }
                        onDoubleClick={(e) => {
                          if (!isActive) return;
                          e.preventDefault();
                          setHalftoneCoverMode((v) => !v);
                        }}
                      >
                        <span className="about-g-cf-cover-box">
                          <img
                            src={track.cover}
                            alt=""
                            loading="eager"
                            decoding="sync"
                            className="about-g-xmb-cover-img"
                          />
                          {isActive ? (
                            <HalftoneCoverOverlay
                              src={track.cover}
                              active={halftoneCoverMode}
                            />
                          ) : null}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="about-g-cf-meta">
                  <p className="about-g-now-title">{activeTrack.title}</p>
                  <p className="about-g-now-sub">
                    {activeTrack.artist}
                    {activeTrack.photographed ? " · Photographed live" : ""}
                  </p>
                </div>

                <div className="about-g-cf-controls">
                  <button
                    type="button"
                    className="about-g-step-btn"
                    aria-label="Previous track"
                    onClick={() => stepTrack(-1)}
                  >
                    <ChevronLeftIcon />
                  </button>
                  <HalftonePlayButton
                    isPlaying={isPlaying}
                    trackTitle={activeTrack.title}
                    onClick={togglePlay}
                  />
                  <button
                    type="button"
                    className="about-g-step-btn"
                    aria-label="Next track"
                    onClick={() => stepTrack(1)}
                  >
                    <ChevronRightIcon />
                  </button>
                </div>

                <div className="about-g-cf-footer">
                  <HalftoneDotScrubber
                    visibleProgress={visibleProgress}
                    isPlaying={isPlaying}
                    onSeek={commitSeek}
                    onScrubStart={onScrubStart}
                    onScrubMove={onScrubMove}
                    onScrubEnd={onScrubEnd}
                  />
                  <span
                    className="about-g-track-index"
                    data-playing={isPlaying ? "true" : "false"}
                  >
                    {activeTrack.n} / 0{ABOUT_D_TRACKS.length}
                  </span>
                </div>
              </div>
            ) : null}

            {/* ═══ CONCEPT C (?player=c): XMB Cross-Axis Disc Index ═══ */}
            {playerConcept === "c" ? (
              <div className="about-g-cx-root">
                <div className="about-g-cx-deck">
                  <div
                    className="about-g-cx-art-wrap"
                    onClick={togglePlay}
                    onDoubleClick={(e) => {
                      e.preventDefault();
                      setHalftoneCoverMode((v) => !v);
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={
                      isPlaying
                        ? `Pause ${activeTrack.title}`
                        : `Play ${activeTrack.title}`
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        togglePlay();
                      }
                    }}
                  >
                    <span
                      className="about-g-cx-platter"
                      data-playing={isPlaying ? "true" : "false"}
                      aria-hidden="true"
                    >
                      <HalftoneDiscSvg className="about-g-disc-svg" />
                    </span>
                    <span className="about-g-cx-cover-box">
                      <img
                        src={activeTrack.cover}
                        alt=""
                        loading="eager"
                        decoding="sync"
                        className="about-g-xmb-cover-img"
                      />
                      <HalftoneCoverOverlay
                        src={activeTrack.cover}
                        active={halftoneCoverMode}
                      />
                    </span>
                  </div>

                  <div className="about-g-cx-transport">
                    <div className="about-g-cx-transport-top">
                      <HalftonePlayButton
                        isPlaying={isPlaying}
                        trackTitle={activeTrack.title}
                        onClick={togglePlay}
                      />
                      <div className="about-g-now-meta">
                        <p className="about-g-now-title">{activeTrack.title}</p>
                        <p className="about-g-now-sub">{activeTrack.artist}</p>
                      </div>
                    </div>
                    <HalftoneDotScrubber
                      visibleProgress={visibleProgress}
                      isPlaying={isPlaying}
                      onSeek={commitSeek}
                      onScrubStart={onScrubStart}
                      onScrubMove={onScrubMove}
                      onScrubEnd={onScrubEnd}
                    />
                  </div>
                </div>

                <div className="about-g-cx-list" role="listbox" aria-label="Favorite tracks">
                  <span
                    ref={listSquareRef}
                    className="about-g-cx-focus-sq"
                    aria-hidden="true"
                  />
                  {ABOUT_D_TRACKS.map((track, idx) => {
                    const isActive = idx === selectedIdx;
                    const filteredOut = photoFilterOn && !track.photographed;
                    return (
                      <button
                        key={track.id}
                        ref={(el) => {
                          listRowRefs.current[idx] = el;
                        }}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        className="about-g-cx-row"
                        data-active={isActive ? "true" : "false"}
                        data-filtered-out={filteredOut ? "true" : "false"}
                        onClick={() => selectTrack(idx, { autoplay: true })}
                      >
                        <span className="about-g-cx-idx">{track.n}</span>
                        <span className="about-g-cx-title">{track.title}</span>
                        <span className="about-g-cx-artist">{track.artist}</span>
                        <span className="about-g-cx-dot-cell" aria-hidden="true">
                          {track.photographed ? (
                            <span
                              className="about-g-photo-dot"
                              data-highlighted={photoFilterOn ? "true" : "false"}
                            />
                          ) : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
