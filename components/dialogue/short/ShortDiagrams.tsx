"use client";

/* r1214 part 3: the diagrams and annotated visuals. Words come from shortCopy.ts (r1214/claude/COPY.md). Every figure sits in the existing
   DialogueRachelFrame well (the figure ground). Nodes are the surface fill, a hairline and an 8px radius; arrows are inline SVG at 1.5px
   with fixed-size heads and are aria-hidden. Chart marks use the chart tokens through the product's own chart components; no cherry here. */

import { Fragment, type ReactNode } from "react";
import { FigureNotes } from "@/components/dialogue/DialogueCaseStudyContent";
import DialogueChartLibrary, { TOP_ASKS } from "@/components/dialogue/DialogueChartLibrary";
import DialogueRachelFrame from "@/components/dialogue/DialogueRachelFrame";
import { BY_GROUP, FRIDAY_FINDING, FRIDAY_SIDES, FRIDAY_TOTAL, PREFERENCE, PREF_SORTED } from "@/components/dialogue/depth/hearthside";
import ChartBarList from "@/components/dialogue/product/chart/ChartBarList";
import ChartStackedBar from "@/components/dialogue/product/chart/ChartStackedBar";
import ChartVizCard from "@/components/dialogue/product/chart/ChartVizCard";
import { dialogueProductFontClassName } from "@/components/dialogue/product/fonts";
import ShortDepthEntry from "@/components/dialogue/short/ShortDepthEntry";
import ShortQuoteTray from "@/components/dialogue/short/ShortQuoteTray";
import { FigHead } from "@/components/dialogue/short/ShortParts";
import { CHART_TEMPLATES, COUNTS_FRAMES, PROBLEM_FLOW, RESEARCH_MAP, RESEARCH_TILES, SOLUTION_CALLOUTS } from "@/components/dialogue/short/shortCopy";
import { QuoteRow } from "@/components/dialogue/live/DialogueMotionStage";
import { ANA_TRANSCRIPT, ASK_ROW_QUOTES } from "@/lib/dialogue/product/sampleData";

const noop = () => {};
const P = "proposal";

/** A fixed-size arrow head on a 1.5px line. `down` turns it for the stacked layout. */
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

/* D1: the broken verification loop. */
export function ProblemFlowFigure() {
  const { nodes, back } = PROBLEM_FLOW;
  return (
    <Frame name="problem-flow">
      <ol className="dlg-flow4" aria-label="How a follow-up question ended">
        {nodes.map((n, i) => (
          <Fragment key={n.title}>
            {i > 0 ? <li className="dlg-flow4__arrow" aria-hidden><Arrow /></li> : null}
            <li className="dlg-fig__node dlg-flow4__node" data-accent={"accent" in n ? "" : undefined}>
              <span className="dlg-fig__title" data-copy-status={P}>{n.title}</span>
              <span className="dlg-fig__sub" data-copy-status={P}>{n.sub}</span>
            </li>
          </Fragment>
        ))}
      </ol>
      <div className="dlg-flow4__wire" aria-hidden>
        <svg className="dlg-flow4__head" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M3 15L12 5L21 15" /></svg>
      </div>
      <p className="dlg-flow4__back" data-copy-status={P}>
        <svg className="dlg-flow4__ret" width="14" height="12" viewBox="0 0 28 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false"><path d="M26 2V11H3M10 4L3 11L10 18" /></svg>
        <span>{back}</span>
      </p>
    </Frame>
  );
}

