import type { CSSProperties, ReactNode } from "react";
import { ScrollReveal } from "@/components/ScrollReveal";
import ProgressiveChunk from "@/components/ProgressiveChunk";
import CaseStudyBody from "@/components/CaseStudyBody";
import { Frame, type Shot } from "@/components/joola/v35/Frame";
import { ProblemFlow, StallPoints } from "@/components/joola/v57/ProblemFlow";
import UploadDecisions from "@/components/joola/v55/UploadDecisions";
import AutofillFigure from "@/components/joola/v60/AutofillFigure";
import RepPanelFigure from "@/components/joola/v62/RepPanelFigure";
import DialKitDemo from "@/components/joola/v78/DialKitDemo";
import "@/components/joola/v70/success.css";

/**
 * JOOLA case study, v36: one frame system. Every capture is a real prototype screen
 * (Dick's account, mock data) on the same inset frame; crops point, and one small tag
 * per frame names the spot (V36-ANNOTATION-STUDY.md). Copy and decisions live in v35/V35-DESIGN.md.
 */

export const JOOLA_PARTIAL_TOC = [
  { id: "problem", label: "Problem" },
  { id: "research", label: "Research" },
  { id: "solution", label: "Solution" },
  { id: "import", label: "Decision 1: Upload" },
  { id: "autofill", label: "Decision 2: Autofill" },
  { id: "rep", label: "Decision 3: Approval" },
  { id: "learnings", label: "Learnings" },
];

const SHOT = {
  /* t458u #7: the real form's structure (prototype demo-order-form.csv): header block, Summary, five sections, blank quantities. */
  sheet: { src: "/images/joola/v66/order-sheet-3x.webp", w: 1672, h: 1234, scale: 1.5, alt: "A mock of JOOLA's emailed order form for Dick's Sporting Goods, as a spreadsheet: a header block with account name, internal ID, contact Maya Collins, sales rep, PO DSG-31807, requested ship and cancel dates, today's date, terms Net 30, orders@dickssportinggoods.com, billing and shipping addresses and the dock 3 comment, labels clipped by the next column. Below, item number, description, MSRP, paid and free quantity columns in sections for paddles, balls, nets, bags and accessories, many quantities left blank, including 3600 Scorpeus Pro V, and a summary of paid quantity per section totaling 4020 at the right." },
  /* t452u-#8: the whole portal (sidebar, New order behind) with Import order form open as a modal. */
  portal: { src: "/images/joola/v73/portal-import-d.webp", w: 2560, h: 1600, scale: 1.5, alt: "The JOOLA wholesale portal with its sidebar navigation (New order selected) and Maya Collins of Dick's Sporting Goods signed in. Import order form is open as a modal over the New order screen: Autofilled from import lists ship to, PO DSG-31807, ship and cancel dates, orders@dickssportinggoods.com and the dock 3 comment, a banner reads Scorpeus Pro V is 3,600. You usually order 36 with Use 36 and Keep 3,600, then the rows from the sheet and the order total." },
  afFinalD: { src: "/images/joola/v65/af-final-d-3x.webp", w: 1628, h: 696, scale: 1.5, alt: "Final Review screen fields autofilled from the imported sheet. Ship to stays the truncated Distribution center default, Customer PO DSG-31807, Requested ship date Nov 24, 2026, and Cancel date Dec 12, 2026 are tagged Autofilled from import. Send confirmation to marks orders@dickssportinggoods.com as Autofilled from import alongside Default account emails and a Save to account checkbox." },
  /* t521u f3: Sports Basement replaced by Big 5 Sporting Goods (neutral initials mark, no logo), recaptured from the prototype. */
  panel: { src: "/images/joola/v80/panel-big5-3x.webp", w: 888, h: 1221, scale: 1.5, alt: "Rep decision panel for Big 5 Sporting Goods. Over the limit by $7,800.00, the credit bar, Last 9 invoices on time, needed by Nov 23 for a holiday promo, outside credit policy, 4 lines and 336 units, an internal reason, order type, then Reject and Approve." },
  /* t521: Decision 3 Before = Mudit's deck #44 frame A, rendered from the prototype (rppanel=loose). h set from the capture. */
  panelBefore: { src: "/images/joola/v80/panel-before-big5-3x.webp", w: 888, h: 1350, scale: 1.5, alt: "Earlier rep decision panel for Big 5 Sporting Goods. The credit bar, payments, needed-by date and policy sit together in a grey box, a help line explains what Approve and Reject do, then 4 lines and 336 units, the reason, order type, and Reject and Approve." },
  /* t505 (note 7): six states and components captured live from the prototype (pub-v64/t520/run-s1/board_capture.mjs). */
  learnStates: { src: "/images/joola/v80/learn-board-2x.webp", w: 1628, h: 1534, scale: 1, alt: "States and components from the prototype: a Quick order row with its quantity stepper, a Short on stock back-order prompt with back-order disabled, payment on Review with an expired card, the rep checklist for an emailed order form, credit meters within and over the limit, and the eight order status pills." },
} satisfies Record<string, Shot>;

