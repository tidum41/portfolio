"use client";

/**
 * Prefetch About/Archive JS after the Work intro so first-load silk + Mux
 * posters aren't competing with About images / CDPlayer / archive LQIPs.
 * Work → About/Archive still hits a warm cache once idle completes.
 */
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { afterIntroIdle } from "@/lib/introReady";
import { allowIdlePrefetch } from "@/lib/networkHint";

export default function PrimaryRouteWarmup() {
  const pathname = usePathname();

  useEffect(() => {
    const warmJs = () => {
      void import("@/components/AboutPageContent");
      void import("@/components/BentoHero");
      void import("@/app/archive/ArchivePageClient");
      void import("@/components/BentoGallery");
      void import("@/lib/archiveGalleryCache").then((m) => {
        void m.warmArchiveGallery();
      });
    };

    const schedule = () => {
      if (!allowIdlePrefetch()) return;
      warmJs();
    };

    const cancelIntro = afterIntroIdle(schedule, 6000);

    return () => {
      cancelIntro();
    };
  }, [pathname]);

  return null;
}
