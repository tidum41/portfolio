import type { ReactNode } from "react";
import { Frame, type PairCell, type Shot } from "@/components/joola/v35/Frame";
import UploadD1Figure from "@/components/joola/v62/UploadD1Figure";

/*
 * v55 (Mudit t371u, t374u): Upload grouped by design decision. Each decision is one beat: a quiet number, the decision
 * as the skim line, one line of thinking, then a Before / Final pair that shows it. Critic r1 fixes: one numbering
 * system (Before / Final), Replace file folded into decision 1, the mock email is orders@ to match Autofill.
 */
const SHOT = {
  impV1: { src: "/images/joola/v65/imp-v1-dialog-3x.webp", w: 1120, h: 620, scale: 1.5, alt: "Early Import order form dialog. Only a drop zone for CSV or Excel files and a Choose file button, with no preview or order detail sync." },
  impV2: { src: "/images/joola/v65/imp-v2-3x.webp", w: 1520, h: 960, scale: 1.5, alt: "Second version of the import preview for Dick's Sporting Goods. Row 18, Scorpeus Pro V, reads 3,600 and Ready, the same as every other row. Row 22, product code 600565, reads SKU not found (skipped) in red." },
  impFinal: { src: "/images/joola/v65/imp-final-3x.webp", w: 1520, h: 1472, scale: 1.5, alt: "Final import preview for Dick's Sporting Goods. Autofilled from import lists ship to Distribution center, 800 Alder Ave, Pittsburgh PA, PO DSG-31807, Nov 24 and Dec 12, 2026, orders@dickssportinggoods.com and the dock 3 comment. A banner reads Scorpeus Pro V is 3,600. You usually order 36, with Use 36 and Keep 3,600. Row 18 reads 3,600 and $626,292.00 in amber. Below the order total of 4,014 for $662,243.58, a quiet red line says row 22, 600565, was not found and skipped." },
  /* Phone captures (t444): the prototype's own phone layout at 3x. */
  impV1M: { src: "/images/joola/v64/imp-v1-m.webp", w: 620, h: 588, alt: "Early Import order form dialog on a phone. Only a drop zone for CSV or Excel files and a Choose file button, with no preview or order detail sync." },
  impV2M: { src: "/images/joola/v64/imp-v2-m.webp", w: 620, h: 1504, alt: "Second version of the import preview on a phone. Row 18, Scorpeus Pro V, reads 3,600 and Ready, the same as other rows. Row 22, product code 600565, reads SKU not found (skipped) in red." },
  impFinalM: { src: "/images/joola/v64/imp-final-m.webp", w: 620, h: 2116, alt: "Final import preview for Dick's Sporting Goods on a phone. Autofilled order details, a banner reading Scorpeus Pro V is 3,600. You usually order 36, with Use 36 and Keep 3,600, row 18 in amber, and a quiet red line under the order total saying row 22, 600565, was not found and skipped." },
} satisfies Record<string, Shot>;
/* QTY_V2: the 3,600 glyph (998, 582, 74 x 32), centre x and baseline. */
const QTY_V2 = { x: 1035, tipY: 605.3 } as const;
/* SENTENCE (t378u, H1b sentence aim): down at "3,600" in the banner sentence "Scorpeus Pro V is 3,600. You usually order 36.",
   tip at the amber banner's top edge (y 538) so the ink stops 5px short of the amber and the chevron stays on the frame ground. */
const SENTENCE = { x: 337, tipY: 538 } as const;
/* The same two aims in the phone captures (imp-v2-m, imp-final-m). */
const QTY_V2_M = { x: 543, tipY: 995 } as const;
const SENTENCE_M = { x: 340, tipY: 808 } as const;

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
          iter={!c.final}
          shot={c.shot}
          mShot={c.mShot}
          d={c.d ?? {}}
          m={c.m}
          head={{ step: c.step, final: c.final, verdict: c.verdict, line: c.line }}
        />
      ))}
    </div>
  );
}

export default function UploadDecisions() {
  return (
    <div className="jd-decisions">
      <Decision n={1} name="Fill in the order details from the sheet" why="Sync header details.">
        <UploadD1Figure
          items={[
            {
              step: "Before",
              line: "Previously designed upload dialogue but didn't consider how details would sync or verify.",
              flow: ["Upload", "Error", "Leave to fix", "Re-upload"],
              shot: SHOT.impV1,
              mShot: SHOT.impV1M,
              d: { crop: [0, 0, 1120, 620] },
              m: { crop: [0, 0, 620, 588] },
            },
            {
              step: "Final", final: true,
              line: "Details autofilled and previewed within the import modal.",
              shot: SHOT.impFinal,
              mShot: SHOT.impFinalM,
              d: { crop: [20, 152, 1480, 384] }, /* t452u-#15: the Autofilled block with an even 14px of white on every side */
              m: { crop: [0, 194, 620, 608] },
            },
          ]}
        />
      </Decision>
      <Decision n={2} name="Flag unusual order quantities" why="Checks each line by default.">
        <SplitPair
          cells={[
            {
              step: "Before", shot: SHOT.impV2, mShot: SHOT.impV2M,
              d: { crop: [32, 306, 1456, 332], ann: { kind: "leader", ...QTY_V2, dir: "up", label: "Unusual for this buyer", veil: [[48, 398, 1424, 160]] } },
              m: { crop: [0, 640, 620, 388], ann: { kind: "leader", ...QTY_V2_M, dir: "up", flip: true, label: "Unusual for this buyer" } },
            },
            {
              step: "Final", final: true, line: "Flagging potential risks.", shot: SHOT.impFinal, mShot: SHOT.impFinalM,
              d: { clip: { mp4: "/images/joola/v64/flag-use36-b.mp4", webm: "/images/joola/v64/flag-use36-b.webm", label: "Use 36 interaction" }, crop: [32, 534, 1456, 474], ann: { kind: "leader", ...SENTENCE, dir: "down", label: "Buyer reviews against account history", veil: [[48, 762, 1424, 160]] } },
              m: { crop: [0, 802, 620, 765], ann: { kind: "leader", ...SENTENCE_M, dir: "down", flip: true, wrap: true, label: "Buyer reviews against account history" } },
            },
          ]}
        />
      </Decision>
      <Decision n={3} name="Designing for an edge case that is less likely" why="I wanted to design flags that minimize risk for buyers and for JOOLA sales team intervention; however, missing SKUs are rare.">
        <SplitPair
          cells={[
            { step: "Before", line: "Alert indication within order import preview, clear but rare case.", shot: SHOT.impV2, mShot: SHOT.impV2M, d: { crop: [32, 710, 1456, 96] }, m: { crop: [0, 1184, 620, 160] } },
            { step: "Final", final: true, line: "Quieter feedback under totals, still indicative of an issue.", shot: SHOT.impFinal, mShot: SHOT.impFinalM, d: { crop: [32, 1186, 1456, 140] }, m: { crop: [0, 1680, 620, 228] } },
          ]}
        />
      </Decision>
    </div>
  );
}
