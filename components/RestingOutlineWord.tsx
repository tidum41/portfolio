import { preload } from "react-dom";
import { NAV_OUTLINE_MASKS } from "./navOutlineMasks";

/**
 * Resting nav letter: the same droplet outlines the morph uses at progress 0,
 * drawn as a CSS mask over `currentColor` from a static, content-hashed SVG
 * (public/nav, baked by scripts/bake-nav-masks.mjs). Inline <path>s put
 * ~460 KB of path data into every page's HTML and RSC payload; the masks are
 * ~24 KB gzip each, preloaded at high priority and cached across pages.
 * Color is inherited so the client link can mark the current page. The
 * animated end-state paths still load with the morph on hover.
 */
export default function RestingOutlineWord({ label }: { label: string }) {
  const mask =
    NAV_OUTLINE_MASKS[label] ||
    Object.entries(NAV_OUTLINE_MASKS).find(([k]) => k.toLowerCase() === label.toLowerCase())?.[1];
  if (!mask) {
    return <span>{label}</span>;
  }
  preload(mask.src, { as: "image", fetchPriority: "high" });
  const url = `url(${mask.src})`;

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
      <span
        aria-hidden
        style={{
          display: "block",
          width: mask.width + mask.pad * 2,
          height: mask.height,
          margin: `0 ${-mask.pad}px`,
          backgroundColor: "currentColor",
          WebkitMaskImage: url,
          maskImage: url,
          WebkitMaskSize: "100% 100%",
          maskSize: "100% 100%",
          WebkitMaskRepeat: "no-repeat",
          maskRepeat: "no-repeat",
        }}
      />
    </span>
  );
}
