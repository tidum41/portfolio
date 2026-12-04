import type { CSSProperties } from "react";
import "./flow-arrow.css";

/*
 * v65 (t452 #5, #11): the shared flow connector. Horizontal and vertical variants. The line starts at the source node's
 * edge and the open chevron tip lands on the target node's edge. Place it inside the source node's wrapper (position:
 * relative); `--fa-gap` is the gap it spans. `free` drops the default placement for callers that position it themselves.
 */
export function FlowArrow({ dir, className, free }: { dir: "x" | "y"; className?: string; free?: boolean }) {
  const cls = `fa fa--${dir}${free ? " fa--free" : ""}${className ? ` ${className}` : ""}`;
  return dir === "x" ? (
    <svg className={cls} aria-hidden="true" focusable="false">
      <line x1="0" y1="5" x2="100%" y2="5" />
      <svg x="100%" y="5" overflow="visible"><path d="M-4.5 -4.5 L0 0 L-4.5 4.5" /></svg>
    </svg>
  ) : (
    <svg className={cls} aria-hidden="true" focusable="false">
      <line x1="5" y1="0" x2="5" y2="100%" />
      <svg x="5" y="100%" overflow="visible"><path d="M-4.5 -4.5 L0 0 L4.5 -4.5" /></svg>
    </svg>
  );
}

/** Plain 1.5px wire (no head), for stems and rails. */
export function FlowWire({ dir, className }: { dir: "x" | "y"; className?: string }) {
  return dir === "x" ? (
    <svg className={`fa fa--free${className ? ` ${className}` : ""}`} aria-hidden="true" focusable="false"><line x1="0" y1="5" x2="100%" y2="5" /></svg>
  ) : (
    <svg className={`fa fa--free${className ? ` ${className}` : ""}`} aria-hidden="true" focusable="false"><line x1="5" y1="0" x2="5" y2="100%" /></svg>
  );
}

/*
 * Fixed-size corner pieces (rounded corners, radius 8) that join straight FlowWire runs into one continuous wire.
 * `chev` adds the open chevron at the top end (loop return arrowhead).
 */
const CORNERS = {
  "down-left": { w: 16, h: 24, d: "M0 0 V16 A8 8 0 0 0 8 24" },
  "down-right": { w: 16, h: 24, d: "M16 0 V16 A8 8 0 0 1 8 24" },
  "down-right-out": { w: 16, h: 24, d: "M0 0 V16 A8 8 0 0 1 -8 24" },
  "stem": { w: 16, h: 24, d: "M0 0 V24" },
  "side": { w: 16, h: 176, d: "M16 0 H8 A8 8 0 0 0 0 8 V168 A8 8 0 0 0 8 176 H16" },
} as const;

export function FlowCorner({ kind, chev, className, style }: { kind: keyof typeof CORNERS; chev?: boolean; className?: string; style?: CSSProperties }) {
  const c = CORNERS[kind];
  return (
    <svg className={`fa-s${className ? ` ${className}` : ""}`} style={style} width={c.w} height={c.h} aria-hidden="true" focusable="false">
      <path d={c.d} />
      {chev ? <path d="M-4.5 4.5 L0 0 L4.5 4.5" /> : null}
    </svg>
  );
}
