/*
 * t536 A2: one line glyph per step of the two non-UI diagrams (Feather/Lucide paths, 24x24 grid; `keyboard` keys redrawn as short dashes).
 * Same stroke as MeasureGlyph (1.75 on the grid, scaling: 2.33px at 32, 1.75px at 24). Size and colour come from CSS (.jg-glyph).
 * No ids: the lightbox renders a second copy of the canvas.
 */
const PATHS = {
  form: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
      <path d="M8 13h8" />
      <path d="M8 17h8" />
      <path d="M8 9h2" />
    </>
  ),
  mail: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="M22 6l-10 7L2 6" />
    </>
  ),
  keyboard: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M6 9h1M10 9h1M14 9h1M18 9h1M8 12.5h1M12 12.5h1M16 12.5h1M7.5 16h9" />
    </>
  ),
  database: (
    <>
      <ellipse cx="12" cy="5" rx="9" ry="3" />
      <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
      <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
    </>
  ),
  mails: (
    <>
      <rect x="6" y="4" width="16" height="13" rx="2" />
      <path d="M22 7l-7.1 3.78a2 2 0 0 1-1.8 0L6 7" />
      <path d="M2 8v11a2 2 0 0 0 2 2h14" />
    </>
  ),
  card: (
    <>
      <rect x="1" y="4" width="22" height="16" rx="2" />
      <path d="M1 10h22" />
    </>
  ),
  box: (
    <>
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <path d="M3.27 6.96L12 12.01l8.73-5.05" />
      <path d="M12 22.08V12" />
    </>
  ),
  split: (
    <>
      <path d="M16 3h5v5" />
      <path d="M8 3H3v5" />
      <path d="M12 22v-8.3a4 4 0 0 0-1.17-2.87L3 3" />
      <path d="M15 9l6-6" />
    </>
  ),
};

export type FlowGlyphName = keyof typeof PATHS;

export function FlowGlyph({ name, accent }: { name: FlowGlyphName; accent?: boolean }) {
  return (
    <svg className={`jg-glyph${accent ? " jg-glyph--accent" : ""}`} data-glyph={name} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  );
}
