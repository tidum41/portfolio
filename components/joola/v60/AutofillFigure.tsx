import type { CSSProperties } from "react";
import Image from "next/image";
import { AnnLeader, AnnOutlineRects, FigureCaption, type Ann, type AnnOutlineRect } from "@/components/joola/v35/Frame";
import FigureZoom from "@/components/joola/v68/FigureZoom";
import "./autofill.css";

type OutlineKind = "fields" | "emails";

type OutlineSpec = AnnOutlineRect;

type CardSpec = {
  readonly src: string;
  readonly imgW: number;
  readonly imgH: number;
  readonly viewW: number;
  readonly viewH: number;
  /** The capture's own width in view units when the card shows only its left viewW of it (t513: Before is 836 wide). */
  readonly srcViewW?: number;
  readonly fields: readonly OutlineSpec[];
  readonly emails: readonly OutlineSpec[];
  readonly leaders: readonly Ann[];
};

const BEFORE_ALT =
  "Before version of the Review form, the earlier design. Customer PO and Requested ship date each carry a From order form tag, and Send confirmation to carries a From your sheet tag. Ship to shows Distribution center, 800 Alder Ave, Pittsburgh PA with no tag. Cancel if not shipped by is empty. The three emails, orders@dickssportinggoods.com, maya.collins@dickssportinggoods.com, and purchasing@dickssportinggoods.com, appear as identical chips beside an Add email button. There is no option to save the email.";

const FINAL_ALT =
  "Final version of the Review form. Ship to shows Distribution center, 800 Alder Ave, truncated with (default) and no tag, while Customer PO, Requested ship date, and Cancel if not shipped by (Dec 12, 2026) carry Autofilled from import. In Send confirmation to, orders@dickssportinggoods.com is tagged Autofilled from import, account emails are tagged Default, Add email is available, and a checkbox offers to save orders@dickssportinggoods.com to account. Dashed outlines mark Requested ship date and the imported email. Two labelled arrows from below the card point to the Default tag on purchasing@dickssportinggoods.com and to the save checkbox.";

/* t452 I2: Before and Final render at one CSS scale. Each card is sized as viewW / BASE of the block width (BASE = widest card). */
/* t513u: both cards are FINAL_W (814) wide, so their edges and captions line up with each other and with every other figure.
   Before's capture is 836 units; the card shows its left 814 (the 22 units cut are the blank margin right of its fields), at
   the same scale as Final, and its labels keep the same 24-unit left margin as Final's. */
const BASE = 814;
/* The block's desktop width; it scales as one visual below that (t462u). */
const BLOCK_W = 814;

/* t446: field outlines sit about 7px clear of labels and field edges. Email outlines sit between neighbouring chips. */
const BEFORE_D: CardSpec = {
  src: "/images/joola/v80/af-before-d.webp",
  imgW: 2508,
  imgH: 978,
  viewW: 814,
  viewH: 326,
  srcViewW: 836,
  fields: [{ x: 17, y: 97, w: 400, h: 78 }],
  /* Only the identical email chips: which one came from the sheet? */
  emails: [{ x: 20, y: 242.5, w: 537, h: 77.5 }],
  leaders: [],
};

/* A leader from under the card (t452u-#22, t462u): the locked curve, with its run and label 14px below the card on the
   ground. x and tipY are card view units; the stem rises through blank card white only, and its ink stops 5px short. */
const FINAL_W = 814, FINAL_H = 348;
/* A card's desktop CSS width inside its 1px edge: the image, and the svg of outlines over it. */
const innerPx = (viewW: number) => (viewW * BLOCK_W) / BASE - 2;
const CARD_PX = innerPx(FINAL_W);
const fromBelow = (x: number, tipY: number, label: string, flipNarrow?: { drop: boolean }): Ann => ({
  kind: "leader",
  x,
  tipY,
  dir: "up",
  /* 15 = the card edge plus the 14px run offset; 30.41 = the locked tip-to-run drop. */
  rise: +(((FINAL_H - tipY) * CARD_PX) / FINAL_W + 15 - 30.41).toFixed(2),
  label,
  ...(flipNarrow ? { flipNarrow: true, narrowDrop: flipNarrow.drop } : {}),
});

