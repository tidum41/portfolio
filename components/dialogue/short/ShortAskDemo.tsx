"use client";

/* Round 1211 E: ask the sample study. The chat, its timing and its composer are DialogueChatLive (variant "ask"); this file
   routes each question (by keyword, in the browser, no model call) and draws the answer with existing pieces. Every number
   is read from the Hearthside mock. Words not already on the site carry data-copy-status="proposal". */

import { useEffect, useRef, useState } from "react";
import DialogueRachelFrame from "@/components/dialogue/DialogueRachelFrame";
import { TOP_ASKS } from "@/components/dialogue/DialogueChartLibrary";
import { BY_GROUP, BY_GROUP_TITLE, CHOSEN_STEPS, FRIDAY_FINDING, FRIDAY_QUESTION, FRIDAY_SIDES, FRIDAY_TOTAL, PREFERENCE, PREF_NOTE, PREF_SORTED, PREF_TITLE } from "@/components/dialogue/depth/hearthside";
import DialogueChatLive, { FridayDepth, type AskDemo } from "@/components/dialogue/live/DialogueChatLive";
import ChartVizCard from "@/components/dialogue/product/chart/ChartVizCard";
import { dialogueProductFontClassName } from "@/components/dialogue/product/fonts";
import { InfoCircleIcon } from "@/components/dialogue/product/icons";
import { useShortFlowRegister } from "@/components/dialogue/short/ShortFlowSlot";
import ShortAccAnswer from "@/components/dialogue/short/ShortAccAnswer";
import { PlainPeople } from "@/components/dialogue/short/ShortQuoteTray";
import { routeQuestion, FOLLOW_UP_QUESTION, PREF_QUESTION, type Routed } from "@/lib/dialogue/short/routeQuestion";
import { ASK_ROW_QUOTES, REPEAT_SPLIT, THIN_PEOPLE } from "@/lib/dialogue/product/sampleData";

export const PROMPTS = [FRIDAY_QUESTION, "Do new and repeat shoppers read it the same way?", "What did shoppers ask for after checkout?", "Did anyone miss a delivery?", PREF_QUESTION] as const;
const NO_MATCH = "This sample study can’t answer that. Try one of the questions below.";
const QUOTES_TITLE = "What shoppers said about \u2018Arrives by Friday\u2019";
const REPEAT_TITLE = "88 of 125 repeat shoppers read \u2018Arrives by Friday\u2019 as this Friday.";
const THIN_NOTE = "Full transcripts for Jen and Noah are not included in this sample study.";

function sentence(r: Routed): string {
  if ("none" in r) return NO_MATCH;
  if (r.followUp) return REPEAT_TITLE;
  if (r.template === "split") return FRIDAY_FINDING;
  if (r.template === "compare") return BY_GROUP_TITLE;
  if (r.template === "ranked") return r.dataset === "badge_pref" ? PREF_TITLE : CHOSEN_STEPS[1].title;
  if (r.template === "flag") return CHOSEN_STEPS[2].title;
  return QUOTES_TITLE;
}

/* Every answer is accordion C (ShortAccAnswer / FridayDepth), so each row opens to the same paged quote tray. The quotes a row opens to are
   the Hearthside mock's (sampleData ASK_ROW_QUOTES); a row with none opens to the empty note. */
