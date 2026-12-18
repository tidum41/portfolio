"use client";

/* r1217 pass 2: the Paper images (crops in public/dialogue/iterations/) and the two live stills cropped for 2.2. Every Paper image is a real
   button that opens the existing CaseStudyLightbox, with alt text that says what the frame shows, width and height set, and lazy loading. */

import Image from "next/image";
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import CaseStudyLightbox from "@/components/CaseStudyLightbox";
import DialogueRachelFrame from "@/components/dialogue/DialogueRachelFrame";
import { DialogueDemoStill } from "@/components/dialogue/motion/DialogueDemoVideo";
import { DEPTH_DROPPED_PAIRS, DEPTH_ENTRIES, EDGE_NOTES, EDGE_STATES } from "@/components/dialogue/short/shortCopy";
import { FigHead } from "@/components/dialogue/short/ShortParts";
import { useShortOpts } from "@/components/dialogue/short/useShortOpts";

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
          <CroppedStill demo="picker" label="The composer with a depth picker: Insight, Chart and People, with Chart picked." from=".dlg-depth__opt" to=".dp-study-chat__composer-box" />
        </div>
        <div className="dlg-fig__col">
          {head(b.tag, b.line)}
          <CroppedStill demo="toggles" label="The answer with Insight, Chart and People toggles at its top, with People open." from=".dlg-depth__opt" to=".dp-chart-viz-card" />
        </div>
      </div>
    </Frame>
  );
}

const ENTRY_IMG = [
  { file: "underline-225", alt: "Dropped underline count: the count in the finding underlined as a button, with a line under the blue segment and Ana's quote below." },
  { file: "entry-peek", alt: "Dropped peek on hover: a floating card under the 225 legend with Ana, Dev and a plus 223 more pill, over the chat composer." },
  { file: "entry-page", alt: "Dropped evidence page: a back button and the path Study chat, Read it as this Friday, then the bar and quotes filling the panel." },
];
const ENTRY_DIM: Record<string, [number, number]> = { "underline-225": [896, 1216], "entry-peek": [928, 612], "entry-page": [928, 620] };

/* D7d: dropped entry explorations (?d2=a|b: compact 3-column horizontal strip with clickable Paper frames
   and a Hover-vs-Touch micro-toggle on Hover peek; ?d2=c: 448px interactive tabbed viewer). */
