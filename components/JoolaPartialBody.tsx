import type { CSSProperties, ReactNode } from "react";
import { ScrollReveal } from "@/components/ScrollReveal";
import CaseStudyBody from "@/components/CaseStudyBody";
import type { Still } from "@/components/joola/v30/Plate";
import { Frame, IterationSet, type Shot } from "@/components/joola/v35/Frame";
import { Compare } from "@/components/joola/v32/Diagrams";
import { ProblemFlow, StallPoints } from "@/components/joola/v57/ProblemFlow";
import UploadDecisions from "@/components/joola/v55/UploadDecisions";

/**
 * JOOLA case study, v36: one frame system. Every capture is a real prototype screen
 * (Dick's account, mock data) on the same inset frame; crops point, and one small tag
 * per frame names the spot (V36-ANNOTATION-STUDY.md). Copy and decisions live in v35/V35-DESIGN.md.
 */

export const JOOLA_PARTIAL_TOC = [
  { id: "problem", label: "Problem" },
  { id: "solution", label: "Solution" },
  { id: "research", label: "Research" },
  { id: "import", label: "Upload" },
  { id: "autofill", label: "Autofill" },
  { id: "rep", label: "Rep" },
  { id: "outcome", label: "Outcome" },
];

const IMG = "/images/joola/v30";
const V35 = "/images/joola/v35";

export const HERO_STILL: Still = {
  src: `${IMG}/hero.webp`,
  w: 1674,
  h: 1312,
  alt: "New order page in the JOOLA wholesale portal, Quick order tab. A search field for name or SKU sits next to an Import order form button. Below it, Maya's six-line draft lists paddles, balls, a bag and grips with their account prices, and the total reads $7,916.04 for 6 lines and 132 units.",
};

