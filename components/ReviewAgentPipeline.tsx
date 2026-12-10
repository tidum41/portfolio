import { BruinwalkLogo, RedditLogo, YelpLogo } from "@/components/ReviewSources";

/**
 * BruinLease Decision 2: concept for how reviews reach a listing.
 *
 * Three sources -> one review agent (its four-node flow) -> "On the listing,
 * with sources", which leads into the phone demo below. Fills follow the
 * Before/After table: warm = where reviews are scattered today (Bruinwalk, the
 * campus-native one, a step stronger), blue = BruinLease. Connectors are
 * orthogonal hairlines with one shared corner radius,
 * drawn with CSS borders so corners stay circular at every width. No
 * arrowheads, dots or dividers.
 */

const SOURCES = [
  { Logo: YelpLogo },
  { Logo: BruinwalkLogo, campus: true },
  { Logo: RedditLogo },
];

const STEPS = ["Posted listing", "Pull matching reviews", "Drop old and repeat posts", "Newest first"];

export default function ReviewAgentPipeline() {
  return (
    <figure
      className="cs-rap"
      aria-label="Concept: apartment reviews from Yelp, Bruinwalk and Reddit go to a review agent. For a posted listing it pulls matching reviews, drops old and repeat posts, sorts them newest first and shows them on the listing with sources"
    >
      <p className="cs-rap-label">Apartment reviews live on all three</p>

      <ul className="cs-rap-sources">
        {SOURCES.map(({ Logo, campus }, i) => (
          <li key={i} className={campus ? "cs-rap-source cs-rap-source--campus" : "cs-rap-source"}>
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
        <ol className="cs-rap-flow">
          {STEPS.map((step) => (
            <li key={step} className="cs-rap-node">
              {step}
            </li>
          ))}
        </ol>
      </div>

      <div className="cs-rap-link" aria-hidden="true">
        <span className="cs-rap-wire cs-rap-wire--trunk" />
      </div>

      <div className="cs-rap-end">
        <p className="cs-rap-title">On the listing, with sources</p>
      </div>
    </figure>
  );
}
