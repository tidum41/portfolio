"use client";

import "./AboutPlayerR9.css";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { createTocTrail } from "@/components/tocTrail";
import type { AmbientStrength } from "@/components/AboutAmbientField";
import type { PS3SilkAmbientPointer } from "@/components/PS3Silk";
import { albums as CD_ALBUMS, type Album } from "@/components/embeds/cd-player/data/albums";
import { useAlbumColors } from "@/components/embeds/cd-player/hooks/useAlbumColors";
import { extractDominantColor } from "@/components/embeds/cd-player/utils/colorExtractor";
import { playUiSound } from "@/lib/uiSound";
import type { AboutDTrack } from "@/lib/aboutDirectionD";
import { ABOUT_R8_LIVE_PHOTOS, type AboutR8LivePhoto } from "@/lib/aboutR8LivePhotos";

export type R9PlayerVariant = "i" | "j";

export interface AboutPlayerR9Props {
  variant: R9PlayerVariant;
  visible: boolean;
  tracks: readonly AboutDTrack[];
  selectedIdx: number;
  isPlaying: boolean;
  visibleProgress: number;
  elapsedSec: number;
  durationSec: number;
  ambientStrength: AmbientStrength;
  onAmbientStrengthChange: (level: AmbientStrength) => void;
  onAccentHexChange?: (hex: string) => void;
  externalPointerRef?: RefObject<PS3SilkAmbientPointer | null>;
  onSelectTrack: (idx: number, opts?: { autoplay?: boolean }) => void;
  onTogglePlay: () => void;
  onStepTrack: (delta: 1 | -1) => void;
  onSeek: (ratio: number) => void;
  onScrubStart: (ratio: number) => void;
  onScrubMove: (ratio: number) => void;
  onScrubEnd: (ratio: number) => void;
}

type RGB = [number, number, number];

const FALLBACK_TINTS: Record<string, string> = {
  "1": "#6D56B8", // Jane Remover - Flash in the Pan
  "2": "#5A9B89", // Bladee - Noblest Strive
  "3": "#6F7F94", // Ecco2K - Calcium
  "4": "#CC4E2E", // The Marías - Jupiter
  "5": "#5E84CC", // yeule - dazies
  "6": "#5379C4", // Yung Lean & Bladee - Hennessy & Sailor Moon
  "7": "#BC6062", // Joji - Can't Get Over You
  "8": "#8E4567", // Playboi Carti - Lean 4 Real
  "9": "#C48A3E", // keshi - B.Y.S.
};

function parseHex(hex: string): RGB {
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return [109, 86, 184];
}

