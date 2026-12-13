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
import ProcessFlowDiagram from "@/components/ProcessFlowDiagram";
import ReviewAgentPipeline from "@/components/ReviewAgentPipeline";
import PhoneNudge from "@/components/PhoneNudge";
import PainTiles from "@/components/PainTiles";
import QuarterCalendarDiagram from "@/components/QuarterCalendarDiagram";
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

// Same eyebrow as the JOOLA case study (JoolaPartialBody SectionLabel): 400, 0.02em
// tracking, inherited body line-height, one paragraph gap to the H2.
function SectionLabel({ children, as: Tag = "p", className }: { children: React.ReactNode; as?: "p" | "h2"; className?: string }) {
  return (
    <Tag className={className} style={{
      fontFamily: "var(--font-sans)",
      fontSize: "var(--fs-section-label)",
      fontWeight: 400,
      letterSpacing: "0.02em",
      color: "var(--color-text-tertiary)",
      margin: "0 0 var(--cs-para-gap)",
    }}>
      {children}
    </Tag>
  );
}

function H2({ children }: { children: React.ReactNode }) {
  return (
    <h2 style={{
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
      {/* Proportion bar: decorative, the number above is the text. */}
      {value.endsWith("%") && (
        <span className="bl-stat-bar" aria-hidden="true">
          <span style={{ width: value }} />
        </span>
      )}
      <p style={{
        fontSize: "var(--fs-body)",
        lineHeight: "var(--lh-body)",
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

// JOOLA beat shape (Problem Goal/Challenge): the point's opening sentence is the
// skim line (.jv-skim), the rest is the detail (.jv-detail). Same words, split
// only at the first sentence end; text without one renders whole as the skim.
function splitLead(text: string): [string, string | null] {
  const m = text.match(/^(.{3,80}?[.!?])\s+([\s\S]+)$/);
  return m ? [m[1], m[2]] : [text, null];
}

function PainPoint({ text }: { text: string }) {
  const [lead, rest] = splitLead(text);
  return (
    <>
      <p className="jv-skim">{lead}</p>
      {rest ? <p className="jv-detail">{rest}</p> : null}
    </>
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

function CardBox({ src, alt, label, position, markers }: { src?: string; alt: string; label: string; position?: "left" | "middle" | "right"; markers?: ReadonlyArray<readonly [number, number]> }) {
  const radius = position === "left"
    ? "var(--radius-card) 0 0 var(--radius-card)"
    : position === "right"
    ? "0 var(--radius-card) var(--radius-card) 0"
    : "0";
  const dims = sanityImgDims(src);
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div className="cs-d1-card-img" style={{ background: "var(--color-placeholder)", borderRadius: radius, overflow: "hidden", minHeight: 160, display: "flex", alignItems: "center", justifyContent: "center" }}>
        {src
          ? (
            // Wrapper gives the markers the image's own box, so % positions scale with it.
            <div style={{ position: "relative", width: "100%" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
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
              {markers?.map(([x, y], i) => (
                <span key={i} className="bl-dot bl-dot--on-image" style={{ left: `${x}%`, top: `${y}%` }} aria-hidden="true">{i + 1}</span>
              ))}
            </div>
          )
          : <div style={{ width: "100%", height: 160, background: "var(--color-border-subtle)" }} />
        }
      </div>
      {/* JOOLA frame caption: .jf-head (18px below the card, 14px on phones) + .jf-step kicker. */}
      <div className="jf-head"><p className="jf-step">{label}</p></div>
    </div>
  );
}

function CompRow({ type, text }: { type: string; text: string }) {
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
      <span style={{ display: "flex", flexShrink: 0, paddingTop: 2 }}>
        {type === "right"   && <CheckIcon />}
        {type === "wrong"   && <XIcon />}
        {type === "neutral" && <NeutralIcon />}
      </span>
      {/* JOOLA caption line (.jf-verdict): 16/26 regular, secondary. */}
      <p style={{ fontSize: "var(--fs-body)", lineHeight: "var(--lh-body)", color: "var(--color-text-secondary)", margin: 0 }}>
        {/* hyphenated words ("fast-scanning") never split across lines */}
        {text.split(/(\S+-\S+)/).map((part, i) => (i % 2 ? <span key={i} style={{ whiteSpace: "nowrap" }}>{part}</span> : part))}
      </p>
    </div>
  );
}

// Listing cards: numbered points on the card images. Set false to bring back the
// full CompRow lines and drop the markers.
const D1_NUMBERED = true;
// [x, y] in % of each 848x884 card image, in row order (initial, expanded, final).
const D1_MARKERS = [
  [[4, 37.6], [17.5, 50], [36, 58.6]],
  [[4, 8], [90, 71.7], [50, 31.7]],
  [[29, 14.3], [75, 70.7], [48.5, 75.6]],
] as const;
// Cut-only short forms of the comparison lines, matched on the Sanity text.
const D1_SHORT: Record<string, string> = {
  "Compact format for fast-scanning": "Compact",
  "Thumbnail too small for preview": "Small thumbnail",
  "More listings, less intentional scan": "Less intentional scan",
  "Larger card provides hierarchy": "Larger card hierarchy",
  "Preview image visible + carousel": "Preview + carousel",
  "Refined hierarchy with price separate": "Price separate",
  "Location on one line": "Location, one line",
  "Verified student indicator": "Verified student",
};

function PointRow({ n, type, text }: { n: number; type: string; text: string }) {
  return (
    <li className="bl-point">
      <span className="bl-dot">{n}</span>
      <span className="bl-point-status">
        {type === "right"   && <CheckIcon />}
        {type === "wrong"   && <XIcon />}
        {type === "neutral" && <NeutralIcon />}
      </span>
      <span>{D1_SHORT[text] ?? text}</span>
    </li>
  );
}

// Research stats: cut-only labels, matched by value after the Sanity merge.
const STAT_LABEL_CUTS: Record<string, string> = {
  "75%": "rated subleasing highly stressful",
  "83%": "said trust and clear information were top priorities",
  "70%": "reached out on at least 3 platforms",
};

// Decision 2: who showed reviews on the listing itself (marketplace audit).
function ReviewCheckRow() {
  return (
    <figure className="bl-checkrow">
      <p className="bl-checkrow-title">Reviews on the listing</p>
      <ul>
        {["Facebook", "ULoop", "Reddit", "BruinLease"].map((name) => {
          const has = name === "BruinLease";
          return (
            <li key={name} className={has ? "is-ours" : undefined}>
              <span className="bl-checkrow-name">{name}</span>
              <span role="img" aria-label={has ? "yes" : "no"} style={{ display: "flex" }}>
                {has ? <CheckIcon /> : <NeutralIcon />}
              </span>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}

// ── Static fallbacks ──────────────────────────────────────────────────────────

// One list for the eyebrow above each section AND the TOC rail (as JOOLA does), so they can't drift.
// Replaces the Sanity cs.*Label fields and tocItems on this branch; ids are unchanged so deep links keep working.
const SECTION_LABELS = {
  problem: "Problem",
  research: "Research",
  process: "Before and after",
  "decision-1": "Listing cards",
  "decision-2": "Reviews",
  "decision-3": "Quarter filter",
  solution: "Solution",
  reflection: "Learnings",
} as const;
const SECTION_ORDER = ["problem", "research", "process", "decision-1", "decision-2", "decision-3", "solution", "reflection"] as const;

const FB = {
  tocItems: SECTION_ORDER.map((id, i) => ({ _key: `t${i + 1}`, id, label: SECTION_LABELS[id] })) as TocItem[],
  heroTagline:   "BruinLease, Case Study, 2026",
  heroTitle:     "Simplifying UCLA subleasing",
  heroBg:        "#C6DDF2",
  heroMuxId:     "gEJdc76IbGz8NzGfdRM7v00biDmwgACII24guyZ01tbVU",
  metadata: [
    { _key: "m1", label: "Role", values: ["Product designer"] },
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
    <div className="bl-case" style={{ fontFamily: "var(--font-sans)" }}>
      {process.env.NODE_ENV === "development" && (
        <>
          <DevNavigator />
          <PhoneMockupDevPanel />
        </>
      )}
      <PhoneNudge />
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

const AUDIT_SHOTS = [
  { src: "/images/bruinlease/audit-facebook-marked.webp", width: 639, height: 893, alt: "Facebook sublease post: price and dates, highlighted, sit inside one long paragraph", caption: "Buried in one paragraph" },
  { src: "/images/bruinlease/audit-uloop-marked.webp", width: 629, height: 879, alt: "ULoop sublease listing: structured fields, with a dashed empty slot where move-in dates would be", caption: "No move-in dates" },
  { src: "/images/bruinlease/audit-reddit-marked.webp", width: 652, height: 911, alt: "Reddit r/uclahousing sublease post: details in bullets, rent, highlighted, in the last one", caption: "Rent in last bullet" },
];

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
    heroPhonePos:           undefined as import("@/lib/sanity/queries").PhonePos | undefined,
    d2PhonePos:             undefined as import("@/lib/sanity/queries").PhonePos | undefined,
    solutionPhonePos:       undefined as import("@/lib/sanity/queries").PhonePos | undefined,
    ...Object.fromEntries(Object.entries(raw).filter(([, v]) => v != null && (Array.isArray(v) ? v.length > 0 : v !== ""))),
  };
  // The pipeline below shows the three sources, so the sentence drops them (cut only;
  // matches the Sanity text with or without "Yelp,").
  cs.d2Body = cs.d2Body.replace(/ from (?:Yelp, )?Bruinwalk and Reddit, sources UCLA students already relied on(?=,)/, "");
  // Branch-only trim (Mudit 12:58 PM): drop the last sentence of Decision 2. Sanity still has it; remove it there at merge.
  cs.d2Body = cs.d2Body.replace(" Seekers are able to see those reviews without navigating lengthy forums.", "").replace(" Seekers are able to see real reviews without navigating lengthy forums.", "");

  // ── Preview-only text cuts (Mudit approved CUT-AUDIT-1210, Dec 10 2026) ──
  // Overrides the Sanity copy on this branch only; live Sanity is untouched.
  // Remove this block once the same edits are made in Sanity (see SANITY-EDITS.md).
  cs.problemBody = "Entering my third year, I needed summer housing for my first time outside a dorm. 2 weeks of Reddit threads, Facebook groups, and texting friends-of-friends, I found something.";
  cs.painPoints = [
    "No standardized apartment info.",
    "Platform switching is common.",
    "Trust is always a concern.",
  ];
  cs.researchHeading = "We surveyed 60 UCLA students, then conducted 12 interviews with seekers and renters.";
  cs.researchBodyPre = ""; // cut: the paragraph above the stats
  cs.researchCallout = "Seekers lacked confidence in listings. Listers had no idea why people weren't responding.";
  cs.d1Body = "I explored card layouts to communicate apartment details without being overwhelming.";
  cs.d1Insights = []; // cut: "research insights drove key changes" + 3 bullets
  cs.d3Body = "Subleasing demand follows UCLA's academic calendar, not arbitrary calendar windows.";
  const reflectionCuts: Record<string, string> = {
    "Verification works if scaled": "Verified badges are meaningful callouts, filtering legitimate UCLA students. But right now, our backend only accepts ucla.edu emails.",
    "Minimalist doesn't mean boring": "I prioritized information clarity. But the UI ended up flatter than I wanted, resulting in loose hierarchy.",
    "Prototyping real time closed the feedback loop": "Using Claude Code, I found interaction problems quickly that would have taken longer to workaround in Figma.",
  };
  cs.reflectionItems = (cs.reflectionItems ?? FB.reflectionItems).map((item) =>
    reflectionCuts[item.heading] ? { ...item, body: reflectionCuts[item.heading] } : item,
  );
  // ── End preview-only text cuts ──

  const stats           = (cs.stats         ?? FB.stats).map((stat) => ({ ...stat, label: STAT_LABEL_CUTS[stat.value] ?? stat.label }));
  const d1CompCol1      = (cs.d1CompCol1    ?? FB.d1CompCol1)    as CompRowData[];
  const d1CompCol2      = (cs.d1CompCol2    ?? FB.d1CompCol2)    as CompRowData[];
  const d1CompCol3      = (cs.d1CompCol3    ?? FB.d1CompCol3)    as CompRowData[];
  const d1CardLabels    = (cs.d1CardLabels  ?? FB.d1CardLabels)  as string[];
  const d1Insights      = (cs.d1Insights    ?? FB.d1Insights)    as string[];
  const painPoints      = (cs.painPoints    ?? FB.painPoints)    as string[];
  // Branch-only: drop the "40 UCLA students" sentence. It is the whole body of its item, so the
  // emptied item (heading "Usability tests changed the dates") goes too. Remove it in Sanity at merge.
  const reflectionItems = (cs.reflectionItems ?? FB.reflectionItems)
    .filter((item) => item.heading !== "Usability tests changed the dates");

  return (
    <>
          <article className="bl-cs" style={{ minWidth: 0 }}>

            {/* ── Problem ──────────────────────────────────────────────── */}
            <Section id="problem" noReveal>
              <SectionLabel>{SECTION_LABELS.problem}</SectionLabel>
              <H2>{cs.problemHeading}</H2>
              <Body>{cs.problemBody}</Body>

              <div className="bl-audit-grid">
                {AUDIT_SHOTS.map((shot) => (
                  <CaseStudyFigure
                    key={shot.src}
                    src={shot.src}
                    alt={shot.alt}
                    caption={shot.caption}
                    width={shot.width}
                    height={shot.height}
                    sizes="(max-width: 767px) calc(100vw - 48px), (max-width: 1199px) 250px, 470px"
                  />
                ))}
              </div>

              <PainTiles items={painPoints.map((text, i) => <PainPoint key={i} text={text} />)} mark={<XIcon />} />
            </Section>

            {/* ── Research ─────────────────────────────────────────────── */}
            <ProgressiveChunk step={1}>
            <Section id="research">
              <SectionLabel>{SECTION_LABELS.research}</SectionLabel>
              <H2>{cs.researchHeading}</H2>

              {cs.researchBodyPre && <Body>{cs.researchBodyPre}</Body>}

              {/* Stats — 3 individual cards matching ToolCard style */}
              <div className="cs-stats-row" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, margin: "var(--jf-text-gap) 0 0" }}>
                {stats.map(({ _key, value, label }) => (
                  <Stat key={_key} value={value} label={label} />
                ))}
              </div>

              {/* JOOLA Research beat: the takeaway is the skim line (18/26, 500, primary). */}
              <div className="jv-beats">
                <p className="jv-skim">{cs.researchCallout}</p>
              </div>
            </Section>

            {/* ── Process ──────────────────────────────────────────────── */}
            <Section id="process">
              <SectionLabel>{SECTION_LABELS.process}</SectionLabel>
              <H2>BruinLease moves the whole search into one app</H2>
              <ProcessFlowDiagram />
            </Section>
            </ProgressiveChunk>

            {/* ── Decision 1 ───────────────────────────────────────────── */}
            <ProgressiveChunk step={2}>
            <Section id="decision-1">
              <SectionLabel>{SECTION_LABELS["decision-1"]}</SectionLabel>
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
                ].map(({ src, alt, label, position, col }, c) => (
                  <div key={label} className="cs-d1-column" style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
                    <CardBox src={src} alt={alt} label={label} position={position} markers={D1_NUMBERED ? D1_MARKERS[c].slice(0, col.length) : undefined} />
                    <div className="cs-d1-comp-col" style={{ display: "flex", flexDirection: "column", gap: 8, paddingRight: 12 }}>
                      {D1_NUMBERED ? (
                        <ol className="bl-points">
                          {col.map((row, i) => <PointRow key={row._key} n={i + 1} type={row.type} text={row.text} />)}
                        </ol>
                      ) : (
                        col.map((row) => <CompRow key={row._key} type={row.type} text={row.text} />)
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Preview-only cut: hidden while d1Insights is emptied by the override above. */}
              {d1Insights.length > 0 && (
                <>
              {/* JOOLA sub-label (Goal / Measuring success / "I wanted to measure:"): 400, 0.02em, tertiary, 12px to its list. */}
              <p style={{ fontFamily: "var(--font-sans)", fontSize: "var(--fs-section-label)", fontWeight: 400, letterSpacing: "0.02em", color: "var(--color-text-tertiary)", margin: "0 0 12px" }}>
                research insights drove key changes
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {d1Insights.map((point, i) => (
                  <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-start", maxWidth: "var(--measure, none)" }}>
                    <span style={{ color: "var(--color-text-secondary)", fontSize: "var(--type-base, var(--fs-lg))", lineHeight: "var(--type-base-lh, 1)", marginTop: "var(--space-0, 3px)", flexShrink: 0 }}>•</span>
                    <p style={{ fontSize: "var(--type-base, var(--fs-meta))", lineHeight: "var(--lh-body)", letterSpacing: "var(--ls-body)", color: "var(--color-text-secondary)", margin: 0 }}>{point}</p>
                  </div>
                ))}
              </div>
                </>
              )}
            </Section>

            {/* ── Decision 2 ───────────────────────────────────────────── */}
            <Section id="decision-2">
              <SectionLabel>{SECTION_LABELS["decision-2"]}</SectionLabel>
              <H2>{cs.d2Heading}</H2>
              <Body>{cs.d2Body}</Body>
              <ReviewCheckRow />
              <ReviewAgentPipeline />
              {cs.ueTestingVideo && (
                <div style={{ display: "flex", justifyContent: "center", margin: "32px 0" }}>
                  <div className="pm-d2-wrap" data-nudge="d2">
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
              <SectionLabel>{SECTION_LABELS["decision-3"]}</SectionLabel>
              <H2>{cs.d3Heading}</H2>
              <Body>{cs.d3Body}</Body>

              <QuarterCalendarDiagram />

              <div className="cs-quarter-picker" style={{ marginTop: "var(--jf-text-gap)" }}><QuarterPicker /></div>
              {/* JOOLA frame caption: .jf-head + .jf-verdict (16/26, secondary), centred under the centred picker. */}
              <div className="jf-head" style={{ alignItems: "center" }}>
                <p className="jf-verdict" style={{ textAlign: "center", textWrap: "balance" }}>
                  Selecting a quarter autofills exact move-in and move-out dates.
                </p>
              </div>
            </Section>
            </ProgressiveChunk>

            {/* ── Solution ─────────────────────────────────────────────── */}
            <ProgressiveChunk step={4}>
            <Section id="solution">
              <SectionLabel>{SECTION_LABELS.solution}</SectionLabel>
              <H2>{cs.solutionHeading}</H2>
              {cs.solutionBody && <Body>{cs.solutionBody}</Body>}
              <div style={{ display: "flex", justifyContent: "center", margin: "32px 0" }}>
                <div className="pm-solution-wrap" data-nudge="solution">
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
              <SectionLabel as="h2" className="cs-reflection-heading">{SECTION_LABELS.reflection}</SectionLabel>
              <div className="jv-learn">
                {reflectionItems.map(({ _key, heading, body }) => (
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
