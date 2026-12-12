// Sprint 7 (program-1207/sprints/S7-BUILD-SPEC.md §2): the /dialogue share card, 1200 x 630. It is the held hero's light
// poster, a real frame of the live components, centred on its own well colour, with no text.
// Usage: node scripts/make-dialogue-og.mjs [--top <0..1>] [out.png]
//   --top keeps only the poster's top fraction (option b, a larger answer). Default out: public/dialogue/og-dialogue.png.
import sharp from "sharp";
import { fileURLToPath } from "node:url";

const SRC = fileURLToPath(new URL("../public/dialogue/motion/live-hero-held.jpg", import.meta.url));
const args = process.argv.slice(2);
const ti = args.indexOf("--top");
const top = ti >= 0 ? Number(args.splice(ti, 2)[1]) : 1;
const OUT = args[0] ?? fileURLToPath(new URL("../public/dialogue/og-dialogue.png", import.meta.url));
const W = 1200, H = 630, PAD = 40;

const meta = await sharp(SRC).metadata();
const [r, g, b] = await sharp(SRC).extract({ left: 2, top: 2, width: 1, height: 1 }).raw().toBuffer();
const crop = await sharp(SRC).extract({ left: 0, top: 0, width: meta.width, height: Math.round(meta.height * top) }).toBuffer();
const fit = await sharp(crop).resize({ width: W - 2 * PAD, height: H - 2 * PAD, fit: "inside" }).toBuffer({ resolveWithObject: true });
await sharp({ create: { width: W, height: H, channels: 3, background: { r, g, b } } })
  .composite([{ input: fit.data, left: Math.round((W - fit.info.width) / 2), top: Math.round((H - fit.info.height) / 2) }])
  .png()
  .toFile(OUT);
console.log(`og ${OUT} ${W}x${H} from ${meta.width}x${meta.height}, top ${top}, well rgb(${r},${g},${b})`);
