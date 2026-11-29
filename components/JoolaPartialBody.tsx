import type { CSSProperties, ReactNode } from "react";
import { ScrollReveal } from "@/components/ScrollReveal";
import CaseStudyBody from "@/components/CaseStudyBody";
import { Plate, type Still } from "@/components/joola/v30/Plate";
import { Verdict } from "@/components/joola/v30/Verdict";
import SolutionTabs, { type SolutionTab } from "@/components/joola/v30/SolutionTabs";
import VersionStepper, { type Version } from "@/components/joola/v30/VersionStepper";
import { ProcessStrip, DraftStrip, Compare, StatusTrack } from "@/components/joola/v32/Diagrams";

const STEP = {
  fill: "Buyer fills the form",
  send: "Sends it",
  type: "Rep types it in",
  decide: "Rep decides",
  placed: "Order placed",
};

/**
 * JOOLA case study, v30: every frame is a real capture of the prototype (?qty=v26, Dick's
 * account, mock data). Copy ids and decisions live in v30/V30-COPY.md and V30-SPEC.md.
 */

export const JOOLA_PARTIAL_TOC = [
  { id: "problem", label: "Problem" },
  { id: "solution", label: "Solution" },
  { id: "research", label: "Research" },
  { id: "import", label: "Import" },
  { id: "rep", label: "Rep" },
  { id: "outcome", label: "Outcome" },
];

const IMG = "/images/joola/v30";
const IMG31 = "/images/joola/v31";

export const HERO_STILL: Still = {
  src: `${IMG}/hero.webp`,
  w: 1674,
  h: 1312,
  alt: "New order page in the JOOLA wholesale portal, Quick order tab. A search field for name or SKU sits next to an Import order form button. Below it, Maya's six-line draft lists paddles, balls, a bag and grips with their account prices, and the total reads $7,916.04 for 6 lines and 132 units.",
};

const SOLUTION_TABS: readonly SolutionTab[] = [
  {
    id: "search", label: "Search", group: 0, mode: "page",
    why: "Most buyers wanted \u201conesie twosie\u201d orders, so search comes first.",
    still: { src: `${IMG}/sol-search.webp`, w: 1660, h: 930, alt: "Quick order with \u201cPerseus\u201d typed in search. The results list groups the Perseus paddle families, each option with its account price and SKU." },
  },
  {
    id: "orders", label: "Orders", group: 0, mode: "page",
    why: "Two tabs became one list, with status and payment on each row.",
    still: { src: `/images/joola/v31/sol-orders.webp`, w: 1700, h: 1000, alt: "Orders, all tab. Past orders with placed date, status, invoice due date and total, starting with Store reset PO-4288 (Confirmed) and Winter restock PO-123 (Shipped)." },
  },
  {
    id: "messages", label: "Messages", group: 0, mode: "page",
    why: "Stock and ship date questions go in a thread on the order.",
    still: { src: `${IMG}/sol-messages.webp`, w: 1668, h: 856, alt: "Messages thread on PO-119 with Sales rep. Maya asks how many Perseus Pro V are in stock, the rep says 60, she asks for 24, and today the rep confirms they ship Friday on invoice INV-1042." },
  },
  {
    id: "upload", label: "Upload", group: 1, mode: "dialog",
    why: "Stores keep their own order forms, so the portal takes the file as it is.",
    still: { src: `${IMG}/sol-upload.webp`, w: 1520, h: 770, alt: "Import order form dialog, empty. Add your order form, drag and drop or choose a file, CSV or Excel (.xlsx), with a Choose file button." },
  },
  {
    id: "review", label: "Review", group: 1, mode: "page",
    why: "The sheet's shipping details fill in the review page, so nobody types them twice.",
    still: { src: `${IMG}/sol-review.webp`, w: 1496, h: 984, alt: "Review and place order. Ship to West distribution center, Customer PO DSG-31807, requested ship date Nov 24, 2026 and cancel date Dec 12, 2026 each carry an Autofilled from import tag. Pay by invoice is selected and the credit limit bar reads $17,785 left." },
  },
];

const QTY_VERSIONS: readonly Version[] = [
  {
    id: "v2", name: "Earlier", ok: false, mode: "bleed-top",
    note: "The chip looked like a status, and its menu covered other rows.",
    still: { src: `${IMG}/qty-v23.webp`, w: 1520, h: 808, alt: "Second version. Row 18 shows Usually 36 next to 360 and an Above usual chip. Its menu, Change to 36 or Keep 360, is open over the rows around it." },
  },
  {
    id: "final", name: "Final", ok: true, mode: "bleed-top",
    note: "One line above the table names the problem, with Use 36 as the fix.",
    still: { src: `${IMG}/qty-final.webp`, w: 1520, h: 808, alt: "Final version. A banner above the table reads Scorpeus Pro V is 360. You usually order 36, with Use 36 and Keep 360. Row 18's 360 is amber, the footer reads 1 to review, 1 skipped, and Add 4 lines is grey." },
  },
];

