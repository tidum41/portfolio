import { useLayoutEffect } from "react";

/**
 * Keep-alive tabs (About, Archive) are display flips inside the root layout,
 * so Next.js never resets the scroll for them. Before the sticky nav, the
 * browser did it by accident: clicking a nav link focused it, and focusing a
 * link at the top of the document scrolled there. A sticky link is always in
 * view, so that stopped happening (and never happened for keyboard-free
 * clicks or in Safari). Land at the top on arrival, before paint. Work keeps
 * its own restore (PersistentWorkShell).
 */
export function useScrollTopOnArrival(visible: boolean) {
  useLayoutEffect(() => {
    if (visible) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [visible]);
}
