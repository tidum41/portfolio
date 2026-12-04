import type { CSSProperties, ReactNode } from "react";
import { ScrollReveal } from "@/components/ScrollReveal";
import CaseStudyBody from "@/components/CaseStudyBody";
import type { Still } from "@/components/joola/v30/Plate";
import { Frame, type Shot } from "@/components/joola/v35/Frame";
import PortalPath, { type PortalLocation } from "@/components/joola/v63/PortalPath";
import { Flask, ToggleLeft, UsersThree } from "@phosphor-icons/react/dist/ssr";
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
  sheetM: { src: "/images/joola/v66/order-sheet-m-3x.webp", w: 660, h: 1234, scale: 1.5, alt: "A mock of JOOLA's emailed order form for Dick's Sporting Goods, as a spreadsheet: a header block with account name, internal ID, contact Maya Collins, sales rep, PO DSG-31807, requested ship and cancel dates, today's date, terms Net 30, orders@dickssportinggoods.com, billing and shipping addresses and the dock 3 comment, labels clipped by the next column. Below, item number, description, MSRP, paid and free quantity columns in sections for paddles, balls, nets, bags and accessories, many quantities left blank, including 3600 Scorpeus Pro V, cut at the right edge like a phone screen." },
  panelM: { src: "/images/joola/v64/panel-m.webp", w: 680, h: 1576, alt: "Rep decision panel for Sports Basement on a phone. Over the limit by $7,800.00, the credit bar, Last 9 invoices on time, needed by Nov 23 for a holiday promo, outside credit policy, 4 lines and 336 units, an internal reason, order type, then Reject and Approve." },
  /* t458u #7: the real form's structure (prototype demo-order-form.csv): header block, Summary, five sections, blank quantities. */
  sheet: { src: "/images/joola/v66/order-sheet-3x.webp", w: 1672, h: 1234, scale: 1.5, alt: "A mock of JOOLA's emailed order form for Dick's Sporting Goods, as a spreadsheet: a header block with account name, internal ID, contact Maya Collins, sales rep, PO DSG-31807, requested ship and cancel dates, today's date, terms Net 30, orders@dickssportinggoods.com, billing and shipping addresses and the dock 3 comment, labels clipped by the next column. Below, item number, description, MSRP, paid and free quantity columns in sections for paddles, balls, nets, bags and accessories, many quantities left blank, including 3600 Scorpeus Pro V, and a summary of paid quantity per section totaling 4020 at the right." },
  /* t452 hero-s5: tablet crop (768 to 1023px) ends after the Total Pd. Qty column so the sheet text stays at 1x. */
  sheetT: { src: "/images/joola/v66/order-sheet-3x.webp", w: 1672, h: 1234, scale: 1.5, alt: "A mock of JOOLA's emailed order form for Dick's Sporting Goods, as a spreadsheet: a header block with account name, internal ID, contact Maya Collins, sales rep, PO DSG-31807, requested ship and cancel dates, today's date, terms Net 30, orders@dickssportinggoods.com, billing and shipping addresses and the dock 3 comment, labels clipped by the next column. Below, item number, description, MSRP and paid quantity columns in sections for paddles, balls, nets, bags and accessories, many quantities left blank, including 3600 Scorpeus Pro V, cut at the right edge." },
  /* t452u-#8: the whole portal (sidebar, New order behind) with Import order form open as a modal. */
  portal: { src: "/images/joola/v65/portal-import-d.webp", w: 2560, h: 1600, scale: 1.5, alt: "The JOOLA wholesale portal with its sidebar navigation (New order selected) and Maya Collins of Dick's Sporting Goods signed in. Import order form is open as a modal over the New order screen: Autofilled from import lists ship to, PO DSG-31807, ship and cancel dates, orders@dickssportinggoods.com and the dock 3 comment, a banner reads Scorpeus Pro V is 3,600. You usually order 36 with Use 36 and Keep 3,600, then the rows from the sheet and the order total." },
  portalM: { src: "/images/joola/v65/portal-import-m.webp", w: 780, h: 1688, scale: 1.5, alt: "The JOOLA portal on a phone with Import order form open as a modal over New order: Autofilled from import details, the Scorpeus Pro V 3,600 banner with Use 36 and Keep 3,600, and the first rows from the sheet." },
  afFinalD: { src: "/images/joola/v65/af-final-d-3x.webp", w: 1628, h: 696, scale: 1.5, alt: "Final Review screen fields autofilled from the imported sheet. Ship to stays the truncated Distribution center default, Customer PO DSG-31807, Requested ship date Nov 24, 2026, and Cancel date Dec 12, 2026 are tagged Autofilled from import. Send confirmation to marks orders@dickssportinggoods.com as Autofilled from import alongside Default account emails and a Save to account checkbox." },
  afFinalM: { src: "/images/joola/v64/af-final-m3.webp", w: 652, h: 1356, alt: "Mobile Review screen fields autofilled from the imported sheet, showing the default Ship to address, Autofilled from import tags on Customer PO and ship dates, Default vs Autofilled from import email chips, and the Save to account checkbox." },
  panel: { src: "/images/joola/v65/panel-3x.webp", w: 888, h: 1221, scale: 1.5, alt: "Rep decision panel for Sports Basement. Over the limit by $7,800.00, the credit bar, Last 9 invoices on time, needed by Nov 23 for a holiday promo, outside credit policy, 4 lines and 336 units, an internal reason, order type, then Reject and Approve." },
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
        <div className="jv-beats">
          <Beat label="Challenge" skim="Catching and fixing order issues before they reach a rep, without adding steps to a form buyers trust." />
        </div>
        <div className="jv-body-frame">
          <Frame shot={SHOT.sheet} mShot={SHOT.sheetM} tShot={SHOT.sheetT} head={{ step: "Before", line: "The emailed order form" }} d={{ crop: [0, 0, 1672, 1234] }} m={{ crop: [0, 0, 660, 1234] }} t={{ crop: [0, 0, 1158, 1234] }} />
        </div>
        <div className="jv-beats" style={{ gap: 28 }}>
          <Beat label="Goal" skim="Let buyers keep using the order form, and let JOOLA reps approve or reject when an order needs review." />
        </div>
      </Section>

      <Section id="solution">
        <SectionLabel>Solution</SectionLabel>
        <H2 id="solution">{`One portal for direct orders, existing order sheets, and order status.`}</H2>
        {/* t458u: each Solution screen carries one factual line in the shared caption (Frame head), under its portal path. */}
        <div className="jf-set jv-body-frame">
          <Frame shot={SHOT.portal} mShot={SHOT.portalM} at={AT.import} eager head={{ line: "Import opens on New order; a banner flags unusual quantities." }} d={{ crop: [0, 0, 2540, 1600] }} m={{ crop: [0, 0, 760, 1688] }} />
          <Frame shot={SHOT.afFinalD} at={AT.review} mShot={SHOT.afFinalM} head={{ line: "Imported details tagged, defaults marked." }} d={{ crop: [0, 0, 1628, 696] }} m={{ crop: [0, 0, 652, 1356] }} />
          <Frame shot={SHOT.panel} mShot={SHOT.panelM} at={AT.approval} head={{ line: "Reps approve or reject flagged orders." }} d={{ crop: [0, 0, 888, 1220] }} m={{ crop: [0, 0, 680, 1576] }} />
        </div>
      </Section>

      <Section id="research">
        <SectionLabel>Research</SectionLabel>
        <H2 id="research">{`I spoke to sales to understand their process, and found the hiccups behind the 2 to 3 days.`}</H2>
        <div className="jv-beats" style={{ marginTop: 32 }}>
          <Beat skim="Shopify B2B was unreliable, so buyers emailed their own order form.">
            <StallPoints
              label="Where emailed orders got stuck, from the sales team: payment processing issues, out of stock, no backorder, and email back-and-forth, which added up to 2 to 3 days."
              total="2 to 3 days"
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
        <H2 id="autofill">{`Make clear which details came from the sheet and which are defaults.`}</H2>
        <PortalPath at={AT.review} />
        <div className="jv-body-frame">
          <AutofillFigure />
        </div>
      </Section>

      <Section id="rep" iter>
        <SectionLabel>Decision 3: Approval</SectionLabel>
        <H2 id="rep">{`Reps step in only when an order needs a decision.`}</H2>
        <div className="jv-body-frame" style={{ marginTop: "calc(var(--jf-text-gap) + 8px)" }}>
          <RepPanelFigure shot={SHOT.panel} mShot={SHOT.panelM} at={AT.approval} d={{ crop: [0, 0, 888, 1220] }} m={{ crop: [0, 0, 680, 1576] }} />
        </div>
      </Section>

      <Section id="learnings">
        <SectionLabel>Learnings</SectionLabel>
        <H2 id="learnings">{`Prototyping in code let me consider and feel more.`}</H2>
        <div className="jd-panel jf-frame jf-frame--diagram jv-learn-panel">
          <div className="jv-learn">
            <div className="jv-learn__item">
              <Flask className="jv-learn__icon" size={24} aria-hidden="true" />
              <p className="jv-learn__lead">{`It became easier to recognize challenges.`}</p>
              <p className="jv-learn__body">{`I built my own tests to find errors in my design states:`}</p>
              <ul className="jv-learn__list">
                <li>{`engineering constraints`}</li>
                <li>{`order scenarios`}</li>
                <li>{`challenging my thinking`}</li>
              </ul>
            </div>
            <div className="jv-learn__item">
              <ToggleLeft className="jv-learn__icon" size={24} aria-hidden="true" />
              <p className="jv-learn__lead">{`Building in code is part of my always non-linear process.`}</p>
              <p className="jv-learn__body">{`With Cursor and prototyping playgrounds, I could:`}</p>
              <ul className="jv-learn__list">
                <li>{`pay close attention to details`}</li>
                <li>{`iterate with simple toggles`}</li>
              </ul>
            </div>
            <div className="jv-learn__item">
              <UsersThree className="jv-learn__icon" size={24} aria-hidden="true" />
              <p className="jv-learn__lead">{`I enjoyed considering various users.`}</p>
              <p className="jv-learn__body">{`I designed around their existing preferred method,`}</p>
              <p className="jv-learn__body">{`while improving self-serve to free up time for JOOLA and their customers!`}</p>
            </div>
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
