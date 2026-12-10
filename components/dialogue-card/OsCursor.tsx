/**
 * The macOS arrow and pointing hand (public/cursors, see its README). Both are
 * mounted; the card's data-glyph shows one. Each file carries its own shadow.
 */

/** The art's size on screen, the true macOS cursor size. */
export const CURSOR_SIZE = 32;

/** Hotspots in CSS px at CURSOR_SIZE (public/cursors/hotspots.json): the arrow's tip, the hand's fingertip. */
export const CURSOR_HOTSPOT = {
  arrow: [10, 4.75],
  hand: [11.46, 6.6],
} as const;

export default function OsCursor() {
  return (
    <>
      {(["arrow", "hand"] as const).map((glyph) => (
        // eslint-disable-next-line @next/next/no-img-element -- a static SVG; next/image adds nothing
        <img
          key={glyph}
          className={`dlg-card__cursor-img dlg-card__cursor-img--${glyph}`}
          src={`/cursors/macos-${glyph}.svg`}
          width={CURSOR_SIZE}
          height={CURSOR_SIZE}
          alt=""
          aria-hidden="true"
          draggable={false}
        />
      ))}
    </>
  );
}
