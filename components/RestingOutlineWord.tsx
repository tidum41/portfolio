import { NAV_OUTLINE_MASKS } from "./navOutlineMasks";
import "./navOutlineMasks.css";

/**
 * Resting nav letter: the same droplet outlines the morph uses at progress 0,
 * drawn as a CSS mask over `currentColor`. The outlines live once in the
 * cached site stylesheet (data URIs baked by scripts/bake-nav-masks.mjs)
 * instead of as ~460 KB of inline <path> data in every page's HTML and RSC
 * payload, and still paint with the first frame. Color is inherited so the
 * client link can mark the current page. The hover morph is unchanged.
 */
export default function RestingOutlineWord({ label }: { label: string }) {
  const mask =
    NAV_OUTLINE_MASKS[label] ||
    Object.entries(NAV_OUTLINE_MASKS).find(([k]) => k.toLowerCase() === label.toLowerCase())?.[1];
  if (!mask) {
    return <span>{label}</span>;
  }

  return (
    <span
      className="ow-ds"
      style={{
        display: "inline-flex",
        alignItems: "center",
        height: mask.height,
        color: "inherit",
      }}
    >
      <span aria-hidden className={mask.className} />
    </span>
  );
}
