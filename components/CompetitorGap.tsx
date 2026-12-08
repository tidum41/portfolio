// Visual competitor gap grounded strictly in the three observed sublease posts
// (Facebook group, ULoop, Reddit) compared against BruinLease on four UCLA needs.
// Static, flat, existing tokens only — no dense table chrome, no invented ticks.

type CellTone = "gap" | "partial" | "gain";

type GapRow = {
  need: string;
  fb: { text: string; tone: CellTone };
  uloop: { text: string; tone: CellTone };
  reddit: { text: string; tone: CellTone };
  bruinlease: { text: string; tone: CellTone };
};

const ROWS: GapRow[] = [
  {
    need: "Quarter dates",
    fb: { text: "Dates in prose", tone: "partial" },
    uloop: { text: "Missing", tone: "gap" },
    reddit: { text: "Dates in prose", tone: "partial" },
    bruinlease: { text: "Quarter chips + dates", tone: "gain" },
  },
  {
    need: "Student trust",
    fb: { text: "Not shown", tone: "gap" },
    uloop: { text: "Not shown", tone: "gap" },
    reddit: { text: "Anonymous", tone: "gap" },
    bruinlease: { text: "ucla.edu sign-up", tone: "gain" },
  },
  {
    need: "Building info",
    fb: { text: "Not shown", tone: "gap" },
    uloop: { text: "Not shown", tone: "gap" },
    reddit: { text: "Separate threads", tone: "partial" },
    bruinlease: { text: "Yelp, Bruinwalk, Reddit", tone: "gain" },
  },
  {
    need: "Campus distance",
    fb: { text: "Written in text", tone: "partial" },
    uloop: { text: "Miles shown", tone: "partial" },
    reddit: { text: "Written in text", tone: "partial" },
    bruinlease: { text: "Miles on card", tone: "gain" },
  },
];

function Cell({ label, text, tone }: { label: string; text: string; tone: CellTone }) {
  return (
    <div className="cs-gap-cell" data-platform={label}>
      <span className="cs-gap-mobile-plat">{label}</span>
      <span className={`cs-gap-pill cs-gap-pill--${tone}`}>{text}</span>
    </div>
  );
}

export default function CompetitorGap() {
  return (
    <div className="cs-gap-wrap">
      <p className="cs-sublabel">What the three platforms showed on UCLA student needs</p>
      <div className="cs-gap" role="region" aria-label="Platform gap on UCLA student needs">
        <div className="cs-gap-row cs-gap-row--head" aria-hidden="true">
          <span className="cs-gap-head-need">UCLA need</span>
          <div className="cs-gap-cells">
            <span className="cs-gap-head">Facebook</span>
            <span className="cs-gap-head">ULoop</span>
            <span className="cs-gap-head">Reddit</span>
            <span className="cs-gap-head cs-gap-head--bl">BruinLease</span>
          </div>
        </div>
        {ROWS.map((r) => (
          <div key={r.need} className="cs-gap-row">
            <p className="cs-gap-need">{r.need}</p>
            <div className="cs-gap-cells">
              <Cell label="Facebook" text={r.fb.text} tone={r.fb.tone} />
              <Cell label="ULoop" text={r.uloop.text} tone={r.uloop.tone} />
              <Cell label="Reddit" text={r.reddit.text} tone={r.reddit.tone} />
              <Cell label="BruinLease" text={r.bruinlease.text} tone={r.bruinlease.tone} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
