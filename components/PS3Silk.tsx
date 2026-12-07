"use client";

import { useCallback, useEffect, useRef, useState, startTransition } from "react";
import dynamic from "next/dynamic";
import { useDialKit } from "dialkit";
import { introTimings } from "@/lib/introTimings";
import { REACTIVITY_MODES, SILK_DEFAULTS, isLiveGrid, type SilkTuning } from "@/lib/silkTuning";

// Loaded only when the URL has ?silk=dial.
const SilkDialPlayground = dynamic(() => import("@/components/SilkDialPlayground"), { ssr: false });

// Module-level flag: persists during client-side nav, resets on page reload
let _hasMounted = false;

const MAX_POINTS = 160000; // keeps the live 3px pitch on heroes up to ~2560x560 (was 90000)
const BASE_TICK_MS = 1000 / 30; // live main's frame; all damping is dt-normalized against it
const MAX_FADE_DT_MS = 50; // clamp per-frame fade step so stalled frames delay rather than skip
const START_OPACITY = 0.5; // constant CSS opacity of the wrapper; intro fades in the shader
const REDUCED_INTRO_MS = 350; // matches live's reduced-motion intro length (completion event only)
const SHIFT_MAX_PX = 8; // peak point displacement at strength 1
const GLOW_RADIUS_GAIN = 0.45; // dot growth under the cursor at strength 1
const GLOW_ALPHA_GAIN = 0.35; // dot brightening under the cursor at strength 1
const BEND_MAX_PX = 28; // peak vertical band offset at strength 1
const BEND_SPREAD = 2.5; // bend is low-frequency: horizontal falloff = radius * this
const PARALLAX_MAX_PX = 22; // drift of the deepest strand, cursor at an edge, strength 1

// 8 layered silk strands packed as 2 vec4s per strand for uniform upload:
// [spd, freq, amp, cy,  colorScale, width, sharp, flip(0|1)]
const STRAND_UNIFORM_DATA = new Float32Array([
  0.18, 0.22, 0.32, 0.62,  0.90, 0.090, 18.0, 0.0,
  0.38, 0.42, 0.24, 0.62,  0.68, 0.085, 20.0, 0.0,
  0.28, 0.62, 0.20, 0.62,  0.38, 0.042, 28.0, 0.0,
  0.12, 0.18, 0.14, 0.62,  0.16, 0.065, 22.0, 0.0,
  0.14, 0.28, 0.14, 0.58,  0.84, 0.095, 20.0, 1.0,
  0.33, 0.39, 0.11, 0.58,  0.62, 0.088, 22.0, 1.0,
  0.48, 0.50, 0.09, 0.56,  0.32, 0.040, 30.0, 1.0,
  0.22, 0.57, 0.08, 0.52,  0.14, 0.160, 18.0, 1.0,
]);

const DEFAULT_CENTER_Y = 0.60;

// Pass 1 (Field pass): bufferless fullscreen triangle covering cols x rows target
const FIELD_VS = `#version 300 es
precision highp float;

void main() {
  vec2 pos = vec2(
    float((gl_VertexID & 1) << 2) - 1.0,
    float((gl_VertexID & 2) << 1) - 1.0
  );
  gl_Position = vec4(pos, 0.0, 1.0);
}`;

// Pass 1 (Field pass): evaluates the 8-strand wave once per grid cell into
// texel (col, row). R = waveLight. Cursor bend / parallax are applied here.
const FIELD_FS = `#version 300 es
precision highp float;
precision highp int;

// Moment-style uniform-driven strand table: 8 strands packed as 16 vec4s
uniform vec4  uStrands[16];
uniform float uTime;
uniform vec2  uResolution;
uniform vec2  uMouse;
uniform float uIntensity;
uniform float uWarp;       // live's cursor phase nudge (0 in production)
uniform float uAspect;
uniform float uYOffsetPx;
uniform float uCellSize;
uniform vec3  uWaveColor;
uniform float uSpeed;
uniform float uAmplitude;
uniform float uFrequency;
uniform float uThickness;
uniform vec2  uGroupGain;  // (upper strands, mirrored lower strands)

uniform int   uReact;      // index into REACTIVITY_MODES
uniform vec2  uReactPos;   // smoothed cursor, uv
uniform float uReactAmt;   // strength * presence
uniform float uReactRadius;

// Future-state crossfade hook (default uBlend = 0)
uniform float uBlend;
uniform float uCenterY2;
uniform float uAmpScale2;

// 1 when using RGBA8 fallback, 0 when using RGBA16F
uniform int   uClampField;

out vec4 fragColor;

vec3 wave(vec2 uv, float uvx, float spd, float freq, float amp,
  float cy, vec3 col, float width, float sharp, bool flip) {
  float md = length(uv - uMouse);
  float mnudge = smoothstep(0.45, 0.0, md) * uWarp;
  float angle = uTime * uSpeed * spd * freq * -1.0 + (mnudge + uvx) * 2.0 * uFrequency;
  float wy = sin(angle) * amp + cy;
  float dy = wy - uv.y;
  float dist = abs(dy);
  if (flip) { if (dy > 0.0) dist *= 4.0; }
  else      { if (dy < 0.0) dist *= 4.0; }
  float s = smoothstep(width * 1.5, 0.0, dist);
  float p = s > 0.0 ? pow(s, sharp) : 0.0;
  return min(col * p, col);
}

void main() {
  // Exact 1:1 texel coordinate matching point (col, row)
  vec2 cellCenter = (floor(gl_FragCoord.xy) + 0.5) * uCellSize;
  vec2 uv = cellCenter / uResolution;
  uv.y += uYOffsetPx / uResolution.y;
  float aspectScale = uAspect / 2.414;

  if (uReact == 2 && uReactAmt > 0.0) {
    float dx = (cellCenter.x - uReactPos.x * uResolution.x) / (uReactRadius * ${BEND_SPREAD.toFixed(1)});
    float pull = clamp((uReactPos.y - 0.5) * 2.0, -1.0, 1.0);
    uv.y -= pull * exp(-dx * dx) * uReactAmt * ${BEND_MAX_PX.toFixed(1)} / uResolution.y;
  }
  vec2 drift = vec2(0.0);
  if (uReact == 3) {
    drift = (uReactPos - 0.5) * 2.0 * uReactAmt * ${PARALLAX_MAX_PX.toFixed(1)} / uResolution;
  }

  float cyShift = (uCenterY2 - 0.60) * uBlend;
  float ampScale = mix(1.0, uAmpScale2, uBlend) * uAmplitude;

  vec3 c = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    vec4 a = uStrands[i * 2];
    vec4 b = uStrands[i * 2 + 1];
    bool flip = b.w > 0.5;
    float depth = 0.25 + 0.75 * float(i) / 7.0; // strands sit at different depths
    vec2 suv = uv + drift * depth;             // sample opposite = drift along cursor
    c += wave(
      suv, suv.x * aspectScale,
      a.x, a.y, a.z * ampScale, a.w + cyShift,
      uWaveColor * b.x * (flip ? uGroupGain.y : uGroupGain.x),
      b.y * uThickness, b.z, flip
    );
  }
  c = clamp(c, 0.0, 1.0);

  float waveLight = max(max(c.r, c.g), c.b) * uIntensity * 4.5;
  if (uClampField != 0) waveLight = clamp(waveLight, 0.0, 1.0);
  fragColor = vec4(waveLight, 0.0, 0.0, 1.0);
}`;

