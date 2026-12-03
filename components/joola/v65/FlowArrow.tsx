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
