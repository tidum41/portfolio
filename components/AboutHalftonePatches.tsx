"use client";

import "./AboutHalftonePatches.css";
import { useEffect, useRef, type RefObject } from "react";

type RGB = [number, number, number];

export interface AboutHalftonePatchesProps {
  visible: boolean;
  extractedHex: string;
  fallbackHex: string;
  isPlaying: boolean;
  listeningBoost?: boolean;
  analyserRef: RefObject<AnalyserNode | null>;
}

type PatchKind = "upper-right" | "mid-left" | "listening";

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

function adaptAlbumRgb(extractedHex: string, fallbackHex: string, dark: boolean): RGB {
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
    const nextS = s > 0.08 ? Math.max(0.42, Math.min(0.84, s * 1.18)) : 0.18;
    return hslToRgb(h, nextS, nextL);
  }
  const nextL = Math.max(0.36, Math.min(0.52, l > 0.54 ? 0.46 : l < 0.34 ? 0.4 : l));
  const nextS = s > 0.08 ? Math.max(0.42, Math.min(0.8, s * 1.18)) : 0.18;
  return hslToRgb(h, nextS, nextL);
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function resolvePatchColor(kind: PatchKind, albumRgb: RGB, dark: boolean): RGB {
  if (kind === "listening") return albumRgb;
  // Architectural graphite-slate neutral gently harmonized with active album color
  const neutral: RGB = dark ? [168, 174, 190] : [96, 100, 114];
  const tintWeight = kind === "upper-right" ? 0.38 : 0.32;
  return mixRgb(neutral, albumRgb, tintWeight);
}

/**
 * Single localized TouchDesigner-inspired halftone patch canvas.
 * Renders a domain-warped organic irregular lobe mask (fading smoothly to exact 0
 * well inside the bounding box) populated by curl-flowing halftone dots with
 * traveling topographic density ridges and a static eased pointer lens.
 */
