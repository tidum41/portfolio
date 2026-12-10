import type { ReactNode } from "react";
import ReviewSources from "@/components/ReviewSources";

/**
 * BruinLease Before / After flow + supporting survey stat.
 *
 * Four numbered rows separated by spacing (no horizontal dividers). Each row
 * reads left to right: step | before | arrow | after. Row 3 ("Vet it") uses
 * per-line grid placement so paired Before/After items align on the same line.
 * Below 600px the step label sits above two equal columns and arrows drop.
 * Static: no hover, no motion, no borders.
 */

type Tone = "plain" | "pain" | "gain";

function Item({ tone = "plain", children }: { tone?: Tone; children: ReactNode }) {
  return <p className={`cs-flow-item cs-flow-item--${tone}`}>{children}</p>;
}

function Arrow({ className }: { className?: string }) {
  return (
    <span className={className ? `cs-flow-arrow ${className}` : "cs-flow-arrow"} aria-hidden="true">
      <svg width="14" height="10" viewBox="0 0 14 10" fill="none">
        <path
          d="M1 5H12.5M12.5 5L8.5 1M12.5 5L8.5 9"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export default function ProcessFlowDiagram() {
  return (
    <div className="cs-flow-block">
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
          <li className="cs-flow-row">
            <p className="cs-flow-step">
              <span className="cs-flow-step-n">1</span>
              <span className="cs-flow-step-label">Find a listing</span>
            </p>
            <div className="cs-flow-before">
              <Item>Facebook groups, Reddit threads, Instagram stories, word of mouth</Item>
            </div>
            <Arrow />
            <div className="cs-flow-after">
              <Item tone="gain">Sign up with a UCLA email</Item>
              <p className="cs-flow-note">Everyone is a verified student</p>
            </div>
          </li>

          <li className="cs-flow-row">
            <p className="cs-flow-step">
              <span className="cs-flow-step-n">2</span>
              <span className="cs-flow-step-label">Compare</span>
            </p>
            <div className="cs-flow-before">
              <Item tone="pain">Compare listings in different formats</Item>
            </div>
            <Arrow />
            <div className="cs-flow-after">
              <Item tone="gain">Browse listings in structured format</Item>
            </div>
          </li>

          <li className="cs-flow-row cs-flow-row--paired">
            <p className="cs-flow-step">
              <span className="cs-flow-step-n">3</span>
              <span className="cs-flow-step-label">Vet it</span>
            </p>
            <div className="cs-flow-before cs-flow-pair-1">
              <Item>Check if each listing is real</Item>
            </div>
            <div className="cs-flow-before cs-flow-pair-2">
              <Item tone="pain">Ask the lister for missing details</Item>
            </div>
            <div className="cs-flow-before cs-flow-pair-3">
              <Item tone="pain">Hunt for reviews elsewhere</Item>
            </div>
            <Arrow className="cs-flow-pair-3" />
            <div className="cs-flow-after cs-flow-pair-3">
              <div className="cs-flow-item cs-flow-item--gain cs-flow-item--sources">
                <p className="cs-flow-item-label">Read community reviews</p>
                <ReviewSources />
              </div>
            </div>
            <div className="cs-flow-before cs-flow-pair-4">
              <Item tone="pain">Check academic calendar dates</Item>
            </div>
            <Arrow className="cs-flow-pair-4" />
            <div className="cs-flow-after cs-flow-pair-4">
              <Item tone="gain">Filter by quarter</Item>
            </div>
          </li>

          <li className="cs-flow-row">
            <p className="cs-flow-step">
              <span className="cs-flow-step-n">4</span>
              <span className="cs-flow-step-label">Reach out</span>
            </p>
            <div className="cs-flow-before">
              <Item>Message across separate apps</Item>
            </div>
            <Arrow />
            <div className="cs-flow-after">
              <Item tone="gain">Message lister in app</Item>
            </div>
          </li>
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
