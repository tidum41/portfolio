"use client";

/* r1218: Decisions 1, 2, 3 (Decision 1.2 Color removed per Mudit Dec 17 explicit instruction; Palette 1 stays everywhere). */

import { AccordionCompareFigure, CountsExploredFigure, DepthArcFigure } from "@/components/dialogue/short/ShortDiagrams";
import { DroppedPairFigure, EntriesFigure } from "@/components/dialogue/short/ShortPaper";
import { ShortDataViz } from "@/components/dialogue/short/ShortDecisions";
import { ClaimH2, FigureSlot, Kicker, Line, Section, StatusLine } from "@/components/dialogue/short/ShortParts";

export function CountsSection() {
  return (
    <Section id="counts" decision>
      <Kicker>Decision 1: Counts</Kicker>
      <ClaimH2>Every claim leads with how&nbsp;many</ClaimH2>
      <StatusLine keep>Shipped</StatusLine>
      <FigureSlot name="counts-explored"><CountsExploredFigure /></FigureSlot>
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
      <Line>Adapted from IBM Carbon.</Line>
      <figure className="cs-figure dialogue-live-block">
        <ShortDataViz />
      </figure>
    </Section>
  );
}
