"use client";

import "./AboutDirectionH.css";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ComponentType,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import CopyEmail from "@/components/CopyEmail";
import AboutHalftonePatch from "@/components/AboutHalftonePatches";
import CaseStudyLightbox from "@/components/CaseStudyLightbox";
import NortheastArrow from "@/components/icons/NortheastArrow";
import AboutPlayerR10 from "@/components/AboutPlayerR10";
import {
  FRAME_RECTS,
  FRAME_VIEWBOX,
  type RabbitFrame,
} from "@/components/rabbitSpriteData";
import { ABOUT_BIO, EXPERIENCE, ORGS, SOCIALS } from "@/lib/about";
import { ABOUT_D_TRACKS, ARCHIVE_IG_URL } from "@/lib/aboutDirectionD";
import { useR11AudioBands } from "@/lib/aboutR11Audio";
import { adaptAlbumRgb } from "@/lib/aboutR11Color";
import { R11_TUNING_DEFAULTS, type R11Tuning } from "@/lib/aboutR11Tuning";

type R11DialProps = ComponentProps<typeof import("@/components/AboutR11Dial").default>;

/**
 * DialKit 3 tuning panel, for local dev, Vercel previews and `?dial=1` only. The
 * check runs before the dynamic import, so public visitors never request its chunk.
 * It starts empty on the server and the first client render (no hydration mismatch).
 */
