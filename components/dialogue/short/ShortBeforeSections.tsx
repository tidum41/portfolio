"use client";

/* r1214 part 2: Before (Problem, Research, Solution). Figures that arrive in part 3 are FigureSlots: their text is in the section now. */

import { FigureNotes } from "@/components/dialogue/DialogueCaseStudyContent";
import DialogueRachelFrame from "@/components/dialogue/DialogueRachelFrame";
import StaticFigure from "@/components/dialogue/StaticFigure";
import { DialogueDemoStill } from "@/components/dialogue/motion/DialogueDemoVideo";
import { BEFORE_NOTES } from "@/components/dialogue/short/shortCopy";
import { ProblemFlowFigure, ResearchFigure, SolutionFigure, SolutionLayersFigure } from "@/components/dialogue/short/ShortDiagrams";
import { Body, Caption, ClaimH2, FigHead, FigureSlot, Kicker, Section } from "@/components/dialogue/short/ShortParts";

export function ProblemSection() {
  return (
    <Section id="problem">
      <Kicker>Problem</Kicker>
      <ClaimH2 keep>Teams needed answers fast, and the detail got lost</ClaimH2>
      <Body>Dialogue gives every study a chat for quick follow-up questions. The first answers came back as long prose and raw markdown tables, so checking who said something meant leaving the chat.</Body>
      <FigureSlot name="problem-flow"><ProblemFlowFigure /></FigureSlot>
      <div className="dlg-short-beats">
        <div className="dlg-short-beat">
          <p className="dlg-short-beat__label" data-copy-status="proposal">Goal</p>
          <p className="cs-prose" data-copy-status="proposal">Put an honest count inside the 448px chat panel, and let anyone open the people behind it without losing their place.</p>
        </div>
        <div className="dlg-short-beat">
          <p className="dlg-short-beat__label" data-copy-status="proposal">Challenge</p>
          <p className="cs-prose" data-copy-status="proposal">One answer has to work for a stakeholder who wants the headline and a researcher who needs the proof.</p>
        </div>
      </div>
      <FigHead tag="Before">Dialogue’s chat answer</FigHead>
      <figure className="cs-figure dialogue-live-block">
        <DialogueRachelFrame tone="problem" className="dlg-short-before">
          <StaticFigure figure="problem-before">
            <DialogueDemoStill src="/dialogue/motion/variant-before-full.jpg" live={{ demo: "before", still: "final" }} label="Dialogue today: a long text answer with an emoji heading, &ldquo;Many found&rdquo; underlined as an unstated count, a table written out as raw pipe text, and quotes" />
          </StaticFigure>
          <FigureNotes panel=".dlg-live-still__panel" notes={BEFORE_NOTES} />
        </DialogueRachelFrame>
      </figure>
      {/* 600px and under: no gutter notes, so the same four sit in a list under the figure. */}
      <ul className="dlg-short-notes" aria-label="What is weak in the answer">
        {BEFORE_NOTES.map((n) => <li key={n.text}>{n.text}</li>)}
      </ul>
      <Caption keep>The chat before: themes in prose, with no count and no way back to a person. Recreated with invented data.</Caption>
    </Section>
  );
}

export function ResearchSection() {
  return (
    <Section id="research">
      <Kicker>Research</Kicker>
      <ClaimH2>Teams share findings fast, and still need the evidence behind them</ClaimH2>
      <Body>I had no interviews to work from, so I did desk research across Dialogue’s published customer stories and UX research guidance. The stories are marketing posts that don’t describe the chat itself, so I read them for what a team needs from an answer.</Body>
      <FigureSlot name="research-tiles"><ResearchFigure /></FigureSlot>
      <Caption>Questions from published customer stories and one study by Dialogue on Coachella. The right side is my reading of them.</Caption>
    </Section>
  );
}

export function SolutionSection() {
  return (
    <Section id="solution">
      <Kicker>Solution</Kicker>
      <ClaimH2>One answer card that starts with the count and opens to the clip</ClaimH2>
      <Body>The finding and its chart read first. Each count opens its own quotes in place, and a quote plays its clip without leaving the chat.</Body>
      <SolutionLayersFigure />
      <FigureSlot name="solution-card"><SolutionFigure /></FigureSlot>
      <Caption>Study-wide counts shipped. Opening quotes and clips in the chat is a concept I built in code. Illustrative data.</Caption>
      <p className="dlg-jump" data-copy-status="proposal">
        <a href="#ask" className="dlg-jump__link">Jump to the interactive try-it demo ↓</a>
      </p>
    </Section>
  );
}
