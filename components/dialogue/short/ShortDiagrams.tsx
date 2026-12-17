"use client";

/* r1218: compact visual diagrams and chart comparisons with review options (?d1=a|b|c, ?d2=a|b|c). */

import { Fragment, useState, type ReactNode } from "react";
import DialogueChartLibrary from "@/components/dialogue/DialogueChartLibrary";
import DialogueRachelFrame from "@/components/dialogue/DialogueRachelFrame";
import { FRIDAY_TOTAL } from "@/components/dialogue/depth/hearthside";
import ChartBarList from "@/components/dialogue/product/chart/ChartBarList";
import ChartStackedBar from "@/components/dialogue/product/chart/ChartStackedBar";
import ChartVizCard from "@/components/dialogue/product/chart/ChartVizCard";
import { dialogueProductFontClassName } from "@/components/dialogue/product/fonts";
import { ACCORDION_COMPARE, COUNTS_FRAMES, DEPTH_ARC, SOLUTION_LAYERS } from "@/components/dialogue/short/shortCopy";
import { useShortOpts } from "@/components/dialogue/short/useShortOpts";

const P = "proposal";

function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg className={`dlg-fig__arrow ${className}`} width="24" height="12" viewBox="0 0 48 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      <path d="M2 12H45M35 3L45 12L35 21" />
    </svg>
  );
}

function Frame({ name, children, className = "" }: { name: string; children: ReactNode; className?: string }) {
  return (
    <figure className="cs-figure dialogue-live-block" data-fig={name}>
      <DialogueRachelFrame tone="solution" className={`dlg-fig ${className}`}>{children}</DialogueRachelFrame>
    </figure>
  );
}

/* D3a: compact Before vs. After three-step speed-versus-depth visual. */
export function SolutionLayersFigure() {
  const s = SOLUTION_LAYERS;
  return (
    <Frame name="solution-layers" className="dlg-fig--layers">
      <div className="dlg-layers__before">
        <span className="dlg-layers__tag" data-copy-status={P}>{s.beforeLabel}</span>
        <span className="dlg-fig__sub" data-copy-status={P}>{s.beforeSub}</span>
      </div>
      <div className="dlg-layers__after">
        <div className="dlg-layers__head">
          <span className="dlg-layers__tag dlg-layers__tag--kept" data-copy-status={P}>{s.afterLabel}</span>
          {s.afterSub ? <span className="dlg-fig__sub" data-copy-status={P}>{s.afterSub}</span> : null}
        </div>
        <ol className="dlg-layers__steps" aria-label="Progressive depth inside one answer card">
          {s.steps.map((st, i) => (
            <Fragment key={st.title}>
              {i > 0 ? <li className="dlg-layers__arrow" aria-hidden><Arrow /></li> : null}
              <li className="dlg-fig__node dlg-layers__node">
                <span className="dlg-layers__kicker" data-copy-status={P}>{st.tag}</span>
                <span className="dlg-fig__title" data-copy-status={P}>{st.title}</span>
              </li>
            </Fragment>
          ))}
        </ol>
      </div>
    </Frame>
  );
}

/* D7-arc: 4-step plain-English visual progression strip at the top of #depth. */
export function DepthArcFigure() {
  return (
    <Frame name="depth-arc" className="dlg-fig--arc">
      <ol className="dlg-arc" aria-label="Depth entry iterations">
        {DEPTH_ARC.map((item) => (
          <li key={item.step} className="dlg-fig__node dlg-arc__node" data-kept={"kept" in item ? "" : undefined}>
            <span className="dlg-fig__title dlg-arc__title" data-copy-status={P}>{item.title}</span>
            <span className="dlg-fig__sub dlg-arc__verdict" data-copy-status={P}>{item.verdict}</span>
          </li>
        ))}
      </ol>
    </Frame>
  );
}