const FINAL_D: CardSpec = {
  src: "/images/joola/v65/af-final-d-3x.webp",
  imgW: 2442,
  imgH: 1044,
  viewW: FINAL_W,
  viewH: FINAL_H,
  fields: [{ x: 14, y: 100, w: 391, h: 80 }],
  emails: [{ x: 20.5, y: 254.5, w: 379, h: 39 }],
  leaders: [
    fromBelow(32, 324, "Save for next time"), /* the save checkbox */
    /* t532: at phone the labels grow to 12px and the tip is too near the right edge for the label to stay on its right (320-390: 34-51px of room
       against a 47px word), so it mirrors left of its tip, which puts it in line with "Save for next time"; it drops one line below that run instead. */
    fromBelow(622, 252, "Default email marked", { drop: true }), /* the Default tag; stops under its chip */
  ],
};

function Outline({
  viewW,
  viewH,
  rects,
  kind,
}: {
  viewW: number;
  viewH: number;
  rects: readonly OutlineSpec[];
  kind: OutlineKind;
}) {
  if (rects.length === 0) return null;
  return (
    <svg
      className={`jaf-outline jaf-st-${kind}`}
      data-af-outline={kind}
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${viewW} ${viewH}`}
      fill="none"
    >
      <AnnOutlineRects rects={rects} viewW={viewW} cssW={innerPx(viewW)} />
    </svg>
  );
}

function CardView({ spec, alt }: { spec: CardSpec; alt: string }) {
  return (
    <div className={`jaf-card${spec.leaders.length ? " jaf-card--lead" : ""}`} style={{ "--jaf-k": +(spec.viewW / BASE).toFixed(6) } as CSSProperties}>
      <div className="jaf-card__clip">
        <Image
          className="jaf-card__img"
          src={spec.src}
          alt={alt}
          width={spec.imgW}
          height={spec.imgH}
          unoptimized
          style={spec.srcViewW ? { width: `${(spec.srcViewW / spec.viewW) * 100}%`, maxWidth: "none" } : undefined}
        />
      </div>
      <Outline viewW={spec.viewW} viewH={spec.viewH} rects={spec.fields} kind="fields" />
      <Outline viewW={spec.viewW} viewH={spec.viewH} rects={spec.emails} kind="emails" />
      {spec.leaders.map((a, i) => <AnnLeader key={i} ann={a} crop={[0, 0, spec.viewW, spec.viewH]} cardW={(spec.viewW * BLOCK_W) / BASE} />)}
    </div>
  );
}

function FrameSurface({
  kind,
  kicker,
  card,
  alt,
  captionLine,
}: {
  kind: "iter" | "final";
  kicker: string;
  card: CardSpec;
  alt: string;
  captionLine: string;
}) {
  return (
    <figure className="jf-frame" data-af-surface={kind}>
      <div className="jaf-block" style={{ "--jaf-kd": +(card.viewW / BASE).toFixed(6) } as CSSProperties} data-af-frame={kind === "iter" ? "before" : "final"}>
        <FigureZoom width={BLOCK_W} name={`${kicker}: ${captionLine}`}>
          <CardView spec={card} alt={alt} />
        </FigureZoom>
        <FigureCaption kicker={kicker} line={captionLine} final={kind === "final"} />
      </div>
    </figure>
  );
}

export default function AutofillFigure() {
  return (
    <div className="jaf">
      <div className="jaf-panel" id="af-panel">
        <FrameSurface
          kind="iter"
          kicker="Before"
          card={BEFORE_D}
          alt={BEFORE_ALT}
          captionLine="Imported fields tagged, but unclear which email was imported or how to save it."
        />

        <FrameSurface
          kind="final"
          kicker="Final"
          card={FINAL_D}
          alt={FINAL_ALT}
          captionLine="Cleaner indication across imported fields and specifics, with defaults more clear. Prompting to save the imported email helps customers moving to the portal keep it ready for future orders."
        />
      </div>
    </div>
  );
}
