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

// Exclude heavy/non-informative subtrees from rrweb's full DOM snapshot:
// WebGL silk canvas, Mux/demo <video> elements, hidden keep-alive shells,
// decorative scrim, and aria-hidden decorative SVGs.
const REPLAY_BLOCK_SELECTOR =
  "canvas, video, [inert], [data-ph-block], .hero-scrim-img, svg[aria-hidden='true']";

function resolveUiHost(rawHost?: string): string {
  if (!rawHost) return "https://us.posthog.com";
  if (rawHost.includes("eu.")) return "https://eu.posthog.com";
  return "https://us.posthog.com";
}

if (process.env.NEXT_PUBLIC_POSTHOG_KEY) {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
  const uiHost = resolveUiHost(host);
  // Load and init posthog-js right away so $pageview and early clicks
  // ($autocapture) are captured from the first seconds of the visit. The
  // recorder stays off here (disable_session_recording) and only starts in
  // the deferred block below, so the ~300ms rrweb snapshot never lands
  // during the intro.
  import("posthog-js").then(({ default: posthog }) => {
    // Yield once after dynamic module evaluation so chunk eval and
    // posthog.init() never stack into a single main-thread long task.
    window.setTimeout(() => {
      posthog.init(key, {
        // First-party reverse proxy via next.config.mjs rewrites (/ingest -> PostHog).
        api_host: "/ingest",
        ui_host: uiHost,
        defaults: "2026-05-30",
        disable_surveys: true,
        capture_dead_clicks: false,
        __preview_deferred_init_extensions: true,
        // Keep full session replay ON, but start the lazy recorder in an idle
        // callback after init so SDK bootstrap and rrweb snapshot never stack
        // into a single long task.
        disable_session_recording: true,
        session_recording: {
          blockClass: "ph-no-capture",
          blockSelector: REPLAY_BLOCK_SELECTOR,
          slimDOMOptions: "all",
          // Stylesheets are public first-party URLs; skip synchronous cssRules
          // serialization on the main thread (~30–36ms saved on 4x CPU mobile).
          inlineStylesheet: false,
          // Keep compress_events at default (true): posthog-js 1.402+ uses native
          // async CompressionStream off the snapshot task; disabling it falls back
          // to synchronous estimateSize() (JSON.stringify + Blob) inside onRRwebEmit.
          captureCanvas: { recordCanvas: false },
          recordCrossOriginIframes: false,
          collectFonts: false,
        },
      });
      afterIntroIdle(() => {
        whenInputQuiet(() => {
          const startReplay = () => {
            posthog.startSessionRecording();
          };
          if (typeof requestIdleCallback === "function") {
            requestIdleCallback(startReplay, { timeout: 2000 });
          } else {
            window.setTimeout(startReplay, 50);
          }
        });
      }, 6000);
    }, 0);
  });
}
