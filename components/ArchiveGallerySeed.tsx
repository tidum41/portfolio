"use client";

import { useEffect } from "react";
import { rememberArchiveGallery } from "@/lib/archiveGalleryCache";
import type { PlaygroundGalleryItem } from "@/lib/sanity/queries";

/**
 * Seeds the client archive cache synchronously from /archive's Server Component
 * so direct visits skip the client /api/archive-gallery waterfall without
 * inflating root layout HTML on /, /about, or case-study routes.
 */
export default function ArchiveGallerySeed({
  items,
}: {
  items: PlaygroundGalleryItem[];
}) {
  if (items.length) rememberArchiveGallery(items);
  useEffect(() => {
    if (items.length) rememberArchiveGallery(items);
  }, [items]);
  return null;
}
