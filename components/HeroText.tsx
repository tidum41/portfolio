"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion, useAnimation, useReducedMotion } from "framer-motion";
import { introTimings } from "@/lib/introTimings";
import { EASE_OPACITY, ENTRANCE_DEFAULTS } from "@/lib/motion";
import { HERO_HEADLINE } from "@/lib/site";
import HeroLegibilityScrim from "@/components/HeroLegibilityScrim";

// Layer C only — see the Instant vs Orchestrated contract in lib/instantNav.ts.
// This guards the long cold-load/tab-replay timeline. On an SPA soft return,
// PersistentWorkShell's Layer B EntranceItem moves this settled inner content;
// never reset _animated for that path or the hero will double-motion/arrive late.
// Module-level: false on fresh page load, true after first mount.
// Persists across client-side navigation — same pattern as PS3Silk._hasMounted.
// Set true only after the first-load intro finishes (not at effect start) so
// React StrictMode remount can still hear `intro-done`.
let _animated = false;

function HeroSubContent({ subVariant }: { subVariant: "a" | "b" | "c" | "d" | null }) {
  if (subVariant) {
    return (
      <span className="hero-sub-end" data-sub={subVariant}>
        {"Leading "}
        <a
          href="https://cursor.com"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Cursor"
          className="hero-cursor hero-cursor--lockup"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 2238.7 532.09"
            fill="currentColor"
            className="hero-cursor-lockup"
          >
            {/* Official Cursor 2D horizontal lockup (cursor.com/brand -> cursor-brand-assets.zip) */}
            <path d="M457.43,125.94L244.42,2.96c-6.84-3.95-15.28-3.95-22.12,0L9.3,125.94c-5.75,3.32-9.3,9.46-9.3,16.11v247.99c0,6.64,3.55,12.79,9.3,16.11l213.01,122.98c6.84,3.95,15.28,3.95,22.12,0l213.01-122.98c5.75-3.32,9.3-9.46,9.3-16.11v-247.99c0-6.64-3.55-12.79-9.3-16.11h-.01ZM444.05,151.99l-205.63,356.16c-1.39,2.4-5.06,1.42-5.06-1.36v-233.21c0-4.66-2.49-8.97-6.53-11.31L24.87,145.67c-2.4-1.39-1.42-5.06,1.36-5.06h411.26c5.84,0,9.49,6.33,6.57,11.39h-.01Z" />
            <g>
              <path d="M722.44,138.08h90.64v49.93h-87.57c-47.24,0-84.11,27.27-84.11,84.88s36.87,84.88,84.11,84.88h87.57v49.93h-94.48c-79.12,0-135.19-46.47-135.19-134.8s59.91-134.8,139.03-134.8v-.02Z" />
              <path d="M859.17,138.08h56.07v164.76c0,41.09,18.82,60.3,62.99,60.3s62.99-19.2,62.99-60.3v-164.76h56.07v176.28c0,59.91-38.02,97.94-119.06,97.94s-119.06-38.41-119.06-98.32v-175.9h0Z" />
              <path d="M1390.32,214.5c0,29.96-17.28,53-40.33,62.99v.77c24.2,3.46,36.49,20.74,36.87,44.17l1.15,85.26h-56.07l-1.15-76.04c-.38-16.9-10.37-27.27-30.34-27.27h-93.33v103.31h-56.07V138.08h154.78c50.7,0,84.49,25.73,84.49,76.43h0ZM1333.86,222.19c0-23.04-12.29-35.72-35.33-35.72h-91.41v71.43h92.17c21.12,0,34.57-12.67,34.57-35.72h0Z" />
              <path d="M1602.31,328.95c0-19.2-12.29-27.27-30.72-28.8l-62.22-5.76c-53.77-4.99-81.81-26.12-81.81-77.2s34.57-79.12,84.11-79.12h137.49v48.39h-133.65c-19.2,0-31.49,9.99-31.49,29.19s12.67,28.42,31.88,29.96l63.37,5.38c48.01,4.22,79.5,26.12,79.5,77.58s-33.41,79.12-80.65,79.12h-143.64v-48.39h138.26c18.05,0,29.57-12.29,29.57-30.34h0Z" />
              <path d="M1822.77,133.47c84.49,0,137.88,54.15,137.88,139.03s-55.69,139.8-140.18,139.8-137.88-54.92-137.88-139.8,55.69-139.03,140.18-139.03ZM1902.65,272.88c0-56.84-33.03-90.25-81.04-90.25s-81.04,33.41-81.04,90.25,33.03,90.25,81.04,90.25,81.04-33.41,81.04-90.25Z" />
              <path d="M2238.7,214.5c0,29.96-17.28,53-40.33,62.99v.77c24.2,3.46,36.49,20.74,36.87,44.17l1.15,85.26h-56.07l-1.15-76.04c-.38-16.9-10.37-27.27-30.34-27.27h-93.33v103.31h-56.07V138.08h154.78c50.7,0,84.49,25.73,84.49,76.43h0ZM2182.24,222.19c0-23.04-12.29-35.72-35.33-35.72h-91.41v71.43h92.17c21.12,0,34.57-12.67,34.57-35.72h0Z" />
            </g>
          </svg>
        </a>
        {" at "}
        <a
          href="https://www.ucla.edu/"
          target="_blank"
          rel="noopener noreferrer"
          className="hero-ucla"
        >
          UCLA
        </a>
      </span>
    );
  }

  return (
    <span className="hero-sub-end">
      {"Leading "}
      <a
        href="https://cursor.com"
        target="_blank"
        rel="noopener noreferrer"
        className="hero-cursor"
      >
        <svg
          aria-hidden="true"
          viewBox="23 15 452.41 515.75"
          fill="currentColor"
          className="hero-cursor-mark"
        >
          <path d="m466.383 137.073-206.469-119.2034c-6.63-3.8287-14.811-3.8287-21.441 0l-206.4586 119.2034c-5.5734 3.218-9.0144 9.169-9.0144 15.615v240.375c0 6.436 3.441 12.397 9.0144 15.615l206.4686 119.203c6.63 3.829 14.811 3.829 21.441 0l206.468-119.203c5.574-3.218 9.015-9.17 9.015-15.615v-240.375c0-6.436-3.441-12.397-9.015-15.615zm-12.969 25.25-199.316 345.223c-1.347 2.326-4.904 1.376-4.904-1.319v-226.048c0-4.517-2.414-8.695-6.33-10.963l-195.7577-113.019c-2.3263-1.347-1.3764-4.905 1.3182-4.905h398.6305c5.661 0 9.199 6.136 6.368 11.041h-.009z" />
        </svg>
        <span>Cursor</span>
      </a>
      {" at "}
      <a
        href="https://www.ucla.edu/"
        target="_blank"
        rel="noopener noreferrer"
        className="hero-ucla"
      >
        UCLA
      </a>
    </span>
  );
}

