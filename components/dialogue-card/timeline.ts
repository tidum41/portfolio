/**
 * Dialogue home card choreography: one clock, one pure function.
 * Every beat start is derived from the constants below, so changing one
 * duration re-flows the whole loop. No React, no DOM.
 */

export const REST = 1600;
export const ENTER = 560;
export const HOVER = 260;
export const PRESS = 160;
export const OPEN_HOLD = 2600;
export const MOVE = 480;
export const CLEAR = 240;
export const EXIT = 440;
export const EXIT_LAG = 80;
export const TAIL = 240;
export const RISE = 240;
export const QUOTE_DELAY = 100;
export const GLYPH_DOWN = 100;
export const GLYPH_UP = 100;
export const FILL = 100;
export const FRAME = 160;
export const B_OUT = 180;
export const B_IN = 240;
export const DOT_DELAY = 160;
export const DOT_TRAVEL = 520;
export const DOT_STAGGER = 90;
export const DOT_FADE = 120;
export const VALUE_FADE = 160;
export const B_READ = 1200;
export const B_HOVER_HOLD = 1900;
export const B_HOVER_RELEASE_LAG = 70;
export const CURSOR_BOW = 0.06;
export const GLYPH_PRESS_SCALE = 0.9;
/** Rise distance of every entrance and clear, in panel px. */
export const RISE_PX = 6;

/* Scene A beats. */
const A_ENTER = REST;
const A_HOVER_UNSURE = A_ENTER + ENTER;
const A_PRESS_UNSURE = A_HOVER_UNSURE + HOVER;
const A_OPEN_UNSURE = A_PRESS_UNSURE + PRESS;
const A_MOVE = A_OPEN_UNSURE + OPEN_HOLD;
const A_HOVER_FRIDAY = A_MOVE + MOVE;
const A_PRESS_FRIDAY = A_HOVER_FRIDAY + HOVER;
const A_OPEN_FRIDAY = A_PRESS_FRIDAY + PRESS;
const A_CLEAR = A_OPEN_FRIDAY + OPEN_HOLD - CLEAR;
const A_EXIT = A_CLEAR + EXIT_LAG;
const A_TAIL = A_EXIT + EXIT;

/* Scene B beats. In A+B mode scene B replaces A's empty tail. */
const B_A_OUT = A_TAIL;
const B_BODY_IN = B_A_OUT + B_OUT;
const B_DOT_NEW = B_BODY_IN + DOT_DELAY;
const B_DOT_REPEAT = B_DOT_NEW + DOT_STAGGER;
const B_VALUE_NEW = B_DOT_NEW + DOT_TRAVEL;
const B_VALUE_REPEAT = B_DOT_REPEAT + DOT_TRAVEL;
const B_SETTLED = B_VALUE_REPEAT + VALUE_FADE;
const B_ENTER = B_SETTLED + B_READ;
const B_HOVER = B_ENTER + ENTER;
const B_EXIT = B_HOVER + B_HOVER_HOLD;
const B_HOVER_RELEASE = B_EXIT + B_HOVER_RELEASE_LAG;
const B_BODY_OUT = B_EXIT + EXIT;
const B_A_IN = B_BODY_OUT + B_OUT;

export const LOOP_A = A_TAIL + TAIL;
export const LOOP_AB = B_A_IN + B_IN;

export const BEATS = {
  a: {
    poster: 0,
    enter: A_ENTER,
    hoverUnsure: A_HOVER_UNSURE,
    pressUnsure: A_PRESS_UNSURE,
    openUnsure: A_OPEN_UNSURE,
    quoteIn: A_OPEN_UNSURE + QUOTE_DELAY,
    unsureSettled: A_OPEN_UNSURE + QUOTE_DELAY + RISE,
    move: A_MOVE,
    hoverFriday: A_HOVER_FRIDAY,
    pressFriday: A_PRESS_FRIDAY,
    openFriday: A_OPEN_FRIDAY,
    clear: A_CLEAR,
    exit: A_EXIT,
    tail: A_TAIL,
  },
  b: {
    aOut: B_A_OUT,
    bodyIn: B_BODY_IN,
    dotNew: B_DOT_NEW,
    dotRepeat: B_DOT_REPEAT,
    valueNew: B_VALUE_NEW,
    valueRepeat: B_VALUE_REPEAT,
    read: B_SETTLED,
    enter: B_ENTER,
    hover: B_HOVER,
    exit: B_EXIT,
    hoverRelease: B_HOVER_RELEASE,
    bodyOut: B_BODY_OUT,
    aIn: B_A_IN,
  },
} as const;

