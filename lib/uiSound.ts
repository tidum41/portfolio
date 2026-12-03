/**
 * PS3-style UI sound engine (Web Audio).
 *
 * Taxonomy (XMB metaphor), from the official system-sound names:
 * - `cursor`  — highlighting (card / nav hover). SND Cursor.
 * - `confirm` — entering / confirming (click or tap on a link, card, or
 *               button). SND System Ok. The album's SND Decide file is
 *               byte-identical to SND Cursor in this rip, so System Ok is
 *               the distinct accept chime.
 * - `cancel`  — leaving (Back, lightbox X, popup close). SND Cancel.
 *
 * UI ticks are on by default after the first user gesture (browser autoplay
 * rules). They are independent of the nav music icon, which only toggles
 * the background XMB bed. They do not follow prefers-reduced-motion. They
 * stay silent when the tab is hidden or the AudioContext is interrupted
 * (OS / browser mute or preemption). Nothing plays on page load. Hover
 * never plays on touch.
 *
 * One shared GainNode, hard-capped, and one voice at a time so rapid
 * hovers cannot stack.
 *
 * Hot path: once buffers are decoded and AudioContext is running, play is
 * fully synchronous (no await) so ticks land on the same frame as the press.
 */

export type UiSoundId = "cursor" | "confirm" | "cancel";

const SOURCES: Record<UiSoundId, string> = {
  cursor: "/audio/ui/snd_cursor.mp3",
  confirm: "/audio/ui/snd-system-ok.mp3",
  cancel: "/audio/ui/snd-cancel.mp3",
};

/** Legacy attribute values from earlier previews, mapped onto the new IDs. */
const LEGACY_IDS: Record<string, UiSoundId> = {
  option: "confirm",
  push: "confirm",
  confirm: "confirm",
  cancel: "cancel",
  cursor: "cursor",
};

/**
 * Hard ceiling on the shared output gain. The music slider does not touch
 * this — even "max volume" in the nav cannot make ticks louder.
 */
const UI_MASTER_CAP = 1;

/** Extra relative trim. Hover stays clearly quieter than click. */
const CLIP_GAIN: Record<UiSoundId, number> = {
  cursor: 0.72,
  confirm: 1,
  cancel: 0.85,
};

type Master = {
  /** Unlocked on first pointerdown (gesture). */
  enabled: boolean;
};

let master: Master = { enabled: false };
let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let currentSource: AudioBufferSourceNode | null = null;
const rawBuffers = new Map<UiSoundId, ArrayBuffer>();
const rawInflight = new Map<UiSoundId, Promise<ArrayBuffer | null>>();
const buffers = new Map<UiSoundId, AudioBuffer>();
const inflight = new Map<UiSoundId, Promise<AudioBuffer | null>>();
let unlocked = false;

const ALL_IDS: UiSoundId[] = ["cursor", "confirm", "cancel"];

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
}

function getMasterGain(audioCtx: AudioContext): GainNode {
  if (!masterGain || masterGain.context !== audioCtx) {
    masterGain = audioCtx.createGain();
    masterGain.gain.value = UI_MASTER_CAP;
    masterGain.connect(audioCtx.destination);
  }
  return masterGain;
}

/** Tab hidden or AudioContext preempted — treat as OS / browser mute. */
function isOutputBlocked(audioCtx?: AudioContext | null): boolean {
  if (typeof document !== "undefined" && document.hidden) return true;
  if (audioCtx && (audioCtx.state === "closed" || (audioCtx.state as string) === "interrupted")) return true;
  return false;
}

async function resumeCtx(): Promise<AudioContext | null> {
  const audioCtx = getCtx();
  if (!audioCtx) return null;
  if (audioCtx.state === "suspended") {
    try {
      await audioCtx.resume();
    } catch {
      return null;
    }
  }
  unlocked = audioCtx.state === "running";
  return audioCtx;
}

async function fetchRawBuffer(id: UiSoundId): Promise<ArrayBuffer | null> {
  if (rawBuffers.has(id)) return rawBuffers.get(id)!;
  const existing = rawInflight.get(id);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const res = await fetch(SOURCES[id], { cache: "force-cache" });
      if (!res.ok) return null;
      const raw = await res.arrayBuffer();
      rawBuffers.set(id, raw);
      return raw;
    } catch {
      return null;
    } finally {
      rawInflight.delete(id);
    }
  })();

  rawInflight.set(id, promise);
  return promise;
}

async function loadBuffer(id: UiSoundId): Promise<AudioBuffer | null> {
  if (buffers.has(id)) return buffers.get(id)!;
  const existing = inflight.get(id);
  if (existing) return existing;

  const promise = (async () => {
    const audioCtx = getCtx();
    if (!audioCtx) return null;
    try {
      const raw = rawBuffers.get(id) || (await fetchRawBuffer(id));
      if (!raw) return null;
      const buf = await audioCtx.decodeAudioData(raw.slice(0));
      buffers.set(id, buf);
      return buf;
    } catch {
      return null;
    } finally {
      inflight.delete(id);
    }
  })();

  inflight.set(id, promise);
  return promise;
}

