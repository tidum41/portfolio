import type { ReactNode } from "react";
import { Frame, type PairCell, type Shot } from "@/components/joola/v35/Frame";
import UploadD1Figure from "@/components/joola/v62/UploadD1Figure";

/*
 * v55 (Mudit t371u, t374u): Upload grouped by design decision. Each decision is one beat: a quiet number, the decision
 * as the skim line, one line of thinking, then a Before / Final pair that shows it. Critic r1 fixes: one numbering
 * system (Before / Final), Replace file folded into decision 1, the mock email is orders@ to match Autofill.
 */
const SHOT = {
  impV1: { src: "/images/joola/v65/imp-v1-dialog-3x-b.webp", w: 1120, h: 620, scale: 1.5, alt: "Early Import order form dialog. Only a drop zone for CSV or Excel files and a Choose file button, with no preview or order detail sync." },
  impV2: { src: "/images/joola/v65/imp-v2-3x.webp", w: 1520, h: 960, scale: 1.5, alt: "Second version of the import preview for Dick's Sporting Goods. Row 18, Scorpeus Pro V, reads 3,600 and Ready, the same as every other row. Row 22, product code 600565, reads SKU not found (skipped) in red." },
  impFinal: { src: "/images/joola/v65/imp-final-3x.webp", w: 1520, h: 1472, scale: 1.5, alt: "Final import preview for Dick's Sporting Goods. Autofilled from import lists ship to Distribution center, 800 Alder Ave, Pittsburgh PA, PO DSG-31807, Nov 24 and Dec 12, 2026, orders@dickssportinggoods.com and the dock 3 comment. A banner reads Scorpeus Pro V is 3,600. You usually order 36, with Use 36 and Keep 3,600. Row 18 reads 3,600 and $626,292.00 in amber. Below the order total of 4,014 for $662,243.58, a quiet red line says row 22, 600565, was not found and skipped." },
} satisfies Record<string, Shot>;
/* QTY_V2: the 3,600 glyph (998, 582, 74 x 32), centre x and baseline. */
const QTY_V2 = { x: 1035, tipY: 605.3 } as const;
/* SENTENCE (t378u, H1b sentence aim): down at "3,600" in the banner sentence "Scorpeus Pro V is 3,600. You usually order 36.",
   tip at the amber banner's top edge (y 538) so the ink stops 5px short of the amber and the chevron stays on the frame ground. */
const SENTENCE = { x: 337, tipY: 538 } as const;

function Decision({ n, name, why, children }: { n: number; name: string; why: string; children: ReactNode }) {
  return (
    <div className="jd-decision">
      <p className="jd-decision__n">{`1.${n}`}</p>
      <p className="jv-skim jd-decision__name">{name}</p>
      <p className="jv-detail jd-decision__why">{why}</p>
      <div className="jd-decision__frames">{children}</div>
    </div>
  );
}

/* t452u-#16: Before and Final each get their own container (Before outlined, Final filled), like Upload 1.1. */
function SplitPair({ cells }: { cells: readonly [PairCell, PairCell] }) {
  return (
    <div className="ju-split">
      {cells.map((c) => (
        <Frame
          key={c.step}
          shot={c.shot}
          d={c.d}
          head={{ step: c.step, final: c.final, verdict: c.verdict, line: c.line }}
        />
      ))}
    </div>
  );
}

export default function UploadDecisions() {
  return (
    <div className="jd-decisions">
      <Decision n={1} name="Fill in the order details from the sheet" why="Sync header details already on their sheet.">
        <UploadD1Figure
          items={[
            {
              step: "Before",
              line: "Previously designed upload dialogue but didn't consider how details would sync or verify.",
              flow: ["Upload", "Error", "Leave to fix", "Re-upload"],
              shot: SHOT.impV1,
              d: { crop: [0, 0, 1120, 620] },
            },
            {
              step: "Final", final: true,
              line: "Details autofilled and previewed within the import modal.",
              shot: SHOT.impFinal,
              d: { crop: [20, 152, 1480, 384] }, /* t452u-#15: the Autofilled block with an even 14px of white on every side */
            },
          ]}
        />
      </Decision>
      <Decision n={2} name="Flag unusual order quantities" why="On by default.">
        <SplitPair
          cells={[
            {
              step: "Before", shot: SHOT.impV2,
              d: { crop: [32, 306, 1456, 332], ann: { kind: "leader", ...QTY_V2, dir: "up", label: "Unusual for this buyer", veil: [[48, 398, 1424, 160]] } },
            },
            {
              step: "Final", final: true, line: "Flagging potential risks.", shot: SHOT.impFinal,
              d: { crop: [32, 534, 1456, 474], ann: { kind: "leader", ...SENTENCE, dir: "down", label: "Buyer reviews against account history", veil: [[48, 762, 1424, 160]] } },
            },
          ]}
        />
      </Decision>
      <Decision n={3} name="Designing for an edge case that is less likely" why="I wanted to design flags that minimize risk for buyers and for JOOLA sales team intervention; however, missing SKUs are rare.">
        <SplitPair
          cells={[
            { step: "Before", line: "Alert indication within order import preview, clear but rare case.", shot: SHOT.impV2, d: { crop: [32, 330, 1456, 598], veil: [[32, 330, 1456, 390], [32, 800, 1456, 128]] } },
            { step: "Final", final: true, line: "Quieter feedback under totals, still indicative of an issue.", shot: SHOT.impFinal, d: { crop: [32, 694, 1456, 746], veil: [[32, 694, 1456, 504], [32, 1330, 1456, 110]] } },
          ]}
        />
      </Decision>
    </div>
  );
}
