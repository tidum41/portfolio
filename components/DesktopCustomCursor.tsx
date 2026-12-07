"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const GlobalCustomCursor = dynamic(
  () => import("@/components/GlobalCustomCursor"),
  { ssr: false },
);

/**
 * Loads the 45 KB custom cursor + trail only on fine-pointer desktop devices
 * without reduced-motion. Mobile/touch devices never download or parse it.
 */
export default function DesktopCustomCursor() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const coarse = window.matchMedia("(pointer: coarse)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setEnabled(!coarse.matches && !reduced.matches);
    sync();
    coarse.addEventListener("change", sync);
    reduced.addEventListener("change", sync);
    return () => {
      coarse.removeEventListener("change", sync);
      reduced.removeEventListener("change", sync);
    };
  }, []);

  return enabled ? <GlobalCustomCursor /> : null;
}
