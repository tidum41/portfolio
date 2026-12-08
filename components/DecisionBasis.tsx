// Plain-language basis for a BruinLease design decision: an optional loud
// number (only where the number is the finding), the reason in plain words,
// and where it came from. Flat surface, existing tokens, no motion.

export default function DecisionBasis({
  stat,
  statLabel,
  reason,
  source,
}: {
  stat?: string;
  statLabel?: string;
  reason: string;
  source?: string;
}) {
  return (
    <div className={stat ? "cs-basis cs-basis--stat" : "cs-basis"}>
      {stat ? (
        <div className="cs-basis-stat">
          <p className="cs-basis-num">{stat}</p>
          {statLabel ? <p className="cs-basis-num-label">{statLabel}</p> : null}
        </div>
      ) : null}
      <div className="cs-basis-copy">
        <p className="cs-basis-reason">{reason}</p>
        {source ? <p className="cs-basis-source">{source}</p> : null}
      </div>
    </div>
  );
}
