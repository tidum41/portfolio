"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";

const OPTIONS = ["a", "b", "c"];

/** `?hover=a|b|c` sets data-qhover on the .dlg-short root, which turns on one quote-row hover option in short.css.
    Any other value, or none, renders nothing and leaves the page as it is. */
export default function ShortHoverSwitch() {
  const value = useSearchParams().get("hover");
  const option = value && OPTIONS.includes(value) ? value : null;
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = ref.current?.closest(".dlg-short");
    if (!option || !root) return;
    root.setAttribute("data-qhover", option);
    return () => root.removeAttribute("data-qhover");
  }, [option]);

  return option ? <span ref={ref} hidden /> : null;
}
