"use client";

/* Reasoning forms (BUILD-SPEC-R2 §7 and §9). Dev sheet only. Case-study copy is Mudit's, so it renders as placeholders. */

import { ArrowRight, X } from "@phosphor-icons/react/dist/ssr";
import { SEGMENTS, TOP_ASKS, FRIDAY_TOTAL, pctOf } from "@/components/dialogue/DialogueChartLibrary";
import type { ChartPalette } from "@/components/dialogue/product/chart/chartPalette";
import ChartBarList from "@/components/dialogue/product/chart/ChartBarList";
import ChartStackedBar from "@/components/dialogue/product/chart/ChartStackedBar";
import ChartVizCard from "@/components/dialogue/product/chart/ChartVizCard";
import { dialogueProductFontClassName } from "@/components/dialogue/product/fonts";
import { REC, RoChart, RoReason, prefSegments, type OptKey, type TemplateKey } from "./readability";

export type WhyForm = "a" | "b" | "c";

/** What each id asks Mudit to write (REASONING-PLAN §5), shown next to the id so the slot says what goes there. */
const HINT: Record<string, string> = {
  "why-band-intro": "one line saying the shapes below were considered and dropped",
  "why-split-out": "why the pie lost to the split bar",
  "why-ranked-out": "why the word cloud lost to sorted bars",
  "why-group-out": "why percents on one scale lost to counts out of each group",
  "why-pref-out": "why one three-way bar lost to aligned rows",
  "why-cuts": "the cuts with no data to draw, and why none is drawn",
  "why-band-src": "one line of source names",
  "then-group": "the one line under the By group chart",
  "then-pref": "the one line under the Preference chart",
};
const PH = (id: string) => (HINT[id] ? `[PLACEHOLDER: ${id}, ${HINT[id]}]` : `[PLACEHOLDER: ${id}]`);
type T = TemplateKey;
const WHY_ORDER: T[] = ["split", "ranked", "group", "pref"];
// asks for group and pref are the preset chips until Mudit writes [PLACEHOLDER: ask-group] and [PLACEHOLDER: ask-pref]
const ROW: Record<T, { ask: string; name: string; line: string }> = {
  split: { ask: "How many read it which way?", name: "Split", line: `Each side shows its count out of ${FRIDAY_TOTAL}. Hover for the percent.` },
  ranked: { ask: "What did people ask for?", name: "Ranked", line: `Longest bar first, each count out of ${FRIDAY_TOTAL}. Hover a row for its percent.` },
  group: { ask: "Do new and repeat shoppers read it the same way?", name: "By group", line: PH("then-group") },
  pref: { ask: "Which delivery badge most changed confidence to add to cart?", name: "Preference", line: PH("then-pref") },
};

const chartFor = (t: T, opt?: OptKey): OptKey => (opt?.startsWith(`${t}-`) ? opt : REC[t]);

/** Word cloud order: second, first, fifth, third, fourth ask. */
const CLOUD = [TOP_ASKS[1], TOP_ASKS[0], TOP_ASKS[4], TOP_ASKS[2], TOP_ASKS[3]];
/** 12px for 8 asks up to 16px for 41: the type floor leaves no more range than that. */
const cloudSize = (v: number) => `${Math.round(12 + ((v - 8) / 33) * 4)}px`;

function MarkChart({ t }: { t: T }) {
  switch (t) {
    case "split":
      // new drawn shape, needs Mudit's OK (hard rule). Mudit approved it as a ruled-out thumbnail on Nov 28.
      return <div className="dlg-why-pie" />;
    case "ranked":
      // new drawn shape, needs Mudit's OK (hard rule). Mudit approved it as a ruled-out thumbnail on Nov 28.
      return (
        <div className="dlg-why-cloud">
          {CLOUD.map((r) => <span key={r.label} style={{ fontSize: cloudSize(r.value) }}>{r.label}</span>)}
        </div>
      );
    case "group":
      return <ChartBarList max={100} rows={SEGMENTS.map((r) => ({ label: r.label, value: Math.round((r.count / r.of) * 100), display: pctOf(r.count, r.of), secondary: r.secondary }))} />;
    case "pref":
      return <ChartStackedBar lanes total={FRIDAY_TOTAL} segments={prefSegments()} />;
  }
}

/** A ruled-out shape in the product's own chart card: full strength and static. */
function Mark({ t }: { t: T }) {
  return (
    <div className={`dialogue-product-root dp-chat-panel-typography dlg-templates__panel dlg-mini dlg-why-mark ${dialogueProductFontClassName}`} role="img" aria-label={PH(`mark-${t}`)}>
      <ChartVizCard><MarkChart t={t} /></ChartVizCard>
    </div>
  );
}

function RuledOutHead() {
  return <p className="dlg-why-head"><span className="dlg-reason__key dialogue-lib__mark" data-kind="con" aria-hidden><X size={16} weight="bold" /></span>Ruled out</p>;
}

