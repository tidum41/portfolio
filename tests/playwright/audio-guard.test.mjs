/**
 * Audio guard (runs in the same `node --test` path as mobile-sound.test.mjs):
 *   BASE_URL=http://localhost:3238 node --test tests/playwright/audio-guard.test.mjs
 *
 * Rules this locks (docs/ui-sounds.md):
 *  1. Media is silent by default: every <video> is `muted` in source, and at runtime
 *     no <video>/<audio> (incl. mux-player shadow videos) is ever unmuted AND playing.
 *  2. No hover sounds, only click (confirm) and cancel, per Mudit on Dec 5 2026.
 *     Hovering the nav, cards, links or anything else plays nothing, on home and
 *     case-study pages, desktop and touch.
 *  3. A persisted UI mute silences click and cancel ticks.
 *  4. Behaviour never depends on card position, so reordering the grid (Sanity
 *     order, registry order, JOOLA updates) cannot make any card tick on hover.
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

/** Records every BufferSource start, tagged by the clip url it was decoded from. */
async function installSpy(page) {
  await page.addInitScript(() => {
    window.__plays = [];
    const urls = new WeakMap();
    const readBody = Response.prototype.arrayBuffer;
    Response.prototype.arrayBuffer = async function () {
      const ab = await readBody.call(this);
      urls.set(ab, this.url);
      return ab;
    };
    const slice = ArrayBuffer.prototype.slice;
    ArrayBuffer.prototype.slice = function (...args) {
      const out = slice.apply(this, args);
      if (urls.has(this)) urls.set(out, urls.get(this));
      return out;
    };
    const decode = BaseAudioContext.prototype.decodeAudioData;
    BaseAudioContext.prototype.decodeAudioData = async function (ab, ...rest) {
      const url = urls.get(ab); // read before decode detaches the buffer
      const buf = await decode.call(this, ab, ...rest);
      if (url) urls.set(buf, url);
      return buf;
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const url = (this.buffer && urls.get(this.buffer)) || "";
      window.__plays.push(
        url.includes("snd-option")
          ? "confirm"
          : url.includes("snd-cancel")
            ? "cancel"
            : url.includes("snd_cursor")
              ? "cursor"
              : "unknown",
      );
      return start.apply(this, args);
    };
  });
}

const getPlays = (page) => page.evaluate(() => window.__plays);
const clearPlays = (page) => page.evaluate(() => (window.__plays.length = 0));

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

async function openPage(page, route) {
  // load, not networkidle: Mux/HLS on case pages can keep the network busy forever.
  await page.goto(BASE_URL + route, { waitUntil: "load", timeout: 30000 });
  await page.waitForTimeout(1500);
  await page.mouse.click(5, 5); // first gesture unlocks ticks
  await page.waitForTimeout(500);
}

/** Moves the pointer onto every visible match; returns how many were hovered. */
async function hoverEach(page, selector) {
  let hovered = 0;
  for (const el of await page.$$(selector)) {
    if (!(await el.isVisible())) continue;
    await el.evaluate((n) => n.scrollIntoView({ block: "center", behavior: "instant" }));
    await page.waitForTimeout(60);
    const bb = await el.boundingBox();
    if (!bb) continue;
    await page.mouse.move(2, 2);
    await page.mouse.move(bb.x + bb.width / 2, bb.y + Math.min(bb.height / 2, 250), { steps: 4 });
    await page.mouse.move(bb.x + bb.width / 3, bb.y + Math.min(bb.height / 3, 150), { steps: 4 });
    await page.waitForTimeout(60);
    hovered += 1;
  }
  return hovered;
}

/** Sweeps nav, cards and links, asserting that none of it makes a sound. */
async function assertSilentHover(page, label) {
  await clearPlays(page);
  const nav = await hoverEach(page, "nav a, nav button, [data-nav-word]");
  assert.ok(nav > 0, `${label}: expected nav targets to hover`);
  assert.deepEqual(await getPlays(page), [], `${label}: nav hover must be silent`);
  const cards = await hoverEach(page, "[data-grid-card]");
  assert.deepEqual(await getPlays(page), [], `${label}: card hover must be silent`);
  const links = await hoverEach(page, "a[href]");
  assert.ok(links > 0, `${label}: expected links to hover`);
  assert.deepEqual(await getPlays(page), [], `${label}: link hover must be silent`);
  return { cards };
}

