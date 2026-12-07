"use client";

import {
  ABOUT_DIRS_ACTIVE,
  ABOUT_DIRS_BIO,
  ABOUT_DIRS_EXPERIENCE,
  ABOUT_DIRS_PHOTOS,
  ABOUT_DIRS_SOCIALS,
  ABOUT_DIRS_TRACKS,
  type AboutDirsDirection,
  type AboutDirsLook,
} from "@/lib/aboutDirs";

function CameraIcon() {
  return (
    <svg className="ad-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M8 8.5h1.4l1-1.5h3.2l1 1.5H16a2 2 0 0 1 2 2v6.2a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-6.2a2 2 0 0 1 2-2Z" />
      <circle cx="12" cy="13.2" r="2.2" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg className="ad-glyph" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M8.4 5.8v12.4L18.2 12 8.4 5.8Z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg className="ad-glyph" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <rect x="7.2" y="6" width="3.2" height="12" rx="0.4" />
      <rect x="13.6" y="6" width="3.2" height="12" rx="0.4" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg className="ad-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M7 7l10 10M17 7 7 17" />
    </svg>
  );
}

function Transport({ playing, variant }: { playing: boolean; variant: "sq" | "dots" }) {
  return (
    <div className={variant === "dots" ? "ad-xmb-transport" : "ad-disc-transport"}>
      <span className="ad-ctrl" aria-hidden>{playing ? <PauseIcon /> : <PlayIcon />}</span>
      <span className="ad-time">{playing ? "0:42" : "0:00"}</span>
      {variant === "dots" ? (
        <div className="ad-dot-scrubber" aria-hidden>
          <div className="ad-dot-track"><div className="ad-dot-played" /></div>
        </div>
      ) : (
        <div className="ad-sq-scrubber" aria-hidden>
          <div className="ad-sq-rail">
            <div className="ad-sq-fill" />
            <div className="ad-sq-head" />
          </div>
        </div>
      )}
      <span className="ad-time ad-time--rem">{playing ? "-1:47" : "0:00"}</span>
      <span className="ad-ctrl ad-ctrl--muted" aria-hidden><CloseIcon /></span>
    </div>
  );
}

