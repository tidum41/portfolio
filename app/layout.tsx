import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import NavFrame from "@/components/NavFrame";
import Footer from "@/components/Footer";
import BootScripts from "@/components/BootScripts";
import { getSiteJsonLd } from "@/components/JsonLd";
import DesktopCustomCursor from "@/components/DesktopCustomCursor";
import UiSoundRoot from "@/components/UiSoundRoot";
import AnimationProvider from "@/components/AnimationProvider";
import { DevDialSlot, DevToolbarSlot } from "@/components/DevChrome";
import { PersistentWorkShell } from "@/components/PersistentWorkShell";
import PersistentArchiveShell from "@/components/PersistentArchiveShell";
import PersistentAboutShell from "@/components/PersistentAboutShell";
import PersistentSilkLayer from "@/components/PersistentSilkLayer";
import PrimaryRouteWarmup from "@/components/PrimaryRouteWarmup";
import PrimaryTabSync from "@/components/PrimaryTabSync";
import { getDesignSystem, designSystemToCss, getProjects, DS_DEFAULTS, type DesignSystemData, type SanityProject } from "@/lib/sanity/queries";
import {
  OG_IMAGE_ALT,
  OG_IMAGE_PATH,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
} from "@/lib/site";
import { THEME_BG_DARK, THEME_BG_LIGHT } from "@/lib/themeColor";
import { Analytics } from '@vercel/analytics/next';
import MobileViewportPlayback from "@/components/MobileViewportPlayback";
import { getMuxCardWarmup } from "@/lib/muxCardWarmup";

// Geist Mono: CD Player "MM-7" + drag hint. Geist Sans: habit tracker embed.
// Site sans is Helvetica Neue via --font-sans in globals.css.
// preload: false — Geist only mounts inside embeds after first paint.
const geistSans = Geist({ subsets: ["latin"], variable: "--font-geist-sans", preload: false });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", preload: false });

