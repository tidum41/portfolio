import type { CSSProperties } from "react";
import Image from "next/image";
import { AnnOutlineRects, FigureCaption, type Rect, type Shot } from "@/components/joola/v35/Frame";
import { fileW, fileH } from "@/components/joola/v65/shot";
import FigureZoom from "@/components/joola/v68/FigureZoom";
import "./rep-panel.css";

type Zone = {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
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
    label: "Credit gap, history, policy first",
  },
  {
    id: "lines",
    x: 8,
    y: 342,
    w: 428,
    h: 35,
    label: "Lines folded until needed",
  },
  {
    id: "decision",
    x: 8,
    y: 406,
    w: 428,
    h: 197,
    label: "Reason and decision last",
  },
];

/* The card's desktop width (rep-panel.css); its svg sits inside the 1px edge. */
const CARD_W = 444;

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
        <AnnOutlineRects viewW={viewW} cssW={CARD_W - 2} rects={zones.map((z) => ({ x: z.x, y: z.y, w: z.w, h: z.h, data: { "data-rep-outline": z.id } }))} />
      </svg>
    </div>
  );
}

/* The card (444) and its right rail (272), laid out once and scaled as one visual below that (t462u). */
const STAGE_W = 716;

/* t521 (Mudit t521u): Decision 3 gets a Before. Before = his deck #44 frame A ("facts in a grey box"), rendered from the
   prototype's rppanel=loose; Final = rppanel=decision. Both use this one stage so the two cards share x, width and scale,
   and the eye compares them top to bottom. The Before carries no marks: the Final's three labels name what changed. */
export default function RepPanelFigure({
  shot,
  d,
  zones = ZONES,
  kicker,
  final,
  name = "Rep decision panel, annotated",
}: {
  shot: Shot;
  d: { readonly crop: Rect };
  zones?: readonly Zone[];
  kicker?: string;
  final?: boolean;
  name?: string;
}) {
  const viewH = d.crop[3] / 2;

  return (
    <figure className="jf-frame jrp-surface" data-rep-panel="true" data-rep-step={kicker?.toLowerCase()}>
      <FigureZoom width={STAGE_W} name={name}>
        <div className="jrp-stage">
          <Card shot={shot} crop={d.crop} zones={zones} />

          <ol className="jrp-rail" aria-label={zones.length ? "Rep decision panel structure" : undefined} aria-hidden={zones.length ? undefined : true}>
            {zones.map((z) => (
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
      <FigureCaption kicker={kicker} final={final} />
    </figure>
  );
}
