import type { CSSProperties, ReactNode } from "react";
import { ScrollReveal } from "@/components/ScrollReveal";
import CaseStudyBody from "@/components/CaseStudyBody";
import type { Still } from "@/components/joola/v30/Plate";
import { Frame, FramePair, IterationSet, type Shot } from "@/components/joola/v35/Frame";
import { ProcessStrip, DraftStrip, Compare, StatusTrack } from "@/components/joola/v32/Diagrams";

/**
 * JOOLA case study, v35: one frame system. Every capture is a real prototype screen
 * (Dick's account, mock data) on the same inset frame, with 1 or 2 notes on the frame's
 * ground. Copy and decisions live in v35/V35-DESIGN.md.
 */

export const JOOLA_PARTIAL_TOC = [
  { id: "problem", label: "Problem" },
  { id: "solution", label: "Solution" },
  { id: "research", label: "Research" },
  { id: "import", label: "Upload" },
  { id: "autofill", label: "Autofill" },
  { id: "orders", label: "Orders" },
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
  impV2: { src: `${V35}/imp-v2.webp`, w: 1520, h: 820, alt: "Second version of the import preview for Dick's Sporting Goods. Row 18, Scorpeus Pro V, reads 360 and Ready. Row 22 reads SKU not found (skipped), and the button says Add 4 lines." },
  impFinal: { src: `${V35}/imp-final-c.webp`, w: 1520, h: 1184, alt: "Final import preview for Dick's Sporting Goods. The file name has a Replace file link. Autofilled from import lists ship to West distribution center, PO DSG-31807, Nov 24 and Dec 12, 2026. A line above the table reads Scorpeus Pro V is 360. You usually order 36, with Use 36 and Keep 360." },
  hdrBar: { src: `${V35}/hdr-bar-b.webp`, w: 1480, h: 141, alt: "Earlier import dialog header. The file name sits in a grey bar with a Choose a different file button." },
  hdrLink: { src: `${V35}/hdr-link-b.webp`, w: 1480, h: 141, alt: "Final import dialog header. The file name is plain text with a Replace file link." },
  afV1: { src: `${V35}/af-v1.webp`, w: 1480, h: 450, alt: "First version of Review's confirmation emails for Dick's Sporting Goods. The field carries a From your sheet tag, the three addresses look the same, and a line under them names orders@dickssportinggoods.com as not on the account, with Use sheet and Use account default." },
  afV2: { src: `${V35}/af-v2.webp`, w: 1480, h: 440, alt: "Second version. A dropdown reads From order form: orders@dickssportinggoods.com +2, with a line saying the order form differs from your account default." },
  afFinal: { src: `${V35}/af-final.webp`, w: 1480, h: 396, alt: "Final version. maya.collins@dickssportinggoods.com and purchasing@dickssportinggoods.com are tagged Default, orders@dickssportinggoods.com is tagged Autofilled from import, and a checkbox offers to save it to the account." },
  orV1: { src: `${V35}/or-v1.webp`, w: 920, h: 568, alt: "First version of the order panel for Winter restock PO-123, placed by Maya Collins. The FedEx tracking number has a copy button, and the invoice row links out with Open invoice." },
  orV2: { src: `${V35}/or-v2.webp`, w: 880, h: 740, alt: "Second version, one Orders tab. The invoice sits in the order panel with Pay and PDF, and tracking is still a FedEx number with a copy button." },
  orFinal: { src: `${V35}/or-final.webp`, w: 880, h: 964, alt: "Final version. A progress bar reads Out for delivery, Pittsburgh PA, with the FedEx number as a link, then invoice INV-1049, due Dec 11, with Pay $54,590.84 and PDF." },
  repOrders: { src: "/images/joola/v35/rep-orders.webp", w: 1428, h: 1043, alt: "Rep Orders list. Sports Basement's SO-57266 reads Pending approval, over the credit limit. Orders from Dick's Sporting Goods, Big 5 and Baseline Pickleball Co. read Confirmed with a ship date, and Baseline's SO-57321 is marked Order form." },
  panel: { src: `${V35}/panel-decision.webp`, w: 888, h: 1221, alt: "Rep decision panel for Sports Basement. Over the limit by $7,800.00, the credit bar, Last 9 invoices on time, needed by Nov 23 for a holiday promo, outside policy at more than 10% of the limit, 4 lines and 336 units, an internal reason, order type, then Reject and Approve." },
} satisfies Record<string, Shot>;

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

