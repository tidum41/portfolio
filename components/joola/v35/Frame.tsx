"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";
import CaseStudyLightbox from "@/components/CaseStudyLightbox";
import { VerdictIcon } from "@/components/joola/v30/Verdict";

/* v35 frame system: layout only. Copy and targets come in as props from JoolaPartialBody. */

/** A capture. w and h are the asset size in 2x px. */
export type Shot = { readonly src: string; readonly w: number; readonly h: number; readonly alt: string };
/** A note on the frame's ground. target is [x, y, w, h] in the asset's 2x px. */
export type FrameNote = { readonly text: string; readonly target: readonly [number, number, number, number]; readonly band?: "start" | "end" };
export type FrameHead = { readonly pill?: string; readonly ok?: boolean; readonly verdict?: string };

const pct = (n: number, of: number) => `${(n / of) * 100}%`;

function Head({ head }: { head?: FrameHead }) {
  if (!head || (!head.pill && !head.verdict)) return null;
  return (
    <div className="jf-head">
      {head.pill ? <span className="jf-pill">{head.pill}</span> : null}
      {head.verdict ? (
        <span className="jf-verdict">
          {head.ok === undefined ? null : <VerdictIcon ok={head.ok} />}
          <span>{head.verdict}</span>
        </span>
      ) : null}
    </div>
  );
}

/** The capture with its outlines and leaders. Notes render in the rail (wide frames) or in a band (narrow frames, pair cells):
 * a target in the top half of the UI gets its note in a band above the UI, a target in the bottom half in a band below,
 * so a leader never runs across most of the screen. */
function Ui({ shot, notes = [], rail, eager }: { shot: Shot; notes?: readonly FrameNote[]; rail: boolean; eager?: boolean }) {
  const [open, setOpen] = useState(false);
  const cy = (n: FrameNote) => n.target[1] + n.target[3] / 2;
  const idx = [...notes.keys()];
  const top = idx.filter((i) => cy(notes[i]) < shot.h / 2).sort((a, b) => cy(notes[a]) - cy(notes[b]));
  const bottom = idx.filter((i) => cy(notes[i]) >= shot.h / 2).sort((a, b) => cy(notes[b]) - cy(notes[a]));
  // Row 0 sits next to the UI in both bands.
  const rowOf = (i: number) => (top.includes(i) ? top.length - 1 - top.indexOf(i) : bottom.indexOf(i));
  const bandX = (n: FrameNote) => (n.band === "end" ? n.target[0] + n.target[2] - 48 : n.band === "start" ? n.target[0] + 48 : n.target[0] + n.target[2] / 2);
  const noteStyle = (n: FrameNote): CSSProperties => {
    const x = bandX(n);
    return n.band === "end" || x / shot.w > 0.6
      ? { textAlign: "right", paddingRight: `max(0px, calc(${pct(shot.w - x, shot.w)} - 8px))` }
      : { paddingLeft: `max(0px, calc(${pct(x, shot.w)} - 8px))` };
  };
  const band = (list: number[], where: "top" | "bottom") =>
    list.length ? (
      <div className={`jf-band jf-band--${where}`} aria-hidden="true">
        {list.map((i) => (
          <p key={i} className="jf-note" style={noteStyle(notes[i])}>
            {notes[i].text}
          </p>
        ))}
      </div>
    ) : null;
  return (
    <>
      {band(top, "top")}
      <div className="jf-wrap">
        <button type="button" className="jf-ui" onClick={() => setOpen(true)} aria-label={`Enlarge: ${shot.alt}`}>
          <Image src={shot.src} alt={shot.alt} width={shot.w} height={shot.h} sizes="(max-width: 767px) 100vw, 846px" preload={eager} />
        </button>
        {notes.map((n, i) => {
          const [x, y, w, h] = n.target;
          const isTop = top.includes(i);
          const reach = `(var(--jf-band-gap) + ${rowOf(i)} * var(--jf-band-row))`;
          return (
            <span key={`s${i}`} aria-hidden="true">
              <span
                className="jf-spot"
                style={{ left: `calc(${pct(x, shot.w)} - 4px)`, top: `calc(${pct(y, shot.h)} - 4px)`, width: `calc(${pct(w, shot.w)} + 8px)`, height: `calc(${pct(h, shot.h)} + 8px)` }}
              />
              {rail ? (
                <span
                  className="jf-lead jf-lead--rail"
                  style={{ left: `calc(${pct(x + w, shot.w)} + 4px)`, right: "calc(-1 * var(--jf-rail-gap) + 6px)", top: pct(y + h / 2, shot.h) }}
                />
              ) : null}
              <span
                className="jf-lead jf-lead--band"
                style={
                  isTop
                    ? { left: pct(bandX(n), shot.w), top: `calc(-1 * ${reach} + 2px)`, bottom: `calc(${pct(shot.h - y, shot.h)} + 4px)` }
                    : { left: pct(bandX(n), shot.w), top: `calc(${pct(y + h, shot.h)} + 4px)`, bottom: `calc(-1 * ${reach} - 2px)` }
                }
              />
            </span>
          );
        })}
      </div>
      {notes.length && rail ? (
        <div className="jf-rail" aria-hidden="true">
          {notes.map((n, i) => (
            <p key={i} className="jf-note" style={{ top: pct(cy(n), shot.h) }}>
              {n.text}
            </p>
          ))}
        </div>
      ) : null}
      {band(bottom, "bottom")}
      <CaseStudyLightbox src={shot.src} alt={shot.alt} open={open} onClose={() => setOpen(false)} aspectRatio={shot.w / shot.h} />
    </>
  );
}

