"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

type RGB = [number, number, number];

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
  return [136, 136, 136];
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

/** Clamp extracted cover luminance so pale covers still read on light and dark covers read on dark. */
function adaptColorForTheme(hex: string, dark: boolean): RGB {
  const [r, g, b] = parseHex(hex);
  const [h, s, l] = rgbToHsl(r, g, b);
  if (dark) {
    const nextL = Math.max(0.46, Math.min(0.74, l < 0.46 ? l + 0.24 : l));
    const nextS = s > 0.06 ? Math.max(0.24, Math.min(0.78, s * 1.1)) : s;
    return hslToRgb(h, nextS, nextL);
  }
  const nextL = Math.max(0.32, Math.min(0.58, l > 0.62 ? 0.54 : l));
  const nextS = s > 0.06 ? Math.max(0.22, Math.min(0.72, s * 1.05)) : s;
  return hslToRgb(h, nextS, nextL);
}

/**
 * Single-canvas halftone dot bloom behind the Direction E album cover.
 * Regular 3.5px dot lattice with cubic Euclidean-distance falloff from the
 * square cover edge to 0 before the canvas boundary (never clips to a box).
 */
export function AboutCoverBloom({
  color,
  isPlaying,
  visible,
  analyserRef,
}: {
  color: string;
  isPlaying: boolean;
  visible: boolean;
  analyserRef: React.RefObject<AnalyserNode | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reduced = useReducedMotion();

  const currentRgbRef = useRef<RGB>(parseHex(color));
  const targetRgbRef = useRef<RGB>(parseHex(color));
  const lerpStartRgbRef = useRef<RGB>(parseHex(color));
  const lerpStartTimeRef = useRef<number>(0);
  const smoothRmsRef = useRef<number>(0);
  const darkRef = useRef<boolean>(false);
  const rafRef = useRef<number>(0);
  const timeBufRef = useRef<Uint8Array<ArrayBuffer> | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const readDark = () =>
      document.documentElement.getAttribute("data-theme") === "dark";

    darkRef.current = readDark();
    const initialAdapted = adaptColorForTheme(color, darkRef.current);
    // On first run, snap if uninitialized; on subsequent color updates, lerp 250ms.
    if (lerpStartTimeRef.current === 0) {
      currentRgbRef.current = initialAdapted;
      targetRgbRef.current = initialAdapted;
      lerpStartRgbRef.current = initialAdapted;
      lerpStartTimeRef.current = -1;
    } else {
      lerpStartRgbRef.current = [...currentRgbRef.current] as RGB;
      targetRgbRef.current = initialAdapted;
      lerpStartTimeRef.current = reduced ? -1 : performance.now();
      if (reduced) currentRgbRef.current = initialAdapted;
    }

    const drawFrame = (now: number) => {
      const parent = canvas.parentElement;
      if (!parent) return;

      const coverW = parent.clientWidth;
      const coverH = parent.clientHeight;
      if (coverW <= 0 || coverH <= 0) return;

      // Keep halo symmetric and cleanly clear of viewport edges, header subtitle,
      // and tracklist rows across every breakpoint (never clips at 392/768).
      const vw = window.innerWidth;
      const desiredPad = vw >= 1200 ? 36 : vw >= 1024 ? 26 : 22;
      const leftRoom = Math.floor(parent.getBoundingClientRect().left) - 2;
      const pad = Math.max(16, Math.min(desiredPad, leftRoom > 0 ? leftRoom : desiredPad));
      const padX = pad;
      const padY = pad;
      const margin = 4;
      const totalW = Math.round(coverW + (padX + margin) * 2);
      const totalH = Math.round(coverH + (padY + margin) * 2);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pxW = Math.round(totalW * dpr);
      const pxH = Math.round(totalH * dpr);

      if (canvas.width !== pxW || canvas.height !== pxH) {
        canvas.width = pxW;
        canvas.height = pxH;
        canvas.style.width = `${totalW}px`;
        canvas.style.height = `${totalH}px`;
        canvas.style.left = `${-(padX + margin)}px`;
        canvas.style.top = `${-(padY + margin)}px`;
      }

      // Lerp color over 250ms on track changes.
      let colorTransitioning = false;
      if (lerpStartTimeRef.current > 0) {
        const p = Math.min(1, (now - lerpStartTimeRef.current) / 250);
        const eased = p * (2 - p);
        const from = lerpStartRgbRef.current;
        const to = targetRgbRef.current;
        currentRgbRef.current = [
          from[0] + (to[0] - from[0]) * eased,
          from[1] + (to[1] - from[1]) * eased,
          from[2] + (to[2] - from[2]) * eased,
        ];
        if (p < 1) {
          colorTransitioning = true;
        } else {
          lerpStartTimeRef.current = -1;
        }
      }

      // Subtle RMS breathing (+0..14% radius) while playing.
      let breath = 1;
      if (isPlaying && visible && !reduced) {
        const analyser = analyserRef.current;
        let rms = 0;
        if (analyser) {
          if (!timeBufRef.current || timeBufRef.current.length !== analyser.fftSize) {
            timeBufRef.current = new Uint8Array(new ArrayBuffer(analyser.fftSize));
          }
          analyser.getByteTimeDomainData(timeBufRef.current);
          let sumSq = 0;
          for (let i = 0; i < timeBufRef.current.length; i++) {
            const v = (timeBufRef.current[i] - 128) / 128;
            sumSq += v * v;
          }
          rms = Math.sqrt(sumSq / timeBufRef.current.length);
        }
        smoothRmsRef.current += (rms - smoothRmsRef.current) * 0.14;
        breath = 1 + Math.min(0.14, smoothRmsRef.current * 0.55);
      } else {
        smoothRmsRef.current = 0;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, totalW, totalH);

      const [r, g, b] = currentRgbRef.current;
      const dark = darkRef.current;
      const baseAlpha = dark ? 0.6 : 0.48;
      const pitch = 3.2;
      const maxDotR = 1.32 * breath;

      const cx = totalW / 2;
      const cy = totalH / 2;
      const halfW = coverW / 2;
      const halfH = coverH / 2;
      const reachX = padX * breath;
      const reachY = padY * breath;

      ctx.fillStyle = `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;

      const startX = (totalW % pitch) / 2;
      const startY = (totalH % pitch) / 2;

      for (let y = startY; y < totalH; y += pitch) {
        const dy = Math.abs(y - cy) - halfH;
        const oy = dy > 0 ? dy : 0;
        if (oy >= reachY) continue;
        const ny = oy / reachY;
        const ny2 = ny * ny;

        for (let x = startX; x < totalW; x += pitch) {
          const dx = Math.abs(x - cx) - halfW;
          const ox = dx > 0 ? dx : 0;
          // Inside the cover square (skip pixels occluded by the cover image).
          if (ox === 0 && oy === 0) continue;
          if (ox >= reachX) continue;

          const nx = ox / reachX;
          const normDist = Math.sqrt(nx * nx + ny2);
          if (normDist >= 1) continue;

          // Smooth falloff to exact 0 at boundary so no box edge ever appears.
          const u = 1 - normDist;
          const falloff = u * u * Math.sqrt(u);
          const radius = maxDotR * (0.28 + 0.72 * falloff);
          const alpha = baseAlpha * falloff;
          if (alpha < 0.012 || radius < 0.22) continue;

          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      if ((isPlaying && visible && !reduced) || colorTransitioning) {
        rafRef.current = requestAnimationFrame(drawFrame);
      } else {
        rafRef.current = 0;
      }
    };

    const scheduleDraw = () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(drawFrame);
    };

    scheduleDraw();

    const observer = new MutationObserver(() => {
      const nextDark = readDark();
      if (nextDark !== darkRef.current) {
        darkRef.current = nextDark;
        const adapted = adaptColorForTheme(color, nextDark);
        currentRgbRef.current = adapted;
        targetRgbRef.current = adapted;
        lerpStartTimeRef.current = -1;
        scheduleDraw();
      }
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const resizeObserver = new ResizeObserver(() => scheduleDraw());
    if (canvas.parentElement) resizeObserver.observe(canvas.parentElement);
    window.addEventListener("resize", scheduleDraw, { passive: true });

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      observer.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("resize", scheduleDraw);
    };
  }, [color, isPlaying, visible, reduced, analyserRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="about-ed-bloom-canvas"
      style={{ position: "absolute", zIndex: 0, pointerEvents: "none", display: "block" }}
    />
  );
}
