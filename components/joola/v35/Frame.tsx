"use client";

import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import FlagClip, { type Clip } from "@/components/joola/v64/FlagClip";
import PortalPath, { type PortalLocation } from "@/components/joola/v63/PortalPath";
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
 * flip: the run and label go left of x instead of right (mirrored, for narrow phone crops).
 * wrap: the label breaks onto two lines with its last line on the run (phone only, when one line cannot fit the frame).
 */
export type Ann = { readonly kind: "leader"; readonly x: number; readonly tipY: number; readonly dir: "up" | "down" | "left"; readonly flip?: boolean; readonly wrap?: boolean; readonly oncard?: boolean; readonly stem?: number; readonly label: string; readonly veil?: readonly Rect[] };
/** One way to show the shot: an optional crop (zoom), an optional ground mark (legacy) and an optional annotation. */
export type View = { readonly clip?: Clip; readonly crop?: Rect; readonly mark?: GroundMark; readonly ann?: Ann };
/** v38 (t331u): a quiet step label and one line on the ground, no pill or check/cross. final marks the chosen version. */
export type FrameHead = { readonly step?: string; readonly final?: boolean; readonly verdict?: string; readonly line?: string };

const pct = (n: number, of: number) => `${(n / of) * 100}%`;

function annBox(r: Rect, crop: Rect): CSSProperties {
  const [cx, cy, cw, ch] = crop;
  const [x, y, w, h] = r;
  return { left: pct(x - cx, cw), top: pct(y - cy, ch), width: pct(w, cw), height: pct(h, ch) };
}

/*
 * v56 (Mudit t378u): the restored H1b leader as ONE continuous path at fixed CSS px (ported from v54/port/CurvedLeader.tsx).
 * Only the tip is placed from the crop (x and tipY in shot px); the stem, the r8 quarter curve, the 18px run, the 4.5px
 * open chevron arms at 45 degrees and the label offset never scale with the crop, so the stem cannot stretch.
 * up: tip to run 25.41px. down: 18.75px. Stroke 1.5, round caps and joins. Ink lands 5px short of the target.
 */