function Section({ id, children, noReveal = false, iter = false }: { id: string; children: ReactNode; noReveal?: boolean; iter?: boolean }) {
  const cls = [iter ? "jv-iter" : "", noReveal ? "" : "cs-below-fold"].filter(Boolean).join(" ") || undefined;
  return (
    <section
      id={id}
      className={cls}
      aria-labelledby={`${id}-heading`}
      style={{ scrollMarginTop: 120, minWidth: 0, paddingBottom: "var(--section-pb)", marginBottom: "var(--section-gap)" }}
    >
      {noReveal ? <>{children}</> : <ScrollReveal>{children}</ScrollReveal>}
    </section>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <p
      style={{
        fontFamily: "var(--font-sans)",
        fontSize: "var(--fs-section-label)",
        fontWeight: 400,
        letterSpacing: "0.02em",
        color: "var(--color-text-tertiary)",
        margin: "0 0 var(--cs-para-gap)",
      }}
    >
      {children}
    </p>
  );
}

function H2({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2
      id={`${id}-heading`}
      style={{
        overflowWrap: "break-word",
        fontFamily: "var(--font-sans-medium)",
        fontSize: "var(--fs-h2)",
        fontWeight: "var(--fw-h2)" as CSSProperties["fontWeight"],
        lineHeight: "var(--lh-h2)",
        letterSpacing: "var(--ls-h2)",
        color: "var(--color-text-primary)",
        margin: "0 0 var(--cs-h2-mb)",
      }}
    >
      {children}
    </h2>
  );
}

/* Sub-labels (Goal, Challenge, Measuring success): same type as the section label (Regular 400), tighter below. */
function SubLabel({ children }: { children: ReactNode }) {
  return (
    <p
      className="jv-beat__label"
      style={{
        fontFamily: "var(--font-sans)",
        fontSize: "var(--fs-section-label)",
        fontWeight: 400,
        letterSpacing: "0.02em",
        color: "var(--color-text-tertiary)",
        margin: "0 0 6px",
      }}
    >
      {children}
    </p>
  );
}

function Beat({ label, skim, detail, children }: { label?: string; skim: string; detail?: string; children?: ReactNode }) {
  return (
    <div className="jv-beat">
      {label ? <SubLabel>{label}</SubLabel> : null}
      <p className="jv-skim jv-beat__skim">{skim}</p>
      {children}
      {detail ? <p className="jv-detail jv-beat__detail">{detail}</p> : null}
    </div>
  );
}

