"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";
import CaseStudyLightbox from "@/components/CaseStudyLightbox";

/*
 * v36 frame system (Rachel Chen / Caleb Wu study, V36-ANNOTATION-STUDY.md): layout only.
 * Each screen or crop is one flat centered card on the frame ground, with the same inset on every side.
 * The crop and the verdict say it. Nothing is drawn on or beside Mudit's UI (t327u: keep it low complex).
 */

/** A capture. w and h are the asset size in 2x px. */
export type Shot = { readonly src: string; readonly w: number; readonly h: number; readonly alt: string };
/** [x, y, w, h] in the shot's 2x px. */
export type Rect = readonly [number, number, number, number];
/** A ground mark (v37 trial): a short accent tick and a few words on the ground under the card, at x in the shot's 2x px. */
export type GroundMark = { readonly x: number; readonly text: string };
/**
 * v54 annotation (LOCKED v54 H1, Mudit t366u: C1 curved leader with a modern open chevron): one label and one leader per frame.
 * A short 1.5px leader leaves the label, runs 18px along the ground 14px off the card, turns on an 8px radius and ends in an
 * open chevron whose ink stops 5px short of the target. Nothing outlines or covers the UI. All shot values are the shot's 2x px.
 * x: target centre; tipY: the y the arrow points at (figures' baseline when dir is up, banner top when dir is down).
 * flip: the run and label go left of x instead of right (mirrored, for narrow phone crops).
 * wrap: the label breaks onto two lines with its last line on the run (phone only, when one line cannot fit the frame).
 */
export type Ann = { readonly kind: "leader"; readonly x: number; readonly tipY: number; readonly dir: "up" | "down"; readonly flip?: boolean; readonly wrap?: boolean; readonly label: string; readonly veil?: readonly Rect[] };
/** One way to show the shot: an optional crop (zoom), an optional ground mark (legacy) and an optional annotation. */
export type View = { readonly crop?: Rect; readonly mark?: GroundMark; readonly ann?: Ann };
/** v38 (t331u): a quiet step label and one line on the ground, no pill or check/cross. final marks the chosen version. */
export type FrameHead = { readonly step?: string; readonly final?: boolean; readonly verdict?: string };

const pct = (n: number, of: number) => `${(n / of) * 100}%`;

function annBox(r: Rect, crop: Rect): CSSProperties {
  const [cx, cy, cw, ch] = crop;
  const [x, y, w, h] = r;
  return { left: pct(x - cx, cw), top: pct(y - cy, ch), width: pct(w, cw), height: pct(h, ch) };
}

/** Leader geometry in CSS px: run 18, radius 8, stroke 1.5, chevron arms 4.5 at 45 degrees, ink 5 short of the target, label 6 after the run. */
function Leader({ ann, crop }: { ann: Ann; crop: Rect }) {
  const [cx, cy, cw, ch] = crop;
  const vars = { "--ld-x": pct(ann.x - cx, cw), "--ld-t": pct(ann.tipY - cy, ch) } as CSSProperties;
  const up = ann.dir === "up";
  return (
    <div className={`jf-leader jf-leader--${ann.dir} jf-leader--${ann.flip ? "left" : "right"}${ann.wrap ? " jf-leader--wrap" : ""}`} style={vars} aria-hidden="true">
      <svg className="jf-leader__mark" data-annot="mark" data-lead="curve-chevron" width="24" height="24" overflow="visible" style={{ margin: "-12px 0 0 -12px" }}>
        <g transform="translate(12 12)" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
          {up ? <polyline points="-4.5,4.5 0,0 4.5,4.5" /> : <polyline points="-4.5,-4.5 0,0 4.5,-4.5" />}
        </g>
      </svg>
      <span className="jf-leader__v" />
      <svg className="jf-leader__corner" width="24" height="24" overflow="visible" style={{ margin: "-12px 0 0 -12px", transformOrigin: "12px 12px" }}>
        <path transform="translate(12 12)" d={up ? "M0,-8 A8,8 0 0 0 8,0 L18,0" : "M0,8 A8,8 0 0 1 8,0 L18,0"} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="jf-leader__label" data-annot="label">{ann.label}</span>
    </div>
  );
}

function Head({ head }: { head?: FrameHead }) {
  if (!head || (!head.step && !head.verdict)) return null;
  return (
    <div className={`jf-head${head.final ? " is-final" : ""}`}>
      {head.step ? <span className="jf-step">{head.step}</span> : null}
      {head.verdict ? <span className="jf-verdict">{head.verdict}</span> : null}
    </div>
  );
}

