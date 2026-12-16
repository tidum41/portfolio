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
  pinUnder: (sel: string, ms?: number) => void;
  clear: (ms?: number) => void;
  up: (ms?: number) => void;
  pause: () => void;
  deep: () => void;
  reset: () => void;
  restart: () => void;
  pageNext: () => void;
}

export type FlowId =
  | "hero"
  | "side"
  | "clip"
  | "every"
  | "picker"
  | "toggles"
  | "thin"
  | "before";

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
  /** Selector inside #frame the note sits level with. */
  sel: string;
  /** Five words or fewer describing an issue that is still off. */
  label: string;
  /** Optional height inside the target box (defaults to vertically centered). */
  fy?: number;
  /** Pixel nudge up or down. */
  offsetY?: number;
}

export interface FlowRunContext {
  api: () => DlgApi | null;
  hold: (ms: number) => Promise<void>;
  cursorTo: (sel: string, aim?: PointerAim) => Promise<void>;
  press: (restMs?: number, hoverSel?: string) => Promise<void>;
  ride: (sel: string, ms: number) => Promise<void>;
  cursorOut: () => Promise<void>;
  setHover: (sel: string | null) => void;
  loopDip: (onClear: () => void) => Promise<void>;
  instant: boolean;
}

export interface FlowStep {
  caption: string;
  holdMs: number;
  offMarks?: readonly OffMarkSpec[];
  run: (ctx: FlowRunContext) => Promise<void>;
}

