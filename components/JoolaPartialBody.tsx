import type { CSSProperties, ReactNode } from "react";
import { ScrollReveal } from "@/components/ScrollReveal";
import CaseStudyBody from "@/components/CaseStudyBody";
import { Frame, type Shot } from "@/components/joola/v35/Frame";
import PortalPath, { type PortalLocation } from "@/components/joola/v63/PortalPath";
import { ProblemFlow, StallPoints } from "@/components/joola/v57/ProblemFlow";
import UploadDecisions from "@/components/joola/v55/UploadDecisions";
import AutofillFigure from "@/components/joola/v60/AutofillFigure";
import RepPanelFigure from "@/components/joola/v62/RepPanelFigure";

/**
 * JOOLA case study, v36: one frame system. Every capture is a real prototype screen
 * (Dick's account, mock data) on the same inset frame; crops point, and one small tag
 * per frame names the spot (V36-ANNOTATION-STUDY.md). Copy and decisions live in v35/V35-DESIGN.md.
 */

export const JOOLA_PARTIAL_TOC = [
  { id: "problem", label: "Problem" },
  { id: "solution", label: "Solution" },
  { id: "research", label: "Research" },
  { id: "import", label: "1. Upload" },
  { id: "autofill", label: "2. Autofill" },
  { id: "rep", label: "3. Approval" },
  { id: "learnings", label: "Learnings" },
];

const SHOT = {
  /* t458u #7: the real form's structure (prototype demo-order-form.csv): header block, Summary, five sections, blank quantities. */
  sheet: { src: "/images/joola/v66/order-sheet-3x.webp", w: 1672, h: 1234, scale: 1.5, alt: "A mock of JOOLA's emailed order form for Dick's Sporting Goods, as a spreadsheet: a header block with account name, internal ID, contact Maya Collins, sales rep, PO DSG-31807, requested ship and cancel dates, today's date, terms Net 30, orders@dickssportinggoods.com, billing and shipping addresses and the dock 3 comment, labels clipped by the next column. Below, item number, description, MSRP, paid and free quantity columns in sections for paddles, balls, nets, bags and accessories, many quantities left blank, including 3600 Scorpeus Pro V, and a summary of paid quantity per section totaling 4020 at the right." },
  /* t452u-#8: the whole portal (sidebar, New order behind) with Import order form open as a modal. */
  portal: { src: "/images/joola/v65/portal-import-d.webp", w: 2560, h: 1600, scale: 1.5, alt: "The JOOLA wholesale portal with its sidebar navigation (New order selected) and Maya Collins of Dick's Sporting Goods signed in. Import order form is open as a modal over the New order screen: Autofilled from import lists ship to, PO DSG-31807, ship and cancel dates, orders@dickssportinggoods.com and the dock 3 comment, a banner reads Scorpeus Pro V is 3,600. You usually order 36 with Use 36 and Keep 3,600, then the rows from the sheet and the order total." },
  afFinalD: { src: "/images/joola/v65/af-final-d-3x.webp", w: 1628, h: 696, scale: 1.5, alt: "Final Review screen fields autofilled from the imported sheet. Ship to stays the truncated Distribution center default, Customer PO DSG-31807, Requested ship date Nov 24, 2026, and Cancel date Dec 12, 2026 are tagged Autofilled from import. Send confirmation to marks orders@dickssportinggoods.com as Autofilled from import alongside Default account emails and a Save to account checkbox." },
  panel: { src: "/images/joola/v65/panel-3x.webp", w: 888, h: 1221, scale: 1.5, alt: "Rep decision panel for Sports Basement. Over the limit by $7,800.00, the credit bar, Last 9 invoices on time, needed by Nov 23 for a holiday promo, outside credit policy, 4 lines and 336 units, an internal reason, order type, then Reject and Approve." },
  /* t466: real artifacts for Learnings (Paper States page, prototype DialKit panel over New order, Paper Component library). */
  learnStates: { src: "/images/joola/v69/learn-states-2x.webp", w: 2880, h: 2288, scale: 1, alt: "The States page of the Paper working file: Loading keeps skeleton rows 48 tall, Syncing shows Saving this order, empty states, an Error reading The server did not respond with Try again, Disabled waiting with qty 0 and Add to cart, and Progress buttons reading Approving order and Placing order." },
  learnDial: { src: "/images/joola/v69/learn-dialkit-3x.webp", w: 2560, h: 1600, scale: 1.5, alt: "The JOOLA wholesale prototype's New order screen for Maya Collins of Dick's Sporting Goods with the DialKit Prototype panel open on the right: an iteration viewer set to Final, Go there, Undo and Redo, View set to Buyer, Screen set to New order, State set to Default, a Walk step with Back, Replay and Next, and a motion speed control." },
  learnLibrary: { src: "/images/joola/v69/learn-library-2x.webp", w: 1640, h: 1072, scale: 1, alt: "The Component library page of the Paper working file: real controls at the prototype sizes, and the primary Place order button shown as Default, Hover, Focus, Pressed 0.97, Disabled and Loading." },
} satisfies Record<string, Shot>;

