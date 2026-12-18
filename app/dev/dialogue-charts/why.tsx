"use client";

/* Reasoning forms (BUILD-SPEC-R2 §7 and §9). Dev sheet only. Case-study copy is Mudit's, so it renders as placeholders. */

import type { ReactNode } from "react";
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
  "why-band-intro": "one line saying these are shapes I weighed against this study's data and dropped",
  "why-split-out": "why the pie lost, said through what the 225 and 75 need from the reader",
  "why-ranked-out": "why the word cloud lost, said through 41 against 8 at the 12px type floor",
  "why-group-out": "why one percent scale lost, said through groups of 14 and 125",
  "why-pref-out": "why one three-way bar lost, said through the 118 and 110 near tie",
  "why-cuts": "the cuts with no data to draw, and why none is drawn",
  "why-band-src": "one line of source names",
  "mark-split": "name the ruled-out shape",
  "mark-ranked": "name the ruled-out shape",
  "mark-group": "name the ruled-out shape",
  "mark-pref": "name the ruled-out shape",
  "then-group": "the one line under the By group chart",
  "then-pref": "what the aligned rows let you see in the 118 and 110 near tie",
  "then-split": "how to read the split, the two sides of one reading out of 300, with no hover instruction",
  "then-ranked": "how to read the ranked bars, longest first out of 300, with no hover instruction",
};
const PH = (id: string) => (HINT[id] ? `[PLACEHOLDER: ${id}, ${HINT[id]}]` : `[PLACEHOLDER: ${id}]`);

/* Proposed lines for Mudit (dialogue-claude/rebuild1/COPY-PROPOSALS.md). Drafts render as plain text and carry
   data-copy-status="proposal"; no visible prefix (check:dialogue-system fails on one). Ids with no draft keep their
   placeholder, which only the dev sheet's forms a and c reach. A CUT id renders nothing, wrapper included. */
const CUT = null;
const DRAFT: Record<string, string | typeof CUT> = {
  "then-split": CUT,
  "then-ranked": `Bars scale to the top ask of ${TOP_ASKS[0].value}, and each count is out of ${FRIDAY_TOTAL}.`,
  "then-pref": "On aligned rows, 118 and 110 read nearly even.",
  "why-band-intro": CUT,
  "why-split-out": "On a pie, 225 and 75 become angles, which read less exactly than lengths.",
  "why-ranked-out": "41 against 8 only spans 12 to 16px type.",
  "why-group-out": "One 0 to 100 scale treats 14 shoppers like 125.",
  "why-pref-out": "In one bar, 110 can't line up with 118.",
  "why-cuts": "With no rounds or ratings, I drew no line or rating scale. A funnel would claim a completion rate interviews can't back.",
  "why-band-src": "Sources: Cleveland and McGill 1984, NN/g.",
  "mark-split": `Ruled out: pie, 225 and 75 of ${FRIDAY_TOTAL}`,
  "mark-ranked": "Ruled out: word cloud of the five asks",
  "mark-group": "Ruled out: percent bars, 64% and 70%",
  "mark-pref": `Ruled out: one bar, 118, 72 and 110 of ${FRIDAY_TOTAL}`,
};
const isCut = (id: string) => DRAFT[id] === CUT;
/** Visible copy: the draft, marked in data only; null when cut; else the dev placeholder. */
const Copy = (id: string): ReactNode =>
  isCut(id) ? null : DRAFT[id] ? <span data-copy-status="proposal">{DRAFT[id]}</span> : PH(id);
/** A copy slot's paragraph. A cut slot renders no element, so it leaves no gap. */
function Slot({ id, className }: { id: string; className: string }) {
  return isCut(id) ? null : <p className={className}>{Copy(id)}</p>;
}
/** aria-label text: the draft as is. */
const copyText = (id: string) => DRAFT[id] ?? PH(id);
type T = TemplateKey;
const WHY_ORDER: T[] = ["group", "split", "ranked", "pref"];
// asks for group and pref are the preset chips until Mudit writes [PLACEHOLDER: ask-group] and [PLACEHOLDER: ask-pref]
const ROW: Record<T, { ask: string; name: string; line: string }> = {
  split: { ask: "How many read it which way?", name: "Split", line: `Each side shows its count out of ${FRIDAY_TOTAL}.` },
  ranked: { ask: "What did people ask for?", name: "Ranked", line: `Bars scale to the top ask of ${TOP_ASKS[0].value}, and each count is out of ${FRIDAY_TOTAL}.` },
  group: { ask: "Do new and repeat shoppers read it the same way?", name: "By group", line: PH("then-group") },
  pref: { ask: "Which delivery badge most changed confidence to add to cart?", name: "Preference", line: PH("then-pref") },
};

