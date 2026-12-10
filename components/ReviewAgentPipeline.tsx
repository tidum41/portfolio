import { BruinwalkLogo, RedditLogo, YelpLogo } from "@/components/ReviewSources";

/**
 * BruinLease Decision 2: concept for how reviews reach a listing.
 *
 * Three sources -> one review agent (four chips) -> "On the listing", which
 * leads into the phone demo below. Fills follow the Before/After table: warm =
 * where reviews are scattered today, blue = BruinLease. Connectors are
 * orthogonal hairlines with one shared corner radius,
 * drawn with CSS borders so corners stay circular at every width. No
 * arrowheads, dots or dividers.
 */

const SOURCES = [YelpLogo, BruinwalkLogo, RedditLogo];

const STEPS = ["Match", "Filter", "Weigh", "Cite"];

export default function ReviewAgentPipeline() {
  return (
    <figure
      className="cs-rap"
      aria-label="Concept: reviews from Yelp, Bruinwalk and Reddit go to a review agent, which matches them to a listing and shows them on it"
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

      {/* The middle source runs straight down one unbroken trunk; the outer sources
          drop, turn toward the centre with a rounded elbow and meet the trunk square. */}
      <div className="cs-rap-link cs-rap-link--merge" aria-hidden="true">
        <span className="cs-rap-wire cs-rap-wire--out-l" />
        <span className="cs-rap-wire cs-rap-wire--trunk" />
        <span className="cs-rap-wire cs-rap-wire--out-r" />
      </div>

      <div className="cs-rap-agent">
        <p className="cs-rap-title">Review agent</p>
        <ol className="cs-rap-chips">
          {STEPS.map((step) => (
            <li key={step} className="cs-rap-chip">
              {step}
            </li>
          ))}
        </ol>
      </div>

      <div className="cs-rap-link" aria-hidden="true">
        <span className="cs-rap-wire cs-rap-wire--trunk" />
      </div>

      <div className="cs-rap-end">
        <p className="cs-rap-title">On the listing</p>
      </div>
    </figure>
  );
}
