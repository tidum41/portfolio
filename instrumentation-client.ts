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

// Idle-tab guard: a tab left open (or backgrounded) should not keep producing
// empty replays. Recording pauses after IDLE_STOP_MS without input, or as soon
// as the tab is hidden, and resumes on the next real input while visible.
const IDLE_STOP_MS = 5 * 60 * 1000;
const ACTIVITY_EVENTS = [
  "pointermove",
  "pointerdown",
  "wheel",
  "scroll",
  "keydown",
  "touchstart",
] as const;

type ReplayClient = {
  startSessionRecording: () => void;
  stopSessionRecording: () => void;
  sessionRecordingStarted: () => boolean;
};

function guardIdleRecording(posthog: ReplayClient) {
  let recording = false;
  let idleTimer = 0;

  const stop = () => {
    window.clearTimeout(idleTimer);
    if (!recording) return;
    recording = false;
    posthog.stopSessionRecording();
  };

  const armIdleStop = () => {
    window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(() => stop(), IDLE_STOP_MS);
  };

  const start = () => {
    if (recording || document.hidden) return;
    recording = true;
    posthog.startSessionRecording();
    armIdleStop();
  };

  const onActivity = () => {
    if (document.hidden) return;
    if (!recording) start();
    else armIdleStop();
  };

  const onVisibility = () => {
    // Hidden: pause. Visible again: wait for real input before resuming.
    if (document.hidden) stop();
  };

  ACTIVITY_EVENTS.forEach((e) =>
    window.addEventListener(e, onActivity, { capture: true, passive: true }),
  );
  document.addEventListener("visibilitychange", onVisibility);

  // First start happens after whenInputQuiet, so it is safe to snapshot now
  // unless the tab is hidden; then wait until it is visible and gets input.
  if (!document.hidden) start();
}

type AgentTraffic = {
  traffic_type: "human" | "agent" | "suspected_agent";
  is_agent: boolean;
  agent_signals: string[];
};

const AGENT_UA_TOKENS = [
  "HeadlessChrome",
  "Playwright",
  "Puppeteer",
  "Selenium",
  "PhantomJS",
  "Claude",
  "Anthropic",
  "OpenAI",
  "ChatGPT",
  "Perplexity",
  "Cursor",
  "BrowserUse",
];

const AUTOMATION_GLOBALS = [
  "__playwright",
  "__pw_manual",
  "__puppeteer",
  "callPhantom",
  "_phantom",
  "domAutomation",
  "domAutomationController",
];

// Cheap, synchronous checks only; runs after the intro inside afterIntroIdle.
function detectAgentSignals(): AgentTraffic {
  const strong: string[] = [];
  const soft: string[] = [];
  const w = window as unknown as Record<string, unknown>;
  const d = document as unknown as Record<string, unknown>;

  try {
    if (navigator.webdriver === true) strong.push("webdriver");
  } catch {}

  for (const g of AUTOMATION_GLOBALS) {
    try {
      if (g in w || w[g] !== undefined) strong.push(`global:${g}`);
    } catch {}
  }
  try {
    const cdc = [...Object.keys(w), ...Object.keys(d)].find((k) =>
      k.startsWith("cdc_"),
    );
    if (cdc) strong.push("global:cdc_");
  } catch {}

  const ua = navigator.userAgent || "";
  for (const token of AGENT_UA_TOKENS) {
    if (ua.toLowerCase().includes(token.toLowerCase())) {
      strong.push(`ua:${token}`);
    }
  }

  try {
    if (new URLSearchParams(window.location.search).get("agent") === "1") {
      strong.push("query:agent=1");
    }
  } catch {}
  try {
    if (window.localStorage.getItem("ph_agent") === "1") {
      strong.push("storage:ph_agent");
    }
  } catch {}

  try {
    if (!navigator.languages || navigator.languages.length === 0) {
      soft.push("empty_languages");
    }
  } catch {}

  // Software WebGL renderer. Always release the probe context.
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl")) as WebGLRenderingContext | null;
    if (gl) {
      try {
        const dbg = gl.getExtension("WEBGL_debug_renderer_info");
        const renderer = String(
          dbg
            ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)
            : gl.getParameter(gl.RENDERER),
        );
        if (/swiftshader|llvmpipe/i.test(renderer)) {
          soft.push("software_webgl");
        }
      } finally {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    }
  } catch {}

  if (strong.length > 0) {
    return {
      traffic_type: "agent",
      is_agent: true,
      agent_signals: [...strong, ...soft],
    };
  }
  if (soft.length > 0) {
    return { traffic_type: "suspected_agent", is_agent: false, agent_signals: soft };
  }
  return { traffic_type: "human", is_agent: false, agent_signals: [] };
}

if (process.env.NEXT_PUBLIC_POSTHOG_KEY) {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
  const uiHost = resolveUiHost(host);
  // posthog-js loads once the intro is idle (after first paint, LCP and the
  // intro), so nothing PostHog does lands in the first seconds. It no longer
  // also waits for input to go quiet, so visitors who keep moving still get
  // $pageview and clicks captured soon after the intro. Only the recorder
  // (rrweb snapshot) still waits for quiet input.
  afterIntroIdle(() => {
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
        // Flag agent traffic loudly, but still record it.
        const traffic = detectAgentSignals();
        posthog.register({
          traffic_type: traffic.traffic_type,
          is_agent: traffic.is_agent,
          agent_signals: traffic.agent_signals,
        });
        posthog.setPersonProperties({
          traffic_type: traffic.traffic_type,
          is_agent: traffic.is_agent,
          agent_signals: traffic.agent_signals,
        });
        if (traffic.traffic_type !== "human") {
          posthog.capture("agent_session_detected", {
            traffic_type: traffic.traffic_type,
            agent_signals: traffic.agent_signals,
          });
        }
        whenInputQuiet(() => {
          const startReplay = () => {
            guardIdleRecording(posthog);
          };
          if (typeof requestIdleCallback === "function") {
            requestIdleCallback(startReplay, { timeout: 2000 });
          } else {
            window.setTimeout(startReplay, 50);
          }
        });
      }, 0);
    });
  }, 6000);
}
