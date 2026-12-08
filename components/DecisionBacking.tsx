import type { ReactNode } from "react";

// Flat, illustrative backing strip for BruinLease design decisions.
// Uses only existing site tokens (surface-1, border, hero-tint, warm-bg, text-1/2/3).
// Static: no hover motion, no gradients, no decorative chrome.

export type BackingStep = {
  index?: string;
  title: string;
  sub?: string;
  tone?: "plain" | "pain" | "gain";
};

export type BackingSource = {
  label: string;
  href: string;
};

function StepArrow() {
  return (
    <span className="cs-back-arrow" aria-hidden="true">
      <svg width="12" height="10" viewBox="0 0 12 10" fill="none">
        <path
          d="M1 5H10.5M10.5 5L7 1.5M10.5 5L7 8.5"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export default function DecisionBacking({
  label,
  steps,
  compact = false,
  note,
  basisLead,
  sources,
}: {
  label?: string;
  steps: BackingStep[];
  compact?: boolean;
  note?: ReactNode;
  basisLead?: string;
  sources?: BackingSource[];
}) {
  return (
    <div className={compact ? "cs-backing cs-backing--compact" : "cs-backing"}>
      {label ? <p className="cs-backing-label">{label}</p> : null}
      <ol className={compact ? "cs-back-flow cs-back-flow--5" : "cs-back-flow"}>
        {steps.map((s, i) => (
          <li key={s.title} className="cs-back-slot">
            <div className={`cs-back-node cs-back-node--${s.tone ?? "plain"}`}>
              {s.index ? <span className="cs-back-n">{s.index}</span> : null}
              <div className="cs-back-copy">
                <p className="cs-back-title">{s.title}</p>
                {s.sub ? <p className="cs-back-sub">{s.sub}</p> : null}
              </div>
            </div>
            {i < steps.length - 1 ? <StepArrow /> : null}
          </li>
        ))}
      </ol>
      {note ? <p className="cs-back-note">{note}</p> : null}
      {(basisLead || (sources && sources.length > 0)) && (
        <p className="cs-back-sources">
          {basisLead ? <span>{basisLead}</span> : null}
          {sources && sources.length > 0 ? (
            <>
              {basisLead ? " " : null}
              {sources.map((src, idx) => (
                <span key={src.href}>
                  {idx > 0 ? ", " : null}
                  <a
                    className="cs-source-link"
                    href={src.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {src.label}
                  </a>
                </span>
              ))}
            </>
          ) : null}
        </p>
      )}
    </div>
  );
}
