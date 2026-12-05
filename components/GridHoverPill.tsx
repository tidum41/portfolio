"use client";

import { useEffect, useRef } from "react";

/**
 * Colorless home-grid hover pill (jaddens.page): a fixed label at
 * clientX+12, clientY+16. Position is set directly — no lerp, no
 * transition, instant show/hide. Fine pointers only; never on touch.
 */
export default function GridHoverPill() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const fineHover = () =>
      window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    const hide = () => {
      el.hidden = true;
      el.textContent = "";
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch" || !fineHover()) {
        hide();
        return;
      }
      const host =
        e.target instanceof Element
          ? e.target.closest<HTMLElement>("[data-hover-pill]")
          : null;
      const label = host?.getAttribute("data-hover-pill") ?? "";
      if (!label) {
        hide();
        return;
      }
      if (el.textContent !== label) el.textContent = label;
      el.hidden = false;
      el.style.left = `${e.clientX + 12}px`;
      el.style.top = `${e.clientY + 16}px`;
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", hide);
    window.addEventListener("blur", hide);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", hide);
      window.removeEventListener("blur", hide);
    };
  }, []);

  return <div ref={ref} className="grid-hover-pill" hidden aria-hidden="true" />;
}
