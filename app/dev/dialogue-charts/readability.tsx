"use client";

/* Readability options (BUILD-SPEC-R2). Dev sheet only: nothing here is decided until Mudit picks. */

import { useState, type MouseEvent, type ReactNode } from "react";
import { Check, X } from "@phosphor-icons/react/dist/ssr";
import { FRIDAY_ROWS, FRIDAY_TOTAL, GroupPeople, SEGMENTS, TOP_ASKS, pctOf } from "@/components/dialogue/DialogueChartLibrary";
import type { ChartPalette } from "@/components/dialogue/product/chart/chartPalette";
import ChartBarList from "@/components/dialogue/product/chart/ChartBarList";
import ChartRankList from "@/components/dialogue/product/chart/ChartRankList";
import ChartStackedBar from "@/components/dialogue/product/chart/ChartStackedBar";
import ChartVizCard from "@/components/dialogue/product/chart/ChartVizCard";
import type { ChartBarDatum } from "@/components/dialogue/product/chart/chartSpec";
import { dialogueProductFontClassName } from "@/components/dialogue/product/fonts";

/** MOCK-DATA 4h, All row. Each of the 300 picks one badge. Colour follows the badge: A series 1, B series 2, C series 3. */
export const PREFERENCE = [
  { id: "A", label: "‘Arrives by Friday’", count: 118 },
  { id: "B", label: "‘Free delivery over $50’", count: 72 },
  { id: "C", label: "‘Free returns for 30 days’", count: 110 },
] as const;
export const PREF_SORTED = ["A", "C", "B"]; // 118, 110, 72
export const PREF_TEST = ["A", "B", "C"];
const LONG_LABEL = 28; // characters. Any longer label puts the chart in the label-above layout.
/** Recommended readability option per template (READABILITY.md §4). WhyFigure uses these unless ?opt overrides one. */
export const REC = { ranked: "ranked-b", split: "split-a", group: "group-b", pref: "pref-b" } as const;

export type TemplateKey = "ranked" | "split" | "group" | "pref";
export type OptKey =
  | "ranked-a" | "ranked-b" | "ranked-c"
  | "split-a" | "split-b" | "split-c"
  | "group-a" | "group-b"
  | "pref-a" | "pref-b" | "pref-c";

type Reasons = { name: string; pro: string; con: string };

type Option = Reasons & {
  key: OptKey;
  template: TemplateKey;
  title: string;
  /** data-rows: which bar-row layout the CSS applies. */
  rows?: "above" | "fit";
  keyLine?: string;
  /** Row labels, for the long-label rule. */
  labels: readonly string[];
  chart: ReactNode;
  caption?: string;
  recommended?: boolean;
};

const RANKED_TITLE = "What shoppers asked for after checkout, top five";
const SPLIT_TITLE = "225 of 300 shoppers read ‘Arrives by Friday’ as this Friday.";
const GROUP_TITLE = "Read ‘Arrives by Friday’ as this Friday, by group";
const PREF_TITLE = "The badge that most changed confidence to add to cart";
const PREF_NOTE = "Each shopper picked one badge, so the counts add up to 300.";

const rankedRows: ChartBarDatum[] = TOP_ASKS.map((r, i) => ({ label: r.label, value: r.value, display: `${r.value} of ${FRIDAY_TOTAL}`, pct: pctOf(r.value, FRIDAY_TOTAL), focal: i === 0 }));
const splitSegments = FRIDAY_ROWS.map((r) => ({ label: r.label, value: r.count, display: `${r.count} of ${FRIDAY_TOTAL}`, focal: r.focal, remainder: !r.focal }));
const groupRows: ChartBarDatum[] = SEGMENTS.map((r) => ({ label: r.label, value: r.count / r.of, display: `${r.count} of ${r.of}`, pct: pctOf(r.count, r.of), focal: r.focal, secondary: r.secondary }));

