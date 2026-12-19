import { ABOUT_LINKS } from "@/lib/site";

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
  "I'm a\u00A0designer because I love connecting people through thoughtful interactions. I grew up on the\u00A0internet, shaped by communities and rabbit holes that taught me thoughtful craft turns ordinary moments into ones worth returning to. What I make is meant to be beautiful and functional, but mostly it's meant to give people a\u00A0moment of joy they didn't\u00A0expect.";

export const SOCIALS = ABOUT_LINKS;
