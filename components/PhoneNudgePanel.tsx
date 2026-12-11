"use client";

// Phone-position nudge panel (?nudge on /ucla-sublease). Lazily loaded by
// PhoneNudge. Moves each phone (frame + screen, inside its card) with CSS
// `translate` / `scale`; PhoneMockup's internal video offsets are untouched.
// Imports `dialkit-real` because next.config aliases plain `dialkit` to a
// no-op stub in production builds.
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { DialRoot, useDialKitController } from "dialkit-real";
import "dialkit/styles.css";

const PHONES = ["d2", "d4-continuous", "d4-stepped", "solution"] as const;
type Range = [number, number, number, number];
const phone = () => ({
  x: [0, -40, 40, 1] as Range,
  y: [0, -40, 40, 1] as Range,
  scale: [1, 0.8, 1.2, 0.01] as Range,
});

const CONFIG = {
  d2: phone(),
  "d4-continuous": phone(),
  "d4-stepped": phone(),
  solution: phone(),
  copy: { type: "action" as const, label: "Copy values" },
  reset: { type: "action" as const, label: "Reset" },
};

type Vals = Record<(typeof PHONES)[number], { x: number; y: number; scale: number }>;

function json(v: Vals) {
  const out: Record<string, { x: number; y: number; scale: number }> = {};
  for (const k of PHONES) out[k] = { x: v[k].x, y: v[k].y, scale: Math.round(v[k].scale * 100) / 100 };
  return JSON.stringify(out);
}

export default function PhoneNudgePanel() {
  const dial = useDialKitController("Phone nudge", CONFIG, {
    persist: { key: "bl-phone-nudge" },
    onAction: (action: string) => {
      if (action === "reset") dial.resetValues();
      if (action === "copy") {
        const text = json(dial.getValues() as unknown as Vals);
        console.log("[nudge]", text);
        navigator.clipboard?.writeText(text).catch(() => window.prompt("Copy values", text));
      }
    },
  });
  const v = dial.values as unknown as Vals;

  useEffect(() => {
    for (const k of PHONES) {
      // The phone (frame + screen) is PhoneMockup's centred, scaled layer, so
      // the grey card and D4 captions stay put. CSS `translate`/`scale`
      // compose with its existing `transform`.
      const el = document.querySelector<HTMLElement>(`[data-nudge="${k}"] [style*="translate(-50%, -50%)"]`);
      if (!el) continue;
      el.style.translate = `${v[k].x}px ${v[k].y}px`;
      el.style.scale = String(v[k].scale);
    }
  }, [v]);

  // `next dev` already mounts a DialRoot (DevDialRoot); production does not.
  if (process.env.NODE_ENV === "development") return null;
  return createPortal(<DialRoot productionEnabled defaultOpen />, document.body);
}
