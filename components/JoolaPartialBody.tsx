import type { CSSProperties, ReactNode } from "react";
import { ScrollReveal } from "@/components/ScrollReveal";
import CaseStudyBody from "@/components/CaseStudyBody";
import type { Still } from "@/components/joola/v30/Plate";
import { Frame, FramePair, IterationSet, type Shot } from "@/components/joola/v35/Frame";
import { DraftStrip, Compare } from "@/components/joola/v32/Diagrams";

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
  search: { src: `${V35}/sol-search-full.webp`, w: 1660, h: 930, alt: "Quick order with \u201cPerseus\u201d typed in search. The results list groups the Perseus paddle families, each option with its account price and SKU." },
  impV1: { src: `${IMG}/imp-v1.webp`, w: 1496, h: 480, alt: "Review and place order after the first import. Ship to is still the account default, and the PO and both date fields are empty." },
  impV2: { src: "/images/joola/v54/imp-v2.webp", w: 1520, h: 960, alt: "Second version of the import preview for Dick's Sporting Goods. Row 18, Scorpeus Pro V, reads 3,600 and Ready, the same as every other row. Row 22, product code 600565, reads SKU not found (skipped)." },
  impFinal: { src: "/images/joola/v54/imp-final.webp", w: 1520, h: 1436, alt: "Final import preview for Dick's Sporting Goods. Autofilled from import lists ship to West distribution center, PO DSG-31807, Nov 24 and Dec 12, 2026, purchasing@dickssportinggoods.com and the dock 3 comment. A banner reads Scorpeus Pro V is 3,600. You usually order 36, with Use 36 and Keep 3,600. Each row shows its quantity and total; row 18 reads 3,600 and $626,292.00 in amber. Below, the order summary lists Paddles 3,798 for $660,738.06, Balls 216 for $1,505.52, and an order total of 4,014 for $662,243.58. A quiet line under it says row 22, 600565, was not found and skipped." },
  hdrBar: { src: `${V35}/hdr-bar-b.webp`, w: 1480, h: 141, alt: "Earlier import dialog header. The file name sits in a grey bar with a Choose a different file button." },
  hdrLink: { src: `${V35}/hdr-link-b.webp`, w: 1480, h: 141, alt: "Final import dialog header. The file name is plain text with a Replace file link." },
  afV1: { src: `${V35}/af-v1.webp`, w: 1480, h: 450, alt: "First version of Review's confirmation emails for Dick's Sporting Goods. The field carries a From your sheet tag, the three addresses look the same, and a line under them names orders@dickssportinggoods.com as not on the account, with Use sheet and Use account default." },
  afV2: { src: `${V35}/af-v2.webp`, w: 1480, h: 440, alt: "Second version. A dropdown reads From order form: orders@dickssportinggoods.com +2, with a line saying the order form differs from your account default." },
  afFinal: { src: `${V35}/af-final.webp`, w: 1480, h: 396, alt: "Final version. maya.collins@dickssportinggoods.com and purchasing@dickssportinggoods.com are tagged Default, orders@dickssportinggoods.com is tagged Autofilled from import, and a checkbox offers to save it to the account." },
  repOrders: { src: "/images/joola/v35/rep-orders.webp", w: 1428, h: 1043, alt: "Rep Orders list. Sports Basement's SO-57266 reads Pending approval, over the credit limit. Orders from Dick's Sporting Goods, Big 5 and Baseline Pickleball Co. read Confirmed with a ship date, and Baseline's SO-57321 is marked Order form." },
  panel: { src: `${V35}/panel-decision.webp`, w: 888, h: 1221, alt: "Rep decision panel for Sports Basement. Over the limit by $7,800.00, the credit bar, Last 9 invoices on time, needed by Nov 23 for a holiday promo, outside policy at more than 10% of the limit, 4 lines and 336 units, an internal reason, order type, then Reject and Approve." },
} satisfies Record<string, Shot>;

/* Annotation targets in the v54 captures (2x px, /workspace/joola-page/v54/cap/meta.json). */
/* QTY_V2: the 3,600 figures (glyph box 998, 582, 74 x 32): centre x and baseline (box top + 0.728 of its height). */
const QTY_V2 = { x: 1035, tipY: 605.3 } as const;
/* CHOICE (Mudit t369u): the Use 36 / Keep 3,600 pair. Use 36 is 1091, 528, 139 x 64 and Keep 3,600 is 1246, 528, 192 x 64,
   so x is the centre of the 16px gap between them (1238) and the arrow points at the buttons' top edge (y 528). */
const CHOICE = { x: 1238, tipY: 528 } as const;