const prefIn = (order: readonly string[]) => order.map((id) => PREFERENCE.find((p) => p.id === id)!);
export const prefSegments = () => prefIn(PREF_TEST).map((p) => ({ label: p.label, value: p.count, display: `${p.count} of ${FRIDAY_TOTAL}` }));
const prefRows = (order: readonly string[]): ChartBarDatum[] =>
  prefIn(order).map((p) => ({ label: p.label, value: p.count, display: `${p.count} of ${FRIDAY_TOTAL}`, pct: pctOf(p.count, FRIDAY_TOTAL) }));

const labelsOf = (rows: readonly { label: string }[]) => rows.map((r) => r.label);

const splitChart = <ChartStackedBar lanes total={FRIDAY_TOTAL} segments={splitSegments} />;
const rankedChart = <ChartBarList rows={rankedRows} max={TOP_ASKS[0].value} />;

export const OPTIONS: Record<OptKey, Option> = {
  "ranked-a": {
    key: "ranked-a", template: "ranked", title: RANKED_TITLE, rows: "above", labels: labelsOf(rankedRows), chart: rankedChart,
    name: "Option a: label above the bar",
    pro: "No label wraps, and each count sits on its bar’s line.",
    con: "About a third taller, and labels no longer form a column.",
  },
  "ranked-b": {
    key: "ranked-b", template: "ranked", title: RANKED_TITLE, rows: "fit", labels: labelsOf(rankedRows), chart: rankedChart, recommended: true,
    name: "Option b: one line when it fits",
    pro: "Desktop reads as three straight columns, phones get option a.",
    con: "Two layouts, and one long ask moves the whole chart to option a.",
  },
  "ranked-c": {
    key: "ranked-c", template: "ranked", title: RANKED_TITLE, labels: labelsOf(TOP_ASKS), chart: <ChartRankList rows={[...TOP_ASKS]} />,
    caption: "Each count is out of 300 shoppers.",
    name: "Option c: rank list without bars",
    pro: "Densest form, with nothing to drift.",
    con: "Drops bar length, and the 300 moves to a caption.",
  },
  "split-a": {
    key: "split-a", template: "split", title: SPLIT_TITLE, labels: labelsOf(splitSegments), chart: splitChart, recommended: true,
    name: "Option a: count over label, under its own end",
    pro: "Each count stays under its own side at every width.",
    con: "One line taller on desktop.",
  },
  "split-b": {
    key: "split-b", template: "split", title: SPLIT_TITLE, labels: labelsOf(splitSegments), chart: splitChart,
    name: "Option b: one line, last lane stays right",
    pro: "Desktop is unchanged.",
    con: "At 390 the two lanes sit staggered on two lines.",
  },
  "split-c": {
    key: "split-c", template: "split", title: SPLIT_TITLE, labels: labelsOf(splitSegments), chart: splitChart,
    name: "Option c: one row per side",
    pro: "One legend form for two or more parts.",
    con: "Counts leave the bar, so color does the matching.",
  },
  "group-a": {
    key: "group-a", template: "group", title: GROUP_TITLE, rows: "fit", labels: labelsOf(groupRows),
    keyLine: "Each bar runs from none to all of its own group.",
    chart: <ChartBarList max={1} rows={groupRows} />,
    name: "Option a: a key line above the rows",
    pro: "Smallest change, and the rule is stated first.",
    con: "The bars still look like counts on one scale.",
  },
  "group-b": {
    key: "group-b", template: "group", title: GROUP_TITLE, rows: "fit", labels: labelsOf(groupRows), recommended: true,
    chart: <ChartBarList max={1} rows={groupRows} note="Each bar is one whole group. Hover for the percent." />,
    name: "Option b: each bar is the whole group",
    pro: "Each bar reads as a share of its own group.",
    con: "More ink, and the stone rest could read as a named side.",
  },
  "pref-a": {
    key: "pref-a", template: "pref", title: PREF_TITLE, labels: labelsOf(PREFERENCE),
    chart: <ChartStackedBar lanes total={FRIDAY_TOTAL} note={PREF_NOTE} segments={prefSegments()} />,
    name: "Option a: one bar split three ways",
    pro: "Shows all 300 as one whole.",
    con: "118 and 110 are hard to compare on unaligned segments.",
  },
  "pref-b": {
    key: "pref-b", template: "pref", title: PREF_TITLE, rows: "fit", labels: labelsOf(PREFERENCE), recommended: true,
    chart: <ChartBarList max={FRIDAY_TOTAL} note={PREF_NOTE} rows={prefRows(PREF_SORTED)} />,
    name: "Option b: one row per badge, most picked first",
    pro: "The near tie reads on aligned bars.",
    con: "No single part-to-whole bar.",
  },
  "pref-c": {
    key: "pref-c", template: "pref", title: PREF_TITLE, rows: "fit", labels: labelsOf(PREFERENCE),
    chart: <ChartBarList max={FRIDAY_TOTAL} note={PREF_NOTE} rows={prefRows(PREF_TEST)} />,
    name: "Option c: one row per badge, in test order",
    pro: "Keeps the study’s A, B, C order.",
    con: "The most picked badge is not first.",
  },
};

