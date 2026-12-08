"use client";

import { useEffect, useState, type ReactNode } from "react";

// Incremented only when the client-side pathname actually changes after the
// initial route loads (never on initial mount), so SSR AND all async <Suspense>
// boundaries on the initial route hydrate 100% synchronously (zero React #418
// hydration mismatch, full SSR HTML for crawlers). Only subsequent client-side
// soft navigations on viewports < 1200px (where desktop TOC is hidden) chunk
// below-the-fold sections across short frames so React commit + layout +
// session replay serialization stay well under 100ms per task on 4x mobile CPU.
let clientNavCount = 0;

export function markClientNavigation() {
  clientNavCount += 1;
}

function shouldDeferNow(): boolean {
  if (clientNavCount === 0 || typeof window === "undefined") return false;
  if (window.location.hash) return false;
  return window.matchMedia("(max-width: 1199px)").matches;
}

export default function ProgressiveChunk({
  step = 1,
  children,
}: {
  /** Frame stagger slot (1, 2, 3...) — each step yields a fresh task after paint. */
  step?: number;
  children: ReactNode;
}) {
  const [mounted, setMounted] = useState(() => !shouldDeferNow());

  useEffect(() => {
    if (mounted) return;
    let cancelled = false;
    let rafId = 0;
    let timerId = 0;
    let remaining = Math.max(1, step);

    const tick = () => {
      if (cancelled) return;
      remaining -= 1;
      if (remaining > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        // Yield a fresh macrotask after the frame so work never stacks onto
        // the preceding paint / rAF task.
        timerId = window.setTimeout(() => {
          if (!cancelled) setMounted(true);
        }, 0);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (timerId) window.clearTimeout(timerId);
    };
  }, [mounted, step]);

  if (!mounted) return null;
  return <>{children}</>;
}
