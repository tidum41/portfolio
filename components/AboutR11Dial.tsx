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
 * Folders follow the TouchDesigner network in signal order: Audio (Math + Lag
 * CHOP) -> Transients (kicks drive the heave spring) -> Halftone lattice -> Silk
 * (the shared PS3 strand heightfield) -> Sculpt (how audio bends the silk) ->
 * Pointer (fine-pointer coupling) -> Page patches (same engine, calmer) -> Phone,
 * plus live monitors of the analysed signal.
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
    halftone: {
      _collapsed: true,
      pitch: [D.pitch, 4, 12, 0.5] as Slider,
      dotSize: [D.dotSize, 0.3, 1.2, 0.01] as Slider,
      minDot: [D.minDot, 0, 0.5, 0.01] as Slider,
    },
    silk: {
      intensity: [D.albumIntensity, 0, 1.6, 0.05] as Slider,
      reach: [D.albumReach, 0.2, 1, 0.01] as Slider,
      band: [D.silkBand, 0.3, 1.2, 0.01] as Slider,
      corner: [D.silkCorner, 0, 1, 0.01] as Slider,
      layers: [D.silkLayers, 3, 6, 1] as Slider,
      speed: [D.silkSpeed, 0, 1, 0.01] as Slider,
      amplitude: [D.silkAmplitude, 0, 2, 0.05] as Slider,
      frequency: [D.silkFrequency, 0.4, 2.5, 0.05] as Slider,
      thickness: [D.silkThickness, 0.4, 2.5, 0.05] as Slider,
      fold: [D.silkFold, 1, 5, 0.05] as Slider,
      gamma: [D.silkGamma, 0.5, 2.5, 0.05] as Slider,
      terrace: [D.silkTerrace, 0, 1, 0.01] as Slider,
      exposure: [D.silkExposure, 0.5, 4, 0.05] as Slider,
    },
    sculpt: {
      heave: [D.heave, 0, 2.5, 0.05] as Slider,
      heaveHz: [D.heaveHz, 0.5, 5, 0.05] as Slider,
      heaveDamping: [D.heaveDamping, 0.2, 1.2, 0.01] as Slider,
      open: [D.open, 0, 0.8, 0.01] as Slider,
      bow: [D.bow, 0, 2, 0.05] as Slider,
      weave: [D.weave, 0, 2.5, 0.05] as Slider,
      phaseVelocity: [D.phaseVelocity, 0, 4, 0.05] as Slider,
      breath: [D.breath, 0, 1.5, 0.05] as Slider,
      sheen: [D.sheen, 0, 2.5, 0.05] as Slider,
      contour: [D.contour, 0, 1.5, 0.05] as Slider,
      spectral: [D.spectral, 0, 2, 0.05] as Slider,
      character: [D.character, 0, 1.5, 0.05] as Slider,
      dynamicsOpen: [D.dynamicsOpen, 0, 1, 0.01] as Slider,
    },
    pointer: {
      tilt: [D.pointerTilt, 0, 1.5, 0.05] as Slider,
      fold: [D.pointerFold, 0, 0.6, 0.01] as Slider,
      pull: [D.pointerPull, 0, 1, 0.01] as Slider,
      radius: [D.pointerRadius, 24, 160, 2] as Slider,
    },
    patches: {
      _collapsed: true,
      visible: D.patchesVisible,
      opacity: [D.patchOpacity, 0, 1, 0.01] as Slider,
      reactivity: [D.patchReactivity, 0, 1.5, 0.05] as Slider,
      pointerLens: D.pointerLens,
      speed: [D.patchSpeed, 0, 2, 0.05] as Slider,
      band: [D.patchBand, 0.3, 1, 0.01] as Slider,
      tint: [D.patchTint, 0, 1, 0.01] as Slider,
    },
    phone: {
      _collapsed: true,
      gain: [D.mobileGain, 0.3, 2.5, 0.05] as Slider,
      dot: [D.mobileDot, 0.6, 1.6, 0.01] as Slider,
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
  // New id whenever the parameter set changes shape (r15: shared silk engine, spring
  // sculpt, patches on the silk grammar), so stale saved values never leak in.
  const values = useDialKit("About · TouchDesigner", config, {
    id: "about-r15-silk-v1",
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
