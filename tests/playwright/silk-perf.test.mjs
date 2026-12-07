/**
 * Silk + first-seconds smoothness guard. Run against a production build
 * (`npm run build && npx next start -p 3041`), never `next dev`:
 *   BASE_URL=http://localhost:3041 npm run test:perf
 *
 * Locks (Dec 7 2026, preview/silk-perf-1207):
 *  1. First 5 s on "/" (hydration, intro fade, grid reveal, card videos):
 *     long tasks and dropped frames (rAF gaps > 50 ms) stay under budget.
 *  2. Cursor pass over the hero (silk 60 fps reactivity + colored trail):
 *     no long tasks, no frame gaps > 50 ms beyond a small allowance.
 *  3. Scroll down/up past the hero: same.
 *  4. The silk renders at most 30 fps at rest and 60 fps while reacting
 *     (an uncapped loop doubled GPU work and backed up the GPU process).
 *  5. Visitors never download the ?silk=dial playground / DialKit, and the
 *     nav letters are not inlined as SVG paths (HTML stays small).
 *
 * Budgets were set from measured after-numbers on the shared box (software
 * GL, load 10-30) plus margin; see REPORT.md. Override with env if a
 * slower CI box needs it: PERF_LOAD_LONG_MS, PERF_LOAD_DROPS, PERF_HTML_KB.
 */
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { BASE_URL, LAUNCH_OPTIONS, PLAYWRIGHT_BROWSERS_PATH } from "./playwright.config.ts";

const num = (k, d) => (process.env[k] ? Number(process.env[k]) : d);
const BUDGET = {
  loadLongMs: num("PERF_LOAD_LONG_MS", 400), // sum of long tasks in the first 5 s (measured 145-296)
  loadDrops: num("PERF_LOAD_DROPS", 8), // rAF gaps > 50 ms in the first 5 s (measured 2-6)
  phaseLongMs: num("PERF_PHASE_LONG_MS", 120), // cursor / scroll phases
  phaseDrops: num("PERF_PHASE_DROPS", 2),
  htmlKB: num("PERF_HTML_KB", 300), // raw HTML of "/"
};

let browser;
let page;
let log;
const requests = [];

async function launch() {
  if (!process.env.PLAYWRIGHT_BROWSERS_PATH) process.env.PLAYWRIGHT_BROWSERS_PATH = PLAYWRIGHT_BROWSERS_PATH;
  return chromium.launch({
    ...LAUNCH_OPTIONS,
    args: [...(LAUNCH_OPTIONS.args ?? []), "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"],
  });
}

function probe() {
  const L = (window.__perf = { frames: [], long: [], silk: [], marks: {} });
  let last = 0;
  const loop = (ts) => {
    if (last) L.frames.push([ts, ts - last]);
    last = ts;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  new PerformanceObserver((l) => l.getEntries().forEach((e) => L.long.push([e.startTime, e.duration]))).observe({ type: "longtask", buffered: true });
  // Count silk frames: one point-pass draw per rendered frame.
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...a) {
    const ctx = orig.call(this, type, ...a);
    if (ctx && this.id === "ps3-silk-canvas" && !ctx.__probed) {
      ctx.__probed = true;
      const draw = ctx.drawArrays.bind(ctx);
      ctx.drawArrays = (mode, ...rest) => {
        if (mode === ctx.POINTS) L.silk.push(performance.now());
        return draw(mode, ...rest);
      };
    }
    return ctx;
  };
}

function phase(a, b) {
  const frames = log.frames.filter(([t]) => t >= a && t < b).map(([, d]) => d);
  const long = log.long.filter(([s]) => s >= a && s < b);
  const silk = log.silk.filter((t) => t >= a && t < b);
  return {
    drops: frames.filter((d) => d > 50).length,
    longMs: Math.round(long.reduce((s, [, d]) => s + d, 0)),
    longN: long.length,
    silkFps: +(silk.length / ((b - a) / 1000)).toFixed(1),
  };
}

