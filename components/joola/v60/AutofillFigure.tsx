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
  "First version of the Review form. Ship to shows the account address with no tag. Customer PO and Requested ship date carry a From order form tag, and Cancel if not shipped by is empty. Send confirmation to carries one From your sheet tag, and orders@dickssportinggoods.com looks like the account emails, with no Add email control.";

const FINAL_ALT =
  "Final version. Every filled field says Autofilled from import, including Ship to, now West distribution center, and the cancel date Dec 12, 2026. In Send confirmation to, orders@dickssportinggoods.com is tagged Autofilled from import, the account emails are tagged Default, Add email is available, and a checkbox offers to save orders@dickssportinggoods.com to the account.";

const BEFORE_D: CardSpec = {
  src: "/images/joola/v62/af-before-d.webp",
  imgW: 1628,
  imgH: 660,
  viewW: 814,
  viewH: 330,
  fields: [
    { x: 410, y: 18, w: 205, h: 29, rx: 7 },
    { x: 19, y: 106, w: 250, h: 29, rx: 7 },
  ],
  emails: [{ x: 17, y: 194, w: 549, h: 119, rx: 12 }],
};

const BEFORE_M: CardSpec = {
  src: "/images/joola/v62/af-before-m.webp",
  imgW: 652,
  imgH: 1068,
  viewW: 326,
  viewH: 534,
  fields: [
    { x: 11, y: 98, w: 205, h: 29, rx: 7 },
    { x: 11, y: 186, w: 250, h: 29, rx: 7 },
  ],
  emails: [{ x: 10, y: 362, w: 292, h: 163, rx: 12 }],
};

const FINAL_D: CardSpec = {
  src: "/images/joola/v60/af-final-d.webp",
  imgW: 1628,
  imgH: 716,
  viewW: 814,
  viewH: 358,
  fields: [{ x: 16, y: 18, w: 782, h: 166, rx: 12 }],
  emails: [{ x: 16, y: 196, w: 726, h: 150, rx: 12 }],
};

const FINAL_M: CardSpec = {
  src: "/images/joola/v60/af-final-m.webp",
  imgW: 652,
  imgH: 1352,
  viewW: 326,
  viewH: 676,
  fields: [{ x: 9, y: 12, w: 308, h: 339, rx: 12 }],
  emails: [{ x: 9, y: 364, w: 294, h: 303, rx: 12 }],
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
          sizes="(max-width: 767px) 100vw, 814px"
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
          captionLine={
            <>
              Fields tagged, but with <span className="jaf-key">inconsistent wording</span> and unclear which email was imported.
            </>
          }
        />

        <FrameSurface
          kind="final"
          kicker="Final: Consistent tags and clear sources"
          desktop={FINAL_D}
          mobile={FINAL_M}
          alt={FINAL_ALT}
          captionLine={
            <>
              Every imported field <span className="jaf-key">shares one tag</span>; emails mark imported vs Default, with Add email and save-to-account.
            </>
          }
        />
      </div>
    </div>
  );
}
