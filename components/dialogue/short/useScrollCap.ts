"use client";

import { useEffect, type RefObject } from "react";

/** In a fixed-height panel an opened row can end under the composer. Scroll the thread just enough to show the open tray, capped so the answer's own
 *  title (the finding sentence) stays 8px or more below the top of the thread. If the tray is taller than the room, its last line may sit below the fold;
 *  the title never leaves. The title is measured at its natural place (the card's inner box), because a pinned title is sticky and always sits at the top.
 *  `legacy` (?acc=a): the r1213 rule, capped by the open row instead. */
export function useScrollCap(wrap: RefObject<HTMLElement | null>, open: unknown, legacy = false) {
  useEffect(() => {
    const root = wrap.current;
    const sc = root?.closest<HTMLElement>(".dp-study-chat__scroll");
    const row = root?.querySelector<HTMLElement>('[aria-expanded="true"]');
    const region = root?.querySelector<HTMLElement>(".dlg-depth-entry__tray[data-open]") ?? root?.querySelector<HTMLElement>(".dp-side-sample");
    if (!open || !root || !sc || !row || !region) return;
    const composer = sc.parentElement?.querySelector<HTMLElement>(".dp-study-chat__composer");
    const viewTop = sc.getBoundingClientRect().top;
    const viewBottom = composer ? composer.getBoundingClientRect().top : sc.getBoundingClientRect().bottom;
    const card = root.closest<HTMLElement>(".dp-chart-viz-card");
    const targetBottom = card ? Math.max(region.getBoundingClientRect().bottom, card.getBoundingClientRect().bottom) : region.getBoundingClientRect().bottom;
    const over = targetBottom - (viewBottom - 16);
    if (over <= 0) return;
    const inner = root.closest(".dp-chart-viz-card")?.querySelector<HTMLElement>(".dp-chart-viz-card__inner");
    const anchor = legacy ? row : inner ?? row;
    const room = anchor.getBoundingClientRect().top - viewTop - 8;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    sc.scrollBy({ top: Math.max(0, Math.min(over, room)), behavior: reduced ? "auto" : "smooth" });
  }, [wrap, open, legacy]);
}
