"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowCounterClockwise } from "@phosphor-icons/react";
import "./flag-clip.css";

export type Clip = { readonly mp4: string; readonly webm: string; readonly label: string };

/*
 * B1: the Use 36 interaction, played once when the frame is 60% in view (desktop, motion allowed), then a replay button.
 * Everything is absolute, so the frame never shifts. Server and first client render are the same empty span.
 */
export default function FlagClip({ clip }: { clip: Clip }) {
  const host = useRef<HTMLSpanElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const [wrap, setWrap] = useState<HTMLElement | null>(null);
  const [armed, setArmed] = useState(false);
  const [started, setStarted] = useState(false);
  const [on, setOn] = useState(false);
  const [done, setDone] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(min-width: 768px)").matches) return;
    setWrap(el.closest<HTMLElement>(".jf-wrap"));
    setArmed(true);
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { io.disconnect(); setStarted(true); }
    }, { threshold: 0.6 });
    io.observe(el.closest(".jf-ui") ?? el);
    return () => io.disconnect();
  }, []);

  const flag = useCallback((v: boolean) => {
    const w = host.current?.closest<HTMLElement>(".jf-wrap");
    if (!w) return;
    if (v) w.setAttribute("data-playing", "1"); else w.removeAttribute("data-playing");
  }, []);

  const play = useCallback(() => {
    const v = vid.current;
    if (!v) return;
    setDone(false);
    setOn(false);
    v.currentTime = 0;
    v.play().catch(() => { flag(false); setFailed(true); });
  }, [flag]);

  useEffect(() => { if (started) play(); }, [started, play]);
  useEffect(() => () => flag(false), [flag]);

  const showVideo = armed && started && !failed;
  return (
    <span ref={host} className="jf-flagclip" aria-hidden={showVideo ? undefined : "true"}>
      {showVideo ? (
        <video
          ref={vid}
          className={`jf-flagclip__video${on ? " is-on" : ""}${done ? " is-out" : ""}`}
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          title={clip.label}
          onPlaying={() => { flag(true); setOn(true); }}
          onEnded={() => { setDone(true); setOn(false); flag(false); }}
          onError={() => { flag(false); setFailed(true); }}
        >
          <source src={clip.webm} type="video/webm" />
          <source src={clip.mp4} type="video/mp4" />
        </video>
      ) : null}
      {armed && wrap
        ? createPortal(
            <button
              type="button"
              className={`jf-flagclip__replay${done && !failed ? " is-shown" : ""}`}
              aria-label="Replay the Use 36 interaction"
              tabIndex={done && !failed ? 0 : -1}
              onClick={play}
            >
              <ArrowCounterClockwise size={16} weight="regular" aria-hidden="true" />
            </button>,
            wrap,
          )
        : null}
    </span>
  );
}
