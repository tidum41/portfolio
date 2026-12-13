import type { ReactNode } from "react";

/**
 * BruinLease Problem: the three pain points as glyph tiles. Each glyph is flat,
 * one stroke, rounded elbows; the existing line stays as the tile label.
 */

/** Listing fields that don't line up from one post to the next. */
function MismatchedRows() {
  return (
    <>
      <rect className="bl-glyph-fill" x="16" y="12" width="26" height="10" rx="4" />
      <rect className="bl-glyph-fill" x="50" y="12" width="46" height="10" rx="4" />
      <rect className="bl-glyph-fill" x="30" y="31" width="14" height="10" rx="4" />
      <rect className="bl-glyph-line" x="66" y="31" width="24" height="10" rx="4" strokeDasharray="3 3" />
      <rect className="bl-glyph-fill" x="10" y="50" width="34" height="10" rx="4" />
      <rect className="bl-glyph-fill" x="48" y="50" width="62" height="10" rx="4" />
    </>
  );
}

/** One person, three apps. */
function OnePersonThreeApps() {
  return (
    <>
      <circle className="bl-glyph-line" cx="60" cy="9" r="6" />
      <path className="bl-glyph-line" d="M60 19V50M60 34H30a8 8 0 0 0-8 8v8M60 34h30a8 8 0 0 1 8 8v8" />
      <rect className="bl-glyph-fill" x="12" y="50" width="20" height="20" rx="4" />
      <rect className="bl-glyph-fill" x="50" y="50" width="20" height="20" rx="4" />
      <rect className="bl-glyph-fill" x="88" y="50" width="20" height="20" rx="4" />
    </>
  );
}

/** A profile whose check badge is empty. */
function UnverifiedProfile() {
  return (
    <>
      <circle className="bl-glyph-fill" cx="54" cy="36" r="30" />
      <circle className="bl-glyph-line" cx="54" cy="28" r="10" />
      <path className="bl-glyph-line" d="M36 56c2-10 10-14 18-14s16 4 18 14" />
      <circle className="bl-glyph-badge" cx="80" cy="54" r="12" strokeDasharray="4 3.5" />
    </>
  );
}

const GLYPHS = [MismatchedRows, OnePersonThreeApps, UnverifiedProfile];

export default function PainTiles({ items, mark }: { items: ReactNode[]; mark: ReactNode }) {
  return (
    <ul className="bl-pain">
      {items.map((item, i) => {
        const Glyph = GLYPHS[i % GLYPHS.length];
        return (
          <li key={i} className="bl-pain-tile">
            <svg className="bl-glyph" viewBox="0 0 120 72" width="120" height="72" fill="none" aria-hidden="true">
              <Glyph />
            </svg>
            <div className="bl-pain-label">
              <span className="bl-pain-mark">{mark}</span>
              <div>{item}</div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