function AccWire({ variant }: { variant: "a" | "b" | "c" }) {
  const quoteCard = (short = false) => (
    <div className={`dlg-acc-wire__q ${variant === "c" ? "dlg-acc-wire__q--c" : ""}`}>
      <div className="dlg-acc-wire__qhead">
        <span className="dlg-acc-wire__avatar" />
        <span className="dlg-acc-wire__name" />
        <span className="dlg-acc-wire__time" />
      </div>
      <span className="dlg-acc-wire__qline" />
      {short ? null : <span className="dlg-acc-wire__qline dlg-acc-wire__qline--short" />}
    </div>
  );

  if (variant === "c") {
    return (
      <div className="dlg-acc-wire dlg-acc-wire--c" aria-hidden>
        <div className="dlg-acc-wire__pin">
          <div className="dlg-acc-wire__pinhead">
            <span className="dlg-acc-wire__bar"><span className="dlg-acc-wire__s1" /><span className="dlg-acc-wire__s2" /></span>
            <svg className="dlg-acc-wire__icon" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 2h4l-.6 3.2L9 6.8V8H3V6.8l1.6-1.6L4 2ZM6 8v3" />
            </svg>
          </div>
        </div>
        <div className="dlg-acc-wire__tray dlg-acc-wire__tray--c">
          <div className="dlg-acc-wire__row">
            <span className="dlg-acc-wire__dot" />
            <span className="dlg-acc-wire__line dlg-acc-wire__line--strong" />
            <span className="dlg-acc-wire__chev" />
          </div>
          <div className="dlg-acc-wire__qpair">
            {quoteCard(false)}
            {quoteCard(false)}
          </div>
          <div className="dlg-acc-wire__pager"><span>1–2</span><span>‹ ›</span></div>
        </div>
      </div>
    );
  }
  return (
    <div className="dlg-acc-wire" data-variant={variant} aria-hidden>
      <div className="dlg-acc-wire__clip">
        <div className="dlg-acc-wire__bar dlg-acc-wire__bar--scroll"><span className="dlg-acc-wire__s1" /><span className="dlg-acc-wire__s2" /></div>
        <svg className="dlg-acc-wire__up" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 10V2M3 5l3-3 3 3" />
        </svg>
      </div>
      <div className="dlg-acc-wire__tray">
        <div className="dlg-acc-wire__row"><span className="dlg-acc-wire__dot" /><span className="dlg-acc-wire__line" /></div>
        {quoteCard(false)}
        <div className="dlg-acc-wire__dead">
          <span className="dlg-acc-wire__dead-bar" />
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round">
            <path d="M2 2l6 6M8 2L2 8" />
          </svg>
        </div>
      </div>
    </div>
  );
}

