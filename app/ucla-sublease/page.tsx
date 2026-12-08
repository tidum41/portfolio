import React, { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import dynamic from "next/dynamic";
import { preload } from "react-dom";
import { SmileySad, UsersThree, ChatCircleText } from "@phosphor-icons/react/dist/ssr";
import { ScrollReveal } from "@/components/ScrollReveal";
import ProgressiveChunk from "@/components/ProgressiveChunk";
import CaseStudyBody from "@/components/CaseStudyBody";
import ProcessFlowDiagram from "@/components/ProcessFlowDiagram";
import ProblemPosts from "@/components/ProblemPosts";
import ReviewSources from "@/components/ReviewSources";
import TrustLedger from "@/components/TrustLedger";
import CompetitorGap from "@/components/CompetitorGap";
import DecisionBasis from "@/components/DecisionBasis";
import ReviewIteration from "@/components/ReviewIteration";
import ListingSteps from "@/components/ListingSteps";
import CaseStudyOpen from "@/components/CaseStudyOpen";
import CaseStudyPager from "@/components/CaseStudyPager";
import { getCaseStudy } from "@/lib/sanity/queries";
import type { CompRow as CompRowData, TocItem, PhonePos } from "@/lib/sanity/queries";
import { CASE_STUDY_LCP } from "@/lib/caseStudyNav";
import { SITE_URL } from "@/lib/site";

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
    <section id={id} aria-labelledby={`${id}-heading`} className={noReveal ? undefined : "cs-below-fold"} style={{ scrollMarginTop: 120, paddingBottom: "var(--section-pb)", marginBottom: "var(--section-gap)" }}>
      {inner}
    </section>
  );
}

