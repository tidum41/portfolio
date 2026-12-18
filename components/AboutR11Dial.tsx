"use client";

/**
 * DialKit 3 tuning panel for /about (collapsed by default).
 *
 * DialKit 3 is vendored at vendor/dialkit3 (React adapter + styles, MIT) and
 * imported by path, so the repo's dialkit@1.4.3 dependency, its production stub
 * alias (`dialkit$` -> lib/dialkit-prod.tsx) and every existing panel stay as
 * they are. This file is loaded with a gated import() from AboutDirectionH (local
 * dev, Vercel previews, or `?dial=1`), so public visitors never download it.
 *
 * `productionEnabled` is set on purpose: Vercel previews and `?dial=1` on the live
 * site are production builds, and Mudit tunes the visuals there.
 *
 * Folders follow the TouchDesigner network in signal order: Audio (Math + Lag +
 * Lookup CHOP) -> Kick (trigger) -> Transient (hat / snare flux) -> Feedback &
 * motion -> Halftone grid -> Album halo -> Page patches -> Phone, plus live
 * monitors of the analysed signal.
 */

import { useEffect, useMemo, useState, useSyncExternalStore, type MutableRefObject } from "react";
import { DialRoot, useDialKit } from "@/vendor/dialkit3/dist/index.js";
import "@/vendor/dialkit3/dist/styles.css";
import "./AboutR11Dial.css";
import type { R11AudioBands } from "@/lib/aboutR11Audio";
import {
  R11_TUNING_DEFAULTS as D,
  tuningFromDial,
  type R11DialValues,
  type R11Tuning,
} from "@/lib/aboutR11Tuning";

type Slider = [number, number, number, number];

function buildConfig(bandsRef: MutableRefObject<R11AudioBands>) {
  const monitor = (read: () => number) =>
    ({ type: "monitor", read, min: 0, max: 1.4, interval: 50, decimals: 2 }) as const;
  return {
    audio: {
      reactive: D.reactive,
      master: [D.gain, 0, 2.5, 0.05] as Slider,
      bass: [D.bassGain, 0, 2.5, 0.05] as Slider,
      mid: [D.midGain, 0, 2.5, 0.05] as Slider,
      treble: [D.trebleGain, 0, 2.5, 0.05] as Slider,
      attack: [D.attackMs, 5, 200, 5] as Slider,
      release: [D.releaseMs, 60, 1200, 10] as Slider,
      contrast: [D.contrast, 0.6, 3, 0.05] as Slider,
      flux: [D.fluxGain, 0, 2.5, 0.05] as Slider,
    },
    kick: {
      threshold: [D.kickThreshold, 0.2, 0.95, 0.01] as Slider,
      decay: [D.kickDecayMs, 80, 1200, 10] as Slider,
      burst: [D.kickBurst, 0, 2.5, 0.05] as Slider,
      ring: D.albumKickRing,
    },
    transient: {
      threshold: [D.snapThreshold, 0.2, 0.95, 0.01] as Slider,
      glint: [D.albumGlint, 0, 2, 0.05] as Slider,
    },
    motion: {
      trail: [D.trailMs, 0, 2000, 10] as Slider,
      idleDrift: [D.idleSpeed, 0, 3, 0.05] as Slider,
      curl: [D.curl, 0, 4, 0.05] as Slider,
      shear: [D.shear, 0, 2.5, 0.05] as Slider,
      ridgeSpeed: [D.ridgeSpeed, 0, 3, 0.05] as Slider,
    },
    halftone: {
      _collapsed: true,
      pitch: [D.pitch, 4, 12, 0.5] as Slider,
      dotSize: [D.dotSize, 0.3, 1.2, 0.01] as Slider,
      minDot: [D.minDot, 0, 0.5, 0.01] as Slider,
    },
    album: {
      _collapsed: true,
      intensity: [D.albumIntensity, 0, 1.6, 0.05] as Slider,
      reach: [D.albumReach, 12, 44, 1] as Slider,
      lobes: [D.albumLobes, 0, 2, 0.05] as Slider,
      spectrum: D.albumSpectrum,
    },
    patches: {
      _collapsed: true,
      visible: D.patchesVisible,
      opacity: [D.patchOpacity, 0, 1, 0.01] as Slider,
      reactivity: [D.patchReactivity, 0, 1.5, 0.05] as Slider,
      pointerLens: D.pointerLens,
    },
    phone: {
      _collapsed: true,
      gain: [D.mobileGain, 0.5, 2.5, 0.05] as Slider,
      dot: [D.mobileDot, 0.6, 1.6, 0.01] as Slider,
    },
    monitors: {
      _collapsed: true,
      bassLevel: monitor(() => bandsRef.current.bass),
      midLevel: monitor(() => bandsRef.current.mid),
      trebleLevel: monitor(() => bandsRef.current.treble),
      kickImpulse: monitor(() => bandsRef.current.kick),
      flux: monitor(() => bandsRef.current.flux),
      snapImpulse: monitor(() => bandsRef.current.snap),
      dynamics: monitor(() => bandsRef.current.dynamics),
    },
  };
}

function subscribeTheme(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}

function readTheme(): "light" | "dark" {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

export default function AboutR11Dial({
  onChange,
  bandsRef,
}: {
  onChange: (tuning: R11Tuning) => void;
  bandsRef: MutableRefObject<R11AudioBands>;
}) {
  const config = useMemo(() => buildConfig(bandsRef), [bandsRef]);
  // New id whenever the parameter set changes shape (r12 added contrast, flux,
  // transients, shear, lobes and phone tuning), so stale saved values never leak in.
  const values = useDialKit("About · TouchDesigner", config, {
    id: "about-r12-td-v3",
    persist: true,
  }) as unknown as R11DialValues;

  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => "light" as const);
  // DialRoot is a body-level popover; only mount it after hydration.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    onChange(tuningFromDial(values));
  }, [values, onChange]);

  if (!mounted) return null;
  return <DialRoot position="bottom-right" theme={theme} defaultOpen={false} productionEnabled />;
}
