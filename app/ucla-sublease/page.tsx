import React, { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import dynamic from "next/dynamic";
import { preload } from "react-dom";
import { SmileySad, SealCheck, Chats } from "@phosphor-icons/react/dist/ssr";
import { ScrollReveal } from "@/components/ScrollReveal";
import ProgressiveChunk from "@/components/ProgressiveChunk";
import CaseStudyBody from "@/components/CaseStudyBody";
import CaseStudyFigure from "@/components/CaseStudyFigure";
import CaseStudyOpen from "@/components/CaseStudyOpen";
import CaseStudyPager from "@/components/CaseStudyPager";
import { getCaseStudy } from "@/lib/sanity/queries";
import type { CompRow as CompRowData, TocItem, PhonePos } from "@/lib/sanity/queries";
import { CASE_STUDY_LCP } from "@/lib/caseStudyNav";
import { SITE_URL } from "@/lib/site";
import { CASE_STUDY_MEDIA_SIZES } from "@/lib/caseStudyLayout";

/** Day-long ISR fallback; Sanity webhook busts tagged caches on edit. */
export const revalidate = 86400;

export const metadata: Metadata = {
  title: "BruinLease",
  description:
    "BruinLease case study — simplifying UCLA subleasing with quarter-based search, verified students, and clearer listings.",
  alternates: { canonical: `${SITE_URL}/ucla-sublease` },
  openGraph: {
    title: "BruinLease — Mudit Mahajan",
    description:
      "Product design case study: a UCLA subleasing platform built around how students actually find housing.",
    url: `${SITE_URL}/ucla-sublease`,
  },
};

function pp(pos: PhonePos | undefined) {
  if (!pos) return {};
  const { videoX, videoY, videoScale, insetTop, insetBottom, insetSide, screenRadius } = pos;
  return {
    ...(videoX     != null && { videoX }),
    ...(videoY     != null && { videoY }),
    ...(videoScale != null && { videoScale }),
    ...(insetTop   != null && { insetTop }),
    ...(insetBottom!= null && { insetBottom }),
    ...(insetSide  != null && { insetSide }),
    ...(screenRadius != null && { screenRadius }),
  };
}

const CaseStudyTOC        = dynamic(() => import("@/components/CaseStudyTOC"));
const PhoneMockup         = dynamic(() => import("@/components/PhoneMockup"));
const PhoneMockupDevPanel = dynamic(() => import("@/components/PhoneMockupDevPanel"));
const QuarterPicker       = dynamic(() => import("@/components/QuarterPicker"));
const DevNavigator        = dynamic(() => import("@/components/DevNavigator"));
const COLOR_WRONG   = "var(--color-negative, #C62828)";
const COLOR_RIGHT_HEX = "#2E7D32";
const COLOR_RIGHT   = `var(--color-positive, ${COLOR_RIGHT_HEX})`;
const COLOR_NEUTRAL = "var(--color-text-3, #757575)";

// ── Layout primitives ─────────────────────────────────────────────────────────

// `noReveal` — above-the-fold section (right after the hero, which itself
// skips ScrollReveal): the page-level crossfade already reveals it, so its
// own ScrollReveal would double-fade and read as a flicker.
function Section({ id, children, noReveal = false }: { id: string; children: React.ReactNode; noReveal?: boolean }) {
  const inner = noReveal ? <>{children}</> : <ScrollReveal>{children}</ScrollReveal>;
  return (
    <section id={id} className={noReveal ? undefined : "cs-below-fold"} style={{ scrollMarginTop: 120, paddingBottom: "var(--section-pb)", marginBottom: "var(--section-gap)" }}>
      {inner}
    </section>
  );
}

function SectionLabel({ children, as: Tag = "p", className }: { children: React.ReactNode; as?: "p" | "h2"; className?: string }) {
  return (
    <Tag className={className} style={{
      fontFamily: "var(--font-sans)",
      fontSize: "var(--fs-section-label)",
      fontWeight: 400,
      lineHeight: "var(--type-sm-lh, var(--lh-body))",
      letterSpacing: "var(--type-tracking-none, 0.02em)",
      color: "var(--color-text-tertiary)",
      margin: "0 0 var(--ds-eyebrow-mb, var(--cs-para-gap))",
    }}>
      {children}
    </Tag>
  );
}

function H2({ children }: { children: React.ReactNode }) {
  return (
    <h2 style={{
      fontFamily: "var(--font-sans-medium)",
      fontSize: "var(--fs-h2)",
      fontWeight: "var(--fw-h2)" as React.CSSProperties["fontWeight"],
      lineHeight: "var(--lh-h2)",
      letterSpacing: "var(--ls-h2)",
      color: "var(--color-text-primary)",
      margin: "0 0 var(--cs-h2-mb)",
    }}>
      {children}
    </h2>
  );
}

function Body({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <CaseStudyBody style={style}>{children}</CaseStudyBody>
  );
}

// Colors that sit next to the lilac accent (#9590C2) without competing with it —
// rose for stress, teal for trust, soft amber for outreach across platforms.
const STAT_ICON_META: Record<string, { Icon: React.ComponentType<{ size?: number; weight?: "thin" | "light" | "regular" | "bold" | "fill" | "duotone"; style?: React.CSSProperties; "aria-hidden"?: boolean }>; color: string }> = {
  "75%": { Icon: SmileySad, color: "#C4899A" }, // dusty rose — stress / frustration
  "83%": { Icon: SealCheck, color: "#6FA8A0" }, // soft teal  — trust / safety
  "70%": { Icon: Chats,     color: "#C4A878" }, // soft amber — multi-platform outreach
};

function Stat({ value, label }: { value: string; label: string }) {
  const meta = STAT_ICON_META[value];
  const Icon = meta?.Icon;
  return (
    <div className="cs-stat" style={{ background: "var(--color-surface-1, var(--color-accent-subtle))", borderRadius: "var(--radius-control)", padding: "16px 20px", display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="cs-stat-head" style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {Icon && (
          <span className="cs-stat-icon" style={{ display: "flex", flexShrink: 0, lineHeight: 0, color: `var(--color-text-3, ${meta.color})` }}>
            <Icon size={28} weight="light" style={{ width: "var(--size-stat-icon, 28px)", height: "var(--size-stat-icon, 28px)" }} aria-hidden={true} />
          </span>
        )}
        <p style={{
          fontFamily: "var(--font-sans-medium)",
          fontSize: "var(--fs-stat)",
          fontWeight: 500,
          lineHeight: "var(--type-title-lh, 1)",
          letterSpacing: "var(--type-tracking-title, -0.5px)",
          fontVariantNumeric: "tabular-nums",
          color: "var(--color-text-primary)",
          margin: 0,
        }}>
          {value}
        </p>
      </div>
      <p style={{
        fontSize: "var(--fs-meta)",
        lineHeight: "var(--type-sm-lh, 1.5)",
        color: "var(--color-text-secondary)",
        margin: 0,
      }}>
        {label}
      </p>
    </div>
  );
}

function XIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ flexShrink: 0, marginTop: 4 }}>
      <path d="M2.5 2.5L11.5 11.5M11.5 2.5L2.5 11.5" stroke={COLOR_WRONG} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ flexShrink: 0, marginTop: 4 }}>
      <path d="M2 7L5.5 10.5L12 3.5" stroke={COLOR_RIGHT} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function NeutralIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ flexShrink: 0, marginTop: 4 }}>
      <path d="M2.5 7H11.5" stroke={COLOR_NEUTRAL} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function PainPoint({ text }: { text: string }) {
  return (
    <div style={{ display: "flex", gap: 12, alignItems: "flex-start", maxWidth: "var(--measure, none)" }}>
      <XIcon />
      <p style={{ fontSize: "var(--fs-body)", lineHeight: "var(--lh-body)", letterSpacing: "var(--ls-body)", color: "var(--color-text-secondary)", margin: 0, fontWeight: 400 }}>{text}</p>
    </div>
  );
}

