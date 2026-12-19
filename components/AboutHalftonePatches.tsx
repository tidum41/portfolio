"use client";

import "./AboutHalftonePatches.css";
import { useEffect, useRef, type MutableRefObject } from "react";
import { useTdCanvas, type TdDraw } from "@/components/aboutR11Canvas";
import type { R11AudioBands } from "@/lib/aboutR11Audio";
import { mixRgb, smoothstep, type RGB } from "@/lib/aboutR11Color";
import {
  TrashMachine,
  applyInkPointer,
  createInkAudio,
  createInkPointer,
  inkAudioActive,
  noise2,
  stepInkAudio,
  stepInkPointer,
  windowTone,
} from "@/lib/aboutR17TrashMachine";
import {
  FIELD_ASPECT,
  FIELD_H,
  FIELD_W,
  R17_KB_TRANSFORM,
  R17_KEYS,
  R17_SUBJECT_IDS,
  sampleField,
  subjectField,
  writeSilkField,
} from "@/lib/aboutR17Subjects";
import { inkStyle, type R11Tuning } from "@/lib/aboutR11Tuning";

export type TdPatchKind = "intro" | "career";

/**
 * Per-patch character, same press. `quietSide` faces page text: the print thins
 * out toward it. `start` and `phase` offset the two patches so they never show
 * the same subject and never morph in lockstep.
 */
const PATCH: Record<TdPatchKind, { start: number; phase: number; seed: number; quietSide: "left" | "right" }> = {
  intro: { start: 0, phase: 0.1, seed: 1.7, quietSide: "left" },
  career: { start: 4, phase: 0.55, seed: 8.3, quietSide: "right" },
};

/** Seconds a subject stays, and seconds it takes to melt into the next one. */
const HOLD_S = 9;
const MORPH_S = 8;
/** Morph time when Mudit asks for a subject from the panel. */
const DIRECTED_S = 2.6;

const NEUTRAL_LIGHT: RGB = [64, 60, 55];
const NEUTRAL_DARK: RGB = [214, 210, 202];

type Morph = {
  /** Snapshot of what was on the plate when the current morph began. */
  from: Float32Array;
  fromKb: number;
  toId: string;
  cursor: number;
  /** 0..1 morph progress; 1 = settled on `toId`. */
  p: number;
  dur: number;
  held: number;
  step: number;
};

/**
 * One page patch (/about, r17): a Trash Machine 2-tone print that slowly
 * reminisces. It holds one of Mudit's subjects, then melts it (domain warp plus a
 * patchy cross-over, with a little extra ink bleed mid-way) into the next.
 */
