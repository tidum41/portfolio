// What a listing settles vs what stays in the conversation.
// Static two-column scope split on hairlines: no table chrome, no hover, no motion.

const VERIFIED = [
  {
    title: "The lister is a UCLA student",
    detail: "ucla.edu sign-up, badged on listings and chat",
  },
  {
    title: "What the building is like",
    detail: "Yelp, Bruinwalk and Reddit reviews, linked to originals",
  },
];

const UNCHECKED = [
  "The lister can sublet this room",
  "The room matches the photos",
];

function CheckMark() {
  return (
    <svg className="cs-trust-mark cs-trust-mark--yes" width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M2.25 7.25L5.5 10.5L11.75 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DashMark() {
  return (
    <svg className="cs-trust-mark cs-trust-mark--open" width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M3 7H11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export default function TrustLedger() {
  return (
    <div className="cs-trust-scope" aria-label="What a listing proves">
      <div className="cs-trust-col">
        <p className="cs-trust-head">Checked before you message</p>
        <ul className="cs-trust-list">
          {VERIFIED.map((item) => (
            <li key={item.title} className="cs-trust-item">
              <CheckMark />
              <div>
                <p className="cs-trust-title">{item.title}</p>
                <p className="cs-trust-detail">{item.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="cs-trust-col cs-trust-col--open">
        <p className="cs-trust-head">Not checked, left to chat</p>
        <ul className="cs-trust-list">
          {UNCHECKED.map((title) => (
            <li key={title} className="cs-trust-item">
              <DashMark />
              <p className="cs-trust-title">{title}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
