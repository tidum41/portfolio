"use client";

import { useEffect, useRef, useState } from "react";
import PlayPauseButton from "@/components/PlayPauseButton";
import { MOBILE_PANEL_W, recordingAspect, STAGE_GUTTER, STAGE_PANEL_W, type MotionDemo } from "@/components/dialogue/motion/stages";
import DialogueMotionStage, { type StageStill } from "@/components/dialogue/live/DialogueMotionStage";
import MOTION_VERSIONS from "@/lib/dialogue/motionVersions.json";
import { useS2 } from "@/lib/dialogue/s2";

/**
 * Round P10: a recorded product demo of the live recreation (scripts/record-dialogue-live.mjs).
 * Muted and auto-looping, with the BruinLease pause and play button (shared PlayPauseButton). The button
 * anchors to the figure's background well (.dialogue-rachel-frame), 8px from its top right, not the video.
 * It plays only in view and keeps a pause the reader set. Under prefers-reduced-motion it shows
 * the poster (the held, open state) with no button. Each demo has a light and a dark recording whose well
 * matches the figure background in that theme; the html data-theme attribute picks one.
 * Sprint 7: the video source is set only once the take is within 600px of the viewport (S7-BUILD-SPEC §1).
 */
/** P16 round 4: each take's URL carries its content hash, so a re-recorded take is never served from a stale cache. */
const VERSIONS = MOTION_VERSIONS as Record<string, string>;
const versioned = (path: string) => { const v = VERSIONS[path.split("/").pop() ?? ""]; return v ? `${path}?v=${v}` : path; };
const themed = (path: string, dark: boolean) => versioned(dark ? path.replace(/\.(mp4|jpg)$/, "-dark.$1") : path);
const isDarkNow = () => document.documentElement.getAttribute("data-theme") !== "light";
/** P16 round 3: phones get takes cropped to the card (name-m.mp4), so figure text stays at 12px or more. */
const PHONE = "(max-width: 600px)";
const sized = (path: string, phone: boolean) => (phone ? path.replace(/\.(mp4|jpg)$/, "-m.$1") : path);
const DESK = "(min-width: 1024px)";
function useMedia(query: string) {
  const [hit, setHit] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setHit(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return hit;
}
const usePhone = () => useMedia(PHONE);
export default function DialogueDemoVideo({ src, poster, label, ratio, copyStatus }: { src: string; poster: string; label: string; ratio?: string; /** Marks a label Mudit has not signed off (data-copy-status, nothing visible). */ copyStatus?: "proposal" }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [reduce, setReduce] = useState(false);
  const userPaused = useRef(false);
  const [dark, setDark] = useState(false);
  // P15: render the video only once the theme is known, so the first poster painted is the right theme's.
  const [themeKnown, setThemeKnown] = useState(false);
  const phone = usePhone();
  const vsrc = sized(src, phone), vposter = sized(poster, phone);
  // Sprint 7: a take gets its source only once it is within 600px of the viewport, so the page fetches the hero's take
  // and not every take at load. The poster still paints at once. ?s7=load-a keeps the old load, for comparison only.
  const eager = useS2().s7.load === "a";
  const [near, setNear] = useState(false);
  const inView = useRef(false);
  useEffect(() => {
    setDark(isDarkNow());
    setThemeKnown(true);
    const mo = new MutationObserver(() => setDark(isDarkNow()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);
  useEffect(() => {
    const v = ref.current;
    if (v && !reduce && !userPaused.current && (eager || (near && inView.current))) v.play().catch(() => {});
  }, [dark, reduce, themeKnown, phone, near, eager]);
  useEffect(() => {
    const r = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduce(r);
    const v = ref.current;
    if (!v || r) return;
    const io = new IntersectionObserver(([e]) => {
      inView.current = e.isIntersecting;
      if (e.isIntersecting && !userPaused.current) v.play().then(() => setIsPlaying(true)).catch(() => {});
      else v.pause();
    }, { threshold: 0.3 });
    const nearIo = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setNear(true); nearIo.disconnect(); }
    }, { rootMargin: "600px 0px" });
    io.observe(v);
    nearIo.observe(v);
    return () => { io.disconnect(); nearIo.disconnect(); };
  }, [themeKnown]);
  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (isPlaying) { v.pause(); userPaused.current = true; setIsPlaying(false); }
    else { userPaused.current = false; v.play(); setIsPlaying(true); }
  };
  return (
    <div className="dlg-demo">
      {themeKnown ? <video ref={ref} className="dlg-demo__video" style={{ aspectRatio: ratio ?? recordingAspect(vsrc) ?? "1 / 1" }} src={reduce || !(near || eager) ? undefined : themed(vsrc, dark)} poster={themed(vposter, dark)} muted loop playsInline preload="metadata" aria-label={label} data-copy-status={copyStatus} /> : <div className="dlg-demo__video" style={{ aspectRatio: ratio ?? recordingAspect(src) ?? "1 / 1" }} aria-hidden />}
      {reduce ? null : <PlayPauseButton isPlaying={isPlaying} onToggle={toggle} />}
    </div>
  );
}

