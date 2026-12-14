"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import type { Ann, Rect } from "@/components/joola/v35/Frame";
import "./ann-layer.css";

/*
 * t545: annotation leaders and dashed outlines, measured and drawn in real CSS px outside the scaled figure.
 * Inside the zoomed (or transformed) canvas a figure only marks the target point (AnnTarget) and its card (data-ann-card),
 * and the box of each outline (.jf-ann-o, Frame.tsx AnnOutlineTargets).
 * AnnLayer, an unscaled sibling of .jf-fit__scale, reads those rects and draws each leader as ONE path (run, r8 quarter,
 * stem, apex, then the two chevron arms), so no engine's zoom rounding can open a seam. Only the outline corner radius scales
 * with the figure (as the card radius does); strokes, dashes and leaders do not. t549 (pt549u): under figure scale 0.6 (phones) outlines are 1px with 3/2.5 dashes; desktop 1.5px with 4/3.
 */

/* Real CSS px. The ink stops GAP short of the target (apex = GAP + half the stroke). */
const HW = 0.75, GAP = 5, ARM = 4.5, R = 8, RUN = 18, OFF = 14, LABEL_X = 23.2, LABEL_DY = 10.91;
/* A down leader's locked stem, apex to run (v54 L1b): its tip sits on the card's top edge, so 14px off the card alone would leave no stem. */
const DOWN_STEM = 18;
/* t549: with the label at its 12px floor (phones) the stem is 13.5 (R8 arc + 5.5 straight; arms stay ~2px clear), so the zone above the card stays within the pre-t545 pad. */
const DOWN_STEM_PHONE = 13.5;
/* Two labels on one line need this much ground between them. */
const GUTTER = 8;
/* Changes under this are measuring noise; ignoring them keeps ResizeObserver from looping. */
const EPS = 0.25;

type Dir = "up" | "down";
type TargetData = { readonly dir: Dir; readonly flip: boolean; readonly label: string };
type Leader = {
  readonly dir: Dir;
  readonly side: "right" | "left";
  readonly label: string;
  readonly d: string;
  readonly tx: number;
  readonly ty: number;
  readonly apex: number;
  readonly pos: CSSProperties;
};
type Outline = { readonly x: number; readonly y: number; readonly w: number; readonly h: number; readonly r: number };
type Drawing = { readonly w: number; readonly h: number; readonly thin: boolean; readonly leaders: readonly Leader[]; readonly outlines: readonly Outline[] };

const pct = (n: number, of: number) => `${(n / of) * 100}%`;
const num = (n: number) => +n.toFixed(2);

/** The only leader thing inside the canvas: a zero-size mark on the target, placed from the crop (shot px). */
export function AnnTarget({ ann, crop }: { ann: Ann; crop: Rect }) {
  const [cx, cy, cw, ch] = crop;
  const data: TargetData = { dir: ann.dir, flip: !!ann.flip, label: ann.label };
  return <span className="jf-ann-t" aria-hidden="true" data-ann={JSON.stringify(data)} data-ann-dir={ann.dir} style={{ left: pct(ann.x - cx, cw), top: pct(ann.tipY - cy, ch) }} />;
}

/* Body first (run, r8 quarter, stem to the apex), then the open chevron as one subpath. s: 1 run goes right, -1 left. v: 1 up leader, -1 down. */
function pathD(tx: number, apex: number, runY: number, s: number, v: number) {
  const sweep = (v > 0) === (s > 0) ? 1 : 0;
  return `M${num(tx + RUN * s)},${num(runY)}L${num(tx + R * s)},${num(runY)}A${R},${R} 0 0 ${sweep} ${num(tx)},${num(runY - R * v)}L${num(tx)},${num(apex)}`
    + `M${num(tx - ARM)},${num(apex + ARM * v)}L${num(tx)},${num(apex)}L${num(tx + ARM)},${num(apex + ARM * v)}`;
}

type Measured = { readonly drawing: Drawing; readonly roomT: number | null; readonly roomB: number | null };

/*
 * Read-only measure of one figure, in the layer's own px (the pinched lightbox transforms an ancestor, so rects are divided
 * by that scale). The canvas origin and scale come from .jf-fit__scale, which is outside the zoom; rects inside the canvas are
 * taken relative to the canvas rect and rescaled, because older WebKit reports them unzoomed inside a CSS-zoomed box.
 */