export default function JoolaPartialBody() {
  return (
    <article className="jo-cs jv" style={{ minWidth: 0 }}>
      <Section id="problem" noReveal>
        <SectionLabel>Problem</SectionLabel>
        <H2 id="problem">{`Wholesale orders arrived by email and were typed into NetSuite, JOOLA's order system, by hand.`}</H2>
        <CaseStudyBody>{`JOOLA sells pickleball and table tennis gear globally. I focused on the wholesale flow, where each emailed order took 2 to 3 days.`}</CaseStudyBody>
        <div className="jv-body-frame jv-problem-flow">
          <ProblemFlow
            label="Old order flow. The buyer fills the order form and emails it to a rep, who retypes every line into NetSuite. It took 2 to 3 days, and stock and payment processing issues needed email."
            loop="Email back‑and‑forth"
            steps={[
              { title: "Buyer", sub: "Fills the order form" },
              { title: "Email", sub: "Goes to a rep" },
              { title: "Rep", sub: "Retypes every line", accent: true },
              { title: "NetSuite", sub: "Order entered" },
            ]}
          />
        </div>
        <div className="jv-beats" style={{ gap: 28 }}>
          <Beat label="Goal" skim="Let buyers keep using the order form, and let JOOLA reps approve or reject when an order needs review." />
          <Beat label="Challenge" skim="Catching and fixing order issues before they reach a rep, without adding steps to a form buyers trust." />
        </div>
        <div className="jv-body-frame">
          <Frame shot={SHOT.sheet} head={{ step: "Before", line: "Emailed order form" }} d={{ crop: [0, 0, 1672, 1234] }} />
        </div>
      </Section>

      <ProgressiveChunk step={1}>
        <Section id="research">
          <SectionLabel>Research</SectionLabel>
          <H2 id="research">{`I spoke to sales to understand their process, and found the hiccups behind the 2 to 3 days.`}</H2>
          <div className="jv-beats" style={{ marginTop: 32 }}>
            <Beat skim="Shopify B2B was unreliable, so buyers emailed their own order form.">
              <StallPoints
                label="Where emailed orders got stuck, from the sales team: payment processing and credit issues, out of stock quantities or missing product updates, and no way for admin to approve backorders, so orders were split in two for a future date, all handled through email back-and-forth."
                channel="Email back‑and‑forth"
                items={[{ title: "Payment processing and credit issues" }, { title: "Out of stock quantities or missing product updates" }, { title: "No way for admin to approve backorders, had to split into two orders for a future date" }]}
              />
            </Beat>
          </div>
        </Section>
      </ProgressiveChunk>

      <ProgressiveChunk step={2}>
        <Section id="solution">
          <SectionLabel>Solution</SectionLabel>
          <H2 id="solution">{`One portal for direct orders, existing order sheets, and order status.`}</H2>
          {/* t458u: each Solution screen carries one factual line in the shared caption (Frame head). */}
          <div className="jf-set jv-body-frame">
            <Frame shot={SHOT.portal} head={{ line: "New orders can use previously used order sheets, and preview flags and errors." }} d={{ crop: [0, 0, 2540, 1600] }} />
            <Frame shot={SHOT.afFinalD} d={{ crop: [0, 0, 1628, 696] }} />
            <Frame shot={SHOT.panel} d={{ crop: [0, 0, 888, 1220], specimen: true }} />
          </div>
        </Section>
      </ProgressiveChunk>

      <ProgressiveChunk step={3}>
        <Section id="import" iter>
          <SectionLabel>Decision 1: Upload</SectionLabel>
          <H2 id="import">{`Catch order form issues at upload before a rep retypes the sheet.`}</H2>
          <UploadDecisions />
        </Section>
      </ProgressiveChunk>

      <ProgressiveChunk step={4}>
        <Section id="autofill" iter>
          <SectionLabel>Decision 2: Autofill</SectionLabel>
          <H2 id="autofill">{`Make clear which details came from the sheet and which are defaults.`}</H2>
          <div className="jv-body-frame">
            <AutofillFigure />
          </div>
        </Section>
      </ProgressiveChunk>

      <ProgressiveChunk step={5}>
        <Section id="rep" iter>
          <SectionLabel>Decision 3: Approval</SectionLabel>
          <H2 id="rep">{`Reps step in only when an order needs a decision.`}</H2>
          <div className="jv-body-frame jrp-split">
            <RepPanelFigure shot={SHOT.panelBefore} d={{ crop: [0, 0, 888, 1350] }} zones={[]} kicker="Before" name="Rep decision panel, earlier version" />
            <RepPanelFigure shot={SHOT.panel} d={{ crop: [0, 0, 888, 1220] }} kicker="Final" final />
          </div>
        </Section>
      </ProgressiveChunk>

      <ProgressiveChunk step={6}>
        <Section id="learnings">
          <SectionLabel>Learnings</SectionLabel>
          <H2 id="learnings">{`Prototyping in code let me consider and feel more.`}</H2>
          {/* t466 S4: each learning stacked with the real artifact it is about, no rules. */}
          <div className="jv-learn">
            <div className="jv-learn__item">
              <p className="jv-learn__lead">{`It became easier to recognize challenges.`}</p>
              <p className="jv-learn__body">{`I built my own tests to find errors in my design states to consider engineering constraints, order scenarios, and to challenge my thinking.`}</p>
              <div className="jf-set jv-learn__figs">
                <Frame shot={SHOT.learnStates} head={{ line: "States and components" }} d={{ crop: [0, 0, 1628, 1534] }} />
              </div>
            </div>
            <div className="jv-learn__item">
              <p className="jv-learn__lead">{`Building in code has become a fun part of my non-linear process.`}</p>
              <p className="jv-learn__body">{`Using Cursor and prototyping playgrounds, I could pay close attention to details and iterate on solutions with simple toggles.`}</p>
              <div className="jf-set jv-learn__figs">
                <DialKitDemo />
              </div>
            </div>
            <div className="jv-learn__item">
              <p className="jv-learn__lead">{`I enjoyed considering various users.`}</p>
              <p className="jv-learn__body">{`I was proud that I could design around their existing preferred method, while improving the self-serve model to free up time for the JOOLA team and their customers!`}</p>
            </div>
          </div>
          {/* t468u #7: hierarchy and chunking, his words only. Lead in 500, the three measures as numbered tiles (CSS counters), the wish as the closing note. */}
          <div className="jv-beat jv-success">
            <SubLabel>Measuring success</SubLabel>
            <p className="jv-success__lead">{`A tight timeline led to a well-thought-out prototype, but no testing and performance data.`}</p>
            <p className="jv-success__kicker">{`I wanted to measure:`}</p>
            <ul className="jv-measure">
              <li>{`Order turnaround`}</li>
              <li>{`How often importing was used vs quick order and catalog features`}</li>
              <li>{`Types of errors caught`}</li>
            </ul>
            <p className="jv-success__note">{`I designed based on my own research and would have loved to speak not only to the internal JOOLA sales team, but with customers too to better understand their needs and ask questions that obsess over their workflow.`}</p>
          </div>
        </Section>
      </ProgressiveChunk>
    </article>
  );
}