/* D2: four findings and the map from questions to what an answer needs. */
export function ResearchFigure() {
  const m = RESEARCH_MAP;
  return (
    <Frame name="research">
      <ul className="dlg-tiles4" aria-label="Research findings">
        {RESEARCH_TILES.map((t) => (
          <li key={t.num} className="dlg-fig__node dlg-tiles4__tile">
            <span className="dlg-tiles4__num" data-copy-status={P}>{t.num}</span>
            <span className="dlg-tiles4__text" data-copy-status={P}>{t.text}</span>
            <span className="dlg-tiles4__src" data-copy-status={P}>{t.src}</span>
          </li>
        ))}
      </ul>
      <div className="dlg-map">
        <section className="dlg-fig__node dlg-map__card" aria-label={m.left}>
          <h3 className="dlg-fig__cardhead" data-copy-status={P}>{m.left}</h3>
          <ul className="dlg-map__rows">
            {m.rows.map((r) => (
              <li key={r.q} className="dlg-map__row">
                <span className="dlg-map__q" data-copy-status={P}>{r.q}</span>
                <span className="dlg-map__who" data-copy-status={P}>{r.who}</span>
              </li>
            ))}
          </ul>
        </section>
        <span className="dlg-map__arrow" aria-hidden><Arrow /></span>
        <section className="dlg-map__right" aria-label={m.right}>
          <h3 className="dlg-fig__cardhead dlg-map__righthead" data-copy-status={P}>{m.right}</h3>
          {m.nodes.map((n) => (
            <p key={n.title} className="dlg-fig__node dlg-map__node">
              <span className="dlg-fig__title" data-copy-status={P}>{n.title}</span>
              <span className="dlg-fig__sub" data-copy-status={P}>{n.sub}</span>
            </p>
          ))}
        </section>
      </div>
    </Frame>
  );
}

/** The answer card as a picture: the real card parts (ShortDepthEntry, ShortQuoteTray), one side open, nothing moves. */
function StaticAnswerCard({ open, playing }: { open: "friday" | "unsure"; playing?: string }) {
  const side = FRIDAY_SIDES;
  const quotes = open === "friday" ? ASK_ROW_QUOTES.split.friday : ASK_ROW_QUOTES.split.unsure;
  return (
    <div className="dlg-live dlg-fig__card" data-notes-host inert aria-hidden>
      <div className={`dialogue-product-root dp-chat-panel-typography ${dialogueProductFontClassName}`}>
        <ChartVizCard title={FRIDAY_FINDING}>
          <ShortDepthEntry
            total={FRIDAY_TOTAL}
            segments={[
              { id: "friday", label: side.friday.label, value: side.friday.count, focal: true },
              { id: "unsure", label: side.unsure.label, value: side.unsure.count, remainder: true },
            ]}
            openId={open}
            onOpenChange={noop}
            renderSample={() => (
              <ShortQuoteTray
                quotes={quotes}
                total={open === "friday" ? 225 : 75}
                playing={null}
                onPlay={noop}
                renderQuote={(q) => <QuoteRow key={q.participant} q={q} open={playing === q.participant} playSec={4} transcript={playing === q.participant && q.participant === "Ana" ? ANA_TRANSCRIPT : undefined} />}
              />
            )}
          />
        </ChartVizCard>
      </div>
    </div>
  );
}

/* D3: the answer card with the 225 open and Ana's clip playing, three callouts level with their zones. */
export function SolutionFigure() {
  const notes = [
    { anchor: ".dlg-fig-solution .dp-chart-title", text: SOLUTION_CALLOUTS[0] },
    { anchor: ".dlg-fig-solution .dlg-depth-entry__row[aria-expanded='true']", text: SOLUTION_CALLOUTS[1] },
    { anchor: ".dlg-fig-solution .dlg-live__clip", text: SOLUTION_CALLOUTS[2] },
  ];
  return (
    <>
      <figure className="cs-figure dialogue-live-block" data-fig="solution-card">
        <DialogueRachelFrame tone="solution" className="dlg-fig dlg-fig-solution">
          <StaticAnswerCard open="friday" playing="Ana" />
          <FigureNotes panel=".dlg-fig__card" notes={notes} />
        </DialogueRachelFrame>
      </figure>
      <ol className="dlg-short-notes dlg-short-notes--num" aria-label="What each part of the card does">
        {SOLUTION_CALLOUTS.map((t) => <li key={t} data-copy-status={P}>{t}</li>)}
      </ol>
    </>
  );
}

/* D5, 1.1: the two explored charts side by side, then the final split bar full width with the 75 open. */
export function CountsExploredFigure() {
  const f = COUNTS_FRAMES;
  const [tag, rest] = [f.explored[2].split(": ")[0], f.explored[2].split(": ")[1]];
  return (
    <Frame name="counts-explored" className="dlg-fig--counts">
      <div className="dlg-fig__explored">
        <DialogueChartLibrary countsExplored countsNotes={[f.under[0], f.under[1]]} />
      </div>
      <div className="dlg-fig__final">
        <p className="dlg-short-fighead" data-copy-status={P}>
          <span className="dlg-short-fighead__tag">{tag}:</span> <span className="dlg-short-fighead__text">{rest}</span>
        </p>
        <StaticAnswerCard open="unsure" />
        <p className="dlg-match__note" data-copy-status={P}>{f.under[2]}</p>
      </div>
    </Frame>
  );
}

