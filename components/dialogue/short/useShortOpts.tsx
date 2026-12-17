"use client";

/* r1218: review-only query options (?prob=, ?d1=, ?d2=, ?charts=, ?learn=). Defaults are all "a",
   so the page renders with no query flag and zero SSR hydration mismatch. */

import { createContext, Suspense, useContext, useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";

export type OptVal = "a" | "b" | "c";
export type ShortOpts = {
  prob: OptVal;
  d1: OptVal;
  d2: OptVal;
  charts: OptVal;
  learn: OptVal;
};

const DEFAULTS: ShortOpts = { prob: "a", d1: "a", d2: "a", charts: "a", learn: "a" };
const ALLOWED: readonly OptVal[] = ["a", "b", "c"];
const parse = (v: string | null): OptVal => (v && (ALLOWED as readonly string[]).includes(v) ? (v as OptVal) : "a");

const Ctx = createContext<ShortOpts>(DEFAULTS);

function QuerySync({ onChange }: { onChange: (o: ShortOpts) => void }) {
  const sp = useSearchParams();
  const prob = parse(sp.get("prob"));
  const d1 = parse(sp.get("d1"));
  const d2 = parse(sp.get("d2"));
  const charts = parse(sp.get("charts"));
  const learn = parse(sp.get("learn"));
  useEffect(() => {
    onChange({ prob, d1, d2, charts, learn });
  }, [prob, d1, d2, charts, learn, onChange]);
  return null;
}

export function ShortOptionsProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ShortOpts>(DEFAULTS);
  return (
    <Ctx.Provider value={opts}>
      <Suspense fallback={null}>
        <QuerySync onChange={setOpts} />
      </Suspense>
      {children}
    </Ctx.Provider>
  );
}

export function useShortOpts(): ShortOpts {
  return useContext(Ctx);
}
