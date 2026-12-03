"use client";

import { motion, useReducedMotion } from "framer-motion";
import { HalftoneDotField } from "@/components/HalftoneDotField";
import { useHalftoneMorph } from "@/components/useHalftoneMorph";
import {
  ABOUT_ICON_HALFTONE_DK,
  CAMERA_CLONE_INNER,
  CAMERA_MASK_SVG,
  PAUSE_CLONE_INNER,
  PAUSE_MASK_SVG,
  PLAY_CLONE_INNER,
  PLAY_MASK_SVG,
} from "./aboutHalftoneMasks";

export type AboutIconKind = "camera" | "play" | "pause";

const ICON_CONFIG: Record<
  AboutIconKind,
  { size: number; svgMarkup: string; cloneInner: string }
> = {
  camera: { size: 15, svgMarkup: CAMERA_MASK_SVG, cloneInner: CAMERA_CLONE_INNER },
  play: { size: 14, svgMarkup: PLAY_MASK_SVG, cloneInner: PLAY_CLONE_INNER },
  pause: { size: 14, svgMarkup: PAUSE_MASK_SVG, cloneInner: PAUSE_CLONE_INNER },
};

function StaticIconSvg({ kind, size }: { kind: AboutIconKind; size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {kind === "camera" && (
        <>
          <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
          <circle cx="12" cy="13" r="4" />
        </>
      )}
      {kind === "play" && <polygon points="6 4 20 12 6 20 6 4" />}
      {kind === "pause" && (
        <>
          <line x1="8" y1="5" x2="8" y2="19" />
          <line x1="16" y1="5" x2="16" y2="19" />
        </>
      )}
    </svg>
  );
}

/**
 * Feather-style icon with lazy-mounted halftone dot morph on hover/tap.
 * Caller passes `armed` from interaction handlers so 0 SVG filters mount at rest.
 * Under prefers-reduced-motion renders only the crisp static SVG.
 */
export function AboutHalftoneIcon({
  kind,
  active,
  armed,
  hoverColor = "var(--color-text-1, var(--color-text-primary))",
}: {
  kind: AboutIconKind;
  active: boolean;
  armed: boolean;
  hoverColor?: string;
}) {
  const reduced = useReducedMotion();
  const morphOn = !reduced && active;
  const { filterId, t } = useHalftoneMorph(ABOUT_ICON_HALFTONE_DK, morphOn);
  const cfg = ICON_CONFIG[kind];

  const durationSec = reduced ? 0 : morphOn ? 0.22 : 0.25;
  const baseDurationSec = reduced ? 0 : morphOn ? 0.22 : 0.12;

  return (
    <span
      className="about-ed-ht-icon"
      style={{ width: cfg.size, height: cfg.size }}
    >
      <motion.span
        className="about-ed-ht-layer"
        initial={false}
        animate={{ opacity: morphOn ? 0 : 1 }}
        transition={{ duration: baseDurationSec, ease: "easeInOut" }}
      >
        <StaticIconSvg kind={kind} size={cfg.size} />
      </motion.span>
      {armed && !reduced && (
        <motion.span
          className="about-ed-ht-layer"
          initial={false}
          animate={{ opacity: morphOn ? 1 : 0 }}
          transition={{ duration: durationSec, ease: "easeInOut" }}
        >
          <HalftoneDotField
            id={`${filterId}-${kind}`}
            dk={ABOUT_ICON_HALFTONE_DK}
            hoverColor={hoverColor}
            t={t}
            content={{
              type: "icon",
              svgMarkup: cfg.svgMarkup,
              sizeCss: cfg.size,
              cloneInner: cfg.cloneInner,
            }}
          />
        </motion.span>
      )}
    </span>
  );
}
