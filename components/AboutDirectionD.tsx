"use client";

import "./AboutDirectionD.css";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import dynamic from "next/dynamic";
import CopyEmail from "@/components/CopyEmail";
import {
  ABOUT_BIO,
  ABOUT_INTERESTS,
  EXPERIENCE,
  ORGS,
  SOCIALS,
} from "@/lib/about";
import {
  ABOUT_D_PHOTOS,
  ABOUT_D_TRACKS,
  ARCHIVE_IG_URL,
} from "@/lib/aboutDirectionD";

const PS3Silk = dynamic(() => import("@/components/PS3Silk"), { ssr: false });

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "0:00";
  const s = Math.floor(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function PlayGlyph() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M8 5.5v13l11-6.5-11-6.5Z" />
    </svg>
  );
}

function PauseGlyph() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <rect x="6.5" y="5.5" width="3.8" height="13" rx="0.6" />
      <rect x="13.7" y="5.5" width="3.8" height="13" rx="0.6" />
    </svg>
  );
}

function PrevGlyph() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <rect x="5.5" y="6.5" width="2" height="11" rx="0.5" />
      <path d="M18.5 6.5v11L9 12l9.5-5.5Z" />
    </svg>
  );
}

function NextGlyph() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M5.5 6.5v11L15 12 5.5 6.5Z" />
      <rect x="16.5" y="6.5" width="2" height="11" rx="0.5" />
    </svg>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="about-d-h2">{children}</h2>;
}

