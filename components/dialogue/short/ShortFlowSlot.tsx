"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import DialogueRachelFrame from "@/components/dialogue/DialogueRachelFrame";
import DialogueFlow from "@/components/dialogue/flows/DialogueFlow";
import { FLOW_BY_ID, type FlowId } from "@/components/dialogue/flows/flowScripts";
import { DialogueDemoStill } from "@/components/dialogue/motion/DialogueDemoVideo";
import { STAGE_GUTTER, STAGE_PANEL_W, STAGES } from "@/components/dialogue/motion/stages";

/**
 * /dialogue and /dialogue/short: run one flow at a time and shows its live still otherwise. DialogueMotionStage publishes its driver on
 * the one global window.__dlg, so at most one DialogueFlow is mounted, and it mounts after every still on the page.
 */
type SlotId = "hero" | "side" | "clip" | "every" | "picker" | "toggles" | "thin";
/* "demo" is the ask-the-study chat. It competes for the stage like a slot, and no flow has its id, so none plays while it wins. */
type StageId = FlowId | "demo";

const STAGE_W = STAGE_GUTTER * 2 + STAGE_PANEL_W; // 535
const POSTER_SRC: Record<SlotId, string> = {
  hero: "/dialogue/motion/live-hero-ask.jpg",
  side: "/dialogue/motion/live-side.jpg",
  clip: "/dialogue/motion/live-clip.jpg",
  every: "/dialogue/motion/variant-every-full.jpg",
  picker: "/dialogue/motion/variant-picker-full.jpg",
  toggles: "/dialogue/motion/variant-toggles-full.jpg",
  thin: "/dialogue/motion/live-thin.jpg",
};
// /dialogue/short stops each flow on its beat, so its last frame is its poster (TASTE Round 14: no two end frames alike).
// r1214 part 4: clip with depth="lanes" runs all 5 steps (open -> clip -> fold -> page to "3–4 of 225").
const END_AT: Partial<Record<SlotId, number>> = { side: 1, every: 1 };

type ShortFlowState = {
  activeId: StageId | null;
  armedId: StageId | null;
  register: (id: StageId, el: Element) => () => void;
};

const ShortFlowContext = createContext<ShortFlowState>({ activeId: null, armedId: null, register: () => () => {} });

export function ShortFlowProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ activeId: StageId | null; armedId: StageId | null }>({ activeId: null, armedId: null });
  const slots = useRef(new Map<Element, StageId>());
  const ratios = useRef(new Map<StageId, number>());
  const observer = useRef<IntersectionObserver | null>(null);

  const getObserver = useCallback(() => {
    observer.current ??= new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = slots.current.get(e.target);
          if (id) ratios.current.set(id, e.intersectionRatio);
        }
        // Highest ratio of 0.5 or more wins; on a tie, the slot lower on the page. Otherwise the current one stays.
        let best: { id: StageId; ratio: number; el: Element } | null = null;
        for (const [el, id] of slots.current) {
          const ratio = ratios.current.get(id) ?? 0;
          if (ratio < 0.5) continue;
          const lower = best && Boolean(best.el.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
          if (!best || ratio > best.ratio || (ratio === best.ratio && lower)) best = { id, ratio, el };
        }
        if (!best) {
          // The running flow is fully out of view: unmount it so its poster returns.
          setState((cur) => (cur.activeId && (ratios.current.get(cur.activeId) ?? 0) === 0 ? { activeId: null, armedId: null } : cur));
          return;
        }
        const next = best.id;
        setState((cur) => (cur.activeId === next ? cur : { activeId: next, armedId: null }));
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    return observer.current;
  }, []);

  const register = useCallback(
    (id: StageId, el: Element) => {
      const io = getObserver();
      slots.current.set(el, id);
      io.observe(el);
      return () => {
        io.unobserve(el);
        slots.current.delete(el);
        ratios.current.delete(id);
      };
    },
    [getObserver],
  );

  // Two frames, so the outgoing slot's still (which writes window.__dlg) commits before the incoming flow mounts.
  useEffect(() => {
    const id = state.activeId;
    if (!id) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setState((cur) => (cur.activeId === id ? { activeId: id, armedId: id } : cur)));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [state.activeId]);

  return <ShortFlowContext.Provider value={{ ...state, register }}>{children}</ShortFlowContext.Provider>;
}

export function useShortFlowRegister() {
  return useContext(ShortFlowContext).register;
}

/** full: /dialogue plays each flow to its last step, as its recorded take did. /dialogue/short stops it on its beat (END_AT). */
export function ShortFlowSlot({ id, label, full = false, depth }: { id: SlotId; label: string; full?: boolean; /** "lanes": the walkthrough expands with the lane-row accordion (ShortDepthEntry). Left out, the bar and its side buttons. */ depth?: "lanes" }) {
  const { armedId, register } = useContext(ShortFlowContext);
  const ref = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState<boolean | null>(null);
  const tone = STAGES[FLOW_BY_ID[id].demo].tone;
  const [reduce, setReduce] = useState(false);
  // Under reduced motion the flow would jump straight to its end, which is the poster, so it never mounts.
  const live = fits === true && !reduce && armedId === id;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const unregister = register(id, el);
    const ro = new ResizeObserver(() => setFits(el.clientWidth >= STAGE_W));
    ro.observe(el);
    return () => {
      ro.disconnect();
      unregister();
    };
  }, [id, register]);

  return (
    <div ref={ref} data-short-slot={id}>
      {live ? (
        <DialogueRachelFrame tone={tone} className={`dlg-short-well dlg-short-well--${id}`}>
          <DialogueFlow id={id} bare endAt={full ? undefined : END_AT[id]} depth={depth} />
        </DialogueRachelFrame>
      ) : (
        <DialogueRachelFrame tone={tone} className={`dlg-short-well dlg-short-well--${id} dlg-short-well--poster`}>
          {id === "hero" ? (
            // The hero plays at 535px and up, so its poster there is the flow's first frame (the empty chat): no answer
            // flashes before the take starts. Narrower slots never play it, so they get the answer. Both render, and
            // short.css picks one by slot width, so the first paint is already right. Under reduced motion the flow never
            // mounts, so short.css shows the answer at every width.
            <>
              <div className="dlg-short-still dlg-short-still--wide">
                <DialogueDemoStill src={POSTER_SRC[id]} label={label} live={{ demo: FLOW_BY_ID[id].demo, still: "final", depth }} />
              </div>
              <div className="dlg-short-still dlg-short-still--narrow">
                <DialogueDemoStill src={POSTER_SRC[id]} label={label} live={{ demo: FLOW_BY_ID[id].demo, still: "beat", depth }} />
              </div>
            </>
          ) : (
            <DialogueDemoStill src={POSTER_SRC[id]} label={label} live={{ demo: FLOW_BY_ID[id].demo, still: "beat", depth }} />
          )}
        </DialogueRachelFrame>
      )}
    </div>
  );
}
