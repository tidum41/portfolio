// Decision 3 design iteration: native reviews written in BruinLease versus
// existing reviews brought in from elsewhere. Rows read across, so each cost on
// one side sits next to the matching benefit on the other. Static, hairlines only.

type Side = { tone: "plus" | "minus"; text: string };

const ROWS: [Side, Side][] = [
  [
    { tone: "minus", text: "Starts at zero reviews on launch day" },
    { tone: "plus", text: "Already there on launch day" },
  ],
  [
    { tone: "minus", text: "Skews positive, and listers can seed praise for their own building" },
    { tone: "plus", text: "Written before this listing existed" },
  ],
  [
    { tone: "minus", text: "We moderate every post" },
    { tone: "plus", text: "An agent matches them to the address; each links to its original" },
  ],
  [
    { tone: "plus", text: "Structured: stars, quarter lived, tags" },
    { tone: "minus", text: "Uneven length and tone across sources" },
  ],
];

function Cell({ tone, text }: Side) {
  return (
    <div className="cs-rev-cell">
      <span className={`cs-rev-mark cs-rev-mark--${tone}`} aria-hidden="true">
        {tone === "plus" ? "+" : "–"}
      </span>
      <p>
        <span className="sr-only">{tone === "plus" ? "Benefit: " : "Cost: "}</span>
        {text}
      </p>
    </div>
  );
}

export default function ReviewIteration() {
  return (
    <div className="cs-rev" role="table" aria-label="Write reviews in BruinLease versus bring in existing reviews">
      <div className="cs-rev-row cs-rev-row--head" role="row">
        <p role="columnheader">In BruinLease</p>
        <p role="columnheader">Brought in</p>
      </div>
      {ROWS.map(([a, b]) => (
        <div key={a.text} className="cs-rev-row" role="row">
          <div role="cell"><Cell {...a} /></div>
          <div role="cell"><Cell {...b} /></div>
        </div>
      ))}
      <p className="cs-rev-shared">
        Either way, reviews key to the address, not the listing: a building outlives every sublet posted in it.
      </p>
    </div>
  );
}
