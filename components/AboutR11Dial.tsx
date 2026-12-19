"use client";

/**
 * DialKit 3 playground for /about (collapsed by default, internal only).
 *
 * Loaded with a gated import() from AboutDirectionH (local dev, Vercel previews,
 * or `?dial=1`), so public visitors never download it. It imports `dialkit-real`
 * because next.config aliases plain `dialkit` to a no-op stub in production
 * builds, and Mudit tunes on previews, which are production builds.
 *
 * Picking a preset (or "Re-apply preset") writes that preset's print values into
 * the sliders; every slider stays editable afterwards.
 */

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type MutableRefObject } from "react";
import { DialRoot, useDialKitController } from "dialkit-real";
import "dialkit/styles.css";
import "./AboutR11Dial.css";
import type { R11AudioBands } from "@/lib/aboutR11Audio";
import { R17_PHOTO_SRC } from "@/lib/aboutR17Subjects";
import {
  R11_TUNING_DEFAULTS as D,
  R17_PRESETS,
  type R11Tuning,
  type R17PresetId,
  type R17SubjectChoice,
} from "@/lib/aboutR11Tuning";
import type { InkInfill } from "@/lib/aboutR17TrashMachine";

type Slider = [number, number, number, number];

const IMAGE_CHOICES = [
  { value: R17_PHOTO_SRC["gskt-00"], label: "GSKT-00" },
  { value: R17_PHOTO_SRC["the-marias"], label: "The Marías" },
  { value: R17_PHOTO_SRC.london, label: "London" },
  { value: R17_PHOTO_SRC["getty-villa"], label: "Getty Villa" },
  { value: R17_PHOTO_SRC["table-tennis"], label: "Table tennis" },
  { value: R17_PHOTO_SRC["sf-christmas"], label: "SF Christmas" },
  { value: "/images/about/r10/cursor.webp", label: "Cursor @ UCLA" },
  { value: "/images/about/r10/product-space.webp", label: "Product Space" },
  { value: "/images/about/r10/cec.webp", label: "CEC" },
];