const HW = 0.75, RUN = 18, R = 8, ARM = 4.5, LABEL_DY = 10.41, LABEL_X = 23.2;
export function AnnLeader({ ann, crop }: { ann: Ann; crop: Rect }) {
  const [cx, cy, cw, ch] = crop;
  if (ann.dir === "left") {
    /* t452 1R-S3: horizontal leader. Chevron tip points left (ink 5px short of x), straight 26px stem to the right, label 8px past the stem. */
    const apex = 5 + HW, end = apex + (ann.stem ?? 26);
    const bx = apex - HW - 2, bw = end - bx + 2, by = -ARM - 2, bh = 2 * ARM + 4;
    const lv = { "--ld-x": pct(ann.x - cx, cw), "--ld-t": pct(ann.tipY - cy, ch) } as CSSProperties;
    return (
      <div className={`jf-leader jf-leader--left-dir${ann.oncard ? " jf-leader--oncard" : ""}`} style={ann.oncard ? { ...lv, color: "var(--ann-on-light)" } : lv} aria-hidden="true">
        <svg className="jf-leader__mark" data-annot="mark" data-lead="curve-chevron" width={bw} height={bh} viewBox={`${bx} ${by} ${bw} ${bh}`}
          style={{ left: `calc(var(--ld-x) + ${bx}px)`, top: `calc(var(--ld-t) + ${by}px)` }}>
          <g fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
            <path className="jf-leader__path" d={`M${end},0 L${apex},0`} />
            <path className="jf-leader__chevron" d={`M${apex + ARM},${-ARM} L${apex},0 L${apex + ARM},${ARM}`} />
          </g>
        </svg>
        <span className="jf-leader__label" data-annot="label" style={{ top: "calc(var(--ld-t) - 10px)", left: `calc(var(--ld-x) + ${end + 8}px)` }}>{ann.label}</span>
      </div>
    );
  }
  const up = ann.dir === "up";
  const d = up ? 1 : -1;
  const S = up ? 25.41 : 18.75;
  const sx = ann.flip ? -1 : 1;
  const o = d * 5;
  const far = o + d * S, apex = o + d * HW;
  const X = (v: number) => v * sx;
  const sweep = (d > 0) === (sx > 0) ? 1 : 0;
  const path = `M${X(RUN)},${far} L${X(R)},${far} A8,8 0 0 ${sweep} 0,${far - d * R} L0,${apex}`;
  const chev = up ? `M-4.5,${apex + 4.5} L0,${apex} L4.5,${apex + 4.5}` : `M-4.5,${apex - 4.5} L0,${apex} L4.5,${apex - 4.5}`;
  const pad = 4;
  const bx = Math.min(-ARM, X(RUN)) - pad, bw = RUN + ARM + 2 * pad;
  const by = Math.min(o, far) - pad, bh = S + 2 * pad;
  const vars = { "--ld-x": pct(ann.x - cx, cw), "--ld-t": pct(ann.tipY - cy, ch) } as CSSProperties;
  const labelTop = `calc(var(--ld-t) + ${+(far - LABEL_DY - (ann.wrap && !up ? 20 : 0)).toFixed(2)}px)`;
  const labelPos: CSSProperties = ann.flip ? { right: `calc(100% - var(--ld-x) + ${LABEL_X}px)` } : { left: `calc(var(--ld-x) + ${LABEL_X}px)` };
  /* t380u: the part of the mark that lands on the white product card is drawn again in the deeper on-card rose (#8E0F60),
     clipped to the card box. Same path, same geometry; only the colour changes where it crosses onto the card. */
  const mark = (cls: string, data: boolean) => (
    <svg className={cls} {...(data ? { "data-annot": "mark", "data-lead": "curve-chevron" } : {})} width={bw} height={bh} viewBox={`${bx} ${by} ${bw} ${bh}`}
      style={{ left: `calc(var(--ld-x) + ${bx}px)`, top: `calc(var(--ld-t) + ${by}px)` }}>
      <g fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path className="jf-leader__path" d={path} />
        <path className="jf-leader__chevron" d={chev} />
      </g>
    </svg>
  );
  return (
    <div className={`jf-leader jf-leader--${ann.dir} jf-leader--${ann.flip ? "left" : "right"}${ann.wrap ? " jf-leader--wrap" : ""}${ann.oncard ? " jf-leader--oncard" : ""}`} style={ann.oncard ? { ...vars, color: "var(--ann-on-light)" } : vars} aria-hidden="true">
      {mark("jf-leader__mark", true)}
      {ann.oncard ? null : <div className="jf-leader__oncard">{mark("jf-leader__mark jf-leader__mark--oncard", false)}</div>}
      <span className="jf-leader__label" data-annot="label" style={{ top: labelTop, ...labelPos }}>{ann.label}</span>
    </div>
  );
}

/** t452 1R-S1: the ONE figure caption (kicker + line) under every case-study card. capW is the card's CSS width. */
export function FigureCaption({ kicker, line, capW, final }: { kicker?: string; line?: ReactNode; capW?: { d: number; m?: number; t?: number }; final?: boolean }) {
  if (!kicker && !line) return null;
  const vars = capW
    ? ({ "--jf-cap-w": `${capW.d}px`, ...(capW.m ? { "--jf-cap-w-m": `${capW.m}px` } : {}), ...(capW.t ? { "--jf-cap-w-t": `${capW.t}px` } : {}) } as CSSProperties)
    : undefined;
  return (
    <div className={`jf-head${final ? " is-final" : ""}`} style={vars}>
      {kicker ? <p className="jf-step">{kicker}</p> : null}
      {line ? <p className="jf-verdict">{line}</p> : null}
    </div>
  );
}

function Head({ head, capW }: { head?: FrameHead; capW?: { d: number; m?: number; t?: number } }) {
  if (!head || (!head.step && !head.verdict && !head.line)) return null;
  const kicker = head.step ? (head.verdict ? `${head.step}: ${head.verdict}` : head.step) : head.verdict;
  return <FigureCaption kicker={kicker} line={head.line} capW={capW} final={head.final} />;
}

