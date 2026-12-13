import "./flow-arrow.css";

/*
 * v65 (t452 #5, #11): the shared flow connector. Horizontal and vertical variants. The line starts just past the source
 * node and the open chevron tip stops just short of the target node (t462, flow-arrow.css). Place it inside the source
 * node's wrapper (position: relative, no border); `--fa-gap` is the gap between the two nodes.
 */
export function FlowArrow({ dir, className }: { dir: "x" | "y"; className?: string }) {
  const cls = `fa fa--${dir}${className ? ` ${className}` : ""}`;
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

/** Plain 1.5px wire (no head), for straight runs. */
export function FlowWire({ dir, className }: { dir: "x" | "y"; className?: string }) {
  return dir === "x" ? (
    <svg className={`fa fa--free${className ? ` ${className}` : ""}`} aria-hidden="true" focusable="false"><line x1="0" y1="5" x2="100%" y2="5" /></svg>
  ) : (
    <svg className={`fa fa--free${className ? ` ${className}` : ""}`} aria-hidden="true" focusable="false"><line x1="5" y1="0" x2="5" y2="100%" /></svg>
  );
}

/*
 * Fixed-size corner pieces (rounded corners, radius 8) that join straight FlowWire runs into one continuous wire. Each
 * one leaves a box above it, so its vertical leg starts `y` px down and the round cap never touches the box (t462).
 * `chev` adds the open chevron at that top end (loop return arrowhead), with 1px more clearance for the tip.
 */
const CORNERS = {
  "down-left": { w: 16, h: 24, d: (y: number) => `M0 ${y} V16 A8 8 0 0 0 8 24` },
  "down-right": { w: 16, h: 24, d: (y: number) => `M16 ${y} V16 A8 8 0 0 1 8 24` },
} as const;

export function FlowCorner({ kind, chev, className }: { kind: keyof typeof CORNERS; chev?: boolean; className?: string }) {
  const c = CORNERS[kind];
  const y = chev ? 3 : 2;
  return (
    <svg className={`fa-s${className ? ` ${className}` : ""}`} width={c.w} height={c.h} aria-hidden="true" focusable="false">
      <path d={c.d(y)} />
      {chev ? <path d={`M-4.5 ${y + 4.5} L0 ${y} L4.5 ${y + 4.5}`} /> : null}
    </svg>
  );
}

/*
 * t535: 16x16 r8 corners for a loop that leaves and enters nodes from the side (phone Problem flow); the vertical run is at x = 16.
 * right-up: out of the source node's right edge (2px clear), right, then up. up-left: down into the corner, then left into the target,
 * with the open chevron, tip 3px clear of the node (t462).
 */
export function FlowCornerSide({ kind, className }: { kind: "right-up" | "up-left"; className?: string }) {
  return (
    <svg className={`fa-s${className ? ` ${className}` : ""}`} width={16} height={16} aria-hidden="true" focusable="false">
      {kind === "right-up" ? (
        <path d="M2 16 H8 A8 8 0 0 0 16 8 V0" />
      ) : (
        <>
          <path d="M16 16 V8 A8 8 0 0 0 8 0 H3" />
          <path d="M7.5 -4.5 L3 0 L7.5 4.5" />
        </>
      )}
    </svg>
  );
}
