"use client";

/* Round 1211 E: ask the sample study. The chat, its timing and its composer are DialogueChatLive (variant "ask"); this file
   routes each question (by keyword, in the browser, no model call) and draws the answer with existing pieces. Every number
   is read from the Hearthside mock. Words not already on the site carry data-copy-status="proposal". */

import { useEffect, useRef, useState } from "react";
import DialogueRachelFrame from "@/components/dialogue/DialogueRachelFrame";
import { TOP_ASKS } from "@/components/dialogue/DialogueChartLibrary";
import DenominatorReveal from "@/components/dialogue/depth/DenominatorReveal/DenominatorReveal";
import { BY_GROUP, BY_GROUP_TITLE, CHOSEN_STEPS, FRIDAY_FINDING, FRIDAY_QUESTION, FRIDAY_SIDES, FRIDAY_TOTAL } from "@/components/dialogue/depth/hearthside";
import DialogueChatLive, { FridayDepth, type AskDemo } from "@/components/dialogue/live/DialogueChatLive";
import ChartBarList from "@/components/dialogue/product/chart/ChartBarList";
import ChartVizCard from "@/components/dialogue/product/chart/ChartVizCard";
import { dialogueProductFontClassName } from "@/components/dialogue/product/fonts";
import { InfoCircleIcon, WaveformIcon } from "@/components/dialogue/product/icons";
import { useShortFlowRegister } from "@/components/dialogue/short/ShortFlowSlot";
import { routeQuestion, type Routed } from "@/lib/dialogue/short/routeQuestion";

const PROMPTS = [FRIDAY_QUESTION, "Do new and repeat shoppers read it the same way?", "What did shoppers ask for after checkout?", "Did anyone miss a delivery?"] as const;
const FOLLOW_UP = "How did repeat shoppers read it?";
const NO_MATCH = "This sample study can’t answer that. Try one of the questions below.";

function sentence(r: Routed): string {
  if ("none" in r) return NO_MATCH;
  if (r.template === "split") return FRIDAY_FINDING;
  if (r.template === "compare") return BY_GROUP_TITLE;
  if (r.template === "ranked") return CHOSEN_STEPS[1].title;
  if (r.template === "flag") return CHOSEN_STEPS[2].title;
  return ""; // quotes: rows only
}

const renderAnswer: AskDemo["renderAnswer"] = (r, { text, done, busy, ask }) => {
  if ("none" in r) {
    return (
      <>
        <p className="dp-text-body dlg-ask__none" data-copy-status="proposal">{text}</p>
        {done ? (
          <div className="dlg-empty">
            {PROMPTS.map((q) => <button key={q} type="button" className="dlg-suggest" disabled={busy} onClick={() => ask(q)}>+ {q}</button>)}
          </div>
        ) : null}
      </>
    );
  }
  if (r.template === "quotes") {
    return done ? (
      <div className="dp-clip-quotes">
        {[...FRIDAY_SIDES.friday.people, ...FRIDAY_SIDES.unsure.people].map((p) => (
          <div key={p.name} className="dp-clip-quote">
            <p className="dp-clip-quote__who">
              <WaveformIcon className="dp-clip-quote__icon" />
              <span className="dp-clip-quote__name">{p.name}</span>
              <span className="dp-clip-quote__time">{p.time}&ndash;{p.end}</span>
            </p>
            <p className="dp-clip-quote__text">{p.quote}</p>
          </div>
        ))}
      </div>
    ) : null;
  }
  if (!done) return <ChartVizCard title={text}>{null}</ChartVizCard>;
  if (r.template === "compare") return <div><DenominatorReveal option="hover-counts" title={text} groups={BY_GROUP} /></div>;
  if (r.template === "ranked") {
    return (
      <div className="dialogue-product-root dlg-ask__ranked" data-chart-series="single">
        <ChartVizCard title={text}>
          <ChartBarList max={TOP_ASKS[0].value} rows={TOP_ASKS.map((row, i) => ({ label: row.label, value: row.value, display: `${row.value} of ${FRIDAY_TOTAL}`, focal: i === 0 }))} />
        </ChartVizCard>
      </div>
    );
  }
  if (r.template === "flag") {
    return (
      <div className="dlg-ask__flag">
        <ChartVizCard title={text}>
          <div className="dp-low-signal">
            <InfoCircleIcon className="dp-low-signal__icon" />
            <p className="dp-low-signal__text">Early signal, 2 people. A chart needs 3 or more.</p>
          </div>
        </ChartVizCard>
        <p className="dlg-ask__label">Suggested follow-ups</p>
        <button type="button" className="dlg-suggest" disabled={busy} onClick={() => ask(FOLLOW_UP)}>+ {FOLLOW_UP}</button>
      </div>
    );
  }
  return (
    <ChartVizCard title={text}>
      <FridayDepth />
    </ChartVizCard>
  );
};

export default function ShortAskDemo() {
  const register = useShortFlowRegister();
  const well = useRef<HTMLDivElement>(null);
  const [last, setLast] = useState<Routed | null>(null);

  // One stage at a time: while the demo is the most visible slot, no flow plays.
  useEffect(() => (well.current ? register("demo", well.current) : undefined), [register]);

  const demo: AskDemo = { prompts: PROMPTS, route: routeQuestion, sentence, renderAnswer, onAsk: setLast, onReset: () => setLast(null) };
  const matched = last && !("none" in last) ? last : null;

  return (
    <>
      <figure className="cs-figure dialogue-live-block">
        <div ref={well} data-short-slot="demo">
          <DialogueRachelFrame tone="solution" className="dlg-short-ask">
            <div className={`dialogue-product-root dp-chat-panel-typography dlg-short-ask__panel ${dialogueProductFontClassName}`}>
              <DialogueChatLive variant="ask" askDemo={demo} height={0} />
            </div>
          </DialogueRachelFrame>
        </div>
      </figure>
      <p className="dialogue-caption cs-caption" aria-live="polite">
        <span className="dialogue-caption__sentence" data-copy-status="proposal">
          {matched?.matchedBy === "chip"
            ? "Illustrative data."
            : matched
              ? `Matched to “${matched.sample}” by keyword. Illustrative data.`
              : "Illustrative data. Typed questions are matched to the closest sample by keyword."}
        </span>
      </p>
    </>
  );
}
