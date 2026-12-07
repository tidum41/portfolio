#!/usr/bin/env node
/**
 * Pre-bakes the default HeroLegibilityScrim dithered falloff bitmaps for dark
 * (#101214) and light (#FBFBFB) themes so visitors never pay for a 1M-pixel
 * main-thread canvas loop + synchronous canvas.toDataURL() PNG encode during
 * hydration. Re-run if the default Hero Scrim DialKit values or theme bg change.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, "..", "public", "images");
fs.mkdirSync(OUT_DIR, { recursive: true });

const DEFAULTS = {
  feather: 87,
  opacity: 0.69,
  grain: 0.19,
};

const THEMES = [
  { name: "dark", rgb: [0x10, 0x12, 0x14] },
  { name: "light", rgb: [0xfb, 0xfb, 0xfb] },
];

const smoothstep = (t) => t * t * (3 - 2 * t);
function hash(x, y) {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

function buildRawRgba(size, rgb) {
  const featherFrac = DEFAULTS.feather / 100;
  const ditherAmount = DEFAULTS.grain * 6;
  const half = size / 2;
  const buf = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    const ny = (py - half) / half;
    for (let px = 0; px < size; px++) {
      const nx = (px - half) / half;
      const dist = Math.sqrt(nx * nx + ny * ny);
      const u = featherFrac > 0 ? Math.min(dist / featherFrac, 1) : 1;
      const alpha = (1 - smoothstep(u)) * DEFAULTS.opacity * 255;
      const dithered = alpha + (hash(px, py) - 0.5) * ditherAmount;
      const i = (py * size + px) * 4;
      buf[i] = rgb[0];
      buf[i + 1] = rgb[1];
      buf[i + 2] = rgb[2];
      buf[i + 3] = Math.max(0, Math.min(255, Math.round(dithered)));
    }
  }
  return buf;
}

for (const { name, rgb } of THEMES) {
  const raw1024 = buildRawRgba(1024, rgb);
  const raw512 = buildRawRgba(512, rgb);

  const avifPath = path.join(OUT_DIR, `hero-scrim-${name}.avif`);
  const webpPath = path.join(OUT_DIR, `hero-scrim-${name}.webp`);

  await sharp(raw1024, { raw: { width: 1024, height: 1024, channels: 4 } })
    .avif({ quality: 75, effort: 6 })
    .toFile(avifPath);

  await sharp(raw512, { raw: { width: 512, height: 512, channels: 4 } })
    .webp({ quality: 80, alphaQuality: 70, effort: 6 })
    .toFile(webpPath);

  console.log(
    `${name}: avif=${(fs.statSync(avifPath).size / 1024).toFixed(1)}KB, webp=${(fs.statSync(webpPath).size / 1024).toFixed(1)}KB`,
  );
}
