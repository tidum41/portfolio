"use client";

import "./AboutDirectionF.css";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import CopyEmail from "@/components/CopyEmail";
import { ABOUT_BIO, EXPERIENCE, ORGS, SOCIALS } from "@/lib/about";
import { ABOUT_D_TRACKS, ARCHIVE_IG_URL } from "@/lib/aboutDirectionD";

/** Plain editorial interest lines (exact facts from r3, no emoji icons). */
const EDITORIAL_INTERESTS = [
  "Shooting concerts for artists and venues",
  "Building keyboards on YouTube (1M+ views)",
  "Winning a national table tennis title",
  "3D printing functional art",
  "Running",
] as const;

type EditorialFrame = {
  readonly id: string;
  readonly index: string;
  readonly src: string;
  readonly alt: string;
  readonly objectPosition: string;
  readonly label?: string;
  readonly place?: string;
};

/** 6 existing r3 frames in a uniform editorial contact grid (3x2 desktop, 2x3 phone).
 *  Zero invented copy; [TBD] placeholder brackets omitted on canvas. */
const EDITORIAL_FRAMES: readonly EditorialFrame[] = [
  {
    id: "window",
    index: "01",
    src: "/images/about/bento-bottom-right.avif",
    alt: "Mudit sitting by a window",
    objectPosition: "24% 34%",
  },
  {
    id: "sold-out",
    index: "02",
    src: "/images/about/d/sold-out.jpg",
    alt: "Mudit photographing a sold-out concert from stage",
    objectPosition: "50% 44%",
    label: "Shooting a sold-out show",
  },
  {
    id: "table-tennis",
    index: "03",
    src: "/images/about/d/table-tennis.jpg",
    alt: "Mudit playing table tennis",
    objectPosition: "50% 34%",
    label: "National table tennis title",
  },
  {
    id: "london",
    index: "04",
    src: "/images/about/bento-large.jpg",
    alt: "Mudit in London at night near Big Ben",
    objectPosition: "50% 42%",
    label: "London",
  },
  {
    id: "cec",
    index: "05",
    src: "/images/about/d/cec.jpg",
    alt: "Campus Events Commission team",
    objectPosition: "46% 36%",
    label: "Campus Events Commission",
    place: "UCLA",
  },
  {
    id: "getty",
    index: "06",
    src: "/images/about/bento-top-right.webp",
    alt: "Getty Villa courtyard",
    objectPosition: "50% 50%",
    label: "Getty Villa",
  },
];

const DOT_COUNT = 16;

function PlayIcon() {
  return (
    <svg width="11" height="13" viewBox="0 0 12 14" fill="none" aria-hidden>
      <path d="M2 1.5L11 7L2 12.5V1.5Z" fill="currentColor" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="10" height="12" viewBox="0 0 10 12" fill="none" aria-hidden>
      <rect x="1" y="1" width="2.8" height="10" rx="0.8" fill="currentColor" />
      <rect x="6.2" y="1" width="2.8" height="10" rx="0.8" fill="currentColor" />
    </svg>
  );
}

function ChevronLeftIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path
        d="M9 3L5 7L9 11"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path
        d="M5 3L9 7L5 11"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <path
        d="M4.5 4.5L13.5 13.5M13.5 4.5L4.5 13.5"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SocialLinks({ className }: { className: string }) {
  return (
    <nav aria-label="Social links" className={className}>
      {SOCIALS.map((item) =>
        "copyEmail" in item ? (
          <CopyEmail
            key={item.label}
            unstyled
            className="about-f-social-link"
            style={{ color: "var(--color-text-3, var(--color-text-muted))" }}
          >
            {item.label}
          </CopyEmail>
        ) : (
          <a
            key={item.label}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className="about-f-social-link"
          >
            {item.label}
          </a>
        ),
      )}
    </nav>
  );
}

