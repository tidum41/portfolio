import type { CSSProperties } from "react";
import Image from "next/image";
import { FlowArrow } from "@/components/joola/v65/FlowArrow";
import { FigureCaption, type Rect, type Shot } from "@/components/joola/v35/Frame";
import { fileW, fileH } from "@/components/joola/v65/shot";
import BeforeClip from "@/components/joola/v80/BeforeClip";
import FigureZoom from "@/components/joola/v68/FigureZoom";
import "./upload-d1.css";

export type D1Outline = {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly rx: number;
};

export type D1View = {
  readonly crop: Rect;
  readonly outline?: D1Outline;
  /* t521: show the recorded Before clip (plays once in view; phones and reduced motion get its last frame) instead of the still. */
  readonly clip?: true;
};

export type D1Item = {
  readonly step: "Before" | "Final";
  readonly final?: true;
  readonly verdict?: string;
  readonly line?: string;
  readonly flow?: readonly string[];
  readonly shot: Shot;
  readonly d: D1View;
};

const pct = (n: number, of: number) => `${(n / of) * 100}%`;

/* The pair's desktop width; both visuals are laid out in it, so they share one scale. t513: the shared figure width, so
   these cards and captions line up with every other figure (was 728, which centred them 35px in from the rest). */
const BLOCK_W = 814; /* = DESKTOP_W. Frame.tsx is a client module, so this server component cannot read its constant. */

function D1Card({ shot, view }: { shot: Shot; view: D1View }) {
  const [cx, cy, cw, ch] = view.crop;
  const viewW = cw / 2;
  const viewH = ch / 2;
  return (
    <div
      className="ju-d1__card jf-frame__card"
      style={{ "--ju-w": `${BLOCK_W}px` } as CSSProperties}
    >
      {view.clip ? <BeforeClip /> : (
      <div className="ju-d1__clip" style={{ aspectRatio: `${cw} / ${ch}` }}>
        <Image
          className="ju-d1__img"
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
      )}
      {view.outline ? (
        <svg
          className="ju-d1__outline"
          data-d1-outline="true"
          aria-hidden="true"
          focusable="false"
          viewBox={`0 0 ${viewW} ${viewH}`}
          fill="none"
        >
          <rect
            x={view.outline.x}
            y={view.outline.y}
            width={view.outline.w}
            height={view.outline.h}
            rx={view.outline.rx}
            ry={view.outline.rx}
            fill="none"
            stroke="var(--ann-on-light)"
            strokeWidth={1.5}
            strokeDasharray="4 3"
            strokeLinecap="butt"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      ) : null}
    </div>
  );
}

export default function UploadD1Figure({
  items,
}: {
  items: readonly [D1Item, D1Item];
}) {
  return (
    <div className="ju-d1" data-upload-d1="true">
      {items.map((item) => {
        const isFinal = Boolean(item.final);
        const kicker = item.verdict ? `${item.step}: ${item.verdict}` : item.step;
        const name = item.line ? `${kicker}: ${item.line}` : kicker;
        const visual = (
          <div className="ju-d1__visual">
            <D1Card shot={item.shot} view={item.d} />
            {item.flow && item.flow.length > 0 ? (
              <ol
                className="ju-d1__flow"
                aria-label="Before upload flow"
                style={{ "--ju-cap-w": `${BLOCK_W}px` } as CSSProperties}
              >
                {item.flow.map((label, i) => (
                  <li key={label} className="ju-d1__node">
                    <div className="ju-d1__box"><span>{label}</span></div>
                    {i < item.flow!.length - 1 ? <FlowArrow dir="x" /> : null}
                  </li>
                ))}
              </ol>
            ) : null}
          </div>
        );
        return (
          <figure
            key={item.step}
            className="jf-frame ju-d1__surface"
            data-d1-surface={isFinal ? "final" : "iter"}
          >
            <div className="ju-d1__block" data-d1-frame={isFinal ? "final" : "before"}>
              <FigureZoom width={BLOCK_W} name={name}>{visual}</FigureZoom>
              {/* The caption starts on the card's left edge at every scale: the card fills the block (t513). */}
              <FigureCaption kicker={kicker} line={item.line} final={isFinal} />
            </div>
          </figure>
        );
      })}
    </div>
  );
}
