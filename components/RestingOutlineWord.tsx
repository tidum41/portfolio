import { OUTLINE_WORDS_15 } from "./outlineMorphData15";

/**
 * Resting nav letter, rendered on the server from the same droplet outlines
 * the morph uses at progress 0. The animated end-state paths stay out of the
 * first-load JavaScript and load with the morph on hover.
 * Color is inherited so the client link can mark the current page.
 * Only the 15px design-system set ships: <html data-ds="1"> is always on, so
 * the old 16px set was rendered hidden on every page.
 */
export default function RestingOutlineWord({ label }: { label: string }) {
  const word =
    OUTLINE_WORDS_15.find((entry) => entry.label === label) ||
    OUTLINE_WORDS_15.find((entry) => entry.label.toLowerCase() === label.toLowerCase());
  if (!word) {
    return <span>{label}</span>;
  }

  return (
    <span
      className="ow-ds"
      style={{
        display: "inline-flex",
        alignItems: "center",
        height: word.height,
        color: "inherit",
      }}
    >
      <svg
        width={word.width}
        height={word.height}
        viewBox={`0 0 ${word.width} ${word.height}`}
        aria-hidden
        style={{ display: "block", overflow: "visible" }}
      >
        {word.droplets.map((droplet, index) => (
          <path key={index} d={droplet.start} fill="currentColor" />
        ))}
      </svg>
    </span>
  );
}
