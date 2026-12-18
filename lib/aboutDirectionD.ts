/**
 * Data for About page direction D (?about=d, preview-only).
 * Photos use Mudit's existing About images + ref/photos copies as placeholders
 * (per Mudit's Dec 7 2026 OK to swap later). Unwritten story slots are marked
 * visibly with [TBD] — no invented dates, places, or numbers.
 */

export const ARCHIVE_IG_URL = "https://www.instagram.com/archive1.4/";

export type AboutDPhoto = {
  readonly id: string;
  readonly src: string;
  readonly alt: string;
  readonly objectPosition: string;
  readonly place: string;
  readonly story: string;
};

export const ABOUT_D_PHOTOS: readonly AboutDPhoto[] = [
  {
    id: "london",
    src: "/images/about/bento-large.jpg",
    alt: "Mudit in London at night near Big Ben",
    objectPosition: "50% 42%",
    place: "London",
    story: "[story TBD]",
  },
  {
    id: "window",
    src: "/images/about/bento-bottom-right.avif",
    alt: "Mudit sitting by a window",
    objectPosition: "35% 32%",
    place: "[place TBD]",
    story: "[story TBD]",
  },
  {
    id: "table-tennis",
    src: "/images/about/d/table-tennis.jpg",
    alt: "Mudit playing table tennis",
    objectPosition: "50% 24%",
    place: "[place TBD]",
    story: "Winning a national table tennis title",
  },
  {
    id: "sold-out",
    src: "/images/about/d/sold-out.jpg",
    alt: "Mudit photographing a sold-out concert from stage",
    objectPosition: "50% 44%",
    place: "[venue TBD]",
    story: "Shooting a sold-out show",
  },
  {
    id: "getty",
    src: "/images/about/bento-top-right.webp",
    alt: "Getty Villa courtyard",
    objectPosition: "50% 50%",
    place: "Getty Villa",
    story: "[story TBD]",
  },
  {
    id: "cec",
    src: "/images/about/d/cec.jpg",
    alt: "Campus Events Commission team",
    objectPosition: "42% 34%",
    place: "UCLA",
    story: "Campus Events Commission",
  },
  {
    id: "product-space",
    src: "/images/about/d/product-space.jpg",
    alt: "UCLA Product Space team",
    objectPosition: "44% 38%",
    place: "UCLA",
    story: "UCLA Product Space",
  },
  {
    id: "cursor",
    src: "/images/about/d/cursor.jpg",
    alt: "Cursor at UCLA group",
    objectPosition: "48% 48%",
    place: "UCLA",
    story: "Cursor at UCLA",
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
