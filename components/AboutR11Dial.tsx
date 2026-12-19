"use client";

/**
 * DialKit 3.0.1 playground for /about — r20 Sunflower Silk (field, flower, music,
 * safety, 3D easter eggs) with live kick / band monitors.
 *
 * Loaded via R11DialGate (local dev, Vercel preview, or ?dial=1) so public
 * visitors on www.muditm.com/about never download it. Imports `dialkit-real`
 * because next.config aliases plain `dialkit` to a no-op stub in production
 * builds (including previews).
 */

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type MutableRefObject } from "react";
import { DialRoot, useDialKitController } from "dialkit-real";
import "dialkit/styles.css";
import "./AboutR11Dial.css";
import type { R11AudioBands } from "@/lib/aboutR11Audio";
import {
  R11_TUNING_DEFAULTS as D,
  R20_PRESETS,
  tuningFromDial,
  type R11DialValues,
  type R11Tuning,
  type R20PresetId,
} from "@/lib/aboutR11Tuning";

type Slider = [number, number, number, number];

/** Mean of a slice of the 24-band spectrum (already gained once, no extra lag). */
function bandMean(bandsRef: MutableRefObject<R11AudioBands>, from: number, to: number) {
  const s = bandsRef.current.spectrum;
  let sum = 0;
  for (let i = from; i <= to; i++) sum += s[i] ?? 0;
  return sum / (to - from + 1);
}

