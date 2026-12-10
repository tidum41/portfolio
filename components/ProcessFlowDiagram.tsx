import type { ReactNode } from "react";
import ReviewSources from "@/components/ReviewSources";

/**
 * BruinLease Before / After table + supporting survey stat.
 *
 * One grid, three columns everywhere: step | Before | After.
 * Each step is a stack of lines; each line is one Before cell and the After
 * cell that fixes it, side by side and equal height. Every Before line has an
 * After cell, so no column is ever left blank.
 * Two fills only: warm = research pain point (keyed in the Before head),
 * blue = BruinLease. No arrows, borders or dividers; steps are separated by space.
 * Below 768px the step label sits above its lines; Before/After stay side by side.
 */

type Line = {
  before: ReactNode;
  pain?: boolean;
  after?: ReactNode;
  /** Secondary content inside the After cell (e.g. the verified-student note). */
  afterExtra?: ReactNode;
  /** Line carries the review logos: inside the After cell from 768px up, and
   *  below 768px as a full-width strip under the pair (the half-width cell is
   *  too narrow to keep them legible on one line). CSS shows one or the other. */
  sources?: boolean;
};

type Step = { n: number; label: string; lines: Line[] };

const STEPS: Step[] = [
  {
    n: 1,
    label: "Find a listing",
    lines: [
      {
        before: "Facebook groups, Reddit threads, Instagram stories, word of mouth",
        after: "Sign up with a UCLA email",
        afterExtra: <span className="cs-flow-note">Everyone is a verified student</span>,
      },
    ],
  },
  {
    n: 2,
    label: "Compare",
    lines: [
      {
        before: "Compare listings in different formats",
        pain: true,
        after: "Browse listings in structured format",
      },
    ],
  },
  {
    n: 3,
    label: "Vet it",
    // Every Before line has a fix. The last two reuse existing After copy: the
    // verified-student note from step 1 and the structured format from step 2.
    lines: [
      {
        before: "Hunt for reviews elsewhere",
        pain: true,
        after: "Read community reviews",
        sources: true,
      },
      { before: "Check academic calendar dates", pain: true, after: "Filter by quarter" },
      { before: "Check if each listing is real", after: "Everyone is a verified student" },
      {
        before: "Ask the lister for missing details",
        pain: true,
        after: "Browse listings in structured format",
      },
    ],
  },
  {
    n: 4,
    label: "Reach out",
    lines: [{ before: "Message across separate apps", after: "Message lister in app" }],
  },
];

export default function ProcessFlowDiagram() {
  return (
    <div className="cs-flow-block">
      <div className="cs-flow" data-process-flow>
        <div className="cs-flow-row cs-flow-row--head">
          <div className="cs-flow-lines">
            <div className="cs-flow-line">
              <div className="cs-flow-head">
                <p className="cs-flow-head-title">Before</p>
                <p className="cs-flow-head-sub">Scattered across apps</p>
              </div>
              <div className="cs-flow-head">
                <p className="cs-flow-head-title">After</p>
                <p className="cs-flow-head-sub">In BruinLease</p>
              </div>
              {/* Key for the warm fill, under the Before head (full width on mobile). */}
              <p className="cs-flow-legend">
                <span className="cs-flow-swatch" aria-hidden="true" />
                Research pain points
              </p>
            </div>
          </div>
        </div>

        <ol className="cs-flow-steps">
          {STEPS.map((step) => (
            <li key={step.n} className="cs-flow-row">
              <p className="cs-flow-step">
                <span className="cs-flow-step-n">{step.n}</span>
                <span className="cs-flow-step-label">{step.label}</span>
              </p>
              <div className="cs-flow-lines">
                {step.lines.map((line, i) => (
                  <div key={i} className="cs-flow-line">
                    <div className={`cs-flow-cell${line.pain ? " cs-flow-cell--pain" : ""}`}>
                      <p className="cs-flow-text">{line.before}</p>
                    </div>
                    {line.after ? (
                      <div
                        className={`cs-flow-cell cs-flow-cell--after${line.sources ? " cs-flow-cell--sources" : ""}`}
                      >
                        <p className="cs-flow-text">{line.after}</p>
                        {line.afterExtra}
                        {line.sources ? <ReviewSources /> : null}
                      </div>
                    ) : null}
                    {line.sources ? (
                      <div className="cs-flow-sources-row">
                        <ReviewSources />
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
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