function HalftonePatchCanvas({
  kind,
  visible,
  extractedHex,
  fallbackHex,
  isPlaying,
  boost = false,
  analyserRef,
}: {
  kind: PatchKind;
  visible: boolean;
  extractedHex: string;
  fallbackHex: string;
  isPlaying: boolean;
  boost?: boolean;
  analyserRef: RefObject<AnalyserNode | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentRgbRef = useRef<RGB>(parseHex(fallbackHex));
  const fromRgbRef = useRef<RGB>(parseHex(fallbackHex));
  const targetRgbRef = useRef<RGB>(parseHex(fallbackHex));
  const lerpStartRef = useRef<number>(0);
  const darkRef = useRef<boolean>(false);

  // Smooth pointer state (local to canvas)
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

  // Audio smoothing
  const freqBufRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const timeBufRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const smoothRmsRef = useRef<number>(0);
  const smoothBassRef = useRef<number>(0);
  const playEnergyRef = useRef<number>(0);
  const boostSmoothRef = useRef<number>(0);

  // Seed offsets so each patch has its own organic rhythm & silhouette
  const seed = kind === "upper-right" ? 0.7 : kind === "mid-left" ? 2.4 : 4.1;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const readDark = () =>
      document.documentElement.getAttribute("data-theme") === "dark";
    const reducedMotion = () =>
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    darkRef.current = readDark();
    const albumRgb = adaptAlbumRgb(extractedHex, fallbackHex, darkRef.current);
    const nextPatchRgb = resolvePatchColor(kind, albumRgb, darkRef.current);

    if (lerpStartRef.current === 0) {
      currentRgbRef.current = nextPatchRgb;
      fromRgbRef.current = nextPatchRgb;
      targetRgbRef.current = nextPatchRgb;
      lerpStartRef.current = -1;
    } else {
      fromRgbRef.current = [...currentRgbRef.current] as RGB;
      targetRgbRef.current = nextPatchRgb;
      lerpStartRef.current = reducedMotion() ? -1 : performance.now();
      if (reducedMotion()) currentRgbRef.current = nextPatchRgb;
    }

    let inView = true;
    let tabVisible = document.visibilityState !== "hidden";
    let rafId = 0;
    let lastDraw = 0;
    let simTime = 0;

    // Global passive pointer listener for static eased gravitational lens (ZERO ripples)
    const onPointerMove = (e: globalThis.PointerEvent) => {
      if (e.pointerType === "touch" || !inView) return;
      const rect = canvas.getBoundingClientRect();
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      const margin = 130;
      const near =
        lx >= -margin &&
        lx <= rect.width + margin &&
        ly >= -margin &&
        ly <= rect.height + margin;
      if (near) {
        pointerTargetRef.current.x = lx;
        pointerTargetRef.current.y = ly;
        pointerTargetRef.current.active = true;
      } else {
        pointerTargetRef.current.active = false;
      }
    };
    const onPointerOut = () => {
      pointerTargetRef.current.active = false;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerOut, { passive: true });

    const sampleAudio = (dtSec: number) => {
      let rms = 0;
      let bass = 0;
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
        }
        // Subtle floor cadence while audio plays
        const floorRms = 0.12 + 0.05 * Math.sin(simTime * 2.9 + seed);
        rms = Math.max(rms, floorRms);
        bass = Math.max(bass, 0.24 + 0.14 * Math.sin(simTime * 2.4 + seed));
      }

      const alpha = Math.min(1, dtSec * 7.5);
      smoothRmsRef.current += (rms - smoothRmsRef.current) * alpha;
      smoothBassRef.current += (bass - smoothBassRef.current) * alpha;
      playEnergyRef.current +=
        ((isPlaying ? 1 : 0) - playEnergyRef.current) * Math.min(1, dtSec * 4.2);
      boostSmoothRef.current +=
        ((boost ? 1 : 0) - boostSmoothRef.current) * Math.min(1, dtSec * 6.0);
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

      // Smooth 300ms color lerp on track / theme switch
      if (lerpStartRef.current > 0) {
        const p = Math.min(1, (now - lerpStartRef.current) / 300);
        const e = p * (2 - p);
        const f = fromRgbRef.current;
        const tgt = targetRgbRef.current;
        currentRgbRef.current = [
          f[0] + (tgt[0] - f[0]) * e,
          f[1] + (tgt[1] - f[1]) * e,
          f[2] + (tgt[2] - f[2]) * e,
        ];
        if (p >= 1) lerpStartRef.current = -1;
      }

      // Smooth pointer gravitational lens
      const pt = pointerTargetRef.current;
      const ps = pointerSmoothRef.current;
      const pLerp = Math.min(1, dtSec * 8.5);
      if (pt.active) {
        if (ps.presence < 0.01) {
          ps.x = pt.x;
          ps.y = pt.y;
        } else {
          ps.x += (pt.x - ps.x) * pLerp;
          ps.y += (pt.y - ps.y) * pLerp;
        }
        ps.presence += (1 - ps.presence) * Math.min(1, dtSec * 6.0);
      } else {
        ps.presence += (0 - ps.presence) * Math.min(1, dtSec * 3.5);
        if (ps.presence < 0.004) ps.presence = 0;
      }

      sampleAudio(dtSec);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const dark = darkRef.current;
      const [cr, cg, cb] = currentRgbRef.current;
      const playE = playEnergyRef.current;
      const bass = smoothBassRef.current;
      const rms = smoothRmsRef.current;
      const reduced = reducedMotion();
      const t = reduced ? 1.15 : simTime;

      // Audio responsiveness stronger on listening patch, sympathetic whisper on margin patches
      const audioWeight = kind === "listening" ? 1.0 : 0.35;
      const flowSpeed = 1.0 + playE * 0.55 * audioWeight;
      const tf = t * flowSpeed;

      ctx.fillStyle = `rgb(${Math.round(cr)}, ${Math.round(cg)}, ${Math.round(cb)})`;

      const pitch = w < 300 ? 6.2 : 5.8;
      const startX = (w % pitch) * 0.5;
      const startY = (h % pitch) * 0.5;

      // Three organic slowly orbiting lobes per patch (irregular non-rectangular silhouette)
      const l1x = 0.46 + 0.09 * Math.sin(tf * 0.52 + seed);
      const l1y = 0.44 + 0.08 * Math.cos(tf * 0.44 + seed * 1.3);

      const l2x = 0.62 + 0.08 * Math.cos(tf * 0.48 + seed + 1.9);
      const l2y = 0.58 + 0.09 * Math.sin(tf * 0.58 + seed + 0.8);

      const l3x = 0.36 + 0.08 * Math.sin(tf * 0.41 + seed + 3.4);
      const l3y = 0.60 + 0.07 * Math.cos(tf * 0.53 + seed + 2.2);

      // Peak alpha & dot sizing calibrated per mode and patch role
      const bAmt = kind === "listening" ? boostSmoothRef.current : 0;
      const peakAlpha =
        kind === "listening"
          ? (dark ? 0.56 : 0.50) + bAmt * 0.16 + rms * 0.16 * audioWeight
          : (dark ? 0.44 : 0.38) + rms * 0.08 * audioWeight;

      const lensR = 132;
      const lensPull = 7.2 * ps.presence;
      const invLensR2 = 1 / (lensR * lensR);
      const invLensNorm = 1 / (lensR * 0.4289);

      for (let y = startY; y < h; y += pitch) {
        const ny = y / h;
        const cyDist = (ny - 0.5) * 2;
        if (Math.abs(cyDist) >= 0.96) continue;

        for (let x = startX; x < w; x += pitch) {
          const nx = x / w;
          const cxDist = (nx - 0.5) * 2;
          if (Math.abs(cxDist) >= 0.96) continue;

          // Strict radial box-edge feather: guaranteed exact 0.0 before canvas edges
          const boxR = Math.sqrt(cxDist * cxDist + cyDist * cyDist);
          if (boxR >= 0.95) continue;
          const edgeFeather = 1 - smoothstep(0.46, 0.93, boxR);
          if (edgeFeather <= 0.008) continue;

          // Domain-warped organic coordinates (TouchDesigner Noise TOP -> Displace)
          const wx =
            nx +
            0.075 * Math.sin(ny * 5.2 + tf * 0.85 + seed) +
            0.042 * Math.cos(nx * 6.8 - tf * 0.62 + seed * 1.7);
          const wy =
            ny +
            0.075 * Math.cos(nx * 5.0 - tf * 0.78 + seed * 1.2) +
            0.042 * Math.sin(ny * 6.4 + tf * 0.71 + seed);

          // Irregular 3-lobe metaball organic silhouette
          const d1 = ((wx - l1x) / 0.34) ** 2 + ((wy - l1y) / 0.28) ** 2;
          const d2 = ((wx - l2x) / 0.28) ** 2 + ((wy - l2y) / 0.31) ** 2;
          const d3 = ((wx - l3x) / 0.26) ** 2 + ((wy - l3y) / 0.25) ** 2;

          const metaball =
            Math.exp(-d1 * 1.45) * 0.95 +
            Math.exp(-d2 * 1.65) * 0.82 +
            Math.exp(-d3 * 1.75) * 0.72;

          const organicMask = smoothstep(0.24, 1.02, metaball) * edgeFeather;
          if (organicMask <= 0.02) continue;

          // Traveling TouchDesigner topographic density ridges (clearly visible motion over 1.5s!)
          const u = nx * 7.4 + seed;
          const v = ny * 7.4 + seed * 0.6;
          const ridgeA = Math.sin(u * 0.88 - v * 0.56 - tf * 1.38 + Math.sin(v * 0.65 + tf * 0.55) * 1.15);
          const ridgeB = Math.cos(u * 0.52 + v * 0.94 + tf * 1.06 + Math.cos(u * 0.7 - tf * 0.48) * 1.05);
          const ridgeC = Math.sin((u + v) * 0.62 - tf * 1.64 + seed);

          // Curl displacement vector so dots gently flow & drift along streamlines
          const curlX = (ridgeA * 0.65 + ridgeC * 0.35);
          const curlY = (ridgeB * 0.65 - ridgeC * 0.35);
          const dispAmp = (2.7 + bass * 2.6 * audioWeight + playE * 1.1 * audioWeight) * organicMask;

          let px = x + curlX * dispAmp;
          let py = y + curlY * dispAmp;

          // Contrast-shaped traveling density tone (0..1): clear breathing islands & ridges
          const rawField = 0.5 + 0.34 * ridgeA + 0.24 * ridgeB + 0.16 * ridgeC;
          const clampedField = Math.max(0, Math.min(1, rawField));
          const density = 0.16 + 0.84 * Math.pow(clampedField, 1.35);

          // Static eased gravitational lens toward pointer (ZERO outward ripples)
          let lensLift = 0;
          if (lensPull > 0.04) {
            const ddx = ps.x - px;
            const ddy = ps.y - py;
            const d2p = ddx * ddx + ddy * ddy;
            if (d2p < lensR * lensR * 3.0) {
              const fall = Math.exp(-d2p * invLensR2);
              const k = invLensNorm * fall * lensPull;
              px += ddx * k;
              py += ddy * k;
              lensLift = fall * ps.presence * 0.32;
            }
          }

          const tone = Math.min(1, organicMask * density + lensLift * organicMask * 0.4);
          if (tone < 0.03) continue;

          const dotR =
            (0.32 + Math.pow(tone, 0.86) * 2.02) *
            (1 + rms * 0.2 * audioWeight + lensLift * 0.38);
          const alpha = Math.min(0.85, peakAlpha * Math.pow(tone, 0.78) + lensLift * 0.18);
          if (alpha < 0.015 || dotR < 0.26) continue;

          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(px, py, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
    };

    const loop = (now: number) => {
      rafId = 0;
      if (!inView || !tabVisible || !visible) return;

      const reduced = reducedMotion();
      const targetInterval = isPlaying || pointerTargetRef.current.active ? 1000 / 60 : 1000 / 36;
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
      { threshold: 0.01, rootMargin: "80px 0px" },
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
        const nextAlbum = adaptAlbumRgb(extractedHex, fallbackHex, nextDark);
        const nextRgb = resolvePatchColor(kind, nextAlbum, nextDark);
        fromRgbRef.current = [...currentRgbRef.current] as RGB;
        targetRgbRef.current = nextRgb;
        lerpStartRef.current = reducedMotion() ? -1 : performance.now();
        if (reducedMotion()) {
          currentRgbRef.current = nextRgb;
          drawFrame(performance.now(), 0.016);
        }
      }
    });
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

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
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerOut);
    };
  }, [kind, visible, extractedHex, fallbackHex, isPlaying, boost, analyserRef, seed]);

  return (
    <canvas
      ref={canvasRef}
      className="r10-patch-canvas"
      data-patch-kind={kind}
      aria-hidden="true"
    />
  );
}