function Beat({ skim, children }: { skim: string; children?: ReactNode }) {
  return (
    <div className="jv-beat">
      <p className="jv-skim jv-beat__skim">{skim}</p>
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
          label="Ordering before the portal: the buyer fills the form, emails it, a rep types it in, and the order is placed. The rep step is highlighted. It all took 2 to 3 days."
          span="2 to 3 days"
          steps={[{ label: "Buyer fills the form", state: "idle" }, { label: "Emails it", state: "idle" }, { label: "Rep types it in", state: "active" }, { label: "Order placed", state: "idle" }]}
        />
        <CaseStudyBody>{`JOOLA sells pickleball and table tennis gear wholesale to retailers and clubs.`}</CaseStudyBody>
        <div className="jv-beats">
          <Beat skim="The goal was to keep the order form and bring in a rep only when an order needs a decision." />
        </div>
      </Section>

      <Section id="solution">
        <SectionLabel>Solution</SectionLabel>
        <H2 id="solution">{`One portal for direct orders and incoming order sheets.`}</H2>
        <div className="jv-beats">
          <Beat skim="My first draft reused the store's menu, so the main button looked like every other button.">
            <DraftStrip
              label="First draft. The store menu reads Shop, Paddles, Balls, Order and Sale, five buttons with the same look, and the Order button is one of them."
              head={{ pill: "First draft", ok: false, verdict: "Adds noise" }}
              heading="Store menu"
              items={["Shop", "Paddles", "Balls", "Order", "Sale"]}
              keyIndex={3}
              note="Main button"
            />
          </Beat>
          <Beat skim="I rebuilt it around how buyers already order: search for a few items, their own sheet for big orders.">
            <Frame shot={SHOT.search} notes={[{ text: "Their sheet for big orders", target: [1345, 149, 285, 70] }]} />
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
        </div>
        <div className="jv-body-after">
          <CaseStudyBody>{`Later I went through the public docs of B2B portals like NetSuite and BigCommerce.`}</CaseStudyBody>
        </div>
      </Section>

      <Section id="import">
        <SectionLabel>Iteration 1: Upload</SectionLabel>
        <H2 id="import">{`Buyers already send the form. I wanted the problems in it to be visible at upload, before a rep retypes the sheet.`}</H2>
        <IterationSet
          label="Upload, three versions"
          steps={[
            { id: "v1", pill: "Version 1", ok: false, verdict: "Shipping details skipped", shot: SHOT.impV1, notes: [{ text: "Still empty after the import", target: [995, 176, 461, 79] }] },
            { id: "v2", pill: "Version 2", ok: false, verdict: "Odd quantity let through", shot: SHOT.impV2, notes: [{ text: "Usually 36, marked Ready", target: [47, 457, 1408, 43] }] },
            {
              id: "final", pill: "Final", ok: true, verdict: "Both caught at upload", shot: SHOT.impFinal,
              notes: [
                { text: "Shipping details read in", target: [47, 76, 1423, 292], band: "start" },
                { text: "Asks before adding 360", target: [47, 401, 1423, 112], band: "end" },
              ],
            },
          ]}
        />
        <div className="jv-beats">
          <Beat skim="Replacing the file got a quieter surface, so the shipping details stand out.">
            <FramePair
              cols="minmax(0, 1fr)"
              cells={[
                { ok: false, verdict: "File bar with a button", shot: SHOT.hdrBar },
                { ok: true, verdict: "Replace file link", shot: SHOT.hdrLink },
              ]}
            />
          </Beat>
        </div>
      </Section>

      <Section id="autofill">
        <SectionLabel>Iteration 2: Autofill</SectionLabel>
        <H2 id="autofill">{`When the sheet differs from the account, only that difference should stand out.`}</H2>
        <IterationSet
          label="Autofill, three versions"
          steps={[
            { id: "v1", pill: "Version 1", ok: false, verdict: "Every email looks the same", shot: SHOT.afV1, notes: [{ text: "Which one is new?", target: [28, 152, 1068, 148] }] },
            { id: "v2", pill: "Version 2", ok: false, verdict: "Same emails shown twice", shot: SHOT.afV2, notes: [{ text: "Repeats the chips below", target: [28, 154, 1424, 84] }] },
            { id: "final", pill: "Final", ok: true, verdict: "Only the new email is marked", shot: SHOT.afFinal, notes: [{ text: "Saves it to the account", target: [44, 316, 640, 48] }] },
          ]}
        />
      </Section>

      <Section id="orders">
        <SectionLabel>Iteration 3: Orders</SectionLabel>
        <H2 id="orders">{`An order and its invoice lived in two tabs, so I moved them into one place.`}</H2>
        <IterationSet
          label="Orders, three versions"
          steps={[
            { id: "v1", pill: "Version 1", ok: false, verdict: "Invoice in another tab", shot: SHOT.orV1, notes: [{ text: "Opens the Invoices tab", target: [678, 472, 162, 32] }] },
            { id: "v2", pill: "Version 2", ok: false, verdict: "Tracking is just a number", shot: SHOT.orV2, notes: [{ text: "Copy it, paste elsewhere", target: [160, 340, 372, 64] }] },
            { id: "final", pill: "Final", ok: true, verdict: "Status and invoice together", shot: SHOT.orFinal, notes: [{ text: "Pay from the order", target: [80, 820, 420, 72] }] },
          ]}
        />
      </Section>

      <Section id="rep">
        <SectionLabel>Rep</SectionLabel>
        <H2 id="rep">{`Reps step in only when an order needs a decision.`}</H2>
        <CaseStudyBody>{`Reps no longer type orders in. They handle payment and the orders that need a decision. I designed these rep screens during the internship.`}</CaseStudyBody>
        <div className="jv-beats">
          <Beat skim="An order over the credit limit goes to the rep, since stopping it would lose the sale.">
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
            <FramePair
              cols="minmax(0, 8fr) minmax(0, 5fr)"
              cells={[
                { shot: SHOT.repOrders, notes: [{ text: "Only this order waits", target: [748, 374, 275, 112] }] },
                { shot: SHOT.panel, notes: [{ text: "Reject and Approve come last", target: [382, 1112, 481, 83], band: "end" }] },
              ]}
            />
          </Beat>
        </div>
      </Section>

      <Section id="outcome">
        <SectionLabel>Outcome</SectionLabel>
        <H2 id="outcome">{`Demoed, then put on the roadmap.`}</H2>
        <ProcessStrip
          label="Ordering in the portal: the buyer fills the form and uploads it, where it is checked; a rep decides only some orders; the order is placed. The upload and rep steps are highlighted."
          steps={[{ label: "Buyer fills the form", state: "idle" }, { label: "Uploads it", state: "active", note: "Checked at upload" }, { label: "Rep decides", state: "active", note: "Only some orders" }, { label: "Order placed", state: "idle" }]}
        />
        <CaseStudyBody>{`I demoed the prototype to Caroline, head of digital, and Rich, creative director, and they asked if I wanted to keep working on it.`}</CaseStudyBody>
        <div className="jv-beats">
          <Beat skim="It is on JOOLA's product roadmap and still needs backend integration and more design.">
            <StatusTrack
              label="Project status. Prototype built in 3 weeks, demoed to Caroline and Rich, now on JOOLA's product roadmap. Next is backend integration and more design."
              steps={[
                { title: "Prototype", sub: "3 weeks", state: "done" },
                { title: "Demo", sub: "Caroline and Rich", state: "done" },
                { title: "Roadmap", sub: "Today", state: "now" },
                { title: "Next", sub: "Backend and design", state: "next" },
              ]}
            />
          </Beat>
        </div>
      </Section>
    </article>
  );
}
