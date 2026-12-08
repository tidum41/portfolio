"use client";

import { Check, X } from "@phosphor-icons/react/dist/ssr";
import dynamic from "next/dynamic";
import CaseStudyBody from "@/components/CaseStudyBody";
import CaseStudyOpen from "@/components/CaseStudyOpen";
import CaseStudyPager from "@/components/CaseStudyPager";
import DialogueChartLibrary from "@/components/dialogue/DialogueChartLibrary";
import DialogueRachelFrame from "@/components/dialogue/DialogueRachelFrame";
import DenominatorReveal from "@/components/dialogue/depth/DenominatorReveal/DenominatorReveal";
import { BY_GROUP, BY_GROUP_TITLE } from "@/components/dialogue/depth/hearthside";
import StaticFigure from "@/components/dialogue/StaticFigure";
import DeliveryDateTrial from "@/components/dialogue/live/DeliveryDateTrial";
import { ScrollReveal } from "@/components/ScrollReveal";
import DialogueDemoVideo, { DialogueDemoStill } from "@/components/dialogue/motion/DialogueDemoVideo";
import { DIALOGUE_TITLE } from "@/lib/caseStudies/dialogue";
import { parseChartPalette, type ChartPalette } from "@/components/dialogue/product/chart/chartPalette";
import { WhyFigure } from "@/app/dev/dialogue-charts/why";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { RECORDING_SCALE } from "@/components/dialogue/motion/stages";
import { HERO_HELD_READY, SIDE_HELD_READY, useS2 } from "@/lib/dialogue/s2";
import "@/components/dialogue/product/dialogue-product.css";
import "@/components/dialogue/s2-options.css";
/* Only match .dlg-chart-sheet, .dlg-ro* and .dlg-why*, which the default page never renders. */
import "@/app/dev/dialogue-charts/readability.css";
import "@/app/dev/dialogue-charts/why.css";

const CaseStudyTOC = dynamic(() => import("@/components/CaseStudyTOC"));

export type RasterAnnotator = (assetId: string, children: React.ReactNode) => React.ReactNode;

/** Short TOC labels (Rachel Chen style); the headings carry the full claims. */
export const DIALOGUE_TOC_ITEMS = [
  { id: "problem", label: "Problem" },
  { id: "levels", label: "Levels of detail" },
  { id: "counts", label: "Counts" },
  { id: "data-viz", label: "Data visualization" },
  { id: "measure", label: "Shipped and next" },
  { id: "takeaway", label: "Takeaway" },
];

