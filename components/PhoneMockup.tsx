"use client";

import { useRef, useEffect, useState, type ComponentType } from "react";
import { useDialKit } from "dialkit";
import { warmRootMargin } from "@/lib/networkHint";

const REF_W = 344;
const REF_H = 614;
const PHONE_W = 280;
const PHONE_H = 580;

// Framed variant: the play button sits in the well, 8px from its top-right
// corner, and must never cover the bezel. FRAME_CORNER is the right-edge inset
// of /images/phone-frame.webp (1200px wide) measured per row from its top, so
// the check follows the real rounded corner instead of a guessed radius.
const WELL_PAD_X = 16;
const WELL_PAD_Y = 12;
const BTN = 44;
const BTN_EDGE = 8;
const BTN_GAP = 4;
const FRAME_PX_W = 1200;
const FRAME_CORNER: [number, number][] = [
  [0, 249], [2, 208], [5, 181], [10, 155], [20, 127], [40, 94], [60, 70],
  [80, 52], [100, 38], [150, 17], [200, 10], [250, 8], [300, 7],
];

function frameInset(fy: number) {
  if (fy <= 0) return FRAME_CORNER[0][1];
  for (let i = 1; i < FRAME_CORNER.length; i++) {
    const [y1, v1] = FRAME_CORNER[i];
    if (fy <= y1) {
      const [y0, v0] = FRAME_CORNER[i - 1];
      return v0 + ((v1 - v0) * (fy - y0)) / (y1 - y0);
    }
  }
  return FRAME_CORNER[FRAME_CORNER.length - 1][1];
}

/** Extra top padding (px) the well needs so the button clears the bezel. */
function buttonClearance(wellW: number) {
  const cw = Math.min(Math.max(wellW - WELL_PAD_X * 2, 0), REF_W);
  if (cw <= 0) return 0;
  const s = cw / REF_W;
  const k = (PHONE_W / FRAME_PX_W) * s;                // frame px -> CSS px
  const phoneRight = wellW / 2 + (PHONE_W / 2) * s;
  const cx = wellW - BTN_EDGE - BTN / 2;
  const cy = BTN_EDGE + BTN / 2;
  const r = BTN / 2 + BTN_GAP;
  for (let extra = 0; extra <= 200; extra++) {
    const phoneTop = WELL_PAD_Y + extra + ((REF_H - PHONE_H) / 2) * s;
    let clear = true;
    for (let y = Math.max(phoneTop, cy - r); y <= cy + r; y += 1) {
      const bezelX = phoneRight - frameInset((y - phoneTop) / k) * k;
      const half = Math.sqrt(Math.max(r * r - (y - cy) * (y - cy), 0));
      if (bezelX > cx - half) { clear = false; break; }
    }
    if (clear) return extra;
  }
  return 200;
}

export type PhoneMockupValues = {
  insetTop: number;
  insetBottom: number;
  insetSide: number;
  screenRadius: number;
  videoX: number;
  videoY: number;
  videoScale: number;
};

interface Props {
  frameSrc?: string;
  videoSrc?: string;
  imageSrc?: string;
  imageAlt?: string;
  muxPlaybackId?: string;
  poster?: string;
  insetTop?: number;
  insetBottom?: number;
  insetSide?: number;
  screenRadius?: number;
  videoX?: number;
  videoY?: number;
  videoScale?: number;
  autoPlay?: boolean;
  loop?: boolean;
  showFrame?: boolean;
  /** Reserve the play button's corner even without a video, so an image phone
   *  paired with a video phone keeps the same well height. */
  reserveButtonSpace?: boolean;
  /** Unique key used for dialkit controls — allows per-instance tuning */
  instanceKey?: string;
  className?: string;
  style?: React.CSSProperties;
}

