import React, { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import dynamic from "next/dynamic";
import { preload } from "react-dom";
import { SmileySad, SealCheck, Chats } from "@phosphor-icons/react/dist/ssr";
import { ScrollReveal } from "@/components/ScrollReveal";
import CaseStudyBody from "@/components/CaseStudyBody";
import ProcessFlowDiagram from "@/components/ProcessFlowDiagram";
import ProblemPosts from "@/components/ProblemPosts";
import ReviewSources from "@/components/ReviewSources";
import TrustLedger from "@/components/TrustLedger";
import CompetitorGap from "@/components/CompetitorGap";
import DecisionBacking from "@/components/DecisionBacking";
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
    <section id={id} aria-labelledby={`${id}-heading`} style={{ scrollMarginTop: 120, paddingBottom: "var(--section-pb)", marginBottom: "var(--section-gap)" }}>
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
  researchHeading: "Seekers didn't trust listings, and listers couldn't tell why nobody replied",
  researchBody: "We surveyed 60 UCLA students and interviewed 12 seekers and renters. My story turned out to be less unique than I thought.",
  stats: [
    { _key: "s1", value: "75%", label: "rated subleasing as highly stressful, even before trying it" },
    { _key: "s2", value: "83%", label: "said trust and clear listing info mattered most" },
    { _key: "s3", value: "70%", label: "messaged listings on at least 3 platforms before finding a sublease" },
  ],
  processLabel: "Before and after",
  processHeading: "BruinLease moves the whole search into one app",
  processBody: "Instead of hopping across social apps and checking every post by hand, students sign up with a UCLA email and handle the whole search in one app.",
  solutionLabel: "Solution",
  solutionHeading: "The same flow in the app, from search to first message",
  solutionBody: "A subleasing app built only for UCLA students, from quarter search to in-app messaging.",
  quartersLabel: "Decision 1",
  quartersHeading: "Filtering by academic quarter instead of date ranges, since students plan by the quarter",
  quartersLead: "Students sublet around study abroad, internships and breaks, not arbitrary calendar windows.",
  quartersBody: "Tapping a quarter fills the exact move-in and move-out dates, and listers pick quarters too so listings match.",
  cardLabel: "Decision 2",
  cardHeading: "One card format ends the back-and-forth over basics",
  cardLead: "The card is the first look at every listing, so fixing its structure cuts comparison effort.",
  cardBody: "Condensed scanned fast but shrank the room photo, and Expanded buried rent under the tags, so the final card keeps a full preview and separates the price.",
  cardVersionLabels: ["Condensed", "Expanded", "Final"],
  cardCompCol1: [
    { _key: "c1a", type: "right",   text: "Compact format for fast-scanning" },
    { _key: "c1b", type: "wrong",   text: "Thumbnail too small for preview" },
    { _key: "c1c", type: "wrong",   text: "More listings, less intentional scan" },
  ] as CompRowData[],
  cardCompCol2: [
    { _key: "c2a", type: "neutral", text: "Larger card provides hierarchy" },
    { _key: "c2b", type: "neutral", text: "Fewer listings, more detail per card" },
    { _key: "c2c", type: "right",   text: "Preview image visible + carousel" },
  ] as CompRowData[],
  cardCompCol3: [
    { _key: "c3a", type: "right",   text: "Refined hierarchy with price separate" },
    { _key: "c3b", type: "right",   text: "Location on one line" },
    { _key: "c3c", type: "right",   text: "Verified student indicator" },
  ] as CompRowData[],
  cardInsightsLabel: "What the research changed on the final card",
  cardInsights: [
    "Price sits in a pill on the photo, ahead of the title",
    "In our interviews, students didn't know where certain addresses were, only the general area and its distance from campus, so the card shows distance beside the address",
  ],
  trustLabel: "Decision 3",
  trustHeading: "Seekers can vet the lister and the building before they message anyone",
  trustLead: "83% of surveyed students said trust and clear listing info mattered most.",
  trustBody: "Every account uses a ucla.edu email to confirm the lister is a UCLA student. For the building, I designed an agent-sifted lookup matching Yelp, Bruinwalk (a student-run UCLA site) and Reddit reviews to each address, which no competitor in our audit offered.",
  flowLabel: "Decision 4",
  flowHeading: "Listers get a stepped form instead of one long page",
  flowLead: "Every listing needs the same upfront details so seekers don't have to ask.",
  flowBody: "I built both a one-page form and a five-step wizard to A/B test later, and chose the stepped version to separate required basics from optional amenities and end on a live card preview.",
  flowLabels: ["One page", "Stepped"],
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
    oldFlowVideo:           undefined as string | undefined,
    decision1Video:         undefined as string | undefined,
    d2PhonePos:             undefined as PhonePos | undefined,
    d3BeforePhonePos:       undefined as PhonePos | undefined,
    d3AfterPhonePos:        undefined as PhonePos | undefined,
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
              <Body>{cs.processBody}</Body>
              <ProcessFlowDiagram />
            </Section>

            {/* ── Solution ─────────────────────────────────────────────── */}
            <Section id="solution">
              <SectionLabel>{cs.solutionLabel}</SectionLabel>
              <H2 id="solution">{cs.solutionHeading}</H2>
              <Body>{cs.solutionBody}</Body>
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

              <DecisionBacking
                steps={[
                  { title: "Mixed post dates", sub: "Buried in prose or missing", tone: "pain" },
                  { title: "Academic landmarks", sub: "Students plan and recall by term" },
                  { title: "Quarter chips + dates", sub: "One tap fills exact UCLA dates", tone: "gain" },
                ]}
                note="Alternate (date pickers only): left out as the default because manual date entry forced seekers to check the UCLA academic calendar before searching."
                basisLead="Basis:"
                sources={[
                  { label: "Dai, Milkman & Riis 2014", href: "https://doi.org/10.1287/mnsc.2014.1901" },
                  { label: "Kurbat, Shevell & Rips 1998", href: "https://doi.org/10.3758/BF03201161" },
                  { label: "NN/g", href: "https://www.nngroup.com/articles/ten-usability-heuristics/" },
                ]}
              />

              <figure className="cs-figure">
                <div className="cs-quarter-picker"><QuarterPicker /></div>
              </figure>

              <div className="cs-alt-block">
                <p className="cs-sublabel">Prototype edge case and an overlap exploration</p>
                <div className="pm-d4-row" style={{ display: "flex", gap: "var(--space-3)", justifyContent: "center", alignItems: "flex-start" }}>
                  <div className="pm-d4-wrap cs-before-after" style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
                    <PhoneMockup
                      imageSrc="/bruinlease/quarters-contained.png"
                      imageAlt="BruinLease prototype filter with Summer 2026 selected showing 1 matching listing under strict date containment"
                      showFrame
                      instanceKey="d1-contained"
                    />
                    <p className="cs-version-label cs-version-label--muted">Prototype: contained dates</p>
                    <p className="cs-phone-note">Requires sublets to sit inside Jun 22 to Sep 11, dropping 4 of 5 summer listings such as Jun 10 to Aug 10.</p>
                  </div>
                  <div className="pm-d4-wrap cs-before-after" style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
                    <PhoneMockup
                      imageSrc="/bruinlease/quarters-overlap-exploration.png"
                      imageAlt="Exploration of BruinLease quarter filter with overlap matching toggled on, returning all 5 summer listings"
                      showFrame
                      instanceKey="d1-overlap"
                    />
                    <p className="cs-version-label cs-version-label--tagged">
                      <span>Overlap match</span>
                      <span className="cs-tag-explore">Exploration</span>
                    </p>
                    <p className="cs-phone-note">Includes sublets overlapping the quarter window so all 5 summer listings stay visible.</p>
                  </div>
                </div>
              </div>
            </Section>

            {/* ── Decision 2: card ─────────────────────────────────────── */}
            <Section id="decision-2">
              <SectionLabel>{cs.cardLabel}</SectionLabel>
              <H2 id="decision-2">{cs.cardHeading}</H2>
              <Body>
                <span className="cs-lead-inline">{cs.cardLead}</span>{" "}
                {cs.cardBody}
              </Body>

              <DecisionBacking
                steps={[
                  { title: "Unstructured posts", sub: "Fields shift or vanish per listing", tone: "pain" },
                  { title: "Option complexity", sub: "Inconsistent attributes slow scanning" },
                  { title: "Fixed scan order", sub: "Photo + price, distance, trust, dates", tone: "gain" },
                ]}
                basisLead="Basis: 83% prioritized clear listing info and trust; choice overload grows with option complexity:"
                sources={[
                  { label: "Chernev, Böckenholt & Goodman 2015", href: "https://doi.org/10.1016/j.jcps.2014.08.002" },
                ]}
              />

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

              <p className="cs-sublabel">
                {cs.cardInsightsLabel}
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {cs.cardInsights.map((point, i) => (
                  <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-start", width: "90%", maxWidth: "var(--measure, none)" }}>
                    <span style={{ color: "var(--color-text-secondary)", fontSize: "var(--type-base, var(--fs-lg))", lineHeight: "var(--type-base-lh, 1)", marginTop: "var(--space-0, 3px)", flexShrink: 0 }}>•</span>
                    <p style={{ fontSize: "var(--type-base, var(--fs-meta))", lineHeight: "var(--lh-body)", letterSpacing: "var(--ls-body)", color: "var(--color-text-secondary)", margin: 0 }}>{point}</p>
                  </div>
                ))}
              </div>
            </Section>

            {/* ── Decision 3: trust ───────────────────────────────────────────── */}
            <Section id="decision-3">
              <SectionLabel>{cs.trustLabel}</SectionLabel>
              <H2 id="decision-3">{cs.trustHeading}</H2>
              <Body>
                <span className="cs-lead-inline">{cs.trustLead}</span>{" "}
                {cs.trustBody}
              </Body>

              <DecisionBacking
                steps={[
                  { title: "Two unknowns", sub: "Unknown lister + unknown building", tone: "pain" },
                  { title: "Upfront signals", sub: "ucla.edu gate + outside reviews" },
                  { title: "Message with context", sub: "Both checks clear before first chat", tone: "gain" },
                ]}
                note="Why not in-app star ratings alone: peer ratings skew positive and reciprocal, and a new student marketplace starts with zero history."
                basisLead="Basis:"
                sources={[
                  { label: "Akerlof 1970", href: "https://doi.org/10.2307/1879431" },
                  { label: "Pavlou & Gefen 2004", href: "https://doi.org/10.1287/isre.1040.0015" },
                  { label: "Resnick & Zeckhauser 2002", href: "https://doi.org/10.1016/S0278-0984(02)11030-3" },
                ]}
              />

              <figure className="cs-figure">
                <ReviewSources />
                <div className="pm-d4-row" style={{ display: "flex", gap: "var(--space-3)", justifyContent: "center", alignItems: "flex-start", marginTop: "var(--space-3)" }}>
                  <div className="pm-d4-wrap cs-before-after" style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
                    <PhoneMockup
                      imageSrc="/bruinlease/trust-ucla-gate.png"
                      imageAlt="BruinLease sign-in rejecting student@gmail.com and requiring a ucla.edu email address"
                      showFrame
                      instanceKey="d3-gate"
                    />
                    <p className="cs-version-label">Lister check: ucla.edu gate</p>
                    <p className="cs-phone-note">Non-UCLA emails are blocked at sign-in with an inline error.</p>
                  </div>
                  {cs.ueTestingVideo && (
                    <div className="pm-d4-wrap cs-before-after" style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
                      <PhoneMockup
                        videoSrc={cs.ueTestingVideo}
                        showFrame
                        instanceKey="d2"
                        {...pp(cs.d2PhonePos)}
                      />
                      <p className="cs-version-label">Building check: Community Insights</p>
                      <p className="cs-phone-note">Unfiltered Reddit, Bruinwalk and Yelp posts linked to originals.</p>
                    </div>
                  )}
                </div>
              </figure>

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

              <DecisionBacking
                compact
                steps={[
                  { index: "1", title: "Photos & title" },
                  { index: "2", title: "Location & quarters" },
                  { index: "3", title: "Room & rent" },
                  { index: "4", title: "Amenities", sub: "Optional" },
                  { index: "5", title: "Preview & post", tone: "gain" },
                ]}
                note="Alternate (One page): faster to jump between fields, but stacks 14+ inputs on one mobile screen. Trade-off of stepped: wizards are harder to leave and resume, so I would A/B test both."
                basisLead="Basis:"
                sources={[
                  { label: "Sweller 1988", href: "https://doi.org/10.1207/s15516709cog1202_4" },
                  { label: "Nielsen 2006", href: "https://www.nngroup.com/articles/progressive-disclosure/" },
                  { label: "Budiu 2017", href: "https://www.nngroup.com/articles/wizards/" },
                ]}
              />

              {(cs.oldFlowVideo || cs.decision1Video) && (
                <figure className="cs-figure">
                  <div className="pm-d4-row" style={{ display: "flex", gap: "var(--space-3)", justifyContent: "center", alignItems: "flex-start" }}>
                    {cs.oldFlowVideo && (
                      <div className="pm-d4-wrap cs-before-after" style={{ display: "flex", flexDirection: "column", gap: "var(--space-15)" }}>
                        <PhoneMockup
                          videoSrc={cs.oldFlowVideo}
                          showFrame
                          instanceKey="d4-before"
                          {...pp(cs.d3BeforePhonePos)}
                        />
                        <p className="cs-version-label cs-version-label--muted">{cs.flowLabels[0]}</p>
                      </div>
                    )}
                    {cs.decision1Video && (
                      <div className="pm-d4-wrap cs-before-after" style={{ display: "flex", flexDirection: "column", gap: "var(--space-15)" }}>
                        <PhoneMockup
                          videoSrc={cs.decision1Video}
                          showFrame
                          instanceKey="d4-after"
                          {...pp(cs.d3AfterPhonePos)}
                        />
                        <p className="cs-version-label">{cs.flowLabels[1]}</p>
                      </div>
                    )}
                  </div>
                </figure>
              )}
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

          </article>
    </>
  );
}
