import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import "./autofill.css";

type OutlineKind = "fields" | "emails";

type OutlineSpec = {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly rx: number;
};

type ArrowSpec = { readonly x: number; readonly y: number; readonly dir: "down" | "left" };

type CardSpec = {
  readonly src: string;
  readonly imgW: number;
  readonly imgH: number;
  readonly viewW: number;
  readonly viewH: number;
  readonly fields: readonly OutlineSpec[];
  readonly emails: readonly OutlineSpec[];
  readonly arrows: readonly ArrowSpec[];
};

const BEFORE_ALT =
  "Before version of the Review form, the earlier design. Ship to, Customer PO, and Requested ship date each carry a From order form tag, and Send confirmation to carries a From your sheet tag. Ship to shows Distribution center, 800 Alder Ave, Pittsburgh PA with no default marked. Cancel if not shipped by is empty. The three emails, orders@dickssportinggoods.com, maya.collins@dickssportinggoods.com, and purchasing@dickssportinggoods.com, appear as identical chips beside an Add email button, followed by the line Your sheet lists orders@dickssportinggoods.com, which is not on your account, and a Use sheet or Use account default switch. There is no option to save the email.";

const FINAL_ALT =
  "Final version of the Review form. Ship to shows Distribution center, 800 Alder Ave, truncated with (default) and no tag, while Customer PO, Requested ship date, and Cancel if not shipped by (Dec 12, 2026) carry Autofilled from import. In Send confirmation to, orders@dickssportinggoods.com is tagged Autofilled from import, account emails are tagged Default, Add email is available, and a checkbox offers to save orders@dickssportinggoods.com to account. Arrows point to the (default) marker in Ship to, to the Default tag on maya.collins@dickssportinggoods.com, and to the save checkbox.";

/* t452 I2: Before and Final render at one CSS scale. Each card is sized as viewW / base of the block width (base = widest card). */
const BASE_D = 836;
const BASE_M = 352;

/* t446: outlines sit about 7px clear of labels and field edges (they read as touching at 3-5px). */
const BEFORE_D: CardSpec = {
  src: "/images/joola/v65/af-before-old-d.webp",
  imgW: 2508,
  imgH: 1236,
  viewW: 836,
  viewH: 412,
  fields: [{ x: 17, y: 97, w: 400, h: 78, rx: 10 }],
  emails: [{ x: 17, y: 215, w: 543, h: 180, rx: 10 }],
  arrows: [],
};

const BEFORE_M: CardSpec = {
  /* t452: the 372px capture with its side margins trimmed to 14px (as in the Final), so both phone cards fill the column at one scale. */
  src: "/images/joola/v65/af-before-old-m2.webp",
  imgW: 1056,
  imgH: 1998,
  viewW: 352,
  viewH: 666,
  fields: [{ x: 7, y: 177, w: 338, h: 78, rx: 10 }],
  emails: [{ x: 7, y: 375, w: 338, h: 274, rx: 10 }],
  arrows: [],
};

/* t452 I2 arrows: ARROW_LEN stem, tip 5px short of the target (stroke centre 5.75 off). x,y = the chevron apex. */
const FINAL_D: CardSpec = {
  src: "/images/joola/v65/af-final-d-3x.webp",
  imgW: 2442,
  imgH: 1044,
  viewW: 814,
  viewH: 348,
  fields: [{ x: 14, y: 100, w: 391, h: 80, rx: 10 }],
  emails: [{ x: 14, y: 249, w: 394, h: 48, rx: 24 }],
  arrows: [
    { x: 330.5, y: 52.5, dir: "down" },
    { x: 297, y: 225, dir: "down" },
    { x: 355, y: 316, dir: "left" },
  ],
};

const FINAL_M: CardSpec = {
  src: "/images/joola/v64/af-final-m3.webp",
  imgW: 978,
  imgH: 2034,
  viewW: 326,
  viewH: 678,
  fields: [{ x: 4, y: 179, w: 318, h: 96, rx: 10 }],
  emails: [{ x: 4, y: 518, w: 266, h: 60, rx: 18 }],
  arrows: [
    { x: 243.7, y: 51.5, dir: "down" },
    { x: 72, y: 448.7, dir: "left" },
    { x: 93, y: 651.7, dir: "left" },
  ],
};