/* D6, 1.2: Paper's dropped bar (an image, so no cherry in live CSS) beside the live final bar, same width, height and legend place. */
export function CountsPaletteFigure({ crop }: { crop: ReactNode }) {
  const [d, fin] = COUNTS_FRAMES.palette;
  const head = (s: string) => {
    const [a, b] = s.split(": ");
    return <p className="dlg-short-fighead" data-copy-status={P}><span className="dlg-short-fighead__tag">{a}:</span> <span className="dlg-short-fighead__text">{b}</span></p>;
  };
  return (
    <Frame name="counts-palette" className="dlg-fig--palette">
      <div className="dlg-fig__two">
        <div className="dlg-fig__col">
          {head(d)}
          <div className="dlg-pal__crop">{crop}</div>
        </div>
        <div className="dlg-fig__col">
          {head(fin)}
          <div className="dlg-pal__livewrap">
          <div className={`dialogue-product-root dp-chat-panel-typography dlg-pal__live ${dialogueProductFontClassName}`}>
            <ChartStackedBar
              lanes
              total={FRIDAY_TOTAL}
              segments={[
                { label: FRIDAY_SIDES.friday.label, value: 225, display: "225", focal: true },
                { label: FRIDAY_SIDES.unsure.label, value: 75, display: "75", remainder: true },
              ]}
            />
          </div>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* D4, 3.1: four rows. A mini chart from the chart tokens with the mock's values, the form and its question, and the basis. */
const GROUP_ROWS = BY_GROUP.map((g, i) => ({ label: g.label, value: g.count / g.of, display: `${g.count} of ${g.of}`, focal: i === 0, secondary: i > 0 }));
const RANK_ROWS = TOP_ASKS.slice(0, 3).map((r, i) => ({ label: r.label, value: r.value, display: `${r.value} of ${FRIDAY_TOTAL}`, focal: i === 0 }));
const PREF_ROWS = PREF_SORTED.map((id, i) => { const p = PREFERENCE.find((x) => x.id === id)!; return { label: p.label, value: p.count, display: `${p.count} of ${FRIDAY_TOTAL}`, focal: i === 0 }; });

function Mini({ index }: { index: number }) {
  if (index === 0) return <ChartStackedBar lanes total={FRIDAY_TOTAL} segments={[{ label: FRIDAY_SIDES.friday.label, value: 225, display: "225", focal: true }, { label: "Unsure", value: 75, display: "75", remainder: true }]} />;
  if (index === 1) return <ChartBarList rows={GROUP_ROWS} max={1} />;
  if (index === 2) return <ChartBarList rows={RANK_ROWS} max={RANK_ROWS[0].value} />;
  return <ChartBarList rows={PREF_ROWS} max={FRIDAY_TOTAL} />;
}

export function ChartTemplatesFigure() {
  return (
    <Frame name="chart-templates">
      <ol className="dlg-tpl" aria-label="Four chart templates">
        {CHART_TEMPLATES.map((t, i) => (
          <li key={t.form} className="dlg-fig__node dlg-tpl__row">
            <div className={`dialogue-product-root dp-chat-panel-typography dlg-templates__panel dlg-mini dlg-tpl__chart ${dialogueProductFontClassName}`} data-chart-series={i >= 2 ? "single" : undefined} aria-hidden>
              <Mini index={i} />
            </div>
            <div className="dlg-tpl__what">
              <span className="dlg-fig__title" data-copy-status={P}>{t.form}</span>
              <span className="dlg-fig__sub dlg-tpl__q" data-copy-status={P}>{t.q}</span>
            </div>
            <span className="dlg-fig__sub dlg-tpl__basis" data-copy-status={P}>{t.basis}</span>
          </li>
        ))}
      </ol>
    </Frame>
  );
}
