/**
 * BruinLease Before / After ledger + supporting survey stat.
 *
 * Desktop: step rail | Before | After. Each Before is its own warm chip that
 * hugs its text (scattered); every After sits in one continuous blue column
 * (one app). No wires, arrows, borders or dividers.
 * Below 768px the step label sits above its chips; Before/After stay side by side.
 */

type Step = { label: string; lines: { before: string; after: string }[] };

// \u00a0 keeps a two-word name together when a chip wraps.
const STEPS: Step[] = [
  {
    label: "Find",
    lines: [{ before: "Facebook groups, Reddit, Instagram", after: "UCLA email" }],
  },
  {
    label: "Compare",
    lines: [{ before: "Listings in different formats", after: "Structured format" }],
  },
  {
    label: "Verify",
    lines: [
      { before: "Apartment\u00a0reviews elsewhere", after: "Community reviews" },
      { before: "Official UCLA calendar elsewhere", after: "Filter by quarter" },
    ],
  },
  {
    label: "Reach out",
    lines: [{ before: "Separate apps", after: "In-app message" }],
  },
];

export default function ProcessFlowDiagram() {
  return (
    <div className="cs-flow-block">
      <div className="cs-flow" data-process-flow>
        <div className="cs-flow-heads">
          <p>Before</p>
          <p>After</p>
        </div>

        <ol className="cs-flow-steps">
          {STEPS.map((step) => (
            <li key={step.label} className="cs-flow-step">
              <p className="cs-flow-label">{step.label}</p>
              <ul className="cs-flow-lines">
                {step.lines.map((line) => (
                  <li key={line.after} className="cs-flow-line">
                    <p className="cs-flow-text cs-flow-before">{line.before}</p>
                    <p className="cs-flow-text cs-flow-after">{line.after}</p>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>

      <div className="cs-flow-stat">
        <p className="cs-flow-stat-num">55%</p>
        <p className="cs-flow-stat-line">
          checked the academic calendar by hand to see if a sublet fit their quarter
        </p>
        <p className="cs-flow-stat-source">Survey of 60 UCLA students</p>
      </div>
    </div>
  );
}
