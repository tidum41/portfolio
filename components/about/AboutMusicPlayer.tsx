"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ABOUT_TRACKS,
  DEFAULT_ABOUT_TRACK_ID,
  MUSIC_PHOTOGRAPHER_INSTAGRAM,
  type AboutTrack,
} from "@/lib/about";
import { useAlbumColors } from "@/components/embeds/cd-player/hooks/useAlbumColors";
import { AboutCoverBloom } from "./AboutCoverBloom";
import { AboutHalftoneIcon } from "./AboutHalftoneIcon";
import { useAboutAudio } from "./useAboutAudio";

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function canFineHover() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches
  );
}

/**
 * Direction E music player for /about:
 * Georgia headline, quiet listening copy, square cover with halftone dot bloom,
 * tick-mark scrubber transport, and 9-track list with quiet camera indicator.
 */
export function AboutMusicPlayer({ visible = true }: { visible?: boolean }) {
  const tracks = ABOUT_TRACKS;
  const albumList = useMemo(() => [...tracks], [tracks]);
  const colorMap = useAlbumColors(albumList);

  const [activeId, setActiveId] = useState<string>(DEFAULT_ABOUT_TRACK_ID);
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);
  const [armedCameraId, setArmedCameraId] = useState<string | null>(null);
  const [playBtnHovered, setPlayBtnHovered] = useState(false);
  const [playBtnTapped, setPlayBtnTapped] = useState(false);
  const [playBtnArmed, setPlayBtnArmed] = useState(false);
  const playTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cameraDisarmTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeIndex = Math.max(
    0,
    tracks.findIndex((t) => t.id === activeId),
  );
  const activeTrack: AboutTrack = tracks[activeIndex] ?? tracks[0];

  const handleTrackEndedRef = useRef<(endedId: string) => void>(() => {});

  const {
    isPlaying,
    currentTime,
    duration,
    audioError,
    analyserRef,
    playTrack,
    togglePlay,
    seek,
    seekFraction,
  } = useAboutAudio({
    tracks,
    visible,
    onTrackEnded: (endedId) => handleTrackEndedRef.current(endedId),
  });

  useEffect(() => {
    handleTrackEndedRef.current = (endedId: string) => {
      const idx = tracks.findIndex((t) => t.id === endedId);
      const next = tracks[(idx + 1) % tracks.length];
      if (!next) return;
      setActiveId(next.id);
      playTrack(next, 0);
    };
  }, [tracks, playTrack]);

  // Clear sticky fine-pointer hover on any touch input.
  useEffect(() => {
    const onTouchStart = () => {
      setHoveredRowId(null);
      setPlayBtnHovered(false);
    };
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      if (playTapTimerRef.current) clearTimeout(playTapTimerRef.current);
      if (cameraDisarmTimerRef.current) clearTimeout(cameraDisarmTimerRef.current);
    };
  }, []);

  const handleSelectRow = useCallback(
    (track: AboutTrack) => {
      if (track.id === activeId) {
        togglePlay(track);
      } else {
        setActiveId(track.id);
        playTrack(track, 0);
      }
    },
    [activeId, togglePlay, playTrack],
  );

  // Scrubber tick measurement & pointer-capture dragging.
  const scrubberRef = useRef<HTMLDivElement | null>(null);
  const [tickCount, setTickCount] = useState(49);
  const draggingRef = useRef(false);

  useEffect(() => {
    const el = scrubberRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      if (w > 0) {
        // 1px tick every 4px, matching Direction E spec.
        setTickCount(Math.max(24, Math.floor((w - 1) / 4) + 1));
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const progress = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;
  const playedTicks = duration > 0 ? Math.round(progress * tickCount) : 0;

  const scrubFromClientX = useCallback(
    (clientX: number) => {
      const el = scrubberRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const frac = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      seekFraction(frac, activeTrack);
    },
    [seekFraction, activeTrack],
  );

  const onScrubberPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    scrubFromClientX(e.clientX);
  };

  const onScrubberPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    scrubFromClientX(e.clientX);
  };

  const onScrubberPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const onScrubberKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 15 : 5;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      if (duration > 0) seek(currentTime + step);
      else seekFraction(0.05, activeTrack);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      if (duration > 0) seek(currentTime - step);
    } else if (e.key === "PageUp") {
      e.preventDefault();
      if (duration > 0) seek(currentTime + 15);
    } else if (e.key === "PageDown") {
      e.preventDefault();
      if (duration > 0) seek(currentTime - 15);
    } else if (e.key === "Home") {
      e.preventDefault();
      seek(0);
    } else if (e.key === "End") {
      e.preventDefault();
      if (duration > 0) seek(duration);
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      togglePlay(activeTrack);
    }
  };

  const activeColor = colorMap[activeTrack.id] ?? activeTrack.color;
  const remainingText =
    duration > 0 ? `-${formatClock(Math.max(0, duration - currentTime))}` : "0:00";

  return (
    <section className="about-ed-music" aria-labelledby="about-music-heading">
      <div className="about-ed-music-inner">
        <header className="about-ed-music-header">
          <h2 id="about-music-heading" className="about-ed-h2 about-ed-music-heading">
            I&apos;m a{" "}
            <a
              href={MUSIC_PHOTOGRAPHER_INSTAGRAM}
              target="_blank"
              rel="noopener noreferrer"
              className="about-ed-music-ig-link"
            >
              music photographer
            </a>
            , working with my favorite artists and venues.
          </h2>
          <p className="about-ed-music-sub">
            Here&apos;s what I&apos;m listening to. 8 of 9 of these artists I&apos;ve
            photographed.
          </p>
        </header>

        <div className="about-ed-music-stage">
          <div className="about-ed-cover-col">
            <div className="about-ed-cover-stage">
              <AboutCoverBloom
                color={activeColor}
                isPlaying={isPlaying}
                visible={visible}
                analyserRef={analyserRef}
              />
              <div className="about-ed-cover-box">
                {activeTrack.artUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={activeTrack.artUrl}
                    alt={`${activeTrack.title} by ${activeTrack.artist} album cover`}
                    width={300}
                    height={300}
                    decoding="async"
                    className="about-ed-cover-img"
                    style={
                      activeTrack.coverScale
                        ? { transform: `scale(${activeTrack.coverScale})` }
                        : undefined
                    }
                  />
                )}
                <span className="about-ed-cover-edge" aria-hidden="true" />
              </div>
            </div>

            <div className="about-ed-transport">
              <button
                type="button"
                className="about-ed-play-btn hit-min"
                aria-label={
                  isPlaying
                    ? `Pause ${activeTrack.title} by ${activeTrack.artist}`
                    : `Play ${activeTrack.title} by ${activeTrack.artist}`
                }
                aria-pressed={isPlaying}
                onClick={() => togglePlay(activeTrack)}
                onMouseEnter={() => {
                  if (canFineHover()) {
                    setPlayBtnArmed(true);
                    setPlayBtnHovered(true);
                  }
                }}
                onMouseLeave={() => {
                  setPlayBtnHovered(false);
                  setPlayBtnTapped(false);
                }}
                onPointerDown={(e) => {
                  if (e.pointerType === "touch" || e.pointerType === "pen") {
                    setPlayBtnHovered(false);
                    setPlayBtnArmed(true);
                    setPlayBtnTapped(true);
                    if (playTapTimerRef.current) clearTimeout(playTapTimerRef.current);
                    playTapTimerRef.current = setTimeout(
                      () => setPlayBtnTapped(false),
                      280,
                    );
                  }
                }}
                onPointerCancel={() => {
                  if (playTapTimerRef.current) clearTimeout(playTapTimerRef.current);
                  setPlayBtnTapped(false);
                }}
              >
                <AboutHalftoneIcon
                  kind={isPlaying ? "pause" : "play"}
                  active={playBtnHovered || playBtnTapped}
                  armed={playBtnArmed}
                />
              </button>

              <span className="about-ed-time about-ed-time--elapsed" aria-hidden="true">
                {formatClock(currentTime)}
              </span>

              <div
                ref={scrubberRef}
                role="slider"
                tabIndex={0}
                className="about-ed-scrubber"
                aria-label={`Seek ${activeTrack.title}`}
                aria-valuemin={0}
                aria-valuemax={Math.round(duration) || 100}
                aria-valuenow={Math.round(currentTime)}
                aria-valuetext={`${formatClock(currentTime)} of ${
                  duration > 0 ? formatClock(duration) : "0:00"
                }`}
                onPointerDown={onScrubberPointerDown}
                onPointerMove={onScrubberPointerMove}
                onPointerUp={onScrubberPointerUp}
                onPointerCancel={onScrubberPointerUp}
                onKeyDown={onScrubberKeyDown}
              >
                <div className="about-ed-ticks" aria-hidden="true">
                  {Array.from({ length: tickCount }, (_, i) => (
                    <span
                      key={i}
                      className={
                        i < playedTicks
                          ? "about-ed-tick about-ed-tick--played"
                          : "about-ed-tick"
                      }
                      data-major={i % 8 === 0 ? "true" : undefined}
                    />
                  ))}
                </div>
              </div>

              <span className="about-ed-time about-ed-time--remaining" aria-hidden="true">
                {remainingText}
              </span>
            </div>

            {audioError && (
              <p className="about-ed-audio-error" role="status">
                {audioError}
              </p>
            )}
          </div>

          <div className="about-ed-tracklist" role="list" aria-label="Tracklist">
            {tracks.map((track, idx) => {
              const isSelected = track.id === activeId;
              const isRowPlaying = isSelected && isPlaying;
              const isHovered = hoveredRowId === track.id;
              const num = String(idx + 1).padStart(2, "0");

              return (
                <div key={track.id} role="listitem" className="about-ed-track-item">
                  <button
                    type="button"
                    className="about-ed-track-row"
                    aria-pressed={isRowPlaying}
                    data-active={isSelected ? "true" : undefined}
                    data-playing={isRowPlaying ? "true" : undefined}
                    onClick={() => handleSelectRow(track)}
                    onMouseEnter={() => {
                      if (canFineHover()) {
                        if (cameraDisarmTimerRef.current) {
                          clearTimeout(cameraDisarmTimerRef.current);
                          cameraDisarmTimerRef.current = null;
                        }
                        setHoveredRowId(track.id);
                        if (track.photographed) setArmedCameraId(track.id);
                      }
                    }}
                    onMouseLeave={() => {
                      setHoveredRowId((prev) => (prev === track.id ? null : prev));
                      if (cameraDisarmTimerRef.current) {
                        clearTimeout(cameraDisarmTimerRef.current);
                      }
                      cameraDisarmTimerRef.current = setTimeout(() => {
                        setArmedCameraId((prev) => (prev === track.id ? null : prev));
                      }, 320);
                    }}
                  >
                    <span className="about-ed-track-num" aria-hidden="true">
                      {num}
                    </span>
                    <span className="about-ed-track-meta">
                      <span className="about-ed-track-title">{track.title}</span>
                      <span className="about-ed-track-artist">{track.artist}</span>
                    </span>
                    <span className="about-ed-track-camera-lane">
                      {track.photographed && (
                        <span
                          className="about-ed-camera"
                          role="img"
                          aria-label="I photographed this artist"
                        >
                          <AboutHalftoneIcon
                            kind="camera"
                            active={isHovered}
                            armed={armedCameraId === track.id}
                          />
                        </span>
                      )}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
