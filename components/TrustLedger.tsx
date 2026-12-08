// What a listing proves. Static: no hover, no motion. Stacks below 600px.
// The dashed keyed underline marks what is not checked and matches the caption.

const ROWS = [
  {
    need: "The lister is a UCLA student",
    how: "Sign-up only accepts a ucla.edu email",
    where: "Verified UCLA Student on the card and listing, a seal in the chat",
  },
  {
    need: "What the building is like to live in",
    how: "Yelp, Bruinwalk and Reddit reviews, matched to the address",
    where: "Community Insights on the listing, each review linked to its source",
  },
  { need: "The lister can sublet this room", how: "Not checked", where: "Left to the conversation", open: true },
  { need: "The room matches the photos", how: "Not checked", where: "Left to the conversation", open: true },
];

export default function TrustLedger({ caption }: { caption: React.ReactNode }) {
  return (
    <figure className="cs-figure">
      {/* Roles are explicit because the stacked layout changes the display type. */}
      <table className="cs-ledger" role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">What a seeker needs to know</th>
            <th role="columnheader" scope="col">How BruinLease covers it</th>
            <th role="columnheader" scope="col">Where it shows</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {ROWS.map((r) => (
            <tr key={r.need} role="row" data-open={r.open ? "" : undefined}>
              <th role="rowheader" scope="row">{r.need}</th>
              <td role="cell">{r.open ? <span className="cs-key-missing">{r.how}</span> : r.how}</td>
              <td role="cell">{r.where}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="cs-figcaption">{caption}</figcaption>
    </figure>
  );
}
