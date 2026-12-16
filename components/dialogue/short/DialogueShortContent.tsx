"use client";

/* /dialogue and /dialogue/short: the Dialogue case study, one page, in this order (r1214 part 2, words in r1214/claude/COPY.md):
   hero; Before (Problem, Research, Solution); Design decisions (1 Counts, 2 Depth, 3 Charts); Interactive demo (Ask, Learnings); takeaway; pager.
   The sections, parts and data live beside this file. Unlinked from the work grid for /dialogue/short, noindex there. */

import dynamic from "next/dynamic";
import { Suspense } from "react";
import CaseStudyOpen from "@/components/CaseStudyOpen";
import CaseStudyPager from "@/components/CaseStudyPager";
import { ProblemSection, ResearchSection, SolutionSection } from "@/components/dialogue/short/ShortBeforeSections";
import { AskSection, LearningsSection, TakeawaySection } from "@/components/dialogue/short/ShortClosingSections";
import { ChartsSection, CountsSection, DepthSection } from "@/components/dialogue/short/ShortDecisionSections";
import { ShortFlowProvider, ShortFlowSlot } from "@/components/dialogue/short/ShortFlowSlot";
import ShortHoverSwitch from "@/components/dialogue/short/ShortHoverSwitch";
import { Caption, PartHeading } from "@/components/dialogue/short/ShortParts";
import { SHORT_TOC_ITEMS } from "@/components/dialogue/short/shortCopy";
import { DIALOGUE_TITLE } from "@/lib/caseStudies/dialogue";
import "@/components/dialogue/s2-options.css";

const CaseStudyTOC = dynamic(() => import("@/components/CaseStudyTOC"));

export default function DialogueShortContent() {
  return (
    <ShortFlowProvider>
      {/* data-pal is the literal "1": Palette 1 is the official chart palette (TASTE line 85), so no query switches it. */}
      <div className="dialogue-case-study dlg-short" data-pal="1" data-s4="short" data-qhover="a" data-loop="a" data-acc="c" style={{ fontFamily: "var(--font-sans)" }}>
        <div className="cs-layout">
          <aside className="cs-aside">
            <CaseStudyTOC items={SHORT_TOC_ITEMS} backHref="/" />
          </aside>

          <div className="cs-content" style={{ maxWidth: "var(--content-max-w)", minWidth: 0 }}>
            <div className="cs-mobile-back">
              <CaseStudyTOC items={[]} backHref="/" mobileBackOnly />
            </div>

            <CaseStudyOpen
              title={DIALOGUE_TITLE}
              subtitle="Dialogue runs AI-moderated interviews, and each study gets a chat. I redesigned its answer so a research team can move fast on an insight and still check the people behind it."
              metadata={[
                { _key: "role", label: "Role", values: ["Product designer (contract)"] },
                { _key: "timeline", label: "Timeline", values: ["Dec 2025 to Mar 2026"] },
                { _key: "scope", label: "Scope", values: ["Product design", "Prototyping in code"] },
              ]}
            >
              <div className="cs-hero-media-frame">
                <figure className="cs-figure dialogue-live-block">
                  {/* aria labels cannot carry data-copy-status: the walkthrough labels are proposals (r1213 part 2), they describe the lane-row accordion. */}
                  <ShortFlowSlot id="hero" depth="lanes" label="The question is typed and sent, the count arrives, and tapping the 225 row opens that group's quotes right under it, with Ana's first" />
                </figure>
              </div>
              <Caption>The redesigned answer in Dialogue’s 448px chat panel. The count reads first, and its quotes open on a tap. Illustrative data.</Caption>
            </CaseStudyOpen>

            <article style={{ minWidth: 0 }}>
              <PartHeading>Before</PartHeading>
              <ProblemSection />
              <ResearchSection />
              <SolutionSection />

              <PartHeading>Design decisions</PartHeading>
              <CountsSection />
              <DepthSection />
              <ChartsSection />

              <PartHeading>Interactive demo</PartHeading>
              <AskSection />
              <LearningsSection />
              <TakeawaySection />
            </article>
            <CaseStudyPager href="/dialogue" />
          </div>
        </div>
        <Suspense fallback={null}>
          <ShortHoverSwitch />
        </Suspense>
      </div>
    </ShortFlowProvider>
  );
}
