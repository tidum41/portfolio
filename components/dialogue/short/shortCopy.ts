/* r1218: every new or reworded string renders inside data-copy-status="proposal". */
import type { FigureNote } from "@/components/dialogue/DialogueCaseStudyContent";

/** Three short callouts on the Problem Before panel (<= 6 words each; grounded in STORY.md:17, 29, 39). */
export const BEFORE_NOTES: FigureNote[] = [
  { anchor: ".dlg-before .dlg-mark", text: "\u201cMany\u201d, no count" },
  { anchor: ".dlg-before .dlg-before__raw", text: "Raw markdown" },
  { anchor: ".dlg-before .dlg-before__quote", text: "Unlinked quotes" },
];

export const PROBLEM_DEFECTS = [
  { step: "1", title: "Vague prose", detail: "Says \u201cmany\u201d with no count." },
  { step: "2", title: "Raw table", detail: "Markdown pipes, hard to scan." },
  { step: "3", title: "Leave chat", detail: "Quotes aren\u2019t tied to claims." },
] as const;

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
  afterSub: "",
  steps: [
    { tag: "Default", title: "Count" },
    { tag: "Tap", title: "Quotes" },
    { tag: "Tap", title: "Clip" },
  ],
} as const;

/* r1218: plain-English 4-step arc (phantom unillustrated "All open" removed; zero shorthand abbreviations). */
export const DEPTH_ARC = [
  { step: "1", title: "Picker, toggles", verdict: "Wrong scope" },
  { step: "2", title: "Row triggers", verdict: "Broke touch, chat" },
  { step: "3", title: "Accordion A, B", verdict: "Count scrolled" },
  { step: "4", title: "Accordion C", verdict: "Count pinned", kept: true },
] as const;

export const ACCORDION_COMPARE = {
  scrapped: [
    { tag: "Dropped: Accordion A", fault: "Scrolled; broken \u201cmore\u201d." },
    { tag: "Dropped: Accordion B", fault: "Boxed; scrolled off." },
  ],
  final: {
    tag: "Final: Accordion C",
    win: "Pinned; pages 1\u20132.",
  },
} as const;

export const COUNTS_FRAMES = {
  explored: ["Explored: two columns", "Explored: two rows", "Final: one split bar"],
  under: ["Each side gets its own column.", "Each side gets its own track.", "Both sides share one bar, out of 300."],
} as const;

export const DEPTH_DROPPED_PAIRS = [
  { tag: "Dropped: depth picker in the composer", line: "It asks for depth before the count is seen." },
  { tag: "Dropped: toggles on the whole answer", line: "One row forces the same depth on every claim." },
] as const;

export const DEPTH_ENTRIES = [
  { name: "Underline count", line: "Looked like text." },
  { name: "Hover peek", line: "Fails on touch." },
  { name: "Evidence page", line: "Left chat." },
] as const;

export const EDGE_STATES = ["Thin", "Two-part", "Empty", "Clip failed"] as const;

export const EDGE_NOTES = [
  "Flagged under 3",
  "Splits follow-up",
  "No interviews",
  "Inline retry",
] as const;

/* r1218 Learnings product thinking — grounded strictly in /workspace/research/dialogue-customers/synthesis.md
   (Wayfair: researchers + non-researchers; Kalshi: fast stakeholder shareouts + quality triage + video clips;
   Doctronic: "Data shows where users drop off; video interviews reveal why") and STORY.md (code caught scroll/edge states). */
export const LEARNING_CARDS = [
  {
    title: "Two audiences",
    body: "Dialogue customers Wayfair and Kalshi serve researchers and non-researchers.",
  },
  {
    title: "Video proof",
    body: "Customer Doctronic watched clips for why; code caught bugs.",
  },
] as const;

export const MEASURE_NOTE = "Untested:";

export const LEARNING_LEAD =
  "Dialogue customers Wayfair and Kalshi share answers with non-researchers while researchers triage quality, and customer Doctronic needed video to see why users dropped off. Building in code caught the scroll and edge states static screens hid.";

export const MEASURES = [
  { label: "Quotes opened", why: "Verified" },
  { label: "Clip plays", why: "Proof" },
  { label: "Shares", why: "Shareouts" },
  { label: "Thin flags", why: "Follow-ups" },
] as const;