const PANEL_VERSIONS: readonly Version[] = [
  {
    id: "a", name: "First version", ok: false, mode: "page",
    note: "The facts sat in a grey box, with Reject and Approve far below.",
    still: { src: `${IMG31}/panel-loose.webp`, w: 746, h: 1324, alt: "First version of the rep's decision panel for Sports Basement. Over the limit by $7,800.00, with the credit bar, payments and needs-by date inside a grey box. Help text, the line count, then a large gap before Reason, Order type, Reject and Approve." },
  },
  {
    id: "b", name: "Second version", ok: false, mode: "page",
    note: "Help text still sat right above Reject and Approve.",
    still: { src: `${IMG31}/panel-grouped.webp`, w: 746, h: 1324, alt: "Second version. The credit facts are out of the grey box, then Reason and Order type, then a help line about what Approve and Reject do, then Reject and Approve." },
  },
  {
    id: "c", name: "Final", ok: true, mode: "page",
    note: "Why it's over comes first. Reject and Approve come last, with nothing in the way.",
    still: { src: `${IMG31}/panel-decision.webp`, w: 746, h: 1324, alt: "Final version. Over the limit by $7,800.00, the credit bar, Last 9 invoices on time, needed by Nov 23 for a holiday promo, outside policy at more than 10% of the limit, 4 lines and 336 units, a required internal reason, order type, then Reject and Approve." },
  },
];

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

