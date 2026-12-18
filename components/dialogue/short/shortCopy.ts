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

/* r1219: plain-English 4-step arc (zero designer shorthand). */
export const DEPTH_ARC = [
  { step: "1", title: "Upfront controls", verdict: "Too early or broad" },
  { step: "2", title: "Row triggers", verdict: "No touch or left chat" },
  { step: "3", title: "Accordion A & B", verdict: "Count scrolled off" },
  { step: "4", title: "Accordion C", verdict: "Count stays pinned", kept: true },
] as const;

/* r1219 Opus: plain English, no semicolon shorthand (Part 1 readers). */
export const ACCORDION_COMPARE = {
  scrapped: [
    { id: "a" as const, tag: "Dropped: Accordion A", short: "Accordion A", fault: "Scroll down and the count is gone. “+223 more” leads nowhere." },
    { id: "b" as const, tag: "Dropped: Accordion B", short: "Accordion B", fault: "A tray groups the quotes, but the count still scrolls away." },
  ],
  final: {
    id: "c" as const,
    tag: "Final: Accordion C",
    short: "Accordion C",
    win: "The count stays pinned, and quotes page two at a time.",
  },
} as const;

/* r1219 Opus: one caption under the split at rest, comparing the two panels at the same scroll. */
export const ACC_REST_CAP = {
  a: "At the same scroll, only C still shows the count.",
  b: "B adds a tray, and at the same scroll only C still shows the count.",
  leanA: "Only C keeps the count in view.",
  leanB: "B adds a tray. Only C keeps the count in view.",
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
  { name: "Underline count", line: "Looked like plain text." },
  { name: "Hover peek", line: "Fails on touch screens." },
  { name: "Evidence page", line: "Left the chat thread." },
] as const;

export const EDGE_STATES = ["Thin", "Two-part", "Empty", "Clip failed"] as const;

/* r1219 Opus: each state's caption says what the answer does, so the 2x2 reads as lessons (Thin's lesson is the follow-up, since
   D3 already shows its flag). */
export const EDGE_NOTES = [
  "Flag it, then follow up.",
  "Answer one, offer the other.",
  "Say why it can\u2019t answer.",
  "Keep the quote, retry the clip.",
] as const;

/* r1218 Learnings product thinking — grounded strictly in /workspace/research/dialogue-customers/synthesis.md
   (Wayfair: researchers + non-researchers; Kalshi: fast stakeholder shareouts + quality triage + video clips;
   Doctronic: "Data shows where users drop off; video interviews reveal why") and STORY.md (code caught scroll/edge states). */
/* r1219 Opus: who each customer is and what they needed, from synthesis.md (W: "both researchers and non-researchers"; K: "stakeholders
   with varying research maturity", "quality-check quickly"; D: "Data shows where users drop off; video interviews reveal why").
   "Code caught bugs" is dropped: no source says it. */
/** Default (under 600 words): the same two facts in fewer words. ?words=b uses LEARNING_LEAD. */
export const LEARNING_LEAD_LEAN =
  "Wayfair and Kalshi share findings with non-researchers, and researchers check the proof. Doctronic used video to see why users dropped off.";

export const LEARNING_CARDS = [
  {
    title: "Two readers",
    body: "Dialogue customers Wayfair and Kalshi share findings with non-researchers, while researchers check the proof.",
  },
  {
    title: "Proof is a clip",
    body: "Healthcare customer Doctronic found that data shows where users drop off, and video shows why.",
  },
] as const;

export const MEASURE_NOTE = "Untested:";

export const LEARNING_LEAD =
  "Dialogue customers Wayfair and Kalshi share findings with non-researchers, and researchers check the proof. Doctronic used video to learn why users dropped off. Both readers still need an answer when the data runs thin or breaks.";

/** ?words=b: Mudit's approved line #7 in full (r1214 DECIDED.md); the default keeps its four-word form. */
export const CARBON_LINE = "Four bar templates, adapted from IBM Carbon, cover the questions in Dialogue\u2019s customer stories.";

/* r1219 Opus: each untested signal names the question it would answer (PLATFORM.md section 4, Measurement). */
export const MEASURES = [
  { label: "Quotes opened", why: "Is the count checked?" },
  { label: "Clip plays", why: "Is the proof watched?" },
  { label: "Shares", why: "Do answers reach non-researchers?" },
  { label: "Thin flags", why: "Do flags get follow-ups?" },
] as const;
