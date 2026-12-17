"use client";

/* r1217 pass 4 (Mudit 8:00 PM steer, <=600 words visual-first): Interactive demo, Learnings and Takeaway. */

import { EdgeStatesFigure } from "@/components/dialogue/short/ShortPaper";
import ShortAskDemo from "@/components/dialogue/short/ShortAskDemo";
import { MEASURES } from "@/components/dialogue/short/shortCopy";
import { ClaimH2, FigureSlot, Kicker, LeadHead, Section, StatusLine } from "@/components/dialogue/short/ShortParts";
import { ScrollReveal } from "@/components/ScrollReveal";

export function AskSection() {
  return (
    <Section id="ask">
      <Kicker>Interactive demo</Kicker>
      <ClaimH2>Ask the study</ClaimH2>
      <StatusLine keep>Concept</StatusLine>
      <ShortAskDemo />
    </Section>
  );
}

export function LearningsSection() {
  return (
    <Section id="learnings">
      <Kicker>Learnings</Kicker>
      <ClaimH2>Code caught scroll and edge states</ClaimH2>
      <FigureSlot name="edge-states"><EdgeStatesFigure /></FigureSlot>

      <div className="dlg-short-measure">
        <LeadHead>Measuring success</LeadHead>
        <ol className="dlg-short-tiles" aria-label="I would measure">
          {MEASURES.map((m) => <li key={m} className="dlg-short-tile"><span data-copy-status="proposal">{m}</span></li>)}
        </ol>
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