function buildConfig(bandsRef: MutableRefObject<R11AudioBands>) {
  const monitor = (read: () => number, max = 1.4) =>
    ({ type: "monitor" as const, read, min: 0, max, interval: 60, decimals: 2 });

  return {
    look: {
      preset: {
        type: "select" as const,
        default: D.preset,
        options: [
          { value: "sunflower-silk", label: "Sunflower Silk" },
          { value: "xmb-whisper", label: "XMB Whisper" },
          { value: "dense-core", label: "Dense Core" },
        ],
      },
      ambientBlend: [D.ambientBlend, 0.5, 0.95, 0.01] as Slider,
      applyPreset: { type: "action" as const, label: "Re-apply preset" },
    },
    field: {
      _collapsed: true,
      pitch: [D.pitch, 4, 9, 0.25] as Slider,
      strandDrift: [D.strandDrift, 0, 1, 0.01] as Slider,
      scrollPhase: [D.scrollPhase, 0, 1.5, 0.05] as Slider,
      dustTail: [D.dustTail, 0, 1, 0.02] as Slider,
      shimmerAmplitude: [D.shimmerAmplitude, 0, 0.5, 0.01] as Slider,
      pointerLens: D.pointerLens,
      pointerRadius: [D.pointerRadius, 48, 180, 4] as Slider,
      cursorPull: [D.cursorPull, 0, 12, 0.5] as Slider,
    },
    flower: {
      families: {
        type: "select" as const,
        default: D.families,
        options: [
          { value: "8-13", label: "8 · 13" },
          { value: "13-21", label: "13 · 21" },
          { value: "21-34", label: "21 · 34" },
        ],
      },
      spiralPitch: [D.spiralPitch, 25, 55, 1] as Slider,
      idleFlower: [D.idleFlower, 0, 0.5, 0.01] as Slider,
      floretContrast: [D.floretContrast, 0, 1, 0.02] as Slider,
    },
    music: {
      reactive: Boolean(D.reactive),
      audioGain: [D.gain, 0, 2, 0.05] as Slider,
      kickBloom: [D.kickBloom, 0, 2, 0.05] as Slider,
      pulseSpeed: [D.pulseSpeed, 120, 500, 10] as Slider,
      pulseDecay: [D.pulseDecay, 0.3, 2, 0.05] as Slider,
      bandPetals: [D.bandPetals, 0, 1, 0.02] as Slider,
      seedGlints: [D.seedGlints, 0, 1, 0.05] as Slider,
      wakeReach: [D.wakeReach, 0, 1, 0.02] as Slider,
      phraseBreath: [D.phraseBreath, 0, 0.2, 0.01] as Slider,
      playCeiling: [D.playCeiling, 0.46, 0.8, 0.01] as Slider,
      coverColorMix: [D.coverColorMix, 0, 1, 0.02] as Slider,
    },
    monitors: {
      kick: monitor(() => bandsRef.current.kick, 1),
      bass: monitor(() => bandsRef.current.bass),
      level: monitor(() => bandsRef.current.level),
      dynamics: monitor(() => bandsRef.current.dynamics, 1),
      flux: monitor(() => bandsRef.current.flux, 1),
      snap: monitor(() => bandsRef.current.snap, 1),
      petals8Bands0to4: monitor(() => bandMean(bandsRef, 0, 4)),
      armsABands5to11: monitor(() => bandMean(bandsRef, 5, 11)),
      armsBBands12to17: monitor(() => bandMean(bandsRef, 12, 17)),
      fine34Bands18to23: monitor(() => bandMean(bandsRef, 18, 23)),
    },
    safety: {
      _collapsed: true,
      textGuard: [D.textGuard, 0.5, 1, 0.01] as Slider,
      textFeather: [D.textFeather, 8, 64, 1] as Slider,
      showSafeZones: D.showSafeZones,
    },
    eggs: {
      _collapsed: true,
      patchesVisible: D.patchesVisible,
      easterEggContrast: [D.easterEggContrast, 0, 1, 0.02] as Slider,
      patchOpacity: [D.patchOpacity, 0.2, 1.3, 0.02] as Slider,
      eggLightFollow: [D.eggLightFollow, 0, 1, 0.02] as Slider,
      cameraPowerOn: D.cameraPowerOn,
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
  const lastPresetRef = useRef<R20PresetId>(D.preset);
  const controllerRef = useRef<ReturnType<typeof useDialKitController> | null>(null);

  const applyPresetValues = (id: R20PresetId) => {
    const ctrl = controllerRef.current;
    const p = R20_PRESETS[id];
    if (!ctrl || !p) return;
    ctrl.setValue("look.ambientBlend", p.ambientBlend);
    ctrl.setValue("field.pitch", p.pitch);
    ctrl.setValue("field.strandDrift", p.strandDrift);
    ctrl.setValue("field.scrollPhase", p.scrollPhase);
    ctrl.setValue("field.dustTail", p.dustTail);
    ctrl.setValue("field.shimmerAmplitude", p.shimmerAmplitude);
    ctrl.setValue("flower.idleFlower", p.idleFlower);
    ctrl.setValue("flower.floretContrast", p.floretContrast);
    ctrl.setValue("music.kickBloom", p.kickBloom);
    ctrl.setValue("music.bandPetals", p.bandPetals);
    ctrl.setValue("music.wakeReach", p.wakeReach);
    ctrl.setValue("music.coverColorMix", p.coverColorMix);
    ctrl.setValue("eggs.easterEggContrast", p.easterEggContrast);
    ctrl.setValue("eggs.patchOpacity", p.patchOpacity);
  };

  const controller = useDialKitController("About · Sunflower Silk", config, {
    id: "about-r20-sunflower-v3",
    persist: true,
    onAction(path) {
      if (path === "look.applyPreset") {
        const cur = (controllerRef.current?.getValues() as unknown as R11DialValues | undefined)?.look
          ?.preset;
        if (cur) applyPresetValues(cur);
      }
    },
  });
  controllerRef.current = controller;

  const values = controller.values as unknown as R11DialValues;

  // Apply preset bundle when the Preset selector changes.
  useEffect(() => {
    const nextPreset = values.look.preset;
    if (nextPreset && nextPreset !== lastPresetRef.current) {
      lastPresetRef.current = nextPreset;
      applyPresetValues(nextPreset);
    }
  }, [values.look.preset]);

  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => "light" as const);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    onChange(tuningFromDial(values));
  }, [values, onChange]);

  if (!mounted) return null;
  return <DialRoot position="bottom-right" theme={theme} defaultOpen={false} productionEnabled />;
}