/** Consult r1: a frozen final frame of the live stage, scaled to the well. Real components, no recording, nothing mid-animation.
 *  Rebuild2 D1-a: phones lay the panel out as the phone takes do (the 320px card, no gutter), so product text matches the -m
 *  recordings (TASTE P16 round 3). Rebuild2 D3-a: at 1024px and up, maxScale lets the still match the recordings' scale. */
function LiveStill({ demo, still, label, maxScale = 1 }: { demo: MotionDemo; still: StageStill; label: string; maxScale?: number }) {
  const wrap = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const phone = usePhone();
  const desk = useMedia(DESK);
  const gutter = phone ? 0 : STAGE_GUTTER;
  const panelW = phone ? MOBILE_PANEL_W : STAGE_PANEL_W;
  const w = panelW + 2 * gutter;
  const cap = desk ? maxScale : 1;
  const [box, setBox] = useState<{ scale: number; h: number; x: number } | null>(null);
  useEffect(() => {
    const el = wrap.current, inn = inner.current;
    if (!el || !inn) return;
    const measure = () => { const scale = Math.min(cap, el.clientWidth / w); setBox({ scale, h: inn.offsetHeight * scale, x: (el.clientWidth - w * scale) / 2 }); };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el); ro.observe(inn);
    return () => ro.disconnect();
  }, [w, cap]);
  return (
    <div className="dlg-demo dlg-demo--live" style={{ margin: 0 }}>
      <div ref={wrap} className="dlg-live-still" role="img" aria-label={label} data-measured={box ? "" : undefined} style={box ? { height: box.h } : undefined}>
        <div ref={inner} className="dlg-live-still__inner" style={{ width: w, padding: gutter, boxSizing: "border-box", transform: `translateX(${box?.x ?? 0}px) scale(${box?.scale ?? 1})` }} aria-hidden inert>
          {/* Rebuild2 round 3 (CRITIQUE-3): the key remounts the stage when the phone layout flips, so MoreList pins its rows box at the
              width it shows. Without it, the 320px still clipped the "+N more" line (TASTE P16 round 3). */}
          <div key={phone ? "phone" : "wide"} className="dialogue-product-root dp-chat-panel-typography dlg-motion-frame__panel dlg-live-still__panel" style={{ width: panelW }}>
            <DialogueMotionStage demo={demo} still={still} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** P16: a held still on the same stage as the videos (the picker), themed like them, with no play control.
 *  Consult r1: pass `live` to hold a frozen frame of the live stage instead of a recorded JPG (takes are real live UI). */
export function DialogueDemoStill({ src, label, live, maxScale }: { src: string; label: string; live?: { demo: MotionDemo; still: StageStill }; maxScale?: number }) {
  const [dark, setDark] = useState<boolean | null>(null);
  useEffect(() => {
    setDark(isDarkNow());
    const mo = new MutationObserver(() => setDark(isDarkNow()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);
  const phone = usePhone();
  const ssrc = sized(src, phone);
  const ratio = recordingAspect(ssrc) ?? "1 / 1";
  if (live) return <LiveStill demo={live.demo} still={live.still} label={label} maxScale={maxScale} />;
  return (
    <div className="dlg-demo">
      {dark === null ? <div className="dlg-demo__video" style={{ aspectRatio: ratio }} aria-hidden /> : (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="dlg-demo__video" style={{ aspectRatio: ratio }} src={themed(ssrc, dark)} alt={label} decoding="async" />
      )}
    </div>
  );
}