/** Clicks the middle of the first match and returns what played. */
async function clickAndCollect(page, selector) {
  const el = page.locator(selector).first();
  await el.evaluate((n) => n.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.waitForTimeout(400);
  const bb = await el.boundingBox();
  assert.ok(bb, `${selector} should be visible`);
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2, { steps: 4 });
  await page.waitForTimeout(200);
  await clearPlays(page);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForTimeout(450);
  return getPlays(page);
}

const JOOLA_CARD_LINK = '[data-grid-card] a[href="/joola"]';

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
    const contextOptions = { viewport: { width: w, height: h }, colorScheme: "dark" };

    it(`desktop ${w} home: hover is silent in any card order; card click confirms, Back cancels`, async () => {
      const ctx = await browser.newContext(contextOptions);
      const page = await ctx.newPage();
      await installSpy(page);
      await openPage(page, "/");
      assert.deepEqual(await loudMedia(page), [], "unmuted media playing on load");

      const first = await assertSilentHover(page, `${w} /`);
      assert.ok(first.cards >= 5, `expected home cards, hovered ${first.cards}`);
      assert.deepEqual(await loudMedia(page), [], "unmuted media playing after hovering");

      // Reverse DOM order of the cards: still silent.
      await page.evaluate(() => {
        const cards = [...document.querySelectorAll("[data-grid-card]")];
        const parents = new Set(cards.map((c) => c.parentElement));
        for (const p of parents) {
          const kids = cards.filter((c) => c.parentElement === p).reverse();
          for (const k of kids) p.appendChild(k);
        }
      });
      await clearPlays(page);
      assert.equal(await hoverEach(page, "[data-grid-card]"), first.cards);
      assert.deepEqual(await getPlays(page), [], "reordered cards must stay silent on hover");
      assert.deepEqual(await loudMedia(page), [], "unmuted media after reorder");

      assert.deepEqual(await clickAndCollect(page, JOOLA_CARD_LINK), ["confirm"], "card click plays confirm");
      await page.waitForURL("**/joola");
      await page.waitForSelector(".cs-back", { state: "visible" });
      await page.waitForTimeout(1200);
      assert.deepEqual(await clickAndCollect(page, ".cs-back"), ["cancel"], "Back plays cancel");
      await ctx.close();
    });

    for (const route of ["/joola", "/ucla-sublease", "/sviz"]) {
      it(`desktop ${w} ${route}: hover is silent, Back cancels, media silent`, async () => {
        const ctx = await browser.newContext(contextOptions);
        const page = await ctx.newPage();
        await installSpy(page);
        await openPage(page, route);
        await assertSilentHover(page, `${w} ${route}`);
        await clearPlays(page);
        for (let y = 140; y < 880; y += 90) {
          for (let x = 60; x < w; x += 220) {
            await page.mouse.move(x, y);
            await page.waitForTimeout(20);
          }
        }
        await page.waitForTimeout(150);
        assert.deepEqual(await getPlays(page), [], `${route}: hover must not tick`);
        assert.deepEqual(await loudMedia(page), [], `${route}: unmuted media playing`);

        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForSelector(".cs-back", { state: "visible", timeout: 8000 });
        await page.waitForTimeout(400);
        assert.deepEqual(await clickAndCollect(page, ".cs-back"), ["cancel"], `${route}: Back plays cancel`);
        await ctx.close();
      });
    }
  }

  it("desktop 1440: persisted UI mute silences click and cancel", async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "dark" });
    const page = await ctx.newPage();
    await page.addInitScript(() => localStorage.setItem("site-ui-sound-muted-v2", "true"));
    await installSpy(page);
    await openPage(page, "/");
    assert.deepEqual(await clickAndCollect(page, JOOLA_CARD_LINK), [], "muted: card click ticked");
    await page.waitForURL("**/joola");
    await page.waitForSelector(".cs-back", { state: "visible" });
    await page.waitForTimeout(1200);
    assert.deepEqual(await clickAndCollect(page, ".cs-back"), [], "muted: Back ticked");
    await ctx.close();
  });

  it("mobile 392: no hover sounds on any card, media silent", async () => {
    const ctx = await browser.newContext({
      viewport: { width: 392, height: 844 },
      hasTouch: true,
      isMobile: true,
      colorScheme: "dark",
    });
    const page = await ctx.newPage();
    await installSpy(page);
    await openPage(page, "/");
    await clearPlays(page);
    assert.ok((await hoverEach(page, "[data-grid-card]")) >= 5, "expected home cards");
    assert.deepEqual(await getPlays(page), [], "touch: hover must be silent");
    assert.deepEqual(await loudMedia(page), [], "unmuted media playing on mobile");
    await ctx.close();
  });
});