export default function PhoneMockup({
  frameSrc = "/images/phone-frame.webp",
  videoSrc,
  imageSrc,
  imageAlt = "",
  muxPlaybackId,
  poster,
  insetTop,
  insetBottom,
  insetSide,
  screenRadius,
  videoX,
  videoY,
  videoScale,
  autoPlay = true,
  loop = true,
  showFrame = false,
  reserveButtonSpace = false,
  instanceKey = "default",
  className,
  style,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wellRef = useRef<HTMLDivElement>(null);
  const [wellWidth, setWellWidth] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [containerWidth, setContainerWidth] = useState(REF_W);
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [isHovered, setIsHovered] = useState(false);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [MuxPlayer, setMuxPlayer] = useState<ComponentType<any> | null>(null);

  // Per-instance dialkit key so each phone can be tuned independently
  const dialKey = `PhoneMockup/${instanceKey}`;
  const dk = useDialKit(dialKey, {
    insetTop:     [1.5,  0, 15,  0.01],
    insetBottom:  [1.5,  0, 15,  0.01],
    insetSide:    [4.0,  0, 15,  0.01],
    screenRadius: [7.5,  0, 20,  0.01],
    videoX:       [0.0, -12, 12, 0.01],
    videoY:       [0.0, -12, 12, 0.01],
    videoScale:   [1.0,  0.8, 1.4, 0.01],
  });

  const resolved = {
    insetTop:     insetTop     ?? dk.insetTop,
    insetBottom:  insetBottom  ?? dk.insetBottom,
    insetSide:    insetSide    ?? dk.insetSide,
    screenRadius: screenRadius ?? dk.screenRadius,
    videoX:       videoX       ?? dk.videoX,
    videoY:       videoY       ?? dk.videoY,
    videoScale:   videoScale   ?? dk.videoScale,
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setContainerWidth(Math.min(entry.contentRect.width, REF_W));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = wellRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setWellWidth(entry.borderBoxSize?.[0]?.inlineSize ?? el.offsetWidth);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setShouldLoad(true); obs.disconnect(); } },
      { rootMargin: warmRootMargin() }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // The player package is ~1MB. The poster is already the hero image, so
  // the player script waits until the phone is near the viewport.
  useEffect(() => {
    if (!shouldLoad || !muxPlaybackId || MuxPlayer) return;
    let cancel = false;
    import("@mux/mux-player-react").then((mod) => {
      if (!cancel) setMuxPlayer(() => mod.default);
    });
    return () => {
      cancel = true;
    };
  }, [shouldLoad, muxPlaybackId, MuxPlayer]);

  const scale = containerWidth / REF_W;
  const intrinsicHeight = containerWidth * (REF_H / REF_W);
  const hasMedia = !!(muxPlaybackId || videoSrc || imageSrc);
  const muxPoster = muxPlaybackId
    ? `https://image.mux.com/${muxPlaybackId}/thumbnail.webp?time=1&width=640`
    : poster;

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    isPlaying ? video.pause() : video.play();
    setIsPlaying((p) => !p);
  };

  const playPauseButton = videoSrc && !muxPlaybackId ? (
    <button
      onClick={togglePlay}
      onMouseEnter={() => {
        if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) setIsHovered(true);
      }}
      onMouseLeave={() => setIsHovered(false)}
      aria-label={isPlaying ? "Pause" : "Play"}
      className="phone-mockup-play-btn"
      style={{
        position: "absolute", top: 8, right: 8, zIndex: 10,
        width: 44, height: 44, borderRadius: "50%",
        background: "var(--color-placeholder)",
        boxShadow: isHovered ? "inset 0 0 0 1.5px var(--color-text-muted)" : "none",
        border: "none", cursor: "pointer",
        display: "flex", alignItems: "center", justifyContent: "center", padding: 0,
        flexShrink: 0,
        transition: "box-shadow 150ms ease",
      }}
    >
      {isPlaying ? (
        <svg width="11" height="11" viewBox="0 0 11 11" fill="none" aria-hidden="true">
          <rect x="1.5" y="1.5" width="3" height="8" rx="1" fill="var(--color-text-secondary)" />
          <rect x="6.5" y="1.5" width="3" height="8" rx="1" fill="var(--color-text-secondary)" />
        </svg>
      ) : (
        <svg width="11" height="11" viewBox="0 0 11 11" fill="none" aria-hidden="true" style={{ marginLeft: 1 }}>
          <path d="M2 1.5 L9.5 5.5 L2 9.5 Z" fill="var(--color-text-secondary)" />
        </svg>
      )}
    </button>
  ) : null;

  const phoneContent = (
    <div
      ref={containerRef}
      className={className}
      style={{
        position: "relative",
        width: "100%",
        margin: "0 auto",
        ...(showFrame ? {} : style),
        maxWidth: REF_W,
        height: intrinsicHeight,
        opacity: 1,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: PHONE_W,
          height: PHONE_H,
          transform: `translate(-50%, -50%) scale(${scale})`,
          transformOrigin: "center center",
        }}
      >
        {/* Screen window — sits behind the frame PNG */}
        <div
          style={{
            position: "absolute",
            zIndex: 1,
            top: `${resolved.insetTop}%`,
            bottom: `${resolved.insetBottom}%`,
            left: `${resolved.insetSide}%`,
            right: `${resolved.insetSide}%`,
            borderRadius: `${resolved.screenRadius}%`,
            overflow: "hidden",
            background: "#000",
          }}
        >
          {hasMedia ? (
            <div
              style={{
                position: "absolute",
                inset: 0,
                transform: `translate(${resolved.videoX}%, ${resolved.videoY}%) scale(${resolved.videoScale})`,
                transformOrigin: "center center",
              }}
            >
              {imageSrc && !videoSrc && !muxPlaybackId && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageSrc}
                  alt={imageAlt}
                  loading="lazy"
                  decoding="async"
                  style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }}
                />
              )}
              {muxPoster && (
                <img
                  src={muxPoster}
                  alt=""
                  aria-hidden
                  style={{
                    position: "absolute", inset: 0, width: "100%", height: "100%",
                    objectFit: "cover", pointerEvents: "none",
                  }}
                />
              )}
              {shouldLoad && muxPlaybackId && MuxPlayer && (
                <MuxPlayer
                  playbackId={muxPlaybackId}
                  streamType="on-demand"
                  autoPlay="muted"
                  loop muted playsInline nohotkeys
                  preload="metadata"
                  poster={muxPoster}
                  style={{
                    display: "block",
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    "--controls": "none",
                    "--media-background-color": "transparent",
                  }}
                />
              )}
              {shouldLoad && !muxPlaybackId && videoSrc && (
                <video
                  ref={videoRef}
                  src={videoSrc}
                  poster={poster}
                  autoPlay={autoPlay}
                  loop={loop}
                  muted playsInline
                  preload="metadata"
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }}
                />
              )}
            </div>
          ) : (
            <div style={{
              width: "100%", height: "100%", background: "#1a1a1a",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "rgba(255,255,255,0.3)", fontSize: 12, fontFamily: "sans-serif",
            }}>
              no video
            </div>
          )}
        </div>

        {/* Phone frame PNG — overlaid at z-index 2 */}
        {frameSrc && (
          <img
            src={frameSrc}
            alt=""
            style={{
              position: "absolute", top: 0, left: 0,
              width: "100%", height: "100%",
              objectFit: "contain",
              zIndex: 2, pointerEvents: "none", userSelect: "none",
            }}
          />
        )}
      </div>

      {/* Play/pause — only when NOT showFrame (frame variant positions button in its own container) */}
      {!showFrame && playPauseButton}
    </div>
  );

  if (showFrame) {
    const clearance = (playPauseButton || reserveButtonSpace) && wellWidth > 0 ? buttonClearance(wellWidth) : 0;
    return (
      <div ref={wellRef} style={{
        position: "relative",
        background: "var(--color-placeholder)",
        borderRadius: 8,
        padding: `${WELL_PAD_Y + clearance}px ${WELL_PAD_X}px ${WELL_PAD_Y}px`,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        ...style,
      }}>
        {phoneContent}
        {playPauseButton}
      </div>
    );
  }

  return phoneContent;
}
