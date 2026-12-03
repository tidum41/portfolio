import type { CSSProperties } from "react";
import Image from "next/image";
import type { Rect, Shot } from "@/components/joola/v35/Frame";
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
    label: "Internal reason and decision last",
  },
];

const pct = (n: number, of: number) => `${(n / of) * 100}%`;
const zoneCenter = (z: Zone, viewH: number) => `${(((z.y + z.h / 2) / viewH) * 100).toFixed(2)}%`;

export default function RepPanelFigure({
  shot,
  d,
  at,
}: {
  shot: Shot;
  d: { readonly crop: Rect };
  at?: PortalLocation;
}) {
  const [cx, cy, cw, ch] = d.crop;
  const viewW = cw / 2;
  const viewH = ch / 2;

  return (
    <figure className={`jrp-surface${at ? " jrp-surface--at" : ""}`} data-rep-panel="true">
      {at ? <PortalPath at={at} width={{ d: 716 }} /> : null}
      <div className="jrp-stage">
        <div className="jrp-card">
          <div className="jrp-card__clip" style={{ aspectRatio: `${cw} / ${ch}` }}>
            <Image
              className="jrp-card__img"
              src={shot.src}
              alt={shot.alt}
              width={shot.w}
              height={shot.h}
              sizes="(max-width: 767px) 100vw, 444px"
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
            {ZONES.map((z) => (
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
            {ZONES.map((z) => (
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
          {ZONES.map((z, i) => (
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
