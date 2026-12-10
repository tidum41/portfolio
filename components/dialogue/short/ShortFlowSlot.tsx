"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import DialogueRachelFrame from "@/components/dialogue/DialogueRachelFrame";
import DialogueFlow from "@/components/dialogue/flows/DialogueFlow";
import { FLOW_BY_ID, type FlowId } from "@/components/dialogue/flows/flowScripts";
import { DialogueDemoStill } from "@/components/dialogue/motion/DialogueDemoVideo";
import { STAGE_GUTTER, STAGE_PANEL_W, STAGES } from "@/components/dialogue/motion/stages";

/**
 * /dialogue/short: runs one flow at a time and shows its live still otherwise. DialogueMotionStage publishes its driver on
 * the one global window.__dlg, so at most one DialogueFlow is mounted, and it mounts after every still on the page.
 */
type SlotId = "hero" | "side" | "clip" | "every";

const STAGE_W = STAGE_GUTTER * 2 + STAGE_PANEL_W; // 535
const POSTER_SRC: Record<SlotId, string> = {
  hero: "/dialogue/motion/live-hero-ask.jpg",
  side: "/dialogue/motion/live-side.jpg",
  clip: "/dialogue/motion/live-clip.jpg",
  every: "/dialogue/motion/variant-every-full.jpg",
};
// Phones never play the hero, and its first frame is an empty chat, so phones get the count with its people instead.
const HERO_PHONE_LABEL = "The +223 more pill opened in the panel: the head line Read it as this Friday 225 stays pinned while four named shoppers scroll under it, then a line for the 221 more";

type ShortFlowState = {
  activeId: FlowId | null;
  armedId: FlowId | null;
  register: (id: FlowId, el: Element) => () => void;
};

const ShortFlowContext = createContext<ShortFlowState>({ activeId: null, armedId: null, register: () => () => {} });

export function ShortFlowProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ activeId: FlowId | null; armedId: FlowId | null }>({ activeId: null, armedId: null });
  const slots = useRef(new Map<Element, FlowId>());
  const ratios = useRef(new Map<FlowId, number>());
  const observer = useRef<IntersectionObserver | null>(null);

  const getObserver = useCallback(() => {
    observer.current ??= new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = slots.current.get(e.target);
          if (id) ratios.current.set(id, e.intersectionRatio);
        }
        // Highest ratio of 0.5 or more wins; on a tie, the slot lower on the page. Otherwise the current one stays.
        let best: { id: FlowId; ratio: number; el: Element } | null = null;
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
    (id: FlowId, el: Element) => {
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

export function ShortFlowSlot({ id, label }: { id: SlotId; label: string }) {
  const { armedId, register } = useContext(ShortFlowContext);
  const ref = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState<boolean | null>(null);
  const tone = STAGES[FLOW_BY_ID[id].demo].tone;
  const live = fits === true && armedId === id;
  const heroPhone = id === "hero" && fits === false;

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
          <DialogueFlow id={id} bare />
        </DialogueRachelFrame>
      ) : (
        <DialogueRachelFrame tone={tone} className={`dlg-short-well dlg-short-well--${id} dlg-short-well--poster`}>
          <DialogueDemoStill
            key={heroPhone ? "more" : "final"}
            src={POSTER_SRC[id]}
            label={heroPhone ? HERO_PHONE_LABEL : label}
            live={heroPhone ? { demo: "clip", still: "more" } : { demo: FLOW_BY_ID[id].demo, still: "final" }}
          />
        </DialogueRachelFrame>
      )}
    </div>
  );
}
