"use client";

import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import FigureZoom from "@/components/joola/v68/FigureZoom";
import { AnnTarget } from "@/components/joola/v68/AnnLayer";
import { fileW, fileH } from "@/components/joola/v65/shot";

/*
 * v36 frame system (Rachel Chen / Caleb Wu study, V36-ANNOTATION-STUDY.md): layout only.
 * Each screen or crop is one flat centered card on the frame ground, with the same inset on every side.
 * The crop and the verdict say it. Nothing is drawn on or beside Mudit's UI (t327u: keep it low complex).
 */

/** A capture. w and h are the layout size in 2x px; the file may be denser (phone captures are 3x). */
/* w/h and every crop are in the capture's 2x coordinate units. scale (t452u-#9): file px per unit (1.5 = a DPR 3 capture). */
export type Shot = { readonly src: string; readonly w: number; readonly h: number; readonly alt: string; readonly scale?: number };

/** [x, y, w, h] in the shot's 2x px. */
export type Rect = readonly [number, number, number, number];
/** A ground mark (v37 trial): a short accent tick and a few words on the ground under the card, at x in the shot's 2x px. */
export type GroundMark = { readonly x: number; readonly text: string };
/**
 * v54 annotation (LOCKED v54 H1, Mudit t366u; v56 t378u restores the H1b single path): one label and one leader per frame.
 * A short 1.5px leader leaves the label, runs 18px along the ground 14px off the card, turns on an 8px radius and ends in an
 * open chevron whose ink stops 5px short of the target. Nothing outlines or covers the UI. All shot values are the shot's 2x px.
 * x: target centre; tipY: the y the arrow points at (figures' baseline when dir is up, banner top when dir is down).
 * flip: the run and label go left of x instead of right (mirrored).
 * The geometry is measured and drawn in real CSS px outside the scaled canvas (v68/AnnLayer.tsx, t545); side and wrapping
 * follow the room the label has.
 */
export type Ann = { readonly kind: "leader"; readonly x: number; readonly tipY: number; readonly dir: "up" | "down"; readonly flip?: boolean; readonly label: string; readonly veil?: readonly Rect[] };
/** One way to show the shot: an optional crop (zoom), an optional ground mark (legacy) and an optional annotation. */
/** specimen (t513): a narrow, portrait UI (the rep panel) shown at its own 1x width, centred; every other card fills the figure. */
export type View = { readonly crop?: Rect; readonly mark?: GroundMark; readonly ann?: Ann; readonly veil?: readonly Rect[]; readonly outline?: readonly { readonly r: Rect }[]; readonly specimen?: boolean };
/** v38 (t331u): a quiet step label and one line on the ground, no pill or check/cross. final marks the chosen version. */
export type FrameHead = { readonly step?: string; readonly final?: boolean; readonly verdict?: string; readonly line?: string };

const pct = (n: number, of: number) => `${(n / of) * 100}%`;

function annBox(r: Rect, crop: Rect): CSSProperties {
  const [cx, cy, cw, ch] = crop;
  const [x, y, w, h] = r;
  return { left: pct(x - cx, cw), top: pct(y - cy, ch), width: pct(w, cw), height: pct(h, ch) };
}

/* The widest visual in the 910px desktop column (910 minus the 48px card pads). Wider captures scale to it. */
export const DESKTOP_W = 814;

/*
 * t505 (notes 5, 6): the ONE dashed annotation outline, used by every figure. Its corner is the frame card's radius,
 * ANN_OUTLINE_R CSS px at the figure's desktop width, and it scales with the figure below that (as the card radius does).
 * x, y, w, h and viewW are the host svg's viewBox units; cssW is that svg's rendered width on desktop, in CSS px.
 */
export const ANN_OUTLINE_R = 8;
export type AnnOutlineRect = { readonly x: number; readonly y: number; readonly w: number; readonly h: number; readonly data?: Readonly<Record<`data-${string}`, string>> };
export function AnnOutlineRects({ rects, viewW, cssW }: { rects: readonly AnnOutlineRect[]; viewW: number; cssW: number }) {
  const r = +((ANN_OUTLINE_R * viewW) / cssW).toFixed(3);
  return (
    <>
      {rects.map((o, i) => (
        <rect key={i} {...o.data} x={o.x} y={o.y} width={o.w} height={o.h} rx={r} ry={r} fill="none" stroke="var(--ann-on-light)" strokeWidth={1.5} strokeDasharray="4 3" strokeLinecap="butt" vectorEffect="non-scaling-stroke" />
      ))}
    </>
  );
}

/** t452 1R-S1: the ONE figure caption (kicker + line) under every case-study card. capW is the card's CSS width. */
export function FigureCaption({ kicker, line, capW, final }: { kicker?: string; line?: ReactNode; capW?: { d: number }; final?: boolean }) {
  if (!kicker && !line) return null;
  const vars = capW ? ({ "--jf-cap-w": `${(capW.d / DESKTOP_W) * 100}%` } as CSSProperties) : undefined;
  return (
    <div className={`jf-head${final ? " is-final" : ""}`} style={vars}>
      {kicker ? <p className="jf-step">{kicker}</p> : null}
      {line ? <p className="jf-verdict">{line}</p> : null}
    </div>
  );
}

function Head({ head, capW }: { head?: FrameHead; capW?: { d: number } }) {
  if (!head || (!head.step && !head.verdict && !head.line)) return null;
  const kicker = head.step ? (head.verdict ? `${head.step}: ${head.verdict}` : head.step) : head.verdict;
  return <FigureCaption kicker={kicker} line={head.line} capW={capW} final={head.final} />;
}

