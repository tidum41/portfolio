"use client";

import type { ReactNode } from "react";
import ChartBarList from "@/components/dialogue/product/chart/ChartBarList";
import ChartStackedBar from "@/components/dialogue/product/chart/ChartStackedBar";
import ChartVizCard from "@/components/dialogue/product/chart/ChartVizCard";
import { Grow } from "@/components/dialogue/live/Grow";
import { answerLayout, isSplit, type AnswerGroup } from "@/lib/dialogue/product/answerLayout";

const FINDING = "225 of 300 shoppers read \u2018Arrives by Friday\u2019 as this Friday, whatever day they ordered.";

export type SideWhich = "friday" | "unsure" | false;
export type AnswerData = { finding: string; total: number; groups: AnswerGroup[] };
const HEARTHSIDE_ANSWER: AnswerData = {
  finding: FINDING,
  total: 300,
  groups: [{ label: "Read it as this Friday", value: 225, focal: true }, { label: "Unsure", value: 75 }],
};
const share = (n: number) => n.toLocaleString("en-US");

/* Round 17: the template is picked per answer (lib/dialogue/product/answerLayout.ts). Two short groups keep the tappable bar;
   three or more groups, or a label too long for the lane, return one named row per group.
   Depth r4: groups that do not split the total (ranked asks) are rows scaled to the top group, as the ranked template
   already does (Round 10), and only a true two-way split draws its second group as the stone remainder.
   `sides={false}` drops the two segment buttons. Use it wherever another control opens the people and a tap on the bar
   would do nothing (rebuild1 iteration 3: the delivery-date trial, where the underlined claim is the one trigger).
   The open side keeps its selected look, because that is keyed to data-side on the bar, not to the buttons. */
export function AnswerCard({
  segment = false,
  onSide,
  sideOpen = false,
  chart = true,
  answer = HEARTHSIDE_ANSWER,
  still = false,
  sides = true,
  countTrigger = false,
  hideLanes = false,
  sticky = false,
  stickyHead,
  pinned = false,
  depthEntry,
}: {
  segment?: boolean;
  onSide?: (w: "friday" | "unsure") => void;
  sideOpen?: SideWhich;
  chart?: boolean;
  answer?: AnswerData;
  still?: boolean;
  sides?: boolean;
  countTrigger?: boolean;
  hideLanes?: boolean;
  sticky?: boolean;
  stickyHead?: ReactNode;
  pinned?: boolean;
  /** /dialogue/short walkthroughs: the accordion (ShortDepthEntry) replaces the bar and its side buttons. Default: none.
   *  A function is called with the finding sentence and draws it itself (pinned with the bar), so the card adds no title. */
  depthEntry?: ReactNode | ((title: ReactNode) => ReactNode);
}) {
  const { finding, total, groups } = answer;
  const rows = answerLayout(groups, total) === "rows";
  const split = isSplit(groups, total);
  const max = split ? total : Math.max(...groups.map((g) => g.value), 1);
  const lead = Math.round((groups[0].value / total) * 10000) / 100;
  const countPrefix = `${share(groups[0].value)} of ${share(total)} shoppers`;
  const titleNode: ReactNode =
    countTrigger && onSide && finding.startsWith(countPrefix) ? (
      <>
        <button
          type="button"
          className="dlg-count-link"
          data-target="count-link"
          aria-expanded={sideOpen === "friday"}
          onClick={() => onSide("friday")}
        >
          {countPrefix}
        </button>
        {finding.slice(countPrefix.length)}
      </>
    ) : (
      finding
    );
  const depthPinned = typeof depthEntry === "function";
  const bar = depthEntry ? (typeof depthEntry === "function" ? depthEntry(titleNode) : depthEntry) : rows ? (
    <div className="dlg-answer--rows" data-layout="rows" data-scale={split ? "total" : "top"}>
      <ChartBarList max={max} rows={groups.map((g) => ({ label: g.label, value: g.value, display: `${share(g.value)} of ${share(total)}`, pct: `${Math.round((g.value / total) * 100)}%`, focal: g.focal, remainder: split && groups.length === 2 && !g.focal }))} />
    </div>
  ) : (
      <div className="dlg-live__bar" data-layout="bar" data-side={sideOpen || undefined} data-hide-lanes={hideLanes ? "" : undefined}>
        <ChartStackedBar lanes
          total={total}
          segments={groups.map((g) => ({ label: g.label, value: g.value, display: `${share(g.value)} of ${share(total)}`, focal: g.focal, remainder: groups.length === 2 && !g.focal }))}
        />
        {/* P14 items 1+7: both segments tappable; focal segment carries data-target for the recorder. */}
        {sides ? (
          <>
            <button type="button" className="dlg-live__side dlg-live__side--friday" style={{ width: `calc(${lead}% + 12px)` }} data-target="side-friday" aria-label={`Open ${groups[0].label}, ${share(groups[0].value)} of ${share(total)}`} aria-expanded={sideOpen === "friday"} onClick={() => onSide?.("friday")} />
            <button type="button" className="dlg-live__side dlg-live__side--unsure" style={{ width: `calc(${100 - lead}% + 12px)` }} data-target="side" aria-label={`Open ${groups[1].label}, ${share(groups[1].value)} of ${share(total)}`} aria-expanded={sideOpen === "unsure"} onClick={() => onSide?.("unsure")} />
          </>
        ) : null}
      </div>
  );
  if (sticky) {
    return (
      <div
        className="dlg-clip-sticky"
        data-pinned={pinned ? "" : undefined}
        data-open={sideOpen ? "" : undefined}
      >
        <ChartVizCard title={depthPinned ? undefined : titleNode} className="dlg-clip-sticky__card">
          {still || depthEntry ? bar : <Grow open={chart} className="dlg-grow--gap">{bar}</Grow>}
          {stickyHead}
        </ChartVizCard>
      </div>
    );
  }
  return (
    <ChartVizCard title={depthPinned ? undefined : titleNode}>
      {still || depthEntry ? bar : <Grow open={chart} className="dlg-grow--gap">{bar}</Grow>}
      {segment ? (
        <p className="dlg-segment">
          Repeat shoppers: <span className="dp-summary__emph">88 of 125</span> read it as this Friday
        </p>
      ) : null}
    </ChartVizCard>
  );
}