export default function AboutDirectionD({ visible = true }: { visible?: boolean }) {
  // Touch toggle for contact-sheet photo reveal (desktop uses pure hover/focus)
  const [tappedPhotoId, setTappedPhotoId] = useState<string | null>(null);

  // XMB / Sony / Apple / Nothing music deck state — silent by default.
  const [selectedIdx, setSelectedIdx] = useState(3); // Jupiter (The Marías)
  const [travelDir, setTravelDir] = useState<1 | -1>(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubRatio, setScrubRatio] = useState<number | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const scrubRef = useRef<HTMLDivElement | null>(null);
  const scrubbingRef = useRef(false);
  const railRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Read PS3Silk colour from live CSS theme tokens (zero raw hex literals).
  const [themeSilk, setThemeSilk] = useState<{ isDark: boolean; color: string }>({
    isDark: true,
    color: "rgb(237, 237, 236)",
  });

  useEffect(() => {
    const sync = () => {
      const root = document.documentElement;
      const isDark = root.getAttribute("data-theme") !== "light";
      const cs = getComputedStyle(root);
      const tokenVal = cs.getPropertyValue(isDark ? "--color-text-1" : "--color-accent").trim();
      setThemeSilk({
        isDark,
        color: tokenVal || (isDark ? "rgb(237, 237, 236)" : "rgb(149, 144, 194)"),
      });
    };
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);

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

  const activeTrack = ABOUT_D_TRACKS[selectedIdx] ?? ABOUT_D_TRACKS[0];

  const ensureAudio = useCallback(() => {
    if (!audioRef.current) {
      const a = new Audio();
      a.preload = "none";
      a.addEventListener("timeupdate", () => {
        if (scrubbingRef.current) return;
        setCurrentTime(a.currentTime || 0);
        setDuration(a.duration || 0);
        setProgress(a.duration ? a.currentTime / a.duration : 0);
      });
      a.addEventListener("loadedmetadata", () => {
        setDuration(a.duration || 0);
      });
      a.addEventListener("ended", () => {
        setIsPlaying(false);
        setProgress(0);
        setCurrentTime(0);
      });
      audioRef.current = a;
    }
    return audioRef.current;
  }, []);

  const selectTrack = useCallback(
    (idx: number, opts?: { autoplay?: boolean; dir?: 1 | -1; scrollRail?: boolean }) => {
      const count = ABOUT_D_TRACKS.length;
      const wrapped = ((idx % count) + count) % count;
      const track = ABOUT_D_TRACKS[wrapped];
      if (!track) return;

      const dir = opts?.dir ?? (wrapped >= selectedIdx ? 1 : -1);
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

      const wasPlaying = isPlaying;
      setTravelDir(dir);
      setSelectedIdx(wrapped);

      if (opts?.scrollRail) {
        railRefs.current[wrapped]?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
          inline: "center",
        });
      }

      if (!same) {
        a.pause();
        a.src = track.audioUrl;
        setCurrentTime(0);
        setProgress(0);
        setDuration(0);
        setScrubRatio(null);
      }

      const shouldPlay = opts?.autoplay ?? wasPlaying;
      if (shouldPlay) {
        void a.play().then(
          () => setIsPlaying(true),
          () => setIsPlaying(false),
        );
      } else {
        setIsPlaying(false);
      }
    },
    [ensureAudio, isPlaying, selectedIdx],
  );

  const togglePlay = useCallback(() => {
    const track = ABOUT_D_TRACKS[selectedIdx];
    if (!track) return;
    const a = ensureAudio();
    const loaded = a.src.endsWith(encodeURI(track.audioUrl));
    if (loaded && !a.paused) {
      a.pause();
      setIsPlaying(false);
      return;
    }
    if (!loaded) {
      a.src = track.audioUrl;
      if (progress > 0 && a.duration) {
        a.currentTime = progress * a.duration;
      }
    }
    void a.play().then(
      () => setIsPlaying(true),
      () => setIsPlaying(false),
    );
  }, [ensureAudio, progress, selectedIdx]);

  const stepTrack = useCallback(
    (delta: 1 | -1) => {
      selectTrack(selectedIdx + delta, { dir: delta, scrollRail: true });
    },
    [selectTrack, selectedIdx],
  );

  // Interactive Apple Music-style halftone scrub bar (click + pointer-capture drag)
  const ratioFromClientX = (clientX: number): number => {
    const el = scrubRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  const commitSeek = (ratio: number) => {
    setProgress(ratio);
    const a = audioRef.current;
    if (a && Number.isFinite(a.duration) && a.duration > 0) {
      const nextTime = ratio * a.duration;
      a.currentTime = nextTime;
      setCurrentTime(nextTime);
    }
  };

  const onScrubPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    scrubbingRef.current = true;
    setIsScrubbing(true);
    const r = ratioFromClientX(e.clientX);
    setScrubRatio(r);
    setProgress(r);
    if (duration > 0) setCurrentTime(r * duration);
  };

  const onScrubPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!scrubbingRef.current) return;
    const r = ratioFromClientX(e.clientX);
    setScrubRatio(r);
    setProgress(r);
    if (duration > 0) setCurrentTime(r * duration);
  };

  const onScrubPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!scrubbingRef.current) return;
    scrubbingRef.current = false;
    setIsScrubbing(false);
    const r = ratioFromClientX(e.clientX);
    setScrubRatio(null);
    commitSeek(r);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const onScrubKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      e.stopPropagation();
      const step = duration > 0 ? 5 / duration : 0.05;
      const next = Math.max(0, Math.min(1, progress + (e.key === "ArrowRight" ? step : -step)));
      commitSeek(next);
    }
  };

  // XMB-like deterministic Left/Right stepping anywhere inside the music stage
  const onStageKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement)?.getAttribute("role") === "slider") return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      stepTrack(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepTrack(-1);
    }
  };

  const displayProgress = scrubRatio ?? progress;
  const silkIntensity = themeSilk.isDark
    ? isPlaying ? 0.24 : 0.17
    : isPlaying ? 0.30 : 0.22;

  return (
    <div className="about-d-page">
      {/* Decorative element #1: subtle halftone-consistent page background theme */}
      <div className="about-d-bg" aria-hidden />

      <div className="about-d-inner">
        {/* ── 1. Intro (existing About copy preserved intact) ── */}
        <section className="about-d-intro">
          <h1 className="about-d-title">Hello, I&apos;m Mudit</h1>
          <p className="about-d-sub">Cognitive Science &amp; Computing at UCLA</p>
          <p className="about-d-bio">{ABOUT_BIO}</p>

          <p className="about-d-list-lead">You can find me</p>
          <ul className="about-list about-d-list">
            {ABOUT_INTERESTS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <nav aria-label="Social links" className="about-d-socials">
            {SOCIALS.map((item) =>
              "copyEmail" in item ? (
                <CopyEmail
                  key={item.label}
                  unstyled
                  className="nav-link about-social"
                  style={{
                    fontSize: "var(--type-chrome, var(--fs-meta))",
                    lineHeight: "var(--type-chrome-lh, var(--lh-body))",
                    color: "var(--color-text-3, var(--color-text-secondary))",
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
                  className="nav-link about-social"
                  style={{
                    fontSize: "var(--type-chrome, var(--fs-meta))",
                    lineHeight: "var(--type-chrome-lh, var(--lh-body))",
                    color: "var(--color-text-3, var(--color-text-secondary))",
                  }}
                >
                  {item.label}
                </a>
              ),
            )}
          </nav>
        </section>

        {/* ── 2. Unified 8-photo grid: halftone at rest -> colour + caption on hover/tap ── */}
        <section className="about-d-section" aria-label="Photos">
          <div className="about-d-photo-grid">
            {ABOUT_D_PHOTOS.map((photo) => {
              const revealed = tappedPhotoId === photo.id;
              return (
                <button
                  key={photo.id}
                  type="button"
                  className="about-d-photo"
                  data-photo-id={photo.id}
                  data-revealed={revealed ? "true" : undefined}
                  aria-pressed={revealed}
                  aria-label={`${photo.alt}. ${photo.place}. ${photo.story}`}
                  onClick={() =>
                    setTappedPhotoId((cur) => (cur === photo.id ? null : photo.id))
                  }
                >
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    className="about-d-img-color"
                    style={{ objectPosition: photo.objectPosition }}
                    loading="eager"
                    decoding="async"
                  />
                  <span className="about-d-halftone" aria-hidden>
                    <img
                      src={photo.src}
                      alt=""
                      className="about-d-img-mono"
                      style={{ objectPosition: photo.objectPosition }}
                      loading="eager"
                      decoding="async"
                    />
                    <span className="about-d-dot-screen" />
                  </span>

                  <span className="about-d-photo-cap" aria-hidden>
                    <span className="about-d-photo-place">{photo.place}</span>
                    <span className="about-d-photo-story">{photo.story}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* ── 3. Music & Concerts: XMB / Sony / Apple / Nothing music stage on live PS3 silk ── */}
        <section className="about-d-section" aria-label="Music and photography">
          <div className="about-d-music-head">
            <SectionHeading>
              I&apos;m a{" "}
              <a
                href={ARCHIVE_IG_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="about-d-ig"
              >
                music photographer
              </a>
              , working with my favorite artists and venues.
            </SectionHeading>
            <p className="about-d-music-sub">
              Here&apos;s what I&apos;m listening to. 8 of 9 of these artists I&apos;ve photographed.
            </p>
          </div>

          <div
            className="about-d-music-stage"
            data-playing={isPlaying ? "true" : undefined}
            onKeyDown={onStageKeyDown}
          >
            {/* Reused PS3Silk WebGL2 halftone pattern: static eased cursor lens, no ripples */}
            <div className="about-d-silk-host" aria-hidden>
              <PS3Silk
                mode="section"
                active={visible}
                yOffset={0}
                intensity={silkIntensity}
                waveColor={themeSilk.color}
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  pointerEvents: "none",
                }}
              />
            </div>

            <div className="about-d-music-content">
              {/* Focal Now-Playing Stage */}
              <div className="about-d-deck">
                <button
                  type="button"
                  className="about-d-cover-btn"
                  onClick={togglePlay}
                  aria-label={
                    isPlaying
                      ? `Pause ${activeTrack.title} by ${activeTrack.artist}`
                      : `Play ${activeTrack.title} by ${activeTrack.artist}`
                  }
                >
                  <span className="about-d-cover-plate" aria-hidden />
                  <span
                    key={activeTrack.id}
                    className="about-d-cover-frame"
                    style={{ ["--travel-dir" as string]: travelDir }}
                  >
                    <img
                      src={activeTrack.cover}
                      alt={`${activeTrack.title} by ${activeTrack.artist}`}
                      className="about-d-cover-img"
                      loading="eager"
                      decoding="async"
                    />
                  </span>
                </button>

                <div className="about-d-deck-info">
                  <div className="about-d-deck-kicker">
                    <span className="about-d-track-index">
                      {activeTrack.n} / {String(ABOUT_D_TRACKS.length).padStart(2, "0")}
                    </span>
                    {activeTrack.photographed ? (
                      <span className="about-d-provenance">Photographed live</span>
                    ) : null}
                    <span
                      className="about-d-live-dots"
                      data-playing={isPlaying ? "true" : undefined}
                      aria-hidden
                    >
                      <span className="about-d-live-dot" />
                      <span className="about-d-live-dot" />
                      <span className="about-d-live-dot" />
                    </span>
                  </div>

                  <div
                    key={activeTrack.id}
                    className="about-d-deck-titles"
                    style={{ ["--travel-dir" as string]: travelDir }}
                  >
                    <p className="about-d-deck-title">{activeTrack.title}</p>
                    <p className="about-d-deck-artist">{activeTrack.artist}</p>
                  </div>

                  {/* Apple Music-inspired halftone-dot scrub bar */}
                  <div className="about-d-scrub-wrap">
                    <div
                      ref={scrubRef}
                      role="slider"
                      tabIndex={0}
                      className="about-d-scrub"
                      data-scrubbing={isScrubbing ? "true" : undefined}
                      aria-label="Track progress"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(displayProgress * 100)}
                      aria-valuetext={`${formatTime(currentTime)} of ${formatTime(duration)}`}
                      onPointerDown={onScrubPointerDown}
                      onPointerMove={onScrubPointerMove}
                      onPointerUp={onScrubPointerUp}
                      onPointerCancel={onScrubPointerUp}
                      onKeyDown={onScrubKeyDown}
                    >
                      <span className="about-d-scrub-track" aria-hidden>
                        <span
                          className="about-d-scrub-fill"
                          style={{ width: `${(displayProgress * 100).toFixed(2)}%` }}
                        />
                        <span
                          className="about-d-scrub-thumb"
                          style={{ left: `${(displayProgress * 100).toFixed(2)}%` }}
                        />
                      </span>
                    </div>
                    <div className="about-d-times">
                      <span>{formatTime(currentTime)}</span>
                      <span>{duration > 0 ? formatTime(duration) : "0:00"}</span>
                    </div>
                  </div>

                  <div className="about-d-controls">
                    <button
                      type="button"
                      className="about-d-ctrl-btn hit-min"
                      onClick={() => stepTrack(-1)}
                      aria-label="Previous track"
                    >
                      <PrevGlyph />
                    </button>
                    <button
                      type="button"
                      className="about-d-ctrl-btn about-d-ctrl-btn--primary hit-min"
                      onClick={togglePlay}
                      aria-label={isPlaying ? `Pause ${activeTrack.title}` : `Play ${activeTrack.title}`}
                    >
                      {isPlaying ? <PauseGlyph /> : <PlayGlyph />}
                    </button>
                    <button
                      type="button"
                      className="about-d-ctrl-btn hit-min"
                      onClick={() => stepTrack(1)}
                      aria-label="Next track"
                    >
                      <NextGlyph />
                    </button>
                    <span className="about-d-key-hint" aria-hidden>
                      ← →
                    </span>
                  </div>
                </div>
              </div>

              {/* XMB Horizontal Cover Rail */}
              <div className="about-d-rail-wrap">
                <div className="about-d-rail" role="listbox" aria-label="Favorite albums">
                  {ABOUT_D_TRACKS.map((track, idx) => {
                    const selected = idx === selectedIdx;
                    return (
                      <button
                        key={track.id}
                        ref={(el) => {
                          railRefs.current[idx] = el;
                        }}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        className="about-d-rail-tile"
                        data-selected={selected ? "true" : undefined}
                        aria-label={`${track.title} by ${track.artist}${track.photographed ? ", photographed live" : ""}`}
                        onClick={() => selectTrack(idx, { autoplay: true })}
                      >
                        <img
                          src={track.cover}
                          alt=""
                          className="about-d-img-color"
                          loading="eager"
                          decoding="async"
                        />
                        <span className="about-d-halftone" aria-hidden>
                          <img
                            src={track.cover}
                            alt=""
                            className="about-d-img-mono"
                            loading="eager"
                            decoding="async"
                          />
                          <span className="about-d-dot-screen" />
                        </span>
                      </button>
                    );
                  })}
                </div>
                {/* Sliding XMB optical anchor beneath the 9-tile desktop rail */}
                <div className="about-d-rail-track" aria-hidden>
                  <span
                    className="about-d-rail-anchor"
                    style={{
                      transform: `translateX(${selectedIdx * 100}%)`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── 4. Experience (identical system & copy to default /about) ── */}
        <section className="about-d-section">
          <SectionHeading>Experience</SectionHeading>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {EXPERIENCE.filter((e) => !("hidden" in e && e.hidden)).map((exp) => {
              const { company, role, dates, description } = exp;
              const href = "href" in exp ? exp.href : undefined;
              return (
                <div key={company} className="about-exp-item" style={{ padding: "20px 0" }}>
                  <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 16 }}>
                    <p style={{ fontSize: "var(--fs-body)", fontWeight: 500, color: "var(--color-text-primary)", margin: 0, minWidth: 0 }}>
                      {href ? (
                        <a href={href} target="_blank" rel="noopener noreferrer" className="nav-link about-link" style={{ color: "inherit" }}>
                          {company}
                        </a>
                      ) : (
                        company
                      )}
                    </p>
                    <p style={{ fontSize: "var(--fs-sm)", lineHeight: "var(--type-sm-lh, var(--lh-body))", color: "var(--color-text-muted)", margin: 0, flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>
                      {dates}
                    </p>
                  </div>
                  <p className="about-exp-role" style={{ fontSize: "var(--fs-sm)", lineHeight: "var(--type-sm-lh, var(--lh-body))", color: "var(--color-text-muted)", margin: "2px 0 0" }}>
                    {role}
                  </p>
                  <p style={{ fontSize: "var(--type-sm, var(--fs-meta))", lineHeight: "var(--type-sm-lh, 1.5)", color: "var(--color-text-secondary)", margin: "8px 0 0", maxWidth: "52ch", textAlign: "left" }}>
                    {description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── 5. Organizations (identical system & copy to default /about) ── */}
        <section className="about-d-section about-d-section--last">
          <SectionHeading>Organizations</SectionHeading>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {ORGS.map((org) => {
              const { name, role } = org;
              const href = "href" in org ? org.href : undefined;
              const nameStyle: CSSProperties = {
                fontSize: "var(--fs-body)",
                color: "var(--color-text-primary)",
                margin: 0,
                minWidth: 0,
                flex: 1,
              };
              const linkStyle: CSSProperties = {
                ...nameStyle,
                flex: "0 1 auto",
                width: "fit-content",
              };
              return (
                <div
                  key={name}
                  className="about-org-item"
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    justifyContent: "space-between",
                    gap: 16,
                    padding: "16px 0",
                  }}
                >
                  {href ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="nav-link about-link"
                      style={linkStyle}
                    >
                      {name}
                    </a>
                  ) : (
                    <p style={nameStyle}>{name}</p>
                  )}
                  <p style={{ fontSize: "var(--fs-sm)", lineHeight: "var(--type-sm-lh, var(--lh-body))", color: "var(--color-text-muted)", margin: 0, textAlign: "right" }}>
                    {role}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
