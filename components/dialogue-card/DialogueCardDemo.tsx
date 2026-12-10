"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { dialogueDmSans } from "@/components/dialogueProductFonts";
import OsCursor, { CURSOR_HOTSPOT, CURSOR_SIZE } from "./OsCursor";
import {
  CONFIDENCE_MAX,
  CONFIDENCE_NOTE,
  CONFIDENCE_ROWS,
  CONFIDENCE_TICKS,
  CONFIDENCE_TITLE,
  FINDING,
  PEOPLE,
  SEGMENTS,
  TOTAL,
  type People,
} from "./data";
import {
  RISE_PX,
  STATIC_FRAME_MS,
  frameAt,
  loopLength,
  type CursorAnchor,
  type DialogueCardFrame,
  type DialogueCardScenes,
} from "./timeline";
import "./dialogue-card.css";

/** The one switch for the homepage: "a" is the hero, "ab" adds the dot plot. */
export const DIALOGUE_CARD_SCENES: DialogueCardScenes = "a";

const PANEL_WIDTH = 448;
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

type Props = {
  /** Shell gate: media playing, grid active and the lock panel closed. */
  playing: boolean;
  scenes?: DialogueCardScenes;
  /** Dev scrub: render exactly this loop time; the clock never runs. */
  timeMs?: number | null;
};

type Point = { x: number; y: number };
type Box = { x: number; y: number; w: number; h: number };
/** Cursor targets in panel px, before scale. */
type Geometry = {
  anchors: Record<CursorAnchor, Point>;
  bar: Box;
  dot: Box | null;
  cursorSize: number;
};

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Marks the card's animation frame callbacks so the gate script can count them. */
function cardFrame(callback: FrameRequestCallback): number {
  return requestAnimationFrame(Object.assign(callback, { dlgCard: true }));
}

function setAttr(el: Element, name: string, value: string | null) {
  if (value === null) {
    if (el.hasAttribute(name)) el.removeAttribute(name);
  } else if (el.getAttribute(name) !== value) {
    el.setAttribute(name, value);
  }
}

const written = new WeakMap<HTMLElement, { opacity?: string; transform?: string }>();

/** Writes a style only when it changed since the last frame. */
function setStyle(el: HTMLElement, prop: "opacity" | "transform", value: string) {
  let last = written.get(el);
  if (!last) written.set(el, (last = {}));
  if (last[prop] === value) return;
  last[prop] = value;
  el.style[prop] = value;
}

const num = (n: number) => String(Math.round(n * 1000) / 1000);

function setFade(el: HTMLElement, opacity: number, y: number) {
  setStyle(el, "opacity", opacity >= 1 ? "" : num(opacity));
  setStyle(el, "transform", Math.abs(y) < 0.001 ? "" : `translateY(${num(y)}px)`);
}

/** A box in the panel's layout units, so the scale transform cannot skew it. */
function boxIn(panel: HTMLElement, el: HTMLElement): Box {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== panel) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

/* Fallback for engines that skip the CSS tan(atan2()) scale (the @supports
   block): if the panel still renders at full size in a stage too narrow for
   it, set the same clamped ratio inline. Engines where the CSS works never
   reach the write, so the server-rendered scale stays the source of truth. */
function fitScaleFallback(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>(".dlg-card__stage");
  const scaler = root.querySelector<HTMLElement>(".dlg-card__scale");
  if (!stage || !scaler || scaler.offsetWidth === 0) return;
  const want = Math.min(1, Math.max(0.4, (stage.clientWidth - 48) / PANEL_WIDTH));
  const have = scaler.getBoundingClientRect().width / scaler.offsetWidth;
  if (Math.abs(have - want) > 0.01) scaler.style.setProperty("--dlg-card-scale", String(want));
}

