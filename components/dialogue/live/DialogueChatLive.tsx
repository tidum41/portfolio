"use client";

import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import UserMessageBubble from "@/components/dialogue/product/UserMessageBubble";
import ChartStackedBar from "@/components/dialogue/product/chart/ChartStackedBar";
import ChartVizCard from "@/components/dialogue/product/chart/ChartVizCard";
import SourcePill from "@/components/dialogue/product/SourcePill";
import { QUOTE_LIST, QUOTE_LIST_FRIDAY, QUOTE_LIST_NEW, PARAGRAPH_ANSWER_WALL } from "@/lib/dialogue/product/sampleData";
import { DialogueInterviewPlayer } from "@/components/dialogue/DialogueInterviewPlayer";
import { ArrowUpIcon, ChevronDownIcon, ChevronUpIcon, LoaderArcIcon, MinusIcon, WaveformIcon } from "@/components/dialogue/product/icons";
import { dialogueProductFontClassName } from "@/components/dialogue/product/fonts";
import { dialogueCopy } from "@/components/dialogue/product/tokens";
import QueryingIndicator from "@/components/dialogue/product/QueryingIndicator";
import { FRIDAY_SIDES, FRIDAY_TOTAL } from "@/components/dialogue/depth/hearthside";
import ShortDepthEntry from "@/components/dialogue/short/ShortDepthEntry";
import { useAcc } from "@/lib/dialogue/acc";
import type { Routed } from "@/lib/dialogue/short/routeQuestion";

/*
 * Round P10: an interactive recreation of Dialogue's study chat, driven by real state
 * changes. Every duration and easing below is copied from the real frontend capture
 * (/workspace/dialogue-anim, run 2 at 60 fps; keyframes.css, styles.json, spec.md):
 *   click +27 ms   empty state swaps to the user bubble and the "Analyzing interviews" row (hard cut)
 *                  ellipsis dots 1500 ms linear loop; send button shows a spinner (spin 1000 ms linear)
 *   +1655 ms       querying card mounts with tw-animate `animate-in fade-in-50 duration-300` (opacity 0.5 to 1)
 *   +wait          server wait; the real one is ~65 s, compressed to 2500 ms as spec.md recommends
 *   +996 ms        first text; text grows in bursts (median 32 ms apart, median 6 chars) at ~137 chars/s
 *   cards          mount whole, no fade or transform; the only motion is the message list's
 *                  scroll-to-bottom, ease-out cubic over ~133 ms
 * Taps on a side or a quote are concept interactions (not in the recording); they reuse the
 * same card behaviour: hard mount plus the 133 ms scroll.
 * All text and numbers are the invented Hearthside mock.
 */
export const LIVE_TIMING = {
  swapMs: 27,
  queryingMs: 1655,
  waitMs: 2500,
  firstTextMs: 996,
  burstGapMs: 32,
  scrollMs: 133,
} as const;
/**
 * Demo timing for the case-study recordings (`quick`): the real ~65 s server wait carries no
 * design decision, so the wait collapses to one beat of "Analyzing interviews" and the answer
 * streams. Querying participants (and its "N queried" count) is skipped.
 */
export const QUICK_TIMING = { analyzingMs: 450, firstTextMs: 150 } as const;

const QUESTION = "How do shoppers read \u2018Arrives by Friday\u2019?";
/**
 * Chart rule, shared by both variants: when a question asks how much of the study holds a view,
 * the answer carries its chart, whatever depth was picked. A count without its bar can't be checked
 * at a glance. Questions about why or how skip the chart.
 */
const QUESTION_IS_HOW_MUCH = true;
const FINDING =
  "225 of 300 shoppers read \u2018Arrives by Friday\u2019 as this Friday, whatever day they ordered.";

/** Depth levels, shallow to deep: insight, chart, the people behind a side, the source clip. */
export const LEVELS = ["Insight", "Chart", "People"] as const;
type Variant = "base" | "picker" | "toggles" | "before" | "every" | "ask";
/** variant="ask" (/dialogue/short): a free-question chat. The caller routes each question and draws its answer; the
 *  sequence and timing stay LIVE_TIMING, the same as every other variant. */
