"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";

const HOVER = ["b", "c"];
const LOOP = ["a", "b"];

/** Hover option A is the default (data-qhover="a" is on the .dlg-short root in DialogueShortContent). `?hover=b|c` swaps in the other
    two quote-row hover options from short.css for reference. `?loop=a|b` sets data-loop on the root, which picks one of two loop
    resets for the flow player (short.css, and loopVariant in DialogueFlow). Any other value, or none, leaves the defaults. */
export default function ShortHoverSwitch() {
  const params = useSearchParams();
  const hoverValue = params.get("hover");
  const loopValue = params.get("loop");
  const hover = hoverValue && HOVER.includes(hoverValue) ? hoverValue : null;
  const loop = loopValue && LOOP.includes(loopValue) ? loopValue : null;
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = ref.current?.closest(".dlg-short");
    if (!root) return;
    if (hover) root.setAttribute("data-qhover", hover);
    if (loop) root.setAttribute("data-loop", loop);
    return () => {
      root.setAttribute("data-qhover", "a");
      root.removeAttribute("data-loop");
    };
  }, [hover, loop]);

  return hover || loop ? <span ref={ref} hidden /> : null;
}
