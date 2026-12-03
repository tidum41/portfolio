import type { ReactNode } from "react";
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

type CardSpec = {
  readonly src: string;
  readonly imgW: number;
  readonly imgH: number;
  readonly viewW: number;
  readonly viewH: number;
  readonly fields: readonly OutlineSpec[];
  readonly emails: readonly OutlineSpec[];
};

const BEFORE_ALT =
  "Before version of the Review form. Ship to shows Distribution center, 800 Alder Ave, truncated with (default) and no tag. Customer PO and Requested ship date carry an Autofilled from import tag, and Cancel if not shipped by is empty. Send confirmation to carries one From your sheet tag, and orders@dickssportinggoods.com looks identical to the account emails, with no Add email control or save option.";

const FINAL_ALT =
  "Final version of the Review form. Ship to shows Distribution center, 800 Alder Ave, truncated with (default) and no tag, while Customer PO, Requested ship date, and Cancel if not shipped by (Dec 12, 2026) carry Autofilled from import. In Send confirmation to, orders@dickssportinggoods.com is tagged Autofilled from import, account emails are tagged Default, Add email is available, and a checkbox offers to save orders@dickssportinggoods.com to account.";

/* t446: outlines sit about 7px clear of labels and field edges (they read as touching at 3-5px). */
const BEFORE_D: CardSpec = {
  src: "/images/joola/v63/af-before-d.webp",
  imgW: 1628,
  imgH: 628,
  viewW: 814,
  viewH: 314,
  fields: [
    { x: 406, y: 12, w: 393, h: 80, rx: 10 },
    { x: 14, y: 100, w: 391, h: 80, rx: 10 },
  ],
  emails: [{ x: 14, y: 188, w: 549, h: 110, rx: 10 }],
};

const BEFORE_M: CardSpec = {
  src: "/images/joola/v64/af-before-m3.webp",
  imgW: 652,
  imgH: 1048,
  viewW: 326,
  viewH: 524,
  fields: [
    { x: 4, y: 95, w: 318, h: 78, rx: 10 },
    { x: 4, y: 179, w: 318, h: 96, rx: 10 },
  ],
  emails: [{ x: 4, y: 368, w: 318, h: 144, rx: 10 }],
};

const FINAL_D: CardSpec = {
  src: "/images/joola/v63/af-final-d.webp",
  imgW: 1628,
  imgH: 696,
  viewW: 814,
  viewH: 348,
  fields: [
    { x: 406, y: 12, w: 393, h: 80, rx: 10 },
    { x: 14, y: 100, w: 391, h: 80, rx: 10 },
  ],
  emails: [
    { x: 14, y: 249, w: 394, h: 48, rx: 24 },
    { x: 14, y: 300, w: 346, h: 30, rx: 6 },
  ],
};

const FINAL_M: CardSpec = {
  src: "/images/joola/v64/af-final-m3.webp",
  imgW: 652,
  imgH: 1356,
  viewW: 326,
  viewH: 678,
  fields: [
    { x: 4, y: 95, w: 318, h: 78, rx: 10 },
    { x: 4, y: 179, w: 318, h: 96, rx: 10 },
  ],
  emails: [
    { x: 4, y: 518, w: 266, h: 60, rx: 18 },
    { x: 4, y: 623, w: 318, h: 42, rx: 8 },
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

function CardView({ spec, alt, className }: { spec: CardSpec; alt: string; className: string }) {
  return (
    <div className={`jaf-card ${className}`}>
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
        <CardView spec={desktop} alt={alt} className="jaf-view--d" />
        <CardView spec={mobile} alt={alt} className="jaf-view--m" />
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
          kicker="Final: Consistent tags and clear sources"
          desktop={FINAL_D}
          mobile={FINAL_M}
          alt={FINAL_ALT}
          captionLine="Cleaner indication across imported fields and specifics, with defaults more clear. Prompting to save the imported email helps customers moving to the portal keep it ready for future orders."
        />
      </div>
    </div>
  );
}