/* D7e: Scrapped Accordion A and B vs kept Accordion C (?d2=a: 3-column; ?d2=b: interactive 448px switcher; ?d2=c: horizontal rows). */
export function AccordionCompareFigure() {
  const { d2 } = useShortOpts();
  const [active, setActive] = useState<"a" | "b" | "c">("c");
  const { scrapped, final: fin } = ACCORDION_COMPARE;
  const splitTag = (s: string) => {
    const i = s.indexOf(": ");
    return (
      <p className="dlg-short-fighead" data-copy-status={P}>
        <span className="dlg-short-fighead__tag">{s.slice(0, i + 1)}</span>{" "}
        <span className="dlg-short-fighead__text">{s.slice(i + 2)}</span>
      </p>
    );
  };

  if (d2 === "b") {
    const items = [
      { id: "c" as const, tag: fin.tag, text: fin.win, final: true },
      { id: "a" as const, tag: scrapped[0].tag, text: scrapped[0].fault, final: false },
      { id: "b" as const, tag: scrapped[1].tag, text: scrapped[1].fault, final: false },
    ];
    const cur = items.find((x) => x.id === active) ?? items[0];
    return (
      <Frame name="depth-acc-compare" className="dlg-fig--acc dlg-fig--acc-tabs">
        <div className="dlg-d2-stage">
          <div className="dlg-seg-bar" role="group" aria-label="Compare accordion iterations">
            {items.map((it) => (
              <button
                key={it.id}
                type="button"
                className="dlg-seg-bar__btn"
                aria-pressed={active === it.id}
                onClick={() => setActive(it.id)}
              >
                <span data-copy-status={P}>{it.tag.replace(/^.*?: /, "")}</span>
              </button>
            ))}
          </div>
          <div className={`dlg-fig__node dlg-acc-card__box ${cur.final ? "dlg-acc-card__box--final" : ""}`}>
            {splitTag(cur.tag)}
            <AccWire variant={cur.id} />
            <p className="dlg-fig__sub" data-copy-status={P}>{cur.text}</p>
          </div>
        </div>
      </Frame>
    );
  }

  return (
    <Frame name="depth-acc-compare" className={`dlg-fig--acc ${d2 === "c" ? "dlg-fig--acc-rows" : ""}`}>
      <div className={`dlg-acc-grid ${d2 === "c" ? "dlg-acc-grid--rows" : ""}`}>
        {scrapped.map((item, idx) => (
          <div key={item.tag} className="dlg-fig__col dlg-acc-card">
            {splitTag(item.tag)}
            <div className="dlg-fig__node dlg-acc-card__box">
              <AccWire variant={idx === 0 ? "a" : "b"} />
              <p className="dlg-fig__sub" data-copy-status={P}>{item.fault}</p>
            </div>
          </div>
        ))}
        <div className="dlg-fig__col dlg-acc-card dlg-acc-card--final">
          {splitTag(fin.tag)}
          <div className="dlg-fig__node dlg-acc-card__box dlg-acc-card__box--final">
            <AccWire variant="c" />
            <p className="dlg-fig__sub" data-copy-status={P}>{fin.win}</p>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* D5: split bar iterations (?d1=a: aligned 2-up explored with geometry guides + 448px final; ?d1=b: 448px vertical stack; ?d1=c: 448px interactive switcher).
   Keeps Mudit's three plain descriptions and labels verbatim. */
export function CountsExploredFigure() {
  const { d1 } = useShortOpts();
  const [step, setStep] = useState<0 | 1 | 2>(2);
  const f = COUNTS_FRAMES;
  const rows = [
    { label: "Friday", value: 225, display: "225", focal: true, remainder: false },
    { label: "Unsure", value: 75, display: "75", focal: false, remainder: true },
  ];
  const [tag, rest] = [f.explored[2].split(": ")[0], f.explored[2].split(": ")[1]];

  const finalCard = (
    <div className="dlg-live dlg-fig__card" inert aria-hidden>
      <div className={`dialogue-product-root dp-chat-panel-typography ${dialogueProductFontClassName}`}>
        <ChartVizCard>
          <ChartStackedBar
            lanes
            total={FRIDAY_TOTAL}
            segments={[
              { label: "Friday", value: 225, display: "225", focal: true },
              { label: "Unsure", value: 75, display: "75", remainder: true },
            ]}
          />
          <svg className="dlg-d1-span" viewBox="0 0 400 24" aria-hidden focusable="false">
            <path d="M1 2V10H399V2" fill="none" stroke="currentColor" strokeWidth="1.25" />
            <text x="200" y="21" textAnchor="middle" fill="currentColor" fontWeight="500">
              225 + 75 = 300
            </text>
          </svg>
        </ChartVizCard>
      </div>
    </div>
  );

  const colsCard = (
    <div className="dlg-live dlg-fig__card dlg-d1-cols" inert aria-hidden>
      <div className={`dialogue-product-root dp-chat-panel-typography dlg-templates__panel dlg-mini ${dialogueProductFontClassName}`} data-neutral="">
        <ChartVizCard>
          <ChartBarList vertical rows={rows} max={FRIDAY_TOTAL} />
        </ChartVizCard>
      </div>
    </div>
  );

  const rowsCard = (
    <div className="dlg-live dlg-fig__card dlg-d1-rows" inert aria-hidden>
      <div className={`dialogue-product-root dp-chat-panel-typography dlg-templates__panel dlg-mini ${dialogueProductFontClassName}`} data-neutral="">
        <ChartVizCard>
          <ChartBarList rows={rows} max={FRIDAY_TOTAL} />
        </ChartVizCard>
      </div>
    </div>
  );

  if (d1 === "b") {
    const items = [
      { head: f.explored[0], note: f.under[0], card: colsCard },
      { head: f.explored[1], note: f.under[1], card: rowsCard },
      { head: f.explored[2], note: f.under[2], card: finalCard },
    ];
    return (
      <Frame name="counts-explored" className="dlg-fig--counts dlg-fig--counts-stack">
        <div className="dlg-d1-stack">
          {items.map((it) => {
            const [t, r] = it.head.split(": ");
            return (
              <div key={it.head} className="dlg-d1-stack__item">
                <p className="dlg-short-fighead" data-copy-status={P}>
                  <span className="dlg-short-fighead__tag">{t}:</span> <span className="dlg-short-fighead__text">{r}</span>
                </p>
                {it.card}
                <p className="dlg-match__note" data-copy-status={P}>{it.note}</p>
              </div>
            );
          })}
        </div>
      </Frame>
    );
  }

  if (d1 === "c") {
    const cards = [colsCard, rowsCard, finalCard];
    return (
      <Frame name="counts-explored" className="dlg-fig--counts dlg-fig--counts-tabs">
        <div className="dlg-d1-stage">
          <div className="dlg-seg-bar" role="group" aria-label="Compare split bar iterations">
            {f.explored.map((label, i) => (
              <button
                key={label}
                type="button"
                className="dlg-seg-bar__btn"
                aria-pressed={step === i}
                onClick={() => setStep(i as 0 | 1 | 2)}
              >
                <span data-copy-status={P}>{label.split(": ")[1]}</span>
              </button>
            ))}
          </div>
          <div className="dlg-d1-stage__card">{cards[step]}</div>
          <ol className="dlg-d1-steps">
            {f.explored.map((label, i) => {
              const [t, r] = label.split(": ");
              return (
                <li key={label} className="dlg-d1-steps__item" data-active={step === i ? "" : undefined}>
                  <button type="button" className="dlg-d1-steps__btn" onClick={() => setStep(i as 0 | 1 | 2)}>
                    <span className="dlg-short-fighead" data-copy-status={P}>
                      <span className="dlg-short-fighead__tag">{t}:</span> <span className="dlg-short-fighead__text">{r}</span>
                    </span>
                    <span className="dlg-match__note" data-copy-status={P}>{f.under[i]}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </Frame>
    );
  }

  return (
    <Frame name="counts-explored" className="dlg-fig--counts">
      <div className="dlg-fig__explored dlg-d1-geometry">
        <DialogueChartLibrary countsExplored countsCompact countsNotes={[f.under[0], f.under[1]]} />
      </div>
      <div className="dlg-fig__final">
        <p className="dlg-short-fighead" data-copy-status={P}>
          <span className="dlg-short-fighead__tag">{tag}:</span> <span className="dlg-short-fighead__text">{rest}</span>
        </p>
        {finalCard}
        <p className="dlg-match__note" data-copy-status={P}>{f.under[2]}</p>
      </div>
    </Frame>
  );
}