export type AskDemo = {
  prompts: readonly string[];
  route: (q: string, by: "chip" | "keyword") => Routed;
  /** The text that streams before the answer card mounts. */
  sentence: (answer: Routed) => string;
  renderAnswer: (answer: Routed, o: { text: string; done: boolean; busy: boolean; ask: (q: string) => void }) => ReactNode;
  onAsk?: (answer: Routed) => void;
  onReset?: () => void;
};
/** The old answer (Dialogue today): one fluent paragraph, streamed. */
const BEFORE_TEXT = PARAGRAPH_ANSWER_WALL.join("\n");
const BEFORE_QUESTION = QUESTION;

type Stage = "idle" | "analyzing" | "querying" | "queried" | "streaming" | "answered";

// Deterministic burst sizes, 1 to 12 chars with a median near 6 (spec.md section 4).
const BURSTS = [6, 3, 9, 5, 12, 6, 2, 7, 4, 10, 6, 8, 1, 6, 11, 5, 7, 3, 6, 9];

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

export default function DialogueChatLive({
  height = 560,
  startAnswered = false,
  onStage,
  variant = "base",
  chrome = true,
  quick = false,
  initialSide = false,
  initialMore = false,
  depth,
  askDemo,
}: {
  askDemo?: AskDemo;
  /** /dialogue/short: the answer's depth entry is the lane rows (ShortDepthEntry) instead of the bar's side buttons. */
  depth?: "lanes";
  /** Static frames: open the side sample (and its +73 page) on first paint. */
  initialSide?: boolean;
  initialMore?: boolean;
  variant?: Variant;
  /** Panel chrome (Study chat header, 300-interview subtitle, composer). Off in the case study unless it explains the moment. */
  chrome?: boolean;
  quick?: boolean;
  height?: number;
  startAnswered?: boolean;
  onStage?: (s: string) => void;
}) {
  const [stage, setStage] = useState<Stage>(startAnswered ? "answered" : "idle");
  const [len, setLen] = useState(startAnswered ? (variant === "before" ? BEFORE_TEXT : FINDING).length : 0);
  const [sideOpen, setSideOpen] = useState<"friday" | "unsure" | false>(initialSide ? "unsure" : false);
  const [moreOpen, setMoreOpen] = useState(initialMore);
  const [playing, setPlaying] = useState<string | null>(null);
  const clipOpen = playing !== null;
  const setClipOpen = (on: boolean) => setPlaying(on ? QUOTE_LIST[0].participant : null);
  const answerText = variant === "before" ? BEFORE_TEXT : FINDING;
  // depth: 0 insight, 1 chart, 2 people (Round 18: every row is already playable, so Source is not a level). base starts at the chart (shipped behaviour).
  const [pick, setPick] = useState(1); // variant A: level chosen before asking
  const [chartOpen, setChartOpen] = useState(variant === "base" || startAnswered);
  const showChart = chartOpen || QUESTION_IS_HOW_MUCH;
  const openTo = (lvl: number) => {
    if (lvl >= 1) setChartOpen(true);
    if (lvl >= 2) setSideOpen("unsure");
    if (lvl >= 3) setClipOpen(true);
  };
  const [depthKey, setDepthKey] = useState(0); // lanes: a new key closes the open side
  const [turns, setTurns] = useState<{ q: string; answer: Routed }[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const inFlight = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const raf = useRef(0);

  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => { timers.current.forEach(clearTimeout); cancelAnimationFrame(raf.current); }, []);
  useEffect(() => { onStage?.([stage, sideOpen ? "side" : "", clipOpen ? "clip" : ""].join(" ").trim()); }, [stage, sideOpen, clipOpen, onStage]);

  // react-scroll-to-bottom behaviour: after content grows, ease the list to the bottom in ~133 ms.
  const scrollToBottom = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const from = el.scrollTop;
    const to = el.scrollHeight - el.clientHeight;
    if (to <= from + 0.5) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { el.scrollTop = to; return; }
    cancelAnimationFrame(raf.current);
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / LIVE_TIMING.scrollMs);
      el.scrollTop = from + (to - from) * easeOutCubic(p);
      if (p < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }, []);
  useLayoutEffect(() => { scrollToBottom(); }, [stage, len, sideOpen, playing, turns.length, scrollToBottom]);

  /** One question's sequence: swap, querying, then the text in bursts (or whole), then the card. */
  const play = (text: string, onDone: () => void, onSwap?: () => void, whole = false) => {
    later(LIVE_TIMING.swapMs, () => { onSwap?.(); setStage("analyzing"); });
    let at: number;
    if (quick) {
      at = LIVE_TIMING.swapMs + QUICK_TIMING.analyzingMs + QUICK_TIMING.firstTextMs;
    } else {
      later(LIVE_TIMING.queryingMs, () => setStage("querying"));
      const queriedAt = LIVE_TIMING.queryingMs + 300 + LIVE_TIMING.waitMs;
      later(queriedAt, () => setStage("queried"));
      at = queriedAt + LIVE_TIMING.firstTextMs;
    }
    let n = 0;
    let i = 0;
    later(at, () => setStage("streaming"));
    while (n < text.length) {
      n = whole ? text.length : Math.min(text.length, n + BURSTS[i++ % BURSTS.length]);
      const v = n;
      later(at, () => setLen(v));
      at += LIVE_TIMING.burstGapMs + (i % 3) * 8; // ~137 chars/s overall
    }
    later(at + 120, () => {
      setStage("answered");
      onDone();
    });
  };

  const ask = () => {
    if (stage !== "idle") return;
    play(answerText, () => {
      if (variant === "picker") openTo(pick);
      // First try (Levels): every level opens with the answer, the clip included.
      if (variant === "every") { setChartOpen(true); setSideOpen("unsure"); setPlaying(QUOTE_LIST[0].participant); }
    });
  };

  const askQuestion = (q: string, by: "chip" | "keyword") => {
    const text = q.trim();
    if (!askDemo || !text || inFlight.current) return;
    inFlight.current = true;
    const answer = askDemo.route(text, by);
    askDemo.onAsk?.(answer);
    setSending(true);
    // A chip fills the composer until the bubble takes the words; typed text clears on send.
    setDraft(by === "chip" ? text : "");
    play(
      askDemo.sentence(answer),
      () => { inFlight.current = false; setSending(false); },
      () => { setDraft(""); setLen(0); setTurns((t) => [...t, { q: text, answer }]); },
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  };

  const reset = () => {
    // The lanes figure rests on its answer, so minimize only closes the open side.
    if (depth === "lanes") { setDepthKey((k) => k + 1); if (scrollRef.current) scrollRef.current.scrollTop = 0; return; }
    timers.current.forEach(clearTimeout);
    timers.current = [];
    if (variant === "ask") { inFlight.current = false; setTurns([]); setDraft(""); setSending(false); askDemo?.onReset?.(); }
    setStage("idle"); setLen(0); setSideOpen(false); setMoreOpen(false); setPlaying(null); setChartOpen(variant === "base");
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  };

  const busy = sending || (stage !== "idle" && stage !== "answered");
  const asked = variant === "ask" ? turns.length > 0 : stage !== "idle";

  return (
    <div
      className={["dp-study-chat dlg-live", chrome ? "" : "dlg-live--bare", dialogueProductFontClassName].filter(Boolean).join(" ")}
      style={{ height: height || undefined }} /* 0 = fit content (static frames) */
      data-stage={stage}
      data-side={sideOpen ? "open" : "closed"}
      data-clip={clipOpen ? "open" : "closed"}
      data-variant={variant}
      data-depth={clipOpen ? 3 : sideOpen ? 2 : showChart ? 1 : 0}
    >
      {chrome ? <div className="dp-study-chat__head">
        <div className="dp-study-chat__head-top">
          <div className="dp-study-chat__head-text">
            <div className="dp-study-chat__title-row">
              <p className="dp-study-chat__title">{asked ? dialogueCopy.assistantTitle : "New chat"}</p>
              <span className="dp-study-chat__beta">{dialogueCopy.betaLabel}</span>
            </div>
            <p className="dp-study-chat__sub">{dialogueCopy.studySubtitle}</p>
          </div>
          <button type="button" className="dp-study-chat__minimize dlg-live__reset" onClick={reset} aria-label="Reset demo">
            <MinusIcon />
          </button>
        </div>
      </div> : null}

      <div className="dp-study-chat__scroll" ref={scrollRef}>
        <div className="dp-study-chat__body">
          {variant === "ask" && askDemo ? (
            !asked ? (
              <div className="dlg-empty">
                <p className="dlg-empty__lead">Ask questions across all 300 interviews.</p>
                {askDemo.prompts.map((q) => (
                  <button key={q} type="button" className="dlg-suggest" disabled={busy} onClick={() => askQuestion(q, "chip")}>+ {q}</button>
                ))}
              </div>
            ) : (
              turns.map((t, i) => {
                const now = i === turns.length - 1 ? stage : "answered";
                const full = askDemo.sentence(t.answer);
                return (
                  <Fragment key={i}>
                    <UserMessageBubble>{t.q}</UserMessageBubble>
                    {now === "analyzing" ? <Analyzing /> : (
                      <QueryingIndicator count={FRIDAY_TOTAL} pending={now === "querying"} className={now === "querying" ? "animate-in fade-in-50 duration-300" : undefined} />
                    )}
                    {now === "streaming" || now === "answered"
                      ? askDemo.renderAnswer(t.answer, { text: i === turns.length - 1 ? full.slice(0, len) : full, done: now === "answered", busy, ask: (q) => askQuestion(q, "chip") })
                      : null}
                  </Fragment>
                );
              })
            )
          ) : <>
          {!asked ? (
            <div className="dlg-empty">
              {chrome ? <p className="dlg-empty__lead">Ask questions across all 300 interviews.</p> : null}
              <button type="button" className="dlg-suggest" data-target="ask" onClick={ask}>
                + {variant === "before" ? BEFORE_QUESTION : QUESTION}
              </button>
              {variant === "before" ? null : (
                <button type="button" className="dlg-suggest" disabled>
                  + Which segments hesitated most at checkout?
                </button>
              )}
            </div>
          ) : (
            <UserMessageBubble>{variant === "before" ? BEFORE_QUESTION : QUESTION}</UserMessageBubble>
          )}

          {stage === "analyzing" ? <Analyzing /> : null}

          {!quick && stage !== "idle" && stage !== "analyzing" ? (
            <QueryingIndicator count={FRIDAY_TOTAL} pending={stage === "querying"} className={stage === "querying" ? "animate-in fade-in-50 duration-300" : undefined} />
          ) : null}

          {variant === "before" && (stage === "streaming" || stage === "answered") ? (
            // Dialogue today: the reply is plain prose under the question, no avatar or label (dialogue-anim final.html).
            <div className="dp-text-prose-sm dp-prose-stack dlg-before">
              {answerText.slice(0, len).split("\n").map((p, i) => <p key={i} style={{ margin: 0 }}>{p}</p>)}
            </div>
          ) : null}

          {variant !== "before" && (stage === "streaming" || stage === "answered") ? (
            <ChartVizCard title={FINDING.slice(0, len)}>
              {stage === "answered" && depth === "lanes" ? (
                <FridayDepth key={depthKey} />
              ) : stage === "answered" && showChart ? (
                <>
                <div className="dlg-live__bar" data-side={sideOpen || undefined}>
                  <ChartStackedBar
                    total={300}
                    segments={[
                      { label: "Read it as this Friday", value: 225, display: "225 of 300", focal: true },
                      { label: "Unsure", value: 75, display: "75 of 300", remainder: true },
                    ]}
                  />
                  <button
                    type="button"
                    className="dlg-live__side dlg-live__side--friday"
                    data-target="side-friday"
                    data-copy-status="proposal"
                    aria-label="Open Read it as this Friday, 225 of 300"
                    aria-expanded={sideOpen === "friday"}
                    onClick={() => { setSideOpen((cur) => (cur === "friday" ? false : "friday")); setPlaying(null); setMoreOpen(false); }}
                  />
                  <button
                    type="button"
                    className="dlg-live__side dlg-live__side--unsure"
                    data-target="side"
                    aria-label="Open the 75 unsure"
                    aria-expanded={sideOpen === "unsure"}
                    onClick={() => { setSideOpen((cur) => (cur === "unsure" ? false : "unsure")); setPlaying(null); setMoreOpen(false); }}
                  />
                </div>
                </>
              ) : null}
            </ChartVizCard>
          ) : null}

          {/* Variant B: the depth row lives inside the answer; each level opens on a tap. */}
          {variant === "toggles" && stage === "answered" ? (
            <div className="dlg-depth dlg-depth--inline" role="group" aria-label="Answer depth">
              {LEVELS.map((l, i) => {
                const on = i === 0 || (i === 1 && showChart) || (i === 2 && Boolean(sideOpen));
                return (
                  <button
                    key={l}
                    type="button"
                    className="dlg-depth__opt"
                    aria-pressed={on}
                    data-target={i === 2 ? "people" : `level-${i}`}
                    onClick={() => { if (i === 2) { setSideOpen((cur) => (cur ? false : "unsure")); setPlaying(null); setMoreOpen(false); } }}
                  >
                    {l}
                  </button>
                );
              })}
            </div>
          ) : null}

          {sideOpen ? (
            <div
              className="dlg-live__sample"
            >
              <LiveSideSample side={sideOpen} playing={playing} onPlay={setPlaying} more={moreOpen} onMore={() => setMoreOpen(true)} onCollapse={() => { setSideOpen(false); setPlaying(null); setMoreOpen(false); }} />
            </div>
          ) : null}

          {/* Variant A: after the answer, follow-ups re-ask the same answer at another depth. */}
          {variant === "picker" && stage === "answered" ? (
            <div className="dlg-followups">
              {!sideOpen ? (
                <button type="button" className="dlg-suggest" data-target="more-people" onClick={() => openTo(2)}>
                  + Show the people behind it
                </button>
              ) : null}
              {!clipOpen ? (
                <button type="button" className="dlg-suggest" data-target="more-source" onClick={() => openTo(3)}>
                  + Play the source
                </button>
              ) : null}
            </div>
          ) : null}
          </>}
        </div>
      </div>

      {chrome || variant === "picker" ? <div className="dp-study-chat__composer">
        {variant === "picker" ? (
          <div className="dlg-depth" role="radiogroup" aria-label="Answer depth">
            {LEVELS.map((l, i) => (
              <button
                key={l}
                type="button"
                role="radio"
                aria-checked={pick === i}
                data-target={`depth-${i}`}
                className="dlg-depth__opt"
                disabled={asked}
                onClick={() => setPick(i)}
              >
                {l}
              </button>
            ))}
          </div>
        ) : null}
        {variant === "ask" ? (
          <div className="dp-study-chat__composer-box">
            <textarea
              className="dp-study-chat__composer-text dlg-ask__input"
              rows={2}
              maxLength={200}
              placeholder={dialogueCopy.composerPlaceholder}
              aria-label={dialogueCopy.composerPlaceholder}
              value={draft}
              disabled={busy}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); askQuestion(draft, "keyword"); } }}
            />
            <button type="button" className="dp-study-chat__composer-send dlg-ask__send" aria-label="Send" disabled={busy || !draft.trim()} data-busy={busy ? "" : undefined} onClick={() => askQuestion(draft, "keyword")}>
              {busy ? <LoaderArcIcon className="dlg-spin" /> : <ArrowUpIcon />}
            </button>
          </div>
        ) : (
        <div className="dp-study-chat__composer-box">
          <p className="dp-study-chat__composer-placeholder">{dialogueCopy.composerPlaceholder}</p>
          <span className="dp-study-chat__composer-send dlg-live__send" aria-hidden>
            {busy ? <LoaderArcIcon className="dlg-spin" /> : <ArrowUpIcon />}
          </span>
        </div>
        )}
      </div> : null}
    </div>
  );
}

