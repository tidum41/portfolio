"use client";

import "./AboutDirectionH.css";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import CopyEmail from "@/components/CopyEmail";
import AboutHalftonePatches from "@/components/AboutHalftonePatches";
import AboutPlayerR7, { type R7PlayerVariant } from "@/components/AboutPlayerR7";
import AboutPlayerR8, { type R8PlayerVariant } from "@/components/AboutPlayerR8";
import AboutPlayerR10 from "@/components/AboutPlayerR10";
import { createTocTrail } from "@/components/tocTrail";
import {
  FRAME_RECTS,
  FRAME_VIEWBOX,
  type RabbitFrame,
} from "@/components/rabbitSpriteData";
import { ABOUT_BIO, EXPERIENCE, ORGS, SOCIALS } from "@/lib/about";
import { ABOUT_D_TRACKS, ARCHIVE_IG_URL, type AboutDTrack } from "@/lib/aboutDirectionD";

/** Plain editorial interest lines (exact existing facts, unnumbered, no emojis). */
const EDITORIAL_INTERESTS = [
  "Shooting concerts for artists and venues",
  "Building keyboards on YouTube (1M+ views)",
  "Winning a national table tennis title",
  "3D printing functional art",
  "Running",
] as const;

type ContactPhoto = {
  readonly id: string;
  readonly src: string;
  readonly alt: string;
  readonly objectPosition: string;
  readonly caption?: string;
};

/** Round 10 3x3 same-size editorial photo grid (9 captioned photos, ZERO hover zoom). */
const R10_CONTACT_PHOTOS: readonly ContactPhoto[] = [
  {
    id: "cursor",
    src: "/images/about/r10/cursor.webp",
    alt: "Cursor @ UCLA team",
    caption: "Cursor @ UCLA",
    objectPosition: "50% 56%",
  },
  {
    id: "gskt-00",
    src: "/images/about/r10/gskt-00.webp",
    alt: "GSKT-00 custom mechanical keyboard",
    caption: "GSKT-00",
    objectPosition: "50% 45%",
  },
  {
    id: "the-marias",
    src: "/images/about/r10/the-marias.webp",
    alt: "The Marías performing live",
    caption: "The Marías (Fujifilm, f/2.8, ISO 1600, Tamron 10-70, 1/160)",
    objectPosition: "50% 46%",
  },
  {
    id: "cec",
    src: "/images/about/r10/cec.webp",
    alt: "Campus Events Commission team",
    caption: "CEC",
    objectPosition: "50% 42%",
  },
  {
    id: "london",
    src: "/images/about/r10/london.webp",
    alt: "Mudit in London at night near Big Ben",
    caption: "London",
    objectPosition: "50% 52%",
  },
  {
    id: "table-tennis",
    src: "/images/about/r10/table-tennis.webp",
    alt: "Mudit playing table tennis",
    caption: "Table Tennis",
    objectPosition: "50% 22%",
  },
  {
    id: "product-space",
    src: "/images/about/r10/product-space.webp",
    alt: "UCLA Product Space team",
    caption: "Product Space",
    objectPosition: "50% 48%",
  },
  {
    id: "san-francisco-christmas",
    src: "/images/about/r10/san-francisco-christmas.webp",
    alt: "San Francisco Union Square during Christmas",
    caption: "San Francisco Christmas",
    objectPosition: "50% 58%",
  },
  {
    id: "getty-villa",
    src: "/images/about/bento-top-right.webp",
    alt: "Getty Villa courtyard",
    caption: "Getty Villa",
    objectPosition: "50% 50%",
  },
];

/** Six existing same-size photos locked to the editorial text column (hover only). */
const CONTACT_PHOTOS: readonly ContactPhoto[] = [
  {
    id: "window",
    src: "/images/about/bento-bottom-right.avif",
    alt: "Mudit sitting by a window",
    objectPosition: "24% 34%",
  },
  {
    id: "sold-out",
    src: "/images/about/d/sold-out.jpg",
    alt: "Mudit photographing a sold-out concert from stage",
    objectPosition: "50% 44%",
  },
  {
    id: "table-tennis",
    src: "/images/about/d/table-tennis.jpg",
    alt: "Mudit playing table tennis",
    objectPosition: "50% 34%",
  },
  {
    id: "london",
    src: "/images/about/bento-large.jpg",
    alt: "Mudit in London at night near Big Ben",
    objectPosition: "50% 42%",
  },
  {
    id: "cec",
    src: "/images/about/d/cec.jpg",
    alt: "Campus Events Commission team",
    objectPosition: "46% 36%",
  },
  {
    id: "getty",
    src: "/images/about/bento-top-right.webp",
    alt: "Getty Villa courtyard",
    objectPosition: "50% 50%",
  },
];

type PlayerConcept = "a" | "b" | R7PlayerVariant | R8PlayerVariant | "k";

