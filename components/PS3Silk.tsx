"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import dynamic from "next/dynamic";
import { introTimings } from "@/lib/introTimings";
import { SILK_DEFAULTS, type SilkTuning } from "@/lib/silkTuning";

// Dev tool, loaded only when the URL has ?silk=dial. Visitors never fetch it.
const SilkDialPlayground = dynamic(() => import("@/components/SilkDialPlayground"), { ssr: false });

// Module-level flag: persists during client-side nav, resets on page reload
let _hasMounted = false;

const MAX_POINTS = 160000; // keeps the 3.5px pitch on heroes up to ~2560x560
const BASE_TICK_MS = 1000 / 30; // all damping is dt-normalized against a 30fps tick
// Frame budget. The wave drifts slowly, so it renders at 30fps (live main's
// cadence); while the cursor is shaping it, 60fps keeps the tilt smooth.
// Never above 60: an uncapped loop doubled GPU work on 120Hz displays and
// backed up the GPU process when the card videos start (long tasks at ~5s).
const IDLE_FRAME_MS = 1000 / 30;
const ACTIVE_FRAME_MS = 1000 / 60;
const FRAME_TOLERANCE_MS = 3.5; // lets the 2nd (or 1st) vsync land cleanly despite jitter
const MAX_FADE_DT_MS = 50; // clamp per-frame fade step so stalled frames delay rather than skip
const START_OPACITY = 0.5; // constant CSS opacity of the wrapper; intro fades in the shader
const REDUCED_INTRO_MS = 350; // reduced-motion intro length (completion event only)
const END_OPACITY = 0.15; // resting opacity once the hero is scrolled
// Cursor reactivity gains, tuned so Mudit's strength 0.15 reads clearly.
// At 22px (#236) 0.15 drifted the deepest strand 3.3px at the hero edge and
// 0px at its centre: under one 3.5px dot pitch, masked by the wave's own
// motion (0.13 pp more hero pixels changed than with reactivity off).
const PARALLAX_MAX_PX = 120; // deepest strand drift, cursor at an edge, strength 1 (0.15 -> 18px)
const PARALLAX_Y_SCALE = 0.5; // the hero is short; vertical tilt stays gentler
const POINT_PULL_PX = 24; // peak shift of dots toward the cursor at strength 1 (0.15 -> 3.6px)
const LATTICE_PAD_CELLS = 2.5; // lattice overscan per side; the lattice is centred on the hero
const FIELD_EDGE = 0.02; // points may sample up to 2% past the field edge (clamped)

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

// Pass 1 (field): bufferless fullscreen triangle covering the fieldCols x fieldRows target
const FIELD_VS = `#version 300 es
precision highp float;

void main() {
  vec2 pos = vec2(
    float((gl_VertexID & 1) << 2) - 1.0,
    float((gl_VertexID & 2) << 1) - 1.0
  );
  gl_Position = vec4(pos, 0.0, 1.0);
}`;

// Pass 1 (field): evaluates the 8-strand wave once per grid cell into texel
// (col, row). R = waveLight. Cursor parallax shifts each strand by its depth.
const FIELD_FS = `#version 300 es
precision highp float;
precision highp int;

uniform vec4  uStrands[16];
uniform float uTime;
uniform vec2  uResolution;
uniform vec2  uMouse;
uniform float uIntensity;
uniform float uWarp;       // cursor phase nudge (mouseStrength * liveWarp)
uniform float uAspect;
uniform float uYOffsetPx;
uniform float uCellSize;
uniform vec3  uWaveColor;
uniform float uSpeed;
uniform float uAmplitude;
uniform float uFrequency;
uniform float uThickness;
uniform vec2  uGroupGain;  // (upper strands, mirrored lower strands)
uniform vec2  uDrift;      // parallax drift of the deepest strand, uv
uniform int   uClampField; // 1 when using the RGBA8 fallback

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
  vec2 cellCenter = (floor(gl_FragCoord.xy) + 0.5) * uCellSize;
  vec2 uv = cellCenter / uResolution;
  uv.y += uYOffsetPx / uResolution.y;
  float aspectScale = uAspect / 2.414;

  vec3 c = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    vec4 a = uStrands[i * 2];
    vec4 b = uStrands[i * 2 + 1];
    bool flip = b.w > 0.5;
    float depth = 0.25 + 0.75 * float(i) / 7.0; // strands sit at different depths
    vec2 suv = uv + uDrift * depth;
    c += wave(
      suv, suv.x * aspectScale,
      a.x, a.y, a.z * uAmplitude, a.w,
      uWaveColor * b.x * (flip ? uGroupGain.y : uGroupGain.x),
      b.y * uThickness, b.z, flip
    );
  }
  c = clamp(c, 0.0, 1.0);

  float waveLight = max(max(c.r, c.g), c.b) * uIntensity * 4.5;
  if (uClampField != 0) waveLight = clamp(waveLight, 0.0, 1.0);
  fragColor = vec4(waveLight, 0.0, 0.0, 1.0);
}`;

