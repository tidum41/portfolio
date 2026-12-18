"use client";

import MacCursor from "@/components/MacCursor";
import PlayPauseButton from "@/components/PlayPauseButton";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import DialogueMotionStage from "@/components/dialogue/live/DialogueMotionStage";
import { STAGES, stageBox } from "@/components/dialogue/motion/stages";
import {
  CLIP_LANES_STEPS,
  FLOW_BY_ID,
  HERO_LANES_STEPS,
  type DlgApi,
  type FlowId,
  type FlowRunContext,
  type OffMarkSpec,
  type PointerAim,
} from "./flowScripts";

const EASE_IO = (p: number) =>
  p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;

// Round 1211 loop reset timings. Emil Kowalski's rule: motion is purposeful, short and ease-out, and an exit is faster
// than its enter. The two holds are stillness so the reader can read the end and find the start.
const LOOP_END_HOLD_MS = 2400;   // the end frame (on /short, the beat poster) stays long enough to read
const DIP_OUT_MS = 200;          // exit faster than enter
const DIP_IN_MS = 300;           // matches the recording's 300 ms enter
const LOOP_START_HOLD_MS = 1200; // the start frame sits still, no cursor, before the first action
/* Round 1211 loop reset (Mudit, Dec 11): loop A is the default on every Dialogue route. a slides the thread up and out of the panel
   and the start thread in from below; b cuts the thread in place; neither fades the panel. ?loop=fade brings back the old panel dip.
   The value goes on each .dlg-flow as data-loop, which flows.css styles. */
const loopChoice = (): "a" | "b" | "fade" => {
  if (typeof window === "undefined") return "a";
  const v = new URLSearchParams(window.location.search).get("loop");
  return v === "b" || v === "fade" ? v : "a";
};
const loopVariant = (): "a" | "b" | null => {
  const v = loopChoice();
  return v === "fade" ? null : v;
};

const CLICKABLE_SEL =
  'button, [role="button"], a, .dlg-live__bar, .dp-clip-quote, .dlg-depth__opt, .dlg-suggest, .dlg-live__send, .dlg-count-link, .dp-source-pill';

function isClickableElement(el: HTMLElement | null): boolean {
  if (!el) return false;
  if (el.matches('[data-target="thin-info"]')) return false;
  return el.matches(CLICKABLE_SEL) || Boolean(el.closest(CLICKABLE_SEL));
}

function getDlgApi(): DlgApi | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { __dlg?: DlgApi };
  return w.__dlg ?? null;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

interface OffMarkPos {
  y: number;
  label: string;
}

export interface DialogueFlowProps {
  id: FlowId;
  /** Start playing automatically on mount (ignored when prefers-reduced-motion is set). */
  autoPlay?: boolean;
  /** /dialogue/short: no side rail; the pause and play control sits on the figure well. Default false. */
  bare?: boolean;
  /** /dialogue/short: the last step to play (0-based); the flow holds there with the cursor faded out. Default: the last step. */
  endAt?: number;
  /** Replay from the start after the end, with a dip through the well. Off under reduced motion. Default true. */
  loop?: boolean;
  /** /dialogue and /dialogue/short: the answer's depth entry is the lane-row accordion. Default: the bar's side buttons. */
  depth?: "lanes";
}

/**
 * Self-contained real-code flow player for one /dialogue interaction.
 * Renders the /dialogue/motion stage frame and drives window.__dlg step by step.
 */
/** Panel heights (css px) for the lane-row accordion walkthroughs on desktop. Keep in step with short.css (--panel-h, --well-h). */
export const LANES_PANEL_H: Partial<Record<string, number>> = { hero: 713, side: 517 };

