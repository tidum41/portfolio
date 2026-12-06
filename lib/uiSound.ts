/**
 * PS3-style UI sound engine (Web Audio).
 *
 * Taxonomy (XMB metaphor), from the official system-sound names:
 * - `cursor`  — unused. Hover/cursor sounds were removed Dec 5 2026; the
 *               id stays in the type map but is never prewarmed or played.
 *               Only `confirm` and `cancel` play.
 * - `confirm` — entering / confirming (click or tap, including empty
 *               space). The pre-#226 click tick: `snd-option.mp3`
 *               (SND Option), not SND System Ok.
 * - `cancel`  — leaving (Back, lightbox X, popup close). SND Cancel.
 *
 * Ambient bed (VolumeControl) is separate and off by default. UI ticks are
 * on by default after the first gesture, respect an explicit UI mute or
 * volume 0, never play on page load, and never play on hover.
 * They are not gated by prefers-reduced-motion or the ambient/music mute.
 *
 * Hot path: once buffers are decoded and AudioContext is running, play is
 * fully synchronous (no await) so ticks land on the same frame as the press.
 */

export type UiSoundId = "cursor" | "confirm" | "cancel";

const SOURCES: Record<UiSoundId, string> = {
  cursor: "/audio/ui/snd_cursor.mp3",
  confirm: "/audio/ui/snd-option.mp3",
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
 * Per-clip gain on top of the master slider.
 * `cancel` (snd-cancel.mp3) is mastered ~14.9 dB hotter in RMS / looped LUFS
 * than `confirm` (snd-option.mp3), so 0.18 matches effective perceived loudness.
 */
export const UI_GAIN: Record<UiSoundId, number> = {
  cursor: 0.78,
  confirm: 1.0,
  cancel: 0.18,
};

type Master = {
  volume: number;
  /** Unlocked on first pointerdown (gesture). */
  enabled: boolean;
  /** Explicit UI-tick mute (slider at 0). Independent of the ambient/music mute. */
  muted: boolean;
};

let master: Master = { volume: 0.4, enabled: false, muted: false };
let ctx: AudioContext | null = null;
const rawBuffers = new Map<UiSoundId, ArrayBuffer>();
const rawInflight = new Map<UiSoundId, Promise<ArrayBuffer | null>>();
const buffers = new Map<UiSoundId, AudioBuffer>();
const inflight = new Map<UiSoundId, Promise<AudioBuffer | null>>();
let unlocked = false;

const ALL_IDS: UiSoundId[] = ["confirm", "cancel"];

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
}

function kickResumeSync(audioCtx: AudioContext): Promise<void> | null {
  if (audioCtx.state === "running") {
    unlocked = true;
    return null;
  }
  if (audioCtx.state === "closed") return null;
  try {
    // Call resume() synchronously inside the user-gesture stack (no await before
    // calling resume()) so iOS WebKit honors touchend/click activation.
    return Promise.resolve(audioCtx.resume()).then(
      () => {
        unlocked = audioCtx.state === "running";
      },
      () => {
        unlocked = audioCtx.state === "running";
      },
    );
  } catch {
    return null;
  }
}

async function resumeCtx(): Promise<AudioContext | null> {
  const audioCtx = getCtx();
  if (!audioCtx) return null;
  const pending = kickResumeSync(audioCtx);
  if (pending) await pending;
  unlocked = audioCtx.state === "running";
  return audioCtx;
}

export function isUiAudioRunning(): boolean {
  return ctx?.state === "running";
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

function startBuffer(audioCtx: AudioContext, buf: AudioBuffer, id: UiSoundId) {
  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  const gain = audioCtx.createGain();
  gain.gain.value = Math.min(1, master.volume * UI_GAIN[id]);
  src.connect(gain);
  gain.connect(audioCtx.destination);
  try {
    src.start(0);
  } catch {
    // Ignored — overlapping starts are fine; rare InvalidStateError if closed.
  }
}

/** Master volume for UI ticks (slider in nav). Not tied to ambient mute. */
export function setUiSoundVolume(volume: number) {
  master = { ...master, volume };
}

export function setUiSoundEnabled(enabled: boolean) {
  master = { ...master, enabled };
}

export function setUiSoundMuted(muted: boolean) {
  master = { ...master, muted };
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
 * so sound lands on the press frame. Cold/suspended path triggers synchronous
 * resume() inside the caller's gesture stack and starts once ready.
 * Returns true iff the BufferSource started synchronously.
 */
export function playUiSound(
  id: UiSoundId,
  opts?: { shouldPlay?: () => boolean; onPlay?: () => void },
): boolean {
  if (!master.enabled || master.muted || master.volume <= 0) return false;

  const audioCtx = getCtx();
  if (!audioCtx) return false;

  if (audioCtx.state === "running") {
    unlocked = true;
    const buf = buffers.get(id);
    if (buf) {
      if (opts?.shouldPlay && !opts.shouldPlay()) return false;
      startBuffer(audioCtx, buf, id);
      opts?.onPlay?.();
      return true;
    }
  }

  // Cold / suspended: start resume() synchronously inside the gesture, then load & play.
  const resumePending = kickResumeSync(audioCtx);
  void (async () => {
    if (resumePending) await resumePending;
    unlocked = audioCtx.state === "running";
    if (!unlocked) return;
    if (!master.enabled || master.muted || master.volume <= 0) return;
    const buf = await loadBuffer(id);
    if (!buf || !master.enabled || master.muted || master.volume <= 0) return;
    if (audioCtx.state !== "running") return;
    if (opts?.shouldPlay && !opts.shouldPlay()) return;
    startBuffer(audioCtx, buf, id);
    opts?.onPlay?.();
  })();
  return false;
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