function measure(root: HTMLElement): Geometry | null {
  const q = (selector: string) => root.querySelector<HTMLElement>(selector);
  const stage = q(".dlg-card__stage");
  const panel = q(".dlg-card__panel");
  const bar = q(".dp-chart-stack__bar");
  const friday = q(".dp-chart-stack__seg[data-focal]");
  const unsure = q(".dp-chart-stack__seg:not([data-focal])");
  if (!stage || !panel || !bar || !friday || !unsure || panel.offsetWidth === 0) return null;

  const scale = panel.getBoundingClientRect().width / panel.offsetWidth || 1;
  const offX = (stage.clientWidth / scale + PANEL_WIDTH) / 2 + 12;
  /* The hotspot lands at the segment's centre x, a tenth of the way down.
     Offsets round to whole px and segment widths are fractional, so the
     segment is read from its rect, relative to the bar. */
  const barBox = boxIn(panel, bar);
  const barRect = bar.getBoundingClientRect();
  const target = (el: HTMLElement): Point => {
    const r = el.getBoundingClientRect();
    return {
      x: barBox.x + (r.left - barRect.left + r.width / 2) / scale,
      y: barBox.y + (r.top - barRect.top + r.height * 0.1) / scale,
    };
  };
  const u = target(unsure);
  const dotEl = q(".dp-chart-dots__dot--focal");
  const dotBox = dotEl ? boxIn(panel, dotEl) : null;
  const dot = dotBox ? { x: dotBox.x - 4, y: dotBox.y - 4, w: dotBox.w + 8, h: dotBox.h + 8 } : null;
  const n = dotBox ? { x: dotBox.x + dotBox.w / 2, y: dotBox.y + dotBox.h / 2 } : u;

  return {
    anchors: {
      unsure: u,
      friday: target(friday),
      new: n,
      "off-a": { x: offX, y: u.y + 110 },
      "off-b": { x: offX, y: n.y + 110 },
    },
    bar: barBox,
    dot,
    /* A constant CURSOR_SIZE on screen, whatever the panel's scale. */
    cursorSize: CURSOR_SIZE / scale,
  };
}

function paintCursor(el: HTMLElement, frame: DialogueCardFrame, geometry: Geometry | null) {
  const c = frame.cursor;
  if (!c || !geometry) {
    setAttr(el, "hidden", "");
    setAttr(el, "data-down", null);
    return;
  }
  const from = geometry.anchors[c.from];
  const to = geometry.anchors[c.to];
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const bow = Math.sin(Math.PI * c.p) * c.bow;
  const x = from.x + dx * c.p - dy * bow;
  const y = from.y + dy * c.p + dx * bow;
  /* Hand over anything clickable: the whole bar box, or the dot plus 4px. */
  const box = c.from === "new" || c.to === "new" ? geometry.dot : geometry.bar;
  const inside = !!box && x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
  const glyph = inside ? "hand" : "arrow";
  /* Panel px per hotspot unit. */
  const unit = geometry.cursorSize / CURSOR_SIZE;
  const [hotX, hotY] = CURSOR_HOTSPOT[glyph];
  setAttr(el, "data-glyph", glyph);
  setAttr(el, "data-down", c.down ? "" : null);
  setStyle(el, "transform", `translate(${num(x - hotX * unit)}px, ${num(y - hotY * unit)}px)`);
  setAttr(el, "hidden", null);
}

