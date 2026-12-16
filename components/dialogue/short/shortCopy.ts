/* r1214 part 2: the words and rows of the /dialogue page, one place. The page file (DialogueShortContent) is the outline; the
   sections read from here. Every string below that is not already on the site is a proposal (r1214/claude/COPY.md), and the
   components that render it mark it data-copy-status="proposal". Rows for figures that arrive in part 3 live here so a figure drops in. */

import type { FigureNote } from "@/components/dialogue/DialogueCaseStudyContent";

/** The sticky TOC. Ids are the page's section ids, in page order. */
export const SHORT_TOC_ITEMS = [
  { id: "problem", label: "Problem" },
  { id: "research", label: "Research" },
  { id: "solution", label: "Solution" },
  { id: "counts", label: "Decision 1: Counts" },
  { id: "depth", label: "Decision 2: Depth" },
  { id: "charts", label: "Decision 3: Charts" },
  { id: "ask", label: "Interactive demo" },
  { id: "learnings", label: "Learnings" },
];

/** What is weak in today's answer, one note per fault, in the Before figure's right gutter (and, at 600px and under, in a list under it). */
export const BEFORE_NOTES: FigureNote[] = [
  { anchor: ".dlg-before .dlg-mark", text: "Says “many” but gives no number" },
  { anchor: '.dlg-before [data-note="themes"]', text: "Table answers a different question" },
  { anchor: ".dlg-before .dlg-before__raw", text: "Raw markdown, hard to scan" },
  { anchor: ".dlg-before .dlg-before__quote", text: "Quotes aren’t tied to any claim" },
];

/* Figure rows (part 3 draws them). Kept here so the words are in one place. */
export const PROBLEM_FLOW = {
  nodes: [
    { title: "Ask the study chat", sub: "A follow-up question" },
    { title: "Read the answer", sub: "Long prose, no count" },
    { title: "Leave the chat", sub: "Evidence sits on section pages", accent: true },
    { title: "Open the quote", sub: "Video and transcript in a modal" },
  ],
  back: "Back to the chat for the next question",
} as const;

export const RESEARCH_TILES = [
  { num: "91%", text: "of researchers worry about AI accuracy and hallucinations, while 80% use AI", src: "User Interviews, 2025" },
  { num: "36 hours", text: "for Wayfair to surface insights from 20 participants", src: "Wayfair customer story" },
  { num: "5+ studies", text: "run by one Kalshi researcher within a week, at N=25+", src: "Kalshi customer story" },
  { num: "1 to 4", text: "sessions is what Maze labels low confidence", src: "Maze help center" },
] as const;

export const RESEARCH_MAP = {
  left: "What customers asked",
  rows: [
    { q: "Did people understand it?", who: "Wayfair, Doctronic" },
    { q: "How do groups differ?", who: "Kalshi, Coachella" },
    { q: "What do people want most?", who: "Kalshi, Doctronic" },
    { q: "Which version do people prefer?", who: "Suno, Kalshi" },
  ],
  right: "What an answer needs",
  nodes: [
    { title: "A count that reads first", sub: "NN/g advises counts over percents" },
    { title: "Evidence one tap away", sub: "Wayfair and Kalshi share clips and verbatims" },
  ],
} as const;

export const SOLUTION_CALLOUTS = [
  "The finding and both counts, at rest",
  "Quotes open under their row, two at a time",
  "The clip plays in place with its transcript",
] as const;

export const SOLUTION_LAYERS = {
  beforeLabel: "Before",
  beforeSub: "Leave the chat and hunt through section pages to verify a claim",
  afterLabel: "After",
  afterSub: "Speed at rest, depth on tap inside one 448px panel",
  steps: [
    { tag: "At rest", title: "Scannable count", sub: "Finding sentence + split bar" },
    { tag: "Tap a row", title: "Source quotes", sub: "2 at a time in one tray" },
    { tag: "Tap a quote", title: "Clip in place", sub: "Video + transcript, count pinned" },
  ],
} as const;

export const DEPTH_ARC = [
  { step: "1", title: "All levels open", verdict: "Dropped: clip pushed count off view" },
  { step: "2", title: "Picker & toggles", verdict: "Dropped: set depth before count or per whole answer" },
  { step: "3", title: "Underline count", verdict: "Dropped: underline felt unnatural as a button" },
  { step: "4", title: "Accordion A & B", verdict: "Refined: unpinned header and dead +N pill" },
  { step: "5", title: "Accordion C", verdict: "Kept: pinned header and inline 2-up pager", kept: true },
] as const;