function Section({ id, children, noReveal = false }: { id: string; children: ReactNode; noReveal?: boolean }) {
  return (
    <section
      id={id}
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
        <CaseStudyBody>{`JOOLA sells pickleball and table tennis gear wholesale to retailers and clubs. Each emailed order took 2 to 3 days, even a small one.`}</CaseStudyBody>
        <div className="jv-beats">
          <Beat skim="The goal was to keep the order form and bring in a rep only when an order needs a decision." />
          <Beat skim="The hard part was adding checks to a form buyers trust without making it harder to fill in." />
        </div>
      </Section>

      <Section id="solution">
        <SectionLabel>Solution</SectionLabel>
        <H2 id="solution">{`One portal for direct orders and incoming order sheets.`}</H2>
        <div className="jv-beats">
          <Beat skim="My first draft, built from a ticket, reused the store's menu, so the Order button looked like the rest.">
            <DraftStrip
              label="First draft. The store menu reads Shop, Paddles, Balls, Order and Sale, five buttons with the same look, and the Order button is one of them."
              head={{ step: "First draft", verdict: "Adds noise" }}
              heading="Store menu"
              items={["Shop", "Paddles", "Balls", "Order", "Sale"]}
              keyIndex={3}
              note="Main button"
            />
          </Beat>
        </div>
      </Section>

      <Section id="research">
        <SectionLabel>Research</SectionLabel>
        <H2 id="research">{`Buyers trusted the order form they already emailed, so I designed the portal around it.`}</H2>
        <div className="jv-beats">
          <Beat skim="Buyers used the emailed order form most, and found it easy to fill in, even with 14 sections.">
            <Compare
              label="Three ways orders came in. The order form sent by email was the most used and trusted. The Shopify B2B store was unreliable. A system link (EDI) for large distributors was out of scope."
              flag="Most used"
              items={[
                { title: "Order form by email", sub: "Trusted", accent: true },
                { title: "Shopify B2B store", sub: "Unreliable" },
                { title: "System link (EDI)", sub: "Out of scope" },
              ]}
            />
          </Beat>
          <Beat skim="The form's header, the ship-to and PO at the top, was retyped by hand on every order." />
          <Beat skim="So I rebuilt it around how buyers already order: search for a few items, their own sheet for big orders.">
            <Frame shot={SHOT.search} m={{ crop: [40, 140, 820, 420] }} />
          </Beat>
        </div>
        <div className="jv-body-after">
          <CaseStudyBody>{`Later I went through the public docs of B2B portals like NetSuite and BigCommerce.`}</CaseStudyBody>
        </div>
      </Section>

      <Section id="import">
        <SectionLabel>Iteration 1: Upload</SectionLabel>
        <H2 id="import">{`Buyers already send the form. I wanted the problems in it to be visible at upload, before a rep retypes the sheet.`}</H2>
        <CaseStudyBody>{`Version 2 marked 3,600 Ready for a buyer who usually orders 36. The final checks each line against their order history, and it's on by default in settings.`}</CaseStudyBody>
        <IterationSet
          label="Upload, three versions"
          steps={[
            { id: "v1", step: "01", verdict: "Shipping details skipped", shot: SHOT.impV1, m: { crop: [24, 125, 950, 140] } },
            {
              id: "v2", step: "02", verdict: "Odd quantity let through", shot: SHOT.impV2,
              d: { crop: [32, 306, 1456, 340], ann: { kind: "leader", ...QTY_V2, dir: "up", label: "Unusual for this buyer", veil: [[48, 398, 1424, 160]] } },
              m: { crop: [330, 306, 920, 340], ann: { kind: "leader", ...QTY_V2, dir: "up", flip: true, label: "Unusual for this buyer", veil: [[48, 398, 1424, 160]] } },
            },
            {
              id: "final", step: "Final", final: true, verdict: "Caught at upload, before the order is placed", shot: SHOT.impFinal,
              d: { crop: [32, 486, 1456, 486], ann: { kind: "leader", ...CHOICE, dir: "down", flip: true, label: "Buyer reviews against account history", veil: [[48, 726, 1424, 160]] } },
              m: { crop: [700, 486, 788, 148], ann: { kind: "leader", ...CHOICE, dir: "down", flip: true, wrap: true, label: "Buyer reviews against account history" } },
            },
          ]}
        />
        <div className="jv-beats">
          <Beat skim="An unknown product code is unlikely, but it happens, so I designed for it before it came up.">
            <Frame shot={SHOT.impFinal} d={{ crop: [32, 1052, 1456, 236] }} m={{ crop: [40, 1222, 470, 72] }} />
          </Beat>
          <Beat skim="Replacing the file got a quieter surface, so the shipping details stand out.">
            <FramePair
              cols="minmax(0, 1fr)"
              cells={[
                { step: "Before", verdict: "File bar with a button", shot: SHOT.hdrBar, m: { crop: [700, 0, 780, 141] } },
                { step: "After", final: true, verdict: "Replace file link", shot: SHOT.hdrLink, m: { crop: [0, 0, 780, 141] } },
              ]}
            />
          </Beat>
        </div>
      </Section>

      <Section id="autofill">
        <SectionLabel>Iteration 2: Autofill</SectionLabel>
        <H2 id="autofill">{`When the sheet differs from the account, only that difference should stand out.`}</H2>
        <CaseStudyBody>{`Version 1 tagged every autofilled field the same way, so a new email on the sheet didn't stand out.`}</CaseStudyBody>
        <IterationSet
          label="Autofill, three versions"
          steps={[
            { id: "v1", step: "01", verdict: "Every email looks the same", shot: SHOT.afV1, m: { crop: [20, 100, 1100, 200] } },
            { id: "v2", step: "02", verdict: "Same emails shown twice", shot: SHOT.afV2, m: { crop: [20, 150, 820, 135] } },
            { id: "final", step: "Final", final: true, verdict: "Only the new email is marked", shot: SHOT.afFinal, m: { crop: [20, 215, 780, 140] } },
          ]}
        />
        <div className="jv-beats">
          <Beat skim="The same rule cut an idea from the review screen: a check mark on every detail, even ones left blank." />
        </div>
      </Section>

      <Section id="rep">
        <SectionLabel>Rep</SectionLabel>
        <H2 id="rep">{`Reps step in only when an order needs a decision.`}</H2>
        <CaseStudyBody>{`In the portal, reps don't type orders in. They handle payment and the orders that need a decision. I designed these rep screens during the internship.`}</CaseStudyBody>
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
          <Beat skim="It is on JOOLA's product roadmap and still needs backend integration and more design." />
          <Beat skim="Once it's built, I'd track turnaround first, then orders started from a sheet and errors the preview catches." />
        </div>
      </Section>
    </article>
  );
}