/** Writes one frame to the DOM. Playback never re-renders React. */
function paint(root: HTMLElement, frame: DialogueCardFrame, geometry: Geometry | null, cursor: boolean) {
  const q = (selector: string) => root.querySelector<HTMLElement>(selector);

  setAttr(root, "data-scene", frame.scene);
  setAttr(root, "data-side", frame.side);

  const bar = q(".dlg-live__bar");
  if (bar) {
    setAttr(bar, "data-side", frame.side);
    setAttr(bar, "data-hover", frame.hover);
    setAttr(bar, "data-press", frame.press);
  }

  const swap = q(".dlg-thumb__swap");
  if (swap) setAttr(swap, "data-people", frame.people);
  root.querySelectorAll<HTMLElement>(".dlg-card__people").forEach((set) => {
    const active = set.dataset.set === frame.people;
    const clear = active ? frame.clear : 0;
    const parts = [
      [set.querySelector<HTMLElement>(".dlg-thumb__sources"), active ? frame.chips : 1],
      [set.querySelector<HTMLElement>(".dlg-thumb__quote"), active ? frame.quote : 1],
    ] as const;
    for (const [el, enter] of parts) {
      if (!el) continue;
      /* The entrance rises in; the clear is the same path played backwards. */
      if (clear > 0) setFade(el, 1 - clear, RISE_PX * clear);
      else setFade(el, enter, RISE_PX * (1 - enter));
    }
  });

  const bodyA = q('.dlg-card__body[data-body="a"]');
  if (bodyA) setFade(bodyA, frame.bodyA.opacity, frame.bodyA.y);

  const bodyB = q('.dlg-card__body[data-body="b"]');
  if (bodyB) {
    setFade(bodyB, frame.bodyB.opacity, frame.bodyB.y);
    setAttr(bodyB, "data-hover", frame.dotHover ? "new" : null);
    bodyB.querySelectorAll<HTMLElement>(".dlg-card__dot-track").forEach((track, i) => {
      const dot = frame.dots[i];
      const share = CONFIDENCE_ROWS[i].value / CONFIDENCE_MAX;
      setStyle(track, "transform", `translateX(${num(-share * (1 - dot.travel) * 100)}%)`);
      setStyle(track, "opacity", num(dot.opacity));
    });
    bodyB.querySelectorAll<HTMLElement>("[data-row-value]").forEach((el) => {
      setStyle(el, "opacity", num(frame.dots[Number(el.dataset.rowValue)].value));
    });
  }

  const pointer = q(".dlg-card__cursor");
  if (pointer) paintCursor(pointer, cursor ? frame : { ...frame, cursor: null }, geometry);
}

