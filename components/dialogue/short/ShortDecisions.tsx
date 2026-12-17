"use client";

/* r1217 pass 4 (Mudit 8:00 PM steer, <=600 words visual-first): D2 chart comparisons, visual first, zero duplicate card titles. */

import { X } from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";
import DialogueChartLibrary, { TOP_ASKS } from "@/components/dialogue/DialogueChartLibrary";
import DenominatorReveal from "@/components/dialogue/depth/DenominatorReveal/DenominatorReveal";
import { BY_GROUP, FRIDAY_TOTAL, PREFERENCE, PREF_SORTED } from "@/components/dialogue/depth/hearthside";
import ChartBarList from "@/components/dialogue/product/chart/ChartBarList";
import ChartStackedBar from "@/components/dialogue/product/chart/ChartStackedBar";
import ChartVizCard from "@/components/dialogue/product/chart/ChartVizCard";
import { dialogueProductFontClassName } from "@/components/dialogue/product/fonts";
import { InfoCircleIcon } from "@/components/dialogue/product/icons";
import "@/app/dev/dialogue-charts/readability.css";
import "@/app/dev/dialogue-charts/why.css";

const proposal = (text: string) => <span data-copy-status="proposal">{text}</span>;

const PANEL = `dialogue-product-root dp-chat-panel-typography dlg-templates__panel dlg-mini ${dialogueProductFontClassName}`;
const PREF_ROWS = PREF_SORTED.map((id, i) => {
  const p = PREFERENCE.find((x) => x.id === id)!;
  return { label: p.label, value: p.count, display: `${p.count} of ${FRIDAY_TOTAL}`, focal: i === 0 };
});
const CLOUD_COMPACT = [
  { label: "Exact date", size: "16px" },
  { label: "Which Friday", size: "14px" },
  { label: "Pickup", size: "12px" },
] as const;
const PREF_BAR_COMPACT = [
  { label: "Friday", value: 118, display: "118", focal: true },
  { label: "$50", value: 72, display: "72", secondary: true },
  { label: "30d", value: 110, display: "110", remainder: true },
] as const;

const SHORT_BY_GROUP = [
  { ...BY_GROUP[0], label: "New" },
  { ...BY_GROUP[1], label: "Repeat" },
] as const;

function PairRow({ outTag, out, reason, keptTag, kept }: { outTag: ReactNode; out: ReactNode; reason: ReactNode; keptTag: ReactNode; kept: ReactNode }) {
  return (
    <div className="dlg-short-pair" role="listitem">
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
        outTag={proposal("Dropped: % scale")}
        out={<div className="dlg-dx-denom--neutral"><DenominatorReveal option="relabel" phase="rate" title="" groups={SHORT_BY_GROUP} inert /></div>}
        reason={proposal("Treats 14 like 125.")}
        keptTag={proposal("Own-group")}
        kept={<DenominatorReveal option="hover-counts" title="" groups={BY_GROUP} inert />}
      />
      <PairRow
        outTag={proposal("Dropped: word cloud")}
        out={
          <div className={`${PANEL} dlg-why-mark`} role="img" aria-label="Ruled out: word cloud of asks">
            <ChartVizCard>
              <div className="dlg-why-cloud" data-legible="">
                {CLOUD_COMPACT.map((r) => <span key={r.label} style={{ fontSize: r.size }}>{r.label}</span>)}
              </div>
            </ChartVizCard>
          </div>
        }
        reason={proposal("Barely shifts type size.")}
        keptTag={proposal("Ranked rows")}
        kept={
          <div className={PANEL} data-chart-series="single">
            <ChartVizCard>
              <ChartBarList max={TOP_ASKS[0].value} rows={TOP_ASKS.slice(0, 3).map((r, i) => ({ label: r.label, value: r.value, display: String(r.value), focal: i === 0 }))} note={`of ${FRIDAY_TOTAL}`} />
            </ChartVizCard>
          </div>
        }
      />
      <PairRow
        outTag={proposal("Dropped: 3-part bar")}
        out={
          <div className={`${PANEL} dlg-why-mark`} role="img" aria-label="Ruled out: one bar, 118, 72 and 110 of 300">
            <ChartVizCard>
              <ChartStackedBar lanes total={FRIDAY_TOTAL} segments={[...PREF_BAR_COMPACT]} />
            </ChartVizCard>
          </div>
        }
        reason={proposal("No shared start line.")}
        keptTag={proposal("Preference rows")}
        kept={
          <div className={PANEL} data-chart-series="single">
            <ChartVizCard>
              <ChartBarList max={FRIDAY_TOTAL} rows={PREF_ROWS} />
            </ChartVizCard>
          </div>
        }
      />
      <PairRow
        outTag={proposal("Dropped: bar for 2")}
        out={<DialogueChartLibrary thinNearMiss countsCompact />}
        reason={proposal("Looks like a pattern.")}
        keptTag={proposal("Text flag")}
        kept={
          <div className={PANEL}>
            <ChartVizCard>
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
