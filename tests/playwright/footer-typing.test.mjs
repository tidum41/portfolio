import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import {
  BASE_URL,
  MOBILE_CONTEXT_OPTIONS,
  DESKTOP_CONTEXT_OPTIONS,
  launchBrowser,
} from "./playwright.config.ts";

const PASSAGE =
  "I would rather get one detail right than add another one. The rest is knowing when to leave the page alone.";

const BASELINE_FOOTER_H = 92;

async function setupTheme(context, theme) {
  await context.addInitScript((t) => {
    try {
      localStorage.setItem("theme", t);
      localStorage.removeItem("muditm-typing-best-v1");
    } catch {}
    const apply = () => document.documentElement?.setAttribute("data-theme", t);
    apply();
    document.addEventListener("DOMContentLoaded", apply);
  }, theme);
}

async function openReady(page, route = "/", theme = "light") {
  await page.goto(BASE_URL + route, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.evaluate((t) => {
    document.documentElement?.setAttribute("data-theme", t);
    try {
      localStorage.setItem("theme", t);
    } catch {}
  }, theme);
  await page.waitForFunction(
    () => (document.documentElement.getAttribute("data-intro") || "done") !== "playing",
    null,
    { timeout: 45000 }
  );
  await page.waitForSelector("footer .footer-inner a", { state: "visible", timeout: 30000 });
  await page.waitForTimeout(350);
}

async function scrollToFooter(page) {
  await page.evaluate(() => {
    const footer = document.querySelector("footer");
    footer?.scrollIntoView({ behavior: "instant", block: "end" });
  });
  await page.waitForTimeout(150);
}

async function installAudioSpy(page) {
  await page.addInitScript(() => {
    window.__uiSoundSpy = { plays: [] };
    const origFetch = window.fetch.bind(window);
    window.fetch = async function (input, init) {
      const url = typeof input === "string" ? input : input instanceof Request ? input.url : String(input);
      const res = await origFetch(input, init);
      if (url.includes("/audio/ui/")) {
        const origArrayBuffer = res.arrayBuffer.bind(res);
        res.arrayBuffer = async function () {
          const ab = await origArrayBuffer();
          try {
            Object.defineProperty(ab, "__uiSoundUrl", { value: url, configurable: true });
          } catch {}
          return ab;
        };
      }
      return res;
    };

    const origSlice = ArrayBuffer.prototype.slice;
    ArrayBuffer.prototype.slice = function (...args) {
      const out = origSlice.apply(this, args);
      if (this.__uiSoundUrl) {
        try {
          Object.defineProperty(out, "__uiSoundUrl", { value: this.__uiSoundUrl, configurable: true });
        } catch {}
      }
      return out;
    };

    const OrigAC = window.AudioContext || window.webkitAudioContext;
    if (!OrigAC) return;
    const origDecode = OrigAC.prototype.decodeAudioData;
    const origCreateBS = OrigAC.prototype.createBufferSource;

    OrigAC.prototype.decodeAudioData = function (ab, ...rest) {
      const url = ab && ab.__uiSoundUrl ? ab.__uiSoundUrl : null;
      return origDecode.call(this, ab, ...rest).then((audioBuf) => {
        if (url && audioBuf) {
          try {
            Object.defineProperty(audioBuf, "__uiSoundUrl", { value: url, configurable: true });
          } catch {}
        }
        return audioBuf;
      });
    };

    OrigAC.prototype.createBufferSource = function (...args) {
      const src = origCreateBS.apply(this, args);
      const origStart = src.start.bind(src);
      src.start = function (...sArgs) {
        const url = src.buffer && src.buffer.__uiSoundUrl ? src.buffer.__uiSoundUrl : null;
        if (url) {
          window.__uiSoundSpy.plays.push({
            t: performance.now(),
            url,
            id: url.includes("snd-option")
              ? "confirm"
              : url.includes("snd-cancel")
                ? "cancel"
                : url.includes("snd_cursor")
                  ? "cursor"
                  : "unknown",
          });
        }
        return origStart(...sArgs);
      };
      return src;
    };
  });
}

describe("Footer typing-test easter egg", () => {
  let browser;

  before(async () => {
    browser = await launchBrowser();
  });

  after(async () => {
    await browser?.close();
  });

  it("1. Hidden at 392 and 768 (light and dark), no key side effects, footer height unchanged", async () => {
    const cases = [
      { ...MOBILE_CONTEXT_OPTIONS, viewport: { width: 392, height: 844 }, theme: "light" },
      { ...MOBILE_CONTEXT_OPTIONS, viewport: { width: 392, height: 844 }, theme: "dark" },
      { viewport: { width: 768, height: 1024 }, hasTouch: false, isMobile: false, theme: "light" },
      { viewport: { width: 768, height: 1024 }, hasTouch: true, isMobile: false, theme: "dark" },
    ];

    for (const cfg of cases) {
      const context = await browser.newContext({
        viewport: cfg.viewport,
        hasTouch: cfg.hasTouch,
        isMobile: cfg.isMobile,
        colorScheme: cfg.theme,
      });
      await setupTheme(context, cfg.theme);
      const page = await context.newPage();
      await openReady(page, "/", cfg.theme);
      await scrollToFooter(page);

      const state = await page.evaluate(() => {
        const egg = document.querySelector("[data-footer-typing-egg]");
        const footer = document.querySelector("footer");
        const cs = egg ? getComputedStyle(egg) : null;
        return {
          eggCount: document.querySelectorAll("[data-footer-typing-egg]").length,
          eggDisplay: cs ? cs.display : null,
          footerHeight: footer ? Math.round(footer.getBoundingClientRect().height) : null,
        };
      });

      assert.ok(
        state.eggCount === 0 || state.eggDisplay === "none",
        `Expected egg hidden at ${cfg.viewport.width} (${cfg.theme}), got count=${state.eggCount}, display=${state.eggDisplay}`
      );
      assert.equal(
        state.footerHeight,
        BASELINE_FOOTER_H,
        `Expected footer height ${BASELINE_FOOTER_H} at ${cfg.viewport.width} (${cfg.theme}), got ${state.footerHeight}`
      );

      await page.keyboard.type("abc");
      await page.waitForTimeout(100);
      const activeAfterKeys = await page.evaluate(() => document.querySelectorAll("[data-typing-state='typing']").length);
      assert.equal(activeAfterKeys, 0, "Key presses must have no typing-egg side effect below 1024px");

      await context.close();
    }
  });

  it("2. Visible at 1440 and 1280 (light and dark) with >=3 preview rows, single CTA, and footer links", async () => {
    for (const width of [1440, 1280]) {
      const height = width === 1440 ? 900 : 800;
      for (const theme of ["light", "dark"]) {
        const context = await browser.newContext({
          ...DESKTOP_CONTEXT_OPTIONS,
          viewport: { width, height },
          colorScheme: theme,
        });
        await setupTheme(context, theme);
        const page = await context.newPage();
        await openReady(page, "/", theme);
        await scrollToFooter(page);

        const info = await page.evaluate(() => {
          const egg = document.querySelector("[data-footer-typing-egg]");
          const cta = document.querySelector("[data-typing-cta]");
          const rows = Array.from(document.querySelectorAll("[data-typing-board-row]"));
          const footerLinks = Array.from(document.querySelectorAll("footer .footer-inner a, footer .footer-inner button"));
          const inViewport = (el) => {
            if (!el) return false;
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && r.bottom <= window.innerHeight + 2 && r.top >= -2;
          };
          return {
            eggVisible: Boolean(egg && getComputedStyle(egg).display !== "none" && egg.getBoundingClientRect().height > 0),
            state: egg?.getAttribute("data-typing-state") ?? null,
            ctaVisible: inViewport(cta),
            ctaText: cta?.textContent?.trim() ?? null,
            rowCount: rows.length,
            rowsVisible: rows.filter(inViewport).length,
            footerLinkCount: footerLinks.length,
            footerLinksVisible: footerLinks.every(inViewport),
          };
        });

        assert.ok(info.eggVisible, `Egg should be visible at ${width} (${theme})`);
        assert.equal(info.state, "idle", `Egg should start in idle state at ${width} (${theme})`);
        assert.ok(info.rowCount >= 3 && info.rowsVisible >= 3, `Expected >=3 visible preview rows at ${width} (${theme}), got ${info.rowsVisible}/${info.rowCount}`);
        assert.ok(info.ctaVisible && info.ctaText, `CTA should be visible at ${width} (${theme}), got ${JSON.stringify(info)}`);
        assert.ok(info.footerLinkCount >= 4 && info.footerLinksVisible, `Footer links should remain visible at ${width} (${theme})`);

        await context.close();
      }
    }
  });

  it("3. Click or focus starts; typing updates state, wrong keystroke lowers accuracy, Backspace corrects", async () => {
    const context = await browser.newContext({ ...DESKTOP_CONTEXT_OPTIONS, colorScheme: "light" });
    await setupTheme(context, "light");
    const page = await context.newPage();
    await openReady(page, "/", "light");
    await scrollToFooter(page);

    // Keys typed when focus is elsewhere must NOT start the test
    await page.keyboard.type("hello");
    await page.waitForTimeout(80);
    assert.equal(
      await page.getAttribute("[data-footer-typing-egg]", "data-typing-state"),
      "idle",
      "Typing while focus is outside the egg must not start it"
    );

    // Click CTA to start
    await page.click("[data-typing-cta]");
    await page.waitForSelector("[data-typing-state='typing']", { timeout: 3000 });
    await page.waitForSelector("[data-typing-passage]", { state: "visible", timeout: 3000 });

    // Type first 10 chars correctly
    await page.keyboard.type(PASSAGE.slice(0, 10));
    const correctText = await page.textContent("[data-typing-correct]");
    assert.equal(correctText, PASSAGE.slice(0, 10));

    // Type a deliberate typo and check error state
    await page.keyboard.type("z");
    const errText = await page.textContent("[data-typing-error]");
    assert.equal(errText, "z", "Wrong keystroke should render error span");

    // Backspace corrects it
    await page.keyboard.press("Backspace");
    const errCountAfterBs = await page.locator("[data-typing-error]").count();
    assert.equal(errCountAfterBs, 0, "Backspace should clear the error");

    // Finish passage
    await page.keyboard.type(PASSAGE.slice(10));
    await page.waitForSelector("[data-typing-state='result']", { timeout: 5000 });

    const wpmText = await page.textContent("[data-typing-wpm]");
    const accText = await page.textContent("[data-typing-accuracy]");
    const wpm = parseInt(wpmText ?? "", 10);
    const acc = parseInt(accText ?? "", 10);
    assert.ok(Number.isFinite(wpm) && wpm > 0, `Expected numeric WPM, got ${wpmText}`);
    assert.ok(Number.isFinite(acc) && acc < 100 && acc >= 90, `Expected accuracy < 100 after typo, got ${accText}`);

    await context.close();
  });

  it("4 & 5. Restart works via Try again, Tab, Enter; Escape exits to idle and clears text", async () => {
    const context = await browser.newContext({ ...DESKTOP_CONTEXT_OPTIONS, colorScheme: "light" });
    await setupTheme(context, "light");
    const page = await context.newPage();
    await openReady(page, "/", "light");
    await scrollToFooter(page);

    // Focus trigger via keyboard and press Enter to start
    await page.focus("[data-typing-cta]");
    await page.keyboard.press("Enter");
    await page.waitForSelector("[data-typing-state='typing']", { timeout: 3000 });

    // Type partial text then Escape -> returns to idle and clears typed text
    await page.keyboard.type("I would");
    assert.equal(await page.textContent("[data-typing-correct]"), "I would");
    await page.keyboard.press("Escape");
    await page.waitForSelector("[data-typing-state='idle']", { timeout: 3000 });

    // Start again -> typed text must be cleared
    await page.click("[data-typing-cta]");
    await page.waitForSelector("[data-typing-state='typing']", { timeout: 3000 });
    assert.equal(await page.locator("[data-typing-correct]").count(), 0, "Typed text should be empty after Escape");

    // Complete passage -> result
    await page.keyboard.type(PASSAGE);
    await page.waitForSelector("[data-typing-state='result']", { timeout: 5000 });

    // Restart via Try again button
    await page.click("[data-typing-restart]");
    await page.waitForSelector("[data-typing-state='typing']", { timeout: 3000 });
    assert.equal(await page.locator("[data-typing-correct]").count(), 0);

    // Complete again -> Restart via Enter
    await page.keyboard.type(PASSAGE);
    await page.waitForSelector("[data-typing-state='result']", { timeout: 5000 });
    await page.keyboard.press("Enter");
    await page.waitForSelector("[data-typing-state='typing']", { timeout: 3000 });
    assert.equal(await page.locator("[data-typing-correct]").count(), 0);

    // Complete again -> Restart via Tab
    await page.keyboard.type(PASSAGE);
    await page.waitForSelector("[data-typing-state='result']", { timeout: 5000 });
    await page.keyboard.press("Tab");
    await page.waitForSelector("[data-typing-state='typing']", { timeout: 3000 });
    assert.equal(await page.locator("[data-typing-correct]").count(), 0);

    await context.close();
  });

  it("6. Deterministic timing computes exact rank and inserts visitor row at that rank", async () => {
    const context = await browser.newContext({ ...DESKTOP_CONTEXT_OPTIONS, colorScheme: "dark" });
    await setupTheme(context, "dark");
    await context.addInitScript(() => {
      let mockNow = 1000000;
      window.__setMockNow = (v) => {
        mockNow = v;
      };
      Date.now = () => mockNow;
    });
    const page = await context.newPage();
    await openReady(page, "/", "dark");
    await scrollToFooter(page);

    await page.click("[data-typing-cta]");
    await page.waitForSelector("[data-typing-state='typing']", { timeout: 3000 });

    // Type all but last char at t = 1000000, then advance 14400ms before last char => 107/5 / 0.24 = 89.17 -> 89 wpm
    await page.keyboard.type(PASSAGE.slice(0, -1));
    await page.evaluate(() => window.__setMockNow(1000000 + 14400));
    await page.keyboard.type(PASSAGE.slice(-1));

    await page.waitForSelector("[data-typing-state='result']", { timeout: 5000 });

    const res = await page.evaluate(() => {
      const wpm = document.querySelector("[data-typing-wpm]")?.textContent?.trim();
      const acc = document.querySelector("[data-typing-accuracy]")?.textContent?.trim();
      const rankLine = document.querySelector("[data-typing-rank]")?.textContent?.trim();
      const rows = Array.from(document.querySelectorAll("[data-typing-board-row]")).map((el) => ({
        rank: el.getAttribute("data-typing-rank-num"),
        visitor: el.getAttribute("data-typing-visitor") === "true",
        text: el.textContent?.trim(),
      }));
      return { wpm, acc, rankLine, rows };
    });

    assert.equal(res.wpm, "89", `Expected deterministic 89 wpm, got ${res.wpm}`);
    assert.equal(res.acc, "100%", `Expected 100% accuracy, got ${res.acc}`);
    assert.match(res.rankLine ?? "", /#3 on the board/i, `Expected #3 on the board, got ${res.rankLine}`);
    const visitorRowIndex = res.rows.findIndex((r) => r.visitor);
    assert.equal(visitorRowIndex, 2, `Visitor row should be at index 2 (rank #3), got ${JSON.stringify(res.rows)}`);
    assert.equal(res.rows[visitorRowIndex].rank, "3");

    await context.close();
  });

  it("7. Global click sound intact (no extra confirm per keystroke) and zero console/page errors", async () => {
    const context = await browser.newContext({ ...DESKTOP_CONTEXT_OPTIONS, colorScheme: "light" });
    await setupTheme(context, "light");
    const page = await context.newPage();
    await installAudioSpy(page);

    const errors = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(String(err)));

    await openReady(page, "/", "light");
    await scrollToFooter(page);

    // Normal empty click on page still plays confirm once
    await page.evaluate(() => {
      window.__uiSoundSpy.plays.length = 0;
    });
    await page.mouse.click(20, 200);
    await page.waitForTimeout(350);
    const emptyClickPlays = await page.evaluate(() => window.__uiSoundSpy.plays.slice());
    assert.equal(emptyClickPlays.length, 1, `Expected 1 confirm on empty click, got ${JSON.stringify(emptyClickPlays)}`);
    assert.equal(emptyClickPlays[0].id, "confirm");

    // Click CTA to start typing, then clear spy and type 20 keys (including spaces and Backspace)
    await page.click("[data-typing-cta]");
    await page.waitForSelector("[data-typing-state='typing']", { timeout: 3000 });
    await page.waitForTimeout(200);
    await page.evaluate(() => {
      window.__uiSoundSpy.plays.length = 0;
    });

    await page.keyboard.type("I would rather get");
    await page.keyboard.press("Backspace");
    await page.keyboard.type("t");
    await page.waitForTimeout(250);

    const keyPlays = await page.evaluate(() => window.__uiSoundSpy.plays.slice());
    assert.equal(keyPlays.length, 0, `Keystrokes must be silent (no UI sound plays), got ${JSON.stringify(keyPlays)}`);
    assert.equal(errors.length, 0, `Expected zero console/page errors on /, got ${JSON.stringify(errors)}`);

    await context.close();
  });

  it("8. Not visible on other routes (/about) at desktop 1440", async () => {
    const context = await browser.newContext({ ...DESKTOP_CONTEXT_OPTIONS, colorScheme: "light" });
    await setupTheme(context, "light");
    const page = await context.newPage();
    await openReady(page, "/about", "light");
    await scrollToFooter(page);

    const state = await page.evaluate(() => {
      const egg = document.querySelector("[data-footer-typing-egg]");
      const footer = document.querySelector("footer");
      return {
        eggCount: document.querySelectorAll("[data-footer-typing-egg]").length,
        eggVisible: Boolean(egg && getComputedStyle(egg).display !== "none"),
        footerHeight: footer ? Math.round(footer.getBoundingClientRect().height) : null,
      };
    });

    assert.equal(state.eggCount, 0, "Egg must not mount on /about");
    assert.equal(state.eggVisible, false, "Egg must not be visible on /about");
    assert.equal(state.footerHeight, BASELINE_FOOTER_H, "Footer height on /about must remain unchanged");

    await context.close();
  });
});
