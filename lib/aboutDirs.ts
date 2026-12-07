/** Static data for the ?about=dial directions viewer. Preview only. */

export const ABOUT_DIRS_BIO =
  "I'm a designer because I love connecting people through thoughtful interactions. I grew up on the internet, shaped by communities and rabbit holes that taught me thoughtful craft turns ordinary moments into ones worth returning to. What I make is meant to be beautiful and functional, but mostly it's meant to give people a moment of joy they didn't expect.";

export type AboutDirsPhoto = {
  src: string;
  alt: string;
  objectPosition: string;
  caption?: string;
};

export const ABOUT_DIRS_PHOTOS: readonly AboutDirsPhoto[] = [
  {
    src: "/images/about/bento-large.jpg",
    alt: "Mudit in London at night near Big Ben",
    objectPosition: "50% 45%",
  },
  {
    src: "/images/about/bento-bottom-right.avif",
    alt: "Mudit sitting by a window",
    objectPosition: "35% 32%",
  },
  {
    src: "/images/about/dirs/table-tennis.jpg",
    alt: "Mudit playing table tennis",
    objectPosition: "50% 24%",
    caption: "Winning a national table tennis title",
  },
  {
    src: "/images/about/dirs/sold-out.jpg",
    alt: "Mudit on stage photographing a sold-out concert",
    objectPosition: "50% 44%",
    caption: "Shooting concerts for iconic artists and venues",
  },
  {
    src: "/images/about/bento-top-right.webp",
    alt: "Getty Villa courtyard",
    objectPosition: "50% 50%",
  },
  {
    src: "/images/about/dirs/cec.jpg",
    alt: "Campus Events Commission team",
    objectPosition: "42% 34%",
  },
  {
    src: "/images/about/dirs/product-space.jpg",
    alt: "UCLA Product Space team",
    objectPosition: "44% 38%",
  },
  {
    src: "/images/about/dirs/cursor.jpg",
    alt: "Cursor at UCLA group",
    objectPosition: "48% 48%",
  },
];

export type AboutDirsTrack = {
  n: string;
  title: string;
  artist: string;
  cover: string;
  photographed: boolean;
  tint: string;
};

export const ABOUT_DIRS_TRACKS: readonly AboutDirsTrack[] = [
  { n: "01", title: "Flash in the Pan", artist: "Jane Remover", cover: "/music/janeremover-flashinthepan-cover.jpeg", photographed: true, tint: "#6a5340" },
  { n: "02", title: "Noblest Strive", artist: "Bladee", cover: "/music/bladee-nobleststrive-cover.jpeg", photographed: true, tint: "#8a8a8a" },
  { n: "03", title: "Calcium", artist: "Ecco2K", cover: "/music/ecco2k-calcium-cover.svg", photographed: false, tint: "#3a3a3a" },
  { n: "04", title: "Jupiter", artist: "The Marías", cover: "/music/themarias-jupiter-cover.jpg", photographed: true, tint: "#c45a28" },
  { n: "05", title: "dazies", artist: "yeule", cover: "/music/Yeule-dazies-cover-opt.webp", photographed: true, tint: "#7aa0c4" },
  { n: "06", title: "Hennessy & Sailor Moon", artist: "Yung Lean & Bladee", cover: "/music/bladeeyunglean-hennesyandsailormoon-cover.jpg", photographed: true, tint: "#5a7a9a" },
  { n: "07", title: "Can't Get Over You", artist: "Joji", cover: "/music/joji-cantgetoveryou-cover.jpg", photographed: true, tint: "#2a2a2a" },
  { n: "08", title: "Lean 4 Real", artist: "Playboi Carti", cover: "/music/playboicarti-lean4real-cover-opt.jpg", photographed: true, tint: "#8a6a4a" },
  { n: "09", title: "B.Y.S.", artist: "keshi", cover: "/music/keshi-bys-cover.jpeg", photographed: true, tint: "#c4a060" },
];

/** Default focused / playing track (Jupiter), matching the Neon mocks. */
export const ABOUT_DIRS_ACTIVE = 3;

export const ABOUT_DIRS_EXPERIENCE = [
  { company: "Cursor", href: "https://cursor.com", role: "Campus Ambassador", description: "Leading growth at UCLA", dates: "2026" },
  { company: "JOOLA", href: "https://joola.com", role: "Product Design Intern", description: "Pioneers in pickleball & table tennis equipment", dates: "Summer 2026" },
  { company: "Beacons AI", href: "https://beacons.ai", role: "Product Designer (contract)", description: "Via Product Space", dates: "2026" },
  { company: "Dialogue AI", href: "https://www.dialogueai.com", role: "Product Designer (contract)", description: "Via Product Space", dates: "2026" },
  { company: "Soka Records", href: "https://sokatalentgroup.com", role: "Creative Intern", description: "Keshi, BoyWithUke, Starfall, Yel", dates: "2025" },
] as const;

export const ABOUT_DIRS_SOCIALS = [
  { label: "LinkedIn", href: "https://www.linkedin.com/in/muditmahajan14/" },
  { label: "X", href: "https://x.com/muditm14" },
  { label: "Email", href: "mailto:muditmahajan@ucla.edu" },
  { label: "Resume", href: "/resume.pdf" },
] as const;

export type AboutDirsDirection = "A" | "B" | "C";
export type AboutDirsViewport = 392 | 768 | 1440;
export type AboutDirsLook = "rest" | "playing";

export type AboutDirsState = {
  direction: AboutDirsDirection;
  viewport: AboutDirsViewport | "all";
  theme: "light" | "dark";
  look: AboutDirsLook;
  caption: boolean;
};


export function aboutDirsFromSearch(search: string): AboutDirsState {
  const q = new URLSearchParams(search.startsWith("?") ? search : `?${search}`);
  const dir = (q.get("dir") || "").toUpperCase();
  const vp = q.get("vp") || "";
  const theme = (q.get("theme") || "").toLowerCase();
  const look = (q.get("look") || "").toLowerCase();
  const caption = (q.get("caption") || "").toLowerCase();
  return {
    direction: dir === "A" || dir === "C" || dir === "B" ? dir : "B",
    viewport: vp === "all" ? "all" : vp === "392" ? 392 : vp === "768" ? 768 : 1440,
    theme: theme === "dark" ? "dark" : "light",
    look: look === "rest" ? "rest" : "playing",
    caption: caption === "on" || caption === "1" || caption === "true",
  };
}

export function aboutDirsToDialValues(s: AboutDirsState) {
  return {
    direction: s.direction === "A" ? "A Crossbar" : s.direction === "C" ? "C Type to Play" : "B Disc",
    viewport: s.viewport === "all" ? "All widths" : String(s.viewport),
    theme: s.theme === "dark" ? "Dark" : "Light",
    look: s.look === "rest" ? "Rest" : "Playing",
    caption: s.caption ? "On" : "Off",
  };
}
