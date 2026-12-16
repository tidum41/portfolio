"use client";

/* r1214 part 3: the Paper images (crops in public/dialogue/iterations/) and the two live stills cropped for 2.2. Every Paper image is a real
   button that opens the existing CaseStudyLightbox, with alt text that says what the frame shows, width and height set, and lazy loading. */

import Image from "next/image";
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import CaseStudyLightbox from "@/components/CaseStudyLightbox";
import DialogueRachelFrame from "@/components/dialogue/DialogueRachelFrame";
import { DialogueDemoStill } from "@/components/dialogue/motion/DialogueDemoVideo";
import { DEPTH_DROPPED_PAIRS, DEPTH_ENTRIES, DEPTH_STRIP_FRAMES, DEPTH_STRIP_MARKS, DEPTH_STRIP_NOTES, EDGE_STATES, EDGE_STATE_NOTES } from "@/components/dialogue/short/shortCopy";
import { FigHead } from "@/components/dialogue/short/ShortParts";

const DIR = "/dialogue/iterations/";
const P = "proposal";

export function PaperImage({ file, alt, width, height, className = "", sizes = "(max-width: 600px) calc(100vw - 80px), 300px" }: { file: string; alt: string; width: number; height: number; className?: string; sizes?: string }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={btn} type="button" className={`dlg-paper ${className}`} onClick={() => setOpen(true)} aria-label={`Enlarge: ${alt}`} data-paper={file}>
        <Image src={`${DIR}${file}.webp`} alt={alt} width={width} height={height} sizes={sizes} loading="lazy" unoptimized />
      </button>
      <CaseStudyLightbox src={`${DIR}${file}.webp`} alt={alt} open={open} onClose={() => setOpen(false)} returnFocusRef={btn} annotate="dialogue-paper" />
    </>
  );
}

function Frame({ name, children, className = "" }: { name: string; children: ReactNode; className?: string }) {
  return (
    <figure className="cs-figure dialogue-live-block" data-fig={name}>
      <DialogueRachelFrame tone="solution" className={`dlg-fig ${className}`}>{children}</DialogueRachelFrame>
    </figure>
  );
}

/** The live still of a flow's poster, scaled to its column and cut from `from` down to `to` (selectors inside the still), so the control and the
 *  answer head show whole. The cut runs between lines of text, never through one: it is placed from the elements' own boxes. */
function CroppedStill({ demo, label, from, to }: { demo: "picker" | "toggles"; label: string; from: string; to: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [cut, setCut] = useState<{ top: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = host.current;
    if (!el) return;
    let raf = 0;
    const measure = () => {
      const still = el.querySelector<HTMLElement>(".dlg-live-still");
      const a = el.querySelector<HTMLElement>(from);
      const b = el.querySelector<HTMLElement>(to);
      if (!still || !still.hasAttribute("data-measured") || !a || !b) return;
      const base = still.getBoundingClientRect().top;
      const top = Math.max(0, a.getBoundingClientRect().top - base - 12);
      const bottom = b.getBoundingClientRect().bottom - base + 8;
      const h = bottom - top;
      if (h < 40) return;
      setCut((c) => (c && Math.abs(c.top - top) < 0.5 && Math.abs(c.h - h) < 0.5 ? c : { top, h }));
    };
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };
    schedule();
    const ro = new ResizeObserver(schedule);
    ro.observe(el);
    const mo = new MutationObserver(schedule);
    mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "data-measured"] });
    document.fonts?.ready.then(schedule);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); mo.disconnect(); };
  }, [from, to]);
  return (
    <div ref={host} className="dlg-crop" data-cut={cut ? "" : undefined} style={cut ? ({ "--cut-h": `${cut.h}px`, "--cut-top": `${-cut.top}px` } as CSSProperties) : undefined}>
      <div className="dlg-crop__inner">
        <DialogueDemoStill src="" label={label} live={{ demo, still: "beat" }} />
      </div>
    </div>
  );
}

/* D7b: the picker and the toggles, two columns, each cut to the control and the answer head. */
export function DroppedPairFigure() {
  const [a, b] = DEPTH_DROPPED_PAIRS;
  const head = (s: string, line: string) => <FigHead line={line}>{s}</FigHead>;
  return (
    <Frame name="depth-dropped-pairs" className="dlg-fig--pairs">
      <div className="dlg-fig__two">
        <div className="dlg-fig__col">
          {head(a.tag, a.line)}
          <CroppedStill demo="picker" label="The composer with a depth picker: Insight, Chart and People, with Chart picked, above the sent question and the answer's first line." from=".dp-user-bubble" to=".dp-study-chat__composer-box" />
        </div>
        <div className="dlg-fig__col">
          {head(b.tag, b.line)}
          <CroppedStill demo="toggles" label="The answer with Insight, Chart and People toggles at its top, with People open." from=".dlg-depth__opt" to=".dp-chart-viz-card" />
        </div>
      </div>
    </Frame>
  );
}

