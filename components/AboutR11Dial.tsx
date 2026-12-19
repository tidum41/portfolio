"use client";

/**
 * DialKit 3.0.1 playground for /about — silk halftone (r19).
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
  R19_PRESETS,
  tuningFromDial,
  type R11DialValues,
  type R11Tuning,
  type R19PresetId,
} from "@/lib/aboutR11Tuning";

type Slider = [number, number, number, number];

function buildConfig(bandsRef: MutableRefObject<R11AudioBands>) {
  const monitor = (read: () => number) =>
    ({ type: "monitor" as const, read, min: 0, max: 1.4, interval: 80, decimals: 2 });

  return {
    look: {
      preset: {
        type: "select" as const,
        default: D.preset,
        options: [
          { value: "silk-halftone", label: "Silk Halftone" },
          { value: "xmb-whisper", label: "XMB Whisper" },
          { value: "keyboard-focus", label: "Keyboard Focus" },
          { value: "dense-core", label: "Dense Core" },
        ],
      },
      ambientBlend: [D.ambientBlend, 0.45, 0.94, 0.01] as Slider,
      applyPreset: { type: "action" as const, label: "Re-apply preset" },
    },
    field: {
      pitch: [D.pitch, 4.5, 8, 0.25] as Slider,
      shimmerAmplitude: [D.shimmerAmplitude, 0, 0.5, 0.01] as Slider,
      strandDrift: [D.strandDrift, 0, 0.8, 0.01] as Slider,
      scrollPhase: [D.scrollPhase, 0, 1.5, 0.05] as Slider,
      dustTail: [D.dustTail, 0, 1, 0.02] as Slider,
      pointerLens: D.pointerLens,
      pointerRadius: [D.pointerRadius, 48, 180, 4] as Slider,
      cursorPull: [D.cursorPull, 0, 12, 0.5] as Slider,
    },
    patches: {
      _collapsed: true,
      patchesVisible: D.patchesVisible,
      easterEggContrast: [D.easterEggContrast, 0, 1, 0.02] as Slider,
      patchOpacity: [D.patchOpacity, 0.2, 1.3, 0.02] as Slider,
    },
    player: {
      _collapsed: true,
      reactive: Boolean(D.reactive),
      audioGain: [D.gain, 0, 1.6, 0.05] as Slider,
      audioCoreSwell: [D.audioCoreSwell, 0, 1.2, 0.02] as Slider,
      highFreqDust: [D.highFreqDust, 0, 1.2, 0.02] as Slider,
      coverColorMix: [D.coverColorMix, 0, 1, 0.02] as Slider,
      bass: monitor(() => bandsRef.current.bass),
      mid: monitor(() => bandsRef.current.mid),
      treble: monitor(() => bandsRef.current.treble),
      level: monitor(() => bandsRef.current.level),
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
  const lastPresetRef = useRef<R19PresetId>(D.preset);
  const controllerRef = useRef<ReturnType<typeof useDialKitController> | null>(null);

  const applyPresetValues = (id: R19PresetId) => {
    const ctrl = controllerRef.current;
    const p = R19_PRESETS[id];
    if (!ctrl || !p) return;
    ctrl.setValue("look.ambientBlend", p.ambientBlend);
    ctrl.setValue("field.pitch", p.pitch);
    ctrl.setValue("field.shimmerAmplitude", p.shimmerAmplitude);
    ctrl.setValue("field.strandDrift", p.strandDrift);
    ctrl.setValue("field.scrollPhase", p.scrollPhase);
    ctrl.setValue("field.dustTail", p.dustTail);
    ctrl.setValue("patches.easterEggContrast", p.easterEggContrast);
    ctrl.setValue("patches.patchOpacity", p.patchOpacity);
    ctrl.setValue("player.audioCoreSwell", p.audioCoreSwell);
    ctrl.setValue("player.highFreqDust", p.highFreqDust);
    ctrl.setValue("player.coverColorMix", p.coverColorMix);
  };

  const controller = useDialKitController("About · Silk Halftone", config, {
    id: "about-r19-silk-lattice-v2",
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
