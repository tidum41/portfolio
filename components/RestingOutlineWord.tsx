import { OUTLINE_WORDS } from "./outlineMorphData";
import { OUTLINE_WORDS_15 } from "./outlineMorphData15";

/**
 * Resting nav letter, rendered on the server from the same droplet outlines
 * the morph uses at progress 0. The animated end-state paths stay out of the
 * first-load JavaScript and load with the morph on hover.
 * Color is inherited so the client link can mark the current page.
 */
export default function RestingOutlineWord({ label }: { label: string }) {
  const word =
    OUTLINE_WORDS.find((entry) => entry.label === label) ||
    OUTLINE_WORDS.find((entry) => entry.label.toLowerCase() === label.toLowerCase());
  const word15 =
    OUTLINE_WORDS_15.find((entry) => entry.label === label) ||
    OUTLINE_WORDS_15.find((entry) => entry.label.toLowerCase() === label.toLowerCase());
  if (!word) {
    return <span>{label}</span>;
  }

  return (
    <>
      <span
        className="ow-def"
        style={{
          display: "var(--ow-def-display, inline-flex)",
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
      {word15 && (
        <span
          className="ow-ds"
          style={{
            display: "var(--ow-ds-display, none)",
            alignItems: "center",
            height: word15.height,
            color: "inherit",
          }}
        >
          <svg
            width={word15.width}
            height={word15.height}
            viewBox={`0 0 ${word15.width} ${word15.height}`}
            aria-hidden
            style={{ display: "block", overflow: "visible" }}
          >
            {word15.droplets.map((droplet, index) => (
              <path key={index} d={droplet.start} fill="currentColor" />
            ))}
          </svg>
        </span>
      )}
    </>
  );
}