const STRIP = [
  { file: "underline-closed", alt: "Paper frame, lands closed: the chat with the count in the finding dotted underlined, a split bar in blue and brown, and a legend with 225 and 75, and no people showing." },
  { file: "underline-225", alt: "Paper frame, the 225 open: the count in the finding underlined, a line under the blue segment of the bar, source pills for Ana, Dev and plus 223 more, and Ana's quote." },
  { file: "underline-75", alt: "Paper frame, the 75 open: a line under the brown Unsure segment, source pills for Mei, Owen and plus 73 more, and Mei's quote." },
  { file: "underline-clip", alt: "Paper frame, clip in place: the bar and its underline pinned at the top of the card while Ana's quote and her video player play below it." },
];
/* Where each mark lands in its panel, as a share of the image: the end of the underline under the count, and the end of the line under the pinned bar. */
const STRIP_MARK: Record<number, { x: number; y: number; text: string }> = {
  1: { x: 39.2, y: 27.1, text: DEPTH_STRIP_MARKS.open225 },
  3: { x: 70.5, y: 19.8, text: DEPTH_STRIP_MARKS.clip },
};

/* D7c: the four Paper panels, 2x2. The radius scales with the width and the panel's shadow is drawn in CSS. A mark is a ring on its target and the same ring before its label. */
export function UnderlineStripFigure() {
  return (
    <Frame name="depth-strip" className="dlg-fig--strip">
      <ul className="dlg-strip">
        {STRIP.map((s, i) => {
          const m = STRIP_MARK[i];
          return (
            <li key={s.file} className="dlg-strip__item">
              <div className="dlg-strip__frame">
                <PaperImage file={s.file} alt={s.alt} width={896} height={1216} className="dlg-paper--panel" />
                {m ? <span className="dlg-ring" style={{ left: `${m.x}%`, top: `${m.y}%` }} aria-hidden /> : null}
              </div>
              <p className="dlg-strip__label" data-copy-status={P}>{DEPTH_STRIP_FRAMES[i]}</p>
              {m ? <p className="dlg-strip__mark" data-copy-status={P}><span className="dlg-ring dlg-ring--key" aria-hidden /><FigHeadText>{m.text}</FigHeadText></p> : DEPTH_STRIP_NOTES[i] ? <p className="dlg-strip__note" data-copy-status={P}>{DEPTH_STRIP_NOTES[i]}</p> : <p className="dlg-strip__mark" aria-hidden />}
            </li>
          );
        })}
      </ul>
    </Frame>
  );
}

/** "Dropped: underline as the button": the step word in medium, the rest in muted (the one figure head style). */
function FigHeadText({ children }: { children: string }) {
  const [a, b] = children.split(": ");
  return <span><span className="dlg-short-fighead__tag">{a}:</span> <span className="dlg-short-fighead__text">{b}</span></span>;
}

const ENTRY_IMG = [
  { file: "entry-rows", alt: "Paper frame, lane rows: the answer card with its bar and two legend rows, the 225 row open with a chevron, and Ana\u2019s quote under the card." },
  { file: "entry-peek", alt: "Paper frame, peek on hover: a floating card under the 225 legend with Ana, Dev and a plus 223 more pill, over the chat composer." },
  { file: "entry-page", alt: "Paper frame, evidence page: a back button and the path Study chat, Read it as this Friday, then the bar and the quotes from Ana and Dev filling the panel." },
];
const ENTRY_DIM: Record<string, [number, number]> = { "entry-rows": [928, 628], "entry-peek": [928, 612], "entry-page": [928, 620] };

/* D7d: three rows, the Paper frame at left and tag, name and line at right. */
export function EntriesFigure() {
  return (
    <Frame name="depth-entries" className="dlg-fig--entries">
      <ul className="dlg-entries">
        {DEPTH_ENTRIES.map((e, i) => (
          <li key={e.name} className="dlg-entries__row">
            <PaperImage file={ENTRY_IMG[i].file} alt={ENTRY_IMG[i].alt} width={ENTRY_DIM[ENTRY_IMG[i].file][0]} height={ENTRY_DIM[ENTRY_IMG[i].file][1]} className="dlg-paper--card" sizes="(max-width: 600px) calc(100vw - 80px), 300px" />
            <div className="dlg-entries__text">
              <span className="dlg-entries__tag" data-copy-status={P}>{e.tag}</span>
              <span className="dlg-fig__title" data-copy-status={P}>{e.name}</span>
              <span className="dlg-fig__sub" data-copy-status={P}>{e.line}</span>
            </div>
          </li>
        ))}
      </ul>
    </Frame>
  );
}

const STATE_IMG = [
  { file: "state-thin", alt: "Paper frame, thin data: a note that two people give an early signal, a suggestion to ask about repeat shoppers, and the follow-up split bar of 88 and 37 in blue and brown." },
  { file: "state-mixed", alt: "Paper frame, two questions in one: a question that asks two things, a split bar for the first, and a button for the second question." },
  { file: "state-empty", alt: "Paper frame, no interviews yet: the chat says this study has no interviews yet, and its composer asks to add interviews." },
  { file: "state-clip-failed", alt: "Paper frame, clip failed: Ana\u2019s quote with a message that the clip could not be played and a Try again button." },
];

/* D9: the edge states board, 2x2 (one column when the text would fall under 9px). */
export function EdgeStatesFigure() {
  return (
    <Frame name="edge-states" className="dlg-fig--strip">
      <ul className="dlg-strip dlg-strip--states">
        {STATE_IMG.map((s, i) => (
          <li key={s.file} className="dlg-strip__item">
            <div className="dlg-strip__frame"><PaperImage file={s.file} alt={s.alt} width={896} height={1216} className="dlg-paper--panel" /></div>
            <p className="dlg-strip__label" data-copy-status={P}>{EDGE_STATES[i]}</p>
            <p className="dlg-strip__note" data-copy-status={P}>{EDGE_STATE_NOTES[i]}</p>
          </li>
        ))}
      </ul>
    </Frame>
  );
}
