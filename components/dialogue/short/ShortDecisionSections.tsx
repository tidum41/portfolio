"use client";

/* r1217 pass 4 (Mudit 8:00 PM steer, <=600 words visual-first): Decisions 1, 2, 3. */

import { AccordionCompareFigure, CountsExploredFigure, CountsPaletteFigure, DepthArcFigure } from "@/components/dialogue/short/ShortDiagrams";
import { DroppedPairFigure, EntriesFigure, PaperImage } from "@/components/dialogue/short/ShortPaper";
import { ShortDataViz } from "@/components/dialogue/short/ShortDecisions";
import { Caption, ClaimH2, FigureSlot, Kicker, Line, RuleHead, Section, StatusLine } from "@/components/dialogue/short/ShortParts";

export function CountsSection() {
  return (
    <Section id="counts" decision>
      <Kicker>Decision 1: Counts</Kicker>
      <ClaimH2>Every claim leads with how&nbsp;many</ClaimH2>
      <StatusLine keep>Shipped</StatusLine>
      <RuleHead n="1.1">Split bar</RuleHead>
      <FigureSlot name="counts-explored"><CountsExploredFigure /></FigureSlot>
      <RuleHead n="1.2">Color</RuleHead>
      <FigureSlot name="counts-palette"><CountsPaletteFigure crop={<PaperImage file="palette-dropped" alt="Dropped palette: a split bar of 225 and 75 with one blue accent and gray." width={812} height={152} className="dlg-paper--flat" sizes="(max-width: 600px) calc(100vw - 80px), 296px" />} /></FigureSlot>
      <Caption>Counts stay on hover.</Caption>
    </Section>
  );
}

export function DepthSection() {
  return (
    <Section id="depth" decision>
      <Kicker>Decision 2: Depth</Kicker>
      <ClaimH2>Depth opens from each row</ClaimH2>
      <StatusLine keep>Concept</StatusLine>
      <DepthArcFigure />
      <FigureSlot name="depth-dropped-pairs"><DroppedPairFigure /></FigureSlot>
      <FigureSlot name="depth-entries"><EntriesFigure /></FigureSlot>
      <AccordionCompareFigure />
    </Section>
  );
}

export function ChartsSection() {
  return (
    <Section id="charts" decision>
      <Kicker>Decision 3: Charts</Kicker>
      <ClaimH2 keep>Charts count people out of their own group</ClaimH2>
      <StatusLine keep>Concept</StatusLine>
      <Line>Four Carbon templates; no scales or timelines.</Line>
      <figure className="cs-figure dialogue-live-block">
        <ShortDataViz />
      </figure>
    </Section>
  );
}
