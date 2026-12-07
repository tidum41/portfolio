"use client";

import "./AboutDirectionD.css";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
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
  ABOUT_D_SHELF,
  ABOUT_D_TRACKS,
  ARCHIVE_IG_URL,
  type AboutDShelfKind,
} from "@/lib/aboutDirectionD";

const PS3Silk = dynamic(() => import("@/components/PS3Silk"), { ssr: false });

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "0:00";
  const s = Math.floor(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function CameraMark({ size = 13 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M8 8.5h1.4l1-1.5h3.2l1 1.5H16a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2Z" />
      <circle cx="12" cy="13.2" r="2.2" />
    </svg>
  );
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

/** Small system-native halftone specimens for the four "Things I'm into" cards.
 *  Pure CSS/SVG, 0.25s ease on hover/focus/tap, static under prefers-reduced-motion. */
function ShelfSpecimen({ kind }: { kind: AboutDShelfKind }) {
  if (kind === "keyboards") {
    return (
      <div className="about-d-spec about-d-spec--keys" aria-hidden>
        {(["s", "v", "i", "z"] as const).map((ch, idx) => (
          <span
            key={ch}
            className="about-d-keycap"
            style={{ ["--key-i" as string]: idx }}
          >
            {ch}
          </span>
        ))}
      </div>
    );
  }

  if (kind === "photography") {
    return (
      <div className="about-d-spec about-d-spec--finder" aria-hidden>
        <svg width="44" height="30" viewBox="0 0 44 30" fill="none">
          <g className="about-d-finder-outer" stroke="currentColor" strokeWidth="1.25">
            <path d="M2 8V2h6M36 2h6v6M42 22v6h-6M8 28H2v-6" />
          </g>
          <g className="about-d-finder-inner" stroke="currentColor" strokeWidth="1.1">
            <path d="M16 11h3M25 11h3M16 19h3M25 19h3" />
            <circle cx="22" cy="15" r="2.2" fill="currentColor" stroke="none" />
          </g>
        </svg>
      </div>
    );
  }

  if (kind === "cooking") {
    return (
      <div className="about-d-spec about-d-spec--cook" aria-hidden>
        <div className="about-d-steam">
          <span className="about-d-steam-col about-d-steam-col--1" />
          <span className="about-d-steam-col about-d-steam-col--2" />
          <span className="about-d-steam-col about-d-steam-col--3" />
        </div>
        <div className="about-d-bowl" />
      </div>
    );
  }

  return (
    <div className="about-d-spec about-d-spec--eq" aria-hidden>
      {[0.45, 0.82, 0.62, 0.95, 0.52].map((h, i) => (
        <span
          key={i}
          className="about-d-eq-bar"
          style={{
            ["--eq-rest" as string]: h,
            ["--eq-i" as string]: i,
          }}
        />
      ))}
    </div>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="about-d-h2">{children}</h2>;
}

export default function AboutDirectionD({ visible = true }: { visible?: boolean }) {
  // Active hovered / focused / tapped photo for the story rail & touch toggle
  const [hoveredPhotoId, setHoveredPhotoId] = useState<string | null>(null);
  const [tappedPhotoId, setTappedPhotoId] = useState<string | null>(null);
  const [activeShelf, setActiveShelf] = useState<AboutDShelfKind | null>(null);

  // Music state — silent by default; plays only on explicit click.
  const [selectedIdx, setSelectedIdx] = useState(3); // Jupiter (The Marías)
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Track site light/dark theme so PS3Silk's halftone dots read clearly in both.
  const [isDark, setIsDark] = useState(true);
  useEffect(() => {
    const sync = () => {
      setIsDark(document.documentElement.getAttribute("data-theme") !== "light");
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

  const ensureAudio = () => {
    if (!audioRef.current) {
      const a = new Audio();
      a.preload = "none";
      a.addEventListener("timeupdate", () => {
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
  };

  const playTrackAt = (idx: number) => {
    const track = ABOUT_D_TRACKS[idx];
    if (!track) return;
    const a = ensureAudio();
    const same = idx === selectedIdx && a.src.endsWith(encodeURI(track.audioUrl));
    if (same && !a.paused) {
      a.pause();
      setIsPlaying(false);
      return;
    }
    setSelectedIdx(idx);
    if (!same) {
      a.src = track.audioUrl;
      setCurrentTime(0);
      setProgress(0);
      setDuration(0);
    }
    void a.play().then(
      () => setIsPlaying(true),
      () => setIsPlaying(false),
    );
  };

  const togglePlay = () => playTrackAt(selectedIdx);

  const activePhoto =
    ABOUT_D_PHOTOS.find((p) => p.id === (hoveredPhotoId ?? tappedPhotoId)) ?? null;

  // Dark mode uses crisp light silk dots (#EDEDEC); light mode uses the site's
  // accent tone (#9590C2) multiplied onto the light surface so dots stay legible
  // without breaking PS3Silk's max(rgb) luminance threshold.
  const silkColor = isDark ? "#EDEDEC" : "#9590C2";
  const silkIntensity = isDark ? 0.2 : 0.28;

  return (
    <div className="about-d-page">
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

        {/* ── 2. Contact Sheet: Halftoned at rest -> full colour + story on hover/tap ── */}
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
                  aria-label={`${photo.alt}. ${photo.place}, ${photo.date}. ${photo.story}`}
                  onMouseEnter={() => setHoveredPhotoId(photo.id)}
                  onMouseLeave={() =>
                    setHoveredPhotoId((cur) => (cur === photo.id ? null : cur))
                  }
                  onFocus={() => setHoveredPhotoId(photo.id)}
                  onBlur={() =>
                    setHoveredPhotoId((cur) => (cur === photo.id ? null : cur))
                  }
                  onClick={() =>
                    setTappedPhotoId((cur) => (cur === photo.id ? null : photo.id))
                  }
                >
                  {/* Full-colour layer underneath */}
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    className="about-d-img-color"
                    style={{ objectPosition: photo.objectPosition }}
                    loading="eager"
                    decoding="async"
                  />
                  {/* Resting halftone layer: monochrome + 3.5px dot screen; fades out via opacity */}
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

                  {/* Subtle always-present story index indicator */}
                  <span className="about-d-frame-tag" aria-hidden>
                    <span className="about-d-frame-pip" />
                    {photo.index}
                  </span>

                  {/* Caption revealed on hover / focus / tap */}
                  <span className="about-d-photo-cap" aria-hidden>
                    <span className="about-d-photo-meta">
                      {photo.place} · {photo.date}
                    </span>
                    <span className="about-d-photo-story">{photo.story}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="about-d-photo-rail" aria-live="polite">
            {activePhoto ? (
              <>
                <span className="about-d-rail-index">
                  {activePhoto.index} / {String(ABOUT_D_PHOTOS.length).padStart(2, "0")}
                </span>
                <span className="about-d-rail-copy">
                  {activePhoto.place} · {activePhoto.date} · {activePhoto.story}
                </span>
              </>
            ) : (
              <span className="about-d-rail-hint">
                {String(ABOUT_D_PHOTOS.length).padStart(2, "0")} frames · Hover or tap a frame for colour and notes
              </span>
            )}
          </div>
        </section>

        {/* ── 3. Music & Concerts on the live PS3 silk halftone pattern ── */}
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

          <div className="about-d-music-stage">
            {/* Reused PS3Silk WebGL2 halftone pattern: static eased cursor lens, no ripples */}
            <div className="about-d-silk-host" aria-hidden>
              <PS3Silk
                mode="section"
                active={visible}
                yOffset={0}
                intensity={silkIntensity}
                waveColor={silkColor}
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
              <div className="about-d-album-grid" role="list" aria-label="Favorite albums">
                {ABOUT_D_TRACKS.map((track, idx) => {
                  const selected = idx === selectedIdx;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      role="listitem"
                      className="about-d-album"
                      data-selected={selected ? "true" : undefined}
                      data-playing={selected && isPlaying ? "true" : undefined}
                      aria-pressed={selected && isPlaying}
                      aria-label={`${track.title} by ${track.artist}${track.photographed ? ", photographed by Mudit" : ""}`}
                      onClick={() => playTrackAt(idx)}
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
                      {track.photographed ? (
                        <span
                          className="about-d-album-cam"
                          title="Photographed by Mudit"
                          aria-hidden
                        >
                          <CameraMark size={12} />
                        </span>
                      ) : null}
                      <span className="about-d-album-label" aria-hidden>
                        <span className="about-d-album-title">{track.title}</span>
                        <span className="about-d-album-artist">{track.artist}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="about-d-transport">
                <button
                  type="button"
                  className="about-d-play-btn hit-min"
                  onClick={togglePlay}
                  aria-label={isPlaying ? `Pause ${activeTrack.title}` : `Play ${activeTrack.title}`}
                >
                  {isPlaying ? <PauseGlyph /> : <PlayGlyph />}
                </button>

                <div className="about-d-track-meta">
                  <span className="about-d-track-title">
                    {activeTrack.title}
                    <span className="about-d-track-artist">, {activeTrack.artist}</span>
                  </span>
                  <div className="about-d-dot-bar" aria-hidden>
                    <div
                      className="about-d-dot-bar-fill"
                      style={{ width: `${Math.round(progress * 100)}%` }}
                    />
                  </div>
                </div>

                <div className="about-d-track-right">
                  {activeTrack.photographed ? (
                    <span className="about-d-photo-note" title="Photographed live by Mudit">
                      <CameraMark size={13} />
                    </span>
                  ) : null}
                  <span className="about-d-time">
                    {formatTime(currentTime)} / {duration ? formatTime(duration) : "0:00"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── 4. Things I'm into: whimsical system-native halftone hover shelf ── */}
        <section className="about-d-section" aria-label="Things I'm into">
          <SectionHeading>Things I&apos;m into</SectionHeading>
          <div className="about-d-shelf">
            {ABOUT_D_SHELF.map((card) => {
              const tapped = activeShelf === card.kind;
              return (
                <article
                  key={card.kind}
                  className="about-d-shelf-card"
                  data-shelf-kind={card.kind}
                  data-active={tapped ? "true" : undefined}
                  tabIndex={0}
                  onClick={(e) => {
                    if ((e.target as HTMLElement).closest("a")) return;
                    setActiveShelf((cur) => (cur === card.kind ? null : card.kind));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      if ((e.target as HTMLElement).closest("a")) return;
                      e.preventDefault();
                      setActiveShelf((cur) => (cur === card.kind ? null : card.kind));
                    }
                  }}
                >
                  <div className="about-d-shelf-top">
                    <div className="about-d-shelf-head">
                      <h3 className="about-d-shelf-title">{card.title}</h3>
                      <p className="about-d-shelf-meta">{card.meta}</p>
                    </div>
                    <ShelfSpecimen kind={card.kind} />
                  </div>

                  <p className="about-d-shelf-body">{card.body}</p>

                  <div className="about-d-shelf-foot">
                    <span className="about-d-shelf-note">{card.note}</span>
                    {card.href && card.linkLabel ? (
                      card.external ? (
                        <a
                          href={card.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="about-d-ig about-d-shelf-link"
                        >
                          {card.linkLabel}
                        </a>
                      ) : (
                        <Link href={card.href} className="nav-link about-link about-d-shelf-link">
                          {card.linkLabel}
                        </Link>
                      )
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* ── 5. Experience (identical system & copy to default /about) ── */}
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

        {/* ── 6. Organizations (identical system & copy to default /about) ── */}
        <section className="about-d-section">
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