const SHOT = {
  sheet: { src: "/images/joola/v55/order-sheet.webp", w: 1508, h: 702, alt: "A mock of the emailed order form for Dick's Sporting Goods: account name, contact Maya Collins, PO DSG-31807, ship and cancel dates, orders@dickssportinggoods.com, West distribution center and the dock 3 comment, then item numbers, descriptions and quantities, including 3600 Scorpeus Pro V paddles." },
  search: { src: "/images/joola/v57/search-16mm.webp", w: 1316, h: 936, alt: "New order with Perseus typed in search. The results group the Perseus paddle families. Ben Johns Blaze Red, 16mm is highlighted, with its account price $173.97 and SKU 481159." },
  impFinal: { src: "/images/joola/v54/imp-final-b.webp", w: 1520, h: 1436, alt: "Final import review for Dick's Sporting Goods. Autofilled from import lists ship to West distribution center, PO DSG-31807 and ship dates Nov 24 and Dec 12, 2026. A banner reads Scorpeus Pro V is 3,600. You usually order 36, with Use 36 and Keep 3,600, above the rows from the sheet." },
  afV1: { src: `${V35}/af-v1.webp`, w: 1480, h: 450, alt: "First version of Review's confirmation emails for Dick's Sporting Goods. The field carries a From your sheet tag, the three addresses look the same, and a line under them names orders@dickssportinggoods.com as not on the account, with Use sheet and Use account default." },
  afV2: { src: `${V35}/af-v2.webp`, w: 1480, h: 440, alt: "Second version. A dropdown reads From order form: orders@dickssportinggoods.com +2, with a line saying the order form differs from your account default." },
  afFinal: { src: `${V35}/af-final.webp`, w: 1480, h: 396, alt: "Final version. maya.collins@dickssportinggoods.com and purchasing@dickssportinggoods.com are tagged Default, orders@dickssportinggoods.com is tagged Autofilled from import, and a checkbox offers to save it to the account." },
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

function Beat({ skim, detail, children }: { skim: string; detail?: string; children?: ReactNode }) {
  return (
    <div className="jv-beat">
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
        <div className="jv-beats">
          <Beat skim="The goal was to keep the order form and bring in a rep only when an order needs a decision." />
          <Beat skim="The hard part was adding checks to a form buyers trust without making it harder to fill in." />
        </div>
      </Section>

      <Section id="solution">
        <SectionLabel>Solution</SectionLabel>
        <H2 id="solution">{`One portal for direct orders and incoming order sheets.`}</H2>
        <div className="jv-beats">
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
        <div className="jv-beats">
          <Beat skim="Buyers found it easy to fill in, even with 14 sections.">
            <Compare
              label="Two ways orders came in. The order form sent by email was the most used and trusted. The Shopify B2B store was unreliable."
              flag="Most used"
              items={[
                { title: "Order form by email", sub: "Trusted", accent: true },
                { title: "Shopify B2B store", sub: "Unreliable" },
              ]}
            />
          </Beat>
          <Beat skim="Sales named where orders stalled.">
            <StallPoints
              label="Where emailed orders got stuck, from the sales team: payment processing issues, out of stock, no backorder, and email back-and-forth."
              items={[{ title: "Payment processing issues" }, { title: "Out of stock" }, { title: "No backorder" }, { title: "Email back‑and‑forth" }]}
            />
          </Beat>
          <Beat skim="So I built it around how buyers already order: search for a few items, their own sheet for big orders.">
            <Frame shot={SHOT.search} m={{ crop: [12, 116, 1292, 404] }} />
          </Beat>
        </div>
        <div className="jv-body-after">
          <CaseStudyBody>{`Later I went through the public docs of B2B portals like NetSuite and BigCommerce.`}</CaseStudyBody>
        </div>
      </Section>

      <Section id="import" iter>
        <SectionLabel>Iteration 1: Upload</SectionLabel>
        <H2 id="import">{`Buyers already send the form. I wanted the problems in it to be visible at upload, before a rep retypes the sheet.`}</H2>
        <UploadDecisions />
      </Section>

      <Section id="autofill" iter>
        <SectionLabel>Iteration 2: Autofill</SectionLabel>
        <H2 id="autofill">{`When the sheet differs from the account, only that difference should stand out.`}</H2>
        <IterationSet
          label="Autofill, three versions"
          steps={[
            { id: "v1", step: "Before", verdict: "Every email looks the same", shot: SHOT.afV1, m: { crop: [20, 100, 1100, 200] } },
            { id: "v2", step: "Before", verdict: "Same emails shown twice", shot: SHOT.afV2, m: { crop: [20, 150, 820, 135] } },
            { id: "final", step: "Final", final: true, verdict: "Only the new email is marked", shot: SHOT.afFinal, m: { crop: [20, 215, 760, 158] } },
          ]}
        />
        <div className="jv-beats">
          <Beat skim="The same rule cut an idea from the review screen: a check mark on every detail, even ones left blank." />
        </div>
      </Section>

      <Section id="rep" iter>
        <SectionLabel>Rep</SectionLabel>
        <H2 id="rep">{`Reps step in only when an order needs a decision.`}</H2>
        <CaseStudyBody>{`Reps handle payment and the orders that need a decision. I designed these rep screens during the internship.`}</CaseStudyBody>
        <div className="jv-beats">
          <Beat skim="An order over the credit limit goes to the rep, since stopping it would lose the sale." detail="The cost is time: the buyer sees that a rep approves the order before a ship date is set.">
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
          <Beat skim="Reps are paid to sell, so the panel puts why it's over first and the decision last.">
            <div className="jf-set">
              <Frame shot={SHOT.repOrders} d={{ crop: [30, 262, 1040, 360] }} m={{ crop: [30, 262, 1040, 360] }} />
              <Frame shot={SHOT.panel} d={{ crop: [0, 0, 888, 1220] }} />
            </div>
          </Beat>
        </div>
      </Section>

      <Section id="outcome">
        <SectionLabel>Outcome</SectionLabel>
        <H2 id="outcome">{`Demoed, then put on the roadmap.`}</H2>
        <CaseStudyBody>{`I demoed the prototype to Caroline, head of digital, and Rich, creative director, and they asked if I wanted to keep working on it.`}</CaseStudyBody>
        <div className="jv-beats">
          <Beat skim="It still needs backend integration and more design." />
          <Beat skim="If it's built, I'd track turnaround first, then orders started from a sheet." />
        </div>
      </Section>
    </article>
  );
}
