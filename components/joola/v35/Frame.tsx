"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";
import CaseStudyLightbox from "@/components/CaseStudyLightbox";
import { VerdictIcon } from "@/components/joola/v30/Verdict";

/*
 * v36 frame system (Rachel Chen / Caleb Wu annotation study, V36-ANNOTATION-STUDY.md): layout only.
 * The crop does the pointing. A note is a small tag next to a 6px dot on the exact spot, joined by a
 * 12px hairline; no outline boxes, no long leaders, no rail. Copy and coordinates come from JoolaPartialBody.
 */

/** A capture. w and h are the asset size in 2x px. */
export type Shot = { readonly src: string; readonly w: number; readonly h: number; readonly alt: string };
/** [x, y, w, h] in the shot's 2x px. */
export type Rect = readonly [number, number, number, number];
/**
 * A note. at is the dot's spot in the shot's 2x px; side is where the tag sits from the dot.
 * side "tag" draws no dot or leader: the tag sits at the crop's top-left, because the crop is the pointer.
 */
export type FrameNote = {
  readonly text: string;
  readonly at?: readonly [number, number];
  readonly side: "below" | "above" | "left" | "right" | "tag";
  readonly align?: "start" | "end";
};
/** One way to show the shot: an optional crop (zoom) and its notes. */
/** room leaves ground under the UI for a tag that hangs below it. */
export type View = { readonly crop?: Rect; readonly notes?: readonly FrameNote[]; readonly room?: boolean };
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

function Note({ n, crop }: { n: FrameNote; crop: Rect }) {
  const [cx, cy, cw, ch] = crop;
  if (n.side === "tag" || !n.at) {
    return <span className="jf-tag jf-tag--corner">{n.text}</span>;
  }
  const style = { left: pct(n.at[0] - cx, cw), top: pct(n.at[1] - cy, ch) } as CSSProperties;
  return (
    <span className={`jf-pin jf-pin--${n.side}${n.align ? ` jf-pin--${n.align}` : ""}`} style={style}>
      <span className="jf-dot" />
      <span className="jf-lead" />
      <span className="jf-tag">{n.text}</span>
    </span>
  );
}

/** The shot seen through a crop window, scaled to the column but never past `cap` times its 1x size. */
function Window({ shot, view, cap, className, onOpen, eager }: { shot: Shot; view: View; cap: number; className: string; onOpen: () => void; eager?: boolean }) {
  const crop: Rect = view.crop ?? [0, 0, shot.w, shot.h];
  const [cx, cy, cw, ch] = crop;
  return (
    <div className={`jf-wrap ${className}${view.room ? " jf-wrap--room" : ""}`} style={{ "--ui-w": `${(cw / 2) * cap}px` } as CSSProperties}>
      <button type="button" className="jf-ui" onClick={onOpen} aria-label={`Enlarge: ${shot.alt}`} style={{ aspectRatio: `${cw} / ${ch}` }}>
        <Image
          src={shot.src}
          alt={shot.alt}
          width={shot.w}
          height={shot.h}
          sizes="(max-width: 767px) 200vw, 1200px"
          preload={eager}
          style={{ width: pct(shot.w, cw), height: "auto", maxWidth: "none", marginLeft: pct(-cx, cw), marginTop: pct(-cy, cw) }}
        />
      </button>
      {view.notes?.length ? (
        <span className="jf-notes" aria-hidden="true">
          {view.notes.map((n, i) => (
            <Note key={i} n={n} crop={crop} />
          ))}
        </span>
      ) : null}
    </div>
  );
}

/** Desktop view (d) and phone view (m). With no phone view, the desktop view is reused. */
function Ui({ shot, d, m, eager }: { shot: Shot; d: View; m?: View; eager?: boolean }) {
  const [open, setOpen] = useState(false);
  const zoomed = Boolean(d.crop);
  return (
    <>
      <Window shot={shot} view={d} cap={zoomed ? 1.25 : 1} className={m ? "jf-wrap--d" : ""} onOpen={() => setOpen(true)} eager={eager} />
      {m ? <Window shot={shot} view={m} cap={1} className="jf-wrap--m" onOpen={() => setOpen(true)} /> : null}
      <CaseStudyLightbox src={shot.src} alt={shot.alt} open={open} onClose={() => setOpen(false)} aspectRatio={shot.w / shot.h} />
    </>
  );
}

export function Frame({ shot, head, d = {}, m, eager }: { shot: Shot; head?: FrameHead; d?: View; m?: View; eager?: boolean }) {
  const hasHead = Boolean(head && (head.pill || head.verdict));
  return (
    <figure className={`jf-frame${hasHead ? " jf-frame--head" : ""}`}>
      <Head head={head} />
      <div className="jf-body">
        <Ui shot={shot} d={d} m={m} eager={eager} />
      </div>
    </figure>
  );
}

export type IterationStep = { readonly id: string; readonly pill: string; readonly ok: boolean; readonly verdict: string; readonly shot: Shot; readonly d?: View; readonly m?: View };

/** Three versions of one design problem, each in the same frame. */
export function IterationSet({ label, steps }: { label: string; steps: readonly [IterationStep, IterationStep, IterationStep] }) {
  return (
    <div className="jf-set" role="group" aria-label={label}>
      {steps.map((s) => (
        <Frame key={s.id} shot={s.shot} head={{ pill: s.pill, ok: s.ok, verdict: s.verdict }} d={s.d} m={s.m} />
      ))}
    </div>
  );
}

export type PairCell = { readonly ok?: boolean; readonly verdict?: string; readonly shot: Shot; readonly d?: View; readonly m?: View };

/** Two captures in one frame. */
export function FramePair({ cols, cells }: { cols?: string; cells: readonly [PairCell, PairCell] }) {
  return (
    <figure className="jf-frame" style={{ "--cols": cols ?? "minmax(0, 1fr) minmax(0, 1fr)" } as CSSProperties}>
      <div className="jf-pair">
        {cells.map((c, i) => (
          <div key={i} className="jf-cell">
            <Head head={{ ok: c.ok, verdict: c.verdict }} />
            <div className="jf-body">
              <Ui shot={c.shot} d={c.d ?? {}} m={c.m} />
            </div>
          </div>
        ))}
      </div>
    </figure>
  );
}
