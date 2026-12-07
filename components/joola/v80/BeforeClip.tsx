"use client";

import { useEffect, useRef, useState } from "react";
import "./before-clip.css";

const SRC = "/images/joola/v80/d11-before";
const POSTER = `${SRC}-poster.webp`; /* exact first frame */
const END = `${SRC}-end.webp`; /* exact last frame: the Cart with the row message */
/* Keep in step with the media query in before-clip.css. */
const STILL_ONLY = "(max-width: 767.98px), (prefers-reduced-motion: reduce)";
const LABEL =
  "Import order form on the New order screen opens a dialog with a drop zone. After the order form is dropped in, the Cart shows four lines and one message: Row 22 could not be imported.";

/*
 * t521: Decision 1.1 Before. Plays once, the first time half of it is on screen, and stays on its last frame. In the enlarged view
 * it shows that last frame at full size. Phones and reduced motion get the last frame as a still and never request the video.
 * Goes inside the figure's card, which draws the edge; this box holds the aspect ratio, so nothing shifts.
 */
export default function BeforeClip({ alt = LABEL, className }: { alt?: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const done = useRef(false);
  const [allowed, setAllowed] = useState(false);
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(false);
  const [ended, setEnded] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    /* In the enlarged view the clip does not play: it shows the last frame, the state with the message, at full size. */
    if (box.current?.closest(".jf-zoomed")) {
      setZoomed(true);
      return;
    }
    const mq = window.matchMedia(STILL_ONLY);
    const sync = () => {
      setAllowed(!mq.matches);
      if (mq.matches) setShown(false);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const active = allowed && !failed;

  const play = () => {
    const v = video.current;
    if (!v || !v.paused) return;
    v.muted = true; // iOS needs the property set before play(); React's muted prop alone is not reliable.
    v.play().catch(() => {});
  };

  useEffect(() => {
    const v = video.current;
    if (!active || !v) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        /* not done: first view, or the browser paused it part way (hidden tab). Never a replay. */
        if (entry && entry.intersectionRatio >= 0.5 && !done.current) play();
      },
      { threshold: 0.5 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, [active]);

  return (
    <div ref={box} className={className ? `jbc ${className}` : "jbc"} role="img" aria-label={alt}>
      <picture>
        <source media={STILL_ONLY} srcSet={END} />
        <img src={ended || failed || zoomed ? END : POSTER} alt="" width={1600} height={1000} loading="lazy" decoding="async" />
      </picture>
      {active ? (
        <video
          ref={video}
          muted
          playsInline
          preload="metadata"
          disablePictureInPicture
          aria-hidden="true"
          tabIndex={-1}
          onClick={play}
          onPlaying={() => setShown(true)}
          onEnded={() => {
            done.current = true;
            setEnded(true);
          }}
          style={{ opacity: shown ? 1 : 0 }}
        >
          <source src={`${SRC}.webm`} type="video/webm" />
          <source src={`${SRC}.mp4`} type="video/mp4" onError={() => setFailed(true)} />
        </video>
      ) : null}
    </div>
  );
}
