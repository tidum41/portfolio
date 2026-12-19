import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { withDialKit } from "dialkit/next";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// The grid player loads this file by URL so the browser can fetch it with
// the HTML, instead of waiting for a hashed bundle after hydration.
const hlsLightSrc = path.join(__dirname, "node_modules/hls.js/dist/hls.light.min.js");
const hlsLightDest = path.join(__dirname, "public/vendor/hls-light.min.js");
if (fs.existsSync(hlsLightSrc)) {
  fs.mkdirSync(path.dirname(hlsLightDest), { recursive: true });
  fs.copyFileSync(hlsLightSrc, hlsLightDest);
}

// `next build` runs with NODE_ENV=production. `next dev` does not, so local
// tuning still loads the real DialKit package.
// `dialkit-real` always points at the real package, so a lazily loaded dev
// tool (the ?silk=dial playground) can use the real panel in production
// builds while every other `dialkit` import stays on the stub.
const DIALKIT_REAL = "./node_modules/dialkit/dist/index.js";
const dialkitAlias =
  process.env.NODE_ENV === "production"
    ? { dialkit: "./lib/dialkit-prod.tsx", "dialkit-real": DIALKIT_REAL }
    : { "dialkit-real": DIALKIT_REAL };

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Pin the Turbopack/project root to this package so a parent-directory
  // package-lock.json (e.g. ~/package-lock.json) can't make Next resolve
  // modules relative to the wrong folder — that was surfacing as
  // "Can't resolve '@/components/PhoneEmbed'" against a stale page.tsx.
  turbopack: {
    root: __dirname,
    resolveAlias: dialkitAlias,
  },
  webpack: (config, { dev }) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      "dialkit-real$": path.join(__dirname, DIALKIT_REAL),
    };
    if (!dev) {
      config.resolve.alias = {
        ...config.resolve.alias,
        // Exact match only, so `dialkit/store` still resolves to the real
        // package. The production stub imports the store's value resolver.
        "dialkit$": path.join(__dirname, "lib/dialkit-prod.tsx"),
      };
    }
    return config;
  },
  // Required for Sanity Studio (mounted at /studio, a real production route)
  // — @sanity/ui and the sanity package both use styled-components
  // internally at runtime, this isn't for our own app code. This transform
  // also fixes styled-components class-name hydration mismatches under SSR.
  compiler: {
    styledComponents: true,
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "image.mux.com" },
      { protocol: "https", hostname: "cdn.sanity.io" },
    ],
    formats: ["image/avif", "image/webp"],
    qualities: [75, 90, 92],
  },
  serverExternalPackages: ["sanity", "next-sanity", "@sanity/client", "@sanity/ui"],
  experimental: {
    optimizePackageImports: [
      "framer-motion",
      "@mux/mux-player-react",
      "@phosphor-icons/react",
    ],
  },
  // Required so PostHog's trailing-slash ingest endpoints (/ingest/e/, /ingest/s/)
  // are proxied cleanly without a 308 redirect loop.
  skipTrailingSlashRedirect: true,
  async rewrites() {
    const rawHost = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";
    const isEu = rawHost.includes("eu.");
    const ingestHost = isEu ? "https://eu.i.posthog.com" : "https://us.i.posthog.com";
    const assetsHost = isEu ? "https://eu-assets.i.posthog.com" : "https://us-assets.i.posthog.com";
    return [
      {
        source: "/ingest/static/:path*",
        destination: `${assetsHost}/static/:path*`,
      },
      {
        source: "/ingest/array/:path*",
        destination: `${assetsHost}/array/:path*`,
      },
      {
        source: "/ingest/:path*",
        destination: `${ingestHost}/:path*`,
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/playground",
        destination: "/archive",
        permanent: true,
      },
      {
        source: "/playground/:path*",
        destination: "/archive/:path*",
        permanent: true,
      },
      {
        source: "/resume",
        destination: "/resume.pdf",
        permanent: false,
      },
    ];
  },
  async headers() {
    return [
      {
        // Font files are versioned by filename (-v1, -v2, ...), so they
        // can be cached forever; a changed font ships under a new name.
        source: "/fonts/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/resume.pdf",
        headers: [
          {
            key: "Content-Type",
            value: "application/pdf",
          },
          {
            key: "Content-Disposition",
            value: 'inline; filename="Mudit-Mahajan-Resume.pdf"',
          },
          {
            key: "Cache-Control",
            value: "public, max-age=3600, must-revalidate",
          },
        ],
      },
    ];
  },
};

// Dev-only source writer for DialKit's Save changes button. withDialKit returns
// the config unchanged outside next dev, so production and Vercel builds are untouched.
export default withDialKit(nextConfig);
