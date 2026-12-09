/**
 * Hero scrim + Cursor link guard:
 *   BASE_URL=http://localhost:3091 node --test tests/playwright/hero-scrim.test.mjs
 *
 * Locks:
 *  1. Zero light-mode load flicker: with localStorage.theme="light", cache
 *     disabled, and 4x CPU throttling (plus prefers-reduced-motion), the scrim
 *     never renders a dark asset or wrong-theme paint frame during hydration.
 *  2. Responsive hero-text tracking: at 1440, 768, 392, and 360 in light and
 *     dark, the scrim covers the full hero text stack (headline + sub line)
 *     with generous feathering on every edge instead of clipping the right side
 *     on tablet/mobile or sprawling across empty desktop width.
 *  3. Cursor link: inline official SVG mark is visible, optically sized, and
 *     unclipped at 360..1440 with no horizontal overflow; hover uses Cursor's
 *     subtle 75% ink fade (0.25s ease), not UCLA blue; hit target >= 44px.
 */
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import zlib from "node:zlib";
import { BASE_URL, launchBrowser } from "./playwright.config.ts";

const HERO_PATH = process.env.HERO_PATH || "/";

function decodePngRgba(buf) {
  let pos = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatChunks = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString("ascii", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === "IDAT") {
      idatChunks.push(data);
    } else if (type === "IEND") {
      break;
    }
    pos += 12 + len;
  }
  assert.equal(bitDepth, 8, `Unsupported PNG bit depth: ${bitDepth}`);
  const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : 0;
  assert.ok(bpp > 0, `Unsupported PNG colorType: ${colorType}`);

  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const stride = width * bpp;
  const out = Buffer.alloc(width * height * 4);
  const prevRow = Buffer.alloc(stride);
  const currRow = Buffer.alloc(stride);

  const paeth = (a, b, c) => {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };

  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    const filter = raw[rowStart];
    for (let i = 0; i < stride; i++) {
      const x = raw[rowStart + 1 + i];
      const a = i >= bpp ? currRow[i - bpp] : 0;
      const b = prevRow[i];
      const c = i >= bpp ? prevRow[i - bpp] : 0;
      let val = x;
      if (filter === 1) val = (x + a) & 0xff;
      else if (filter === 2) val = (x + b) & 0xff;
      else if (filter === 3) val = (x + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) val = (x + paeth(a, b, c)) & 0xff;
      currRow[i] = val;
    }
    for (let px = 0; px < width; px++) {
      const si = px * bpp;
      const di = (y * width + px) * 4;
      out[di] = currRow[si];
      out[di + 1] = currRow[si + 1];
      out[di + 2] = currRow[si + 2];
      out[di + 3] = bpp === 4 ? currRow[si + 3] : 255;
    }
    currRow.copy(prevRow);
  }
  return { width, height, data: out };
}

