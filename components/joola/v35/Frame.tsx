"use client";

import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import FigureZoom from "@/components/joola/v68/FigureZoom";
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
 * wrap: the label breaks onto two lines with its last line on the run.
 * flipNarrow (t532): below a 640px column the labels grow (--jf-ann-s), so this leader mirrors to the left of x (a right-hand label would
 * leave the canvas). narrowDrop: in that narrow mirror the label also sits one line below its run, so it clears a neighbouring label on the run's line.
 * narrowX (t532): under a 292px column the tip moves here (shot px), so a long label stays on one line; under 262px it takes two lines above the card.
 * rise: extra straight stem in CSS px, for a target higher inside the card, so the run and label still sit on the ground.
 */
export type Ann = { readonly kind: "leader"; readonly x: number; readonly tipY: number; readonly dir: "up" | "down"; readonly flip?: boolean; readonly wrap?: boolean; readonly flipNarrow?: boolean; readonly narrowDrop?: boolean; readonly narrowX?: number; readonly rise?: number; readonly label: string; readonly veil?: readonly Rect[] };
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

/*
 * v56 (Mudit t378u): the restored H1b leader as ONE continuous path at fixed CSS px (ported from v54/port/CurvedLeader.tsx).
 * Only the tip is placed from the crop (x and tipY in shot px); the stem, the r8 quarter curve, the 18px run, the 4.5px
 * open chevron arms at 45 degrees and the label offset never scale with the crop, so the stem cannot stretch.
 * up: tip to run 25.41px (plus rise). down: 18.75px. Stroke 1.5, round caps and joins. Ink lands 5px short of the target.
 */