export default function AboutDirectionF({ visible = true }: { visible?: boolean }) {
  // Lightbox state for Frames inspection
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const lastFrameTriggerRef = useRef<HTMLButtonElement | null>(null);

  // Concept B — Upgraded XMB Horizontal Focus Rail state (silent by default)
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [scrubRatio, setScrubRatio] = useState<number | null>(null);
  const [hoverDotPos, setHoverDotPos] = useState<number | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const dotTrackRef = useRef<HTMLDivElement | null>(null);
  const shelfRef = useRef<HTMLDivElement | null>(null);
  const scrubbingRef = useRef(false);
  const slotRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [shelfEdges, setShelfEdges] = useState<{ left: boolean; right: boolean }>({
    left: false,
    right: true,
  });

  const syncShelfEdges = useCallback(() => {
    const el = shelfRef.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setShelfEdges((prev) =>
      prev.left === left && prev.right === right ? prev : { left, right },
    );
  }, []);

  useEffect(() => {
    syncShelfEdges();
    window.addEventListener("resize", syncShelfEdges);
    return () => window.removeEventListener("resize", syncShelfEdges);
  }, [syncShelfEdges, selectedIdx]);

  // Lightbox keyboard & body scroll lock
  const closeLightbox = useCallback(() => {
    setLightboxIdx(null);
    requestAnimationFrame(() => {
      lastFrameTriggerRef.current?.focus();
    });
  }, []);

  const stepLightbox = useCallback((delta: 1 | -1) => {
    setLightboxIdx((prev) => {
      if (prev === null) return null;
      const len = EDITORIAL_FRAMES.length;
      return ((prev + delta) % len + len) % len;
    });
  }, []);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepLightbox(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepLightbox(-1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxIdx, closeLightbox, stepLightbox]);

  const activeTrack = ABOUT_D_TRACKS[selectedIdx] ?? ABOUT_D_TRACKS[0];
  const photographedCount = ABOUT_D_TRACKS.filter((t) => t.photographed).length;

  // Pause audio if navigating away from /about (keep-alive shell hides) or unmount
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
    };
  }, []);

  const ensureAudio = useCallback(() => {
    if (!audioRef.current) {
      const a = new Audio();
      a.preload = "none";
      a.addEventListener("timeupdate", () => {
        if (scrubbingRef.current) return;
        setProgress(a.duration ? a.currentTime / a.duration : 0);
      });
      a.addEventListener("ended", () => {
        setIsPlaying(false);
        setProgress(0);
      });
      audioRef.current = a;
    }
    return audioRef.current;
  }, []);

  const selectTrack = useCallback(
    (idx: number, opts?: { autoplay?: boolean; scrollIntoView?: boolean }) => {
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
          void a.play().then(
            () => setIsPlaying(true),
            () => setIsPlaying(false),
          );
        }
        return;
      }

      setSelectedIdx(wrapped);
      setProgress(0);

      if (opts?.scrollIntoView) {
        requestAnimationFrame(() => {
          slotRefs.current[wrapped]?.scrollIntoView({
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "auto"
              : "smooth",
            block: "nearest",
            inline: "center",
          });
        });
      }

      if (opts?.autoplay) {
        a.src = track.audioUrl;
        a.currentTime = 0;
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
    [ensureAudio, selectedIdx],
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
      void a.play().then(
        () => setIsPlaying(true),
        () => setIsPlaying(false),
      );
    }
  }, [ensureAudio, selectedIdx]);

  const stepTrack = useCallback(
    (delta: 1 | -1) => {
      selectTrack(selectedIdx + delta, {
        autoplay: isPlaying,
        scrollIntoView: true,
      });
    },
    [isPlaying, selectTrack, selectedIdx],
  );

  const ratioFromClientX = useCallback((clientX: number) => {
    const el = dotTrackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  }, []);

  const commitSeek = useCallback(
    (ratio: number) => {
      const a = ensureAudio();
      const track = ABOUT_D_TRACKS[selectedIdx];
      if (track && (!a.src || !a.src.endsWith(encodeURI(track.audioUrl)))) {
        a.src = track.audioUrl;
      }
      if (Number.isFinite(a.duration) && a.duration > 0) {
        a.currentTime = ratio * a.duration;
      }
      setProgress(ratio);
    },
    [ensureAudio, selectedIdx],
  );

  const onDotsPointerDown = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      scrubbingRef.current = true;
      const r = ratioFromClientX(e.clientX);
      setScrubRatio(r);
      setHoverDotPos(r * (DOT_COUNT - 1));
      setProgress(r);
    },
    [ratioFromClientX],
  );

  const onDotsPointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const r = ratioFromClientX(e.clientX);
      setHoverDotPos(r * (DOT_COUNT - 1));
      if (!scrubbingRef.current) return;
      setScrubRatio(r);
      setProgress(r);
    },
    [ratioFromClientX],
  );

  const onDotsPointerLeave = useCallback(() => {
    if (!scrubbingRef.current) {
      setHoverDotPos(null);
    }
  }, []);

  const onDotsPointerUp = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (!scrubbingRef.current) return;
      scrubbingRef.current = false;
      const r = ratioFromClientX(e.clientX);
      setScrubRatio(null);
      setHoverDotPos(null);
      commitSeek(r);
    },
    [commitSeek, ratioFromClientX],
  );

  const onRailKeyDown = useCallback(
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
  const litDots =
    visibleProgress > 0
      ? Math.max(1, Math.round(visibleProgress * DOT_COUNT))
      : 0;

  const lightboxFrame = lightboxIdx !== null ? EDITORIAL_FRAMES[lightboxIdx] : null;

  return (
    <div className="about-f-root" data-about-variant="f">
      <div className="about-f-page">
        {/* ── Chapter 1: Intro ── */}
        <section aria-label="Introduction" className="about-f-grid">
          <aside className="about-f-intro-rail">
            <div className="about-f-intro-school">
              <p className="about-f-intro-school-primary">
                Cognitive Science &amp; Computing
              </p>
              <p className="about-f-meta">UCLA · Los Angeles</p>
            </div>
            <SocialLinks className="about-f-socials" />
          </aside>

          <div className="about-f-intro-prose">
            <h1 className="about-f-title">Hello, I&apos;m Mudit</h1>
            <p className="about-f-mobile-school">
              Cognitive Science &amp; Computing · UCLA
            </p>
            <p className="about-f-body">{ABOUT_BIO}</p>

            <div className="about-f-interests-wrap">
              <p className="about-f-meta">Outside of design</p>
              <ol className="about-f-interests">
                {EDITORIAL_INTERESTS.map((item, idx) => (
                  <li key={item} className="about-f-interest-row">
                    <span className="about-f-interest-idx" aria-hidden="true">
                      0{idx + 1}
                    </span>
                    <span className="about-f-interest-text">{item}</span>
                  </li>
                ))}
              </ol>
            </div>

            <SocialLinks className="about-f-mobile-socials" />
          </div>
        </section>

        {/* ── Chapter 2: Frames (Uniform Editorial Contact Grid) ── */}
        <section
          aria-labelledby="about-f-frames-title"
          className="about-f-chapter about-f-frames"
        >
          <div className="about-f-frames-header">
            <h2 id="about-f-frames-title" className="about-f-h2 about-f-frames-heading">
              Frames
            </h2>
            <p className="about-f-meta about-f-frames-note">
              Concerts, travel, and UCLA.
            </p>
          </div>

          <div className="about-f-spread">
            {EDITORIAL_FRAMES.map((frame, idx) => (
              <figure
                key={frame.id}
                className={`about-f-photo-figure about-f-photo-figure--${frame.id}`}
              >
                <button
                  type="button"
                  className="about-f-photo-trigger"
                  aria-label={`View frame ${frame.index}${frame.label ? `: ${frame.label}` : ""}`}
                  onClick={(e) => {
                    lastFrameTriggerRef.current = e.currentTarget;
                    setLightboxIdx(idx);
                  }}
                >
                  <span className="about-f-photo-frame">
                    <img
                      src={frame.src}
                      alt={frame.alt}
                      loading={idx < 3 ? "eager" : "lazy"}
                      decoding="async"
                      className="about-f-photo-img"
                      style={{ objectPosition: frame.objectPosition }}
                    />
                  </span>
                </button>
                <figcaption className="about-f-photo-caption">
                  <span className="about-f-photo-left">
                    <span className="about-f-photo-idx">{frame.index}</span>
                    {frame.label ? (
                      <span className="about-f-photo-label">{frame.label}</span>
                    ) : null}
                  </span>
                  {frame.place ? (
                    <span className="about-f-photo-place">{frame.place}</span>
                  ) : null}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* ── Chapter 3: Experience & Organizations ── */}
        <section
          aria-labelledby="about-f-exp-title"
          className="about-f-chapter about-f-career"
        >
          <div className="about-f-grid">
            <h2 id="about-f-exp-title" className="about-f-h2 about-f-rail-col">
              Experience
            </h2>
            <div className="about-f-field-col about-f-exp-list">
              {EXPERIENCE.filter((e) => !("hidden" in e && e.hidden)).map((exp) => {
                const href = "href" in exp ? exp.href : undefined;
                return (
                  <div key={exp.company} className="about-f-exp-row">
                    <div className="about-f-exp-identity">
                      <p className="about-f-exp-company">
                        {href ? (
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="about-f-inline-link"
                          >
                            <span>{exp.company}</span>
                            <span className="about-f-ext-arrow" aria-hidden="true">
                              ↗
                            </span>
                          </a>
                        ) : (
                          exp.company
                        )}
                      </p>
                      <p className="about-f-exp-role">{exp.role}</p>
                    </div>
                    <p className="about-f-exp-desc">{exp.description}</p>
                    <p className="about-f-exp-dates">{exp.dates}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="about-f-grid">
            <h3 className="about-f-h3 about-f-rail-col">Organizations</h3>
            <div className="about-f-field-col about-f-org-list">
              {ORGS.map((org) => (
                <div key={org.name} className="about-f-org-row">
                  <p className="about-f-org-name">
                    <a
                      href={org.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="about-f-inline-link"
                    >
                      <span>{org.name}</span>
                      <span className="about-f-ext-arrow" aria-hidden="true">
                        ↗
                      </span>
                    </a>
                  </p>
                  <p className="about-f-org-role">{org.role}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Chapter 4: Listening (Concept B — Upgraded XMB Horizontal Focus Rail) ── */}
        <section
          aria-labelledby="about-f-music-title"
          className="about-f-chapter about-f-grid about-f-music-grid"
        >
          <div className="about-f-rail-col about-f-music-rail-meta">
            <h2 id="about-f-music-title" className="about-f-h2">
              Listening
            </h2>
            <p className="about-f-music-copy">
              I&apos;m a{" "}
              <a
                href={ARCHIVE_IG_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="about-f-music-copy-link"
              >
                music photographer
              </a>
              , working with my favorite artists and venues.
            </p>
            <p className="about-f-meta about-f-music-legend">
              <span className="about-f-photo-dot about-f-photo-dot--legend" aria-hidden="true" />
              <span>
                {photographedCount} of {ABOUT_D_TRACKS.length} artists photographed live.
              </span>
            </p>
          </div>

          <div
            className="about-f-field-col about-f-player"
            onKeyDown={onRailKeyDown}
            data-playing={isPlaying ? "true" : "false"}
          >
            <div
              ref={shelfRef}
              className="about-f-xmb-shelf"
              role="listbox"
              aria-label="Favorite tracks"
              aria-activedescendant={`about-f-track-${activeTrack.id}`}
              data-fade-left={shelfEdges.left ? "true" : "false"}
              data-fade-right={shelfEdges.right ? "true" : "false"}
              onScroll={syncShelfEdges}
            >
              {ABOUT_D_TRACKS.map((track, idx) => {
                const isActive = idx === selectedIdx;
                const dist = Math.abs(idx - selectedIdx);
                const distTier = dist === 0 ? "0" : dist === 1 ? "1" : "far";

                return (
                  <button
                    key={track.id}
                    id={`about-f-track-${track.id}`}
                    ref={(el) => {
                      slotRefs.current[idx] = el;
                    }}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    aria-label={`${track.title} by ${track.artist}${track.photographed ? ", photographed live" : ""}${isActive ? (isPlaying ? ", pause" : ", play") : ""}`}
                    className="about-f-xmb-slot"
                    data-active={isActive ? "true" : "false"}
                    data-playing={isActive && isPlaying ? "true" : "false"}
                    data-dist={distTier}
                    onClick={() =>
                      selectTrack(idx, {
                        autoplay: true,
                        scrollIntoView: true,
                      })
                    }
                  >
                    <span className="about-f-xmb-hint" aria-hidden="true">
                      {track.artist}
                    </span>
                    <span className="about-f-xmb-cover-box">
                      <img
                        src={track.cover}
                        alt=""
                        loading="eager"
                        decoding="async"
                        className="about-f-xmb-cover-img"
                      />
                    </span>
                    <span className="about-f-xmb-slot-foot" aria-hidden="true">
                      {isActive ? (
                        <span className="about-f-xmb-focus-rule" />
                      ) : track.photographed ? (
                        <span className="about-f-photo-dot" />
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="about-f-now-bar">
              <div className="about-f-now-left">
                <button
                  type="button"
                  className="about-f-play-btn"
                  data-playing={isPlaying ? "true" : "false"}
                  aria-label={isPlaying ? `Pause ${activeTrack.title}` : `Play ${activeTrack.title}`}
                  onClick={togglePlay}
                >
                  {isPlaying ? <PauseIcon /> : <PlayIcon />}
                </button>
                <div className="about-f-now-meta">
                  <p className="about-f-now-title">{activeTrack.title}</p>
                  <p className="about-f-now-sub">
                    {activeTrack.artist}
                    {activeTrack.photographed ? " · Photographed live" : ""}
                  </p>
                </div>
              </div>

              <div className="about-f-now-right">
                <div
                  ref={dotTrackRef}
                  className="about-f-dot-track"
                  role="slider"
                  tabIndex={0}
                  aria-label="Track progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(visibleProgress * 100)}
                  onPointerDown={onDotsPointerDown}
                  onPointerMove={onDotsPointerMove}
                  onPointerLeave={onDotsPointerLeave}
                  onPointerUp={onDotsPointerUp}
                  onPointerCancel={onDotsPointerUp}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowRight") {
                      e.preventDefault();
                      e.stopPropagation();
                      commitSeek(Math.min(1, visibleProgress + 1 / DOT_COUNT));
                    } else if (e.key === "ArrowLeft") {
                      e.preventDefault();
                      e.stopPropagation();
                      commitSeek(Math.max(0, visibleProgress - 1 / DOT_COUNT));
                    }
                  }}
                >
                  {Array.from({ length: DOT_COUNT }, (_, i) => {
                    const isLit = i < litDots;
                    const isHead = isPlaying && litDots > 0 && i === litDots - 1;
                    let proximityScale = isLit ? 1.22 : 1;
                    if (hoverDotPos !== null) {
                      const d = Math.abs(i - hoverDotPos);
                      if (d < 2.6) {
                        const lift = 0.85 * Math.cos((d / 2.6) * (Math.PI / 2));
                        proximityScale = Math.max(proximityScale, 1 + lift);
                      }
                    }
                    const isNearCursor = hoverDotPos !== null && Math.abs(i - hoverDotPos) < 0.75;
                    return (
                      <span
                        key={i}
                        className="about-f-dot"
                        data-lit={isLit ? "true" : "false"}
                        data-head={isHead ? "true" : "false"}
                        data-hover={isNearCursor ? "true" : "false"}
                        style={{ "--dot-scale": proximityScale.toFixed(3) } as CSSProperties}
                      />
                    );
                  })}
                </div>

                <span
                  className="about-f-track-index"
                  data-playing={isPlaying ? "true" : "false"}
                >
                  {activeTrack.n} / 0{ABOUT_D_TRACKS.length}
                </span>

                <div className="about-f-step-group">
                  <button
                    type="button"
                    className="about-f-step-btn"
                    aria-label="Previous track"
                    onClick={() => stepTrack(-1)}
                  >
                    <ChevronLeftIcon />
                  </button>
                  <button
                    type="button"
                    className="about-f-step-btn"
                    aria-label="Next track"
                    onClick={() => stepTrack(1)}
                  >
                    <ChevronRightIcon />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ── Editorial Lightbox for Frames ── */}
      {lightboxFrame !== null && lightboxIdx !== null ? (
        <div
          className="about-f-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Frame ${lightboxFrame.index}${lightboxFrame.label ? `, ${lightboxFrame.label}` : ""}`}
          onClick={closeLightbox}
        >
          <button
            type="button"
            className="about-f-lightbox-close"
            aria-label="Close frame"
            onClick={(e) => {
              e.stopPropagation();
              closeLightbox();
            }}
          >
            <CloseIcon />
          </button>

          <div
            className="about-f-lightbox-stage"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightboxFrame.src}
              alt={lightboxFrame.alt}
              className="about-f-lightbox-img"
            />
            <div className="about-f-lightbox-bar">
              <div className="about-f-lightbox-meta">
                <span className="about-f-lightbox-count">
                  {lightboxFrame.index} / 0{EDITORIAL_FRAMES.length}
                </span>
                {lightboxFrame.label ? (
                  <span className="about-f-lightbox-label">
                    {lightboxFrame.label}
                    {lightboxFrame.place ? ` · ${lightboxFrame.place}` : ""}
                  </span>
                ) : null}
              </div>
              <div className="about-f-lightbox-steps">
                <button
                  type="button"
                  className="about-f-lightbox-step"
                  aria-label="Previous frame"
                  onClick={() => stepLightbox(-1)}
                >
                  <ChevronLeftIcon />
                </button>
                <button
                  type="button"
                  className="about-f-lightbox-step"
                  aria-label="Next frame"
                  onClick={() => stepLightbox(1)}
                >
                  <ChevronRightIcon />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
