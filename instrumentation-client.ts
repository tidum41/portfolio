import { afterIntroIdle } from "@/lib/introReady";

// Unset in local/dev — a static top-level import would still ship and parse
// the full posthog-js bundle on every route even with no key to init with.
// Dynamic-importing only when a real key is present avoids that download
// entirely, not just the wasted init() call.
//
// Timing: posthog-recorder's onload (session snapshot) is one ~300ms main
// thread task. After the first-load intro it used to land at 4.5-5.8s, the
// moment the grid reveals, card videos start and the visitor first moves
// the cursor over the silk, so every animation froze for ~18 frames. It now
// waits for the intro to idle AND for input to go quiet (no pointer move,
// scroll, wheel, key or touch for QUIET_MS), so the freeze lands while
// nothing the visitor is driving is moving. MAX_WAIT_MS caps the delay.
const QUIET_MS = 1200;
const MAX_WAIT_MS = 15000;

function whenInputQuiet(cb: () => void) {
  const started = performance.now();
  let timer = 0;
  let done = false;
  const events = ["pointermove", "pointerdown", "wheel", "scroll", "keydown", "touchstart"] as const;
  const finish = () => {
    if (done) return;
    done = true;
    window.clearTimeout(timer);
    events.forEach((e) => window.removeEventListener(e, arm, true));
    const run = () => cb();
    if (typeof requestIdleCallback === "function") requestIdleCallback(run, { timeout: 2000 });
    else run();
  };
  function arm() {
    window.clearTimeout(timer);
    const left = MAX_WAIT_MS - (performance.now() - started);
    timer = window.setTimeout(finish, Math.max(0, Math.min(QUIET_MS, left)));
  }
  events.forEach((e) => window.addEventListener(e, arm, { capture: true, passive: true }));
  arm();
}

if (process.env.NEXT_PUBLIC_POSTHOG_KEY) {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
  afterIntroIdle(() => {
    whenInputQuiet(() => {
      import("posthog-js").then(({ default: posthog }) => {
        posthog.init(key, { api_host: host, defaults: "2026-05-30" });
      });
    });
  }, 6000);
}