// Pass 2 (points): bufferless gl_VertexID lattice, one bilinear field lookup
// per point. Tone drives the dot radius from rMin to rMax.
const POINT_VS = `#version 300 es
precision highp float;
precision highp int;

uniform sampler2D uFieldTex;
uniform vec2  uResolution;
uniform vec2  uOrigin;     // lattice origin, px (first visible point's cell corner)
uniform vec2  uFieldPx;    // field coverage, px
uniform float uCellSize;
uniform int   uCols;
uniform vec3  uWaveColor;
uniform float uOpacity;
uniform float uDotSize;
uniform float uGamma;
uniform float uBrightness;
uniform float uRMin;
uniform float uRMax;
uniform float uToneContrast;
uniform float uHalfCell;
uniform vec2  uReactPx;    // smoothed cursor, px (canvas space, y up)
uniform float uPull;       // peak pull toward the cursor, px (strength * presence)
uniform float uReactRadius;

out vec3  vColor;
out float vAlpha;
out float vRadius;

void main() {
  int col = gl_VertexID % uCols;
  int row = gl_VertexID / uCols;
  vec2 cellCenter = uOrigin + (vec2(float(col), float(row)) + 0.5) * uCellSize;
  float waveLight = texture(uFieldTex, cellCenter / uFieldPx).r;

  float vis = smoothstep(0.02, 0.08, waveLight);
  if (vis <= 0.001) {
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
    gl_PointSize = 0.0;
    vColor = vec3(0.0);
    vAlpha = 0.0;
    vRadius = 0.0;
    return;
  }

  // Dots near the cursor lean toward it (no ripple: a static, eased lens).
  // r * exp(-r^2/R^2) peaks at 0.429R, so uPull is the true maximum.
  vec2 pos = cellCenter;
  if (uPull > 0.0) {
    vec2 d = uReactPx - cellCenter;
    pos += d / (uReactRadius * 0.4289) * exp(-dot(d, d) / (uReactRadius * uReactRadius)) * uPull;
  }
  gl_Position = vec4(pos / uResolution * 2.0 - 1.0, 0.0, 1.0);

  float tone = pow(clamp((waveLight - 0.05) / 1.2, 0.0, 1.0), uGamma);
  tone = clamp((tone - 0.5) * max(uToneContrast, 0.001) + 0.5, 0.0, 1.0);
  vRadius = max(uCellSize * 0.5 * mix(uRMin, uRMax, tone) * uDotSize, 0.0);
  vColor = clamp(uWaveColor * 0.55, 0.0, 1.0);
  vAlpha = clamp(vis * uBrightness, 0.0, 1.0) * uOpacity;
  gl_PointSize = uHalfCell * 2.0 + 2.0;
}`;

