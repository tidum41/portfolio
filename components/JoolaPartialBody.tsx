import type { CSSProperties, ReactNode } from "react";
import { ScrollReveal } from "@/components/ScrollReveal";
import CaseStudyBody from "@/components/CaseStudyBody";
import type { Still } from "@/components/joola/v30/Plate";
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

const IMG = "/images/joola/v30";

export const HERO_STILL: Still = {
  src: `${IMG}/hero.webp`,
  w: 1674,
  h: 1312,
  m: { src: "/images/joola/v64/hero-phone.webp", w: 720, h: 1164 },
  alt: "New order page in the JOOLA wholesale portal, Quick order tab, with a search field for name or SKU and an Import order form button above Maya's draft order of paddles and balls with their account prices.",
};

const SHOT = {
  /* Phone captures (t444): the prototype's own phone layout at 3x, shown near 1:1. */
  sheetM: { src: "/images/joola/v64/order-sheet-m.webp", w: 622, h: 1016, alt: "A mock of the emailed order form for Dick's Sporting Goods: account name, contact Maya Collins, PO DSG-31807, ship and cancel dates, orders@dickssportinggoods.com, shipping address Distribution center, 800 Alder Ave, Pittsburgh PA and the dock 3 comment, then item numbers, descriptions and quantities, including 3600 Scorpeus Pro V paddles." },
  impFinalM: { src: "/images/joola/v64/imp-final-m.webp", w: 620, h: 2116, alt: "Final import review for Dick's Sporting Goods on a phone. Autofilled from import lists ship to Distribution center, 800 Alder Ave, Pittsburgh PA, PO DSG-31807 and ship dates Nov 24 and Dec 12, 2026. A banner reads Scorpeus Pro V is 3,600. You usually order 36, with Use 36 and Keep 3,600." },
  panelM: { src: "/images/joola/v64/panel-m.webp", w: 680, h: 1576, alt: "Rep decision panel for Sports Basement on a phone. Over the limit by $7,800.00, the credit bar, Last 9 invoices on time, needed by Nov 23 for a holiday promo, outside credit policy, 4 lines and 336 units, an internal reason, order type, then Reject and Approve." },
  sheet: { src: "/images/joola/v64/order-sheet.webp", w: 1508, h: 702, alt: "A mock of the emailed order form for Dick's Sporting Goods: account name, contact Maya Collins, PO DSG-31807, ship and cancel dates, orders@dickssportinggoods.com, shipping address Distribution center, 800 Alder Ave, Pittsburgh PA and the dock 3 comment, then item numbers, descriptions and quantities, including 3600 Scorpeus Pro V paddles." },
  impFinal: { src: "/images/joola/v64/imp-final-b.webp", w: 1520, h: 1472, alt: "Final import review for Dick's Sporting Goods. Autofilled from import lists ship to Distribution center, 800 Alder Ave, Pittsburgh PA, PO DSG-31807 and ship dates Nov 24 and Dec 12, 2026. A banner reads Scorpeus Pro V is 3,600. You usually order 36, with Use 36 and Keep 3,600, above the rows from the sheet and a quiet red skipped-code note under the total." },
  afFinalD: { src: "/images/joola/v63/af-final-d.webp", w: 1628, h: 696, alt: "Final Review screen fields autofilled from the imported sheet. Ship to stays the truncated Distribution center default, Customer PO DSG-31807, Requested ship date Nov 24, 2026, and Cancel date Dec 12, 2026 are tagged Autofilled from import. Send confirmation to marks orders@dickssportinggoods.com as Autofilled from import alongside Default account emails and a Save to account checkbox." },
  afFinalM: { src: "/images/joola/v64/af-final-m3.webp", w: 652, h: 1356, alt: "Mobile Review screen fields autofilled from the imported sheet, showing the default Ship to address, Autofilled from import tags on Customer PO and ship dates, Default vs Autofilled from import email chips, and the Save to account checkbox." },
  panel: { src: "/images/joola/v55/panel-decision.webp", w: 888, h: 1221, alt: "Rep decision panel for Sports Basement. Over the limit by $7,800.00, the credit bar, Last 9 invoices on time, needed by Nov 23 for a holiday promo, outside credit policy, 4 lines and 336 units, an internal reason, order type, then Reject and Approve." },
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
      <p className="cs-figcaption" style={{ margin: "24px 0 var(--cs-section-gap)" }}>
        {`Names and numbers in these screens are mocked. Real wholesale numbers can't be disclosed.`}
      </p>

      <Section id="problem" noReveal>
        <SectionLabel>Problem</SectionLabel>
        <H2 id="problem">{`Wholesale orders arrived by email and were typed into NetSuite, JOOLA's order system, by hand.`}</H2>
        <CaseStudyBody>{`JOOLA sells pickleball and table tennis gear wholesale. Each emailed order took 2 to 3 days.`}</CaseStudyBody>
        <div className="jv-body-frame jv-problem-flow">
          <ProblemFlow
            label="Old order flow. The buyer fills the order form and emails it to a rep, who retypes every line into NetSuite. It took 2 to 3 days, and stock and card questions went back over email."
            loop="Stock and card questions go back over email"
            steps={[
              { title: "Buyer", sub: "Fills the order form" },
              { title: "Email", sub: "Goes to a rep" },
              { title: "Rep", sub: "Retypes every line", accent: true },
              { title: "NetSuite", sub: "Order entered" },
            ]}
          />
        </div>
        <div className="jv-beats">
          <Beat label="Challenge" skim="Catching and fixing order issues before they reach a rep, without adding steps to a form buyers trust." />
        </div>
        <div className="jv-body-frame">
          <Frame shot={SHOT.sheet} mShot={SHOT.sheetM} head={{ step: "Before", line: "The emailed order form" }} d={{ crop: [0, 0, 1316, 702] }} m={{ crop: [0, 0, 622, 1016] }} />
        </div>
        <div className="jv-beats" style={{ gap: 28 }}>
          <Beat label="Goal" skim="Let buyers keep using the order form, and let JOOLA reps approve or reject when an order needs review." />
        </div>
      </Section>

      <Section id="solution">
        <SectionLabel>Solution</SectionLabel>
        <H2 id="solution">{`One portal for direct orders, existing order sheets, and order status.`}</H2>
        <div className="jv-beats" style={{ marginTop: 12 }}>
          <Beat skim="Review the sheet, confirm autofilled details, and approve exceptions.">
            <div className="jf-set">
              <Frame shot={SHOT.impFinal} mShot={SHOT.impFinalM} at={AT.import} d={{ crop: [32, 30, 1456, 1046] }} m={{ crop: [0, 194, 620, 608] }} />
              <Frame shot={SHOT.impFinalM} only="m" d={{ crop: [0, 802, 620, 265] }} />
              <Frame shot={SHOT.afFinalD} at={AT.review} mShot={SHOT.afFinalM} d={{ crop: [0, 0, 1628, 696] }} m={{ crop: [0, 0, 652, 1356] }} />
              <Frame shot={SHOT.panel} mShot={SHOT.panelM} at={AT.approval} d={{ crop: [0, 0, 888, 1220] }} m={{ crop: [0, 0, 680, 1576] }} />
            </div>
          </Beat>
        </div>
      </Section>

      <Section id="research">
        <SectionLabel>Research</SectionLabel>
        <H2 id="research">{`Shopify B2B was unreliable, so buyers emailed their own order form.`}</H2>
        <div className="jv-beats" style={{ marginTop: 32 }}>
          <Beat skim="Sales showed where orders stalled:">
            <StallPoints
              label="Where emailed orders got stuck, from the sales team: payment processing issues, out of stock, no backorder, and email back-and-forth."
              items={[{ title: "Payment processing issues" }, { title: "Out of stock" }, { title: "No backorder" }, { title: "Email back‑and‑forth" }]}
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
        <H2 id="autofill">{`Separate imported sheet details from saved account defaults.`}</H2>
        <PortalPath at={AT.review} />
        <div className="jv-body-frame">
          <AutofillFigure />
        </div>
      </Section>

      <Section id="rep" iter>
        <SectionLabel>Decision 3: Approval</SectionLabel>
        <H2 id="rep">{`Reps step in only when an order needs a decision.`}</H2>
        <div className="jv-beats">
          <Beat skim="Put credit context above Reject and Approve so reps decide fast.">
            <RepPanelFigure shot={SHOT.panel} mShot={SHOT.panelM} at={AT.approval} d={{ crop: [0, 0, 888, 1220] }} m={{ crop: [0, 0, 680, 1576] }} />
          </Beat>
        </div>
      </Section>

      <Section id="learnings">
        <SectionLabel>Learnings</SectionLabel>
        <H2 id="learnings">{`Prototyping in code let me consider and feel more.`}</H2>
        <div className="jv-learn">
          <div className="jv-learn__item">
            <p className="jv-learn__lead">{`It became easier to recognize challenges.`}</p>
            <p className="jv-learn__body">{`I built my own tests to find errors in my design states to consider engineering constraints, order scenarios, and to challenge my thinking.`}</p>
          </div>
          <div className="jv-learn__item">
            <p className="jv-learn__lead">{`Building in code is part of my always non-linear process.`}</p>
            <p className="jv-learn__body">{`Utilizing Cursor and prototyping playgrounds, I could pay close attention to details and iterate on solutions with simple toggles.`}</p>
          </div>
          <div className="jv-learn__item">
            <p className="jv-learn__lead">{`I enjoyed considering various users.`}</p>
            <p className="jv-learn__body">{`I was proud that I could design around their existing preferred method, while improving the self-serve model to free up time for the JOOLA team and their customers!`}</p>
          </div>
        </div>
        <div className="jv-beat" style={{ marginTop: 64 }}>
          <SubLabel>Measuring success</SubLabel>
          <CaseStudyBody>{`A tight timeline led to a well-thought-out prototype, but no testing and performance data.`}</CaseStudyBody>
          <Beat skim="I wanted to measure:">
            <StallPoints
              cols={3}
              label="What I wanted to measure: order turnaround, how often importing was used vs quick order and catalog features, and types of errors caught."
              items={[{ title: "Order turnaround" }, { title: "How often importing was used vs quick order and catalog features" }, { title: "Types of errors caught" }]}
            />
          </Beat>
          <CaseStudyBody style={{ marginBottom: 0, marginTop: 24 }}>{`I designed based on my own research and would have loved to speak not only to the internal JOOLA sales team, but with customers too to better understand their needs and ask questions that obsess over their workflow.`}</CaseStudyBody>
        </div>
      </Section>
    </article>
  );
}
