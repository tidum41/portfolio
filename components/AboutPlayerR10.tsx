"use client";

import "./AboutPlayerR10.css";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { createTocTrail } from "@/components/tocTrail";
import { albums as CD_ALBUMS, type Album } from "@/components/embeds/cd-player/data/albums";
import { useAlbumColors } from "@/components/embeds/cd-player/hooks/useAlbumColors";
import { extractDominantColor } from "@/components/embeds/cd-player/utils/colorExtractor";
import type { AboutDTrack } from "@/lib/aboutDirectionD";
import { ABOUT_R8_LIVE_PHOTOS } from "@/lib/aboutR8LivePhotos";

export interface AboutPlayerR10Props {
  visible: boolean;
  tracks: readonly AboutDTrack[];
  selectedIdx: number;
  isPlaying: boolean;
  visibleProgress: number;
  elapsedSec: number;
  durationSec: number;
  showTime: boolean;
  analyserRef: RefObject<AnalyserNode | null>;
  onSelectTrack: (idx: number, opts?: { autoplay?: boolean }) => void;
  onTogglePlay: () => void;
  onStepTrack: (delta: 1 | -1) => void;
  onSeek: (ratio: number) => void;
  onScrubStart: (ratio: number) => void;
  onScrubMove: (ratio: number) => void;
  onScrubEnd: (ratio: number) => void;
  onActiveColorChange?: (color: {
    extractedHex: string;
    fallbackHex: string;
    boost: boolean;
  }) => void;
}

type RGB = [number, number, number];

const FALLBACK_TINTS: Record<string, string> = {
  "1": "#6D56B8", // Jane Remover - Flash in the Pan
  "2": "#5A9B89", // Bladee - Noblest Strive
  "3": "#6F7F94", // Ecco2K - Calcium
  "4": "#CC4E2E", // The Marías - Jupiter
  "5": "#5E84CC", // yeule - dazies
  "6": "#5379C4", // Yung Lean & Bladee - Hennessy & Sailor Moon
  "7": "#BC6062", // Joji - Can't Get Over You
  "8": "#8E4567", // Playboi Carti - Lean 4 Real
  "9": "#C48A3E", // keshi - B.Y.S.
};