const rowQuotes = (list: readonly { participant: string; time: string; quote: string }[] | undefined, total: number) => ({ quotes: list ?? [], total });
const proposal = (text: string) => <span data-copy-status="proposal">{text}</span>;
const fill = (n: number, of: number) => n / of;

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
  const title = r.followUp || r.template === "quotes" ? proposal(text) : text;
  if (!done) return <ChartVizCard title={title}>{null}</ChartVizCard>;
  if (r.followUp) {
    return (
      <ShortAccAnswer
        key="followup"
        form="split"
        title={title}
        total={REPEAT_SPLIT.total}
        segments={[
          { id: "friday", label: "Read it as this Friday", value: REPEAT_SPLIT.friday, focal: true },
          { id: "other", label: "Other", value: REPEAT_SPLIT.other, remainder: true, proposal: true },
        ]}
        quotesFor={(id) => (id === "friday" ? rowQuotes(ASK_ROW_QUOTES.repeat.friday, REPEAT_SPLIT.friday) : rowQuotes(ASK_ROW_QUOTES.repeat.other, REPEAT_SPLIT.other))}
      />
    );
  }
  if (r.template === "compare") {
    return (
      <ShortAccAnswer
        form="rows"
        title={title}
        rows={BY_GROUP.map((g, i) => ({ id: i === 0 ? "new" : "repeat", label: g.label, display: `${g.count} of ${g.of}`, fill: fill(g.count, g.of), focal: i === 0, secondary: i > 0 }))}
        quotesFor={(id) => (id === "new" ? rowQuotes(ASK_ROW_QUOTES.group.new, BY_GROUP[0].count) : rowQuotes(ASK_ROW_QUOTES.group.repeat, BY_GROUP[1].count))}
      />
    );
  }
  if (r.template === "ranked" && r.dataset === "badge_pref") {
    const rows = PREF_SORTED.map((id) => PREFERENCE.find((p) => p.id === id)!);
    return (
      <div className="dialogue-product-root dlg-ask__acc" data-chart-series="single">
        <ShortAccAnswer
          form="rows"
          title={title}
          note={PREF_NOTE}
          rows={rows.map((p, i) => ({ id: p.id, label: p.label, display: `${p.count} of ${FRIDAY_TOTAL}`, fill: fill(p.count, FRIDAY_TOTAL), focal: i === 0 }))}
          quotesFor={(id) => rowQuotes(ASK_ROW_QUOTES.preference[id], rows.find((p) => p.id === id)!.count)}
        />
      </div>
    );
  }
  if (r.template === "ranked") {
    return (
      <div className="dialogue-product-root dlg-ask__acc" data-chart-series="single">
        <ShortAccAnswer
          form="rows"
          title={title}
          rows={TOP_ASKS.map((row, i) => ({ id: String(row.rank), label: row.label, display: `${row.value} of ${FRIDAY_TOTAL}`, fill: fill(row.value, TOP_ASKS[0].value), focal: i === 0 }))}
          quotesFor={(id) => { const row = TOP_ASKS.find((t) => String(t.rank) === id)!; return rowQuotes(ASK_ROW_QUOTES.ranked[row.label], row.value); }}
        />
      </div>
    );
  }
  if (r.template === "flag") {
    return (
      <div className="dlg-ask__flag">
        <ShortAccAnswer
          form="rows"
          title={title}
          lead={
            <div className="dp-low-signal">
              <InfoCircleIcon className="dp-low-signal__icon" />
              <p className="dp-low-signal__text">Early signal, 2 people. A chart needs 3 or more.</p>
            </div>
          }
          rows={[{ id: "people", label: "View the 2 people", display: "2", proposal: true }]}
          renderOpen={() => <PlainPeople people={THIN_PEOPLE} note={THIN_NOTE} />}
        />
        <p className="dlg-ask__label">Suggested follow-ups</p>
        <button type="button" className="dlg-suggest" disabled={busy} onClick={() => ask(FOLLOW_UP_QUESTION)}>+ {FOLLOW_UP_QUESTION}</button>
      </div>
    );
  }
  if (r.template === "quotes") {
    return <ShortAccAnswer form="flat" title={title} flat={rowQuotes([...FRIDAY_SIDES.friday.people, ...FRIDAY_SIDES.unsure.people].map((p) => ({ participant: p.name, time: `${p.time}\u2013${p.end}`, quote: p.quote })), 4)} />;
  }
  return (
    <ChartVizCard>
      <FridayDepth pinTitle={title} />
    </ChartVizCard>
  );
};

const TRY_STEPS = [
  { key: "asked", label: "Ask" },
  { key: "counted", label: "Count" },
  { key: "opened", label: "People" },
  { key: "paged", label: "Page" },
] as const;

