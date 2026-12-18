"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { useAcc } from "@/lib/dialogue/acc";

const HOVER = ["b", "c"];
const LOOP = ["b", "fade"];

/** Hover option A is the default (data-qhover="a" is on the .dlg-short root in DialogueShortContent). `?hover=b|c` swaps in the other
    two quote-row hover options from short.css for reference. Loop A is the default reset (data-loop="a" is on the root too). `?loop=b|fade` sets data-loop on the root, which picks one of the other two loop
    resets for the flow player (short.css, and loopVariant in DialogueFlow). `?acc=a|b` sets data-acc on the root (the r1213 accordion options, lib/dialogue/acc.ts; c is the default and is already on the root from the server, so the first paint is right). Any other value, or none, leaves the defaults. */
export default function ShortHoverSwitch() {
  const params = useSearchParams();
  const hoverValue = params.get("hover");
  const loopValue = params.get("loop");
  const hover = hoverValue && HOVER.includes(hoverValue) ? hoverValue : null;
  const loop = loopValue && LOOP.includes(loopValue) ? loopValue : null;
  const acc = useAcc();
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = ref.current?.closest(".dlg-short");
    if (!root) return;
    if (hover) root.setAttribute("data-qhover", hover);
    if (loop) root.setAttribute("data-loop", loop);
    if (acc !== "c") root.setAttribute("data-acc", acc);
    return () => {
      root.setAttribute("data-qhover", "a");
      root.setAttribute("data-loop", "a");
      root.setAttribute("data-acc", "c");
    };
  }, [hover, loop, acc]);

  return hover || loop || acc !== "c" ? <span ref={ref} hidden /> : null;
}