function Analyzing() {
  return (
    <p className="dlg-analyzing">
      Analyzing interviews
      <span className="dlg-ellipsis dlg-ellipsis--1">.</span>
      <span className="dlg-ellipsis dlg-ellipsis--2">.</span>
      <span className="dlg-ellipsis dlg-ellipsis--3">.</span>
    </p>
  );
}

/** The Friday split with its depth entry: closed when it lands, one side open at a time, quotes under their own row. */
export function FridayDepth() {
  const [open, setOpen] = useState<"friday" | "unsure" | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const acc = useAcc();
  // In a fixed-height panel an opened side can end under the composer. Scroll the thread just enough to show it, never past its row.
  // ?acc=b|c: never past the finding sentence either (measured: with the row as the limit, opening Unsure scrolled "225 of 300 ..." out of the panel).
  useEffect(() => {
    const sc = wrap.current?.closest<HTMLElement>(".dp-study-chat__scroll");
    const row = wrap.current?.querySelector<HTMLElement>('[aria-expanded="true"]');
    const sample = wrap.current?.querySelector<HTMLElement>(".dp-side-sample");
    if (!open || !sc || !row || !sample) return;
    const composer = sc.parentElement?.querySelector<HTMLElement>(".dp-study-chat__composer");
    const viewTop = sc.getBoundingClientRect().top;
    const viewBottom = composer ? composer.getBoundingClientRect().top : sc.getBoundingClientRect().bottom;
    const over = sample.getBoundingClientRect().bottom - (viewBottom - 16);
    if (over <= 0) return;
    const anchor = acc !== "a" ? wrap.current?.closest(".dp-chart-viz-card")?.querySelector<HTMLElement>(".dp-chart-title") ?? row : row;
    const room = anchor.getBoundingClientRect().top - viewTop - 8;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    sc.scrollBy({ top: Math.max(0, Math.min(over, room)), behavior: reduced ? "auto" : "smooth" });
  }, [open, acc]);
  return (
    <div ref={wrap} style={{ display: "contents" }}>
    <ShortDepthEntry
      total={FRIDAY_TOTAL}
      segments={[
        { id: "friday", label: FRIDAY_SIDES.friday.label, value: FRIDAY_SIDES.friday.count, focal: true },
        { id: "unsure", label: FRIDAY_SIDES.unsure.label, value: FRIDAY_SIDES.unsure.count, remainder: true },
      ]}
      openId={open}
      onOpenChange={(id) => { setOpen(id as "friday" | "unsure" | null); setPlaying(null); setMore(false); }}
      renderSample={(id) => <LiveSideSample headless side={id as "friday" | "unsure"} playing={playing} onPlay={setPlaying} more={more} onMore={() => setMore(true)} />}
    />
    </div>
  );
}

