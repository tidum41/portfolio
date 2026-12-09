import type { MotionDemo } from "@/components/dialogue/motion/stages";

export interface DlgApi {
  type: (cps?: number) => Promise<void>;
  send: () => void;
  analyze: (on: boolean) => void;
  answer: () => void;
  side: (on: "friday" | "unsure" | boolean) => void;
  person: (name: string) => void;
  clip: (on: boolean) => void;
  line: () => void;
  mark: () => void;
  pick: (i: number) => void;
  level: (i: number) => void;
  note: (text: string, sel: string) => void;
  unnote: () => void;
  ask: () => void;
  reply: () => void;
  follow: (ms?: number) => void;
  top: (sel: string, pad?: number, ms?: number) => void;
  stick: (ms?: number, sel?: string, pad?: number) => void;
  stickEnd: (ms?: number, sel?: string, pad?: number) => void;
  chase: (ms?: number, rate?: number) => void;
  ana: () => void;
  thin: () => void;
  reveal: (sel: string, pad?: number, ms?: number) => void;
  clear: (ms?: number) => void;
  up: (ms?: number) => void;
  pause: () => void;
  deep: () => void;
  reset: () => void;
  restart: () => void;
}

export type FlowId =
  | "hero"
  | "side"
  | "clip"
  | "every"
  | "picker"
  | "toggles"
  | "thin"
  | "before"
  | "clip-mobile";

export interface PointerAim {
  fx?: number;
  fy?: number;
  off?: number;
  afterText?: boolean;
  ms?: number;
  track?: boolean;
  lead?: number;
  lx?: number;
  hoverSel?: string;
}

export interface OffMarkSpec {
  /** Selector inside #frame to anchor the review dot near. */
  sel: string;
  /** Five words or fewer describing the REVIEW.md inconsistency. */
  label: string;
  /** Optional anchor point inside the target box (defaults to right edge, vertically centered). */
  fx?: number;
  fy?: number;
  /** Pixel nudge so the dot sits beside text, never on top of it. */
  offsetX?: number;
  offsetY?: number;
  /** Place label to the left or right of the dot when near a frame edge. */
  side?: "left" | "right";
}

export interface FlowRunContext {
  api: () => DlgApi | null;
  hold: (ms: number) => Promise<void>;
  cursorTo: (sel: string, aim?: PointerAim) => Promise<void>;
  press: (restMs?: number, hoverSel?: string) => Promise<void>;
  ride: (sel: string, ms: number) => Promise<void>;
  cursorOut: () => Promise<void>;
  setHover: (sel: string | null) => void;
  instant: boolean;
  mobile: boolean;
}

export interface FlowStep {
  caption: string;
  holdMs: number;
  offMark?: OffMarkSpec;
  run: (ctx: FlowRunContext) => Promise<void>;
}

export interface FlowDefinition {
  id: FlowId;
  title: string;
  demo: MotionDemo;
  mobile?: boolean;
  steps: readonly FlowStep[];
}

const SEG_FRIDAY = ".dp-chart-stack__seg[data-focal]";
const SEG_UNSURE = ".dp-chart-stack__seg:not([data-focal])";