/** The shot seen through a crop window, scaled to the column but never past `cap` times its 1x size. */
/* t380u: the crop is the frame. The card is not a button and nothing opens the uncropped source. */
function Window({ shot, view, cap, className, eager }: { shot: Shot; view: View; cap: number; className: string; eager?: boolean }) {
  const crop: Rect = view.crop ?? [0, 0, shot.w, shot.h];
  const [cx, cy, cw, ch] = crop;
  return (
    <div className={`jf-wrap ${className}${view.mark ? " jf-wrap--mark" : ""}${view.ann ? ` jf-wrap--lead-${view.ann.dir}` : ""}`} style={{ "--ui-w": `${(cw / 2) * cap}px` } as CSSProperties}>
      <div className="jf-ui jf-frame__ui jf-frame__card" style={{ aspectRatio: `${cw} / ${ch}` }}>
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
        {view.clip ? <FlagClip clip={view.clip} /> : null}
      </div>
      {view.ann ? <AnnLeader ann={view.ann} crop={crop} /> : null}
      {view.mark ? (
        <span className="jf-mark" style={{ left: pct(view.mark.x - cx, cw) }} aria-hidden="true">
          {view.mark.text}
        </span>
      ) : null}
    </div>
  );
}

/** Desktop view (d), phone view (m, under 768px) and an optional tablet view (t, 768 to 1023px, of tShot or the shot). With no phone or tablet view, the desktop view is reused. */
function Ui({ shot, mShot, tShot, d, m, t, eager }: { shot: Shot; mShot?: Shot; tShot?: Shot; d: View; m?: View; t?: View; eager?: boolean }) {
  return (
    <>
      <Window shot={shot} view={d} cap={1} className={`${m ? "jf-wrap--d" : ""}${t ? " jf-wrap--dt" : ""}`.trim()} eager={eager} />
      {t ? <Window shot={tShot ?? shot} view={t} cap={1} className="jf-wrap--t" /> : null}
      {m ? <Window shot={mShot ?? shot} view={m} cap={1} className="jf-wrap--m" /> : null}
    </>
  );
}

/** only="m": the frame exists on phone only (a second crop of the same capture, stacked in a jf-set). at: the portal screen, above the card. */
export function Frame({ shot, mShot, tShot, head, d = {}, m, t, eager, only, at }: { shot: Shot; mShot?: Shot; tShot?: Shot; head?: FrameHead; d?: View; m?: View; t?: View; eager?: boolean; only?: "m"; at?: PortalLocation }) {
  const capW = { d: (d.crop?.[2] ?? shot.w) / 2, m: m ? (m.crop?.[2] ?? mShot?.w ?? shot.w) / 2 : undefined, t: t ? (t.crop?.[2] ?? tShot?.w ?? shot.w) / 2 : undefined };
  return (
    <figure className={`jf-frame${only === "m" ? " jf-frame--m-only" : ""}${at ? " jf-frame--at" : ""}`}>
      {at ? <PortalPath at={at} width={capW} /> : null}
      <div className="jf-body">
        <Ui shot={shot} mShot={mShot} tShot={tShot} d={d} m={m} t={t} eager={eager} />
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
        <Frame key={s.id} shot={s.shot} head={{ step: s.step, final: s.final, verdict: s.verdict }} d={s.d} m={s.m} />
      ))}
    </div>
  );
}

export type PairCell = { readonly step?: string; readonly final?: boolean; readonly verdict?: string; readonly line?: string; readonly shot: Shot; readonly mShot?: Shot; readonly d?: View; readonly m?: View };

/** Two captures in one frame. */
export function FramePair({ cols, cells }: { cols?: string; cells: readonly [PairCell, PairCell] }) {
  return (
    <figure className="jf-frame" style={{ "--cols": cols ?? "minmax(0, 1fr) minmax(0, 1fr)" } as CSSProperties}>
      <div className="jf-pair">
        {cells.map((c, i) => (
          <div key={i} className="jf-cell">
            <div className="jf-body">
              <Ui shot={c.shot} mShot={c.mShot} d={c.d ?? {}} m={c.m} />
            </div>
            <Head
              head={{ step: c.step, final: c.final, verdict: c.verdict, line: c.line }}
              capW={{ d: (c.d?.crop?.[2] ?? c.shot.w) / 2, m: c.m ? (c.m.crop?.[2] ?? c.mShot?.w ?? c.shot.w) / 2 : undefined }}
            />
          </div>
        ))}
      </div>
    </figure>
  );
}
