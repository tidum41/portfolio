"use client";

/* r1217 pass 4 (Mudit 8:00 PM steer, <=600 words visual-first): compact visual diagrams and chart comparisons. */

import { Fragment, type ReactNode } from "react";
import DialogueChartLibrary from "@/components/dialogue/DialogueChartLibrary";
import DialogueRachelFrame from "@/components/dialogue/DialogueRachelFrame";
import { FRIDAY_SIDES, FRIDAY_TOTAL } from "@/components/dialogue/depth/hearthside";
import ChartStackedBar from "@/components/dialogue/product/chart/ChartStackedBar";
import ChartVizCard from "@/components/dialogue/product/chart/ChartVizCard";
import { dialogueProductFontClassName } from "@/components/dialogue/product/fonts";
import { ACCORDION_COMPARE, COUNTS_FRAMES, DEPTH_ARC, SOLUTION_LAYERS } from "@/components/dialogue/short/shortCopy";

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
          <span className="dlg-fig__sub" data-copy-status={P}>{s.afterSub}</span>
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

/* D7-arc: 5-step horizontal visual progression strip at the top of #depth. */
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

/* D7e: scrapped Accordion A and B vs kept Accordion C in one 3-column schematic row. */
export function AccordionCompareFigure() {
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
  return (
    <Frame name="depth-acc-compare" className="dlg-fig--acc">
      <div className="dlg-acc-grid">
        {scrapped.map((item, idx) => (
          <div key={item.tag} className="dlg-fig__col dlg-acc-card">
            {splitTag(item.tag)}
            <div className="dlg-fig__node dlg-acc-card__box">
              <div className="dlg-acc-wire" data-variant={idx === 0 ? "a" : "b"} aria-hidden>
                <div className="dlg-acc-wire__bar"><span className="dlg-acc-wire__s1" /><span className="dlg-acc-wire__s2" /></div>
                <div className="dlg-acc-wire__row"><span className="dlg-acc-wire__dot" /><span className="dlg-acc-wire__line" /></div>
                <div className="dlg-acc-wire__tray">
                  <div className="dlg-acc-wire__q" />
                  <div className="dlg-acc-wire__pill">{idx === 0 ? "+73" : "+223"}</div>
                </div>
              </div>
              <p className="dlg-fig__sub" data-copy-status={P}>{item.fault}</p>
            </div>
          </div>
        ))}
        <div className="dlg-fig__col dlg-acc-card dlg-acc-card--final">
          {splitTag(fin.tag)}
          <div className="dlg-fig__node dlg-acc-card__box dlg-acc-card__box--final">
            <div className="dlg-acc-wire dlg-acc-wire--c" aria-hidden>
              <div className="dlg-acc-wire__pin">
                <div className="dlg-acc-wire__bar"><span className="dlg-acc-wire__s1" /><span className="dlg-acc-wire__s2" /></div>
              </div>
              <div className="dlg-acc-wire__tray dlg-acc-wire__tray--c">
                <div className="dlg-acc-wire__row"><span className="dlg-acc-wire__dot" /><span className="dlg-acc-wire__line" /></div>
                <div className="dlg-acc-wire__q" />
                <div className="dlg-acc-wire__pager"><span>1–2</span><span>‹›</span></div>
              </div>
            </div>
            <p className="dlg-fig__sub" data-copy-status={P}>{fin.win}</p>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* D5, 1.1: two explored charts side by side + final split bar, keeping Mudit's exact plain descriptions verbatim. */
export function CountsExploredFigure() {
  const f = COUNTS_FRAMES;
  const [tag, rest] = [f.explored[2].split(": ")[0], f.explored[2].split(": ")[1]];
  return (
    <Frame name="counts-explored" className="dlg-fig--counts">
      <div className="dlg-fig__explored">
        <DialogueChartLibrary countsExplored countsCompact countsNotes={[f.under[0], f.under[1]]} />
      </div>
      <div className="dlg-fig__final">
        <p className="dlg-short-fighead" data-copy-status={P}>
          <span className="dlg-short-fighead__tag">{tag}:</span> <span className="dlg-short-fighead__text">{rest}</span>
        </p>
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
            </ChartVizCard>
          </div>
        </div>
        <p className="dlg-match__note" data-copy-status={P}>{f.under[2]}</p>
      </div>
    </Frame>
  );
}

/* D6, 1.2: Paper's dropped bar beside the live final bar, same width, height and legend place. */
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
                  { label: "Friday", value: 225, display: "225", focal: true },
                  { label: "Unsure", value: 75, display: "75", remainder: true },
                ]}
              />
            </div>
          </div>
        </div>
      </div>
    </Frame>
  );
}