/**
 * One side of the count, sampled (SideSample's markup), with the clip player attached to the row
 * that is playing. Selection only: tap a quote to open its player (one at a time); tap again to
 * close. Canonical Hearthside mock data only (MOCK-DATA.md §4c).
 */
export function LiveSideSample({ side, playing, onPlay, more, onMore, onCollapse, headless = false }: { side: "friday" | "unsure"; playing: string | null; onPlay: (p: string | null) => void; more: boolean; onMore: () => void; onCollapse?: () => void; /** No "N read it as ..., 2 shown" header or collapse button: the row above already says it and closes it. */ headless?: boolean }) {
  const acc = useAcc();
  /* ?acc=b|c (lib/dialogue/acc.ts) apply to the lane-row samples only (headless); the plain sample keeps its own markup. */
  const accMode = headless ? acc : "a";
  const [page, setPage] = useState(0);
  const base = side === "friday" ? QUOTE_LIST_FRIDAY : QUOTE_LIST;
  /* Option c pages the quotes in one slot: the 225 side steps Ana and Dev, then Kai and Rae, then the end note; the 75 side steps Mei and Owen, then the note (null). */
  const pages: (readonly Quote[] | null)[] = side === "friday" ? [QUOTE_LIST_FRIDAY, QUOTE_LIST_NEW, null] : [QUOTE_LIST, null];
  const rows: readonly Quote[] = accMode === "b" && side === "friday" && more ? [...QUOTE_LIST_FRIDAY, ...QUOTE_LIST_NEW] : base;
  const total = side === "friday" ? 225 : 75;
  const sideLabel = side === "friday" ? "read it as this Friday" : "unsure";
  const shown = base.length;
  const renderQuote = (q: Quote) => {
    const on = playing === q.participant;
    const [start, end] = q.time.split(/[\u2013-]/);
    return (
      <div
        key={q.participant}
        className={["dp-clip-quote", on ? "dp-clip-quote--selected" : ""].filter(Boolean).join(" ")}
        data-target={`quote-${q.participant.toLowerCase()}`}
        data-playing={on ? "" : undefined}
        onClick={() => onPlay(on ? null : q.participant)}
        {...(headless
          ? {
              tabIndex: 0,
              onKeyDown: (e: React.KeyboardEvent) => {
                if (e.target !== e.currentTarget) return;
                if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPlay(on ? null : q.participant); }
              },
            }
          : {})}
      >
        <p className="dp-clip-quote__who">
          <WaveformIcon className="dp-clip-quote__icon" />
          <span className="dp-clip-quote__name">{q.participant}</span>
          <span className="dp-clip-quote__time">{q.time}</span>
        </p>
        <p className="dp-clip-quote__text">{q.quote}</p>
        {on ? (
          <div className="dlg-live__clip" data-who={q.participant.toLowerCase()}>
            <DialogueInterviewPlayer start={start} current={start} total={end} playing={on} participant={q.participant} />
          </div>
        ) : null}
      </div>
    );
  };
  const endNote = <p className="dlg-depth-entry__end" data-copy-status="proposal">That is every quote in this sample study.</p>;
  // Paged footer (option c): "1-2 of 225", previous and next. Ranges come from the page lengths and the side's total.
  const offset = (n: number) => pages.slice(0, n).reduce((sum, pg) => sum + (pg ? pg.length : 0), 0);
  const lastQuotePage = pages.length - 2;
  const label = (n: number) => { const pg = pages[Math.min(n, lastQuotePage)]!; const from = offset(Math.min(n, lastQuotePage)) + 1; return `${from}-${from + pg.length - 1} of ${total}`; };
  const goPage = (n: number) => { onPlay(null); setPage(n); };
  return (
    <div className="dp-side-sample" data-annotate-part="side-sample">
      {headless ? null : <p className="dp-side-sample__head dp-text-body">
        <span className="dp-summary__emph">{total}</span> {sideLabel}, {shown} shown
        <button
          type="button"
          className="dlg-clip-collapse"
          data-target="side-collapse"
          data-copy-status={side === "friday" ? "proposal" : undefined}
          aria-label={side === "friday" ? "Collapse the 225 who read it as this Friday" : "Collapse the 75 unsure"}
          onClick={onCollapse}
        >
          <ChevronUpIcon />
        </button>
      </p>}
      {accMode === "c" ? (
        <div className="dlg-depth-entry__pages">
          {pages.map((pg, i) => (
            <div key={i} className="dlg-depth-entry__page" data-page={i} data-active={i === page ? "" : undefined} inert={i !== page} aria-hidden={i !== page}>
              {pg ? <div className="dp-clip-quotes">{pg.map(renderQuote)}</div> : endNote}
            </div>
          ))}
        </div>
      ) : (
        <div className="dp-clip-quotes">{rows.map(renderQuote)}</div>
      )}
      {accMode === "c" ? (
        <div className="dlg-depth-entry__pager">
          <span className="dlg-depth-entry__pager-label" data-copy-status="proposal" aria-live="polite">{label(page)}</span>
          <button type="button" className="dlg-depth-entry__pager-btn" data-acc-prev data-copy-status="proposal" aria-label="Previous quotes" disabled={page === 0} onClick={() => goPage(page - 1)}><ChevronUpIcon /></button>
          <button type="button" className="dlg-depth-entry__pager-btn" data-acc-next data-copy-status="proposal" aria-label="Next quotes" disabled={page === pages.length - 1} onClick={() => goPage(page + 1)}><ChevronDownIcon /></button>
        </div>
      ) : accMode === "b" && more ? (
        <div className="dlg-depth-entry__foot">{endNote}</div>
      ) : (
        <div className="dp-sources">
          {more ? (
            <SourcePill name={`+${total - shown} more`} time="" />
          ) : (
            <button type="button" className="dlg-more" data-target="more" onClick={onMore}>
              <SourcePill name={`+${total - shown} more`} time="" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

type Quote = { participant: string; time: string; quote: string };
