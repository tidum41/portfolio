"use client";

import { useEffect, useMemo, useState, type RefObject } from "react";
import dynamic from "next/dynamic";
import type { PS3SilkAmbientPointer } from "@/components/PS3Silk";
import type { SilkTuning } from "@/lib/silkTuning";

const PS3Silk = dynamic(() => import("@/components/PS3Silk"), { ssr: false });

export type AmbientStrength = "subtle" | "medium" | "vivid";

export const AMBIENT_STRENGTH_STORAGE_KEY = "about-r9-ambient-strength";

export function readStoredAmbientStrength(): AmbientStrength {
  if (typeof window === "undefined") return "subtle";
  try {
    const raw = window.localStorage.getItem(AMBIENT_STRENGTH_STORAGE_KEY);
    if (raw === "subtle" || raw === "medium" || raw === "vivid") return raw;
  } catch {
    // ignore storage errors
  }
  return "subtle";
}

export function writeStoredAmbientStrength(level: AmbientStrength) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(AMBIENT_STRENGTH_STORAGE_KEY, level);
  } catch {
    // ignore storage errors
  }
}

/**
 * Rearranged full-page strand layout built from the exact same 8-strand PS3Silk
 * wave primitives as the homepage hero, spread gently from Intro (cy ~ 0.85)
 * through Experience (cy ~ 0.45-0.58) down to Listening (cy ~ 0.08-0.21).
 * [spd, freq, amp, cy,  colorScale, width, sharp, flip(0|1)]
 */
const ABOUT_AMBIENT_STRANDS = new Float32Array([
  0.10, 0.16, 0.075, 0.86,  0.80, 0.085, 14.0, 0.0,
  0.15, 0.23, 0.062, 0.74,  0.62, 0.072, 16.0, 1.0,
  0.12, 0.18, 0.088, 0.58,  0.76, 0.082, 15.0, 0.0,
  0.19, 0.27, 0.066, 0.46,  0.58, 0.070, 17.0, 1.0,
  0.14, 0.20, 0.078, 0.34,  0.70, 0.076, 16.0, 0.0,
  0.18, 0.22, 0.090, 0.20,  0.94, 0.092, 14.0, 0.0,
  0.23, 0.30, 0.072, 0.13,  0.84, 0.082, 15.0, 1.0,
  0.15, 0.25, 0.056, 0.07,  0.56, 0.096, 14.0, 1.0,
]);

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
  return [140, 134, 176];
}

function rgbToHex([r, g, b]: RGB): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

/**
 * Calibrate the active track / live photo hue for PS3Silk's shader math:
 * PS3Silk computes waveLight from max(c.r, c.g, c.b) and renders vColor = uWaveColor * 0.55.
 * Normalizing peak channel ensures dark covers (e.g. Track 1) still yield crisp dot density,
 * while blending subtly toward theme neutral at "subtle" keeps prose legibility effortless.
 */
function calibrateSilkColor(accentHex: string, strength: AmbientStrength, isDark: boolean): string {
  const [r, g, b] = parseHex(accentHex);
  const maxCh = Math.max(r, g, b, 1);
  // Lift peak channel so PS3Silk field brightness stays consistent across all 9 covers
  const targetPeak = isDark ? 248 : 228;
  const scale = targetPeak / maxCh;
  let lr = Math.min(255, r * scale);
  let lg = Math.min(255, g * scale);
  let lb = Math.min(255, b * scale);

  // At subtle, soften saturation gently into the homepage's calm silk neutral;
  // at vivid, let the full album/live-stage palette carry the room.
  const neutral: RGB = isDark ? [226, 230, 240] : [178, 174, 202];
  const colorMix = strength === "subtle" ? 0.58 : strength === "medium" ? 0.82 : 1.0;
  lr = neutral[0] + (lr - neutral[0]) * colorMix;
  lg = neutral[1] + (lg - neutral[1]) * colorMix;
  lb = neutral[2] + (lb - neutral[2]) * colorMix;

  return rgbToHex([lr, lg, lb]);
}

export interface AboutAmbientFieldProps {
  visible: boolean;
  strength: AmbientStrength;
  accentHex: string;
  isPlaying: boolean;
  analyserRef: RefObject<AnalyserNode | null>;
  externalPointerRef?: RefObject<PS3SilkAmbientPointer | null>;
}

/**
 * Full-page About background audio visualizer (?about=h&player=i|j only).
 * Thin wrapper around PS3Silk (mode="ambient"): reuses the homepage hero's
 * exact WebGL2 field + halftone dot shaders, rearranged into a calmer full-page
 * composition with whisper-low default presence and optional strength control.
 */