/** Sanity CDN asset URLs embed intrinsic pixel dimensions (`-<w>x<h>.<ext>`). */
function sanityImgDims(url?: string): { width: number; height: number } | null {
  if (!url) return null;
  const m = url.match(/-(\d+)x(\d+)\.[a-z0-9]+(?:[?#]|$)/i);
  if (!m) return null;
  const width = Number(m[1]);
  const height = Number(m[2]);
  return width > 0 && height > 0 ? { width, height } : null;
}

function CardBox({ src, alt, label, position }: { src?: string; alt: string; label: string; position?: "left" | "middle" | "right" }) {
  const radius = position === "left"
    ? "var(--radius-card) 0 0 var(--radius-card)"
    : position === "right"
    ? "0 var(--radius-card) var(--radius-card) 0"
    : "0";
  const dims = sanityImgDims(src);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div className="cs-d1-card-img" style={{ background: "var(--color-placeholder)", borderRadius: radius, overflow: "hidden", minHeight: 160, display: "flex", alignItems: "center", justifyContent: "center" }}>
        {src
          ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt={alt}
              width={dims?.width}
              height={dims?.height}
              loading="lazy"
              decoding="async"
              style={{
                width: "100%",
                height: "auto",
                display: "block",
                objectFit: "cover",
                ...(dims ? { aspectRatio: `${dims.width} / ${dims.height}` } : null),
              }}
            />
          )
          : <div style={{ width: "100%", height: 160, background: "var(--color-border-subtle)" }} />
        }
      </div>
      <p style={{ fontSize: "var(--fs-caption)", fontWeight: "var(--ds-d1-label-fw, 400)" as React.CSSProperties["fontWeight"], lineHeight: "var(--type-sm-lh, var(--lh-body))", color: "var(--color-text-muted)", textAlign: "var(--ds-d1-label-ta, center)" as React.CSSProperties["textAlign"], margin: 0 }}>{label}</p>
    </div>
  );
}

function CompRow({ type, text }: { type: string; text: string }) {
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
      {type === "right"   && <CheckIcon />}
      {type === "wrong"   && <XIcon />}
      {type === "neutral" && <NeutralIcon />}
      <p style={{ fontSize: "var(--fs-sm)", lineHeight: "var(--lh-sm)", color: "var(--color-text-secondary)", margin: 0 }}>{text}</p>
    </div>
  );
}