export function RoReason({ o }: { o: Pick<Reasons, "pro" | "con"> }) {
  return (
    <div className="dlg-reason dlg-templates__reason">
      <p className="dlg-reason__row"><span className="dlg-reason__key dialogue-lib__mark" data-kind="pro" aria-hidden><Check size={16} weight="bold" /></span><span>{o.pro}</span></p>
      <p className="dlg-reason__row"><span className="dlg-reason__key dialogue-lib__mark" data-kind="con" aria-hidden><X size={16} weight="bold" /></span><span>{o.con}</span></p>
    </div>
  );
}

// [PLACEHOLDER: keyboard selection for chart rows]
export function RoChart({ opt, live, sel: fixedSel, width, host = "sheet" }:
  { opt: OptKey; live: boolean; sel?: number; width?: "390" | "1440"; host?: "sheet" | "match" }) {
  const o = OPTIONS[opt];
  const [liveSel, setSel] = useState<number | null>(fixedSel ?? null);
  const sel = live ? liveSel : fixedSel;
  const long = o.labels.some((label) => label.length > LONG_LABEL);
  const pick = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as Element;
    const row = target.closest(".dp-chart-bars__row, .dp-chart-rank__row, .dp-chart-stack__lane");
    const seg = row ? null : target.closest(".dp-chart-stack__seg");
    let i: number;
    if (row?.parentElement) i = Array.from(row.parentElement.children).indexOf(row);
    else if (seg) i = Number(seg.getAttribute("data-index"));
    else return;
    setSel((s) => (s === i ? null : i));
  };
  const hostClass = host === "match" ? "dlg-match__panel" : "dlg-ro-frame";
  return (
    <div
      className={`dialogue-product-root dp-chat-panel-typography dlg-templates__panel ${hostClass} ${dialogueProductFontClassName}`}
      data-w={host === "sheet" ? width : undefined}
      data-chart-series={o.template === "ranked" ? "single" : undefined}
    >
      <ChartVizCard title={o.title} caption={o.caption}>
        <div className="dlg-ro" data-opt={opt} data-rows={o.rows} data-long={long ? "" : undefined}
          data-sel={sel ?? undefined} data-live={live ? "" : undefined} onClick={live ? pick : undefined}>
          {o.keyLine ? <p className="dp-chart-bars__note dlg-ro__key">{o.keyLine}</p> : null}
          {o.chart}
        </div>
      </ChartVizCard>
      {o.template === "group" && live && sel === 0 ? <GroupPeople onOpen={(b) => { if (!b) setSel(null); }} /> : null}
    </div>
  );
}

export function ReadabilityOption({ pal, opt }: { pal: ChartPalette; opt: OptKey }) {
  const o = OPTIONS[opt];
  return (
    <div className="dlg-chart-sheet" data-pal={pal}>
      <section className="dlg-chart-sheet__item">
        <h2 className="dlg-chart-sheet__set">{o.name}</h2>
        {o.recommended ? <p className="dlg-ro-rec">Recommended</p> : null}
        <div className="dialogue-rachel-frame dialogue-rachel-frame--solution dlg-templates">
          <div className="dlg-templates__side">
            <RoChart key={opt} opt={opt} live />
            <RoReason o={o} />
          </div>
        </div>
      </section>
    </div>
  );
}

