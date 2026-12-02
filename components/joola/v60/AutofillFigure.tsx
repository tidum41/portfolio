"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Image from "next/image";
import "./autofill.css";

type Tab = "fields" | "emails";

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
  readonly fields: OutlineSpec;
  readonly emails: OutlineSpec;
};

const BEFORE_ALT =
  "First version of the Review form. Ship to shows the account address with no tag. Customer PO and Requested ship date carry a From order form tag, and Cancel if not shipped by is empty. Send confirmation to carries one From your sheet tag, and orders@dickssportinggoods.com looks like the account emails.";

const FINAL_ALT =
  "Final version. Every filled field says Autofilled from import, including Ship to, now West distribution center, and the cancel date Dec 12, 2026. In Send confirmation to, orders@dickssportinggoods.com is tagged Autofilled from import, the account emails are tagged Default, and a checkbox offers to save orders@dickssportinggoods.com to the account.";

const BEFORE_D: CardSpec = {
  src: "/images/joola/v60/af-before-d.webp",
  imgW: 1628,
  imgH: 660,
  viewW: 814,
  viewH: 330,
  fields: { x: 20.25, y: 20.25, w: 773.5, h: 159.5, rx: 11.75 },
  emails: { x: 20.25, y: 226.25, w: 251.58, h: 39.5, rx: 19.75 },
};

const BEFORE_M: CardSpec = {
  src: "/images/joola/v60/af-before-m.webp",
  imgW: 652,
  imgH: 1156,
  viewW: 326,
  viewH: 578,
  fields: { x: 12.25, y: 12.25, w: 301.5, h: 335.5, rx: 11.75 },
  emails: { x: 12.25, y: 394.25, w: 251.58, h: 39.5, rx: 19.75 },
};

const FINAL_D: CardSpec = {
  src: "/images/joola/v60/af-final-d.webp",
  imgW: 1628,
  imgH: 716,
  viewW: 814,
  viewH: 358,
  fields: { x: 20.25, y: 20.25, w: 773.5, h: 159.5, rx: 11.75 },
  emails: { x: 20.25, y: 226.25, w: 379.91, h: 39.5, rx: 19.75 },
};

const FINAL_M: CardSpec = {
  src: "/images/joola/v60/af-final-m.webp",
  imgW: 652,
  imgH: 1352,
  viewW: 326,
  viewH: 676,
  fields: { x: 12.25, y: 12.25, w: 301.5, h: 335.5, rx: 11.75 },
  emails: { x: 12.25, y: 394.25, w: 251.58, h: 57.5, rx: 19.75 },
};

function Outline({ viewW, viewH, rect, kind }: { viewW: number; viewH: number; rect: OutlineSpec; kind: Tab }) {
  return (
    <svg
      className={`jaf-outline jaf-st-${kind}`}
      data-af-outline={kind}
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${viewW} ${viewH}`}
      fill="none"
    >
      <rect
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
      <Outline viewW={spec.viewW} viewH={spec.viewH} rect={spec.fields} kind="fields" />
      <Outline viewW={spec.viewW} viewH={spec.viewH} rect={spec.emails} kind="emails" />
    </div>
  );
}

function FrameSurface({
  kind,
  kicker,
  desktop,
  mobile,
  alt,
  tab,
  fieldsLine,
  emailsLine,
}: {
  kind: "iter" | "final";
  kicker: string;
  desktop: CardSpec;
  mobile: CardSpec;
  alt: string;
  tab: Tab;
  fieldsLine: ReactNode;
  emailsLine: ReactNode;
}) {
  return (
    <div className={`jaf-surface jaf-surface--${kind}`} data-af-surface={kind}>
      <div className="jaf-block" data-af-frame={kind === "iter" ? "before" : "final"}>
        <CardView spec={desktop} alt={alt} className="jaf-view--d" />
        <CardView spec={mobile} alt={alt} className="jaf-view--m" />
        <div className="jaf-caption">
          <p className={`jaf-kicker${kind === "final" ? " jaf-kicker--final" : ""}`}>{kicker}</p>
          <div className="jaf-lines">
            <p className="jaf-line jaf-st-fields" data-af-line="fields" aria-hidden={tab !== "fields"}>
              {fieldsLine}
            </p>
            <p className="jaf-line jaf-st-emails" data-af-line="emails" aria-hidden={tab !== "emails"}>
              {emailsLine}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

const TABS: readonly { id: Tab; domId: string; label: string }[] = [
  { id: "fields", domId: "af-tab-fields", label: "Fields" },
  { id: "emails", domId: "af-tab-emails", label: "Emails" },
];

export default function AutofillFigure() {
  const [tab, setTab] = useState<Tab>("fields");
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(i: number, e: KeyboardEvent<HTMLButtonElement>) {
    let next: number | null = null;
    if (e.key === "ArrowRight") next = (i + 1) % TABS.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = TABS.length - 1;
    if (next === null) return;
    e.preventDefault();
    setTab(TABS[next].id);
    refs.current[next]?.focus();
  }

  return (
    <div className="jaf" data-tab={tab}>
      <div className="jaf-tabs" role="tablist" aria-label="Show the change in">
        {TABS.map((t, i) => {
          const selected = tab === t.id;
          return (
            <button
              key={t.id}
              ref={(el) => { refs.current[i] = el; }}
              type="button"
              role="tab"
              id={t.domId}
              className="jaf-tab"
              aria-controls="af-panel"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => setTab(t.id)}
              onKeyDown={(e) => onKeyDown(i, e)}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <div
        className="jaf-panel"
        role="tabpanel"
        id="af-panel"
        aria-labelledby={tab === "fields" ? "af-tab-fields" : "af-tab-emails"}
        tabIndex={0}
      >
        <FrameSurface
          kind="iter"
          kicker="Before"
          desktop={BEFORE_D}
          mobile={BEFORE_M}
          alt={BEFORE_ALT}
          tab={tab}
          fieldsLine={
            <>
              Only some fields are tagged, <span className="jaf-key">in different words</span>.
            </>
          }
          emailsLine={
            <>
              One tag covers the whole field, so <span className="jaf-key">the new email looks like the rest</span>.
            </>
          }
        />

        <FrameSurface
          kind="final"
          kicker="Final"
          desktop={FINAL_D}
          mobile={FINAL_M}
          alt={FINAL_ALT}
          tab={tab}
          fieldsLine={
            <>
              Every filled field <span className="jaf-key">carries the same tag</span>.
            </>
          }
          emailsLine={
            <>
              Each email <span className="jaf-key">names where it came from</span>.
            </>
          }
        />
      </div>
    </div>
  );
}