export default function AboutAmbientField({
  visible,
  strength,
  accentHex,
  isPlaying,
  analyserRef,
  externalPointerRef,
}: AboutAmbientFieldProps) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const sync = () => setIsDark(document.documentElement.getAttribute("data-theme") === "dark");
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);

  const config = useMemo(() => {
    if (strength === "vivid") {
      return {
        intensity: isDark ? 0.145 : 0.135,
        wrapperOpacity: isDark ? 0.48 : 0.42,
        audioReactivity: 1.0,
        mouseStrength: 0.14,
        tuning: {
          amplitude: 0.88,
          frequency: 0.84,
          speed: 0.90,
          thickness: 1.44,
          layerMix: 0.48,
          dotSize: 0.76,
          pitch: 6.2,
          softness: 1.0,
          gamma: 0.94,
          rMin: 0,
          rMax: 1.40,
          toneContrast: 1.0,
          brightness: 0.98,
          strength: 0.22,
          radius: 260,
          smoothing: 0.14,
          liveWarp: 0.35,
        } satisfies Partial<SilkTuning>,
      };
    }
    if (strength === "medium") {
      return {
        intensity: isDark ? 0.125 : 0.12,
        wrapperOpacity: isDark ? 0.30 : 0.30,
        audioReactivity: 0.65,
        mouseStrength: 0.10,
        tuning: {
          amplitude: 0.78,
          frequency: 0.80,
          speed: 0.66,
          thickness: 1.38,
          layerMix: 0.46,
          dotSize: 0.70,
          pitch: 6.8,
          softness: 1.06,
          gamma: 0.96,
          rMin: 0,
          rMax: 1.36,
          toneContrast: 0.98,
          brightness: 0.92,
          strength: 0.16,
          radius: 245,
          smoothing: 0.12,
          liveWarp: 0.26,
        } satisfies Partial<SilkTuning>,
      };
    }
    // Default "subtle": ~15-20% of hero presence — whisper-calm, zero legibility impact
    return {
      intensity: isDark ? 0.10 : 0.115,
      wrapperOpacity: isDark ? 0.18 : 0.20,
      audioReactivity: 0.30,
      mouseStrength: 0.08,
      tuning: {
        amplitude: 0.68,
        frequency: 0.74,
        speed: 0.42,
        thickness: 1.32,
        layerMix: 0.45,
        dotSize: 0.64,
        pitch: 7.5,
        softness: 1.12,
        gamma: 0.98,
        rMin: 0,
        rMax: 1.34,
        toneContrast: 0.96,
        brightness: 0.88,
        strength: 0.13,
        radius: 230,
        smoothing: 0.11,
        liveWarp: 0.20,
      } satisfies Partial<SilkTuning>,
    };
  }, [strength, isDark]);

  const silkColor = useMemo(
    () => calibrateSilkColor(accentHex, strength, isDark),
    [accentHex, strength, isDark],
  );

  return (
    <div
      className="about-r9-ambient-host ph-no-capture"
      aria-hidden="true"
      data-ambient-strength={strength}
      data-ambient-playing={isPlaying ? "true" : "false"}
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 0,
        pointerEvents: "none",
        overflow: "hidden",
        WebkitMaskImage:
          "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.88) 4%, black 12%, black 93%, transparent 100%)",
        maskImage:
          "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.88) 4%, black 12%, black 93%, transparent 100%)",
      }}
    >
      <PS3Silk
        mode="ambient"
        active={visible}
        intensity={config.intensity}
        mouseStrength={config.mouseStrength}
        yOffset={0}
        waveColor={silkColor}
        wrapperOpacity={config.wrapperOpacity}
        tuningOverride={config.tuning}
        strandsOverride={ABOUT_AMBIENT_STRANDS}
        aspectReferenceHeight={540}
        analyserRef={analyserRef}
        audioPlaying={isPlaying}
        audioReactivity={config.audioReactivity}
        externalPointerRef={externalPointerRef}
      />
      {strength === "vivid" ? (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background:
              "linear-gradient(to right, transparent 0%, color-mix(in srgb, var(--color-bg) 42%, transparent) 24%, color-mix(in srgb, var(--color-bg) 48%, transparent) 50%, color-mix(in srgb, var(--color-bg) 42%, transparent) 76%, transparent 100%)",
          }}
        />
      ) : null}
    </div>
  );
}