function parseHex(hex: string): RGB {
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return [109, 86, 184];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(h: number, s: number, l: number): RGB {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

function adaptColor(extractedHex: string, fallbackHex: string, dark: boolean): RGB {
  const [r, g, b] = parseHex(extractedHex);
  let [h, s, l] = rgbToHsl(r, g, b);

  if (s < 0.18 || l < 0.1 || l > 0.92) {
    const [fr, fg, fb] = parseHex(fallbackHex);
    const [fh, fs, fl] = rgbToHsl(fr, fg, fb);
    const mix = s < 0.18 ? Math.min(1, (0.18 - s) / 0.18) : 0.72;
    h = fh;
    s = s * (1 - mix * 0.84) + fs * (mix * 0.84);
    l = l * (1 - mix * 0.65) + fl * (mix * 0.65);
  }

  if (dark) {
    const nextL = Math.max(0.58, Math.min(0.76, l < 0.54 ? l + 0.24 : l));
    const nextS = s > 0.08 ? Math.max(0.42, Math.min(0.84, s * 1.18)) : 0.18;
    return hslToRgb(h, nextS, nextL);
  }
  const nextL = Math.max(0.35, Math.min(0.5, l > 0.54 ? 0.45 : l < 0.34 ? 0.4 : l));
  const nextS = s > 0.08 ? Math.max(0.42, Math.min(0.8, s * 1.18)) : 0.18;
  return hslToRgb(h, nextS, nextL);
}

function rgbCss([r, g, b]: RGB, alpha = 1): string {
  return alpha >= 0.999
    ? `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`
    : `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha.toFixed(3)})`;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "0:00";
  const s = Math.floor(sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? "0" : ""}${r}`;
}

function PlayGlyph({ playing }: { playing: boolean }) {
  return playing ? (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="2.9" y="2.2" width="2.6" height="9.6" rx="0.7" fill="currentColor" />
      <rect x="8.5" y="2.2" width="2.6" height="9.6" rx="0.7" fill="currentColor" />
    </svg>
  ) : (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M3.6 2.1L11.7 7L3.6 11.9V2.1Z" fill="currentColor" />
    </svg>
  );
}

function PrevGlyph() {
  return (
    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="2.4" y="3.2" width="1.35" height="7.6" rx="0.45" fill="currentColor" />
      <path d="M11.2 3.2L5.1 7L11.2 10.8V3.2Z" fill="currentColor" />
    </svg>
  );
}

function NextGlyph() {
  return (
    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M2.8 3.2L8.9 7L2.8 10.8V3.2Z" fill="currentColor" />
      <rect x="10.25" y="3.2" width="1.35" height="7.6" rx="0.45" fill="currentColor" />
    </svg>
  );
}

export default function AboutPlayerR10({
  visible: _visible,
  tracks,
  selectedIdx,
  isPlaying,
  visibleProgress,
  elapsedSec,
  durationSec,
  showTime,
  analyserRef: _analyserRef,
  onSelectTrack,
  onTogglePlay,
  onStepTrack,
  onSeek,
  onScrubStart,
  onScrubMove,
  onScrubEnd,
  onActiveColorChange,
}: AboutPlayerR10Props) {
  const [inspectedIdx, setInspectedIdx] = useState<number | null>(null);
  const [isDark, setIsDark] = useState(false);
  const [scrubbing, setScrubbing] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  // Spring-gliding soft album-tinted pill behind hovered/equipped tracklist row
  const rowRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const focusPillRef = useRef<HTMLSpanElement | null>(null);
  const focusTrailRef = useRef<ReturnType<typeof createTocTrail> | null>(null);

  // Extract album colors via existing useAlbumColors hook
  const albumsForColors = useMemo<Album[]>(() => {
    const byId = new Map(CD_ALBUMS.map((a) => [a.id, a]));
    return tracks.map((t) => {
      const existing = byId.get(t.id);
      return {
        id: t.id,
        title: t.title,
        artist: t.artist,
        color: FALLBACK_TINTS[t.id] ?? existing?.color ?? "#6D56B8",
        artUrl: t.cover,
        audioUrl: t.audioUrl,
      };
    });
  }, [tracks]);

  const coverColorMap = useAlbumColors(albumsForColors);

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

  // Preload live photos for instant zero-jank hover reveal
  useEffect(() => {
    Object.values(ABOUT_R8_LIVE_PHOTOS).forEach((photo) => {
      const img = new Image();
      img.src = photo.src;
    });
  }, []);

  // Sync light/dark theme attribute
  useEffect(() => {
    const sync = () =>
      setIsDark(document.documentElement.getAttribute("data-theme") === "dark");
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => mo.disconnect();
  }, []);

  const equippedTrack = tracks[selectedIdx] ?? tracks[0];
  const inspectedTrack = inspectedIdx !== null ? (tracks[inspectedIdx] ?? null) : null;
  const focusTrack = inspectedTrack ?? equippedTrack;
  const isInspecting = inspectedTrack !== null;

  const focusLivePhoto = focusTrack ? ABOUT_R8_LIVE_PHOTOS[focusTrack.id] : undefined;
  const showLivePhoto = isInspecting && Boolean(focusLivePhoto);
  // Photographed artist awaiting live shot: crisp album cover + elevated ambient halftone halo
  const showHaloBoost =
    isInspecting && Boolean(inspectedTrack?.photographed) && !focusLivePhoto;

  const activeFallbackHex =
    showLivePhoto && focusLivePhoto
      ? focusLivePhoto.stageTint
      : (FALLBACK_TINTS[focusTrack.id] ?? "#6D56B8");

  const activeExtractedHex =
    showLivePhoto && focusLivePhoto
      ? (livePhotoColors[focusTrack.id] ?? focusLivePhoto.stageTint)
      : (coverColorMap[focusTrack.id] ?? activeFallbackHex);

  // Sync active track/photo color & halo boost up to AboutHalftonePatches
  useEffect(() => {
    onActiveColorChange?.({
      extractedHex: activeExtractedHex,
      fallbackHex: activeFallbackHex,
      boost: showHaloBoost || showLivePhoto,
    });
  }, [activeExtractedHex, activeFallbackHex, showHaloBoost, showLivePhoto, onActiveColorChange]);

  const accentRgb = useMemo(
    () => adaptColor(activeExtractedHex, activeFallbackHex, isDark),
    [activeExtractedHex, activeFallbackHex, isDark],
  );

  const equippedFallbackHex = FALLBACK_TINTS[equippedTrack.id] ?? "#6D56B8";
  const equippedExtractedHex = coverColorMap[equippedTrack.id] ?? equippedFallbackHex;
  const equippedRgb = useMemo(
    () => adaptColor(equippedExtractedHex, equippedFallbackHex, isDark),
    [equippedExtractedHex, equippedFallbackHex, isDark],
  );

  const rootStyle = useMemo(
    () =>
      ({
        "--r10-accent": rgbCss(accentRgb, 1),
        "--r10-accent-tint": rgbCss(accentRgb, isDark ? 0.14 : 0.085),
        "--r10-accent-soft": rgbCss(accentRgb, isDark ? 0.24 : 0.18),
        "--r10-accent-edge": rgbCss(accentRgb, isDark ? 0.42 : 0.3),
        "--r10-equipped": rgbCss(equippedRgb, 1),
        "--r10-equipped-tint": rgbCss(equippedRgb, isDark ? 0.18 : 0.11),
        "--r10-equipped-edge": rgbCss(equippedRgb, isDark ? 0.36 : 0.26),
      }) as CSSProperties,
    [accentRgb, equippedRgb, isDark],
  );

  // Mount gliding focus pill spring (tocTrail critically damped OMEGA=18)
  useEffect(() => {
    const pill = focusPillRef.current;
    if (!pill) return;
    const trail = createTocTrail(pill);
    focusTrailRef.current = trail;

    const place = (animate: boolean) => {
      const targetRow = rowRefs.current[inspectedIdx ?? selectedIdx];
      if (!targetRow) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      pill.style.height = `${targetRow.offsetHeight}px`;
      trail.moveTo(0, targetRow.offsetTop, animate && !reduced);
    };
    place(false);
    const onResize = () => place(false);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      trail.destroy();
      focusTrailRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const pill = focusPillRef.current;
    const trail = focusTrailRef.current;
    const targetRow = rowRefs.current[inspectedIdx ?? selectedIdx];
    if (!pill || !trail || !targetRow) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    pill.style.height = `${targetRow.offsetHeight}px`;
    trail.moveTo(0, targetRow.offsetTop, !reduced);
  }, [inspectedIdx, selectedIdx]);

  // Scrubber pointer handlers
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

  const handleRowEnter = useCallback((idx: number, e: ReactPointerEvent) => {
    if (e.pointerType === "touch") return;
    setInspectedIdx(idx);
  }, []);

  const handleRowClick = useCallback(
    (idx: number) => {
      const isCoarse =
        typeof window !== "undefined" &&
        window.matchMedia("(hover: none), (pointer: coarse)").matches;
      const track = tracks[idx];
      if (isCoarse && track && ABOUT_R8_LIVE_PHOTOS[track.id]) {
        if (inspectedIdx === idx && selectedIdx === idx) {
          onTogglePlay();
        } else {
          setInspectedIdx(idx);
          onSelectTrack(idx, { autoplay: isPlaying });
        }
        return;
      }
      onSelectTrack(idx, { autoplay: true });
    },
    [inspectedIdx, isPlaying, onSelectTrack, onTogglePlay, selectedIdx, tracks],
  );

  const pct = Math.min(100, Math.max(0, visibleProgress * 100));

  return (
    <div
      className="r10-player"
      style={rootStyle}
      data-player-r10="true"
      data-playing={isPlaying ? "true" : "false"}
      data-inspecting={isInspecting ? "true" : "false"}
      onPointerLeave={() => setInspectedIdx(null)}
    >
      {/* Left Specimen Stage (fixed height = 0.00px layout shift on track hover) */}
      <div className="r10-left">
        <div ref={stageRef} className="r10-stage">
          {/* Crisp Album Sleeve (resting, Ecco2K, or calm preview for 6 pending artists) */}
          <button
            type="button"
            className="r10-sleeve-btn"
            data-hidden={showLivePhoto ? "true" : "false"}
            data-halo-boost={showHaloBoost ? "true" : "false"}
            aria-label={isPlaying ? `Pause ${equippedTrack.title}` : `Play ${equippedTrack.title}`}
            onClick={onTogglePlay}
          >
            <img
              src={focusTrack.cover}
              alt={`${focusTrack.title} album cover`}
              loading="eager"
              decoding="sync"
              className="r10-sleeve-img"
            />
          </button>

          {/* Frameless 4:5 Live Concert Photo Reveal (The Marías, Playboi Carti) */}
          <div
            className="r10-live-layer"
            data-open={showLivePhoto ? "true" : "false"}
            aria-hidden={!showLivePhoto}
          >
            {focusLivePhoto ? (
              <div className="r10-live-frame">
                <img
                  src={focusLivePhoto.src}
                  alt={focusLivePhoto.alt}
                  width={focusLivePhoto.width}
                  height={focusLivePhoto.height}
                  loading="eager"
                  decoding="async"
                  className="r10-live-img"
                />
              </div>
            ) : null}
          </div>
        </div>

        {/* Minimal Sculpted Controls (thin album-tinted scrubber + tactile transport) */}
        <div className="r10-controls">
          <div
            className="r10-scrub"
            data-active={showTime ? "true" : "false"}
            data-scrubbing={scrubbing ? "true" : "false"}
          >
            <div
              ref={railRef}
              className="r10-scrub-hit"
              role="slider"
              tabIndex={0}
              aria-label="Track progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(pct)}
              onPointerDown={handleScrubDown}
              onPointerMove={handleScrubMove}
              onPointerUp={handleScrubUp}
              onPointerCancel={handleScrubUp}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") {
                  e.preventDefault();
                  e.stopPropagation();
                  onSeek(Math.min(1, visibleProgress + 0.05));
                } else if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  e.stopPropagation();
                  onSeek(Math.max(0, visibleProgress - 0.05));
                }
              }}
            >
              <div className="r10-scrub-track">
                <div className="r10-scrub-fill" style={{ width: `${pct.toFixed(2)}%` }} />
                <span
                  className="r10-scrub-thumb"
                  style={{ left: `${pct.toFixed(2)}%` }}
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="r10-scrub-times" data-visible={showTime ? "true" : "false"}>
              <span>{formatTime(elapsedSec)}</span>
              <span>{durationSec > 0 ? formatTime(durationSec) : "0:30"}</span>
            </div>
          </div>

          <div className="r10-transport" role="group" aria-label="Playback controls">
            <button
              type="button"
              className="r10-btn"
              aria-label="Previous track"
              onClick={() => onStepTrack(-1)}
            >
              <PrevGlyph />
            </button>
            <button
              type="button"
              className="r10-btn r10-btn--play"
              data-playing={isPlaying ? "true" : "false"}
              aria-label={isPlaying ? `Pause ${equippedTrack.title}` : `Play ${equippedTrack.title}`}
              onClick={onTogglePlay}
            >
              <PlayGlyph playing={isPlaying} />
            </button>
            <button
              type="button"
              className="r10-btn"
              aria-label="Next track"
              onClick={() => onStepTrack(1)}
            >
              <NextGlyph />
            </button>
          </div>
        </div>
      </div>

      {/* Right Column: Clean Borderless Editorial Tracklist */}
      <div
        className="r10-list"
        role="listbox"
        aria-label="Favorite tracks"
        onPointerLeave={() => setInspectedIdx(null)}
      >
        <span
          ref={focusPillRef}
          className="r10-focus-pill"
          data-inspecting={isInspecting ? "true" : "false"}
          aria-hidden="true"
        />

        {tracks.map((track, idx) => {
          const isEquipped = idx === selectedIdx;
          const isFocused = idx === inspectedIdx;
          const hasLive = Boolean(ABOUT_R8_LIVE_PHOTOS[track.id]);
          return (
            <button
              key={track.id}
              ref={(el) => {
                rowRefs.current[idx] = el;
              }}
              type="button"
              role="option"
              aria-selected={isEquipped}
              className="r10-row"
              data-track-id={track.id}
              data-equipped={isEquipped ? "true" : "false"}
              data-focused={isFocused ? "true" : "false"}
              data-dimmed={isInspecting && !isFocused && !isEquipped ? "true" : "false"}
              onPointerEnter={(e) => handleRowEnter(idx, e)}
              onFocus={() => setInspectedIdx(idx)}
              onBlur={() => setInspectedIdx(null)}
              onClick={() => handleRowClick(idx)}
            >
              <span className="r10-row-left">
                <span className="r10-row-marker" aria-hidden="true">
                  {isEquipped ? (
                    isPlaying ? (
                      <span className="r10-eq-bars">
                        <span className="r10-eq-bar" />
                        <span className="r10-eq-bar" />
                        <span className="r10-eq-bar" />
                      </span>
                    ) : (
                      <span className="r10-equipped-dot" />
                    )
                  ) : null}
                </span>
                <span className="r10-row-title">{track.title}</span>
              </span>

              <span className="r10-row-right">
                <span className="r10-row-artist">{track.artist}</span>
                <span className="r10-live-dot-slot" aria-hidden="true">
                  {hasLive ? <span className="r10-live-dot" /> : null}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
