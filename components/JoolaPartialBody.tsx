import type { CSSProperties, ReactNode } from "react";
import { ScrollReveal } from "@/components/ScrollReveal";
import CaseStudyBody from "@/components/CaseStudyBody";
import ScaledSheet from "@/components/joola/v30/ScaledSheet";
import { Plate, type Still } from "@/components/joola/v30/Plate";
import { Verdict } from "@/components/joola/v30/Verdict";
import SolutionTabs, { type SolutionTab } from "@/components/joola/v30/SolutionTabs";
import VersionStepper, { type Version } from "@/components/joola/v30/VersionStepper";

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
    why: "Most buyers wanted to place \u201conesie twosie\u201d orders, so search by name or SKU comes first.",
    still: { src: `${IMG}/sol-search.webp`, w: 1660, h: 930, alt: "Quick order with \u201cPerseus\u201d typed in search. The results list groups the Perseus paddle families, each option with its account price and SKU." },
  },
  {
    id: "catalog", label: "Catalog", group: 0, mode: "page",
    why: "Recommended is built from the store's own order history, so what they reorder shows up first.",
    still: { src: `${IMG}/sol-catalog.webp`, w: 1210, h: 988, alt: "Catalog, Recommended row. Perseus Pro V and Hyperion Pro V cards show SKU, account price next to MSRP, thickness options, and the label Frequently ordered." },
  },
  {
    id: "cart", label: "Cart", group: 0, mode: "page",
    why: "Quantities change right in the cart, so fixing a line doesn't mean starting over.",
    still: { src: `${IMG}/sol-cart.webp`, w: 1568, h: 840, alt: "Cart with four lines (Perseus Pro V 108, Hyperion Pro V 90, Scorpeus Pro V 36, HC-40 balls 216), each with a quantity stepper, line total and Remove." },
  },
  {
    id: "orders", label: "Orders", group: 0, mode: "page",
    why: "Order history and invoices started as two tabs. One list puts status and payment on the same row, so a reorder starts from history.",
    still: { src: `/images/joola/v31/sol-orders.webp`, w: 1700, h: 1000, alt: "Orders, all tab. Past orders with placed date, status, invoice due date and total, starting with Store reset PO-4288 (Confirmed) and Winter restock PO-123 (Shipped)." },
  },
  {
    id: "messages", label: "Messages", group: 0, mode: "page",
    why: "Stock and ship date questions go into a thread on the order, where any rep can pick them up.",
    still: { src: `${IMG}/sol-messages.webp`, w: 1668, h: 856, alt: "Messages thread on PO-119 with Sales rep. Maya asks how many Perseus Pro V are in stock, the rep says 60, she asks for 24, and today the rep confirms they ship Friday on invoice INV-1042." },
  },
  {
    id: "upload", label: "Upload", group: 1, mode: "dialog",
    why: "Stores keep their own order forms, so the portal takes the file as it is.",
    still: { src: `${IMG}/sol-upload.webp`, w: 1520, h: 770, alt: "Import order form dialog, empty. Add your order form, drag and drop or choose a file, CSV or Excel (.xlsx), with a Choose file button." },
  },
  {
    id: "review", label: "Review", group: 1, mode: "page",
    why: "The sheet's header fills in the review page, so nobody types it twice.",
    still: { src: `${IMG}/sol-review.webp`, w: 1496, h: 984, alt: "Review and place order. Ship to West distribution center, Customer PO DSG-31807, requested ship date Nov 24, 2026 and cancel date Dec 12, 2026 each carry an Autofilled from import tag. Pay by invoice is selected and the credit limit bar reads $17,785 left." },
  },
];

const QTY_VERSIONS: readonly Version[] = [
  {
    id: "v1", name: "First version", ok: false, mode: "bleed-top",
    note: "Four marks on one row, and the product name gets cut off.",
    still: { src: `${IMG}/qty-v22.webp`, w: 1520, h: 808, alt: "First version of the quantity check. Row 18 has an amber left rule, the product name cut to Scorpeus Pro V Anna Bright JOO, Usually 36 in amber, a tinted 360, and Change to 36 and Keep 360 buttons." },
  },
  {
    id: "v2", name: "Second version", ok: false, mode: "bleed-top",
    note: "The chip reads as a status, and its menu covers other rows.",
    still: { src: `${IMG}/qty-v23.webp`, w: 1520, h: 808, alt: "Second version. Row 18 shows Usually 36 next to 360 and an Above usual chip. Its menu, Change to 36 or Keep 360, is open over the rows around it." },
  },
  {
    id: "final", name: "Final", ok: true, mode: "bleed-top",
    note: "One line above the table names the problem, and Use 36 is the suggested fix.",
    still: { src: `${IMG}/qty-final.webp`, w: 1520, h: 808, alt: "Final version. A banner above the table reads Scorpeus Pro V is 360. You usually order 36, with Use 36 and Keep 360. Row 18's 360 is amber, the footer reads 1 to review, 1 skipped, and Add 4 lines is grey." },
  },
  {
    id: "decided", name: "Final, after a choice", ok: true, mode: "bleed-top",
    note: "Undo stays on the row, since 360 could be right.",
    still: { src: `${IMG}/qty-decided.webp`, w: 1520, h: 668, alt: "Final version after Use 36. The banner is gone, row 18 reads 36 with Was 360 and Undo, the footer reads 1 skipped, and Add 4 lines is blue." },
  },
];

