import type { CSSProperties, ReactNode } from "react";
import { CaretRight } from "@phosphor-icons/react/dist/ssr";
import "./portal-path.css";

/*
 * v63 portal location: one quiet line that says which portal screen a visual is.
 * The icon is the prototype's own nav icon (proto13-qty src/components/layout/NavIcon.tsx), so it reads as a
 * sidebar position. Names are the prototype's sidebar labels and screen titles only.
 * Separators are the site's Phosphor CaretRight.
 */
export type PortalIcon = "list-plus" | "cart" | "approvals";
export type PortalLocation = { readonly icon: PortalIcon; readonly path: readonly string[] };

const PATHS: Record<PortalIcon, ReactNode> = {
  "list-plus": (
    <>
      <path d="M11 12H3" />
      <path d="M16 6H3" />
      <path d="M16 18H3" />
      <path d="M18 9v6" />
      <path d="M21 12h-6" />
    </>
  ),
  cart: (
    <>
      <circle cx="8" cy="21" r="1" />
      <circle cx="19" cy="21" r="1" />
      <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
    </>
  ),
  approvals: (
    <>
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
      <path d="M9 14l2 2 4-4" />
    </>
  ),
};

export default function PortalPath({ at, width }: { at: PortalLocation; width?: { d: number; m?: number } }) {
  const vars = width
    ? ({ "--jpl-w": `${width.d}px`, "--jpl-w-m": `${width.m ?? width.d}px` } as CSSProperties)
    : undefined;
  return (
    <div className={`jpl${width ? " jpl--card" : ""}`} style={vars} data-portal-loc={at.path.join(" / ")}>
      <svg className="jpl__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        {PATHS[at.icon]}
      </svg>
      <ol className="jpl__path" aria-label="Portal location">
        {at.path.map((name, i) => (
          <li key={name}>
            {i > 0 ? <CaretRight className="jpl__sep" size={12} weight="bold" aria-hidden="true" /> : null}
            {name}
          </li>
        ))}
      </ol>
    </div>
  );
}