function buildConfig(bandsRef: MutableRefObject<R11AudioBands>) {
  const monitor = (read: () => number) =>
    ({ type: "monitor" as const, read, min: 0, max: 1.4, interval: 60, decimals: 2 });
  return {
    look: {
      preset: {
        type: "select" as const,
        default: "trash-machine",
        options: [
          { value: "trash-machine", label: "Trash Machine" },
          { value: "technical-outline", label: "Technical Outline" },
          { value: "heavy-stamp", label: "Heavy Stamp" },
          { value: "keyboard-echo", label: "Keyboard Echo" },
          { value: "whisper-ambient", label: "Whisper Ambient" },
        ],
      },
      infillStyle: {
        type: "select" as const,
        default: D.infill as string,
        options: ["mixed", "solid-ink", "hollow-rings", "concentric"],
      },
      ambientBlend: [D.ambientBlend, 0, 0.97, 0.01] as Slider,
      reapplyPreset: { type: "action" as const, label: "Re-apply preset" },
    },
    inkBleed: {
      gooeyEnabled: D.gooey,
      inkBleed: [D.inkBleed, 0.6, 10, 0.1] as Slider,
      stampThreshold: [D.stampThreshold, 0, 1, 0.01] as Slider,
      inkCrispness: [D.inkCrispness, 0, 1, 0.01] as Slider,
    },
    dotsAndOutlines: {
      pitch: [D.pitch, 5, 14, 0.25] as Slider,
      dotScale: [D.dotScale, 0.4, 1.6, 0.01] as Slider,
      outlineMix: [D.outlineMix, 0, 1, 0.01] as Slider,
      outlineWidth: [D.outlineWidth, 0.3, 2.4, 0.05] as Slider,
      toneRange: {
        type: "range" as const,
        default: [...D.toneRange] as [number, number],
        min: 0,
        max: 100,
        step: 1,
        unit: "%",
      },
    },
    pageMorph: {
      _collapsed: true,
      patchesVisible: D.patchesVisible,
      autoMorph: D.autoMorph,
      morphSpeed: [D.morphSpeed, 0.2, 4, 0.05] as Slider,
      subject: {
        type: "select" as const,
        default: D.subject as string,
        options: [
          "auto",
          "keyboard-blueprint",
          "gskt-00",
          "the-marias",
          "london",
          "getty-villa",
          "table-tennis",
          "sf-christmas",
          "silk-wave",
        ],
      },
      customImage: { type: "image" as const, options: IMAGE_CHOICES, default: "" },
      patchOpacity: [D.patchOpacity, 0, 3, 0.05] as Slider,
      nextSubject: { type: "action" as const, label: "Morph to next subject" },
    },
    playerAndAudio: {
      _collapsed: true,
      reactive: D.reactive,
      audioGain: [D.gain, 0, 2.5, 0.05] as Slider,
      bassMelt: [D.bassMelt, 0, 1.5, 0.05] as Slider,
      cursorReveal: D.cursorReveal,
      cursorRadius: [D.cursorRadius, 40, 220, 2] as Slider,
      coverTint: [D.coverTint, 0, 1, 0.01] as Slider,
      bass: monitor(() => bandsRef.current.bass),
      mid: monitor(() => bandsRef.current.mid),
      treble: monitor(() => bandsRef.current.treble),
      flux: monitor(() => bandsRef.current.flux),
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
  const [morphStep, setMorphStep] = useState(0);
  const applyRef = useRef<() => void>(() => {});

  const dial = useDialKitController("About · Trash Machine", config, {
    id: "about-r17-trash-machine-v1",
    persist: true,
    onAction: (action) => {
      if (action.endsWith("nextSubject")) setMorphStep((n) => n + 1);
      else if (action.endsWith("reapplyPreset")) applyRef.current();
    },
  });
  const v = dial.values;

  const applyPreset = () => {
    const p = R17_PRESETS[dial.getValues().look.preset as R17PresetId];
    if (!p) return;
    dial.setValues({
      look: { infillStyle: p.infill, ambientBlend: p.ambientBlend },
      inkBleed: {
        gooeyEnabled: p.gooey,
        inkBleed: p.inkBleed,
        stampThreshold: p.stampThreshold,
        inkCrispness: p.inkCrispness,
      },
      dotsAndOutlines: {
        pitch: p.pitch,
        dotScale: p.dotScale,
        outlineMix: p.outlineMix,
        outlineWidth: p.outlineWidth,
        toneRange: [...p.toneRange] as [number, number],
      },
      pageMorph: { subject: p.subject, morphSpeed: p.morphSpeed, customImage: "" },
    });
  };
  useEffect(() => {
    applyRef.current = applyPreset;
  });

  // Apply a preset only when the selection really changes. Saved values are
  // restored when the panel registers, before this first read, so a reload never
  // stamps the preset over tweaks. getValues() (not `v`) is always current.
  const presetRef = useRef<string | null>(null);
  useEffect(() => {
    const preset = dial.getValues().look.preset;
    if (presetRef.current !== null && presetRef.current !== preset) applyRef.current();
    presetRef.current = preset;
  }, [v.look.preset]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const morph = v.pageMorph;
    const play = v.playerAndAudio;
    const marks = v.dotsAndOutlines;
    onChange({
      ...D,
      infill: v.look.infillStyle as InkInfill,
      ambientBlend: v.look.ambientBlend,
      gooey: v.inkBleed.gooeyEnabled,
      inkBleed: v.inkBleed.inkBleed,
      stampThreshold: v.inkBleed.stampThreshold,
      inkCrispness: v.inkBleed.inkCrispness,
      pitch: marks.pitch,
      dotScale: marks.dotScale,
      outlineMix: marks.outlineMix,
      outlineWidth: marks.outlineWidth,
      toneRange: marks.toneRange,
      patchesVisible: morph.patchesVisible,
      autoMorph: morph.autoMorph,
      morphSpeed: morph.morphSpeed,
      subject: morph.subject as R17SubjectChoice,
      customImage: morph.customImage,
      patchOpacity: morph.patchOpacity,
      morphStep,
      reactive: play.reactive,
      gain: play.audioGain,
      bassMelt: play.bassMelt,
      cursorReveal: play.cursorReveal,
      cursorRadius: play.cursorRadius,
      coverTint: play.coverTint,
    });
  }, [v, morphStep, onChange]);

  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => "light" as const);
  // DialRoot is a body-level popover; only mount it after hydration.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) return null;
  return <DialRoot position="bottom-right" theme={theme} defaultOpen={false} productionEnabled />;
}
