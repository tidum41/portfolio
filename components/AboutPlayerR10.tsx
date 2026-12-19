"use client";

import "./AboutPlayerR10.css";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MutableRefObject,
  type PointerEvent as ReactPointerEvent,
} from "react";
import AboutAlbumHalftone from "@/components/AboutAlbumHalftone";
import { extractDominantColor } from "@/components/embeds/cd-player/utils/colorExtractor";
import type { AboutDTrack } from "@/lib/aboutDirectionD";
import type { R11AudioBands } from "@/lib/aboutR11Audio";
import { inkFromColor, parseHex, rgbCss, rgbToHsl } from "@/lib/aboutR11Color";
import { trackInk } from "@/lib/aboutR11Palette";
import type { R11Tuning } from "@/lib/aboutR11Tuning";
import { ABOUT_R8_LIVE_PHOTOS, type AboutR8LivePhoto } from "@/lib/aboutR8LivePhotos";

const LIVE_PHOTO_ENTRIES = Object.entries(ABOUT_R8_LIVE_PHOTOS) as [string, AboutR8LivePhoto][];
/** Cell the cover and live-photo slot are snapped to (matches AboutPlayerR10.css). */
const STAGE_CELL_DESKTOP = 12;
const STAGE_CELL_PHONE = 11;
const PHONE_QUERY = "(max-width: 780px)";

/** Live photo slot: the long side is the cover plus one plate cell on each end. */
function liveSlot(photo: AboutR8LivePhoto | undefined, cover: number, cell: number) {
  const long = cover + cell * 2;
  if (photo && photo.width > photo.height) return { w: long, h: Math.round(long * 0.8) };
  return { w: Math.round(long * 0.8), h: long };
}

/**
 * About player (/about).
 *
 * Layout sits on the page grid: the deck (cover + transport) fills the first
 * three content columns, the tracklist the remaining six, with title and artist
 * starting on the same column lines as the photo tiles and Experience table.
 * Reference synthesis (t671u), borrowed as timing / precision / tactility only:
 * - Teenage Engineering (TP-7, OB-4, EP-133): weighted keys that bottom out fast and
 *   return on a damped spring; a latched play key with one LED; a fader cap that
 *   tracks the finger 1:1 and settles on release, like a motorised tape position.
 * - Apple: spring-eased, interruptible state changes (glyph morph, pill, indicator).
 * - Zune HD: the tracklist's hierarchy is typographic (weight + ink), no chrome.
 * - Persona 5: the one playing indicator snaps to a new row directionally and pulses
 *   on detected kicks; the new title enters from the direction of travel.
 * - PS XMB: focus is precise; neighbours recede by distance from the focused row.
 * - FF7R / FF16: the selection cursor is a subtle album-tinted luminous gradient.
 * - Nothing: the indicator and halftones are dot/segment arrays that are calm when
 *   paused and rhythmic when playing; readouts stay on the site mono, tabular.
 */