function HeroSubWithParams() {
  const searchParams = useSearchParams();
  const sub = searchParams.get("sub");
  const variant = sub === "a" || sub === "b" || sub === "c" || sub === "d" ? sub : null;
  return <HeroSubContent subVariant={variant} />;
}

export default function HeroText() {
  const instant = typeof window !== "undefined" && _animated;
  const [playId, setPlayId] = useState(0);
  const h1Controls = useAnimation();
  const reduced = useReducedMotion();

  useEffect(() => {
    // Do not set `_animated` until this intro actually finishes. Setting it
    // at effect start made StrictMode's remount see `instant` and return
    // before re-registering `intro-done` — the subtitle stayed at spawn
    // (the subtitle "never arriving", then popping).
    if (instant) return;

    function animateH1(delay = introTimings.heroDelay) {
      // Full `transform` string rather than the `y` shorthand — the shorthand
      // runs on the main thread via rAF, while `transform` stays on the
      // compositor. This entrance fires at the busiest possible moment
      // (page load/hydration), so it's the one place that matters most.
      const fromY = `translateY(${ENTRANCE_DEFAULTS.y}px)`;
      const fadeDur = reduced ? 0 : ENTRANCE_DEFAULTS.duration;
      h1Controls.set({ opacity: reduced ? 1 : 0, transform: reduced ? "translateY(0px)" : fromY });
      // Tween is armed immediately at opacity 0 — the delay is part of the
      // playing animation, not a hold then a separate slide.
      h1Controls.start({
        opacity: 1,
        transform: "translateY(0px)",
        transition: {
          opacity:   { duration: fadeDur, ease: EASE_OPACITY, delay: reduced ? 0 : delay },
          transform: { duration: fadeDur, ease: EASE_OPACITY, delay: reduced ? 0 : delay },
        },
      });
    }

    animateH1();

    function onDone() {
      _animated = true;
    }
    if (document.documentElement.getAttribute("data-intro") !== "playing") {
      onDone();
    } else {
      window.addEventListener("intro-done", onDone, { once: true });
    }
    const subFallback = window.setTimeout(onDone, Math.ceil((introTimings.gateDuration + 0.6) * 1000));

    function onReplay() {
      _animated = false;
      setPlayId((n) => n + 1);
      animateH1();
      window.addEventListener("intro-done", onDone, { once: true });
    }
    window.addEventListener("intro-replay", onReplay);

    return () => {
      window.clearTimeout(subFallback);
      window.removeEventListener("intro-done", onDone);
      window.removeEventListener("intro-replay", onReplay);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const fromY = `translateY(${ENTRANCE_DEFAULTS.y}px)`;
  const h1Initial = instant ? { opacity: 1, transform: "translateY(0px)" } : { opacity: 0, transform: fromY };
  const subDelay = instant || reduced ? 0 : introTimings.gateDuration;
  const subTx = instant || reduced
    ? { duration: 0 }
    : {
        opacity:   { duration: ENTRANCE_DEFAULTS.duration, ease: EASE_OPACITY, delay: subDelay },
        transform: { duration: ENTRANCE_DEFAULTS.duration, ease: EASE_OPACITY, delay: subDelay },
      };

  return (
    <div className="hero-text-stack" data-hero-text-stack>
      <HeroLegibilityScrim />
      {/* Width lives on .hero-heading (34ch). A 50% column wrapped this
          sentence to three lines on tablet; the ch measure stays two. */}
      <div className="hero-heading-wrap">
        <motion.h1
          initial={h1Initial}
          animate={h1Controls}
          className="hero-heading"
          style={{
            fontFamily: "var(--font-page-title)",
            fontSize: "var(--fs-home-hero)",
            fontWeight: 400,
            lineHeight: "var(--type-display-lh, 1.2)",
            letterSpacing: "var(--type-tracking-display, var(--ls-hero))",
            color: "var(--color-text-primary)",
            margin: 0,
          }}
        >
          {HERO_HEADLINE}
        </motion.h1>
      </div>

      <motion.p
        className="hero-sub"
        data-hero-sub
        key={instant ? "rest" : playId}
        initial={instant ? { opacity: 1, transform: "translateY(0px)" } : { opacity: 0, transform: fromY }}
        animate={{ opacity: 1, transform: "translateY(0px)" }}
        transition={subTx}
        style={{
          position: "relative",
          zIndex: 1,
          fontFamily: "var(--font-sans)",
          fontSize: "var(--fs-lg)",
          lineHeight: "var(--type-lg-lh, 1.5)",
          color: "var(--color-text-secondary)",
          margin: 0,
        }}
      >
        <Suspense fallback={<HeroSubContent subVariant={null} />}>
          <HeroSubWithParams />
        </Suspense>
      </motion.p>
    </div>
  );
}
