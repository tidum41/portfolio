import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import {
  BASE_URL,
  MOBILE_CONTEXT_OPTIONS,
  DESKTOP_CONTEXT_OPTIONS,
  launchBrowser,
} from "./playwright.config.ts";

async function measureRoute(page, path, waitSelector, selectorFn) {
  await page.goto(BASE_URL + path, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(
    () => document.documentElement.getAttribute("data-intro") !== "playing",
    null,
    { timeout: 25000 }
  );
  await page.waitForSelector(waitSelector, { state: "visible", timeout: 15000 });
  // Let ps3-enter / entrance settle animations finish before measuring top.
  await page.waitForTimeout(1400);

  return page.evaluate((fnSrc) => {
    const el = eval("(" + fnSrc + ")()");
    const navRect = document.querySelector(".site-nav")?.getBoundingClientRect();
    const elRect = el?.getBoundingClientRect();
    const hintPill = document.querySelector(".bento-hint-pill")?.getBoundingClientRect();
    return {
      top: elRect?.top ?? null,
      bottom: elRect?.bottom ?? null,
      navBottom: navRect?.bottom ?? null,
      hintTop: hintPill?.top ?? null,
    };
  }, selectorFn.toString());
}

describe("Archive headline top offset vs About and Work", () => {
  let browser;

  before(async () => {
    browser = await launchBrowser();
  });

  after(async () => {
    await browser?.close();
  });

  it("mobile 392: Archive intro top matches About h1 top within 2px and hint pill stays below intro", async () => {
    const context = await browser.newContext(MOBILE_CONTEXT_OPTIONS);
    const page = await context.newPage();

    const work = await measureRoute(page, "/", ".hero-heading", () => document.querySelector(".hero-heading"));
    const about = await measureRoute(page, "/about", ".about-hero-bio h1", () =>
      document.querySelector(".about-hero-bio h1")
    );
    const archive = await measureRoute(page, "/archive", "[data-archive-intro]", () =>
      document.querySelector("[data-archive-intro]")
    );

    console.log("[392] Work top:", work.top, "About top:", about.top, "Archive top:", archive.top, "Archive hintTop:", archive.hintTop);

    assert.ok(archive.top !== null && about.top !== null, "Missing Archive or About headline");
    assert.ok(
      Math.abs(archive.top - about.top) <= 2,
      `Expected Archive top (${archive.top}) to equal About h1 top (${about.top}) within 2px`
    );
    assert.ok(
      archive.hintTop !== null && archive.bottom !== null && archive.hintTop >= archive.bottom,
      `Expected hint pill (${archive.hintTop}) to sit below Archive intro bottom (${archive.bottom})`
    );

    await context.close();
  });

  it("desktop 1440: Archive intro top remains at pre-fix 90px", async () => {
    const context = await browser.newContext(DESKTOP_CONTEXT_OPTIONS);
    const page = await context.newPage();

    const work = await measureRoute(page, "/", ".hero-heading", () => document.querySelector(".hero-heading"));
    const about = await measureRoute(page, "/about", ".about-hero-bio h1", () =>
      document.querySelector(".about-hero-bio h1")
    );
    const archive = await measureRoute(page, "/archive", "[data-archive-intro]", () =>
      document.querySelector("[data-archive-intro]")
    );

    console.log("[1440] Work top:", work.top, "About top:", about.top, "Archive top:", archive.top, "Archive hintTop:", archive.hintTop);

    assert.ok(
      archive.top !== null && Math.abs(archive.top - 90) <= 2,
      `Expected desktop Archive top (${archive.top}) to stay at 90px (±2px)`
    );

    await context.close();
  });
});
