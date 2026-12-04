import type { CSSProperties } from "react";
import Image from "next/image";
import type { Rect, Shot } from "@/components/joola/v35/Frame";
import { fileW, fileH } from "@/components/joola/v65/shot";
import FigureZoom from "@/components/joola/v68/FigureZoom";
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

const pct = (n: number, of: number) => `${(n / of) * 100}%`;
const zoneCenter = (z: Zone, viewH: number) => `${(((z.y + z.h / 2) / viewH) * 100).toFixed(2)}%`;

function Card({ shot, crop, zones }: { shot: Shot; crop: Rect; zones: readonly Zone[] }) {
  const [cx, cy, cw, ch] = crop;
  const viewW = cw / 2;
  const viewH = ch / 2;
  return (
    <div className="jrp-card">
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
    </div>
  );
}

/* The card (444) and its right rail (272), laid out once and scaled as one visual below that (t462u). */
const STAGE_W = 716;

export default function RepPanelFigure({ shot, d }: { shot: Shot; d: { readonly crop: Rect } }) {
  const viewH = d.crop[3] / 2;

  return (
    <figure className="jf-frame jrp-surface" data-rep-panel="true">
      <FigureZoom width={STAGE_W} name="Rep decision panel, annotated">
        <div className="jrp-stage">
          <Card shot={shot} crop={d.crop} zones={ZONES} />

          <ol className="jrp-rail" aria-label="Rep decision panel structure">
            {ZONES.map((z) => (
              <li
                key={z.id}
                className="jrp-callout"
                data-rep-callout={z.id}
                style={{ "--jrp-y": zoneCenter(z, viewH) } as CSSProperties}
              >
                <span className="jrp-callout__tick" aria-hidden="true" />
                <span className="jrp-callout__label">{z.label}</span>
              </li>
            ))}
          </ol>
        </div>
      </FigureZoom>
    </figure>
  );
}