export function Frame({ shot, head, notes, eager }: { shot: Shot; head?: FrameHead; notes?: readonly FrameNote[]; eager?: boolean }) {
  const hasHead = Boolean(head && (head.pill || head.verdict));
  return (
    <figure className={`jf-frame${hasHead ? " jf-frame--head" : ""}`} style={{ "--ui-w": `${shot.w / 2}px` } as CSSProperties}>
      <Head head={head} />
      <div className={`jf-body${notes?.length ? " jf-body--notes" : ""}`}>
        <Ui shot={shot} notes={notes} rail eager={eager} />
      </div>
    </figure>
  );
}

export type IterationStep = { readonly id: string; readonly pill: string; readonly ok: boolean; readonly verdict: string; readonly shot: Shot; readonly notes?: readonly FrameNote[] };

/** Three versions of one design problem, each in the same frame. */
export function IterationSet({ label, steps }: { label: string; steps: readonly [IterationStep, IterationStep, IterationStep] }) {
  return (
    <div className="jf-set" role="group" aria-label={label}>
      {steps.map((s) => (
        <Frame key={s.id} shot={s.shot} head={{ pill: s.pill, ok: s.ok, verdict: s.verdict }} notes={s.notes} />
      ))}
    </div>
  );
}

export type PairCell = { readonly ok?: boolean; readonly verdict?: string; readonly shot: Shot; readonly notes?: readonly FrameNote[] };

/** Two captures in one frame. Notes always sit in the band under each capture. */
export function FramePair({ cols, cells }: { cols?: string; cells: readonly [PairCell, PairCell] }) {
  return (
    <figure className="jf-frame" style={{ "--cols": cols ?? "minmax(0, 1fr) minmax(0, 1fr)" } as CSSProperties}>
      <div className="jf-pair">
        {cells.map((c, i) => (
          <div key={i} className="jf-cell" style={{ "--ui-w": `${c.shot.w / 2}px` } as CSSProperties}>
            <Head head={{ ok: c.ok, verdict: c.verdict }} />
            <div className="jf-body">
              <Ui shot={c.shot} notes={c.notes} rail={false} />
            </div>
          </div>
        ))}
      </div>
    </figure>
  );
}
