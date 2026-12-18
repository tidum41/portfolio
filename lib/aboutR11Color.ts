/** Color helpers for the About r11 TouchDesigner visuals (album-color harmony). */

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
  return [109, 86, 184];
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

/**
 * Album color -> a legible, saturated accent for the current theme. Washed-out or
 * near-black/white covers borrow hue and saturation from the curated fallback tint.
 */
export function adaptAlbumRgb(extractedHex: string, fallbackHex: string, dark: boolean): RGB {
  const [r, g, b] = parseHex(extractedHex);
  let [h, s, l] = rgbToHsl(r, g, b);

  if (s < 0.18 || l < 0.1 || l > 0.92) {
    const [fr, fg, fb] = parseHex(fallbackHex);
    const [fh, fs, fl] = rgbToHsl(fr, fg, fb);
    const mix = s < 0.18 ? Math.min(1, (0.18 - s) / 0.18) : 0.72;
    h = fh;
    s = s * (1 - mix * 0.84) + fs * (mix * 0.84);
    l = l * (1 - mix * 0.65) + fl * (mix * 0.65);
  }

  if (dark) {
    const nextL = Math.max(0.58, Math.min(0.76, l < 0.54 ? l + 0.24 : l));
    const nextS = s > 0.08 ? Math.max(0.42, Math.min(0.84, s * 1.18)) : 0.18;
    return hslToRgb(h, nextS, nextL);
  }
  const nextL = Math.max(0.35, Math.min(0.5, l > 0.54 ? 0.45 : l < 0.34 ? 0.4 : l));
  const nextS = s > 0.08 ? Math.max(0.42, Math.min(0.8, s * 1.18)) : 0.18;
  return hslToRgb(h, nextS, nextL);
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
