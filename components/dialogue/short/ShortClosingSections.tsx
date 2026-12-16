"use client";

/* r1214 part 2: the interactive demo, Learnings and the takeaway. */

import { EdgeStatesFigure } from "@/components/dialogue/short/ShortPaper";
import ShortAskDemo from "@/components/dialogue/short/ShortAskDemo";
import { MEASURES } from "@/components/dialogue/short/shortCopy";
import { Body, Caption, ClaimH2, FigHead, FigureSlot, Kicker, LeadHead, Section, StatusLine } from "@/components/dialogue/short/ShortParts";
import { ScrollReveal } from "@/components/ScrollReveal";

export function AskSection() {
  return (
    <Section id="ask">
      <Kicker>Interactive demo</Kicker>
      <ClaimH2>Ask the sample study a question</ClaimH2>
      <StatusLine keep>Concept</StatusLine>
      <Body>Every answer here comes from the same 300-interview sample study. Open any row to see the people behind it.</Body>
      <ShortAskDemo />
    </Section>
  );
}

export function LearningsSection() {
  return (
    <Section id="learnings">
      <Kicker>Learnings</Kicker>
      <ClaimH2>Building it in code showed me what a still frame couldn’t</ClaimH2>
      <LeadHead>I found the lost count by using my own build</LeadHead>
      <Body>Playing a clip in the running chat pushed the count off screen, and that changed the whole depth decision.</Body>
      <LeadHead>Edge states kept the answers honest</LeadHead>
      <Body>A thin sample, a two-part question, an empty study and a failed clip each need an answer that says what it doesn’t know.</Body>
      <FigHead>Paper working file: edge states</FigHead>
      <FigureSlot name="edge-states"><EdgeStatesFigure /></FigureSlot>
      <Caption>Drawn in Paper in the earlier cherry palette. Illustrative data.</Caption>

      <div className="dlg-short-measure">
        <LeadHead>Measuring success</LeadHead>
        <Body>Study-wide counts shipped. Everything past the count is a concept, and none of it has been tested with a research team.</Body>
        <p className="cs-kicker dialogue-caption__label dlg-short-measure__kicker" data-copy-status="proposal">I would measure</p>
        <ol className="dlg-short-tiles" aria-label="I would measure">
          {MEASURES.map((m) => <li key={m} className="dlg-short-tile"><span data-copy-status="proposal">{m}</span></li>)}
        </ol>
        <Body>None of these says whether a checked answer changed a decision, so I would ask teams that directly.</Body>
      </div>
    </Section>
  );
}

export function TakeawaySection() {
  return (
    <section id="takeaway" className="cs-takeaway">
      <ScrollReveal>
        <h2 className="cs-claim-h2 cs-takeaway__claim">Fast and deep can share one answer when depth waits for a tap</h2>
      </ScrollReveal>
    </section>
  );
}
