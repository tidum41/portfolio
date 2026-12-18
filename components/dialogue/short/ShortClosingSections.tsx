"use client";

/* r1218: Interactive demo, Learnings (product thinking grounded in Wayfair/Kalshi/Doctronic + large 2x2 edge states, ?learn=a|b|c), and Takeaway. */

import { EdgeStatesFigure } from "@/components/dialogue/short/ShortPaper";
import ShortAskDemo from "@/components/dialogue/short/ShortAskDemo";
import { LEARNING_CARDS, LEARNING_LEAD, LEARNING_LEAD_LEAN, MEASURE_NOTE, MEASURES } from "@/components/dialogue/short/shortCopy";
import { Body, ClaimH2, FigureSlot, Kicker, LeadHead, Line, Section, StatusLine } from "@/components/dialogue/short/ShortParts";
import { useShortOpts } from "@/components/dialogue/short/useShortOpts";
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
  const { learn, words } = useShortOpts();
  return (
    <Section id="learnings">
      <Kicker>Learnings</Kicker>
      <ClaimH2>Research chat serves two readers</ClaimH2>

      {learn !== "c" ? (
        <Body>{words !== "b" ? LEARNING_LEAD_LEAN : LEARNING_LEAD}</Body>
      ) : (
        <ul className="dlg-learn-cards" aria-label="Product thinking learnings">
          {LEARNING_CARDS.map((card) => (
            <li key={card.title} className="dlg-learn-card">
              <p className="dlg-learn-card__title" data-copy-status="proposal">{card.title}</p>
              <p className="dlg-learn-card__body" data-copy-status="proposal">{card.body}</p>
            </li>
          ))}
        </ul>
      )}

      <FigureSlot name="edge-states"><EdgeStatesFigure /></FigureSlot>

      <div className="dlg-short-measure">
        <LeadHead>Measuring success</LeadHead>
        <Line>{MEASURE_NOTE}</Line>
        <ol className="dlg-short-tiles" aria-label="I would measure">
          {MEASURES.map((m) => (
            <li key={m.label} className="dlg-short-tile">
              <span className="dlg-short-tile__body">
                <span className="dlg-short-tile__label" data-copy-status="proposal">{m.label}</span>
                {words !== "b" ? null : <span className="dlg-short-tile__why" data-copy-status="proposal">{m.why}</span>}
              </span>
            </li>
          ))}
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
