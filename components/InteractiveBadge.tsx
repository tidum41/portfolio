"use client";

import { motion, useReducedMotion } from "framer-motion";
import { SPAWN_FROM_OPACITY } from "@/lib/motion";

export default function InteractiveBadge() {
  const reduced = useReducedMotion();

  return (
    <motion.div
      className="interactive-badge"
      initial={{ opacity: SPAWN_FROM_OPACITY }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, margin: "-20px" }}
      transition={{ duration: reduced ? 0 : 0.28, ease: [0.16, 1, 0.3, 1] }}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        padding: "8px 12px",
        background: "var(--color-badge-bg)",
        // Neutral grey border (see .interactive-badge in globals.css for the
        // light/dark values) — lighter than --color-border-subtle so it
        // still reads as "interactive," without leaning on an accent color.
        borderWidth: 1,
        borderStyle: "solid",
        borderRadius: "var(--corner-md, 12px)",
        boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
        color: "var(--color-text-card-sub)",
      }}
    >
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width={20} height={20} style={{ flexShrink: 0 }}>
        <path d="M64,76a52,52,0,0,1,104,0" fill="none" stroke="currentColor" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M72,224,42.68,174a20,20,0,0,1,34.64-20L96,184V76a20,20,0,0,1,40,0v56a20,20,0,0,1,40,0v16a20,20,0,0,1,40,0v36c0,24-8,40-8,40" fill="none" stroke="currentColor" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span style={{
        fontFamily: "var(--font-sans)",
        fontWeight: 500,
        fontSize: "var(--type-sm, 15px)",
        lineHeight: "var(--type-sm-lh, 18px)",
        color: "var(--color-text-card-sub)",
        whiteSpace: "nowrap",
      }}>Interactive</span>
    </motion.div>
  );
}
