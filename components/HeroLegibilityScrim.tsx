"use client";

import { useDialKit } from "dialkit";

const DEFAULT_OPACITY = 0.48;

/**
 * Subtle feathered legibility scrim anchored to `.hero-text-stack` (the tight
 * bounding box of the hero headline + sub line).
 *
 * Production renders a single theme-independent `<div>` using
 * `background-color: var(--color-bg)` masked by the pre-baked lossless WebP
 * squircle in `app/hero-scrim.css`. Because `var(--color-bg)` and the inline
 * mask both resolve in render-blocking CSS before first paint, there is no
 * theme-mismatch hydration flicker and zero per-frame layout work.
 */
export default function HeroLegibilityScrim() {
  const dk = useDialKit("Hero Scrim", {
    opacity: [DEFAULT_OPACITY, 0, 1, 0.01],
    padX: [104, 16, 160, 1],
    padY: [64, 12, 120, 1],
    debug: false,
  });

  const isDefault =
    dk.opacity === DEFAULT_OPACITY &&
    dk.padX === 104 &&
    dk.padY === 64;

  const customStyle: React.CSSProperties | undefined = isDefault
    ? undefined
    : {
        opacity: dk.opacity / DEFAULT_OPACITY,
        ["--scrim-pad-x" as string]: `${dk.padX}px`,
        ["--scrim-pad-y" as string]: `${dk.padY}px`,
      };

  return (
    <div
      className="hero-scrim hero-scrim--masked ph-no-capture"
      data-hero-scrim
      aria-hidden="true"
      style={customStyle}
    >
      {dk.debug && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            border: "1px dashed rgba(255,64,64,0.8)",
            borderRadius: "24px",
            pointerEvents: "none",
          }}
        />
      )}
    </div>
  );
}