function scanInkBox(png, bg, x0, y0, x1, y1, threshold = 18) {
  const lx0 = Math.max(0, Math.floor(x0));
  const ly0 = Math.max(0, Math.floor(y0));
  const lx1 = Math.min(png.width - 1, Math.floor(x1));
  const ly1 = Math.min(png.height - 1, Math.floor(y1));
  let minX = lx1 + 1;
  let minY = ly1 + 1;
  let maxX = -1;
  let maxY = -1;
  let count = 0;
  for (let y = ly0; y <= ly1; y++) {
    for (let x = lx0; x <= lx1; x++) {
      const idx = (y * png.width + x) * 4;
      const dist =
        Math.abs(png.data[idx] - bg[0]) +
        Math.abs(png.data[idx + 1] - bg[1]) +
        Math.abs(png.data[idx + 2] - bg[2]);
      if (dist >= threshold) {
        count++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return count === 0 ? null : { minX, minY, maxX, maxY };
}

function splitFirstGlyphInk(png, bg, x0, y0, x1, y1, threshold = 18) {
  const lx0 = Math.max(0, Math.floor(x0));
  const lx1 = Math.min(png.width - 1, Math.floor(x1));
  let runStart = -1;
  for (let x = lx0; x <= lx1; x++) {
    let hasInk = false;
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(png.height - 1, Math.floor(y1)); y++) {
      const idx = (y * png.width + x) * 4;
      const dist =
        Math.abs(png.data[idx] - bg[0]) +
        Math.abs(png.data[idx + 1] - bg[1]) +
        Math.abs(png.data[idx + 2] - bg[2]);
      if (dist >= threshold) {
        hasInk = true;
        break;
      }
    }
    if (hasInk && runStart === -1) runStart = x;
    else if (!hasInk && runStart !== -1) {
      return scanInkBox(png, bg, runStart, y0, x - 1, y1, threshold);
    }
  }
  return runStart !== -1 ? scanInkBox(png, bg, runStart, y0, lx1, y1, threshold) : null;
}

function toCssBox(box, clip, dpr) {
  const x0 = clip.x + box.minX / dpr;
  const y0 = clip.y + box.minY / dpr;
  const x1 = clip.x + (box.maxX + 1) / dpr;
  const y1 = clip.y + (box.maxY + 1) / dpr;
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cy: (y0 + y1) / 2 };
}

async function loadLightWithTrace(browser, width, height, { cpuThrottle = 4, reducedMotion = false } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    reducedMotion: reducedMotion ? "reduce" : "no-preference",
  });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  if (cpuThrottle > 1) {
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpuThrottle });
  }

  await page.addInitScript(() => {
    localStorage.setItem("theme", "light");
    window.__scrimSamples = [];
    const sample = (tag) => {
      const html = document.documentElement;
      if (!html) return;
      const scrim = document.querySelector("[data-hero-scrim], .hero-scrim-img");
      if (!scrim) return;
      const cs = getComputedStyle(scrim);
      const isImg = scrim.tagName === "IMG";
      window.__scrimSamples.push({
        tag,
        htmlTheme: html.getAttribute("data-theme"),
        scrimThemeAttr: scrim.getAttribute("data-scrim-theme"),
        bg: cs.backgroundColor,
        vis: cs.visibility,
        opacity: cs.opacity,
        currentSrc: isImg ? scrim.currentSrc : null,
      });
    };
    const attach = () => {
      const mo = new MutationObserver(() => sample("mut"));
      mo.observe(document.documentElement, { attributes: true, childList: true, subtree: true });
      sample("init");
    };
    if (document.documentElement) attach();
    else document.addEventListener("readystatechange", () => { if (document.documentElement) attach(); }, { once: true });

    let n = 0;
    const tick = () => {
      n++;
      sample(`raf-${n}`);
      if (n < 120) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  await page.goto(BASE_URL + HERO_PATH, { waitUntil: "load", timeout: 45000 });
  await page.waitForTimeout(1500);
  const samples = await page.evaluate(() => window.__scrimSamples);
  await ctx.close();
  return samples;
}

describe("Hero scrim + Cursor @ UCLA link", () => {
  let browser;

  before(async () => {
    browser = await launchBrowser();
  });

  after(async () => {
    await browser?.close();
  });

  for (const [w, h, opts] of [
    [1440, 900, { cpuThrottle: 4, reducedMotion: false }],
    [392, 844, { cpuThrottle: 4, reducedMotion: false }],
    [1440, 900, { cpuThrottle: 4, reducedMotion: true }],
  ]) {
    it(`no light-mode scrim flicker or dark flash during load (${w}x${h}, reducedMotion=${opts.reducedMotion})`, async () => {
      const samples = await loadLightWithTrace(browser, w, h, opts);
      assert.ok(samples.length > 0, "Expected scrim samples during load");

      for (const s of samples) {
        assert.equal(s.htmlTheme, "light", `Expected html[data-theme="light"], got ${s.htmlTheme} at ${s.tag}`);
        if (s.vis !== "hidden" && Number(s.opacity) > 0) {
          assert.notEqual(s.scrimThemeAttr, "dark", `Dark scrim visible in light mode at ${s.tag}`);
          if (s.currentSrc) {
            assert.ok(!s.currentSrc.includes("hero-scrim-dark"), `Dark scrim bitmap visible in light mode (${s.currentSrc}) at ${s.tag}`);
          }
          assert.equal(s.bg, "rgb(251, 251, 251)", `Expected light --color-bg scrim, got ${s.bg} at ${s.tag}`);
        }
      }
    });
  }

  for (const [w, h] of [[1440, 900], [768, 900], [392, 844], [360, 800]]) {
    for (const theme of ["light", "dark"]) {
      it(`scrim tracks hero text box and Cursor logo is optically aligned at ${w}x${h} (${theme})`, async () => {
        const dpr = 2;
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
        const page = await ctx.newPage();
        await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
        await page.goto(BASE_URL + HERO_PATH, { waitUntil: "networkidle", timeout: 45000 });
        await page.waitForFunction(
          () => !document.documentElement.hasAttribute("data-intro") || document.documentElement.getAttribute("data-intro") === "done",
          null,
          { timeout: 15000 },
        ).catch(() => {});
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(600);

        const m = await page.evaluate(() => {
          const hero = document.querySelector("[data-work-hero]");
          const h1 = document.querySelector(".hero-heading");
          const sub = document.querySelector("[data-hero-sub]");
          const subEnd = document.querySelector(".hero-sub-end");
          const scrim = document.querySelector("[data-hero-scrim], .hero-scrim-img");
          const cursor = document.querySelector(".hero-cursor");
          const mark = document.querySelector(".hero-cursor-mark");
          const cursorText = cursor?.querySelector("span");
          const ucla = document.querySelector(".hero-ucla");
          const hit = cursor ? getComputedStyle(cursor, "::before") : null;
          const uclaHit = ucla ? getComputedStyle(ucla, "::before") : null;
          const wordRect = (node, start, end) => {
            const r = document.createRange();
            r.setStart(node, start);
            r.setEnd(node, end);
            return r.getBoundingClientRect().toJSON();
          };
          const leadingNode = subEnd?.childNodes[0];
          const atNode = subEnd?.childNodes[2];
          return {
            overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
            hero: hero?.getBoundingClientRect().toJSON(),
            h1: h1?.getBoundingClientRect().toJSON(),
            sub: sub?.getBoundingClientRect().toJSON(),
            subEnd: subEnd?.getBoundingClientRect().toJSON(),
            subLineHeight: sub ? parseFloat(getComputedStyle(sub).lineHeight) : 0,
            scrim: scrim?.getBoundingClientRect().toJSON(),
            cursorHref: cursor?.getAttribute("href"),
            cursor: cursor?.getBoundingClientRect().toJSON(),
            mark: mark?.getBoundingClientRect().toJSON(),
            leading: leadingNode ? wordRect(leadingNode, 0, "Leading".length) : null,
            cursorWord: cursorText?.firstChild ? wordRect(cursorText.firstChild, 0, "Cursor".length) : null,
            atWord: atNode ? wordRect(atNode, 1, 3) : null,
            uclaWord: ucla?.firstChild ? wordRect(ucla.firstChild, 0, "UCLA".length) : null,
            hitW: hit ? parseFloat(hit.width) : 0,
            hitH: hit ? parseFloat(hit.height) : 0,
            uclaHitW: uclaHit ? parseFloat(uclaHit.width) : 0,
            uclaHitH: uclaHit ? parseFloat(uclaHit.height) : 0,
          };
        });

        assert.equal(m.overflowX, false, `Unexpected horizontal overflow at ${w}x${h}`);
        assert.ok(m.scrim && m.h1 && m.sub && m.hero && m.subEnd, "Missing hero or scrim elements");

        // Scrim encloses both headline and sub line with feathered margin on all sides.
        assert.ok(m.scrim.left <= m.h1.left - 24, `Scrim left (${m.scrim.left}) must pad headline (${m.h1.left})`);
        assert.ok(m.scrim.right >= m.h1.right + 24, `Scrim right (${m.scrim.right}) must pad headline (${m.h1.right})`);
        assert.ok(m.scrim.top <= m.h1.top - 24, `Scrim top (${m.scrim.top}) must pad headline (${m.h1.top})`);
        assert.ok(m.scrim.bottom >= m.sub.bottom + 24, `Scrim bottom (${m.scrim.bottom}) must pad sub (${m.sub.bottom})`);

        // On wide viewports, scrim tracks the text measure instead of sprawling across the full hero.
        if (w >= 1440) {
          assert.ok(
            m.scrim.width < m.hero.width - 250,
            `Expected scrim width (${m.scrim.width}) to stay tight around headline rather than sprawling across hero (${m.hero.width})`,
          );
        }

        // Cursor link + official inline SVG mark are visible, properly sized, and inside viewport.
        assert.equal(m.cursorHref, "https://cursor.com");
        assert.ok(m.mark && m.mark.width >= 12 && m.mark.height >= 12, `Cursor SVG mark missing or too small: ${JSON.stringify(m.mark)}`);
        assert.ok(m.cursor && m.cursor.right <= w - 16, `Cursor link clipped at ${w}: ${JSON.stringify(m.cursor)}`);
        assert.ok(m.hitW >= 44 && m.hitH >= 44, `Cursor link hit target < 44px: ${m.hitW}x${m.hitH}`);
        assert.ok(m.uclaHitW >= 44 && m.uclaHitH >= 44, `UCLA link hit target < 44px: ${m.uclaHitW}x${m.uclaHitH}`);

        // No line-height inflation or baseline shift across Leading / Cursor / at / UCLA.
        assert.ok(
          Math.abs(m.sub.height - m.subLineHeight) <= 0.05,
          `Sub line height shifted: box=${m.sub.height}, lineHeight=${m.subLineHeight}`,
        );
        assert.ok(
          Math.abs(m.cursorWord.top - m.leading.top) <= 0.05 && Math.abs(m.uclaWord.top - m.leading.top) <= 0.05,
          `Baseline mismatch: leading=${m.leading.top}, cursor=${m.cursorWord.top}, ucla=${m.uclaWord.top}`,
        );

        // Isolate .hero-sub-end on solid --color-bg (zero layout change) and pixel-scan ink bounds at 2x DPR.
        await page.addStyleTag({
          content: `
            body * { visibility: hidden !important; }
            .hero-sub-end, .hero-sub-end * { visibility: visible !important; }
            html, body, .site-shell, main { background: var(--color-bg) !important; }
          `,
        });
        const clip = {
          x: Math.max(0, Math.floor(m.subEnd.left - 16)),
          y: Math.max(0, Math.floor(m.subEnd.top - 12)),
          width: Math.ceil(m.subEnd.width + 32),
          height: Math.ceil(m.subEnd.height + 24),
        };
        const pngBuf = await page.screenshot({ clip });
        const png = decodePngRgba(pngBuf);
        const bg = [png.data[0], png.data[1], png.data[2]];

        const midLeadMark = ((m.leading.right + m.mark.left) / 2 - clip.x) * dpr;
        const midMarkCurs = ((m.mark.right + m.cursorWord.left) / 2 - clip.x) * dpr;
        const midCursAt = ((m.cursorWord.right + m.atWord.left) / 2 - clip.x) * dpr;
        const midAtUcla = ((m.atWord.right + m.uclaWord.left) / 2 - clip.x) * dpr;
        const xStart = Math.max(0, (m.leading.left - clip.x - 4) * dpr);
        const xEnd = Math.min(png.width - 1, (m.uclaWord.right - clip.x + 4) * dpr);

        const capL = toCssBox(splitFirstGlyphInk(png, bg, xStart, 0, midLeadMark, png.height - 1), clip, dpr);
        const inkLead = toCssBox(scanInkBox(png, bg, xStart, 0, midLeadMark, png.height - 1), clip, dpr);
        const inkLogo = toCssBox(scanInkBox(png, bg, midLeadMark + 1, 0, midMarkCurs, png.height - 1), clip, dpr);
        const inkCurs = toCssBox(scanInkBox(png, bg, midMarkCurs + 1, 0, midCursAt, png.height - 1), clip, dpr);
        const inkAt = toCssBox(scanInkBox(png, bg, midCursAt + 1, 0, midAtUcla, png.height - 1), clip, dpr);
        const inkUcla = toCssBox(scanInkBox(png, bg, midAtUcla + 1, 0, xEnd, png.height - 1), clip, dpr);

        const capHeight = capL.y1 - capL.y0;
        const capMid = (capL.y0 + capL.y1) / 2;

        // 1. Logo ink vertical center within 0.5px of cap midline.
        assert.ok(
          Math.abs(inkLogo.cy - capMid) <= 0.5,
          `Logo vertical center (${inkLogo.cy}) deviates from cap midline (${capMid}) by ${(inkLogo.cy - capMid).toFixed(2)}px at ${w} ${theme}`,
        );
        // 2. Logo ink height within cap height +/-10%.
        assert.ok(
          inkLogo.h >= capHeight * 0.9 && inkLogo.h <= capHeight * 1.1,
          `Logo ink height (${inkLogo.h}) outside cap height (${capHeight}) +/-10% at ${w} ${theme}`,
        );
        // 3. Optical word-space & logo gaps equal within 1px.
        const gaps = [
          inkLogo.x0 - inkLead.x1,
          inkCurs.x0 - inkLogo.x1,
          inkAt.x0 - inkCurs.x1,
          inkUcla.x0 - inkAt.x1,
        ];
        const gapSpread = Math.max(...gaps) - Math.min(...gaps);
        assert.ok(
          gapSpread <= 1.0,
          `Horizontal gaps unequal (spread=${gapSpread.toFixed(2)}px, gaps=${gaps.map((g) => g.toFixed(2)).join(",")}) at ${w} ${theme}`,
        );

        await ctx.close();
      });
    }
  }

  for (const theme of ["light", "dark"]) {
    it(`Cursor link uses subtle 75% ink hover and stays aligned in ${theme}`, async () => {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await page.goto(BASE_URL + HERO_PATH, { waitUntil: "networkidle", timeout: 45000 });
      await page.waitForFunction(
        () => !document.documentElement.hasAttribute("data-intro") || document.documentElement.getAttribute("data-intro") === "done",
        null,
        { timeout: 15000 },
      ).catch(() => {});

      const link = page.locator(".hero-cursor");
      const rest = await page.evaluate(() => {
        const el = document.querySelector(".hero-cursor");
        const mark = document.querySelector(".hero-cursor-mark");
        const span = el?.querySelector("span");
        return {
          color: getComputedStyle(el).color,
          transition: getComputedStyle(el).transition,
          markRect: mark?.getBoundingClientRect().toJSON(),
          spanRect: span?.getBoundingClientRect().toJSON(),
        };
      });
      const box = await link.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForTimeout(350);
      const hovered = await page.evaluate(() => {
        const el = document.querySelector(".hero-cursor");
        const mark = document.querySelector(".hero-cursor-mark");
        const span = el?.querySelector("span");
        return {
          color: getComputedStyle(el).color,
          markColor: getComputedStyle(mark).color,
          spanColor: getComputedStyle(span).color,
          markRect: mark?.getBoundingClientRect().toJSON(),
          spanRect: span?.getBoundingClientRect().toJSON(),
        };
      });

      assert.ok(rest.transition.includes("0.25s"), `Expected 0.25s transition, got ${rest.transition}`);
      assert.notEqual(hovered.color, rest.color, "Expected hover state to change link color");
      assert.notEqual(hovered.color, "rgb(53, 121, 204)", "Cursor link must not use UCLA blue hover");
      assert.ok(hovered.color.includes("0.75"), `Expected 75% alpha mix matching cursor.com hover, got ${hovered.color}`);
      assert.equal(hovered.markColor, hovered.color, "Logo mark color must dim in sync with link");
      assert.equal(hovered.spanColor, hovered.color, "Cursor label color must dim in sync with link");
      assert.ok(
        Math.abs(hovered.markRect.top - rest.markRect.top) <= 0.01 &&
          Math.abs(hovered.markRect.left - rest.markRect.left) <= 0.01 &&
          Math.abs(hovered.spanRect.top - rest.spanRect.top) <= 0.01,
        "Hover must not shift logo or text position",
      );

      await ctx.close();
    });
  }

  it("zero CLS on hero sub line across webfont load", async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    let releaseFont;
    const fontGate = new Promise((resolve) => {
      releaseFont = resolve;
    });
    await page.route("**/fonts/helvetica-neue-*.woff2", async (route) => {
      await fontGate;
      await route.continue();
    });
    await page.addInitScript(() => {
      window.__heroCls = [];
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) {
            window.__heroCls.push(entry.value);
          }
        }
      }).observe({ type: "layout-shift", buffered: true });
    });

    await page.goto(BASE_URL + HERO_PATH, { waitUntil: "domcontentloaded", timeout: 45000 });
    await page.waitForFunction(
      () => !document.documentElement.hasAttribute("data-intro") || document.documentElement.getAttribute("data-intro") === "done",
      null,
      { timeout: 15000 },
    ).catch(() => {});
    await page.waitForTimeout(400);

    const beforeFont = await page.evaluate(() => {
      const sub = document.querySelector("[data-hero-sub]");
      const subEnd = document.querySelector(".hero-sub-end");
      const span = document.querySelector(".hero-cursor span");
      const ucla = document.querySelector(".hero-ucla");
      const rangeTop = (node, len) => {
        const r = document.createRange();
        r.setStart(node, 0);
        r.setEnd(node, len);
        return r.getBoundingClientRect().top;
      };
      return {
        sub: sub?.getBoundingClientRect().toJSON(),
        leadingTop: subEnd?.childNodes[0] ? rangeTop(subEnd.childNodes[0], "Leading".length) : null,
        cursorTop: span?.firstChild ? rangeTop(span.firstChild, "Cursor".length) : null,
        uclaTop: ucla?.getBoundingClientRect().top,
      };
    });

    releaseFont();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);

    const afterFont = await page.evaluate(() => {
      const sub = document.querySelector("[data-hero-sub]");
      const subEnd = document.querySelector(".hero-sub-end");
      const span = document.querySelector(".hero-cursor span");
      const ucla = document.querySelector(".hero-ucla");
      const rangeTop = (node, len) => {
        const r = document.createRange();
        r.setStart(node, 0);
        r.setEnd(node, len);
        return r.getBoundingClientRect().top;
      };
      return {
        sub: sub?.getBoundingClientRect().toJSON(),
        leadingTop: subEnd?.childNodes[0] ? rangeTop(subEnd.childNodes[0], "Leading".length) : null,
        cursorTop: span?.firstChild ? rangeTop(span.firstChild, "Cursor".length) : null,
        uclaTop: ucla?.getBoundingClientRect().top,
        clsTotal: (window.__heroCls || []).reduce((a, b) => a + b, 0),
      };
    });

    assert.equal(afterFont.clsTotal, 0, `Expected zero CLS across font load, got ${afterFont.clsTotal}`);
    assert.ok(
      Math.abs(afterFont.sub.height - beforeFont.sub.height) <= 0.05 &&
        Math.abs(afterFont.sub.top - beforeFont.sub.top) <= 0.05,
      `Sub line shifted vertically across font load: before=${JSON.stringify(beforeFont.sub)}, after=${JSON.stringify(afterFont.sub)}`,
    );
    assert.ok(
      Math.abs(beforeFont.cursorTop - beforeFont.leadingTop) <= 0.05 &&
        Math.abs(beforeFont.uclaTop - beforeFont.leadingTop) <= 0.05 &&
        Math.abs(afterFont.cursorTop - afterFont.leadingTop) <= 0.05 &&
        Math.abs(afterFont.uclaTop - afterFont.leadingTop) <= 0.05,
      `Baseline misaligned before or after font load: before=(${beforeFont.leadingTop}, ${beforeFont.cursorTop}, ${beforeFont.uclaTop}), after=(${afterFont.leadingTop}, ${afterFont.cursorTop}, ${afterFont.uclaTop})`,
    );

    await ctx.close();
  });
});
