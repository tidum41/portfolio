import type { CSSProperties } from "react";
import { DiagramPanel, Node } from "@/components/joola/v32/Diagrams";
import { FlowArrow, FlowCorner, FlowWire } from "@/components/joola/v65/FlowArrow";

/*
 * v57 (Mudit t379u, t380u): the v32 old order flow, rebuilt in the current diagram style. Four boxes in order, the one
 * manual step in the accent, and a solid return path back to the buyer for stock and card questions. No time span bar
 * (t331u). Copy comes in as props from JoolaPartialBody; colours live in globals.css tokens.
 */
export function ProblemFlow(p: { label: string; loop: string; steps: readonly { title: string; sub: string; accent?: boolean }[] }) {
  return (
    <DiagramPanel label={p.label}>
      <div className="jd-flow">
        <div className="jd-flow__body">
          <div className="jd-flow__row">
            {p.steps.map((s, i) => (
              <div key={s.title} className="jd-flow__step">
                <Node title={s.title} sub={s.sub} tone={s.accent ? "accent" : undefined} />
                {i < p.steps.length - 1 ? (
                  <>
                    <FlowArrow dir="x" className="jd-flow__x" />
                    <FlowArrow dir="y" className="jd-flow__y" />
                  </>
                ) : null}
              </div>
            ))}
          </div>
          {/* t452 #5: one continuous wire built from fixed-size corner svgs and straight runs, so it cannot distort. */}
          <div className="jd-flow__loop jd-flow__loop--d">
            <FlowCorner kind="down-left" chev className="jd-flow__lp-l" />
            <FlowWire dir="x" className="jd-flow__lp-run" />
            <FlowCorner kind="down-right" className="jd-flow__lp-r" />
          </div>
          <div className="jd-flow__loop jd-flow__loop--m">
            <FlowCorner kind="side" className="jd-flow__lm-side" />
            <FlowArrow dir="x" free className="jd-flow__lm-top" />
            <FlowWire dir="x" className="jd-flow__lm-bot" />
          </div>
          <p className="jd-muted-label jd-flow__loop-label">{p.loop}</p>
        </div>
      </div>
    </DiagramPanel>
  );
}

/**
 * v57: where emailed orders stalled (deck #13), four plain boxes with no accent and no title.
 * t452 #10: with `total`, the four boxes are tied to one closing node (stems into one rail, one arrow down). Opt-in.
 */
export function StallPoints(p: { label: string; items: readonly { title: string }[]; cols?: 3; total?: string }) {
  const cls = `jd-stalls${p.cols === 3 ? " jd-stalls--3" : ""}${p.total ? " jd-stalls--tied" : ""}`;
  return (
    <DiagramPanel label={p.label}>
      <div className={p.total ? "jd-tie" : undefined}>
        <div className={cls}>
          {p.items.map((it, i) => (
            <div key={it.title} className="jd-stalls__cell" style={{ "--i": i } as CSSProperties}>
              <Node title={it.title} />
              {p.total ? <FlowWire dir="x" className="jd-tie__side" /> : null}
            </div>
          ))}
          {p.total ? (
            <>
              <div className="jd-tie__spine jd-tie__spine--a"><FlowWire dir="y" className="jd-tie__spine-line" /></div>
              <div className="jd-tie__spine jd-tie__spine--b"><FlowArrow dir="y" free className="jd-tie__spine-line" /></div>
            </>
          ) : null}
        </div>
        {p.total ? (
          <>
            <div className="jd-tie__rail">
              <FlowCorner kind="down-left" className="jd-tie__s" style={{ "--k": 0 } as CSSProperties} />
              <FlowCorner kind="stem" className="jd-tie__s" style={{ "--k": 1 } as CSSProperties} />
              <FlowCorner kind="stem" className="jd-tie__s" style={{ "--k": 2 } as CSSProperties} />
              <FlowCorner kind="down-right-out" className="jd-tie__s" style={{ "--k": 3 } as CSSProperties} />
              <FlowWire dir="x" className="jd-tie__run" />
              <FlowArrow dir="y" free className="jd-tie__drop" />
            </div>
            <div className="jd-tie__total"><Node title={p.total} /></div>
          </>
        ) : null}
      </div>
    </DiagramPanel>
  );
}
