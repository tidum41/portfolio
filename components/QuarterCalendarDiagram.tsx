import type { CSSProperties } from "react";
import { C, QUARTERS, quarterChipStyle } from "@/components/quarterChip";

/**
 * BruinLease Decision 3: the official UCLA calendar condensed into the app's
 * four quarter chips, and one chip's dates matched by a sublease.
 *
 * Block dates are the app's QUARTER_DATES; all eight match the UCLA Registrar
 * annual academic calendar (2025-26 and 2026-27):
 * https://registrar.ucla.edu/calendars/annual-academic-calendar
 *
 * Wide: blocks sit on a proportional one-year strip. Narrow: one row per quarter.
 * The chips are app UI, so they stay on the app's light background in dark mode.
 */

const PICKED = "summer";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const day = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 86_400_000;
const short = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}`;

// Strip tracks, in days: quarter, break, quarter, break, quarter, break, quarter.
const TRACKS = QUARTERS.flatMap((q, i) => {
  const length = day(q.moveOut) - day(q.moveIn) + 1;
  const next = QUARTERS[i + 1];
  return next ? [length, day(next.moveIn) - day(q.moveOut) - 1] : [length];
})
  .map((days) => `minmax(0, ${days}fr)`)
  .join(" ");

export default function QuarterCalendarDiagram() {
  const picked = QUARTERS.find((q) => q.value === PICKED)!;
  const label = `UCLA academic calendar. ${QUARTERS.map((q) => `${q.label}: ${short(q.moveIn)} to ${short(q.moveOut)}`).join(". ")}. The ${picked.label} chip sets move in ${short(picked.moveIn)} and move out ${short(picked.moveOut)}, matching a sublease with those dates.`;

  return (
    <figure className="bl-cal" aria-label={label}>
      <p className="bl-cal-title">UCLA academic calendar</p>
      <div className="bl-cal-grid" style={{ "--bl-cal-tracks": TRACKS } as CSSProperties}>
        {QUARTERS.map((q, i) => {
          const on = q.value === PICKED;
          return (
            <div key={q.value} className={on ? "bl-cal-q is-picked" : "bl-cal-q"} style={{ "--bl-cal-col": i * 2 + 1 } as CSSProperties}>
              <p className="bl-cal-term">
                {short(q.moveIn)} – {short(q.moveOut)}
              </p>
              <span className="bl-cal-wire" aria-hidden="true" />
              <div className="bl-cal-app" style={{ background: C.background }}>
                <span style={quarterChipStyle(on)}>{q.label}</span>
              </div>
              {on && (
                <>
                  <span className="bl-cal-split" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                  <div className="bl-cal-sub">
                    <p className="bl-cal-fields">
                      <span>
                        <small>Move In</small>
                        {short(q.moveIn)}
                      </span>
                      <span>
                        <small>Move Out</small>
                        {short(q.moveOut)}
                      </span>
                    </p>
                    <p className="bl-cal-bar">Sublease</p>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </figure>
  );
}
