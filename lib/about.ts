import { ABOUT_LINKS } from "@/lib/site";
import { albums, type Album } from "@/components/embeds/cd-player/data/albums";

/** Shared about-page content. */

export const EXPERIENCE = [
  {
    slug: "cursor",
    href: "https://cursor.com",
    company: "Cursor",
    role: "Campus Ambassador",
    dates: "2026",
    description: "Leading growth at UCLA",
    logo: "/images/about/logos/cursor.png",
  },
  {
    slug: "joola",
    href: "https://joola.com",
    company: "JOOLA",
    role: "Product Design Intern",
    dates: "Summer 2026",
    description: "Pioneers in pickleball & table tennis equipment",
    logo: "/images/about/logos/joola.avif",
  },
  {
    slug: "beaconsAi",
    href: "https://beacons.ai",
    company: "Beacons AI",
    role: "Product Designer (contract)",
    dates: "2026",
    description: "Via Product Space",
    logo: "/images/about/logos/beacons-ai.avif",
  },
  {
    slug: "dialogueAi",
    href: "https://www.dialogueai.com",
    company: "Dialogue AI",
    role: "Product Designer (contract)",
    dates: "2026",
    description: "Via Product Space",
    logo: "/images/about/logos/dialogue-ai.avif",
  },
  {
    slug: "sokaRecords",
    href: "https://sokatalentgroup.com",
    company: "Soka Records",
    role: "Creative Intern",
    dates: "2025",
    description: "Keshi, BoyWithUke, Starfall, Yel",
    logo: "/images/about/logos/soka-records.avif",
  },
  {
    slug: "mousepad",
    company: "The Mousepad Company",
    role: "Visual Designer",
    dates: "2020 – 2022",
    description: "Mousepads and social media",
    logo: "/images/about/logos/mousepad-company.avif",
    hidden: true,
  },
] as const;

export const ORGS = [
  {
    name: "UCLA Product Space",
    role: "Product Designer",
    href: "https://www.instagram.com/productspaceatucla/",
  },
  {
    name: "Campus Events Commission",
    role: "Director of Media Production",
    href: "https://www.instagram.com/uclacec/",
  },
  {
    name: "Design Meetup",
    role: "Member",
    href: "https://designmeetup.info/",
  },
] as const;

export const ABOUT_INTERESTS = [
  "Shooting concerts for iconic artists and venues 📸",
  "Building keyboards on YouTube (1M+ views!) ⌨️",
  "Winning a national table tennis title 🏓",
  "3D printing functional art",
  "Running 🏃‍",
] as const;

export const ABOUT_BIO =
  "I'm a designer because I love connecting people through thoughtful interactions. I grew up on the internet, shaped by communities and rabbit holes that taught me thoughtful craft turns ordinary moments into ones worth returning to. What I make is meant to be beautiful and functional, but mostly it's meant to give people a moment of joy they didn't expect.";

export const SOCIALS = ABOUT_LINKS;

export interface AboutEditorialPhoto {
  src: string;
  alt: string;
  width: number;
  height: number;
  objectPosition: string;
}

export type AboutEditorialNote =
  | { kind: "lines"; items: readonly string[] }
  | { kind: "orgs"; items: typeof ORGS };

export interface AboutEditorialRow {
  index: string;
  photos: readonly AboutEditorialPhoto[];
  note: AboutEditorialNote;
}

/**
 * Numbered editorial photo rows for /about.
 * Copy uses verbatim existing lines from ABOUT_INTERESTS (emoji dropped) and ORGS.
 */
export const ABOUT_EDITORIAL_ROWS: readonly AboutEditorialRow[] = [
  {
    index: "[01]",
    photos: [
      {
        src: "/images/about/editorial/london.webp",
        alt: "Mudit in London at night near Big Ben",
        width: 1024,
        height: 768,
        objectPosition: "50% 52%",
      },
      {
        src: "/images/about/editorial/keyboards-youtube.webp",
        alt: "sviz YouTube channel building custom keyboards",
        width: 1600,
        height: 1465,
        objectPosition: "8% 0%",
      },
      {
        src: "/images/about/editorial/table-tennis.webp",
        alt: "Mudit playing table tennis",
        width: 688,
        height: 916,
        objectPosition: "50% 22%",
      },
    ],
    note: {
      kind: "lines",
      items: [
        "Building keyboards on YouTube (1M+ views!)",
        "Winning a national table tennis title",
        "3D printing functional art",
        "Running",
      ],
    },
  },
  {
    index: "[02]",
    photos: [
      {
        src: "/images/about/editorial/product-space.webp",
        alt: "UCLA Product Space team",
        width: 875,
        height: 580,
        objectPosition: "44% 38%",
      },
      {
        src: "/images/about/editorial/cursor-ucla.webp",
        alt: "Cursor at UCLA community",
        width: 1600,
        height: 1053,
        objectPosition: "50% 58%",
      },
      {
        src: "/images/about/editorial/cec.webp",
        alt: "Campus Events Commission team",
        width: 1600,
        height: 1067,
        objectPosition: "45% 35%",
      },
    ],
    note: {
      kind: "orgs",
      items: ORGS,
    },
  },
  {
    index: "[03]",
    photos: [
      {
        src: "/images/about/editorial/sold-out-18k.webp",
        alt: "Mudit on stage photographing a sold-out concert",
        width: 768,
        height: 1024,
        objectPosition: "50% 44%",
      },
      {
        src: "/images/about/editorial/concert.webp",
        alt: "Live concert photograph shot by Mudit",
        width: 1280,
        height: 1600,
        objectPosition: "50% 34%",
      },
    ],
    note: {
      kind: "lines",
      items: ["Shooting concerts for iconic artists and venues"],
    },
  },
] as const;

export interface AboutTrack extends Album {
  /** True for the 8 artists Mudit has photographed (false only for Ecco2K). */
  photographed: boolean;
  /** Slight zoom crop for covers with baked-in edge letterboxing. */
  coverScale?: number;
}

/** 9 tracks from the shared CD player catalog (excluding Golden). */
export const ABOUT_TRACKS: readonly AboutTrack[] = albums
  .filter((a) => a.title.toLowerCase() !== "golden")
  .map((a) => ({
    ...a,
    photographed: a.id !== "3" && a.artist.toLowerCase() !== "ecco2k",
    ...(a.id === "9" ? { coverScale: 1.18 } : {}),
  }));

export const DEFAULT_ABOUT_TRACK_ID = "4";

export const MUSIC_PHOTOGRAPHER_INSTAGRAM = "https://www.instagram.com/archive1.4/";
