import "@/components/joola/v69/research.css";
import "@/components/joola/v57/flow-phone.css";
import { DiagramPanel, Node } from "@/components/joola/v32/Diagrams";
import { FlowArrow, FlowCorner, FlowCornerSide, FlowWire } from "@/components/joola/v65/FlowArrow";

/* The diagrams' width inside the 910px desktop column (910 minus the 32px frame pads). */
const FLOW_W = 846;

/*
 * v57 (Mudit t379u, t380u): the v32 old order flow, rebuilt in the current diagram style. Four boxes in order, the one
 * manual step in the accent, and a solid return path back to the buyer for stock and card questions. No time span bar
 * (t331u). Copy comes in as props from JoolaPartialBody; colours live in globals.css tokens.
 */
export function ProblemFlow(p: { label: string; loop: string; steps: readonly { title: string; sub: string; accent?: boolean }[] }) {
  /* t535u: phone stack. The return loop runs from the accent step (Rep) back up to the first step (Buyer), one wire piece per step. */
  const back = p.steps.findIndex((s) => s.accent);
  const phone = (
    <div className="jd-pf" data-align-card="">
      {p.steps.map((s, i) => (
        <div key={s.title} className="jd-pf__step">
          <Node title={s.title} sub={s.sub} tone={s.accent ? "accent" : undefined} />
          {i < p.steps.length - 1 ? <FlowArrow dir="y" /> : null}
          {back > 0 && i === 0 ? <><FlowCornerSide kind="up-left" className="jd-pf__lp-in" /><FlowWire dir="y" className="jd-pf__lp-a" /></> : null}
          {back > 0 && i > 0 && i < back ? <FlowWire dir="y" className="jd-pf__lp-b" /> : null}
          {back > 0 && i === back ? <><FlowWire dir="y" className="jd-pf__lp-c" /><FlowCornerSide kind="right-up" className="jd-pf__lp-out" /></> : null}
        </div>
      ))}
      <p className="jd-muted-label jd-pf__label">{p.loop}</p>
    </div>
  );
  return (
    <DiagramPanel label={p.label} zoom={FLOW_W} phone={phone}>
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

/** t505 (note 1): his three issues in one card, hairline rows, wired into the one place they all ended up, the email back-and-forth. */
export function StallPoints(p: { label: string; channel: string; items: readonly { title: string }[] }) {
  const phone = (
    <div className="jd-sf" data-align-card="">
      <div className="jd-sf__causes">
        <div className="jd-node jd-sf__card">
          {p.items.map((it) => <p key={it.title} className="jd-sf__row">{it.title}</p>)}
        </div>
        <FlowArrow dir="y" />
      </div>
      <Node title={p.channel} tone="accent" />
    </div>
  );
  return (
    <DiagramPanel label={p.label} zoom={FLOW_W} phone={phone}>
      <div className="jd-stalls-flow">
        <div className="jd-stalls-flow__causes">
          <div className="jd-node jd-stalls-flow__card">
            {p.items.map((it) => (
              <p key={it.title} className="jd-stalls-flow__row">{it.title}</p>
            ))}
          </div>
          <FlowArrow dir="x" />
        </div>
        <div className="jd-stalls-flow__sink">
          <Node title={p.channel} tone="accent" />
        </div>
      </div>
    </DiagramPanel>
  );
}
