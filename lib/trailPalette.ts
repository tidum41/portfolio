export type TrailMode = "color" | "mono";

/**
 * One fixed library used on every page. Five punchy colors that sit on the
 * site's neutral greys in both themes; stamps cycle these in order.
 */
export const TRAIL_LIBRARY = [
  { name: "Hot Pink", hex: "#FF3E86" },
  { name: "Electric Blue", hex: "#2F7DFF" },
  { name: "Amber", hex: "#FFC43D" },
  { name: "Mint", hex: "#1FD6A3" },
  { name: "Violet", hex: "#8A5CFF" },
] as const;

export function parseTrailMode(search: string): TrailMode {
  const raw = new URLSearchParams(search).get("trail")?.trim().toLowerCase();
  return raw === "mono" ? "mono" : "color";
}

export function trailLibraryHex(index: number): string {
  const n = TRAIL_LIBRARY.length;
  return TRAIL_LIBRARY[((index % n) + n) % n].hex;
}
