/**
 * BruinLease Before / After ledger + supporting survey stat.
 *
 * Desktop: step rail | Before | After. Each Before is its own warm chip that
 * hugs its text (scattered); each After is its own blue chip, all one width, on
 * the same row and at the same height as its Before. No wires or dividers.
 * Verify happens off-platform: its Before chips are dashed with an external-link
 * glyph.
 * Below 768px the step label sits above its chips; Before/After stay side by side.
 */

type Step = {
  label: string;
  /** Marks the step as done off-platform and captions it. */
  offPlatformTag?: string;
  lines: { before: string; after: string }[];
};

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
    offPlatformTag: "Leave the listing to check",
    lines: [
      { before: "Apartment reviews", after: "Community reviews" },
      { before: "Official UCLA calendar", after: "Filter by quarter" },
    ],
  },
  {
    label: "Reach out",
    lines: [{ before: "Separate apps", after: "In-app message" }],
  },
];

/** The last word and the glyph never split across lines. */
function OffPlatformText({ text }: { text: string }) {
  const cut = text.lastIndexOf(" ") + 1;
  return (
    <>
      {text.slice(0, cut)}
      <span className="cs-flow-off-tail">
        {text.slice(cut)}
        <svg className="cs-flow-off-icon" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
          <path d="M3 9l6-6M4 3h5v5" />
        </svg>
      </span>
    </>
  );
}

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
              <div>
                <p className="cs-flow-label">{step.label}</p>
                {step.offPlatformTag && <p className="cs-flow-tag">{step.offPlatformTag}</p>}
              </div>
              <ul className="cs-flow-lines">
                {step.lines.map((line) => (
                  <li key={line.after} className="cs-flow-line">
                    {step.offPlatformTag ? (
                      <p className="cs-flow-text cs-flow-before cs-flow-off">
                        <OffPlatformText text={line.before} />
                      </p>
                    ) : (
                      <p className="cs-flow-text cs-flow-before">{line.before}</p>
                    )}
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
