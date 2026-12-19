"use client";

import "./AboutSunflowerSilk.css";
import { useEffect, useRef, type MutableRefObject } from "react";
import { TD_COMPACT_QUERY } from "@/components/aboutR11Canvas";
import type { R11AudioBands } from "@/lib/aboutR11Audio";
import { mixRgb, type RGB } from "@/lib/aboutR11Color";
import { EDGE_SECTORS, getCoverEdgeColors, refineDustColor } from "@/lib/aboutR19SilkLattice";
import type { R11Tuning } from "@/lib/aboutR11Tuning";
import { r20Store, type R20PatchKind } from "@/lib/aboutR20Store";
import {
  R20_BAKE_FS,
  R20_BAKE_VS,
  R20_KB_TEX,
  R20_MAX_GLINTS,
  R20_MAX_PULSES,
  R20_MAX_ZONES,
  R20_POINT_FS,
  R20_POINT_VS,
} from "@/lib/aboutR20Shaders";

/** Warm gray ink on #FBFBFB (never dirty or harsh). */
const NEUTRAL_LIGHT: RGB = [104, 98, 92];
/** Pale warm ink on #101214 (closer to the PS3 XMB). */
const NEUTRAL_DARK: RGB = [218, 214, 206];

/** Copy the field must never sit on at full strength (measured on resize, not per frame). */
const ZONE_SELECTORS = [
  ".r11-intro-header",
  ".r11-bio",
  ".r11-socials",
  ".r11-heading",
  ".r11-interest-list",
  ".r11-photo-grid",
  ".r11-table",
  ".r11-music-copy",
  ".r11-list",
  ".r11-fader",
  ".r11-keys",
].join(",");

const IDLE_FRAME_MS = 1000 / 30;
const HOT_FRAME_MS = 1000 / 60;
const REDUCED_FRAME_MS = 1000 / 6;
const FRAME_TOLERANCE_MS = 2.5;
const LIGHT_SWING = 0.43633; // 25°

const POINT_UNIFORMS = [
  "uView", "uDpr", "uScroll", "uPitch", "uBase", "uFirst", "uCols", "uTime", "uShimmer", "uDust",
  "uDark", "uCompact", "uSheetY", "uHeart", "uHalf", "uHaloReach", "uRightFade", "uQuiet", "uIdleShape", "uEdge",
  "uNeutral", "uEggInk", "uPeak", "uPatchPeak", "uCeil", "uPlayCeil", "uGrowth", "uCotPsi", "uSinPsi",
  "uPair", "uPairSign", "uFam", "uFloret", "uFloretCap", "uPlay", "uWakeR", "uFar", "uFarSpan",
  "uBody", "uKickHeart", "uPulses", "uGlints", "uBloomPx", "uFlux", "uPhase", "uParallax",
  "uCellIntro", "uCellCareer", "uCam", "uKb", "uKbA", "uKbB", "uKbSpan", "uCamFrame", "uKbFrame", "uPtr", "uPull", "uPtrR",
  "uZones", "uZoneCount", "uGuard", "uFeather", "uDebug",
] as const;
type PointUniform = (typeof POINT_UNIFORMS)[number];

type CellState = {
  dwell: number;
  reveal: number;
  az: number;
  ext: number;
};

const FAMILY_PAIRS: Record<R11Tuning["families"], [number, number, number, number]> = {
  // [A, B, sign A, sign B]: 8 & 21 wind one way, 13 & 34 the other.
  "8-13": [8, 13, -1, 1],
  "13-21": [13, 21, 1, -1],
  "21-34": [21, 34, -1, 1],
};

const sstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * /about r20 "Sunflower Silk": one fixed, full-viewport WebGL2 canvas behind the
 * sheet that draws every halftone on the page on a single document-anchored dot
 * lattice (dots stay attached to the page like printed ink).
 *
 * - Idle: local and ~80% ambient. Silk strands in the two egg cells, a faint
 *   flower around the album cover; nothing anywhere else.
 * - Playing: counter-rotating Fibonacci log-spiral families (13 & 21, with 8
 *   and 34 accents) bloom out of the cover, each driven by its own part of the
 *   24-band spectrum. Kicks travel outward along the 8 petals, snares light
 *   seed glints, loudness sets how far the flower reaches, and far-field silk
 *   breathes across the viewport. Text zones dim so copy stays crisp.
 * - Easter eggs drawn by the same dots: a ray-marched 3D keyboard corner
 *   (career cell) and a sphere-traced Ricoh GR III (intro cell) whose lens
 *   extends on dwell. Light follows the cursor.
 *
 * One cadence: every scheduled frame draws (30fps idle, 60fps while music,
 * pointer or scroll move). WebGL keeps the last frame between draws, so a
 * skipped tick never blanks the canvas. Stops when hidden or the tab is hidden.
 */
