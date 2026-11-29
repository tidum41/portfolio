"use client";

import { useLayoutEffect, useRef, useState } from "react";
import OrderFormSlice from "@/components/joola/product/OrderFormSlice";
import { PLATE_W } from "@/components/joola/v30/Plate";

const SHEET_W = 760;
const PAD = 40;

/**
 * Start beat: the blurred order form at its 1440 size (760px), scaled with the plate by the
 * same factor as every capture frame (plate width / 910), so it never reflows or truncates.
 */
export default function ScaledSheet({ label }: { label: string }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ k: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const measure = () => setBox({ k: o.clientWidth / PLATE_W, h: i.offsetHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(o);
    return () => ro.disconnect();
  }, []);

  const k = box?.k ?? 1;
  const h = box ? (box.h + PAD * 2) * k : undefined;
  return (
    <div ref={outer} className="jv-plate jv-plate--sheet" role="img" aria-label={label} style={{ height: h }}>
      <div
        ref={inner}
        className="jv-sheet-wrap"
        style={{ width: SHEET_W, transform: `translateX(-50%) scale(${k})`, top: PAD * k }}
      >
        <OrderFormSlice className="jv-sheet" />
      </div>
    </div>
  );
}
