import type { Metadata } from "next";
import { preload } from "react-dom";
import ArchiveGallerySeed from "@/components/ArchiveGallerySeed";
import { archiveImgSizes, archiveImgSrcSet, sanitySizedUrl } from "@/lib/archiveImageSrc";
import { getPlaygroundGallery } from "@/lib/sanity/queries";
import { SITE_URL } from "@/lib/site";

export const revalidate = 86400;
export const metadata: Metadata = {
  title: "Archive",
  description:
    "Archive — experiments, visuals, and personal work by Mudit Mahajan.",
  alternates: { canonical: `${SITE_URL}/archive` },
  openGraph: {
    title: "Archive — Mudit Mahajan",
    description:
      "Archive — experiments, visuals, and personal work by Mudit Mahajan.",
    url: `${SITE_URL}/archive`,
  },
};

// Keep-alive archive lives in the root layout (PersistentArchiveShell),
// matching `/` + PersistentWorkShell. This route fetches the cached gallery
// server-side ONLY on /archive to eliminate the client /api/archive-gallery
// waterfall and emit responsive LCP preloads for the first two tiles.
export default async function ArchivePage() {
  const items = await getPlaygroundGallery().catch(() => []);
  for (const item of items.slice(0, 2)) {
    if (!item.src) continue;
    const srcSet = archiveImgSrcSet(item.src, item.colSpan, false);
    const sizes = archiveImgSizes(item.colSpan, false);
    preload(sanitySizedUrl(item.src, 640, 80), {
      as: "image",
      fetchPriority: "high",
      ...(srcSet ? { imageSrcSet: srcSet, imageSizes: sizes } : {}),
    });
  }
  return <ArchiveGallerySeed items={items} />;
}