export interface FlowDefinition {
  id: FlowId;
  title: string;
  demo: MotionDemo;
  steps: readonly FlowStep[];
  /** One line under the caption naming an option that was ruled out, and why. */
  ruledOut?: string;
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
        holdMs: 300,
        async run(ctx) {
          const d = ctx.api();
          if (!d) return;
          if (!ctx.instant) {
            await d.type(40);
            await ctx.hold(150);
          }
          ctx.api()?.send();
          if (!ctx.instant) {
            await ctx.hold(150);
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
        async run(ctx) {
          await ctx.cursorTo(SEG_FRIDAY, {
            fx: 0.5,
            fy: 0.5,
            ms: 500,
            hoverSel: '[data-target="side-friday"]',
          });
          await ctx.press(250, '[data-target="side-friday"]');
          ctx.api()?.ana();
          await ctx.ride(SEG_FRIDAY, 450);
          await ctx.cursorOut();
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
              ms: 300,
              track: false,
              lead: 0,
            });
          }
        },
      },
      {
        caption: "Tapping 75 swaps in Mei and Owen from the unsure group.",
        holdMs: 1900,
        async run(ctx) {
          await ctx.cursorTo(SEG_UNSURE, {
            fx: 0.5,
            fy: 0.5,
            ms: 500,
            hoverSel: '[data-target="side"]',
          });
          await ctx.press(250, '[data-target="side"]');
          ctx.api()?.side("unsure");
          ctx.setHover(null);
          await ctx.cursorTo(".dp-chart-viz-card .dp-chart-title", {
            afterText: true,
            ms: 300,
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
            fy: 0.5,
            ms: 500,
            hoverSel: '[data-target="side-friday"]',
          });
          await ctx.press(250, '[data-target="side-friday"]');
          ctx.api()?.side("friday");
          ctx.setHover(null);
          await ctx.cursorTo(".dp-chart-viz-card .dp-chart-title", {
            afterText: true,
            ms: 300,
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
        caption: "The answer starts closed with the 225 of 300 count card ready to tap.",
        holdMs: 800,
        async run() {
          // Initial answered closed state of demo="clip".
        },
      },
      {
        caption: "Tapping 225 highlights the bar side and opens the person pills below.",
        holdMs: 1100,
        async run(ctx) {
          await ctx.cursorTo(SEG_FRIDAY, {
            fx: 0.5,
            fy: 0.5,
            ms: 500,
            hoverSel: '[data-target="side-friday"]',
          });
          await ctx.press(250, '[data-target="side-friday"]');
          ctx.api()?.side("friday");
          ctx.setHover(null);
          if (!ctx.instant) {
            await ctx.hold(420);
          }
        },
      },
      {
        caption: "Tapping Ana opens her clip and transcript below the pinned count card.",
        holdMs: 2200,
        async run(ctx) {
          await ctx.cursorTo('[data-target="quote-ana"]', {
            fx: 0.9,
            fy: 0.4,
            ms: 500,
            hoverSel: '[data-target="quote-ana"]',
          });
          await ctx.press(250, '[data-target="quote-ana"]');
          ctx.api()?.clip(true);
          ctx.setHover(null);
          // Two frames later, once React has rendered the selected row (called at once, there is nothing to pin yet).
          requestAnimationFrame(() => requestAnimationFrame(() => ctx.api()?.pinUnder(".dp-clip-quote--selected", ctx.instant ? 0 : 300)));
          await ctx.ride('[data-target="quote-ana"]', 1600);
        },
      },
      {
        caption: "Tapping Ana again folds the clip back without losing the count.",
        holdMs: 1400,
        async run(ctx) {
          await ctx.cursorTo('[data-target="quote-ana"] .dp-clip-quote__who', {
            fx: 0.5,
            fy: 0.5,
            ms: 500,
            hoverSel: '[data-target="quote-ana"]',
          });
          await ctx.press(250, '[data-target="quote-ana"]');
          ctx.setHover(null);
          ctx.api()?.up(ctx.instant ? 0 : 250);
          if (!ctx.instant) await ctx.hold(260);
          ctx.api()?.clip(false);
          await ctx.ride('[data-target="quote-ana"]', 500);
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
            fy: 0.5,
            ms: 500,
            hoverSel: '[data-target="side"]',
          });
          await ctx.press(250, '[data-target="side"]');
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
            fx: 0.9,
            fy: 0.4,
            ms: 500,
            hoverSel: '[data-target="quote-mei"]',
          });
          await ctx.press(250, '[data-target="quote-mei"]');
          ctx.api()?.clip(true);
          ctx.setHover(null);
          ctx.api()?.top(".dp-side-sample__head", 16, ctx.instant ? 0 : 300);
          await ctx.ride('[data-target="quote-mei"]', 1600);
        },
      },
      {
        caption: "Folding the clip scrolls the count bar back into view.",
        holdMs: 1400,
        async run(ctx) {
          await ctx.cursorTo('[data-target="quote-mei"] .dp-clip-quote__who', {
            fx: 0.5,
            fy: 0.5,
            ms: 500,
            hoverSel: '[data-target="quote-mei"]',
          });
          await ctx.press(250, '[data-target="quote-mei"]');
          ctx.api()?.clip(false);
          ctx.setHover(null);
          ctx.api()?.up(ctx.instant ? 0 : 300);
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
            ms: 500,
            lx: 0,
            hoverSel: '[data-target="depth-1"]',
          });
          await ctx.press(250, '[data-target="depth-1"]');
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
        holdMs: 300,
        async run(ctx) {
          await ctx.cursorTo('[data-target="send"]', {
            fx: 0.5,
            fy: 0.5,
            ms: 500,
            hoverSel: '[data-target="send"]',
          });
          await ctx.press(250, '[data-target="send"]');
          ctx.api()?.send();
          ctx.setHover(null);
          await ctx.cursorOut();
        },
      },
      {
        caption: "The reply returns the finding and count bar without extra quotes.",
        holdMs: 1600,
        async run(ctx) {
          ctx.api()?.answer();
          if (!ctx.instant) {
            ctx.api()?.follow(300);
            await ctx.hold(300);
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
            ms: 500,
            track: true,
            hoverSel: '[data-target="level-1"]',
          });
          await ctx.press(250, '[data-target="level-1"]');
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
            ms: 500,
            track: true,
            hoverSel: '[data-target="level-2"]',
          });
          await ctx.press(250, '[data-target="level-2"]');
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
            fx: 0.9,
            fy: 0.4,
            ms: 500,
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
            ms: 500,
            track: true,
            hoverSel: '[data-target="level-0"]',
          });
          await ctx.press(250, '[data-target="level-0"]');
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
    ruledOut: "Ruled out: showing counts on follow-ups costs engineering effort and adds complexity for an unlikely case.",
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
        async run(ctx) {
          await ctx.cursorTo('[data-target="thin-info"]', {
            fx: 0.5,
            fy: 0.5,
            ms: 500,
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
            ms: 500,
            hoverSel: '[data-target="chip-0"]',
          });
          await ctx.press(250, '[data-target="chip-0"]');
          ctx.api()?.ask();
          ctx.setHover(null);
          if (!ctx.instant) {
            await ctx.hold(100);
          }
          await ctx.cursorOut();
          ctx.api()?.follow(ctx.instant ? 0 : 300);
        },
      },
      {
        caption: "The follow-up returns an 88 of 125 count bar in the same thread.",
        holdMs: 1700,
        async run(ctx) {
          ctx.api()?.reply();
          if (!ctx.instant) {
            await ctx.hold(100);
            ctx.api()?.follow(300);
            await ctx.hold(300);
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
        caption: "Vague words and unlinked quotes slow down verification.",
        holdMs: 0,
        offMarks: [
          { sel: ".dlg-before__quote:first-of-type", label: "Quotes detached" },
        ],
        async run(ctx) {
          const d = ctx.api();
          if (!d) return;
          d.send();
          for (let i = 0; i < 5; i++) d.line();
          d.mark();
          d.note("Unstated count", ".dlg-mark");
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

/* r1214 part 4 (/dialogue and /dialogue/short only; /dialogue/flows keeps FLOW_LIST):
   Hero starts on the finished closed answer (matching the poster to the pixel), holds ~1.2s, opens 225 ("1–2 of 225"),
   holds, then runs Loop A into the typed question and lands back on the closed answer with zero jump. */
export const HERO_LANES_STEPS: readonly FlowStep[] = [
  {
    caption: "The answer starts closed with 225 of 300 shoppers and both rows ready to open.",
    holdMs: 1200,
    async run() {
      // Initial answered closed state (pixel-identical to the wide poster).
    },
  },
  {
    caption: "Tapping 225 opens its quotes two at a time in one tray.",
    holdMs: 2200,
    async run(ctx) {
      await ctx.cursorTo('[data-target="side-friday"]', {
        fx: 0.5,
        fy: 0.5,
        ms: 500,
        hoverSel: '[data-target="side-friday"]',
      });
      await ctx.press(250, '[data-target="side-friday"]');
      ctx.api()?.ana();
      ctx.setHover(null);
      await ctx.ride('[data-target="side-friday"]', 450);
      await ctx.cursorOut();
    },
  },
  {
    caption: "Loop A resets the thread into the typed question and lands back on the closed answer.",
    holdMs: 300,
    async run(ctx) {
      const d = ctx.api();
      if (!d) return;
      await ctx.loopDip(() => ctx.api()?.restart());
      if (!ctx.instant) {
        await d.type(40);
        await ctx.hold(150);
        await ctx.cursorTo('[data-target="send"]', {
          fx: 0.5,
          fy: 0.5,
          ms: 350,
          hoverSel: '[data-target="send"]',
        });
        await ctx.press(180, '[data-target="send"]');
        ctx.setHover(null);
      }
      ctx.api()?.send();
      await ctx.cursorOut();
      if (!ctx.instant) {
        await ctx.hold(220);
      }
      ctx.api()?.answer();
    },
  },
];

/* r1214 part 4 (/dialogue and /dialogue/short only): closed -> open 225 -> Ana's clip & transcript with finding and bar
   pinned -> fold -> page once to "3–4 of 225" with a visible cursor press on the next arrow. End frame differs from hero. */
export const CLIP_LANES_STEPS: readonly FlowStep[] = [
  {
    caption: "The answer starts closed with the 225 of 300 count card ready to tap.",
    holdMs: 800,
    async run() {
      // Initial answered closed state.
    },
  },
  {
    caption: "Tapping 225 opens its quotes in one tray.",
    holdMs: 1100,
    async run(ctx) {
      await ctx.cursorTo('[data-target="side-friday"]', {
        fx: 0.5,
        fy: 0.5,
        ms: 500,
        hoverSel: '[data-target="side-friday"]',
      });
      await ctx.press(250, '[data-target="side-friday"]');
      ctx.api()?.side("friday");
      ctx.setHover(null);
      if (!ctx.instant) {
        await ctx.hold(420);
      }
    },
  },
  {
    caption: "Tapping Ana plays her clip and transcript inside the tray with the finding and bar pinned.",
    holdMs: 2000,
    async run(ctx) {
      await ctx.cursorTo('[data-target="quote-ana"]', {
        fx: 0.85,
        fy: 0.4,
        ms: 500,
        hoverSel: '[data-target="quote-ana"]',
      });
      await ctx.press(250, '[data-target="quote-ana"]');
      ctx.api()?.clip(true);
      ctx.setHover(null);
      requestAnimationFrame(() => requestAnimationFrame(() => ctx.api()?.pinUnder(".dp-clip-quote--selected", ctx.instant ? 0 : 300)));
      await ctx.ride('[data-target="quote-ana"]', 1400);
    },
  },
  {
    caption: "Tapping Ana again folds her clip back inside the tray.",
    holdMs: 900,
    async run(ctx) {
      await ctx.cursorTo('[data-target="quote-ana"] .dp-clip-quote__who', {
        fx: 0.5,
        fy: 0.5,
        ms: 450,
        hoverSel: '[data-target="quote-ana"]',
      });
      await ctx.press(250, '[data-target="quote-ana"]');
      ctx.setHover(null);
      ctx.api()?.up(ctx.instant ? 0 : 250);
      if (!ctx.instant) await ctx.hold(260);
      ctx.api()?.clip(false);
      await ctx.ride('[data-target="quote-ana"]', 400);
    },
  },
  {
    caption: "Tapping the next arrow pages to quotes 3–4 of 225.",
    holdMs: 2200,
    async run(ctx) {
      await ctx.cursorTo("[data-acc-next]", {
        fx: 0.5,
        fy: 0.5,
        ms: 450,
        hoverSel: "[data-acc-next]",
      });
      await ctx.press(250, "[data-acc-next]");
      ctx.api()?.pageNext();
      ctx.setHover(null);
      await ctx.cursorOut();
    },
  },
];