/** The shot seen through a crop window, scaled to the column but never past `cap` times its 1x size. */
function Window({ shot, view, cap, className, onOpen, eager }: { shot: Shot; view: View; cap: number; className: string; onOpen: () => void; eager?: boolean }) {
  const crop: Rect = view.crop ?? [0, 0, shot.w, shot.h];
  const [cx, cy, cw, ch] = crop;
  return (
    <div className={`jf-wrap ${className}${view.mark ? " jf-wrap--mark" : ""}${view.ann ? ` jf-wrap--lead-${view.ann.dir}` : ""}`} style={{ "--ui-w": `${(cw / 2) * cap}px` } as CSSProperties}>
      <button type="button" className="jf-ui jf-frame__ui jf-frame__card" onClick={onOpen} aria-label={`Enlarge: ${shot.alt}`} style={{ aspectRatio: `${cw} / ${ch}` }}>
        <Image
          src={shot.src}
          alt={shot.alt}
          width={shot.w}
          height={shot.h}
          sizes="(max-width: 767px) 200vw, 1200px"
          preload={eager}
          style={{ width: pct(shot.w, cw), height: "auto", maxWidth: "none", marginLeft: pct(-cx, cw), marginTop: pct(-cy, cw) }}
        />
        {view.ann?.veil?.map((r, i) => <span key={i} className="jf-veil" style={annBox(r, crop)} aria-hidden="true" />)}
      </button>
      {view.ann ? <Leader ann={view.ann} crop={crop} /> : null}
      {view.mark ? (
        <span className="jf-mark" style={{ left: pct(view.mark.x - cx, cw) }} aria-hidden="true">
          {view.mark.text}
        </span>
      ) : null}
    </div>
  );
}

/** Desktop view (d) and phone view (m). With no phone view, the desktop view is reused. */
function Ui({ shot, d, m, eager }: { shot: Shot; d: View; m?: View; eager?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Window shot={shot} view={d} cap={1} className={m ? "jf-wrap--d" : ""} onOpen={() => setOpen(true)} eager={eager} />
      {m ? <Window shot={shot} view={m} cap={1} className="jf-wrap--m" onOpen={() => setOpen(true)} /> : null}
      <CaseStudyLightbox src={shot.src} alt={shot.alt} open={open} onClose={() => setOpen(false)} aspectRatio={shot.w / shot.h} />
    </>
  );
}

export function Frame({ shot, head, d = {}, m, eager }: { shot: Shot; head?: FrameHead; d?: View; m?: View; eager?: boolean }) {
  const hasHead = Boolean(head && (head.step || head.verdict));
  return (
    <figure className={`jf-frame${hasHead ? " jf-frame--head" : ""}`}>
      <Head head={head} />
      <div className="jf-body">
        <Ui shot={shot} d={d} m={m} eager={eager} />
      </div>
    </figure>
  );
}

export type IterationStep = { readonly id: string; readonly step: string; readonly final?: boolean; readonly verdict: string; readonly shot: Shot; readonly d?: View; readonly m?: View };

/** Versions of one design problem in order, each in the same frame. */
export function IterationSet({ label, steps }: { label: string; steps: readonly IterationStep[] }) {
  return (
    <div className="jf-set" role="group" aria-label={label}>
      {steps.map((s) => (
        <Frame key={s.id} shot={s.shot} head={{ step: s.step, final: s.final, verdict: s.verdict }} d={s.d} m={s.m} />
      ))}
    </div>
  );
}

export type PairCell = { readonly step?: string; readonly final?: boolean; readonly verdict?: string; readonly shot: Shot; readonly d?: View; readonly m?: View };

/** Two captures in one frame. */
export function FramePair({ cols, cells }: { cols?: string; cells: readonly [PairCell, PairCell] }) {
  return (
    <figure className="jf-frame" style={{ "--cols": cols ?? "minmax(0, 1fr) minmax(0, 1fr)" } as CSSProperties}>
      <div className="jf-pair">
        {cells.map((c, i) => (
          <div key={i} className="jf-cell">
            <Head head={{ step: c.step, final: c.final, verdict: c.verdict }} />
            <div className="jf-body">
              <Ui shot={c.shot} d={c.d ?? {}} m={c.m} />
            </div>
          </div>
        ))}
      </div>
    </figure>
  );
}
