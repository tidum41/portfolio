const COLOR_WRONG = "#C62828";
const COLOR_RIGHT = "#2E7D32";

/** 14px verdict mark, same drawing as the BruinLease page. */
export function VerdictIcon({ ok }: { ok: boolean }) {
  return ok ? (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden className="jv-verdict__icon">
      <path d="M2 7L5.5 10.5L12 3.5" stroke={COLOR_RIGHT} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ) : (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden className="jv-verdict__icon">
      <path d="M2.5 2.5L11.5 11.5M11.5 2.5L2.5 11.5" stroke={COLOR_WRONG} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function Verdict({ ok, children }: { ok: boolean; children: string }) {
  return (
    <span className="jv-verdict">
      <VerdictIcon ok={ok} />
      <span>{children}</span>
    </span>
  );
}
