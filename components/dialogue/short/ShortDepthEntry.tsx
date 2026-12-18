"use client";

/* The single swap point for the depth entry on /dialogue/short (accordion C is the default, lib/dialogue/acc.ts). Every figure and every #ask answer
   gets its depth entry from this component only, so another entry replaces it with one import.
   Three forms. "split": a stacked bar on top, then one legend row per side (swatch, label, count, chevron); each row and its bar segment are one
   target. "rows": no stacked bar; each row is one button with label, count and chevron on line 1 and its own bar track on line 2 (ranked asks,
   groups, badge preference), or line 1 alone when the row has no bar (the thin answer). "flat": one open tray with no row above it (the quotes answer).
   One side or row is open at a time, its tray renders directly under it, Escape closes it and returns focus to its row. `pinTitle` draws the finding
   sentence (and the stacked bar) as one sticky header, for figures whose thread scrolls (the clip walkthrough, #ask). Styles live in short.css,
   scoped to .dlg-short. ?acc=a (the r1213 look) draws the split form with no tray wrapper; ?acc=b adds the tray. */

import { Fragment, useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { chartBarFill, chartBarTone } from "@/components/dialogue/product/chart/chartSpec";
import { useAcc } from "@/lib/dialogue/acc";
import { ChevronDownIcon, ChevronUpIcon } from "@/components/dialogue/product/icons";

/** `proposal`: the label is new copy on the page (data-copy-status). */
export type DepthSegment = { id: string; label: string; value: number; focal?: boolean; remainder?: boolean; proposal?: boolean };
/** A row of the rows form. `fill` (0 to 1) draws the row's own bar; left out, the row is line 1 only. */
export type DepthRow = { id: string; label: string; proposal?: boolean; display: string; fill?: number; focal?: boolean; secondary?: boolean; remainder?: boolean };

export type ShortDepthEntryProps = {
  form?: "split" | "rows" | "flat";
  /** split */
  segments?: DepthSegment[];
  total?: number;
  /** rows */
  rows?: DepthRow[];
  openId: string | null;
  onOpenChange(id: string | null): void;
  /** The tray's content for a row (flat form: called with "flat"). */
  renderSample(id: string): ReactNode;
  /** The live walkthroughs only: a data-target on each row (by side id), so the flow cursor can hover and press it. Left out, no attribute. */
  flowTargets?: Record<string, string>;
  /** Drawn between the header and the rows (the thin answer's flag). */
  lead?: ReactNode;
  /** The finding sentence. Given, it is drawn here, pinned with the bar (split) at the top of the scrolling thread, and the card must not draw its own title. */
  pinTitle?: ReactNode;
};

export default function ShortDepthEntry({ form = "split", segments = [], total = 0, rows: rowItems = [], openId, onOpenChange, renderSample, flowTargets, pinTitle, lead }: ShortDepthEntryProps) {
  const acc = useAcc();
  const uid = useId();
  const rowEls = useRef(new Map<string, HTMLButtonElement>());
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [pressId, setPressId] = useState<string | null>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  // The pinned header gets a hairline once it is stuck under the top of the scrolling thread.
  useEffect(() => {
    const pin = pinRef.current;
    const sc = pin?.closest<HTMLElement>(".dp-study-chat__scroll, .dlg-stage__body");
    if (!pin || !sc) return;
    const measure = () => setStuck(pin.getBoundingClientRect().top <= sc.getBoundingClientRect().top + 0.5);
    measure();
    sc.addEventListener("scroll", measure, { passive: true });
    return () => sc.removeEventListener("scroll", measure);
  }, [pinTitle]);

  const focusRow = (id: string) => rowEls.current.get(id)?.focus({ preventScroll: true });
  const toggle = (id: string) => {
    const closing = openId === id;
    onOpenChange(closing ? null : id);
    if (closing) focusRow(id);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !openId) return;
    e.stopPropagation();
    focusRow(openId);
    onOpenChange(null);
  };
  const panelId = (id: string) => `${uid}-${id}`;
  /* Hover and press tint the row and its segment together. Touch never sets hover, so no tint sticks after a tap. */
  const target = (id: string) => ({
    "data-side-id": id,
    "data-hover": hoverId === id ? "" : undefined,
    "data-press": pressId === id ? "" : undefined,
    "aria-expanded": openId === id,
    "aria-controls": panelId(id),
    onClick: () => toggle(id),
    onPointerEnter: (e: PointerEvent) => { if (e.pointerType === "mouse") setHoverId(id); },
    onPointerLeave: () => { setHoverId(null); setPressId(null); },
    onPointerDown: () => setPressId(id),
    onPointerUp: () => setPressId(null),
    onPointerCancel: () => setPressId(null),
  });
  const refFor = (id: string) => (el: HTMLButtonElement | null) => { if (el) rowEls.current.set(id, el); else rowEls.current.delete(id); };
  const chev = (id: string) => <span className="dlg-depth-entry__chev" aria-hidden>{openId === id ? <ChevronUpIcon /> : <ChevronDownIcon />}</span>;
  const sample = (id: string) => (openId === id ? <div className="dlg-depth-entry__sample dlg-live__sample" id={panelId(id)}>{renderSample(id)}</div> : null);

  const bar = form === "split" ? (
    <div className="dlg-live__bar">
      <div className="dp-chart-root dp-chart-stack" data-segments={segments.length}>
        <div className="dp-chart-stack__bar">
          {segments.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className="dp-chart-stack__seg dlg-depth-entry__seg"
              data-focal={s.focal ? "" : undefined}
              data-index={i}
              data-tone={chartBarTone(i, s.focal, s.remainder)}
              style={{ width: `${(s.value / total) * 100}%` }}
              /* The row is the keyboard stop; the segment is the same target for a pointer. */
              tabIndex={-1}
              aria-label={`${s.label}, ${s.value} of ${total}`}
              {...target(s.id)}
            />
          ))}
        </div>
      </div>
    </div>
  ) : null;

  const head = pinTitle ? (
    <div className="dlg-depth-pin" ref={pinRef} data-stuck={stuck ? "" : undefined}>
      <p className="dp-chart-title" data-annotate-part="chart-title">{pinTitle}</p>
      {bar}
    </div>
  ) : bar;

  return (
    <div className="dlg-depth-entry" data-form={form} data-c={acc === "c" || form !== "split" ? "" : undefined} data-pinned={pinTitle ? "" : undefined} onKeyDown={onKeyDown}>
      {head}
      {lead}
      <div className="dlg-depth-entry__rows">
        {form === "split"
          ? segments.map((s, i) => (
              <Tray key={s.id} tray={acc !== "a"} open={openId === s.id}>
                <button
                  type="button"
                  className="dlg-depth-entry__row"
                  ref={refFor(s.id)}
                  data-target={flowTargets?.[s.id]}
                  {...target(s.id)}
                >
                  <span className="dp-chart-stack__swatch dlg-depth-entry__swatch" data-focal={s.focal ? "" : undefined} data-index={i} data-tone={chartBarTone(i, s.focal, s.remainder)} aria-hidden />
                  <span className="dlg-depth-entry__label" data-copy-status={s.proposal ? "proposal" : undefined}>{s.label}</span>
                  <span className="dlg-depth-entry__count">{s.value}</span>
                  {chev(s.id)}
                </button>
                {sample(s.id)}
              </Tray>
            ))
          : form === "rows"
            ? rowItems.map((r, i) => (
                <Tray key={r.id} tray open={openId === r.id}>
                  <button
                    type="button"
                    className={["dlg-depth-entry__row", r.fill === undefined ? "" : "dlg-depth-entry__row--bar"].filter(Boolean).join(" ")}
                    ref={refFor(r.id)}
                    data-target={flowTargets?.[r.id]}
                    {...target(r.id)}
                  >
                    <span className="dlg-depth-entry__label" data-copy-status={r.proposal ? "proposal" : undefined}>{r.label}</span>
                    <span className="dlg-depth-entry__count">{r.display}</span>
                    {chev(r.id)}
                    {r.fill === undefined ? null : (
                      <span className="dp-chart-bars__track dlg-depth-entry__track" aria-hidden>
                        <span
                          className="dp-chart-bars__bar dlg-depth-entry__fill"
                          data-tone={chartBarTone(i, r.focal, r.remainder)}
                          style={{ width: `${Math.max(0, Math.min(1, r.fill)) * 100}%`, ["--row-fill" as string]: chartBarFill(i, r.focal, r.secondary, r.remainder) }}
                        />
                      </span>
                    )}
                  </button>
                  {sample(r.id)}
                </Tray>
              ))
            : (
                <div className="dlg-depth-entry__tray" data-open data-flat>
                  <div className="dlg-depth-entry__sample dlg-live__sample">{renderSample("flat")}</div>
                </div>
              )}
      </div>
    </div>
  );
}

/** Option a: no wrapper (the row and its sample are siblings, as approved). Options b and c: one quiet tray around them. */
function Tray({ tray, open, children }: { tray: boolean; open: boolean; children: ReactNode }) {
  return tray ? <div className="dlg-depth-entry__tray" data-open={open ? "" : undefined}>{children}</div> : <Fragment>{children}</Fragment>;
}
