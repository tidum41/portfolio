"use client";

/* r1214 part 2: the three design decisions (Counts, Depth, Charts). Figures that arrive in part 3 are FigureSlots. */

import DialogueRachelFrame from "@/components/dialogue/DialogueRachelFrame";
import DialogueChatLive from "@/components/dialogue/live/DialogueChatLive";
import { dialogueProductFontClassName } from "@/components/dialogue/product/fonts";
import { DEPTH_KEY, EVERY_NOTES } from "@/components/dialogue/short/shortCopy";
import { AccordionCompareFigure, ChartTemplatesFigure, CountsExploredFigure, CountsPaletteFigure, DepthArcFigure } from "@/components/dialogue/short/ShortDiagrams";
import { DroppedPairFigure, EntriesFigure, PaperImage, UnderlineStripFigure } from "@/components/dialogue/short/ShortPaper";
import { ShortDataViz } from "@/components/dialogue/short/ShortDecisions";
import { ShortFlowSlot } from "@/components/dialogue/short/ShortFlowSlot";
import { Body, Caption, ClaimH2, FigHead, FigureSlot, Kicker, Line, RuleHead, Section, StatusLine } from "@/components/dialogue/short/ShortParts";

export function CountsSection() {
  return (
    <Section id="counts" decision>
      <Kicker>Decision 1: Counts</Kicker>
      <ClaimH2 keep>Every claim leads with how&nbsp;many, and both sides open</ClaimH2>
      <StatusLine keep>Shipped</StatusLine>
      <Body>The chat first answered in plain markdown tables, which I found lengthy and hard to glance at, so I grouped responses into one card. That card took 8 versions.</Body>
      <RuleHead n="1.1">One bar in place of two</RuleHead>
      <Line>Two separate bars split one 300-person sample across extra height. One split bar holds both sides on a single 448px track.</Line>
      <FigureSlot name="counts-explored"><CountsExploredFigure /></FigureSlot>
      <RuleHead n="1.2">Equal color for both sides</RuleHead>
      <Line>A single accent color put more visual weight on one side. I moved to an equal-weight pair, like PostHog’s, so neither side pulls harder.</Line>
      <FigureSlot name="counts-palette"><CountsPaletteFigure crop={<PaperImage file="palette-dropped" alt="Paper frame, the dropped palette: a split bar of 225 and 75 with one blue accent and stone, with its legend below." width={812} height={152} className="dlg-paper--flat" sizes="(max-width: 600px) calc(100vw - 80px), 296px" />} /></FigureSlot>
      <Caption>Counts stay on screen at all times, with no swap to percents on hover. Illustrative data.</Caption>
    </Section>
  );
}

export function DepthSection() {
  return (
    <Section id="depth" decision>
      <Kicker>Decision 2: Depth</Kicker>
      <ClaimH2>Every level at once buried the count, so depth opens from each row</ClaimH2>
      <StatusLine keep>Concept</StatusLine>
      <Body>I assumed the smallest level of detail would be useful up front. That may not be feasible or efficient for a team, so depth became optional.</Body>
      <DepthArcFigure />

      <RuleHead n="2.1">First try: every level open</RuleHead>
      <FigHead>Dropped: first try</FigHead>
      <figure className="cs-figure dialogue-live-block">
        <ShortFlowSlot id="every" label="Tapping the 75 opens its people. Tapping Mei opens her clip, and the player pushes the count out of view." />
      </figure>
      <ul className="dlg-short-every-notes" aria-label="What broke in the first try">
        {EVERY_NOTES.map((n) => (
          <li key={n.title}>
            <span className="dlg-short-every-notes__title" data-copy-status="proposal">{n.title}</span>
            <span className="dlg-short-every-notes__sub" data-copy-status="proposal">{n.sub}</span>
          </li>
        ))}
      </ul>
      <Caption>Playing Mei’s clip in my own build scrolled the count out of view. Illustrative data.</Caption>

      <RuleHead n="2.2">Directions I dropped</RuleHead>
      <FigureSlot name="depth-dropped-pairs"><DroppedPairFigure /></FigureSlot>
      <FigHead>Dropped: underline to select</FigHead>
      <Line>Tapping the underlined count opened its people. I liked how it looked, but the underline-to-select logic still felt weird.</Line>
      <FigureSlot name="depth-strip"><UnderlineStripFigure /></FigureSlot>
      <Caption>Scrapped Paper flow: underline-to-select felt unnatural as a button and detached pills repeated the header, while the pinned bar carried forward. Illustrative data.</Caption>
      <FigHead>What I explored next</FigHead>
      <FigureSlot name="depth-entries"><EntriesFigure /></FigureSlot>
      <Caption>Three Paper directions explored after scrapping the underline. Lane rows worked on both desktop and touch without leaving the chat thread. Illustrative data.</Caption>
      <FigHead>Scrapped: Accordion A and B</FigHead>
      <Line>Turning each legend row into a button solved discovery, and two accordion passes surfaced what still broke inside 448px before landing on Accordion C.</Line>
      <AccordionCompareFigure />
      <Caption>Accordion A and B established the row mechanic; Accordion C pinned the count and replaced dead +N pills with an inline pager.</Caption>

      <RuleHead n="2.3">Final: each row opens its own quotes</RuleHead>
      <Line>Every row carries a resting chevron and opens its quotes in one tray. A pager steps through them two at a time, so the panel stays short. The row borrows from Profound’s theme table, and the pager from Elicit’s quote popover.</Line>
      <figure className="cs-figure dialogue-live-block">
        <DialogueRachelFrame tone="solution" className="dlg-short-lanes">
          <div className={`dialogue-product-root dp-chat-panel-typography dlg-short-lanes__panel ${dialogueProductFontClassName}`}>
            <DialogueChatLive startAnswered quick height={0} depth="lanes" />
          </div>
        </DialogueRachelFrame>
      </figure>
      <ul className="dlg-short-key" aria-label="What to look for">
        {DEPTH_KEY.map((k) => <li key={k} data-copy-status="proposal">{k}</li>)}
      </ul>
      <Caption>Try either side. Illustrative data.</Caption>
      <figure className="cs-figure dialogue-live-block">
        <ShortFlowSlot id="clip" depth="lanes" label="Tapping the 225 row opens its quotes. Tapping Ana plays her clip and transcript in place under her quote, and tapping her again folds it." />
      </figure>
      <Caption>The finding and its bar stay pinned while Ana’s clip plays. Illustrative data.</Caption>
    </Section>
  );
}

export function ChartsSection() {
  return (
    <Section id="charts" decision>
      <Kicker>Decision 3: Charts</Kicker>
      <ClaimH2 keep>Charts count people out of their own group</ClaimH2>
      <StatusLine keep>Concept</StatusLine>
      <Body>Four bar templates, adapted from IBM Carbon, cover the questions in Dialogue’s customer stories. A percent hides how few people stand behind it: 64% of new shoppers is 9 of 14.</Body>
      <RuleHead n="3.1">Four templates, each tied to a customer question</RuleHead>
      <FigureSlot name="chart-templates"><ChartTemplatesFigure /></FigureSlot>
      <Line>Left out: a 1 to 5 scale, since the study holds no ratings, and a line over time, since studies don’t run in rounds.</Line>
      <RuleHead n="3.2">What each template replaced</RuleHead>
      <figure className="cs-figure dialogue-live-block">
        <ShortDataViz />
      </figure>
      <Caption>161 shoppers carry neither tag, so they sit outside the group rows. Illustrative data.</Caption>
    </Section>
  );
}