// Pass 2 (Point pass): bufferless gl_VertexID lattice + one field lookup
// per point (texelFetch on the live grid, texture() on a rotated/hex screen).
const POINT_VS = `#version 300 es
precision highp float;
precision highp int;

uniform sampler2D uFieldTex;
uniform vec2  uResolution;
uniform int   uMode;
uniform float uCellSize;
uniform int   uCols;
uniform int   uFieldCols;
uniform int   uFieldRows;
uniform vec3  uWaveColor;
uniform float uOpacity;
uniform float uDotSize;
uniform float uSoftness;
uniform float uGamma;
uniform float uBrightness;
uniform int   uReact;
uniform vec2  uReactPos;
uniform float uReactAmt;
uniform float uReactRadius;
uniform int   uLiveGrid;
uniform float uAngle;
uniform int   uLattice;
uniform float uJitter;
uniform float uRMin;
uniform float uRMax;
uniform float uToneContrast;
uniform float uCellClip;
uniform float uLayerGain;
uniform float uLayer;
uniform vec2  uCover;
uniform float uRowPitch;

out vec3  vColor;
out float vAlpha;
out float vRadius;
out float vSize;
out float vHalfCell;
out float vCellClip;

void cull() {
  gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
  gl_PointSize = 0.0;
  vColor = vec3(0.0);
  vAlpha = 0.0;
  vRadius = 0.0;
  vSize = 0.0;
  vHalfCell = 0.0;
  vCellClip = 0.0;
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  int col = gl_VertexID % uCols;
  int row = gl_VertexID / uCols;
  vec2 cellCenter;
  float waveLight;
  float sizeJit = 0.0;

  if (uLiveGrid == 1) {
    cellCenter = (vec2(float(col), float(row)) + 0.5) * uCellSize;
    waveLight = texelFetch(uFieldTex, ivec2(col, row), 0).r;
  } else {
    vec2 local = (vec2(float(col), float(row)) + 0.5) * vec2(uCellSize, uRowPitch);
    if (uLattice == 1 && (row & 1) == 1) local.x += uCellSize * 0.5;
    vec2 fromCenter = local - 0.5 * uCover;
    float ca = cos(uAngle), sa = sin(uAngle);
    cellCenter = vec2(ca * fromCenter.x - sa * fromCenter.y, sa * fromCenter.x + ca * fromCenter.y) + 0.5 * uResolution;
    vec2 hv = vec2(float(col), float(row)) + vec2(uLayer * 13.17, uLayer * 7.31);
    vec2 j = vec2(hash12(hv), hash12(hv + 19.13)) * 2.0 - 1.0;
    cellCenter += j * (uJitter * 0.4 * uCellSize);
    sizeJit = (hash12(hv + 31.7) * 2.0 - 1.0) * uJitter * 0.2;
    vec2 fieldPx = vec2(float(uFieldCols), float(uFieldRows)) * uCellSize;
    vec2 tuv = cellCenter / fieldPx;
    if (tuv.x < -0.02 || tuv.y < -0.02 || tuv.x > 1.02 || tuv.y > 1.02) { cull(); return; }
    waveLight = texture(uFieldTex, tuv).r;
  }

  float vis = uMode == 1 ? smoothstep(0.02, 0.08, waveLight) : clamp(waveLight * 1.1, 0.0, 1.0);
  if (vis <= 0.001) { cull(); return; }

  vec2 pos = cellCenter;
  float glow = 0.0;
  if (uReactAmt > 0.0 && uReact < 2) {
    vec2 d = uReactPos * uResolution - cellCenter;
    float g = exp(-dot(d, d) / (uReactRadius * uReactRadius));
    if (uReact == 0) {
      // r * exp(-r^2/R^2) peaks at 0.429R, so SHIFT_MAX_PX is the true maximum
      pos += d / (uReactRadius * 0.4289) * g * uReactAmt * ${SHIFT_MAX_PX.toFixed(1)};
    } else {
      glow = g * uReactAmt;
    }
  }
  gl_Position = vec4(pos / uResolution * 2.0 - 1.0, 0.0, 1.0);

  if (uMode == 1) {
    if (uLiveGrid == 1) {
      float ramp = pow(clamp(waveLight - 0.05, 0.0, 1.2), uGamma);
      vRadius = uCellSize * 0.5 * ramp * uDotSize * (1.0 + glow * ${GLOW_RADIUS_GAIN});
      // Live clips each dot to its own cell; oversized / soft presets get more room.
      float spread = max(1.0, uDotSize) + max(0.0, uSoftness - 0.8) / uCellSize * 2.0 + glow * ${GLOW_RADIUS_GAIN};
      vHalfCell = uCellSize * 0.5 * spread;
      vSize = vHalfCell * 2.0 + 2.0;
      vCellClip = 1.0;
    } else {
      float tone = pow(clamp((waveLight - 0.05) / 1.2, 0.0, 1.0), uGamma);
      // Contrast around 0.5; 1 is identity, >1 is a steeper print curve.
      tone = clamp((tone - 0.5) * max(uToneContrast, 0.001) + 0.5, 0.0, 1.0);
      vRadius = uCellSize * 0.5 * mix(uRMin, uRMax, tone) * uDotSize * (1.0 + glow * ${GLOW_RADIUS_GAIN} + sizeJit);
      vRadius = max(vRadius, 0.0);
      if (uCellClip > 0.5) {
        float spread = max(1.0, uDotSize) + max(0.0, uSoftness - 0.8) / uCellSize * 2.0 + glow * ${GLOW_RADIUS_GAIN};
        vHalfCell = uCellSize * 0.5 * spread;
      } else {
        vHalfCell = vRadius + uSoftness + 1.0;
      }
      vSize = vHalfCell * 2.0 + 2.0;
      vCellClip = uCellClip;
    }
    vColor = clamp(uWaveColor * 0.55, 0.0, 1.0);
    vAlpha = clamp(vis * uBrightness * uLayerGain * (1.0 + glow * ${GLOW_ALPHA_GAIN}), 0.0, 1.0) * uOpacity;
  } else {
    // 2.05x cell spacing + gl.MAX blending = seamless continuous band
    vSize = uCellSize * 2.05;
    vRadius = 0.0;
    vHalfCell = 0.0;
    vCellClip = 0.0;
    vColor = clamp(uWaveColor * 0.78, 0.0, 1.0);
    vAlpha = clamp(vis * uBrightness * (1.0 + glow * ${GLOW_ALPHA_GAIN}), 0.0, 1.0) * uOpacity;
  }
  gl_PointSize = vSize;
}`;

