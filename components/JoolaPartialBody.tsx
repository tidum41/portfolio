import type { CSSProperties, ReactNode } from "react";
import { ScrollReveal } from "@/components/ScrollReveal";
import CaseStudyBody from "@/components/CaseStudyBody";
import type { Still } from "@/components/joola/v30/Plate";
import { Frame, type Shot } from "@/components/joola/v35/Frame";
import { Compare } from "@/components/joola/v32/Diagrams";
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
  { id: "outcome", label: "Outcome" },
  { id: "learnings", label: "Learnings" },
];

const IMG = "/images/joola/v30";

export const HERO_STILL: Still = {
  src: `${IMG}/hero.webp`,
  w: 1674,
  h: 1312,
  alt: "New order page in the JOOLA wholesale portal, Quick order tab. A search field for name or SKU sits next to an Import order form button. Below it, Maya's six-line draft lists paddles, balls, a bag and grips with their account prices, and the total reads $7,916.04 for 6 lines and 132 units.",
};

const SHOT = {
  sheet: { src: "/images/joola/v55/order-sheet.webp", w: 1508, h: 702, alt: "A mock of the emailed order form for Dick's Sporting Goods: account name, contact Maya Collins, PO DSG-31807, ship and cancel dates, orders@dickssportinggoods.com, West distribution center and the dock 3 comment, then item numbers, descriptions and quantities, including 3600 Scorpeus Pro V paddles." },
  impFinal: { src: "/images/joola/v62/imp-final-b.webp", w: 1520, h: 1436, alt: "Final import review for Dick's Sporting Goods. Autofilled from import lists ship to West distribution center, PO DSG-31807 and ship dates Nov 24 and Dec 12, 2026. A banner reads Scorpeus Pro V is 3,600. You usually order 36, with Use 36 and Keep 3,600, above the rows from the sheet and a quiet red skipped-code note under the total." },
  repOrders: { src: "/images/joola/v35/rep-orders.webp", w: 1428, h: 1043, alt: "Rep Orders list. Sports Basement's SO-57266 reads Pending approval, over the credit limit. Orders from Dick's Sporting Goods, Big 5 and Baseline Pickleball Co. read Confirmed with a ship date, and Baseline's SO-57321 is marked Order form." },
  panel: { src: "/images/joola/v55/panel-decision.webp", w: 888, h: 1221, alt: "Rep decision panel for Sports Basement. Over the limit by $7,800.00, the credit bar, Last 9 invoices on time, needed by Nov 23 for a holiday promo, outside credit policy, 4 lines and 336 units, an internal reason, order type, then Reject and Approve." },
} satisfies Record<string, Shot>;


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

