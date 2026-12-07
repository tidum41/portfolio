import type { CSSProperties, ReactNode } from "react";

/**
 * BruinLease Before / After search flow.
 *
 * Two columns share one row grid, so each step sits level with its
 * counterpart. Every connector is a single straight stem on the column's
 * centre line: it stretches to the next row, so lines stay continuous when
 * one side has more nodes than the other. No forks, merges or hover states.
 * Both columns land on one shared outcome bar. Static, server-rendered.
 */

type Tone = "neutral" | "pain" | "gain";

function Node({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <p className={`cs-flow-node cs-flow-node--${tone}`}>{children}</p>;
}

function Link() {
  return (
    <span className="cs-flow-link" aria-hidden="true">
      <span className="cs-flow-stem" />
      <svg className="cs-flow-chevron" width="9" height="6" viewBox="0 0 9 6" fill="none">
        <path d="M1 1L4.5 4.5L8 1" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

const at = (col: 1 | 2, row: number): CSSProperties => ({ gridColumn: col, gridRow: row });

export default function ProcessFlowDiagram() {
  return (
    <figure className="cs-figure">
      <div className="cs-flow" data-process-flow>
        <div className="cs-flow-grid">
          {/* Before */}
          <p className="cs-flow-head" style={at(1, 1)}>
            <span className="cs-flow-head-title">Before</span>
            <span className="cs-flow-head-sub">Scattered across apps</span>
          </p>
          <div className="cs-flow-cell" style={at(1, 2)}>
            <div className="cs-flow-group cs-flow-sources">
              <Node>Facebook groups</Node>
              <Node>Reddit threads</Node>
              <Node>Instagram stories</Node>
              <Node>Word of mouth</Node>
            </div>
            <Link />
          </div>
          <div className="cs-flow-cell" style={at(1, 3)}>
            <div className="cs-flow-group">
              <Node tone="pain">Compare listings in different formats</Node>
            </div>
            <Link />
          </div>
          <div className="cs-flow-cell" style={at(1, 4)}>
            <div className="cs-flow-group">
              <Node>Check if each listing is real</Node>
              <Node tone="pain">Ask the lister for missing details</Node>
              <Node tone="pain">Hunt for reviews elsewhere</Node>
            </div>
            <Link />
          </div>
          <div className="cs-flow-cell" style={at(1, 5)}>
            <div className="cs-flow-group">
              <Node>Message across separate apps</Node>
            </div>
            <Link />
          </div>

          {/* After */}
          <p className="cs-flow-head" style={at(2, 1)}>
            <span className="cs-flow-head-title">After</span>
            <span className="cs-flow-head-sub">In BruinLease</span>
          </p>
          <div className="cs-flow-cell" style={at(2, 2)}>
            <div className="cs-flow-group">
              <Node tone="gain">Sign up with a UCLA email</Node>
              <p className="cs-flow-note">Everyone is a verified student</p>
            </div>
            <Link />
          </div>
          <div className="cs-flow-cell" style={at(2, 3)}>
            <div className="cs-flow-group">
              <Node tone="gain">Browse listings in structured format</Node>
            </div>
            <Link />
          </div>
          <div className="cs-flow-cell" style={at(2, 4)}>
            <div className="cs-flow-group">
              <Node tone="gain">Filter by quarter</Node>
              <Node tone="gain">Read community reviews</Node>
            </div>
            <Link />
          </div>
          <div className="cs-flow-cell" style={at(2, 5)}>
            <div className="cs-flow-group">
              <Node tone="gain">Message lister in app</Node>
            </div>
            <Link />
          </div>

          {/* Shared outcome */}
          <div className="cs-flow-outcome" style={{ gridColumn: "1 / -1", gridRow: 6 }}>
            <Node>Agree on the sublease</Node>
          </div>
        </div>
      </div>
      <figcaption className="cs-figcaption">
        The same search, before and after BruinLease. Warm steps are the pain points from research.
      </figcaption>
    </figure>
  );
}
