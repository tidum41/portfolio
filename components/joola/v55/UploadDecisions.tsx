import type { ReactNode } from "react";
import { FramePair, type Shot } from "@/components/joola/v35/Frame";

/*
 * v55 (Mudit t371u, t374u): Upload grouped by design decision. Each decision is one beat: a quiet number, the decision
 * as the skim line, one line of thinking, then a Before / Final pair that shows it. Critic r1 fixes: one numbering
 * system (Before / Final), Replace file folded into decision 1, the mock email is orders@ to match Autofill.
 */
const V35 = "/images/joola/v35";
const SHOT = {
  impV1: { src: "/images/joola/v30/imp-v1.webp", w: 1496, h: 480, alt: "Review and place order after the first import. Ship to is still the account default, and the PO and both date fields are empty." },
  impV2: { src: "/images/joola/v54/imp-v2.webp", w: 1520, h: 960, alt: "Second version of the import preview for Dick's Sporting Goods. Row 18, Scorpeus Pro V, reads 3,600 and Ready, the same as every other row. Row 22, product code 600565, reads SKU not found (skipped) in red." },
  impFinal: { src: "/images/joola/v54/imp-final-b.webp", w: 1520, h: 1436, alt: "Final import preview for Dick's Sporting Goods. Autofilled from import lists ship to West distribution center, PO DSG-31807, Nov 24 and Dec 12, 2026, orders@dickssportinggoods.com and the dock 3 comment. A banner reads Scorpeus Pro V is 3,600. You usually order 36, with Use 36 and Keep 3,600. Row 18 reads 3,600 and $626,292.00 in amber. Below the order total of 4,014 for $662,243.58, a quiet line says row 22, 600565, was not found and skipped." },
  hdrBar: { src: `${V35}/hdr-bar-b.webp`, w: 1480, h: 141, alt: "Earlier import dialog header. The file name sits in a grey bar with a Choose a different file button." },
  hdrLink: { src: `${V35}/hdr-link-b.webp`, w: 1480, h: 141, alt: "Final import dialog header. The file name is plain text with a Replace file link." },
} satisfies Record<string, Shot>;
/* QTY_V2: the 3,600 glyph (998, 582, 74 x 32), centre x and baseline. */
const QTY_V2 = { x: 1035, tipY: 605.3 } as const;
/* SENTENCE (t378u, H1b sentence aim): down at "3,600" in the banner sentence "Scorpeus Pro V is 3,600. You usually order 36.",
   tip at the amber banner's top edge (y 502) so the ink stops 5px short of the amber and the chevron stays on the frame ground. */
const SENTENCE = { x: 337, tipY: 502 } as const;

function Decision({ n, name, why, children }: { n: number; name: string; why: string; children: ReactNode }) {
  return (
    <div className="jd-decision">
      <p className="jd-decision__n">{`Decision ${n}`}</p>
      <p className="jv-skim jd-decision__name">{name}</p>
      <p className="jv-detail jd-decision__why">{why}</p>
      <div className="jd-decision__frames">{children}</div>
    </div>
  );
}

export default function UploadDecisions() {
  return (
    <div className="jd-decisions">
      <Decision n={1} name="Fill in the order details from the sheet" why="Buyers had already typed the ship-to and PO into their sheet. A quieter surface lets the shipping details stand out.">
        <FramePair
          cols="minmax(0, 1fr)"
          cells={[
            { step: "Before", verdict: "Shipping details skipped", shot: SHOT.impV1, d: { crop: [16, 120, 1464, 330] }, m: { crop: [24, 125, 950, 140] } },
            { step: "Final", final: true, verdict: "Autofilled from import", shot: SHOT.impFinal, d: { crop: [32, 166, 1456, 316] }, m: { crop: [40, 166, 1090, 316] } },
          ]}
        />
        <FramePair
          cols="minmax(0, 1fr)"
          cells={[
            { step: "Before", verdict: "File bar with a button", shot: SHOT.hdrBar, m: { crop: [700, 0, 780, 141] } },
            { step: "Final", final: true, verdict: "Replace file link", shot: SHOT.hdrLink, m: { crop: [0, 0, 780, 141] } },
          ]}
        />
      </Decision>
      <Decision n={2} name="Flag a quantity this buyer doesn't usually order" why="Before, 3,600 showed as Ready for a buyer who usually orders 36. The check is on by default in settings.">
        <FramePair
          cols="minmax(0, 1fr)"
          cells={[
            {
              step: "Before", verdict: "Odd quantity let through", shot: SHOT.impV2,
              d: { crop: [32, 306, 1456, 332], ann: { kind: "leader", ...QTY_V2, dir: "up", label: "Unusual for this buyer", veil: [[48, 398, 1424, 160]] } },
              m: { crop: [330, 306, 920, 351], ann: { kind: "leader", ...QTY_V2, dir: "up", flip: true, label: "Unusual for this buyer", veil: [[48, 398, 1424, 160]] } },
            },
            {
              step: "Final", final: true, verdict: "Caught before the order is placed", shot: SHOT.impFinal,
              d: { crop: [32, 498, 1456, 474], ann: { kind: "leader", ...SENTENCE, dir: "down", label: "Buyer reviews against account history", veil: [[48, 726, 1424, 160]] } },
              m: { crop: [48, 498, 760, 136], ann: { kind: "leader", ...SENTENCE, dir: "down", wrap: true, label: "Buyer reviews against account history" } },
            },
          ]}
        />
      </Decision>
      <Decision n={3} name="Keep an unknown product code out of the way" why="Missing codes are rare, so a red row in the table was louder than the problem.">
        <FramePair
          cols="minmax(0, 1fr)"
          cells={[
            { step: "Before", verdict: "A red row in the table", shot: SHOT.impV2, d: { crop: [32, 710, 1456, 96] }, m: { crop: [600, 710, 880, 96] } },
            { step: "Final", final: true, verdict: "One quiet line under the totals", shot: SHOT.impFinal, d: { crop: [32, 1150, 1456, 140] }, m: { crop: [40, 1222, 470, 72] } },
          ]}
        />
      </Decision>
    </div>
  );
}
