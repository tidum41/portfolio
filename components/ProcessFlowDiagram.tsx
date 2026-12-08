import type { ReactNode } from "react";

/**
 * BruinLease Before / After flow, as a step ledger.
 *
 * Four numbered rows. Each row reads left to right: the step, what it took
 * before, and what it takes in BruinLease. Fills mark only the pain points
 * (warm) and the BruinLease steps (tint); everything else is plain text.
 * Desktop: step | before | arrow | after. Below 600px the step label sits on
 * its own line above two equal columns and the arrow is dropped, so the
 * figure stays a compact two-column table. Static: no hover, no motion.
 */

type Tone = "plain" | "pain" | "gain";

function Item({ tone = "plain", children }: { tone?: Tone; children: ReactNode }) {
  return <p className={`cs-flow-item cs-flow-item--${tone}`}>{children}</p>;
}

function Arrow() {
  return (
    <span className="cs-flow-arrow" aria-hidden="true">
      <svg width="14" height="10" viewBox="0 0 14 10" fill="none">
        <path d="M1 5H12.5M12.5 5L8.5 1M12.5 5L8.5 9" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

type Step = { n: number; label: string; before: ReactNode; after: ReactNode };

const STEPS: Step[] = [
  {
    n: 1,
    label: "Find a listing",
    before: <Item>Facebook groups, Reddit threads, Instagram stories, word of mouth</Item>,
    after: (
      <>
        <Item tone="gain">Sign up with a UCLA email</Item>
        <p className="cs-flow-note">Everyone is a verified student</p>
      </>
    ),
  },
  {
    n: 2,
    label: "Compare",
    before: <Item tone="pain">Compare listings in different formats</Item>,
    after: <Item tone="gain">Browse listings in structured format</Item>,
  },
  {
    n: 3,
    label: "Vet it",
    before: (
      <>
        <Item>Check if each listing is real</Item>
        <Item tone="pain">Ask the lister for missing details</Item>
        <Item tone="pain">Hunt for reviews elsewhere</Item>
      </>
    ),
    after: (
      <>
        <Item tone="gain">Filter by quarter</Item>
        <Item tone="gain">Read community reviews</Item>
      </>
    ),
  },
  {
    n: 4,
    label: "Reach out",
    before: <Item>Message across separate apps</Item>,
    after: <Item tone="gain">Message lister in app</Item>,
  },
];

export default function ProcessFlowDiagram() {
  return (
    <figure className="cs-figure">
      <div className="cs-flow" data-process-flow>
        <div className="cs-flow-row cs-flow-row--head">
          <p className="cs-flow-col-head cs-flow-before">
            <span className="cs-flow-col-title">Before</span>
            <span className="cs-flow-col-sub">Scattered across apps</span>
          </p>
          <p className="cs-flow-col-head cs-flow-after">
            <span className="cs-flow-col-title">After</span>
            <span className="cs-flow-col-sub">In BruinLease</span>
          </p>
        </div>
        <ol className="cs-flow-steps">
          {STEPS.map((s) => (
            <li key={s.n} className="cs-flow-row">
              <p className="cs-flow-step">
                <span className="cs-flow-step-n">{s.n}</span>
                <span className="cs-flow-step-label">{s.label}</span>
              </p>
              <div className="cs-flow-before">{s.before}</div>
              <Arrow />
              <div className="cs-flow-after">{s.after}</div>
            </li>
          ))}
        </ol>
        <div className="cs-flow-row cs-flow-row--outcome">
          <p className="cs-flow-outcome">Both end the same way: agree on the sublease.</p>
        </div>
      </div>
      <figcaption className="cs-figcaption">
        The same four steps, before and after BruinLease. Warm marks the pain points from research.
      </figcaption>
    </figure>
  );
}
