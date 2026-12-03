import type { CSSProperties } from "react";
import Image from "next/image";
import { FlowArrow } from "@/components/joola/v65/FlowArrow";
import type { Rect, Shot } from "@/components/joola/v35/Frame";
import { fileW, fileH } from "@/components/joola/v65/shot";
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
};

export type D1Item = {
  readonly step: "Before" | "Final";
  readonly final?: true;
  readonly verdict?: string;
  readonly line?: string;
  readonly flow?: readonly string[];
  readonly shot: Shot;
  readonly mShot?: Shot;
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
                <D1Card shot={item.mShot ?? item.shot} view={item.m} className="ju-d1__view--m" />
              ) : null}
              {item.flow && item.flow.length > 0 ? (
                <ol
                  className="ju-d1__flow"
                  aria-label="Before upload flow"
                  style={{ "--ju-cap-w": `${item.d.crop[2] / 2}px` } as CSSProperties}
                >
                  {item.flow.map((label, i) => (
                    <li key={label} className="ju-d1__node">
                      <span>{label}</span>
                      {i < item.flow!.length - 1 ? (
                        <>
                          <FlowArrow dir="x" className="ju-d1__arrow-x" />
                          <FlowArrow dir="y" className="ju-d1__arrow-y" />
                        </>
                      ) : null}
                    </li>
                  ))}
                </ol>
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
