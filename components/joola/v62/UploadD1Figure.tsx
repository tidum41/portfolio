import type { CSSProperties } from "react";
import Image from "next/image";
import type { Rect, Shot } from "@/components/joola/v35/Frame";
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
  readonly outline: D1Outline;
};

export type D1Item = {
  readonly step: "Before" | "Final";
  readonly final?: true;
  readonly verdict?: string;
  readonly line?: string;
  readonly shot: Shot;
  readonly d: D1View;
  readonly m?: D1View;
};

const pct = (n: number, of: number) => `${(n / of) * 100}%`;

function D1Card({
  shot,
  view,
  className,
}: {
  shot: Shot;
  view: D1View;
  className: string;
}) {
  const [cx, cy, cw, ch] = view.crop;
  const viewW = cw / 2;
  const viewH = ch / 2;
  const { x, y, w, h, rx } = view.outline;
  return (
    <div
      className={`ju-d1__card ${className}`}
      style={{ "--ju-w": `${viewW}px` } as CSSProperties}
    >
      <div className="ju-d1__clip" style={{ aspectRatio: `${cw} / ${ch}` }}>
        <Image
          className="ju-d1__img"
          src={shot.src}
          alt={shot.alt}
          width={shot.w}
          height={shot.h}
          sizes="(max-width: 767px) 100vw, 728px"
          style={{
            width: pct(shot.w, cw),
            marginLeft: pct(-cx, cw),
            marginTop: pct(-cy, cw),
          }}
        />
      </div>
      <svg
        className="ju-d1__outline"
        data-d1-outline="true"
        aria-hidden="true"
        focusable="false"
        viewBox={`0 0 ${viewW} ${viewH}`}
        fill="none"
      >
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          rx={rx}
          ry={rx}
          fill="none"
          stroke="var(--ann-on-light)"
          strokeWidth={1.5}
          strokeDasharray="4 3"
          strokeLinecap="butt"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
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
        return (
          <div
            key={item.step}
            className={`ju-d1__surface ju-d1__surface--${isFinal ? "final" : "iter"}`}
            data-d1-surface={isFinal ? "final" : "iter"}
          >
            <div className="ju-d1__block" data-d1-frame={isFinal ? "final" : "before"}>
              <D1Card
                shot={item.shot}
                view={item.d}
                className={item.m ? "ju-d1__view--d" : ""}
              />
              {item.m ? (
                <D1Card shot={item.shot} view={item.m} className="ju-d1__view--m" />
              ) : null}
              <div className="ju-d1__caption" style={{ "--ju-cap-w": `${item.d.crop[2] / 2}px` } as CSSProperties}>
                <p className={`ju-d1__kicker${isFinal ? " ju-d1__kicker--final" : ""}`}>
                  {kicker}
                </p>
                {item.line ? <p className="ju-d1__line">{item.line}</p> : null}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
