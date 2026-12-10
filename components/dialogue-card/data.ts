/**
 * Hearthside mock data, illustrative. Every value copied from hearthside.ts /
 * DialogueChartLibrary.tsx; nothing new.
 */
import type { Side } from "./timeline";

export const FINDING =
  "225 of 300 shoppers read ‘Arrives by Friday’ as this Friday, whatever day they ordered.";

export const TOTAL = 300;

export type Segment = {
  side: Side;
  label: string;
  value: number;
  focal: boolean;
  tone: "focal" | "neutral";
};

export const SEGMENTS: readonly Segment[] = [
  { side: "friday", label: "Read it as this Friday", value: 225, focal: true, tone: "focal" },
  { side: "unsure", label: "Unsure", value: 75, focal: false, tone: "neutral" },
];

export type People = {
  side: Side;
  /** Size of the group; "+n more" is this minus the two named people. */
  count: number;
  /** The quoted person: name, clip range and line. */
  lead: { name: string; time: string; quote: string };
  second: { name: string; time: string };
};

export const PEOPLE: readonly People[] = [
  {
    side: "unsure",
    count: 75,
    lead: {
      name: "Owen",
      time: "07:12–07:30",
      quote: "I’d assume Friday after I order, so I checked the date.",
    },
    second: { name: "Mei", time: "18:27" },
  },
  {
    side: "friday",
    count: 225,
    lead: { name: "Dev", time: "11:02–11:15", quote: "Friday means the closest one to me." },
    second: { name: "Ana", time: "04:10" },
  },
];

/* Scene B: the chart library's confidence dot plot. */
export const CONFIDENCE_TITLE = "How sure shoppers were about the delivery date, median score";
export const CONFIDENCE_MAX = 5;
export const CONFIDENCE_TICKS = [1, 2, 3, 4, 5] as const;
export const CONFIDENCE_NOTE = "Each dot is a group’s median score. 1 = not sure, 5 = sure.";
export const CONFIDENCE_ROWS = [
  { label: "New shoppers", value: 2, detail: "14 people", focal: true },
  { label: "Repeat shoppers", value: 4, detail: "125 people", focal: false },
] as const;
