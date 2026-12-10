import { BruinwalkLogo, RedditLogo, YelpLogo } from "@/components/ReviewSources";

/**
 * BruinLease Decision 2: concept for how reviews reach a listing.
 *
 * Three sources -> one review agent (four steps) -> "On the listing", which
 * leads into the phone demo below. Fills follow the Before/After table: warm =
 * where reviews are scattered today, blue = BruinLease. Connectors are
 * orthogonal hairlines with one shared corner radius,
 * drawn with CSS borders so corners stay circular at every width. No
 * arrowheads, dots or dividers.
 */

const SOURCES = [YelpLogo, BruinwalkLogo, RedditLogo];

const STEPS = [
  { title: "Match the listing", detail: "By address or building name, plus the landlord or property manager" },
  { title: "Filter and dedupe", detail: "Drop stale, off-topic and repeated posts across all three" },
  { title: "Weigh by recency", detail: "Newer reviews count for more, since management can change" },
  { title: "Cite sources", detail: "Every point links back to the review it came from" },
];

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

      <div className="cs-rap-link" aria-hidden="true">
        <span className="cs-rap-wire cs-rap-wire--trunk" />
      </div>

      <div className="cs-rap-end">
        <p className="cs-rap-title">On the listing</p>
      </div>
    </figure>
  );
}
