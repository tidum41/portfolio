"use client";

import "./AboutDirectionE.css";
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

/** Plain editorial interest lines (exact facts from ABOUT_INTERESTS, no emoji icons). */
const EDITORIAL_INTERESTS = [
  "Shooting concerts for artists and venues",
  "Building keyboards on YouTube (1M+ views)",
  "Winning a national table tennis title",
  "3D printing functional art",
  "Running",
] as const;

type EditorialPhoto = {
  readonly id: string;
  readonly src: string;
  readonly alt: string;
  readonly objectPosition: string;
  readonly story: string;
  readonly place: string;
  readonly row: 1 | 2;
  readonly desktopSpan: 3 | 4 | 5 | 6;
  readonly tabletSpan: 3 | 5;
  readonly mobileSpan: 2 | 4;
};

/** 6 frames locked to their natural orientations on the 12 / 8 / 4 column grid.
 *  Placeholder stories stay transparently marked [TBD]. */
const EDITORIAL_PHOTOS: readonly EditorialPhoto[] = [
  {
    id: "window",
    src: "/images/about/bento-bottom-right.avif",
    alt: "Mudit sitting by a window",
    objectPosition: "35% 32%",
    story: "[story TBD]",
    place: "[place TBD]",
    row: 1,
    desktopSpan: 6,
    tabletSpan: 5,
    mobileSpan: 4,
  },
  {
    id: "sold-out",
    src: "/images/about/d/sold-out.jpg",
    alt: "Mudit photographing a sold-out concert from stage",
    objectPosition: "50% 44%",
    story: "Shooting a sold-out show",
    place: "[venue TBD]",
    row: 1,
    desktopSpan: 3,
    tabletSpan: 3,
    mobileSpan: 2,
  },
  {
    id: "table-tennis",
    src: "/images/about/d/table-tennis.jpg",
    alt: "Mudit playing table tennis",
    objectPosition: "50% 24%",
    story: "National table tennis title",
    place: "[place TBD]",
    row: 1,
    desktopSpan: 3,
    tabletSpan: 3,
    mobileSpan: 2,
  },
  {
    id: "cec",
    src: "/images/about/d/cec.jpg",
    alt: "Campus Events Commission team",
    objectPosition: "42% 34%",
    story: "Campus Events Commission",
    place: "UCLA",
    row: 2,
    desktopSpan: 3,
    tabletSpan: 3,
    mobileSpan: 2,
  },
  {
    id: "london",
    src: "/images/about/bento-large.jpg",
    alt: "Mudit in London at night near Big Ben",
    objectPosition: "50% 42%",
    story: "[story TBD]",
    place: "London",
    row: 2,
    desktopSpan: 4,
    tabletSpan: 5,
    mobileSpan: 2,
  },
  {
    id: "getty",
    src: "/images/about/bento-top-right.webp",
    alt: "Getty Villa courtyard",
    objectPosition: "50% 50%",
    story: "[story TBD]",
    place: "Getty Villa",
    row: 2,
    desktopSpan: 5,
    tabletSpan: 5,
    mobileSpan: 4,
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

function SocialLinks({ className }: { className: string }) {
  return (
    <nav aria-label="Social links" className={className}>
      {SOCIALS.map((item) =>
        "copyEmail" in item ? (
          <CopyEmail
            key={item.label}
            unstyled
            className="about-e-social-link"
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
            className="about-e-social-link"
          >
            {item.label}
          </a>
        ),
      )}
    </nav>
  );
}

export default function AboutDirectionE({ visible = true }: { visible?: boolean }) {
  // Concept B — XMB Horizontal Focus Rail state (silent by default)
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [scrubRatio, setScrubRatio] = useState<number | null>(null);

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
            inline: "nearest",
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
      setProgress(r);
    },
    [ratioFromClientX],
  );

  const onDotsPointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (!scrubbingRef.current) return;
      const r = ratioFromClientX(e.clientX);
      setScrubRatio(r);
      setProgress(r);
    },
    [ratioFromClientX],
  );

  const onDotsPointerUp = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (!scrubbingRef.current) return;
      scrubbingRef.current = false;
      const r = ratioFromClientX(e.clientX);
      setScrubRatio(null);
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

  return (
    <div className="about-e-root" data-about-variant="e">
      <div className="about-e-page">
        {/* ── Chapter 1: Intro ── */}
        <section aria-label="Introduction" className="about-e-grid">
          <aside className="about-e-intro-rail">
            <div className="about-e-intro-school">
              <p className="about-e-intro-school-primary">
                Cognitive Science &amp; Computing
              </p>
              <p className="about-e-meta">UCLA · Los Angeles</p>
            </div>
            <SocialLinks className="about-e-socials" />
          </aside>

          <div className="about-e-intro-prose">
            <h1 className="about-e-title">Hello, I&apos;m Mudit</h1>
            <p className="about-e-mobile-school">
              Cognitive Science &amp; Computing · UCLA
            </p>
            <p className="about-e-body">{ABOUT_BIO}</p>

            <div className="about-e-interests-wrap">
              <p className="about-e-meta">Outside of design</p>
              <ul className="about-e-interests">
                {EDITORIAL_INTERESTS.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <SocialLinks className="about-e-mobile-socials" />
          </div>
        </section>

        {/* ── Chapter 2: Frames ── */}
        <section
          aria-labelledby="about-e-frames-title"
          className="about-e-chapter about-e-frames"
        >
          <div className="about-e-frames-header">
            <h2 id="about-e-frames-title" className="about-e-h2 about-e-frames-heading">
              Frames
            </h2>
            <p className="about-e-meta about-e-frames-note">
              Concerts, travel, and UCLA. Placeholder stories remain marked [TBD].
            </p>
          </div>

          <div className="about-e-photo-grid">
            {EDITORIAL_PHOTOS.map((photo) => (
              <figure
                key={photo.id}
                className={[
                  "about-e-photo-figure",
                  `about-e-photo-figure--row-${photo.row}`,
                  `about-e-photo-figure--span-${photo.desktopSpan}`,
                  `about-e-photo-figure--t-${photo.tabletSpan}`,
                  `about-e-photo-figure--m-${photo.mobileSpan}`,
                ].join(" ")}
              >
                <div className="about-e-photo-frame">
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    loading={photo.row === 1 ? "eager" : "lazy"}
                    decoding="async"
                    className="about-e-photo-img"
                    style={{ objectPosition: photo.objectPosition }}
                  />
                </div>
                <figcaption className="about-e-photo-caption">
                  <span className="about-e-photo-story">{photo.story}</span>
                  <span className="about-e-photo-place">{photo.place}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* ── Chapter 3: Experience & Organizations ── */}
        <section
          aria-labelledby="about-e-exp-title"
          className="about-e-chapter about-e-career"
        >
          <div className="about-e-grid">
            <h2 id="about-e-exp-title" className="about-e-h2 about-e-rail-col">
              Experience
            </h2>
            <div className="about-e-field-col about-e-exp-list">
              {EXPERIENCE.filter((e) => !("hidden" in e && e.hidden)).map((exp) => {
                const href = "href" in exp ? exp.href : undefined;
                return (
                  <div key={exp.company} className="about-e-exp-row">
                    <div className="about-e-exp-identity">
                      <p className="about-e-exp-company">
                        {href ? (
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="about-e-inline-link"
                          >
                            {exp.company}
                          </a>
                        ) : (
                          exp.company
                        )}
                      </p>
                      <p className="about-e-exp-role">{exp.role}</p>
                    </div>
                    <p className="about-e-exp-desc">{exp.description}</p>
                    <p className="about-e-exp-dates">{exp.dates}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="about-e-grid">
            <h3 className="about-e-h3 about-e-rail-col">Organizations</h3>
            <div className="about-e-field-col about-e-org-list">
              {ORGS.map((org) => (
                <div key={org.name} className="about-e-org-row">
                  <p className="about-e-org-name">
                    <a
                      href={org.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="about-e-inline-link"
                    >
                      {org.name}
                    </a>
                  </p>
                  <p className="about-e-org-role">{org.role}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Chapter 4: Listening (Concept B — XMB Horizontal Focus Rail) ── */}
        <section
          aria-labelledby="about-e-music-title"
          className="about-e-chapter about-e-grid about-e-music-grid"
        >
          <div className="about-e-rail-col about-e-music-rail-meta">
            <h2 id="about-e-music-title" className="about-e-h2">
              Listening
            </h2>
            <p className="about-e-music-copy">
              I&apos;m a{" "}
              <a
                href={ARCHIVE_IG_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="about-e-music-copy-link"
              >
                music photographer
              </a>
              , working with my favorite artists and venues.
            </p>
            <p className="about-e-meta">
              {photographedCount} of {ABOUT_D_TRACKS.length} artists photographed live.
            </p>
          </div>

          <div
            className="about-e-field-col about-e-player"
            onKeyDown={onRailKeyDown}
            data-playing={isPlaying ? "true" : "false"}
          >
            <div
              ref={shelfRef}
              className="about-e-xmb-shelf"
              role="listbox"
              aria-label="Favorite tracks"
              aria-activedescendant={`about-e-track-${activeTrack.id}`}
              data-fade-left={shelfEdges.left ? "true" : "false"}
              data-fade-right={shelfEdges.right ? "true" : "false"}
              onScroll={syncShelfEdges}
            >
              {ABOUT_D_TRACKS.map((track, idx) => {
                const isActive = idx === selectedIdx;
                const dist = Math.abs(idx - selectedIdx);
                const restingOpacity = Math.max(0.32, 0.54 - (dist - 1) * 0.04);

                return (
                  <button
                    key={track.id}
                    id={`about-e-track-${track.id}`}
                    ref={(el) => {
                      slotRefs.current[idx] = el;
                    }}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    aria-label={`${track.title} by ${track.artist}${isActive ? (isPlaying ? ", pause" : ", play") : ""}`}
                    className="about-e-xmb-slot"
                    data-active={isActive ? "true" : "false"}
                    data-playing={isActive && isPlaying ? "true" : "false"}
                    style={{ "--slot-opacity": restingOpacity } as CSSProperties}
                    onClick={() =>
                      selectTrack(idx, {
                        autoplay: true,
                        scrollIntoView: true,
                      })
                    }
                  >
                    <span className="about-e-xmb-hint" aria-hidden="true">
                      {track.artist}
                    </span>
                    <span className="about-e-xmb-cover-box">
                      <img
                        src={track.cover}
                        alt=""
                        loading="eager"
                        decoding="async"
                        className="about-e-xmb-cover-img"
                      />
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="about-e-now-bar">
              <div className="about-e-now-left">
                <button
                  type="button"
                  className="about-e-play-btn"
                  data-playing={isPlaying ? "true" : "false"}
                  aria-label={isPlaying ? `Pause ${activeTrack.title}` : `Play ${activeTrack.title}`}
                  onClick={togglePlay}
                >
                  {isPlaying ? <PauseIcon /> : <PlayIcon />}
                </button>
                <div className="about-e-now-meta">
                  <p className="about-e-now-title">{activeTrack.title}</p>
                  <p className="about-e-now-sub">
                    {activeTrack.artist}
                    {activeTrack.photographed ? " · Photographed live" : ""}
                  </p>
                </div>
              </div>

              <div className="about-e-now-right">
                <div
                  ref={dotTrackRef}
                  className="about-e-dot-track"
                  role="slider"
                  tabIndex={0}
                  aria-label="Track progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(visibleProgress * 100)}
                  onPointerDown={onDotsPointerDown}
                  onPointerMove={onDotsPointerMove}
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
                  {Array.from({ length: DOT_COUNT }, (_, i) => (
                    <span
                      key={i}
                      className="about-e-dot"
                      data-lit={i < litDots ? "true" : "false"}
                    />
                  ))}
                </div>

                <span
                  className="about-e-track-index"
                  data-playing={isPlaying ? "true" : "false"}
                >
                  {activeTrack.n} / 0{ABOUT_D_TRACKS.length}
                </span>

                <div className="about-e-step-group">
                  <button
                    type="button"
                    className="about-e-step-btn"
                    aria-label="Previous track"
                    onClick={() => stepTrack(-1)}
                  >
                    <ChevronLeftIcon />
                  </button>
                  <button
                    type="button"
                    className="about-e-step-btn"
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
    </div>
  );
}