function R11DialGate(props: R11DialProps) {
  const [Dial, setDial] = useState<ComponentType<R11DialProps> | null>(null);

  useEffect(() => {
    const allowed =
      process.env.NODE_ENV === "development" ||
      process.env.NEXT_PUBLIC_VERCEL_ENV === "preview" ||
      new URLSearchParams(window.location.search).get("dial") === "1";
    if (!allowed) return;
    let cancelled = false;
    void import("@/components/AboutR11Dial").then((mod) => {
      if (!cancelled) setDial(() => mod.default);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return Dial ? <Dial {...props} /> : null;
}

/** Plain editorial interest lines (exact existing facts, unnumbered, no emojis). */
const EDITORIAL_INTERESTS = [
  "Shooting concerts for artists and venues",
  "Building keyboards on YouTube (1M+ views)",
  "Winning a national table tennis title",
  "3D printing functional art",
  "Running",
] as const;

type R11Photo = {
  readonly id: string;
  readonly src: string;
  readonly alt: string;
  /** Full caption, pinned under the image in the lightbox. */
  readonly caption: string;
  /** Shorter hover label under the tile, when it differs from the caption. */
  readonly label?: string;
  /** Natural pixel size, for the static 1:1 framing math. */
  readonly w: number;
  readonly h: number;
  /** Point to keep centred (fractions of the image), and how far to zoom past `cover`. */
  readonly focus: readonly [number, number];
  readonly zoom: number;
};

/**
 * Nine photos framed as 1:1 squares that zoom toward Mudit where he is in the shot
 * (London, Table Tennis, CEC, Product Space; Cursor frames the middle of the group).
 * Order balances tone and temperature across rows, columns and diagonals:
 *   cool twilight   · bright pastel   · dark pink glow
 *   bright warm     · deep navy night · warm olive flash
 *   warm dark red   · bright aqua     · warm wood + slate
 */
const R11_PHOTOS: readonly R11Photo[] = [
  { id: "cursor", src: "/images/about/r10/cursor.webp", alt: "Cursor @ UCLA team", caption: "Cursor @ UCLA", w: 1400, h: 921, focus: [0.455, 0.5], zoom: 1.32 },
  { id: "gskt-00", src: "/images/about/r10/gskt-00.webp", alt: "GSKT-00, a custom mechanical keyboard Mudit built", caption: "Building keyboards (GSKT-00)", w: 1064, h: 740, focus: [0.52, 0.47], zoom: 1 },
  { id: "the-marias", src: "/images/about/r10/the-marias.webp", alt: "The Marías performing live, photographed by Mudit", label: "The Marías shot by me", caption: "The Marías shot by me (Fujifilm, f/2.8, ISO 1600, Tamron 10-70, 1/160)", w: 1120, h: 1400, focus: [0.5, 0.52], zoom: 1.12 },
  { id: "san-francisco-christmas", src: "/images/about/r10/san-francisco-christmas.webp", alt: "San Francisco Union Square during Christmas", caption: "San Francisco Christmas", w: 1086, h: 724, focus: [0.56, 0.55], zoom: 1 },
  { id: "london", src: "/images/about/r10/london.webp", alt: "Mudit in London at night near Big Ben", caption: "London", w: 1024, h: 768, focus: [0.52, 0.53], zoom: 1.6 },
  { id: "product-space", src: "/images/about/r10/product-space.webp", alt: "UCLA Product Space team", caption: "Product Space", w: 875, h: 580, focus: [0.22, 0.42], zoom: 1.2 },
  { id: "cec", src: "/images/about/r10/cec.webp", alt: "Campus Events Commission team", caption: "CEC", w: 1400, h: 933, focus: [0.425, 0.42], zoom: 1.55 },
  { id: "getty-villa", src: "/images/about/bento-top-right.webp", alt: "Getty Villa courtyard", caption: "Getty Villa", w: 1200, h: 800, focus: [0.5, 0.55], zoom: 1 },
  { id: "table-tennis", src: "/images/about/r10/table-tennis.webp", alt: "Mudit playing table tennis", caption: "Table Tennis", w: 688, h: 916, focus: [0.59, 0.3], zoom: 1.35 },
];

const clamp01 = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/**
 * Static framing for a 1:1 tile: object-position centres `focus` as far as `cover`
 * allows, then a fixed scale zooms toward it. The scale origin is solved so the
 * focus lands at the tile centre, clamped inside the tile so edges stay covered.
 * Nothing changes on hover.
 */
function r11Framing(p: R11Photo): CSSProperties {
  const a = p.w / p.h;
  const dw = a >= 1 ? a : 1;
  const dh = a >= 1 ? 1 : 1 / a;
  const offX = clamp01(0.5 - p.focus[0] * dw, 1 - dw, 0);
  const offY = clamp01(0.5 - p.focus[1] * dh, 1 - dh, 0);
  const posX = dw > 1 ? offX / (1 - dw) : 0.5;
  const posY = dh > 1 ? offY / (1 - dh) : 0.5;
  const fx = offX + p.focus[0] * dw;
  const fy = offY + p.focus[1] * dh;
  const z = p.zoom;
  const ox = z > 1.001 ? clamp01((0.5 - z * fx) / (1 - z)) : 0.5;
  const oy = z > 1.001 ? clamp01((0.5 - z * fy) / (1 - z)) : 0.5;
  return {
    objectPosition: `${(posX * 100).toFixed(1)}% ${(posY * 100).toFixed(1)}%`,
    transform: z > 1.001 ? `scale(${z})` : undefined,
    transformOrigin: `${(ox * 100).toFixed(1)}% ${(oy * 100).toFixed(1)}%`,
  };
}


const RABBIT_TARGET = "rabbit holes";
const RABBIT_HOP_SEQUENCE: readonly RabbitFrame[] = [2, 3, 0, 1];
const RABBIT_CANVAS_W = Math.max(...FRAME_VIEWBOX.map(([w]) => w));
const RABBIT_CANVAS_H = Math.max(...FRAME_VIEWBOX.map(([, h]) => h));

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

/**
 * /about: one page-wide editorial grid (intro, interests, 3×3 photo grid with
 * lightbox, Experience / Organizations table) and the TE-style player whose audio
 * drives the TouchDesigner-style halftones. `visible` is false while the keep-alive
 * shell hides the page: audio pauses and every canvas / analysis loop stops.
 */
export default function AboutDirectionH({ visible = true }: { visible?: boolean }) {
  const [activeColor, setActiveColor] = useState<{
    extractedHex: string;
    fallbackHex: string;
    boost: boolean;
  }>({ extractedHex: "#6D56B8", fallbackHex: "#6D56B8", boost: false });

  // Easter Egg #1: Rabbit sprite hop on "rabbit holes"
  const [rabbitRunId, setRabbitRunId] = useState(0);
  const triggerRabbit = useCallback(() => setRabbitRunId((n) => n + 1), []);
  const clearRabbit = useCallback(() => setRabbitRunId(0), []);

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
        // The bass / mid / treble split needs ~23 Hz bins and light native
        // smoothing (lib/aboutR11Audio.ts runs its own envelopes on top).
        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0.5;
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

  const handleActiveColorChange = useCallback(
    (next: { extractedHex: string; fallbackHex: string; boost: boolean }) => {
      setActiveColor((prev) =>
        prev.extractedHex === next.extractedHex &&
        prev.fallbackHex === next.fallbackHex &&
        prev.boost === next.boost
          ? prev
          : next,
      );
    },
    [],
  );

  // ── Live TD tuning, shared audio envelopes, photo lightbox ──
  const r11TuningRef = useRef<R11Tuning>({ ...R11_TUNING_DEFAULTS });
  const [r11PatchesVisible, setR11PatchesVisible] = useState(R11_TUNING_DEFAULTS.patchesVisible);
  const handleR11Tuning = useCallback((next: R11Tuning) => {
    r11TuningRef.current = next;
    setR11PatchesVisible(next.patchesVisible);
  }, []);
  const r11BandsRef = useR11AudioBands(analyserRef, isPlaying, visible, r11TuningRef);

  const [r11Dark, setR11Dark] = useState(false);
  useEffect(() => {
    const sync = () => setR11Dark(document.documentElement.getAttribute("data-theme") === "dark");
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);
  const r11AlbumRgb = useMemo(
    () => adaptAlbumRgb(activeColor.extractedHex, activeColor.fallbackHex, r11Dark),
    [activeColor.extractedHex, activeColor.fallbackHex, r11Dark],
  );

  const [r11LightboxIdx, setR11LightboxIdx] = useState<number | null>(null);
  const r11PhotoRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const r11LightboxReturnRef = useRef<HTMLElement | null>(null);
  const closeR11Lightbox = useCallback(() => setR11LightboxIdx(null), []);
  const r11LightboxPhoto = r11LightboxIdx !== null ? R11_PHOTOS[r11LightboxIdx] : null;

  const r11Socials = (
    <nav aria-label="Social links" className="r11-socials">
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
  );

  return (
    <div className="about-h-root" data-about-variant="h">
      <div className="r11-sheet">
        {/* ── Intro: name block, then bio at a reading measure, then socials ── */}
        <section
          aria-label="Introduction"
          className="r11-row r11-intro"
          data-rabbit-active={rabbitRunId > 0 ? "true" : "false"}
        >
          <div className="r11-main r11-intro-main">
            <header className="r11-intro-header">
              <h1 className="about-h-title r11-title">Hello, I&apos;m Mudit</h1>
              <p className="r11-subline">Cognitive Science &amp; Computing · UCLA</p>
            </header>
            <p className="r11-bio">
              {bioParts.before}
              {bioParts.match ? (
                <button type="button" className="about-h-rabbit-trigger" onClick={triggerRabbit}>
                  {bioParts.match}
                </button>
              ) : null}
              {bioParts.after}
            </p>
            {r11Socials}
            <RabbitBaselineHop runId={rabbitRunId} onDone={clearRabbit} />
          </div>
          {r11PatchesVisible ? (
            <AboutHalftonePatch
              kind="intro"
              rgb={r11AlbumRgb}
              dark={r11Dark}
              bandsRef={r11BandsRef}
              tuningRef={r11TuningRef}
              enabled={visible}
            />
          ) : null}
        </section>

        <section aria-labelledby="r11-interests-title" className="r11-row r11-interests">
          <h2 id="r11-interests-title" className="r11-rail r11-heading r11-heading--sub">
            Outside of design
          </h2>
          <ul className="r11-main r11-interest-list">
            {EDITORIAL_INTERESTS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        {/* ── Photos: 1:1, square corners, caption space reserved under each tile ── */}
        <section aria-label="Photos" className="r11-row r11-photos">
          <div className="r11-main">
            <ul className="r11-photo-grid">
              {R11_PHOTOS.map((photo, idx) => (
                <li key={photo.id}>
                  <button
                    ref={(el) => {
                      r11PhotoRefs.current[idx] = el;
                    }}
                    type="button"
                    className="r11-photo"
                    data-photo-id={photo.id}
                    aria-label={`View larger: ${photo.alt}`}
                    aria-haspopup="dialog"
                    onClick={() => {
                      r11LightboxReturnRef.current = r11PhotoRefs.current[idx];
                      setR11LightboxIdx(idx);
                    }}
                  >
                    <span className="r11-photo-frame">
                      <img
                        src={photo.src}
                        alt=""
                        loading={idx < 6 ? "eager" : "lazy"}
                        decoding="async"
                        className="r11-photo-img"
                        style={r11Framing(photo)}
                        draggable={false}
                      />
                    </span>
                    <span className="r11-photo-caption" aria-hidden="true">
                      {photo.label ?? photo.caption}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          {r11PatchesVisible ? (
            <AboutHalftonePatch
              kind="career"
              rgb={r11AlbumRgb}
              dark={r11Dark}
              bandsRef={r11BandsRef}
              tuningRef={r11TuningRef}
              enabled={visible}
            />
          ) : null}
        </section>

        {/* ── Experience / Organizations: one table on the page grid ── */}
        <div className="r11-career">
          <section aria-labelledby="r11-exp-title" className="r11-row">
            <h2 id="r11-exp-title" className="r11-rail r11-heading">
              Experience
            </h2>
            <ul className="r11-main r11-table">
              {EXPERIENCE.filter((e) => !("hidden" in e && e.hidden)).map((exp) => {
                const href = "href" in exp ? exp.href : undefined;
                const cells = (
                  <>
                    <span className="r11-cell r11-cell--name">
                      <span>{exp.company}</span>
                      {href ? (
                        <span className="r11-arrow" aria-hidden="true">
                          <NortheastArrow size={10} />
                        </span>
                      ) : null}
                    </span>
                    <span className="r11-cell r11-cell--role">
                      <span className="r11-role">{exp.role}</span>
                      <span className="r11-note">{exp.description}</span>
                    </span>
                    <span className="r11-cell r11-cell--date">{exp.dates}</span>
                  </>
                );
                return (
                  <li key={exp.company}>
                    {href ? (
                      <a className="r11-trow" href={href} target="_blank" rel="noopener noreferrer">
                        {cells}
                      </a>
                    ) : (
                      <div className="r11-trow">{cells}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="r11-orgs-title" className="r11-row">
            <h2 id="r11-orgs-title" className="r11-rail r11-heading r11-heading--sub">
              Organizations
            </h2>
            <ul className="r11-main r11-table">
              {ORGS.map((org) => (
                <li key={org.name}>
                  <a className="r11-trow" href={org.href} target="_blank" rel="noopener noreferrer">
                    <span className="r11-cell r11-cell--name">
                      <span>{org.name}</span>
                      <span className="r11-arrow" aria-hidden="true">
                        <NortheastArrow size={10} />
                      </span>
                    </span>
                    <span className="r11-cell r11-cell--role">
                      <span className="r11-role">{org.role}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* ── Listening ── */}
        <section aria-labelledby="r11-music-title" className="r11-row r11-listening">
          <div className="r11-rail r11-music-rail">
            <h2 id="r11-music-title" className="r11-heading">
              Listening
            </h2>
            <p className="r11-music-copy">
              {/* Good Rag: "a" stays with its noun, the last two words stay together. */}
              I&apos;m a{"\u00A0"}
              <a
                href={ARCHIVE_IG_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="about-h-music-copy-link"
              >
                music photographer
              </a>{" "}
              working with my favorite artists and venues. Hover over tracks to see photos I&apos;ve&nbsp;taken!
            </p>
          </div>
          <div
            className="r11-main about-h-player"
            tabIndex={0}
            aria-label="Music player"
            onKeyDown={onPlayerKeyDown}
            data-playing={isPlaying ? "true" : "false"}
          >
            <AboutPlayerR10
              visible={visible}
              tracks={ABOUT_D_TRACKS}
              selectedIdx={selectedIdx}
              isPlaying={isPlaying}
              visibleProgress={visibleProgress}
              elapsedSec={elapsedSec}
              durationSec={durationSec}
              bandsRef={r11BandsRef}
              tuningRef={r11TuningRef}
              onSelectTrack={selectTrack}
              onTogglePlay={togglePlay}
              onStepTrack={stepTrack}
              onSeek={commitSeek}
              onScrubStart={onScrubStart}
              onScrubMove={onScrubMove}
              onScrubEnd={onScrubEnd}
              onActiveColorChange={handleActiveColorChange}
            />
          </div>
        </section>
      </div>

      <CaseStudyLightbox
        open={r11LightboxPhoto !== null}
        src={r11LightboxPhoto?.src ?? ""}
        previewSrc={r11LightboxPhoto?.src}
        alt={r11LightboxPhoto?.alt ?? ""}
        caption={r11LightboxPhoto?.caption}
        onClose={closeR11Lightbox}
        returnFocusRef={r11LightboxReturnRef}
      />

      {visible ? <R11DialGate onChange={handleR11Tuning} bandsRef={r11BandsRef} /> : null}
    </div>
  );
}
