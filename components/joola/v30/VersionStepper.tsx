"use client";

import { useRef, useState, type KeyboardEvent, type TouchEvent } from "react";
import { Plate, type PlateMode, type Still } from "@/components/joola/v30/Plate";
import { VerdictIcon } from "@/components/joola/v30/Verdict";

export type Version = {
  readonly id: string;
  readonly name: string;
  readonly ok: boolean;
  readonly note: string;
  readonly still: Still;
  readonly mode: PlateMode;
};

const STAGE_H = 444;

function Chevron({ dir }: { dir: "prev" | "next" }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <polyline
        points={dir === "next" ? "6,3 11,8 6,13" : "10,3 5,8 10,13"}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Qty iteration path: the same table stepped in place, so only row 18 and the area above it change. */
export default function VersionStepper({ versions, label, prevLabel, nextLabel, stageH = STAGE_H }: {
  versions: readonly Version[];
  stageH?: number;
  label: string;
  prevLabel: string;
  nextLabel: string;
}) {
  const [i, setI] = useState(0);
  const touchX = useRef<number | null>(null);

  const go = (d: number) => setI((n) => Math.min(versions.length - 1, Math.max(0, n + d)));
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
  };
  const onTouchStart = (e: TouchEvent) => { touchX.current = e.touches[0]?.clientX ?? null; };
  const onTouchEnd = (e: TouchEvent) => {
    if (touchX.current == null) return;
    const dx = (e.changedTouches[0]?.clientX ?? touchX.current) - touchX.current;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
    touchX.current = null;
  };

  const text = (v: Version) => (
    <div className="jv-step__text">
      <p className="jv-step__name">
        <span>{v.name}</span>
        <VerdictIcon ok={v.ok} />
      </p>
      <p className="jv-line jv-step__note">{v.note}</p>
    </div>
  );


  const v = versions[i];
  return (
    <div className="jv-step" role="group" aria-roledescription="carousel" aria-label={label} tabIndex={0} onKeyDown={onKey}>
      <div aria-live="polite">{text(v)}</div>
      <div onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <Plate key={v.id} still={v.still} plateH={stageH} mode={v.mode} hint={false} />
      </div>
      <div className="jv-step__controls">
        <button type="button" className="jv-step__arrow" onClick={() => go(-1)} disabled={i === 0} aria-label={prevLabel}>
          <Chevron dir="prev" />
        </button>
        <span className="jv-step__dots">
          {versions.map((x, n) => (
            <button
              key={x.id}
              type="button"
              className="jv-step__dot"
              aria-current={n === i ? "step" : undefined}
              aria-label={x.name}
              onClick={() => setI(n)}
            />
          ))}
        </span>
        <button type="button" className="jv-step__arrow" onClick={() => go(1)} disabled={i === versions.length - 1} aria-label={nextLabel}>
          <Chevron dir="next" />
        </button>
      </div>
      <p className="jp-zoom-hint">Tap to see the full screen</p>
    </div>
  );
}
