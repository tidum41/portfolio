/* r1217 pass 4 (Mudit 8:00 PM steer, <=600 words visual-first). Every new string renders inside data-copy-status="proposal". */

/** The sticky TOC. Ids are the page's section ids, in page order. */
export const SHORT_TOC_ITEMS = [
  { id: "problem", label: "Problem" },
  { id: "solution", label: "Solution" },
  { id: "counts", label: "Decision 1: Counts" },
  { id: "depth", label: "Decision 2: Depth" },
  { id: "charts", label: "Decision 3: Charts" },
  { id: "ask", label: "Interactive demo" },
  { id: "learnings", label: "Learnings" },
];

export const SOLUTION_LAYERS = {
  beforeLabel: "Before",
  beforeSub: "Leave chat",
  afterLabel: "After",
  afterSub: "Depth on tap",
  steps: [
    { tag: "Rest", title: "Count" },
    { tag: "Tap", title: "Quotes" },
    { tag: "Tap", title: "Clip" },
  ],
} as const;

export const DEPTH_ARC = [
  { step: "1", title: "All open", verdict: "Hid count" },
  { step: "2", title: "Picker/toggles", verdict: "Wrong scope" },
  { step: "3", title: "Entries", verdict: "Touch/context" },
  { step: "4", title: "A & B", verdict: "Scrolled" },
  { step: "5", title: "Acc C", verdict: "Pinned", kept: true },
] as const;

export const ACCORDION_COMPARE = {
  scrapped: [
    { tag: "Dropped: A", fault: "Scrolled; dead +73." },
    { tag: "Dropped: B", fault: "Boxed; scrolled." },
  ],
  final: {
    tag: "Final: C",
    win: "Pinned; paged.",
  },
} as const;

export const COUNTS_FRAMES = {
  explored: ["Explored: two columns", "Explored: two rows", "Final: one split bar"],
  under: ["Each side gets its own column.", "Each side gets its own track.", "Both sides share one bar, out of 300."],
  palette: ["Dropped: accent", "Final: equal"],
} as const;

export const DEPTH_DROPPED_PAIRS = [
  { tag: "Dropped: depth picker in the composer", line: "It asks for depth before the count is seen." },
  { tag: "Dropped: toggles on the whole answer", line: "One row forces the same depth on every claim." },
] as const;

export const DEPTH_ENTRIES = [
  { name: "Underline", line: "Odd button; kept pin." },
  { name: "Hover peek", line: "No touch hover." },
  { name: "Evidence page", line: "Hid question." },
] as const;

export const EDGE_STATES = ["Thin", "Two-part", "Empty", "Clip failed"] as const;

export const MEASURES = [
  "Quotes opened",
  "Clip plays",
  "Shares",
  "Thin flags",
] as const;