export default function ShortAskDemo() {
  const register = useShortFlowRegister();
  const well = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [last, setLast] = useState<Routed | null>(null);
  const [resetSeq, setResetSeq] = useState(0);
  const [steps, setSteps] = useState({ asked: false, counted: false, opened: false, paged: false });

  // One stage at a time: while the demo is the most visible slot, no flow plays.
  useEffect(() => (well.current ? register("demo", well.current) : undefined), [register]);

  // Track the four interactive milestones non-invasively from container DOM state, without altering product UI.
  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const sync = () => {
      const hasCount = Boolean(el.querySelector(".dlg-depth-entry, .dp-low-signal"));
      const hasOpen = Boolean(el.querySelector('.dlg-depth-entry__row[aria-expanded="true"]'));
      if (!hasCount && !hasOpen) return;
      setSteps((s) =>
        (hasCount && !s.counted) || (hasOpen && !s.opened)
          ? { ...s, counted: s.counted || hasCount, opened: s.opened || hasOpen }
          : s,
      );
    };
    const mo = new MutationObserver(sync);
    mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-expanded"] });
    return () => mo.disconnect();
  }, [resetSeq]);

  const handlePanelInteract = (target: EventTarget | null) => {
    if (target instanceof Element && target.closest("[data-acc-next], [data-acc-prev]")) {
      setSteps((s) => (s.paged ? s : { ...s, paged: true }));
    }
  };

  const resetAll = () => {
    setResetSeq((n) => n + 1);
    setLast(null);
    setSteps({ asked: false, counted: false, opened: false, paged: false });
    requestAnimationFrame(() => {
      panelRef.current?.querySelector<HTMLButtonElement>(".dlg-empty .dlg-suggest")?.focus();
    });
  };

  const demo: AskDemo = {
    prompts: PROMPTS,
    route: routeQuestion,
    sentence,
    renderAnswer,
    onAsk: (answer) => {
      setLast(answer);
      setSteps((s) => (s.asked ? s : { ...s, asked: true }));
    },
    onReset: () => {
      setLast(null);
      setSteps({ asked: false, counted: false, opened: false, paged: false });
    },
  };
  const matched = last && !("none" in last) ? last : null;

  const cue = !steps.asked
    ? "Pick a prompt below or type your own."
    : !steps.counted
      ? "Reading the 300-interview sample study."
      : !steps.opened
        ? "Open any count row to inspect the people behind it."
        : !steps.paged
          ? "Use the arrows to page through more quotes, or tap a quote."
          : "All four steps tried. Ask another question or start over.";

  const activeKey = !steps.asked ? "asked" : !steps.counted ? "counted" : !steps.opened ? "opened" : !steps.paged ? "paged" : null;

  return (
    <>
      <figure className="cs-figure dialogue-live-block">
        <div ref={well} data-short-slot="demo">
          <DialogueRachelFrame tone="solution" className="dlg-short-ask">
            <div className="dlg-ask-bar">
              <div className="dlg-ask-bar__top">
                <div className="dlg-ask-bar__title">
                  <span className="dlg-ask-bar__badge" data-copy-status="proposal">
                    <span className="dlg-ask-bar__dot" aria-hidden="true" />
                    Try it live
                  </span>
                  <span className="dlg-ask-bar__cue" data-copy-status="proposal" aria-live="polite">{cue}</span>
                </div>
                {last ? (
                  <button type="button" className="dlg-ask-bar__reset" data-copy-status="proposal" onClick={resetAll}>
                    Start over
                  </button>
                ) : null}
              </div>
              <ol className="dlg-ask-bar__steps" aria-label="Try it steps">
                {TRY_STEPS.map((st, idx) => {
                  const done = steps[st.key];
                  const active = activeKey === st.key;
                  return (
                    <li
                      key={st.key}
                      className="dlg-ask-bar__step"
                      data-done={done ? "" : undefined}
                      data-active={active ? "" : undefined}
                    >
                      <span className="dlg-ask-bar__num" aria-hidden="true">{idx + 1}</span>
                      <span className="dlg-ask-bar__label" data-copy-status="proposal">{st.label}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
            <div
              ref={panelRef}
              className={`dialogue-product-root dp-chat-panel-typography dlg-short-ask__panel ${dialogueProductFontClassName}`}
              onClickCapture={(e) => handlePanelInteract(e.target)}
              onKeyDownCapture={(e) => {
                if (e.key === "Enter" || e.key === " ") handlePanelInteract(e.target);
              }}
            >
              <DialogueChatLive key={resetSeq} variant="ask" askDemo={demo} height={0} />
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
