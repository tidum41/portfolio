"use client";

import "./AboutPlayerR8.css";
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
import { albums as CD_ALBUMS, type Album } from "@/components/embeds/cd-player/data/albums";
import { useAlbumColors } from "@/components/embeds/cd-player/hooks/useAlbumColors";
import { extractDominantColor } from "@/components/embeds/cd-player/utils/colorExtractor";
import type { AboutDTrack } from "@/lib/aboutDirectionD";
import { ABOUT_R8_LIVE_PHOTOS, type AboutR8LivePhoto } from "@/lib/aboutR8LivePhotos";

export type R8PlayerVariant = "f" | "g" | "h";

export interface AboutPlayerR8Props {
  variant: R8PlayerVariant;
  visible: boolean;
  tracks: readonly AboutDTrack[];
  selectedIdx: number;
  isPlaying: boolean;
  visibleProgress: number;
  elapsedSec: number;
  durationSec: number;
  showTime: boolean;
  analyserRef: RefObject<AnalyserNode | null>;
  onSelectTrack: (idx: number, opts?: { autoplay?: boolean }) => void;
  onTogglePlay: () => void;
  onStepTrack: (delta: 1 | -1) => void;
  onSeek: (ratio: number) => void;
  onScrubStart: (ratio: number) => void;
  onScrubMove: (ratio: number) => void;
  onScrubEnd: (ratio: number) => void;
}

type RGB = [number, number, number];

/**
 * Calibrated chromatic anchor hints for covers whose dominant pixels quantize near
 * black/white. Slightly boosted over r7 so Track 1 ("Flash in the Pan") and light
 * covers read crisply on #FBFBFB while staying faithful to each sleeve's palette.
 */
const FALLBACK_TINTS: Record<string, string> = {
  "1": "#6D56B8", // Jane Remover - Flash in the Pan (richer night indigo-violet)
  "2": "#5A9B89", // Bladee - Noblest Strive (crisp sage-emerald)
  "3": "#6F7F94", // Ecco2K - Calcium (cool silver-slate)
  "4": "#CC4E2E", // The Marías - Jupiter (warm ember vermilion)
  "5": "#5E84CC", // yeule - dazies (luminous periwinkle)
  "6": "#5379C4", // Yung Lean & Bladee - Hennessy & Sailor Moon (cobalt)
  "7": "#BC6062", // Joji - Can't Get Over You (warm terracotta-rose)
  "8": "#8E4567", // Playboi Carti - Lean 4 Real (noir plum)
  "9": "#C48A3E", // keshi - B.Y.S. (golden-hour amber)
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

/**
 * Theme-aware color adaptation (boosted slightly over r7 so light & dark covers
 * like Track 1 "Flash in the Pan" cast clear colored halftone on #FBFBFB light ground).
 */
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
    const nextL = Math.max(0.56, Math.min(0.76, l < 0.54 ? l + 0.24 : l));
    const nextS = s > 0.08 ? Math.max(0.42, Math.min(0.84, s * 1.2)) : 0.18;
    return hslToRgb(h, nextS, nextL);
  }
  const nextL = Math.max(0.35, Math.min(0.52, l > 0.54 ? 0.47 : l < 0.34 ? 0.41 : l));
  const nextS = s > 0.08 ? Math.max(0.42, Math.min(0.82, s * 1.22)) : 0.18;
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

/** Minimal 4-corner viewfinder glyph (no clunky camera clip-art, echoes Fujifilm/GT7 brackets). */
function ViewfinderMiniGlyph({ hasPhoto }: { hasPhoto: boolean }) {
  return (
    <svg
      className="r8-vf-glyph"
      width="12"
      height="12"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2 5V2.6C2 2.27 2.27 2 2.6 2H5M9 2H11.4C11.73 2 12 2.27 12 2.6V5M12 9V11.4C12 11.73 11.73 12 11.4 12H9M5 12H2.6C2.27 12 2 11.73 2 11.4V9"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      {hasPhoto ? (
        <circle cx="7" cy="7" r="1.45" fill="currentColor" />
      ) : (
        <rect x="5.9" y="5.9" width="2.2" height="2.2" rx="0.4" stroke="currentColor" strokeWidth="1" />
      )}
    </svg>
  );
}

/** Quiet 3-bar optical playing bars (pure geometry, zero text). */
function PlayingBars({ playing }: { playing: boolean }) {
  return (
    <span className="r8-eq-bars" data-playing={playing ? "true" : "false"} aria-hidden="true">
      <span className="r8-eq-bar" />
      <span className="r8-eq-bar" />
      <span className="r8-eq-bar" />
    </span>
  );
}

/**
 * Shared single-canvas Colored Halftone + TouchDesigner Engine for Round 8.
 * Evolved from r7:
 *  - Boosted chromatic readability on #FBFBFB light ground (incl. Track 1 "Flash in the Pan")
 *  - Smooth 280ms RGB lerp between equipped album art and hovered live photo stage lighting
 *  - Subtle TD flow modulation when inspecting a live photo (`inspectingPhoto`)
 *  - Strictly static eased pointer gravitational lens — ZERO outward ripples
 *  - Single canvas, DPR <= 2, IntersectionObserver + visibilitychange gating, reduced-motion static frame
 */