const RABBIT_TARGET = "rabbit holes";
const RABBIT_HOP_SEQUENCE: readonly RabbitFrame[] = [2, 3, 0, 1];
const RABBIT_CANVAS_W = Math.max(...FRAME_VIEWBOX.map(([w]) => w));
const RABBIT_CANVAS_H = Math.max(...FRAME_VIEWBOX.map(([, h]) => h));

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "0:00";
  const s = Math.floor(sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? "0" : ""}${r}`;
}

/** Brushed physical CD platter (Concept A): concentric machined hairlines,
 *  crisp TP-7 radial cue line, and ONE restrained halftone micro-ring on the inner clamping hub. */
function BrushedCdPlatter({ className }: { className?: string }) {
  const hubDots = useMemo(() => {
    const out: { cx: string; cy: string }[] = [];
    const count = 24;
    const radius = 29;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      out.push({
        cx: (100 + Math.cos(a) * radius).toFixed(2),
        cy: (100 + Math.sin(a) * radius).toFixed(2),
      });
    }
    return out;
  }, []);

  return (
    <svg
      className={className}
      viewBox="0 0 200 200"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="aboutH-cd-sheen" x1="10%" y1="8%" x2="90%" y2="92%">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.16" />
          <stop offset="26%" stopColor="currentColor" stopOpacity="0.03" />
          <stop offset="50%" stopColor="currentColor" stopOpacity="0.21" />
          <stop offset="74%" stopColor="currentColor" stopOpacity="0.04" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.15" />
        </linearGradient>
        <radialGradient id="aboutH-cd-body" cx="46%" cy="44%" r="54%">
          <stop offset="0%" stopColor="var(--color-surface-2)" />
          <stop offset="55%" stopColor="var(--color-surface-1)" />
          <stop offset="100%" stopColor="color-mix(in srgb, var(--color-text-1, var(--color-text-primary)) 8%, var(--color-surface-1))" />
        </radialGradient>
      </defs>

      {/* Outer disc body */}
      <circle
        cx="100"
        cy="100"
        r="96"
        fill="url(#aboutH-cd-body)"
        stroke="currentColor"
        strokeOpacity="0.26"
        strokeWidth="1"
      />
      {/* Anodized specular sweep */}
      <circle cx="100" cy="100" r="95.5" fill="url(#aboutH-cd-sheen)" />

      {/* Subtle concentric track grooves */}
      <circle cx="100" cy="100" r="84" stroke="currentColor" strokeOpacity="0.1" strokeWidth="0.75" />
      <circle cx="100" cy="100" r="71" stroke="currentColor" strokeOpacity="0.08" strokeWidth="0.75" />
      <circle cx="100" cy="100" r="57" stroke="currentColor" strokeOpacity="0.1" strokeWidth="0.75" />
      <circle cx="100" cy="100" r="42" stroke="currentColor" strokeOpacity="0.16" strokeWidth="0.75" />

      {/* TP-7 inspired crisp radial rotation cue hairlines */}
      <line x1="100" y1="42" x2="100" y2="88" stroke="currentColor" strokeOpacity="0.34" strokeWidth="1.1" />
      <line x1="100" y1="158" x2="100" y2="178" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1" />

      {/* Single subtle halftone dot ring around the inner clamping hub */}
      {hubDots.map((d, i) => (
        <circle
          key={i}
          cx={d.cx}
          cy={d.cy}
          r="0.95"
          fill="currentColor"
          fillOpacity="0.34"
        />
      ))}

      {/* Inner polycarbonate hub + spindle hole */}
      <circle
        cx="100"
        cy="100"
        r="22"
        fill="var(--color-bg)"
        fillOpacity="0.88"
        stroke="currentColor"
        strokeOpacity="0.2"
        strokeWidth="1"
      />
      <circle
        cx="100"
        cy="100"
        r="11.5"
        fill="var(--color-bg)"
        stroke="currentColor"
        strokeOpacity="0.32"
        strokeWidth="1"
      />
    </svg>
  );
}

/** Teenage Engineering TP-7 inspired motorized transport wheel (Concept B). */
function Tp7MotorWheel({
  className,
  angleDeg,
}: {
  className?: string;
  angleDeg: number;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      style={{ transform: `rotate(${angleDeg}deg)` }}
    >
      <circle
        cx="60"
        cy="60"
        r="57"
        fill="var(--color-surface-2)"
        stroke="currentColor"
        strokeOpacity="0.2"
        strokeWidth="1"
      />
      <circle
        cx="60"
        cy="60"
        r="49"
        stroke="currentColor"
        strokeOpacity="0.08"
        strokeWidth="0.75"
      />
      {/* Crisp engraved TP-7 cross-axis hairlines */}
      <line x1="60" y1="7" x2="60" y2="36" stroke="currentColor" strokeOpacity="0.58" strokeWidth="1.25" />
      <line x1="60" y1="84" x2="60" y2="112" stroke="currentColor" strokeOpacity="0.16" strokeWidth="0.85" />
      {/* Tactile finger dimple */}
      <circle
        cx="60"
        cy="24"
        r="4.5"
        fill="var(--color-surface-1)"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="0.85"
      />
      {/* Center cap */}
      <circle
        cx="60"
        cy="60"
        r="15"
        fill="var(--color-surface-1)"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="1"
      />
      <circle cx="60" cy="60" r="3" fill="currentColor" fillOpacity="0.45" />
    </svg>
  );
}

function PlayGlyph({ playing }: { playing: boolean }) {
  return playing ? (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="3" y="2.2" width="2.6" height="9.6" rx="0.6" fill="currentColor" />
      <rect x="8.4" y="2.2" width="2.6" height="9.6" rx="0.6" fill="currentColor" />
    </svg>
  ) : (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M3.5 2.2L11.8 7L3.5 11.8V2.2Z" fill="currentColor" />
    </svg>
  );
}

function PrevGlyph() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="2.4" y="3.2" width="1.35" height="7.6" rx="0.4" fill="currentColor" />
      <path d="M11.2 3.3L5.1 7L11.2 10.7V3.3Z" fill="currentColor" />
    </svg>
  );
}

function NextGlyph() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M2.8 3.3L8.9 7L2.8 10.7V3.3Z" fill="currentColor" />
      <rect x="10.25" y="3.2" width="1.35" height="7.6" rx="0.4" fill="currentColor" />
    </svg>
  );
}

/** Easter Egg #1: Pixel-art rabbit from rabbitSpriteData.ts hopping across the invisible intro baseline. */
function RabbitBaselineHop({
  runId,
  onDone,
}: {
  runId: number;
  onDone: () => void;
}) {
  const [frameIdx, setFrameIdx] = useState(0);

  useEffect(() => {
    if (runId === 0) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setFrameIdx(0);
      const t = window.setTimeout(onDone, 1200);
      return () => window.clearTimeout(t);
    }

    setFrameIdx(0);
    const interval = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % RABBIT_HOP_SEQUENCE.length);
    }, 115);
    const doneTimer = window.setTimeout(onDone, 1950);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(doneTimer);
    };
  }, [runId, onDone]);

  if (runId === 0) return null;

  const pose = RABBIT_HOP_SEQUENCE[frameIdx] ?? 2;
  const rects = FRAME_RECTS[pose] ?? FRAME_RECTS[0];
  const [vw, vh] = FRAME_VIEWBOX[pose] ?? [RABBIT_CANVAS_W, RABBIT_CANVAS_H];
  const ox = Math.round((RABBIT_CANVAS_W - vw) / 2);
  const oy = RABBIT_CANVAS_H - vh;

  return (
    <div key={runId} className="about-h-rabbit-lane" aria-hidden="true">
      <div className="about-h-rabbit-runner">
        <svg
          className="about-h-rabbit-svg"
          viewBox={`0 0 ${RABBIT_CANVAS_W} ${RABBIT_CANVAS_H}`}
          fill="currentColor"
        >
          <g transform={`translate(${ox} ${oy})`}>
            {rects.map(([x, y, w, h], idx) => (
              <rect key={idx} x={x} y={y} width={w} height={h} />
            ))}
          </g>
        </svg>
      </div>
    </div>
  );
}

/** Razor-thin architectural hairline progress scrubber (no dot spam). */
function HairlineScrubber({
  visibleProgress,
  elapsedSec,
  durationSec,
  showTime,
  onSeek,
  onScrubStart,
  onScrubMove,
  onScrubEnd,
}: {
  visibleProgress: number;
  elapsedSec: number;
  durationSec: number;
  showTime: boolean;
  onSeek: (ratio: number) => void;
  onScrubStart: (ratio: number) => void;
  onScrubMove: (ratio: number) => void;
  onScrubEnd: (ratio: number) => void;
}) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const ratioFromClientX = useCallback((clientX: number) => {
    const el = railRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  }, []);

  const onPointerDown = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      draggingRef.current = true;
      onScrubStart(ratioFromClientX(e.clientX));
    },
    [onScrubStart, ratioFromClientX],
  );

  const onPointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current) return;
      onScrubMove(ratioFromClientX(e.clientX));
    },
    [onScrubMove, ratioFromClientX],
  );

  const onPointerUp = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      onScrubEnd(ratioFromClientX(e.clientX));
    },
    [onScrubEnd, ratioFromClientX],
  );

  const pct = Math.min(100, Math.max(0, visibleProgress * 100));

  return (
    <div className="about-h-scrub-wrap">
      <div
        ref={railRef}
        className="about-h-scrub-hit"
        role="slider"
        tabIndex={0}
        aria-label="Track progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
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
        <div className="about-h-scrub-track">
          <div
            className="about-h-scrub-fill"
            style={{ width: `${pct.toFixed(2)}%` }}
          />
          <span
            className="about-h-scrub-head"
            style={{ left: `${pct.toFixed(2)}%` }}
            aria-hidden="true"
          />
        </div>
      </div>

      <div className="about-h-scrub-times" data-visible={showTime ? "true" : "false"}>
        <span>{formatTime(elapsedSec)}</span>
        <span>{durationSec > 0 ? formatTime(durationSec) : "0:30"}</span>
      </div>
    </div>
  );
}

export default function AboutDirectionH({ visible = true }: { visible?: boolean }) {
  // Player concepts: default "a" (r6 Crate Deck), ?player=b (r6 TP-7 Deck),
  // ?player=c|d|e (r7 colored halftone + TouchDesigner proposals),
  // ?player=f|g|h (r8 Apple x video game UI + real concert photo viewfinder),
  // ?player=k (r10 push-ready cleaned-up About: 3x3 grid, localized TD patches, clean G player)
  const [playerConcept, setPlayerConcept] = useState<PlayerConcept>("a");
  const [r10ActiveColor, setR10ActiveColor] = useState<{
    extractedHex: string;
    fallbackHex: string;
    boost: boolean;
  }>({ extractedHex: "#6D56B8", fallbackHex: "#6D56B8", boost: false });

  useEffect(() => {
    const readPlayer = () => {
      const p = new URLSearchParams(window.location.search).get("player")?.toLowerCase();
      if (
        p === "b" ||
        p === "c" ||
        p === "d" ||
        p === "e" ||
        p === "f" ||
        p === "g" ||
        p === "h" ||
        p === "k"
      ) {
        setPlayerConcept(p);
      } else {
        setPlayerConcept("a");
      }
    };
    readPlayer();
    window.addEventListener("popstate", readPlayer);
    return () => window.removeEventListener("popstate", readPlayer);
  }, [visible]);

  // Easter Egg #1: Rabbit sprite hop on "rabbit holes"
  const [rabbitRunId, setRabbitRunId] = useState(0);
  const triggerRabbit = useCallback(() => setRabbitRunId((n) => n + 1), []);
  const clearRabbit = useCallback(() => setRabbitRunId(0), []);

  // Easter Egg #2: Quiet live-photographed spotlight filter
  const [photoFilterOn, setPhotoFilterOn] = useState(false);

  // Audio state (silent on load)
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [scrubRatio, setScrubRatio] = useState<number | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceBoundRef = useRef(false);
  const scrubbingRef = useRef(false);

  // Concept A vernier reticle spring (tocTrail critically damped OMEGA=18)
  const tickRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const reticleRef = useRef<HTMLSpanElement | null>(null);
  const reticleTrailRef = useRef<ReturnType<typeof createTocTrail> | null>(null);

  // Concept B track-list spring marker
  const listRowRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const listBarRef = useRef<HTMLSpanElement | null>(null);
  const listTrailRef = useRef<ReturnType<typeof createTocTrail> | null>(null);

  const activeTrack: AboutDTrack = ABOUT_D_TRACKS[selectedIdx] ?? ABOUT_D_TRACKS[0];
  const photographedCount = useMemo(
    () => ABOUT_D_TRACKS.filter((t) => t.photographed).length,
    [],
  );

  // Split ABOUT_BIO around exact existing phrase "rabbit holes"
  const bioParts = useMemo(() => {
    const idx = ABOUT_BIO.indexOf(RABBIT_TARGET);
    if (idx === -1) return { before: ABOUT_BIO, match: "", after: "" };
    return {
      before: ABOUT_BIO.slice(0, idx),
      match: RABBIT_TARGET,
      after: ABOUT_BIO.slice(idx + RABBIT_TARGET.length),
    };
  }, []);

  // Mount Concept A vernier spring reticle
  useEffect(() => {
    if (playerConcept !== "a") return;
    const reticle = reticleRef.current;
    if (!reticle) return;
    const trail = createTocTrail(reticle);
    reticleTrailRef.current = trail;

    const place = (animate: boolean) => {
      const tick = tickRefs.current[selectedIdx];
      if (!tick) return;
      const x = Math.round(tick.offsetLeft + tick.offsetWidth / 2 - 7);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      trail.moveTo(x, 0, animate && !reduced);
    };
    place(false);
    const onResize = () => place(false);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      trail.destroy();
      reticleTrailRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerConcept]);

  useEffect(() => {
    if (playerConcept !== "a") return;
    const trail = reticleTrailRef.current;
    const tick = tickRefs.current[selectedIdx];
    if (!trail || !tick) return;
    const x = Math.round(tick.offsetLeft + tick.offsetWidth / 2 - 7);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    trail.moveTo(x, 0, !reduced);
  }, [playerConcept, selectedIdx]);

  // Mount Concept B vertical spring indicator
  useEffect(() => {
    if (playerConcept !== "b") return;
    const bar = listBarRef.current;
    if (!bar) return;
    const trail = createTocTrail(bar);
    listTrailRef.current = trail;

    const place = (animate: boolean) => {
      const row = listRowRefs.current[selectedIdx];
      if (!row) return;
      const y = Math.round(row.offsetTop + row.offsetHeight / 2 - 7);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      trail.moveTo(0, y, animate && !reduced);
    };
    place(false);
    const onResize = () => place(false);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      trail.destroy();
      listTrailRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerConcept]);

  useEffect(() => {
    if (playerConcept !== "b") return;
    const trail = listTrailRef.current;
    const row = listRowRefs.current[selectedIdx];
    if (!trail || !row) return;
    const y = Math.round(row.offsetTop + row.offsetHeight / 2 - 7);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    trail.moveTo(0, y, !reduced);
  }, [playerConcept, selectedIdx]);

  // Pause audio on hide/unmount
  useEffect(() => {
    if (!visible && audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }, [visible]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
      }
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
        analyserRef.current = null;
        sourceBoundRef.current = false;
      }
    };
  }, []);

  const ensureAnalyser = useCallback((audio: HTMLAudioElement) => {
    if (typeof window === "undefined") return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        void ctx.resume().catch(() => {});
      }
      if (!sourceBoundRef.current) {
        const source = ctx.createMediaElementSource(audio);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.82;
        source.connect(analyser);
        analyser.connect(ctx.destination);
        analyserRef.current = analyser;
        sourceBoundRef.current = true;
      }
    } catch {
      // Audio playback still works cleanly if Web Audio fails
    }
  }, []);

  const ensureAudio = useCallback(() => {
    if (!audioRef.current) {
      const a = new Audio();
      a.crossOrigin = "anonymous";
      a.preload = "none";
      a.addEventListener("loadedmetadata", () => {
        if (Number.isFinite(a.duration)) setDurationSec(a.duration);
      });
      a.addEventListener("timeupdate", () => {
        if (scrubbingRef.current) return;
        setElapsedSec(a.currentTime || 0);
        if (Number.isFinite(a.duration) && a.duration > 0) {
          setDurationSec(a.duration);
          setProgress(a.currentTime / a.duration);
        }
      });
      a.addEventListener("ended", () => {
        setIsPlaying(false);
        setProgress(0);
        setElapsedSec(0);
      });
      audioRef.current = a;
    }
    return audioRef.current;
  }, []);

  const selectTrack = useCallback(
    (idx: number, opts?: { autoplay?: boolean }) => {
      const count = ABOUT_D_TRACKS.length;
      const wrapped = ((idx % count) + count) % count;
      const track = ABOUT_D_TRACKS[wrapped];
      if (!track) return;

      const a = ensureAudio();
      const same = wrapped === selectedIdx && a.src.endsWith(encodeURI(track.audioUrl));

      if (same && opts?.autoplay) {
        if (!a.paused) {
          a.pause();
          setIsPlaying(false);
        } else {
          ensureAnalyser(a);
          void a.play().then(
            () => setIsPlaying(true),
            () => setIsPlaying(false),
          );
        }
        return;
      }

      setSelectedIdx(wrapped);
      setProgress(0);
      setElapsedSec(0);
      setDurationSec(0);

      if (opts?.autoplay) {
        a.src = track.audioUrl;
        a.currentTime = 0;
        ensureAnalyser(a);
        void a.play().then(
          () => setIsPlaying(true),
          () => setIsPlaying(false),
        );
      } else {
        a.pause();
        a.src = track.audioUrl;
        setIsPlaying(false);
      }
    },
    [ensureAnalyser, ensureAudio, selectedIdx],
  );

  const togglePlay = useCallback(() => {
    const track = ABOUT_D_TRACKS[selectedIdx];
    if (!track) return;
    const a = ensureAudio();
    if (!a.src || !a.src.endsWith(encodeURI(track.audioUrl))) {
      a.src = track.audioUrl;
    }
    if (!a.paused) {
      a.pause();
      setIsPlaying(false);
    } else {
      ensureAnalyser(a);
      void a.play().then(
        () => setIsPlaying(true),
        () => setIsPlaying(false),
      );
    }
  }, [ensureAnalyser, ensureAudio, selectedIdx]);

  const stepTrack = useCallback(
    (delta: 1 | -1) => {
      selectTrack(selectedIdx + delta, { autoplay: isPlaying });
    },
    [isPlaying, selectTrack, selectedIdx],
  );

  const commitSeek = useCallback(
    (ratio: number) => {
      const a = ensureAudio();
      const track = ABOUT_D_TRACKS[selectedIdx];
      if (track && (!a.src || !a.src.endsWith(encodeURI(track.audioUrl)))) {
        a.src = track.audioUrl;
      }
      const dur = Number.isFinite(a.duration) && a.duration > 0 ? a.duration : 30;
      if (Number.isFinite(a.duration) && a.duration > 0) {
        a.currentTime = ratio * a.duration;
      }
      setElapsedSec(ratio * dur);
      setProgress(ratio);
    },
    [ensureAudio, selectedIdx],
  );

  const onScrubStart = useCallback(
    (r: number) => {
      scrubbingRef.current = true;
      setScrubRatio(r);
      setProgress(r);
      setElapsedSec(r * (durationSec || 30));
    },
    [durationSec],
  );

  const onScrubMove = useCallback(
    (r: number) => {
      setScrubRatio(r);
      setProgress(r);
      setElapsedSec(r * (durationSec || 30));
    },
    [durationSec],
  );

  const onScrubEnd = useCallback(
    (r: number) => {
      scrubbingRef.current = false;
      setScrubRatio(null);
      commitSeek(r);
    },
    [commitSeek],
  );

  const onPlayerKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        stepTrack(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepTrack(-1);
      } else if (e.key === " ") {
        e.preventDefault();
        togglePlay();
      }
    },
    [stepTrack, togglePlay],
  );

  const visibleProgress = scrubRatio ?? progress;
  const showTime = isPlaying || scrubRatio !== null || visibleProgress > 0;

  // Concept A physical sleeve stack (-2, -1, 0, +1, +2)
  const crateItems = useMemo(() => {
    const count = ABOUT_D_TRACKS.length;
    return [-2, -1, 0, 1, 2].map((offset) => {
      const idx = ((selectedIdx + offset) % count + count) % count;
      return { offset, idx, track: ABOUT_D_TRACKS[idx] };
    });
  }, [selectedIdx]);

  // Concept B TP-7 wheel angle derived cleanly from progress (plus slow spin class when playing)
  const tp7WheelAngle = Math.round(visibleProgress * 360 * 3);

  const isR10 = playerConcept === "k";
  const handleR10ColorChange = useCallback(
    (next: { extractedHex: string; fallbackHex: string; boost: boolean }) => {
      setR10ActiveColor((prev) =>
        prev.extractedHex === next.extractedHex &&
        prev.fallbackHex === next.fallbackHex &&
        prev.boost === next.boost
          ? prev
          : next,
      );
    },
    [],
  );

  return (
    <div className="about-h-root" data-about-variant="h" data-player-concept={playerConcept}>
      {/* Localized, nuanced TouchDesigner halftone patches (mounted ONLY on &player=k) */}
      {isR10 ? (
        <AboutHalftonePatches
          visible={visible}
          extractedHex={r10ActiveColor.extractedHex}
          fallbackHex={r10ActiveColor.fallbackHex}
          isPlaying={isPlaying}
          listeningBoost={r10ActiveColor.boost}
          analyserRef={analyserRef}
        />
      ) : null}

      <div className="about-h-sheet">
        {/* ── 1. Intro (Who & What I Care About — zero dividers, zero numbered lists) ── */}
        <section
          aria-label="Introduction"
          className="about-h-row about-h-intro"
          data-rabbit-active={rabbitRunId > 0 ? "true" : "false"}
        >
          <div className="about-h-rail" aria-hidden="true" />

          <div className="about-h-main about-h-intro-stack">
            <header className="about-h-header">
              <h1 className="about-h-title">Hello, I&apos;m Mudit</h1>
              <p className="about-h-subline">Cognitive Science &amp; Computing · UCLA</p>
            </header>

            <p className="about-h-body">
              {bioParts.before}
              {bioParts.match ? (
                <button
                  type="button"
                  className="about-h-rabbit-trigger"
                  onClick={triggerRabbit}
                >
                  {bioParts.match}
                </button>
              ) : null}
              {bioParts.after}
            </p>

            <div className="about-h-interests-block">
              <p className="about-h-kicker">Outside of design</p>
              <ul className="about-h-interests">
                {EDITORIAL_INTERESTS.map((item) => (
                  <li key={item} className="about-h-interest-item">
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <nav aria-label="Social links" className="about-h-socials">
              {SOCIALS.map((item) =>
                "copyEmail" in item ? (
                  <CopyEmail
                    key={item.label}
                    unstyled
                    className="about-h-social-link"
                    style={{
                      color: "var(--color-text-3, var(--color-text-muted))",
                      fontSize: "var(--type-sm, 14px)",
                      lineHeight: "var(--type-sm-lh, 20px)",
                      fontFamily: "inherit",
                    }}
                  >
                    {item.label}
                  </CopyEmail>
                ) : (
                  <a
                    key={item.label}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="about-h-social-link"
                  >
                    {item.label}
                  </a>
                ),
              )}
            </nav>

            {/* Easter Egg #1: subtle pixel rabbit traversing the invisible bio baseline */}
            <RabbitBaselineHop runId={rabbitRunId} onDone={clearRabbit} />
          </div>
        </section>

        {/* ── 2. Compact Editorial Photo Contact Sheet (no title/copy, hover only) ── */}
        <section aria-label="Photos" className="about-h-row about-h-photos-section">
          <div className="about-h-rail" aria-hidden="true" />
          <div className="about-h-main">
            {isR10 ? (
              <div className="about-h-photo-grid about-h-photo-grid--r10" data-r10-grid="true">
                {R10_CONTACT_PHOTOS.map((photo, idx) => (
                  <figure
                    key={photo.id}
                    className="about-h-photo-tile about-h-photo-tile--r10"
                    data-photo-id={photo.id}
                    tabIndex={0}
                  >
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      loading={idx < 6 ? "eager" : "lazy"}
                      decoding="async"
                      className="about-h-photo-img about-h-photo-img--r10"
                      style={{ objectPosition: photo.objectPosition }}
                    />
                    {photo.caption ? (
                      <figcaption className="about-h-photo-caption">
                        <span className="about-h-photo-caption-text">{photo.caption}</span>
                      </figcaption>
                    ) : null}
                  </figure>
                ))}
              </div>
            ) : (
              <div className="about-h-photo-grid">
                {CONTACT_PHOTOS.map((photo, idx) => (
                  <div key={photo.id} className="about-h-photo-tile">
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      loading={idx < 3 ? "eager" : "lazy"}
                      decoding="async"
                      className="about-h-photo-img"
                      style={{ objectPosition: photo.objectPosition }}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ── 3. Proof: Experience & Organizations (zero row or chapter dividers) ── */}
        <section aria-labelledby="about-h-exp-title" className="about-h-career-group">
          <div className="about-h-row">
            <h2 id="about-h-exp-title" className="about-h-rail about-h-section-heading">
              Experience
            </h2>
            <div className="about-h-main about-h-exp-list">
              {EXPERIENCE.filter((e) => !("hidden" in e && e.hidden)).map((exp) => {
                const href = "href" in exp ? exp.href : undefined;
                return (
                  <div key={exp.company} className="about-h-exp-row">
                    <p className="about-h-exp-company">
                      {href ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="about-h-inline-link"
                        >
                          <span>{exp.company}</span>
                          <span className="about-h-ext-arrow" aria-hidden="true">
                            ↗
                          </span>
                        </a>
                      ) : (
                        exp.company
                      )}
                    </p>
                    <p className="about-h-exp-role">{exp.role}</p>
                    <p className="about-h-exp-dates">{exp.dates}</p>
                    <p className="about-h-exp-desc">{exp.description}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="about-h-row about-h-orgs-subrow">
            <h3 className="about-h-rail about-h-section-heading about-h-section-heading--sub">
              Organizations
            </h3>
            <div className="about-h-main about-h-org-list">
              {ORGS.map((org) => (
                <div key={org.name} className="about-h-org-row">
                  <p className="about-h-org-name">
                    <a
                      href={org.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="about-h-inline-link"
                    >
                      <span>{org.name}</span>
                      <span className="about-h-ext-arrow" aria-hidden="true">
                        ↗
                      </span>
                    </a>
                  </p>
                  <p className="about-h-org-role">{org.role}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── 4. Listening (Personal Signature Music Instrument) ── */}
        <section
          aria-labelledby="about-h-music-title"
          className="about-h-row about-h-music-section"
        >
          <div className="about-h-rail about-h-music-rail">
            <h2 id="about-h-music-title" className="about-h-section-heading">
              Listening
            </h2>
            {playerConcept === "f" ||
            playerConcept === "g" ||
            playerConcept === "h" ||
            playerConcept === "k" ? (
              <p className="about-h-music-copy">
                I&apos;m a{" "}
                <a
                  href={ARCHIVE_IG_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="about-h-music-copy-link"
                >
                  music photographer
                </a>{" "}
                working with my favorite artists and venues. Hover over tracks to see photos I&apos;ve taken!
              </p>
            ) : (
              <>
                <p className="about-h-music-copy">
                  I&apos;m a{" "}
                  <a
                    href={ARCHIVE_IG_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="about-h-music-copy-link"
                  >
                    music photographer
                  </a>
                  , working with my favorite artists and venues.
                </p>
                {/* Easter Egg #2: Quiet spotlight toggle on photographed-live count */}
                <button
                  type="button"
                  className="about-h-music-filter"
                  aria-pressed={photoFilterOn}
                  data-active={photoFilterOn ? "true" : "false"}
                  data-ui-sound={photoFilterOn ? "cancel" : "confirm"}
                  onClick={() => setPhotoFilterOn((v) => !v)}
                >
                  {photographedCount} of {ABOUT_D_TRACKS.length} artists photographed live.
                </button>
              </>
            )}
          </div>

          <div
            className="about-h-main about-h-player"
            tabIndex={0}
            aria-label="Music player"
            onKeyDown={onPlayerKeyDown}
            data-playing={isPlaying ? "true" : "false"}
            data-photo-filter={photoFilterOn ? "true" : "false"}
          >
            {/* ═══ CONCEPT A (DEFAULT, RECOMMENDED): Crate Sleeve & CD Platter Deck ═══ */}
            {playerConcept === "a" ? (
              <div className="about-h-crate-deck">
                {/* Fred Austin / Rauno inspired vertical-tick vernier index (no numbers) */}
                <div className="about-h-vernier" role="tablist" aria-label="Select track">
                  <span
                    ref={reticleRef}
                    className="about-h-vernier-reticle"
                    aria-hidden="true"
                  />
                  {ABOUT_D_TRACKS.map((track, idx) => {
                    const isActive = idx === selectedIdx;
                    const filteredOut = photoFilterOn && !track.photographed;
                    return (
                      <button
                        key={track.id}
                        ref={(el) => {
                          tickRefs.current[idx] = el;
                        }}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`${track.title} by ${track.artist}`}
                        className="about-h-vernier-tick"
                        data-active={isActive ? "true" : "false"}
                        data-filtered-out={filteredOut ? "true" : "false"}
                        onClick={() => selectTrack(idx, { autoplay: isPlaying })}
                      >
                        <span className="about-h-vernier-line" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>

                {/* Physical Sleeve Stage: depth-fanned neighbor covers + gliding brushed CD platter */}
                <div
                  className="about-h-crate-stage"
                  role="listbox"
                  aria-label="Favorite tracks"
                >
                  {crateItems.map(({ offset, idx, track }) => {
                    const isActive = offset === 0;
                    const filteredOut = photoFilterOn && !track.photographed;
                    return (
                      <div
                        key={track.id}
                        className="about-h-sleeve-slot"
                        data-offset={String(offset)}
                        data-active={isActive ? "true" : "false"}
                        data-playing={isActive && isPlaying ? "true" : "false"}
                        data-filtered-out={filteredOut ? "true" : "false"}
                      >
                        {/* Brushed CD disc glides out behind the active sleeve */}
                        {isActive ? (
                          <button
                            type="button"
                            tabIndex={-1}
                            aria-hidden="true"
                            className="about-h-cd-wrap"
                            data-playing={isPlaying ? "true" : "false"}
                            onClick={togglePlay}
                          >
                            <BrushedCdPlatter className="about-h-cd-svg" />
                          </button>
                        ) : null}

                        <button
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          aria-label={`${track.title} by ${track.artist}${track.photographed ? ", photographed live" : ""}${isActive ? (isPlaying ? ", pause" : ", play") : ""}`}
                          className="about-h-sleeve-btn"
                          onClick={() =>
                            selectTrack(idx, { autoplay: true })
                          }
                        >
                          <img
                            src={track.cover}
                            alt=""
                            loading="eager"
                            decoding="sync"
                            className="about-h-sleeve-img"
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Track Info + Hairline Scrubber + Flush Hardware Transport */}
                <div className="about-h-crate-footer">
                  <div className="about-h-crate-meta">
                    <p className="about-h-track-title">{activeTrack.title}</p>
                    <p className="about-h-track-sub">
                      <span>{activeTrack.artist}</span>
                      {activeTrack.photographed ? (
                        <span className="about-h-live-tag">Photographed live</span>
                      ) : null}
                    </p>
                  </div>

                  <HairlineScrubber
                    visibleProgress={visibleProgress}
                    elapsedSec={elapsedSec}
                    durationSec={durationSec}
                    showTime={showTime}
                    onSeek={commitSeek}
                    onScrubStart={onScrubStart}
                    onScrubMove={onScrubMove}
                    onScrubEnd={onScrubEnd}
                  />

                  <div className="about-h-transport-capsule" role="group" aria-label="Playback controls">
                    <button
                      type="button"
                      className="about-h-key-btn"
                      aria-label="Previous track"
                      onClick={() => stepTrack(-1)}
                    >
                      <PrevGlyph />
                    </button>
                    <button
                      type="button"
                      className="about-h-key-btn about-h-key-btn--play"
                      data-playing={isPlaying ? "true" : "false"}
                      aria-label={isPlaying ? `Pause ${activeTrack.title}` : `Play ${activeTrack.title}`}
                      onClick={togglePlay}
                    >
                      <PlayGlyph playing={isPlaying} />
                    </button>
                    <button
                      type="button"
                      className="about-h-key-btn"
                      aria-label="Next track"
                      onClick={() => stepTrack(1)}
                    >
                      <NextGlyph />
                    </button>
                  </div>
                </div>
              </div>
            ) : null}

            {/* ═══ CONCEPT B (?player=b): TP-7 Studio Deck & Borderless Tracklist ═══ */}
            {playerConcept === "b" ? (
              <div className="about-h-tp7-layout">
                <div className="about-h-tp7-chassis">
                  <div className="about-h-tp7-top">
                    <div className="about-h-tp7-readout">
                      <span className="about-h-tp7-time">
                        {formatTime(elapsedSec)}
                      </span>
                      <span className="about-h-tp7-state" data-playing={isPlaying ? "true" : "false"}>
                        {isPlaying ? "PLAY" : "READY"}
                      </span>
                    </div>
                    {/* Single subtle Braun/TP-7 speaker micro-grille (only halftone nod in Concept B) */}
                    <svg
                      className="about-h-tp7-grille"
                      width="22"
                      height="14"
                      viewBox="0 0 22 14"
                      fill="none"
                      aria-hidden="true"
                    >
                      {[0, 1, 2].map((r) =>
                        [0, 1, 2, 3, 4].map((c) => (
                          <circle
                            key={`${r}-${c}`}
                            cx={2 + c * 4.5}
                            cy={2.5 + r * 4.5}
                            r="1"
                            fill="currentColor"
                            fillOpacity="0.28"
                          />
                        )),
                      )}
                    </svg>
                  </div>

                  <button
                    type="button"
                    className="about-h-tp7-stage"
                    aria-label={isPlaying ? `Pause ${activeTrack.title}` : `Play ${activeTrack.title}`}
                    onClick={togglePlay}
                  >
                    <span className="about-h-tp7-cover">
                      <img
                        src={activeTrack.cover}
                        alt=""
                        loading="eager"
                        decoding="sync"
                        className="about-h-sleeve-img"
                      />
                    </span>
                    <span
                      className="about-h-tp7-wheel-wrap"
                      data-playing={isPlaying ? "true" : "false"}
                      aria-hidden="true"
                    >
                      <Tp7MotorWheel className="about-h-tp7-wheel" angleDeg={tp7WheelAngle} />
                    </span>
                  </button>

                  <div className="about-h-tp7-meta">
                    <p className="about-h-track-title">{activeTrack.title}</p>
                    <p className="about-h-track-sub">
                      <span>{activeTrack.artist}</span>
                      {activeTrack.photographed ? (
                        <span className="about-h-live-tag">Photographed live</span>
                      ) : null}
                    </p>
                  </div>

                  <HairlineScrubber
                    visibleProgress={visibleProgress}
                    elapsedSec={elapsedSec}
                    durationSec={durationSec}
                    showTime={false}
                    onSeek={commitSeek}
                    onScrubStart={onScrubStart}
                    onScrubMove={onScrubMove}
                    onScrubEnd={onScrubEnd}
                  />

                  <div className="about-h-tp7-keys" role="group" aria-label="Playback controls">
                    <button
                      type="button"
                      className="about-h-tp7-key"
                      aria-label="Previous track"
                      onClick={() => stepTrack(-1)}
                    >
                      <PrevGlyph />
                    </button>
                    <button
                      type="button"
                      className="about-h-tp7-key about-h-tp7-key--play"
                      data-playing={isPlaying ? "true" : "false"}
                      aria-label={isPlaying ? `Pause ${activeTrack.title}` : `Play ${activeTrack.title}`}
                      onClick={togglePlay}
                    >
                      <PlayGlyph playing={isPlaying} />
                    </button>
                    <button
                      type="button"
                      className="about-h-tp7-key"
                      aria-label="Next track"
                      onClick={() => stepTrack(1)}
                    >
                      <NextGlyph />
                    </button>
                  </div>
                </div>

                {/* Borderless, unnumbered vertical track index (musicforprogramming + Benji Taylor clarity) */}
                <div className="about-h-tp7-list" role="listbox" aria-label="Favorite tracks">
                  <span
                    ref={listBarRef}
                    className="about-h-tp7-list-bar"
                    aria-hidden="true"
                  />
                  {ABOUT_D_TRACKS.map((track, idx) => {
                    const isActive = idx === selectedIdx;
                    const filteredOut = photoFilterOn && !track.photographed;
                    return (
                      <button
                        key={track.id}
                        ref={(el) => {
                          listRowRefs.current[idx] = el;
                        }}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        className="about-h-tp7-row"
                        data-active={isActive ? "true" : "false"}
                        data-filtered-out={filteredOut ? "true" : "false"}
                        style={{ "--row-idx": idx } as CSSProperties}
                        onClick={() => selectTrack(idx, { autoplay: true })}
                      >
                        <span className="about-h-tp7-row-title">{track.title}</span>
                        <span className="about-h-tp7-row-artist">{track.artist}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
            {/* ═══ CONCEPTS C, D, E (?player=c|d|e): Round 7 Colored Halftone + TouchDesigner Proposals ═══ */}
            {playerConcept === "c" || playerConcept === "d" || playerConcept === "e" ? (
              <AboutPlayerR7
                variant={playerConcept}
                visible={visible}
                tracks={ABOUT_D_TRACKS}
                selectedIdx={selectedIdx}
                isPlaying={isPlaying}
                visibleProgress={visibleProgress}
                elapsedSec={elapsedSec}
                durationSec={durationSec}
                showTime={showTime}
                photoFilterOn={photoFilterOn}
                analyserRef={analyserRef}
                onSelectTrack={selectTrack}
                onTogglePlay={togglePlay}
                onStepTrack={stepTrack}
                onSeek={commitSeek}
                onScrubStart={onScrubStart}
                onScrubMove={onScrubMove}
                onScrubEnd={onScrubEnd}
              />
            ) : null}
            {/* ═══ CONCEPTS F, G, H (?player=f|g|h): Round 8 Apple x Video Game UI + Live Concert Viewfinder ═══ */}
            {playerConcept === "f" || playerConcept === "g" || playerConcept === "h" ? (
              <AboutPlayerR8
                variant={playerConcept}
                visible={visible}
                tracks={ABOUT_D_TRACKS}
                selectedIdx={selectedIdx}
                isPlaying={isPlaying}
                visibleProgress={visibleProgress}
                elapsedSec={elapsedSec}
                durationSec={durationSec}
                showTime={showTime}
                analyserRef={analyserRef}
                onSelectTrack={selectTrack}
                onTogglePlay={togglePlay}
                onStepTrack={stepTrack}
                onSeek={commitSeek}
                onScrubStart={onScrubStart}
                onScrubMove={onScrubMove}
                onScrubEnd={onScrubEnd}
              />
            ) : null}
            {/* ═══ CONCEPT K (?player=k): Round 10 Cleaned-Up Push-Ready Inspect Index Player ═══ */}
            {playerConcept === "k" ? (
              <AboutPlayerR10
                visible={visible}
                tracks={ABOUT_D_TRACKS}
                selectedIdx={selectedIdx}
                isPlaying={isPlaying}
                visibleProgress={visibleProgress}
                elapsedSec={elapsedSec}
                durationSec={durationSec}
                showTime={showTime}
                analyserRef={analyserRef}
                onSelectTrack={selectTrack}
                onTogglePlay={togglePlay}
                onStepTrack={stepTrack}
                onSeek={commitSeek}
                onScrubStart={onScrubStart}
                onScrubMove={onScrubMove}
                onScrubEnd={onScrubEnd}
                onActiveColorChange={handleR10ColorChange}
              />
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
