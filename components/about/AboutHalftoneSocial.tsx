"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import CopyEmail from "@/components/CopyEmail";
import { HalftoneDotField } from "@/components/HalftoneDotField";
import { useHalftoneMorph } from "@/components/useHalftoneMorph";
import type { FooterLinkItem } from "@/lib/site";
import { ABOUT_TEXT_HALFTONE_DK } from "./aboutHalftoneMasks";

function canFineHover() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches
  );
}

/**
 * Text label that morphs into halftone dots on hover/focus/tap using the
 * site's shared HalftoneDotField + useHalftoneMorph pipeline.
 * Lazy-mounts the dot field only on first interaction (0 filters at rest).
 */
function HalftoneSocialText({
  label,
  active,
  armed,
}: {
  label: string;
  active: boolean;
  armed: boolean;
}) {
  const reduced = useReducedMotion();
  const morphOn = !reduced && active;
  const { filterId, t } = useHalftoneMorph(ABOUT_TEXT_HALFTONE_DK, morphOn);

  const overlayTransition = { duration: 0.25, ease: "easeInOut" as const };
  const baseTransition = {
    duration: morphOn ? 0.25 : 0.14,
    ease: "easeInOut" as const,
  };

  if (reduced) {
    return <span className="about-ed-social-text">{label}</span>;
  }

  return (
    <span className="about-ed-ht-text-wrap">
      <motion.span
        className="about-ed-social-text"
        initial={false}
        animate={{ opacity: morphOn ? 0 : 1 }}
        transition={baseTransition}
      >
        {label}
      </motion.span>
      {armed && (
        <motion.span
          aria-hidden="true"
          className="about-ed-ht-text-overlay"
          initial={false}
          animate={{ opacity: morphOn ? 1 : 0 }}
          transition={overlayTransition}
        >
          <HalftoneDotField
            id={`${filterId}-social`}
            dk={ABOUT_TEXT_HALFTONE_DK}
            hoverColor="var(--color-text-1, var(--color-text-primary))"
            t={t}
            content={{
              type: "text",
              text: label,
              fontWeight: 400,
              fontSizePx: 15,
              lineHeightPx: 20,
            }}
          />
        </motion.span>
      )}
    </span>
  );
}

function useSocialMorphState() {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [tapped, setTapped] = useState(false);
  const [armed, setArmed] = useState(false);
  const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onTouchStart = () => setHovered(false);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    };
  }, []);

  const handlers = {
    onMouseEnter: () => {
      if (canFineHover()) {
        setArmed(true);
        setHovered(true);
      }
    },
    onMouseLeave: () => {
      setHovered(false);
      setTapped(false);
    },
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      if (e.target instanceof HTMLElement && e.target.matches(":focus-visible")) {
        setArmed(true);
        setFocused(true);
      }
    },
    onBlur: () => setFocused(false),
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType === "touch" || e.pointerType === "pen") {
        setHovered(false);
        setArmed(true);
        setTapped(true);
        if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
        tapTimerRef.current = setTimeout(() => setTapped(false), 300);
      }
    },
    onPointerCancel: () => {
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
      setTapped(false);
    },
  };

  return { active: hovered || focused || tapped, armed, handlers };
}

/**
 * Editorial social link for the About bio rail.
 * Supports external links and the CopyEmail clipboard action.
 */
export function AboutHalftoneSocial({ item }: { item: FooterLinkItem }) {
  const { active, armed, handlers } = useSocialMorphState();

  if ("copyEmail" in item) {
    return (
      <span className="about-ed-social-host" {...handlers}>
        <CopyEmail unstyled className="about-ed-social hit-min">
          <HalftoneSocialText label={item.label} active={active} armed={armed} />
        </CopyEmail>
      </span>
    );
  }

  return (
    <a
      href={item.href}
      target="_blank"
      rel="noopener noreferrer"
      className="about-ed-social hit-min"
      {...handlers}
    >
      <HalftoneSocialText label={item.label} active={active} armed={armed} />
    </a>
  );
}
