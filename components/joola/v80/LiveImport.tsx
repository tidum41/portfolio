"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { DESKTOP_W, Frame, type FrameHead, type Rect, type Shot, type View } from "@/components/joola/v35/Frame";
import "./live-import.css";

/*
 * t521 S3 (Decision 1.2 Final): the real import dialog, live. The card is the normal Frame with the poster (a capture of the
 * same dialog, same state), so first paint, caption and the leader are exactly any other figure's. On a desktop that allows
 * motion, when the card is within about one viewport, the prototype's own CsvImportDialog (public/joola-proto/embed.html,
 * built by bot-scripts/joola/embed) is mounted over the card's picture area at the poster's own scale, and shows once it
 * reports "ready". Below 1024px, with reduced motion, or with Save-Data, nothing is requested: the poster is the card and
 * FigureZoom's lightbox stays as it is for every other figure.
 */

const EMBED = "/joola-proto/embed.html";
/* The embed lays out like a desktop window (the prototype's own breakpoints need it); the card shows the crop region of it. */
const VIEW_W = 1440;
const VIEW_H = 1100;
/* cap-import trims 3 device px (1 CSS px) off every edge of the dialog, so poster unit u is dialog CSS px u / 2 + 1. */
const TRIM = 1;
const MIN_W = 1024;

type Box = { left: number; top: number; width: number; height: number; scale: number; radius: number; nx: number; ny: number };

/** Mounts the embed once the figure is near the viewport; reports whether this visitor gets the live card at all. */
function useLiveGate(ref: React.RefObject<HTMLElement | null>) {
  const [allowed, setAllowed] = useState(false);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const wide = window.matchMedia(`(min-width: ${MIN_W}px)`);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const update = () => setAllowed(wide.matches && !calm.matches && !conn?.saveData);
    update();
    wide.addEventListener("change", update);
    calm.addEventListener("change", update);
    return () => {
      wide.removeEventListener("change", update);
      calm.removeEventListener("change", update);
    };
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!allowed || !el || near) return;
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setNear(true), { rootMargin: "100% 0px 100% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, allowed, near]);
  return allowed && near;
}

export default function LiveImport({ shot, head, d }: { shot: Shot; head?: FrameHead; d: View & { crop: Rect } }) {
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const mount = useLiveGate(root);
  const [ready, setReady] = useState(false);
  const [flagged, setFlagged] = useState(true);
  const [changed, setChanged] = useState(false);
  const [run, setRun] = useState(0);
  const [box, setBox] = useState<Box | null>(null);

  const [cx, cy, cw, ch] = d.crop;
  const winW = cw / 2;
  const src = `${EMBED}?ox=${cx / 2 + TRIM}&oy=${cy / 2 + TRIM}`;

  /* The picture area of the card (inside its 1px edge), measured relative to this wrapper. The card scales with the column, so it is re-measured. */
  const measure = useCallback(() => {
    const host = root.current;
    const card = host?.querySelector<HTMLElement>(".jf-ui");
    if (!host || !card) return;
    const h = host.getBoundingClientRect();
    const c = card.getBoundingClientRect();
    if (!c.width) return;
    const k = c.width / DESKTOP_W; /* the card's 1px edge at the column's scale */
    const width = c.width - 2 * k;
    /* Chrome paints an iframe on a whole CSS pixel (the poster is not held to that), so the leftover fraction goes into the
       transform. This closes most of the gap; at some positions one device pixel remains. */
    const x = c.left + window.scrollX + k;
    const y = c.top + window.scrollY + k;
    setBox({ left: c.left - h.left + k, top: c.top - h.top + k, width, height: c.height - 2 * k, scale: width / winW, radius: 7 * k, nx: x - Math.round(x), ny: y - Math.round(y) });
  }, [winW]);
  useLayoutEffect(() => {
    if (!mount) return;
    measure();
    const host = root.current;
    const card = host?.querySelector<HTMLElement>(".jf-ui");
    if (!host || !card || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    ro.observe(card);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [mount, measure]);

  useEffect(() => {
    if (!mount) return;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      const m = e.data as { source?: string; type?: string; flagged?: boolean } | null;
      if (m?.source !== "joola-embed") return;
      if (m.type === "ready") {
        measure(); /* the page may have moved since mount (images above, the intro) without resizing this card */
        setFlagged(m.flagged !== false);
        setReady(true);
      } else if (m.type === "state") {
        setFlagged(m.flagged !== false);
        /* The sheet opens flagged, so only a resolve is the reader's first change (Reset then stays through an Undo). */
        if (m.flagged === false) setChanged(true);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [mount, run, measure]);

  /* Below the gate again (a resize under 1024px): back to the poster and the lightbox. */
  useEffect(() => {
    if (!mount) {
      setReady(false);
      setChanged(false);
      setFlagged(true);
    }
  }, [mount]);

  const reset = () => {
    setReady(false);
    setChanged(false);
    setFlagged(true);
    setRun((n) => n + 1);
  };

  const live = mount && ready;
  const layer = box
    ? ({ left: box.left, top: box.top, width: box.width, height: box.height, borderRadius: box.radius } as CSSProperties)
    : undefined;
  return (
    <div ref={root} className="jv-live" data-live={live ? "on" : "off"} data-flagged={flagged ? "true" : "false"}>
      <Frame shot={shot} head={head} d={d} />
      {mount && box ? (
        <div className={`jv-live__layer${ready ? " is-ready" : ""}`} style={layer}>
          <div className="jv-live__clip" style={{ borderRadius: box.radius }}>
            <iframe
              key={run}
              ref={frame}
              className="jv-live__frame"
              src={src}
              title="Interactive import preview from the prototype. Choose Use 36 or Keep 3,600."
              loading="lazy"
              width={VIEW_W}
              height={VIEW_H}
              style={{ transform: `translate(${box.nx}px, ${box.ny}px) scale(${box.scale})` }}
            />
          </div>
        </div>
      ) : null}
      {live && changed ? (
        <button type="button" className="jv-live__reset" aria-label="Reset" onClick={reset}>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
            <path d="M3 8a5 5 0 1 0 1.6-3.7M3 2.5v3h3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      ) : null}
    </div>
  );
}