export function EntriesFigure() {
  const { d2 } = useShortOpts();
  const [idx, setIdx] = useState(0);
  const [peekMode, setPeekMode] = useState<"desktop" | "touch">("desktop");

  if (d2 === "c") {
    const e = DEPTH_ENTRIES[idx];
    const img = ENTRY_IMG[idx];
    return (
      <Frame name="depth-entries" className="dlg-fig--entries dlg-fig--entries-tabs">
        <div className="dlg-d2-stage">
          <div className="dlg-seg-bar" role="group" aria-label="Dropped depth entry patterns">
            {DEPTH_ENTRIES.map((item, i) => (
              <button
                key={item.name}
                type="button"
                className="dlg-seg-bar__btn"
                aria-pressed={idx === i}
                onClick={() => setIdx(i)}
              >
                <span data-copy-status={P}>{item.name}</span>
              </button>
            ))}
          </div>
          <div className="dlg-entries-focus">
            <PaperImage
              file={img.file}
              alt={img.alt}
              width={ENTRY_DIM[img.file][0]}
              height={ENTRY_DIM[img.file][1]}
              className="dlg-paper--card dlg-paper--thumb"
              sizes="(max-width: 600px) calc(100vw - 80px), 448px"
            />
            <div className="dlg-entries__text">
              <span className="dlg-fig__title" data-copy-status={P}>{e.name}</span>
              <span className="dlg-fig__sub" data-copy-status={P}>{e.line}</span>
            </div>
          </div>
        </div>
      </Frame>
    );
  }

  return (
    <Frame name="depth-entries" className="dlg-fig--entries dlg-fig--entries-3up">
      <ul className="dlg-entries dlg-entries--3up">
        {DEPTH_ENTRIES.map((e, i) => {
          const isPeek = ENTRY_IMG[i].file === "entry-peek";
          return (
            <li key={e.name} className="dlg-entries__row" data-touch-lost={isPeek && peekMode === "touch" ? "" : undefined}>
              <div className="dlg-entries__media">
                <PaperImage
                  file={ENTRY_IMG[i].file}
                  alt={ENTRY_IMG[i].alt}
                  width={ENTRY_DIM[ENTRY_IMG[i].file][0]}
                  height={ENTRY_DIM[ENTRY_IMG[i].file][1]}
                  className="dlg-paper--card dlg-paper--thumb"
                  sizes="(max-width: 600px) calc(100vw - 80px), 200px"
                />
                {isPeek && peekMode === "touch" ? (
                  <span className="dlg-entries__lost" aria-live="polite" data-copy-status={P}>No hover on touch</span>
                ) : null}
              </div>
              <div className="dlg-entries__text">
                <div className="dlg-entries__head">
                  <span className="dlg-fig__title" data-copy-status={P}>{e.name}</span>
                  {isPeek ? (
                    <button
                      type="button"
                      className="dlg-mini-toggle"
                      aria-pressed={peekMode === "touch"}
                      onClick={() => setPeekMode((m) => (m === "desktop" ? "touch" : "desktop"))}
                      data-copy-status={P}
                    >
                      {peekMode === "touch" ? "Desktop" : "Touch"}
                    </button>
                  ) : null}
                </div>
                <span className="dlg-fig__sub" data-copy-status={P}>{e.line}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </Frame>
  );
}

const STATE_IMG = [
  { file: "state-thin", alt: "Edge state, thin data: a note that two people give an early signal, a suggestion to ask about repeat shoppers, and the follow-up split bar of 88 and 37 in blue and brown." },
  { file: "state-mixed", alt: "Edge state, two questions in one: a question that asks two things, a split bar for the first, and a button for the second question." },
  { file: "state-empty", alt: "Edge state, no interviews yet: the chat says this study has no interviews yet, and its composer asks to add interviews." },
  { file: "state-clip-failed", alt: "Edge state, clip failed: Ana\u2019s quote with a message that the clip could not be played and a Try again button." },
];

/* D9: edge states board (?learn=a: large 2x2 readable panels ~288px wide; ?learn=b: interactive 448px inspector; ?learn=c: 2x2 with guardrail notes). */
export function EdgeStatesFigure() {
  const { learn, words } = useShortOpts();
  const [idx, setIdx] = useState(0);

  if (learn === "b") {
    const s = STATE_IMG[idx];
    return (
      <Frame name="edge-states" className="dlg-fig--strip dlg-fig--edge-tabs">
        <div className="dlg-d2-stage">
          <div className="dlg-seg-bar" role="group" aria-label="Edge states">
            {EDGE_STATES.map((label, i) => (
              <button
                key={label}
                type="button"
                className="dlg-seg-bar__btn"
                aria-pressed={idx === i}
                onClick={() => setIdx(i)}
              >
                <span data-copy-status={P}>{label}</span>
              </button>
            ))}
          </div>
          <div className="dlg-edge-focus">
            <PaperImage file={s.file} alt={s.alt} width={896} height={1216} className="dlg-paper--panel" sizes="(max-width: 600px) calc(100vw - 80px), 448px" />
            <p className="dlg-strip__label" data-copy-status={P}>{EDGE_STATES[idx]}</p>
            <p className="dlg-strip__note" data-copy-status={P}>{EDGE_NOTES[idx]}</p>
          </div>
        </div>
      </Frame>
    );
  }

  return (
    <Frame name="edge-states" className="dlg-fig--strip">
      <ul className="dlg-strip dlg-strip--states">
        {STATE_IMG.map((s, i) => (
          <li key={s.file} className="dlg-strip__item">
            <div className="dlg-strip__frame">
              <PaperImage
                file={s.file}
                alt={s.alt}
                width={896}
                height={1216}
                className="dlg-paper--panel"
                sizes="(max-width: 600px) calc(100vw - 80px), 288px"
              />
            </div>
            <p className="dlg-strip__label" data-copy-status={P}>{EDGE_STATES[i]}</p>
            {words !== "b" ? null : <p className="dlg-strip__note" data-copy-status={P}>{EDGE_NOTES[i]}</p>}
          </li>
        ))}
      </ul>
    </Frame>
  );
}
