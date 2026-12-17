"use client";

/* r1217 pass 4 (Mudit 8:00 PM steer, <=600 words visual-first): Before (Problem, Solution). */

import DialogueRachelFrame from "@/components/dialogue/DialogueRachelFrame";
import StaticFigure from "@/components/dialogue/StaticFigure";
import { DialogueDemoStill } from "@/components/dialogue/motion/DialogueDemoVideo";
import { SolutionLayersFigure } from "@/components/dialogue/short/ShortDiagrams";
import { Caption, ClaimH2, Kicker, Section } from "@/components/dialogue/short/ShortParts";

export function ProblemSection() {
  return (
    <Section id="problem">
      <Kicker>Problem</Kicker>
      <ClaimH2 keep>Teams needed answers fast, and the detail got lost</ClaimH2>
      <figure className="cs-figure dialogue-live-block">
        <DialogueRachelFrame tone="problem" className="dlg-short-before">
          <StaticFigure figure="problem-before">
            <DialogueDemoStill src="/dialogue/motion/variant-before-full.jpg" live={{ demo: "before", still: "final" }} label="Dialogue today: vague prose with &ldquo;Many found&rdquo; underlined, a raw markdown table, and an unlinked quote" />
          </StaticFigure>
        </DialogueRachelFrame>
      </figure>
      <Caption>Prose, raw table, no count.</Caption>
    </Section>
  );
}

export function SolutionSection() {
  return (
    <Section id="solution">
      <Kicker>Solution</Kicker>
      <ClaimH2>Count first, depth on tap</ClaimH2>
      <SolutionLayersFigure />
      <p className="dlg-jump" data-copy-status="proposal">
        <a href="#ask" className="dlg-jump__link">Demo ↓</a>
      </p>
    </Section>
  );
}
