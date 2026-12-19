/** Color helpers for the /about TouchDesigner visuals (faithful album inks). */

export type RGB = [number, number, number];

export function parseHex(hex: string): RGB {
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return [128, 128, 128];
}

export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h / 6, s, l];
}

export function hslToRgb(h: number, s: number, l: number): RGB {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

function toHex([r, g, b]: RGB): string {
  const h = (v: number) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

/**
 * Any sampled colour (a live concert photo, a cover without an authored ink) -> a
 * faithful ink for the current theme. Faithful means: the hue is the image's own,
 * saturation is only ever reduced (never pushed toward neon), near-neutral colours
 * stay neutral graphite / silver, and only lightness is moved into the readable
 * band for the theme. No fallback hue is ever injected.
 */
export function adaptAlbumRgb(hex: string, dark: boolean): RGB {
  const [r, g, b] = parseHex(hex);
  const [h, s0, l] = rgbToHsl(r, g, b);
  // Near-neutral covers read as monochrome ink, not a tinted grey.
  const s = s0 < 0.1 ? 0 : s0 < 0.2 ? (s0 - 0.1) * 2 * s0 : s0;
  if (dark) {
    const nextL = Math.max(0.62, Math.min(0.8, l < 0.5 ? l + 0.3 : l));
    return hslToRgb(h, Math.min(s, 0.55), nextL);
  }
  const nextL = Math.max(0.24, Math.min(0.42, l > 0.5 ? l - 0.22 : l));
  return hslToRgb(h, Math.min(s, 0.62), nextL);
}

/** Both theme inks for a sampled colour (see adaptAlbumRgb). */
export function inkFromColor(hex: string): { light: string; dark: string } {
  return { light: toHex(adaptAlbumRgb(hex, false)), dark: toHex(adaptAlbumRgb(hex, true)) };
}

export function mixRgb(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function rgbCss([r, g, b]: RGB, alpha = 1): string {
  return alpha >= 0.999
    ? `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`
    : `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha.toFixed(3)})`;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
