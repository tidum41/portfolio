import type { CSSProperties } from "react";

function Chevron() {
  return (
    <svg className="cs-flow-chevron" width="9" height="6" viewBox="0 0 9 6" fill="none">
      <path
        d="M1 1.25L4.5 4.75L8 1.25"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DownArrow({ className = "" }: { className?: string }) {
  return (
    <div className={`cs-flow-conn ${className}`.trim()} aria-hidden="true">
      <span className="cs-flow-stem" />
      <Chevron />
    </div>
  );
}

function ForkConnector({ className = "" }: { className?: string }) {
  return (
    <div className={`cs-flow-fork ${className}`.trim()} aria-hidden="true">
      <span className="cs-flow-fork-stem" />
      <span className="cs-flow-fork-arms" />
      <span className="cs-flow-fork-chevs">
        <Chevron />
        <Chevron />
      </span>
    </div>
  );
}

function MergeConnector() {
  return (
    <div className="cs-flow-merge" aria-hidden="true">
      <span className="cs-flow-merge-arms" />
      <span className="cs-flow-merge-stem" />
      <Chevron />
    </div>
  );
}

function SkipConnector() {
  return (
    <div className="cs-flow-skip-conn" aria-hidden="true">
      <span className="cs-flow-skip-line" />
      <ForkConnector className="cs-flow-fork--from-skip" />
    </div>
  );
}

const rowStyle = (row: number): CSSProperties => ({ "--flow-row": row } as CSSProperties);

export default function ProcessFlowDiagram() {
  return (
    <figure className="cs-figure">
      <div className="cs-flow" data-process-flow>
        <div className="cs-flow-grid">
          {/* ── Before column ──────────────────────────────────── */}
          <p className="cs-flow-head cs-flow-col--before" style={rowStyle(1)}>
            <span className="cs-flow-head-title">Before</span>{" "}
            <span className="cs-flow-head-sub">Scattered across apps</span>
          </p>

          <div className="cs-flow-cell cs-flow-col--before" style={rowStyle(2)}>
            <div className="cs-flow-step cs-flow-sources">
              <div className="cs-flow-node">Facebook groups</div>
              <div className="cs-flow-node">Reddit threads</div>
              <div className="cs-flow-node">Instagram stories</div>
              <div className="cs-flow-node">Word of mouth</div>
            </div>
            <DownArrow />
          </div>

          <div className="cs-flow-cell cs-flow-col--before" style={rowStyle(3)}>
            <div className="cs-flow-step">
              <div className="cs-flow-node cs-flow-node--pain">
                Compare listings in different formats
              </div>
            </div>
            <DownArrow />
          </div>

          <div className="cs-flow-cell cs-flow-col--before" style={rowStyle(4)}>
            <div className="cs-flow-step">
              <div className="cs-flow-node">Check if each listing is real</div>
            </div>
            <ForkConnector />
          </div>

          <div className="cs-flow-cell cs-flow-col--before" style={rowStyle(5)}>
            <div className="cs-flow-step cs-flow-pair">
              <div className="cs-flow-node cs-flow-node--pain">
                Ask the lister for missing details
              </div>
              <div className="cs-flow-node cs-flow-node--pain">
                Hunt for reviews elsewhere
              </div>
            </div>
            <MergeConnector />
          </div>

          <div className="cs-flow-cell cs-flow-col--before" style={rowStyle(6)}>
            <div className="cs-flow-step">
              <div className="cs-flow-node">Message across separate apps</div>
            </div>
            <DownArrow />
          </div>

          <div className="cs-flow-cell cs-flow-col--before cs-flow-cell--last" style={rowStyle(7)}>
            <div className="cs-flow-step">
              <div className="cs-flow-node">Agree on the sublease</div>
            </div>
          </div>

          {/* ── After column ───────────────────────────────────── */}
          <p className="cs-flow-head cs-flow-col--after" style={rowStyle(1)}>
            <span className="cs-flow-head-title">After</span>{" "}
            <span className="cs-flow-head-sub">In BruinLease</span>
          </p>

          <div className="cs-flow-cell cs-flow-col--after" style={rowStyle(2)}>
            <div className="cs-flow-step cs-flow-step--stack">
              <div className="cs-flow-node cs-flow-node--gain">
                Sign up with a UCLA email
              </div>
              <p className="cs-flow-sub">Everyone is a verified student</p>
            </div>
            <DownArrow />
          </div>

          <div className="cs-flow-cell cs-flow-col--after cs-flow-cell--pre-skip" style={rowStyle(3)}>
            <div className="cs-flow-step">
              <div className="cs-flow-node cs-flow-node--gain">
                Browse listings in structured format
              </div>
            </div>
            <DownArrow className="cs-flow-only-desktop" />
            <ForkConnector className="cs-flow-only-mobile" />
          </div>

          <div className="cs-flow-cell cs-flow-col--after cs-flow-cell--skip" style={rowStyle(4)} aria-hidden="true">
            <SkipConnector />
          </div>

          <div className="cs-flow-cell cs-flow-col--after" style={rowStyle(5)}>
            <div className="cs-flow-step cs-flow-pair">
              <div className="cs-flow-node cs-flow-node--gain">Filter by quarter</div>
              <div className="cs-flow-node cs-flow-node--gain">Read community reviews</div>
            </div>
            <MergeConnector />
          </div>

          <div className="cs-flow-cell cs-flow-col--after" style={rowStyle(6)}>
            <div className="cs-flow-step">
              <div className="cs-flow-node cs-flow-node--gain">Message lister in app</div>
            </div>
            <DownArrow />
          </div>

          <div className="cs-flow-cell cs-flow-col--after cs-flow-cell--last" style={rowStyle(7)}>
            <div className="cs-flow-step">
              <div className="cs-flow-node cs-flow-node--gain">Agree on the sublease</div>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="cs-figcaption">
        The same search, before and after BruinLease.
      </figcaption>
    </figure>
  );
}
