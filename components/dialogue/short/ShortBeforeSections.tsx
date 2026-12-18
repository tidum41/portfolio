"use client";

/* r1218: Before (Problem with ?prob=a|b|c in-between demo, Solution). */

import { FigureNotes } from "@/components/dialogue/DialogueCaseStudyContent";
import DialogueRachelFrame from "@/components/dialogue/DialogueRachelFrame";
import StaticFigure from "@/components/dialogue/StaticFigure";
import { DialogueDemoStill } from "@/components/dialogue/motion/DialogueDemoVideo";
import { SolutionLayersFigure } from "@/components/dialogue/short/ShortDiagrams";
import { Caption, ClaimH2, Kicker, Section } from "@/components/dialogue/short/ShortParts";
import { BEFORE_NOTES, PROBLEM_DEFECTS } from "@/components/dialogue/short/shortCopy";
import { useShortOpts } from "@/components/dialogue/short/useShortOpts";

export function ProblemSection() {
  const { prob } = useShortOpts();
  const still = (
    <StaticFigure figure="problem-before">
      <DialogueDemoStill
        src="/dialogue/motion/variant-before-full.jpg"
        live={{ demo: "before", still: "final" }}
        label="Dialogue before: vague prose with \u201cMany found\u201d underlined, a raw markdown table, and two unlinked quotes"
      />
    </StaticFigure>
  );

  return (
    <Section id="problem">
      <Kicker>Problem</Kicker>
      <ClaimH2 keep>Teams needed answers fast, and the detail got lost</ClaimH2>
      <figure className="cs-figure dialogue-live-block" data-prob-opt={prob}>
        {prob === "a" ? (
          <>
            <DialogueRachelFrame tone="problem" className="dlg-short-before dlg-short-before--a">
              {still}
              <FigureNotes panel=".dlg-live-still__panel" notes={BEFORE_NOTES} />
            </DialogueRachelFrame>
            <ul className="dlg-short-notes" aria-label="What is weak in the answer">
              {BEFORE_NOTES.map((n) => <li key={n.text} data-copy-status="proposal">{n.text}</li>)}
            </ul>
          </>
        ) : prob === "b" ? (
          <DialogueRachelFrame tone="problem" className="dlg-short-before dlg-short-before--b">
            {still}
            <ol className="dlg-prob-strip" aria-label="What was broken in the old chat answer">
              {PROBLEM_DEFECTS.map((d) => (
                <li key={d.step} className="dlg-fig__node dlg-prob-strip__item">
                  <span className="dlg-fig__title" data-copy-status="proposal">{d.title}</span>
                  <span className="dlg-fig__sub" data-copy-status="proposal">{d.detail}</span>
                </li>
              ))}
            </ol>
          </DialogueRachelFrame>
        ) : (
          <DialogueRachelFrame tone="problem" className="dlg-short-before dlg-short-before--c">
            <div className="dlg-prob-split">
              <div className="dlg-prob-split__panel">{still}</div>
              <ol className="dlg-prob-rail" aria-label="What was broken in the old chat answer">
                {PROBLEM_DEFECTS.map((d) => (
                  <li key={d.step} className="dlg-fig__node dlg-prob-rail__item">
                    <span className="dlg-fig__title" data-copy-status="proposal">{d.title}</span>
                    <span className="dlg-fig__sub" data-copy-status="proposal">{d.detail}</span>
                  </li>
                ))}
              </ol>
            </div>
          </DialogueRachelFrame>
        )}
      </figure>
      <Caption>Left chat to verify.</Caption>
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
