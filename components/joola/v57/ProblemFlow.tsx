import "@/components/joola/v69/research.css";
import { DiagramPanel, Node } from "@/components/joola/v32/Diagrams";
import { FlowArrow, FlowCorner, FlowWire } from "@/components/joola/v65/FlowArrow";

/* The diagrams' width inside the 910px desktop column (910 minus the 32px frame pads). */
const FLOW_W = 846;

/*
 * v57 (Mudit t379u, t380u): the v32 old order flow, rebuilt in the current diagram style. Four boxes in order, the one
 * manual step in the accent, and a solid return path back to the buyer for stock and card questions. No time span bar
 * (t331u). Copy comes in as props from JoolaPartialBody; colours live in globals.css tokens.
 */
export function ProblemFlow(p: { label: string; loop: string; steps: readonly { title: string; sub: string; accent?: boolean }[] }) {
  return (
    <DiagramPanel label={p.label} zoom={FLOW_W}>
      <div className="jd-flow">
        <div className="jd-flow__body">
          <div className="jd-flow__row">
            {p.steps.map((s, i) => (
              <div key={s.title} className="jd-flow__step">
                <Node title={s.title} sub={s.sub} tone={s.accent ? "accent" : undefined} />
                {i < p.steps.length - 1 ? <FlowArrow dir="x" className="jd-flow__x" /> : null}
              </div>
            ))}
          </div>
          {/* t452 #5: one continuous wire built from fixed-size corner svgs and straight runs, so it cannot distort. */}
          <div className="jd-flow__loop">
            <FlowCorner kind="down-left" chev className="jd-flow__lp-l" />
            <FlowWire dir="x" className="jd-flow__lp-run" />
            <FlowCorner kind="down-right" className="jd-flow__lp-r" />
          </div>
          <p className="jd-muted-label jd-flow__loop-label">{p.loop}</p>
        </div>
      </div>
    </DiagramPanel>
  );
}

/** t466: the email back-and-forth as one Node-styled box (same chrome as the Problem flow's Email step) holding the three issues that travel through it. */
export function StallPoints(p: { label: string; channel: string; items: readonly { title: string }[] }) {
  return (
    <DiagramPanel label={p.label} zoom={FLOW_W}>
      <div className="jd-thread__stage">
        <p className="jd-thread__title">{p.channel}</p>
        <div className="jd-thread__stack">
          <span className="jd-thread__peek jd-thread__peek--2" />
          <span className="jd-thread__peek jd-thread__peek--1" />
          <div className="jd-thread__card">
            <svg className="jd-thread__reply" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5.5 3 2 6.5 5.5 10" /><path d="M2 6.5h6a4 4 0 0 1 4 4V11" /></svg>
            {p.items.map((it) => (
              <div key={it.title} className="jd-thread__row">
                <span className="jd-thread__avatar" />
                <span className="jd-thread__bars"><i /><i /></span>
              </div>
            ))}
          </div>
        </div>
        {p.items.map((it, i) => (
          <p key={it.title} className={`jd-thread__call jd-thread__call--${i + 1}`}>{it.title}</p>
        ))}
      </div>
    </DiagramPanel>
  );
}
