"use client";

import { useEffect, useRef, useState } from "react";

/** Plays once per page session; remounts do not replay. */
let played = false;

interface Props {
  mp4: string;
  webm: string;
  playing: boolean;
}

/**
 * Muted film laid over the card still. Plays once when the card is visible,
 * then fades back to the still. Renders nothing for SSR, reduced motion,
 * after playback, or on play() failure, so the still is always the fallback.
 */
export default function JoolaCardFilm({ mp4, webm, playing }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [mounted, setMounted] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [gone, setGone] = useState(false);
  const [opacity, setOpacity] = useState(0);
  const inViewRef = useRef(false);
  const endedRef = useRef(false);
  const playingRef = useRef(playing);
  playingRef.current = playing;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    setGone(played);
    setMounted(true);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const active = mounted && !reduced && !gone;

  const sync = () => {
    const v = videoRef.current;
    if (!v || endedRef.current || played) return;
    if (inViewRef.current && playingRef.current) {
      v.muted = true; // iOS needs the property set before play(); React's muted prop alone is not reliable.
      v.play().catch(() => setGone(true));
    } else if (!v.paused) {
      v.pause();
    }
  };

  useEffect(() => {
    if (!active) return;
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        inViewRef.current = !!entry?.isIntersecting;
        sync();
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  useEffect(() => {
    if (active) sync();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, active]);

  useEffect(() => {
    if (!active) return;
    const v = videoRef.current;
    if (!v) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onPlaying = () => setOpacity(1);
    const onEnded = () => {
      endedRef.current = true;
      played = true;
      setOpacity(0);
      timer = setTimeout(() => setGone(true), 450);
    };
    v.addEventListener("playing", onPlaying);
    v.addEventListener("ended", onEnded);
    return () => {
      v.removeEventListener("playing", onPlaying);
      v.removeEventListener("ended", onEnded);
      if (timer) clearTimeout(timer);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div ref={wrapRef} aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <video
        ref={videoRef}
        muted
        playsInline
        preload="metadata"
        disablePictureInPicture
        aria-hidden="true"
        tabIndex={-1}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "contain",
          pointerEvents: "none",
          opacity,
          transition: "opacity 400ms ease",
        }}
      >
        <source src={webm} type="video/webm" />
        <source src={mp4} type="video/mp4" />
      </video>
    </div>
  );
}