/** The shot seen through a crop window, scaled to the column but never past `cap` times its 1x size. */
/* t380u: the crop is the frame; the lightbox (t462u) shows the same crop, never the uncropped source. */
function Window({ shot, view, uiW, className = "", eager }: { shot: Shot; view: View; uiW: number; className?: string; eager?: boolean }) {
  const crop: Rect = view.crop ?? [0, 0, shot.w, shot.h];
  const [cx, cy, cw, ch] = crop;
  return (
    <div className={`jf-wrap${className}${view.mark ? " jf-wrap--mark" : ""}`} style={{ "--ui-w": `${uiW}px` } as CSSProperties}>
      <div className="jf-ui jf-frame__ui jf-frame__card" data-align={view.specimen ? "specimen" : undefined} data-ann-card={view.ann ? "" : undefined} style={{ aspectRatio: `${cw} / ${ch}` }}>
        <Image
          src={shot.src}
          alt={shot.alt}
          width={fileW(shot)}
          height={fileH(shot)}
          unoptimized
          preload={eager}
          style={{ width: pct(shot.w, cw), height: "auto", maxWidth: "none", marginLeft: pct(-cx, cw), marginTop: pct(-cy, cw) }}
        />
        {view.ann?.veil?.map((r, i) => <span key={i} className="jf-veil" style={annBox(r, crop)} aria-hidden="true" />)}
        {view.outline?.length ? (
          <svg className="jf-outline" aria-hidden="true" focusable="false" viewBox={`${cx} ${cy} ${cw} ${ch}`} preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", overflow: "visible" }}>
            {/* The svg sits inside the card's 1px edge. */}
            <AnnOutlineRects viewW={cw} cssW={uiW - 2} rects={view.outline.map(({ r: [x, y, w, h] }) => ({ x, y, w, h }))} />
          </svg>
        ) : null}
        {view.veil?.map((r, i) => <span key={`v${i}`} className="jf-veil" style={annBox(r, crop)} aria-hidden="true" />)}
      </div>
      {view.ann ? <AnnTarget ann={view.ann} crop={crop} /> : null}
      {view.mark ? (
        <span className="jf-mark" style={{ left: pct(view.mark.x - cx, cw) }} aria-hidden="true">
          {view.mark.text}
        </span>
      ) : null}
    </div>
  );
}

const shotWidth = (shot: Shot, view: View) => (view.crop?.[2] ?? shot.w) / 2;

/* t513u (Mudit: "why is alignment off in visuals?"): every UI card fills the figure surface inside the one --jf-card-pad
   inset, so card edges and caption x line up from figure to figure (CANON rule 20). Only a declared specimen keeps its 1x width. */
export const cardWidth = (shot: Shot, view: View) => (view.specimen ? Math.min(shotWidth(shot, view), DESKTOP_W) : DESKTOP_W);

/* t462u: the one desktop view at every width, scaled as a whole (FigureZoom). */
function Ui({ shot, d, eager, name }: { shot: Shot; d: View; eager?: boolean; name: string }) {
  const width = cardWidth(shot, d);
  return (
    <FigureZoom width={width} frame={DESKTOP_W} name={name}>
      <Window shot={shot} view={d} uiW={width} eager={eager} />
    </FigureZoom>
  );
}

const figureName = (head?: FrameHead) => [head?.step, head?.verdict, head?.line].filter(Boolean).join(": ") || "Portal screen";

/** `m` is unused (t462u: no phone views); trial routes still pass it. */
export function Frame({ shot, head, d = {}, eager }: { shot: Shot; head?: FrameHead; d?: View; m?: View; eager?: boolean }) {
  const capW = { d: cardWidth(shot, d) };
  return (
    <figure className="jf-frame">
      <div className="jf-body">
        <Ui shot={shot} d={d} eager={eager} name={figureName(head)} />
      </div>
      <Head head={head} capW={capW} />
    </figure>
  );
}

export type IterationStep = { readonly id: string; readonly step: string; readonly final?: boolean; readonly verdict: string; readonly shot: Shot; readonly d?: View; readonly m?: View };

/** Versions of one design problem in order, each in the same frame. */
export function IterationSet({ label, steps }: { label: string; steps: readonly IterationStep[] }) {
  return (
    <div className="jf-set" role="group" aria-label={label}>
      {steps.map((s) => (
        <Frame key={s.id} shot={s.shot} head={{ step: s.step, final: s.final, verdict: s.verdict }} d={s.d} />
      ))}
    </div>
  );
}

export type PairCell = { readonly step?: string; readonly final?: boolean; readonly verdict?: string; readonly line?: string; readonly shot: Shot; readonly d?: View };

/** Two captures in one frame. */
export function FramePair({ cols, cells }: { cols?: string; cells: readonly [PairCell, PairCell] }) {
  return (
    <figure className="jf-frame" style={{ "--cols": cols ?? "minmax(0, 1fr) minmax(0, 1fr)" } as CSSProperties}>
      <div className="jf-pair">
        {cells.map((c, i) => (
          <div key={i} className="jf-cell">
            <div className="jf-body">
              <Ui shot={c.shot} d={c.d ?? {}} name={figureName(c)} />
            </div>
            <Head head={{ step: c.step, final: c.final, verdict: c.verdict, line: c.line }} capW={{ d: cardWidth(c.shot, c.d ?? {}) }} />
          </div>
        ))}
      </div>
    </figure>
  );
}