// Mudit's caption line, moved verbatim (critique1 DIRECTION A). Pending his OK.
export const GROUP_LINE = "Percents make 64% and 70% look alike, so each row counts people out of its own group: 9 of 14 new shoppers, 88 of 125 repeat.";
/** The line under each row on /dialogue (page mode). The dev sheet keeps ROW's lines. */
const PAGE_LINE: Record<T, ReactNode> = {
  split: Copy("then-split"),
  ranked: Copy("then-ranked"),
  group: GROUP_LINE,
  pref: Copy("then-pref"),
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
        <div className="dlg-why-cloud" data-legible="">
          {CLOUD.map((r) => <span key={r.label} style={{ fontSize: cloudSize(r.value) }}>{r.label}</span>)}
        </div>
      );
    case "group":
      return <ChartBarList max={100} rows={SEGMENTS.map((r) => ({ label: r.label, value: Math.round((r.count / r.of) * 100), display: pctOf(r.count, r.of), focal: r.focal, secondary: r.secondary }))} />;
    case "pref":
      return <ChartStackedBar lanes total={FRIDAY_TOTAL} segments={prefSegments()} />;
  }
}

/** A ruled-out shape in the product's own chart card: full strength and static. */
export { Mark as RuledOutMark };
function Mark({ t }: { t: T }) {
  return (
    <div className={`dialogue-product-root dp-chat-panel-typography dlg-templates__panel dlg-mini dlg-why-mark ${dialogueProductFontClassName}`} role="img" aria-label={copyText(`mark-${t}`)}>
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
      <p className="dlg-why-line">{Copy(`why-${t}-out`)}</p>
      <p className="dlg-why-src">{PH(`why-${t}-src`)}</p>
    </div>
  );
}

function WhyBand({ page }: { page: boolean }) {
  return (
    <div className="dlg-why-band">
      <Slot id="why-band-intro" className="dlg-why-intro" />
      <div className="dlg-why-grid">
        {WHY_ORDER.map((t) => (
          <div className="dlg-why-cell" key={t}>
            {page ? (
              <p className="dlg-why-head">
                <span className="dlg-reason__key dialogue-lib__mark" data-kind="con" aria-hidden><X size={16} weight="bold" /></span>
                Ruled out
                <span className="dlg-why-head__for"><ArrowRight size={14} weight="bold" aria-hidden />{ROW[t].name}</span>
              </p>
            ) : <RuledOutHead />}
            <Mark t={t} />
            {page ? null : <p className="dlg-why-for"><ArrowRight size={14} weight="bold" aria-hidden />{ROW[t].name}</p>}
            <p className="dlg-why-line">{Copy(`why-${t}-out`)}</p>
          </div>
        ))}
      </div>
      <p className="dlg-why-line">{Copy("why-cuts")}</p>
      <p className="dlg-why-src">{Copy("why-band-src")}</p>
    </div>
  );
}

function WhyNote({ t }: { t: T }) {
  return (
    <div className="dlg-why-note">
      <p>{PH(`why-${t}-basis`)}</p>
      <p className="dlg-why-note__out"><span className="dlg-reason__key dialogue-lib__mark" data-kind="con" aria-hidden><X size={14} weight="bold" /></span><span>{Copy(`why-${t}-out`)}</span></p>
    </div>
  );
}

/** MatchRow's markup and classes, copied so the strip can sit after the line. */
function WhyRow({ t, why, opt, page }: { t: T; why: WhyForm; opt?: OptKey; page: boolean }) {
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
        {page && PAGE_LINE[t] == null ? null : <p className="dlg-edge__then">{page ? PAGE_LINE[t] : ROW[t].line}</p>}
        {why === "a" ? <WhyStrip t={t} /> : null}
      </div>
    </div>
  );
}

export function WhyFigure({ pal, why, opt, width, page = false }: { pal?: ChartPalette; why: WhyForm; opt?: OptKey; width?: "390" | "1440"; page?: boolean }) {
  return (
    <div className="dlg-chart-sheet" data-pal={pal}>
      <div className="dlg-why-frame" data-w={width} data-why={why} data-page={page ? "" : undefined}>
        <div className="dialogue-rachel-frame dialogue-rachel-frame--solution dlg-templates dlg-templates--pairs dlg-templates--stack" data-pal={pal}>
          <p className="dlg-flow">Each kind of question has its own template. Answers from fewer than 3 people get a flag instead.</p>
          <div className="dlg-matches" role="list">
            {WHY_ORDER.map((t) => <WhyRow key={t} t={t} why={why} opt={opt} page={page} />)}
          </div>
          {why === "b" ? <WhyBand page={page} /> : null}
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
