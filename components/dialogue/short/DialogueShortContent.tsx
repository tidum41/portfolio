"use client";

import dynamic from "next/dynamic";
import { Suspense } from "react";
import CaseStudyBody from "@/components/CaseStudyBody";
import CaseStudyOpen from "@/components/CaseStudyOpen";
import { FigureNotes, type FigureNote } from "@/components/dialogue/DialogueCaseStudyContent";
import DialogueRachelFrame from "@/components/dialogue/DialogueRachelFrame";
import DialogueChatLive from "@/components/dialogue/live/DialogueChatLive";
import DeliveryDateTrial from "@/components/dialogue/live/DeliveryDateTrial";
import { dialogueProductFontClassName } from "@/components/dialogue/product/fonts";
import StaticFigure from "@/components/dialogue/StaticFigure";
import { DialogueDemoStill } from "@/components/dialogue/motion/DialogueDemoVideo";
import ShortAskDemo, { PROMPTS } from "@/components/dialogue/short/ShortAskDemo";
import { CHOSEN_STEPS } from "@/components/dialogue/depth/hearthside";
import { PREF_QUESTION } from "@/lib/dialogue/short/routeQuestion";
import { ShortDataViz } from "@/components/dialogue/short/ShortDecisions";
import { ShortFlowProvider, ShortFlowSlot } from "@/components/dialogue/short/ShortFlowSlot";
import ShortHoverSwitch from "@/components/dialogue/short/ShortHoverSwitch";
import { ScrollReveal } from "@/components/ScrollReveal";
import { DIALOGUE_TITLE } from "@/lib/caseStudies/dialogue";
import "@/components/dialogue/s2-options.css";

const CaseStudyTOC = dynamic(() => import("@/components/CaseStudyTOC"));

function Section({
  id,
  decision,
  children,
}: {
  id: string;
  /** A design decision: set apart from the one before it by a hairline and extra space. */
  decision?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className={decision ? "dialogue-cs-section dlg-short-decision" : "dialogue-cs-section"}
      style={{
        scrollMarginTop: 96,
        paddingBottom: 0,
        marginBottom: "var(--dialogue-section-gap)",
      }}
    >
      <ScrollReveal>{children}</ScrollReveal>
    </section>
  );
}

/* Round 1211: the page reads as three parts, Before, the design decisions and the interactive demo. Labels are proposals. */
function PartHeading({ children }: { children: React.ReactNode }) {
  return (
    <div className="dlg-short-part">
      <p className="dlg-short-part__label" data-copy-status="proposal">{children}</p>
    </div>
  );
}