/** The reduced-motion still: Friday open and settled, the finding plus its evidence. */
export const STATIC_FRAME_MS = 7000;

export type DialogueCardScenes = "a" | "ab";
export type Side = "friday" | "unsure";
export type Selection = Side | "none";
/** Named cursor positions. "off-a" and "off-b" are past the stage's right edge. */
export type CursorAnchor = "off-a" | "off-b" | "unsure" | "friday" | "new";

export type CursorFrame = {
  from: CursorAnchor;
  to: CursorAnchor;
  /** Eased progress 0..1 from `from` to `to`. */
  p: number;
  /**
   * Perpendicular bow, as a signed fraction of the distance (0 for straight
   * exits). Negative bends the leftward move down, into the bar.
   */
  bow: number;
  down: boolean;
};

export type DotFrame = {
  /** Eased 0..1 along the axis, from zero to the row's value. */
  travel: number;
  opacity: number;
  /** Opacity of the value and the group size. */
  value: number;
};

export type DialogueCardFrame = {
  scene: "a" | "b";
  /** Which side reads as selected on the bar and legend. */
  side: Selection;
  /** Which people set is on screen (outlives `side` during the clear). */
  people: Selection;
  hover: Side | null;
  press: Side | null;
  /** Eased entrance progress of the first open's pills and quote (1 = at rest). */
  chips: number;
  quote: number;
  /** Eased progress of the clear (0 = at rest). */
  clear: number;
  cursor: CursorFrame | null;
  bodyA: { opacity: number; y: number };
  bodyB: { opacity: number; y: number };
  dots: [DotFrame, DotFrame];
  /** Scene B: the pointer rests on the New shoppers dot. */
  dotHover: boolean;
};

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);

/** A CSS cubic-bezier as a function of x, solved by bisection. */
function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (t: number, a: number, b: number) =>
    3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3;
  return (x: number): number => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let t = x;
    for (let i = 0; i < 24; i++) {
      t = (lo + hi) / 2;
      if (at(t, x1, x2) < x) lo = t;
      else hi = t;
    }
    return at(t, y1, y2);
  };
}

/** Dialogue's dlg-rise: entrance, clear and frame. */
export const rise = cubicBezier(0.2, 0, 0, 1);
/** The cursor leaving the frame: accelerates away, no settle. */
export const exitEase = cubicBezier(0.4, 0, 1, 1);
export const easeOut = cubicBezier(0, 0, 0.58, 1);
/** Minimum jerk, the velocity profile of a hand on a mouse. */
export function minJerk(x: number): number {
  const p = clamp01(x);
  return p * p * p * (10 + p * (-15 + 6 * p));
}

export function loopLength(scenes: DialogueCardScenes): number {
  return scenes === "ab" ? LOOP_AB : LOOP_A;
}

const REST_DOT: DotFrame = { travel: 0, opacity: 0, value: 0 };

function posterFrame(): DialogueCardFrame {
  return {
    scene: "a",
    side: "none",
    people: "none",
    hover: null,
    press: null,
    chips: 1,
    quote: 1,
    clear: 0,
    cursor: null,
    bodyA: { opacity: 1, y: 0 },
    bodyB: { opacity: 0, y: 0 },
    dots: [{ ...REST_DOT }, { ...REST_DOT }],
    dotHover: false,
  };
}

function travel(from: CursorAnchor, to: CursorAnchor, p: number, bow = CURSOR_BOW): CursorFrame {
  return { from, to, p: minJerk(p), bow, down: false };
}

function leave(from: CursorAnchor, to: CursorAnchor, p: number): CursorFrame {
  return { from, to, p: exitEase(p), bow: 0, down: false };
}

function at(anchor: CursorAnchor, down = false): CursorFrame {
  return { from: anchor, to: anchor, p: 1, bow: 0, down };
}

