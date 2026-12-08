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
import { BASE_URL, launchBrowser } from "./playwright.config.ts";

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

  await page.goto(BASE_URL + "/", { waitUntil: "load", timeout: 45000 });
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
      it(`scrim tracks hero text box and Cursor logo is unclipped at ${w}x${h} (${theme})`, async () => {
        const ctx = await browser.newContext({ viewport: { width: w, height: h } });
        const page = await ctx.newPage();
        await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
        await page.goto(BASE_URL + "/", { waitUntil: "networkidle", timeout: 45000 });
        await page.waitForFunction(
          () => !document.documentElement.hasAttribute("data-intro") || document.documentElement.getAttribute("data-intro") === "done",
          null,
          { timeout: 15000 },
        ).catch(() => {});
        await page.waitForTimeout(600);

        const m = await page.evaluate(() => {
          const hero = document.querySelector("[data-work-hero]");
          const h1 = document.querySelector(".hero-heading");
          const sub = document.querySelector("[data-hero-sub]");
          const scrim = document.querySelector("[data-hero-scrim], .hero-scrim-img");
          const cursor = document.querySelector(".hero-cursor");
          const mark = document.querySelector(".hero-cursor-mark");
          const hit = cursor ? getComputedStyle(cursor, "::before") : null;
          return {
            overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
            hero: hero?.getBoundingClientRect().toJSON(),
            h1: h1?.getBoundingClientRect().toJSON(),
            sub: sub?.getBoundingClientRect().toJSON(),
            scrim: scrim?.getBoundingClientRect().toJSON(),
            cursorHref: cursor?.getAttribute("href"),
            cursor: cursor?.getBoundingClientRect().toJSON(),
            mark: mark?.getBoundingClientRect().toJSON(),
            hitW: hit ? parseFloat(hit.width) : 0,
            hitH: hit ? parseFloat(hit.height) : 0,
          };
        });

        assert.equal(m.overflowX, false, `Unexpected horizontal overflow at ${w}x${h}`);
        assert.ok(m.scrim && m.h1 && m.sub && m.hero, "Missing hero or scrim elements");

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

        await ctx.close();
      });
    }
  }

  for (const theme of ["light", "dark"]) {
    it(`Cursor link uses subtle 75% ink hover (not UCLA blue) in ${theme}`, async () => {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await page.goto(BASE_URL + "/", { waitUntil: "networkidle", timeout: 45000 });
      await page.waitForFunction(
        () => !document.documentElement.hasAttribute("data-intro") || document.documentElement.getAttribute("data-intro") === "done",
        null,
        { timeout: 15000 },
      ).catch(() => {});

      const link = page.locator(".hero-cursor");
      const rest = await link.evaluate((el) => ({
        color: getComputedStyle(el).color,
        transition: getComputedStyle(el).transition,
      }));
      const box = await link.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForTimeout(350);
      const hovered = await link.evaluate((el) => getComputedStyle(el).color);

      assert.ok(rest.transition.includes("0.25s"), `Expected 0.25s transition, got ${rest.transition}`);
      assert.notEqual(hovered, rest.color, "Expected hover state to change link color");
      assert.notEqual(hovered, "rgb(53, 121, 204)", "Cursor link must not use UCLA blue hover");
      assert.ok(hovered.includes("0.75"), `Expected 75% alpha mix matching cursor.com hover, got ${hovered}`);

      await ctx.close();
    });
  }
});
