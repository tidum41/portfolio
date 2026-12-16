"use client";

import "./AboutPlayerR7.css";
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
import type { AboutDTrack } from "@/lib/aboutDirectionD";

export type R7PlayerVariant = "c" | "d" | "e";

export interface AboutPlayerR7Props {
  variant: R7PlayerVariant;
  visible: boolean;
  tracks: readonly AboutDTrack[];
  selectedIdx: number;
  isPlaying: boolean;
  visibleProgress: number;
  elapsedSec: number;
  durationSec: number;
  showTime: boolean;
  photoFilterOn: boolean;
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

/** Curated chromatic anchor hints for covers whose dominant dark/white pixels
 *  quantize near neutral gray, ensuring every track still casts a tasteful
 *  album-derived color halftone while staying true to its cover palette. */
const FALLBACK_TINTS: Record<string, string> = {
  "1": "#7C6FA6", // Jane Remover - Flash in the Pan (moody indigo-slate)
  "2": "#8FB2A6", // Bladee - Noblest Strive (ethereal sage-mint)
  "3": "#8A94A0", // Ecco2K - Calcium (cool pearl-slate)
  "4": "#C85334", // The Marías - Jupiter (warm ember vermilion)
  "5": "#7B98CF", // yeule - dazies (luminous periwinkle-ice)
  "6": "#6888C2", // Yung Lean & Bladee - Hennessy & Sailor Moon (cobalt)
  "7": "#B46D6A", // Joji - Can't Get Over You (warm rose-terracotta)
  "8": "#8B4E68", // Playboi Carti - Lean 4 Real (noir plum)
  "9": "#C29252", // keshi - B.Y.S. (golden-hour amber)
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
  return [132, 117, 160];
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
 * Theme-aware color adaptation (evolved from 74cbe313 AboutCoverBloom.tsx).
 * Preserves authentic album hue while ensuring chromatic clarity on both
 * #FBFBFB light and #101214 dark surfaces. If an extracted bucket is nearly
 * achromatic (dark concert cover), softly blends toward the cover's curated hue.
 */
function adaptAlbumColor(extractedHex: string, fallbackHex: string, dark: boolean): RGB {
  let [r, g, b] = parseHex(extractedHex);
  let [h, s, l] = rgbToHsl(r, g, b);

  if (s < 0.14) {
    const [fr, fg, fb] = parseHex(fallbackHex);
    const [fh, fs, fl] = rgbToHsl(fr, fg, fb);
    const mix = Math.min(1, (0.14 - s) / 0.14);
    h = fh;
    s = s * (1 - mix * 0.78) + fs * (mix * 0.78);
    l = l * (1 - mix * 0.5) + fl * (mix * 0.5);
  }

  if (dark) {
    const nextL = Math.max(0.54, Math.min(0.76, l < 0.52 ? l + 0.24 : l));
    const nextS = s > 0.08 ? Math.max(0.34, Math.min(0.82, s * 1.18)) : 0.14;
    return hslToRgb(h, nextS, nextL);
  }
  const nextL = Math.max(0.36, Math.min(0.56, l > 0.58 ? 0.5 : l < 0.34 ? 0.42 : l));
  const nextS = s > 0.08 ? Math.max(0.32, Math.min(0.78, s * 1.15)) : 0.14;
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
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="2.8" y="2" width="2.8" height="10" rx="0.6" fill="currentColor" />
      <rect x="8.4" y="2" width="2.8" height="10" rx="0.6" fill="currentColor" />
    </svg>
  ) : (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M3.4 2L12 7L3.4 12V2Z" fill="currentColor" />
    </svg>
  );
}

function PrevGlyph() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="2.3" y="3.1" width="1.35" height="7.8" rx="0.4" fill="currentColor" />
      <path d="M11.3 3.2L5.1 7L11.3 10.8V3.2Z" fill="currentColor" />
    </svg>
  );
}

function NextGlyph() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M2.7 3.2L8.9 7L2.7 10.8V3.2Z" fill="currentColor" />
      <rect x="10.35" y="3.1" width="1.35" height="7.8" rx="0.4" fill="currentColor" />
    </svg>
  );
}