function Beat({ label, skim, detail, children }: { label?: string; skim: string; detail?: string; children?: ReactNode }) {
  return (
    <div className="jv-beat">
      {label ? (
        <p
          className="jv-beat__label"
          style={{
            fontFamily: "var(--font-sans-medium)",
            fontSize: "13px",
            lineHeight: "18px",
            fontWeight: 500,
            letterSpacing: "0.01em",
            color: "var(--color-text-tertiary)",
            margin: "0 0 6px",
          }}
        >
          {label}
        </p>
      ) : null}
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
        <CaseStudyBody>{`JOOLA sells pickleball and table tennis gear wholesale to distributors and retailers. Each emailed order took 2 to 3 days, even a small one.`}</CaseStudyBody>
        <div className="jv-body-frame jv-problem-flow">
          <ProblemFlow
            label="Old order flow. The buyer fills the order form and emails it to a rep, who retypes every line into NetSuite. It took 2 to 3 days, and stock and card questions went back over email."
            loop="Stock and card questions go back over email"
            steps={[
              { title: "Buyer", sub: "Fills the order form" },
              { title: "Email", sub: "Sends it to a rep" },
              { title: "Rep", sub: "Retypes every line", accent: true },
              { title: "NetSuite", sub: "Order entered" },
            ]}
          />
        </div>
        <div className="jv-body-frame">
          <Frame shot={SHOT.sheet} head={{ step: "Before", verdict: "The emailed order form" }} d={{ crop: [0, 0, 1316, 702] }} m={{ crop: [0, 0, 980, 452] }} />
        </div>
        <div className="jv-beats" style={{ gap: 28 }}>
          <Beat label="Goal" skim="Let buyers keep using the order form, and bring reps in only when an order needs review." />
          <Beat label="Hard part" skim="Catching and fixing order issues before they reach a rep, without adding steps to a form buyers trust." />
        </div>
      </Section>

      <Section id="solution">
        <SectionLabel>Solution</SectionLabel>
        <H2 id="solution">{`One portal for direct orders, existing order sheets, and order status.`}</H2>
        <div className="jv-beats" style={{ marginTop: 12 }}>
          <Beat skim="Buyers review their sheet in the portal before lines are added.">
            <div className="jf-set">
              <Frame shot={SHOT.impFinal} d={{ crop: [32, 30, 1456, 1010] }} m={{ crop: [40, 166, 1130, 316] }} />
              <Frame shot={SHOT.impFinal} only="m" d={{ crop: [40, 490, 1030, 143] }} />
            </div>
          </Beat>
        </div>
      </Section>

      <Section id="research">
        <SectionLabel>Research</SectionLabel>
        <H2 id="research">{`Buyers trusted the order form they already emailed, so I designed the portal around it.`}</H2>
        <CaseStudyBody>{`The existing Shopify B2B store was unreliable, so buyers emailed their spreadsheet instead.`}</CaseStudyBody>
        <div className="jv-beats" style={{ gap: 36, marginTop: 32 }}>
          <Beat skim="I learned from the sales team directly where hiccups occurred.">
            <StallPoints
              label="Where emailed orders got stuck, from the sales team: payment processing issues, out of stock, no backorder, and email back-and-forth."
              items={[{ title: "Payment processing issues" }, { title: "Out of stock" }, { title: "No backorder" }, { title: "Email back‑and‑forth" }]}
            />
          </Beat>
          <Beat skim="Later I went through the public docs of B2B portals like NetSuite and BigCommerce." />
        </div>
      </Section>

      <Section id="import" iter>
        <SectionLabel>Decision 1: Upload</SectionLabel>
        <H2 id="import">{`Buyers already send the form. I wanted the problems in it to be visible at upload, before a rep retypes the sheet.`}</H2>
        <UploadDecisions />
      </Section>

      <Section id="autofill" iter>
        <SectionLabel>Decision 2: Autofill</SectionLabel>
        <H2 id="autofill">{`Autofilling from an imported order form should separate new sheet info from account details.`}</H2>
        <CaseStudyBody>{`Imported details can differ from what is already saved on the account.`}</CaseStudyBody>
        <div className="jv-body-frame">
          <AutofillFigure />
        </div>
      </Section>

      <Section id="rep" iter>
        <SectionLabel>Decision 3: Approval</SectionLabel>
        <H2 id="rep">{`Reps step in only when an order needs a decision.`}</H2>
        <CaseStudyBody>{`I designed these rep screens during the internship for payment and credit approvals.`}</CaseStudyBody>
        <div className="jv-beats">
          <Beat skim="Orders over the credit limit go to a rep, since blocking them would lose the sale.">
            <Compare
              label="Three ways to handle an order over the credit limit. Stopping the order loses the sale. Paying the gap by card confuses buyers who pay later. Asking the rep keeps the sale. Asking the rep was chosen."
              flag="Chosen"
              items={[
                { title: "Stop the order", sub: "Sale lost" },
                { title: "Pay by card", sub: "Buyer confused" },
                { title: "Ask the rep", sub: "Sale kept", accent: true },
              ]}
            />
          </Beat>
          <Beat skim="Pending orders flag in the queue, and the panel puts credit context above the decision.">
            <div className="jf-set">
              <Frame shot={SHOT.repOrders} d={{ crop: [30, 262, 1040, 360] }} m={{ crop: [30, 262, 1040, 360] }} />
              <RepPanelFigure shot={SHOT.panel} d={{ crop: [0, 0, 888, 1220] }} />
            </div>
          </Beat>
        </div>
      </Section>

      <Section id="outcome">
        <SectionLabel>Outcome</SectionLabel>
        <H2 id="outcome">{`Demoed, then put on the roadmap.`}</H2>
        <CaseStudyBody>{`Demoed to JOOLA's head of digital and creative director. Next steps are confidential; backend integration and more design remain.`}</CaseStudyBody>
        <div className="jv-beats" style={{ marginTop: 32 }}>
          <Beat label="How I'd measure success" skim="If built, I'd track order turnaround, sheet-import completion, and errors caught before a rep steps in." />
        </div>
      </Section>

      <Section id="learnings">
        <SectionLabel>Learnings</SectionLabel>
        <H2 id="learnings">{`Prototyping in code made edge cases real in three weeks.`}</H2>
        <div className="jv-beats" style={{ gap: 28, marginTop: 32 }}>
          <Beat skim="Building interactive flows in code exposed messy spreadsheets, empty states, and keyboard gaps early." />
          <Beat skim="Keeping buyers' trusted workflow mattered more than redesigning every screen." />
        </div>
      </Section>
    </article>
  );
}