const POINT_FS = `#version 300 es
precision highp float;
precision highp int;

uniform int   uMode;
uniform float uSoftness;

in vec3  vColor;
in float vAlpha;
in float vRadius;
in float vSize;
in float vHalfCell;
in float vCellClip;
out vec4 fragColor;

void main() {
  vec2 p = (gl_PointCoord - 0.5) * vSize;
  float alpha;
  if (uMode == 1) {
    // Live main's dot: 1 - smoothstep(r - soft, r + soft, distance in px)
    float dotVal = 1.0 - smoothstep(vRadius - uSoftness, vRadius + uSoftness, length(p));
    float clip = vCellClip > 0.5
      ? clamp(vHalfCell + 0.5 - max(abs(p.x), abs(p.y)), 0.0, 1.0)
      : 1.0;
    alpha = dotVal * clip * vAlpha;
  } else {
    alpha = smoothstep(0.5, 0.35, length(gl_PointCoord - 0.5)) * vAlpha;
  }
  fragColor = vec4(vColor * alpha, alpha);
}`;

function hexToRgb(hex: string): [number, number, number] {
  if (!hex || typeof hex !== "string") return [1, 1, 1];
  if (hex.startsWith("hsl")) {
    const n = hex.match(/[\d.]+/g);
    if (n && n.length >= 3) {
      const h = parseFloat(n[0]) / 360, s = parseFloat(n[1]) / 100, l = parseFloat(n[2]) / 100;
      const hue2rgb = (p: number, q: number, t: number) => {
        if (t < 0) t += 1; if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 0.5) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
      };
      const q2 = l < 0.5 ? l * (1 + s) : l + s - l * s, p2 = 2 * l - q2;
      return [hue2rgb(p2, q2, h + 1 / 3), hue2rgb(p2, q2, h), hue2rgb(p2, q2, h - 1 / 3)];
    }
  }
  if (hex.startsWith("rgb")) {
    const n = hex.match(/[\d.]+/g);
    if (n && n.length >= 3) return [parseFloat(n[0]) / 255, parseFloat(n[1]) / 255, parseFloat(n[2]) / 255];
  }
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map(c => c + c).join("") : clean;
  if (full.length < 6) return [1, 1, 1];
  return [
    parseInt(full.slice(0, 2), 16) / 255,
    parseInt(full.slice(2, 4), 16) / 255,
    parseInt(full.slice(4, 6), 16) / 255,
  ];
}

export interface PS3SilkProps {
  intensity?: number;
  mouseStrength?: number;
  yOffset?: number;
  waveColor?: string;
  mode?: number;
  style?: React.CSSProperties;
  /** When false (work shell hidden via display:none), pause rendering and
   *  never write a 0×0 drawing buffer — that path is what flattened the
   *  pattern after navigating away from "/" and coming back. */
  active?: boolean;
}

