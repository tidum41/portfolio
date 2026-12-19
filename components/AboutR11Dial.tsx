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
 * Folders follow the signal: Audio (Math + Lag CHOP) -> Transients -> Plate
 * (the shared lattice at rest) -> Album (rectangular reach + cover tint) ->
 * Aperture (how audio opens the perforations) -> Reveal (Fluent pointer light) ->
 * Page patches (same plate, quieter) -> Phone, plus live monitors.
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
    transients: {
      _collapsed: true,
      kickThreshold: [D.kickThreshold, 0.2, 0.95, 0.01] as Slider,
      kickDecay: [D.kickDecayMs, 80, 1200, 10] as Slider,
      snapThreshold: [D.snapThreshold, 0.2, 0.95, 0.01] as Slider,
    },
    plate: {
      pitch: [D.pitch, 10, 14, 0.5] as Slider,
      mobilePitch: [D.mobilePitch, 9, 13, 0.5] as Slider,
      idleDotMin: [D.idleDotMin, 0.4, 2, 0.05] as Slider,
      idleDotMax: [D.idleDotMax, 0.6, 2.5, 0.05] as Slider,
      idleAlpha: [D.idleAlpha, 0, 0.4, 0.005] as Slider,
      breath: [D.breath, 0, 0.5, 0.01] as Slider,
    },
    album: {
      reachX: [D.reachX, 1, 3, 1] as Slider,
      reachY: [D.reachY, 1, 5, 1] as Slider,
      mobileReach: [D.mobileReach, 1, 4, 1] as Slider,
      coverTint: [D.coverTint, 0, 1, 0.01] as Slider,
    },
    aperture: {
      openDot: [D.openDot, 1.5, 4, 0.05] as Slider,
      openAlpha: [D.openAlpha, 0, 0.5, 0.005] as Slider,
      step: [D.apertureStep, 0, 0.8, 0.05] as Slider,
      smooth: [D.apertureSmoothMs, 40, 400, 10] as Slider,
      bassAttack: [D.bassAttackMs, 20, 300, 5] as Slider,
      bassRelease: [D.bassReleaseMs, 100, 1200, 10] as Slider,
      propagation: [D.propagation, 0, 2, 0.05] as Slider,
      spectral: [D.spectral, 0, 1, 0.01] as Slider,
      trebleStep: [D.trebleStep, 0, 0.12, 0.005] as Slider,
      warp: [D.warpPx, 0, 3, 0.1] as Slider,
      bridges: D.bridges,
      bridgeThreshold: [D.bridgeThreshold, 0.6, 1, 0.01] as Slider,
    },
    reveal: {
      radius: [D.revealRadius, 60, 200, 2] as Slider,
      alpha: [D.revealAlpha, 0, 0.4, 0.005] as Slider,
      dot: [D.revealDot, 0, 1, 0.05] as Slider,
      lean: [D.revealLean, 0, 2, 0.1] as Slider,
    },
    patches: {
      _collapsed: true,
      visible: D.patchesVisible,
      opacity: [D.patchOpacity, 0, 0.4, 0.005] as Slider,
      dot: [D.patchDot, 0.5, 2.5, 0.05] as Slider,
      feather: [D.patchFeather, 1, 8, 0.5] as Slider,
      pulse: [D.patchPulse, 0, 1.5, 0.05] as Slider,
      reveal: D.patchReveal,
      tint: [D.patchTint, 0, 1, 0.01] as Slider,
    },
    phone: {
      _collapsed: true,
      gain: [D.mobileGain, 0, 2, 0.05] as Slider,
      alpha: [D.mobileAlpha, 0, 1.5, 0.01] as Slider,
      patch: [D.mobilePatch, 0, 1, 0.01] as Slider,
    },
    monitors: {
      _collapsed: true,
      bassLevel: monitor(() => bandsRef.current.bass),
      lowMidLevel: monitor(() => bandsRef.current.lowMid),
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
  // New id whenever the parameter set changes shape (r16: perforated plate), so stale
  // saved values never leak in.
  const values = useDialKit("About · Perforated plate", config, {
    id: "about-r16-plate-v1",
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
