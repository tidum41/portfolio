"use client";

import { useEffect, useRef, useState, startTransition } from "react";
import { useDialKit } from "dialkit";
import { introTimings } from "@/lib/introTimings";

// Module-level flag: persists during client-side nav, resets on page reload
let _hasMounted = false;

const MAX_POINTS = 90000;
const TRAIL_LEN = 24;
const BASE_TICK_MS = 1000 / 30; // Reference tick for frame-rate-independent damping/decay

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

// Pass 1 (Field pass): evaluates 8-strand wave, intro peel, ripple, and 24-slot trail
// once per grid cell into texel (col, row).
// Channels: R = waveLight, G = mode 1 ripple term, B = mode 1 trailBoost, A = 1.0
const FIELD_FS = `#version 300 es
precision highp float;
precision highp int;

// Moment-style uniform-driven strand table: 8 strands packed as 16 vec4s
uniform vec4  uStrands[16];
uniform float uTime;
uniform vec2  uResolution;
uniform vec2  uMouse;
uniform float uIntensity;
uniform float uMouseStrength;
uniform float uAspect;
uniform float uYOffsetPx;
uniform int   uMode;
uniform float uCellSize;
uniform vec3  uWaveColor;
uniform float uSpeed;

// Moment-style 24-entry pointer trail ring buffer: (uv.x, uv.y, decayingStrength)
uniform vec3  uTouchTrail[24];

// Moment-style center-outward intro peel (0 -> 1 over introTimings.patternDuration)
uniform float uIntroPhase;

// Future-state crossfade hook (default uBlend = 0)
uniform float uBlend;
uniform float uCenterY2;
uniform float uAmpScale2;

// 1 when using RGBA8 fallback, 0 when using RGBA16F
uniform int   uClampField;

out vec4 fragColor;

vec3 wave(vec2 uv, float uvx, float spd, float freq, float amp,
  float phase, float cy, vec3 col, float width, float sharp, bool flip) {
  float md = length(uv - uMouse);
  float mnudge = smoothstep(0.45, 0.0, md) * uMouseStrength;
  float angle = uTime * uSpeed * spd * freq * -1.0 + (phase + uvx + mnudge) * 2.0;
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
  ivec2 gridCoord = ivec2(gl_FragCoord.xy);
  vec2 cellCenter = (vec2(gridCoord) + 0.5) * uCellSize;
  vec2 cellUV = cellCenter / uResolution;

  // Moment-style peel intro: assembles radially from hero center outward
  float distFromCenterNorm = clamp(length(cellUV - 0.5) / 0.70710678, 0.0, 1.0);
  float peel = uIntroPhase >= 0.999
    ? 1.0
    : smoothstep(0.0, 1.0, uIntroPhase * 1.3 - distFromCenterNorm * 0.3);

  vec2 uv = cellUV;
  uv.y += uYOffsetPx / uResolution.y;
  float aspectScale = uAspect / 2.414;
  float uvx = uv.x * aspectScale;

  float cyShift = (uCenterY2 - 0.60) * uBlend;
  float ampScale = mix(1.0, uAmpScale2, uBlend) * peel;

  // Evaluate all 8 strands once per grid texel
  vec3 c = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    vec4 a = uStrands[i * 2];
    vec4 b = uStrands[i * 2 + 1];
    c += wave(
      uv, uvx,
      a.x, a.y, a.z * ampScale, 0.0, a.w + cyShift,
      uWaveColor * b.x, b.y, b.z, b.w > 0.5
    );
  }
  c = clamp(c, 0.0, 1.0);

  float waveLuma  = max(max(c.r, c.g), c.b);
  float waveLight = waveLuma * uIntensity * 4.5 * peel;

  float ripple = 0.0;
  float trailBoost = 0.0;

  if (uMode == 1 && smoothstep(0.02, 0.08, waveLight) > 0.001) {
    float mouseDist = length(cellUV - uMouse);
    ripple = exp(-pow((mouseDist - 0.10) / 0.055, 2.0)) * uMouseStrength * 2.8;

    // Moment-style pointer trail: gaussian wake modulates dot size & brightness
    // while keeping points locked to the regular halftone grid
    float trailInfluence = 0.0;
    if (uMouseStrength > 0.0) {
      for (int i = 0; i < 24; i++) {
        float ts = uTouchTrail[i].z;
        if (ts > 0.001) {
          vec2 td = cellUV - uTouchTrail[i].xy;
          trailInfluence += exp(-dot(td, td) / (0.055 * 0.055)) * ts;
        }
      }
    }
    float clampedTrail = min(trailInfluence, 1.5);
    ripple += clampedTrail * uMouseStrength * 1.4;
    trailBoost = clampedTrail * uMouseStrength * 0.6;
  }

  float outWaveLight = uClampField != 0 ? clamp(waveLight, 0.0, 1.0) : waveLight;
  fragColor = vec4(outWaveLight, ripple, trailBoost, 1.0);
}`;