const HW = 0.75, RUN = 18, R = 8, ARM = 4.5, LABEL_DY = 10.91, LABEL_X = 23.2, LABEL_LH = 21;
/* t543u: the stem overlaps its end pieces under the same solid ink: it starts 0.5 inside the chevron and ends 1 inside the arc. */
const OV_TIP = 0.5, OV_TAIL = 1;
export function AnnLeader({ ann, crop, cardW }: { ann: Ann; crop: Rect; cardW: number }) {
  const [cx, cy, cw, ch] = crop;
  const up = ann.dir === "up";
  const d = up ? 1 : -1;
  const S = (up ? 25.41 : 18.75) + (ann.rise ?? 0);
  const sx = ann.flip ? -1 : 1;
  const o = d * 5;
  const far = o + d * S, apex = o + d * HW;
  const X = (v: number) => v * sx;
  const sweep = (d > 0) === (sx > 0) ? 1 : 0;
  /* t543u (iOS Safari gap at the card edge): no CSS length on any SVG child. The tip svg (chevron) and the tail svg (run + arc, its
     curve start at 0,0) carry static user-unit paths, each scaled by --jf-ann-s about its own box centre (50% 50%: the apex, the curve
     start). The stem between them is an HTML box placed by the same HTML calcs as the label, so its joins cannot drift with zoom.
     The apex stays `apex` px off the target at every scale (as before t543u), so the chevron box is centred there, not on the target. */
  const stemEnd = far - d * R;
  const stemH0 = Math.abs(apex - stemEnd);
  const tail = `M${X(RUN)},${d * R} L${X(R)},${d * R} A8,8 0 0 ${sweep} 0,0`;
  const chev = up ? "M-4.5,4.5 L0,0 L4.5,4.5" : "M-4.5,-4.5 L0,0 L4.5,-4.5";
  const pad = 4;
  const TB = ARM + pad; /* tip svg half-size (8.5) */
  const QB = RUN + pad; /* tail svg half-size (22) */
  /* E: canvas px from the tip to the card edge it leaves (bottom edge when up, top edge when down). The card does not scale, so the
     run is kept Q = far - E off the card, scaled: the curve start sits stemEnd * s - apex (s - 1) - d E (s - 1) from the tip (C below). */
  const E = +((((up ? cy + ch - ann.tipY : ann.tipY - cy) / cw) * cardW)).toFixed(2);
  const nx = ann.narrowX === undefined ? undefined : pct(ann.narrowX - cx, cw);
  const vars = { "--ld-x": nx ? `var(--ld-nx, ${pct(ann.x - cx, cw)})` : pct(ann.x - cx, cw), "--ld-xn": nx, "--ld-t": pct(ann.tipY - cy, ch) } as CSSProperties;
  const s = "var(--jf-ann-s)";
  const mdrop = up ? ` + var(--ld-mdrop, 0px) * ${s}` : ""; /* narrowDrop (globals.css): 21 mark px; up leaders only, as before */
  const C = `${+stemEnd.toFixed(2)}px * ${s} - ${apex}px * (${s} - 1) - ${d * E}px * (${s} - 1)${mdrop}`;
  const stemTop = up ? `calc(var(--ld-t) + ${apex}px + ${OV_TIP}px * ${s})` : `calc(var(--ld-t) + ${C} - ${OV_TAIL}px * ${s})`;
  const stemH = `max(0px, calc(${+(stemH0 + OV_TAIL - OV_TIP).toFixed(2)}px * ${s} - ${E}px * (${s} - 1)${mdrop}))`;
  /* t532: everything about the tip scales by --jf-ann-s (figure-zoom.css), so a label reads at least 12px at phone width.
     The label is centred on the run, which sits far * s - d * E (s - 1) from the tip. */
  const labelTop = `calc(var(--ld-t) + ${+(far - LABEL_DY - (ann.wrap && !up ? LABEL_LH : 0)).toFixed(2)}px * var(--jf-ann-s) - ${d * E}px * (var(--jf-ann-s) - 1) + var(--ld-drop, 0px))`;
  const labelPos: CSSProperties = ann.flip ? { right: `calc(100% - var(--ld-x) + ${LABEL_X}px * var(--jf-ann-s))` } : { left: `calc(var(--ld-x) + ${LABEL_X}px * var(--jf-ann-s))` };
  const ink = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <div className={`jf-leader jf-leader--${ann.dir} jf-leader--${ann.flip ? "left" : "right"}${ann.wrap ? " jf-leader--wrap" : ""}${ann.flipNarrow && !ann.flip ? " jf-leader--nflip" : ""}${ann.flipNarrow && ann.narrowDrop && !ann.flip ? " jf-leader--ndrop" : ""}${nx ? " jf-leader--nx" : ""}`} style={vars} aria-hidden="true">
      {/* t540: drawn once in one colour, on the ground and on the card alike (a second on-card colour read as a cut arrow). */}
      <svg className="jf-leader__mark jf-leader__tip" data-annot="mark" data-lead="curve-chevron" width={2 * TB} height={2 * TB} viewBox={`${-TB} ${-TB} ${2 * TB} ${2 * TB}`}
        style={{ left: `calc(var(--ld-x) - ${TB}px)`, top: `calc(var(--ld-t) + ${apex - TB}px)` }}>
        <path className="jf-leader__chevron" d={chev} {...ink} />
      </svg>
      <span className="jf-leader__stem" data-annot="mark" style={{ top: stemTop, height: stemH }} />
      <svg className="jf-leader__mark jf-leader__tail" data-annot="mark" width={2 * QB} height={2 * QB} viewBox={`${-QB} ${-QB} ${2 * QB} ${2 * QB}`}
        style={{ left: `calc(var(--ld-x) - ${QB}px)`, top: `calc(var(--ld-t) + ${C} - ${QB}px)` }}>
        <path className="jf-leader__path" d={tail} {...ink} />
      </svg>
      <span className="jf-leader__label" data-annot="label" style={{ top: labelTop, ...labelPos }}>{ann.label}</span>
    </div>
  );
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
    <div className={`jf-wrap${className}${view.mark ? " jf-wrap--mark" : ""}${view.ann ? ` jf-wrap--lead-${view.ann.dir}` : ""}`} style={{ "--ui-w": `${uiW}px` } as CSSProperties}>
      <div className="jf-ui jf-frame__ui jf-frame__card" data-align={view.specimen ? "specimen" : undefined} style={{ aspectRatio: `${cw} / ${ch}` }}>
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
      {view.ann ? <AnnLeader ann={view.ann} crop={crop} cardW={uiW} /> : null}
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