export default function PS3Silk({
  intensity = 0.22,
  mouseStrength = 0.11,
  yOffset = 49,
  waveColor = "#ffffff",
  mode: initialMode = 1,
  style,
  active = true,
}: PS3SilkProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef(initialMode);
  const activeRef = useRef(active);
  const lifecycleRef = useRef<{ wake: () => void; pause: () => void; redraw: () => void } | null>(null);
  const [mode, setMode] = useState(initialMode);
  const [dialMode, setDialMode] = useState(false);
  const tuneRef = useRef<SilkTuning>(SILK_DEFAULTS);

  useEffect(() => {
    setDialMode(new URLSearchParams(window.location.search).get("silk") === "dial");
  }, []);

  useEffect(() => { activeRef.current = active; }, [active]);

  const dk = useDialKit("PS3Silk", {
    intensity:     [intensity,      0,    1.0],
    mouseStrength: [mouseStrength,  0,    0.5],
    yOffset:       [yOffset,        -50,  100],
    halftoneSize:  [3.0,            1,    20],
    speed:         [1.2,            0,    4],
    endOpacity:    [0.15,           0,    0.5,  0.01],
  });

  const intensityRef  = useRef(intensity);
  const mouseStrRef   = useRef(mouseStrength);
  const yOffsetRef    = useRef(yOffset);
  const waveColorRef  = useRef<[number, number, number]>(hexToRgb(waveColor));
  const halftSizeRef  = useRef(3.0);
  const speedRef      = useRef(1.2);
  const endOpacityRef = useRef(0.15);

  // Future-state blend hook defaults (matches current wave state)
  const blendRef     = useRef(0.0);
  const centerY2Ref  = useRef(DEFAULT_CENTER_Y);
  const ampScale2Ref = useRef(1.0);

  // Sync DialKit live values into refs each frame
  useEffect(() => { intensityRef.current = dk.intensity; lifecycleRef.current?.redraw(); }, [dk.intensity]);
  useEffect(() => { mouseStrRef.current = dk.mouseStrength; lifecycleRef.current?.redraw(); }, [dk.mouseStrength]);
  useEffect(() => { yOffsetRef.current = dk.yOffset; lifecycleRef.current?.redraw(); }, [dk.yOffset]);
  useEffect(() => { halftSizeRef.current = dk.halftoneSize; lifecycleRef.current?.redraw(); }, [dk.halftoneSize]);
  useEffect(() => { speedRef.current = dk.speed; lifecycleRef.current?.redraw(); }, [dk.speed]);
  useEffect(() => { endOpacityRef.current = dk.endOpacity; }, [dk.endOpacity]);
  useEffect(() => { waveColorRef.current = hexToRgb(waveColor); lifecycleRef.current?.redraw(); }, [waveColor]);
  useEffect(() => { modeRef.current = mode; lifecycleRef.current?.redraw(); }, [mode]);

  // Wake immediately on return so soft-nav back to work doesn't blank the
  // pattern for a couple of frames. Pause stops RAF only.
  useEffect(() => {
    if (!active) {
      lifecycleRef.current?.pause();
      return;
    }
    lifecycleRef.current?.wake();
  }, [active]);

  useEffect(() => {
    const pause = () => lifecycleRef.current?.pause();
    window.addEventListener("soft-nav-start", pause);
    return () => window.removeEventListener("soft-nav-start", pause);
  }, []);

  // Playground values override the same refs the props / DialKit feed.
  const applyTuning = useCallback((t: SilkTuning) => {
    tuneRef.current = t;
    intensityRef.current = t.intensity;
    halftSizeRef.current = t.pitch;
    speedRef.current = t.speed;
    lifecycleRef.current?.redraw();
  }, []);

  // ps3-update event — arm after the initial hydration turn so PS3ControlPanel's
  // mount-time default broadcast doesn't clobber the initial prop intensity.
  useEffect(() => {
    let armed = false;
    const armTimer = window.setTimeout(() => { armed = true; }, 0);
    const handler = (e: Event) => {
      if (!armed) return;
      const d = (e as CustomEvent).detail;
      if (!d) return;
      if (d.intensity     !== undefined) intensityRef.current = d.intensity;
      if (d.mouseStrength !== undefined) mouseStrRef.current  = d.mouseStrength;
      if (d.yOffset       !== undefined) yOffsetRef.current   = d.yOffset;
      if (d.halftoneSize  !== undefined) halftSizeRef.current = d.halftoneSize;
      if (d.speed         !== undefined) speedRef.current     = d.speed;
      if (d.blend         !== undefined) blendRef.current     = d.blend;
      if (d.centerY2      !== undefined) centerY2Ref.current  = d.centerY2;
      if (d.ampScale2     !== undefined) ampScale2Ref.current = d.ampScale2;
      if (d.waveColor     !== undefined) {
        waveColorRef.current = Array.isArray(d.waveColor)
          ? (d.waveColor as [number, number, number])
          : hexToRgb(d.waveColor);
      }
      if (d.mode !== undefined && d.mode !== modeRef.current) {
        modeRef.current = d.mode;
        startTransition(() => setMode(d.mode));
      }
      lifecycleRef.current?.redraw();
    };
    window.addEventListener("ps3-update", handler);
    return () => {
      window.clearTimeout(armTimer);
      window.removeEventListener("ps3-update", handler);
    };
  }, []);

  // click-to-cycle mode — ignore rabbit-holes trigger/hover (and any click
  // already swallowed by RabbitHoleVideo's mobile dismiss handler) so opening
  // or closing the video popup never flips the wave pattern.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!wrapperRef.current) return;
      const el = e.target as Element | null;
      if (el?.closest?.("a, button, [role='button'], #rh-trigger, #rh-hover-zone, #rh-rabbit-wrapper, [class*='dialkit']")) return;
      const rect = wrapperRef.current.getBoundingClientRect();
      if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
        startTransition(() => {
          setMode(m => {
            const next = m === 0 ? 1 : 0;
            modeRef.current = next;
            window.dispatchEvent(new CustomEvent("ps3-mode-sync", { detail: { mode: next } }));
            return next;
          });
        });
      }
    };
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  }, []);

  // WebGL2 two-pass field + points pipeline
  useEffect(() => {
    const _canvas = canvasRef.current;
    const _wrapper = wrapperRef.current;
    if (!_canvas || !_wrapper) return;
    const canvas = _canvas as HTMLCanvasElement;
    const wrapper = _wrapper as HTMLDivElement;

    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    // Reactivity cursor: separate smoothing, plus presence so it eases out off-hero
    const react = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, p: 0, tp: 0 };

    let rafId = 0, lastT = 0;
    let currentOpacity = 0, targetOpacity = START_OPACITY;

    // StrictMode-safety: capture/restore module flag so dev double-mount
    // doesn't permanently consume the first-load intro fade and peel.
    const hadMountedBefore = _hasMounted;
    const isFirstLoad = !_hasMounted;
    if (isFirstLoad) _hasMounted = true;

    const reducedMotion = typeof window !== "undefined"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // First mount of the session starts transparent in the shader; later
    // mounts appear at resting opacity. The wrapper's CSS opacity never moves.
    if (!isFirstLoad) currentOpacity = START_OPACITY;

    const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
    const ease3 = (t: number) => t * t * t;

    let removeListeners = () => {};
    let glRef: WebGL2RenderingContext | null = null;
    let fieldProg: WebGLProgram | null = null;
    let pointProg: WebGLProgram | null = null;
    let glVao: WebGLVertexArrayObject | null = null;
    let fieldFbo: WebGLFramebuffer | null = null;
    let fieldTex: WebGLTexture | null = null;
    let fieldCols = 0;
    let fieldRows = 0;
    let useFloatField = false;
    let running = false;

    // Reusable grid metrics object to avoid per-frame allocations
    const grid = {
      cellSize: 3.0, cols: 0, rows: 0,
      fieldCols: 0, fieldRows: 0,
      coverW: 0, coverH: 0, rowPitch: 3.0,
      liveGrid: 1,
    };

    // Intro fade: starts on the first drawn frame and advances with clamped dt.
    const introLength = () => (reducedMotion ? REDUCED_INTRO_MS : introTimings.patternDuration * 1000);
    let introDuration = isFirstLoad ? introLength() : 0;
    let introElapsed = 0;
    let lastFadeMs: number | null = null;
    let introActive = introDuration > 0;

    function onReplay() {
      introDuration = introLength();
      introElapsed = 0;
      lastFadeMs = null;
      introActive = introDuration > 0;
      currentOpacity = 0;
      lifecycleRef.current?.wake();
    }
    window.addEventListener("intro-replay", onReplay);

    function finishIntro() {
      introActive = false;
      window.dispatchEvent(new CustomEvent("ps3-silk-intro-complete"));
    }

    // 180ms cinematic hold before the fade clock starts (first load only)
    const fadeNotBefore = performance.now() + (isFirstLoad && !reducedMotion ? 180 : 0);

    // GL is created on the next task so compile doesn't block the mount turn.
    const initTimer = setTimeout(() => {
      const _glNullable = canvas.getContext("webgl2", {
        antialias: false,
        alpha: true,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: false,
      });
      if (!_glNullable) return;
      const gl = _glNullable as WebGL2RenderingContext;
      glRef = gl;

      // Cached on resize/scroll and reused by onMouseMove to avoid layout reads
      // inside raw mousemove events.
      let wrapperRect: DOMRect | null = null;

      const FIELD_UNIFORMS = [
        "uStrands", "uTime", "uResolution", "uMouse", "uIntensity", "uWarp", "uAspect",
        "uYOffsetPx", "uCellSize", "uWaveColor", "uSpeed", "uAmplitude", "uFrequency",
        "uThickness", "uGroupGain", "uReact", "uReactPos", "uReactAmt", "uReactRadius",
        "uBlend", "uCenterY2", "uAmpScale2", "uClampField",
      ] as const;
      const POINT_UNIFORMS = [
        "uFieldTex", "uResolution", "uMode", "uCellSize", "uCols", "uFieldCols", "uFieldRows",
        "uWaveColor", "uOpacity", "uDotSize", "uSoftness", "uGamma", "uBrightness",
        "uReact", "uReactPos", "uReactAmt", "uReactRadius",
        "uLiveGrid", "uAngle", "uLattice", "uJitter", "uRMin", "uRMax", "uToneContrast",
        "uCellClip", "uLayerGain", "uLayer", "uCover", "uRowPitch",
      ] as const;
      type Locations<K extends string> = Record<K, WebGLUniformLocation | null>;
      let fieldUniforms: Locations<(typeof FIELD_UNIFORMS)[number]> | null = null;
      let pointUniforms: Locations<(typeof POINT_UNIFORMS)[number]> | null = null;

      function locate<K extends string>(prog: WebGLProgram, names: readonly K[]): Locations<K> {
        return Object.fromEntries(names.map(n => [n, gl.getUniformLocation(prog, n)])) as Locations<K>;
      }

      function compile(src: string, type: number): WebGLShader | null {
        const s = gl.createShader(type);
        if (!s) return null;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
          console.error(gl.getShaderInfoLog(s));
          gl.deleteShader(s);
          return null;
        }
        return s;
      }

      function createProgram(vsSrc: string, fsSrc: string): WebGLProgram | null {
        const vs = compile(vsSrc, gl.VERTEX_SHADER);
        const fs = compile(fsSrc, gl.FRAGMENT_SHADER);
        if (!vs || !fs) {
          if (vs) gl.deleteShader(vs);
          if (fs) gl.deleteShader(fs);
          return null;
        }
        const prog = gl.createProgram();
        if (!prog) {
          gl.deleteShader(vs);
          gl.deleteShader(fs);
          return null;
        }
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          console.error(gl.getProgramInfoLog(prog));
          gl.deleteProgram(prog);
          return null;
        }
        return prog;
      }

      function coverage(angleDeg: number, w: number, h: number) {
        const r = angleDeg * Math.PI / 180;
        const c = Math.abs(Math.cos(r));
        const s = Math.abs(Math.sin(r));
        return { covW: w * c + h * s, covH: w * s + h * c };
      }

      function computeGrid(w: number, h: number) {
        // Cap total points at MAX_POINTS by scaling up the effective cell size
        // if the viewport / pitch grid would exceed the budget. Field texture
        // always covers the canvas; a rotated/hex lattice may use more points
        // to cover the AABB, still capped at the same MAX_POINTS.
        const t = tuneRef.current;
        const live = modeRef.current !== 1 || isLiveGrid(t);
        let cellSize = Math.max(1.0, halftSizeRef.current);

        if (live) {
          let cols = Math.max(1, Math.ceil(w / cellSize));
          let rows = Math.max(1, Math.ceil(h / cellSize));
          if (cols * rows > MAX_POINTS) {
            cellSize *= Math.sqrt((cols * rows) / MAX_POINTS);
            cols = Math.max(1, Math.ceil(w / cellSize));
            rows = Math.max(1, Math.ceil(h / cellSize));
            while (cols * rows > MAX_POINTS) {
              cellSize *= 1.01;
              cols = Math.max(1, Math.ceil(w / cellSize));
              rows = Math.max(1, Math.ceil(h / cellSize));
            }
          }
          grid.cellSize = cellSize;
          grid.cols = cols;
          grid.rows = rows;
          grid.fieldCols = cols;
          grid.fieldRows = rows;
          grid.coverW = w;
          grid.coverH = h;
          grid.rowPitch = cellSize;
          grid.liveGrid = 1;
          return;
        }

        let cov = coverage(t.screenAngle, w, h);
        if (t.secondAmount > 0) {
          const c2 = coverage(t.secondAngle, w, h);
          cov = { covW: Math.max(cov.covW, c2.covW), covH: Math.max(cov.covH, c2.covH) };
        }
        const pad = cellSize * 2.5;
        const covW = cov.covW + pad * 2;
        const covH = cov.covH + pad * 2;
        const rowRatio = t.lattice === "Hex" ? Math.sqrt(3) / 2 : 1;

        const dims = (cs: number) => {
          const rowPitch = cs * rowRatio;
          return {
            cols: Math.max(1, Math.ceil(covW / cs)),
            rows: Math.max(1, Math.ceil(covH / rowPitch)),
            rowPitch,
          };
        };

        let { cols, rows, rowPitch } = dims(cellSize);
        if (cols * rows > MAX_POINTS) {
          cellSize *= Math.sqrt((cols * rows) / MAX_POINTS);
          ({ cols, rows, rowPitch } = dims(cellSize));
          while (cols * rows > MAX_POINTS) {
            cellSize *= 1.01;
            ({ cols, rows, rowPitch } = dims(cellSize));
          }
        }

        const fieldCols = Math.max(1, Math.ceil(w / cellSize));
        const fieldRows = Math.max(1, Math.ceil(h / cellSize));
        grid.cellSize = cellSize;
        grid.cols = cols;
        grid.rows = rows;
        grid.fieldCols = fieldCols;
        grid.fieldRows = fieldRows;
        grid.coverW = cols * cellSize;
        grid.coverH = rows * rowPitch;
        grid.rowPitch = rowPitch;
        grid.liveGrid = 0;
      }

      function ensureFieldTarget(cols: number, rows: number): boolean {
        if (!fieldFbo || !fieldTex || gl.isContextLost()) return false;
        if (cols === fieldCols && rows === fieldRows) return true;

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, fieldTex);

        if (useFloatField) {
          gl.texImage2D(
            gl.TEXTURE_2D, 0, gl.RGBA16F,
            cols, rows, 0,
            gl.RGBA, gl.HALF_FLOAT, null
          );
        } else {
          gl.texImage2D(
            gl.TEXTURE_2D, 0, gl.RGBA8,
            cols, rows, 0,
            gl.RGBA, gl.UNSIGNED_BYTE, null
          );
        }

        gl.bindFramebuffer(gl.FRAMEBUFFER, fieldFbo);
        gl.framebufferTexture2D(
          gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0,
          gl.TEXTURE_2D, fieldTex, 0
        );

        let status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
        if (status !== gl.FRAMEBUFFER_COMPLETE && useFloatField) {
          // Fallback to RGBA8 if RGBA16F attachment is unsupported
          useFloatField = false;
          gl.texImage2D(
            gl.TEXTURE_2D, 0, gl.RGBA8,
            cols, rows, 0,
            gl.RGBA, gl.UNSIGNED_BYTE, null
          );
          gl.framebufferTexture2D(
            gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0,
            gl.TEXTURE_2D, fieldTex, 0
          );
          status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
        }

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.bindTexture(gl.TEXTURE_2D, null);

        if (status !== gl.FRAMEBUFFER_COMPLETE) {
          console.error("PS3Silk field FBO incomplete:", status);
          return false;
        }

        fieldCols = cols;
        fieldRows = rows;
        return true;
      }

      function initPipeline(): boolean {
        if (gl.isContextLost()) return false;

        const fp = createProgram(FIELD_VS, FIELD_FS);
        const pp = createProgram(POINT_VS, POINT_FS);
        if (!fp || !pp) {
          if (fp) gl.deleteProgram(fp);
          if (pp) gl.deleteProgram(pp);
          return false;
        }
        fieldProg = fp;
        pointProg = pp;

        // Empty VAO for bufferless fullscreen triangle and gl_VertexID point draws
        glVao = gl.createVertexArray();
        gl.bindVertexArray(glVao);

        fieldUniforms = locate(fp, FIELD_UNIFORMS);
        pointUniforms = locate(pp, POINT_UNIFORMS);

        // Upload static 8-strand table once to field program
        gl.useProgram(fp);
        gl.uniform4fv(fieldUniforms.uStrands, STRAND_UNIFORM_DATA);

        // Bind field texture sampler once to texture unit 0
        gl.useProgram(pp);
        gl.uniform1i(pointUniforms.uFieldTex, 0);

        // Request float/half-float render target support; fall back to RGBA8 if unavailable
        const extFloat = gl.getExtension("EXT_color_buffer_float");
        const extHalfFloat = extFloat ? null : gl.getExtension("EXT_color_buffer_half_float");
        useFloatField = Boolean(extFloat || extHalfFloat);

        // Create field FBO + texture once (resized only on grid dimension changes or context restore)
        fieldFbo = gl.createFramebuffer();
        fieldTex = gl.createTexture();
        fieldCols = 0;
        fieldRows = 0;

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, fieldTex);
        // LINEAR so a rotated lattice can sample the field between cell centers.
        // texelFetch (live grid) ignores the filter.
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.bindTexture(gl.TEXTURE_2D, null);

        gl.clearColor(0, 0, 0, 0);
        return true;
      }

      function draw(ms: number) {
        if (!fieldProg || !pointProg || !fieldUniforms || !pointUniforms || gl.isContextLost()) return;
        if (canvas.width < 2 || canvas.height < 2) return;

        const w = canvas.width;
        const h = canvas.height;

        computeGrid(w, h);
        const { cellSize, cols, rows, fieldCols, fieldRows, liveGrid } = grid;

        // Allocate/resize field texture only when field dimensions actually change
        if (!ensureFieldTarget(fieldCols, fieldRows)) return;

        const t = tuneRef.current;
        const wc = t.colorSource === "Custom" ? hexToRgb(t.customColor) : waveColorRef.current;
        const curMode = modeRef.current;
        const warp = reducedMotion ? 0 : mouseStrRef.current * t.liveWarp;
        const reactIndex = REACTIVITY_MODES.indexOf(t.reactivity);
        const reactAmt = reducedMotion || t.reactivity === "Off" ? 0 : t.strength * react.p;

        gl.bindVertexArray(glVao);

        // --- Pass 1: Field pass (cols x rows render target, blending off) ---
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fieldFbo);
        gl.viewport(0, 0, cols, rows);
        gl.disable(gl.BLEND);

        const f = fieldUniforms;
        gl.useProgram(fieldProg);
        gl.uniform1f(f.uTime, reducedMotion ? 0 : ms * 0.001);
        gl.uniform2f(f.uResolution, w, h);
        gl.uniform2f(f.uMouse, mouse.x, mouse.y);
        gl.uniform1f(f.uIntensity, intensityRef.current);
        gl.uniform1f(f.uWarp, warp);
        gl.uniform1f(f.uAspect, w / h);
        gl.uniform1f(f.uYOffsetPx, yOffsetRef.current);
        gl.uniform1f(f.uCellSize, cellSize);
        gl.uniform3f(f.uWaveColor, wc[0], wc[1], wc[2]);
        gl.uniform1f(f.uSpeed, speedRef.current);
        gl.uniform1f(f.uAmplitude, t.amplitude);
        gl.uniform1f(f.uFrequency, t.frequency);
        gl.uniform1f(f.uThickness, t.thickness);
        gl.uniform2f(f.uGroupGain, Math.min(1, 2 - 2 * t.layerMix), Math.min(1, 2 * t.layerMix));
        gl.uniform1i(f.uReact, reactIndex);
        gl.uniform2f(f.uReactPos, react.x, react.y);
        gl.uniform1f(f.uReactAmt, reactAmt);
        gl.uniform1f(f.uReactRadius, t.radius);
        gl.uniform1f(f.uBlend, blendRef.current);
        gl.uniform1f(f.uCenterY2, centerY2Ref.current);
        gl.uniform1f(f.uAmpScale2, ampScale2Ref.current);
        gl.uniform1i(f.uClampField, useFloatField ? 0 : 1);

        gl.drawArrays(gl.TRIANGLES, 0, 3);

        // --- Pass 2: Point pass (screen target, gl.MAX premultiplied blending) ---
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, w, h);
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.MAX);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.clear(gl.COLOR_BUFFER_BIT);

        const p = pointUniforms;
        gl.useProgram(pointProg);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, fieldTex);
        gl.uniform2f(p.uResolution, w, h);
        gl.uniform1i(p.uMode, curMode);
        gl.uniform1f(p.uCellSize, cellSize);
        gl.uniform1i(p.uCols, cols);
        gl.uniform1i(p.uFieldCols, fieldCols);
        gl.uniform1i(p.uFieldRows, fieldRows);
        gl.uniform3f(p.uWaveColor, wc[0], wc[1], wc[2]);
        gl.uniform1f(p.uOpacity, clamp(currentOpacity / START_OPACITY, 0, 1));
        gl.uniform1f(p.uDotSize, t.dotSize);
        gl.uniform1f(p.uSoftness, Math.max(0.05, t.softness));
        gl.uniform1f(p.uGamma, t.gamma);
        gl.uniform1f(p.uBrightness, t.brightness);
        gl.uniform1i(p.uReact, reactIndex);
        gl.uniform2f(p.uReactPos, react.x, react.y);
        gl.uniform1f(p.uReactAmt, reactAmt);
        gl.uniform1f(p.uReactRadius, t.radius);
        gl.uniform1i(p.uLiveGrid, liveGrid);
        gl.uniform1f(p.uAngle, t.screenAngle * Math.PI / 180);
        gl.uniform1i(p.uLattice, t.lattice === "Hex" ? 1 : 0);
        gl.uniform1f(p.uJitter, t.jitter);
        gl.uniform1f(p.uRMin, t.rMin);
        gl.uniform1f(p.uRMax, t.rMax);
        gl.uniform1f(p.uToneContrast, t.toneContrast);
        gl.uniform1f(p.uCellClip, t.cellClip === "On" ? 1 : 0);
        gl.uniform2f(p.uCover, grid.coverW, grid.coverH);
        gl.uniform1f(p.uRowPitch, grid.rowPitch);
        gl.uniform1f(p.uLayerGain, 1);
        gl.uniform1f(p.uLayer, 0);

        gl.drawArrays(gl.POINTS, 0, cols * rows);
        // Optional second screen at a different angle; same point budget, one extra draw.
        if (liveGrid === 0 && t.secondAmount > 0) {
          gl.uniform1f(p.uAngle, t.secondAngle * Math.PI / 180);
          gl.uniform1f(p.uLayerGain, t.secondAmount);
          gl.uniform1f(p.uLayer, 1);
          gl.drawArrays(gl.POINTS, 0, cols * rows);
        }
      }

      function resize() {
        const rect = wrapperRef.current?.getBoundingClientRect();
        wrapperRect = rect ?? null;
        if (!rect || !canvas) return;
        // Drawing buffer stays at CSS pixel size (no DPR upscale) to match the
        // original halftone pixel scale and keep point counts tight.
        // Never write a drawing buffer smaller than 2x2 (display:none 0x0 guard).
        const w = Math.max(0, Math.floor(rect.width));
        const h = Math.max(0, Math.floor(rect.height));
        if (w < 2 || h < 2) return;
        if (canvas.width === w && canvas.height === h) {
          computeGrid(w, h);
          ensureFieldTarget(grid.fieldCols, grid.fieldRows);
          gl.viewport(0, 0, w, h);
          return;
        }
        canvas.width = w;
        canvas.height = h;
        computeGrid(w, h);
        ensureFieldTarget(grid.fieldCols, grid.fieldRows);
        gl.viewport(0, 0, w, h);
        // Synchronous redraw inside resize closes the 1-frame clear flicker,
        // without forcing an invisible pre-fade draw at mount.
        if (!introActive || lastFadeMs !== null) draw(performance.now());
      }

      let resizeScheduled = false;
      function scheduledResize() {
        if (resizeScheduled) return;
        resizeScheduled = true;
        requestAnimationFrame(() => {
          resizeScheduled = false;
          resize();
        });
      }

      function updateScrollTarget() {
        const scrollY   = window.scrollY || 0;
        const fadeStart = window.innerHeight * 0.04;
        const fadeEnd   = window.innerHeight * 0.12;
        const endOp     = endOpacityRef.current;
        targetOpacity = START_OPACITY + (endOp - START_OPACITY) *
          ease3(clamp((scrollY - fadeStart) / (fadeEnd - fadeStart), 0, 1));
      }

      function isScrolledPastHero() {
        const h = canvas.height || wrapperRect?.height || 0;
        return h >= 2 && (window.scrollY || 0) > h + 64;
      }

      function updateTarget() {
        wrapperRect = wrapperRef.current?.getBoundingClientRect() ?? null;
        updateScrollTarget();
        if (reducedMotion) {
          currentOpacity = targetOpacity;
          redraw();
          return;
        }
        if (activeRef.current && !isScrolledPastHero() && canvas.width >= 2 && canvas.height >= 2) {
          startLoop();
        }
      }

      function onMouseMove(e: MouseEvent) {
        if (!activeRef.current || reducedMotion) return;
        const rect = wrapperRect;
        if (!rect || rect.width < 2 || rect.height < 2) return;
        const nx = (e.clientX - rect.left) / rect.width;
        const ny = 1.0 - (e.clientY - rect.top) / rect.height;
        mouse.tx = nx;
        mouse.ty = ny;
        const inside = nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1;
        if (inside) {
          // Arriving from off-hero: start at the cursor instead of sweeping in
          if (react.p < 0.01) { react.x = nx; react.y = ny; }
          react.tx = nx;
          react.ty = ny;
        }
        react.tp = inside ? 1 : 0;
      }

      function onPointerGone() {
        react.tp = 0;
      }

      // Touch has no hover: release the reaction when the finger lifts
      function onPointerEnd(e: PointerEvent) {
        if (e.pointerType !== "mouse") react.tp = 0;
      }

      function onPopState() {
        targetOpacity = currentOpacity = START_OPACITY;
      }

      function startLoop() {
        if (running || reducedMotion) return;
        running = true;
        lastT = 0;
        rafId = requestAnimationFrame(frame);
      }

      function stopLoop() {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
        rafId = 0;
      }

      function frame(ms: number) {
        if (!running) return;
        rafId = requestAnimationFrame(frame);

        if (!activeRef.current || isScrolledPastHero()) {
          stopLoop();
          return;
        }
        if (canvas.width < 2 || canvas.height < 2 || gl.isContextLost()) {
          resize();
          if (canvas.width < 2 || canvas.height < 2 || gl.isContextLost()) return;
        }

        // Uncapped; damping is normalized to live's 30fps tick
        const dtSteps = lastT === 0 ? 0.5 : clamp((ms - lastT) / BASE_TICK_MS, 0, 3);
        lastT = ms;

        const mouseLerp = 1 - Math.pow(1 - 0.042, dtSteps);
        mouse.x += (mouse.tx - mouse.x) * mouseLerp;
        mouse.y += (mouse.ty - mouse.y) * mouseLerp;

        const follow = 1 - Math.pow(1 - tuneRef.current.smoothing, dtSteps);
        react.x += (react.tx - react.x) * follow;
        react.y += (react.ty - react.y) * follow;
        react.p += (react.tp - react.p) * follow;

        updateScrollTarget();
        if (introActive) {
          if (ms < fadeNotBefore) {
            currentOpacity = 0;
          } else {
            const dt = lastFadeMs === null ? BASE_TICK_MS : clamp(ms - lastFadeMs, 0, MAX_FADE_DT_MS);
            lastFadeMs = ms;
            introElapsed += dt;
            const t = Math.min(introElapsed / introDuration, 1);
            currentOpacity = t * t * (3 - 2 * t) * START_OPACITY;
            if (t >= 1) finishIntro();
          }
        } else {
          const baseLerp = currentOpacity > targetOpacity ? 0.08 : 0.035; // dim fast, recover medium
          const fadeSteps = Math.min(dtSteps, MAX_FADE_DT_MS / BASE_TICK_MS);
          currentOpacity += (targetOpacity - currentOpacity) * (1 - Math.pow(1 - baseLerp, fadeSteps));
        }

        draw(ms);
      }

      if (!initPipeline()) return;

      const ro = new ResizeObserver(() => {
        if (!activeRef.current) return;
        resize();
        if (canvas.width >= 2 && canvas.height >= 2) {
          if (reducedMotion) redraw();
          else startLoop();
        }
      });
      ro.observe(wrapper);

      const onContextLost = (e: Event) => {
        e.preventDefault();
        stopLoop();
        fieldProg = null;
        pointProg = null;
        glVao = null;
        fieldFbo = null;
        fieldTex = null;
        fieldCols = 0;
        fieldRows = 0;
        fieldUniforms = null;
        pointUniforms = null;
      };
      const onContextRestored = () => {
        if (initPipeline()) lifecycleRef.current?.wake();
      };
      canvas.addEventListener("webglcontextlost", onContextLost, false);
      canvas.addEventListener("webglcontextrestored", onContextRestored, false);

      window.addEventListener("resize", scheduledResize);
      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("scroll", updateTarget, { passive: true });
      window.addEventListener("popstate", onPopState);
      window.addEventListener("blur", onPointerGone);
      window.addEventListener("pointerup", onPointerEnd);
      window.addEventListener("pointercancel", onPointerEnd);
      document.documentElement.addEventListener("mouseleave", onPointerGone);
      removeListeners = () => {
        ro.disconnect();
        lifecycleRef.current = null;
        stopLoop();
        canvas.removeEventListener("webglcontextlost", onContextLost, false);
        canvas.removeEventListener("webglcontextrestored", onContextRestored, false);
        window.removeEventListener("resize", scheduledResize);
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("scroll", updateTarget);
        window.removeEventListener("popstate", onPopState);
        window.removeEventListener("blur", onPointerGone);
        window.removeEventListener("pointerup", onPointerEnd);
        window.removeEventListener("pointercancel", onPointerEnd);
        document.documentElement.removeEventListener("mouseleave", onPointerGone);
      };

      // Reduced motion: one static frame at resting opacity, no loop
      const drawStatic = () => {
        currentOpacity = targetOpacity;
        draw(0);
        if (introActive && canvas.width >= 2) finishIntro();
      };

      const wake = () => {
        if (gl.isContextLost()) return;
        react.p = react.tp = 0;
        resize();
        updateTarget();
        if (!introActive) currentOpacity = targetOpacity;
        if (glVao) gl.bindVertexArray(glVao);
        if (reducedMotion) {
          drawStatic();
          return;
        }
        startLoop();
      };

      const pause = () => {
        stopLoop();
      };

      const redraw = () => {
        if (!activeRef.current || gl.isContextLost()) return;
        if (reducedMotion) drawStatic();
      };

      lifecycleRef.current = { wake, pause, redraw };

      if (activeRef.current) wake();
    }, 0);

    return () => {
      _hasMounted = hadMountedBefore;
      window.removeEventListener("intro-replay", onReplay);
      clearTimeout(initTimer);
      lifecycleRef.current = null;
      cancelAnimationFrame(rafId);
      removeListeners();
      if (glRef && !glRef.isContextLost()) {
        if (fieldTex) glRef.deleteTexture(fieldTex);
        if (fieldFbo) glRef.deleteFramebuffer(fieldFbo);
        if (glVao) glRef.deleteVertexArray(glVao);
        if (fieldProg) glRef.deleteProgram(fieldProg);
        if (pointProg) glRef.deleteProgram(pointProg);
      }
    };
  }, []);

  return (
    <>
      <div
        ref={wrapperRef}
        style={{
          ...style,
          position: "absolute",
          top: 0, left: 0,
          width: "100%", height: "100%",
          pointerEvents: "none",
          opacity: START_OPACITY,
        }}
      >
        <canvas id="ps3-silk-canvas" ref={canvasRef} style={{ display: "block", width: "100%", height: "100%", background: "transparent" }} />
      </div>
      {dialMode && active && <SilkDialPlayground onChange={applyTuning} />}
    </>
  );
}