const PANEL_VERSIONS: readonly Version[] = [
  {
    id: "a", name: "First version", ok: false, mode: "page",
    note: "The facts sit in a grey box, and Reject and Approve end up far below them.",
    still: { src: `${IMG31}/panel-loose.webp`, w: 746, h: 1324, alt: "First version of the rep's decision panel for Sports Basement. Over the limit by $7,800.00, with the credit bar, payments and needs-by date inside a grey box. Help text, the line count, then a large gap before Reason, Order type, Reject and Approve." },
  },
  {
    id: "b", name: "Second version", ok: false, mode: "page",
    note: "Regrouped, but help text still sits right above Reject and Approve.",
    still: { src: `${IMG31}/panel-grouped.webp`, w: 746, h: 1324, alt: "Second version. The credit facts are out of the grey box, then Reason and Order type, then a help line about what Approve and Reject do, then Reject and Approve." },
  },
  {
    id: "c", name: "Final", ok: true, mode: "page",
    note: "Why it's over comes first, with payment history. Reject and Approve come last, with nothing in the way.",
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

function Beat({ label, verdict, line, children }: { label: string; verdict?: ReactNode; line?: string; children: ReactNode }) {
  return (
    <div className="jv-beat">
      <p className="jv-beat__label">
        <span>{label}</span>
        {verdict}
      </p>
      {line ? <p className="jv-line">{line}</p> : null}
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
        <H2 id="problem">{`Wholesale orders arrived by email and were typed into NetSuite by hand.`}</H2>
        <CaseStudyBody>{`JOOLA sells pickleball and table tennis gear wholesale to retailers and clubs. Its old B2B tool was fragmented, so buyers sent spreadsheet order forms or just wrote in with products and quantities.`}</CaseStudyBody>
        <CaseStudyBody>{`Buyers trusted their own form, so a rep retyped each one into NetSuite, and even a small order could take 2 to 3 days.`}</CaseStudyBody>
        <CaseStudyBody>{`Stock and card problems went over email too, and sales ended up answering support requests when they wanted to sell.`}</CaseStudyBody>
        <CaseStudyBody>{`The goal was to keep the order form and add checks around it, so sales only handle the exceptions. The hard part was adding those checks without making ordering feel heavier.`}</CaseStudyBody>
      </Section>

      <Section id="solution">
        <SectionLabel>Solution</SectionLabel>
        <H2 id="solution">{`One portal for direct orders and incoming order sheets.`}</H2>
        <CaseStudyBody>{`My first draft came from a Jira ticket. It reused the store's navigation and gave the key action the same look as every other button, so it added noise and little function.`}</CaseStudyBody>
        <SolutionTabs groups={["Direct orders", "Order sheets"]} tabs={SOLUTION_TABS} />
      </Section>

      <Section id="research">
        <SectionLabel>Research</SectionLabel>
        <H2 id="research">{`Wholesale portals lead with SKU search and take a file for bulk orders.`}</H2>
        <CaseStudyBody>{`I started with the sales team and how orders moved through NetSuite. A Shopify B2B store already existed but wasn't reliable. The emailed order form was the most used channel, and reps retyped its header by hand. Later I went through the public docs of B2B portals like NetSuite and BigCommerce.`}</CaseStudyBody>
        <CaseStudyBody>{`The pattern I took from it was catching problems at entry, before the order exists.`}</CaseStudyBody>
        <div className="jv-pair">
          <div>
            <p className="jv-pair__title">SKU search first</p>
            <p className="jv-pair__body">{`NetSuite and BigCommerce both add items by SKU. NetSuite tucks it inside the cart. In the JOOLA portal, search is the first screen.`}</p>
          </div>
          <div>
            <p className="jv-pair__title">A file for bulk orders</p>
            <p className="jv-pair__body">{`BigCommerce and SAP both take a CSV upload. JOOLA's buyers already had one: their order form.`}</p>
          </div>
        </div>
      </Section>

      <Section id="import">
        <SectionLabel>Import</SectionLabel>
        <H2 id="import">{`Buyers already send the form. I wanted the problems in it to be visible at upload, before a rep retypes the sheet.`}</H2>

        <div className="jv-beats">
          <Beat label="Start" line="Every sheet carries shipping details above the product rows.">
            <ScaledSheet label="A spreadsheet order form, blurred and shown in part. Shipping fields sit above the product rows." />
          </Beat>

          <Beat label="V1" verdict={<Verdict ok={false}>Header not read</Verdict>} line="The lines came in. The header didn't, so a rep still retyped the shipping details.">
            <Plate
              plateH={320}
              mode="page"
              still={{ src: `${IMG}/imp-v1.webp`, w: 1496, h: 480, alt: "Review and place order after the first import. Ship to is still the account default, and the PO and both date fields are empty." }}
              note={{ text: "Still empty after the import", spot: [576, 125, 237, 46] }}
            />
          </Beat>

          <Beat label="V2" line="Rows are checked at upload, so a dead SKU shows up while the sheet is still open. Dead SKUs were rare, though, and a quantity far off the usual still went through.">
            <Plate
              plateH={560}
              mode="dialog"
              still={{ src: `${IMG}/imp-v2.webp`, w: 1520, h: 958, alt: "Import order form for joola-order-form.csv. Rows 16, 17, 18 and 20 read Ready. Row 22, Compact Pickleball Practice Net, reads SKU not found (skipped), and the button says Add 4 lines." }}
              note={{ text: "Caught before the order exists", spot: [95, 401, 712, 34] }}
            />
          </Beat>

          <Beat label="Final" verdict={<Verdict ok>Header read in</Verdict>} line="The header is read in too.">
            <Plate
              plateH={320}
              mode="page"
              still={{ src: `${IMG}/imp-final-a.webp`, w: 1496, h: 480, alt: "Review and place order after the final import. Ship to West distribution center, Customer PO DSG-31807, Nov 24, 2026 and Dec 12, 2026 each carry an Autofilled from import tag." }}
            />
          </Beat>

          <Beat label="Header" line="Replacing the file became a quiet link, so the header from the sheet is what stands out.">
            <div className="jv-pair-frames">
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
                  still={{ src: `${IMG}/hdr-after.webp`, w: 1520, h: 496, alt: "Final import dialog header. The file name is plain text with a Replace file link, and Autofilled from import sits on a grey surface." }}
                />
              </div>
            </div>
          </Beat>

          <Beat label="Quantity" line="A quantity well above the usual waits for a decision before checkout.">
            <VersionStepper
              versions={QTY_VERSIONS}
              label="Quantity check, four versions"
              prevLabel="Previous version"
              nextLabel="Next version"
            />
          </Beat>
        </div>
      </Section>

      <Section id="rep">
        <SectionLabel>Rep</SectionLabel>
        <H2 id="rep">{`Reps step in only when an order needs a decision.`}</H2>
        <CaseStudyBody>{`The rep confirms each order and handles payment, and only orders over the credit policy need a yes or no. I designed these rep screens during the internship.`}</CaseStudyBody>

        <div className="jv-beats">
          <Beat label="Orders" line="Orders from search and from uploaded sheets land in one list, already entered.">
            <Plate
              plateH={636}
              mode="page"
              still={{ src: `${IMG31}/rep-orders.webp`, w: 1360, h: 1112, alt: "Rep Orders list. New orders from Sports Basement, Dick's Sporting Goods, Big 5 and Baseline Pickleball Co. read Pending confirmation. Baseline's SO-57321 is marked Order form." }}
              note={{ text: "Tagged with its source", spot: [365, 550, 69, 22] }}
            />
          </Beat>

          <Beat label="Over the limit" line="An order over the credit limit still goes through and waits here for the rep. Stopping it would lose the sale, and asking for a card fights how wholesale credit works. The cost is that the ship date waits on a person.">
            <Plate
              plateH={460}
              mode="page"
              still={{ src: `${IMG31}/rep-queue.webp`, w: 1392, h: 760, alt: "Approval queue with three orders over the credit limit. Sports Basement is $7,800.00 over and needs it by Nov 23, Big 5 Sporting Goods is $2,400.00 over with $11,035.50 overdue, and Baseline Pickleball Co. is $1,150.00 over." }}
            />
          </Beat>

          <Beat label="Decision" line="Reps are paid to sell, so the panel keeps their admin short.">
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
        <CaseStudyBody>{`I demoed the prototype to Caroline and Rich, and they asked if I wanted to keep working on it.`}</CaseStudyBody>
        <CaseStudyBody>{`In the prototype, buyers order from the form they already use and can see where each order stands. Reps handle the exceptions without the email back-and-forth.`}</CaseStudyBody>
        <CaseStudyBody>{`The portal is now on JOOLA's product roadmap. It still needs backend integration and more design before buyers can use it. If it gets built, I'd watch turnaround first, then how many orders start from an uploaded sheet.`}</CaseStudyBody>
      </Section>
    </article>
  );
}