describe("silk + first-seconds performance (production build)", () => {
  before(async () => {
    browser = await launch();
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "dark" });
    page = await ctx.newPage();
    page.on("request", (r) => requests.push(r.url()));
    await page.addInitScript(probe);
    await page.goto(BASE_URL + "/", { waitUntil: "commit" });
    await page.waitForTimeout(5000);
    const mark = (k) => page.evaluate((k) => (window.__perf.marks[k] = performance.now()), k);
    await mark("cursor");
    const y = await page.evaluate(() => {
      const r = document.querySelector("[data-work-hero]")?.getBoundingClientRect();
      return r ? r.top + r.height / 2 : 150;
    });
    await page.mouse.move(40, y);
    for (let i = 0; i <= 60; i++) {
      await page.mouse.move(40 + 1360 * (i / 60), y + Math.sin(i / 8) * 40);
      await page.waitForTimeout(50);
    }
    await mark("rest");
    await page.mouse.move(720, 880); // off the hero: silk eases back to rest
    await page.waitForTimeout(3000);
    await mark("scroll");
    for (let i = 0; i < 30; i++) {
      await page.mouse.wheel(0, 40);
      await page.waitForTimeout(50);
    }
    for (let i = 0; i < 30; i++) {
      await page.mouse.wheel(0, -40);
      await page.waitForTimeout(50);
    }
    await mark("end");
    log = await page.evaluate(() => window.__perf);
  });

  after(async () => {
    await browser?.close();
  });

  it("first 5 s: long tasks and dropped frames stay under budget", () => {
    const p = phase(0, log.marks.cursor);
    console.log("load", JSON.stringify(p));
    assert.ok(p.longMs <= BUDGET.loadLongMs, `long tasks ${p.longMs}ms > ${BUDGET.loadLongMs}ms`);
    assert.ok(p.drops <= BUDGET.loadDrops, `${p.drops} frames > 50ms (budget ${BUDGET.loadDrops})`);
  });

  it("cursor pass over the hero (silk reactivity + trail): no jank", () => {
    const p = phase(log.marks.cursor, log.marks.rest);
    console.log("cursor", JSON.stringify(p));
    assert.ok(p.longMs <= BUDGET.phaseLongMs, `long tasks ${p.longMs}ms > ${BUDGET.phaseLongMs}ms`);
    assert.ok(p.drops <= BUDGET.phaseDrops, `${p.drops} frames > 50ms (budget ${BUDGET.phaseDrops})`);
  });

  it("scroll down and back: no jank", () => {
    const p = phase(log.marks.scroll, log.marks.end);
    console.log("scroll", JSON.stringify(p));
    assert.ok(p.longMs <= BUDGET.phaseLongMs, `long tasks ${p.longMs}ms > ${BUDGET.phaseLongMs}ms`);
    assert.ok(p.drops <= BUDGET.phaseDrops, `${p.drops} frames > 50ms (budget ${BUDGET.phaseDrops})`);
  });

  it("silk frame budget: <= 30 fps at rest, <= 60 fps while reacting", () => {
    const rest = phase(log.marks.rest + 1500, log.marks.scroll);
    const react = phase(log.marks.cursor + 500, log.marks.rest);
    console.log("silk fps rest", rest.silkFps, "reacting", react.silkFps);
    assert.ok(log.silk.length > 30, "silk never drew (WebGL2 unavailable? headless Chrome loses GL when DISPLAY points at an X server without GLX: run with `env -u DISPLAY`)");
    assert.ok(rest.silkFps <= 33, `silk at rest drew ${rest.silkFps} fps (cap 30)`);
    assert.ok(react.silkFps <= 63, `silk while reacting drew ${react.silkFps} fps (cap 60)`);
  });

  it("visitors never fetch the ?silk=dial playground, and HTML stays small", async () => {
    // Chunk names are hashed in production: look for the playground's panel
    // title inside every script "/" loaded.
    const scripts = [...new Set(requests.filter((u) => u.startsWith(BASE_URL) && /\.js(\?|$)/.test(u)))];
    const bodies = await Promise.all(scripts.map((u) => fetch(u).then((r) => r.text()).catch(() => "")));
    const dial = scripts.filter((u, i) => bodies[i].includes("Silk playground"));
    assert.deepEqual(dial, [], `playground chunk requested on /: ${dial.join(", ")}`);
    const html = await (await fetch(BASE_URL + "/")).text();
    const kb = Math.round(html.length / 1024);
    console.log("html KB", kb, "scripts", scripts.length);
    assert.ok(kb <= BUDGET.htmlKB, `home HTML ${kb} KB > ${BUDGET.htmlKB} KB`);
    const navStart = html.indexOf('aria-label="Main navigation"');
    const nav = navStart > 0 ? html.slice(navStart, html.indexOf("</nav>", navStart)) : "";
    assert.ok(navStart > 0, "main navigation not found in HTML");
    // Icons are fine; the baked letter outlines are 10-90 KB per word.
    assert.ok(!/ d="[^"]{2000,}"/.test(nav), "nav letters are inlined as SVG paths again");
  });
});
