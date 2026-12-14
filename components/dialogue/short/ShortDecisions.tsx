"use client";

/* Round 1211 D2: the design decision on /dialogue/short. Every card is an existing component or existing markup.
   Words not already on the site carry data-copy-status="proposal" (short-1211/cde/SPEC.md section 3). */

import { X } from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";
import { THIN_BAR } from "@/components/dialogue/DialogueCaseStudyContent";
import DialogueChartLibrary, { TOP_ASKS } from "@/components/dialogue/DialogueChartLibrary";
import DenominatorReveal from "@/components/dialogue/depth/DenominatorReveal/DenominatorReveal";
import { BY_GROUP, BY_GROUP_TITLE, CHOSEN_STEPS, FRIDAY_TOTAL } from "@/components/dialogue/depth/hearthside";
import ChartBarList from "@/components/dialogue/product/chart/ChartBarList";
import ChartVizCard from "@/components/dialogue/product/chart/ChartVizCard";
import { dialogueProductFontClassName } from "@/components/dialogue/product/fonts";
import { InfoCircleIcon } from "@/components/dialogue/product/icons";
import { REC, RoChart } from "@/app/dev/dialogue-charts/readability";
import { RuledOutMark } from "@/app/dev/dialogue-charts/why";
import "@/app/dev/dialogue-charts/readability.css";
import "@/app/dev/dialogue-charts/why.css";

const proposal = (text: string) => <span data-copy-status="proposal">{text}</span>;

/* D2: one question per row, the chart it beat on the left and the template kept on the right. */
const PANEL = `dialogue-product-root dp-chat-panel-typography dlg-templates__panel dlg-mini ${dialogueProductFontClassName}`;

function PairRow({ ask, outTag, out, reason, keptTag, kept }: { ask: string; outTag: ReactNode; out: ReactNode; reason: ReactNode; keptTag: ReactNode; kept: ReactNode }) {
  return (
    <div className="dlg-short-pair" role="listitem">
      <div className="dlg-match__why">
        <p className="dlg-match__ask">{ask}</p>
      </div>
      <div className="dlg-thin-miss dlg-counts-x">
        <div className="dlg-match__half">
          <p className="dlg-match__tag">{outTag}</p>
          {out}
          <p className="dlg-reason__row">
            <span className="dlg-reason__key dialogue-lib__mark" data-kind="con" aria-hidden><X size={16} weight="bold" /></span>
            <span>{reason}</span>
          </p>
        </div>
        <div className="dlg-match__half">
          <p className="dlg-match__tag" data-kept="">{keptTag}</p>
          {kept}
        </div>
      </div>
    </div>
  );
}

export function ShortDataViz() {
  return (
    <div className="dlg-short-viz" role="list">
      <PairRow
        ask="Do new and repeat shoppers read it the same way?"
        outTag="Ruled out: one percent scale"
        out={<div className="dlg-dx-denom--neutral"><DenominatorReveal option="relabel" phase="rate" title={BY_GROUP_TITLE} groups={BY_GROUP} inert /></div>}
        reason={proposal("One 0 to 100 scale treats 14 shoppers like 125.")}
        keptTag="Kept: each group out of its own size"
        kept={<DenominatorReveal option="hover-counts" title={BY_GROUP_TITLE} groups={BY_GROUP} inert />}
      />
      <PairRow
        ask={CHOSEN_STEPS[1].question}
        outTag="Ruled out: word cloud"
        out={<RuledOutMark t="ranked" />}
        reason={proposal("41 against 8 only spans 12 to 16px type.")}
        keptTag={proposal("Kept: ranked rows")}
        kept={
          <div className={PANEL} data-chart-series="single">
            <ChartVizCard title={CHOSEN_STEPS[1].title}>
              <ChartBarList max={TOP_ASKS[0].value} rows={TOP_ASKS.map((r, i) => ({ label: r.label, value: r.value, display: `${r.value} of ${FRIDAY_TOTAL}`, focal: i === 0 }))} />
            </ChartVizCard>
          </div>
        }
      />
      <PairRow
        ask="Which delivery badge most changed confidence to add to cart?"
        outTag={proposal("Ruled out: one bar, three parts")}
        out={<RuledOutMark t="pref" />}
        reason={proposal("In one bar, 110 can’t line up with 118.")}
        keptTag={proposal("Kept: one row each")}
        kept={<div className="dlg-chart-sheet"><RoChart opt={REC.pref} live={false} /></div>}
      />
      <PairRow
        ask={CHOSEN_STEPS[2].question}
        outTag="Explored: a bar for two people"
        out={<DialogueChartLibrary thinNearMiss />}
        reason={THIN_BAR.text}
        keptTag="Kept: a flag in place of the chart"
        kept={
          <div className={PANEL}>
            <ChartVizCard title={CHOSEN_STEPS[2].title}>
              <div className="dp-low-signal">
                <InfoCircleIcon className="dp-low-signal__icon" />
                <p className="dp-low-signal__text">Early signal, 2 people. A chart needs 3 or more.</p>
              </div>
            </ChartVizCard>
          </div>
        }
      />
    </div>
  );
}