function WhyStrip({ t }: { t: T }) {
  return (
    <div className="dlg-why-strip">
      <RuledOutHead />
      <Mark t={t} />
      <p className="dlg-why-line">{PH(`why-${t}-out`)}</p>
      <p className="dlg-why-src">{PH(`why-${t}-src`)}</p>
    </div>
  );
}

function WhyBand() {
  return (
    <div className="dlg-why-band">
      <p className="dlg-why-intro">{PH("why-band-intro")}</p>
      <div className="dlg-why-grid">
        {WHY_ORDER.map((t) => (
          <div className="dlg-why-cell" key={t}>
            <RuledOutHead />
            <Mark t={t} />
            <p className="dlg-why-for"><ArrowRight size={14} weight="bold" aria-hidden />{ROW[t].name}</p>
            <p className="dlg-why-line">{PH(`why-${t}-out`)}</p>
          </div>
        ))}
      </div>
      <p className="dlg-why-line">{PH("why-cuts")}</p>
      <p className="dlg-why-src">{PH("why-band-src")}</p>
    </div>
  );
}

function WhyNote({ t }: { t: T }) {
  return (
    <div className="dlg-why-note">
      <p>{PH(`why-${t}-basis`)}</p>
      <p className="dlg-why-note__out"><span className="dlg-reason__key dialogue-lib__mark" data-kind="con" aria-hidden><X size={14} weight="bold" /></span><span>{PH(`why-${t}-out`)}</span></p>
    </div>
  );
}

/** MatchRow's markup and classes, copied so the strip can sit after the line. */
function WhyRow({ t, why, opt }: { t: T; why: WhyForm; opt?: OptKey }) {
  const chart = chartFor(t, opt);
  return (
    <div className="dlg-match" role="listitem" data-why-t={t}>
      <div className="dlg-match__why">
        <p className="dlg-match__ask">{ROW[t].ask}</p>
        <p className="dlg-match__name"><ArrowRight size={14} weight="bold" aria-hidden />{ROW[t].name}</p>
        {why === "c" ? <WhyNote t={t} /> : null}
      </div>
      <div className="dlg-match__chart">
        <RoChart key={chart} opt={chart} live host="match" />
        <p className="dlg-edge__then">{ROW[t].line}</p>
        {why === "a" ? <WhyStrip t={t} /> : null}
      </div>
    </div>
  );
}

export function WhyFigure({ pal, why, opt, width }: { pal: ChartPalette; why: WhyForm; opt?: OptKey; width?: "390" | "1440" }) {
  return (
    <div className="dlg-chart-sheet" data-pal={pal}>
      <div className="dlg-why-frame" data-w={width} data-why={why}>
        <div className="dialogue-rachel-frame dialogue-rachel-frame--solution dlg-templates dlg-templates--pairs dlg-templates--stack" data-pal={pal}>
          <p className="dlg-flow">The shape of the question picks the chart. Fewer than 3 people gets a flag instead.</p>
          <div className="dlg-matches" role="list">
            {WHY_ORDER.map((t) => <WhyRow key={t} t={t} why={why} opt={opt} />)}
          </div>
          {why === "b" ? <WhyBand /> : null}
        </div>
      </div>
    </div>
  );
}

const WHY_META: Record<WhyForm, { name: string; pro: string; con: string }> = {
  a: { name: "Form a: a strip under each chart", pro: "Each verdict sits under the chart that beat it.", con: "Four more charts in the section, and every row grows." },
  b: { name: "Form b: one band closing the figure", pro: "The rows stay as approved, and the shapes carry the reason.", con: "Each ruled-out shape sits a scroll away from its template." },
  c: { name: "Form c: a note in the left column", pro: "No added height at 1440, and no new shapes.", con: "Text only, and at 390 it pushes each chart down." },
};

export function WhyCompare({ pal }: { pal: ChartPalette }) {
  return (
    <div className="dlg-chart-sheet dlg-why-compare" data-pal={pal}>
      <div className="dlg-why-cgrid" aria-hidden>
        <p className="dlg-ro-colhead">Form</p>
        <p className="dlg-ro-colhead">Figure at 390</p>
        <p className="dlg-ro-colhead">Figure at 1440</p>
      </div>
      {(["a", "b", "c"] as const).map((w) => (
        <div className="dlg-why-cgrid" key={w}>
          <div className="dlg-ro-meta">
            <p className="dlg-ro-name">{WHY_META[w].name}</p>
            {w === "b" ? <p className="dlg-ro-rec">Recommended</p> : null}
            <RoReason o={WHY_META[w]} />
          </div>
          <WhyFigure pal={pal} why={w} width="390" />
          <WhyFigure pal={pal} why={w} width="1440" />
        </div>
      ))}
    </div>
  );
}