// ── Static fallbacks ──────────────────────────────────────────────────────────

const FB = {
  tocItems: [
    { _key: "t1", id: "problem",    label: "Problem"           },
    { _key: "t2", id: "research",   label: "Research"          },
    { _key: "t3", id: "process",    label: "Process"           },
    { _key: "t4", id: "decision-1", label: "Design Decision 1" },
    { _key: "t5", id: "decision-2", label: "Design Decision 2" },
    { _key: "t6", id: "decision-3", label: "Design Decision 3" },
    { _key: "t7", id: "decision-4", label: "Design Decision 4" },
    { _key: "t8", id: "solution",   label: "Solution"          },
    { _key: "t9", id: "reflection", label: "Reflection"        },
  ] as TocItem[],
  heroTagline:   "BruinLease, Case Study, 2026",
  heroTitle:     "Simplifying UCLA subleasing",
  heroBg:        "#C6DDF2",
  heroMuxId:     "gEJdc76IbGz8NzGfdRM7v00biDmwgACII24guyZ01tbVU",
  metadata: [
    { _key: "m1", label: "Role", values: ["Product designer and frontend"] },
    { _key: "m2", label: "Timeline", values: ["5 weeks"] },
    {
      _key: "m3",
      label: "Team",
      wide: true,
      values: [
        <>
          <a
            className="cs-person-link"
            href="https://www.linkedin.com/in/krishivharanath/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Krishiv Haranath
          </a>
          {" "}
          <span className="cs-meta-role" style={{ color: "var(--color-text-muted)" }}>PM</span>
        </>,
        <>
          <a
            className="cs-person-link"
            href="https://www.linkedin.com/in/shreya-gorrepati/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Shreya Gorrepati
          </a>
          {" "}
          <span className="cs-meta-role" style={{ color: "var(--color-text-muted)" }}>PMM</span>
        </>,
      ],
    },
    {
      _key: "m4",
      label: "Scope",
      values: ["User research", "Interaction design", "Prototyping", "Frontend development"],
    },
  ],
  problemLabel: "The Problem",
  problemHeading: "UCLA students struggle with subleasing, using platforms that weren't built for it.",
  problemBody: "Entering my third year, I needed summer housing for my first time outside a dorm. 2 weeks of Reddit threads, Facebook groups, and texting friends-of-friends, I found something. I got lucky and I knew it. I asked friends if they found a place, and kept hearing the same story with different details.",
  problemImageCaption: "left to right — Facebook, ULoop, Reddit",
  painPoints: [
    "No standardized apartment info. Posts are inconsistent in pricing, dates, room details, forcing constant back-and-forth just to get basics.",
    "Platform switching is common. Students juggle Facebook groups, Reddit threads, Instagram stories, and word of mouth with little reliability.",
    "Trust is always a concern. Communicating across informal channels with no verification adds anxiety to a process of high importance.",
  ],
  researchLabel: "Research Insights",
  researchHeading: "We surveyed 60 UCLA students across all years and living situations, then conducted 8 interviews with seekers and renters.",
  researchBody: "My subleasing story turned out to be less unique than I thought, deja vu from conversations with friends scrambling to find a last-minute spot. Seekers lacked confidence in listings, going through multiple points of entry. Listers had no idea why people weren't responding.",
  researchBodyPre: "My subleasing story turned out to be less unique than I thought, deja vu from conversations with friends scrambling to find a last-minute spot.",
  researchCallout: "Seekers lacked confidence in listings, going through multiple points of entry. Listers had no idea why people weren't responding.",
  stats: [
    { _key: "s1", value: "75%", label: "rated the subleasing process as highly stressful, even students who hadn't done it yet" },
    { _key: "s2", value: "83%", label: "said trust and clear listing information were their top priorities" },
    { _key: "s3", value: "70%", label: "reached out to listings on at least 3 different platforms before securing a sublease" },
  ],
  processLabel: "Process",
  processHeading: "With under 5 weeks to build, I owned design and prototyping end-to-end.",
  processBody: "With limited capacity for user testing, I prioritized iteration and feedback rounds. Tight constraints shaped my flexible workflow.",
  d1Label: "Design Decision",
  d1Heading: "Condensing apartment info into a standardized format.",
  d1Body: "Based on research insights, I explored card layouts to communicate apartment details without being overwhelming. This is the first interaction with hundreds of listings, so conveying essential info without additional fluff is important.",
  d1CardLabels: ["initial", "condensed", "final"],
  d1CompCol1: [
    { _key: "c1a", type: "right",   text: "Compact format for fast-scanning" },
    { _key: "c1b", type: "wrong",   text: "Thumbnail too small for preview" },
    { _key: "c1c", type: "wrong",   text: "More listings, less intentional scan" },
  ] as CompRowData[],
  d1CompCol2: [
    { _key: "c2a", type: "neutral", text: "Larger card provides hierarchy" },
    { _key: "c2b", type: "neutral", text: "More listings, less intentional scan" },
    { _key: "c2c", type: "right",   text: "Preview image visible + carousel" },
  ] as CompRowData[],
  d1CompCol3: [
    { _key: "c3a", type: "right",   text: "Refined hierarchy with price separate" },
    { _key: "c3b", type: "right",   text: "Location on one line" },
    { _key: "c3c", type: "right",   text: "Verified student indicator" },
  ] as CompRowData[],
  d1Insights: [
    "83% valued trust as their top priority, so a verified student badge on listings and messages, tied to .edu email",
    "Price moved to top left, the first thing eyes notice when scrolling",
    "Students think in distance, not addresses, so showing both together is intuitive",
  ],
  d2Label: "Design Decision",
  d2Heading: "Reviews are sifted and displayed by default.",
  d2Body: "I added an independent layer with aggregated reviews, auto sifted on every listing to provide quick access to otherwise external information. Seekers are able to see real reviews without navigating lengthy forums.",
  d3Label: "Design Decision",
  d3Heading: "The academic calendar is built-in.",
  d3Body: "Subleasing demand follows UCLA's academic calendar, not arbitrary calendar windows. One tap eliminates an initial barrier by filtering date ranges that work for you.",
  d4Label: "Design Decision",
  d4Heading: "Guiding listing creation",
  d4Body: "Creating a listing requires a lot of manual selection. I landed on two listing flows that I would love to A/B test. While both have drawbacks, I landed on the stepped creation as it provides structure that reduces cognitive load by dividing sections.",
  solutionLabel: "Solution",
  solutionHeading: "BruinLease is a dedicated subleasing platform built specifically for UCLA students. Digestible listings, quarter-based search, verified identities, and in-app messaging in one place.",
  solutionBody: "",
  solutionBullets: [
    "Every listing captures the same upfront info, price, room type, distance, bathroom. Students don't need to ask for the bare minimum",
    "Filtering by quarter, verified badges, familiar room terminology built around how UCLA students actually think",
    "Property insights from Reddit and Bruinwalk are matched based on address, so seekers can vet a building before they reach out to a lister",
  ],
  solutionBg: "var(--color-hero-tint)",
  solutionMuxId: "XpkQyhqkEwMLrhDAhNEB2aRWS3wP023sbdbsS2zbY02eg",
  reflectionLabel: "Reflection",
  reflectionItems: [
    { _key: "r1", heading: "Verification works if scaled",                   body: "Verified badges are meaningful callouts, filtering legitimate UCLA students. But right now, our backend only accepts ucla.edu emails. Without opening it to all, the badge adds visual and cognitive noise." },
    { _key: "r2", heading: "Minimalist doesn't mean boring",                 body: "I prioritized information clarity. But the UI ended up flatter than I wanted, resulting in loose hierarchy. More visual texture would make the experience feel less like a prototype and more like a product." },
    { _key: "r3", heading: "Prototyping real time closed the feedback loop", body: "Using Claude Code, I found interaction problems quickly that would have taken longer to work around in Figma. I could refine micro-interactions and visual details through real time code manipulation." },
    { _key: "r4", heading: "If I could do it differently",                   body: "With a bigger time window, I would have run usability tests to measure how long it takes listers to match with leasers, how friction is reduced or added, and feedback from a large user audience to help push iteration." },
  ],
};

