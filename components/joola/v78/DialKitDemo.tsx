"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { DESKTOP_W, FigureCaption } from "@/components/joola/v35/Frame";
import FigureZoom from "@/components/joola/v68/FigureZoom";

const SRC = "/images/joola/v79/dialkit-demo";
const POSTER = "/images/joola/v79/dialkit-poster-2x.webp";
const NAME = "DialKit panel";

const FILL: CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" };

/*
 * The clip over the poster. It plays once, the first time half of it is on screen, and stays on its last frame (which is
 * the poster again). Nothing mounts for SSR, reduced motion, a load error, or the lightbox copy, so the still is the fallback.
 */
function Clip() {
  const anchor = useRef<HTMLSpanElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const done = useRef(false);
  const [allowed, setAllowed] = useState(false);
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (anchor.current?.closest(".jf-zoomed")) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setAllowed(!mq.matches);
      if (mq.matches) setShown(false);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const active = allowed && !failed;

  useEffect(() => {
    const v = video.current;
    if (!active || !v) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        /* paused and not done: first view, or the browser paused it part way (hidden tab). Never a replay. */
        if (!entry || entry.intersectionRatio < 0.5 || done.current || !v.paused) return;
        v.muted = true; // iOS needs the property set before play(); React's muted prop alone is not reliable.
        v.play().catch(() => {});
      },
      { threshold: 0.5 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, [active]);

  return (
    <>
      <span ref={anchor} hidden />
      {active ? (
        <video
          ref={video}
          muted
          playsInline
          preload="metadata"
          disablePictureInPicture
          aria-hidden="true"
          tabIndex={-1}
          onPlaying={() => setShown(true)}
          onEnded={() => {
            done.current = true;
          }}
          style={{ ...FILL, pointerEvents: "none", opacity: shown ? 1 : 0 }}
        >
          <source src={`${SRC}.webm`} type="video/webm" />
          <source src={`${SRC}.mp4`} type="video/mp4" onError={() => setFailed(true)} />
        </video>
      ) : null}
    </>
  );
}

/** t505 (note 9): the real DialKit panel over the real portal, as a short clip in the shared figure frame.
 *  t513u: Mudit's own playground panel (his PR #9 controls, no slide viewer, no View toggle). The version menu switches
 *  Prototype final -> Order form: lines only (the import loses its autofilled details) and back. 5.0 s, plays once. */
export default function DialKitDemo() {
  return (
    <figure className="jf-frame">
      <div className="jf-body">
        <FigureZoom width={DESKTOP_W} frame={DESKTOP_W} name={NAME}>
          <div className="jf-wrap" style={{ "--ui-w": `${DESKTOP_W}px` } as CSSProperties}>
            <div className="jf-ui jf-frame__ui jf-frame__card" style={{ aspectRatio: "1600 / 1000" }}>
              <Image
                src={POSTER}
                alt="The JOOLA wholesale portal prototype with the Import order form open for joola-order-form.csv, and the DialKit Prototype panel beside it with its version menu on Prototype final, then State, Spreadsheets, Order form header (Read it), Sample CSV and Motion speed. The Autofilled from import details show above the lines."
                width={1600}
                height={1000}
                unoptimized
                style={FILL}
              />
              <Clip />
            </div>
          </div>
        </FigureZoom>
      </div>
      <FigureCaption line={NAME} capW={{ d: DESKTOP_W }} />
    </figure>
  );
}
