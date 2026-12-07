"use client";

// ?silk=dial playground. Loaded lazily by PS3Silk. Imports the real DialKit by
// path because next.config aliases "dialkit" to a no-op stub in production.
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { DialRoot, useDialKitController } from "../node_modules/dialkit/dist/index.js";
import "dialkit/styles.css";
import {
  CELL_CLIP_OPTIONS, DEFAULT_PRESET, LATTICE_TYPES, PRESET_NAMES, REACTIVITY_MODES, SILK_PRESETS,
  type PresetName, type Reactivity, type SilkTuning,
} from "@/lib/silkTuning";

const d = SILK_PRESETS[DEFAULT_PRESET];

function toDials(t: SilkTuning) {
  return {
    pattern: { amplitude: t.amplitude, frequency: t.frequency, speed: t.speed, thickness: t.thickness, layerMix: t.layerMix },
    halftone: { dotSize: t.dotSize, intensity: t.intensity, pitch: t.pitch, softness: t.softness, gamma: t.gamma },
    screen: {
      rMin: t.rMin, rMax: t.rMax, toneContrast: t.toneContrast,
      screenAngle: t.screenAngle, lattice: t.lattice, jitter: t.jitter,
      cellClip: t.cellClip, secondAngle: t.secondAngle, secondAmount: t.secondAmount,
    },
    color: { colorSource: t.colorSource, customColor: t.customColor, brightness: t.brightness },
    mouse: { reactivity: t.reactivity, strength: t.strength, radius: t.radius, smoothing: t.smoothing, liveWarp: t.liveWarp },
  };
}

const CONFIG = {
  preset: { type: "select" as const, options: [...PRESET_NAMES], default: DEFAULT_PRESET as string },
  pattern: {
    amplitude: [d.amplitude, 0, 2, 0.01] as [number, number, number, number],
    frequency: [d.frequency, 0.3, 3, 0.01] as [number, number, number, number],
    speed: [d.speed, 0, 4, 0.05] as [number, number, number, number],
    thickness: [d.thickness, 0.3, 2.5, 0.01] as [number, number, number, number],
    layerMix: [d.layerMix, 0, 1, 0.01] as [number, number, number, number],
  },
  halftone: {
    dotSize: [d.dotSize, 0.4, 2, 0.01] as [number, number, number, number],
    intensity: [d.intensity, 0, 1, 0.01] as [number, number, number, number],
    pitch: [d.pitch, 2, 12, 0.5] as [number, number, number, number],
    softness: [d.softness, 0.1, 3, 0.05] as [number, number, number, number],
    gamma: [d.gamma, 0.4, 2.5, 0.05] as [number, number, number, number],
  },
  screen: {
    rMin: [d.rMin, 0, 1, 0.01] as [number, number, number, number],
    rMax: [d.rMax, 0.2, 2, 0.01] as [number, number, number, number],
    toneContrast: [d.toneContrast, 0.4, 3, 0.05] as [number, number, number, number],
    screenAngle: [d.screenAngle, 0, 90, 1] as [number, number, number, number],
    lattice: { type: "select" as const, options: [...LATTICE_TYPES], default: d.lattice as string },
    jitter: [d.jitter, 0, 1, 0.01] as [number, number, number, number],
    cellClip: { type: "select" as const, options: [...CELL_CLIP_OPTIONS], default: d.cellClip as string },
    secondAngle: [d.secondAngle, 0, 90, 1] as [number, number, number, number],
    secondAmount: [d.secondAmount, 0, 1, 0.01] as [number, number, number, number],
  },
  color: {
    colorSource: { type: "select" as const, options: ["Theme", "Custom"], default: d.colorSource as string },
    customColor: { type: "color" as const, default: d.customColor },
    brightness: [d.brightness, 0, 2, 0.01] as [number, number, number, number],
  },
  mouse: {
    reactivity: { type: "select" as const, options: [...REACTIVITY_MODES], default: d.reactivity as string },
    strength: [d.strength, 0, 1, 0.01] as [number, number, number, number],
    radius: [d.radius, 40, 400, 5] as [number, number, number, number],
    smoothing: [d.smoothing, 0.02, 0.5, 0.01] as [number, number, number, number],
    liveWarp: [d.liveWarp, 0, 1, 0.05] as [number, number, number, number],
  },
  reset: { type: "action" as const, label: "Reset" },
  logValues: { type: "action" as const, label: "Log values" },
};

declare global {
  interface Window {
    __silkDial?: Readonly<{
      set: (next: { preset?: PresetName; reactivity?: Reactivity } & Partial<SilkTuning>) => void;
      get: () => SilkTuning & { preset: string };
    }>;
  }
}

export default function SilkDialPlayground({ onChange }: { onChange: (t: SilkTuning) => void }) {
  const appliedPreset = useRef<string>(DEFAULT_PRESET);
  const latest = useRef<SilkTuning & { preset: string }>({ ...d, preset: DEFAULT_PRESET });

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
  } as unknown as SilkTuning & { preset: string };
  const serialized = JSON.stringify(values);

  useEffect(() => {
    const next = JSON.parse(serialized) as SilkTuning & { preset: string };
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
        const merged = { ...base, ...rest } as SilkTuning & { preset: string };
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
