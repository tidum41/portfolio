/** OS arrow and pointing hand. Both are mounted; the card's data-glyph shows one. */

/** Hotspots in the 24-unit viewBox: the arrow's tip, the hand's index fingertip. */
export const CURSOR_HOTSPOT = {
  arrow: [5, 2.5],
  hand: [9.5, 2.2],
} as const;

export default function OsCursor() {
  return (
    <>
      <svg className="dlg-card__cursor-svg dlg-card__cursor-svg--arrow" viewBox="0 0 24 24">
        <path
          d="M5 2.5v16.2l3.8-3.7 2.8 6.1 2.2-1-2.8-6h5.5z"
          fill="var(--dp-cursor-fill)"
          stroke="var(--dp-cursor-edge)"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
      <svg className="dlg-card__cursor-svg dlg-card__cursor-svg--hand" viewBox="0 0 24 24">
        <path
          d="M9.5 2.2c.8 0 1.4.6 1.4 1.4v6.2c.4-.3.9-.5 1.4-.5.9 0 1.5.5 1.7 1.1.4-.3.9-.4 1.4-.4.9 0 1.5.5 1.7 1.2.4-.2.8-.3 1.2-.3.9 0 1.6.7 1.6 1.6v3.8c0 2.8-1.7 5.2-4.8 5.2h-2.9c-1.8 0-3.2-.9-4.3-2.3l-2.6-3.4c-.5-.6-.4-1.6.2-2.1.6-.5 1.5-.4 2.1.2l.5.6V3.6c0-.8.6-1.4 1.4-1.4z"
          fill="var(--dp-cursor-edge)"
          stroke="var(--dp-cursor-fill)"
          strokeWidth="1.4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          d="M11 10.6v3.2M13.8 11.2v2.8M16.6 11.8v2.2"
          fill="none"
          stroke="var(--dp-cursor-fill)"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    </>
  );
}