export const FLOW_LIST: readonly FlowDefinition[] = [
  {
    id: "hero",
    title: "Hero ask",
    demo: "hero",
    steps: [
      {
        caption: "The researcher asks how shoppers read 'Arrives by Friday'.",
        holdMs: 650,
        async run(ctx) {
          const d = ctx.api();
          if (!d) return;
          if (!ctx.instant) {
            await d.type(40);
            await ctx.hold(150);
          }
          ctx.api()?.send();
          ctx.api()?.analyze(true);
          if (!ctx.instant) {
            await ctx.hold(400);
          }
        },
      },
      {
        caption: "The count answer lands with 225 of 300 shoppers highlighted.",
        holdMs: 900,
        async run(ctx) {
          ctx.api()?.answer();
        },
      },
      {
        caption: "Tapping 225 opens Ana's quote and the person pills below the bar.",
        holdMs: 1400,
        offMark: {
          sel: ".dlg-hero-head__count",
          label: "Group label repeats twice",
          fx: 1,
          fy: 0.5,
          offsetX: 12,
          side: "right",
        },
        async run(ctx) {
          await ctx.cursorTo(SEG_FRIDAY, {
            fx: 0.5,
            fy: 0.15,
            ms: 500,
            hoverSel: ".dlg-live__bar",
          });
          await ctx.press(260, ".dlg-live__bar");
          ctx.api()?.ana();
          await ctx.ride(SEG_FRIDAY, 450);
          await ctx.cursorOut();
          ctx.api()?.top(".dlg-fill", 12, ctx.instant ? 0 : 500);
          if (!ctx.instant) {
            await ctx.hold(550);
          }
        },
      },
    ],
  },
  {
    id: "side",
    title: "Tap a count side",
    demo: "side",
    steps: [
      {
        caption: "The 225 side starts open with two shopper quotes below the bar.",
        holdMs: 900,
        async run(ctx) {
          if (!ctx.instant) {
            await ctx.cursorTo(".dp-chart-viz-card .dp-chart-title", {
              afterText: true,
              ms: 240,
              track: false,
              lead: 0,
            });
          }
        },
      },
      {
        caption: "Tapping 75 swaps in Mei and Owen from the unsure group.",
        holdMs: 1900,
        offMark: {
          sel: ".dp-chart-stack__lane[data-focal] .dp-chart-stack__lane-value",
          label: "Dimmed 225 stays pink",
          fx: 0.5,
          fy: 1,
          offsetY: 12,
          side: "right",
        },
        async run(ctx) {
          await ctx.cursorTo(SEG_UNSURE, {
            fx: 0.5,
            fy: 0.15,
            ms: 350,
            hoverSel: ".dlg-live__bar",
          });
          await ctx.press(160, ".dlg-live__bar");
          ctx.api()?.side("unsure");
          ctx.setHover(null);
          await ctx.cursorTo(".dp-chart-viz-card .dp-chart-title", {
            afterText: true,
            ms: 350,
            track: false,
          });
        },
      },
      {
        caption: "Tapping 225 switches back to the larger group without shifting the bar.",
        holdMs: 1600,
        async run(ctx) {
          await ctx.cursorTo(SEG_FRIDAY, {
            fx: 0.5,
            fy: 0.15,
            ms: 500,
            hoverSel: ".dlg-live__bar",
          });
          await ctx.press(260, ".dlg-live__bar");
          ctx.api()?.side("friday");
          ctx.setHover(null);
          await ctx.cursorTo(".dp-chart-viz-card .dp-chart-title", {
            afterText: true,
            ms: 350,
            track: false,
          });
          await ctx.cursorOut();
        },
      },
    ],
  },
  {
    id: "clip",
    title: "Clip with pinned count",
    demo: "clip",
    steps: [
      {
        caption: "The answer starts closed with the 225 of 300 count bar ready to tap.",
        holdMs: 800,
        async run() {
          // Initial answered closed state of demo="clip".
        },
      },
      {
        caption: "Tapping 225 promotes the group header and opens the person pills.",
        holdMs: 1100,
        async run(ctx) {
          await ctx.cursorTo(SEG_FRIDAY, {
            fx: 0.5,
            fy: 0.15,
            ms: 480,
            hoverSel: ".dlg-live__bar",
          });
          await ctx.press(200, ".dlg-live__bar");
          ctx.api()?.side("friday");
          ctx.setHover(null);
          if (!ctx.instant) {
            await ctx.hold(420);
          }
        },
      },
      {
        caption: "Tapping Ana opens her clip and transcript while the count bar stays pinned.",
        holdMs: 2200,
        async run(ctx) {
          await ctx.cursorTo('[data-target="quote-ana"]', {
            fx: 0.93,
            fy: 0.55,
            ms: 550,
            hoverSel: '[data-target="quote-ana"]',
          });
          await ctx.press(220, '[data-target="quote-ana"]');
          ctx.api()?.clip(true);
          ctx.setHover(null);
          if (!ctx.instant) {
            await ctx.hold(30);
          }
          ctx.api()?.stickEnd(ctx.instant ? 0 : 560, ".dp-clip-quote--selected", 24);
          await ctx.ride('[data-target="quote-ana"]', 1600);
        },
      },
      {
        caption: "Tapping Ana again folds the clip back without losing the count.",
        holdMs: 1400,
        async run(ctx) {
          await ctx.cursorTo('[data-target="quote-ana"]', {
            fx: 0.93,
            fy: 0.14,
            ms: 480,
            hoverSel: '[data-target="quote-ana"]',
          });
          await ctx.press(220, '[data-target="quote-ana"]');
          ctx.api()?.clip(false);
          ctx.setHover(null);
          ctx.api()?.up(ctx.instant ? 0 : 500);
          await ctx.ride('[data-target="quote-ana"]', 750);
          await ctx.cursorOut();
        },
      },
    ],
  },
  {
    id: "every",
    title: "First try: stacked stream",
    demo: "every",
    steps: [
      {
        caption: "First try: tapping 75 lists its quotes right inside the chat stream.",
        holdMs: 1100,
        async run(ctx) {
          await ctx.cursorTo(SEG_UNSURE, {
            fx: 0.5,
            fy: 0.15,
            ms: 450,
            hoverSel: ".dlg-live__bar",
          });
          await ctx.press(200, ".dlg-live__bar");
          ctx.api()?.side("unsure");
          ctx.setHover(null);
          if (!ctx.instant) {
            await ctx.hold(420);
          }
        },
      },
      {
        caption: "Opening Mei's clip pushes the count bar out of view above the panel.",
        holdMs: 2000,
        async run(ctx) {
          await ctx.cursorTo('[data-target="quote-mei"]', {
            fx: 0.93,
            fy: 0.55,
            ms: 420,
            hoverSel: '[data-target="quote-mei"]',
          });
          await ctx.press(160, '[data-target="quote-mei"]');
          ctx.api()?.clip(true);
          ctx.setHover(null);
          ctx.api()?.stick(ctx.instant ? 0 : 560, ".dp-side-sample__head", 16);
          await ctx.ride('[data-target="quote-mei"]', 1600);
        },
      },
      {
        caption: "Folding the clip scrolls the count bar back into view.",
        holdMs: 1400,
        async run(ctx) {
          await ctx.cursorTo('[data-target="quote-mei"]', {
            fx: 0.93,
            fy: 0.17,
            ms: 520,
            hoverSel: '[data-target="quote-mei"]',
          });
          await ctx.press(240, '[data-target="quote-mei"]');
          ctx.api()?.clip(false);
          ctx.setHover(null);
          ctx.api()?.up(ctx.instant ? 0 : 500);
          await ctx.ride('[data-target="quote-mei"]', 700);
          await ctx.cursorOut();
        },
      },
    ],
  },
  {
    id: "picker",
    title: "Depth picker in composer",
    demo: "picker",
    steps: [
      {
        caption: "The user picks Chart in the composer before typing a question.",
        holdMs: 500,
        async run(ctx) {
          await ctx.cursorTo('[data-target="depth-1"]', {
            fx: 0.78,
            fy: 0.5,
            ms: 550,
            lx: 0,
            hoverSel: '[data-target="depth-1"]',
          });
          await ctx.press(240, '[data-target="depth-1"]');
          ctx.api()?.pick(1);
          ctx.setHover(null);
          await ctx.ride('[data-target="depth-1"]', 300);
        },
      },
      {
        caption: "The question is typed while the depth stays set to Chart.",
        holdMs: 400,
        async run(ctx) {
          const d = ctx.api();
          if (!d) return;
          if (!ctx.instant) {
            await d.type(46);
            await ctx.hold(150);
          }
        },
      },
      {
        caption: "Tapping send runs the study query at the chosen depth.",
        holdMs: 650,
        async run(ctx) {
          await ctx.cursorTo('[data-target="send"]', {
            fx: 0.5,
            fy: 0.5,
            ms: 600,
            hoverSel: '[data-target="send"]',
          });
          await ctx.press(220, '[data-target="send"]');
          ctx.api()?.send();
          ctx.api()?.analyze(true);
          ctx.setHover(null);
          await ctx.ride('[data-target="send"]', 420);
          await ctx.cursorOut();
        },
      },
      {
        caption: "The reply returns the finding and count bar without extra quotes.",
        holdMs: 1600,
        async run(ctx) {
          ctx.api()?.answer();
          if (!ctx.instant) {
            await ctx.hold(120);
            ctx.api()?.stick(520);
            await ctx.hold(540);
          } else {
            ctx.api()?.follow(0);
          }
        },
      },
    ],
  },
  {
    id: "toggles",
    title: "Depth level tabs",
    demo: "toggles",
    steps: [
      {
        caption: "Tapping Chart reveals the 225 of 300 count bar under the finding.",
        holdMs: 750,
        async run(ctx) {
          await ctx.cursorTo('[data-target="level-1"]', {
            fx: 0.84,
            fy: 0.5,
            ms: 300,
            track: true,
            hoverSel: '[data-target="level-1"]',
          });
          await ctx.press(140, '[data-target="level-1"]');
          ctx.api()?.level(1);
          ctx.setHover(null);
          await ctx.ride('[data-target="level-1"]', 420);
        },
      },
      {
        caption: "Tapping People opens the 225 shoppers below the bar.",
        holdMs: 900,
        async run(ctx) {
          await ctx.cursorTo('[data-target="level-2"]', {
            fx: 0.84,
            fy: 0.5,
            ms: 350,
            track: true,
            hoverSel: '[data-target="level-2"]',
          });
          await ctx.press(200, '[data-target="level-2"]');
          ctx.api()?.level(2);
          ctx.setHover(null);
          await ctx.ride('[data-target="level-2"]', 650);
        },
      },
      {
        caption: "Each quote row already carries a play chip for its clip.",
        holdMs: 1100,
        async run(ctx) {
          await ctx.cursorTo('[data-target="quote-ana"]', {
            fx: 0.93,
            fy: 0.55,
            ms: 450,
            hoverSel: '[data-target="quote-ana"]',
          });
        },
      },
      {
        caption: "Tapping Insight folds the bar and quotes back to one sentence.",
        holdMs: 1600,
        async run(ctx) {
          ctx.setHover(null);
          await ctx.cursorTo('[data-target="level-0"]', {
            fx: 0.84,
            fy: 0.5,
            ms: 450,
            track: true,
            hoverSel: '[data-target="level-0"]',
          });
          await ctx.press(200, '[data-target="level-0"]');
          ctx.api()?.level(0);
          ctx.setHover(null);
          await ctx.ride('[data-target="level-0"]', 700);
          await ctx.cursorOut();
        },
      },
    ],
  },
  {
    id: "thin",
    title: "Thin data and follow-up",
    demo: "thin",
    steps: [
      {
        caption: "Two of 300 shoppers triggers an early-signal flag instead of a chart.",
        holdMs: 850,
        async run(ctx) {
          ctx.api()?.thin();
        },
      },
      {
        caption: "Hovering the info icon explains why there is no chart yet.",
        holdMs: 1500,
        offMark: {
          sel: '[data-target="thin-flag"]',
          label: "Tooltip covers flag text",
          fx: 1,
          fy: 0.5,
          offsetX: 10,
          side: "right",
        },
        async run(ctx) {
          await ctx.cursorTo('[data-target="thin-info"]', {
            fx: 0.3,
            fy: 0.5,
            ms: 450,
            lx: -36,
            hoverSel: '[data-target="thin-info"]',
          });
          ctx.setHover('[data-target="thin-info"]');
        },
      },
      {
        caption: "Tapping a suggested follow-up asks about 125 repeat shoppers.",
        holdMs: 700,
        async run(ctx) {
          ctx.setHover(null);
          await ctx.cursorTo('[data-target="chip-0"] .dlg-thin__chip-q', {
            afterText: true,
            ms: 520,
            hoverSel: '[data-target="chip-0"]',
          });
          await ctx.press(220, '[data-target="chip-0"]');
          ctx.api()?.ask();
          ctx.setHover(null);
          if (!ctx.instant) {
            await ctx.hold(100);
          }
          await ctx.cursorOut();
          ctx.api()?.follow(ctx.instant ? 0 : 500);
        },
      },
      {
        caption: "The follow-up returns an 88 of 125 count bar in the same thread.",
        holdMs: 1700,
        async run(ctx) {
          ctx.api()?.reply();
          if (!ctx.instant) {
            await ctx.hold(100);
            ctx.api()?.follow(600);
            await ctx.hold(620);
          } else {
            ctx.api()?.follow(0);
          }
        },
      },
    ],
  },
  {
    id: "before",
    title: "Before: prose answer",
    demo: "before",
    steps: [
      {
        caption: "The old study chat receives the same delivery-date question.",
        holdMs: 550,
        async run(ctx) {
          ctx.api()?.send();
        },
      },
      {
        caption: "The reply prints a prose wall and raw text with no count bar.",
        holdMs: 650,
        async run(ctx) {
          for (let i = 0; i < 5; i++) {
            ctx.api()?.line();
            if (!ctx.instant) {
              await ctx.hold(320);
            }
          }
        },
      },
      {
        caption: "Words like 'Many found' hide how many shoppers actually said it.",
        holdMs: 1600,
        async run(ctx) {
          ctx.api()?.mark();
          if (!ctx.instant) {
            await ctx.hold(420);
          }
          ctx.api()?.note("Unstated count", ".dlg-mark");
          if (!ctx.instant) {
            await ctx.hold(450);
          }
        },
      },
    ],
  },
  {
    id: "clip-mobile",
    title: "Compact phone clip",
    demo: "clip",
    mobile: true,
    steps: [
      {
        caption: "At phone width, the answer starts closed with the count bar ready to tap.",
        holdMs: 800,
        async run() {
          // Initial answered closed state at compact 320px phone width.
        },
      },
      {
        caption: "Tapping 225 opens the group header and Ana's quote below it.",
        holdMs: 1050,
        async run(ctx) {
          await ctx.cursorTo(SEG_FRIDAY, {
            fx: 0.5,
            fy: 0.15,
            ms: 480,
            hoverSel: ".dlg-live__bar",
          });
          await ctx.press(200, ".dlg-live__bar");
          ctx.api()?.side("friday");
          ctx.setHover(null);
          if (!ctx.instant) {
            await ctx.hold(420);
          }
        },
      },
      {
        caption: "Opening Ana's clip keeps the count bar pinned at the top of the phone card.",
        holdMs: 2200,
        offMark: {
          sel: ".dp-qplayer__bar",
          label: "Scrub hidden, quote repeats",
          fx: 1,
          fy: 0.5,
          offsetX: 12,
          side: "right",
        },
        async run(ctx) {
          await ctx.cursorTo('[data-target="quote-ana"]', {
            fx: 0.9,
            fy: 0.55,
            ms: 520,
            hoverSel: '[data-target="quote-ana"]',
          });
          await ctx.press(220, '[data-target="quote-ana"]');
          ctx.api()?.clip(true);
          ctx.setHover(null);
          if (!ctx.instant) {
            await ctx.hold(30);
          }
          ctx.api()?.stickEnd(ctx.instant ? 0 : 560, ".dp-clip-quote--selected", 12);
          await ctx.ride('[data-target="quote-ana"]', 1600);
        },
      },
      {
        caption: "Tapping Ana again folds the clip back cleanly.",
        holdMs: 1400,
        async run(ctx) {
          await ctx.cursorTo('[data-target="quote-ana"]', {
            fx: 0.9,
            fy: 0.14,
            ms: 480,
            hoverSel: '[data-target="quote-ana"]',
          });
          await ctx.press(220, '[data-target="quote-ana"]');
          ctx.api()?.clip(false);
          ctx.setHover(null);
          ctx.api()?.up(ctx.instant ? 0 : 500);
          await ctx.ride('[data-target="quote-ana"]', 750);
          await ctx.cursorOut();
        },
      },
    ],
  },
];

export const FLOW_BY_ID: Record<FlowId, FlowDefinition> = FLOW_LIST.reduce(
  (acc, flow) => {
    acc[flow.id] = flow;
    return acc;
  },
  {} as Record<FlowId, FlowDefinition>,
);

export function isFlowId(value: string | undefined): value is FlowId {
  return Boolean(value && value in FLOW_BY_ID);
}
