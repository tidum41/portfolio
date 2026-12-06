/**
 * Audio guard (runs in the same `node --test` path as mobile-sound.test.mjs):
 *   BASE_URL=http://localhost:3238 node --test tests/playwright/audio-guard.test.mjs
 *
 * Rules this locks (docs/ui-sounds.md):
 *  1. Media is silent by default: every <video> is `muted` in source, and at runtime
 *     no <video>/<audio> (incl. mux-player shadow videos) is ever unmuted AND playing.
 *  2. Hover ticks come only from project cards (and primary nav words), at most one
 *     per card entry, and never on touch / coarse pointers. Nothing else ticks on
 *     hover (case-study pages, empty space).
 *  3. A persisted UI mute silences hover.
 *  4. Behaviour is keyed by the card's data-grid-card id, not its position, so
 *     reordering the grid (Sanity order, registry order, JOOLA updates) cannot
 *     change which cards are silent.
 */
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BASE_URL, launchBrowser } from "./playwright.config.ts";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name.startsWith(".")) continue;
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(tsx|jsx)$/.test(name)) out.push(full);
  }
  return out;
}

async function installSpy(page) {
  await page.addInitScript(() => {
    window.__ticks = 0;
    const P = AudioBufferSourceNode.prototype;
    const start = P.start;
    P.start = function (...args) {
      window.__ticks += 1;
      return start.apply(this, args);
    };
  });
}

async function loudMedia(page) {
  return page.evaluate(() => {
    const vids = [...document.querySelectorAll("video,audio")];
    for (const m of document.querySelectorAll("mux-player")) {
      const v = m.shadowRoot?.querySelector("video");
      if (v) vids.push(v);
    }
    return vids
      .filter((v) => !v.muted && !v.paused && v.volume > 0)
      .map((v) => v.tagName + "." + (v.closest("[data-grid-card]")?.getAttribute("data-grid-card") ?? v.className));
  });
}

async function openHome(page) {
  await page.goto(BASE_URL + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(2200);
  await page.mouse.click(5, 5); // first gesture unlocks ticks
  await page.waitForTimeout(700);
}

async function hoverEachCard(page) {
  const ids = await page.$$eval("[data-grid-card]", (els) => els.map((e) => e.getAttribute("data-grid-card")));
  const ticks = {};
  for (const id of ids) {
    const el = page.locator(`[data-grid-card="${id}"]`).first();
    await el.scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    const bb = await el.boundingBox();
    await page.mouse.move(2, 2);
    await page.waitForTimeout(150);
    await page.evaluate(() => (window.__ticks = 0));
    await page.mouse.move(bb.x + bb.width / 2, bb.y + Math.min(bb.height / 2, 250), { steps: 4 });
    await page.mouse.move(bb.x + bb.width / 3, bb.y + Math.min(bb.height / 3, 150), { steps: 6 });
    await page.waitForTimeout(200);
    ticks[id] = await page.evaluate(() => window.__ticks);
  }
  return { ids, ticks };
}

describe("audio guard", () => {
  let browser;
  before(async () => {
    browser = await launchBrowser();
  });
  after(async () => {
    await browser?.close();
  });

  it("source: every <video> is muted (silent unless a component explicitly opts in)", () => {
    const offenders = [];
    for (const file of [...walk(path.join(repoRoot, "components")), ...walk(path.join(repoRoot, "app"))]) {
      const src = readFileSync(file, "utf8");
      for (const m of src.matchAll(/<video\s[^>]*>/g)) {
        if (!/\bmuted\b/.test(m[0])) offenders.push(path.relative(repoRoot, file));
      }
    }
    assert.deepEqual(offenders, [], `<video> without muted: ${offenders.join(", ")}`);
  });

  for (const [w, h] of [[1440, 900], [768, 900]]) {
    it(`desktop ${w}: each card ticks once on hover, no media is loud, order does not matter`, async () => {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: "dark" });
      const page = await ctx.newPage();
      await installSpy(page);
      await openHome(page);
      assert.deepEqual(await loudMedia(page), [], "unmuted media playing on load");

      const first = await hoverEachCard(page);
      assert.ok(first.ids.length >= 5, `expected home cards, got ${first.ids}`);
      for (const id of first.ids) assert.equal(first.ticks[id], 1, `card ${id} should tick exactly once, got ${first.ticks[id]}`);
      assert.deepEqual(await loudMedia(page), [], "unmuted media playing after hovering cards");

      // Reverse DOM order of the cards: result per id must be identical.
      await page.evaluate(() => {
        const cards = [...document.querySelectorAll("[data-grid-card]")];
        const parents = new Set(cards.map((c) => c.parentElement));
        for (const p of parents) {
          const kids = cards.filter((c) => c.parentElement === p).reverse();
          for (const k of kids) p.appendChild(k);
        }
      });
      const second = await hoverEachCard(page);
      for (const id of first.ids) assert.equal(second.ticks[id], first.ticks[id], `card ${id} changed with order`);
      assert.deepEqual(await loudMedia(page), [], "unmuted media after reorder");
      await ctx.close();
    });
  }

  it("desktop 1440: persisted UI mute silences card hover", async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "dark" });
    const page = await ctx.newPage();
    await page.addInitScript(() => localStorage.setItem("site-ui-sound-muted-v2", "true"));
    await installSpy(page);
    await openHome(page);
    const { ticks } = await hoverEachCard(page);
    for (const [id, n] of Object.entries(ticks)) assert.equal(n, 0, `muted: card ${id} ticked`);
    await ctx.close();
  });

  it("mobile 392: no hover ticks on any card, media silent", async () => {
    const ctx = await browser.newContext({
      viewport: { width: 392, height: 844 },
      hasTouch: true,
      isMobile: true,
      colorScheme: "dark",
    });
    const page = await ctx.newPage();
    await installSpy(page);
    await openHome(page);
    const { ticks } = await hoverEachCard(page);
    for (const [id, n] of Object.entries(ticks)) assert.equal(n, 0, `touch: card ${id} ticked on hover`);
    assert.deepEqual(await loudMedia(page), [], "unmuted media playing on mobile");
    await ctx.close();
  });

  for (const route of ["/joola", "/ucla-sublease", "/sviz"]) {
    it(`desktop 1440 ${route}: hovering the page ticks nothing, media silent`, async () => {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "dark" });
      const page = await ctx.newPage();
      await installSpy(page);
      await page.goto(BASE_URL + route, { waitUntil: "networkidle" });
      await page.waitForTimeout(2200);
      await page.mouse.click(5, 5);
      await page.waitForTimeout(700);
      await page.evaluate(() => (window.__ticks = 0));
      for (let y = 140; y < 880; y += 90) {
        for (let x = 160; x < 1400; x += 220) {
          await page.mouse.move(x, y);
          await page.waitForTimeout(40);
        }
      }
      await page.waitForTimeout(150);
      assert.equal(await page.evaluate(() => window.__ticks), 0, `${route}: hover must not tick`);
      assert.deepEqual(await loudMedia(page), [], `${route}: unmuted media playing`);
      await ctx.close();
    });
  }
});