export default function DialogueFlow({ id, autoPlay = true, bare = false, endAt, loop = true, depth }: DialogueFlowProps) {
  const flow = FLOW_BY_ID[id];
  const steps =
    depth === "lanes" && id === "hero"
      ? HERO_LANES_STEPS
      : depth === "lanes" && id === "clip"
        ? CLIP_LANES_STEPS
        : flow.steps;
  const seamlessHero = depth === "lanes" && id === "hero";
  const last = Math.min(endAt ?? steps.length - 1, steps.length - 1);
  const stageMeta = STAGES[flow.demo];
  const baseBox = stageBox(flow.demo, false);
  const fitContent = flow.id === "before";
  /* r1214: with the lane-row accordion the open tray holds its pager, so hero and side need more panel height than the underline version
     (measured: the end beat's content minus the panel). Clip scrolls by design (the count is pinned), so it keeps its height. */
  const lanesH = depth === "lanes" ? LANES_PANEL_H[flow.id] : undefined;
  const box =
    flow.id === "clip"
      ? { ...baseBox, top: 24, panelH: 552, h: 600 }
      : flow.id === "hero"
        ? { ...baseBox, top: 24, panelH: lanesH ?? baseBox.panelH, h: (lanesH ?? baseBox.panelH) + 48 }
        : flow.id === "before"
          ? { ...baseBox, top: 24 }
          : lanesH
            ? { ...baseBox, panelH: lanesH, h: lanesH + 2 * baseBox.top }
            : baseBox;
  const padLeft = baseBox.top;
  const padRight = baseBox.w - baseBox.panelW - baseBox.top;

  const [mountKey, setMountKey] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [offMarkReady, setOffMarkReady] = useState(false);
  const [offPositions, setOffPositions] = useState<OffMarkPos[]>([]);
  const [dip, setDip] = useState<"out" | "in" | null>(null);
  const [loopAttr, setLoopAttr] = useState<"a" | "b" | "fade">("a");
  useEffect(() => { setLoopAttr(loopChoice()); }, []);
  const loopStartRef = useRef(false);
  // True while a looped-to start frame is still holding, before step 1 has run (so Play after Pause starts at step 1).
  const startHoldRef = useRef(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const cursorPosRef = useRef({ x: box.w - 40, y: box.h * 0.65, visible: false });
  const cursorModeRef = useRef<"arrow" | "pointer">("arrow");
  const hoveredElRef = useRef<HTMLElement | null>(null);
  const pressedElRef = useRef<HTMLElement | null>(null);

  // Playback engine refs so Play / Pause / Step forward / Replay stay race-free.
  const sessionRef = useRef(0);
  const stepIndexRef = useRef(0);
  const playingRef = useRef(false);
  const busyRef = useRef(false);
  const fastForwardRef = useRef(false);
  const holdCancelRef = useRef<(() => void) | null>(null);
  const queuedStepRef = useRef<number | null>(null);

  const applyCursorTransform = useCallback(() => {
    const el = cursorRef.current;
    if (!el) return;
    const { x, y } = cursorPosRef.current;
    // MacCursor puts its hotspot at (0, 0).
    el.style.transform = `translate(${x}px, ${y}px)`;
  }, []);

  const setCursorMode = useCallback(
    (mode: "arrow" | "pointer") => {
      cursorModeRef.current = mode;
      const el = cursorRef.current;
      if (el) {
        el.dataset.mode = mode;
        applyCursorTransform();
      }
    },
    [applyCursorTransform],
  );

  const clearInteractiveAttrs = useCallback(() => {
    if (hoveredElRef.current) {
      hoveredElRef.current.removeAttribute("data-flow-hover");
      hoveredElRef.current = null;
    }
    if (pressedElRef.current) {
      pressedElRef.current.removeAttribute("data-flow-press");
      pressedElRef.current = null;
    }
    setCursorMode("arrow");
  }, [setCursorMode]);

  const setHoverTarget = useCallback(
    (sel: string | null) => {
      if (hoveredElRef.current) {
        hoveredElRef.current.removeAttribute("data-flow-hover");
        hoveredElRef.current = null;
      }
      if (!sel || !frameRef.current) {
        setCursorMode("arrow");
        return;
      }
      const el = frameRef.current.querySelector<HTMLElement>(sel);
      if (el) {
        el.setAttribute("data-flow-hover", "");
        hoveredElRef.current = el;
        setCursorMode(isClickableElement(el) ? "pointer" : "arrow");
      } else {
        setCursorMode("arrow");
      }
    },
    [setCursorMode],
  );

  const setPressTarget = useCallback((sel: string | null) => {
    if (pressedElRef.current) {
      pressedElRef.current.removeAttribute("data-flow-press");
      pressedElRef.current = null;
    }
    if (!sel || !frameRef.current) return;
    const el = frameRef.current.querySelector<HTMLElement>(sel);
    if (el) {
      el.setAttribute("data-flow-press", "");
      pressedElRef.current = el;
    }
  }, []);

  const positionCursor = useCallback(
    (x: number, y: number, visible?: boolean) => {
      cursorPosRef.current.x = x;
      cursorPosRef.current.y = y;
      if (visible !== undefined) cursorPosRef.current.visible = visible;
      const el = cursorRef.current;
      if (!el) return;
      applyCursorTransform();
      if (visible !== undefined) {
        el.style.opacity = visible ? "1" : "0";
      }
    },
    [applyCursorTransform],
  );

  const hideCursor = useCallback(() => {
    cursorPosRef.current.visible = false;
    cursorModeRef.current = "arrow";
    const el = cursorRef.current;
    if (el) {
      el.style.opacity = "0";
      el.dataset.mode = "arrow";
      el.classList.remove("is-down");
    }
  }, []);

  const computeAim = useCallback(
    (sel: string, aim: PointerAim = {}): { x: number; y: number } | null => {
      const frame = frameRef.current;
      if (!frame) return null;
      const el = frame.querySelector<HTMLElement>(sel);
      if (!el) return null;
      const fr = frame.getBoundingClientRect();
      if (aim.afterText) {
        const range = document.createRange();
        range.selectNodeContents(el);
        const rects = [...range.getClientRects()];
        const last = rects[rects.length - 1];
        if (last) {
          return { x: last.right - fr.left + 16, y: last.top - fr.top + 2 };
        }
      }
      const r = el.getBoundingClientRect();
      const fx = aim.fx ?? 0.5;
      const fy = aim.fy ?? 0.5;
      const off = aim.off ?? 0;
      return {
        x: r.left - fr.left + r.width * fx,
        y: r.top - fr.top + r.height * fy + off,
      };
    },
    [],
  );

  const waitFrames = useCallback(
    (count: number, session: number) =>
      new Promise<void>((resolve) => {
        let left = count;
        const tick = () => {
          if (sessionRef.current !== session || left <= 0) {
            resolve();
            return;
          }
          left -= 1;
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
    [],
  );

  const waitForDlg = useCallback(
    (session: number) =>
      new Promise<DlgApi | null>((resolve) => {
        let tries = 0;
        const check = () => {
          if (sessionRef.current !== session) {
            resolve(null);
            return;
          }
          const d = getDlgApi();
          if (d) {
            resolve(d);
            return;
          }
          tries += 1;
          if (tries > 90) {
            resolve(null);
            return;
          }
          requestAnimationFrame(check);
        };
        requestAnimationFrame(check);
      }),
    [],
  );

  const waitForTarget = useCallback(
    (sel: string, session: number) =>
      new Promise<HTMLElement | null>((resolve) => {
        let tries = 0;
        const check = () => {
          if (sessionRef.current !== session) {
            resolve(null);
            return;
          }
          const el = frameRef.current?.querySelector<HTMLElement>(sel) ?? null;
          if (el) {
            resolve(el);
            return;
          }
          tries += 1;
          if (tries > 40) {
            resolve(null);
            return;
          }
          requestAnimationFrame(check);
        };
        check();
      }),
    [],
  );

  const sleep = useCallback(
    (ms: number, session: number, allowFastForward = true) =>
      new Promise<void>((resolve) => {
        if (ms <= 0 || sessionRef.current !== session) {
          resolve();
          return;
        }
        if (allowFastForward && fastForwardRef.current) {
          resolve();
          return;
        }
        const t = window.setTimeout(() => {
          if (holdCancelRef.current === cancel) holdCancelRef.current = null;
          resolve();
        }, ms);
        const cancel = () => {
          window.clearTimeout(t);
          if (holdCancelRef.current === cancel) holdCancelRef.current = null;
          resolve();
        };
        holdCancelRef.current = cancel;
      }),
    [],
  );

  const makeContext = useCallback(
    (session: number, instant: boolean): FlowRunContext => ({
      api: () => (sessionRef.current === session ? getDlgApi() : null),
      instant,
      setHover: (sel) => {
        if (sessionRef.current !== session) return;
        setHoverTarget(sel);
      },
      hold: async (ms) => {
        if (instant || fastForwardRef.current || sessionRef.current !== session) return;
        await sleep(ms, session, true);
      },
      cursorTo: async (sel, aim = {}) => {
        if (instant || fastForwardRef.current || sessionRef.current !== session) return;
        const el = await waitForTarget(sel, session);
        if (!el || sessionRef.current !== session || fastForwardRef.current) return;
        const toInitial = computeAim(sel, aim);
        if (!toInitial) return;

        // While travelling between targets, show the normal OS arrow until arrival.
        setCursorMode("arrow");

        if (!cursorPosRef.current.visible) {
          const lx = aim.lx ?? 54;
          const startX = Math.max(12, Math.min(box.w - 16, toInitial.x + lx));
          const startY = Math.max(12, Math.min(box.h - 16, toInitial.y));
          positionCursor(startX, startY, true);
          const lead = aim.lead ?? 150;
          if (lead > 0) await sleep(lead, session, true);
          if (sessionRef.current !== session || fastForwardRef.current) return;
        }

        const duration = aim.ms ?? 500;
        const from = { x: cursorPosRef.current.x, y: cursorPosRef.current.y };
        const t0 = performance.now();

        await new Promise<void>((resolve) => {
          const tick = () => {
            if (sessionRef.current !== session || fastForwardRef.current) {
              resolve();
              return;
            }
            const p = Math.min(1, (performance.now() - t0) / duration);
            const target = aim.track ? (computeAim(sel, aim) ?? toInitial) : toInitial;
            const dx = target.x - from.x;
            const dy = target.y - from.y;
            const e = EASE_IO(p);
            const bow = Math.sin(Math.PI * e) * 0.08;
            positionCursor(from.x + dx * e - dy * bow, from.y + dy * e + dx * bow, true);
            if (p < 1) {
              requestAnimationFrame(tick);
            } else {
              resolve();
            }
          };
          requestAnimationFrame(tick);
        });

        if (sessionRef.current !== session || fastForwardRef.current) return;
        if (aim.hoverSel) {
          setHoverTarget(aim.hoverSel);
        } else {
          setCursorMode("arrow");
        }
      },
      press: async (restMs = 250, hoverSel) => {
        if (instant || fastForwardRef.current || sessionRef.current !== session) return;
        if (hoverSel) setHoverTarget(hoverSel);
        await sleep(restMs, session, true);
        if (sessionRef.current !== session || fastForwardRef.current) return;
        cursorRef.current?.classList.add("is-down");
        if (hoverSel) setPressTarget(hoverSel);
        await sleep(100, session, true);
        cursorRef.current?.classList.remove("is-down");
        setPressTarget(null);
      },
      ride: async (sel, ms) => {
        if (instant || fastForwardRef.current || sessionRef.current !== session) return;
        const el = frameRef.current?.querySelector<HTMLElement>(sel);
        const frame = frameRef.current;
        if (!el || !frame) {
          await sleep(ms, session, true);
          return;
        }
        const fr0 = frame.getBoundingClientRect();
        const r0 = el.getBoundingClientRect();
        const dx = cursorPosRef.current.x - (r0.left - fr0.left);
        const dy = cursorPosRef.current.y - (r0.top - fr0.top);
        const end = performance.now() + ms;

        await new Promise<void>((resolve) => {
          const tick = () => {
            if (sessionRef.current !== session || fastForwardRef.current) {
              resolve();
              return;
            }
            const curFrame = frameRef.current;
            const curEl = curFrame?.querySelector<HTMLElement>(sel);
            if (curFrame && curEl) {
              const fr = curFrame.getBoundingClientRect();
              const r = curEl.getBoundingClientRect();
              positionCursor(r.left - fr.left + dx, r.top - fr.top + dy, true);
            }
            if (performance.now() < end) {
              requestAnimationFrame(tick);
            } else {
              resolve();
            }
          };
          requestAnimationFrame(tick);
        });
      },
      cursorOut: async () => {
        if (sessionRef.current !== session) return;
        clearInteractiveAttrs();
        hideCursor();
        if (!instant && !fastForwardRef.current) {
          await sleep(150, session, true);
        }
      },
      loopDip: async (onClear: () => void) => {
        if (instant || fastForwardRef.current || sessionRef.current !== session) {
          onClear();
          return;
        }
        const lv = loopVariant();
        hideCursor();
        clearInteractiveAttrs();
        if (lv !== "b") setDip("out");
        await sleep(lv === "a" ? 240 : lv === "b" ? 0 : DIP_OUT_MS, session, false);
        if (sessionRef.current !== session) return;
        onClear();
        if (lv === "a") setDip("in");
        await waitFrames(2, session);
        if (sessionRef.current !== session) return;
        setDip(null);
        await sleep(lv === "a" ? DIP_IN_MS + 120 : lv === "b" ? 0 : DIP_IN_MS, session, false);
      },
    }),
    [
      box.h,
      box.w,
      clearInteractiveAttrs,
      computeAim,
      hideCursor,
      positionCursor,
      setCursorMode,
      setHoverTarget,
      setPressTarget,
      sleep,
      waitFrames,
      waitForTarget,
    ],
  );

  const executeFrom = useCallback(
    async (startIdx: number, startContinuous: boolean, session: number, startInstant = false) => {
      const dlg = await waitForDlg(session);
      if (!dlg || sessionRef.current !== session) return;

      let i = startIdx;
      let continuous = startContinuous;
      let instant = startInstant;

      while (i <= last) {
        if (sessionRef.current !== session) return;
        stepIndexRef.current = i;
        setStepIndex(i);
        setOffMarkReady(false);
        busyRef.current = true;
        fastForwardRef.current = instant;

        const step = steps[i];
        try {
          await step.run(makeContext(session, instant));
        } finally {
          busyRef.current = false;
        }

        if (sessionRef.current !== session) return;
        if (step.offMarks && step.offMarks.length > 0) {
          setOffMarkReady(true);
        }

        // If the user clicked Step forward while this step was running, honor that queued step immediately.
        if (queuedStepRef.current !== null) {
          const nextQueued = queuedStepRef.current;
          queuedStepRef.current = null;
          fastForwardRef.current = false;
          if (nextQueued < steps.length) {
            await waitFrames(2, session);
            i = nextQueued;
            continuous = false;
            instant = prefersReducedMotion();
            continue;
          }
          return;
        }

        if (!continuous) {
          return;
        }

        if (i < last) {
          if (instant) {
            await waitFrames(2, session);
          } else {
            await sleep(step.holdMs, session, false);
          }
          if (sessionRef.current !== session || (!instant && !playingRef.current)) {
            return;
          }
        } else if (seamlessHero && loop && !instant && playingRef.current && !prefersReducedMotion()) {
          // Step 2 already ran Loop A and landed back on the exact closed answer (= step 0): wrap cleanly with zero jump.
          await sleep(step.holdMs, session, false);
          if (sessionRef.current !== session || !playingRef.current) {
            setPlaying(false);
            return;
          }
          i = 0;
          continue;
        }

        i += 1;
      }

      if (last < steps.length - 1 && sessionRef.current === session) { clearInteractiveAttrs(); hideCursor(); }
      if (loop && continuous && !instant && playingRef.current && sessionRef.current === session && !prefersReducedMotion()) {
        await sleep(LOOP_END_HOLD_MS, session, false); // cancellable: Pause cancels it via holdCancelRef
        if (sessionRef.current !== session || !playingRef.current) { setPlaying(false); return; }
        const lv = loopVariant();
        hideCursor(); clearInteractiveAttrs(); if (lv !== "b") setDip("out");
        await sleep(lv === "a" ? 240 : lv === "b" ? 0 : DIP_OUT_MS, session, false);
        if (sessionRef.current !== session || !playingRef.current) { setDip(null); setPlaying(false); return; }
        loopStartRef.current = true;
        setStepIndex(0); setOffMarkReady(false); setOffPositions([]);
        if (lv === "a") setDip("in"); // the start thread waits below the panel, then slides in
        setMountKey((k) => k + 1); // the existing Replay path: remounts the stage at the start frame
        return; // playing stays true through the reset
      }
      if (sessionRef.current === session) {
        playingRef.current = false;
        setPlaying(false);
      }
    },
    [steps, seamlessHero, makeContext, sleep, waitForDlg, waitFrames, last, loop, clearInteractiveAttrs, hideCursor],
  );

  // Start flow on mount or Replay (mountKey change).
  useEffect(() => {
    sessionRef.current += 1;
    const session = sessionRef.current;
    stepIndexRef.current = 0;
    busyRef.current = false;
    fastForwardRef.current = false;
    queuedStepRef.current = null;
    startHoldRef.current = false;
    clearInteractiveAttrs();
    hideCursor();

    const reduced = prefersReducedMotion();
    if (reduced) {
      playingRef.current = false;
      const startTimer = window.setTimeout(() => {
        if (sessionRef.current !== session) return;
        setPlaying(false);
        void executeFrom(0, true, session, true);
      }, 0);
      return () => {
        window.clearTimeout(startTimer);
        sessionRef.current += 1;
        holdCancelRef.current?.();
        clearInteractiveAttrs();
      };
    }

    const fromLoop = loopStartRef.current;
    loopStartRef.current = false;
    if (autoPlay || fromLoop) {
      playingRef.current = true;
      startHoldRef.current = fromLoop;
      let raf = 0;
      if (fromLoop) raf = requestAnimationFrame(() => { raf = requestAnimationFrame(() => setDip(null)); }); // fade the start frame in
      const startTimer = window.setTimeout(() => {
        if (sessionRef.current !== session) return;
        if (fromLoop && !playingRef.current) return; // paused during the start hold
        startHoldRef.current = false;
        setPlaying(true);
        void executeFrom(0, true, session, false);
      }, fromLoop ? DIP_IN_MS + (loopVariant() ? 600 : LOOP_START_HOLD_MS) : 60);
      return () => {
        cancelAnimationFrame(raf);
        window.clearTimeout(startTimer);
        sessionRef.current += 1;
        holdCancelRef.current?.();
        clearInteractiveAttrs();
      };
    }

    return () => {
      sessionRef.current += 1;
      holdCancelRef.current?.();
      clearInteractiveAttrs();
    };
  }, [autoPlay, clearInteractiveAttrs, executeFrom, hideCursor, id, mountKey]);

  // Measure and level any active off-mark notes once the flagged step settles.
  const activeOffMarks: readonly OffMarkSpec[] | undefined = offMarkReady
    ? steps[stepIndex]?.offMarks
    : undefined;
  useEffect(() => {
    let rafId = 0;
    if (!activeOffMarks || activeOffMarks.length === 0) {
      rafId = requestAnimationFrame(() => setOffPositions([]));
      return () => cancelAnimationFrame(rafId);
    }
    const tick = () => {
      const wrap = wrapRef.current;
      const frame = frameRef.current;
      if (wrap && frame) {
        const wr = wrap.getBoundingClientRect();
        const next: OffMarkPos[] = [];
        for (const spec of activeOffMarks) {
          const target = frame.querySelector<HTMLElement>(spec.sel);
          if (!target) continue;
          const tr = target.getBoundingClientRect();
          if (tr.width <= 0 || tr.height <= 0) continue;
          const y = tr.top - wr.top + tr.height * (spec.fy ?? 0.5) + (spec.offsetY ?? 0);
          next.push({ y, label: spec.label });
        }
        setOffPositions((cur) => {
          if (
            cur.length === next.length &&
            cur.every(
              (c, idx) => Math.abs(c.y - next[idx].y) < 0.5 && c.label === next[idx].label,
            )
          ) {
            return cur;
          }
          return next;
        });
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [activeOffMarks, mountKey]);

  const handleReplay = useCallback(() => {
    holdCancelRef.current?.();
    sessionRef.current += 1;
    playingRef.current = !prefersReducedMotion();
    setStepIndex(0);
    setOffMarkReady(false);
    setOffPositions([]);
    setMountKey((k) => k + 1);
  }, []);

  const handlePause = useCallback(() => {
    playingRef.current = false;
    setPlaying(false);
    holdCancelRef.current?.();
  }, []);

  const handlePlay = useCallback(() => {
    const reduced = prefersReducedMotion();
    if (stepIndexRef.current >= last) {
      if (loop && !reduced) {
        hideCursor();
        setDip("out");
        playingRef.current = true;
        setPlaying(true); // the control shows Pause for the whole cycle
        window.setTimeout(() => { loopStartRef.current = true; handleReplay(); }, DIP_OUT_MS);
      } else handleReplay();
      return;
    }
    if (startHoldRef.current) {
      // Play after a Pause during the start hold: step 1 has not run yet.
      startHoldRef.current = false;
      playingRef.current = true;
      setPlaying(true);
      void executeFrom(0, true, sessionRef.current, reduced);
      return;
    }
    if (busyRef.current) {
      playingRef.current = true;
      setPlaying(true);
      return;
    }
    const session = sessionRef.current;
    playingRef.current = true;
    setPlaying(true);
    void executeFrom(stepIndexRef.current + 1, true, session, reduced);
  }, [executeFrom, handleReplay, hideCursor, last, loop]);

  const handleStepForward = useCallback(() => {
    const nextIdx = stepIndexRef.current + 1;
    if (nextIdx > last) return;
    playingRef.current = false;
    setPlaying(false);
    const session = sessionRef.current;
    if (busyRef.current) {
      queuedStepRef.current = nextIdx;
      fastForwardRef.current = true;
      holdCancelRef.current?.();
      return;
    }
    holdCancelRef.current?.();
    void executeFrom(nextIdx, false, session, prefersReducedMotion());
  }, [executeFrom, last]);

  const currentStep = steps[stepIndex] ?? steps[0];
  const atEnd = stepIndex >= last;

  return (
    <section className={bare ? "dlg-flow dlg-flow--bare" : "dlg-flow"} data-loop={loopAttr} data-flow-id={flow.id} aria-label={flow.title}>
      <div className="dlg-flow__main">
        <div className="dlg-flow__stage-col">
          <div className="dlg-flow__viewport">
            <div
              ref={wrapRef}
              className={`dlg-flow__stage-wrap${fitContent ? " dlg-flow__stage-wrap--fit" : ""}`}
              style={
                fitContent
                  ? { width: `${box.w}px` }
                  : { width: `${box.w}px`, height: `${box.h}px` }
              }
            >
              <div
                ref={frameRef}
                id="frame"
                className={`dialogue-rachel-frame dialogue-rachel-frame--${stageMeta.tone} dlg-motion-frame dlg-flow__stage${fitContent ? " dlg-flow__stage--before" : ""}`}
                style={
                  fitContent
                    ? {
                        width: `${box.w}px`,
                        padding: `${box.top}px ${padRight}px ${box.top}px ${padLeft}px`,
                      }
                    : {
                        width: `${box.w}px`,
                        height: `${box.h}px`,
                        padding: `${box.top}px ${padRight}px ${box.top}px ${padLeft}px`,
                      }
                }
              >
                <div
                  className="dialogue-product-root dp-chat-panel-typography dlg-motion-frame__panel"
                  data-zoom={1}
                  data-dip={dip ?? undefined}
                  style={
                    fitContent
                      ? { width: `${box.panelW}px` }
                      : { width: `${box.panelW}px`, height: `${box.panelH}px` }
                  }
                >
                  <DialogueMotionStage key={`${flow.id}-${mountKey}`} demo={flow.demo} tabsTop depth={depth} />
                </div>
                <div
                  ref={cursorRef}
                  className="dlg-flow__cursor"
                  data-mode="arrow"
                  aria-hidden
                >
                  <MacCursor />
                </div>
              </div>

              {offPositions.length > 0 ? (
                <div className="dlg-flow__overlay" aria-live="polite">
                  {offPositions.map((pos) => (
                    <div key={pos.label} className="dlg-note" data-on="" style={{ ["--y" as string]: `${pos.y}px` } as CSSProperties}>
                      <span className="dlg-note__line" />
                      <span className="dlg-note__text" data-copy-status="proposal">{pos.label}</span>
                    </div>
                  ))}
                </div>
              ) : null}
              {bare && !prefersReducedMotion() ? (
                <PlayPauseButton isPlaying={playing} onToggle={playing ? handlePause : handlePlay} />
              ) : null}
            </div>
          </div>
        </div>

        {bare ? null : (
          <aside className="dlg-flow__rail" aria-label="Flow status and playback controls">
            <p className="dlg-flow__counter" data-flow-counter="" data-copy-status="proposal">
              Step {stepIndex + 1} of {steps.length}
            </p>

            <p className="dlg-flow__caption" data-copy-status="proposal">
              {currentStep.caption}
            </p>

            {flow.ruledOut ? (
              <p className="dlg-flow__ruled" data-copy-status="proposal">
                <span className="dlg-flow__ruled-line" aria-hidden />
                <span>{flow.ruledOut}</span>
              </p>
            ) : null}

            <div className="dlg-flow__controls" role="group" aria-label="Flow playback controls">
              {playing ? (
                <button
                  type="button"
                  className="dlg-flow__btn dlg-flow__btn--primary"
                  onClick={handlePause}
                  data-flow-control="pause"
                  data-copy-status="proposal"
                >
                  <span className="dlg-flow__shape dlg-flow__shape--pause" aria-hidden>
                    <span />
                    <span />
                  </span>
                  Pause
                </button>
              ) : (
                <button
                  type="button"
                  className="dlg-flow__btn dlg-flow__btn--primary"
                  onClick={handlePlay}
                  data-flow-control="play"
                  data-copy-status="proposal"
                >
                  <span className="dlg-flow__shape dlg-flow__shape--play" aria-hidden />
                  Play
                </button>
              )}

              <button
                type="button"
                className="dlg-flow__btn"
                onClick={handleReplay}
                data-flow-control="replay"
                data-copy-status="proposal"
              >
                Replay
              </button>

              <button
                type="button"
                className="dlg-flow__btn"
                onClick={handleStepForward}
                disabled={atEnd}
                data-flow-control="step"
                data-copy-status="proposal"
              >
                Step forward
              </button>
            </div>
          </aside>
        )}
      </div>
    </section>
  );
}
