"use client";

/* The single swap point for the depth entry on /dialogue/short (C1 lane rows). The D1 figure and the ask demo's split
   answer both get their depth entry from this component only, so another entry replaces it with one import.
   The legend is the button: each row and its bar segment are one target, one side open at a time, and the open side's
   sample renders directly under its row. Styles live in short.css, scoped to .dlg-short.
   ?acc=b|c (lib/dialogue/acc.ts, data-acc on the .dlg-short root) wraps each row and its sample in one tray element; the rest of b and c is CSS and LiveSideSample. */

import { Fragment, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { chartBarTone } from "@/components/dialogue/product/chart/chartSpec";
import { useAcc } from "@/lib/dialogue/acc";
import { ChevronDownIcon, ChevronUpIcon } from "@/components/dialogue/product/icons";

export type ShortDepthEntryProps = {
  segments: { id: string; label: string; value: number; focal?: boolean; remainder?: boolean }[];
  total: number;
  openId: string | null;
  onOpenChange(id: string | null): void;
  renderSample(id: string): ReactNode;
  /** The live walkthroughs only: a data-target on each row (by side id), so the flow cursor can hover and press it. Left out, no attribute. */
  flowTargets?: Record<string, string>;
};

export default function ShortDepthEntry({ segments, total, openId, onOpenChange, renderSample, flowTargets }: ShortDepthEntryProps) {
  const acc = useAcc();
  const rows = useRef(new Map<string, HTMLButtonElement>());
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [pressId, setPressId] = useState<string | null>(null);

  const focusRow = (id: string) => rows.current.get(id)?.focus({ preventScroll: true });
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
  /* Hover and press tint the row and its segment together. Touch never sets hover, so no tint sticks after a tap. */
  const target = (id: string) => ({
    "data-side-id": id,
    "data-hover": hoverId === id ? "" : undefined,
    "data-press": pressId === id ? "" : undefined,
    "aria-expanded": openId === id,
    onClick: () => toggle(id),
    onPointerEnter: (e: PointerEvent) => { if (e.pointerType === "mouse") setHoverId(id); },
    onPointerLeave: () => { setHoverId(null); setPressId(null); },
    onPointerDown: () => setPressId(id),
    onPointerUp: () => setPressId(null),
    onPointerCancel: () => setPressId(null),
  });

  return (
    <div className="dlg-depth-entry" onKeyDown={onKeyDown}>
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
      <div className="dlg-depth-entry__rows">
        {segments.map((s, i) => (
          <Tray key={s.id} tray={acc !== "a"} open={openId === s.id}>
            <button
              type="button"
              className="dlg-depth-entry__row"
              ref={(el) => { if (el) rows.current.set(s.id, el); else rows.current.delete(s.id); }}
              data-target={flowTargets?.[s.id]}
              {...target(s.id)}
            >
              <span className="dp-chart-stack__swatch dlg-depth-entry__swatch" data-focal={s.focal ? "" : undefined} data-index={i} data-tone={chartBarTone(i, s.focal, s.remainder)} aria-hidden />
              <span className="dlg-depth-entry__label">{s.label}</span>
              <span className="dlg-depth-entry__count">{s.value}</span>
              <span className="dlg-depth-entry__chev" aria-hidden>{openId === s.id ? <ChevronUpIcon /> : <ChevronDownIcon />}</span>
            </button>
            {openId === s.id ? <div className="dlg-depth-entry__sample dlg-live__sample">{renderSample(s.id)}</div> : null}
          </Tray>
        ))}
      </div>
    </div>
  );
}

/** Option a: no wrapper (the row and its sample are siblings, as approved). Options b and c: one quiet tray around them. */
function Tray({ tray, open, children }: { tray: boolean; open: boolean; children: ReactNode }) {
  return tray ? <div className="dlg-depth-entry__tray" data-open={open ? "" : undefined}>{children}</div> : <Fragment>{children}</Fragment>;
}