const OG_IMAGES = [
  {
    url: OG_IMAGE_PATH,
    width: 1200,
    height: 630,
    alt: OG_IMAGE_ALT,
  },
];

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: THEME_BG_DARK },
    { media: "(prefers-color-scheme: light)", color: THEME_BG_LIGHT },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s — ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "Mudit Mahajan",
    "product design",
    "UCLA",
    "portfolio",
    "UI UX",
    "frontend",
  ],
  authors: [{ name: "Mudit Mahajan", url: SITE_URL }],
  creator: "Mudit Mahajan",
  alternates: { canonical: "/" },
  // Non-media defaults first so Google/Search can pick a stable icon.
  // Theme-aware 32px variants remain for modern browser tabs.
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/favicon.png", type: "image/png", sizes: "48x48" },
      {
        url: "/favicon-32-light.png",
        type: "image/png",
        sizes: "32x32",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/favicon-32-dark.png",
        type: "image/png",
        sizes: "32x32",
        media: "(prefers-color-scheme: dark)",
      },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: SITE_NAME,
    images: OG_IMAGES,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE_PATH],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // A Sanity outage/misconfig must not take the whole site down — every route
  // renders through this layout, so a bare await here is a single point of
  // failure. Fall back to the shipped defaults and an empty project list,
  // matching the .catch() pattern already used for case-study fetches
  // (app/sviz/page.tsx).
  // Archive gallery is NOT fetched here — serializing LQIP data-URIs +
  // 2000px Sanity URLs into every `/` HTML payload was first-load bloat.
  // PersistentArchiveShell + PrimaryRouteWarmup hydrate it after intro.
  // Already returns an empty warmup if Mux is unreachable, so a video-CDN
  // blip cannot take the rest of the layout down with it.
  const [ds, projects, muxWarm] = await Promise.all([
    getDesignSystem().catch(() => DS_DEFAULTS),
    getProjects().catch(() => [] as SanityProject[]),
    getMuxCardWarmup(),
  ]);
  const dsStyle = designSystemToCss(ds);

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
      data-theme="dark"
      data-ds="1"
      data-scroll-behavior="smooth"
      // Unconditionally "playing" in the static, server-rendered HTML — not
      // set by a client script checking location.pathname. This is a fixed
      // JSX attribute (same value on every route, computed at build time,
      // not per-request), so it doesn't opt any route out of static
      // rendering/ISR the way reading the request pathname via headers()
      // in this shared layout would. The homepage's intro-hidden state is
      // therefore baked directly into the HTML bytes the server sends —
      // zero JS execution required to establish it, so it can't silently
      // fail to gate. The inline script below does the inverse: on any
      // OTHER route, it removes the attribute so Nav/Footer (which also
      // render there) aren't stuck hidden. If that removal script were to
      // ever fail, the failure mode is nav/footer briefly not reappearing
      // on a non-homepage route — much lower-stakes than the previous
      // failure mode, where the whole homepage intro sequence could fail
      // wide open with no gating at all.
      data-intro="playing"
      suppressHydrationWarning
    >
      <head>
        {/* Intro gate CSS — must be inline, not in globals.css. The blocking
            beforeInteractive script below sets data-intro="playing"
            synchronously, but globals.css is an external stylesheet that loads
            separately over the network. On production there is a gap between
            when the script runs and when the external CSS arrives, during which
            .intro-hide elements are briefly visible (the flash). Inlining these
            rules here guarantees they apply in the same paint as the script.
            globals.css keeps a copy as a fallback. */}
        <style dangerouslySetInnerHTML={{ __html: `html[data-intro="playing"] .intro-hide{opacity:0!important;pointer-events:none!important;transition:opacity 0.7s cubic-bezier(.16,1,.3,1)!important}html[data-intro="done"] .intro-hide{opacity:1!important;pointer-events:auto!important;transition:opacity 0.7s cubic-bezier(.16,1,.3,1)!important}html[data-intro="playing"] .intro-hide--snap,html[data-intro="done"] .intro-hide--snap{transition:none!important}html[data-intro="playing"] .intro-hide--snap{pointer-events:auto!important}` }} />
        <style dangerouslySetInnerHTML={{ __html: dsStyle }} />
        {/* Icons also declared in `metadata.icons` — keep a plain fallback here
            for crawlers that only read the first non-media icon link. */}
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" type="image/png" href="/favicon.png" sizes="48x48" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />
        <link rel="icon" type="image/png" href="/favicon-32-light.png" sizes="32x32" media="(prefers-color-scheme: light)" />
        <link rel="icon" type="image/png" href="/favicon-32-dark.png" sizes="32x32" media="(prefers-color-scheme: dark)" />
        {/* Site type is self-hosted Helvetica Neue (see globals.css).
            Preload both weights: nearly every page sets its hero and body
            text in this family, so the files are render-critical. */}
        <link rel="preload" as="font" type="font/woff2" href="/fonts/helvetica-neue-400-v1.woff2" crossOrigin="anonymous" />
        <link rel="preload" as="font" type="font/woff2" href="/fonts/helvetica-neue-500-v1.woff2" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://image.mux.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://stream.mux.com" crossOrigin="anonymous" />
        {muxWarm.preconnect.map((origin) => (
          <link key={origin} rel="preconnect" href={origin} crossOrigin="anonymous" />
        ))}
        <link rel="preconnect" href="https://cdn.sanity.io" crossOrigin="anonymous" />
      </head>
      <body style={{ fontFamily: "var(--font-sans)", background: "var(--color-bg)" }}>
        {/* Injected via useServerInsertedHTML so React 19 never sees a
            <script> in the component tree (raw script / next/script both warn). */}
        <BootScripts
          jsonLd={getSiteJsonLd()}
          playlists={muxWarm.playlists}
        />
        <a href="#main-content" className="skip-link">Skip to content</a>
        <DesktopCustomCursor />
        <UiSoundRoot />
        <div className="site-shell">
          <NavFrame />
          <PrimaryRouteWarmup />
          <PrimaryTabSync />
          <main id="main-content" style={{ position: "relative" }}>
            {/* Mounted once, unconditionally, for the whole session — never
                unmounted by route changes. See PersistentWorkShell for why. */}
            <PersistentSilkLayer />
            <PersistentWorkShell projects={projects} />
            <PersistentAboutShell />
            <PersistentArchiveShell />
            <AnimationProvider>
              {children}
            </AnimationProvider>
            <DevDialSlot />
          </main>
          <Footer />
          <DevToolbarSlot />
        </div>
        <Analytics />
        <MobileViewportPlayback />
      </body>
    </html>
  );
}
