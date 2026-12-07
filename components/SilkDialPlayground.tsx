"use client";

// ?silk=dial playground. Loaded lazily by PS3Silk only when the URL asks for
// it, so normal visitors never download this chunk (or DialKit). Imports
// `dialkit-real` because next.config aliases plain `dialkit` to a no-op stub
// in production builds.
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { DialRoot, useDialKitController } from "dialkit-real";
import "dialkit/styles.css";
import {
  DEFAULT_PRESET, PRESET_NAMES, REACTIVITY_MODES, SILK_PRESETS,
  type PresetName, type Reactivity, type SilkTuning,
} from "@/lib/silkTuning";

const d = SILK_PRESETS[DEFAULT_PRESET];
type Range = [number, number, number, number];

function toDials(t: SilkTuning) {
  return {
    pattern: { amplitude: t.amplitude, frequency: t.frequency, speed: t.speed, thickness: t.thickness, layerMix: t.layerMix },
    halftone: { dotSize: t.dotSize, intensity: t.intensity, pitch: t.pitch, softness: t.softness, gamma: t.gamma },
    screen: { rMin: t.rMin, rMax: t.rMax, toneContrast: t.toneContrast },
    color: { colorSource: t.colorSource, customColor: t.customColor, brightness: t.brightness },
    mouse: { reactivity: t.reactivity, strength: t.strength, radius: t.radius, smoothing: t.smoothing, liveWarp: t.liveWarp },
  };
}

const CONFIG = {
  preset: { type: "select" as const, options: [...PRESET_NAMES], default: DEFAULT_PRESET as string },
  pattern: {
    amplitude: [d.amplitude, 0, 2, 0.01] as Range,
    frequency: [d.frequency, 0.3, 3, 0.01] as Range,
    speed: [d.speed, 0, 4, 0.05] as Range,
    thickness: [d.thickness, 0.3, 2.5, 0.01] as Range,
    layerMix: [d.layerMix, 0, 1, 0.01] as Range,
  },
  halftone: {
    dotSize: [d.dotSize, 0.4, 2, 0.01] as Range,
    intensity: [d.intensity, 0, 1, 0.01] as Range,
    pitch: [d.pitch, 2, 12, 0.5] as Range,
    softness: [d.softness, 0.1, 3, 0.05] as Range,
    gamma: [d.gamma, 0.4, 2.5, 0.05] as Range,
  },
  screen: {
    rMin: [d.rMin, 0, 1, 0.01] as Range,
    rMax: [d.rMax, 0.2, 2, 0.01] as Range,
    toneContrast: [d.toneContrast, 0.4, 3, 0.05] as Range,
  },
  color: {
    colorSource: { type: "select" as const, options: ["Theme", "Custom"], default: d.colorSource as string },
    customColor: { type: "color" as const, default: d.customColor },
    brightness: [d.brightness, 0, 2, 0.01] as Range,
  },
  mouse: {
    reactivity: { type: "select" as const, options: [...REACTIVITY_MODES], default: d.reactivity as string },
    strength: [d.strength, 0, 1, 0.01] as Range,
    radius: [d.radius, 40, 400, 5] as Range,
    smoothing: [d.smoothing, 0.02, 0.5, 0.01] as Range,
    liveWarp: [d.liveWarp, 0, 1, 0.05] as Range,
  },
  reset: { type: "action" as const, label: "Reset" },
  logValues: { type: "action" as const, label: "Log values" },
};

type DialValues = SilkTuning & { preset: string };

declare global {
  interface Window {
    __silkDial?: Readonly<{
      set: (next: { preset?: PresetName; reactivity?: Reactivity } & Partial<SilkTuning>) => void;
      get: () => DialValues;
    }>;
  }
}

export default function SilkDialPlayground({ onChange }: { onChange: (t: SilkTuning) => void }) {
  const appliedPreset = useRef<string>(DEFAULT_PRESET);
  const latest = useRef<DialValues>({ ...d, preset: DEFAULT_PRESET });

  const dial = useDialKitController("Silk playground", CONFIG, {
    onAction: (action: string) => {
      if (action.endsWith("reset")) {
        appliedPreset.current = DEFAULT_PRESET;
        dial.resetValues();
      } else if (action.endsWith("logValues")) {
        console.log(JSON.stringify(latest.current, null, 2));
      }
    },
  });
  const api = useRef(dial);
  api.current = dial;

  const v = dial.values;
  const values = {
    preset: v.preset,
    ...v.pattern, ...v.halftone, ...v.screen, ...v.color, ...v.mouse,
  } as unknown as DialValues;
  const serialized = JSON.stringify(values);

  useEffect(() => {
    const next = JSON.parse(serialized) as DialValues;
    // A newly picked preset writes every dial; dials stay editable afterwards.
    if (next.preset !== appliedPreset.current) {
      appliedPreset.current = next.preset;
      api.current.setValues(toDials(SILK_PRESETS[next.preset as PresetName]));
      return;
    }
    latest.current = next;
    onChange(next);
  }, [serialized, onChange]);

  useEffect(() => {
    window.__silkDial = Object.freeze({
      set: (next: { preset?: PresetName; reactivity?: Reactivity } & Partial<SilkTuning>) => {
        const { preset, reactivity, ...rest } = next;
        const base = preset && SILK_PRESETS[preset]
          ? { ...SILK_PRESETS[preset], preset }
          : latest.current;
        const merged = { ...base, ...rest } as DialValues;
        if (reactivity && REACTIVITY_MODES.includes(reactivity)) merged.reactivity = reactivity;
        if (preset && SILK_PRESETS[preset]) appliedPreset.current = preset;
        latest.current = merged;
        api.current.setValues({ preset: merged.preset, ...toDials(merged) });
      },
      get: () => latest.current,
    });
    return () => {
      delete window.__silkDial;
      onChange(SILK_PRESETS[DEFAULT_PRESET]);
    };
  }, [onChange]);

  // `next dev` already mounts a DialRoot (DevDialRoot); production does not.
  if (process.env.NODE_ENV === "development") return null;
  return createPortal(<DialRoot productionEnabled defaultOpen />, document.body);
}