function Section({
  id,
  children,
}: {
  id: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="dialogue-cs-section"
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

function ClaimH2({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h2 className={["cs-claim-h2", className].filter(Boolean).join(" ")}>{children}</h2>;
}

/* Rebuild2 S7: the kicker is the section's TOC label, so a section has one short name plus its claim. */
function Kicker({ id }: { id: string }) {
  const label = DIALOGUE_TOC_ITEMS.find((t) => t.id === id)?.label;
  return <p className="cs-kicker dialogue-caption__label">{label}</p>;
}

function StatusLine({ children }: { children: React.ReactNode }) {
  return <p className="cs-status-line">{children}</p>;
}

/** Copy Mudit has not signed off yet. Listed in dialogue-claude/rebuild1/COPY-PROPOSALS.md. Renders as plain text;
 *  the status lives in the data attribute only, never as a visible prefix (check:dialogue-system enforces this). */
function Proposal({ children }: { children: React.ReactNode }) {
  return <span data-copy-status="proposal">{children}</span>;
}

/* Sprint 3 (NEEDS MUDIT OK, behind ?s3=rule-a): a numbered rule inside a section, the JOOLA beat step. The claim is a
   draft, so it carries data-copy-status. check:dialogue-system (rule-head) keeps the numbers running 01, 02, ... */
function RuleHead({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <h3 className="cs-rule-head" data-copy-status="proposal">
      <span className="cs-rule-head__num">{n}</span>
      <span>{children}</span>
    </h3>
  );
}

function Caption({ children }: { children: React.ReactNode }) {
  return (
    <p className="dialogue-caption cs-caption">
      <span className="dialogue-caption__sentence">{children}</span>
    </p>
  );
}

/* Levels pair: the reasoning behind each prototype. Check for the kept path, X for the explored one. */
type ReasonRow = { kind: "pro" | "con"; text: string };
const LEVELS_TOGGLES: ReasonRow = { kind: "con", text: "One tab row sets the depth for the whole answer." };
const LEVELS_KEPT: ReasonRow = { kind: "pro", text: "Each underlined claim opens its own detail, right under it." };
const LEVELS_EXPLORED: ReasonRow = { kind: "con", text: "Asks for depth before you know if the count matters." };
const THIN_BAR: ReasonRow = { kind: "con", text: "A full bar for two people reads as a pattern." };
const THIN_FLAG: ReasonRow = { kind: "pro", text: "Says why there is no chart, and offers follow-ups to count." };
const REASON_ICON = { pro: Check, con: X } as const;

/* Sprint 4 (NEEDS MUDIT OK, behind ?s4=ann-a only): static notes on a figure's well, beside the product panel and never over
   it (TASTE P15; P16 round 4, "the before figure is a static annotated still"). Each note names one element inside the panel
   and sits level with it in the right gutter, with a 20px hairline leader from the panel edge (ann-b, the note alone, lost).
   Under a 96px gutter, and on phones (600px and under), no note renders, and the caption already carries the same words (P16 round 3).
   Words are proposals (sprints/S4-BUILD-SPEC.md §7). check:dialogue-system (figure-notes) keeps them gated and 6 words or fewer. */
type FigureNote = { anchor: string; text: string };
const PROBLEM_NOTES: FigureNote[] = [
  { anchor: ".dlg-before .dlg-mark", text: "“Many”, no count" },
  { anchor: ".dlg-before__quote", text: "Quotes tied to no claim" },
];
const NOTE_MIN_GUTTER = 96;
const NOTE_INSET = 28; // panel edge to note: the 20px leader from the panel edge, then an 8px gap (.dlg-fig-note__leader in s2-options.css)
const NOTE_END = 8; // note to the well's right edge

function FigureNotes({ panel, notes }: { panel: string; notes: FigureNote[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [placed, setPlaced] = useState<{ y: number; left: number; width: number; text: string }[]>([]);
  useEffect(() => {
    const root = ref.current;
    const frame = root?.closest(".dialogue-rachel-frame");
    const still = frame?.querySelector(".dlg-live-still");
    if (!root || !frame || !still) return;
    const measure = () => {
      // S4 fix F1: look the panel up on every measure. LiveStill remounts it when the phone layout flips (its key), and the
      // old, detached node measures 0 by 0, which read as a wide gutter and put both notes over the product text at 390.
      const p = frame.querySelector(panel);
      const box = root.getBoundingClientRect();
      const pr = p?.getBoundingClientRect();
      if (!pr || pr.width === 0 || box.width === 0 || box.right - pr.right < NOTE_MIN_GUTTER) return setPlaced([]);
      const left = pr.right - box.left + NOTE_INSET;
      const width = box.width - left - NOTE_END;
      setPlaced(notes.flatMap((n) => {
        const a = frame.querySelector(n.anchor)?.getBoundingClientRect();
        return a && a.height > 0 ? [{ y: a.top + a.height / 2 - box.top, left, width, text: n.text }] : [];
      }));
    };
    // No synchronous measure (react-hooks/set-state-in-effect, the baseline's 6 errors): ResizeObserver fires once on observe.
    // The still's subtree is watched for the remount (childList) and for LiveStill's translate and scale (style), which resize nothing.
    const ro = new ResizeObserver(measure);
    ro.observe(frame);
    ro.observe(still);
    const mo = new MutationObserver(measure);
    mo.observe(still, { attributes: true, attributeFilter: ["style"], childList: true, subtree: true });
    document.fonts?.ready.then(measure);
    return () => { ro.disconnect(); mo.disconnect(); };
  }, [panel, notes]);
  return (
    <div ref={ref} className="dlg-fig-notes" aria-hidden>
      {placed.map((n) => (
        <div key={n.text} className="dlg-fig-note" style={{ top: n.y, left: n.left, width: n.width }}>
          <span className="dlg-fig-note__leader" />
          <p className="dlg-fig-note__text" data-copy-status="proposal">{n.text}</p>
        </div>
      ))}
    </div>
  );
}

/* P15 item 5: the variant letter and the mark share one 16px column. */
function LevelReasoning({ letter, label, reasoning }: { letter: string; label: string; reasoning: ReasonRow }) {
  const Icon = REASON_ICON[reasoning.kind];
  return (
    <div className="dlg-reason">
      <p className="dlg-reason__row dlg-reason__row--label dialogue-caption__label">
        <span className="dlg-reason__key">{letter}</span>
        <span>{label}</span>
      </p>
      <p className="dlg-reason__row">
        <span className="dlg-reason__key dialogue-lib__mark" data-kind={reasoning.kind} aria-hidden><Icon size={16} weight="bold" /></span>
        <span>{reasoning.text}</span>
      </p>
    </div>
  );
}


/* Preview gate (Nov 28 2026): ?charts=1 swaps the templates figure for the dev sheet's why=b figure (four readability
   picks plus the ruled-out band). Read on the client like ?pal, so the server render and first paint are the default
   page. Off in production until Mudit OKs it. With no ?pal the figure draws ramp B, like the rest of the page (rebuild1 iteration 2). A trial palette shows only with an explicit ?pal=1|2|3, because each one changes the cherry hard rule and needs Mudit's OK before it leaves ?pal (decisions.md 2026-11-27). Sprint 2's ?s2pal (lib/dialogue/s2.ts) is the page-wide twin of ?pal: it sets data-pal on the page root, so every static figure takes the trial palette. Takes stay ramp B until S6. */
const subscribeToUrl = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};
const readChartsPreview = () =>
  process.env.NEXT_PUBLIC_VERCEL_ENV !== "production" && new URLSearchParams(window.location.search).get("charts") === "1";
const readPreviewPalette = () => parseChartPalette(new URLSearchParams(window.location.search).get("pal"));
const noPreview = () => false;
const defaultPalette = (): ChartPalette | undefined => undefined;

function ChartsPreviewFigure({ pal }: { pal?: ChartPalette }) {
  return (
    <>
      <figure className="cs-figure dialogue-live-block">
        <WhyFigure pal={pal} why="b" page />
      </figure>
      {/* charts-caption: COPY-PROPOSALS.md (rebuild1). Only New shoppers opens people (RoChart). */}
      <Caption><Proposal>Each template counts people out of the group the question asks about. Tapping New shoppers opens its people. Illustrative data.</Proposal></Caption>
    </>
  );
}

/* The data viz section behind ?charts=1 (critique1 DIRECTION A, Nov 28 2026): templates and band, the 161 line, the
   rows rule, then thin data. Every line of copy here is moved from the default branch unchanged. */
function DataVizPreview() {
  const pal = useSyncExternalStore(subscribeToUrl, readPreviewPalette, defaultPalette);
  return (
    <>
      <CaseStudyBody>
        <Proposal>Each template is adapted from IBM Carbon. The templates count each group out of its own size, since 64% hides that the group is 14 people.</Proposal>
      </CaseStudyBody>
      <ChartsPreviewFigure pal={pal} />
      <p className="dlg-constraint"><Proposal>The 161 shoppers tagged neither new nor repeat sit outside the By group rows.</Proposal></p>
      <CaseStudyBody>
        The chart follows a rule I wrote. Two short groups fit one bar, and three or more groups, or any label over 26 characters, get one row each, scaled to the 300.
      </CaseStudyBody>
      <figure className="cs-figure dialogue-live-block">
        <DialogueRachelFrame tone="system">
          <DialogueChartLibrary answerRows />
        </DialogueRachelFrame>
      </figure>
      <Caption>A long question with long group labels. Both labels would wrap on the bar, so each group gets its own row. Illustrative data.</Caption>
      <CaseStudyBody>
        The last rule is for thin data. Under three people the answer swaps its chart for an early-signal flag, with follow-ups the same interviews can count.
      </CaseStudyBody>
      <figure className="cs-figure dialogue-live-block">
        <div className="dlg-demo-pair">
          <div>
            <LevelReasoning letter="A" label="Explored: a bar for two people" reasoning={THIN_BAR} />
            <DialogueRachelFrame tone="problem">
              <DialogueChartLibrary thinNearMiss />
            </DialogueRachelFrame>
          </div>
          <div>
            <LevelReasoning letter="B" label="Kept: a flag in place of the chart" reasoning={THIN_FLAG} />
            <DialogueRachelFrame tone="system">
              <StaticFigure figure="thin-followups">
                <DialogueDemoVideo src="/dialogue/motion/live-thin.mp4" poster="/dialogue/motion/live-thin.jpg" label="A thin answer flags its early signal and offers follow-up questions; tapping one answers it with a count" />
              </StaticFigure>
            </DialogueRachelFrame>
          </div>
        </div>
      </figure>
      <Caption>Two people get a flag, and no chart. A&rsquo;s bar fills its track for two people, so B puts a flag in its place, and a follow-up answers with a count out of 125. Recorded from my live code recreation. Illustrative data.</Caption>
    </>
  );
}

export function DialogueCaseStudyContent({
  backHref = "/",
}: {
  annotateRaster?: RasterAnnotator;
  backHref?: string;
}) {
  const chartsPreview = useSyncExternalStore(subscribeToUrl, readChartsPreview, noPreview);
  /* Sprints 2 to 7 (2026-12-08): ?s2pal, ?s2, ?s3, ?s4, ?s5, ?s6 and ?s8 options for Mudit's pick (?s7=load-a was removed in the S7 fix pass). No params, no attributes, so the default page is unchanged. */
  const s2 = useS2();
  /* Sprint 3: ?s3=rule-a shows the Data viz rule heads (NEEDS MUDIT OK). Off by default. */
  const rules = !!s2.s3.rule;
  return (
    <div className="dialogue-case-study" data-pal={s2.pal} data-s2={s2.tokens || undefined} data-s3={s2.s3Tokens || undefined} data-s4={s2.s4Tokens || undefined} data-s5={s2.s5Tokens || undefined} data-s6={s2.s6Tokens || undefined} data-s8={s2.s8Tokens || undefined} style={{ fontFamily: "var(--font-sans)" }}>
      <div className="cs-layout">
        <aside className="cs-aside">
          <CaseStudyTOC items={DIALOGUE_TOC_ITEMS} backHref={backHref} />
        </aside>

        <div className="cs-content" style={{ maxWidth: "var(--content-max-w)", minWidth: 0 }}>
          <div className="cs-mobile-back">
            <CaseStudyTOC items={[]} backHref={backHref} mobileBackOnly />
          </div>

          <CaseStudyOpen
            tagline="Dialogue AI, Case Study, Contract 2026"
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
                <DialogueRachelFrame tone="solution">
                  <StaticFigure figure="hero">
                    {/* Sprint 5 (NEEDS MUDIT OK, ?s5=hero-b only): the hero held on counts, poster = first frame = last frame.
                        Falls back to today's take until Part B has recorded it (HERO_HELD_READY). Label is a proposal (S5-BUILD-SPEC §7). */}
                    {s2.s5.hero === "b" && HERO_HELD_READY ? (
                      <DialogueDemoVideo key="hero-held" src="/dialogue/motion/live-hero-held.mp4" poster="/dialogue/motion/live-hero-held.jpg" label="The answer holds on 225 of 300 shoppers with Ana's quote under it. Then the question is asked again, and tapping 225 brings her quote back." />
                    ) : (
                      <DialogueDemoVideo src="/dialogue/motion/live-hero-ask.mp4" poster="/dialogue/motion/live-hero-ask.jpg" label="The question is typed and sent, the count arrives, and tapping 225 names that group in a header, with a chip for each person and Ana's quote under them" />
                    )}
                  </StaticFigure>
                </DialogueRachelFrame>
              </figure>
            </div>
            <Caption><Proposal>The answer: 225 of 300 shoppers.</Proposal> Tapping the 225 names that group in a header, with a chip for each person and Ana&rsquo;s quote under them. Recorded from my live code recreation. Illustrative data.</Caption>
          </CaseStudyOpen>

          <article style={{ minWidth: 0 }}>
            <Section id="problem">
              <Kicker id="problem" />
              <ClaimH2>Teams needed answers fast, and the detail got lost</ClaimH2>
              <p className="dlg-constraint">Priya and Hearthside are an illustrative scenario, and every figure on this page uses invented data.</p>
              <CaseStudyBody>
                Priya, a researcher at Hearthside, needs one claim for tomorrow&rsquo;s share-out. She asks the study chat how shoppers read &lsquo;Arrives by Friday&rsquo; and gets a fluent paragraph.
              </CaseStudyBody>
              <CaseStudyBody>
                A fast answer and a deep one pull apart. The paragraph reads in seconds and hides the people behind each claim, and finding them means leaving it.
              </CaseStudyBody>
              <figure className="cs-figure dialogue-live-block">
                <DialogueRachelFrame tone="problem">
                  <StaticFigure figure="problem-before">
                    <DialogueDemoStill src="/dialogue/motion/variant-before-full.jpg" live={{ demo: "before", still: "final" }} label="Dialogue today: a long text answer with an emoji heading, &ldquo;Many found&rdquo; underlined as an unstated count, a table written out as raw pipe text, and quotes" />
                  </StaticFigure>
                  {s2.s4.ann ? <FigureNotes panel=".dlg-live-still__panel" notes={PROBLEM_NOTES} /> : null}
                </DialogueRachelFrame>
              </figure>
              <Caption><Proposal>How Dialogue&rsquo;s chat answers today, recreated in code. &ldquo;Many found&rdquo; stands in for a count, and the quotes at the end don&rsquo;t say which claim they back. Illustrative data.</Proposal></Caption>
              <p className="dlg-constraint">Two constraints: Dialogue&rsquo;s fixed 448px chat panel, and teams I knew only through Dialogue&rsquo;s customer stories, where Kalshi sets the bar at a share-out by tomorrow morning.</p>
              {/* Sprint 3 fixes: the bridge closes Problem (bridge a). bridge-b lost; its stills stay in shots-sprints/s3-options. */}
              <CaseStudyBody><Proposal>Every decision below keeps the count in view and makes it the way in to the people behind it.</Proposal></CaseStudyBody>
            </Section>

            <Section id="levels">
              <Kicker id="levels" />
              {/* Sprint 3: ?s3=h2-b shows the proposed h2 (OQ 56, 63). TASTE Oct 28 approved "too slow", so it stays the default. One ClaimH2, so one-h2 holds. */}
              <ClaimH2>{s2.s3.h2 === "b" ? <Proposal>Every level at once buried the&nbsp;count, so depth became optional</Proposal> : <>Every level at once was too&nbsp;slow, so depth became optional</>}</ClaimH2>
              <StatusLine>Concept</StatusLine>
              <CaseStudyBody>
                I first assumed every answer should carry every level of detail, from the insight at the top down to the people and their source clips. The deepest detail seemed like the most useful.
              </CaseStudyBody>
              <CaseStudyBody>
                A prototype check on my own build showed the open player pushed the count out of view, and I had to scroll back up for the one number I came for. Depth had to be something the reader opens.
              </CaseStudyBody>
              <figure className="cs-figure dialogue-live-block">
                <p className="dlg-demo-pair__label dialogue-caption__label">First try: every level, every time</p>
                <DialogueRachelFrame tone="problem">
                  <StaticFigure figure="levels-every">
                    <DialogueDemoVideo src="/dialogue/motion/variant-every-full.mp4" poster="/dialogue/motion/variant-every-full.jpg" label="Tapping the 75 opens its people. Tapping Mei opens her clip, and the player pushes the count out of view until the chevron folds it back." />
                  </StaticFigure>
                </DialogueRachelFrame>
              </figure>
              <Caption>My first try opened each level below the last. By the time Mei&rsquo;s clip plays, the count it explains has scrolled out of view. Illustrative data.</Caption>
              <CaseStudyBody>
                Priya&rsquo;s PM wants the sentence and a skeptical director wants the people. I tried two ways first: A, a depth picker by the composer, and B, toggles inside the answer.
              </CaseStudyBody>
              <figure className="cs-figure dialogue-live-block">
                <div className="dlg-demo-pair">
                  <div>
                    <LevelReasoning letter="A" label="Explored: pick a depth before asking" reasoning={LEVELS_EXPLORED} />
                    <DialogueRachelFrame tone="problem">
                      <DialogueDemoVideo src="/dialogue/motion/variant-picker-full.mp4" poster="/dialogue/motion/variant-picker-full.jpg" label="A depth picker by the composer. Picking Chart, typing the question and sending it returns the count with its bar." />
                    </DialogueRachelFrame>
                  </div>
                  <div>
                    <LevelReasoning letter="B" label="Explored: toggles inside the answer" reasoning={LEVELS_TOGGLES} />
                    <DialogueRachelFrame tone="solution">
                      <DialogueDemoVideo src="/dialogue/motion/variant-toggles-full.mp4" poster="/dialogue/motion/variant-toggles-full.jpg" label="The answer opens at the insight. Chart and People each add one level under it, and every quote already carries its play button." />
                    </DialogueRachelFrame>
                  </div>
                </div>
              </figure>
              <Caption><Proposal>A picks a depth on an empty chat, and B&rsquo;s People tab applies to the whole answer. Illustrative data.</Proposal></Caption>
              <CaseStudyBody>
                <Proposal>What I kept puts depth on each claim, so the director can open the count&rsquo;s people while the PM&rsquo;s sentence stays one line.</Proposal>{" "}The clip is the deepest level and the heaviest to load, so it loads only when a quote&rsquo;s play button is tapped and starts at the moment the quote was said.
              </CaseStudyBody>
              <figure className="cs-figure dialogue-live-block">
                <LevelReasoning letter="C" label="Kept: depth opens on the claim itself" reasoning={LEVELS_KEPT} />
                <DialogueRachelFrame tone="solution">
                  {/* Depth r2 (Mudit OK, Nov 23 2026): the single interaction trial. TASTE Nov 24: D is the kept depth, so it carries the Kept row. Reduced motion gets the stepped strip, and phones get the live trial (rebuild2 D4-a). Rebuild1 iteration 2: desktop opens with the count's people showing and the asks line closed, so the kept decision is visible at rest. */}
                  <div data-annotate="dialogue-trial/root"><DeliveryDateTrial initial={{ count: true, clip: false, asks: false }} /></div>
                </DialogueRachelFrame>
              </figure>
              <Caption><Proposal>Each underlined claim opens in place, down to Ana&rsquo;s clip under her quote. Illustrative data.</Proposal></Caption>
            </Section>

            <Section id="counts">
              <Kicker id="counts" />
              <ClaimH2>Every claim leads with how&nbsp;many, and both sides open</ClaimH2>
              <StatusLine>Shipped</StatusLine>
              <CaseStudyBody>
                The answer format took 8 versions to settle. The count is the level everyone reads, so it leads, and I iterated on standard two-bar charts until a single bar read quicker in the 448px panel.
              </CaseStudyBody>
              <figure className="cs-figure dialogue-live-block">
                <div className="dlg-demo-pair">
                  <div>
                    <DialogueRachelFrame tone="problem">
                      <DialogueChartLibrary countsExplored />
                    </DialogueRachelFrame>
                  </div>
                  <div>
                    <p className="dlg-demo-pair__label dialogue-caption__label">Shipped: one bar with two sides</p>
                    <DialogueRachelFrame tone="solution">
                      <StaticFigure figure="counts-open">
                        {/* Sprint 6 (NEEDS MUDIT OK, ?s6=side-b only): the Counts take held on counts, poster = first frame = last frame on the 75 open (Round 14), the
                            pointer beside text between taps. Falls back to today's take until Part B has recorded it (SIDE_HELD_READY). Label is a proposal (S6-BUILD-SPEC §10). */}
                        {s2.s6.side === "b" && SIDE_HELD_READY ? (
                          <DialogueDemoVideo key="side-held" src="/dialogue/motion/live-side-held.mp4" poster="/dialogue/motion/live-side-held.jpg" label="The answer rests on 225 and 75 with two quotes from the unsure 75 open. Tapping 225 swaps in two who read it as this Friday, and tapping 75 swaps the unsure back." copyStatus="proposal" />
                        ) : (
                          <DialogueDemoVideo src="/dialogue/motion/live-side.mp4" poster="/dialogue/motion/live-side.jpg" label="Tapping 75 swaps the 225 shoppers for the 75 unsure, and tapping 225 swaps them back" />
                        )}
                      </StaticFigure>
                    </DialogueRachelFrame>
                  </div>
                </div>
              </figure>
              <Caption>The versions run from two bars side by side, to two stacked, to the one bar that shipped. Tapping 75 swaps in two of the unsure shoppers. Illustrative data.</Caption>
              <figure className="cs-figure dialogue-live-block">
                <DialogueRachelFrame tone="solution">
                  <StaticFigure figure="more-list">
                    <DialogueDemoStill src="/dialogue/motion/live-side.jpg" live={{ demo: "clip", still: "more" }} label="The +223 more pill opened in the panel: the head line Read it as this Friday 225 stays pinned while four named shoppers scroll under it, then a line for the 221 more" maxScale={RECORDING_SCALE} />
                  </StaticFigure>
                </DialogueRachelFrame>
              </figure>
              <Caption><Proposal>Opening the rest of the 225 keeps their head line pinned, so the count stays in view while the names scroll. Illustrative data.</Proposal></Caption>
            </Section>

            <Section id="data-viz">
              <Kicker id="data-viz" />
              <ClaimH2>Charts count people out of their own group</ClaimH2>
              <StatusLine>Concept</StatusLine>
              {chartsPreview ? <DataVizPreview /> : (
                <>
                  <CaseStudyBody>
                    <Proposal>Each template is adapted from IBM Carbon. The templates count each group out of its own size, since 64% hides that the group is 14 people.</Proposal>
                  </CaseStudyBody>
                  {rules ? <RuleHead n="01">Counts show how big each group is</RuleHead> : null}
                  {/* Rebuild1: the h2's proof leads (Grok first move). Depth r3, exploration 2 hover option a, counts at rest and the
                      percent on hover (TASTE Round 18 item 5, Nov 22). Caption is Mudit's existing verdict line. */}
                  {/* Rebuild2 S1-b (CRITIQUE-2): the ruled-out percent card sits above the kept counts in one well, so the caption's
                      64% and 70% are on the page. The percent card is neutral, so the figure keeps one cherry (TASTE Round 9).
                      Round 3 (CRITIQUE-3): .dlg-thin-miss puts the pair on the 448px card at the recordings' scale, like the Counts versions. */}
                  <figure className="cs-figure dialogue-live-block">
                    <DialogueRachelFrame tone="system">
                      <div className="dlg-thin-miss dlg-counts-x">
                        <div className="dlg-match__half">
                          <p className="dlg-match__tag">Ruled out: one percent scale</p>
                          <div className="dlg-dx-denom--neutral"><DenominatorReveal option="relabel" phase="rate" title={BY_GROUP_TITLE} groups={BY_GROUP} /></div>
                        </div>
                        <div className="dlg-match__half">
                          <p className="dlg-match__tag" data-kept="">Kept: each group out of its own size</p>
                          <DenominatorReveal option="hover-counts" title={BY_GROUP_TITLE} groups={BY_GROUP} />
                        </div>
                      </div>
                    </DialogueRachelFrame>
                  </figure>
                  <Caption>Percents make 64% and 70% look alike, so each row counts people out of its own group: 9 of 14 new shoppers, 88 of 125 repeat. Illustrative data.</Caption>
                  <p className="dlg-constraint"><Proposal>The 161 shoppers tagged neither new nor repeat sit outside both rows.</Proposal></p>
                  {rules ? <RuleHead n="02">Each kind of question gets its own template</RuleHead> : null}
                  <figure className="cs-figure dialogue-live-block">
                    <DialogueChartLibrary templates templatesHeader={!rules} />
                  </figure>
                  <Caption><Proposal>Every template states its count and the group it is out of. Illustrative data.</Proposal></Caption>
                  {rules ? <RuleHead n="03">Long labels get a row each</RuleHead> : null}
                  <CaseStudyBody>
                    The chart follows a rule I wrote. Two short groups fit one bar, and three or more groups, or any label over 26 characters, get one row each, scaled to the 300.
                  </CaseStudyBody>
                  <figure className="cs-figure dialogue-live-block">
                    <DialogueRachelFrame tone="system">
                      <DialogueChartLibrary answerRows />
                    </DialogueRachelFrame>
                  </figure>
                  <Caption>A long question with long group labels. Both labels would wrap on the bar, so each group gets its own row. Illustrative data.</Caption>
                  {rules ? (
                    <>
                      <RuleHead n="04">Under 3 people, a flag replaces the chart</RuleHead>
                      <CaseStudyBody>
                        <Proposal>The flag comes with follow-ups the same interviews can count.</Proposal>
                      </CaseStudyBody>
                    </>
                  ) : (
                    <CaseStudyBody>
                      The last rule is for thin data. Under three people the answer swaps its chart for an early-signal flag, with follow-ups the same interviews can count.
                    </CaseStudyBody>
                  )}
                  <figure className="cs-figure dialogue-live-block">
                    <div className="dlg-demo-pair">
                      <div>
                        <LevelReasoning letter="A" label="Explored: a bar for two people" reasoning={THIN_BAR} />
                        <DialogueRachelFrame tone="problem">
                          <DialogueChartLibrary thinNearMiss />
                        </DialogueRachelFrame>
                      </div>
                      <div>
                        <LevelReasoning letter="B" label="Kept: a flag in place of the chart" reasoning={THIN_FLAG} />
                        <DialogueRachelFrame tone="system">
                          <StaticFigure figure="thin-followups">
                            <DialogueDemoVideo src="/dialogue/motion/live-thin.mp4" poster="/dialogue/motion/live-thin.jpg" label="A thin answer flags its early signal and offers follow-up questions; tapping one answers it with a count" />
                          </StaticFigure>
                        </DialogueRachelFrame>
                      </div>
                    </div>
                  </figure>
                  <Caption>{rules ? <Proposal>A follow-up answers with a count out of 125. Recorded from my live code recreation. Illustrative data.</Proposal> : <>Two people get a flag, and no chart. A&rsquo;s bar fills its track for two people, so B puts a flag in its place, and a follow-up answers with a count out of 125. Recorded from my live code recreation. Illustrative data.</>}</Caption>
                </>
              )}
            </Section>

            <Section id="measure">
              <Kicker id="measure" />
              <ClaimH2>Counts shipped, and the rest is a concept I&rsquo;d test</ClaimH2>
              <StatusLine>Proposed test, no results yet</StatusLine>
              <CaseStudyBody>
                Everything here beyond the count is a concept I built in code, and none of it has been tested with a research team.
              </CaseStudyBody>
              <CaseStudyBody>
                I&rsquo;d watch time from question to share-out next to how often a side gets opened. Neither tells me whether a checked answer changed a decision, and that&rsquo;s the gap I&rsquo;d ask teams about.
              </CaseStudyBody>
            </Section>

            <section
              id="takeaway"
              className="cs-takeaway"
              style={{
                scrollMarginTop: 96,
              }}
            >
              <ScrollReveal>
                {/* Rebuild2 S6-a (CRITIQUE-2): the spine line is the section's claim, with its TOC label as the kicker like every
                    section. As a heading it drops its period. The words are Mudit's (OQ 59). */}
                <Kicker id="takeaway" />
                <h2 className="cs-claim-h2 cs-takeaway__claim">Fast and deep can share one answer when depth waits for a tap</h2>
                {/* Sprint 8 (NEEDS MUDIT OK, OQ 105, ?s8 only): the close returns to the answer Priya's question needed, per RULES.md
                    "the page ends by returning to the hero card as the win". a: the held answer as a still. b: one body line. Copy is a proposal. */}
                {s2.s8.close === "a" ? (
                  <>
                    <figure className="cs-figure dialogue-live-block">
                      <DialogueRachelFrame tone="solution">
                        <DialogueDemoStill src="/dialogue/motion/live-hero-held.jpg" label="The answer holds on 225 of 300 shoppers with Ana's quote open under the count." />
                      </DialogueRachelFrame>
                    </figure>
                    <Caption><Proposal>The answer to Priya&rsquo;s question: 225 of 300 shoppers, with Ana&rsquo;s quote open under the count. A frame from my live code recreation. Illustrative data.</Proposal></Caption>
                  </>
                ) : s2.s8.close === "b" ? (
                  <CaseStudyBody><Proposal>Back to Priya&rsquo;s question: the answer opens on 225 of 300 shoppers, and Ana&rsquo;s quote is one tap under the count.</Proposal></CaseStudyBody>
                ) : null}
              </ScrollReveal>
            </section>
          </article>
          <CaseStudyPager href="/dialogue" />
        </div>
      </div>
    </div>
  );
}
