"use client";

import { memo, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";

const ArchivePageClient = dynamic(
  () => import("@/app/archive/ArchivePageClient"),
  { ssr: false }
);
import {
  peekArchiveGallery,
  rememberArchiveGallery,
  subscribeArchiveGallery,
  warmArchiveGallery,
} from "@/lib/archiveGalleryCache";
import { useResolvedPrimaryTab } from "@/lib/usePrimaryTab";
import { useTabArrival } from "@/lib/useTabArrival";
import { useScrollTopOnArrival } from "@/lib/useScrollTopOnArrival";
import type { PlaygroundGalleryItem } from "@/lib/sanity/queries";

/**
 * Archive keep-alive — same hide contract as PersistentWorkShell (`display: none`).
 *
 * The heavy gallery tree must not re-render on Work/About clicks. `visible`
 * is the only prop that matters; a memoized inner skips About ↔ Work. The
 * gallery itself is not mounted until Archive is actually shown.
 */
export default function PersistentArchiveShell({
  items: serverItems = [],
}: {
  items?: PlaygroundGalleryItem[];
}) {
  const pathname = usePathname();
  const tab = useResolvedPrimaryTab(pathname);
  const visible = tab === "archive";

  if (serverItems.length) rememberArchiveGallery(serverItems);

  const [items, setItems] = useState<PlaygroundGalleryItem[]>(
    () => peekArchiveGallery() ?? serverItems,
  );
  const [hasShown, setHasShown] = useState(visible);
  if (visible && !hasShown) setHasShown(true);

  useEffect(() => {
    const sync = (next: PlaygroundGalleryItem[]) => {
      if (next.length) setItems((prev) => (prev.length ? prev : next));
    };
    const existing = peekArchiveGallery();
    if (existing?.length) sync(existing);
    return subscribeArchiveGallery(sync);
  }, []);

  useEffect(() => {
    if (!hasShown) return;
    if (items.length) return;
    const seeded = peekArchiveGallery();
    if (seeded?.length) {
      setItems(seeded);
      return;
    }
    let cancelled = false;
    void warmArchiveGallery().then((data) => {
      if (!cancelled && data.length) setItems(data);
    });
    return () => {
      cancelled = true;
    };
  }, [items.length, hasShown]);

  return (
    <div
      data-primary-shell="archive"
      style={{ display: visible ? "block" : "none" }}
      aria-hidden={!visible}
      inert={!visible}
      {...(!visible ? { "data-nosnippet": true } : {})}
    >
      {hasShown ? <ArchiveKeepAlive items={items} visible={visible} /> : null}
    </div>
  );
}

const ArchiveKeepAlive = memo(function ArchiveKeepAlive({
  items,
  visible,
}: {
  items: PlaygroundGalleryItem[];
  visible: boolean;
}) {
  const { snap, epoch } = useTabArrival(visible);
  useScrollTopOnArrival(visible);
  return (
    <ArchivePageClient
      items={items}
      visible={visible}
      snap={snap}
      enterEpoch={epoch}
    />
  );
}, (prev, next) => {
  if (!prev.visible && !next.visible) return true;
  return prev.visible === next.visible && prev.items === next.items;
});