/** Clip length from a "mm:ss–mm:ss" range. */
function clipLength(range: string) {
  const seconds = (t: string) => t.split(":").reduce((a, n) => a * 60 + Number(n), 0);
  const [a, z] = range.split("–").map(seconds);
  const s = z - a;
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function Waveform() {
  return (
    <svg
      className="dp-clip-quote__icon"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 10v3M6 6v11M10 3v18M14 8v7M18 5v13M22 10v3" />
    </svg>
  );
}

function Pill({ name, time, selected }: { name: string; time?: string; selected?: boolean }) {
  return (
    <span className={selected ? "dp-source-pill dp-source-pill--selected" : "dp-source-pill"}>
      <span className="dp-source-pill__name">{name}</span>
      {time ? <span className="dp-source-pill__time">{time}</span> : null}
    </span>
  );
}

function PeopleSet({ people }: { people: People }) {
  const { lead, second, count, side } = people;
  return (
    <div className="dlg-card__people" data-set={side}>
      <div className="dp-sources dlg-thumb__sources">
        <Pill name={lead.name} time={lead.time.split("–")[0]} selected />
        <Pill name={second.name} time={second.time} />
        <Pill name={`+${count - 2} more`} />
      </div>
      <div className="dp-clip-quotes dlg-thumb__quote">
        <div className="dp-clip-quote">
          <p className="dp-clip-quote__who">
            <Waveform />
            <span className="dp-clip-quote__name">{lead.name}</span>
            <span className="dp-clip-quote__time">{lead.time}</span>
            <span className="dlg-thumb__dur">{clipLength(lead.time)}</span>
          </p>
          <p className="dp-clip-quote__text">{lead.quote}</p>
        </div>
      </div>
    </div>
  );
}

function StackedBarScene() {
  return (
    <div className="dp-chart-viz-card__inner dlg-card__body" data-body="a">
      <p className="dp-chart-title">{FINDING}</p>
      <div className="dlg-live__bar dlg-thumb__bar" data-side="none">
        <div className="dp-chart-root dp-chart-stack" data-segments={SEGMENTS.length}>
          <div className="dp-chart-stack__bar">
            {SEGMENTS.map((seg, i) => (
              <span
                key={seg.side}
                className="dp-chart-stack__seg"
                data-focal={seg.focal ? "" : undefined}
                data-index={i}
                data-tone={seg.tone}
                style={{ width: `${(seg.value / TOTAL) * 100}%` }}
              />
            ))}
          </div>
          <div className="dp-chart-stack__lanes">
            {SEGMENTS.map((seg, i) => (
              <span key={seg.side} className="dp-chart-stack__lane" data-focal={seg.focal ? "" : undefined}>
                <span
                  className="dp-chart-stack__swatch"
                  data-focal={seg.focal ? "" : undefined}
                  data-index={i}
                  data-tone={seg.tone}
                />
                <span className="dp-chart-stack__lane-label">{seg.label}</span>
                <span className="dp-chart-stack__lane-value">
                  <span className="dp-chart-stack__lane-count">{seg.value}</span>
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
      {/* Always holds its height, so opening a side moves nothing. */}
      <div className="dlg-thumb__swap" data-people="none">
        {PEOPLE.map((people) => (
          <PeopleSet key={people.side} people={people} />
        ))}
      </div>
    </div>
  );
}

const axisAt = (value: number) => `${(value / CONFIDENCE_MAX) * 100}%`;

function DotPlotScene() {
  return (
    <div className="dp-chart-viz-card__inner dlg-card__body" data-body="b" style={{ opacity: 0 }}>
      <p className="dp-chart-title">{CONFIDENCE_TITLE}</p>
      <div className="dp-chart-root dp-chart-dots dp-chart-dots--detail">
        {CONFIDENCE_ROWS.map((row, i) => (
          <div key={row.label} className="dp-chart-dots__row" data-row={row.focal ? "new" : "repeat"}>
            <span className="dp-chart-dots__label">{row.label}</span>
            <div className="dp-chart-dots__plot">
              {CONFIDENCE_TICKS.map((t) => (
                <span key={t} className="dp-chart-dots__grid" style={{ left: axisAt(t) }} />
              ))}
              <span className="dlg-card__dot-track">
                <span
                  className={row.focal ? "dp-chart-dots__dot dp-chart-dots__dot--focal" : "dp-chart-dots__dot"}
                  style={{ left: axisAt(row.value) }}
                />
              </span>
            </div>
            <span
              className={row.focal ? "dp-chart-dots__value dp-chart-dots__value--focal" : "dp-chart-dots__value"}
              data-row-value={i}
            >
              {row.value}
            </span>
            <span className="dp-chart-dots__detail" data-row-value={i}>
              {row.detail}
            </span>
          </div>
        ))}
        <div className="dp-chart-dots__row dp-chart-dots__row--axis">
          <span className="dp-chart-dots__label" />
          <div className="dp-chart-dots__plot dp-chart-dots__plot--axis">
            {CONFIDENCE_TICKS.map((t) => (
              <span key={t} className="dp-chart-dots__tick" style={{ left: axisAt(t) }}>
                {t}
              </span>
            ))}
          </div>
          <span className="dp-chart-dots__value" />
          <span className="dp-chart-dots__detail" />
        </div>
      </div>
      <p className="dp-chart-bars__note">{CONFIDENCE_NOTE}</p>
    </div>
  );
}

/**
 * The Dialogue card media: an answer card whose bar a demo cursor opens, one
 * side and then the other. Decorative; the card's trigger carries the name.
 */
export default function DialogueCardDemo({ playing, scenes = DIALOGUE_CARD_SCENES, timeMs = null }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const geometryRef = useRef<Geometry | null>(null);
  const lastRef = useRef<{ frame: DialogueCardFrame; cursor: boolean } | null>(null);
  const [inView, setInView] = useState(false);
  const [pageHidden, setPageHidden] = useState(false);
  const [reduced, setReduced] = useState(prefersReducedMotion);
  const run = playing && inView && !pageHidden && !reduced && timeMs == null;

  const show = useCallback((frame: DialogueCardFrame, cursor = true) => {
    const root = rootRef.current;
    if (!root) return;
    lastRef.current = { frame, cursor };
    if (!geometryRef.current) geometryRef.current = measure(root);
    paint(root, frame, geometryRef.current, cursor);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver((entries) => setInView(entries[entries.length - 1].isIntersecting), {
      threshold: 0,
    });
    io.observe(root);

    const onVisibility = () => setPageHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);

    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => setReduced(query.matches);
    onMotion();
    query.addEventListener("change", onMotion);

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      query.removeEventListener("change", onMotion);
    };
  }, []);

  /* Cursor geometry only; the scale itself is pure CSS. */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let alive = true;
    const remeasure = () => {
      if (!alive) return;
      fitScaleFallback(root);
      geometryRef.current = measure(root);
      const last = lastRef.current;
      if (last) paint(root, last.frame, geometryRef.current, last.cursor);
    };
    const ro = new ResizeObserver(remeasure);
    ro.observe(root);
    void document.fonts?.ready.then(remeasure);
    return () => {
      alive = false;
      ro.disconnect();
    };
  }, [scenes]);

  useIsoLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    geometryRef.current = measure(root);
    setAttr(root, "data-playing", String(run));
    setAttr(root, "data-scrub", timeMs != null ? "" : null);
    setAttr(root, "data-static", timeMs == null && reduced ? "" : null);

    if (timeMs != null) {
      setAttr(root, "data-t", String(Math.round(timeMs)));
      show(frameAt(timeMs, scenes));
      return;
    }
    if (reduced) {
      setAttr(root, "data-t", String(STATIC_FRAME_MS));
      show(frameAt(STATIC_FRAME_MS, "a"), false);
      return;
    }
    if (!run) {
      /* Snap back to the poster with transitions off for this one commit. */
      setAttr(root, "data-instant", "");
      setAttr(root, "data-t", "0");
      show(frameAt(0, scenes));
      void root.offsetWidth;
      const id = cardFrame(() => root.removeAttribute("data-instant"));
      return () => {
        cancelAnimationFrame(id);
        root.removeAttribute("data-instant");
      };
    }

    const total = loopLength(scenes);
    let epoch: number | null = null;
    let stamped = -Infinity;
    let id = 0;
    const tick = (now: number) => {
      if (epoch === null) epoch = now;
      const t = (now - epoch) % total;
      show(frameAt(t, scenes));
      if (now - stamped >= 100) {
        stamped = now;
        setAttr(root, "data-t", String(Math.round(t / 10) * 10));
      }
      id = cardFrame(tick);
    };
    setAttr(root, "data-t", "0");
    id = cardFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [run, reduced, timeMs, scenes, show]);

  return (
    <div
      ref={rootRef}
      className={`dlg-card ${dialogueDmSans.variable}`}
      data-scene="a"
      data-side="none"
      data-copy-status="proposal"
      aria-hidden="true"
    >
      <div className="dlg-card__stage">
        <div className="dlg-card__scale">
          <div className={`dlg-card__panel dialogue-product-root ${dialogueDmSans.className}`}>
            <div className="dp-chart-root dp-chart-viz-card">
              <StackedBarScene />
              {scenes === "ab" ? <DotPlotScene /> : null}
            </div>
          </div>
          <div className="dlg-card__cursor" data-glyph="arrow" hidden>
            <OsCursor />
          </div>
        </div>
      </div>
    </div>
  );
}