function rgbToHex([r, g, b]: RGB): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(h: number, s: number, l: number): RGB {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

function adaptColor(extractedHex: string, fallbackHex: string, dark: boolean): RGB {
  const [r, g, b] = parseHex(extractedHex);
  let [h, s, l] = rgbToHsl(r, g, b);

  if (s < 0.18 || l < 0.1 || l > 0.92) {
    const [fr, fg, fb] = parseHex(fallbackHex);
    const [fh, fs, fl] = rgbToHsl(fr, fg, fb);
    const mix = s < 0.18 ? Math.min(1, (0.18 - s) / 0.18) : 0.72;
    h = fh;
    s = s * (1 - mix * 0.84) + fs * (mix * 0.84);
    l = l * (1 - mix * 0.65) + fl * (mix * 0.65);
  }

  if (dark) {
    const nextL = Math.max(0.58, Math.min(0.76, l < 0.54 ? l + 0.24 : l));
    const nextS = s > 0.08 ? Math.max(0.44, Math.min(0.84, s * 1.18)) : 0.18;
    return hslToRgb(h, nextS, nextL);
  }
  const nextL = Math.max(0.36, Math.min(0.50, l > 0.54 ? 0.46 : l < 0.34 ? 0.40 : l));
  const nextS = s > 0.08 ? Math.max(0.44, Math.min(0.82, s * 1.2)) : 0.18;
  return hslToRgb(h, nextS, nextL);
}

function rgbCss([r, g, b]: RGB, alpha = 1): string {
  return alpha >= 0.999
    ? `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`
    : `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha.toFixed(3)})`;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "0:00";
  const s = Math.floor(sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? "0" : ""}${r}`;
}

function PlayGlyph({ playing }: { playing: boolean }) {
  return playing ? (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="2.8" y="2" width="2.7" height="10" rx="0.6" fill="currentColor" />
      <rect x="8.5" y="2" width="2.7" height="10" rx="0.6" fill="currentColor" />
    </svg>
  ) : (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M3.5 2L11.8 7L3.5 12V2Z" fill="currentColor" />
    </svg>
  );
}

function PrevGlyph() {
  return (
    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="2.3" y="3.1" width="1.35" height="7.8" rx="0.4" fill="currentColor" />
      <path d="M11.3 3.2L5.1 7L11.3 10.8V3.2Z" fill="currentColor" />
    </svg>
  );
}

function NextGlyph() {
  return (
    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M2.7 3.2L8.9 7L2.7 10.8V3.2Z" fill="currentColor" />
      <rect x="10.35" y="3.1" width="1.35" height="7.8" rx="0.4" fill="currentColor" />
    </svg>
  );
}

/** Quiet 3-bar optical playing level (pure geometry, zero text). */
function PlayingBars({ playing }: { playing: boolean }) {
  return (
    <span className="r9-eq-bars" data-playing={playing ? "true" : "false"} aria-hidden="true">
      <span className="r9-eq-bar" />
      <span className="r9-eq-bar" />
      <span className="r9-eq-bar" />
    </span>
  );
}

/**
 * Wordless 3-dot halftone strength control for the full-page About ambient visualizer.
 * Three round dots (subtle / medium / vivid) echoing the PS3Silk dot language.
 * Zero added text labels; full accessible radiogroup semantics.
 */
const STRENGTH_LEVELS: readonly { id: AmbientStrength; label: string }[] = [
  { id: "subtle", label: "Subtle background visualizer" },
  { id: "medium", label: "Medium background visualizer" },
  { id: "vivid", label: "Vivid background visualizer" },
];

function AmbientStrengthControl({
  value,
  onChange,
}: {
  value: AmbientStrength;
  onChange: (level: AmbientStrength) => void;
}) {
  return (
    <div
      className="r9-strength-control"
      role="radiogroup"
      aria-label="Background visualizer strength"
    >
      {STRENGTH_LEVELS.map((step, idx) => {
        const active = value === step.id;
        return (
          <button
            key={step.id}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={step.label}
            title={step.label}
            className="r9-strength-btn"
            data-level={step.id}
            data-active={active ? "true" : "false"}
            onClick={() => onChange(step.id)}
          >
            <span
              className="r9-strength-dot"
              style={{
                width: `${4 + idx * 2}px`,
                height: `${4 + idx * 2}px`,
              }}
              aria-hidden="true"
            />
          </button>
        );
      })}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// Frameless Halftone Cover Stand-In (for 6 photographed artists awaiting photos)
// Zero frames, zero corner brackets, zero horizon ticks, zero AF boxes, zero text.
// ──────────────────────────────────────────────────────────────────────────
const coverImageCache = new Map<string, Promise<HTMLImageElement>>();

function loadCoverImage(src: string): Promise<HTMLImageElement> {
  const existing = coverImageCache.get(src);
  if (existing) return existing;
  const p = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
  coverImageCache.set(src, p);
  return p;
}

function HalftoneCoverStandIn({
  coverSrc,
  accentRgb,
  isDark,
}: {
  coverSrc: string;
  accentRgb: RGB;
  isDark: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;

    const render = (img: HTMLImageElement) => {
      if (cancelled || !canvas) return;
      const parent = canvas.parentElement;
      const w = parent?.clientWidth || 190;
      const h = parent?.clientHeight || 238;
      if (w < 4 || h < 4) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const pitch = w < 155 ? 4.4 : 4.8;
      const cols = Math.max(8, Math.floor((w - 8) / pitch));
      const rows = Math.max(10, Math.floor((h - 8) / pitch));

      const off = document.createElement("canvas");
      off.width = cols;
      off.height = rows;
      const octx = off.getContext("2d");
      if (!octx) return;

      const srcW = img.naturalWidth || img.width || 1;
      const srcH = img.naturalHeight || img.height || 1;
      const targetAspect = cols / rows;
      const srcAspect = srcW / srcH;
      let sx = 0;
      let sy = 0;
      let sw = srcW;
      let sh = srcH;
      if (srcAspect > targetAspect) {
        sw = srcH * targetAspect;
        sx = (srcW - sw) * 0.5;
      } else {
        sh = srcW / targetAspect;
        sy = (srcH - sh) * 0.5;
      }
      octx.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows);

      let pixels: Uint8ClampedArray;
      try {
        pixels = octx.getImageData(0, 0, cols, rows).data;
      } catch {
        return;
      }

      const lums = new Float32Array(cols * rows);
      let minL = 1;
      let maxL = 0;
      for (let i = 0; i < cols * rows; i++) {
        const lum = (0.299 * pixels[i * 4] + 0.587 * pixels[i * 4 + 1] + 0.114 * pixels[i * 4 + 2]) / 255;
        lums[i] = lum;
        if (lum < minL) minL = lum;
        if (lum > maxL) maxL = lum;
      }
      const span = Math.max(0.18, maxL - minL);

      const ox = (w - (cols - 1) * pitch) * 0.5;
      const oy = (h - (rows - 1) * pitch) * 0.5;
      const maxR = pitch * 0.45;
      const minR = 0.45;

      ctx.fillStyle = rgbCss(accentRgb, 1);

      for (let r = 0; r < rows; r++) {
        const cy = oy + r * pitch;
        for (let c = 0; c < cols; c++) {
          const cx = ox + c * pitch;
          const raw = lums[r * cols + c];
          const norm = Math.min(1, Math.max(0, (raw - minL) / span));
          const tone = isDark ? (0.14 + 0.86 * Math.pow(norm, 0.85)) : (0.12 + 0.88 * Math.pow(1 - norm, 0.9));
          const dotR = minR + tone * (maxR - minR);
          const alpha = isDark ? (0.24 + 0.74 * tone) : (0.22 + 0.76 * tone);

          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(cx, cy, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };

    let loadedImg: HTMLImageElement | null = null;
    loadCoverImage(coverSrc)
      .then((img) => {
        loadedImg = img;
        render(img);
      })
      .catch(() => {});

    const ro = new ResizeObserver(() => {
      if (loadedImg) render(loadedImg);
    });
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, [coverSrc, accentRgb, isDark]);

  return <canvas ref={canvasRef} className="r9-halftone-standin-canvas" aria-hidden="true" />;
}

/**
 * Completely frameless live concert photo reveal (zero corner brackets, zero reticles,
 * zero ticks, zero borders, zero text). Natural 4:5 aspect ratio for real concert photos
 * (The Marías, Playboi Carti) and crisp colored-halftone dot stand-in for missing artists.
 */
function FramelessLivePlate({
  track,
  livePhoto,
  accentRgb,
  isDark,
  open,
  className = "",
}: {
  track: AboutDTrack;
  livePhoto?: AboutR8LivePhoto;
  accentRgb: RGB;
  isDark: boolean;
  open: boolean;
  className?: string;
}) {
  const aspectRatio = livePhoto ? `${livePhoto.width} / ${livePhoto.height}` : "4 / 5";

  return (
    <div
      className={`r9-plate ${className}`}
      data-open={open ? "true" : "false"}
      data-has-photo={livePhoto ? "true" : "false"}
      style={{ aspectRatio }}
      aria-hidden={!open}
    >
      {livePhoto ? (
        <img
          src={livePhoto.src}
          alt={livePhoto.alt}
          width={livePhoto.width}
          height={livePhoto.height}
          loading="eager"
          decoding="sync"
          className="r9-plate-photo"
        />
      ) : (
        <div className="r9-plate-standin">
          <HalftoneCoverStandIn
            coverSrc={track.cover}
            accentRgb={accentRgb}
            isDark={isDark}
          />
        </div>
      )}
    </div>
  );
}

/**
 * Concept I Tactile Control: Weighted Kinetic Scrub Ribbon.
 * - Click & drag anywhere on the ribbon; puck responds with velocity stretch + elastic tilt.
 * - Pull past either end with rubber-band damping (0.24x) and release past threshold to skip track!
 * - Zero tick marks, zero hash marks, zero timecode at rest (only whispers elapsed time while dragging).
 */
function KineticScrubRibbon({
  visibleProgress,
  elapsedSec,
  durationSec,
  onSeek,
  onScrubStart,
  onScrubMove,
  onScrubEnd,
  onStepTrack,
}: {
  visibleProgress: number;
  elapsedSec: number;
  durationSec: number;
  onSeek: (ratio: number) => void;
  onScrubStart: (ratio: number) => void;
  onScrubMove: (ratio: number) => void;
  onScrubEnd: (ratio: number) => void;
  onStepTrack: (delta: 1 | -1) => void;
}) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);
  const lastTRef = useRef(0);
  const velocityRef = useRef(0);

  const [dragging, setDragging] = useState(false);
  const [overshootPx, setOvershootPx] = useState(0);
  const [dragVel, setDragVel] = useState(0);

  const measureFromClientX = useCallback((clientX: number) => {
    const el = railRef.current;
    if (!el) return { ratio: 0, overPx: 0 };
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return { ratio: 0, overPx: 0 };
    const rawPx = clientX - rect.left;
    if (rawPx < 0) {
      return { ratio: 0, overPx: Math.max(-26, rawPx * 0.24) };
    }
    if (rawPx > rect.width) {
      return { ratio: 1, overPx: Math.min(26, (rawPx - rect.width) * 0.24) };
    }
    return { ratio: rawPx / rect.width, overPx: 0 };
  }, []);

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      draggingRef.current = true;
      setDragging(true);
      lastXRef.current = e.clientX;
      lastTRef.current = performance.now();
      velocityRef.current = 0;
      setDragVel(0);
      const { ratio, overPx } = measureFromClientX(e.clientX);
      setOvershootPx(overPx);
      onScrubStart(ratio);
    },
    [measureFromClientX, onScrubStart],
  );

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current) return;
      const now = performance.now();
      const dt = Math.max(4, now - lastTRef.current);
      const vx = (e.clientX - lastXRef.current) / dt; // px/ms
      velocityRef.current = velocityRef.current * 0.55 + vx * 0.45;
      lastXRef.current = e.clientX;
      lastTRef.current = now;
      setDragVel(Math.max(-1.6, Math.min(1.6, velocityRef.current)));

      const { ratio, overPx } = measureFromClientX(e.clientX);
      setOvershootPx(overPx);
      onScrubMove(ratio);
    },
    [measureFromClientX, onScrubMove],
  );

  const onPointerUp = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      setDragging(false);
      const { ratio, overPx } = measureFromClientX(e.clientX);
      const vel = velocityRef.current;
      setOvershootPx(0);
      setDragVel(0);

      // Rubber-band edge pull skips to Prev / Next track cleanly
      if (overPx >= 15) {
        onScrubEnd(0);
        playUiSound("confirm");
        onStepTrack(1);
        return;
      }
      if (overPx <= -15) {
        onScrubEnd(0);
        playUiSound("confirm");
        onStepTrack(-1);
        return;
      }

      // Tiny inertial coast on fast drag release
      const width = railRef.current?.getBoundingClientRect().width || 240;
      const coastRatio = Math.max(0, Math.min(1, ratio + (vel * 42) / width));
      onScrubEnd(coastRatio);
      playUiSound("confirm");
    },
    [measureFromClientX, onScrubEnd, onStepTrack],
  );

  const pct = Math.min(100, Math.max(0, visibleProgress * 100));
  const stretch = dragging ? 1 + Math.min(0.18, Math.abs(dragVel) * 0.14) : 1;
  const skew = dragging ? Math.max(-7, Math.min(7, -dragVel * 5.2)) : 0;

  return (
    <div
      ref={railRef}
      className="r9-ribbon-hit"
      role="slider"
      tabIndex={0}
      aria-label="Drag to scrub track"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      data-dragging={dragging ? "true" : "false"}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          e.stopPropagation();
          onSeek(Math.min(1, visibleProgress + 0.05));
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          e.stopPropagation();
          onSeek(Math.max(0, visibleProgress - 0.05));
        }
      }}
    >
      <div
        className="r9-ribbon-track"
        style={{
          transform: overshootPx !== 0 ? `translateX(${overshootPx.toFixed(1)}px)` : undefined,
        }}
      >
        <div
          className="r9-ribbon-fill"
          style={{ width: `${pct.toFixed(2)}%` }}
        />
        <span
          className="r9-ribbon-puck"
          style={{
            left: `${pct.toFixed(2)}%`,
            transform: `translate(-50%, -50%) scaleX(${stretch.toFixed(3)}) skewX(${skew.toFixed(2)}deg)`,
          }}
          aria-hidden="true"
        >
          {dragging ? (
            <span className="r9-ribbon-time">
              {formatTime(elapsedSec > 0 ? elapsedSec : visibleProgress * (durationSec || 30))}
            </span>
          ) : null}
        </span>
      </div>
    </div>
  );
}

/**
 * Concept J Tactile Control: TP-7 / iPod Rotary Catch-Scrub Dial.
 * - Clean minimal flat circular progress ring with an orbital handle dot (zero ticks, zero metal chrome).
 * - Grab and rotate circularly (or drag horizontally) to scrub playback with tactile feel.
 * - Whispers elapsed time in center ONLY while actively grabbing/scrubbing.
 */
function RotaryCatchDial({
  visibleProgress,
  elapsedSec,
  durationSec,
  isPlaying,
  onScrubStart,
  onScrubMove,
  onScrubEnd,
  onSeek,
}: {
  visibleProgress: number;
  elapsedSec: number;
  durationSec: number;
  isPlaying: boolean;
  onScrubStart: (ratio: number) => void;
  onScrubMove: (ratio: number) => void;
  onScrubEnd: (ratio: number) => void;
  onSeek: (ratio: number) => void;
}) {
  const dialRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const startRatioRef = useRef(0);
  const prevAngleRef = useRef(0);
  const accumRatioRef = useRef(0);
  const [dragging, setDragging] = useState(false);

  const angleForPointer = useCallback((clientX: number, clientY: number) => {
    const el = dialRef.current;
    if (!el) return 0;
    const r = el.getBoundingClientRect();
    return Math.atan2(clientY - (r.top + r.height * 0.5), clientX - (r.left + r.width * 0.5));
  }, []);

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      draggingRef.current = true;
      setDragging(true);
      startRatioRef.current = visibleProgress;
      accumRatioRef.current = visibleProgress;
      prevAngleRef.current = angleForPointer(e.clientX, e.clientY);
      onScrubStart(visibleProgress);
    },
    [angleForPointer, onScrubStart, visibleProgress],
  );

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current) return;
      const curAngle = angleForPointer(e.clientX, e.clientY);
      let dAngle = curAngle - prevAngleRef.current;
      if (dAngle > Math.PI) dAngle -= Math.PI * 2;
      if (dAngle < -Math.PI) dAngle += Math.PI * 2;
      prevAngleRef.current = curAngle;

      // One full clockwise revolution scrubs 100% of track
      const next = Math.max(0, Math.min(1, accumRatioRef.current + dAngle / (Math.PI * 2)));
      accumRatioRef.current = next;
      onScrubMove(next);
    },
    [angleForPointer, onScrubMove],
  );

  const onPointerUp = useCallback(() => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setDragging(false);
    onScrubEnd(accumRatioRef.current);
    playUiSound("confirm");
  }, [onScrubEnd]);

  const radius = 21;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, visibleProgress));
  const dashOffset = circumference * (1 - clamped);
  const theta = -Math.PI / 2 + clamped * Math.PI * 2;
  const dotX = 26 + Math.cos(theta) * radius;
  const dotY = 26 + Math.sin(theta) * radius;

  return (
    <div
      ref={dialRef}
      className="r9-dial"
      role="slider"
      tabIndex={0}
      aria-label="Rotate dial to scrub track"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped * 100)}
      data-dragging={dragging ? "true" : "false"}
      data-playing={isPlaying ? "true" : "false"}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowUp") {
          e.preventDefault();
          e.stopPropagation();
          onSeek(Math.min(1, visibleProgress + 0.05));
        } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
          e.preventDefault();
          e.stopPropagation();
          onSeek(Math.max(0, visibleProgress - 0.05));
        }
      }}
    >
      <svg className="r9-dial-svg" viewBox="0 0 52 52" fill="none" aria-hidden="true">
        <circle
          cx="26"
          cy="26"
          r={radius}
          className="r9-dial-track"
          strokeWidth="2"
        />
        <circle
          cx="26"
          cy="26"
          r={radius}
          className="r9-dial-arc"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray={circumference.toFixed(2)}
          strokeDashoffset={dashOffset.toFixed(2)}
          transform="rotate(-90 26 26)"
        />
        <circle
          cx={dotX.toFixed(2)}
          cy={dotY.toFixed(2)}
          r={dragging ? "4.3" : "3.2"}
          className="r9-dial-dot"
        />
      </svg>
      {dragging ? (
        <span className="r9-dial-time" aria-hidden="true">
          {formatTime(elapsedSec > 0 ? elapsedSec : clamped * (durationSec || 30))}
        </span>
      ) : (
        <span className="r9-dial-hub" aria-hidden="true" />
      )}
    </div>
  );
}

export default function AboutPlayerR9({
  variant,
  tracks,
  selectedIdx,
  isPlaying,
  visibleProgress,
  elapsedSec,
  durationSec,
  ambientStrength,
  onAmbientStrengthChange,
  onAccentHexChange,
  externalPointerRef,
  onSelectTrack,
  onTogglePlay,
  onStepTrack,
  onSeek,
  onScrubStart,
  onScrubMove,
  onScrubEnd,
}: AboutPlayerR9Props) {
  const [inspectedIdx, setInspectedIdx] = useState<number | null>(null);
  const [isDark, setIsDark] = useState(false);
  const selectedIdxRef = useRef(selectedIdx);
  const inspectedIdxRef = useRef<number | null>(inspectedIdx);
  selectedIdxRef.current = selectedIdx;
  inspectedIdxRef.current = inspectedIdx;
  const dragSuppressUntilRef = useRef<number>(0);

  // Reuse existing useAlbumColors hook for cover color extraction
  const albumsForColors = useMemo<Album[]>(() => {
    const byId = new Map(CD_ALBUMS.map((a) => [a.id, a]));
    return tracks.map((t) => {
      const existing = byId.get(t.id);
      return {
        id: t.id,
        title: t.title,
        artist: t.artist,
        color: FALLBACK_TINTS[t.id] ?? existing?.color ?? "#6D56B8",
        artUrl: t.cover,
        audioUrl: t.audioUrl,
      };
    });
  }, [tracks]);

  const coverColorMap = useAlbumColors(albumsForColors);

  const [livePhotoColors, setLivePhotoColors] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      Object.entries(ABOUT_R8_LIVE_PHOTOS).map(([id, photo]) => [id, photo.stageTint]),
    ),
  );

  useEffect(() => {
    let cancelled = false;
    Promise.all(
      Object.entries(ABOUT_R8_LIVE_PHOTOS).map(([id, photo]) =>
        extractDominantColor(photo.src)
          .then((hex) => ({ id, hex }))
          .catch(() => ({ id, hex: photo.stageTint })),
      ),
    ).then((results) => {
      if (cancelled) return;
      setLivePhotoColors((prev) => {
        const next = { ...prev };
        for (const { id, hex } of results) {
          const [r, g, b] = parseHex(hex);
          const [, s] = rgbToHsl(r, g, b);
          if (s >= 0.22) next[id] = hex;
        }
        return next;
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Preload live photos so hover reveal is instant with zero flash
  useEffect(() => {
    Object.values(ABOUT_R8_LIVE_PHOTOS).forEach((photo) => {
      const img = new Image();
      img.src = photo.src;
    });
  }, []);

  useEffect(() => {
    const sync = () => setIsDark(document.documentElement.getAttribute("data-theme") === "dark");
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);

  useEffect(() => {
    setInspectedIdx(null);
  }, [variant]);

  const equippedTrack = tracks[selectedIdx] ?? tracks[0];
  const inspectedTrack = inspectedIdx !== null ? (tracks[inspectedIdx] ?? null) : null;
  const focusTrack = inspectedTrack ?? equippedTrack;
  const focusLivePhoto = focusTrack ? ABOUT_R8_LIVE_PHOTOS[focusTrack.id] : undefined;

  const isInspecting = inspectedTrack !== null;
  const [stageOffsetFloat, setStageOffsetFloat] = useState(0); // continuous track offset from selectedIdx
  const [stageDragging, setStageDragging] = useState(false);
  const stageInMotion = variant === "j" && (stageDragging || Math.abs(stageOffsetFloat) > 0.02);
  const livePlateOpen = !stageInMotion && isInspecting && Boolean(inspectedTrack?.photographed);
  const inspectingRealPhoto = livePlateOpen && Boolean(focusLivePhoto);

  // Chromatic lighting: shifts smoothly between equipped album cover and hovered live photo
  const activeFallbackHex = inspectingRealPhoto && focusLivePhoto
    ? focusLivePhoto.stageTint
    : (FALLBACK_TINTS[focusTrack.id] ?? "#6D56B8");

  const activeExtractedHex = inspectingRealPhoto && focusLivePhoto
    ? (livePhotoColors[focusTrack.id] ?? focusLivePhoto.stageTint)
    : (coverColorMap[focusTrack.id] ?? activeFallbackHex);

  const accentRgb = useMemo(
    () => adaptColor(activeExtractedHex, activeFallbackHex, isDark),
    [activeExtractedHex, activeFallbackHex, isDark],
  );

  const equippedFallbackHex = FALLBACK_TINTS[equippedTrack.id] ?? "#6D56B8";
  const equippedExtractedHex = coverColorMap[equippedTrack.id] ?? equippedFallbackHex;
  const equippedRgb = useMemo(
    () => adaptColor(equippedExtractedHex, equippedFallbackHex, isDark),
    [equippedExtractedHex, equippedFallbackHex, isDark],
  );

  // Sync live color up to AboutDirectionH -> AboutAmbientField full-page visualizer
  useEffect(() => {
    onAccentHexChange?.(rgbToHex(accentRgb));
  }, [accentRgb, onAccentHexChange]);

  const rootStyle = useMemo(
    () =>
      ({
        "--r9-accent": rgbCss(accentRgb, 1),
        "--r9-accent-strong": rgbCss(accentRgb, isDark ? 0.94 : 0.9),
        "--r9-accent-mid": rgbCss(accentRgb, isDark ? 0.42 : 0.34),
        "--r9-accent-soft": rgbCss(accentRgb, isDark ? 0.22 : 0.14),
        "--r9-accent-tint": rgbCss(accentRgb, isDark ? 0.14 : 0.085),
        "--r9-equipped": rgbCss(equippedRgb, 1),
      }) as CSSProperties,
    [accentRgb, equippedRgb, isDark],
  );

  // ── Concept I: tocTrail springs for borderless Zune tracklist ──
  const rowIRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const equippedDotIRef = useRef<HTMLSpanElement | null>(null);
  const equippedTrailIRef = useRef<ReturnType<typeof createTocTrail> | null>(null);
  const focusBarIRef = useRef<HTMLSpanElement | null>(null);
  const focusTrailIRef = useRef<ReturnType<typeof createTocTrail> | null>(null);

  useEffect(() => {
    if (variant !== "i") return;
    const dot = equippedDotIRef.current;
    const bar = focusBarIRef.current;
    if (!dot || !bar) return;
    const dotTrail = createTocTrail(dot);
    const barTrail = createTocTrail(bar);
    equippedTrailIRef.current = dotTrail;
    focusTrailIRef.current = barTrail;

    const place = (animate: boolean) => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const eqRow = rowIRefs.current[selectedIdxRef.current];
      if (eqRow) {
        const y = Math.round(eqRow.offsetTop + eqRow.offsetHeight / 2 - 3);
        dotTrail.moveTo(0, y, animate && !reduced);
      }
      const fRow = rowIRefs.current[inspectedIdxRef.current ?? selectedIdxRef.current];
      if (fRow) {
        bar.style.height = `${fRow.offsetHeight}px`;
        barTrail.moveTo(0, fRow.offsetTop, animate && !reduced);
      }
    };
    place(false);
    const onResize = () => place(false);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      dotTrail.destroy();
      barTrail.destroy();
      equippedTrailIRef.current = null;
      focusTrailIRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant]);

  useEffect(() => {
    if (variant !== "i") return;
    const dotTrail = equippedTrailIRef.current;
    const eqRow = rowIRefs.current[selectedIdx];
    if (dotTrail && eqRow) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const y = Math.round(eqRow.offsetTop + eqRow.offsetHeight / 2 - 3);
      dotTrail.moveTo(0, y, !reduced);
    }
  }, [variant, selectedIdx]);

  useEffect(() => {
    if (variant !== "i") return;
    const bar = focusBarIRef.current;
    const barTrail = focusTrailIRef.current;
    const fRow = rowIRefs.current[inspectedIdx ?? selectedIdx];
    if (bar && barTrail && fRow) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      bar.style.height = `${fRow.offsetHeight}px`;
      barTrail.moveTo(0, fRow.offsetTop, !reduced);
    }
  }, [variant, inspectedIdx, selectedIdx]);

  // ── Concept J: Direct-Manipulation Grab-Drag-Flick Cover Stage Physics ──
  const stageDragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    lastX: number;
    lastT: number;
    velTracksPerSec: number;
    moved: boolean;
    offset: number;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    lastX: 0,
    lastT: 0,
    velTracksPerSec: 0,
    moved: false,
    offset: 0,
  });
  const stageAnimRafRef = useRef<number>(0);

  // Concept J mini-sleeve gliding underline bar (zero ticks, zero brackets)
  const stripJRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const stripJBarRef = useRef<HTMLSpanElement | null>(null);
  const stripJTrailRef = useRef<ReturnType<typeof createTocTrail> | null>(null);

  useEffect(() => {
    if (variant !== "j") return;
    const bar = stripJBarRef.current;
    if (!bar) return;
    const trail = createTocTrail(bar);
    stripJTrailRef.current = trail;

    const place = (animate: boolean) => {
      const tile = stripJRefs.current[inspectedIdxRef.current ?? selectedIdxRef.current];
      if (!tile) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      bar.style.width = `${tile.offsetWidth}px`;
      trail.moveTo(tile.offsetLeft, 0, animate && !reduced);
    };
    place(false);
    const onResize = () => place(false);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      trail.destroy();
      stripJTrailRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant]);

  useEffect(() => {
    if (variant !== "j") return;
    const bar = stripJBarRef.current;
    const trail = stripJTrailRef.current;
    const tile = stripJRefs.current[inspectedIdx ?? selectedIdx];
    if (!bar || !trail || !tile) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    bar.style.width = `${tile.offsetWidth}px`;
    trail.moveTo(tile.offsetLeft, 0, !reduced);
  }, [variant, inspectedIdx, selectedIdx]);

  // Cleanup Concept J spring RAF on unmount
  useEffect(() => {
    return () => {
      if (stageAnimRafRef.current) cancelAnimationFrame(stageAnimRafRef.current);
      if (externalPointerRef?.current) {
        externalPointerRef.current.active = false;
        externalPointerRef.current.boost = 0;
      }
    };
  }, [externalPointerRef]);

  const STAGE_SLOT_PX = 152;

  const stopStageSpring = useCallback(() => {
    if (stageAnimRafRef.current) {
      cancelAnimationFrame(stageAnimRafRef.current);
      stageAnimRafRef.current = 0;
    }
  }, []);

  const runStageSpringTo = useCallback(
    (startOffset: number, targetSteps: number, initialVel: number) => {
      stopStageSpring();
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const finish = () => {
        stageDragRef.current.offset = 0;
        setStageOffsetFloat(0);
        if (targetSteps !== 0) {
          const count = tracks.length;
          const nextIdx = (((selectedIdx + targetSteps) % count) + count) % count;
          onSelectTrack(nextIdx, { autoplay: isPlaying });
          playUiSound("confirm");
        }
      };

      if (reduced) {
        finish();
        return;
      }

      // Critically damped spring toward targetSteps
      let x = startOffset;
      let v = initialVel;
      const omega = 17.5;
      let lastMs = performance.now();

      const tick = (now: number) => {
        const dt = Math.min(0.034, Math.max(0.004, (now - lastMs) / 1000));
        lastMs = now;
        const disp = x - targetSteps;
        const exp = Math.exp(-omega * dt);
        const nextDisp = (disp + (v + omega * disp) * dt) * exp;
        v = (v - omega * (v + omega * disp) * dt) * exp;
        x = targetSteps + nextDisp;
        stageDragRef.current.offset = x;
        setStageOffsetFloat(x);

        if (Math.abs(nextDisp) < 0.004 && Math.abs(v) < 0.04) {
          stageAnimRafRef.current = 0;
          finish();
          return;
        }
        stageAnimRafRef.current = requestAnimationFrame(tick);
      };
      stageAnimRafRef.current = requestAnimationFrame(tick);
    },
    [isPlaying, onSelectTrack, selectedIdx, stopStageSpring, tracks.length],
  );

  const onStagePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      stopStageSpring();
      setInspectedIdx(null);
      e.currentTarget.setPointerCapture(e.pointerId);
      const st = stageDragRef.current;
      st.active = true;
      st.pointerId = e.pointerId;
      st.startX = e.clientX;
      st.lastX = e.clientX;
      st.lastT = performance.now();
      st.velTracksPerSec = 0;
      st.moved = false;
      setStageDragging(true);

      if (externalPointerRef) {
        externalPointerRef.current = {
          clientX: e.clientX,
          clientY: e.clientY,
          active: true,
          boost: 1.35,
        };
      }
    },
    [externalPointerRef, stopStageSpring],
  );

  const onStagePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const st = stageDragRef.current;
      if (!st.active) return;

      if (externalPointerRef) {
        externalPointerRef.current = {
          clientX: e.clientX,
          clientY: e.clientY,
          active: true,
          boost: 1.4,
        };
      }

      const now = performance.now();
      const dt = Math.max(0.004, (now - st.lastT) / 1000);
      const dxStep = e.clientX - st.lastX;
      const totalDx = e.clientX - st.startX;
      if (Math.abs(totalDx) > 5) st.moved = true;

      // Dragging left advances forward (+offset), dragging right moves backward (-offset)
      const instVel = (-dxStep / STAGE_SLOT_PX) / dt;
      st.velTracksPerSec = st.velTracksPerSec * 0.6 + instVel * 0.4;
      st.lastX = e.clientX;
      st.lastT = now;

      const nextOffset = Math.max(-2.6, Math.min(2.6, -totalDx / STAGE_SLOT_PX));
      st.offset = nextOffset;
      setStageOffsetFloat(nextOffset);
    },
    [externalPointerRef],
  );

  const onStagePointerUp = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const st = stageDragRef.current;
      if (!st.active) return;
      st.active = false;
      setStageDragging(false);

      if (externalPointerRef?.current) {
        externalPointerRef.current.active = false;
        externalPointerRef.current.boost = 0;
      }

      if (!st.moved) {
        // Clean click without drag: let clicked cover button handle it
        st.offset = 0;
        setStageOffsetFloat(0);
        return;
      }

      void e;
      // Project flick inertia to pick nearest discrete track (-2..+2)
      dragSuppressUntilRef.current = performance.now() + 450;
      setInspectedIdx(null);
      const projected = st.offset + st.velTracksPerSec * 0.16;
      const targetSteps = Math.max(-2, Math.min(2, Math.round(projected)));
      runStageSpringTo(st.offset, targetSteps, st.velTracksPerSec);
    },
    [externalPointerRef, runStageSpringTo],
  );

  // Unified pointer-enter & click handlers for tracks
  const handleTrackEnter = useCallback((idx: number, e: ReactPointerEvent) => {
    if (e.pointerType === "touch") return;
    if (stageDragRef.current.active) return;
    if (performance.now() < dragSuppressUntilRef.current) return;
    setInspectedIdx(idx);
  }, []);

  const handleTrackClick = useCallback(
    (idx: number) => {
      const isCoarse =
        typeof window !== "undefined" &&
        window.matchMedia("(hover: none), (pointer: coarse)").matches;
      const track = tracks[idx];
      if (isCoarse && track?.photographed) {
        if (inspectedIdx === idx && selectedIdx === idx) {
          onTogglePlay();
        } else {
          setInspectedIdx(idx);
          onSelectTrack(idx, { autoplay: isPlaying });
        }
        return;
      }
      onSelectTrack(idx, { autoplay: true });
    },
    [inspectedIdx, isPlaying, onSelectTrack, onTogglePlay, selectedIdx, tracks],
  );

  // Compute live Zune header track during Concept J drag
  const draggedPreviewIdx = useMemo(() => {
    if (variant !== "j" || (!stageDragging && Math.abs(stageOffsetFloat) < 0.05)) return null;
    const count = tracks.length;
    return (((selectedIdx + Math.round(stageOffsetFloat)) % count) + count) % count;
  }, [variant, stageDragging, stageOffsetFloat, selectedIdx, tracks.length]);

  const headerTrack =
    draggedPreviewIdx !== null ? (tracks[draggedPreviewIdx] ?? focusTrack) : focusTrack;

  // ════════════════════════════════════════════════════════════════════════
  // CONCEPT I (?player=i): Zune Inspect Index
  // r8 G editorial base (zero brackets/ticks) + Zune kinetic header + weighted drag ribbon
  // ════════════════════════════════════════════════════════════════════════
  if (variant === "i") {
    return (
      <div
        className="r9-root r9-i"
        style={rootStyle}
        data-playing={isPlaying ? "true" : "false"}
        data-inspecting={isInspecting ? "true" : "false"}
        data-live-open={livePlateOpen ? "true" : "false"}
        onPointerLeave={() => setInspectedIdx(null)}
      >
        {/* Zune Kinetic Header Band (Georgia display title + Metro edge bleed + quiet 3-dot visualizer dial) */}
        <div className="r9-zune-head">
          <div className="r9-zune-title-mask">
            <p key={headerTrack.id} className="r9-zune-title">
              {headerTrack.title}
            </p>
          </div>
          <div className="r9-zune-subrow">
            <p key={`art-${headerTrack.id}`} className="r9-zune-artist">
              <span>{headerTrack.artist}</span>
            </p>
            <AmbientStrengthControl
              value={ambientStrength}
              onChange={onAmbientStrengthChange}
            />
          </div>
        </div>

        {/* Two-Column Editorial Body (Fixed-height frameless specimen left + borderless Zune index right) */}
        <div className="r9-i-body">
          <div className="r9-i-stage">
            <button
              type="button"
              className="r9-i-cover-btn"
              data-receded={livePlateOpen ? "true" : "false"}
              aria-label={isPlaying ? `Pause ${equippedTrack.title}` : `Play ${equippedTrack.title}`}
              onClick={() => {
                if (livePlateOpen) setInspectedIdx(null);
                else onTogglePlay();
              }}
            >
              <img
                src={isInspecting && !livePlateOpen ? focusTrack.cover : equippedTrack.cover}
                alt=""
                loading="eager"
                decoding="sync"
                className="r9-cover-img"
              />
            </button>

            <div className="r9-i-plate-layer" data-open={livePlateOpen ? "true" : "false"}>
              <FramelessLivePlate
                track={focusTrack}
                livePhoto={focusLivePhoto}
                accentRgb={accentRgb}
                isDark={isDark}
                open={livePlateOpen}
                className="r9-plate--index"
              />
            </div>
          </div>

          {/* Right Borderless Zune Tracklist (zero dividers, zero numbers, zero brackets) */}
          <div
            className="r9-i-list"
            role="listbox"
            aria-label="Favorite tracks"
            onPointerLeave={() => setInspectedIdx(null)}
          >
            <span
              ref={focusBarIRef}
              className="r9-i-focus-bar"
              data-visible={isInspecting ? "true" : "false"}
              aria-hidden="true"
            />
            <span
              ref={equippedDotIRef}
              className="r9-i-equipped-dot"
              data-playing={isPlaying ? "true" : "false"}
              aria-hidden="true"
            />

            {tracks.map((track, idx) => {
              const isEquipped = idx === selectedIdx;
              const isFocused = idx === inspectedIdx;
              const hasLive = Boolean(ABOUT_R8_LIVE_PHOTOS[track.id]);
              return (
                <button
                  key={track.id}
                  ref={(el) => {
                    rowIRefs.current[idx] = el;
                  }}
                  type="button"
                  role="option"
                  aria-selected={isEquipped}
                  className="r9-i-row"
                  data-equipped={isEquipped ? "true" : "false"}
                  data-focused={isFocused ? "true" : "false"}
                  data-dimmed={isInspecting && !isFocused && !isEquipped ? "true" : "false"}
                  onPointerEnter={(e) => handleTrackEnter(idx, e)}
                  onFocus={() => setInspectedIdx(idx)}
                  onBlur={() => setInspectedIdx(null)}
                  onClick={() => handleTrackClick(idx)}
                >
                  <span className="r9-i-row-title">
                    <span>{track.title}</span>
                    {isEquipped && isPlaying ? <PlayingBars playing /> : null}
                  </span>
                  <span className="r9-i-row-right">
                    <span className="r9-i-row-artist">{track.artist}</span>
                    <span
                      className="r9-photo-dot"
                      data-state={
                        !track.photographed ? "none" : hasLive ? "live" : "pending"
                      }
                      aria-hidden="true"
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Weighted Tactile Kinetic Scrub Ribbon + Bare Editorial Transport */}
        <div className="r9-i-deck">
          <div className="r9-transport" role="group" aria-label="Playback controls">
            <button
              type="button"
              className="r9-bare-btn"
              aria-label="Previous track"
              onClick={() => onStepTrack(-1)}
            >
              <PrevGlyph />
            </button>
            <button
              type="button"
              className="r9-bare-btn r9-bare-btn--play"
              data-playing={isPlaying ? "true" : "false"}
              aria-label={isPlaying ? `Pause ${equippedTrack.title}` : `Play ${equippedTrack.title}`}
              onClick={onTogglePlay}
            >
              <PlayGlyph playing={isPlaying} />
            </button>
            <button
              type="button"
              className="r9-bare-btn"
              aria-label="Next track"
              onClick={() => onStepTrack(1)}
            >
              <NextGlyph />
            </button>
          </div>

          <KineticScrubRibbon
            visibleProgress={visibleProgress}
            elapsedSec={elapsedSec}
            durationSec={durationSec}
            onSeek={onSeek}
            onScrubStart={onScrubStart}
            onScrubMove={onScrubMove}
            onScrubEnd={onScrubEnd}
            onStepTrack={onStepTrack}
          />
        </div>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════
  // CONCEPT J (?player=j): Tactile Zune Stage
  // Direct grab-drag-flick Cover Carousel + Zune parallax typography + TP-7 rotary catch-scrub
  // ════════════════════════════════════════════════════════════════════════
  const count = tracks.length;
  const visibleOffsets = [-2, -1, 0, 1, 2];

  return (
    <div
      className="r9-root r9-j"
      style={rootStyle}
      data-playing={isPlaying ? "true" : "false"}
      data-inspecting={isInspecting ? "true" : "false"}
      data-live-open={livePlateOpen ? "true" : "false"}
      data-dragging={stageDragging ? "true" : "false"}
      onPointerLeave={() => {
        if (!stageDragRef.current.active) setInspectedIdx(null);
      }}
    >
      {/* Zune 4.0 Overscan Parallax Header (glides smoothly at 0.35x parallax as you drag the stage) */}
      <div className="r9-zune-head r9-zune-head--stage">
        <div className="r9-zune-title-mask">
          <p
            key={stageDragging ? "dragging-title" : headerTrack.id}
            className="r9-zune-title r9-zune-title--large"
            style={{
              transform:
                Math.abs(stageOffsetFloat) > 0.002
                  ? `translate3d(${Math.max(-10, Math.min(22, -(stageOffsetFloat - Math.round(stageOffsetFloat)) * 26)).toFixed(1)}px, 0, 0)`
                  : undefined,
            }}
          >
            {headerTrack.title}
          </p>
        </div>
        <div className="r9-zune-subrow">
          <p key={`art-j-${headerTrack.id}`} className="r9-zune-artist">
            <span>{headerTrack.artist}</span>
            {isPlaying && headerTrack.id === equippedTrack.id ? (
              <PlayingBars playing />
            ) : null}
          </p>
          <AmbientStrengthControl
            value={ambientStrength}
            onChange={onAmbientStrengthChange}
          />
        </div>
      </div>

      {/* Grab, Drag & Flick Direct-Manipulation Cover Stage (0px layout shift on hover reveal) */}
      <div
        className="r9-j-stage"
        role="listbox"
        aria-label="Drag or flick covers to switch tracks"
        onPointerDown={onStagePointerDown}
        onPointerMove={onStagePointerMove}
        onPointerUp={onStagePointerUp}
        onPointerCancel={onStagePointerUp}
      >
        <div className="r9-j-carousel" data-parted={livePlateOpen ? "true" : "false"}>
          {visibleOffsets.map((baseOffset) => {
            const idx = (((selectedIdx + baseOffset) % count) + count) % count;
            const track = tracks[idx];
            if (!track) return null;
            const rel = baseOffset - stageOffsetFloat;
            const absRel = Math.abs(rel);
            const isCenter = baseOffset === 0 && Math.abs(stageOffsetFloat) < 0.35;
            const partPush = livePlateOpen ? (rel < 0 ? -56 : rel > 0 ? 56 : 0) : 0;
            const tx = rel * STAGE_SLOT_PX + partPush;
            const scale = Math.max(0.68, 1 - absRel * 0.145);
            const opacity = livePlateOpen
              ? Math.max(0.08, (1 - absRel * 0.34) * 0.22)
              : Math.max(0, 1 - absRel * 0.36);
            const zIndex = Math.round(20 - absRel * 6);

            return (
              <div
                key={`${track.id}-${baseOffset}`}
                className="r9-j-slot"
                data-center={isCenter ? "true" : "false"}
                style={{
                  transform: `translate3d(calc(-50% + ${tx.toFixed(1)}px), -50%, 0) scale(${scale.toFixed(3)})`,
                  opacity: Number(opacity.toFixed(3)),
                  zIndex,
                }}
              >
                <button
                  type="button"
                  role="option"
                  aria-selected={idx === selectedIdx}
                  aria-label={`${track.title} by ${track.artist}`}
                  className="r9-j-sleeve"
                  onPointerEnter={(e) => handleTrackEnter(idx, e)}
                  onFocus={() => setInspectedIdx(idx)}
                  onBlur={() => setInspectedIdx(null)}
                  onClick={() => {
                    if (stageDragRef.current.moved) return;
                    handleTrackClick(idx);
                  }}
                >
                  <img
                    src={track.cover}
                    alt=""
                    loading="eager"
                    decoding="sync"
                    draggable={false}
                    className="r9-cover-img"
                  />
                </button>
              </div>
            );
          })}
        </div>

        {/* Center Frameless Live Concert Photo Reveal (0px shift, zero brackets/ticks) */}
        <div
          className="r9-j-plate-layer"
          data-open={livePlateOpen ? "true" : "false"}
          onClick={() => {
            if (livePlateOpen) setInspectedIdx(null);
          }}
        >
          <FramelessLivePlate
            track={focusTrack}
            livePhoto={focusLivePhoto}
            accentRgb={accentRgb}
            isDark={isDark}
            open={livePlateOpen}
            className="r9-plate--stage"
          />
        </div>
      </div>

      {/* Tactile Transport Row: TP-7/iPod Rotary Catch-Scrub Dial + Bare Controls + Sleek Ribbon */}
      <div className="r9-j-controls">
        <RotaryCatchDial
          visibleProgress={visibleProgress}
          elapsedSec={elapsedSec}
          durationSec={durationSec}
          isPlaying={isPlaying}
          onScrubStart={onScrubStart}
          onScrubMove={onScrubMove}
          onScrubEnd={onScrubEnd}
          onSeek={onSeek}
        />

        <div className="r9-transport" role="group" aria-label="Playback controls">
          <button
            type="button"
            className="r9-bare-btn"
            aria-label="Previous track"
            onClick={() => onStepTrack(-1)}
          >
            <PrevGlyph />
          </button>
          <button
            type="button"
            className="r9-bare-btn r9-bare-btn--play"
            data-playing={isPlaying ? "true" : "false"}
            aria-label={isPlaying ? `Pause ${equippedTrack.title}` : `Play ${equippedTrack.title}`}
            onClick={onTogglePlay}
          >
            <PlayGlyph playing={isPlaying} />
          </button>
          <button
            type="button"
            className="r9-bare-btn"
            aria-label="Next track"
            onClick={() => onStepTrack(1)}
          >
            <NextGlyph />
          </button>
        </div>

        <KineticScrubRibbon
          visibleProgress={visibleProgress}
          elapsedSec={elapsedSec}
          durationSec={durationSec}
          onSeek={onSeek}
          onScrubStart={onScrubStart}
          onScrubMove={onScrubMove}
          onScrubEnd={onScrubEnd}
          onStepTrack={onStepTrack}
        />
      </div>

      {/* 9-Track Frameless Mini-Sleeve Hover Strip (instant hover inspection for all 9 artists, zero ticks/brackets) */}
      <div
        className="r9-j-strip"
        role="tablist"
        aria-label="Browse all tracks"
        onPointerLeave={() => setInspectedIdx(null)}
      >
        {tracks.map((track, idx) => {
          const isEquipped = idx === selectedIdx;
          const isFocused = idx === inspectedIdx;
          const hasLive = Boolean(ABOUT_R8_LIVE_PHOTOS[track.id]);
          return (
            <button
              key={track.id}
              ref={(el) => {
                stripJRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isEquipped}
              aria-label={`${track.title} by ${track.artist}`}
              className="r9-j-mini"
              data-equipped={isEquipped ? "true" : "false"}
              data-focused={isFocused ? "true" : "false"}
              data-has-photo={hasLive ? "true" : "false"}
              onPointerEnter={(e) => handleTrackEnter(idx, e)}
              onFocus={() => setInspectedIdx(idx)}
              onBlur={() => setInspectedIdx(null)}
              onClick={() => handleTrackClick(idx)}
            >
              <span className="r9-j-mini-frame">
                <img
                  src={track.cover}
                  alt=""
                  loading="eager"
                  decoding="sync"
                  draggable={false}
                  className="r9-cover-img"
                />
              </span>
              <span
                className="r9-j-mini-dot"
                data-equipped={isEquipped ? "true" : "false"}
                aria-hidden="true"
              />
            </button>
          );
        })}
        <span
          ref={stripJBarRef}
          className="r9-j-strip-bar"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