// Pass 2 (Point pass): bufferless gl_VertexID grid + single texelFetch lookup
const POINT_VS = `#version 300 es
precision highp float;
precision highp int;

uniform sampler2D uFieldTex;
uniform vec2  uResolution;
uniform int   uMode;
uniform float uCellSize;
uniform int   uCols;
uniform vec3  uWaveColor;

out vec3  vColor;
out float vAlpha;

void main() {
  // Moment-style bufferless points grid derived from gl_VertexID (one point per cell)
  int col = gl_VertexID % uCols;
  int row = gl_VertexID / uCols;
  vec2 cellCenter = (vec2(float(col), float(row)) + 0.5) * uCellSize;
  vec2 cellUV = cellCenter / uResolution;

  vec4 field = texelFetch(uFieldTex, ivec2(col, row), 0);
  float waveLight  = field.r;
  float ripple     = field.g;
  float trailBoost = field.b;

  if (uMode == 1) {
    float vis = smoothstep(0.02, 0.08, waveLight);
    if (vis <= 0.001) {
      gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
      gl_PointSize = 0.0;
      vColor = vec3(0.0);
      vAlpha = 0.0;
      return;
    }

    float radius = uCellSize * 0.5 * clamp(waveLight - 0.05 + ripple * 0.38, 0.0, 1.2);
    // Conflict note: at default intensity (0.1) and halftoneSize (3px), dot radius
    // is 0.05-0.60px. Using gl_PointSize = radius * 2 directly causes subpixel dots
    // to clip out on even cell sizes and lose the original smoothstep(r+0.8, r-0.8, d)
    // feather under the fragment shader's smoothstep(0.5, 0.35, d). Pairing a
    // 1.5px-floored point size (placing the 50% edge at d=0.425 for larger dots)
    // with subpixel center coverage preserves the exact original Mode 1 appearance.
    float subpixelCov = smoothstep(-0.8, 0.8, radius);
    gl_PointSize = max(radius * 2.353, 1.5 + radius * 1.1);
    gl_Position = vec4(cellUV * 2.0 - 1.0, 0.0, 1.0);

    vColor = clamp(uWaveColor * 0.55 * (1.0 + trailBoost), 0.0, 1.0);
    vAlpha = vis * subpixelCov;
    return;
  }

  float alpha = clamp(waveLight * 1.1, 0.0, 1.0);
  if (alpha <= 0.001) {
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
    gl_PointSize = 0.0;
    vColor = vec3(0.0);
    vAlpha = 0.0;
    return;
  }

  // Conflict note: with fragment smoothstep(0.5, 0.35, d), a 1.5x cell-spacing point
  // size leaves pinholes at 4-cell diagonal centers (d = 0.471) and standard alpha
  // blending double-brightens overlap seams. Sizing Mode 0 points to 2.05x cell
  // spacing with gl.MAX blending yields a seamless continuous silk band matching
  // the original Mode 0 output.
  gl_PointSize = uCellSize * 2.05;
  gl_Position = vec4(cellUV * 2.0 - 1.0, 0.0, 1.0);
  vColor = clamp(uWaveColor * 0.78, 0.0, 1.0);
  vAlpha = alpha;
}`;

