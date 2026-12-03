"use client";

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import {
  ABOUT_BIO,
  ABOUT_EDITORIAL_ROWS,
  EXPERIENCE,
  SOCIALS,
} from "@/lib/about";
import { ENTRANCE_DEFAULTS } from "@/lib/motion";
import { AboutHalftoneSocial } from "@/components/about/AboutHalftoneSocial";
import { AboutPhotoRow } from "@/components/about/AboutPhotoRow";
import { AboutMusicPlayer } from "@/components/about/AboutMusicPlayer";

/** Compositor fade-up for the top rail. Resting opacity is 1. */
const ABOUT_HERO_STEPS = 4;
const ABOUT_ENTER_MS = Math.round(
  Math.min(
    ENTRANCE_DEFAULTS.stagger,
    ENTRANCE_DEFAULTS.maxSpread / (ABOUT_HERO_STEPS - 1),
  ) * 1000,
);
const enterMs = (step: number) => ABOUT_ENTER_MS * step;

function Enter({
  delay = 0,
  children,
  style,
  playEnter,
  enterEpoch,
}: {
  delay?: number;
  children: ReactNode;
  style?: CSSProperties;
  playEnter: boolean;
  enterEpoch: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Finished CSS animations do not restart on the same node. Remove → reflow
  // → add on each non-Back About arrival so keep-alive visits still enter.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.classList.remove("ps3-enter");
    if (!playEnter) return;
    void el.offsetWidth;
    el.classList.add("ps3-enter");
  }, [playEnter, enterEpoch]);

  return (
    <div
      ref={ref}
      className={playEnter ? "ps3-enter" : undefined}
      style={
        playEnter
          ? { ...style, ["--ps3-enter-delay" as string]: `${delay}ms` }
          : style
      }
    >
      {children}
    </div>
  );
}

const VISIBLE_EXPERIENCE = EXPERIENCE.filter((e) => !("hidden" in e && e.hidden));

export default function AboutPageContent({
  visible = true,
  playEnter = false,
  enterEpoch = 0,
}: {
  visible?: boolean;
  playEnter?: boolean;
  enterEpoch?: number;
}) {
  return (
    <div className="about-ed">
      {/* 1. Upper editorial band: sticky bio rail + 3 numbered photo-and-note rows */}
      <section className="about-ed-upper" aria-label="Introduction and highlights">
        <aside className="about-ed-bio-rail">
          <Enter playEnter={playEnter} enterEpoch={enterEpoch} delay={enterMs(0)}>
            <h1 className="about-ed-title">Hello, I&apos;m Mudit</h1>
          </Enter>

          <Enter playEnter={playEnter} enterEpoch={enterEpoch} delay={enterMs(1)}>
            <p className="about-ed-sub">Cognitive Science &amp; Computing at UCLA</p>
          </Enter>

          <Enter playEnter={playEnter} enterEpoch={enterEpoch} delay={enterMs(2)}>
            <p className="about-ed-bio">{ABOUT_BIO}</p>
          </Enter>

          <Enter playEnter={playEnter} enterEpoch={enterEpoch} delay={enterMs(3)}>
            <nav className="about-ed-socials" aria-label="Social links">
              {SOCIALS.map((item) => (
                <AboutHalftoneSocial key={item.label} item={item} />
              ))}
            </nav>
          </Enter>
        </aside>

        <div className="about-ed-rows">
          {ABOUT_EDITORIAL_ROWS.map((row, idx) => (
            <AboutPhotoRow key={row.index} row={row} priority={visible && idx === 0} />
          ))}
        </div>
      </section>

      {/* 2. Music (Direction E) — aligned to the Col 5 photo axis */}
      <AboutMusicPlayer visible={visible} />

      {/* 3. Experience — numbered editorial rows aligned to the same 12-col grid */}
      <section className="about-ed-experience" aria-labelledby="about-experience-heading">
        <h2 id="about-experience-heading" className="about-ed-h2 about-ed-exp-heading">
          Experience
        </h2>

        <ol className="about-ed-exp-list">
          {VISIBLE_EXPERIENCE.map((exp, idx) => {
            const num = `[${String(idx + 1).padStart(2, "0")}]`;
            const href = "href" in exp ? exp.href : undefined;
            return (
              <li key={exp.company} className="about-ed-exp-row">
                <span className="about-ed-index about-ed-exp-index" aria-hidden="true">
                  {num}
                </span>

                <div className="about-ed-exp-company-col">
                  <div className="about-ed-exp-head">
                    <span className="about-ed-exp-company">
                      {href ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="about-ed-inline-link"
                        >
                          {exp.company}
                        </a>
                      ) : (
                        exp.company
                      )}
                    </span>
                    <span className="about-ed-exp-dates about-ed-exp-dates--mobile">
                      {exp.dates}
                    </span>
                  </div>
                  <p className="about-ed-exp-role">{exp.role}</p>
                </div>

                <p className="about-ed-exp-desc">{exp.description}</p>

                <span className="about-ed-exp-dates about-ed-exp-dates--desktop">
                  {exp.dates}
                </span>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