function HalftoneStageCanvas({
  mode,
  extractedHex,
  fallbackHex,
  isPlaying,
  inspectingPhoto,
  focalBiasX = 0,
  visible,
  analyserRef,
  hostRef,
  focusSizeRef,
  epoch,
}: {
  mode: "silk" | "bloom" | "orbital";
  extractedHex: string;
  fallbackHex: string;
  isPlaying: boolean;
  inspectingPhoto: boolean;
  focalBiasX?: number;
  visible: boolean;
  analyserRef: RefObject<AnalyserNode | null>;
  hostRef: RefObject<HTMLElement | null>;
  focusSizeRef?: RefObject<{ w: number; h: number }>;
  epoch: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentRgbRef = useRef<RGB>(parseHex(fallbackHex));
  const fromRgbRef = useRef<RGB>(parseHex(fallbackHex));
  const targetRgbRef = useRef<RGB>(parseHex(fallbackHex));
  const lerpStartRef = useRef<number>(0);
  const darkRef = useRef<boolean>(false);

  const pointerTargetRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const pointerSmoothRef = useRef<{ x: number; y: number; presence: number }>({
    x: 0,
    y: 0,
    presence: 0,
  });

  const FB_W = 36;
  const FB_H = 20;
  const feedbackRef = useRef<Float32Array>(new Float32Array(FB_W * FB_H));

  const freqBufRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const timeBufRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const smoothRmsRef = useRef<number>(0);
  const smoothBassRef = useRef<number>(0);
  const smoothMidRef = useRef<number>(0);
  const playEnergyRef = useRef<number>(0);
  const inspectEnergyRef = useRef<number>(0);
  const biasXSmoothRef = useRef<number>(0);
  const pulseRef = useRef<number>(0);

  useEffect(() => {
    if (epoch > 0) pulseRef.current = 1;
  }, [epoch]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const readDark = () =>
      document.documentElement.getAttribute("data-theme") === "dark";
    const reducedMotion = () =>
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    darkRef.current = readDark();
    const adapted = adaptColor(extractedHex, fallbackHex, darkRef.current);

    if (lerpStartRef.current === 0) {
      currentRgbRef.current = adapted;
      fromRgbRef.current = adapted;
      targetRgbRef.current = adapted;
      lerpStartRef.current = -1;
    } else {
      fromRgbRef.current = [...currentRgbRef.current] as RGB;
      targetRgbRef.current = adapted;
      lerpStartRef.current = reducedMotion() ? -1 : performance.now();
      if (reducedMotion()) currentRgbRef.current = adapted;
    }

    let inView = true;
    let tabVisible = document.visibilityState !== "hidden";
    let rafId = 0;
    let lastDraw = 0;
    let simTime = 0;

    const onPointerMove = (e: globalThis.PointerEvent) => {
      if (e.pointerType === "touch") return;
      const rect = canvas.getBoundingClientRect();
      pointerTargetRef.current.x = e.clientX - rect.left;
      pointerTargetRef.current.y = e.clientY - rect.top;
      pointerTargetRef.current.active = true;
      if (!rafId && inView && tabVisible && visible && !reducedMotion()) {
        rafId = requestAnimationFrame(loop);
      }
    };
    const onPointerLeave = () => {
      pointerTargetRef.current.active = false;
    };

    host.addEventListener("pointermove", onPointerMove, { passive: true });
    host.addEventListener("pointerleave", onPointerLeave, { passive: true });

    const sampleAudio = (dtSec: number) => {
      let rms = 0;
      let bass = 0;
      let mid = 0;
      const analyser = analyserRef.current;

      if (isPlaying && visible && !reducedMotion()) {
        if (analyser) {
          if (!timeBufRef.current || timeBufRef.current.length !== analyser.fftSize) {
            timeBufRef.current = new Uint8Array(new ArrayBuffer(analyser.fftSize));
          }
          if (!freqBufRef.current || freqBufRef.current.length !== analyser.frequencyBinCount) {
            freqBufRef.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
          }
          analyser.getByteTimeDomainData(timeBufRef.current);
          analyser.getByteFrequencyData(freqBufRef.current);

          let sumSq = 0;
          const tBuf = timeBufRef.current;
          for (let i = 0; i < tBuf.length; i++) {
            const v = (tBuf[i] - 128) / 128;
            sumSq += v * v;
          }
          rms = Math.sqrt(sumSq / tBuf.length);

          const fBuf = freqBufRef.current;
          let bSum = 0;
          const bEnd = Math.min(12, fBuf.length);
          for (let i = 1; i < bEnd; i++) bSum += fBuf[i];
          bass = bEnd > 1 ? bSum / ((bEnd - 1) * 255) : 0;

          let mSum = 0;
          const mStart = Math.min(12, fBuf.length);
          const mEnd = Math.min(48, fBuf.length);
          for (let i = mStart; i < mEnd; i++) mSum += fBuf[i];
          mid = mEnd > mStart ? mSum / ((mEnd - mStart) * 255) : 0;
        }

        const floorBeat =
          0.11 + 0.05 * Math.sin(simTime * 3.1) + 0.03 * Math.sin(simTime * 5.7 + 1.1);
        rms = Math.max(rms, floorBeat);
        bass = Math.max(bass, 0.24 + 0.14 * Math.sin(simTime * 2.6));
        mid = Math.max(mid, 0.18 + 0.1 * Math.cos(simTime * 3.8));
      }

      const alpha = Math.min(1, dtSec * 8.5);
      smoothRmsRef.current += (rms - smoothRmsRef.current) * alpha;
      smoothBassRef.current += (bass - smoothBassRef.current) * alpha;
      smoothMidRef.current += (mid - smoothMidRef.current) * alpha;

      playEnergyRef.current += ((isPlaying ? 1 : 0) - playEnergyRef.current) * Math.min(1, dtSec * 4.5);
      inspectEnergyRef.current +=
        ((inspectingPhoto ? 1 : 0) - inspectEnergyRef.current) * Math.min(1, dtSec * 6.5);
      biasXSmoothRef.current += (focalBiasX - biasXSmoothRef.current) * Math.min(1, dtSec * 6.5);
      pulseRef.current *= Math.pow(0.08, dtSec);
      if (pulseRef.current < 0.004) pulseRef.current = 0;
    };

    const drawFrame = (now: number, dtSec: number) => {
      const parent = canvas.parentElement;
      if (!parent) return false;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      if (w <= 0 || h <= 0) return false;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }

      let colorLerping = false;
      if (lerpStartRef.current > 0) {
        const p = Math.min(1, (now - lerpStartRef.current) / 280);
        const e = p * (2 - p);
        const f = fromRgbRef.current;
        const tgt = targetRgbRef.current;
        currentRgbRef.current = [
          f[0] + (tgt[0] - f[0]) * e,
          f[1] + (tgt[1] - f[1]) * e,
          f[2] + (tgt[2] - f[2]) * e,
        ];
        if (p < 1) colorLerping = true;
        else lerpStartRef.current = -1;
      }

      const pt = pointerTargetRef.current;
      const ps = pointerSmoothRef.current;
      const pLerp = Math.min(1, dtSec * 9);
      if (pt.active) {
        if (ps.presence < 0.01) {
          ps.x = pt.x;
          ps.y = pt.y;
        } else {
          ps.x += (pt.x - ps.x) * pLerp;
          ps.y += (pt.y - ps.y) * pLerp;
        }
        ps.presence += (1 - ps.presence) * Math.min(1, dtSec * 6.5);
      } else {
        ps.presence += (0 - ps.presence) * Math.min(1, dtSec * 3.8);
        if (ps.presence < 0.005) ps.presence = 0;
      }

      sampleAudio(dtSec);

      // Coarse TouchDesigner Feedback-TOP trail grid
      const fb = feedbackRef.current;
      const decay = Math.pow(0.18, dtSec);
      for (let i = 0; i < fb.length; i++) fb[i] *= decay;
      if (ps.presence > 0.04) {
        const gx = (ps.x / w) * (FB_W - 1);
        const gy = (ps.y / h) * (FB_H - 1);
        const rad = 2.6;
        const x0 = Math.max(0, Math.floor(gx - rad));
        const x1 = Math.min(FB_W - 1, Math.ceil(gx + rad));
        const y0 = Math.max(0, Math.floor(gy - rad));
        const y1 = Math.min(FB_H - 1, Math.ceil(gy + rad));
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const dist2 = (x - gx) * (x - gx) + (y - gy) * (y - gy);
            const g = Math.exp(-dist2 / 3.2) * ps.presence * 0.45;
            const idx = y * FB_W + x;
            fb[idx] = Math.min(1, fb[idx] + g * (dtSec * 9));
          }
        }
      }

      const sampleFeedback = (nx: number, ny: number): number => {
        const fx = Math.max(0, Math.min(FB_W - 1.001, nx * (FB_W - 1)));
        const fy = Math.max(0, Math.min(FB_H - 1.001, ny * (FB_H - 1)));
        const ix = fx | 0;
        const iy = fy | 0;
        const tx = fx - ix;
        const ty = fy - iy;
        const i00 = iy * FB_W + ix;
        const top = fb[i00] * (1 - tx) + fb[i00 + 1] * tx;
        const bot = fb[i00 + FB_W] * (1 - tx) + fb[i00 + FB_W + 1] * tx;
        return top * (1 - ty) + bot * ty;
      };

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const dark = darkRef.current;
      const rgb = currentRgbRef.current;
      const playE = playEnergyRef.current;
      const inspE = inspectEnergyRef.current;
      const bass = smoothBassRef.current;
      const mid = smoothMidRef.current;
      const rms = smoothRmsRef.current;
      const pulse = pulseRef.current;

      ctx.fillStyle = rgbCss(rgb, 1);

      const cx = w * 0.5 + biasXSmoothRef.current;
      const cy = h * 0.5;
      const reduced = reducedMotion();
      const t = reduced ? 0.65 : simTime;

      // ──────────────────────────────────────────────────────────────────
      // MODE 1: SILK (Concept F - Rangefinder Deck)
      // ──────────────────────────────────────────────────────────────────
      if (mode === "silk") {
        const pitch = w < 440 ? 4.3 : 4.0;
        const baseAlpha = dark ? 0.86 : 0.92;
        const lightDotBoost = dark ? 1.0 : 1.18;
        const lensR = 138;
        const lensPull = 8.5 * ps.presence;
        const invLensNorm = 1 / (lensR * 0.4289);
        const invLensR2 = 1 / (lensR * lensR);

        const startX = (w % pitch) * 0.5;
        const startY = (h % pitch) * 0.5;
        const waveSpeed = 0.42 + playE * 0.45 + inspE * 0.24;
        const audioAmp = 1 + bass * 0.32 + pulse * 0.14 + inspE * 0.1;

        for (let y = startY; y < h; y += pitch) {
          const ny = y / h;
          const dyEdge = (ny - 0.5) * 2;
          const vFeather = Math.max(0, 1 - dyEdge * dyEdge);
          if (vFeather <= 0.01) continue;
          const vSmooth = vFeather * Math.sqrt(vFeather);

          for (let x = startX; x < w; x += pitch) {
            const nx = x / w;
            const dxEdge = (nx - 0.5) * 2;
            const hFeather = Math.max(0, 1 - dxEdge * dxEdge);
            if (hFeather <= 0.01) continue;
            const edgeFeather = hFeather * vSmooth;

            // Luminous focal halo that shifts gently toward the active aperture
            const ex = (x - cx) / (w * (0.4 + inspE * 0.06));
            const ey = (y - cy) / (h * 0.5);
            const eDist = Math.sqrt(ex * ex + ey * ey);
            const halo = eDist < 1 ? Math.pow(1 - eDist, 1.35) * (0.94 + rms * 0.42 + inspE * 0.14) : 0;

            // Multi-strand PS3-inspired drifting halftone silk ribbons
            const wx = nx * (5.2 + inspE * 0.8);
            const y1 = 0.5 + 0.26 * audioAmp * Math.sin(wx * 0.85 - t * waveSpeed * 0.9);
            const y2 = 0.5 + 0.22 * audioAmp * Math.sin(wx * 1.25 + t * waveSpeed * 0.68 + 1.4);
            const y3 = 0.5 + 0.18 * audioAmp * Math.cos(wx * 1.65 - t * waveSpeed * 1.1 + 2.6);

            const d1 = Math.abs(ny - y1);
            const d2 = Math.abs(ny - y2);
            const d3 = Math.abs(ny - y3);

            const s1 = Math.exp(-(d1 * d1) / (0.022 + bass * 0.01));
            const s2 = Math.exp(-(d2 * d2) / (0.017 + mid * 0.008)) * 0.86;
            const s3 = Math.exp(-(d3 * d3) / (0.013)) * 0.64;
            const ribbon = Math.min(1, s1 + s2 + s3) * (0.82 + playE * 0.18);

            const fbVal = sampleFeedback(nx, ny);
            let tone = Math.min(1, Math.max(halo, ribbon * 0.96) + fbVal * 0.42);
            tone *= edgeFeather;
            if (tone < 0.02) continue;

            // Static eased gravitational lens toward pointer (NO outward ripples)
            let px = x;
            let py = y;
            let lensLift = 0;
            if (lensPull > 0.05) {
              const ddx = ps.x - x;
              const ddy = ps.y - y;
              const d2p = ddx * ddx + ddy * ddy;
              if (d2p < lensR * lensR * 3.2) {
                const fall = Math.exp(-d2p * invLensR2);
                const k = invLensNorm * fall * lensPull;
                px += ddx * k;
                py += ddy * k;
                lensLift = fall * ps.presence * 0.28;
              }
            }

            const tonePow = dark ? Math.pow(tone, 0.8) : Math.pow(tone, 0.72);
            const dotR = (0.4 + tonePow * 1.6) * lightDotBoost * (1 + rms * 0.2 + lensLift);
            const alpha = Math.min(0.96, baseAlpha * (dark ? 0.34 + 0.66 * tone : 0.42 + 0.58 * tone) + lensLift * 0.24);
            if (alpha < 0.02 || dotR < 0.24) continue;

            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.arc(px, py, dotR, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // ──────────────────────────────────────────────────────────────────
      // MODE 2: BLOOM (Concept G - Inspect Index)
      // ──────────────────────────────────────────────────────────────────
      else if (mode === "bloom") {
        const pitch = 3.5;
        const baseAlpha = dark ? 0.86 : 0.78;
        const cW = focusSizeRef?.current?.w || Math.min(196, w - 58);
        const cH = focusSizeRef?.current?.h || Math.min(196, h - 58);
        const halfW = cW * 0.5;
        const halfH = cH * 0.5;
        const padX = Math.max(22, (w - cW) * 0.5 - 2);
        const padY = Math.max(22, (h - cH) * 0.5 - 2);
        const breath = 1 + rms * 0.2 + pulse * 0.08 + inspE * 0.06;
        const reachX = padX * Math.min(1.16, breath);
        const reachY = padY * Math.min(1.16, breath);

        const lensR = 118;
        const lensPull = 7.5 * ps.presence;
        const invLensNorm = 1 / (lensR * 0.4289);
        const invLensR2 = 1 / (lensR * lensR);

        const startX = (w % pitch) * 0.5;
        const startY = (h % pitch) * 0.5;
        const flowSpeed = 0.52 + playE * 0.6 + inspE * 0.3;

        for (let y = startY; y < h; y += pitch) {
          const dy = Math.abs(y - cy) - halfH;
          const oy = dy > 0 ? dy : 0;
          if (oy >= reachY) continue;
          const ny = oy / reachY;
          const ny2 = ny * ny;

          for (let x = startX; x < w; x += pitch) {
            const dx = Math.abs(x - cx) - halfW;
            const ox = dx > 0 ? dx : 0;
            if (ox === 0 && oy === 0) continue;
            if (ox >= reachX) continue;

            const nx = ox / reachX;
            const normDist = Math.sqrt(nx * nx + ny2);
            if (normDist >= 1) continue;

            const u = 1 - normDist;
            const baseFalloff = u * u * Math.sqrt(u);

            const gx = x * 0.034;
            const gy = y * 0.034;
            const flowA = Math.sin(gx + t * flowSpeed * 0.95 + Math.cos(gy * 1.2 - t * 0.48));
            const flowB = Math.cos(gy * 1.35 - t * flowSpeed * 0.75 + Math.sin(gx * 0.95 + t * 0.38));
            const curlMod = 0.82 + 0.32 * (flowA * 0.6 + flowB * 0.4) * (0.65 + bass * 0.8 + inspE * 0.25);

            let px = x + flowA * (1.5 + playE * 1.8) * u;
            let py = y + flowB * (1.5 + playE * 1.8) * u;

            const fbVal = sampleFeedback(x / w, y / h);

            let lensLift = 0;
            if (lensPull > 0.05) {
              const ddx = ps.x - px;
              const ddy = ps.y - py;
              const d2p = ddx * ddx + ddy * ddy;
              if (d2p < lensR * lensR * 3.0) {
                const fall = Math.exp(-d2p * invLensR2);
                const k = invLensNorm * fall * lensPull;
                px += ddx * k;
                py += ddy * k;
                lensLift = fall * ps.presence * 0.3;
              }
            }

            const tone = Math.min(1, baseFalloff * curlMod + fbVal * 0.28 * u);
            const dotR = (0.34 + 1.28 * tone) * (1 + rms * 0.18 + lensLift);
            const alpha = Math.min(0.95, baseAlpha * Math.pow(tone, 0.88) + lensLift * 0.22 * u);
            if (alpha < 0.015 || dotR < 0.22) continue;

            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.arc(px, py, dotR, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // ──────────────────────────────────────────────────────────────────
      // MODE 3: ORBITAL (Concept H - Crossbar Aperture)
      // ──────────────────────────────────────────────────────────────────
      else {
        const baseAlpha = dark ? 0.88 : 0.94;
        const lightDotBoost = dark ? 1.0 : 1.18;
        const maxRx = Math.min(w * 0.49, w < 440 ? 182 : 258);
        const maxRy = h * 0.51;
        const ringStep = w < 440 ? 4.8 : 4.5;
        const arcStep = w < 440 ? 4.8 : 4.5;
        const lensR = 140;
        const lensPull = 9.0 * ps.presence;
        const invLensNorm = 1 / (lensR * 0.4289);
        const invLensR2 = 1 / (lensR * lensR);

        const minR = w < 440 ? 44 : 56;
        const rings = Math.floor((maxRx - minR) / ringStep);

        for (let rIdx = 0; rIdx <= rings; rIdx++) {
          const rxBase = minR + rIdx * ringStep;
          const normR = (rxBase - minR) / Math.max(1, maxRx - minR);
          const ryBase = minR + normR * (maxRy - minR);
          const radialFeather = Math.pow(Math.max(0, 1 - normR), dark ? 1.3 : 1.12);
          if (radialFeather < 0.015) continue;

          const circumference = Math.PI * (3 * (rxBase + ryBase) - Math.sqrt((3 * rxBase + ryBase) * (rxBase + 3 * ryBase)));
          const count = Math.max(18, Math.round(circumference / arcStep));
          const dir = rIdx % 2 === 0 ? 1 : -1;
          const phaseOffset =
            t * (0.048 + playE * 0.14 + inspE * 0.08) * dir * (1 - normR * 0.55) +
            rIdx * 0.19;

          for (let i = 0; i < count; i++) {
            const theta = (i / count) * Math.PI * 2 + phaseOffset;

            const lobe3 = Math.sin(theta * 3 - t * (0.55 + playE * 0.65) + normR * 2.4);
            const lobe5 = Math.cos(theta * 5 + t * (0.35 + playE * 0.55) - normR * 3.1);
            const harmonic =
              0.56 +
              0.26 * lobe3 * (0.48 + bass * 0.85 + inspE * 0.25) +
              0.2 * lobe5 * (0.38 + mid * 0.85);

            const dr =
              (lobe3 * 2.8 * (0.35 + bass * 1.1) + lobe5 * 1.4 * mid) *
                (0.42 + playE * 0.58) *
                (1 - normR * 0.4);

            let px = cx + Math.cos(theta) * (rxBase + dr);
            let py = cy + Math.sin(theta) * (ryBase + dr * 0.85);

            if (px < 4 || px > w - 4 || py < 4 || py > h - 4) continue;
            const ex = (px - w * 0.5) / (w * 0.5);
            const ey = (py - h * 0.5) / (h * 0.5);
            const boxFeather = Math.max(0, 1 - Math.max(ex * ex, ey * ey));
            if (boxFeather <= 0.01) continue;

            const fbVal = sampleFeedback(px / w, py / h);

            let lensLift = 0;
            if (lensPull > 0.05) {
              const ddx = ps.x - px;
              const ddy = ps.y - py;
              const d2p = ddx * ddx + ddy * ddy;
              if (d2p < lensR * lensR * 3.2) {
                const fall = Math.exp(-d2p * invLensR2);
                const k = invLensNorm * fall * lensPull;
                px += ddx * k;
                py += ddy * k;
                lensLift = fall * ps.presence * 0.3;
              }
            }

            const tone = Math.min(
              1,
              radialFeather * Math.min(1, boxFeather * 1.6) * (0.54 + 0.56 * harmonic + pulse * 0.16) +
                fbVal * 0.35,
            );
            if (tone < 0.025) continue;

            const tonePow = dark ? Math.pow(tone, 0.8) : Math.pow(tone, 0.72);
            const dotR = (0.38 + tonePow * 1.56) * lightDotBoost * (1 + rms * 0.22 + lensLift);
            const alpha = Math.min(0.96, baseAlpha * (dark ? 0.28 + 0.72 * tone : 0.38 + 0.62 * tone) + lensLift * 0.24);
            if (alpha < 0.02 || dotR < 0.24) continue;

            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.arc(px, py, dotR, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      ctx.globalAlpha = 1;
      return colorLerping;
    };

    const loop = (now: number) => {
      rafId = 0;
      if (!inView || !tabVisible || !visible) return;

      const reduced = reducedMotion();
      const targetInterval = isPlaying || pointerTargetRef.current.active ? 1000 / 60 : 1000 / 30;
      if (!reduced && lastDraw > 0 && now - lastDraw < targetInterval - 2) {
        rafId = requestAnimationFrame(loop);
        return;
      }

      const dtMs = lastDraw > 0 ? Math.min(50, now - lastDraw) : 16.6;
      const dtSec = dtMs / 1000;
      lastDraw = now;
      if (!reduced) simTime += dtSec;

      drawFrame(now, dtSec);
      if (reduced) return;

      rafId = requestAnimationFrame(loop);
    };

    const startIfReady = () => {
      if (!inView || !tabVisible || !visible) return;
      if (reducedMotion()) {
        drawFrame(performance.now(), 0.016);
        return;
      }
      if (!rafId) rafId = requestAnimationFrame(loop);
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) {
          startIfReady();
        } else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.02 },
    );
    io.observe(canvas);

    const onVis = () => {
      tabVisible = document.visibilityState !== "hidden";
      if (tabVisible) startIfReady();
      else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
    document.addEventListener("visibilitychange", onVis);

    const mo = new MutationObserver(() => {
      const nextDark = readDark();
      if (nextDark !== darkRef.current) {
        darkRef.current = nextDark;
        const nextRgb = adaptColor(extractedHex, fallbackHex, nextDark);
        fromRgbRef.current = [...currentRgbRef.current] as RGB;
        targetRgbRef.current = nextRgb;
        lerpStartRef.current = reducedMotion() ? -1 : performance.now();
        if (reducedMotion()) {
          currentRgbRef.current = nextRgb;
          drawFrame(performance.now(), 0.016);
        }
      }
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const ro = new ResizeObserver(() => {
      drawFrame(performance.now(), 0.016);
    });
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    drawFrame(performance.now(), 0.016);
    startIfReady();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      mo.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [mode, extractedHex, fallbackHex, isPlaying, inspectingPhoto, focalBiasX, visible, analyserRef, hostRef, focusSizeRef]);

  return <canvas ref={canvasRef} className="r8-halftone-canvas" aria-hidden="true" />;
}

/**
 * Hairline progress scrubber with album-tinted active fill.
 */
function HairlineScrubber({
  visibleProgress,
  elapsedSec,
  durationSec,
  showTime,
  compact = false,
  onSeek,
  onScrubStart,
  onScrubMove,
  onScrubEnd,
}: {
  visibleProgress: number;
  elapsedSec: number;
  durationSec: number;
  showTime: boolean;
  compact?: boolean;
  onSeek: (ratio: number) => void;
  onScrubStart: (ratio: number) => void;
  onScrubMove: (ratio: number) => void;
  onScrubEnd: (ratio: number) => void;
}) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const ratioFromClientX = useCallback((clientX: number) => {
    const el = railRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  }, []);

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      draggingRef.current = true;
      onScrubStart(ratioFromClientX(e.clientX));
    },
    [onScrubStart, ratioFromClientX],
  );

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current) return;
      onScrubMove(ratioFromClientX(e.clientX));
    },
    [onScrubMove, ratioFromClientX],
  );

  const onPointerUp = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      onScrubEnd(ratioFromClientX(e.clientX));
    },
    [onScrubEnd, ratioFromClientX],
  );

  const pct = Math.min(100, Math.max(0, visibleProgress * 100));

  return (
    <div
      className={`r8-scrub${compact ? " r8-scrub--compact" : ""}`}
      data-idle-hide={compact ? "false" : undefined}
      data-active={showTime ? "true" : "false"}
    >
      <div
        ref={railRef}
        className="r8-scrub-hit"
        role="slider"
        tabIndex={0}
        aria-label="Track progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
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
        <div className="r8-scrub-track">
          <div className="r8-scrub-fill" style={{ width: `${pct.toFixed(2)}%` }} />
          <span
            className="r8-scrub-head"
            style={{ left: `${pct.toFixed(2)}%` }}
            aria-hidden="true"
          />
        </div>
      </div>
      {!compact ? (
        <div className="r8-scrub-times" data-visible={showTime ? "true" : "false"}>
          <span>{formatTime(elapsedSec)}</span>
          <span>{durationSec > 0 ? formatTime(durationSec) : "0:30"}</span>
        </div>
      ) : null}
    </div>
  );
}

const standInImageCache = new Map<string, HTMLImageElement>();

function loadCoverImage(src: string): Promise<HTMLImageElement> {
  const cached = standInImageCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      standInImageCache.set(src, img);
      resolve(img);
    };
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * Crisp album-tinted halftone canvas stand-in for the 6 photographed artists
 * whose real concert photos Mudit hasn't added yet.
 * Renders the track's actual album cover as razor-sharp colored halftone dots
 * directly on --color-bg (exact same r7/r8 halftone language — zero blur mush,
 * zero placeholder copy).
 */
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
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const render = (img: HTMLImageElement) => {
      if (cancelled || !canvas) return;
      const parent = canvas.parentElement;
      const w = parent?.clientWidth || 192;
      const h = parent?.clientHeight || 240;
      if (w <= 0 || h <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }

      const ctx = canvas.getContext("2d", { alpha: true });
      if (!ctx) return;

      // Sample cover pixels via center-crop matching object-fit: cover
      const pitch = w < 176 ? 4.4 : 4.2;
      const cols = Math.max(8, Math.floor(w / pitch));
      const rows = Math.max(10, Math.floor(h / pitch));

      const off = document.createElement("canvas");
      off.width = cols;
      off.height = rows;
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) return;

      const iw = img.naturalWidth || 1;
      const ih = img.naturalHeight || 1;
      const targetAspect = w / h;
      const imgAspect = iw / ih;
      let sx = 0;
      let sy = 0;
      let sw = iw;
      let sh = ih;
      if (imgAspect > targetAspect) {
        sw = ih * targetAspect;
        sx = (iw - sw) * 0.5;
      } else {
        sh = iw / targetAspect;
        sy = (ih - sh) * 0.5;
      }
      octx.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows);
      const data = octx.getImageData(0, 0, cols, rows).data;

      // Compute luminance histogram min/max to stretch contrast cleanly so light & dark covers both stay legible
      const lums = new Float32Array(cols * rows);
      let minL = 1;
      let maxL = 0;
      for (let i = 0; i < lums.length; i++) {
        const p = i * 4;
        const lum = (0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]) / 255;
        lums[i] = lum;
        if (lum < minL) minL = lum;
        if (lum > maxL) maxL = lum;
      }
      const span = Math.max(0.28, maxL - minL);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Subtle warm/dark tinted paper ground inside the viewfinder frame
      ctx.fillStyle = isDark
        ? rgbCss(accentRgb, 0.08)
        : rgbCss(accentRgb, 0.06);
      ctx.fillRect(0, 0, w, h);

      const ox = (w - cols * pitch) * 0.5 + pitch * 0.5;
      const oy = (h - rows * pitch) * 0.5 + pitch * 0.5;
      const maxR = pitch * 0.44;
      const minR = pitch * 0.09;

      ctx.fillStyle = rgbCss(accentRgb, 1);

      for (let r = 0; r < rows; r++) {
        const cy = oy + r * pitch;
        for (let c = 0; c < cols; c++) {
          const cx = ox + c * pitch;
          const raw = lums[r * cols + c];
          const norm = Math.min(1, Math.max(0, (raw - minL) / span));
          // On light paper: darker cover tones = bigger colored dots (classic risograph print).
          // On dark paper: brighter cover tones = bigger luminous dots.
          const tone = isDark ? (0.14 + 0.86 * Math.pow(norm, 0.85)) : (0.12 + 0.88 * Math.pow(1 - norm, 0.9));
          const dotR = minR + tone * (maxR - minR);
          const alpha = isDark ? (0.26 + 0.72 * tone) : (0.22 + 0.76 * tone);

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

  return <canvas ref={canvasRef} className="r8-vf-halftone-canvas" aria-hidden="true" />;
}

/**
 * Fujifilm X100VI OVF / Gran Turismo 7 Scapes optical viewfinder frame.
 * - Real live photo: rendered uncropped in its exact natural aspect ratio (width / height)
 *   framed by crisp 1px optical corner brackets.
 * - Missing photo (6 photographed artists awaiting real photos): same 4:5 optical viewfinder
 *   rendering the track's album cover as a crisp colored halftone dot plate (same r7/r8
 *   halftone language) with Fujifilm horizontal level ticks and center AF box — ZERO text.
 */
function OpticalViewfinder({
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
      className={`r8-vf ${className}`}
      data-open={open ? "true" : "false"}
      data-has-photo={livePhoto ? "true" : "false"}
      style={{ aspectRatio }}
      aria-hidden={!open}
    >
      <div className="r8-vf-aperture">
        {livePhoto ? (
          <img
            src={livePhoto.src}
            alt={livePhoto.alt}
            width={livePhoto.width}
            height={livePhoto.height}
            loading="eager"
            decoding="sync"
            className="r8-vf-photo"
          />
        ) : (
          <div className="r8-vf-standin">
            <HalftoneCoverStandIn
              coverSrc={track.cover}
              accentRgb={accentRgb}
              isDark={isDark}
            />
            <span className="r8-vf-horizon" aria-hidden="true">
              <span className="r8-vf-tick" />
              <span className="r8-vf-af-box" />
              <span className="r8-vf-tick" />
            </span>
          </div>
        )}

        {/* Fujifilm OVF / GT7 Scapes delicate 1px optical corner brackets */}
        <span className="r8-vf-corner r8-vf-corner--tl" aria-hidden="true" />
        <span className="r8-vf-corner r8-vf-corner--tr" aria-hidden="true" />
        <span className="r8-vf-corner r8-vf-corner--bl" aria-hidden="true" />
        <span className="r8-vf-corner r8-vf-corner--br" aria-hidden="true" />
      </div>
    </div>
  );
}

/** Translucent brushed optical disc for Concept F's equipped state. */
function OpticalDisc({ spinning }: { spinning: boolean }) {
  return (
    <span className="r8-disc-wrap" data-playing={spinning ? "true" : "false"} aria-hidden="true">
      <svg className="r8-disc-svg" viewBox="0 0 200 200" fill="none">
        <defs>
          <radialGradient id="r8-disc-fill" cx="44%" cy="42%" r="58%">
            <stop offset="0%" stopColor="var(--r8-accent-soft)" />
            <stop offset="56%" stopColor="var(--r8-accent-disc)" />
            <stop offset="100%" stopColor="var(--r8-accent-edge)" />
          </radialGradient>
          <linearGradient id="r8-disc-sheen" x1="8%" y1="10%" x2="92%" y2="90%">
            <stop offset="0%" stopColor="white" stopOpacity="0.28" />
            <stop offset="32%" stopColor="white" stopOpacity="0.03" />
            <stop offset="54%" stopColor="white" stopOpacity="0.24" />
            <stop offset="100%" stopColor="white" stopOpacity="0.06" />
          </linearGradient>
        </defs>
        <circle cx="100" cy="100" r="95" fill="url(#r8-disc-fill)" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1" />
        <circle cx="100" cy="100" r="94.5" fill="url(#r8-disc-sheen)" />
        <circle cx="100" cy="100" r="78" stroke="currentColor" strokeOpacity="0.1" strokeWidth="0.75" />
        <circle cx="100" cy="100" r="56" stroke="currentColor" strokeOpacity="0.09" strokeWidth="0.75" />
        <line x1="100" y1="38" x2="100" y2="86" stroke="currentColor" strokeOpacity="0.34" strokeWidth="1.1" />
        <circle cx="100" cy="100" r="22" fill="var(--color-bg)" fillOpacity="0.88" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1" />
        <circle cx="100" cy="100" r="10.5" fill="var(--color-bg)" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1" />
      </svg>
    </span>
  );
}

export default function AboutPlayerR8({
  variant,
  visible,
  tracks,
  selectedIdx,
  isPlaying,
  visibleProgress,
  elapsedSec,
  durationSec,
  showTime,
  analyserRef,
  onSelectTrack,
  onTogglePlay,
  onStepTrack,
  onSeek,
  onScrubStart,
  onScrubMove,
  onScrubEnd,
}: AboutPlayerR8Props) {
  // Separate HOVERED/INSPECTED index from EQUIPPED/PLAYING index (selectedIdx)
  const [inspectedIdx, setInspectedIdx] = useState<number | null>(null);
  const [epoch, setEpoch] = useState(0);
  const [isDark, setIsDark] = useState(false);

  // Extract album cover colors via existing hook + live concert photo lighting colors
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
          // Prefer real extracted hue when saturated; otherwise keep calibrated stageTint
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

  // Preload the two real live photos once mounted so hover reveal is zero-jank instant
  useEffect(() => {
    Object.values(ABOUT_R8_LIVE_PHOTOS).forEach((photo) => {
      const img = new Image();
      img.src = photo.src;
    });
  }, []);

  // Theme tracking for CSS accent variables
  useEffect(() => {
    const sync = () => setIsDark(document.documentElement.getAttribute("data-theme") === "dark");
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);

  // Reset inspect state if variant switches
  useEffect(() => {
    setInspectedIdx(null);
  }, [variant]);

  const equippedTrack = tracks[selectedIdx] ?? tracks[0];
  const inspectedTrack = inspectedIdx !== null ? (tracks[inspectedIdx] ?? null) : null;
  const focusTrack = inspectedTrack ?? equippedTrack;

  const focusLivePhoto = focusTrack ? ABOUT_R8_LIVE_PHOTOS[focusTrack.id] : undefined;
  // Viewfinder opens whenever we are actively inspecting a photographed track
  const isInspecting = inspectedTrack !== null;
  const viewfinderOpen = isInspecting && Boolean(inspectedTrack?.photographed);
  const inspectingRealPhoto = viewfinderOpen && Boolean(focusLivePhoto);

  // Trigger gentle halftone energy pulse on track/inspect switch
  const prevFocusIdRef = useRef<string>("");
  useEffect(() => {
    const nextKey = `${focusTrack.id}:${viewfinderOpen ? "vf" : "cov"}`;
    if (prevFocusIdRef.current && prevFocusIdRef.current !== nextKey) {
      setEpoch((n) => n + 1);
    }
    prevFocusIdRef.current = nextKey;
  }, [focusTrack.id, viewfinderOpen]);

  // Chromatic lighting source: shifts from equipped album art -> hovered live concert photo lighting!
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

  // Also keep equipped track's own accent for persistent Equipped indicators when hovering another track
  const equippedFallbackHex = FALLBACK_TINTS[equippedTrack.id] ?? "#6D56B8";
  const equippedExtractedHex = coverColorMap[equippedTrack.id] ?? equippedFallbackHex;
  const equippedRgb = useMemo(
    () => adaptColor(equippedExtractedHex, equippedFallbackHex, isDark),
    [equippedExtractedHex, equippedFallbackHex, isDark],
  );

  const rootStyle = useMemo(
    () =>
      ({
        "--r8-accent": rgbCss(accentRgb, 1),
        "--r8-accent-strong": rgbCss(accentRgb, isDark ? 0.94 : 0.9),
        "--r8-accent-mid": rgbCss(accentRgb, isDark ? 0.44 : 0.34),
        "--r8-accent-soft": rgbCss(accentRgb, isDark ? 0.2 : 0.14),
        "--r8-accent-tint": rgbCss(accentRgb, isDark ? 0.14 : 0.085),
        "--r8-accent-disc": rgbCss(equippedRgb, isDark ? 0.34 : 0.24),
        "--r8-accent-edge": rgbCss(equippedRgb, isDark ? 0.56 : 0.44),
        "--r8-equipped": rgbCss(equippedRgb, 1),
      }) as CSSProperties,
    [accentRgb, equippedRgb, isDark],
  );

  // ── Concept F: Nintendo Switch gliding focus reticle on 9-cover strip ──
  const stageFRef = useRef<HTMLDivElement | null>(null);
  const stripFTileRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const stripFReticleRef = useRef<HTMLSpanElement | null>(null);
  const stripFTrailRef = useRef<ReturnType<typeof createTocTrail> | null>(null);
  const stripFTargetIdx = inspectedIdx ?? selectedIdx;

  useEffect(() => {
    if (variant !== "f") return;
    const reticle = stripFReticleRef.current;
    if (!reticle) return;
    const trail = createTocTrail(reticle);
    stripFTrailRef.current = trail;

    const place = (animate: boolean) => {
      const tile = stripFTileRefs.current[stripFTargetIdx];
      if (!tile) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const side = tile.offsetWidth;
      reticle.style.width = `${side + 8}px`;
      reticle.style.height = `${side + 8}px`;
      trail.moveTo(tile.offsetLeft - 4, tile.offsetTop - 4, animate && !reduced);
    };
    place(false);
    const onResize = () => place(false);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      trail.destroy();
      stripFTrailRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant]);

  useEffect(() => {
    if (variant !== "f") return;
    const reticle = stripFReticleRef.current;
    const trail = stripFTrailRef.current;
    const tile = stripFTileRefs.current[stripFTargetIdx];
    if (!reticle || !trail || !tile) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const side = tile.offsetWidth;
    reticle.style.width = `${side + 8}px`;
    reticle.style.height = `${side + 8}px`;
    trail.moveTo(tile.offsetLeft - 4, tile.offsetTop - 4, !reduced);
  }, [variant, stripFTargetIdx]);

  // ── Concept G: NieR:Automata / PS3 XMB gliding focus bar + persistent equipped square ──
  const stageGRef = useRef<HTMLDivElement | null>(null);
  const focusSizeGRef = useRef<{ w: number; h: number }>({ w: 192, h: 192 });
  const rowGRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const equippedPipGRef = useRef<HTMLSpanElement | null>(null);
  const equippedTrailGRef = useRef<ReturnType<typeof createTocTrail> | null>(null);
  const focusBarGRef = useRef<HTMLSpanElement | null>(null);
  const focusTrailGRef = useRef<ReturnType<typeof createTocTrail> | null>(null);

  useEffect(() => {
    if (variant !== "g") return;
    const syncSize = () => {
      const narrow = window.innerWidth <= 680;
      focusSizeGRef.current = narrow
        ? viewfinderOpen
          ? { w: 174, h: 218 }
          : { w: 168, h: 168 }
        : viewfinderOpen
          ? { w: 190, h: 238 }
          : { w: 192, h: 192 };
    };
    syncSize();
    window.addEventListener("resize", syncSize);
    return () => window.removeEventListener("resize", syncSize);
  }, [variant, viewfinderOpen]);

  useEffect(() => {
    if (variant !== "g") return;
    const pip = equippedPipGRef.current;
    const bar = focusBarGRef.current;
    if (!pip || !bar) return;
    const pipTrail = createTocTrail(pip);
    const barTrail = createTocTrail(bar);
    equippedTrailGRef.current = pipTrail;
    focusTrailGRef.current = barTrail;

    const place = (animate: boolean) => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const eqRow = rowGRefs.current[selectedIdx];
      if (eqRow) {
        const y = Math.round(eqRow.offsetTop + eqRow.offsetHeight / 2 - 2.5);
        pipTrail.moveTo(0, y, animate && !reduced);
      }
      const fRow = rowGRefs.current[inspectedIdx ?? selectedIdx];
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
      pipTrail.destroy();
      barTrail.destroy();
      equippedTrailGRef.current = null;
      focusTrailGRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant]);

  useEffect(() => {
    if (variant !== "g") return;
    const pipTrail = equippedTrailGRef.current;
    const eqRow = rowGRefs.current[selectedIdx];
    if (pipTrail && eqRow) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const y = Math.round(eqRow.offsetTop + eqRow.offsetHeight / 2 - 2.5);
      pipTrail.moveTo(0, y, !reduced);
    }
  }, [variant, selectedIdx]);

  useEffect(() => {
    if (variant !== "g") return;
    const bar = focusBarGRef.current;
    const barTrail = focusTrailGRef.current;
    const fRow = rowGRefs.current[inspectedIdx ?? selectedIdx];
    if (bar && barTrail && fRow) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      bar.style.height = `${fRow.offsetHeight}px`;
      barTrail.moveTo(0, fRow.offsetTop, !reduced);
    }
  }, [variant, inspectedIdx, selectedIdx]);

  // ── Concept H: PS3 XMB / iPod Cover Flow spatial crossbar + gliding vernier reticle ──
  const stageHRef = useRef<HTMLDivElement | null>(null);
  const vernierTickHRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const vernierReticleHRef = useRef<HTMLSpanElement | null>(null);
  const vernierTrailHRef = useRef<ReturnType<typeof createTocTrail> | null>(null);
  const swipeStartXRef = useRef<number | null>(null);

  const crossbarItems = useMemo(() => {
    const count = tracks.length;
    return [-2, -1, 0, 1, 2].map((offset) => {
      const idx = (((selectedIdx + offset) % count) + count) % count;
      return { offset, idx, track: tracks[idx] };
    });
  }, [tracks, selectedIdx]);

  // Determine which crossbar slot offset is hovered (for subtle focal shift)
  const hoveredOffsetH = useMemo(() => {
    if (inspectedIdx === null) return 0;
    const hit = crossbarItems.find((item) => item.idx === inspectedIdx);
    return hit ? hit.offset : 0;
  }, [crossbarItems, inspectedIdx]);

  useEffect(() => {
    if (variant !== "h") return;
    const reticle = vernierReticleHRef.current;
    if (!reticle) return;
    const trail = createTocTrail(reticle);
    vernierTrailHRef.current = trail;

    const place = (animate: boolean) => {
      const tick = vernierTickHRefs.current[inspectedIdx ?? selectedIdx];
      if (!tick) return;
      const x = Math.round(tick.offsetLeft + tick.offsetWidth / 2 - 7);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      trail.moveTo(x, 0, animate && !reduced);
    };
    place(false);
    const onResize = () => place(false);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      trail.destroy();
      vernierTrailHRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant]);

  useEffect(() => {
    if (variant !== "h") return;
    const trail = vernierTrailHRef.current;
    const tick = vernierTickHRefs.current[inspectedIdx ?? selectedIdx];
    if (!trail || !tick) return;
    const x = Math.round(tick.offsetLeft + tick.offsetWidth / 2 - 7);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    trail.moveTo(x, 0, !reduced);
  }, [variant, inspectedIdx, selectedIdx]);

  // Unified pointer-enter/leave & touch tap handlers
  const handleTrackEnter = useCallback((idx: number, e: ReactPointerEvent) => {
    if (e.pointerType === "touch") return;
    setInspectedIdx(idx);
  }, []);

  const handleTrackClick = useCallback(
    (idx: number, e: React.MouseEvent) => {
      const isCoarse =
        typeof window !== "undefined" &&
        window.matchMedia("(hover: none), (pointer: coarse)").matches;
      const track = tracks[idx];
      if (isCoarse && track?.photographed) {
        // Touch: first tap selects & reveals live photo viewfinder; tapping same active track toggles play
        if (inspectedIdx === idx && selectedIdx === idx) {
          onTogglePlay();
        } else {
          setInspectedIdx(idx);
          onSelectTrack(idx, { autoplay: isPlaying });
        }
        return;
      }
      // Fine pointer click: equips & plays track immediately (PS3 confirm via UiSoundRoot)
      void e;
      onSelectTrack(idx, { autoplay: true });
    },
    [inspectedIdx, isPlaying, onSelectTrack, onTogglePlay, selectedIdx, tracks],
  );

  // ════════════════════════════════════════════════════════════════════════
  // CONCEPT F (?player=f): Rangefinder Deck
  // Nintendo Switch gliding reticle x Fujifilm OVF/ERF x Apple Liquid Glass x Silk Halftone
  // ════════════════════════════════════════════════════════════════════════
  if (variant === "f") {
    return (
      <div
        className="r8-root r8-f"
        style={rootStyle}
        data-playing={isPlaying ? "true" : "false"}
        data-inspecting={isInspecting ? "true" : "false"}
        data-viewfinder={viewfinderOpen ? "true" : "false"}
        onPointerLeave={() => setInspectedIdx(null)}
      >
        {/* Open-ground Optical Stage (fixed height = 0px layout shift on hover reveal) */}
        <div ref={stageFRef} className="r8-f-stage">
          <HalftoneStageCanvas
            mode="silk"
            extractedHex={activeExtractedHex}
            fallbackHex={activeFallbackHex}
            isPlaying={isPlaying}
            inspectingPhoto={viewfinderOpen}
            focalBiasX={viewfinderOpen ? 46 : 0}
            visible={visible}
            analyserRef={analyserRef}
            hostRef={stageFRef}
            epoch={epoch}
          />

          <div className="r8-f-optical-plane">
            {/* Equipped Sleeve + Optical Disc (glides softly left when inspecting a photographed track) */}
            <button
              type="button"
              className="r8-f-equipped-pair"
              data-shifted={viewfinderOpen ? "true" : "false"}
              data-playing={isPlaying ? "true" : "false"}
              aria-label={isPlaying ? `Pause ${equippedTrack.title}` : `Play ${equippedTrack.title}`}
              onClick={() => {
                if (viewfinderOpen) {
                  setInspectedIdx(null);
                } else {
                  onTogglePlay();
                }
              }}
            >
              <OpticalDisc spinning={isPlaying} />
              <span className="r8-f-cover">
                <img
                  src={isInspecting && !viewfinderOpen ? focusTrack.cover : equippedTrack.cover}
                  alt=""
                  loading="eager"
                  decoding="sync"
                  className="r8-cover-img"
                />
              </span>
            </button>

            {/* Fujifilm OVF / GT7 Optical Viewfinder Reveal (natural aspect ratio, zero layout shift) */}
            <div
              className="r8-f-vf-slot"
              data-open={viewfinderOpen ? "true" : "false"}
            >
              <OpticalViewfinder
                track={focusTrack}
                livePhoto={focusLivePhoto}
                accentRgb={accentRgb}
                isDark={isDark}
                open={viewfinderOpen}
                className="r8-vf--deck"
              />
            </div>
          </div>
        </div>

        {/* Meta + Apple Liquid Glass Transport Capsule + Hairline Scrubber */}
        <div className="r8-f-bar">
          <div className="r8-f-meta">
            <p className="r8-title">
              <span>{focusTrack.title}</span>
              {isPlaying && focusTrack.id === equippedTrack.id ? (
                <PlayingBars playing />
              ) : null}
            </p>
            <p className="r8-artist">{focusTrack.artist}</p>
          </div>

          <div className="r8-glass-capsule" role="group" aria-label="Playback controls">
            <button
              type="button"
              className="r8-glass-btn"
              aria-label="Previous track"
              onClick={() => onStepTrack(-1)}
            >
              <PrevGlyph />
            </button>
            <button
              type="button"
              className="r8-glass-btn r8-glass-btn--play"
              data-playing={isPlaying ? "true" : "false"}
              aria-label={isPlaying ? `Pause ${equippedTrack.title}` : `Play ${equippedTrack.title}`}
              onClick={onTogglePlay}
            >
              <PlayGlyph playing={isPlaying} />
            </button>
            <button
              type="button"
              className="r8-glass-btn"
              aria-label="Next track"
              onClick={() => onStepTrack(1)}
            >
              <NextGlyph />
            </button>
          </div>
        </div>

        <HairlineScrubber
          visibleProgress={visibleProgress}
          elapsedSec={elapsedSec}
          durationSec={durationSec}
          showTime={showTime}
          onSeek={onSeek}
          onScrubStart={onScrubStart}
          onScrubMove={onScrubMove}
          onScrubEnd={onScrubEnd}
        />

        {/* Nintendo Switch-inspired 9-cover Contact Strip with Gliding Outer Focus Reticle */}
        <div
          className="r8-f-strip"
          role="listbox"
          aria-label="Favorite tracks"
          onPointerLeave={() => setInspectedIdx(null)}
        >
          {/* Gliding Game UI Focus Reticle (tocTrail critically damped spring) */}
          <span
            ref={stripFReticleRef}
            className="r8-f-reticle"
            data-active={isInspecting ? "inspect" : "equipped"}
            aria-hidden="true"
          >
            <span className="r8-reticle-corner r8-reticle-corner--tl" />
            <span className="r8-reticle-corner r8-reticle-corner--tr" />
            <span className="r8-reticle-corner r8-reticle-corner--bl" />
            <span className="r8-reticle-corner r8-reticle-corner--br" />
          </span>

          {tracks.map((track, idx) => {
            const isEquipped = idx === selectedIdx;
            const isFocused = idx === inspectedIdx;
            const hasLive = Boolean(ABOUT_R8_LIVE_PHOTOS[track.id]);
            return (
              <button
                key={track.id}
                ref={(el) => {
                  stripFTileRefs.current[idx] = el;
                }}
                type="button"
                role="option"
                aria-selected={isEquipped}
                aria-label={`${track.title} by ${track.artist}`}
                className="r8-f-tile"
                data-equipped={isEquipped ? "true" : "false"}
                data-focused={isFocused ? "true" : "false"}
                data-photographed={track.photographed ? "true" : "false"}
                data-has-photo={hasLive ? "true" : "false"}
                onPointerEnter={(e) => handleTrackEnter(idx, e)}
                onFocus={() => setInspectedIdx(idx)}
                onBlur={() => setInspectedIdx(null)}
                onClick={(e) => handleTrackClick(idx, e)}
              >
                <span className="r8-f-tile-frame">
                  <img
                    src={track.cover}
                    alt=""
                    loading="eager"
                    decoding="sync"
                    className="r8-cover-img"
                  />
                  {track.photographed ? (
                    <span
                      className="r8-f-tile-pip-vf"
                      data-live={hasLive ? "true" : "false"}
                      aria-hidden="true"
                    />
                  ) : null}
                </span>
                {/* Persistent Equipped indicator (never moves on hover) */}
                <span className="r8-f-equipped-pip" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════
  // CONCEPT G (?player=g): Inspect Index
  // NieR:Automata / PS3 XMB Two-Pane Roster x Bright-Frame Aperture x TD Risograph Bloom
  // ════════════════════════════════════════════════════════════════════════
  if (variant === "g") {
    return (
      <div
        className="r8-root r8-g"
        style={rootStyle}
        data-playing={isPlaying ? "true" : "false"}
        data-inspecting={isInspecting ? "true" : "false"}
        data-viewfinder={viewfinderOpen ? "true" : "false"}
        onPointerLeave={() => setInspectedIdx(null)}
      >
        {/* Left Optical Specimen Stage (fixed height = 0px layout shift) */}
        <div className="r8-g-left">
          <div ref={stageGRef} className="r8-g-stage">
            <HalftoneStageCanvas
              mode="bloom"
              extractedHex={activeExtractedHex}
              fallbackHex={activeFallbackHex}
              isPlaying={isPlaying}
              inspectingPhoto={viewfinderOpen}
              visible={visible}
              analyserRef={analyserRef}
              hostRef={stageGRef}
              focusSizeRef={focusSizeGRef}
              epoch={epoch}
            />

            {/* Base square album sleeve (softly recedes into depth when live viewfinder focuses in) */}
            <button
              type="button"
              className="r8-g-cover-btn"
              data-receded={viewfinderOpen ? "true" : "false"}
              aria-label={isPlaying ? `Pause ${equippedTrack.title}` : `Play ${equippedTrack.title}`}
              onClick={() => {
                if (viewfinderOpen) {
                  setInspectedIdx(null);
                } else {
                  onTogglePlay();
                }
              }}
            >
              <img
                src={isInspecting && !viewfinderOpen ? focusTrack.cover : equippedTrack.cover}
                alt=""
                loading="eager"
                decoding="sync"
                className="r8-cover-img"
              />
            </button>

            {/* In-place Fujifilm Bright-Frame Optical Viewfinder Aperture */}
            <div className="r8-g-vf-layer" data-open={viewfinderOpen ? "true" : "false"}>
              <OpticalViewfinder
                track={focusTrack}
                livePhoto={focusLivePhoto}
                accentRgb={accentRgb}
                isDark={isDark}
                open={viewfinderOpen}
                className="r8-vf--index"
              />
            </div>
          </div>

          <div className="r8-g-controls">
            <HairlineScrubber
              visibleProgress={visibleProgress}
              elapsedSec={elapsedSec}
              durationSec={durationSec}
              showTime={showTime}
              compact
              onSeek={onSeek}
              onScrubStart={onScrubStart}
              onScrubMove={onScrubMove}
              onScrubEnd={onScrubEnd}
            />

            <div className="r8-g-transport" role="group" aria-label="Playback controls">
              <button
                type="button"
                className="r8-bare-btn"
                aria-label="Previous track"
                onClick={() => onStepTrack(-1)}
              >
                <PrevGlyph />
              </button>
              <button
                type="button"
                className="r8-bare-btn r8-bare-btn--play"
                data-playing={isPlaying ? "true" : "false"}
                aria-label={isPlaying ? `Pause ${equippedTrack.title}` : `Play ${equippedTrack.title}`}
                onClick={onTogglePlay}
              >
                <PlayGlyph playing={isPlaying} />
              </button>
              <button
                type="button"
                className="r8-bare-btn"
                aria-label="Next track"
                onClick={() => onStepTrack(1)}
              >
                <NextGlyph />
              </button>
            </div>
          </div>
        </div>

        {/* Right NieR:Automata / PS3 XMB Borderless Track Index */}
        <div
          className="r8-g-list"
          role="listbox"
          aria-label="Favorite tracks"
          onPointerLeave={() => setInspectedIdx(null)}
        >
          {/* Gliding NieR Focus Bar (tocTrail critically damped spring) */}
          <span
            ref={focusBarGRef}
            className="r8-g-focus-bar"
            data-visible={isInspecting ? "true" : "false"}
            aria-hidden="true"
          />

          {/* Persistent Equipped TOC Square (stays locked on playing/equipped track) */}
          <span
            ref={equippedPipGRef}
            className="r8-g-equipped-sq"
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
                  rowGRefs.current[idx] = el;
                }}
                type="button"
                role="option"
                aria-selected={isEquipped}
                className="r8-g-row"
                data-equipped={isEquipped ? "true" : "false"}
                data-focused={isFocused ? "true" : "false"}
                data-dimmed={isInspecting && !isFocused && !isEquipped ? "true" : "false"}
                onPointerEnter={(e) => handleTrackEnter(idx, e)}
                onFocus={() => setInspectedIdx(idx)}
                onBlur={() => setInspectedIdx(null)}
                onClick={(e) => handleTrackClick(idx, e)}
              >
                <span className="r8-g-row-title">
                  <span>{track.title}</span>
                  {isEquipped && isPlaying ? <PlayingBars playing /> : null}
                </span>
                <span className="r8-g-row-right">
                  <span className="r8-g-row-artist">{track.artist}</span>
                  <span className="r8-g-row-vf" aria-hidden="true">
                    {track.photographed ? <ViewfinderMiniGlyph hasPhoto={hasLive} /> : null}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════
  // CONCEPT H (?player=h): Crossbar Aperture
  // PS3 XMB / iPod Cover Flow Spatial Crossbar x Polar Orbital TD Halftone x Apple Dynamic Island Pill
  // ════════════════════════════════════════════════════════════════════════
  return (
    <div
      className="r8-root r8-h"
      style={rootStyle}
      data-playing={isPlaying ? "true" : "false"}
      data-inspecting={isInspecting ? "true" : "false"}
      data-viewfinder={viewfinderOpen ? "true" : "false"}
      onPointerLeave={() => setInspectedIdx(null)}
    >
      {/* Top Vernier Index Rail (Fred Austin / PS3 XMB ticks — hoverable & clickable) */}
      <div
        className="r8-h-vernier"
        role="tablist"
        aria-label="Select track"
        onPointerLeave={() => setInspectedIdx(null)}
      >
        <span
          ref={vernierReticleHRef}
          className="r8-h-vernier-reticle"
          data-inspecting={isInspecting ? "true" : "false"}
          aria-hidden="true"
        />
        {tracks.map((track, idx) => {
          const isEquipped = idx === selectedIdx;
          const isFocused = idx === inspectedIdx;
          return (
            <button
              key={track.id}
              ref={(el) => {
                vernierTickHRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isEquipped}
              aria-label={`${track.title} by ${track.artist}`}
              className="r8-h-vernier-tick"
              data-equipped={isEquipped ? "true" : "false"}
              data-focused={isFocused ? "true" : "false"}
              data-photographed={track.photographed ? "true" : "false"}
              onPointerEnter={(e) => handleTrackEnter(idx, e)}
              onFocus={() => setInspectedIdx(idx)}
              onBlur={() => setInspectedIdx(null)}
              onClick={(e) => handleTrackClick(idx, e)}
            >
              <span className="r8-h-vernier-line" aria-hidden="true" />
            </button>
          );
        })}
      </div>

      {/* Spatial Crossbar Stage over Polar Orbital TouchDesigner Halftone */}
      <div
        ref={stageHRef}
        className="r8-h-stage"
        role="listbox"
        aria-label="Favorite tracks"
        onPointerDown={(e) => {
          swipeStartXRef.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (swipeStartXRef.current === null) return;
          const dx = e.clientX - swipeStartXRef.current;
          swipeStartXRef.current = null;
          if (Math.abs(dx) > 42) {
            onStepTrack(dx < 0 ? 1 : -1);
          }
        }}
        onPointerCancel={() => {
          swipeStartXRef.current = null;
        }}
      >
        <HalftoneStageCanvas
          mode="orbital"
          extractedHex={activeExtractedHex}
          fallbackHex={activeFallbackHex}
          isPlaying={isPlaying}
          inspectingPhoto={viewfinderOpen}
          focalBiasX={hoveredOffsetH * 42}
          visible={visible}
          analyserRef={analyserRef}
          hostRef={stageHRef}
          epoch={epoch}
        />

        {/* Cover Flow / XMB spatial covers (gently part & dim when the viewfinder aperture opens) */}
        <div className="r8-h-crossbar" data-parted={viewfinderOpen ? "true" : "false"}>
          {crossbarItems.map(({ offset, idx, track }) => {
            const isEquipped = offset === 0;
            const isFocused = idx === inspectedIdx;
            const hasLive = Boolean(ABOUT_R8_LIVE_PHOTOS[track.id]);
            return (
              <div
                key={track.id}
                className="r8-h-slot"
                data-offset={String(offset)}
                data-equipped={isEquipped ? "true" : "false"}
                data-focused={isFocused ? "true" : "false"}
              >
                <button
                  type="button"
                  role="option"
                  aria-selected={isEquipped}
                  aria-label={`${track.title} by ${track.artist}`}
                  className="r8-h-sleeve"
                  onPointerEnter={(e) => handleTrackEnter(idx, e)}
                  onFocus={() => setInspectedIdx(idx)}
                  onBlur={() => setInspectedIdx(null)}
                  onClick={(e) => handleTrackClick(idx, e)}
                >
                  <img
                    src={track.cover}
                    alt=""
                    loading="eager"
                    decoding="sync"
                    className="r8-cover-img"
                  />
                  {track.photographed ? (
                    <span
                      className="r8-h-slot-vf-dot"
                      data-live={hasLive ? "true" : "false"}
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              </div>
            );
          })}
        </div>

        {/* Center Optical Viewfinder Loupe (emerges cleanly in the parted crossbar space, 0px shift) */}
        <div
          className="r8-h-loupe"
          data-open={viewfinderOpen ? "true" : "false"}
          onClick={() => {
            if (viewfinderOpen) setInspectedIdx(null);
          }}
        >
          <OpticalViewfinder
            track={focusTrack}
            livePhoto={focusLivePhoto}
            accentRgb={accentRgb}
            isDark={isDark}
            open={viewfinderOpen}
            className="r8-vf--loupe"
          />
        </div>
      </div>

      {/* Apple Dynamic Island-inspired Floating Liquid Glass Transport Pill */}
      <div className="r8-h-island">
        <div className="r8-h-island-top">
          <div className="r8-h-island-meta">
            <p className="r8-title r8-title--compact">
              <span>{focusTrack.title}</span>
              {isPlaying && focusTrack.id === equippedTrack.id ? <PlayingBars playing /> : null}
            </p>
            <p className="r8-artist r8-artist--compact">{focusTrack.artist}</p>
          </div>

          <div className="r8-h-island-controls" role="group" aria-label="Playback controls">
            <button
              type="button"
              className="r8-glass-btn"
              aria-label="Previous track"
              onClick={() => onStepTrack(-1)}
            >
              <PrevGlyph />
            </button>
            <button
              type="button"
              className="r8-glass-btn r8-glass-btn--play"
              data-playing={isPlaying ? "true" : "false"}
              aria-label={isPlaying ? `Pause ${equippedTrack.title}` : `Play ${equippedTrack.title}`}
              onClick={onTogglePlay}
            >
              <PlayGlyph playing={isPlaying} />
            </button>
            <button
              type="button"
              className="r8-glass-btn"
              aria-label="Next track"
              onClick={() => onStepTrack(1)}
            >
              <NextGlyph />
            </button>
          </div>
        </div>

        <HairlineScrubber
          visibleProgress={visibleProgress}
          elapsedSec={elapsedSec}
          durationSec={durationSec}
          showTime={showTime}
          compact
          onSeek={onSeek}
          onScrubStart={onScrubStart}
          onScrubMove={onScrubMove}
          onScrubEnd={onScrubEnd}
        />
      </div>
    </div>
  );
}