function sceneA(t: number): DialogueCardFrame {
  const f = posterFrame();
  const b = BEATS.a;

  /* Cursor. */
  if (t >= b.enter && t < b.hoverUnsure) f.cursor = travel("off-a", "unsure", (t - b.enter) / ENTER);
  else if (t >= b.hoverUnsure && t < b.move) f.cursor = at("unsure", t >= b.pressUnsure && t < b.openUnsure);
  /* This move bows downward so the hotspot stays on the bar and stays a hand. */
  else if (t >= b.move && t < b.hoverFriday) f.cursor = travel("unsure", "friday", (t - b.move) / MOVE, -CURSOR_BOW);
  else if (t >= b.hoverFriday && t < b.exit) f.cursor = at("friday", t >= b.pressFriday && t < b.openFriday);
  else if (t >= b.exit && t < b.tail) f.cursor = leave("friday", "off-a", (t - b.exit) / EXIT);

  /* Pointer states. */
  if (t >= b.hoverUnsure && t < b.openUnsure) f.hover = "unsure";
  if (t >= b.pressUnsure && t < b.openUnsure) f.press = "unsure";
  if (t >= b.hoverFriday && t < b.openFriday) f.hover = "friday";
  if (t >= b.pressFriday && t < b.openFriday) f.press = "friday";

  /* Selection. */
  if (t >= b.openUnsure && t < b.openFriday) {
    f.side = "unsure";
    f.people = "unsure";
    /* Only the loop's first open plays the entrance; the switch is a cut. */
    f.chips = rise((t - b.openUnsure) / RISE);
    f.quote = rise((t - b.openUnsure - QUOTE_DELAY) / RISE);
  } else if (t >= b.openFriday && t < b.clear) {
    f.side = "friday";
    f.people = "friday";
  } else if (t >= b.clear && t < b.clear + CLEAR) {
    /* The bar already reads unselected while the people are still leaving. */
    f.people = "friday";
    f.clear = rise((t - b.clear) / CLEAR);
  }
  return f;
}

function dotAt(t: number, start: number): DotFrame {
  const land = start + DOT_TRAVEL;
  return {
    travel: rise((t - start) / DOT_TRAVEL),
    opacity: clamp01((t - start) / DOT_FADE),
    value: easeOut((t - land) / VALUE_FADE),
  };
}

function sceneB(t: number): DialogueCardFrame {
  const f = posterFrame();
  const b = BEATS.b;

  if (t < b.bodyIn) {
    f.bodyA = { opacity: 1 - easeOut((t - b.aOut) / B_OUT), y: 0 };
    return f;
  }
  if (t >= b.aIn) {
    const p = rise((t - b.aIn) / B_IN);
    f.bodyA = { opacity: p, y: RISE_PX * (1 - p) };
    return f;
  }

  f.scene = "b";
  f.bodyA = { opacity: 0, y: 0 };
  if (t < b.bodyOut) {
    const p = rise((t - b.bodyIn) / B_IN);
    f.bodyB = { opacity: p, y: RISE_PX * (1 - p) };
  } else {
    f.bodyB = { opacity: 1 - easeOut((t - b.bodyOut) / B_OUT), y: 0 };
  }
  f.dots = [dotAt(t, b.dotNew), dotAt(t, b.dotRepeat)];

  if (t >= b.enter && t < b.hover) f.cursor = travel("off-b", "new", (t - b.enter) / ENTER);
  else if (t >= b.hover && t < b.exit) f.cursor = at("new");
  else if (t >= b.exit && t < b.bodyOut) f.cursor = leave("new", "off-b", (t - b.exit) / EXIT);
  f.dotHover = t >= b.hover && t < b.hoverRelease;
  return f;
}

/** Everything the card renders at one instant, as a pure function of time. */
export function frameAt(timeMs: number, scenes: DialogueCardScenes = "a"): DialogueCardFrame {
  const total = loopLength(scenes);
  const t = ((timeMs % total) + total) % total;
  return scenes === "ab" && t >= BEATS.b.aOut ? sceneB(t) : sceneA(t);
}

/**
 * Which segments carry the full selected frame, mirroring the card CSS: the
 * open side and the pressed side, except that a press on the other segment
 * drops the open one's frame in the same instant.
 */
export function selectedFrames(f: Pick<DialogueCardFrame, "side" | "press">): Side[] {
  return (["friday", "unsure"] as const).filter((s) => {
    if (f.press) return f.press === s;
    return f.side === s;
  });
}