/**
 * Three localized, organic TouchDesigner-inspired halftone patches placed in quiet
 * margins & around the Listening player zone. Mounted ONLY on ?about=h&player=k.
 */
export default function AboutHalftonePatches({
  visible,
  extractedHex,
  fallbackHex,
  isPlaying,
  listeningBoost = false,
  analyserRef,
}: AboutHalftonePatchesProps) {
  return (
    <div className="r10-patches-layer" aria-hidden="true" data-r10-patches="true">
      <div className="r10-patch-slot r10-patch-slot--upper-right">
        <HalftonePatchCanvas
          kind="upper-right"
          visible={visible}
          extractedHex={extractedHex}
          fallbackHex={fallbackHex}
          isPlaying={isPlaying}
          analyserRef={analyserRef}
        />
      </div>

      <div className="r10-patch-slot r10-patch-slot--mid-left">
        <HalftonePatchCanvas
          kind="mid-left"
          visible={visible}
          extractedHex={extractedHex}
          fallbackHex={fallbackHex}
          isPlaying={isPlaying}
          analyserRef={analyserRef}
        />
      </div>

      <div className="r10-patch-slot r10-patch-slot--listening">
        <HalftonePatchCanvas
          kind="listening"
          visible={visible}
          extractedHex={extractedHex}
          fallbackHex={fallbackHex}
          isPlaying={isPlaying}
          boost={listeningBoost}
          analyserRef={analyserRef}
        />
      </div>
    </div>
  );
}
