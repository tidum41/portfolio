"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import DialogueMotionStage from "@/components/dialogue/live/DialogueMotionStage";
import { STAGES, stageBox } from "@/components/dialogue/motion/stages";
import {
  FLOW_BY_ID,
  type DlgApi,
  type FlowId,
  type FlowRunContext,
  type OffMarkSpec,
  type PointerAim,
} from "./flowScripts";

const EASE_IO = (p: number) =>
  p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;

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
  x: number;
  y: number;
  label: string;
  side: "left" | "right";
}

export interface DialogueFlowProps {
  id: FlowId;
  /** Start playing automatically on mount (ignored when prefers-reduced-motion is set). */
  autoPlay?: boolean;
  /** A/B proposal for the "225 of 300 shoppers" count phrase in clip flow. */
  countHighlight?: "plain" | "chip";
  /** A/B proposal for the play/duration pill surface on quote rows. */
  pillSurface?: "always" | "hover";
  /** Optional A/B toggle bar rendered directly above the stage. */
  optionBar?: ReactNode;
}

/**
 * Self-contained real-code flow player for one /dialogue interaction.
 * Renders the /dialogue/motion stage frame and drives window.__dlg step by step.
 */
export default function DialogueFlow({
  id,
  autoPlay = true,
  countHighlight = "plain",
  pillSurface = "always",
  optionBar,
}: DialogueFlowProps) {
  const flow = FLOW_BY_ID[id];
  const stageMeta = STAGES[flow.demo];
  const baseBox = stageBox(flow.demo, false);
  const fitContent = flow.id === "before";
  const box =
    flow.id === "clip"
      ? { ...baseBox, top: 24, panelH: 552, h: 600 }
      : flow.id === "hero"
        ? { ...baseBox, top: 24, h: baseBox.panelH + 48 }
        : flow.id === "before"
          ? { ...baseBox, top: 24 }
          : baseBox;
  const padLeft = baseBox.top;
  const padRight = baseBox.w - baseBox.panelW - baseBox.top;

  const [mountKey, setMountKey] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [offMarkReady, setOffMarkReady] = useState(false);
  const [offPositions, setOffPositions] = useState<OffMarkPos[]>([]);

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
    const isPointer = cursorModeRef.current === "pointer";
    const hotX = isPointer ? 9 : 5;
    const hotY = 2;
    el.style.transform = `translate(${x - hotX}px, ${y - hotY}px)`;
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
          const lead = aim.lead ?? 140;
          if (lead > 0) await sleep(lead, session, true);
          if (sessionRef.current !== session || fastForwardRef.current) return;
        }

        const duration = aim.ms ?? 520;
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
      press: async (restMs = 240, hoverSel) => {
        if (instant || fastForwardRef.current || sessionRef.current !== session) return;
        if (hoverSel) setHoverTarget(hoverSel);
        await sleep(restMs, session, true);
        if (sessionRef.current !== session || fastForwardRef.current) return;
        cursorRef.current?.classList.add("is-down");
        if (hoverSel) setPressTarget(hoverSel);
        await sleep(160, session, true);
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
          await sleep(220, session, true);
        }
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

      while (i < flow.steps.length) {
        if (sessionRef.current !== session) return;
        stepIndexRef.current = i;
        setStepIndex(i);
        setOffMarkReady(false);
        busyRef.current = true;
        fastForwardRef.current = instant;

        const step = flow.steps[i];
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
          if (nextQueued < flow.steps.length) {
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

        if (i < flow.steps.length - 1) {
          if (instant) {
            await waitFrames(2, session);
          } else {
            await sleep(step.holdMs, session, false);
          }
          if (sessionRef.current !== session || (!instant && !playingRef.current)) {
            return;
          }
        }

        i += 1;
      }

      if (sessionRef.current === session) {
        playingRef.current = false;
        setPlaying(false);
      }
    },
    [flow.steps, makeContext, sleep, waitForDlg, waitFrames],
  );

  // Start flow on mount or Replay (mountKey change).
  useEffect(() => {
    sessionRef.current += 1;
    const session = sessionRef.current;
    stepIndexRef.current = 0;
    busyRef.current = false;
    fastForwardRef.current = false;
    queuedStepRef.current = null;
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

    if (autoPlay) {
      playingRef.current = true;
      const startTimer = window.setTimeout(() => {
        if (sessionRef.current !== session) return;
        setPlaying(true);
        void executeFrom(0, true, session, false);
      }, 60);
      return () => {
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

  // Measure and pin any active off-mark dots once the flagged step settles.
  const activeOffMarks: readonly OffMarkSpec[] | undefined = offMarkReady
    ? flow.steps[stepIndex]?.offMarks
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
          const x = tr.left - wr.left + tr.width * (spec.fx ?? 1) + (spec.offsetX ?? 0);
          const y = tr.top - wr.top + tr.height * (spec.fy ?? 0.5) + (spec.offsetY ?? 0);
          const side = spec.side ?? (x > box.w * 0.65 ? "left" : "right");
          next.push({ x, y, label: spec.label, side });
        }
        setOffPositions((cur) => {
          if (
            cur.length === next.length &&
            cur.every(
              (c, idx) =>
                Math.abs(c.x - next[idx].x) < 0.5 &&
                Math.abs(c.y - next[idx].y) < 0.5 &&
                c.label === next[idx].label &&
                c.side === next[idx].side,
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
  }, [activeOffMarks, box.w, mountKey]);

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
    if (stepIndexRef.current >= flow.steps.length - 1) {
      handleReplay();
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
  }, [executeFrom, flow.steps.length, handleReplay]);

  const handleStepForward = useCallback(() => {
    const nextIdx = stepIndexRef.current + 1;
    if (nextIdx >= flow.steps.length) return;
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
  }, [executeFrom, flow.steps.length]);

  const currentStep = flow.steps[stepIndex] ?? flow.steps[0];
  const atEnd = stepIndex >= flow.steps.length - 1;

  return (
    <section className="dlg-flow" data-flow-id={flow.id} aria-label={flow.title}>
      <div className="dlg-flow__main">
        <div className="dlg-flow__stage-col">
          {optionBar ? <div className="dlg-flow__options">{optionBar}</div> : null}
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
                data-pill-surface={pillSurface}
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
                  style={
                    fitContent
                      ? { width: `${box.panelW}px` }
                      : { width: `${box.panelW}px`, height: `${box.panelH}px` }
                  }
                >
                  <DialogueMotionStage
                    key={`${flow.id}-${mountKey}`}
                    demo={flow.demo}
                    countHighlight={countHighlight}
                  />
                </div>
                <div
                  ref={cursorRef}
                  className="dialogue-product-root dlg-flow__cursor"
                  data-mode="arrow"
                  aria-hidden
                >
                  <svg className="dlg-flow__cursor-svg dlg-flow__cursor-svg--arrow" viewBox="0 0 24 24">
                    <path
                      d="M5 2.5v16.2l3.8-3.7 2.8 6.1 2.2-1-2.8-6h5.5z"
                      fill="var(--dp-black)"
                      stroke="var(--dp-card)"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <svg className="dlg-flow__cursor-svg dlg-flow__cursor-svg--hand" viewBox="0 0 24 24">
                    <path
                      d="M9.5 2.2c.8 0 1.4.6 1.4 1.4v6.2c.4-.3.9-.5 1.4-.5.9 0 1.5.5 1.7 1.1.4-.3.9-.4 1.4-.4.9 0 1.5.5 1.7 1.2.4-.2.8-.3 1.2-.3.9 0 1.6.7 1.6 1.6v3.8c0 2.8-1.7 5.2-4.8 5.2h-2.9c-1.8 0-3.2-.9-4.3-2.3l-2.6-3.4c-.5-.6-.4-1.6.2-2.1.6-.5 1.5-.4 2.1.2l.5.6V3.6c0-.8.6-1.4 1.4-1.4z"
                      fill="var(--dp-card)"
                      stroke="var(--dp-black)"
                      strokeWidth="1.4"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                    <path
                      d="M11 10.6v3.2M13.8 11.2v2.8M16.6 11.8v2.2"
                      fill="none"
                      stroke="var(--dp-black)"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>

              {offPositions.length > 0 ? (
                <div className="dialogue-product-root dlg-flow__overlay" aria-live="polite">
                  {offPositions.map((pos) => (
                    <div
                      key={pos.label}
                      className="dlg-flow__off-mark"
                      data-side={pos.side}
                      style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
                    >
                      <span className="dlg-flow__off-dot" aria-hidden />
                      <span className="dlg-flow__off-label" data-copy-status="proposal">
                        {pos.label}
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <aside className="dlg-flow__rail" aria-label="Flow status and playback controls">
          <p className="dlg-flow__counter" data-flow-counter="" data-copy-status="proposal">
            Step {stepIndex + 1} of {flow.steps.length}
          </p>

          <p className="dlg-flow__caption" data-copy-status="proposal">
            {currentStep.caption}
          </p>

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
      </div>
    </section>
  );
}
