"use client";

import { useEffect } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { OUTLINE_WORDS_15, type OutlineDroplet, type OutlineWord } from "./outlineMorphData15";
import { OUTLINE_MORPH_S } from "./outlineMorphLoader";

export type NavActiveVariant = "1" | "2" | "3";

// CSS `ease` cubic-bezier for active-state settle & route transitions (0.25s ease).
const NAV_ACTIVE_EASE: [number, number, number, number] = [0.25, 0.1, 0.25, 1];
const NAV_ACTIVE_S = 0.25;

type AnalyzedWord = {
  readonly word: OutlineWord;
  readonly baselineDroplets: readonly OutlineDroplet[];
};

function dropletCenterY(endPath: string): number {
  const nums = endPath.match(/-?[\d.]+/g);
  if (!nums || nums.length < 2) return 10;
  let sy = 0;
  let count = 0;
  for (let i = 1; i < nums.length; i += 2) {
    sy += Number(nums[i]);
    count++;
  }
  return count > 0 ? sy / count : 10;
}

// Only the 15px design-system set: <html data-ds="1"> is always on.
const ANALYZED_WORDS = new Map<string, AnalyzedWord>(
  OUTLINE_WORDS_15.map((word) => {
    const baselineDroplets = word.droplets.filter((d) => dropletCenterY(d.end) >= 14.5);
    return [word.label, { word, baselineDroplets }];
  }),
);

function DropletPath({
  start,
  end,
  progress,
}: {
  start: string;
  end: string;
  progress: MotionValue<number>;
}) {
  const d = useTransform(progress, [0, 1], [start, end]);
  return <motion.path d={d} fill="currentColor" />;
}

/**
 * Solid sans letter pieces that deform into the halftone dots.
 * `active` drives the shape (and, unless `emphasized`, the color) from
 * the outline to the dots. Reduced motion jumps to the target.
 *
 * When `activeVariant` is set (?navactive=1|2|3), the active page item settles
 * out of the live hover morph into a persistent, minimal halftone presence:
 *   "1" — Settled Halftone Echo: exact end-droplets linger behind crisp glyphs
 *         at a subtle half-pitch offset (+1.5px, +2px), reunifying on hover.
 *   "2" — Precipitated Baseline Droplets: the word's own baseline end-droplets
 *         settle 3.5px under each letter's stems, rising back in on hover.
 *   "3" — Two-Tier Halftone Wake: the word's own baseline end-droplets settle
 *         into a staggered 2.25px-pitch two-row halftone fade beneath the stems,
 *         folding seamlessly back into the glyphs on hover or route change.
 */
export default function OutlineMorphWord({
  label,
  active,
  emphasized = false,
  activeVariant = null,
  duration = OUTLINE_MORPH_S,
  pinned = null,
}: {
  label: string;
  active: boolean;
  /** Current page: rest in primary so the tab still reads as selected. */
  emphasized?: boolean;
  /** Preview-only active-state halftone variant (?navactive=1|2|3). */
  activeVariant?: NavActiveVariant | null;
  duration?: number;
  /** Lab only. Pins the morph at this progress instead of 0 or 1. */
  pinned?: number | null;
}) {
  const reduced = useReducedMotion();
  // Start at rest (or a lab pin). Hover mounts this after the server letter,
  // and the effect below eases from that rest pose into the dots — same
  // 0.32s curve as when the word lived in the first-load bundle.
  const progress = useMotionValue(pinned ?? 0);

  const entry =
    ANALYZED_WORDS.get(label) ||
    ANALYZED_WORDS.get(label.charAt(0).toUpperCase() + label.slice(1).toLowerCase());

  useEffect(() => {
    const target = pinned != null ? pinned : active ? 1 : 0;
    if (reduced) {
      progress.set(target);
      return;
    }
    const settlingActive = Boolean(activeVariant && emphasized && !active);
    const controls = animate(progress, target, {
      duration: settlingActive ? NAV_ACTIVE_S : duration,
      ease: settlingActive ? NAV_ACTIVE_EASE : "easeInOut",
    });
    return () => controls.stop();
  }, [active, activeVariant, emphasized, pinned, duration, reduced, progress]);

  if (!entry) {
    return (
      <span
        style={{
          fontSize: "var(--type-chrome, var(--fs-body))",
          fontWeight: 400,
          lineHeight: "var(--type-chrome-lh, 24px)",
          color: (emphasized || active)
            ? "var(--color-text-primary)"
            : "var(--color-text-muted)",
          transition: "color 0.25s ease",
        }}
      >
        {label}
      </span>
    );
  }

  const { word, baselineDroplets } = entry;
  const morphColor = emphasized
    ? "var(--color-text-primary)"
    : "color-mix(in srgb, var(--color-text-muted), var(--color-text-primary) calc(var(--nav-morph, 0) * 100%))";
  // Settled active halftone layer is visible when this link is the current page
  // and not actively morphed into the full hover dot state.
  const settled = Boolean(activeVariant && emphasized && !active);

  return (
    <motion.span
      className="ow-ds"
      style={{
        display: "inline-flex",
        alignItems: "center",
        height: word.height,
        color: morphColor,
        transition: activeVariant && !reduced && !active ? "color 0.25s ease" : undefined,
        ["--nav-morph" as string]: progress,
      }}
    >
      <svg
        width={word.width}
        height={word.height}
        viewBox={`0 0 ${word.width} ${word.height}`}
        aria-hidden
        style={{ display: "block", overflow: "visible" }}
      >
        {/* Take 1 (?navactive=1): full-word halftone droplet echo behind crisp glyphs */}
        {activeVariant === "1" ? (
          <g
            className="nav-ht-layer nav-ht-echo"
            data-settled={settled ? "true" : "false"}
          >
            {word.droplets.map((droplet, index) => (
              <path key={index} d={droplet.end} fill="currentColor" />
            ))}
          </g>
        ) : null}

        {/* Take 2 (?navactive=2): word-born baseline droplets precipitated below stems */}
        {activeVariant === "2" ? (
          <g
            className="nav-ht-layer nav-ht-precip"
            data-settled={settled ? "true" : "false"}
          >
            {baselineDroplets.map((droplet, index) => (
              <path key={index} d={droplet.end} fill="currentColor" />
            ))}
          </g>
        ) : null}

        {/* Take 3 (?navactive=3): two-tier staggered 2.25px-pitch halftone wake */}
        {activeVariant === "3" ? (
          <>
            <g
              className="nav-ht-layer nav-ht-wake-a"
              data-settled={settled ? "true" : "false"}
            >
              {baselineDroplets.map((droplet, index) => (
                <path key={index} d={droplet.end} fill="currentColor" />
              ))}
            </g>
            <g
              className="nav-ht-layer nav-ht-wake-b"
              data-settled={settled ? "true" : "false"}
            >
              {baselineDroplets.map((droplet, index) => (
                <path key={index} d={droplet.end} fill="currentColor" />
              ))}
            </g>
          </>
        ) : null}

        {/* Primary glyph droplets (100% solid & crisp at rest; morph on hover) */}
        {word.droplets.map((droplet, index) => (
          <DropletPath
            key={index}
            start={droplet.start}
            end={droplet.end}
            progress={progress}
          />
        ))}
      </svg>
    </motion.span>
  );
}
