"use client";

/* r1218: Decision 3 Charts — one focused card per template inside a 640px well, with Kept as the primary default
   and an explicit interactive toggle/hover control to inspect the dropped alternative with zero layout shift.
   Options behind ?charts=a|b|c (default a). */

import { ArrowsLeftRight, Check, X } from "@phosphor-icons/react/dist/ssr";
import { useState, type ReactNode } from "react";
import DialogueChartLibrary, { TOP_ASKS } from "@/components/dialogue/DialogueChartLibrary";
import DialogueRachelFrame from "@/components/dialogue/DialogueRachelFrame";
import DenominatorReveal from "@/components/dialogue/depth/DenominatorReveal/DenominatorReveal";
import { BY_GROUP, FRIDAY_TOTAL, PREFERENCE, PREF_SORTED } from "@/components/dialogue/depth/hearthside";
import ChartBarList from "@/components/dialogue/product/chart/ChartBarList";
import ChartStackedBar from "@/components/dialogue/product/chart/ChartStackedBar";
import ChartVizCard from "@/components/dialogue/product/chart/ChartVizCard";
import { dialogueProductFontClassName } from "@/components/dialogue/product/fonts";
import { InfoCircleIcon } from "@/components/dialogue/product/icons";
import { useShortOpts } from "@/components/dialogue/short/useShortOpts";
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

type ChartCardSpec = {
  id: string;
  keptLabel: string;
  droppedLabel: string;
  keptReason: string;
  reason: string;
  kept: ReactNode;
  dropped: ReactNode;
  slotSize: "xs" | "sm" | "lg";
};

