// Decision 4: the five listing steps on one surface. Lanes split by hairlines
// at wide widths, rows under 600px, so no step is ever left alone on a line.

const STEPS = [
  { title: "Photos & title", sub: "Required" },
  { title: "Location & quarters", sub: "Required" },
  { title: "Room & rent", sub: "Required" },
  { title: "Amenities", sub: "Optional" },
  { title: "Preview & post", sub: "Live card" },
];

export default function ListingSteps() {
  return (
    <ol className="cs-steps" aria-label="The five listing steps">
      {STEPS.map((s, i) => (
        <li key={s.title} className="cs-step">
          <span className="cs-step-n">{i + 1}</span>
          <span className="cs-step-title">{s.title}</span>
          <span className="cs-step-sub">{s.sub}</span>
        </li>
      ))}
    </ol>
  );
}
