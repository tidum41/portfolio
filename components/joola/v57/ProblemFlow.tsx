import { DiagramPanel, Node } from "@/components/joola/v32/Diagrams";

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
            {p.steps.map((s) => <Node key={s.title} title={s.title} sub={s.sub} tone={s.accent ? "accent" : undefined} />)}
          </div>
          <div className="jd-flow__loop" />
          <p className="jd-muted-label jd-flow__loop-label">{p.loop}</p>
        </div>
      </div>
    </DiagramPanel>
  );
}

/** v57: where emailed orders stalled (deck #13), four plain boxes with no accent and no title. */
export function StallPoints(p: { label: string; items: readonly { title: string }[] }) {
  return (
    <DiagramPanel label={p.label}>
      <div className="jd-stalls">
        {p.items.map((it) => <Node key={it.title} title={it.title} />)}
      </div>
    </DiagramPanel>
  );
}