function ClaimH2({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h2 className={["cs-claim-h2", className].filter(Boolean).join(" ")}>{children}</h2>;
}

function StatusLine({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={["cs-status-line", className].filter(Boolean).join(" ")}>{children}</p>;
}

/* Round 1211 C: what is weak in today's answer, one note per fault, in the Before figure's right gutter. Words are proposals. */
const BEFORE_NOTES: FigureNote[] = [
  { anchor: ".dlg-before .dlg-mark", text: "Says “many” but gives no number" },
  { anchor: '.dlg-before [data-note="themes"]', text: "Table answers a different question" },
  { anchor: ".dlg-before .dlg-before__raw", text: "Raw markdown, hard to scan" },
  { anchor: ".dlg-before .dlg-before__quote", text: "Quotes aren’t tied to any claim" },
];

/* Round 1213 part 5: the four chart forms and the question each answers. Rough placeholder boxes, not a finished figure.
   Questions already on the site: the three CHOSEN_STEPS and ask chips, and the preset 4 question. Form names are proposals. */
const FOUR_CHARTS = [
  { form: "Split bar", question: CHOSEN_STEPS[0].question },
  { form: "Own-group rows", question: PROMPTS[1] },
  { form: "Ranked rows", question: CHOSEN_STEPS[1].question },
  { form: "Preference rows", question: PREF_QUESTION },
] as const;
function FourCharts() {
  return (
    <ul className="dlg-four" aria-label="The four chart forms">
      {FOUR_CHARTS.map((c) => (
        <li key={c.form} className="dlg-four__item" data-copy-status="proposal">
          <span className="dlg-four__tag">[placeholder]</span>
          <span className="dlg-four__form">{c.form}</span>
          <span className="dlg-four__q">{c.question}</span>
        </li>
      ))}
    </ul>
  );
}

/* Round 1213 part 6: the iteration strip. Rough static cards, one per strip decision. Every label is a proposal.
   Reason lines carry only Mudit's sourced words, copied from the file and line shown on the card. Nothing else is given as a reason. */
const ITERATIONS = [
  { id: "form", href: "#problem", title: "Answer card form", tried: "Tried: a raw markdown table.", kept: "Kept: a grouped card.",
    reason: ["\u201Clengthy, hard to glance at\u201D"], src: "STORY.md:29" },
  { id: "counts", href: "#counts", title: "Counts shape", tried: "Tried: side-by-side and stacked two-bar charts.", kept: "Kept: one split bar with the counts shown.",
    reason: ["The single bar came out of iterating on standard two-bar charts, and it reads quicker in the 448px panel."], src: "T:266", ask: "[ask Mudit] Were those versions 1 and 2 of 8?" },
  { id: "levels", href: "#levels", title: "Levels of detail", tried: "Tried: every level at once.", kept: "Kept: count first, quotes on tap.",
    reason: ["\u201CI assumed that honing in on the smallest levels of detail might be useful, but this might not be feasible and efficient for teams, rather optional.\u201D"], src: "T:239" },
  { id: "depth", href: "#depth-entry", title: "Depth entry", tried: "Tried: underline a claim to select it.", kept: "Kept: legend rows as the button.",
    reason: ["\u201Cthe underline to select logic still feels so weird\u201D", "Legend rows are the button. It replaces the underline depth entry."], src: "TRIED.md:16, T:340" },
  { id: "charts", href: "#data-viz", title: "Charts by question type", tried: "Tried: a 1 to 5 scale.", kept: "Kept: four chart forms.",
    reason: ["No real 1 to 5 rating exists in the study data, so drawing one would invent data.", "Mudit picked unequal segments. New shoppers are 14 and repeat shoppers are 125."], src: "CHART-RATIONALE.md:352, 356" },
] as const;

/* Ask Mudit: DECISIONS.md items 1 to 12. Topic names only, never an answer or a guessed reason. */
const ASK_MUDIT = [
  "Composer picker and depth menu: why they were dropped",
  "Whole-answer toggles: why they were dropped",
  "Chips under the reply: why they were dropped",
  "Footer picker: why it was dropped",
  "Claim-only underline: why it was dropped",
  "Counts bar history: which versions the two-bar charts were",
  "Thin-data cutoff: why it is 3 people",
  "Model routing and Carbon: how chart selection works",
  "Untagged shoppers: how to handle missing screener tags",
  "Palette 1 and Before ink: what to log and keep",
  "Takeaway close: how the page should end",
  "Minor craft picks: whether to record their reasons",
] as const;

function Iterations() {
  return (
    <>
      <ClaimH2><span data-copy-status="proposal">What changed along the way</span></ClaimH2>
      <ul className="dlg-iter" aria-label="What changed along the way">
        {ITERATIONS.map((c) => (
          <li key={c.id} className="dlg-iter__card" data-iter-card={c.id} data-copy-status="proposal">
            <div className="dlg-iter__img" data-copy-status="proposal">[placeholder]</div>
            <a className="dlg-iter__title" href={c.href} data-copy-status="proposal">{c.title}</a>
            <p className="dlg-iter__line" data-copy-status="proposal">{c.tried}</p>
            <p className="dlg-iter__line" data-copy-status="proposal">{c.kept}</p>
            {c.reason.map((r) => (
              <p key={r} className="dlg-iter__reason" data-copy-status="proposal">{r}</p>
            ))}
            <p className="dlg-iter__src" data-copy-status="proposal">{c.src}</p>
            {"ask" in c ? <p className="dlg-iter__ask" data-ask-card data-copy-status="proposal">{c.ask}</p> : null}
          </li>
        ))}
      </ul>
      <p className="dlg-iter__note" data-copy-status="proposal">Chart colors are an equal-weight categorical set, like PostHog, so no segment carries color weight bias. Cherry is optional and never the default focal. <span className="dlg-iter__src">T:295</span></p>
      <ul className="dlg-iter__ask-list" aria-label="Questions for Mudit">
        {ASK_MUDIT.map((t) => (
          <li key={t} data-ask-mudit data-copy-status="proposal">[ask Mudit] {t}</li>
        ))}
      </ul>
    </>
  );
}

function Caption({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={["dialogue-caption cs-caption", className].filter(Boolean).join(" ")}>
      <span className="dialogue-caption__sentence">{children}</span>
    </p>
  );
}

/** /dialogue/short: the /dialogue case study in six short beats, one figure each. Unlinked and noindex. */
export default function DialogueShortContent() {
  return (
    <ShortFlowProvider>
      <div className="dialogue-case-study dlg-short" data-pal="1" data-s4="short" data-qhover="a" data-loop="a" data-acc="c" style={{ fontFamily: "var(--font-sans)" }}>
        <div className="cs-layout">
          <aside className="cs-aside">
            <CaseStudyTOC items={[]} backHref="/" />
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
                  {/* aria labels cannot carry data-copy-status: the three walkthrough labels below are proposals (r1213 part 2), they describe the lane-row accordion. */}
                  <ShortFlowSlot id="hero" depth="lanes" label="The question is typed and sent, the count arrives, and tapping the 225 row opens that group's quotes right under it, with Ana's first" />
                </figure>
              </div>
              <Caption>Illustrative data.</Caption>
            </CaseStudyOpen>

            <article style={{ minWidth: 0 }}>
              <PartHeading>Before</PartHeading>
              <Section id="problem">
                <ClaimH2>Teams needed answers fast, and the detail got lost</ClaimH2>
                <CaseStudyBody>
                  A fast answer and a deep one pull apart. The paragraph reads in seconds and hides the people behind each claim, and finding them means leaving it.
                </CaseStudyBody>
                <StatusLine><span data-copy-status="proposal">Dialogue today</span></StatusLine>
                <figure className="cs-figure dialogue-live-block">
                  <DialogueRachelFrame tone="problem" className="dlg-short-before">
                    <StaticFigure figure="problem-before">
                      <DialogueDemoStill src="/dialogue/motion/variant-before-full.jpg" live={{ demo: "before", still: "final" }} label="Dialogue today: a long text answer with an emoji heading, &ldquo;Many found&rdquo; underlined as an unstated count, a table written out as raw pipe text, and quotes" />
                    </StaticFigure>
                    <FigureNotes panel=".dlg-live-still__panel" notes={BEFORE_NOTES} />
                  </DialogueRachelFrame>
                </figure>
                <Caption className="dlg-short-cap--wide">The chat before: themes in prose, with no count and no way back to a person. Recreated with invented data.</Caption>
                {/* Phones show no notes, so their caption carries two of them (TASTE P16 round 3). CSS picks one: no swap on load. */}
                <Caption className="dlg-short-cap--phone"><span data-copy-status="proposal">The chat today says &ldquo;many&rdquo; with no number, and its quotes aren&rsquo;t tied to any claim. Recreated with invented data.</span></Caption>
              </Section>

              <PartHeading>Design decisions</PartHeading>
              <Section id="iterations">
                <Iterations />
              </Section>
              <Section id="counts" decision>
                <ClaimH2>Every claim leads with how&nbsp;many, and both sides open</ClaimH2>
                <StatusLine>Shipped</StatusLine>
                <CaseStudyBody>
                  The answer format took 8 versions to settle. The count is the level everyone reads, so it leads.
                </CaseStudyBody>
                <figure className="cs-figure dialogue-live-block">
                  <ShortFlowSlot id="side" depth="lanes" label="Tapping the 75 unsure row opens Mei and Owen under it and closes the 225 group, and tapping the 225 row opens its quotes again" />
                </figure>
                <Caption>Tapping 75 swaps in two of the unsure shoppers. Illustrative data.</Caption>
              </Section>

              <Section id="levels" decision>
                <ClaimH2>Every level at once was too&nbsp;slow, so depth became optional</ClaimH2>
                <StatusLine>Concept</StatusLine>
                <figure className="cs-figure dialogue-live-block">
                  <ShortFlowSlot id="every" label="Tapping the 75 opens its people. Tapping Mei opens her clip, and the player pushes the count out of view." />
                </figure>
                <Caption>My first try opened each level below the last. By the time Mei&rsquo;s clip plays, the count it explains has scrolled out of view. Illustrative data.</Caption>
                {/* Dec 11 (Mudit): the delivery-date trial from /dialogue, same frame and same initial state (the count's people open). */}
                {/* r1213 part 2: the underline is a dropped iteration. Sources: Mudit, Dec 10, 6:54 PM ("the underline to select logic still feels so weird", depth-paper-1210/TRIED.md line 16) and TASTE T:340 (lane rows approved; "Replaces the underline depth entry."). Both lines are proposals. */}
                <StatusLine className="dlg-short-dropped"><span data-copy-status="proposal">Dropped</span></StatusLine>
                <figure className="cs-figure dialogue-live-block dlg-short-trial">
                  <DialogueRachelFrame tone="solution">
                    <div data-annotate="dialogue-trial/root"><DeliveryDateTrial initial={{ count: true, clip: false, asks: false }} /></div>
                  </DialogueRachelFrame>
                </figure>
                <Caption><span data-copy-status="proposal">Dropped: tapping an underlined claim. Mudit said the underline to select logic still felt weird, so a legend row became the button. Illustrative data.</span></Caption>
              </Section>

              <Section id="clips" decision>
                <ClaimH2>Playing the clip in place kept the answer in view</ClaimH2>
                <StatusLine>Concept</StatusLine>
                <CaseStudyBody>
                  Depth had to be something the reader opens.
                </CaseStudyBody>
                <figure className="cs-figure dialogue-live-block">
                  <ShortFlowSlot id="clip" depth="lanes" label="Tapping the 225 row opens its quotes. Tapping Ana plays her clip and transcript in place under her quote, and tapping her again folds it." />
                </figure>
                <Caption>A quote opens its clip right where the answer is. Illustrative data.</Caption>
              </Section>

              <Section id="depth-entry" decision>
                <ClaimH2><span data-copy-status="proposal">A count opens the people behind it from its own row</span></ClaimH2>
                <StatusLine><span data-copy-status="proposal">Concept</span></StatusLine>
                <CaseStudyBody>
                  <span data-copy-status="proposal">Each legend row is one button with its count. Tapping it opens that side&rsquo;s quotes right under it, and tapping it again closes them.</span>
                </CaseStudyBody>
                <figure className="cs-figure dialogue-live-block">
                  <DialogueRachelFrame tone="solution" className="dlg-short-lanes">
                    <div className={`dialogue-product-root dp-chat-panel-typography dlg-short-lanes__panel ${dialogueProductFontClassName}`}>
                      <DialogueChatLive startAnswered quick height={0} depth="lanes" />
                    </div>
                  </DialogueRachelFrame>
                </figure>
                <Caption><span data-copy-status="proposal">Illustrative data.</span></Caption>
              </Section>

              <Section id="data-viz" decision>
                <ClaimH2>Charts count people out of their own group</ClaimH2>
                <StatusLine>Concept</StatusLine>
                <CaseStudyBody>
                  Each kind of question has its own template. Answers from fewer than 3 people get a flag instead.
                </CaseStudyBody>
                <figure className="cs-figure dialogue-live-block">
                  <ShortDataViz />
                </figure>
                <FourCharts />
                <Caption>Illustrative data.</Caption>
              </Section>

              <PartHeading>Interactive demo</PartHeading>
              <Section id="ask">
                <ClaimH2><span data-copy-status="proposal">Ask the sample study a question</span></ClaimH2>
                <StatusLine>Concept</StatusLine>
                <CaseStudyBody>
                  <span data-copy-status="proposal">Every chart here follows the decisions above, and every number comes from the same illustrative study.</span>
                </CaseStudyBody>
                <ShortAskDemo />
              </Section>

              <section
                id="takeaway"
                className="cs-takeaway"
                style={{
                  scrollMarginTop: 96,
                }}
              >
                <ScrollReveal>
                  <h2 className="cs-claim-h2 cs-takeaway__claim">Fast and deep can share one answer when depth waits for a tap</h2>
                  <CaseStudyBody>
                    Everything here beyond the count is a concept I built in code, and none of it has been tested with a research team.
                  </CaseStudyBody>
                </ScrollReveal>
              </section>
            </article>
          </div>
        </div>
        <Suspense fallback={null}>
          <ShortHoverSwitch />
        </Suspense>
      </div>
    </ShortFlowProvider>
  );
}