function stopCurrentVoice() {
  if (!currentSource) return;
  try {
    currentSource.stop();
  } catch {
    // Already stopped.
  }
  currentSource = null;
}

function startBuffer(audioCtx: AudioContext, buf: AudioBuffer, id: UiSoundId) {
  stopCurrentVoice();
  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  const clip = audioCtx.createGain();
  clip.gain.value = Math.min(UI_MASTER_CAP, CLIP_GAIN[id]);
  src.connect(clip);
  clip.connect(getMasterGain(audioCtx));
  src.onended = () => {
    if (currentSource === src) currentSource = null;
  };
  currentSource = src;
  try {
    src.start(0);
  } catch {
    currentSource = null;
  }
}

export function setUiSoundEnabled(enabled: boolean) {
  master = { ...master, enabled };
}

export function getUiSoundMaster(): Master {
  return master;
}

/** First visitor gesture — unlock Web Audio + enable UI ticks. */
export function unlockUiSounds() {
  if (!master.enabled) {
    master = { ...master, enabled: true };
  }
  warmUiSounds({ allowContext: true });
}

/**
 * Prefetch UI sound assets into memory.
 * When allowContext is false (default for idle prewarm), fetches raw ArrayBuffers
 * without instantiating AudioContext, avoiding Chrome autoplay warnings.
 * When allowContext is true (called on first gesture), instantiates and decodes immediately.
 */
export function warmUiSounds(options?: { allowContext?: boolean }) {
  const allowContext = options?.allowContext ?? false;
  if (allowContext) {
    for (const id of ALL_IDS) void loadBuffer(id);
    void resumeCtx();
  } else {
    for (const id of ALL_IDS) void fetchRawBuffer(id);
  }
}

/**
 * Play a UI tick. Prefer the sync hot path (cached buffer + running context)
 * so sound lands on the press frame. Cold path falls back to async load.
 */
export function playUiSound(id: UiSoundId): void {
  if (!master.enabled) return;

  const audioCtx = getCtx();
  if (!audioCtx) return;
  if (isOutputBlocked(audioCtx)) return;

  if (audioCtx.state === "running") {
    unlocked = true;
    const buf = buffers.get(id);
    if (buf) {
      startBuffer(audioCtx, buf, id);
      return;
    }
  }

  // Cold / suspended: resume + load, then start as soon as ready.
  void (async () => {
    const ready = await resumeCtx();
    if (!ready || !unlocked) return;
    if (!master.enabled || isOutputBlocked(ready)) return;
    const buf = await loadBuffer(id);
    if (!buf || !master.enabled || isOutputBlocked(ready)) return;
    startBuffer(ready, buf, id);
  })();
}

const INTERACTIVE_SELECTOR = [
  "a[href]",
  "button",
  "[role='button']",
  "input",
  "select",
  "summary",
  "label",
  "[data-ui-sound]",
  "[data-sound]",
].join(",");

const CANCEL_SELECTOR = ".cs-back, .cs-lightbox-close, .popup-close-btn";

function labelControlsSomething(label: HTMLLabelElement): boolean {
  if (label.control) return true;
  return Boolean(label.querySelector("input, select, textarea, button"));
}

/**
 * Closest real interactive host for UI ticks.
 * Empty / text / image taps outside these return null — including archive
 * canvas chrome that only carries data-ui-sound-scope for taxonomy.
 */
export function findUiSoundInteractiveHost(target: EventTarget | null): Element | null {
  if (!(target instanceof Element)) return null;
  if (target.closest("[data-ui-sound='off'], [data-sound='off']")) return null;

  const host = target.closest(INTERACTIVE_SELECTOR);
  if (!host) return null;

  const hostExplicit =
    host.getAttribute("data-ui-sound") || host.getAttribute("data-sound");

  if (host instanceof HTMLLabelElement) {
    if (hostExplicit !== "off" && !LEGACY_IDS[hostExplicit ?? ""] && !labelControlsSomething(host)) {
      return null;
    }
  }

  if (host instanceof HTMLAnchorElement) {
    const href = host.getAttribute("href") || "";
    if (!href || href === "#") return null;
  }

  if (
    host instanceof HTMLButtonElement ||
    host instanceof HTMLInputElement ||
    host instanceof HTMLSelectElement
  ) {
    if (host.disabled) return null;
  }

  return host;
}

/** Resolve which sound a click / tap target should play, if any. */
export function resolveUiSoundFromEventTarget(target: EventTarget | null): UiSoundId | null {
  const host = findUiSoundInteractiveHost(target);
  if (!host) return null;

  const explicit =
    host.closest<HTMLElement>("[data-ui-sound]") || host.closest<HTMLElement>("[data-sound]");
  const value = explicit?.getAttribute("data-ui-sound") || explicit?.getAttribute("data-sound");
  if (value === "off") return null;
  if (value && LEGACY_IDS[value]) return LEGACY_IDS[value];

  if (host.closest(CANCEL_SELECTOR)) return "cancel";

  return "confirm";
}
