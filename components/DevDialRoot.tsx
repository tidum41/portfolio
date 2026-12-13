"use client";

import { useSyncExternalStore } from "react";
import { DialRoot } from "dialkit";
import "dialkit/styles.css";
import { usePathname } from "next/navigation";

function subscribe() {
  return () => {};
}

function isSilkDial() {
  return new URLSearchParams(window.location.search).get("silk") === "dial";
}

function isTopWindow() {
  return window.self === window.top;
}

/**
 * Single DialRoot for local `next dev`. Hidden on Vercel/production
 * (DialKit's default) and in iframes. Labs (`/dev/*`) and the ?silk=dial
 * playground open the panel; the rest of the site starts collapsed.
 */
export default function DevDialRoot() {
  const pathname = usePathname();
  const top = useSyncExternalStore(subscribe, isTopWindow, () => true);
  const silkDial = useSyncExternalStore(subscribe, isSilkDial, () => false);
  if (!top) return null;
  // Comparison labs have their own controls. An open DialKit panel
  // would cover the thing being compared.
  const openDials = silkDial || (
    pathname.startsWith("/dev") &&
    !pathname.startsWith("/dev/card-lab") &&
    !pathname.startsWith("/dev/dialogue-card") &&
    !pathname.startsWith("/dev/nav-morph"));
  return <DialRoot key={String(silkDial)} defaultOpen={openDials} />;
}