function measure(layer: HTMLElement, root: HTMLElement, ruler: HTMLElement): Measured | null {
  const scaleBox = root.querySelector<HTMLElement>(":scope > .jf-fit__scale");
  const canvas = scaleBox?.querySelector<HTMLElement>(":scope > .jf-fit__canvas");
  if (!scaleBox || !canvas) return null;
  const L = layer.getBoundingClientRect();
  const css = getComputedStyle(layer);
  const layerW = parseFloat(css.width), layerH = parseFloat(css.height);
  if (!L.width || !layerW || !layerH) return null;
  const ox = L.width / layerW, oy = L.height / layerH;
  const S = scaleBox.getBoundingClientRect(), C = canvas.getBoundingClientRect();
  if (!S.width || !C.width || !canvas.offsetWidth) return null;
  const k = S.width / ox / canvas.offsetWidth;
  const inner = S.width / C.width;
  const x0 = (S.left - L.left) / ox, y0 = (S.top - L.top) / oy;
  const X = (v: number) => x0 + ((v - C.left) * inner) / ox;
  const Y = (v: number) => y0 + ((v - C.top) * inner) / oy;

  const fs = num(Math.min(15, Math.max(12, 15 * k)));
  const lh = num((fs * 21) / 15);
  ruler.style.fontSize = `${fs}px`;
  ruler.style.lineHeight = `${lh}px`;

  const outlines = Array.from(canvas.querySelectorAll<HTMLElement>(".jf-ann-o")).map((el): Outline => {
    const b = el.getBoundingClientRect();
    return { x: num(X(b.left)), y: num(Y(b.top)), w: num((b.width * inner) / ox), h: num((b.height * inner) / oy), r: num(Number(el.dataset.r) * k) };
  }).filter((o) => o.w > 0 && o.h > 0);

  const items = Array.from(canvas.querySelectorAll<HTMLElement>(".jf-ann-t")).map((t) => {
    const data = JSON.parse(t.dataset.ann ?? "{}") as TargetData;
    const at = t.getBoundingClientRect();
    const card = (t.closest("[data-ann-card]") ?? t.parentElement ?? canvas).getBoundingClientRect();
    const tx = X(at.left), ty = Y(at.top), cardTop = Y(card.top), cardBottom = Y(card.bottom);
    const up = data.dir === "up";
    const v = up ? 1 : -1;
    const apex = ty + v * (GAP + HW);
    const runY = up ? cardBottom + OFF : Math.min(cardTop - OFF, apex - (fs <= 12 ? DOWN_STEM_PHONE : DOWN_STEM));

    /* Placement: the preferred side; mirror if only the other side holds the label on one line; else wrap on the roomier side. */
    ruler.textContent = data.label;
    ruler.style.whiteSpace = "nowrap";
    ruler.style.maxWidth = "none";
    const one = ruler.getBoundingClientRect().width / ox;
    const room = { right: layerW - (tx + LABEL_X), left: tx - LABEL_X };
    let side: "right" | "left" = data.flip ? "left" : "right";
    const other = side === "right" ? "left" : "right";
    if (one > room[side] && one <= room[other]) side = other;
    let width = one, lines = 1, max: number | undefined;
    if (one > room[side]) {
      if (room[other] > room[side]) side = other;
      max = Math.floor(room[side] * 100) / 100;
      ruler.style.whiteSpace = "normal";
      ruler.style.maxWidth = `${max}px`;
      const box = ruler.getBoundingClientRect();
      width = box.width / ox;
      lines = Math.max(1, Math.round(box.height / oy / lh));
    }
    const left = side === "right" ? tx + LABEL_X : tx - LABEL_X - width;
    return { data, up, v, tx, ty, apex, runY, side, lines, max, left, width, drop: 0, cardTop, cardBottom };
  });
  ruler.textContent = "";

  /* Labels on the same run line may not meet: the one whose tip is further right goes one line lower, with its run. */
  const placed: typeof items = [];
  for (const it of [...items].sort((a, b) => a.tx - b.tx)) {
    for (let guard = 0; guard < items.length; guard++) {
      const hit = placed.some((p) => p.up === it.up && Math.abs(p.runY + p.drop - (it.runY + it.drop)) < 0.5
        && it.left < p.left + p.width + GUTTER && p.left < it.left + it.width + GUTTER);
      if (!hit) break;
      it.drop += lh;
    }
    placed.push(it);
  }

  let roomT: number | null = null, roomB: number | null = null;
  const leaders = items.map((it): Leader => {
    /* A dropped label moves away from the card: down for an up leader, up for a down leader. */
    const runY = it.runY + it.v * it.drop;
    const top = runY - (LABEL_DY * fs) / 15 - (it.up ? 0 : (it.lines - 1) * lh);
    if (it.up) roomB = Math.max(roomB ?? 0, top + it.lines * lh - it.cardBottom);
    else roomT = Math.max(roomT ?? 0, it.cardTop - top);
    const pos: CSSProperties = {
      top: num(top), fontSize: fs, lineHeight: `${lh}px`,
      ...(it.side === "right" ? { left: num(it.tx + LABEL_X) } : { right: num(layerW - (it.tx - LABEL_X)), textAlign: "right" }),
      ...(it.max === undefined ? { whiteSpace: "nowrap" } : { whiteSpace: "normal", maxWidth: it.max }),
    };
    return { dir: it.data.dir, side: it.side, label: it.data.label, d: pathD(it.tx, it.apex, runY, it.side === "right" ? 1 : -1, it.v), tx: num(it.tx), ty: num(it.ty), apex: num(it.apex), pos };
  });
  return { drawing: { w: num(layerW), h: num(layerH), thin: k < 0.6, leaders, outlines }, roomT: roomT === null ? null : num(roomT), roomB: roomB === null ? null : num(roomB) };
}