type TodayKey = Exclude<TemplateKey, "pref">;

const TODAY: Record<TodayKey, Reasons & { title: string; chart: ReactNode }> = {
  ranked: {
    name: "Today",
    pro: "Five asks in one short card.",
    con: "Every label wraps in the 120px lane, so counts sit off their bars.",
    title: RANKED_TITLE,
    chart: <ChartBarList rows={TOP_ASKS.map((r) => ({ label: r.label, value: r.value, display: `${r.value} of ${FRIDAY_TOTAL}`, focal: r.rank === 1 }))} max={TOP_ASKS[0].value} />,
  },
  split: {
    name: "Today",
    pro: "Counts sit under the bar on desktop.",
    con: "At 390 the 75 wraps to the left, under the 225.",
    title: SPLIT_TITLE,
    chart: splitChart,
  },
  group: {
    name: "Today",
    pro: "Each row says how many people it rests on.",
    con: "9 of 14 and 88 of 125 read as two similar counts.",
    title: GROUP_TITLE,
    // GroupChart with open={false}, without its hit button.
    chart: <div className="dlg-live__bars"><ChartBarList rows={groupRows} max={1} /></div>,
  },
};

/** The template's current card, as in TEMPLATES, with no .dlg-ro. */
export function Today({ t, width }: { t: TodayKey; width: "390" | "1440" }) {
  return (
    <div className="dlg-templates__side">
      <div className={`dialogue-product-root dp-chat-panel-typography dlg-templates__panel dlg-ro-frame ${dialogueProductFontClassName}`} data-w={width} data-chart-series={t === "ranked" ? "single" : undefined}>
        <ChartVizCard title={TODAY[t].title}>{TODAY[t].chart}</ChartVizCard>
      </div>
    </div>
  );
}

const TEMPLATE_ORDER: TemplateKey[] = ["ranked", "split", "group", "pref"];
const TEMPLATE_NAME: Record<TemplateKey, string> = { ranked: "Ranked", split: "Split", group: "By group", pref: "Preference" };

export function ReadabilityCompare({ pal }: { pal: ChartPalette }) {
  return (
    <div className="dlg-chart-sheet dlg-ro-compare" data-pal={pal}>
      {TEMPLATE_ORDER.map((t) => (
        <section className="dlg-ro-tpl" key={t}>
          <h2 className="dlg-chart-sheet__set">{TEMPLATE_NAME[t]}</h2>
          <div className="dlg-ro-grid" aria-hidden>
            <p className="dlg-ro-colhead">Option</p>
            <p className="dlg-ro-colhead">Card at 390</p>
            <p className="dlg-ro-colhead">Card at 1440</p>
          </div>
          {t !== "pref" ? (
            <div className="dlg-ro-grid">
              <div className="dlg-ro-meta">
                <p className="dlg-ro-name">{TODAY[t].name}</p>
                <RoReason o={TODAY[t]} />
              </div>
              <div className="dlg-ro-col"><Today t={t} width="390" /></div>
              <div className="dlg-ro-col"><Today t={t} width="1440" /></div>
            </div>
          ) : null}
          {Object.values(OPTIONS).filter((o) => o.template === t).map((o) => (
            <div className="dlg-ro-grid" key={o.key}>
              <div className="dlg-ro-meta">
                <p className="dlg-ro-name">{o.name}</p>
                {o.recommended ? <p className="dlg-ro-rec">Recommended</p> : null}
                <RoReason o={o} />
              </div>
              <div className="dlg-ro-col"><RoChart opt={o.key} live width="390" /></div>
              <div className="dlg-ro-col">
                <RoChart opt={o.key} live width="1440" />
                <p className="dlg-ro-state">Selected</p>
                <RoChart opt={o.key} live={false} sel={0} width="1440" />
              </div>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
