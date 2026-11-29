"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { Plate, type PlateMode, type Still } from "@/components/joola/v30/Plate";

export type SolutionTab = {
  readonly id: string;
  readonly label: string;
  readonly group: 0 | 1;
  readonly why: string;
  readonly still: Still;
  readonly mode: PlateMode;
};

const STAGE_H = 580;

/** Solution stage: two labeled tab groups over one fixed 910 x 580 plate. */
export default function SolutionTabs({ groups, tabs }: { groups: readonly [string, string]; tabs: readonly SolutionTab[] }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const select = (n: number) => {
    setActive(n);
    refs.current[n]?.scrollIntoView({ inline: "nearest", block: "nearest" });
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (active + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    select(next);
    refs.current[next]?.focus();
  };


  const tab = tabs[active];
  return (
    <div className="jv-tabs">
      <div className="jv-tabs__row" role="tablist" aria-label="Portal screens" onKeyDown={onKey}>
        {groups.map((g, gi) => (
          <div key={g} className="jv-tabs__group" role="presentation">
            <span className="jv-tabs__group-label" aria-hidden>{g}</span>
            <div className="jv-tabs__list" role="presentation">
            {tabs.map((t, i) =>
              t.group === gi ? (
                <button
                  key={t.id}
                  ref={(el) => {
                    refs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`jv-tab-${t.id}`}
                  aria-selected={i === active}
                  aria-controls="jv-tabpanel"
                  tabIndex={i === active ? 0 : -1}
                  className="jv-tabs__tab"
                  onClick={() => select(i)}
                >
                  {t.label}
                </button>
              ) : null,
            )}
            </div>
          </div>
        ))}
      </div>
      <p className="jv-line jv-tabs__why" aria-live="polite">{tab.why}</p>
      <div id="jv-tabpanel" role="tabpanel" aria-labelledby={`jv-tab-${tab.id}`}>
        <Plate key={tab.id} still={tab.still} plateH={STAGE_H} mode={tab.mode} />
      </div>
    </div>
  );
}