const POINT_FS = `#version 300 es
precision highp float;

uniform float uSoftness;
uniform float uHalfCell;

in vec3  vColor;
in float vAlpha;
in float vRadius;
out vec4 fragColor;

void main() {
  vec2 p = (gl_PointCoord - 0.5) * (uHalfCell * 2.0 + 2.0);
  // Soft dot, clipped to its (slightly widened) cell
  float dotVal = 1.0 - smoothstep(vRadius - uSoftness, vRadius + uSoftness, length(p));
  float clip = clamp(uHalfCell + 0.5 - max(abs(p.x), abs(p.y)), 0.0, 1.0);
  float alpha = dotVal * clip * vAlpha;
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

export interface PS3SilkAmbientPointer {
  /** Viewport clientX / clientY while dragging or interacting on a stage */
  clientX: number;
  clientY: number;
  active: boolean;
  /** Extra eased-lens pull multiplier (0..1.5, zero ripples) */
  boost: number;
}

export interface PS3SilkProps {
  intensity?: number;
  mouseStrength?: number;
  yOffset?: number;
  waveColor?: string;
  style?: React.CSSProperties;
  /** "hero" (default) runs the homepage intro fade + top-of-page scroll pause.
   *  "section" embeds the same WebGL2 halftone silk inside a mid-page section,
   *  pausing via IntersectionObserver + tab visibility instead of scrollY.
   *  "ambient" reuses the exact same WebGL2 field + halftone dot shaders as a
   *  calm full-page audio-reactive background with optional strand/tuning overrides. */
  mode?: "hero" | "section" | "ambient";
  /** When false (work shell hidden via display:none), pause rendering and
   *  never write a 0×0 drawing buffer — that path is what flattened the
   *  pattern after navigating away from "/" and coming back. */
  active?: boolean;
  /** Ambient-only optional overrides (never affect hero/section defaults). */
  tuningOverride?: Partial<SilkTuning>;
  strandsOverride?: Float32Array;
  wrapperOpacity?: number;
  aspectReferenceHeight?: number;
  analyserRef?: RefObject<AnalyserNode | null>;
  audioPlaying?: boolean;
  audioReactivity?: number;
  externalPointerRef?: RefObject<PS3SilkAmbientPointer | null>;
}

export default function PS3Silk({
  intensity = SILK_DEFAULTS.intensity,
  mouseStrength = 0.11,
  yOffset = 49,
  waveColor = "#ffffff",
  style,
  mode = "hero",
  active = true,
  tuningOverride,
  strandsOverride,
  wrapperOpacity,
  aspectReferenceHeight,
  analyserRef,
  audioPlaying = false,
  audioReactivity = 0,
  externalPointerRef,
}: PS3SilkProps) {
  const isAmbient = mode === "ambient";
  const isSection = mode === "section" || isAmbient;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  const lifecycleRef = useRef<{ wake: () => void; pause: () => void; redraw: () => void } | null>(null);
  const [dialMode, setDialMode] = useState(false);
  const tuneRef = useRef<SilkTuning>(
    tuningOverride ? { ...SILK_DEFAULTS, ...tuningOverride } : SILK_DEFAULTS,
  );
  const strandsRef = useRef<Float32Array>(strandsOverride ?? STRAND_UNIFORM_DATA);
  const aspectRefHeightRef = useRef<number | undefined>(aspectReferenceHeight);
  const audioPlayingRef = useRef<boolean>(audioPlaying);
  const audioReactivityRef = useRef<number>(audioReactivity);
  const analyserPropRef = useRef<RefObject<AnalyserNode | null> | undefined>(analyserRef);
  const externalPointerPropRef = useRef<RefObject<PS3SilkAmbientPointer | null> | undefined>(externalPointerRef);
  const dprRef = useRef<number>(1);
  const smoothWaveColorRef = useRef<[number, number, number]>(hexToRgb(waveColor));

  useEffect(() => {
    if (isSection) return;
    setDialMode(new URLSearchParams(window.location.search).get("silk") === "dial");
  }, [isSection]);

  useEffect(() => { activeRef.current = active; }, [active]);

  const intensityRef  = useRef(intensity);
  const mouseStrRef   = useRef(mouseStrength);
  const yOffsetRef    = useRef(yOffset);
  const waveColorRef  = useRef<[number, number, number]>(hexToRgb(waveColor));
  const pitchRef      = useRef(tuningOverride?.pitch ?? SILK_DEFAULTS.pitch);
  const speedRef      = useRef(tuningOverride?.speed ?? SILK_DEFAULTS.speed);

  useEffect(() => { intensityRef.current = intensity; lifecycleRef.current?.redraw(); }, [intensity]);
  useEffect(() => { mouseStrRef.current = mouseStrength; }, [mouseStrength]);
  useEffect(() => { yOffsetRef.current = yOffset; lifecycleRef.current?.redraw(); }, [yOffset]);
  useEffect(() => {
    const rgb = hexToRgb(waveColor);
    waveColorRef.current = rgb;
    if (!isAmbient) {
      smoothWaveColorRef.current = rgb;
    }
    lifecycleRef.current?.redraw();
  }, [waveColor, isAmbient]);
  useEffect(() => {
    if (!isAmbient) return;
    const merged = tuningOverride ? { ...SILK_DEFAULTS, ...tuningOverride } : SILK_DEFAULTS;
    tuneRef.current = merged;
    if (tuningOverride?.pitch !== undefined) pitchRef.current = tuningOverride.pitch;
    if (tuningOverride?.speed !== undefined) speedRef.current = tuningOverride.speed;
    lifecycleRef.current?.redraw();
  }, [isAmbient, tuningOverride]);
  useEffect(() => {
    strandsRef.current = strandsOverride ?? STRAND_UNIFORM_DATA;
  }, [strandsOverride]);
  useEffect(() => { aspectRefHeightRef.current = aspectReferenceHeight; }, [aspectReferenceHeight]);
  useEffect(() => { audioPlayingRef.current = audioPlaying; lifecycleRef.current?.redraw(); }, [audioPlaying]);
  useEffect(() => { audioReactivityRef.current = audioReactivity; lifecycleRef.current?.redraw(); }, [audioReactivity]);
  useEffect(() => { analyserPropRef.current = analyserRef; }, [analyserRef]);
  useEffect(() => { externalPointerPropRef.current = externalPointerRef; }, [externalPointerRef]);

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

  // Playground values override the same refs the props / control panel feed.
  const applyTuning = useCallback((t: SilkTuning) => {
    tuneRef.current = t;
    intensityRef.current = t.intensity;
    pitchRef.current = t.pitch;
    speedRef.current = t.speed;
    lifecycleRef.current?.redraw();
  }, []);

  // ps3-update event (control panel + theme sync) — arm after the initial
  // hydration turn so a mount-time default broadcast can't clobber the
  // initial prop intensity. Section instances are driven by props only.
  useEffect(() => {
    if (isSection) return;
    let armed = false;
    const armTimer = window.setTimeout(() => { armed = true; }, 0);
    const handler = (e: Event) => {
      if (!armed) return;
      const d = (e as CustomEvent).detail;
      if (!d) return;
      if (d.intensity     !== undefined) intensityRef.current = d.intensity;
      if (d.mouseStrength !== undefined) mouseStrRef.current  = d.mouseStrength;
      if (d.yOffset       !== undefined) yOffsetRef.current   = d.yOffset;
      if (d.halftoneSize  !== undefined) pitchRef.current     = d.halftoneSize;
      if (d.speed         !== undefined) speedRef.current     = d.speed;
      if (d.waveColor     !== undefined) {
        waveColorRef.current = Array.isArray(d.waveColor)
          ? (d.waveColor as [number, number, number])
          : hexToRgb(d.waveColor);
      }
      lifecycleRef.current?.redraw();
    };
    window.addEventListener("ps3-update", handler);
    return () => {
      window.clearTimeout(armTimer);
      window.removeEventListener("ps3-update", handler);
    };
  }, [isSection]);

  // WebGL2 two-pass field + points pipeline
  useEffect(() => {
    const _canvas = canvasRef.current;
    const _wrapper = wrapperRef.current;
    if (!_canvas || !_wrapper) return;
    const canvas = _canvas as HTMLCanvasElement;
    const wrapper = _wrapper as HTMLDivElement;

    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    // Reactivity cursor: separate smoothing, plus presence so it eases out off-hero
    const react = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, p: 0, tp: 0, boost: 0, tboost: 0 };
    // Ambient audio-reactive smoothed bands (unused in hero/section)
    const audioEnv = { bass: 0, mid: 0, rms: 0, playE: 0 };
    let freqBuf: Uint8Array<ArrayBuffer> | null = null;
    let timeBuf: Uint8Array<ArrayBuffer> | null = null;

    let rafId = 0, lastT = 0;
    let currentOpacity = 0, targetOpacity = START_OPACITY;

    // StrictMode-safety: capture/restore module flag so dev double-mount
    // doesn't permanently consume the first-load intro fade.
    const hadMountedBefore = _hasMounted;
    const isFirstLoad = !isSection && !_hasMounted;
    if (isFirstLoad) _hasMounted = true;

    const reducedMotion = typeof window !== "undefined"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // First mount of the session starts transparent in the shader; later
    // mounts (and mid-page section instances) appear at resting opacity.
    if (!isFirstLoad) currentOpacity = START_OPACITY;

    let inView = true;
    let docHidden = typeof document !== "undefined" ? document.hidden : false;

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

    // Reusable grid metrics (no per-frame allocation)
    const grid = {
      w: 0, h: 0, pitch: 0,
      cellSize: 3.5, cols: 0, rows: 0,
      fieldCols: 0, fieldRows: 0,
      originX: 0, originY: 0,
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
    if (!isSection) window.addEventListener("intro-replay", onReplay);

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
        "uThickness", "uGroupGain", "uDrift", "uClampField",
      ] as const;
      const POINT_UNIFORMS = [
        "uFieldTex", "uResolution", "uOrigin", "uFieldPx", "uCellSize", "uCols",
        "uWaveColor", "uOpacity", "uDotSize", "uGamma", "uBrightness",
        "uRMin", "uRMax", "uToneContrast", "uHalfCell", "uSoftness",
        "uReactPx", "uPull", "uReactRadius",
      ] as const;
      type Locations<K extends string> = Record<K, WebGLUniformLocation | null>;
      let fieldUniforms: Locations<(typeof FIELD_UNIFORMS)[number]> | null = null;
      let pointUniforms: Locations<(typeof POINT_UNIFORMS)[number]> | null = null;

      function locate<K extends string>(prog: WebGLProgram, names: readonly K[]): Locations<K> {
        return Object.fromEntries(names.map(n => [n, gl.getUniformLocation(prog, n)])) as Locations<K>;
      }

      // Compile + link are issued without querying status, so with
      // KHR_parallel_shader_compile the driver compiles off the main thread
      // and the first status query (which blocks until done, 50-200ms on
      // some Windows/ANGLE drivers) only runs once COMPLETION_STATUS is true.
      const parallelCompile = gl.getExtension("KHR_parallel_shader_compile") as
        | { COMPLETION_STATUS_KHR: number }
        | null;
      type PendingProgram = { prog: WebGLProgram; shaders: WebGLShader[] };
      let pending: PendingProgram[] | null = null;
      let pipelineFailed = false;

      function startProgram(vsSrc: string, fsSrc: string): PendingProgram | null {
        const prog = gl.createProgram();
        if (!prog) return null;
        const shaders: WebGLShader[] = [];
        for (const [src, type] of [[vsSrc, gl.VERTEX_SHADER], [fsSrc, gl.FRAGMENT_SHADER]] as const) {
          const sh = gl.createShader(type);
          if (!sh) return null;
          gl.shaderSource(sh, src);
          gl.compileShader(sh);
          gl.attachShader(prog, sh);
          shaders.push(sh);
        }
        gl.linkProgram(prog);
        return { prog, shaders };
      }

      function finishProgram({ prog, shaders }: PendingProgram): WebGLProgram | null {
        const ok = gl.getProgramParameter(prog, gl.LINK_STATUS);
        if (!ok) {
          for (const sh of shaders) {
            if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
          }
          console.error(gl.getProgramInfoLog(prog));
        }
        for (const sh of shaders) {
          gl.detachShader(prog, sh);
          gl.deleteShader(sh);
        }
        if (!ok) {
          gl.deleteProgram(prog);
          return null;
        }
        return prog;
      }

      // Square lattice centred on the hero (LATTICE_PAD_CELLS of overscan per
      // side, capped at MAX_POINTS), trimmed to the points that land on the
      // field. Recomputed only when the size or pitch changes.
      function computeGrid(w: number, h: number) {
        const pitch = pitchRef.current * dprRef.current;
        if (grid.w === w && grid.h === h && grid.pitch === pitch) return;
        let cellSize = Math.max(1.0, pitch);
        const dims = (cs: number) => {
          const pad = cs * LATTICE_PAD_CELLS * 2;
          return { cols: Math.max(1, Math.ceil((w + pad) / cs)), rows: Math.max(1, Math.ceil((h + pad) / cs)) };
        };
        let { cols, rows } = dims(cellSize);
        if (cols * rows > MAX_POINTS) {
          cellSize *= Math.sqrt((cols * rows) / MAX_POINTS);
          ({ cols, rows } = dims(cellSize));
          while (cols * rows > MAX_POINTS) {
            cellSize *= 1.01;
            ({ cols, rows } = dims(cellSize));
          }
        }
        const fc = Math.max(1, Math.ceil(w / cellSize));
        const fr = Math.max(1, Math.ceil(h / cellSize));
        // Keep only lattice points whose field lookup is within FIELD_EDGE of the field.
        const trim = (n: number, span: number, fieldPx: number) => {
          const o = 0.5 * span - 0.5 * n * cellSize;
          const k0 = Math.max(0, Math.ceil((-FIELD_EDGE * fieldPx - o) / cellSize - 0.5));
          const k1 = Math.min(n - 1, Math.floor(((1 + FIELD_EDGE) * fieldPx - o) / cellSize - 0.5));
          return { origin: o + k0 * cellSize, count: Math.max(0, k1 - k0 + 1) };
        };
        const tx = trim(cols, w, fc * cellSize);
        const ty = trim(rows, h, fr * cellSize);
        grid.w = w;
        grid.h = h;
        grid.pitch = pitch;
        grid.cellSize = cellSize;
        grid.cols = tx.count;
        grid.rows = ty.count;
        grid.originX = tx.origin;
        grid.originY = ty.origin;
        grid.fieldCols = fc;
        grid.fieldRows = fr;
      }

      function ensureFieldTarget(cols: number, rows: number): boolean {
        if (!fieldFbo || !fieldTex || gl.isContextLost()) return false;
        if (cols === fieldCols && rows === fieldRows) return true;

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, fieldTex);
        if (useFloatField) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, cols, rows, 0, gl.RGBA, gl.HALF_FLOAT, null);
        } else {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, fieldFbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fieldTex, 0);

        let status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
        if (status !== gl.FRAMEBUFFER_COMPLETE && useFloatField) {
          // Fallback to RGBA8 if RGBA16F attachment is unsupported
          useFloatField = false;
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fieldTex, 0);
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

      /** True once both programs are linked and their uniforms bound.
       *  Polled from the frame loop; never blocks while compiling. */
      function pipelineReady(): boolean {
        if (fieldProg && pointProg) return true;
        if (!pending || pipelineFailed || gl.isContextLost()) return false;
        if (parallelCompile && !pending.every(p => gl.getProgramParameter(p.prog, parallelCompile.COMPLETION_STATUS_KHR))) {
          return false;
        }
        const [fpp, ppp] = pending;
        pending = null;
        const fp = finishProgram(fpp);
        const pp = finishProgram(ppp);
        if (!fp || !pp) {
          if (fp) gl.deleteProgram(fp);
          if (pp) gl.deleteProgram(pp);
          pipelineFailed = true;
          return false;
        }
        fieldProg = fp;
        pointProg = pp;
        fieldUniforms = locate(fp, FIELD_UNIFORMS);
        pointUniforms = locate(pp, POINT_UNIFORMS);
        gl.useProgram(fp);
        gl.uniform4fv(fieldUniforms.uStrands, strandsRef.current);
        gl.useProgram(pp);
        gl.uniform1i(pointUniforms.uFieldTex, 0);
        return true;
      }

      function initPipeline(): boolean {
        if (gl.isContextLost()) return false;

        const fpp = startProgram(FIELD_VS, FIELD_FS);
        const ppp = startProgram(POINT_VS, POINT_FS);
        if (!fpp || !ppp) return false;
        pending = [fpp, ppp];
        pipelineFailed = false;

        // Empty VAO for bufferless fullscreen triangle and gl_VertexID point draws
        glVao = gl.createVertexArray();
        gl.bindVertexArray(glVao);

        // Float/half-float render target if available; RGBA8 otherwise
        const extFloat = gl.getExtension("EXT_color_buffer_float");
        const extHalfFloat = extFloat ? null : gl.getExtension("EXT_color_buffer_half_float");
        useFloatField = Boolean(extFloat || extHalfFloat);

        fieldFbo = gl.createFramebuffer();
        fieldTex = gl.createTexture();
        fieldCols = 0;
        fieldRows = 0;
        grid.w = 0; // force a grid recompute

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, fieldTex);
        // LINEAR: the centred lattice samples the field between cell centres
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
        const { cellSize, cols, rows, fieldCols: fc, fieldRows: fr } = grid;
        if (!ensureFieldTarget(fc, fr)) return;

        const t = tuneRef.current;
        const dpr = dprRef.current;
        const wc = t.colorSource === "Custom"
          ? hexToRgb(t.customColor)
          : (isAmbient ? smoothWaveColorRef.current : waveColorRef.current);
        const motion = !reducedMotion;
        const audioScale = isAmbient && motion ? audioReactivityRef.current * audioEnv.playE : 0;
        const bassSw = audioEnv.bass * audioScale;
        const rmsSw = audioEnv.rms * audioScale;
        const warp = motion ? mouseStrRef.current * t.liveWarp : 0;
        const reactAmt = motion && t.reactivity !== "Off"
          ? t.strength * react.p * (1 + react.boost)
          : 0;
        const driftPx = reactAmt * PARALLAX_MAX_PX * dpr;

        gl.bindVertexArray(glVao);

        // --- Pass 1: field (fieldCols x fieldRows target, blending off) ---
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fieldFbo);
        gl.viewport(0, 0, fc, fr);
        gl.disable(gl.BLEND);

        const f = fieldUniforms;
        gl.useProgram(fieldProg);
        gl.uniform1f(f.uTime, motion ? ms * 0.001 : 0);
        gl.uniform2f(f.uResolution, w, h);
        gl.uniform2f(f.uMouse, mouse.x, mouse.y);
        gl.uniform1f(f.uIntensity, intensityRef.current * (1 + rmsSw * 0.42 + bassSw * 0.28));
        gl.uniform1f(f.uWarp, warp);
        gl.uniform1f(
          f.uAspect,
          isAmbient && aspectRefHeightRef.current
            ? w / (aspectRefHeightRef.current * dpr)
            : w / h,
        );
        gl.uniform1f(f.uYOffsetPx, yOffsetRef.current * dpr);
        gl.uniform1f(f.uCellSize, cellSize);
        gl.uniform3f(f.uWaveColor, wc[0], wc[1], wc[2]);
        gl.uniform1f(f.uSpeed, speedRef.current);
        gl.uniform1f(f.uAmplitude, t.amplitude * (1 + bassSw * 0.55 + audioEnv.mid * audioScale * 0.2));
        gl.uniform1f(f.uFrequency, t.frequency);
        gl.uniform1f(f.uThickness, t.thickness * (1 + bassSw * 0.22));
        gl.uniform2f(f.uGroupGain, Math.min(1, 2 - 2 * t.layerMix), Math.min(1, 2 * t.layerMix));
        gl.uniform2f(f.uDrift, (react.x - 0.5) * 2 * driftPx / w, (react.y - 0.5) * 2 * driftPx * PARALLAX_Y_SCALE / h);
        gl.uniform1i(f.uClampField, useFloatField ? 0 : 1);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        // --- Pass 2: points (screen target, gl.MAX premultiplied blending) ---
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, w, h);
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.MAX);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.clear(gl.COLOR_BUFFER_BIT);

        const p = pointUniforms;
        const softness = Math.max(0.05, t.softness) * dpr;
        const liveDotSize = t.dotSize * (1 + bassSw * 0.34 + rmsSw * 0.18);
        // Cell clip widened for oversized or soft dots
        const spread = Math.max(1.0, liveDotSize) + Math.max(0.0, softness - 0.8 * dpr) / cellSize * 2.0;
        gl.useProgram(pointProg);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, fieldTex);
        gl.uniform2f(p.uResolution, w, h);
        gl.uniform2f(p.uOrigin, grid.originX, grid.originY);
        gl.uniform2f(p.uFieldPx, fc * cellSize, fr * cellSize);
        gl.uniform1f(p.uCellSize, cellSize);
        gl.uniform1i(p.uCols, cols);
        gl.uniform3f(p.uWaveColor, wc[0], wc[1], wc[2]);
        gl.uniform1f(p.uOpacity, clamp(currentOpacity / START_OPACITY, 0, 1));
        gl.uniform1f(p.uDotSize, liveDotSize);
        gl.uniform1f(p.uSoftness, softness);
        gl.uniform1f(p.uGamma, t.gamma);
        gl.uniform1f(p.uBrightness, t.brightness);
        gl.uniform1f(p.uRMin, t.rMin);
        gl.uniform1f(p.uRMax, t.rMax);
        gl.uniform1f(p.uToneContrast, t.toneContrast);
        gl.uniform1f(p.uHalfCell, cellSize * 0.5 * spread);
        gl.uniform2f(p.uReactPx, react.x * w, react.y * h);
        gl.uniform1f(p.uPull, reactAmt * POINT_PULL_PX * dpr);
        gl.uniform1f(p.uReactRadius, Math.max(1, t.radius) * dpr);
        gl.drawArrays(gl.POINTS, 0, cols * rows);
      }

      function resize() {
        const rect = wrapperRef.current?.getBoundingClientRect();
        wrapperRect = rect ?? null;
        if (!rect || !canvas) return;
        // Drawing buffer stays at CSS pixel size (no DPR upscale) to match the
        // halftone pixel scale and keep point counts tight.
        // Never write a drawing buffer smaller than 2x2 (display:none 0x0 guard).
        const wCss = Math.max(0, Math.floor(rect.width));
        const hCss = Math.max(0, Math.floor(rect.height));
        if (wCss < 2 || hCss < 2) return;
        const dpr = isAmbient
          ? Math.min(window.devicePixelRatio || 1, 2, 4096 / Math.max(wCss, hCss, 1))
          : 1;
        dprRef.current = dpr;
        const w = Math.max(2, Math.floor(wCss * dpr));
        const h = Math.max(2, Math.floor(hCss * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
          computeGrid(w, h);
          ensureFieldTarget(grid.fieldCols, grid.fieldRows);
          gl.viewport(0, 0, w, h);
          // Synchronous redraw closes the 1-frame clear flicker, without
          // forcing an invisible pre-fade draw at mount.
          if (!introActive || lastFadeMs !== null) draw(performance.now());
          return;
        }
        computeGrid(w, h);
        ensureFieldTarget(grid.fieldCols, grid.fieldRows);
        gl.viewport(0, 0, w, h);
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
        if (isSection) {
          targetOpacity = START_OPACITY;
          return;
        }
        const scrollY   = window.scrollY || 0;
        const fadeStart = window.innerHeight * 0.04;
        const fadeEnd   = window.innerHeight * 0.12;
        targetOpacity = START_OPACITY + (END_OPACITY - START_OPACITY) *
          ease3(clamp((scrollY - fadeStart) / (fadeEnd - fadeStart), 0, 1));
      }

      function isScrolledPastHero() {
        if (isSection) return !inView || docHidden;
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

        // Shaders still compiling (off-thread): keep polling, don't start the intro clock.
        if (!pipelineReady()) {
          if (pipelineFailed) stopLoop();
          return;
        }

        // 30fps at rest, 60fps while the cursor shapes the silk (or vivid audio plays), never above 60.
        const extPtr = isAmbient ? externalPointerPropRef.current?.current : null;
        if (extPtr && extPtr.active && wrapperRect && wrapperRect.width >= 2 && wrapperRect.height >= 2) {
          const enx = clamp((extPtr.clientX - wrapperRect.left) / wrapperRect.width, 0, 1);
          const eny = clamp(1.0 - (extPtr.clientY - wrapperRect.top) / wrapperRect.height, 0, 1);
          if (react.p < 0.01) { react.x = enx; react.y = eny; }
          react.tx = enx;
          react.ty = eny;
          react.tp = 1;
          react.tboost = clamp(extPtr.boost, 0, 1.5);
        } else {
          react.tboost = 0;
        }
        const reacting = react.tp > 0 || react.p > 0.01 || (isAmbient && audioPlayingRef.current && audioReactivityRef.current >= 0.6);
        const minGap = (reacting ? ACTIVE_FRAME_MS : IDLE_FRAME_MS) - FRAME_TOLERANCE_MS;
        if (lastT !== 0 && ms - lastT < minGap) return;
        // Damping is normalized to a 30fps tick
        const dtSteps = lastT === 0 ? 0.5 : clamp((ms - lastT) / BASE_TICK_MS, 0, 3);
        lastT = ms;

        const mouseLerp = 1 - Math.pow(1 - 0.042, dtSteps);
        mouse.x += (mouse.tx - mouse.x) * mouseLerp;
        mouse.y += (mouse.ty - mouse.y) * mouseLerp;

        const follow = 1 - Math.pow(1 - tuneRef.current.smoothing, dtSteps);
        react.x += (react.tx - react.x) * follow;
        react.y += (react.ty - react.y) * follow;
        react.p += (react.tp - react.p) * follow;
        react.boost += (react.tboost - react.boost) * follow;

        if (isAmbient) {
          // Smoothly lerp ambient wave color (320ms feel)
          const cLerp = 1 - Math.pow(1 - 0.14, dtSteps);
          const sc = smoothWaveColorRef.current;
          const tc = waveColorRef.current;
          sc[0] += (tc[0] - sc[0]) * cLerp;
          sc[1] += (tc[1] - sc[1]) * cLerp;
          sc[2] += (tc[2] - sc[2]) * cLerp;

          // Sample shared Web Audio AnalyserNode without creating a second MediaElementSource
          let rawBass = 0;
          let rawMid = 0;
          let rawRms = 0;
          const playing = audioPlayingRef.current;
          if (playing && !reducedMotion) {
            const analyser = analyserPropRef.current?.current ?? null;
            if (analyser) {
              if (!freqBuf || freqBuf.length !== analyser.frequencyBinCount) {
                freqBuf = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
              }
              if (!timeBuf || timeBuf.length !== analyser.fftSize) {
                timeBuf = new Uint8Array(new ArrayBuffer(analyser.fftSize));
              }
              analyser.getByteFrequencyData(freqBuf);
              analyser.getByteTimeDomainData(timeBuf);
              const bEnd = Math.min(12, freqBuf.length);
              let bSum = 0;
              for (let i = 1; i < bEnd; i++) bSum += freqBuf[i];
              rawBass = bEnd > 1 ? bSum / ((bEnd - 1) * 255) : 0;

              const mEnd = Math.min(44, freqBuf.length);
              let mSum = 0;
              for (let i = bEnd; i < mEnd; i++) mSum += freqBuf[i];
              rawMid = mEnd > bEnd ? mSum / ((mEnd - bEnd) * 255) : 0;

              let sq = 0;
              for (let i = 0; i < timeBuf.length; i++) {
                const v = (timeBuf[i] - 128) / 128;
                sq += v * v;
              }
              rawRms = Math.sqrt(sq / timeBuf.length);
            }
            // Gentle sub-floor only if audio device hasn't started pushing non-zero PCM yet
            const sec = ms * 0.001;
            const organicFloor = 0.22 + 0.12 * Math.sin(sec * 2.5) + 0.06 * Math.cos(sec * 4.1);
            rawBass = Math.max(rawBass, organicFloor);
            rawMid = Math.max(rawMid, 0.16 + 0.08 * Math.sin(sec * 3.3 + 1.2));
            rawRms = Math.max(rawRms, 0.14 + 0.06 * Math.sin(sec * 2.9));
          }
          const aLerp = 1 - Math.pow(1 - 0.18, dtSteps);
          audioEnv.bass += (rawBass - audioEnv.bass) * aLerp;
          audioEnv.mid += (rawMid - audioEnv.mid) * aLerp;
          audioEnv.rms += (rawRms - audioEnv.rms) * aLerp;
          audioEnv.playE += ((playing ? 1 : 0) - audioEnv.playE) * (1 - Math.pow(1 - 0.1, dtSteps));
        }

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
          else if (!isScrolledPastHero()) startLoop();
        }
      });
      ro.observe(wrapper);

      let io: IntersectionObserver | null = null;
      const onVisibilityChange = () => {
        docHidden = document.hidden;
        if (docHidden) {
          stopLoop();
        } else if (activeRef.current && !isScrolledPastHero() && canvas.width >= 2 && canvas.height >= 2) {
          if (reducedMotion) redraw();
          else startLoop();
        }
      };
      if (isSection) {
        if (typeof IntersectionObserver !== "undefined") {
          io = new IntersectionObserver(
            ([entry]) => {
              inView = Boolean(entry?.isIntersecting);
              if (inView) {
                wrapperRect = wrapper.getBoundingClientRect();
                if (activeRef.current && !docHidden && canvas.width >= 2 && canvas.height >= 2) {
                  if (reducedMotion) redraw();
                  else startLoop();
                }
              } else {
                react.tp = 0;
                stopLoop();
              }
            },
            { rootMargin: "80px 0px" },
          );
          io.observe(wrapper);
        }
        document.addEventListener("visibilitychange", onVisibilityChange);
      }

      const onContextLost = (e: Event) => {
        e.preventDefault();
        stopLoop();
        fieldProg = null;
        pointProg = null;
        pending = null;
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
        io?.disconnect();
        if (isSection) document.removeEventListener("visibilitychange", onVisibilityChange);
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
        if (!pipelineReady()) {
          if (!pipelineFailed) requestAnimationFrame(() => { if (activeRef.current) drawStatic(); });
          return;
        }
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
        if (reducedMotion) {
          drawStatic();
        } else if (isSection && !running && canvas.width >= 2 && canvas.height >= 2 && pipelineReady()) {
          draw(performance.now());
        }
      };

      lifecycleRef.current = { wake, pause, redraw };

      if (activeRef.current) wake();
    }, 0);

    return () => {
      if (!isSection) {
        _hasMounted = hadMountedBefore;
        window.removeEventListener("intro-replay", onReplay);
      }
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
          opacity: isAmbient && wrapperOpacity !== undefined ? wrapperOpacity : START_OPACITY,
          transition: isAmbient ? "opacity 360ms cubic-bezier(0.22, 1, 0.36, 1)" : undefined,
        }}
      >
        <canvas id={isSection ? undefined : "ps3-silk-canvas"} ref={canvasRef} style={{ display: "block", width: "100%", height: "100%", background: "transparent" }} />
      </div>
      {!isSection && dialMode && active && <SilkDialPlayground onChange={applyTuning} />}
    </>
  );
}
