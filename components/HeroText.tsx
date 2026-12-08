"use client";

import { useEffect, useState } from "react";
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
              viewBox="-8.68 15 515.75 515.75"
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
      </motion.p>
    </div>
  );
}