export default function AboutSunflowerSilk({
  visible,
  dark,
  rgb,
  bandsRef,
  tuningRef,
}: {
  visible: boolean;
  dark: boolean;
  /** Authored track ink, used until the player publishes its cover. */
  rgb: RGB;
  bandsRef: MutableRefObject<R11AudioBands>;
  tuningRef: MutableRefObject<R11Tuning>;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ visible, dark, rgb });
  const wakeRef = useRef<() => void>(() => {});

  useEffect(() => {
    propsRef.current = { visible, dark, rgb };
    wakeRef.current();
  }, [visible, dark, rgb]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let cleanupGl = () => {};

    const initTimer = window.setTimeout(() => {
      if (disposed) return;
      const gl = canvas.getContext("webgl2", {
        antialias: false,
        alpha: true,
        premultipliedAlpha: true,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: false,
      });
      if (!gl) {
        r20Store.setMode("fallback");
        return;
      }
      cleanupGl = run(gl, canvas);
    }, 0);

    function run(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement): () => void {
      const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");
      const compactMq = window.matchMedia(TD_COMPACT_QUERY);
      const fineMq = window.matchMedia("(pointer: fine)");

      // ── Programs (KHR_parallel_shader_compile: never block on status queries)
      const parallel = gl.getExtension("KHR_parallel_shader_compile") as { COMPLETION_STATUS_KHR: number } | null;
      type Pending = { prog: WebGLProgram; shaders: WebGLShader[] };
      const start = (vs: string, fs: string): Pending | null => {
        const prog = gl.createProgram();
        if (!prog) return null;
        const shaders: WebGLShader[] = [];
        for (const [src, type] of [[vs, gl.VERTEX_SHADER], [fs, gl.FRAGMENT_SHADER]] as const) {
          const sh = gl.createShader(type);
          if (!sh) return null;
          gl.shaderSource(sh, src);
          gl.compileShader(sh);
          gl.attachShader(prog, sh);
          shaders.push(sh);
        }
        gl.linkProgram(prog);
        return { prog, shaders };
      };
      const finish = ({ prog, shaders }: Pending): WebGLProgram | null => {
        const ok = gl.getProgramParameter(prog, gl.LINK_STATUS);
        if (!ok && process.env.NODE_ENV !== "production") {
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
      };

      let pending: Pending[] | null = null;
      const pp = start(R20_POINT_VS, R20_POINT_FS);
      const bp = start(R20_BAKE_VS, R20_BAKE_FS);
      if (!pp || !bp) {
        r20Store.setMode("fallback");
        return () => {};
      }
      pending = [pp, bp];

      let prog: WebGLProgram | null = null;
      let U: Record<PointUniform, WebGLUniformLocation | null> | null = null;
      const vao = gl.createVertexArray();
      let kbA: WebGLTexture | null = null;
      let kbB: WebGLTexture | null = null;
      let kbReady = false;

      const makeTex = (w: number, h: number) => {
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return t;
      };

      /** One-off: ray-march the keyboard heightfield into a small G-buffer. */
      const bakeKeyboard = (bake: WebGLProgram) => {
        const { w, h, spanX, spanY } = R20_KB_TEX;
        kbA = makeTex(w, h);
        kbB = makeTex(w, h);
        const fbo = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, kbA, 0);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, kbB, 0);
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) {
          gl.viewport(0, 0, w, h);
          gl.disable(gl.BLEND);
          gl.useProgram(bake);
          gl.uniform2f(gl.getUniformLocation(bake, "uRes"), w, h);
          gl.uniform2f(gl.getUniformLocation(bake, "uSpan"), spanX, spanY);
          gl.bindVertexArray(vao);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          kbReady = true;
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.deleteFramebuffer(fbo);
        gl.bindTexture(gl.TEXTURE_2D, null);
      };

      const pipelineReady = (): boolean => {
        if (prog) return true;
        if (!pending || gl.isContextLost()) return false;
        if (parallel && !pending.every((p) => gl.getProgramParameter(p.prog, parallel.COMPLETION_STATUS_KHR))) {
          return false;
        }
        const [p0, p1] = pending;
        pending = null;
        const point = finish(p0);
        const bake = finish(p1);
        if (!point) {
          if (bake) gl.deleteProgram(bake);
          r20Store.setMode("fallback");
          return false;
        }
        prog = point;
        U = Object.fromEntries(POINT_UNIFORMS.map((n) => [n, gl.getUniformLocation(point, n)])) as Record<
          PointUniform,
          WebGLUniformLocation | null
        >;
        if (bake) {
          bakeKeyboard(bake);
          gl.deleteProgram(bake);
        }
        gl.useProgram(point);
        gl.uniform1i(U.uKbA, 0);
        gl.uniform1i(U.uKbB, 1);
        measure();
        r20Store.setMode("gl");
        return true;
      };

      // ── Layout (document px), re-measured on resize / anchor changes only
      const layout = {
        heart: null as null | { x: number; y: number },
        sheetY: [0, 1e6] as [number, number],
        cells: { intro: null, career: null } as Record<R20PatchKind, null | { x: number; y: number; w: number; h: number }>,
        zones: new Float32Array(R20_MAX_ZONES * 4),
        zoneCount: 0,
      };
      const root = canvas.parentElement;
      const measure = () => {
        const sy = window.scrollY;
        const st = r20Store.get();
        const docRect = (el: Element) => {
          const r = el.getBoundingClientRect();
          return { x: r.left, y: r.top + sy, w: r.width, h: r.height };
        };
        if (st.cover?.el && st.cover.el.isConnected) {
          const r = docRect(st.cover.el);
          layout.heart = r.w > 0 ? { x: r.x + r.w / 2, y: r.y + r.h / 2 } : null;
        } else {
          layout.heart = null;
        }
        for (const kind of ["intro", "career"] as const) {
          const el = st.patches[kind];
          const r = el && el.isConnected ? docRect(el) : null;
          layout.cells[kind] = r && r.w > 1 && r.h > 1 ? r : null;
        }
        const sheet = root?.querySelector(".r11-sheet");
        if (sheet) {
          const r = docRect(sheet);
          layout.sheetY = [r.y, r.y + r.h];
        }
        let n = 0;
        root?.querySelectorAll(ZONE_SELECTORS).forEach((el) => {
          if (n >= R20_MAX_ZONES) return;
          const r = docRect(el);
          if (r.w < 2 || r.h < 2) return;
          layout.zones.set([r.x, r.y, r.x + r.w, r.y + r.h], n * 4);
          n++;
        });
        layout.zoneCount = n;
      };

      // ── Simulation state
      const sim = {
        t: 0,
        growth: 0,
        flow: 0,
        scrollSmooth: window.scrollY,
        scrollVel: 0,
        ptr: { x: 0, y: 0, tx: 0, ty: 0, active: 0, inside: false },
        cells: {
          intro: { dwell: 0, reveal: 0, az: 0, ext: 0 },
          career: { dwell: 0, reveal: 0, az: 0, ext: 0 },
        } as Record<R20PatchKind, CellState>,
        pulses: [] as { t0: number; s: number }[],
        glints: [] as { x: number; y: number; t0: number; s: number }[],
        lastKickSeq: bandsRef.current.kickSeq,
        lastSnapSeq: bandsRef.current.snapSeq,
        lastGlintT: -1,
        edges: null as RGB[] | null,
        ink: null as RGB | null,
        quiet: 0,
        hw: 0,
        hh: 0,
      };
      const pulseBuf = new Float32Array(R20_MAX_PULSES * 4);
      const glintBuf = new Float32Array(R20_MAX_GLINTS * 4);
      const edgeBuf = new Float32Array(EDGE_SECTORS * 3);

      // ── Input
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse" && !fineMq.matches) return;
        const p = sim.ptr;
        if (p.active < 0.01) {
          p.x = e.clientX;
          p.y = e.clientY;
        }
        p.tx = e.clientX;
        p.ty = e.clientY;
        p.inside = true;
        kick();
      };
      const onLeave = () => {
        sim.ptr.inside = false;
      };
      const onDocOut = (e: PointerEvent) => {
        if (!e.relatedTarget) sim.ptr.inside = false;
      };
      let scrollKick = 0;
      const onScroll = () => {
        scrollKick = performance.now();
        kick();
      };
      const onResize = () => {
        measure();
        kick();
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerleave", onLeave, { passive: true });
      document.addEventListener("pointerout", onDocOut, { passive: true });
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onResize, { passive: true });
      const ro = new ResizeObserver(() => {
        measure();
        kick();
      });
      const sheetEl = root?.querySelector(".r11-sheet");
      if (sheetEl) ro.observe(sheetEl);
      void document.fonts?.ready.then(() => {
        if (!disposedGl) {
          measure();
          kick();
        }
      });
      let lastLayoutSeq = r20Store.get().layoutSeq;
      const unsub = r20Store.subscribe(() => {
        const seq = r20Store.get().layoutSeq;
        if (seq !== lastLayoutSeq) {
          lastLayoutSeq = seq;
          measure();
          kick();
        }
      });

      // ── Loop
      let raf = 0;
      let last = 0;
      let lastDraw = 0;
      let disposedGl = false;
      let hot = false;

      const kick = () => {
        if (!raf && !disposedGl && propsRef.current.visible && document.visibilityState !== "hidden") {
          raf = requestAnimationFrame(frame);
        }
      };
      wakeRef.current = kick;
      const onVis = () => {
        if (document.visibilityState === "hidden") {
          if (raf) cancelAnimationFrame(raf);
          raf = 0;
          last = 0;
        } else {
          kick();
        }
      };
      document.addEventListener("visibilitychange", onVis);

      function frame(now: number) {
        raf = 0;
        if (disposedGl || gl.isContextLost()) return;
        if (!propsRef.current.visible || document.visibilityState === "hidden") {
          last = 0;
          return;
        }
        if (!pipelineReady()) {
          if (pending) raf = requestAnimationFrame(frame);
          return;
        }
        const reduced = reducedMq.matches;
        const scrolling = now - scrollKick < 160;
        const interval = reduced ? (scrolling ? HOT_FRAME_MS : REDUCED_FRAME_MS) : hot || scrolling ? HOT_FRAME_MS : IDLE_FRAME_MS;
        if (lastDraw > 0 && now - lastDraw < interval - FRAME_TOLERANCE_MS) {
          raf = requestAnimationFrame(frame);
          return;
        }
        const dt = reduced ? 0 : last > 0 ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
        last = now;
        lastDraw = now;
        draw(dt, reduced);
        raf = requestAnimationFrame(frame);
      }

      function draw(dt: number, reduced: boolean) {
        if (!prog || !U) return;
        const tune = tuningRef.current;
        const props = propsRef.current;
        const st = r20Store.get();
        const isDark = props.dark;
        const compact = compactMq.matches;
        const ease = (rate: number) => (reduced ? 1 : 1 - Math.exp(-dt * rate));

        // Canvas size (DPR <= 2)
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (w < 2 || h < 2) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const pw = Math.round(w * dpr);
        const ph = Math.round(h * dpr);
        if (canvas.width !== pw || canvas.height !== ph) {
          canvas.width = pw;
          canvas.height = ph;
        }

        const pitch = tune.pitch + (compact ? 0.75 : 0);
        const scrollY = window.scrollY;
        const prevSmooth = sim.scrollSmooth;
        sim.scrollSmooth += (scrollY - sim.scrollSmooth) * ease(7);
        const vel = reduced ? 0 : Math.abs(sim.scrollSmooth - prevSmooth) / Math.max(0.008, dt || 1);
        sim.scrollVel += (vel - sim.scrollVel) * ease(5);
        sim.t += dt;

        // Pointer (eased presence + position, PS3Silk style)
        const ptr = sim.ptr;
        const ptrOn = ptr.inside && !compact && !reduced;
        ptr.active += ((ptrOn ? 1 : 0) - ptr.active) * ease(ptrOn ? 6.5 : 3.2);
        ptr.x += (ptr.tx - ptr.x) * ease(9);
        ptr.y += (ptr.ty - ptr.y) * ease(9);

        // ── Audio: read the analyser's envelopes directly (gain applied once
        // upstream, no second lag). Kicks and snaps are events.
        const b = bandsRef.current;
        const reactive = tune.reactive !== false && !reduced;
        const play = reactive ? b.playing : 0;
        const spec = b.spectrum;
        const mean = (a: number, z: number) => {
          let s = 0;
          for (let i = a; i <= z; i++) s += spec[i] ?? 0;
          return s / (z - a + 1);
        };
        const bLow = reactive ? mean(0, 4) : 0;
        const bA = reactive ? mean(5, 11) : 0;
        const bB = reactive ? mean(12, 17) : 0;
        const bHi = reactive ? mean(18, 23) : 0;

        if (b.kickSeq !== sim.lastKickSeq) {
          sim.lastKickSeq = b.kickSeq;
          if (play > 0.05) {
            sim.pulses.push({ t0: sim.t, s: b.kickStrength });
            if (sim.pulses.length > R20_MAX_PULSES) sim.pulses.shift();
          }
        }
        const pulseLife = tune.pulseDecay * 4.5;
        sim.pulses = sim.pulses.filter((p) => sim.t - p.t0 < pulseLife);

        // Heart frame (cover or live photo), eased so photo hovers glide.
        const cover = st.cover;
        sim.hw += ((cover ? cover.frame.w / 2 : 0) - sim.hw) * (sim.hw === 0 ? 1 : ease(8));
        sim.hh += ((cover ? cover.frame.h / 2 : 0) - sim.hh) * (sim.hh === 0 ? 1 : ease(8));
        sim.quiet += ((cover?.boost ? 1 : 0) - sim.quiet) * ease(6);
        const heart = layout.heart;
        const rHeart = Math.min(sim.hw, sim.hh) + 4;

        const wakeR = (280 + 1500 * tune.wakeReach * b.dynamics * play) * (compact ? 0.6 : 1);
        if (b.snapSeq !== sim.lastSnapSeq) {
          sim.lastSnapSeq = b.snapSeq;
          if (heart && play > 0.2 && tune.seedGlints > 0 && !compact && sim.t - sim.lastGlintT >= 0.125) {
            sim.lastGlintT = sim.t;
            const rr = 130 + Math.random() * Math.max(80, wakeR * 0.7 - 130);
            const ang = Math.random() * Math.PI * 2;
            sim.glints.push({ x: heart.x + Math.cos(ang) * rr, y: heart.y + Math.sin(ang) * rr, t0: sim.t, s: b.snapStrength * tune.seedGlints });
            if (sim.glints.length > R20_MAX_GLINTS) sim.glints.shift();
          }
        }
        sim.glints = sim.glints.filter((g) => sim.t - g.t0 < 0.5);

        pulseBuf.fill(0);
        const bloomScale = compact ? 0.7 : 1;
        sim.pulses.forEach((p, i) => {
          const age = sim.t - p.t0;
          pulseBuf[i * 4] = rHeart + tune.pulseSpeed * age;
          pulseBuf[i * 4 + 1] = 46 + 34 * age;
          pulseBuf[i * 4 + 2] = p.s * Math.exp(-age / tune.pulseDecay) * (1 - Math.exp(-age / 0.035)) * bloomScale;
        });
        glintBuf.fill(0);
        sim.glints.forEach((g, i) => {
          const age = sim.t - g.t0;
          glintBuf[i * 4] = g.x;
          glintBuf[i * 4 + 1] = g.y;
          glintBuf[i * 4 + 2] = g.s * Math.exp(-age / 0.12) * (1 - Math.exp(-age / 0.03));
        });

        // Flower growth: both families' phases advance so crossings stream
        // radially outward (growth from the heart, not a spinning disc).
        sim.growth += dt * tune.strandDrift * 0.2 * (1 + 0.6 * b.level * play);
        sim.growth += ((sim.scrollSmooth - prevSmooth) / 420) * tune.scrollPhase * 0.25;
        sim.flow += dt * tune.strandDrift * (1 + 0.8 * b.level * play);
        const phase = (reduced ? 0.6 : sim.flow) + (sim.scrollSmooth / 420) * tune.scrollPhase;
        const parallax = Math.sin(sim.scrollSmooth / 520) * 9 * tune.scrollPhase;

        // Inks: cover-edge sectors (eased), neutral with a whisper of the track.
        const trackRgb = cover?.rgb ?? props.rgb;
        const tint = (sim.ink = mixRgb(sim.ink ?? trackRgb, trackRgb, ease(5)));
        const raw = getCoverEdgeColors(cover?.coverSrc ?? "", tint);
        const prevEdges = sim.edges;
        sim.edges = Array.from({ length: EDGE_SECTORS }, (_, s) => {
          const target = refineDustColor(raw[s], tint, isDark, tune.coverColorMix);
          return prevEdges ? mixRgb(prevEdges[s], target, ease(5)) : target;
        });
        sim.edges.forEach((c, i) => edgeBuf.set(c, i * 3));
        const neutralBase = isDark ? NEUTRAL_DARK : NEUTRAL_LIGHT;
        const neutral = mixRgb(neutralBase, tint, isDark ? 0.14 : 0.1);

        // ── Easter egg cells
        const ambient = 1 - tune.ambientBlend;
        const darkLift = isDark ? 1.12 : 1;
        const cellPeak = ambient * 2.5 * tune.patchOpacity * darkLift * (compact ? 0.78 : 1);
        const slowScroll =
          sim.scrollVel > 18 && sim.scrollVel < 420 ? sstep(18, 120, sim.scrollVel) * (1 - sstep(260, 420, sim.scrollVel)) : 0;
        const cellUniform = (kind: R20PatchKind): [number, number, number, number] => {
          const r = tune.patchesVisible ? layout.cells[kind] : null;
          const c = sim.cells[kind];
          if (!r) {
            c.dwell = 0;
            return [0, 0, 0, 0];
          }
          const ptrDocY = ptr.ty + scrollY;
          const inside =
            ptrOn && ptr.tx >= r.x - 24 && ptr.tx <= r.x + r.w + 24 && ptrDocY >= r.y - 24 && ptrDocY <= r.y + r.h + 24;
          // Phones: "dwell" = the cell resting in the middle of the screen.
          const viewCy = r.y + r.h / 2 - scrollY;
          const centred = compact && viewCy > h * 0.22 && viewCy < h * 0.78;
          c.dwell = inside || centred ? Math.min(4, c.dwell + dt) : Math.max(0, c.dwell - dt * 1.4);
          const targetReveal = reduced ? 0.5 : Math.min(1, Math.max(sstep(0.25, 1.35, c.dwell), slowScroll * 0.65));
          c.reveal += (targetReveal - c.reveal) * ease(targetReveal > c.reveal ? 1.8 : 0.9);
          // Light azimuth follows the cursor (phones: scroll position), eased over ~0.4s.
          let azT = 0;
          if (!reduced) {
            if (inside) azT = Math.max(-1, Math.min(1, (ptr.tx - (r.x + r.w / 2)) / (r.w / 2)));
            else if (compact) azT = Math.sin((viewCy / h - 0.5) * Math.PI);
          }
          c.az += (azT * tune.eggLightFollow - c.az) * ease(5);
          if (kind === "intro") {
            const extT = reduced ? 0.5 : tune.cameraPowerOn && c.dwell >= 0.6 ? 1 : 0;
            c.ext += (extT - c.ext) * ease(extT > c.ext ? 6 : 2.5);
          }
          return [r.x, r.y, r.w, r.h];
        };
        const cellIntro = cellUniform("intro");
        const cellCareer = cellUniform("career");
        const eggCeil = isDark ? 0.72 : 0.64;
        const eggPeak = (c: CellState) =>
          Math.min(eggCeil, cellPeak * (1.3 + 0.45 * c.reveal) * (tune.easterEggContrast / 0.6));
        const cam = sim.cells.intro;
        const kb = sim.cells.career;
        const extS = cam.ext * cam.ext * (3 - 2 * cam.ext);

        // ── Opacity calibration: idle leaves headroom under the ceiling.
        const heartPeak =
          ambient * 2.0 * darkLift * (compact ? 0.82 : 1) * (1 + 0.45 * play * (0.5 + 0.5 * Math.min(1, b.level))) * (1 - sim.quiet * 0.3);
        const idle = tune.idleFlower;
        const bp = tune.bandPetals;
        const [pA, pB, sA, sB] = FAMILY_PAIRS[tune.families] ?? FAMILY_PAIRS["13-21"];
        const psi = (Math.max(20, Math.min(60, tune.spiralPitch)) * Math.PI) / 180;
        const far = play * Math.min(1.5, tune.wakeReach / 0.6) * 0.32 * (1 + tune.phraseBreath * (2 * b.dynamics - 1));
        const shimmer = reduced ? 0 : tune.shimmerAmplitude * (compact ? 0.35 : 1);

        // Lattice registered to the resting cover's top-left corner, document-anchored.
        const coverPx = cover?.cover ?? 168;
        const baseX = heart ? heart.x - coverPx / 2 + pitch / 2 : pitch / 2;
        const baseY = heart ? heart.y - coverPx / 2 + pitch / 2 : pitch / 2;
        const k0x = Math.floor((-pitch - baseX) / pitch);
        const k0y = Math.floor((scrollY - pitch - baseY) / pitch);
        const cols = Math.ceil((w + 2 * pitch) / pitch) + 1;
        const rows = Math.ceil((h + 2 * pitch) / pitch) + 1;

        hot =
          play > 0.01 ||
          ptr.active > 0.01 ||
          sim.scrollVel > 5 ||
          sim.pulses.length > 0 ||
          Math.abs(cam.ext - (tune.cameraPowerOn && cam.dwell >= 0.6 ? 1 : 0)) > 0.002 ||
          cam.reveal > 0.002 ||
          kb.reveal > 0.002;

        // ── Draw
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, pw, ph);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.FUNC_ADD);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(prog);
        gl.bindVertexArray(vao);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, kbA);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, kbB);

        gl.uniform2f(U.uView, w, h);
        gl.uniform1f(U.uDpr, dpr);
        gl.uniform1f(U.uScroll, scrollY);
        gl.uniform1f(U.uPitch, pitch);
        gl.uniform2f(U.uBase, baseX, baseY);
        gl.uniform2i(U.uFirst, k0x, k0y);
        gl.uniform1i(U.uCols, cols);
        gl.uniform1f(U.uTime, sim.t);
        gl.uniform1f(U.uShimmer, shimmer);
        gl.uniform1f(U.uDust, tune.dustTail);
        gl.uniform1i(U.uDark, isDark ? 1 : 0);
        gl.uniform1i(U.uCompact, compact ? 1 : 0);
        gl.uniform2f(U.uSheetY, layout.sheetY[0], layout.sheetY[1]);
        gl.uniform2f(U.uHeart, heart?.x ?? -1e5, heart?.y ?? -1e5);
        gl.uniform2f(U.uHalf, heart ? sim.hw : 0, heart ? sim.hh : 0);
        gl.uniform1f(U.uHaloReach, compact ? 40 : 48);
        gl.uniform1f(U.uRightFade, compact ? 0 : 1);
        gl.uniform1f(U.uQuiet, sim.quiet);
        gl.uniform1f(U.uIdleShape, Math.min(1.2, tune.idleFlower * 5));
        gl.uniform3fv(U.uEdge, edgeBuf);
        gl.uniform3f(U.uNeutral, neutral[0], neutral[1], neutral[2]);
        gl.uniform3f(U.uEggInk, neutralBase[0], neutralBase[1], neutralBase[2]);
        gl.uniform1f(U.uPeak, heartPeak);
        gl.uniform1f(U.uPatchPeak, cellPeak);
        gl.uniform1f(U.uCeil, isDark ? 0.58 : 0.46);
        gl.uniform1f(U.uPlayCeil, tune.playCeiling + (isDark ? 0.1 : 0));
        gl.uniform1f(U.uGrowth, sim.growth);
        gl.uniform1f(U.uCotPsi, 1 / Math.tan(psi));
        gl.uniform1f(U.uSinPsi, Math.sin(psi));
        gl.uniform2f(U.uPair, pA, pB);
        gl.uniform2f(U.uPairSign, sA, sB);
        gl.uniform4f(
          U.uFam,
          idle * 3 + bp * bLow * 1.0 * play,
          idle * 1.6 + bp * bA * 0.9 * play,
          bp * bB * 0.9 * play,
          bp * bHi * 0.9 * play,
        );
        gl.uniform1f(U.uFloret, idle * 2.4 + bp * (bA + bB) * 0.8 * play);
        gl.uniform1f(U.uFloretCap, tune.floretContrast / 0.6);
        gl.uniform1f(U.uPlay, play);
        gl.uniform1f(U.uWakeR, wakeR);
        gl.uniform1f(U.uFar, far);
        gl.uniform1f(U.uFarSpan, compact ? h * 1.2 : 0);
        gl.uniform1f(U.uBody, reactive ? Math.min(1, b.bass) : 0);
        gl.uniform1f(U.uKickHeart, reactive ? b.kick * bloomScale : 0);
        gl.uniform4fv(U.uPulses, pulseBuf);
        gl.uniform4fv(U.uGlints, glintBuf);
        gl.uniform1f(U.uBloomPx, 1.4 * tune.kickBloom);
        gl.uniform1f(U.uFlux, reactive ? b.flux * play : 0);
        gl.uniform1f(U.uPhase, phase);
        gl.uniform1f(U.uParallax, reduced ? 0 : parallax);
        gl.uniform4f(U.uCellIntro, ...cellIntro);
        gl.uniform4f(U.uCellCareer, ...cellCareer);
        gl.uniform4f(U.uCam, cellIntro[2] > 0 ? eggPeak(cam) : 0, cam.az * LIGHT_SWING, extS, extS);
        gl.uniform4f(U.uKb, cellCareer[2] > 0 && kbReady ? eggPeak(kb) : 0, kb.az * LIGHT_SWING, 0, 0);
        gl.uniform4f(U.uKbSpan, R20_KB_TEX.spanX, R20_KB_TEX.spanY, 0, 0);
        // Egg framing. Desktop: centred in the cell. Phones: the cells bleed off
        // the right edge, so the camera is pulled into the visible part.
        if (compact && cellIntro[2] > 0) {
          const sc = 12;
          const visibleRight = w - cellIntro[0];
          const cx = Math.min(cellIntro[2] * 0.6, visibleRight - 5.6 * sc - 10);
          gl.uniform3f(U.uCamFrame, cx, cellIntro[3] * 0.48, sc);
        } else {
          gl.uniform3f(U.uCamFrame, cellIntro[2] * 0.6, cellIntro[3] * 0.5, Math.max(cellIntro[2] * 0.054, 12.5));
        }
        gl.uniform3f(
          U.uKbFrame,
          cellCareer[2] * 0.5,
          cellCareer[3] * (compact ? 0.72 : 0.5),
          compact ? 30 : Math.min(44, Math.max(22, cellCareer[2] / 9)),
        );
        gl.uniform2f(U.uPtr, ptr.x, ptr.y);
        gl.uniform1f(U.uPull, tune.pointerLens && !compact && !reduced ? tune.cursorPull * ptr.active : 0);
        gl.uniform1f(U.uPtrR, Math.max(48, tune.pointerRadius));
        gl.uniform4fv(U.uZones, layout.zones);
        gl.uniform1i(U.uZoneCount, layout.zoneCount);
        gl.uniform1f(U.uGuard, tune.textGuard);
        gl.uniform1f(U.uFeather, compact ? Math.min(18, tune.textFeather) : tune.textFeather);
        gl.uniform1i(U.uDebug, tune.showSafeZones && process.env.NODE_ENV !== "production" ? 1 : 0);

        gl.drawArrays(gl.POINTS, 0, cols * rows);

        if (process.env.NODE_ENV !== "production") {
          // Dev-only probe: heart beat (on a petal, at the cover edge) → added dot
          // radius / opacity, for verifying reactivity magnitudes in tests.
          let pulseAtEdge = 0;
          for (let i = 0; i < R20_MAX_PULSES; i++) {
            const x = (rHeart + 8 - pulseBuf[i * 4]) / (pulseBuf[i * 4 + 1] || 1);
            pulseAtEdge += pulseBuf[i * 4 + 2] * Math.exp(-x * x);
          }
          const beat = Math.min(1.6, (pulseAtEdge + (reactive ? b.kick * bloomScale : 0)) * play);
          const probe = ((window as unknown as { __r20Probe?: Record<string, number> }).__r20Probe ??= {
            peakBloomPx: 0,
            peakAlpha: 0,
            frames: 0,
          });
          probe.bloomPx = Math.min(1.4 * tune.kickBloom * beat, pitch * 0.49);
          probe.alpha = 0.2 * beat;
          probe.peakBloomPx = Math.max(probe.peakBloomPx, probe.bloomPx);
          probe.peakAlpha = Math.max(probe.peakAlpha, probe.alpha);
          probe.frames += 1;
          probe.wakeR = wakeR;
        }
      }

      const onLost = (e: Event) => {
        e.preventDefault();
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        r20Store.setMode("fallback");
      };
      canvas.addEventListener("webglcontextlost", onLost);

      kick();

      return () => {
        disposedGl = true;
        wakeRef.current = () => {};
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        window.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerleave", onLeave);
        document.removeEventListener("pointerout", onDocOut);
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onResize);
        document.removeEventListener("visibilitychange", onVis);
        canvas.removeEventListener("webglcontextlost", onLost);
        ro.disconnect();
        unsub();
        if (!gl.isContextLost()) {
          if (prog) gl.deleteProgram(prog);
          if (pending) pending.forEach((p) => gl.deleteProgram(p.prog));
          if (kbA) gl.deleteTexture(kbA);
          if (kbB) gl.deleteTexture(kbB);
          if (vao) gl.deleteVertexArray(vao);
        }
      };
    }

    return () => {
      disposed = true;
      window.clearTimeout(initTimer);
      cleanupGl();
      r20Store.setMode("pending");
    };
  }, [bandsRef, tuningRef]);

  return <canvas ref={canvasRef} className="r20-sunflower" aria-hidden="true" />;
}