function QuietCameraGlyph() {
  return (
    <svg
      className="r7-cam-icon"
      width="13"
      height="13"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2.5 5.2C2.5 4.54 3.04 4 3.7 4H5.1L6 2.8H10L10.9 4H12.3C12.96 4 13.5 4.54 13.5 5.2V11.8C13.5 12.46 12.96 13 12.3 13H3.7C3.04 13 2.5 12.46 2.5 11.8V5.2Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="8.5" r="2.2" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

/**
 * Shared single-canvas Colored Halftone + TouchDesigner Visual Engine.
 * Supports three distinct generative modes:
 *  - "silk"    (Concept C): Multi-strand drifting halftone silk ribbons + cover halo + feedback wake + pointer lens.
 *  - "orbital" (Concept D): Concentric polar halftone point field + harmonic standing audio lobes + pointer lens.
 *  - "bloom"   (Concept E): Dense square-perimeter risograph halftone bloom + curl-flow drift + feedback trail + pointer lens.
 *
 * Hero pattern rule: STRICTLY NO outward ripples. Pointer uses static eased
 * gravitational lens attraction: (d / (R * 0.4289)) * exp(-d^2 / R^2) * pull.
 * Performance: single canvas, DPR <= 2, IntersectionObserver + visibilitychange
 * pause when off-screen/hidden, static single frame under prefers-reduced-motion.
 */
function HalftoneBackdropCanvas({
  mode,
  extractedHex,
  fallbackHex,
  isPlaying,
  visible,
  analyserRef,
  hostRef,
  coverSizeRef,
  trackEpoch,
}: {
  mode: "silk" | "orbital" | "bloom";
  extractedHex: string;
  fallbackHex: string;
  isPlaying: boolean;
  visible: boolean;
  analyserRef: RefObject<AnalyserNode | null>;
  hostRef: RefObject<HTMLElement | null>;
  coverSizeRef?: RefObject<{ w: number; h: number }>;
  trackEpoch: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentRgbRef = useRef<RGB>(parseHex(fallbackHex));
  const fromRgbRef = useRef<RGB>(parseHex(fallbackHex));
  const targetRgbRef = useRef<RGB>(parseHex(fallbackHex));
  const lerpStartRef = useRef<number>(0);
  const darkRef = useRef<boolean>(false);

  // Smoothed pointer state (static eased lens, never ripples)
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

  // Coarse TouchDesigner Feedback-TOP persistence grid (36 x 20)
  const FB_W = 36;
  const FB_H = 20;
  const feedbackRef = useRef<Float32Array>(new Float32Array(FB_W * FB_H));

  // Audio analysis smoothing buffers
  const freqBufRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const timeBufRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const smoothRmsRef = useRef<number>(0);
  const smoothBassRef = useRef<number>(0);
  const smoothMidRef = useRef<number>(0);
  const playEnergyRef = useRef<number>(0);
  const trackPulseRef = useRef<number>(0);

  // Trigger a gentle chromatic settle pulse on track switch (no ripple, just warm feedback decay)
  useEffect(() => {
    if (trackEpoch > 0) {
      trackPulseRef.current = 1;
    }
  }, [trackEpoch]);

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
    const adapted = adaptAlbumColor(extractedHex, fallbackHex, darkRef.current);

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

    // Pointer listeners on host (fine pointer only)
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

        // Gentle organic cadence while audio buffer warms up or in muted headless mode
        const floorBeat =
          0.11 +
          0.05 * Math.sin(simTime * 3.1) +
          0.03 * Math.sin(simTime * 5.7 + 1.1);
        rms = Math.max(rms, floorBeat);
        bass = Math.max(bass, 0.22 + 0.14 * Math.sin(simTime * 2.6));
        mid = Math.max(mid, 0.18 + 0.1 * Math.cos(simTime * 3.8));
      }

      const alpha = Math.min(1, dtSec * 8.5);
      smoothRmsRef.current += (rms - smoothRmsRef.current) * alpha;
      smoothBassRef.current += (bass - smoothBassRef.current) * alpha;
      smoothMidRef.current += (mid - smoothMidRef.current) * alpha;

      const targetPlay = isPlaying ? 1 : 0;
      playEnergyRef.current += (targetPlay - playEnergyRef.current) * Math.min(1, dtSec * 4.5);
      trackPulseRef.current *= Math.pow(0.08, dtSec);
      if (trackPulseRef.current < 0.004) trackPulseRef.current = 0;
    };

    const drawFrame = (now: number, dtSec: number) => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      if (w <= 0 || h <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }

      // Color RGB lerp (280ms ease-out quad)
      let colorLerping = false;
      if (lerpStartRef.current > 0) {
        const p = Math.min(1, (now - lerpStartRef.current) / 280);
        const e = p * (2 - p);
        const f = fromRgbRef.current;
        const t = targetRgbRef.current;
        currentRgbRef.current = [
          f[0] + (t[0] - f[0]) * e,
          f[1] + (t[1] - f[1]) * e,
          f[2] + (t[2] - f[2]) * e,
        ];
        if (p < 1) colorLerping = true;
        else lerpStartRef.current = -1;
      }

      // Smooth pointer lens state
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

      // Update coarse TD Feedback-TOP trail grid (gentle decay + pointer / audio deposit)
      const fb = feedbackRef.current;
      const decay = Math.pow(0.18, dtSec);
      for (let i = 0; i < fb.length; i++) {
        fb[i] *= decay;
      }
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
      const bass = smoothBassRef.current;
      const mid = smoothMidRef.current;
      const rms = smoothRmsRef.current;
      const pulse = trackPulseRef.current;

      const fillStr = rgbCss(rgb, 1);
      ctx.fillStyle = fillStr;

      const cx = w * 0.5;
      const cy = h * 0.5;
      const reduced = reducedMotion();
      const t = reduced ? 0.6 : simTime;

      // ──────────────────────────────────────────────────────────────────
      // MODE 1: SILK (Concept C - Floating Cover Flow + Tinted Halftone Silk)
      // ──────────────────────────────────────────────────────────────────
      if (mode === "silk") {
        const pitch = w < 440 ? 4.4 : 4.2;
        const baseAlpha = dark ? 0.74 : 0.64;
        const lensR = 135;
        const lensPull = 8.5 * ps.presence;
        const invLensNorm = 1 / (lensR * 0.4289);
        const invLensR2 = 1 / (lensR * lensR);

        const startX = (w % pitch) * 0.5;
        const startY = (h % pitch) * 0.5;
        const waveSpeed = 0.42 + playE * 0.48;
        const audioAmp = 1 + bass * 0.32 + pulse * 0.14;

        for (let y = startY; y < h; y += pitch) {
          const ny = y / h;
          const dyEdge = (ny - 0.5) * 2; // -1..1
          const vFeather = Math.max(0, 1 - dyEdge * dyEdge);
          if (vFeather <= 0.01) continue;
          const vSmooth = vFeather * Math.sqrt(vFeather);

          for (let x = startX; x < w; x += pitch) {
            const nx = x / w;
            const dxEdge = (nx - 0.5) * 2; // -1..1
            const hFeather = Math.max(0, 1 - dxEdge * dxEdge);
            if (hFeather <= 0.01) continue;
            const edgeFeather = hFeather * vSmooth;

            // 1. Soft colored halo behind center hero sleeve (reaches clearly above & below cover)
            const ex = (x - cx) / (w * 0.38);
            const ey = (y - cy) / (h * 0.5);
            const eDist = Math.sqrt(ex * ex + ey * ey);
            const halo = eDist < 1 ? Math.pow(1 - eDist, 1.45) * (0.86 + rms * 0.45) : 0;

            // 2. PS3-inspired multi-strand drifting halftone silk ribbons
            const wx = nx * 5.4;
            const y1 = 0.5 + 0.27 * audioAmp * Math.sin(wx * 0.85 - t * waveSpeed * 0.9);
            const y2 = 0.5 + 0.23 * audioAmp * Math.sin(wx * 1.25 + t * waveSpeed * 0.65 + 1.4);
            const y3 = 0.5 + 0.19 * audioAmp * Math.cos(wx * 1.6 - t * waveSpeed * 1.15 + 2.7);

            const d1 = Math.abs(ny - y1);
            const d2 = Math.abs(ny - y2);
            const d3 = Math.abs(ny - y3);

            const s1 = Math.exp(-(d1 * d1) / (0.02 + bass * 0.01));
            const s2 = Math.exp(-(d2 * d2) / (0.016 + mid * 0.008)) * 0.84;
            const s3 = Math.exp(-(d3 * d3) / (0.012)) * 0.62;
            const ribbon = Math.min(1, s1 + s2 + s3) * (0.78 + playE * 0.22);

            // 3. Feedback trail energy boost
            const fbVal = sampleFeedback(nx, ny);

            let tone = Math.min(1, Math.max(halo, ribbon * 0.96) + fbVal * 0.42);
            tone *= edgeFeather;
            if (tone < 0.02) continue;

            // Static eased gravitational lens toward pointer (NO ripples)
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

            const dotR = (0.36 + Math.pow(tone, 0.82) * 1.52) * (1 + rms * 0.22 + lensLift);
            const alpha = Math.min(0.92, baseAlpha * (0.32 + 0.68 * tone) + lensLift * 0.25);
            if (alpha < 0.02 || dotR < 0.24) continue;

            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.arc(px, py, dotR, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // ──────────────────────────────────────────────────────────────────
      // MODE 2: ORBITAL (Concept D - Open-Air Platter + Polar TD Dot Field)
      // ──────────────────────────────────────────────────────────────────
      else if (mode === "orbital") {
        const baseAlpha = dark ? 0.78 : 0.64;
        const maxR = Math.min(w * 0.5, h * 0.5);
        const ringStep = w < 440 ? 5.0 : 4.7;
        const arcStep = w < 440 ? 5.0 : 4.7;
        const lensR = 140;
        const lensPull = 9.0 * ps.presence;
        const invLensNorm = 1 / (lensR * 0.4289);
        const invLensR2 = 1 / (lensR * lensR);

        // Shift center slightly right when disc is extended so field cradles sleeve + disc pair
        const fieldCx = cx + playE * (w < 440 ? 8 : 14);
        const fieldCy = cy;
        const minR = w < 440 ? 52 : 66;
        const rings = Math.floor((maxR - minR) / ringStep);

        for (let rIdx = 0; rIdx <= rings; rIdx++) {
          const rBase = minR + rIdx * ringStep;
          const normR = (rBase - minR) / Math.max(1, maxR - minR); // 0..1
          const radialFeather = Math.pow(Math.max(0, 1 - normR), 1.45);
          if (radialFeather < 0.015) continue;

          const circumference = 2 * Math.PI * rBase;
          const count = Math.max(16, Math.round(circumference / arcStep));
          // Subtle TouchDesigner counter-rotating orbital shear
          const dir = rIdx % 2 === 0 ? 1 : -1;
          const phaseOffset =
            t * (0.045 + playE * 0.14) * dir * (1 - normR * 0.55) +
            rIdx * 0.19;

          for (let i = 0; i < count; i++) {
            const theta = (i / count) * Math.PI * 2 + phaseOffset;

            // Harmonic standing audio lobes (TD Audio Spectrum CHOP -> Polar Instancing)
            const lobe3 = Math.sin(theta * 3 - t * (0.55 + playE * 0.65) + normR * 2.4);
            const lobe5 = Math.cos(theta * 5 + t * (0.35 + playE * 0.55) - normR * 3.1);
            const harmonic =
              0.52 +
              0.28 * lobe3 * (0.45 + bass * 0.85) +
              0.2 * lobe5 * (0.35 + mid * 0.85);

            // Subtle radial breathing of ring radius on bass (calm, organic, zero jitter)
            const rLive =
              rBase +
              (lobe3 * 2.8 * (0.35 + bass * 1.1) + lobe5 * 1.4 * mid) *
                (0.4 + playE * 0.6) *
                (1 - normR * 0.4);

            let px = fieldCx + Math.cos(theta) * rLive;
            let py = fieldCy + Math.sin(theta) * rLive;

            // Keep strict elliptical containment inside canvas
            if (px < 4 || px > w - 4 || py < 4 || py > h - 4) continue;
            const ex = (px - cx) / (w * 0.5);
            const ey = (py - cy) / (h * 0.5);
            const boxFeather = Math.max(0, 1 - Math.max(ex * ex, ey * ey));
            if (boxFeather <= 0.01) continue;

            const fbVal = sampleFeedback(px / w, py / h);

            // Static eased gravitational lens toward pointer (NO ripples)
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
                lensLift = fall * ps.presence * 0.32;
              }
            }

            const tone = Math.min(
              1,
              radialFeather * Math.min(1, boxFeather * 1.6) * (0.48 + 0.58 * harmonic + pulse * 0.18) +
                fbVal * 0.35,
            );
            if (tone < 0.025) continue;

            const dotR = (0.34 + Math.pow(tone, 0.82) * 1.5) * (1 + rms * 0.24 + lensLift);
            const alpha = Math.min(0.9, baseAlpha * (0.24 + 0.76 * tone) + lensLift * 0.25);
            if (alpha < 0.02 || dotR < 0.24) continue;

            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.arc(px, py, dotR, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // ──────────────────────────────────────────────────────────────────
      // MODE 3: BLOOM (Concept E - Editorial Risograph Curl-Flow Bloom)
      // ──────────────────────────────────────────────────────────────────
      else {
        const pitch = 3.5;
        const baseAlpha = dark ? 0.78 : 0.65;
        const cW = coverSizeRef?.current?.w || Math.min(196, w - 72);
        const cH = coverSizeRef?.current?.h || Math.min(196, h - 72);
        const halfW = cW * 0.5;
        const halfH = cH * 0.5;
        const padX = Math.max(24, (w - cW) * 0.5 - 2);
        const padY = Math.max(24, (h - cH) * 0.5 - 2);
        const breath = 1 + rms * 0.22 + pulse * 0.08;
        const reachX = padX * Math.min(1.16, breath);
        const reachY = padY * Math.min(1.16, breath);

        const lensR = 115;
        const lensPull = 7.5 * ps.presence;
        const invLensNorm = 1 / (lensR * 0.4289);
        const invLensR2 = 1 / (lensR * lensR);

        const startX = (w % pitch) * 0.5;
        const startY = (h % pitch) * 0.5;
        const flowSpeed = 0.5 + playE * 0.65;

        for (let y = startY; y < h; y += pitch) {
          const dy = Math.abs(y - cy) - halfH;
          const oy = dy > 0 ? dy : 0;
          if (oy >= reachY) continue;
          const ny = oy / reachY;
          const ny2 = ny * ny;

          for (let x = startX; x < w; x += pitch) {
            const dx = Math.abs(x - cx) - halfW;
            const ox = dx > 0 ? dx : 0;
            // Skip dots completely hidden under the opaque square cover
            if (ox === 0 && oy === 0) continue;
            if (ox >= reachX) continue;

            const nx = ox / reachX;
            const normDist = Math.sqrt(nx * nx + ny2);
            if (normDist >= 1) continue;

            // Smooth exact-zero cubic-ish perimeter falloff (Direction E signature)
            const u = 1 - normDist;
            const baseFalloff = u * u * Math.sqrt(u);

            // TouchDesigner dual-octave curl-like flow field modulating the bloom aura
            const gx = x * 0.032;
            const gy = y * 0.032;
            const flowA = Math.sin(gx + t * flowSpeed * 0.95 + Math.cos(gy * 1.2 - t * 0.48));
            const flowB = Math.cos(gy * 1.35 - t * flowSpeed * 0.75 + Math.sin(gx * 0.95 + t * 0.38));
            const curlMod = 0.74 + 0.34 * (flowA * 0.6 + flowB * 0.4) * (0.6 + bass * 0.8);

            // Subtle tangential flow displacement (kept well inside boundary so edges stay clean)
            let px = x + flowA * (1.5 + playE * 1.8) * u;
            let py = y + flowB * (1.5 + playE * 1.8) * u;

            const fbVal = sampleFeedback(x / w, y / h);

            // Static eased gravitational lens toward pointer (NO ripples)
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
            const dotR = (0.28 + 1.18 * tone) * (1 + rms * 0.18 + lensLift);
            const alpha = Math.min(0.92, baseAlpha * tone + lensLift * 0.22 * u);
            if (alpha < 0.015 || dotR < 0.22) continue;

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

      const stillLerping = drawFrame(now, dtSec);

      // Pause completely under reduced motion once single frame is drawn
      if (reduced) return;

      // Keep running smoothly while visible for calm TD drift / playback / pointer lens / color lerp
      if (inView && tabVisible && visible && (isPlaying || stillLerping || true)) {
        rafId = requestAnimationFrame(loop);
      }
    };

    const startOrSnap = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      lastDraw = 0;
      if (inView && tabVisible && visible) {
        rafId = requestAnimationFrame(loop);
      }
    };

    // IntersectionObserver: stop rAF completely when scrolled off-screen
    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              inView = Boolean(entry?.isIntersecting);
              if (inView && tabVisible && visible && !rafId) {
                lastDraw = 0;
                rafId = requestAnimationFrame(loop);
              } else if (!inView && rafId) {
                cancelAnimationFrame(rafId);
                rafId = 0;
              }
            },
            { rootMargin: "80px 0px" },
          )
        : null;
    io?.observe(host);

    const onVisibility = () => {
      tabVisible = document.visibilityState !== "hidden";
      if (tabVisible && inView && visible && !rafId) {
        lastDraw = 0;
        rafId = requestAnimationFrame(loop);
      } else if (!tabVisible && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    // Watch theme changes (light <-> dark)
    const mo = new MutationObserver(() => {
      const nextDark = readDark();
      if (nextDark !== darkRef.current) {
        darkRef.current = nextDark;
        const nextAdapted = adaptAlbumColor(extractedHex, fallbackHex, nextDark);
        currentRgbRef.current = nextAdapted;
        fromRgbRef.current = nextAdapted;
        targetRgbRef.current = nextAdapted;
        lerpStartRef.current = -1;
        startOrSnap();
      }
    });
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const ro = new ResizeObserver(() => startOrSnap());
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    startOrSnap();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      io?.disconnect();
      mo.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [mode, extractedHex, fallbackHex, isPlaying, visible, analyserRef, hostRef, coverSizeRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`r7-field-canvas r7-field-canvas--${mode}`}
    />
  );
}

/**
 * Halftone Dot / Tick Scrubber tinted to the active album color.
 *  - kind="dots": single row of crisp halftone dots (Concept C)
 *  - kind="ticks": vertical SoundCloud/Direction-E micro-ticks (Concept E)
 *  - kind="hairline": razor-thin album-tinted hairline (Concept D)
 */
function TintedScrubber({
  kind,
  visibleProgress,
  elapsedSec,
  durationSec,
  showTime,
  isPlaying,
  accentCss,
  onSeek,
  onScrubStart,
  onScrubMove,
  onScrubEnd,
}: {
  kind: "dots" | "ticks" | "hairline";
  visibleProgress: number;
  elapsedSec: number;
  durationSec: number;
  showTime: boolean;
  isPlaying: boolean;
  accentCss: string;
  onSeek: (ratio: number) => void;
  onScrubStart: (ratio: number) => void;
  onScrubMove: (ratio: number) => void;
  onScrubEnd: (ratio: number) => void;
}) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const [count, setCount] = useState(kind === "dots" ? 38 : 45);

  useEffect(() => {
    if (kind === "hairline") return;
    const el = railRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      if (w > 0) {
        const pitch = kind === "dots" ? 7 : 5;
        setCount(Math.max(22, Math.min(64, Math.floor(w / pitch))));
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [kind]);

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
  const activeIdx = Math.round(visibleProgress * (count - 1));

  return (
    <div
      className={`r7-scrub r7-scrub--${kind}`}
      style={{ "--r7-accent": accentCss } as CSSProperties}
    >
      <div
        ref={railRef}
        className="r7-scrub-hit"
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
        {kind === "hairline" ? (
          <div className="r7-scrub-line-track">
            <div className="r7-scrub-line-fill" style={{ width: `${pct.toFixed(2)}%` }} />
            <span
              className="r7-scrub-line-head"
              style={{ left: `${pct.toFixed(2)}%` }}
              aria-hidden="true"
            />
          </div>
        ) : kind === "dots" ? (
          <div className="r7-scrub-dots" aria-hidden="true">
            {Array.from({ length: count }, (_, i) => {
              const played = visibleProgress > 0 && i <= activeIdx;
              const nearHead = isPlaying && Math.abs(i - activeIdx) <= 2;
              return (
                <span
                  key={i}
                  className="r7-scrub-dot"
                  data-played={played ? "true" : "false"}
                  data-near={nearHead ? "true" : "false"}
                />
              );
            })}
          </div>
        ) : (
          <div className="r7-scrub-ticks" aria-hidden="true">
            {Array.from({ length: count }, (_, i) => {
              const played = visibleProgress > 0 && i <= activeIdx;
              // Deterministic quiet acoustic envelope silhouette
              const waveH =
                5 +
                Math.round(
                  4 *
                    Math.abs(
                      Math.sin(i * 0.42 + 0.6) * 0.65 +
                        Math.cos(i * 0.88 - 0.3) * 0.35,
                    ),
                );
              const major = i % 8 === 0;
              return (
                <span
                  key={i}
                  className="r7-scrub-tick"
                  data-played={played ? "true" : "false"}
                  data-major={major ? "true" : "false"}
                  style={{ height: `${major ? waveH + 2 : waveH}px` }}
                />
              );
            })}
          </div>
        )}
      </div>

      <div className="r7-scrub-times" data-visible={showTime ? "true" : "false"}>
        <span>{formatTime(elapsedSec)}</span>
        <span>{durationSec > 0 ? formatTime(durationSec) : "0:30"}</span>
      </div>
    </div>
  );
}

/** Translucent optical disc with engraved radial hairline + orbital progress arc (Concept D). */
function OpticalPlatterSvg({
  progress,
  accentCss,
  isPlaying,
}: {
  progress: number;
  accentCss: string;
  isPlaying: boolean;
}) {
  const arcR = 30;
  const circ = 2 * Math.PI * arcR;
  const dashOffset = circ * (1 - Math.min(1, Math.max(0, progress)));

  return (
    <svg className="r7-platter-svg" viewBox="0 0 200 200" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="r7-disc-tint" cx="44%" cy="42%" r="58%">
          <stop offset="0%" stopColor={accentCss} stopOpacity="0.22" />
          <stop offset="60%" stopColor={accentCss} stopOpacity="0.1" />
          <stop offset="100%" stopColor={accentCss} stopOpacity="0.24" />
        </radialGradient>
        <linearGradient id="r7-disc-sheen" x1="8%" y1="10%" x2="92%" y2="90%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.16" />
          <stop offset="30%" stopColor="currentColor" stopOpacity="0.02" />
          <stop offset="52%" stopColor="currentColor" stopOpacity="0.2" />
          <stop offset="76%" stopColor="currentColor" stopOpacity="0.03" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.14" />
        </linearGradient>
      </defs>

      {/* Spinning disc body */}
      <g className="r7-platter-rotor" data-playing={isPlaying ? "true" : "false"}>
        <circle
          cx="100"
          cy="100"
          r="95"
          fill="var(--color-bg)"
          fillOpacity="0.72"
          stroke={accentCss}
          strokeOpacity="0.45"
          strokeWidth="1"
        />
        <circle cx="100" cy="100" r="94.5" fill="url(#r7-disc-tint)" />
        <circle cx="100" cy="100" r="94.5" fill="url(#r7-disc-sheen)" />

        {/* Concentric optical tracks */}
        <circle cx="100" cy="100" r="82" stroke="currentColor" strokeOpacity="0.12" strokeWidth="0.75" />
        <circle cx="100" cy="100" r="68" stroke="currentColor" strokeOpacity="0.09" strokeWidth="0.75" />
        <circle cx="100" cy="100" r="52" stroke="currentColor" strokeOpacity="0.12" strokeWidth="0.75" />

        {/* TP-7 radial cue hairline */}
        <line
          x1="100"
          y1="38"
          x2="100"
          y2="86"
          stroke={accentCss}
          strokeOpacity="0.78"
          strokeWidth="1.25"
        />
        <line
          x1="100"
          y1="158"
          x2="100"
          y2="178"
          stroke="currentColor"
          strokeOpacity="0.24"
          strokeWidth="1"
        />
      </g>

      {/* Stationary inner clamping ring + orbital progress arc */}
      <circle
        cx="100"
        cy="100"
        r={arcR}
        stroke="currentColor"
        strokeOpacity="0.14"
        strokeWidth="1.4"
      />
      {progress > 0.002 ? (
        <circle
          cx="100"
          cy="100"
          r={arcR}
          stroke={accentCss}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeDasharray={circ.toFixed(2)}
          strokeDashoffset={dashOffset.toFixed(2)}
          transform="rotate(-90 100 100)"
        />
      ) : null}

      <circle
        cx="100"
        cy="100"
        r="19"
        fill="var(--color-bg)"
        fillOpacity="0.92"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="1"
      />
      <circle
        cx="100"
        cy="100"
        r="9.5"
        fill="var(--color-bg)"
        stroke="currentColor"
        strokeOpacity="0.32"
        strokeWidth="1"
      />
    </svg>
  );
}

export default function AboutPlayerR7({
  variant,
  visible,
  tracks,
  selectedIdx,
  isPlaying,
  visibleProgress,
  elapsedSec,
  durationSec,
  showTime,
  photoFilterOn,
  analyserRef,
  onSelectTrack,
  onTogglePlay,
  onStepTrack,
  onSeek,
  onScrubStart,
  onScrubMove,
  onScrubEnd,
}: AboutPlayerR7Props) {
  // Reuse the site's shared useAlbumColors hook mapped onto the 9 albums
  const albumList: Album[] = useMemo(
    () =>
      tracks.map((t) => {
        const match = CD_ALBUMS.find((a) => a.id === t.id);
        return {
          id: t.id,
          title: t.title,
          artist: t.artist,
          color: match?.color ?? FALLBACK_TINTS[t.id] ?? "#8475A0",
          artUrl: t.cover,
          audioUrl: t.audioUrl,
        };
      }),
    [tracks],
  );
  const colorMap = useAlbumColors(albumList);

  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    const read = () => setIsDark(document.documentElement.getAttribute("data-theme") === "dark");
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => mo.disconnect();
  }, []);

  const activeTrack = tracks[selectedIdx] ?? tracks[0];
  const extractedHex = colorMap[activeTrack.id] ?? FALLBACK_TINTS[activeTrack.id] ?? "#8475A0";
  const fallbackHex = FALLBACK_TINTS[activeTrack.id] ?? "#8475A0";
  const adaptedRgb = useMemo(
    () => adaptAlbumColor(extractedHex, fallbackHex, isDark),
    [extractedHex, fallbackHex, isDark],
  );
  const accentCss = useMemo(() => rgbCss(adaptedRgb, 1), [adaptedRgb]);
  const accentSoftCss = useMemo(() => rgbCss(adaptedRgb, isDark ? 0.24 : 0.16), [adaptedRgb, isDark]);

  // Track switch epoch for subtle canvas chromatic pulse
  const [trackEpoch, setTrackEpoch] = useState(0);
  const prevTrackIdRef = useRef(activeTrack.id);
  useEffect(() => {
    if (prevTrackIdRef.current !== activeTrack.id) {
      prevTrackIdRef.current = activeTrack.id;
      setTrackEpoch((n) => n + 1);
    }
  }, [activeTrack.id]);

  // Host refs for single-canvas pointer lens + IntersectionObserver
  const stageHostRef = useRef<HTMLDivElement | null>(null);
  const coverBoxRef = useRef<HTMLButtonElement | null>(null);
  const coverSizeRef = useRef<{ w: number; h: number }>({ w: 224, h: 224 });

  // Measure Concept E cover box for exact bloom perimeter
  useEffect(() => {
    if (variant !== "e") return;
    const el = coverBoxRef.current;
    if (!el) return;
    const update = () => {
      coverSizeRef.current = { w: el.clientWidth || 224, h: el.clientHeight || 224 };
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [variant]);

  // Concept C: critically damped vernier reticle spring
  const cTickRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const cReticleRef = useRef<HTMLSpanElement | null>(null);
  const cTrailRef = useRef<ReturnType<typeof createTocTrail> | null>(null);

  useEffect(() => {
    if (variant !== "c") return;
    const reticle = cReticleRef.current;
    if (!reticle) return;
    const trail = createTocTrail(reticle);
    cTrailRef.current = trail;
    const place = (animate: boolean) => {
      const tick = cTickRefs.current[selectedIdx];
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
      cTrailRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant]);

  useEffect(() => {
    if (variant !== "c") return;
    const trail = cTrailRef.current;
    const tick = cTickRefs.current[selectedIdx];
    if (!trail || !tick) return;
    const x = Math.round(tick.offsetLeft + tick.offsetWidth / 2 - 7);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    trail.moveTo(x, 0, !reduced);
  }, [variant, selectedIdx]);

  // Concept C: horizontal pointer swipe on cover stage
  const swipeStartXRef = useRef<number | null>(null);
  const onStagePointerDown = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    swipeStartXRef.current = e.clientX;
  }, []);
  const onStagePointerUp = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (swipeStartXRef.current === null) return;
      const dx = e.clientX - swipeStartXRef.current;
      swipeStartXRef.current = null;
      if (Math.abs(dx) > 42) {
        onStepTrack(dx < 0 ? 1 : -1);
      }
    },
    [onStepTrack],
  );

  // Concept E: critically damped TOC square spring
  const eRowRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const eSquareRef = useRef<HTMLSpanElement | null>(null);
  const eTrailRef = useRef<ReturnType<typeof createTocTrail> | null>(null);

  useEffect(() => {
    if (variant !== "e") return;
    const sq = eSquareRef.current;
    if (!sq) return;
    const trail = createTocTrail(sq);
    eTrailRef.current = trail;
    const place = (animate: boolean) => {
      const row = eRowRefs.current[selectedIdx];
      if (!row) return;
      const y = Math.round(row.offsetTop + row.offsetHeight / 2 - 3);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      trail.moveTo(0, y, animate && !reduced);
    };
    place(false);
    const onResize = () => place(false);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      trail.destroy();
      eTrailRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant]);

  useEffect(() => {
    if (variant !== "e") return;
    const trail = eTrailRef.current;
    const row = eRowRefs.current[selectedIdx];
    if (!trail || !row) return;
    const y = Math.round(row.offsetTop + row.offsetHeight / 2 - 3);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    trail.moveTo(0, y, !reduced);
  }, [variant, selectedIdx]);

  // Concept C: 5-sleeve depth-fanned crate items
  const crateItems = useMemo(() => {
    const count = tracks.length;
    return [-2, -1, 0, 1, 2].map((offset) => {
      const idx = (((selectedIdx + offset) % count) + count) % count;
      return { offset, idx, track: tracks[idx] };
    });
  }, [selectedIdx, tracks]);

  const rootStyle = {
    "--r7-accent": accentCss,
    "--r7-accent-soft": accentSoftCss,
  } as CSSProperties;

  // ═══════════════════════════════════════════════════════════════════
  // CONCEPT C (?player=c): Sleeve Drift (Unboxed Cover Flow + Tinted Halftone Silk)
  // ═══════════════════════════════════════════════════════════════════
  if (variant === "c") {
    return (
      <div
        ref={stageHostRef}
        className="r7-root r7-drift"
        style={rootStyle}
        data-playing={isPlaying ? "true" : "false"}
      >
        {/* Hairline vernier index floating directly on page ground */}
        <div className="r7-vernier" role="tablist" aria-label="Select track">
          <span ref={cReticleRef} className="r7-vernier-reticle" aria-hidden="true" />
          {tracks.map((track, idx) => {
            const isActive = idx === selectedIdx;
            const filteredOut = photoFilterOn && !track.photographed;
            return (
              <button
                key={track.id}
                ref={(el) => {
                  cTickRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`${track.title} by ${track.artist}`}
                className="r7-vernier-tick"
                data-active={isActive ? "true" : "false"}
                data-filtered-out={filteredOut ? "true" : "false"}
                onClick={() => onSelectTrack(idx, { autoplay: isPlaying })}
              >
                <span className="r7-vernier-line" aria-hidden="true" />
              </button>
            );
          })}
        </div>

        {/* Unboxed Cover Flow suspended over feathered album-colored halftone silk field */}
        <div
          className="r7-drift-stage"
          role="listbox"
          aria-label="Favorite tracks"
          onPointerDown={onStagePointerDown}
          onPointerUp={onStagePointerUp}
        >
          <HalftoneBackdropCanvas
            mode="silk"
            extractedHex={extractedHex}
            fallbackHex={fallbackHex}
            isPlaying={isPlaying}
            visible={visible}
            analyserRef={analyserRef}
            hostRef={stageHostRef}
            trackEpoch={trackEpoch}
          />

          {crateItems.map(({ offset, idx, track }) => {
            const isActive = offset === 0;
            const filteredOut = photoFilterOn && !track.photographed;
            return (
              <div
                key={track.id}
                className="r7-drift-slot"
                data-offset={String(offset)}
                data-active={isActive ? "true" : "false"}
                data-filtered-out={filteredOut ? "true" : "false"}
              >
                <button
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  aria-label={`${track.title} by ${track.artist}${track.photographed ? ", photographed live" : ""}${isActive ? (isPlaying ? ", pause" : ", play") : ""}`}
                  className="r7-drift-sleeve"
                  onClick={() => onSelectTrack(idx, { autoplay: true })}
                >
                  <img
                    src={track.cover}
                    alt=""
                    loading="eager"
                    decoding="sync"
                    className="r7-cover-img"
                  />
                </button>
              </div>
            );
          })}
        </div>

        {/* Quiet metadata + album-tinted halftone dot scrubber + bare transport */}
        <div className="r7-drift-footer">
          <div className="r7-meta-center">
            <p className="about-h-track-title">{activeTrack.title}</p>
            <p className="about-h-track-sub">
              <span>{activeTrack.artist}</span>
              {activeTrack.photographed ? (
                <span className="about-h-live-tag">Photographed live</span>
              ) : null}
            </p>
          </div>

          <TintedScrubber
            kind="dots"
            visibleProgress={visibleProgress}
            elapsedSec={elapsedSec}
            durationSec={durationSec}
            showTime={showTime}
            isPlaying={isPlaying}
            accentCss={accentCss}
            onSeek={onSeek}
            onScrubStart={onScrubStart}
            onScrubMove={onScrubMove}
            onScrubEnd={onScrubEnd}
          />

          <div className="r7-bare-transport" role="group" aria-label="Playback controls">
            <button
              type="button"
              className="r7-icon-btn"
              aria-label="Previous track"
              onClick={() => onStepTrack(-1)}
            >
              <PrevGlyph />
            </button>
            <button
              type="button"
              className="r7-icon-btn r7-icon-btn--play"
              data-playing={isPlaying ? "true" : "false"}
              aria-label={isPlaying ? `Pause ${activeTrack.title}` : `Play ${activeTrack.title}`}
              onClick={onTogglePlay}
            >
              <PlayGlyph playing={isPlaying} />
            </button>
            <button
              type="button"
              className="r7-icon-btn"
              aria-label="Next track"
              onClick={() => onStepTrack(1)}
            >
              <NextGlyph />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════
  // CONCEPT D (?player=d): Resonant Platter (Open-Air Optical Disc + Orbital TD Dot Field)
  // ═══════════════════════════════════════════════════════════════════
  if (variant === "d") {
    return (
      <div
        ref={stageHostRef}
        className="r7-root r7-platter"
        style={rootStyle}
        data-playing={isPlaying ? "true" : "false"}
      >
        {/* Open-air orbital halftone field behind sleeve + sliding translucent optical platter */}
        <div className="r7-platter-stage">
          <HalftoneBackdropCanvas
            mode="orbital"
            extractedHex={extractedHex}
            fallbackHex={fallbackHex}
            isPlaying={isPlaying}
            visible={visible}
            analyserRef={analyserRef}
            hostRef={stageHostRef}
            trackEpoch={trackEpoch}
          />

          <div className="r7-platter-rig" data-playing={isPlaying ? "true" : "false"}>
            <button
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              className="r7-platter-disc-btn"
              data-playing={isPlaying ? "true" : "false"}
              onClick={onTogglePlay}
            >
              <OpticalPlatterSvg
                progress={visibleProgress}
                accentCss={accentCss}
                isPlaying={isPlaying}
              />
            </button>

            <button
              type="button"
              className="r7-platter-sleeve-btn"
              aria-label={isPlaying ? `Pause ${activeTrack.title}` : `Play ${activeTrack.title}`}
              onClick={onTogglePlay}
            >
              <img
                src={activeTrack.cover}
                alt=""
                loading="eager"
                decoding="sync"
                className="r7-cover-img"
              />
            </button>
          </div>
        </div>

        {/* Quiet metadata + bare controls + hairline scrubber */}
        <div className="r7-platter-console">
          <div className="r7-platter-head">
            <div className="r7-meta-left">
              <p className="about-h-track-title">{activeTrack.title}</p>
              <p className="about-h-track-sub">
                <span>{activeTrack.artist}</span>
                {activeTrack.photographed ? (
                  <span className="about-h-live-tag">Photographed live</span>
                ) : null}
              </p>
            </div>

            <div className="r7-bare-transport" role="group" aria-label="Playback controls">
              <button
                type="button"
                className="r7-icon-btn"
                aria-label="Previous track"
                onClick={() => onStepTrack(-1)}
              >
                <PrevGlyph />
              </button>
              <button
                type="button"
                className="r7-icon-btn r7-icon-btn--play"
                data-playing={isPlaying ? "true" : "false"}
                aria-label={isPlaying ? `Pause ${activeTrack.title}` : `Play ${activeTrack.title}`}
                onClick={onTogglePlay}
              >
                <PlayGlyph playing={isPlaying} />
              </button>
              <button
                type="button"
                className="r7-icon-btn"
                aria-label="Next track"
                onClick={() => onStepTrack(1)}
              >
                <NextGlyph />
              </button>
            </div>
          </div>

          <TintedScrubber
            kind="hairline"
            visibleProgress={visibleProgress}
            elapsedSec={elapsedSec}
            durationSec={durationSec}
            showTime={showTime}
            isPlaying={isPlaying}
            accentCss={accentCss}
            onSeek={onSeek}
            onScrubStart={onScrubStart}
            onScrubMove={onScrubMove}
            onScrubEnd={onScrubEnd}
          />

          {/* Tactile miniature contact strip for direct 1-tap switching */}
          <div className="r7-mini-strip" role="listbox" aria-label="Favorite tracks">
            {tracks.map((track, idx) => {
              const isActive = idx === selectedIdx;
              const filteredOut = photoFilterOn && !track.photographed;
              return (
                <button
                  key={track.id}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  aria-label={`${track.title} by ${track.artist}`}
                  className="r7-mini-tile"
                  data-active={isActive ? "true" : "false"}
                  data-filtered-out={filteredOut ? "true" : "false"}
                  onClick={() => onSelectTrack(idx, { autoplay: true })}
                >
                  <span className="r7-mini-art">
                    <img
                      src={track.cover}
                      alt=""
                      loading="eager"
                      decoding="async"
                      className="r7-cover-img"
                    />
                  </span>
                  <span className="r7-mini-pip" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════
  // CONCEPT E (?player=e): Contact Plate (Risograph Curl-Flow Bloom + Borderless Tracklist)
  // ═══════════════════════════════════════════════════════════════════
  return (
    <div
      ref={stageHostRef}
      className="r7-root r7-plate"
      style={rootStyle}
      data-playing={isPlaying ? "true" : "false"}
    >
      <div className="r7-plate-deck">
        {/* Square cover floating inside feathered TD curl-flow colored halftone bloom */}
        <div className="r7-bloom-stage">
          <HalftoneBackdropCanvas
            mode="bloom"
            extractedHex={extractedHex}
            fallbackHex={fallbackHex}
            isPlaying={isPlaying}
            visible={visible}
            analyserRef={analyserRef}
            hostRef={stageHostRef}
            coverSizeRef={coverSizeRef}
            trackEpoch={trackEpoch}
          />

          <button
            ref={coverBoxRef}
            type="button"
            className="r7-plate-cover"
            aria-label={isPlaying ? `Pause ${activeTrack.title}` : `Play ${activeTrack.title}`}
            onClick={onTogglePlay}
          >
            <img
              src={activeTrack.cover}
              alt=""
              loading="eager"
              decoding="sync"
              className="r7-cover-img"
            />
          </button>
        </div>

        {/* Tinted halftone tick scrubber + minimal bare transport */}
        <div className="r7-plate-controls">
          <TintedScrubber
            kind="ticks"
            visibleProgress={visibleProgress}
            elapsedSec={elapsedSec}
            durationSec={durationSec}
            showTime={showTime}
            isPlaying={isPlaying}
            accentCss={accentCss}
            onSeek={onSeek}
            onScrubStart={onScrubStart}
            onScrubMove={onScrubMove}
            onScrubEnd={onScrubEnd}
          />

          <div className="r7-plate-bar">
            <div className="r7-bare-transport" role="group" aria-label="Playback controls">
              <button
                type="button"
                className="r7-icon-btn"
                aria-label="Previous track"
                onClick={() => onStepTrack(-1)}
              >
                <PrevGlyph />
              </button>
              <button
                type="button"
                className="r7-icon-btn r7-icon-btn--play"
                data-playing={isPlaying ? "true" : "false"}
                aria-label={isPlaying ? `Pause ${activeTrack.title}` : `Play ${activeTrack.title}`}
                onClick={onTogglePlay}
              >
                <PlayGlyph playing={isPlaying} />
              </button>
              <button
                type="button"
                className="r7-icon-btn"
                aria-label="Next track"
                onClick={() => onStepTrack(1)}
              >
                <NextGlyph />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Borderless, unnumbered editorial tracklist with gliding album-tinted TOC square */}
      <div className="r7-plate-list" role="listbox" aria-label="Favorite tracks">
        <span ref={eSquareRef} className="r7-plate-square" aria-hidden="true" />
        {tracks.map((track, idx) => {
          const isActive = idx === selectedIdx;
          const filteredOut = photoFilterOn && !track.photographed;
          return (
            <button
              key={track.id}
              ref={(el) => {
                eRowRefs.current[idx] = el;
              }}
              type="button"
              role="option"
              aria-selected={isActive}
              className="r7-plate-row"
              data-active={isActive ? "true" : "false"}
              data-filtered-out={filteredOut ? "true" : "false"}
              onClick={() => onSelectTrack(idx, { autoplay: true })}
            >
              <span className="r7-plate-row-title">{track.title}</span>
              <span className="r7-plate-row-right">
                <span className="r7-plate-row-artist">{track.artist}</span>
                <span className="r7-plate-cam-lane">
                  {track.photographed ? <QuietCameraGlyph /> : null}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
