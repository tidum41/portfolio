"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import dynamic from "next/dynamic";
import CopyEmail from "@/components/CopyEmail";
import BentoHero from "@/components/BentoHero";

const CDPlayer = dynamic(() => import("@/components/CDPlayer"), { ssr: false });
// Preview-only About directions (?about=d, ?about=e, ?about=f, ?about=g). Never fetched on default /about.
const AboutDirectionD = dynamic(() => import("@/components/AboutDirectionD"), { ssr: false });
const AboutDirectionE = dynamic(() => import("@/components/AboutDirectionE"), { ssr: false });
const AboutDirectionF = dynamic(() => import("@/components/AboutDirectionF"), { ssr: false });
const AboutDirectionG = dynamic(() => import("@/components/AboutDirectionG"), { ssr: false });
const AboutDirectionH = dynamic(() => import("@/components/AboutDirectionH"), { ssr: false });

/** Below-the-fold CDPlayer: reserves exact slot height (zero CLS) and mounts
 *  when approaching the viewport so ~900 KB of album art + dnd-kit never
 *  compete with About's hero LCP or hydration TBT. */
function LazyCDPlayer({ active }: { active: boolean }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (mounted || !active) return;
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setMounted(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setMounted(true);
          io.disconnect();
        }
      },
      { rootMargin: "350px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [mounted, active]);

  return (
    <div ref={hostRef} style={{ marginTop: 16, minHeight: 520, width: "100%" }}>
      {mounted ? <CDPlayer active={active} style={{ minHeight: 520 }} variant="about" /> : null}
    </div>
  );
}
import { ScrollReveal, StaggerReveal, StaggerItem } from "@/components/ScrollReveal";
import {
  ABOUT_BIO,
  ABOUT_INTERESTS,
  EXPERIENCE,
  ORGS,
  SOCIALS,
} from "@/lib/about";
import { ENTRANCE_DEFAULTS } from "@/lib/motion";

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 style={{
      fontFamily: "var(--font-page-title)",
      fontSize: "var(--fs-h2)",
      fontWeight: 400,
      lineHeight: "var(--lh-h2)",
      letterSpacing: "var(--type-tracking-h2, -0.8px)",
      color: "var(--color-text-primary)",
      margin: "0 0 var(--cs-h2-mb)",
    }}>{children}</h2>
  );
}

/** Compositor fade-up. Resting opacity is 1 — Framer hidden:0 was eating copy. */
const ABOUT_HERO_STEPS = 5;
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
  const lastEpochRef = useRef(enterEpoch);
  // Finished CSS animations do not restart on the same node. Only replay
  // (remove → reflow → add) when enterEpoch advances on a keep-alive return,
  // never on initial mount — restarting on mount caused 6 synchronous forced
  // layouts during hydration and reset above-the-fold copy back to opacity: 0.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!playEnter) {
      el.classList.remove("ps3-enter");
      lastEpochRef.current = enterEpoch;
      return;
    }
    if (enterEpoch === lastEpochRef.current) return;
    lastEpochRef.current = enterEpoch;
    el.classList.remove("ps3-enter");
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

