// Computed-style sweeps for /dialogue (r1214 part 2). Imported by check-dialogue-s2.mjs and run in page context through Playwright.
// Palette 1 is the official chart palette (Mudit, Dec 14 2026, TASTE line 85): cherry ramp B (#B43F7F, #D392AB, #D5B3BE), the Wide steps (#E892BB, #CE689D)
// and the ramp C teal (#005D5D, #9EF0F0) are retired for chart fills on /dialogue, /dialogue/short and /dialogue/flows. No exceptions; images are not swept.

export const RETIRED = [
  ["B43F7F", [180, 63, 127]],
  ["D392AB", [211, 146, 171]],
  ["D5B3BE", [213, 179, 190]],
  ["E892BB", [232, 146, 187]],
  ["CE689D", [206, 104, 157]],
  ["005D5D", [0, 93, 93]],
  ["9EF0F0", [158, 240, 240]],
];

/** Every chart bar, segment, swatch and track (and the colour of anything the chart components draw). Returns [{ el, prop, color, retired }]. */
export function sweepRetiredFills(root, retired) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const cx = canvas.getContext("2d", { willReadFrequently: true });
  const memo = new Map();
  const norm = (css) => {
    if (memo.has(css)) return memo.get(css);
    cx.clearRect(0, 0, 1, 1);
    cx.fillStyle = "#000"; cx.fillStyle = css; cx.fillRect(0, 0, 1, 1);
    const d = cx.getImageData(0, 0, 1, 1).data;
    const v = { rgb: [d[0], d[1], d[2]], a: d[3] / 255 };
    memo.set(css, v);
    return v;
  };
  const SEL = [
    '[class*="dp-chart"]', '[class*="dlg-depth-entry__seg"]', '[class*="dlg-depth-entry__swatch"]', '[class*="dlg-depth-entry__fill"]', '[class*="dlg-depth-entry__track"]',
    '[class*="dlg-dx-denom"]', '[class*="dlg-sample-key"]', '[class*="dlg-live__bar"]', '[class*="dlg-live__side"]', '[class*="dlg-ro"]', '[class*="dlg-chart"]', '[class*="dlg-match"]', "svg [fill]", "svg [stroke]",
  ].join(",");
  const PROPS = ["backgroundColor", "color", "fill", "stroke", "borderTopColor", "borderRightColor", "borderBottomColor", "borderLeftColor", "outlineColor", "textDecorationColor"];
  const hits = [];
  const seen = new Set();
  for (const el of root.querySelectorAll(SEL)) {
    for (const pseudo of [null, "::before", "::after"]) {
      const cs = getComputedStyle(el, pseudo);
      if (pseudo && cs.content === "none") continue;
      for (const prop of PROPS) {
        const raw = cs[prop];
        if (!raw || raw === "none") continue;
        if (prop === "outlineColor" && (cs.outlineStyle === "none" || parseFloat(cs.outlineWidth) === 0)) continue;
        if (prop.startsWith("border") && (cs[prop.replace("Color", "Style")] === "none" || parseFloat(cs[prop.replace("Color", "Width")]) === 0)) continue;
        if (prop === "textDecorationColor" && cs.textDecorationLine === "none") continue;
        const c = norm(raw);
        if (c.a < 0.02) continue;
        const r = retired.find(([, rgb]) => rgb.every((v, i) => Math.abs(v - c.rgb[i]) <= 2));
        if (!r) continue;
        const key = `${el.className}|${pseudo}|${prop}|${r[0]}`;
        if (seen.has(key)) continue;
        seen.add(key);
        hits.push({ el: `${el.tagName.toLowerCase()}.${String(el.className.baseVal ?? el.className).split(" ").slice(0, 3).join(".")}${pseudo || ""}`, prop, color: r[0] });
      }
    }
  }
  return hits;
}

/** Cherry anywhere in the live UI, at rest: every visible element's colour, background, border, outline, text decoration, box-shadow, fill and stroke, plus ::before and ::after.
 *  Cherry is the retired set within 3 per channel, or any colour whose hue is 324 to 352 degrees with saturation of 0.15 or more (so tints and washes count). */
export function sweepCherry(root, retired) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const cx = canvas.getContext("2d", { willReadFrequently: true });
  const memo = new Map();
  const norm = (css) => {
    if (memo.has(css)) return memo.get(css);
    cx.clearRect(0, 0, 1, 1);
    cx.fillStyle = "#000"; cx.fillStyle = css; cx.fillRect(0, 0, 1, 1);
    const d = cx.getImageData(0, 0, 1, 1).data;
    const v = { rgb: [d[0], d[1], d[2]], a: d[3] / 255 };
    memo.set(css, v);
    return v;
  };
  const cherryish = ({ rgb, a }) => {
    if (a < 0.02) return false;
    if (retired.some(([, x]) => x.every((v, i) => Math.abs(v - rgb[i]) <= 3))) return true;
    const [r, g, b] = rgb.map((v) => v / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    if (d === 0) return false;
    const l = (max + min) / 2;
    const s = d / (1 - Math.abs(2 * l - 1));
    let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
    return h >= 324 && h <= 352 && s >= 0.15;
  };
  const COLOR_FN = /(?:rgba?|color|oklab|oklch|lab|lch|hsla?)\([^)]*\)|#[0-9a-fA-F]{3,8}/g;
  const PROPS = [["color", null], ["backgroundColor", null], ["fill", null], ["stroke", null], ["caretColor", null],
    ["borderTopColor", "borderTopStyle"], ["borderRightColor", "borderRightStyle"], ["borderBottomColor", "borderBottomStyle"], ["borderLeftColor", "borderLeftStyle"],
    ["outlineColor", "outlineStyle"], ["textDecorationColor", "textDecorationLine"]];
  const hits = [];
  const seen = new Set();
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return false;
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) return false;
    }
    return true;
  };
  const note = (el, pseudo, prop, raw, why) => {
    const cls = String(el.className?.baseVal ?? el.className).split(/\s+/).filter(Boolean).slice(0, 3).join(".");
    const key = `${el.tagName}.${cls}|${pseudo}|${prop}|${raw}`;
    if (seen.has(key)) return;
    seen.add(key);
    hits.push({ el: `${el.tagName.toLowerCase()}${cls ? "." + cls : ""}${pseudo || ""}`, prop, color: raw, text: (el.textContent || "").trim().slice(0, 30), why });
  };
  for (const el of root.querySelectorAll("*")) {
    if (!visible(el)) continue;
    for (const pseudo of [null, "::before", "::after"]) {
      const cs = getComputedStyle(el, pseudo);
      if (pseudo && (cs.content === "none" || cs.content === "normal" || cs.display === "none")) continue;
      for (const [prop, styleProp] of PROPS) {
        const raw = cs[prop];
        if (!raw || raw === "none" || raw === "auto") continue;
        if (styleProp && (cs[styleProp] === "none" || (prop === "outlineColor" && parseFloat(cs.outlineWidth) === 0) || (prop.startsWith("border") && parseFloat(cs[prop.replace("Color", "Width")]) === 0))) continue;
        if (cherryish(norm(raw))) note(el, pseudo, prop, raw);
      }
      for (const m of (cs.boxShadow || "").match(COLOR_FN) || []) if (cherryish(norm(m))) note(el, pseudo, "boxShadow", m);
      const bi = cs.backgroundImage;
      if (bi && bi !== "none") for (const m of bi.match(COLOR_FN) || []) if (cherryish(norm(m))) note(el, pseudo, "backgroundImage", m);
    }
  }
  return hits;
}
