import { annotateSlug } from "@/components/dialogue/annotate";

type Props = {
  name: string;
  time: string;
  selected?: boolean;
  disagree?: boolean;
  onClick?: () => void;
  dataTarget?: string;
};

/** Name and time are separate spans: name 500, time 400 muted tabular, 6px gap, a comma after the name (Mudit, Dec 10 2026). */
export default function SourcePill({ name, time, selected, disagree, onClick, dataTarget }: Props) {
  const cls = [
    "dp-source-pill",
    selected ? "dp-source-pill--selected" : "",
    disagree ? "dp-source-pill--disagree" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const content = (
    <>
      <span className="dp-source-pill__name">{name}</span>
      {time ? <span className="dp-source-pill__time">{time}</span> : null}
    </>
  );
  if (onClick) {
    return (
      <button
        type="button"
        data-annotate-part={`source-pill-${annotateSlug(name)}`}
        data-target={dataTarget}
        aria-pressed={!!selected}
        className={cls}
        onClick={onClick}
      >
        {content}
      </button>
    );
  }
  return (
    <span
      data-annotate-part={`source-pill-${annotateSlug(name)}`}
      data-target={dataTarget}
      className={cls}
    >
      {content}
    </span>
  );
}