function InteractiveChartCard({
  spec,
  mode,
}: {
  spec: ChartCardSpec;
  mode: "a" | "b" | "c";
}) {
  const [pinned, setPinned] = useState<"kept" | "dropped">("kept");
  const [hovered, setHovered] = useState(false);

  const reduced =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const showDropped = pinned === "dropped" || (!reduced && hovered);

  return (
    <div className="dlg-chart-card" role="listitem" data-state={showDropped ? "dropped" : "kept"}>
      <div className="dlg-chart-card__stage">
        <div className="dlg-chart-card__head">
          <p className="dlg-chart-card__title" data-copy-status="proposal">
            {showDropped ? `Dropped: ${spec.droppedLabel}` : spec.keptLabel}
          </p>
          {mode === "b" ? (
            <div className="dlg-chart-toggle" role="group" aria-label={`Compare ${spec.keptLabel} and ${spec.droppedLabel}`}>
              <button
                type="button"
                className="dlg-chart-toggle__btn"
                aria-pressed={!showDropped}
                onClick={() => {
                  setPinned("kept");
                  setHovered(false);
                }}
              >
                <span data-copy-status="proposal">Kept</span>
              </button>
              <button
                type="button"
                className="dlg-chart-toggle__btn"
                aria-pressed={showDropped}
                onMouseEnter={() => setHovered(true)}
                onMouseLeave={() => setHovered(false)}
                onClick={() => {
                  setPinned((p) => (p === "dropped" ? "kept" : "dropped"));
                  setHovered(false);
                }}
              >
                <span data-copy-status="proposal">Dropped</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="dlg-chart-pill dlg-chart-pill--swap"
              aria-pressed={pinned === "dropped"}
              aria-label={showDropped ? `Show kept ${spec.keptLabel}` : `Compare dropped ${spec.droppedLabel}`}
              onMouseEnter={() => setHovered(true)}
              onMouseLeave={() => setHovered(false)}
              onClick={() => {
                setPinned((p) => (p === "dropped" ? "kept" : "dropped"));
                setHovered(false);
              }}
            >
              <ArrowsLeftRight size={14} weight="bold" aria-hidden />
              <span data-copy-status="proposal">{showDropped ? "Kept" : "Dropped"}</span>
            </button>
          )}
        </div>

        <div className={`dlg-chart-card__body dlg-chart-card__body--${spec.slotSize}`}>
          {showDropped ? (
            <div className="dlg-chart-card__dropped">
              {spec.dropped}
              <p className="dlg-reason__row dlg-chart-card__reason">
                <span className="dlg-reason__key dialogue-lib__mark" data-kind="con" aria-hidden>
                  <X size={16} weight="bold" />
                </span>
                <span>{proposal(spec.reason)}</span>
              </p>
            </div>
          ) : (
            <div className="dlg-chart-card__kept">
              {spec.kept}
              <p className="dlg-reason__row dlg-chart-card__reason dlg-chart-card__reason--kept">
                <span className="dlg-reason__key dlg-chart-card__mark-kept" aria-hidden>
                  <Check size={16} weight="bold" />
                </span>
                <span>{proposal(spec.keptReason)}</span>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ShortDataViz() {
  const { charts } = useShortOpts();

  const specs: ChartCardSpec[] = [
    {
      id: "own-group",
      keptLabel: "Own-group",
      droppedLabel: "% scale",
      keptReason: "Beat %: group size.",
      reason: "Treats 14 like 125.",
      slotSize: "sm",
      kept: <DenominatorReveal option="hover-counts" title="" groups={BY_GROUP} inert />,
      dropped: (
        <div className="dlg-dx-denom--neutral">
          <DenominatorReveal option="relabel" phase="rate" title="" groups={SHORT_BY_GROUP} inert />
        </div>
      ),
    },
    {
      id: "ranked",
      keptLabel: "Ranked rows",
      droppedLabel: "word cloud",
      keptReason: "Beat cloud: clear rank.",
      reason: "Barely shifts type size.",
      slotSize: "lg",
      kept: (
        <div className={PANEL} data-chart-series="single">
          <ChartVizCard>
            <ChartBarList
              max={TOP_ASKS[0].value}
              rows={TOP_ASKS.slice(0, 3).map((r, i) => ({
                label: r.label,
                value: r.value,
                display: String(r.value),
                focal: i === 0,
              }))}
              note={`of ${FRIDAY_TOTAL}`}
            />
          </ChartVizCard>
        </div>
      ),
      dropped: (
        <div className={`${PANEL} dlg-why-mark`} role="img" aria-label="Ruled out: word cloud of asks">
          <ChartVizCard>
            <div className="dlg-why-cloud" data-legible="">
              {CLOUD_COMPACT.map((r) => (
                <span key={r.label} style={{ fontSize: r.size }}>
                  {r.label}
                </span>
              ))}
            </div>
          </ChartVizCard>
        </div>
      ),
    },
    {
      id: "preference",
      keptLabel: "Preference rows",
      droppedLabel: "3-part bar",
      keptReason: "Beat 3-part: one baseline.",
      reason: "No shared start line.",
      slotSize: "lg",
      kept: (
        <div className={PANEL} data-chart-series="single">
          <ChartVizCard>
            <ChartBarList max={FRIDAY_TOTAL} rows={PREF_ROWS} />
          </ChartVizCard>
        </div>
      ),
      dropped: (
        <div className={`${PANEL} dlg-why-mark`} role="img" aria-label="Ruled out: one bar, 118, 72 and 110 of 300">
          <ChartVizCard>
            <ChartStackedBar lanes total={FRIDAY_TOTAL} segments={[...PREF_BAR_COMPACT]} />
          </ChartVizCard>
        </div>
      ),
    },
    {
      id: "thin",
      keptLabel: "Thin flag",
      droppedLabel: "bar for 2",
      keptReason: "Beat bar: flags 2.",
      reason: "Looks like a pattern.",
      slotSize: "xs",
      kept: (
        <div className={PANEL}>
          <ChartVizCard>
            <div className="dp-low-signal">
              <InfoCircleIcon className="dp-low-signal__icon" />
              <p className="dp-low-signal__text">Early signal, 2 people. A chart needs 3 or more.</p>
            </div>
          </ChartVizCard>
        </div>
      ),
      dropped: <DialogueChartLibrary thinNearMiss countsCompact />,
    },
  ];

  return (
    <DialogueRachelFrame tone="solution" className={`dlg-fig dlg-fig--charts dlg-fig--charts-${charts}`}>
      <div className={`dlg-short-viz dlg-short-viz--${charts}`} role="list">
        {specs.map((spec) => (
          <InteractiveChartCard key={spec.id} spec={spec} mode={charts} />
        ))}
      </div>
    </DialogueRachelFrame>
  );
}