export default function AboutPageContent({
  visible = true,
  playEnter = false,
  enterEpoch = 0,
}: {
  visible?: boolean;
  playEnter?: boolean;
  enterEpoch?: number;
}) {
  // Read ?about=d|e|f|g|h client-side after mount (no useSearchParams, zero hydration
  // mismatch, zero effect on default /about).
  const [aboutVariant, setAboutVariant] = useState<"default" | "d" | "e" | "f" | "g" | "h">("default");

  useEffect(() => {
    const readParam = () => {
      const v = new URLSearchParams(window.location.search).get("about")?.toLowerCase();
      setAboutVariant(
        v === "d" ? "d" : v === "e" ? "e" : v === "f" ? "f" : v === "g" ? "g" : v === "h" ? "h" : "default",
      );
    };
    readParam();
    window.addEventListener("popstate", readParam);
    return () => window.removeEventListener("popstate", readParam);
  }, [visible]);

  if (aboutVariant === "d") {
    return <AboutDirectionD visible={visible} />;
  }
  if (aboutVariant === "e") {
    return <AboutDirectionE visible={visible} />;
  }
  if (aboutVariant === "f") {
    return <AboutDirectionF visible={visible} />;
  }
  if (aboutVariant === "g") {
    return <AboutDirectionG visible={visible} />;
  }
  if (aboutVariant === "h") {
    return <AboutDirectionH visible={visible} />;
  }

  return (
    <div style={{ paddingInline: "var(--page-px)", paddingTop: "var(--space-5)", paddingBottom: "var(--space-9)" }}>
      <div style={{ fontFamily: "var(--font-sans)", maxWidth: "var(--content-max-w)", marginInline: "auto" }}>
        <div style={{ marginBottom: "var(--space-7)" }}>
          <div className="about-hero">
            <div className="about-hero-bio">
              <Enter playEnter={playEnter} enterEpoch={enterEpoch} delay={enterMs(0)}>
                <h1 style={{
                  fontFamily: "var(--font-page-title)",
                  fontSize: "var(--type-title, var(--fs-h2))",
                  fontWeight: 400,
                  lineHeight: "var(--type-title-lh, var(--lh-h2))",
                  letterSpacing: "var(--type-tracking-title, -0.8px)",
                  color: "var(--color-text-primary)",
                  margin: "0 0 var(--space-2)",
                }}>Hello, I&apos;m Mudit</h1>
              </Enter>

              <Enter playEnter={playEnter} enterEpoch={enterEpoch} delay={enterMs(1)}>
                <p style={{
                  fontSize: "var(--fs-meta)",
                  lineHeight: "var(--lh-meta)",
                  color: "var(--color-text-muted)",
                  margin: "0 0 var(--ds-about-para-gap, 24px)",
                }}>Cognitive Science &amp; Computing at UCLA</p>
              </Enter>

              <Enter playEnter={playEnter} enterEpoch={enterEpoch} delay={enterMs(2)}>
                <p style={{
                  fontSize: "var(--fs-body)",
                  lineHeight: "var(--lh-body)",
                  letterSpacing: "var(--ls-body)",
                  color: "var(--color-text-secondary)",
                  margin: "0 0 var(--ds-about-para-gap, 32px)",
                  textWrap: "pretty",
                }}>
                  {ABOUT_BIO}
                </p>
              </Enter>

              <Enter playEnter={playEnter} enterEpoch={enterEpoch} delay={enterMs(3)}>
                <p style={{
                  fontSize: "var(--fs-body)",
                  lineHeight: "var(--lh-body)",
                  letterSpacing: "var(--ls-body)",
                  color: "var(--color-text-secondary)",
                  margin: "0 0 4px",
                }}>You can find me</p>
              </Enter>

              <Enter playEnter={playEnter} enterEpoch={enterEpoch} delay={enterMs(4)}>
                <ul style={{
                  fontSize: "var(--fs-body)",
                  lineHeight: "var(--lh-body)",
                  letterSpacing: "var(--ls-body)",
                  color: "var(--color-text-secondary)",
                  margin: 0,
                  paddingLeft: 20,
                  listStyleType: "disc",
                }} className="about-list">
                  {ABOUT_INTERESTS.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </Enter>
            </div>

            <div className="about-hero-bento-col">
              <Enter playEnter={playEnter} enterEpoch={enterEpoch} delay={enterMs(1)} style={{ marginBottom: "var(--space-05, 5px)" }}>
                <BentoHero
                  featured={{ src: "/images/about/bento-large.jpg", alt: "Mudit in London" }}
                  top={{ src: "/images/about/bento-top-right.webp", alt: "Getty Villa courtyard" }}
                  bottom={{ src: "/images/about/bento-bottom-right.avif", alt: "Sitting by a window" }}
                  priority={visible}
                />
              </Enter>

              <nav aria-label="Social links" style={{
                display: "flex",
                justifyContent: "center",
                gap: 24,
              }}>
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
            </div>
          </div>
        </div>

        <ScrollReveal>
          <section style={{ marginBottom: "var(--space-7)" }}>
            <SectionLabel>Favorite Albums</SectionLabel>
            <LazyCDPlayer active={visible} />
          </section>
        </ScrollReveal>

        <section style={{ marginBottom: "var(--space-7)" }}>
          <ScrollReveal><SectionLabel>Experience</SectionLabel></ScrollReveal>
          <StaggerReveal style={{ display: "flex", flexDirection: "column" }}>
            {EXPERIENCE.filter((e) => !("hidden" in e && e.hidden)).map((exp) => {
              const { company, role, dates, description } = exp;
              const href = "href" in exp ? exp.href : undefined;
              return (
                <StaggerItem key={company} className="about-exp-item" style={{ padding: "20px 0" }}>
                  <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 16 }}>
                    <p style={{ fontSize: "var(--fs-body)", fontWeight: 500, color: "var(--color-text-primary)", margin: 0, minWidth: 0 }}>
                      {href ? (
                        <a href={href} target="_blank" rel="noopener noreferrer" className="nav-link about-link" style={{ color: "inherit" }}>{company}</a>
                      ) : company}
                    </p>
                    <p style={{ fontSize: "var(--fs-sm)", lineHeight: "var(--type-sm-lh, var(--lh-body))", color: "var(--color-text-muted)", margin: 0, flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>{dates}</p>
                  </div>
                  <p className="about-exp-role" style={{ fontSize: "var(--fs-sm)", lineHeight: "var(--type-sm-lh, var(--lh-body))", color: "var(--color-text-muted)", margin: "2px 0 0" }}>{role}</p>
                  <p style={{ fontSize: "var(--type-sm, var(--fs-meta))", lineHeight: "var(--type-sm-lh, 1.5)", color: "var(--color-text-secondary)", margin: "8px 0 0", maxWidth: "52ch", textAlign: "left" }}>{description}</p>
                </StaggerItem>
              );
            })}
          </StaggerReveal>
        </section>

        <section style={{ marginBottom: "var(--space-7)" }}>
          <ScrollReveal><SectionLabel>Organizations</SectionLabel></ScrollReveal>
          <StaggerReveal style={{ display: "flex", flexDirection: "column" }}>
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
              // Size the anchor to its text so focus/hit box and underline hug the glyphs.
              const linkStyle: CSSProperties = { ...nameStyle, flex: "0 1 auto", width: "fit-content" };
              return (
              <StaggerItem key={name} className="about-org-item" style={{
                display: "flex",
                alignItems: "baseline",
                justifyContent: "space-between",
                gap: 16,
                padding: "16px 0",
              }}>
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
                <p style={{ fontSize: "var(--fs-sm)", lineHeight: "var(--type-sm-lh, var(--lh-body))", color: "var(--color-text-muted)", margin: 0, textAlign: "right" }}>{role}</p>
              </StaggerItem>
              );
            })}
          </StaggerReveal>
        </section>
      </div>
    </div>
  );
}
