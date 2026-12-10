import { BruinwalkLogo, RedditLogo, YelpLogo } from "@/components/ReviewSources";

/**
 * BruinLease Decision 2: concept for how reviews reach a listing.
 *
 * Three sources -> one review agent (four steps) -> a cited pros/cons summary
 * on the listing. The summary content is an illustrative example, not real
 * reviews of a real property. Blue = BruinLease, as in the Before/After table.
 * No borders, dividers or arrowheads; the soft lines only show the routing.
 */

const SOURCES = [YelpLogo, BruinwalkLogo, RedditLogo];

const STEPS = [
  { title: "Match the listing", detail: "By address or building name, plus the landlord or property manager" },
  { title: "Filter and dedupe", detail: "Drop stale, off-topic and repeated posts across all three" },
  { title: "Weight by recency", detail: "Newer reviews count for more, since management can change" },
  { title: "Cite sources", detail: "Every point links back to the review it came from" },
];

const SUMMARY = [
  {
    label: "Pros",
    points: [
      { text: "Repairs get handled quickly", sources: "Yelp, Bruinwalk" },
      { text: "Short walk to campus", sources: "Reddit" },
    ],
  },
  {
    label: "Cons",
    points: [
      { text: "Street noise on weekends", sources: "Reddit, Yelp" },
      { text: "Deposits are slow to come back", sources: "Bruinwalk" },
    ],
  },
];

export default function ReviewAgentPipeline() {
  return (
    <figure
      className="cs-rap"
      aria-label="Concept: reviews from Yelp, Bruinwalk and Reddit go to a review agent, which matches them to a listing and shows a cited summary on it"
    >
      <ul className="cs-rap-sources">
        {SOURCES.map((Logo, i) => (
          <li key={i} className="cs-rap-source">
            <span className="cs-rap-logo">
              <Logo />
            </span>
          </li>
        ))}
      </ul>

      {/* Three sources merge into one. x positions = centres of the three columns. */}
      <svg className="cs-rap-link" viewBox="0 0 600 32" preserveAspectRatio="none" aria-hidden="true">
        <path d="M100 0 C100 20 300 12 300 32" />
        <path d="M300 0 V32" />
        <path d="M500 0 C500 20 300 12 300 32" />
      </svg>

      <div className="cs-rap-agent">
        <p className="cs-rap-title">Review agent</p>
        <p className="cs-rap-sub">Sorts reviews from all three based on the posted listing</p>
        <ol className="cs-rap-steps">
          {STEPS.map((step, i) => (
            <li key={step.title} className="cs-rap-step">
              <span className="cs-rap-n">{i + 1}</span>
              <div>
                <p className="cs-rap-title">{step.title}</p>
                <p className="cs-rap-sub">{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <svg className="cs-rap-link cs-rap-link--single" viewBox="0 0 600 32" preserveAspectRatio="none" aria-hidden="true">
        <path d="M300 0 V32" />
      </svg>

      <div className="cs-rap-output">
        <div className="cs-rap-output-head">
          <p className="cs-rap-title">On the listing</p>
          <p className="cs-rap-meta">Example summary</p>
        </div>
        <div className="cs-rap-summary">
          {SUMMARY.map((group) => (
            <div key={group.label} className="cs-rap-group">
              <p className="cs-rap-title">{group.label}</p>
              <ul className="cs-rap-points">
                {group.points.map((point) => (
                  <li key={point.text}>
                    <p className="cs-rap-point">{point.text}</p>
                    <p className="cs-rap-meta">{point.sources}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </figure>
  );
}