export const EVERY_NOTES = [
  { title: "Count pushed out of view", sub: "Opening Mei’s clip scrolls the 225 of 300 bar above the top edge." },
  { title: "No sample size on screen", sub: "Watching the clip no longer shows how many shoppers agree with Mei." },
] as const;

export const ACCORDION_COMPARE = {
  scrapped: [
    {
      tag: "Scrapped: Accordion A",
      title: "Uncontained rows, no pager",
      fault: "Opening a row pushed the finding sentence off the top edge, and +73 more went nowhere.",
      chips: ["Finding scrolled off", "Dead +73 more pill"],
    },
    {
      tag: "Scrapped: Accordion B",
      title: "Tray added, still unpaged",
      fault: "The tray grouped the open row, yet long quote lists still stopped at a dead pill.",
      chips: ["Header unpinned", "Dead +223 more pill"],
    },
  ],
  final: {
    tag: "Final: Accordion C",
    title: "Pinned header and paged tray",
    win: "The finding and bar stay pinned while quotes open inside one padded tray, paged two at a time.",
    chips: ["Pinned finding + bar", "1–2 of 225 pager"],
  },
} as const;

export const COUNTS_FRAMES = {
  explored: ["Explored: two columns", "Explored: two rows", "Final: one split bar"],
  under: ["Each side gets its own column.", "Each side gets its own track.", "Both sides share one bar, out of 300."],
  palette: ["Dropped: single accent and stone", "Final: blue and brown"],
} as const;

export const DEPTH_DROPPED_PAIRS = [
  { tag: "Dropped: depth picker in the composer", line: "It asks for depth before the count is seen." },
  { tag: "Dropped: toggles on the whole answer", line: "One row forces the same depth on every claim." },
] as const;
export const DEPTH_STRIP_FRAMES = ["Lands closed", "The 225 open", "The 75 open", "Clip in place"] as const;
export const DEPTH_STRIP_MARKS = { open225: "Dropped: underline as the button", clip: "Kept: the bar stays pinned" } as const;
export const DEPTH_STRIP_NOTES = ["Dotted count at rest, no row cue", "", "Detached pills repeated the legend header", ""] as const;
export const DEPTH_ENTRIES = [
  { tag: "Kept, then refined", name: "Lane rows", line: "The whole row is the button, with its count and a chevron." },
  { tag: "Explored, not kept", name: "Peek on hover", line: "Names show before a click. Touch has no hover, so a tap opens the quotes directly." },
  { tag: "Explored, not kept", name: "Evidence page", line: "Quotes get the full panel, and the question leaves the screen." },
] as const;
export const DEPTH_KEY = [
  "Click a row or bar segment to test the resting chevron",
  "Opening a side marks its bar segment with a padded ring",
  "Step through quotes two at a time until the sample ends",
] as const;

export const CHART_TEMPLATES = [
  { form: "Split bar", q: "How do shoppers read ‘Arrives by Friday’?", basis: "Comprehension checks at Wayfair and Doctronic" },
  { form: "Own-group rows", q: "Do new and repeat shoppers read it the same way?", basis: "Group comparisons at Kalshi, and Dialogue’s own Coachella study" },
  { form: "Ranked rows", q: "What did shoppers ask for after checkout?", basis: "Trader wishlists at Kalshi, trust signals at Doctronic" },
  { form: "Preference rows", q: "Which delivery badge most changed confidence to add to cart?", basis: "Version tests at Suno and Kalshi" },
] as const;

export const EDGE_STATES = ["Thin data", "Two questions in one", "No interviews yet", "Clip failed"] as const;
export const EDGE_STATE_NOTES = [
  "Refuses a chart under 3 people and suggests a larger group.",
  "Answers the first ask and offers the second as a follow-up.",
  "Disables the composer until interview transcripts exist.",
  "Keeps the quote readable and offers an inline retry.",
] as const;

export const MEASURES = [
  "Source quotes opened per answer",
  "Clip plays per answer",
  "Answers shared or exported",
  "Thin flags followed up",
] as const;