/* Equal within the noise: same strings, numbers within EPS. */
function same(a: unknown, b: unknown): boolean {
  if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) <= EPS;
  if (typeof a === "string" && typeof b === "string") {
    if (a === b) return true;
    const re = /-?\d+(\.\d+)?/g;
    const x = a.match(re) ?? [], y = b.match(re) ?? [];
    return a.replace(re, "#") === b.replace(re, "#") && x.every((n, i) => Math.abs(Number(n) - Number(y[i])) <= EPS);
  }
  if (a && b && typeof a === "object" && typeof b === "object") {
    const ka = Object.keys(a), kb = Object.keys(b);
    return ka.length === kb.length && ka.every((key) => same((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]));
  }
  return a === b;
}

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** The overlay for one .jf-fit: rendered by FigureZoom after .jf-fit__scale, inline and in the lightbox. */
export default function AnnLayer({ fitRef }: { fitRef: RefObject<HTMLDivElement | null> }) {
  const layerRef = useRef<HTMLDivElement>(null);
  const rulerRef = useRef<HTMLSpanElement>(null);
  const [drawing, setDrawing] = useState<Drawing | null>(null);

  useIsoLayoutEffect(() => {
    const layer = layerRef.current, ruler = rulerRef.current;
    /* In a layout effect the parent's ref is not attached yet; the DOM parent is the same node. */
    const root = fitRef.current ?? (layer?.parentElement as HTMLDivElement | null);
    const canvas = root?.querySelector<HTMLElement>(":scope > .jf-fit__scale > .jf-fit__canvas");
    if (!layer || !ruler || !root || !canvas || !canvas.querySelector(".jf-ann-t, .jf-ann-o")) return;
    const frame = root.classList.contains("jf-fit--zoomed") ? null : root.closest<HTMLElement>(".jf-frame");
    const written: Record<string, number> = {};
    /* The label room, as .jf-fit padding (and the frame's top pad, t529). True when something moved. */
    const write = (name: "--jf-lead-t" | "--jf-lead-b", value: number | null) => {
      if (value === null || (name in written && Math.abs(written[name] - value) <= EPS)) return false;
      written[name] = value;
      root.style.setProperty(name, `${value}px`);
      if (name === "--jf-lead-t") frame?.style.setProperty(name, `${value}px`);
      return true;
    };
    let live = true;
    const run = () => {
      if (!live) return;
      let m = measure(layer, root, ruler);
      if (!m) return;
      const moved = [write("--jf-lead-t", m.roomT), write("--jf-lead-b", m.roomB)].some(Boolean);
      /* The padding just moved the canvas inside the layer: read once more. */
      if (moved) m = measure(layer, root, ruler) ?? m;
      const next = m.drawing;
      setDrawing((prev) => (prev && same(prev, next) ? prev : next));
    };
    run();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(run);
    ro?.observe(layer);
    ro?.observe(root);
    ro?.observe(canvas);
    void document.fonts?.ready.then(run);
    if (document.readyState !== "complete") window.addEventListener("load", run, { once: true });
    return () => {
      live = false;
      ro?.disconnect();
      window.removeEventListener("load", run);
    };
  }, [fitRef]);

  return (
    <div ref={layerRef} className="jf-ann-layer" data-ready={drawing ? "" : undefined} aria-hidden="true">
      <span ref={rulerRef} className="jf-ann-ruler" />
      {drawing?.outlines.length ? (
        <svg className="jf-ann-outlines" width={drawing.w} height={drawing.h} focusable="false">
          {drawing.outlines.map((o, i) => (
            <rect key={i} className="jf-ann-outline" x={o.x} y={o.y} width={o.w} height={o.h} rx={o.r} ry={o.r} fill="none" stroke="var(--ann-on-light)" strokeWidth={drawing.thin ? 1 : 1.5} strokeDasharray={drawing.thin ? "3 2.5" : "4 3"} strokeLinecap="butt" />
          ))}
        </svg>
      ) : null}
      {drawing?.leaders.map((l, i) => (
        <div key={i} className={`jf-leader jf-leader--${l.dir} jf-leader--${l.side}`} data-tx={l.tx} data-ty={l.ty} data-apex={l.apex}>
          <svg className="jf-leader__mark" data-annot="mark" data-lead="curve-chevron" width={drawing.w} height={drawing.h} focusable="false">
            <path className="jf-leader__path" d={l.d} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="jf-leader__label" data-annot="label" style={l.pos}>{l.label}</span>
        </div>
      ))}
    </div>
  );
}