/* Portal location per screen: buyer sidebar item, then screen title (proto13-qty BuyerShell.tsx, AdminShell.tsx, screens/). */
const AT = {
  import: { icon: "list-plus", path: ["New order", "Import order form"] },
  /* No sidebar item: Review is reached from Cart ("Continue to review", CartPage.tsx). */
  review: { icon: "cart", path: ["Cart", "Review and place order"] },
  /* The rep sidebar (AdminShell.tsx). */
  approval: { icon: "approvals", path: ["Rep", "Approval queue"] },
} as const satisfies Record<string, PortalLocation>;


function Section({ id, children, noReveal = false, iter = false }: { id: string; children: ReactNode; noReveal?: boolean; iter?: boolean }) {
  return (
    <section
      id={id}
      className={iter ? "jv-iter" : undefined}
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
            loop="Stock and payment processing issues need email"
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
          <Frame shot={SHOT.sheet} head={{ step: "Before", line: "The emailed order form" }} d={{ crop: [0, 0, 1672, 1234] }} />
        </div>
      </Section>

      <Section id="solution">
        <SectionLabel>Solution</SectionLabel>
        <H2 id="solution">{`One portal for direct orders, existing order sheets, and order status.`}</H2>
        {/* t458u: each Solution screen carries one factual line in the shared caption (Frame head). */}
        <div className="jf-set jv-body-frame">
          <Frame shot={SHOT.portal} eager head={{ line: "New orders can use previously used order sheets, and preview flags and errors." }} d={{ crop: [0, 0, 2540, 1600] }} />
          <Frame shot={SHOT.afFinalD} head={{ line: "Imported details tagged, defaults marked." }} d={{ crop: [0, 0, 1628, 696] }} />
          <Frame shot={SHOT.panel} head={{ line: "Reps approve or reject flagged orders." }} d={{ crop: [0, 0, 888, 1220] }} />
        </div>
      </Section>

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

      <Section id="import" iter>
        <SectionLabel>Decision 1: Upload</SectionLabel>
        <H2 id="import">{`Catch order form issues at upload before a rep retypes the sheet.`}</H2>
        <PortalPath at={AT.import} />
        <UploadDecisions />
      </Section>

      <Section id="autofill" iter>
        <SectionLabel>Decision 2: Autofill</SectionLabel>
        <H2 id="autofill">{`Make clear which details came from the sheet and which are defaults.`}</H2>
        <PortalPath at={AT.review} />
        <div className="jv-body-frame">
          <AutofillFigure />
        </div>
      </Section>

      <Section id="rep" iter>
        <SectionLabel>Decision 3: Approval</SectionLabel>
        <H2 id="rep">{`Reps step in only when an order needs a decision.`}</H2>
        <PortalPath at={AT.approval} />
        <div className="jv-body-frame">
          <RepPanelFigure shot={SHOT.panel} d={{ crop: [0, 0, 888, 1220] }} />
        </div>
      </Section>

      <Section id="learnings">
        <SectionLabel>Learnings</SectionLabel>
        <H2 id="learnings">{`Prototyping in code let me consider and feel more.`}</H2>
        {/* t466 S4: each learning stacked with the real artifact it is about, no rules. */}
        <div className="jv-learn">
          <div className="jv-learn__item">
            <p className="jv-learn__lead">{`It became easier to recognize challenges.`}</p>
            <p className="jv-learn__body">{`I built my own tests to find errors in my design states to consider engineering constraints, order scenarios, and to challenge my thinking.`}</p>
            <div className="jf-set jv-learn__figs">
              <Frame shot={SHOT.learnStates} head={{ line: "Design states in Paper" }} d={{ crop: [0, 0, 2880, 2288] }} />
            </div>
          </div>
          <div className="jv-learn__item">
            <p className="jv-learn__lead">{`Building in code is part of my always non-linear process.`}</p>
            <p className="jv-learn__body">{`Using Cursor and prototyping playgrounds, I could pay close attention to details and iterate on solutions with simple toggles.`}</p>
            <div className="jf-set jv-learn__figs">
              <Frame shot={SHOT.learnDial} head={{ line: "Prototyping panel with DialKit" }} d={{ crop: [0, 0, 2560, 1600] }} />
              <Frame shot={SHOT.learnLibrary} head={{ line: "Component library in Paper" }} d={{ crop: [0, 0, 1640, 1072] }} />
            </div>
          </div>
          <div className="jv-learn__item">
            <p className="jv-learn__lead">{`I enjoyed considering various users.`}</p>
            <p className="jv-learn__body">{`I was proud that I could design around their existing preferred method, while improving the self-serve model to free up time for the JOOLA team and their customers!`}</p>
          </div>
        </div>
        <div className="jv-beat" style={{ marginTop: 64 }}>
          <SubLabel>Measuring success</SubLabel>
          <CaseStudyBody>{`A tight timeline led to a well-thought-out prototype, but no testing and performance data.`}</CaseStudyBody>
          <CaseStudyBody style={{ marginBottom: 0 }}>{`I wanted to measure:`}</CaseStudyBody>
          <ul className="jv-measure">
            <li>{`Order turnaround`}</li>
            <li>{`How often importing was used vs quick order and catalog features`}</li>
            <li>{`Types of errors caught`}</li>
          </ul>
          <CaseStudyBody style={{ marginBottom: 0, marginTop: 24 }}>{`I designed based on my own research and would have loved to speak not only to the internal JOOLA sales team, but with customers too to better understand their needs and ask questions that obsess over their workflow.`}</CaseStudyBody>
        </div>
      </Section>
    </article>
  );
}
