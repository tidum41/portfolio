import type { CSSProperties } from "react";
import Image from "next/image";
import type { Rect, Shot } from "@/components/joola/v35/Frame";
import { fileW, fileH } from "@/components/joola/v65/shot";
import PortalPath, { type PortalLocation } from "@/components/joola/v63/PortalPath";
import "./rep-panel.css";

type Zone = {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly rx: number;
  readonly label: string;
};

/* Coordinates in 1x px of the 888x1220 crop (viewBox 444x610). */
const ZONES: readonly Zone[] = [
  {
    id: "context",
    x: 8,
    y: 68,
    w: 428,
    h: 263,
    rx: 10,
    label: "Credit gap, history, policy first",
  },
  {
    id: "lines",
    x: 8,
    y: 342,
    w: 428,
    h: 35,
    rx: 8,
    label: "Lines folded until needed",
  },
  {
    id: "decision",
    x: 8,
    y: 406,
    w: 428,
    h: 197,
    rx: 10,
    label: "Reason and decision last",
  },
];

/* The same three zones in the phone capture (panel-m, 340 x 788 css). */
const ZONES_M_BOX: Record<string, Pick<Zone, "x" | "y" | "w" | "h">> = {
  context: { x: 8, y: 66, w: 324, h: 290 },
  lines: { x: 8, y: 373, w: 324, h: 36 },
  decision: { x: 8, y: 440, w: 324, h: 340 },
};
const ZONES_M: readonly Zone[] = ZONES.map((z) => ({ ...z, ...ZONES_M_BOX[z.id] }));

const pct = (n: number, of: number) => `${(n / of) * 100}%`;
const zoneCenter = (z: Zone, viewH: number) => `${(((z.y + z.h / 2) / viewH) * 100).toFixed(2)}%`;

function Card({ shot, crop, zones, className }: { shot: Shot; crop: Rect; zones: readonly Zone[]; className: string }) {
  const [cx, cy, cw, ch] = crop;
  const viewW = cw / 2;
  const viewH = ch / 2;
  return (
    <div className={`jrp-card ${className}`}>
      <div className="jrp-card__clip" style={{ aspectRatio: `${cw} / ${ch}` }}>
        <Image
          className="jrp-card__img"
          src={shot.src}
          alt={shot.alt}
          width={fileW(shot)}
          height={fileH(shot)}
          unoptimized
          style={{
            width: pct(shot.w, cw),
            marginLeft: pct(-cx, cw),
            marginTop: pct(-cy, cw),
          }}
        />
      </div>
      <svg
        className="jrp-outlines"
        data-rep-outlines="true"
        aria-hidden="true"
        focusable="false"
        viewBox={`0 0 ${viewW} ${viewH}`}
        fill="none"
      >
        {zones.map((z) => (
          <line
            key={`lead-${z.id}`}
            className="jrp-lead"
            x1={0}
            x2={z.x}
            y1={z.y + z.h / 2}
            y2={z.y + z.h / 2}
            stroke="var(--ann-on-light)"
            strokeWidth={1.5}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {zones.map((z) => (
          <rect
            key={z.id}
            data-rep-outline={z.id}
            x={z.x}
            y={z.y}
            width={z.w}
            height={z.h}
            rx={z.rx}
            ry={z.rx}
            fill="none"
            stroke="var(--ann-on-light)"
            strokeWidth={1.5}
            strokeDasharray="4 3"
            strokeLinecap="butt"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      {zones.map((z, i) => (
        <span
          key={z.id}
          className="jrp-pin"
          data-rep-pin={z.id}
          aria-hidden="true"
          style={{ "--jrp-y": zoneCenter(z, viewH) } as CSSProperties}
        >
          <span className="jrp-num" data-n={i + 1} />
          <span className="jrp-pin__lead" />
        </span>
      ))}
    </div>
  );
}

export default function RepPanelFigure({
  shot,
  mShot,
  d,
  m,
  at,
}: {
  shot: Shot;
  mShot?: Shot;
  d: { readonly crop: Rect };
  m?: { readonly crop: Rect };
  at?: PortalLocation;
}) {
  const viewH = d.crop[3] / 2;

  return (
    <figure className={`jf-frame jrp-surface${at ? " jrp-surface--at" : ""}`} data-rep-panel="true">
      {at ? <PortalPath at={at} width={{ d: 716 }} /> : null}
      <div className="jrp-stage">
        <Card shot={shot} crop={d.crop} zones={ZONES} className={mShot ? "jrp-card--d" : ""} />
        {mShot && m ? <Card shot={mShot} crop={m.crop} zones={ZONES_M} className="jrp-card--m" /> : null}

        <ol className="jrp-rail" aria-label="Rep decision panel structure">
          {ZONES.map((z, i) => (
            <li
              key={z.id}
              className="jrp-callout"
              data-rep-callout={z.id}
              style={{ "--jrp-y": zoneCenter(z, viewH) } as CSSProperties}
            >
              <span className="jrp-callout__tick" aria-hidden="true" />
              <span className="jrp-num" data-n={i + 1} aria-hidden="true" />
              <span className="jrp-callout__label">{z.label}</span>
            </li>
          ))}
        </ol>
      </div>
    </figure>
  );
}