function SectionLabel({ children, as: Tag = "p", className, id }: { children: React.ReactNode; as?: "p" | "h2"; className?: string; id?: string }) {
  return (
    <Tag id={id} className={className} style={{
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

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={`${id}-heading`} style={{
      overflowWrap: "break-word",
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

// Fallback colors only (the icons render in --color-text-3): slate for the
// research method counts, dusty rose for stress.
const STAT_ICON_META: Record<string, { Icon: React.ComponentType<{ size?: number; weight?: "thin" | "light" | "regular" | "bold" | "fill" | "duotone"; style?: React.CSSProperties; "aria-hidden"?: boolean }>; color: string }> = {
  "60":  { Icon: UsersThree,     color: "#8A94A6" }, // students surveyed
  "12":  { Icon: ChatCircleText, color: "#8A94A6" }, // interviews
  "75%": { Icon: SmileySad,      color: "#C4899A" }, // dusty rose — stress / frustration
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

function PainPoint({ lead, text }: { lead: string; text: string }) {
  return (
    <div style={{ display: "flex", gap: 12, alignItems: "flex-start", maxWidth: "var(--measure, none)" }}>
      <XIcon />
      <p style={{ fontSize: "var(--fs-body)", lineHeight: "var(--lh-body)", letterSpacing: "var(--ls-body)", color: "var(--color-text-secondary)", margin: 0, fontWeight: 400 }}>
        <span style={{ fontFamily: "var(--font-sans-medium)", fontWeight: 500, color: "var(--color-text-primary)" }}>{lead}</span>{" "}
        {text}
      </p>
    </div>
  );
}

// Solution: four stills taken with ffmpeg from public/solution.mp4 at 2.2s,
// 4.5s, 22s and 29.6s (public/images/ucla-sublease/solution-*.jpg).
const SOLUTION_MOMENTS = [
  { key: "browse",  label: "Browse listings in structured format" },
  { key: "filter",  label: "Filter by quarter" },
  { key: "reviews", label: "Read community reviews" },
  { key: "message", label: "Message lister in app" },
];

function SolutionMoments() {
  return (
    <figure className="cs-figure">
      <ol className="cs-moments">
        {SOLUTION_MOMENTS.map((m, i) => (
          <li key={m.key} className="cs-moment">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/images/ucla-sublease/solution-${m.key}.jpg`} alt={`BruinLease screen: ${m.label.toLowerCase()}`} width={496} height={1080} loading="lazy" decoding="async" />
            <p className="cs-moment-label"><span className="cs-moment-n">{i + 1}</span>{m.label}</p>
          </li>
        ))}
      </ol>
    </figure>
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

function CardBox({ src, alt, label, position, muted }: { src?: string; alt: string; label: string; position?: "left" | "middle" | "right"; muted?: boolean }) {
  const radius = position === "left"
    ? "var(--radius-card) 0 0 var(--radius-card)"
    : position === "right"
    ? "0 var(--radius-card) var(--radius-card) 0"
    : "0";
  const dims = sanityImgDims(src);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-15)" }}>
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
      <p className={muted ? "cs-version-label cs-version-label--muted" : "cs-version-label"}>{label}</p>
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

// ── Page copy ─────────────────────────────────────────────────────────────────
// Story copy for this page lives here and wins over Sanity text fields.
// Sanity still supplies media (problem image, card images, phone clips and
// phone positions). Hero fields are unchanged.

const FB = {
  tocItems: [
    { _key: "t1", id: "problem",    label: "Problem"      },
    { _key: "t2", id: "research",   label: "Research"     },
    { _key: "t3", id: "process",    label: "Flow"         },
    { _key: "t4", id: "solution",   label: "Solution"     },
    { _key: "t5", id: "decision-1", label: "Quarters, not dates" },
    { _key: "t6", id: "decision-2", label: "One card format" },
    { _key: "t7", id: "decision-3", label: "Vetting before messaging" },
    { _key: "t8", id: "decision-4", label: "Listing in steps" },
    { _key: "t9", id: "reflection", label: "Reflection"   },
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
};

const STORY = {
  problemLabel: "Problem",
  problemHeading: "UCLA students need subleases, but the listings are scattered across apps not built for them",
  problemBody: "Entering my third year, I needed summer housing for my first time outside a dorm. After two weeks of Reddit threads and texts from friends, I found a place, and I knew I got lucky. Asking around, everyone had the same story.",
  painPoints: [
    { lead: "No standard format.", text: "Pricing, dates and room details are buried or missing, forcing constant back-and-forth." },
    { lead: "Scattered across apps.", text: "Students jump between Facebook groups, Reddit, Instagram and word of mouth." },
    { lead: "No way to verify trust.", text: "Messaging strangers on informal channels makes a high-stakes move feel risky." },
  ],
  researchLabel: "Research",
  researchHeading: "In our survey of 60 UCLA students, seekers didn't trust listings, and listers couldn't tell why nobody replied",
  researchBody: "My story turned out to be less unique than I thought.",
  stats: [
    { _key: "s1", value: "60",  label: "UCLA students surveyed" },
    { _key: "s2", value: "12",  label: "interviews with seekers and renters" },
    { _key: "s3", value: "75%", label: "rated subleasing as highly stressful, even before trying it" },
  ],
  processLabel: "Before and after",
  processHeading: "BruinLease moves the whole search into one app",
  processBasis: {
    stat: "70%",
    statLabel: "messaged listings on at least 3 platforms before finding a sublease",
    reason: "Every extra platform was another inbox and another post format to decode, so search, vetting and messaging belong in one app.",
    source: "Survey of 60 UCLA students",
  },
  solutionLabel: "Solution",
  solutionHeading: "The same flow in the app, from search to first message",
  quartersLabel: "Decision 1",
  quartersHeading: "Filtering by academic quarter instead of date ranges, since students plan by the quarter",
  quartersLead: "Students sublet around study abroad, internships and breaks, so they think in quarters, not calendar dates.",
  quartersBody: "Tapping a quarter fills UCLA's exact move-in and move-out dates, and listers tag quarters too, so both sides match on the same unit.",
  quartersBasis: {
    reason: "Manual date entry sent seekers to the academic calendar before they could search. Students plan by the quarter, so a quarter should be one tap.",
    source: "Surfaced in our survey of 60 UCLA students",
  },
  cardLabel: "Decision 2",
  cardHeading: "One card format ends the back-and-forth over basics",
  cardLead: "The card is the first look at every listing, so fixing its structure cuts comparison effort.",
  cardBasis: {
    stat: "12",
    statLabel: "interviews with seekers and renters",
    reason: "Students knew the area, not the street, so distance from campus sits beside every address. Seekers compare listings side by side, so every card answers the same questions in the same spot.",
  },
  cardVersionLabels: ["Condensed", "Expanded", "Final"],
  cardCompCol1: [
    { _key: "c1a", type: "right",   text: "Fast to scan" },
    { _key: "c1b", type: "wrong",   text: "Photo too small to judge the room" },
    { _key: "c1c", type: "wrong",   text: "More cards, less reading per card" },
  ] as CompRowData[],
  cardCompCol2: [
    { _key: "c2a", type: "neutral", text: "Clear hierarchy, but rent sits under the tags" },
    { _key: "c2b", type: "neutral", text: "Fewer listings per screen" },
    { _key: "c2c", type: "right",   text: "Full room photo" },
  ] as CompRowData[],
  cardCompCol3: [
    { _key: "c3a", type: "right",   text: "Price on the photo, read first" },
    { _key: "c3b", type: "right",   text: "Address and distance on one line" },
    { _key: "c3c", type: "right",   text: "Verified UCLA student badge" },
  ] as CompRowData[],
  trustLabel: "Decision 3",
  trustHeading: "Seekers can vet the lister and the building before they message anyone",
  trustLead: "Every account uses a ucla.edu email, so the lister is a UCLA student.",
  trustBody: "For the building, I prototyped an agent-sifted lookup that matches Yelp, Bruinwalk (a student-run UCLA site) and Reddit reviews to each address, which no competitor in our audit offered.",
  trustBasis: {
    stat: "83%",
    statLabel: "said trust and clear listing info mattered most",
    reason: "Trust came first, so the listing answers who is subletting and what the building is like before anyone has to message.",
    source: "Survey of 60 UCLA students",
  },
  trustAltLabel: "Write reviews in BruinLease",
  trustChosenLabel: "Bring in existing reviews",
  trustOutcomeLead: "Imported reviews won because they work on day one.",
  trustOutcomeBody: "Native reviews can layer on later, on the same address key, once BruinLease has its own tenants.",
  flowLabel: "Decision 4",
  flowHeading: "Listers get a stepped form instead of one long page",
  flowLead: "Every listing needs the same upfront details so seekers don't have to ask.",
  flowBody: "I built a one-page form and a five-step version to A/B test later. Steps won because they split required basics from optional amenities and end on a live card preview; one page is faster to jump around in, and steps are harder to leave and resume.",
  flowBasis: {
    reason: "Listers couldn't tell why nobody replied. Making the basics required answers a seeker's first questions before they decide to message.",
    source: "Surfaced in our survey of 60 UCLA students",
  },
  flowLabels: ["One page", "Stepped"],
  flowNextLabel: "Listing check-up",
  flowNextBody: "Appears only when a listing has no messages. Each row is a basic the listing left empty, so the lister sees what a seeker would otherwise have to ask.",
  reflectionLabel: "Reflection",
  reflectionItems: [
    { _key: "r1", heading: "Verification works if scaled", body: "Right now every account requires a ucla.edu email, so every listing is verified by default. The badge still reassures new seekers, and becomes essential if we ever open BruinLease to landlords or non-UCLA listers." },
    { _key: "r2", heading: "Minimalist doesn't mean boring", body: "Putting clarity first left the UI flatter than I wanted, with looser hierarchy. Adding subtle depth and texture would make it feel more like a finished product than a prototype." },
    { _key: "r3", heading: "Prototyping real time closed the feedback loop", body: "Prototyping in code with Claude Code surfaced interaction issues faster than static mocks, letting me tune micro-interactions directly in the browser despite a smaller coding background next to design engineers and PMs." },
    { _key: "r4", heading: "What I'd measure next", body: "Next, I would measure time-to-match between listers and seekers and pinpoint where the listing flow adds friction with a larger group of students." },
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

  // Sanity supplies media only; every text field comes from STORY.
  const media = {
    problemImage:           undefined as string | undefined,
    decision1CardInitial:   undefined as string | undefined,
    decision1CardCondensed: undefined as string | undefined,
    decision1CardFinal:     undefined as string | undefined,
    ueTestingVideo:         undefined as string | undefined,
    d2PhonePos:             undefined as PhonePos | undefined,
    solutionPhonePos:       undefined as PhonePos | undefined,
    ...Object.fromEntries(Object.entries(raw).filter(([, v]) => v != null && v !== "")),
  };
  const cs = { ...media, ...STORY };

  return (
    <>
          <article className="cs-bl-article" style={{ minWidth: 0 }}>

            {/* ── Problem ──────────────────────────────────────────────── */}
            <Section id="problem" noReveal>
              <SectionLabel>{cs.problemLabel}</SectionLabel>
              <H2 id="problem">{cs.problemHeading}</H2>
              <Body>{cs.problemBody}</Body>

              <ProblemPosts fullSrc={cs.problemImage} />

              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {cs.painPoints.map(({ lead, text }) => <PainPoint key={lead} lead={lead} text={text} />)}
              </div>
            </Section>

            {/* ── Research ─────────────────────────────────────────────── */}
            <ProgressiveChunk step={1}>
            <Section id="research">
              <SectionLabel>{cs.researchLabel}</SectionLabel>
              <H2 id="research">{cs.researchHeading}</H2>
              <Body>{cs.researchBody}</Body>

              <div className="cs-stats-row" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, margin: "24px 0 0" }}>
                {cs.stats.map(({ _key, value, label }) => (
                  <Stat key={_key} value={value} label={label} />
                ))}
              </div>

              <CompetitorGap />
            </Section>

            {/* ── Before and after (TOC "Flow"; id kept as #process) ──── */}
            <Section id="process">
              <SectionLabel>{cs.processLabel}</SectionLabel>
              <H2 id="process">{cs.processHeading}</H2>
              <ProcessFlowDiagram />
              <DecisionBasis {...cs.processBasis} />
            </Section>
            </ProgressiveChunk>

            {/* ── Solution ─────────────────────────────────────────────── */}
            <ProgressiveChunk step={5}>
            <Section id="solution">
              <SectionLabel>{cs.solutionLabel}</SectionLabel>
              <H2 id="solution">{cs.solutionHeading}</H2>
              <SolutionMoments />
            </Section>

            {/* ── Decision 1: quarters ─────────────────────────────────── */}
            <Section id="decision-1">
              <SectionLabel>{cs.quartersLabel}</SectionLabel>
              <H2 id="decision-1">{cs.quartersHeading}</H2>
              <Body>
                <span className="cs-lead-inline">{cs.quartersLead}</span>{" "}
                {cs.quartersBody}
              </Body>

              <DecisionBasis {...cs.quartersBasis} />

              <figure className="cs-figure">
                <div className="cs-quarter-picker"><QuarterPicker /></div>
              </figure>

              <div className="cs-alt-block">
                <p className="cs-sublabel">Prototype edge case and the next iteration</p>
                <div className="pm-d4-row" style={{ display: "flex", gap: "var(--space-3)", justifyContent: "center", alignItems: "flex-start" }}>
                  <div className="pm-d4-wrap cs-before-after" style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
                    <PhoneMockup
                      imageSrc="/bruinlease/quarters-contained.png"
                      imageAlt="BruinLease prototype filter with Summer 2026 selected showing 1 matching listing under strict date containment"
                      showFrame
                      instanceKey="d1-contained"
                    />
                    <p className="cs-version-label cs-version-label--muted">Prototype: contained dates</p>
                    <p className="cs-phone-note">Prototype data: sublets must sit inside Jun 22 to Sep 11, so 4 of 5 summer listings drop out, such as Jun 10 to Aug 10.</p>
                  </div>
                  <div className="pm-d4-wrap cs-before-after" style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
                    <PhoneMockup
                      imageSrc="/bruinlease/quarters-overlap-coverage.png"
                      imageAlt="Next iteration of the BruinLease quarter filter: 5 listings overlap Summer 2026, each card showing which days of the quarter it covers or misses"
                      showFrame
                      instanceKey="d1-overlap"
                    />
                    <p className="cs-version-label cs-version-label--tagged">
                      <span>Overlap with coverage</span>
                      <span className="cs-tag-explore">Next iteration</span>
                    </p>
                    <p className="cs-phone-note">All 5 overlapping listings stay, sorted by how much of the quarter they cover, and each card names the days it misses.</p>
                  </div>
                </div>
              </div>
            </Section>

            {/* ── Decision 2: card ─────────────────────────────────────── */}
            <Section id="decision-2">
              <SectionLabel>{cs.cardLabel}</SectionLabel>
              <H2 id="decision-2">{cs.cardHeading}</H2>
              <Body>
                <span className="cs-lead-inline">{cs.cardLead}</span>
              </Body>

              <DecisionBasis {...cs.cardBasis} />

              {/* Each column owns its image + comparison points so mobile stacking
                  keeps comparisons under the matching caption instead of dumping
                  all text after all images. */}
              <figure className="cs-figure">
                <div className="cs-d1-columns" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 0 }}>
                  {[
                    { src: cs.decision1CardInitial,   alt: "Condensed listing card", label: cs.cardVersionLabels[0], position: "left" as const,   col: cs.cardCompCol1 },
                    { src: cs.decision1CardCondensed, alt: "Expanded listing card",  label: cs.cardVersionLabels[1], position: "middle" as const, col: cs.cardCompCol2 },
                    { src: cs.decision1CardFinal,     alt: "Final listing card",     label: cs.cardVersionLabels[2], position: "right" as const,  col: cs.cardCompCol3 },
                  ].map(({ src, alt, label, position, col }) => (
                    <div key={label} className="cs-d1-column" style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
                      <CardBox src={src} alt={alt} label={label} position={position} muted={position !== "right"} />
                      <div className="cs-d1-comp-col" style={{ display: "flex", flexDirection: "column", gap: 8, paddingRight: 12 }}>
                        {col.map((row) => <CompRow key={row._key} type={row.type} text={row.text} />)}
                      </div>
                    </div>
                  ))}
                </div>
              </figure>

            </Section>

            {/* ── Decision 3: trust ───────────────────────────────────────────── */}
            <Section id="decision-3">
              <SectionLabel>{cs.trustLabel}</SectionLabel>
              <H2 id="decision-3">{cs.trustHeading}</H2>
              <Body>
                <span className="cs-lead-inline">{cs.trustLead}</span>{" "}
                {cs.trustBody}
              </Body>

              <DecisionBasis {...cs.trustBasis} />

              <figure className="cs-figure">
                <ReviewSources />
              </figure>

              <div className="cs-alt-block">
                <div className="pm-d4-row" style={{ display: "flex", gap: "var(--space-3)", justifyContent: "center", alignItems: "flex-start" }}>
                  <div className="pm-d4-wrap cs-before-after" style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
                    <PhoneMockup
                      imageSrc="/bruinlease/trust-native-reviews-alt.png"
                      imageAlt="Alternative built in the prototype: a Reviews section on a listing for 10982 Roebling Ave with 0 reviews and a form to rate the building, pick the quarter lived there and tag what stood out"
                      showFrame
                      reserveButtonSpace={!!cs.ueTestingVideo}
                      instanceKey="d3-native"
                    />
                    <p className="cs-version-label cs-version-label--muted cs-version-label--tagged">
                      <span>{cs.trustAltLabel}</span>
                      <span className="cs-tag-explore">Alternative I considered</span>
                    </p>
                  </div>
                  {cs.ueTestingVideo && (
                    <div className="pm-d4-wrap cs-before-after" style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
                      <PhoneMockup
                        videoSrc={cs.ueTestingVideo}
                        showFrame
                        instanceKey="d2"
                        {...pp(cs.d2PhonePos)}
                      />
                      <p className="cs-version-label">{cs.trustChosenLabel}</p>
                    </div>
                  )}
                </div>
                <ReviewIteration />
                <Body style={{ marginTop: "var(--space-3)" }}>
                  <span className="cs-lead-inline">{cs.trustOutcomeLead}</span>{" "}
                  {cs.trustOutcomeBody}
                </Body>
              </div>

              <TrustLedger />
            </Section>

            {/* ── Decision 4 ───────────────────────────────────────────── */}
            <Section id="decision-4">
              <SectionLabel>{cs.flowLabel}</SectionLabel>
              <H2 id="decision-4">{cs.flowHeading}</H2>
              <Body>
                <span className="cs-lead-inline">{cs.flowLead}</span>{" "}
                {cs.flowBody}
              </Body>

              <DecisionBasis {...cs.flowBasis} />
              <ListingSteps />

              <figure className="cs-figure">
                <div className="pm-d4-row" style={{ display: "flex", gap: "var(--space-3)", justifyContent: "center", alignItems: "flex-start" }}>
                  <div className="pm-d4-wrap cs-before-after" style={{ display: "flex", flexDirection: "column", gap: "var(--space-15)" }}>
                    <PhoneMockup
                      videoSrc="/bruinlease/listing-one-page-2026.mp4"
                      showFrame
                      instanceKey="d4-before"
                    />
                    <p className="cs-version-label cs-version-label--muted">{cs.flowLabels[0]}</p>
                  </div>
                  <div className="pm-d4-wrap cs-before-after" style={{ display: "flex", flexDirection: "column", gap: "var(--space-15)" }}>
                    <PhoneMockup
                      videoSrc="/bruinlease/listing-stepped-2026.mp4"
                      showFrame
                      instanceKey="d4-after"
                    />
                    <p className="cs-version-label">{cs.flowLabels[1]}</p>
                  </div>
                </div>
              </figure>

              <div className="cs-alt-block cs-next-row">
                <div className="pm-d4-wrap cs-before-after">
                  <PhoneMockup
                    imageSrc="/bruinlease/listing-checkup-next.png"
                    imageAlt="Next iteration: My Listings with a check-up on a listing that has no messages, listing three gaps: only 1 photo, parking not answered, no verified badge"
                    showFrame
                    instanceKey="d4-next"
                  />
                </div>
                <div className="cs-next-copy">
                  <p className="cs-version-label cs-version-label--tagged">
                    <span>{cs.flowNextLabel}</span>
                    <span className="cs-tag-explore">Next iteration</span>
                  </p>
                  <p className="cs-phone-note">{cs.flowNextBody}</p>
                </div>
              </div>
            </Section>

            {/* ── Reflection ───────────────────────────────────────────── */}
            <Section id="reflection">
              {/* Unlike every other section, Reflection has no separate long-form
                  H2 heading — this label is the section's only heading-level
                  text, so it renders as a real <h2> to own the <h3>s below
                  (they'd otherwise read as children of the prior section's H2). */}
              <SectionLabel as="h2" id="reflection-heading" className="cs-reflection-heading">{cs.reflectionLabel}</SectionLabel>
              <div className="reflection-grid" style={{ marginTop: 8 }}>
                {cs.reflectionItems.map(({ _key, heading, body }) => (
                  <div key={_key} className="jv-learn__item">
                    <h3 className="jv-learn__lead">{heading}</h3>
                    <p className="jv-learn__body">{body}</p>
                  </div>
                ))}
              </div>
            </Section>
            </ProgressiveChunk>

          </article>
    </>
  );
}