function PlayerA({ look }: { look: AboutDirsLook }) {
  const active = ABOUT_DIRS_TRACKS[ABOUT_DIRS_ACTIVE];
  const playing = look === "playing";
  return (
    <div className="ad-xmb" style={{ ["--cover-tint" as string]: active.tint }}>
      <div className="ad-xmb-silk" aria-hidden />
      <div className="ad-xmb-content">
        <div className="ad-xmb-axis-wrap">
          <div className="ad-xmb-axis">
            {ABOUT_DIRS_TRACKS.map((tr, i) => (
              <div key={tr.n} className="ad-xmb-node" data-active={i === ABOUT_DIRS_ACTIVE ? "true" : "false"}>
                <div className="ad-xmb-cover">
                  <div className="ad-xmb-frame">
                    <img src={tr.cover} alt="" />
                  </div>
                </div>
                <div className="ad-xmb-anchor" />
              </div>
            ))}
          </div>
        </div>
        <div className="ad-xmb-sub">
          <div>
            <h3 className="ad-xmb-now-title">{active.title}</h3>
            <p className="ad-now-artist">{active.artist}</p>
            {active.photographed ? (
              <div className="ad-cam" style={{ marginTop: 8, justifyContent: "flex-start", gap: 8 }}>
                <CameraIcon />
              </div>
            ) : null}
            <Transport playing={playing} variant="dots" />
          </div>
          <div className="ad-xmb-index">
            {ABOUT_DIRS_TRACKS.map((tr, i) => (
              <div key={tr.n} className="ad-xmb-row" data-active={i === ABOUT_DIRS_ACTIVE ? "true" : "false"}>
                <span className="ad-xmb-sq" />
                <span className="ad-row-num">{tr.n}</span>
                <span>
                  <span className="ad-xmb-row-title">{tr.title}</span>
                  <span className="ad-xmb-row-artist">{tr.artist}</span>
                </span>
                <span className="ad-cam">{tr.photographed ? <CameraIcon /> : null}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function PlayerB({ look }: { look: AboutDirsLook }) {
  const active = ABOUT_DIRS_TRACKS[ABOUT_DIRS_ACTIVE];
  const playing = look === "playing";
  const tocTop = 8 + ABOUT_DIRS_ACTIVE * 38 + 18;
  return (
    <div className="ad-disc-layout" style={{ ["--cover-tint" as string]: active.tint }}>
      <div>
        <div className="ad-disc-stage">
          <div className="ad-disc-platter" aria-hidden />
          <div className="ad-disc-sleeve">
            <img src={active.cover} alt={`${active.title} by ${active.artist}`} />
          </div>
        </div>
        <div className="ad-disc-meta">
          <h3 className="ad-now-title">{active.title}</h3>
          <p className="ad-now-artist">{active.artist}</p>
        </div>
        <Transport playing={playing} variant="sq" />
      </div>
      <div className="ad-disc-list-wrap">
        <div className="ad-toc-sq" style={{ top: tocTop }} />
        <div className="ad-disc-list">
          {ABOUT_DIRS_TRACKS.map((tr, i) => (
            <div key={tr.n} className="ad-disc-row" data-active={i === ABOUT_DIRS_ACTIVE ? "true" : "false"}>
              <span className="ad-row-num">{tr.n}</span>
              <span className="ad-disc-row-title">{tr.title}</span>
              <span className="ad-disc-row-artist">{tr.artist}</span>
              <span className="ad-cam">{tr.photographed ? <CameraIcon /> : null}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PlayerC({ look }: { look: AboutDirsLook }) {
  const active = ABOUT_DIRS_TRACKS[ABOUT_DIRS_ACTIVE];
  const playing = look === "playing";
  return (
    <div className="ad-ttp-layout">
      <div className="ad-ttp-sheet">
        <div className="ad-ttp-grid">
          {ABOUT_DIRS_TRACKS.map((tr, i) => (
            <div key={tr.n} className="ad-ttp-tile" data-active={i === ABOUT_DIRS_ACTIVE ? "true" : "false"}>
              <img src={tr.cover} alt="" />
            </div>
          ))}
        </div>
      </div>
      <div>
        <p className="ad-ttp-helper">Type a number, title, or artist.</p>
        <p className="ad-ttp-line">
          <span>{active.title}</span>
          <span className="ad-ttp-line-artist">{active.artist}</span>
        </p>
        <div className="ad-ttp-transport">
          <span className="ad-ctrl" aria-hidden>{playing ? <PauseIcon /> : <PlayIcon />}</span>
          <span className="ad-time">{playing ? "0:42" : "0:00"}</span>
          <div className="ad-sq-scrubber" aria-hidden>
            <div className="ad-sq-rail">
              <div className="ad-sq-fill" />
              <div className="ad-sq-head" />
            </div>
          </div>
          <span className="ad-time ad-time--rem">{playing ? "-1:47" : "0:00"}</span>
          <span className="ad-ctrl ad-ctrl--muted" aria-hidden><CloseIcon /></span>
        </div>
        <div className="ad-ttp-list">
          {ABOUT_DIRS_TRACKS.map((tr, i) => (
            <div key={tr.n} className="ad-ttp-row" data-active={i === ABOUT_DIRS_ACTIVE ? "true" : "false"}>
              <span className="ad-ttp-sq" />
              <span className="ad-row-num">{tr.n}</span>
              <span className="ad-ttp-row-title">{tr.title}</span>
              <span className="ad-ttp-row-artist">{tr.artist}</span>
              <span className="ad-cam">{tr.photographed ? <CameraIcon /> : null}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AboutDirsMock({
  direction,
  theme,
  look,
  caption,
}: {
  direction: AboutDirsDirection;
  theme: "light" | "dark";
  look: AboutDirsLook;
  caption: boolean;
}) {
  const captionText = caption
    ? ABOUT_DIRS_PHOTOS.find((p) => p.caption)?.caption ?? ""
    : "";
  return (
    <div className="ad-frame-inner" data-theme={theme} data-look={look} data-direction={direction}>
      <div className="ad-shell">
        <header className="ad-nav">
          <nav className="ad-nav-items" aria-label="Primary">
            <span className="ad-nav-word">Work</span>
            <span className="ad-nav-word">Explore</span>
            <span className="ad-nav-word" aria-current="page">About</span>
          </nav>
        </header>
        <main className="ad-main">
          <div className="ad-intro">
            <h1 className="ad-title">Hello, I&apos;m Mudit</h1>
            <p className="ad-sub">Cognitive Science &amp; Computing at UCLA</p>
            <p className="ad-bio">{ABOUT_DIRS_BIO}</p>
            <div className="ad-socials">
              {ABOUT_DIRS_SOCIALS.map((s) => (
                <a
                  key={s.label}
                  className="ad-social"
                  href={s.href}
                  target={s.href.startsWith("http") ? "_blank" : undefined}
                  rel={s.href.startsWith("http") ? "noopener noreferrer" : undefined}
                >
                  {s.label}
                </a>
              ))}
            </div>
          </div>

          <div className="ad-photos">
            <div className="ad-photo-grid">
              {ABOUT_DIRS_PHOTOS.map((photo) => (
                <figure key={photo.src} className="ad-photo-tile">
                  <img src={photo.src} alt={photo.alt} style={{ objectPosition: photo.objectPosition }} />
                </figure>
              ))}
            </div>
            <div className="ad-caption-rail">{captionText}</div>
          </div>

          <section className="ad-music">
            <div className="ad-music-head">
              <h2 className="ad-h2">
                I&apos;m a{" "}
                <a className="ad-ig" href="https://www.instagram.com/archive1.4/" target="_blank" rel="noopener noreferrer">
                  music photographer
                </a>
                , working with my favorite artists and venues.
              </h2>
              <p className="ad-music-sub">Here&apos;s what I&apos;m listening to. 8 of 9 of these artists I&apos;ve photographed.</p>
            </div>
            {direction === "A" ? <PlayerA look={look} /> : direction === "C" ? <PlayerC look={look} /> : <PlayerB look={look} />}
          </section>

          <section className="ad-exp">
            <h2 className="ad-h2">Experience</h2>
            <div className="ad-exp-list">
              {ABOUT_DIRS_EXPERIENCE.map((job) => (
                <div key={job.company} className="ad-exp-row">
                  <div className="ad-exp-co">
                    <a className="ad-exp-company" href={job.href} target="_blank" rel="noopener noreferrer">{job.company}</a>
                    <div className="ad-exp-role">{job.role}</div>
                  </div>
                  <div className="ad-exp-desc">{job.description}</div>
                  <div className="ad-exp-date">{job.dates}</div>
                </div>
              ))}
            </div>
          </section>
        </main>
        <footer className="ad-footer">
          <span className="ad-footer-name">Mudit Mahajan</span>
          <ul className="ad-footer-links">
            {ABOUT_DIRS_SOCIALS.filter((s) => s.label !== "Resume").map((s) => (
              <li key={s.label}>
                <a className="ad-footer-link" href={s.href}>{s.label}</a>
              </li>
            ))}
          </ul>
        </footer>
      </div>
    </div>
  );
}
