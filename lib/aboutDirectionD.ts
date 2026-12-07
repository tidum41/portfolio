/**
 * Data for About page direction D (?about=d, preview-only).
 * Photos use Mudit's existing About images + ref/photos copies as placeholders
 * (per Mudit's Dec 7 2026 OK to swap later). Unwritten story slots are marked
 * visibly with [TBD] — no invented dates, places, or numbers.
 */

export const ARCHIVE_IG_URL = "https://www.instagram.com/archive1.4/";

export type AboutDPhoto = {
  readonly id: string;
  readonly index: string;
  readonly src: string;
  readonly alt: string;
  readonly objectPosition: string;
  readonly place: string;
  readonly date: string;
  readonly story: string;
};

export const ABOUT_D_PHOTOS: readonly AboutDPhoto[] = [
  {
    id: "london",
    index: "01",
    src: "/images/about/bento-large.jpg",
    alt: "Mudit in London at night near Big Ben",
    objectPosition: "50% 42%",
    place: "London",
    date: "[date TBD]",
    story: "[story TBD]",
  },
  {
    id: "window",
    index: "02",
    src: "/images/about/bento-bottom-right.avif",
    alt: "Mudit sitting by a window",
    objectPosition: "35% 32%",
    place: "[place TBD]",
    date: "[date TBD]",
    story: "[story TBD]",
  },
  {
    id: "table-tennis",
    index: "03",
    src: "/images/about/d/table-tennis.jpg",
    alt: "Mudit playing table tennis",
    objectPosition: "50% 24%",
    place: "[place TBD]",
    date: "[date TBD]",
    story: "Winning a national table tennis title, [story TBD]",
  },
  {
    id: "sold-out",
    index: "04",
    src: "/images/about/d/sold-out.jpg",
    alt: "Mudit photographing a sold-out concert from stage",
    objectPosition: "50% 44%",
    place: "[venue TBD]",
    date: "[date TBD]",
    story: "Shooting a sold-out show, [story TBD]",
  },
  {
    id: "getty",
    index: "05",
    src: "/images/about/bento-top-right.webp",
    alt: "Getty Villa courtyard",
    objectPosition: "50% 50%",
    place: "Getty Villa",
    date: "[date TBD]",
    story: "[story TBD]",
  },
  {
    id: "cec",
    index: "06",
    src: "/images/about/d/cec.jpg",
    alt: "Campus Events Commission team",
    objectPosition: "42% 34%",
    place: "UCLA",
    date: "[date TBD]",
    story: "Campus Events Commission, [story TBD]",
  },
  {
    id: "product-space",
    index: "07",
    src: "/images/about/d/product-space.jpg",
    alt: "UCLA Product Space team",
    objectPosition: "44% 38%",
    place: "UCLA",
    date: "[date TBD]",
    story: "UCLA Product Space, [story TBD]",
  },
  {
    id: "cursor",
    index: "08",
    src: "/images/about/d/cursor.jpg",
    alt: "Cursor at UCLA group",
    objectPosition: "48% 48%",
    place: "UCLA",
    date: "[date TBD]",
    story: "Cursor at UCLA, [story TBD]",
  },
];

export type AboutDTrack = {
  readonly id: string;
  readonly n: string;
  readonly title: string;
  readonly artist: string;
  readonly cover: string;
  readonly audioUrl: string;
  readonly photographed: boolean;
};

export const ABOUT_D_TRACKS: readonly AboutDTrack[] = [
  {
    id: "1",
    n: "01",
    title: "Flash in the Pan",
    artist: "Jane Remover",
    cover: "/music/janeremover-flashinthepan-cover.jpeg",
    audioUrl: "/music/janeremover-flashinthepan.mp3",
    photographed: true,
  },
  {
    id: "2",
    n: "02",
    title: "Noblest Strive",
    artist: "Bladee",
    cover: "/music/bladee-nobleststrive-cover.jpeg",
    audioUrl: "/music/Bladee - Noblest Strive.mp3",
    photographed: true,
  },
  {
    id: "3",
    n: "03",
    title: "Calcium",
    artist: "Ecco2K",
    cover: "/music/ecco2k-calcium-cover.svg",
    audioUrl: "/music/Ecco2K - Calcium.mp3",
    photographed: false,
  },
  {
    id: "4",
    n: "04",
    title: "Jupiter",
    artist: "The Marías",
    cover: "/music/themarias-jupiter-cover.jpg",
    audioUrl: "/music/The Marías - Jupiter.mp3",
    photographed: true,
  },
  {
    id: "5",
    n: "05",
    title: "dazies",
    artist: "yeule",
    cover: "/music/Yeule-dazies-cover-opt.webp",
    audioUrl: "/music/yeule - dazies.mp3",
    photographed: true,
  },
  {
    id: "6",
    n: "06",
    title: "Hennessy & Sailor Moon",
    artist: "Yung Lean & Bladee",
    cover: "/music/bladeeyunglean-hennesyandsailormoon-cover.jpg",
    audioUrl: "/music/Yung Lean - Hennessy & Sailor Moon (Feat. Bladee) [Prod. Acea].mp3",
    photographed: true,
  },
  {
    id: "7",
    n: "07",
    title: "Can't Get Over You",
    artist: "Joji",
    cover: "/music/joji-cantgetoveryou-cover.jpg",
    audioUrl: "/music/joji-cantgetoveryouaudio.mp3",
    photographed: true,
  },
  {
    id: "8",
    n: "08",
    title: "Lean 4 Real",
    artist: "Playboi Carti",
    cover: "/music/playboicarti-lean4real-cover-opt.jpg",
    audioUrl: "/music/Lean 4 Real.mp3",
    photographed: true,
  },
  {
    id: "9",
    n: "09",
    title: "B.Y.S.",
    artist: "keshi",
    cover: "/music/keshi-bys-cover.jpeg",
    audioUrl: "/music/keshi - B.Y.S. (Audio).mp3",
    photographed: true,
  },
];

export type AboutDShelfKind = "keyboards" | "photography" | "cooking" | "artists";

export type AboutDShelfCard = {
  readonly kind: AboutDShelfKind;
  readonly title: string;
  readonly meta: string;
  readonly body: string;
  readonly note: string;
  readonly href?: string;
  readonly linkLabel?: string;
  readonly external?: boolean;
};

export const ABOUT_D_SHELF: readonly AboutDShelfCard[] = [
  {
    kind: "keyboards",
    title: "Mechanical keyboards",
    meta: "sviz · 1M+ views",
    body: "I run the sviz keyboard channel on YouTube, designed my own keycap sets, and helped start the NorCal keyboard community.",
    note: "[favorite build / switch note TBD]",
    href: "/sviz",
    linkLabel: "See the sviz case study",
    external: false,
  },
  {
    kind: "photography",
    title: "Music photography",
    meta: "@archive1.4",
    body: "Shooting concerts for my favorite artists and venues, chasing stage light, crowd energy, and frames that still feel loud later.",
    note: "[favorite venue / camera kit TBD]",
    href: ARCHIVE_IG_URL,
    linkLabel: "music photographer",
    external: true,
  },
  {
    kind: "cooking",
    title: "Cooking",
    meta: "In the kitchen",
    body: "[what I love cooking lately and what pulls me into the kitchen TBD]",
    note: "[go-to dish / inspiration TBD]",
  },
  {
    kind: "artists",
    title: "Artists on repeat",
    meta: "Sound & visual inspiration",
    body: "Jane Remover, Bladee, The Marías, yeule, keshi. Drawn to artists who build whole visual worlds around their sound.",
    note: "[favorite live set / album story TBD]",
  },
];
