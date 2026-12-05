import { JOOLA_MUX_PLAYBACK_ID } from "@/lib/caseStudies/joola";

/** Live case study routes in portfolio order (homepage sequence). */
export const CASE_STUDY_PAGES = [
  {
    href: "/joola",
    title: "B2B ordering for JOOLA",
    crumb: "JOOLA",
    muxPlaybackId: JOOLA_MUX_PLAYBACK_ID,
    aspect: "4 / 3",
  },
  {
    href: "/ucla-sublease",
    title: "BruinLease",
    crumb: "BruinLease",
    // Same Mux film as the home-grid card hover.
    muxPlaybackId: "gEJdc76IbGz8NzGfdRM7v00biDmwgACII24guyZ01tbVU",
    aspect: "6 / 5",
  },
  {
    href: "/sviz",
    title: "sviz",
    crumb: "sviz",
    muxPlaybackId: "ldUPCnRBKkv01LNVxS8Pms3xc00Rd6A6e6TVWQMvhMSKw",
    aspect: "1572 / 1080",
  },
] as const;

export function caseStudyNeighbors(href: string) {
  const i = CASE_STUDY_PAGES.findIndex((p) => p.href === href);
  if (i < 0) return { prev: null, next: null };
  return {
    prev: i > 0 ? CASE_STUDY_PAGES[i - 1] : null,
    next: i < CASE_STUDY_PAGES.length - 1 ? CASE_STUDY_PAGES[i + 1] : null,
  };
}