// ── Page ──────────────────────────────────────────────────────────────────────

export default function BruinLeasePage() {
  const lcp = CASE_STUDY_LCP["/ucla-sublease"];
  if (lcp) preload(lcp, { as: "image" });

  return (
    <div style={{ fontFamily: "var(--font-sans)" }}>
      {process.env.NODE_ENV === "development" && (
        <>
          <DevNavigator />
          <PhoneMockupDevPanel />
        </>
      )}
      <div className="cs-layout">
        <aside className="cs-aside">
          <CaseStudyTOC
            items={FB.tocItems.map((t) => ({ id: t.id, label: t.label }))}
          />
        </aside>

        <div className="cs-content" style={{ minWidth: 0 }}>
          <CaseStudyOpen
            title={FB.heroTitle}
            metadata={FB.metadata}
            muxPlaybackId={FB.heroMuxId}
            heroBg={FB.heroBg}
            posterWidth={1280}
            posterHeight={1067}
          />
          <Suspense fallback={null}>
            <BruinLeaseContent />
          </Suspense>
          <CaseStudyPager href="/ucla-sublease" />
        </div>
      </div>
    </div>
  );
}

async function BruinLeaseContent() {
  const raw = await getCaseStudy("ucla-sublease").catch(() => ({ slug: "ucla-sublease" }));

  const cs = {
    ...FB,
    problemImage:           undefined as string | undefined,
    decision1CardInitial:   undefined as string | undefined,
    decision1CardCondensed: undefined as string | undefined,
    decision1CardFinal:     undefined as string | undefined,
    homepageComparison:     undefined as string | undefined,
    figmaComparison:        undefined as string | undefined,
    ueTestingVideo:         undefined as string | undefined,
    oldFlowVideo:           undefined as string | undefined,
    decision1Video:         undefined as string | undefined,
    heroPhonePos:           undefined as import("@/lib/sanity/queries").PhonePos | undefined,
    d2PhonePos:             undefined as import("@/lib/sanity/queries").PhonePos | undefined,
    d3BeforePhonePos:       undefined as import("@/lib/sanity/queries").PhonePos | undefined,
    d3AfterPhonePos:        undefined as import("@/lib/sanity/queries").PhonePos | undefined,
    solutionPhonePos:       undefined as import("@/lib/sanity/queries").PhonePos | undefined,
    ...Object.fromEntries(Object.entries(raw).filter(([, v]) => v != null && (Array.isArray(v) ? v.length > 0 : v !== ""))),
  };

  const stats           = (cs.stats         ?? FB.stats);
  const d1CompCol1      = (cs.d1CompCol1    ?? FB.d1CompCol1)    as CompRowData[];
  const d1CompCol2      = (cs.d1CompCol2    ?? FB.d1CompCol2)    as CompRowData[];
  const d1CompCol3      = (cs.d1CompCol3    ?? FB.d1CompCol3)    as CompRowData[];
  const d1CardLabels    = (cs.d1CardLabels  ?? FB.d1CardLabels)  as string[];
  const d1Insights      = (cs.d1Insights    ?? FB.d1Insights)    as string[];
  const painPoints      = (cs.painPoints    ?? FB.painPoints)    as string[];
  const reflectionItems = (cs.reflectionItems ?? FB.reflectionItems);

  return (
    <>
          <article style={{ minWidth: 0 }}>

            {/* ── Problem ──────────────────────────────────────────────── */}
            <Section id="problem" noReveal>
              <SectionLabel>{cs.problemLabel}</SectionLabel>
              <H2>{cs.problemHeading}</H2>
              <Body>{cs.problemBody}</Body>

              {cs.problemImage
                ? (
                  <CaseStudyFigure
                    src={cs.problemImage}
                    alt="Fragmented subleasing platforms"
                    caption={cs.problemImageCaption}
                    fill
                    aspectRatio="16/7"
                    sizes={CASE_STUDY_MEDIA_SIZES}
                  />
                )
                : (
                  <div
                    style={{
                      width: "100%",
                      aspectRatio: "16/7",
                      background: "var(--color-placeholder)",
                      borderRadius: "var(--radius-control)",
                      margin: "24px 0 8px",
                    }}
                  />
                )}

              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {painPoints.map((text, i) => <PainPoint key={i} text={text} />)}
              </div>
            </Section>

            {/* ── Research ─────────────────────────────────────────────── */}
            <ProgressiveChunk step={1}>
            <Section id="research">
              <SectionLabel>{cs.researchLabel}</SectionLabel>
              <H2>{cs.researchHeading}</H2>

              <Body>{cs.researchBodyPre}</Body>

              {/* Stats — 3 individual cards matching ToolCard style */}
              <div className="cs-stats-row" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, margin: "24px 0" }}>
                {stats.map(({ _key, value, label }) => (
                  <Stat key={_key} value={value} label={label} />
                ))}
              </div>

              <Body style={{ fontWeight: 500, color: "var(--color-text-primary)" }}>{cs.researchCallout}</Body>
            </Section>

            {/* ── Process ──────────────────────────────────────────────── */}
            <Section id="process">
              <SectionLabel as="h2" className="cs-reflection-heading">{cs.processLabel}</SectionLabel>
              <ol
                className="grid grid-cols-1 md:grid-cols-3"
                style={{
                  listStyle: "none",
                  padding: 0,
                  margin: "0 0 var(--space-4)",
                  columnGap: "var(--space-4)",
                  rowGap: "var(--space-3)",
                }}
              >
                {[
                  {
                    num: "01",
                    label: "Under 5 weeks to build",
                    body: <>I owned design and prototyping <span style={{ whiteSpace: "nowrap" }}>end-to-end</span>.</>,
                  },
                  {
                    num: "02",
                    label: "Limited capacity for user testing",
                    body: "I prioritized iteration and feedback rounds.",
                  },
                  {
                    num: "03",
                    label: "Tight constraints shaped my flexible workflow.",
                  },
                ].map(({ num, label, body }) => (
                  <li
                    key={num}
                    style={{
                      minWidth: 0,
                      display: "flex",
                      flexDirection: "column",
                      gap: "var(--space-1)",
                    }}
                  >
                    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-05, 4px)" }}>
                      <span
                        aria-hidden="true"
                        style={{
                          fontSize: "var(--fs-caption)",
                          lineHeight: "var(--lh-caption)",
                          letterSpacing: "var(--ls-caption)",
                          fontVariantNumeric: "tabular-nums",
                          color: "var(--color-text-muted)",
                        }}
                      >
                        {num}
                      </span>
                      <h3
                        style={{
                          fontFamily: "var(--font-sans-medium)",
                          fontSize: "var(--fs-lg)",
                          fontWeight: 500,
                          lineHeight: "var(--type-lg-lh, 1.35)",
                          letterSpacing: "var(--type-tracking-none, -0.2px)",
                          color: "var(--color-text-primary)",
                          margin: 0,
                        }}
                      >
                        {label}
                      </h3>
                    </div>
                    {body && (
                      <p
                        style={{
                          fontSize: "var(--fs-body)",
                          fontWeight: 400,
                          lineHeight: "var(--lh-body)",
                          letterSpacing: "var(--ls-body)",
                          color: "var(--color-text-secondary)",
                          margin: 0,
                        }}
                      >
                        {body}
                      </p>
                    )}
                  </li>
                ))}
              </ol>

              {cs.figmaComparison
                ? (
                  <CaseStudyFigure
                    src={cs.figmaComparison}
                    alt="Early layout exploration in Figma"
                    caption="Early layout exploration in Figma"
                    width={1600}
                    height={900}
                  />
                )
                : (
                  <div
                    style={{
                      width: "100%",
                      aspectRatio: "16/9",
                      background: "var(--color-placeholder)",
                      borderRadius: "var(--radius-control)",
                      margin: "24px 0 8px",
                    }}
                  />
                )}
            </Section>
            </ProgressiveChunk>

            {/* ── Decision 1 ───────────────────────────────────────────── */}
            <ProgressiveChunk step={2}>
            <Section id="decision-1">
              <SectionLabel>{cs.d1Label}</SectionLabel>
              <H2>{cs.d1Heading}</H2>
              <Body>{cs.d1Body}</Body>

              {/* Each column owns its image + comparison points so mobile stacking
                  keeps comparisons under the matching caption instead of dumping
                  all text after all images. */}
              <div className="cs-d1-columns" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 0, margin: "28px 0 28px" }}>
                {[
                  { src: cs.decision1CardInitial,   alt: "Initial card",   label: d1CardLabels[0] ?? "initial",   position: "left" as const,   col: d1CompCol1 },
                  { src: cs.decision1CardCondensed, alt: "Condensed card", label: d1CardLabels[1] ?? "condensed", position: "middle" as const, col: d1CompCol2 },
                  { src: cs.decision1CardFinal,     alt: "Final card",     label: d1CardLabels[2] ?? "final",     position: "right" as const,  col: d1CompCol3 },
                ].map(({ src, alt, label, position, col }) => (
                  <div key={label} className="cs-d1-column" style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
                    <CardBox src={src} alt={alt} label={label} position={position} />
                    <div className="cs-d1-comp-col" style={{ display: "flex", flexDirection: "column", gap: 8, paddingRight: 12 }}>
                      {col.map((row) => <CompRow key={row._key} type={row.type} text={row.text} />)}
                    </div>
                  </div>
                ))}
              </div>

              <p style={{ fontSize: "var(--fs-sm)", lineHeight: "var(--type-sm-lh, var(--lh-body))", fontWeight: 500, color: "var(--color-text-tertiary)", margin: "0 0 12px", fontFamily: "var(--font-sans-medium)", letterSpacing: "var(--type-tracking-none, -0.1px)" }}>
                research insights drove key changes
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {d1Insights.map((point, i) => (
                  <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-start", width: "90%", maxWidth: "var(--measure, none)" }}>
                    <span style={{ color: "var(--color-text-secondary)", fontSize: "var(--type-base, var(--fs-lg))", lineHeight: "var(--type-base-lh, 1)", marginTop: "var(--space-0, 3px)", flexShrink: 0 }}>•</span>
                    <p style={{ fontSize: "var(--type-base, var(--fs-meta))", lineHeight: "var(--lh-body)", letterSpacing: "var(--ls-body)", color: "var(--color-text-secondary)", margin: 0 }}>{point}</p>
                  </div>
                ))}
              </div>
            </Section>

            {/* ── Decision 2 ───────────────────────────────────────────── */}
            <Section id="decision-2">
              <SectionLabel>{cs.d2Label}</SectionLabel>
              <H2>{cs.d2Heading}</H2>
              <Body>{cs.d2Body}</Body>
              {cs.ueTestingVideo && (
                <div style={{ display: "flex", justifyContent: "center", margin: "32px 0" }}>
                  <div className="pm-d2-wrap">
                    <PhoneMockup
                      videoSrc={cs.ueTestingVideo}
                      showFrame
                      instanceKey="d2"
                      {...pp(cs.d2PhonePos)}
                    />
                  </div>
                </div>
              )}
            </Section>
            </ProgressiveChunk>

            {/* ── Decision 3 ───────────────────────────────────────────── */}
            <ProgressiveChunk step={3}>
            <Section id="decision-3">
              <SectionLabel>{cs.d3Label}</SectionLabel>
              <H2>{cs.d3Heading}</H2>
              <Body>{cs.d3Body}</Body>

              <div className="cs-quarter-picker" style={{ marginTop: 24 }}><QuarterPicker /></div>
              <p style={{ fontSize: "var(--fs-caption)", lineHeight: "var(--type-sm-lh, var(--lh-body))", color: "var(--color-text-muted)", textAlign: "center", margin: "8px 0 0" }}>
                Selecting a quarter autofills exact move-in and move-out dates.
              </p>
            </Section>
            </ProgressiveChunk>

            {/* ── Decision 4 ───────────────────────────────────────────── */}
            <ProgressiveChunk step={4}>
            <Section id="decision-4">
              <SectionLabel>{cs.d4Label}</SectionLabel>
              <H2>{cs.d4Heading}</H2>
              <Body>{cs.d4Body}</Body>
              {(cs.oldFlowVideo || cs.decision1Video) && (
                <div className="pm-d4-row" style={{ display: "flex", gap: "var(--space-3)", justifyContent: "center", margin: "var(--space-4) 0", alignItems: "flex-start" }}>
                  {cs.oldFlowVideo && (
                    <div className="pm-d4-wrap cs-before-after" style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                      <PhoneMockup
                        videoSrc={cs.oldFlowVideo}
                        showFrame
                        instanceKey="d4-before"
                        {...pp(cs.d3BeforePhonePos)}
                        style={{ border: "2px solid transparent" }}
                      />
                      <p style={{ fontSize: "var(--fs-caption)", lineHeight: "var(--type-sm-lh, var(--lh-body))", color: "var(--color-text-muted)", textAlign: "center", margin: 0 }}>Before</p>
                    </div>
                  )}
                  {cs.decision1Video && (
                    <div className="pm-d4-wrap cs-before-after" style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                      <PhoneMockup
                        videoSrc={cs.decision1Video}
                        showFrame
                        instanceKey="d4-after"
                        {...pp(cs.d3AfterPhonePos)}
                        style={{ background: `var(--ds-after-tint, ${COLOR_RIGHT_HEX}18)`, border: `2px solid ${COLOR_RIGHT}` }}
                      />
                      <p style={{ fontSize: "var(--fs-caption)", lineHeight: "var(--type-sm-lh, var(--lh-body))", color: COLOR_RIGHT, textAlign: "center", margin: 0, fontWeight: 500 }}>After</p>
                    </div>
                  )}
                </div>
              )}
            </Section>
            </ProgressiveChunk>

            {/* ── Solution ─────────────────────────────────────────────── */}
            <ProgressiveChunk step={5}>
            <Section id="solution">
              <SectionLabel>{cs.solutionLabel}</SectionLabel>
              <H2>{cs.solutionHeading}</H2>
              {cs.solutionBody && <Body>{cs.solutionBody}</Body>}
              <div style={{ display: "flex", justifyContent: "center", margin: "32px 0" }}>
                <div className="pm-solution-wrap">
                  <PhoneMockup
                    videoSrc="/solution.mp4"
                    showFrame
                    instanceKey="solution"
                    {...pp(cs.solutionPhonePos)}
                  />
                </div>
              </div>
            </Section>

            {/* ── Reflection ───────────────────────────────────────────── */}
            <Section id="reflection">
              {/* Unlike every other section, Reflection has no separate long-form
                  H2 heading — this label is the section's only heading-level
                  text, so it renders as a real <h2> to own the <h3>s below
                  (they'd otherwise read as children of the prior section's H2). */}
              <SectionLabel as="h2" className="cs-reflection-heading">{cs.reflectionLabel}</SectionLabel>
              <div className="reflection-grid" style={{ marginTop: 8 }}>
                {reflectionItems.map(({ _key, heading, body }) => (
                  <div key={_key}>
                    <h3 style={{
                      fontFamily: "var(--font-sans-medium)",
                      fontSize: "var(--fs-lg)",
                      fontWeight: 500,
                      color: "var(--color-text-primary)",
                      margin: "0 0 8px",
                      lineHeight: "var(--type-lg-lh, 1.35)",
                      letterSpacing: "var(--type-tracking-none, -0.2px)",
                    }}>
                      {heading}
                    </h3>
                    <p style={{ fontSize: "var(--type-base, var(--fs-meta))", lineHeight: "var(--lh-body)", letterSpacing: "var(--ls-body)", color: "var(--color-text-secondary)", margin: 0 }}>
                      {body}
                    </p>
                  </div>
                ))}
              </div>
            </Section>
            </ProgressiveChunk>

          </article>
    </>
  );
}