export default function AboutHalftonePatch({
  kind,
  rgb,
  dark,
  bandsRef,
  tuningRef,
  enabled,
}: {
  kind: TdPatchKind;
  rgb: RGB;
  dark: boolean;
  bandsRef: MutableRefObject<R11AudioBands>;
  tuningRef: MutableRefObject<R11Tuning>;
  enabled: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cfg = PATCH[kind];

  const targetRef = useRef<{ rgb: RGB; dark: boolean }>({ rgb, dark });
  useEffect(() => {
    targetRef.current = { rgb, dark };
  }, [rgb, dark]);

  const simRef = useRef<{
    rgb: RGB;
    press: TrashMachine;
    audio: ReturnType<typeof createInkAudio>;
    morph: Morph | null;
    silk: Float32Array;
    t: number;
  } | null>(null);
  const pointer = useRef(createInkPointer());

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !fine.matches) return;
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const p = pointer.current;
      p.on = x > -20 && y > -20 && x < r.width + 20 && y < r.height + 20;
      p.tx = x;
      p.ty = y;
    };
    const onLeave = () => {
      pointer.current.on = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
    };
  }, [enabled]);

  const drawRef = useRef<TdDraw>(() => {});
  const hotRef = useRef<() => boolean>(() => false);

  useEffect(() => {
    hotRef.current = () => {
      const s = simRef.current;
      return (
        pointer.current.on ||
        pointer.current.presence > 0.01 ||
        (s !== null && inkAudioActive(s.audio))
      );
    };

    drawRef.current = (ctx, w, h, dt, reduced, compact) => {
      const tune = tuningRef.current;
      const tgt = targetRef.current;
      let s = simRef.current;
      if (!s) {
        s = simRef.current = {
          rgb: [...tgt.rgb] as RGB,
          press: new TrashMachine(),
          audio: createInkAudio(cfg.seed),
          morph: null,
          silk: new Float32Array(FIELD_W * FIELD_H),
          t: cfg.seed,
        };
        // Warm every subject up front so no morph ever waits on the network.
        for (const id of R17_SUBJECT_IDS) subjectField(id);
      }
      s.t += dt;
      s.rgb = mixRgb(s.rgb, tgt.rgb, reduced ? 1 : 1 - Math.exp(-dt / 0.4));
      stepInkAudio(s.audio, bandsRef.current, dt, 0.8);
      stepInkPointer(pointer.current, dt, tune.cursorReveal && !reduced && !compact);

      // ── Which subject? A picked image beats the select, which beats the cycle.
      const count = R17_SUBJECT_IDS.length;
      const pinned = tune.customImage ? `custom:${tune.customImage}` : tune.subject !== "auto" ? tune.subject : null;
      let m = s.morph;
      if (!m) {
        m = s.morph = {
          from: new Float32Array(FIELD_W * FIELD_H),
          fromKb: 0,
          toId: pinned ?? R17_SUBJECT_IDS[cfg.start],
          cursor: cfg.start,
          p: 1,
          dur: MORPH_S,
          held: HOLD_S * cfg.phase,
          step: tune.morphStep,
        };
      }

      const current = (id: string) => (id === "silk-wave" ? s.silk : subjectField(id));
      if (m.toId === "silk-wave" || pinned === "silk-wave") writeSilkField(s.silk, s.t);
      const kbNow = m.fromKb * (1 - m.p) + (m.toId === "keyboard-blueprint" ? m.p : 0);

      /** Freeze what is on the plate, then head for `id`. */
      const morphTo = (id: string, dur: number) => {
        const to = current(m.toId);
        if (to) {
          const k = smoothstep(0, 1, m.p);
          for (let i = 0; i < m.from.length; i++) m.from[i] += (to[i] - m.from[i]) * k;
        }
        m.fromKb = kbNow;
        m.toId = id;
        m.p = reduced ? 1 : 0;
        m.dur = dur;
        m.held = 0;
      };
      const nextAuto = () => {
        for (let k = 1; k <= count; k++) {
          const c = (m.cursor + k) % count;
          if (subjectField(R17_SUBJECT_IDS[c])) {
            m.cursor = c;
            return R17_SUBJECT_IDS[c];
          }
        }
        return R17_SUBJECT_IDS[0];
      };

      const speed = Math.max(0.1, tune.morphSpeed);
      if (tune.morphStep !== m.step) {
        m.step = tune.morphStep;
        morphTo(nextAuto(), DIRECTED_S);
      } else if (pinned) {
        // Wait until the image is readable before leaving the current one.
        if (m.toId !== pinned && current(pinned)) morphTo(pinned, DIRECTED_S);
      } else if (tune.autoMorph && !reduced && m.p >= 1) {
        m.held += dt * speed;
        if (m.held >= HOLD_S) morphTo(nextAuto(), MORPH_S);
      }
      const toField = current(m.toId);
      if (m.p < 1 && toField) m.p = Math.min(1, m.p + (dt * (m.dur === MORPH_S ? speed : 1)) / m.dur);

      // ── Screen.
      const press = s.press;
      const pitch = Math.max(5, tune.pitch * (compact ? 0.92 : 1));
      const cols = Math.floor(w / pitch);
      const rows = Math.floor(h / pitch);
      press.layout(cols, rows, (w - (cols - 1) * pitch) / 2, (h - (rows - 1) * pitch) / 2, pitch);

      const p = m.p;
      const mid = Math.sin(Math.PI * p); // 0 at rest, 1 half way through a morph
      // "Contain" the shared frame in the canvas.
      const unit = Math.min(w / (2 * FIELD_ASPECT), h / 2);
      const t = s.t;
      for (let d = 0; d < press.n; d++) {
        const px = press.x[d];
        const py = press.y[d];
        press.dx[d] = 0;
        press.dy[d] = 0;
        let x = (px - w / 2) / unit;
        let y = (py - h / 2) / unit;
        // Barely-there drift, so a held print still breathes like wet ink.
        x += 0.022 * (noise2(x * 1.6 + t * 0.07, y * 1.6 + cfg.seed) - 0.5) * 2;
        y += 0.022 * (noise2(x * 1.6 + cfg.seed, y * 1.6 - t * 0.06) - 0.5) * 2;

        let v = 0;
        if (p >= 1) {
          v = toField ? sampleField(toField, x, y) : 0;
        } else {
          const n = noise2(x * 1.7 + cfg.seed, y * 1.7 - m.cursor);
          const e = smoothstep(n * 0.55, n * 0.55 + 0.45, p);
          const wx = (noise2(x * 1.3 + 11, y * 1.3 + t * 0.05) - 0.5) * 0.7;
          const wy = (noise2(x * 1.3 - t * 0.05, y * 1.3 + 29) - 0.5) * 0.7;
          const a = sampleField(m.from, x + wx * e, y + wy * e);
          const b = toField ? sampleField(toField, x - wx * (1 - e), y - wy * (1 - e)) : a;
          v = (a + (b - a) * e) * (1 + 0.06 * mid);
        }
        if (v <= 0.012) {
          press.tone[d] = 0;
          continue;
        }

        // Quiet side: the print thins out toward the words.
        const toward = cfg.quietSide === "left" ? px / w : 1 - px / w;
        const quiet = 0.22 + 0.78 * smoothstep(0.04, 0.62, toward);
        const swell = 1 + 0.22 * s.audio.bass * tune.bassMelt;
        press.tone[d] = Math.min(1, windowTone(Math.min(1, v), tune.toneRange) * (0.55 + 0.45 * quiet) * swell);
        press.alpha[d] = (0.45 + 0.55 * quiet) * (1 + 0.18 * s.audio.treble);
      }
      applyInkPointer(press, pointer.current, tune.cursorRadius, 2.4);

      const neutral = tgt.dark ? NEUTRAL_DARK : NEUTRAL_LIGHT;
      const ink = mixRgb(neutral, s.rgb, Math.max(0, Math.min(1, tune.coverTint)) * 0.3);
      const opacity = (1 - tune.ambientBlend) * tune.patchOpacity * (tgt.dark ? 0.82 : 1) * (compact ? 0.7 : 1);
      const style = inkStyle(tune);
      style.time = reduced ? cfg.seed : t;
      style.bleed *= 1 + 0.28 * mid + 0.4 * s.audio.bass * tune.bassMelt;
      press.render(ctx, w, h, ink, ink, opacity, style);

      // ── Blueprint rims: keycap outlines that dissolve in and out of the print.
      const kb = m.fromKb * (1 - p) + (m.toId === "keyboard-blueprint" ? p : 0);
      if (kb > 0.02) {
        const { a, b, c, d } = R17_KB_TRANSFORM;
        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.scale(unit, unit);
        ctx.transform(a, b, c, d, 0, 0);
        ctx.lineWidth = 0.7 / (unit * Math.hypot(a, b));
        ctx.strokeStyle = `rgb(${Math.round(ink[0])}, ${Math.round(ink[1])}, ${Math.round(ink[2])})`;
        for (let i = 0; i < R17_KEYS.length; i++) {
          const [x, y, kw, kh] = R17_KEYS[i];
          const present = smoothstep(0.28, 0.66, noise2(i * 0.37 + t * 0.11, cfg.seed));
          const toward = cfg.quietSide === "left" ? (x + 7.5) / 15 : 1 - (x + 7.5) / 15;
          ctx.globalAlpha = Math.min(1, opacity * 1.5) * kb * present * (0.25 + 0.75 * toward);
          if (ctx.globalAlpha < 0.006) continue;
          ctx.beginPath();
          ctx.roundRect(x, y, kw, kh, 0.16);
          ctx.stroke();
        }
        ctx.restore();
      }
    };
  }, [bandsRef, tuningRef, cfg]);

  useTdCanvas(canvasRef, drawRef, hotRef, enabled);

  return (
    <div className={`r11-patch r11-patch--${kind}`} aria-hidden="true">
      <canvas ref={canvasRef} className="r11-patch-canvas" />
    </div>
  );
}
