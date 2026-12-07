export type TrailMode = "accent" | "cycle" | "section" | "mono";

export type TrailColor = {
  light: string;
  dark: string;
  reason: string;
};

export type ProjectCardId =
  | "project-joola-b2b"
  | "project-bruinlease"
  | "project-dialogue"
  | "project-todolist"
  | "project-sviz"
  | "habit";

/**
 * Grid order = cycle order (TASTE 2026-12-05).
 * Every hex is taken from existing portfolio or component accents.
 */
export const PROJECT_PALETTE: Record<ProjectCardId, TrailColor> = {
  "project-joola-b2b": {
    light: "#8E0F60",
    dark: "#FB74CA",
    reason: "JOOLA annotation rose (--ann-on-light / --ann-accent)",
  },
  "project-bruinlease": {
    light: "#2D68C4",
    dark: "#5B8FD8",
    reason: "BruinLease UCLA blue (--color-ucla-blue / dark twin)",
  },
  "project-dialogue": {
    light: "#B43F7F",
    dark: "#B43F7F",
    reason: "Dialogue single highlight cherry (both themes)",
  },
  "project-todolist": {
    light: "#7A9CB8",
    dark: "#7A9CB8",
    reason: "All in One product-design category (readable dark swatch at 0.18 opacity)",
  },
  "project-sviz": {
    light: "#B444C0",
    dark: "#B444C0",
    reason: "sviz keyboard film-edge / PS3 control-panel magenta",
  },
  habit: {
    light: "#8475A0",
    dark: "#8475A0",
    reason: "Jane Remover album lilac from the CD player paired with the grayscale habit card",
  },
};

export const PROJECT_CYCLE_ORDER: readonly ProjectCardId[] = [
  "project-joola-b2b",
  "project-bruinlease",
  "project-dialogue",
  "project-todolist",
  "project-sviz",
  "habit",
];

export const SITE_ACCENT_FALLBACK: TrailColor = {
  light: "#9590C2",
  dark: "#A09DC8",
  reason: "Site accent (--color-accent) off-card / unknown fallback",
};

export const SECTION_PALETTE = {
  nav: {
    ...PROJECT_PALETTE["project-bruinlease"],
    reason: "Nav chrome -> UCLA blue, clear directional anchor",
  },
  hero: {
    ...SITE_ACCENT_FALLBACK,
    reason: "Hero / silk -> site accent, atmospheric opening canvas",
  },
  footer: {
    ...PROJECT_PALETTE["project-dialogue"],
    reason: "Footer -> Dialogue cherry, quiet closing accent",
  },
  about: {
    ...PROJECT_PALETTE.habit,
    reason: "About / archive -> habit/CD-player lilac, personal index tone",
  },
} as const satisfies Record<string, TrailColor>;

const ROUTE_TO_PROJECT: ReadonlyArray<readonly [string, ProjectCardId]> = [
  ["/joola", "project-joola-b2b"],
  ["/ucla-sublease", "project-bruinlease"],
  ["/sviz", "project-sviz"],
];

export function parseTrailMode(search: string): TrailMode {
  const raw = new URLSearchParams(search).get("trail")?.trim().toLowerCase();
  if (raw === "cycle" || raw === "section" || raw === "mono" || raw === "accent") {
    return raw;
  }
  return "accent";
}

export function isProjectCardId(id: string | null | undefined): id is ProjectCardId {
  return !!id && Object.prototype.hasOwnProperty.call(PROJECT_PALETTE, id);
}

export function projectFromPath(pathname: string): ProjectCardId | null {
  for (const [prefix, id] of ROUTE_TO_PROJECT) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return id;
    }
  }
  return null;
}

export function pickTrailHex(color: TrailColor, isDark: boolean): string {
  return isDark ? color.dark : color.light;
}

export function resolveCycleColor(index: number): TrailColor {
  const id = PROJECT_CYCLE_ORDER[((index % PROJECT_CYCLE_ORDER.length) + PROJECT_CYCLE_ORDER.length) % PROJECT_CYCLE_ORDER.length];
  return PROJECT_PALETTE[id];
}

export function resolveSectionColor(el: Element | null, pathname: string): TrailColor {
  const cardId = el?.closest("[data-grid-card]")?.getAttribute("data-grid-card");
  if (isProjectCardId(cardId)) return PROJECT_PALETTE[cardId];

  // Footer first: the social list is a <nav> inside <footer>.
  if (el?.closest("footer")) {
    return SECTION_PALETTE.footer;
  }
  if (el?.closest("nav, [data-nav], [data-nav-container], header.site-header")) {
    return SECTION_PALETTE.nav;
  }
  if (el?.closest(".work-hero, .hero-heading-wrap")) {
    return SECTION_PALETTE.hero;
  }

  const routeProject = projectFromPath(pathname);
  if (routeProject) return PROJECT_PALETTE[routeProject];

  if (
    pathname === "/about" ||
    pathname.startsWith("/about/") ||
    pathname === "/archive" ||
    pathname.startsWith("/archive/") ||
    el?.closest(".about-hero, .archive-frame")
  ) {
    return SECTION_PALETTE.about;
  }

  return SITE_ACCENT_FALLBACK;
}