export interface AboutPlayerR10Props {
  visible: boolean;
  tracks: readonly AboutDTrack[];
  selectedIdx: number;
  isPlaying: boolean;
  visibleProgress: number;
  elapsedSec: number;
  durationSec: number;
  bandsRef: MutableRefObject<R11AudioBands>;
  tuningRef: MutableRefObject<R11Tuning>;
  onSelectTrack: (idx: number, opts?: { autoplay?: boolean }) => void;
  onTogglePlay: () => void;
  onStepTrack: (delta: 1 | -1) => void;
  onSeek: (ratio: number) => void;
  onScrubStart: (ratio: number) => void;
  onScrubMove: (ratio: number) => void;
  onScrubEnd: (ratio: number) => void;
  /** Theme inks of whatever is on the stage (authored cover ink or live photo). */
  onActiveColorChange?: (color: { light: string; dark: string; boost: boolean }) => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "0:00";
  const s = Math.floor(sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? "0" : ""}${r}`;
}

/** Play and pause glyphs share one slot and cross-morph on a spring (interruptible). */
function PlayGlyph({ playing }: { playing: boolean }) {
  return (
    <span className="r11-glyph-swap" data-playing={playing ? "true" : "false"} aria-hidden="true">
      <svg className="r11-glyph r11-glyph--play" width="12" height="12" viewBox="0 0 14 14" fill="none">
        <path d="M3.6 2.2L11.6 7L3.6 11.8V2.2Z" fill="currentColor" />
      </svg>
      <svg className="r11-glyph r11-glyph--pause" width="12" height="12" viewBox="0 0 14 14" fill="none">
        <rect x="3" y="2.4" width="2.5" height="9.2" fill="currentColor" />
        <rect x="8.5" y="2.4" width="2.5" height="9.2" fill="currentColor" />
      </svg>
    </span>
  );
}

/**
 * Hardware key press: pointer and keyboard both set data-pressed, so the press
 * lands on touch too (where :active is unreliable). CSS gives the weighted travel.
 */
function pressHandlers() {
  const set = (el: HTMLElement, on: boolean) => {
    el.dataset.pressed = on ? "true" : "false";
  };
  return {
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => set(e.currentTarget, true),
    onPointerUp: (e: ReactPointerEvent<HTMLButtonElement>) => set(e.currentTarget, false),
    onPointerLeave: (e: ReactPointerEvent<HTMLButtonElement>) => set(e.currentTarget, false),
    onPointerCancel: (e: ReactPointerEvent<HTMLButtonElement>) => set(e.currentTarget, false),
    onKeyDown: (e: ReactKeyboardEvent<HTMLButtonElement>) => {
      if (e.key === " " || e.key === "Enter") set(e.currentTarget, true);
    },
    onKeyUp: (e: ReactKeyboardEvent<HTMLButtonElement>) => set(e.currentTarget, false),
    onBlur: (e: { currentTarget: HTMLButtonElement }) => set(e.currentTarget, false),
  };
}
const KEY_PRESS = pressHandlers();

function PrevGlyph() {
  return (
    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="2.6" y="3.2" width="1.4" height="7.6" fill="currentColor" />
      <path d="M11.2 3.2L5.2 7L11.2 10.8V3.2Z" fill="currentColor" />
    </svg>
  );
}

function NextGlyph() {
  return (
    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M2.8 3.2L8.8 7L2.8 10.8V3.2Z" fill="currentColor" />
      <rect x="10" y="3.2" width="1.4" height="7.6" fill="currentColor" />
    </svg>
  );
}

/**
 * The single "now playing" indicator: three bars driven by the live bass / mid /
 * treble envelopes (not a looping CSS animation), with a short punch on each
 * detected kick (P5-style rhythmic energy, one element only). Paused, it rests as
 * one small square.
 */
function LiveLevelBars({
  playing,
  bandsRef,
}: {
  playing: boolean;
  bandsRef: MutableRefObject<R11AudioBands>;
}) {
  const barRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const wrapRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!playing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const tick = () => {
      const b = bandsRef.current;
      const vals = [b.bass, b.mid, b.treble];
      const punch = b.kick * b.playing;
      for (let i = 0; i < 3; i++) {
        const el = barRefs.current[i];
        if (!el) continue;
        const v = Math.min(1, 0.18 + vals[i] * 0.78 + punch * (i === 0 ? 0.3 : 0.12));
        el.style.transform = `scaleY(${v.toFixed(3)})`;
      }
      if (wrapRef.current) wrapRef.current.style.opacity = (0.82 + 0.18 * Math.min(1, punch + b.level * 0.4)).toFixed(3);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const bars = barRefs.current;
    const wrap = wrapRef.current;
    return () => {
      cancelAnimationFrame(raf);
      bars.forEach((el) => {
        if (el) el.style.transform = "";
      });
      if (wrap) wrap.style.opacity = "";
    };
  }, [playing, bandsRef]);

  return (
    <span ref={wrapRef} className="r11-level" data-playing={playing ? "true" : "false"} aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          ref={(el) => {
            barRefs.current[i] = el;
          }}
          className="r11-level-bar"
        />
      ))}
    </span>
  );
}

export default function AboutPlayerR10({
  visible,
  tracks,
  selectedIdx,
  isPlaying,
  visibleProgress,
  elapsedSec,
  durationSec,
  bandsRef,
  tuningRef,
  onSelectTrack,
  onTogglePlay,
  onStepTrack,
  onSeek,
  onScrubStart,
  onScrubMove,
  onScrubEnd,
  onActiveColorChange,
}: AboutPlayerR10Props) {
  // Row under a hovering mouse or keyboard focus: drives the pill and XMB dimming.
  const [inspectedIdx, setInspectedIdx] = useState<number | null>(null);
  // Row hovered by a fine (mouse) pointer that may preview its live concert photo.
  // Cleared on leave, on click / selection, and never set by touch or keyboard.
  const [livePreviewIdx, setLivePreviewIdx] = useState<number | null>(null);
  // true when the preview was dropped by a selection: the photo cuts to the cover
  // instead of cross-fading, so a click never shows the concert photo.
  const [liveCut, setLiveCut] = useState(false);
  // Mouse resting on the album cover: peek at the equipped artist's concert photo.
  const [coverPeek, setCoverPeek] = useState(false);
  // A click on the cover / photo drops the peek until the mouse leaves the cover.
  const peekSuppressedRef = useRef(false);
  // Live photos whose <img> is fully loaded AND decoded. A photo never fades in (and
  // never hides the cover) before it is in this set: no blank first-hover frame.
  const [decodedIds, setDecodedIds] = useState<ReadonlySet<string>>(() => new Set());
  const liveImgRefs = useRef<Record<string, HTMLImageElement | null>>({});
  const [isDark, setIsDark] = useState(false);
  const [scrubbing, setScrubbing] = useState(false);
  const [frames, setFrames] = useState({ cover: 168, cell: STAGE_CELL_DESKTOP });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const coverRef = useRef<HTMLButtonElement | null>(null);
  const liveRef = useRef<HTMLDivElement | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const rowRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const pillRef = useRef<HTMLSpanElement | null>(null);
  const nowRef = useRef<HTMLSpanElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  // Direction of the last track change (P5: the new title enters from where the
  // indicator came from). React's "store previous value in state" pattern.
  const [prevSelected, setPrevSelected] = useState(selectedIdx);
  const [entry, setEntry] = useState<{ dir: "up" | "down"; seq: number }>({ dir: "down", seq: 0 });
  if (prevSelected !== selectedIdx) {
    setPrevSelected(selectedIdx);
    // Any track change (row click, prev/next, keyboard) lands on the album cover.
    setLivePreviewIdx(null);
    setCoverPeek(false);
    setLiveCut(true);
    setEntry((e) => ({ dir: selectedIdx > prevSelected ? "down" : "up", seq: e.seq + 1 }));
  }

  const [livePhotoColors, setLivePhotoColors] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      Object.entries(ABOUT_R8_LIVE_PHOTOS).map(([id, photo]) => [id, photo.stageTint]),
    ),
  );

  useEffect(() => {
    let cancelled = false;
    Promise.all(
      Object.entries(ABOUT_R8_LIVE_PHOTOS).map(([id, photo]) =>
        extractDominantColor(photo.src)
          .then((hex) => ({ id, hex }))
          .catch(() => ({ id, hex: photo.stageTint })),
      ),
    ).then((results) => {
      if (cancelled) return;
      setLivePhotoColors((prev) => {
        const next = { ...prev };
        for (const { id, hex } of results) {
          const [r, g, b] = parseHex(hex);
          const [, s] = rgbToHsl(r, g, b);
          if (s >= 0.22) next[id] = hex;
        }
        return next;
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Every live photo <img> is mounted (hidden) from the first render; decode each
  // one eagerly so the first hover cross-fades a ready bitmap (~294 KB for all six).
  useEffect(() => {
    let cancelled = false;
    const markReady = (id: string) => {
      if (cancelled) return;
      setDecodedIds((prev) => {
        if (prev.has(id)) return prev;
        const next = new Set(prev);
        next.add(id);
        return next;
      });
    };
    for (const [id] of LIVE_PHOTO_ENTRIES) {
      const img = liveImgRefs.current[id];
      if (!img) continue;
      const settle = () => {
        if (!img.complete || img.naturalWidth === 0) return;
        if (typeof img.decode !== "function") {
          markReady(id);
          return;
        }
        img
          .decode()
          .then(() => {
            if (img.complete && img.naturalWidth > 0) markReady(id);
          })
          .catch(() => {
            // decode() can reject for a detached or replaced image; a loaded one is
            // still safe to show.
            if (img.complete && img.naturalWidth > 0) markReady(id);
          });
      };
      if (img.complete) settle();
      else img.addEventListener("load", settle, { once: true });
    }
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const sync = () => setIsDark(document.documentElement.getAttribute("data-theme") === "dark");
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);

  // The plate is built from the real (responsive, cell-snapped) cover size.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const phone = window.matchMedia(PHONE_QUERY);
    const measure = () => {
      const cover = coverRef.current?.offsetWidth ?? 168;
      const cell = phone.matches ? STAGE_CELL_PHONE : STAGE_CELL_DESKTOP;
      setFrames((prev) => (prev.cover === cover && prev.cell === cell ? prev : { cover, cell }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    phone.addEventListener("change", measure);
    return () => {
      ro.disconnect();
      phone.removeEventListener("change", measure);
    };
  }, []);

  const equippedTrack = tracks[selectedIdx] ?? tracks[0];
  const inspectedTrack = inspectedIdx !== null ? (tracks[inspectedIdx] ?? null) : null;
  const focusTrack = inspectedTrack ?? equippedTrack;
  const isInspecting = inspectedTrack !== null;

  // The live photo belongs to a mouse-hovered row, or to the equipped track while
  // the mouse rests on the album cover. The cover is always the default.
  const rowPreviewTrack =
    livePreviewIdx !== null && livePreviewIdx === inspectedIdx ? (tracks[livePreviewIdx] ?? null) : null;
  const previewTrack = rowPreviewTrack ?? (coverPeek && !isInspecting ? equippedTrack : null);
  const previewId = previewTrack?.id ?? null;
  // Gate: only a fully decoded photo may open (and hide the cover).
  const focusLivePhoto =
    previewId && decodedIds.has(previewId) ? ABOUT_R8_LIVE_PHOTOS[previewId] : undefined;
  const showLivePhoto = Boolean(focusLivePhoto);
  // Keep the last live photo active so a hover-out fades it rather than blanking it.
  const [shownLiveId, setShownLiveId] = useState<string | null>(null);
  if (focusLivePhoto && previewId && previewId !== shownLiveId) setShownLiveId(previewId);
  const shownLivePhoto = shownLiveId ? ABOUT_R8_LIVE_PHOTOS[shownLiveId] : undefined;
  const showHaloBoost = isInspecting && Boolean(inspectedTrack?.photographed) && !focusLivePhoto;

  // Covers use their authored inks (lib/aboutR11Palette.ts, sampled from the real
  // art). A hovered live photo uses its own stage light, faithfully adapted.
  const livePhotoHex =
    showLivePhoto && focusLivePhoto && previewId
      ? (livePhotoColors[previewId] ?? focusLivePhoto.stageTint)
      : null;
  const activeInk = useMemo(() => {
    if (livePhotoHex) return inkFromColor(livePhotoHex);
    const ink = trackInk(focusTrack.id);
    return { light: ink.light, dark: ink.dark };
  }, [livePhotoHex, focusTrack.id]);
  const activeBoost = showHaloBoost || showLivePhoto;

  useEffect(() => {
    onActiveColorChange?.({ light: activeInk.light, dark: activeInk.dark, boost: activeBoost });
  }, [activeInk, activeBoost, onActiveColorChange]);

  const accentRgb = useMemo(
    () => parseHex(isDark ? activeInk.dark : activeInk.light),
    [activeInk, isDark],
  );

  const equippedInk = trackInk(equippedTrack.id);
  const equippedRgb = useMemo(
    () => parseHex(isDark ? equippedInk.dark : equippedInk.light),
    [equippedInk, isDark],
  );

  const rootStyle = useMemo(
    () =>
      ({
        "--r11-accent-glow": rgbCss(accentRgb, isDark ? 0.22 : 0.13),
        "--r11-accent-tint": rgbCss(accentRgb, isDark ? 0.13 : 0.075),
        "--r11-accent-fade": rgbCss(accentRgb, isDark ? 0.03 : 0.015),
        "--r11-equipped": rgbCss(equippedRgb, 1),
      }) as CSSProperties,
    [accentRgb, equippedRgb, isDark],
  );

  const liveFrame = useMemo(
    () => liveSlot(shownLivePhoto, frames.cover, frames.cell),
    [shownLivePhoto, frames],
  );
  // Slot size only animates when one open photo swaps for another (never on the
  // first open, where the photo should simply fade in at its own shape).
  useEffect(() => {
    const live = liveRef.current;
    if (!live) return;
    if (!showLivePhoto) {
      delete live.dataset.settled;
      return;
    }
    const raf = requestAnimationFrame(() => {
      live.dataset.settled = "true";
    });
    return () => cancelAnimationFrame(raf);
  }, [showLivePhoto]);

  const halftoneFrame = useMemo(
    () => (showLivePhoto ? liveFrame : { w: frames.cover, h: frames.cover }),
    [showLivePhoto, liveFrame, frames.cover],
  );

  // Hover pill: follows the inspected row only (never rests on the playing row).
  useEffect(() => {
    const pill = pillRef.current;
    if (!pill) return;
    const row = inspectedIdx !== null ? rowRefs.current[inspectedIdx] : null;
    if (!row) {
      pill.dataset.visible = "false";
      return;
    }
    const wasVisible = pill.dataset.visible === "true";
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    pill.style.transition = wasVisible && !reduced ? "" : "none";
    pill.style.transform = `translateY(${row.offsetTop}px)`;
    pill.style.height = `${row.offsetHeight}px`;
    pill.dataset.visible = "true";
    if (!wasVisible) {
      // Re-enable the glide after the first placement.
      requestAnimationFrame(() => {
        pill.style.transition = "";
      });
    }
  }, [inspectedIdx]);

  // The one playing indicator lives on the list and travels to the equipped row
  // (snappy, directional, interruptible). It re-seats without animation on resize.
  useEffect(() => {
    const now = nowRef.current;
    const list = listRef.current;
    if (!now || !list) return;
    const place = (animate: boolean) => {
      const row = rowRefs.current[selectedIdx];
      if (!row) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!animate || reduced) now.style.transition = "none";
      now.style.transform = `translateY(${row.offsetTop + row.offsetHeight / 2}px)`;
      if (!animate || reduced) {
        void now.offsetWidth;
        now.style.transition = "";
      }
      now.dataset.ready = "true";
    };
    place(now.dataset.ready === "true");
    const ro = new ResizeObserver(() => place(false));
    ro.observe(list);
    return () => ro.disconnect();
  }, [selectedIdx]);

  const ratioFromClientX = useCallback((clientX: number) => {
    const el = railRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  }, []);

  const handleScrubDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      draggingRef.current = true;
      setScrubbing(true);
      onScrubStart(ratioFromClientX(e.clientX));
    },
    [onScrubStart, ratioFromClientX],
  );

  const handleScrubMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current) return;
      onScrubMove(ratioFromClientX(e.clientX));
    },
    [onScrubMove, ratioFromClientX],
  );

  const handleScrubUp = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      setScrubbing(false);
      onScrubEnd(ratioFromClientX(e.clientX));
    },
    [onScrubEnd, ratioFromClientX],
  );

  const totalSec = durationSec > 0 ? durationSec : 30;
  const handleScrubKey = useCallback(
    (e: ReactKeyboardEvent<HTMLDivElement>) => {
      const oneSec = 1 / totalSec;
      let next: number | null = null;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") next = visibleProgress + oneSec * (e.shiftKey ? 5 : 1);
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = visibleProgress - oneSec * (e.shiftKey ? 5 : 1);
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = 0.999;
      if (next === null) return;
      e.preventDefault();
      e.stopPropagation();
      onSeek(Math.min(1, Math.max(0, next)));
    },
    [onSeek, totalSec, visibleProgress],
  );

  // Hover preview: mouse only (touch / pen taps never open the live photo, even via
  // the compatibility pointerenter a tap fires before its click).
  const handleRowEnter = useCallback((idx: number, e: ReactPointerEvent) => {
    if (e.pointerType !== "mouse") return;
    setInspectedIdx(idx);
    setLivePreviewIdx(idx);
    setLiveCut(false);
  }, []);

  const handleRowLeave = useCallback((idx: number) => {
    setInspectedIdx((cur) => (cur === idx ? null : cur));
    setLivePreviewIdx((cur) => (cur === idx ? null : cur));
  }, []);

  const clearPreview = useCallback(() => {
    setInspectedIdx(null);
    setLivePreviewIdx(null);
  }, []);

  // Selecting a track always shows its album cover: the live preview is dropped
  // before the selection lands and stays off until the mouse re-enters a row.
  const handleRowClick = useCallback(
    (idx: number) => {
      setLivePreviewIdx(null);
      setLiveCut(true);
      onSelectTrack(idx, { autoplay: true });
    },
    [onSelectTrack],
  );

  const handleTogglePlay = useCallback(() => {
    setLivePreviewIdx(null);
    setCoverPeek(false);
    peekSuppressedRef.current = true;
    setLiveCut(true);
    onTogglePlay();
  }, [onTogglePlay]);

  // Album-cover hover (fine mouse only). The zone is the cover, plus the open photo
  // while it is showing, so the photo popping over the cover never flickers it shut.
  const handleStageMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== "mouse") return;
      if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
      const inside = (el: Element | null) => {
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      };
      const inZone = inside(coverRef.current) || (showLivePhoto && inside(liveRef.current));
      if (!inZone) {
        peekSuppressedRef.current = false;
        if (coverPeek) setCoverPeek(false);
        return;
      }
      if (peekSuppressedRef.current || coverPeek) return;
      setCoverPeek(true);
      setLiveCut(false);
    },
    [showLivePhoto, coverPeek],
  );

  const handleStageLeave = useCallback(() => {
    peekSuppressedRef.current = false;
    setCoverPeek(false);
  }, []);

  const pct = Math.min(100, Math.max(0, visibleProgress * 100));
  const remaining = Math.max(0, totalSec - elapsedSec);

  return (
    <div
      className="r11-player"
      style={rootStyle}
      data-playing={isPlaying ? "true" : "false"}
      data-inspecting={isInspecting ? "true" : "false"}
      onPointerLeave={clearPreview}
    >
      <div className="r11-deck">
        <div
          ref={stageRef}
          className="r11-stage"
          onPointerMove={handleStageMove}
          onPointerLeave={handleStageLeave}
        >
          <AboutAlbumHalftone
            rgb={accentRgb}
            dark={isDark}
            cover={frames.cover}
            coverSrc={focusTrack.cover}
            frame={halftoneFrame}
            boost={showHaloBoost}
            bandsRef={bandsRef}
            tuningRef={tuningRef}
            enabled={visible}
          />

          <button
            ref={coverRef}
            type="button"
            className="r11-cover"
            data-hidden={showLivePhoto ? "true" : "false"}
            aria-label={isPlaying ? `Pause ${equippedTrack.title}` : `Play ${equippedTrack.title}`}
            onClick={handleTogglePlay}
          >
            <img
              src={focusTrack.cover}
              alt={`${focusTrack.title} album cover`}
              loading="eager"
              decoding="sync"
              className="r11-cover-img"
            />
          </button>

          {/* All live photos are mounted from the first render (hidden) and decoded
              eagerly; only the active one is opaque. Clicking an open photo plays /
              pauses like the cover it covers, then cuts back to the cover. */}
          <div
            ref={liveRef}
            className="r11-live"
            data-open={showLivePhoto ? "true" : "false"}
            data-cut={liveCut ? "true" : "false"}
            aria-hidden={!showLivePhoto}
            style={{ width: liveFrame.w, height: liveFrame.h }}
            onClick={showLivePhoto ? handleTogglePlay : undefined}
          >
            {LIVE_PHOTO_ENTRIES.map(([id, photo]) => (
              <img
                key={id}
                ref={(el) => {
                  liveImgRefs.current[id] = el;
                }}
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                loading="eager"
                decoding="async"
                draggable={false}
                className="r11-live-img"
                data-active={id === shownLiveId ? "true" : "false"}
                style={photo.focus ? { objectPosition: photo.focus } : undefined}
              />
            ))}
          </div>
        </div>

        <div className="r11-fader" data-scrubbing={scrubbing ? "true" : "false"}>
          <span className="r11-time" aria-hidden="true">
            {formatTime(elapsedSec)}
          </span>
          <div
            ref={railRef}
            className="r11-fader-hit"
            role="slider"
            tabIndex={0}
            aria-label="Track position"
            aria-valuemin={0}
            aria-valuemax={Math.round(totalSec)}
            aria-valuenow={Math.round(elapsedSec)}
            aria-valuetext={`${formatTime(elapsedSec)} of ${formatTime(totalSec)}`}
            onPointerDown={handleScrubDown}
            onPointerMove={handleScrubMove}
            onPointerUp={handleScrubUp}
            onPointerCancel={handleScrubUp}
            onKeyDown={handleScrubKey}
          >
            <span className="r11-fader-track">
              <span className="r11-fader-fill" style={{ width: `${pct.toFixed(2)}%` }} />
            </span>
            <span className="r11-fader-cap" style={{ left: `${pct.toFixed(2)}%` }} aria-hidden="true" />
          </div>
          <span className="r11-time r11-time--remaining" aria-hidden="true">
            -{formatTime(remaining)}
          </span>
        </div>

        <div className="r11-keys" role="group" aria-label="Playback controls">
          <button
            type="button"
            className="r11-key"
            {...KEY_PRESS}
            aria-label="Previous track"
            onClick={() => onStepTrack(-1)}
          >
            <PrevGlyph />
          </button>
          <button
            type="button"
            className="r11-key r11-key--play"
            {...KEY_PRESS}
            data-latched={isPlaying ? "true" : "false"}
            aria-label={isPlaying ? `Pause ${equippedTrack.title}` : `Play ${equippedTrack.title}`}
            onClick={handleTogglePlay}
          >
            <span className="r11-key-led" aria-hidden="true" />
            <PlayGlyph playing={isPlaying} />
          </button>
          <button
            type="button"
            className="r11-key"
            {...KEY_PRESS}
            aria-label="Next track"
            onClick={() => onStepTrack(1)}
          >
            <NextGlyph />
          </button>
        </div>
      </div>

      <div
        ref={listRef}
        className="r11-list"
        role="listbox"
        aria-label="Favorite tracks"
        onPointerLeave={clearPreview}
      >
        <span ref={pillRef} className="r11-pill" data-visible="false" aria-hidden="true" />
        <span ref={nowRef} className="r11-now" aria-hidden="true">
          <LiveLevelBars playing={isPlaying} bandsRef={bandsRef} />
        </span>

        {tracks.map((track, idx) => {
          const isEquipped = idx === selectedIdx;
          const isFocused = idx === inspectedIdx;
          // XMB focus: neighbours recede by distance from the focused row.
          const dist = inspectedIdx !== null ? Math.min(2, Math.abs(idx - inspectedIdx)) : -1;
          return (
            <button
              key={track.id}
              ref={(el) => {
                rowRefs.current[idx] = el;
              }}
              type="button"
              role="option"
              aria-selected={isEquipped}
              className="r11-track"
              data-track-id={track.id}
              data-equipped={isEquipped ? "true" : "false"}
              data-focused={isFocused ? "true" : "false"}
              data-dimmed={isInspecting && !isFocused && !isEquipped ? "true" : "false"}
              data-dist={dist}
              onPointerEnter={(e) => handleRowEnter(idx, e)}
              onPointerLeave={() => handleRowLeave(idx)}
              onFocus={(e) => {
                // Keyboard focus moves the pill; a click's focus must not (touch would
                // leave a sticky highlight). Neither ever opens the live photo.
                if (e.currentTarget.matches(":focus-visible")) setInspectedIdx(idx);
              }}
              onBlur={() => setInspectedIdx((cur) => (cur === idx ? null : cur))}
              onClick={() => handleRowClick(idx)}
            >
              <span
                key={isEquipped ? `on-${entry.seq}` : "off"}
                className="r11-track-title"
                data-enter={isEquipped && entry.seq > 0 ? entry.dir : undefined}
              >
                {track.title}
              </span>
              <span className="r11-track-artist">{track.artist}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