const ARROW_LEN = 26;
const ARM = 4.5;

function Arrows({ viewW, viewH, arrows }: { viewW: number; viewH: number; arrows: readonly ArrowSpec[] }) {
  if (arrows.length === 0) return null;
  return (
    <svg className="jaf-outline jaf-arrows" data-af-arrows aria-hidden="true" focusable="false" viewBox={`0 0 ${viewW} ${viewH}`} fill="none">
      <g stroke="var(--ann-on-light)" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        {arrows.map((a, i) => {
          const down = a.dir === "down";
          const stem = down ? `M${a.x},${a.y - ARROW_LEN} L${a.x},${a.y}` : `M${a.x + ARROW_LEN},${a.y} L${a.x},${a.y}`;
          const chev = down
            ? `M${a.x - ARM},${a.y - ARM} L${a.x},${a.y} L${a.x + ARM},${a.y - ARM}`
            : `M${a.x + ARM},${a.y - ARM} L${a.x},${a.y} L${a.x + ARM},${a.y + ARM}`;
          return (
            <g key={i}>
              <path d={stem} vectorEffect="non-scaling-stroke" />
              <path d={chev} vectorEffect="non-scaling-stroke" />
            </g>
          );
        })}
      </g>
    </svg>
  );
}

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
      {rects.map((rect, i) => (
        <rect
          key={i}
          x={rect.x}
          y={rect.y}
          width={rect.w}
          height={rect.h}
          rx={rect.rx}
          ry={rect.rx}
          fill="none"
          stroke="var(--ann-on-light)"
          strokeWidth={1.5}
          strokeDasharray="4 3"
          strokeLinecap="butt"
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

function CardView({ spec, alt, className, base }: { spec: CardSpec; alt: string; className: string; base: number }) {
  return (
    <div className={`jaf-card ${className}`} style={{ "--jaf-k": +(spec.viewW / base).toFixed(6) } as CSSProperties}>
      <div className="jaf-card__clip">
        <Image
          className="jaf-card__img"
          src={spec.src}
          alt={alt}
          width={spec.imgW}
          height={spec.imgH}
          unoptimized
        />
      </div>
      <Outline viewW={spec.viewW} viewH={spec.viewH} rects={spec.fields} kind="fields" />
      <Outline viewW={spec.viewW} viewH={spec.viewH} rects={spec.emails} kind="emails" />
      <Arrows viewW={spec.viewW} viewH={spec.viewH} arrows={spec.arrows} />
    </div>
  );
}

function FrameSurface({
  kind,
  kicker,
  desktop,
  mobile,
  alt,
  captionLine,
}: {
  kind: "iter" | "final";
  kicker: string;
  desktop: CardSpec;
  mobile: CardSpec;
  alt: string;
  captionLine: ReactNode;
}) {
  return (
    <div className={`jaf-surface jaf-surface--${kind}`} data-af-surface={kind}>
      <div className="jaf-block" data-af-frame={kind === "iter" ? "before" : "final"}>
        <CardView spec={desktop} alt={alt} className="jaf-view--d" base={BASE_D} />
        <CardView spec={mobile} alt={alt} className="jaf-view--m" base={BASE_M} />
        <div className="jaf-caption">
          <p className={`jaf-kicker${kind === "final" ? " jaf-kicker--final" : ""}`}>{kicker}</p>
          <p className="jaf-line" data-af-line="caption">
            {captionLine}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function AutofillFigure() {
  return (
    <div className="jaf">
      <div className="jaf-panel" id="af-panel">
        <FrameSurface
          kind="iter"
          kicker="Before"
          desktop={BEFORE_D}
          mobile={BEFORE_M}
          alt={BEFORE_ALT}
          captionLine="Imported fields tagged, but unclear which email was imported or how to save it."
        />

        <FrameSurface
          kind="final"
          kicker="Final"
          desktop={FINAL_D}
          mobile={FINAL_M}
          alt={FINAL_ALT}
          captionLine="Cleaner indication across imported fields and specifics, with defaults more clear. Prompting to save the imported email helps customers moving to the portal keep it ready for future orders."
        />
      </div>
    </div>
  );
}