const POINT_FS = `#version 300 es
precision highp float;

in vec3  vColor;
in float vAlpha;
out vec4 fragColor;

void main() {
  // Moment-style minimal fragment shader: stamp a soft round dot only
  float d = length(gl_PointCoord - 0.5);
  float alpha = smoothstep(0.5, 0.35, d) * vAlpha;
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
  intensity = 0.1,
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

  // ps3-update event
  useEffect(() => {
    const handler = (e: Event) => {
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
      if (d.mode !== undefined) {
        modeRef.current = d.mode;
        startTransition(() => setMode(d.mode));
      }
      lifecycleRef.current?.redraw();
    };
    window.addEventListener("ps3-update", handler);
    return () => window.removeEventListener("ps3-update", handler);
  }, []);

  // click-to-cycle mode — ignore rabbit-holes trigger/hover (and any click
  // already swallowed by RabbitHoleVideo's mobile dismiss handler) so opening
  // or closing the video popup never flips the wave pattern.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!wrapperRef.current) return;
      const el = e.target as Element | null;
      if (el?.closest?.("a, button, [role='button'], #rh-trigger, #rh-hover-zone, #rh-rabbit-wrapper")) return;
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
    // Moment-style 24-entry pointer trail ring buffer in UV space: [x, y, strength]
    const trailData = new Float32Array(TRAIL_LEN * 3);
    let trailHead = 0;
    let lastTrailX = 0.5;
    let lastTrailY = 0.5;

    let rafId = 0, lastT = 0;
    const START_OPACITY = 0.5;
    let currentOpacity = 0, targetOpacity = START_OPACITY;

    // StrictMode-safety: capture/restore module flag so dev double-mount
    // doesn't permanently consume the first-load intro fade and peel.
    const hadMountedBefore = _hasMounted;
    const isFirstLoad = !_hasMounted;
    if (isFirstLoad) _hasMounted = true;

    const reducedMotion = typeof window !== "undefined"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (isFirstLoad && !reducedMotion) {
      wrapper.style.opacity = "0";
    } else {
      currentOpacity = START_OPACITY;
      targetOpacity  = START_OPACITY;
      wrapper.style.opacity = String(START_OPACITY);
    }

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
    const grid = { cellSize: 3.0, cols: 0, rows: 0 };

    let introDuration = isFirstLoad && !reducedMotion ? (introTimings.patternDuration * 1000) : 0;
    let introPhaseStart = performance.now();
    let introPhaseEnd = introPhaseStart + introDuration;

    function onReplay() {
      if (reducedMotion) return;
      const dur = introTimings.patternDuration * 1000;
      introDuration = dur;
      currentOpacity = 0;
      wrapper.style.opacity = "0";
      introPhaseStart = performance.now();
      introPhaseEnd   = introPhaseStart + dur;
    }
    window.addEventListener("intro-replay", onReplay);

    // Defer shader compilation on first load only, so it doesn't compete with
    // the page-transition animation.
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
      let lastWrittenOpacity = -1;

      interface FieldUniforms {
        uStrands: WebGLUniformLocation | null;
        uTime: WebGLUniformLocation | null;
        uResolution: WebGLUniformLocation | null;
        uMouse: WebGLUniformLocation | null;
        uIntensity: WebGLUniformLocation | null;
        uMouseStrength: WebGLUniformLocation | null;
        uAspect: WebGLUniformLocation | null;
        uYOffsetPx: WebGLUniformLocation | null;
        uMode: WebGLUniformLocation | null;
        uCellSize: WebGLUniformLocation | null;
        uWaveColor: WebGLUniformLocation | null;
        uSpeed: WebGLUniformLocation | null;
        uTouchTrail: WebGLUniformLocation | null;
        uIntroPhase: WebGLUniformLocation | null;
        uBlend: WebGLUniformLocation | null;
        uCenterY2: WebGLUniformLocation | null;
        uAmpScale2: WebGLUniformLocation | null;
        uClampField: WebGLUniformLocation | null;
      }

      interface PointUniforms {
        uFieldTex: WebGLUniformLocation | null;
        uResolution: WebGLUniformLocation | null;
        uMode: WebGLUniformLocation | null;
        uCellSize: WebGLUniformLocation | null;
        uCols: WebGLUniformLocation | null;
        uWaveColor: WebGLUniformLocation | null;
      }

      let fieldUniforms: FieldUniforms | null = null;
      let pointUniforms: PointUniforms | null = null;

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

      function computeGrid(w: number, h: number) {
        // Cap total points at 90,000 by scaling up the effective cell size if
        // the viewport / halftoneSize grid would exceed the budget.
        let cellSize = Math.max(1.0, halftSizeRef.current);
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

        fieldUniforms = {
          uStrands:       gl.getUniformLocation(fp, "uStrands"),
          uTime:          gl.getUniformLocation(fp, "uTime"),
          uResolution:    gl.getUniformLocation(fp, "uResolution"),
          uMouse:         gl.getUniformLocation(fp, "uMouse"),
          uIntensity:     gl.getUniformLocation(fp, "uIntensity"),
          uMouseStrength: gl.getUniformLocation(fp, "uMouseStrength"),
          uAspect:        gl.getUniformLocation(fp, "uAspect"),
          uYOffsetPx:     gl.getUniformLocation(fp, "uYOffsetPx"),
          uMode:          gl.getUniformLocation(fp, "uMode"),
          uCellSize:      gl.getUniformLocation(fp, "uCellSize"),
          uWaveColor:     gl.getUniformLocation(fp, "uWaveColor"),
          uSpeed:         gl.getUniformLocation(fp, "uSpeed"),
          uTouchTrail:    gl.getUniformLocation(fp, "uTouchTrail"),
          uIntroPhase:    gl.getUniformLocation(fp, "uIntroPhase"),
          uBlend:         gl.getUniformLocation(fp, "uBlend"),
          uCenterY2:      gl.getUniformLocation(fp, "uCenterY2"),
          uAmpScale2:     gl.getUniformLocation(fp, "uAmpScale2"),
          uClampField:    gl.getUniformLocation(fp, "uClampField"),
        };

        pointUniforms = {
          uFieldTex:   gl.getUniformLocation(pp, "uFieldTex"),
          uResolution: gl.getUniformLocation(pp, "uResolution"),
          uMode:       gl.getUniformLocation(pp, "uMode"),
          uCellSize:   gl.getUniformLocation(pp, "uCellSize"),
          uCols:       gl.getUniformLocation(pp, "uCols"),
          uWaveColor:  gl.getUniformLocation(pp, "uWaveColor"),
        };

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
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.bindTexture(gl.TEXTURE_2D, null);

        gl.clearColor(0, 0, 0, 0);
        return true;
      }

      function writeWrapperOpacity(val: number) {
        if (!wrapper) return;
        const clamped = Math.max(0, Math.min(1, val));
        if (Math.abs(clamped - lastWrittenOpacity) < 0.0005) return;
        lastWrittenOpacity = clamped;
        wrapper.style.opacity = String(clamped);
      }

      function draw(ms: number) {
        if (!fieldProg || !pointProg || !fieldUniforms || !pointUniforms || gl.isContextLost()) return;
        if (canvas.width < 2 || canvas.height < 2) return;

        const w = canvas.width;
        const h = canvas.height;

        computeGrid(w, h);
        const { cellSize, cols, rows } = grid;
        const pointCount = cols * rows;

        // Allocate/resize field texture only when grid dimensions actually change
        if (!ensureFieldTarget(cols, rows)) return;

        // Moment-style peel progress (starts at 1 on non-first mounts or reduced motion)
        let introPhase = 1.0;
        if (!reducedMotion && introDuration > 0 && ms < introPhaseEnd) {
          introPhase = clamp((ms - introPhaseStart) / introDuration, 0, 1);
        }

        const wc = waveColorRef.current;
        const curMode = modeRef.current;
        const curTime = reducedMotion ? 0 : ms * 0.001;
        const curMouseStrength = reducedMotion ? 0 : mouseStrRef.current;

        gl.bindVertexArray(glVao);

        // --- Pass 1: Field pass (cols x rows render target, blending off) ---
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fieldFbo);
        gl.viewport(0, 0, cols, rows);
        gl.disable(gl.BLEND);

        gl.useProgram(fieldProg);
        gl.uniform1f(fieldUniforms.uTime, curTime);
        gl.uniform2f(fieldUniforms.uResolution, w, h);
        gl.uniform2f(fieldUniforms.uMouse, mouse.x, mouse.y);
        gl.uniform1f(fieldUniforms.uIntensity, intensityRef.current);
        gl.uniform1f(fieldUniforms.uMouseStrength, curMouseStrength);
        gl.uniform1f(fieldUniforms.uAspect, h > 0 ? w / h : 2.414);
        gl.uniform1f(fieldUniforms.uYOffsetPx, yOffsetRef.current);
        gl.uniform1i(fieldUniforms.uMode, curMode);
        gl.uniform1f(fieldUniforms.uCellSize, cellSize);
        gl.uniform3f(fieldUniforms.uWaveColor, wc[0], wc[1], wc[2]);
        gl.uniform1f(fieldUniforms.uSpeed, speedRef.current);
        gl.uniform3fv(fieldUniforms.uTouchTrail, trailData);
        gl.uniform1f(fieldUniforms.uIntroPhase, introPhase);
        gl.uniform1f(fieldUniforms.uBlend, blendRef.current);
        gl.uniform1f(fieldUniforms.uCenterY2, centerY2Ref.current);
        gl.uniform1f(fieldUniforms.uAmpScale2, ampScale2Ref.current);
        gl.uniform1i(fieldUniforms.uClampField, useFloatField ? 0 : 1);

        gl.drawArrays(gl.TRIANGLES, 0, 3);

        // --- Pass 2: Point pass (screen target, gl.MAX premultiplied blending) ---
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, w, h);
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.MAX);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.useProgram(pointProg);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, fieldTex);
        gl.uniform2f(pointUniforms.uResolution, w, h);
        gl.uniform1i(pointUniforms.uMode, curMode);
        gl.uniform1f(pointUniforms.uCellSize, cellSize);
        gl.uniform1i(pointUniforms.uCols, cols);
        gl.uniform3f(pointUniforms.uWaveColor, wc[0], wc[1], wc[2]);

        gl.drawArrays(gl.POINTS, 0, pointCount);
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
          ensureFieldTarget(grid.cols, grid.rows);
          gl.viewport(0, 0, w, h);
          return;
        }
        canvas.width = w;
        canvas.height = h;
        computeGrid(w, h);
        ensureFieldTarget(grid.cols, grid.rows);
        gl.viewport(0, 0, w, h);
        // Synchronous redraw inside resize closes the 1-frame clear flicker.
        if (fieldProg && pointProg && fieldUniforms && pointUniforms) draw(performance.now());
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
          writeWrapperOpacity(currentOpacity);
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

        // Push into the 24-entry pointer trail ring buffer on meaningful travel
        if (nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1) {
          const dx = nx - lastTrailX;
          const dy = ny - lastTrailY;
          const distSq = dx * dx + dy * dy;
          if (distSq > 0.00015) {
            const strength = clamp(Math.sqrt(distSq) * 14.0, 0.35, 1.0);
            const base = trailHead * 3;
            trailData[base]     = nx;
            trailData[base + 1] = ny;
            trailData[base + 2] = strength;
            trailHead = (trailHead + 1) % TRAIL_LEN;
            lastTrailX = nx;
            lastTrailY = ny;
          }
        }
      }

      function onPopState() {
        targetOpacity = currentOpacity = START_OPACITY;
        writeWrapperOpacity(START_OPACITY);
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

        // Normalize damping/decay to the original 30fps tick so removing the cap
        // preserves identical mouse inertia, trail length, and scroll fade speed.
        const dtSteps = lastT === 0 ? 1 : clamp((ms - lastT) / BASE_TICK_MS, 0, 3);
        lastT = ms;

        const mouseLerp = 1 - Math.pow(1 - 0.042, dtSteps);
        mouse.x += (mouse.tx - mouse.x) * mouseLerp;
        mouse.y += (mouse.ty - mouse.y) * mouseLerp;

        const trailDecay = Math.pow(0.88, dtSteps);
        for (let i = 2; i < trailData.length; i += 3) {
          if (trailData[i] > 0.001) {
            trailData[i] *= trailDecay;
            if (trailData[i] <= 0.001) trailData[i] = 0;
          }
        }

        updateScrollTarget();
        const isIntro = ms < introPhaseEnd;
        if (isIntro && introDuration > 0) {
          const rawT = (ms - introPhaseStart) / (introPhaseEnd - introPhaseStart);
          const t = Math.min(rawT, 1);
          const eased = t * t * (3 - 2 * t);
          currentOpacity = eased * START_OPACITY;
        } else {
          const baseLerp = currentOpacity > targetOpacity ? 0.08 : 0.035;
          const lerpSpeed = 1 - Math.pow(1 - baseLerp, dtSteps);
          currentOpacity += (targetOpacity - currentOpacity) * lerpSpeed;
        }
        writeWrapperOpacity(currentOpacity);

        draw(ms);
      }

      if (!initPipeline()) return;

      const ro = new ResizeObserver(() => {
        if (!activeRef.current) return;
        resize();
        if (canvas.width >= 2 && canvas.height >= 2) {
          if (reducedMotion) draw(0);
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
      };

      const wake = () => {
        if (gl.isContextLost()) return;
        trailData.fill(0);
        resize();
        updateTarget();
        if (!(introDuration > 0 && !reducedMotion && performance.now() < introPhaseEnd)) {
          currentOpacity = targetOpacity;
          writeWrapperOpacity(currentOpacity);
        }
        if (glVao) {
          gl.bindVertexArray(glVao);
        }
        if (reducedMotion) {
          // Reduced motion: freeze uTime at 0, force mouse/trail to 0, still render one static frame
          draw(0);
          return;
        }
        startLoop();
      };

      const pause = () => {
        stopLoop();
      };

      const redraw = () => {
        if (!activeRef.current || gl.isContextLost()) return;
        if (reducedMotion) draw(0);
      };

      lifecycleRef.current = { wake, pause, redraw };

      if (activeRef.current) {
        requestAnimationFrame(() => lifecycleRef.current?.wake());
      }
    }, isFirstLoad ? 150 : 0);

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
    <div
      ref={wrapperRef}
      style={{
        ...style,
        position: "absolute",
        top: 0, left: 0,
        width: "100%", height: "100%",
        pointerEvents: "none",
        opacity: 0,
      }}
    >
      <canvas ref={canvasRef} style={{ display: "block", width: "100%", height: "100%", background: "transparent" }} />
    </div>
  );
}