function Beat({ label, verdict, skim, detail, children }: { label: string; verdict?: ReactNode; skim: string; detail?: string; children?: ReactNode }) {
  return (
    <div className={children ? "jv-beat" : "jv-beat jv-beat--text"}>
      <div className="jv-beat__head">
        <p className="jv-beat__label">
          <span>{label}</span>
          {verdict}
        </p>
        <p className="jv-skim">{skim}</p>
        {detail ? <p className="jv-detail">{detail}</p> : null}
      </div>
      {children}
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
        <ProcessStrip
          label="Ordering before the portal: buyer fills the form, sends it, a rep types it in, order placed. Highlighted: the rep typing it in. The whole process took 2 to 3 days."
          span="2 to 3 days"
          steps={[{ label: STEP.fill, state: "idle" }, { label: STEP.send, state: "idle" }, { label: STEP.type, state: "active" }, { label: STEP.placed, state: "idle" }]}
        />
        <CaseStudyBody>{`JOOLA sells pickleball and table tennis gear wholesale to retailers and clubs.`}</CaseStudyBody>

        <div className="jv-beats">
          <Beat label="Old flow" skim="Even a small order took 2 to 3 days, and too much sales time went to processing orders." />
          <Beat label="Goal" skim="The goal was to keep the order form and bring in a rep only when an order needs a decision." detail="The hard part was adding checks without making ordering feel heavier." />
        </div>
      </Section>

      <Section id="solution">
        <SectionLabel>Solution</SectionLabel>
        <H2 id="solution">{`One portal for direct orders and incoming order sheets.`}</H2>
        <ProcessStrip
          label="Ordering in the portal: buyer fills the form and sends it in the portal, the rep no longer types it in, order placed. Highlighted: filling and sending."
          steps={[{ label: STEP.fill, state: "active" }, { label: STEP.send, state: "active" }, { label: STEP.type, state: "gone", note: "No retyping" }, { label: STEP.placed, state: "idle" }]}
        />

        <div className="jv-beats">
          <Beat label="First draft" verdict={<Verdict ok={false}>Adds noise</Verdict>} skim="My first draft reused the store's menu, so the main button looked like every other button.">
            <DraftStrip label="First draft. The store menu reads Shop, Paddles, Balls, Order and Sale, five buttons with the same look, and the Order button is one of them." heading="Store menu" items={["Shop", "Paddles", "Balls", "Order", "Sale"]} keyIndex={3} note="Main button" />
          </Beat>

          <Beat label="Rebuild" skim="I rebuilt it around how buyers already order: search for a few items, their own sheet for big orders.">
            <SolutionTabs groups={["Direct orders", "Order sheets"]} tabs={SOLUTION_TABS} />
          </Beat>
        </div>
      </Section>

      <Section id="research">
        <SectionLabel>Research</SectionLabel>
        <H2 id="research">{`Buyers trusted the order form they already emailed, so I designed the portal around it.`}</H2>
        <ProcessStrip
          label="Ordering before the portal: buyer fills the form, sends it, a rep types it in, order placed. Highlighted: the order form the buyer fills."
          steps={[{ label: STEP.fill, state: "active" }, { label: STEP.send, state: "idle" }, { label: STEP.type, state: "idle" }, { label: STEP.placed, state: "idle" }]}
        />

        <div className="jv-beats">
          <Beat label="Channels" skim="Buyers used the emailed order form most, and found it easy to fill in, even with 14 sections.">
            <Compare
              label="Three ways orders came in. The order form sent by email was the most used, and buyers trust it. The Shopify B2B store already existed but was not reliable. A system link (EDI) for large distributors was out of scope."
              flag="Most used"
              items={[
                { title: "Order form by email", sub: "Buyers trust it", accent: true },
                { title: "Shopify B2B store", sub: "Already there, not reliable" },
                { title: "System link (EDI)", sub: "Large distributors, out of scope" },
              ]}
            />
          </Beat>

          <Beat label="Audit" skim="Other wholesale portals lead with search and take a file for big orders." detail="Later I went through the public docs of B2B portals like NetSuite and BigCommerce." />
        </div>
      </Section>

      <Section id="import">
        <SectionLabel>Import</SectionLabel>
        <H2 id="import">{`Buyers already send the form. I wanted the problems in it to be visible at upload, before a rep retypes the sheet.`}</H2>
        <ProcessStrip
          label="Ordering in the portal: buyer fills the form, sends it and it is checked at upload, the rep no longer types it in, order placed. Highlighted: sending."
          steps={[{ label: STEP.fill, state: "idle" }, { label: STEP.send, state: "active", note: "Checked at upload" }, { label: STEP.type, state: "gone" }, { label: STEP.placed, state: "idle" }]}
        />

        <div className="jv-beats">
          <Beat label="V1" verdict={<Verdict ok={false}>Shipping details missed</Verdict>} skim="The first version read the product rows but skipped the shipping details at the top, so a rep still typed them.">
            <Plate
              plateH={320}
              mode="page"
              still={{ src: `${IMG}/imp-v1.webp`, w: 1496, h: 480, alt: "Review and place order after the first import. Ship to is still the account default, and the PO and both date fields are empty." }}
              note={{ text: "Still empty after the import", spot: [576, 125, 237, 46] }}
            />
          </Beat>

          <Beat label="V2" verdict={<Verdict ok={false}>Odd quantity missed</Verdict>} skim="The second version flagged products that no longer exist, but those were rare, and an odd quantity still went through.">
            <Plate
              plateH={560}
              mode="dialog"
              still={{ src: `${IMG}/imp-v2.webp`, w: 1520, h: 958, alt: "Import order form for joola-order-form.csv. Rows 16, 17, 18 and 20 read Ready. Row 22, Compact Pickleball Practice Net, reads SKU not found (skipped), and the button says Add 4 lines." }}
              note={{ text: "Usually 36, still marked Ready", spot: [95, 321, 712, 34] }}
            />
          </Beat>

          <Beat label="Final" verdict={<Verdict ok>Shipping details read in</Verdict>} skim="The final version reads the shipping details in and gives replacing the file a quieter surface, so those details stand out.">
            <Plate
              plateH={320}
              mode="page"
              still={{ src: `${IMG}/imp-final-a.webp`, w: 1496, h: 480, alt: "Review and place order after the final import. Ship to West distribution center, Customer PO DSG-31807, Nov 24, 2026 and Dec 12, 2026 each carry an Autofilled from import tag." }}
            />
            <div className="jv-pair-frames jv-pair-frames--row">
              <div>
                <p className="jv-beat__label jv-beat__label--sub"><Verdict ok={false}>File bar with a button</Verdict></p>
                <Plate
                  plateH={288}
                  mode="bleed-bottom"
                  hint={false}
                  still={{ src: `${IMG}/hdr-before.webp`, w: 1520, h: 496, alt: "Earlier import dialog header. The file name sits in a grey bar with a Choose a different file button, above a bordered Autofilled from import box." }}
                />
              </div>
              <div>
                <p className="jv-beat__label jv-beat__label--sub"><Verdict ok>Replace file link</Verdict></p>
                <Plate
                  plateH={288}
                  mode="bleed-bottom"
                  hint={false}
                  still={{ src: `${IMG}/hdr-after.webp`, w: 1520, h: 496, alt: "Final import dialog header. The file name is plain text with a Replace file link, and Autofilled from import sits on a grey surface." }}
                />
              </div>
            </div>
          </Beat>

          <Beat label="Quantity" skim="The final version also asks about an odd quantity before adding it, and that question took two tries to read clearly.">
            <VersionStepper
              versions={QTY_VERSIONS}
              label="Quantity check, two versions"
              prevLabel="Previous version"
              nextLabel="Next version"
            />
          </Beat>
        </div>
      </Section>

      <Section id="rep">
        <SectionLabel>Rep</SectionLabel>
        <H2 id="rep">{`Reps step in only when an order needs a decision.`}</H2>
        <ProcessStrip
          label="Ordering in the portal: buyer fills the form, sends it, a rep decides only some orders, order placed. Highlighted: the rep's decision."
          steps={[{ label: STEP.fill, state: "idle" }, { label: STEP.send, state: "idle" }, { label: STEP.decide, state: "active", note: "Some orders only" }, { label: STEP.placed, state: "idle" }]}
        />
        <CaseStudyBody>{`Reps no longer type orders in. They handle payment, and only orders over the store's credit limit need a yes or no. I designed these rep screens during the internship.`}</CaseStudyBody>

        <div className="jv-beats">
          <Beat label="Orders" skim="Orders from search and from uploaded sheets land in one list already entered, and only the one over the limit waits.">
            <Plate
              plateH={636}
              mode="page"
              still={{ src: `/images/joola/v34/rep-orders.webp`, w: 1360, h: 1112, alt: "Rep Orders list. Sports Basement's SO-57266 reads Pending approval, over the credit limit. Orders from Dick's Sporting Goods, Big 5 and Baseline Pickleball Co. read Confirmed with a ship date, and Baseline's SO-57321 is marked Order form." }}
              note={{ text: "From an uploaded sheet", spot: [365, 520, 69, 22] }}
            />
          </Beat>

          <Beat label="Over the limit" skim="An order over the credit limit waits for a rep, since stopping it would lose the sale.">
            <Compare
              label="Three ways to handle an order over the credit limit. Stopping the order loses the sale. Paying the gap by card confuses buyers who pay later. Asking the rep keeps the sale, and the ship date waits on a person. Asking the rep was chosen."
              flag="Chosen"
              items={[
                { title: "Stop the order", sub: "Loses the sale" },
                { title: "Pay the gap by card", sub: "Confuses buyers who pay later" },
                { title: "Ask the rep", sub: "Keeps the sale, ship date waits", accent: true },
              ]}
            />
          </Beat>

          <Beat label="Decision" skim="Reps are paid to sell, so the decision panel took three versions to keep their admin short.">
            <VersionStepper
              versions={PANEL_VERSIONS}
              stageH={702}
              label="Rep decision panel, three versions"
              prevLabel="Previous version"
              nextLabel="Next version"
            />
          </Beat>
        </div>
      </Section>

      <Section id="outcome">
        <SectionLabel>Outcome</SectionLabel>
        <H2 id="outcome">{`Demoed, then put on the roadmap.`}</H2>
        <ProcessStrip
          label="Ordering in the portal: the form is checked at upload, and a rep decides only some orders. Highlighted: those two steps."
          steps={[{ label: STEP.fill, state: "idle" }, { label: STEP.send, state: "active", note: "Checked at upload" }, { label: STEP.decide, state: "active", note: "Some orders only" }, { label: STEP.placed, state: "idle" }]}
        />
        <CaseStudyBody>{`I demoed the prototype to Caroline, head of digital, and Rich, creative director, and they asked if I wanted to keep working on it.`}</CaseStudyBody>

        <div className="jv-beats">
          <Beat label="What changed" skim="In the prototype, nobody retypes a sheet, and a rep decides only the orders that need one." />

          <Beat label="Status" skim="The portal is on JOOLA's product roadmap and still needs backend integration with the order system and more design." detail="If it gets built, I'd first measure how long an order takes.">
            <StatusTrack
              label="Project status. Prototype built in 3 weeks, demoed to Caroline and Rich, now on JOOLA's product roadmap. Next is backend integration and more design."
              steps={[
                { title: "Prototype", sub: "Built in 3 weeks", state: "done" },
                { title: "Demo", sub: "To Caroline and Rich", state: "done" },
                { title: "Roadmap", sub: "On JOOLA's product roadmap", state: "now" },
                { title: "Next", sub: "Connect to the order system, more design", state: "next" },
              ]}
            />
          </Beat>
        </div>
      </Section>
    </article>
  );
}
