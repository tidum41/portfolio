import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import {
  BASE_URL,
  MOBILE_CONTEXT_OPTIONS,
  DESKTOP_CONTEXT_OPTIONS,
  launchBrowser,
} from "./playwright.config.ts";

async function installAudioSpy(page, { iosGestureMode = false } = {}) {
  await page.addInitScript(({ iosGestureMode }) => {
    window.__uiSoundSpy = {
      plays: [],
      resumes: [],
      ctxStates: [],
      iosGestureMode,
    };

    let activeGesture = null;
    for (const ev of ["pointerdown", "touchstart", "pointerup", "touchend", "click", "keydown"]) {
      window.addEventListener(
        ev,
        () => {
          activeGesture = ev;
        },
        true
      );
      window.addEventListener(
        ev,
        () => {
          if (activeGesture === ev) activeGesture = null;
        },
        false
      );
    }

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

    const origCreateGain = OrigAC.prototype.createGain;
    const origDecode = OrigAC.prototype.decodeAudioData;
    const origCreateBS = OrigAC.prototype.createBufferSource;
    const origResume = OrigAC.prototype.resume;
    const stateDesc = Object.getOwnPropertyDescriptor(
      Object.getPrototypeOf(OrigAC.prototype),
      "state"
    ) || Object.getOwnPropertyDescriptor(OrigAC.prototype, "state");

    const gainTargets = new WeakMap();

    OrigAC.prototype.createGain = function (...args) {
      const g = origCreateGain.apply(this, args);
      gainTargets.set(g, g);
      return g;
    };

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
      const ctx = this;
      let connectedGain = null;
      const origConnect = src.connect.bind(src);
      src.connect = function (dest, ...cArgs) {
        if (gainTargets.has(dest)) connectedGain = dest;
        return origConnect(dest, ...cArgs);
      };
      const origStart = src.start.bind(src);
      src.start = function (...sArgs) {
        const url = src.buffer && src.buffer.__uiSoundUrl ? src.buffer.__uiSoundUrl : null;
        if (url) {
          const state = ctx.state;
          const audible = !iosGestureMode || state === "running";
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
            gain: connectedGain ? connectedGain.gain.value : null,
            ctxState: state,
            audible,
          });
        }
        return origStart(...sArgs);
      };
      return src;
    };

    if (iosGestureMode) {
      const ctxStateMap = new WeakMap();

      const WrappedAC = function (...args) {
        const inst = new OrigAC(...args);
        ctxStateMap.set(inst, "suspended");
        window.__uiSoundSpy.ctxStates.push(() => ctxStateMap.get(inst));
        return inst;
      };
      WrappedAC.prototype = OrigAC.prototype;

      Object.defineProperty(OrigAC.prototype, "state", {
        configurable: true,
        get() {
          if (ctxStateMap.has(this)) return ctxStateMap.get(this);
          return stateDesc && stateDesc.get ? stateDesc.get.call(this) : "running";
        },
      });

      OrigAC.prototype.resume = function () {
        const gesture = activeGesture;
        const allowed = gesture === "touchend" || gesture === "click";
        window.__uiSoundSpy.resumes.push({
          t: performance.now(),
          gesture,
          allowed,
          stateBefore: this.state,
        });
        if (allowed && ctxStateMap.has(this)) {
          ctxStateMap.set(this, "running");
          return origResume.apply(this).catch(() => {});
        }
        return Promise.resolve();
      };

      if (window.AudioContext) window.AudioContext = WrappedAC;
      if (window.webkitAudioContext) window.webkitAudioContext = WrappedAC;
    } else {
      const WrappedAC = function (...args) {
        const inst = new OrigAC(...args);
        window.__uiSoundSpy.ctxStates.push(() => inst.state);
        return inst;
      };
      WrappedAC.prototype = OrigAC.prototype;
      if (window.AudioContext) window.AudioContext = WrappedAC;
      if (window.webkitAudioContext) window.webkitAudioContext = WrappedAC;
    }
  }, { iosGestureMode });
}

async function waitForIntro(page) {
  await page.waitForFunction(
    () => document.documentElement.getAttribute("data-intro") !== "playing",
    null,
    { timeout: 25000 }
  );
  await page.waitForTimeout(350);
}

async function getPlays(page) {
  return page.evaluate(() => window.__uiSoundSpy.plays);
}

async function clearPlays(page) {
  await page.evaluate(() => {
    window.__uiSoundSpy.plays.length = 0;
  });
}

describe("UI sound playback on mobile and desktop", () => {
  let browser;

  before(async () => {
    browser = await launchBrowser();
  });

  after(async () => {
    await browser?.close();
  });

  it("mobile 392: tap plays confirm once per tap (elements + empty space), no hover ticks, no double-fire", async () => {
    const context = await browser.newContext(MOBILE_CONTEXT_OPTIONS);
    const page = await context.newPage();
    await installAudioSpy(page);

    await page.goto(BASE_URL + "/", { waitUntil: "domcontentloaded" });
    await waitForIntro(page);

    // 1. Tap empty space on /
    await clearPlays(page);
    await page.touchscreen.tap(360, 260);
    await page.waitForTimeout(450);
    let plays = await getPlays(page);
    assert.equal(plays.length, 1, `Expected 1 play on empty space tap, got ${JSON.stringify(plays)}`);
    assert.equal(plays[0].id, "confirm");

    // 2. Second empty space tap
    await clearPlays(page);
    await page.touchscreen.tap(350, 280);
    await page.waitForTimeout(250);
    plays = await getPlays(page);
    assert.equal(plays.length, 1, `Expected 1 play on 2nd empty space tap, got ${JSON.stringify(plays)}`);
    assert.equal(plays[0].id, "confirm");

    // 3. Tap theme toggle
    const themeBox = await page.locator("button.theme-toggle-btn").boundingBox();
    assert.ok(themeBox, "Theme toggle should be visible");
    await clearPlays(page);
    await page.touchscreen.tap(themeBox.x + themeBox.width / 2, themeBox.y + themeBox.height / 2);
    await page.waitForTimeout(250);
    plays = await getPlays(page);
    assert.equal(plays.length, 1, `Expected 1 play on theme toggle tap, got ${JSON.stringify(plays)}`);
    assert.equal(plays[0].id, "confirm");

    // 4. Tap About nav link -> lands on /about, then tap empty space on /about
    const aboutBox = await page.locator('nav a[href="/about"]').boundingBox();
    assert.ok(aboutBox, "About nav link should be visible");
    await clearPlays(page);
    await page.touchscreen.tap(aboutBox.x + aboutBox.width / 2, aboutBox.y + aboutBox.height / 2);
    await page.waitForTimeout(500);
    plays = await getPlays(page);
    assert.equal(plays.length, 1, `Expected 1 play on nav word tap, got ${JSON.stringify(plays)}`);
    assert.equal(plays[0].id, "confirm");

    await clearPlays(page);
    await page.touchscreen.tap(350, 260);
    await page.waitForTimeout(250);
    plays = await getPlays(page);
    assert.equal(plays.length, 1, `Expected 1 play on /about empty tap, got ${JSON.stringify(plays)}`);
    assert.equal(plays[0].id, "confirm");

    // Ensure no cursor hover ticks ever fired on mobile
    const anyCursor = plays.some((p) => p.id === "cursor");
    assert.equal(anyCursor, false, "Hover cursor tick must not play on touch");

    await context.close();
  });

  it("mobile 392 (iOS WebKit suspended-gesture emulation): unlocks on tap 1 and plays on every subsequent tap", async () => {
    const context = await browser.newContext(MOBILE_CONTEXT_OPTIONS);
    const page = await context.newPage();
    await installAudioSpy(page, { iosGestureMode: true });

    await page.goto(BASE_URL + "/", { waitUntil: "domcontentloaded" });
    await waitForIntro(page);

    // Tap 1: empty space — AudioContext starts suspended and rejects pointerdown resume
    await clearPlays(page);
    await page.touchscreen.tap(360, 260);
    await page.waitForTimeout(500);
    let plays = await getPlays(page);
    const audible1 = plays.filter((p) => p.audible);
    assert.equal(
      audible1.length,
      1,
      `iOS tap 1 must unlock and play confirm once audibly, got ${JSON.stringify(plays)}`
    );
    assert.equal(audible1[0].id, "confirm");

    // Tap 2: empty space — must also play once audibly
    await clearPlays(page);
    await page.touchscreen.tap(350, 290);
    await page.waitForTimeout(300);
    plays = await getPlays(page);
    const audible2 = plays.filter((p) => p.audible);
    assert.equal(
      audible2.length,
      1,
      `iOS tap 2 must play confirm once audibly, got ${JSON.stringify(plays)}`
    );
    assert.equal(audible2[0].id, "confirm");

    // Tap 3: nav word (/about)
    const aboutBox = await page.locator('nav a[href="/about"]').boundingBox();
    assert.ok(aboutBox);
    await clearPlays(page);
    await page.touchscreen.tap(aboutBox.x + aboutBox.width / 2, aboutBox.y + aboutBox.height / 2);
    await page.waitForTimeout(450);
    plays = await getPlays(page);
    const audible3 = plays.filter((p) => p.audible);
    assert.equal(
      audible3.length,
      1,
      `iOS tap 3 (nav link) must play confirm once audibly, got ${JSON.stringify(plays)}`
    );
    assert.equal(audible3[0].id, "confirm");

    // Tap 4: theme toggle on /about
    const themeBox = await page.locator("button.theme-toggle-btn").boundingBox();
    assert.ok(themeBox);
    await clearPlays(page);
    await page.touchscreen.tap(themeBox.x + themeBox.width / 2, themeBox.y + themeBox.height / 2);
    await page.waitForTimeout(300);
    plays = await getPlays(page);
    const audible4 = plays.filter((p) => p.audible);
    assert.equal(
      audible4.length,
      1,
      `iOS tap 4 (theme toggle) must play confirm once audibly, got ${JSON.stringify(plays)}`
    );
    assert.equal(audible4[0].id, "confirm");

    await context.close();
  });

  it("mobile 392: Back, lightbox X, and popup close each play cancel once (not confirm+cancel)", async () => {
    const context = await browser.newContext(MOBILE_CONTEXT_OPTIONS);
    const page = await context.newPage();
    await installAudioSpy(page, { iosGestureMode: true });

    // Popup close on /
    await page.goto(BASE_URL + "/", { waitUntil: "domcontentloaded" });
    await waitForIntro(page);

    // Tap Habit Tracker card to open popup (also unlocks on iOS tap 1)
    const habitCard = page.locator('[data-grid-card="habit"]');
    await habitCard.scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
    const habitBox = await habitCard.boundingBox();
    assert.ok(habitBox, "Habit card should be visible");
    await page.touchscreen.tap(habitBox.x + habitBox.width / 2, habitBox.y + habitBox.height / 2);
    await page.waitForSelector(".popup-close-btn", { state: "visible", timeout: 8000 });
    await page.waitForTimeout(350);

    const closeBtnBox = await page.locator(".popup-close-btn").boundingBox();
    assert.ok(closeBtnBox, "Popup close button should be visible");
    await clearPlays(page);
    await page.touchscreen.tap(closeBtnBox.x + closeBtnBox.width / 2, closeBtnBox.y + closeBtnBox.height / 2);
    await page.waitForTimeout(350);
    let plays = (await getPlays(page)).filter((p) => p.audible);
    assert.equal(plays.length, 1, `Popup close should play 1 sound, got ${JSON.stringify(plays)}`);
    assert.equal(plays[0].id, "cancel");

    // Lightbox X + CaseStudyBack on /ucla-sublease
    await page.goto(BASE_URL + "/ucla-sublease", { waitUntil: "domcontentloaded" });
    await waitForIntro(page);
    // Unlock via an empty space tap first, or directly tap zoom trigger
    const zoomTrigger = page.locator(".cs-figure-zoom-trigger").first();
    await zoomTrigger.scrollIntoViewIfNeeded();
    const zBox = await zoomTrigger.boundingBox();
    assert.ok(zBox, "Case study zoomable figure should be present");
    await page.touchscreen.tap(zBox.x + zBox.width / 2, zBox.y + zBox.height / 2);
    await page.waitForSelector(".cs-lightbox-close", { timeout: 5000 });
    await page.waitForTimeout(350);

    const lbCloseBox = await page.locator(".cs-lightbox-close").boundingBox();
    assert.ok(lbCloseBox, "Lightbox close button should be visible");
    await clearPlays(page);
    await page.touchscreen.tap(lbCloseBox.x + lbCloseBox.width / 2, lbCloseBox.y + lbCloseBox.height / 2);
    await page.waitForTimeout(350);
    plays = (await getPlays(page)).filter((p) => p.audible);
    assert.equal(plays.length, 1, `Lightbox X should play 1 sound, got ${JSON.stringify(plays)}`);
    assert.equal(plays[0].id, "cancel");

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForFunction(
      () => !document.querySelector(".cs-back-frame")?.hasAttribute("data-scrolled-away"),
      null,
      { timeout: 3000 }
    );
    await page.waitForTimeout(250);
    const backBox = await page.locator(".cs-back").boundingBox();
    assert.ok(backBox && backBox.y >= 0, "Case study Back button should be visible in viewport");
    await clearPlays(page);
    await page.touchscreen.tap(backBox.x + backBox.width / 2, backBox.y + backBox.height / 2);
    await page.waitForTimeout(450);
    plays = (await getPlays(page)).filter((p) => p.audible);
    assert.equal(plays.length, 1, `Case study Back should play 1 sound, got ${JSON.stringify(plays)}`);
    assert.equal(plays[0].id, "cancel");

    await context.close();
  });

  it("desktop 1440: click plays confirm once (including empty space) and hover plays cursor", async () => {
    const context = await browser.newContext(DESKTOP_CONTEXT_OPTIONS);
    const page = await context.newPage();
    await installAudioSpy(page);

    await page.goto(BASE_URL + "/", { waitUntil: "domcontentloaded" });
    await waitForIntro(page);

    // Click empty space
    await clearPlays(page);
    await page.mouse.click(20, 200);
    await page.waitForTimeout(450);
    let plays = await getPlays(page);
    assert.equal(plays.length, 1, `Desktop empty click should play once, got ${JSON.stringify(plays)}`);
    assert.equal(plays[0].id, "confirm");

    // Hover over Work nav word (not top-right About which DialKit overlaps in dev) -> cursor tick
    const workNav = page.locator('nav a[href="/"]');
    const workBox = await workNav.boundingBox();
    assert.ok(workBox);
    await clearPlays(page);
    await page.mouse.move(workBox.x + workBox.width / 2, workBox.y + workBox.height / 2);
    await page.waitForTimeout(200);
    plays = await getPlays(page);
    assert.ok(plays.some((p) => p.id === "cursor"), `Expected cursor tick on desktop nav hover, got ${JSON.stringify(plays)}`);

    // Click Archive nav word -> confirm once (not double-fire)
    const archiveNav = page.locator('nav a[href="/archive"]');
    const archiveBox = await archiveNav.boundingBox();
    assert.ok(archiveBox);
    await clearPlays(page);
    await page.mouse.click(archiveBox.x + archiveBox.width / 2, archiveBox.y + archiveBox.height / 2);
    await page.waitForTimeout(450);
    plays = await getPlays(page);
    const confirms = plays.filter((p) => p.id === "confirm");
    assert.equal(confirms.length, 1, `Expected 1 confirm on desktop click, got ${JSON.stringify(plays)}`);

    await context.close();
  });

  it("#231 regression: PS3 control panel opens on 20 mobile taps (392) and 10 desktop clicks (1440)", async () => {
    // Mobile 392: 20 open-from-closed taps
    const mCtx = await browser.newContext(MOBILE_CONTEXT_OPTIONS);
    const mPage = await mCtx.newPage();
    await mPage.goto(BASE_URL + "/", { waitUntil: "networkidle" });
    await waitForIntro(mPage);
    await mPage.waitForSelector(".ps3cp-header", { timeout: 10000 });
    await mPage.waitForFunction(() => {
      const panel = document.querySelector(".ps3cp");
      return panel && getComputedStyle(panel).pointerEvents !== "none";
    }, null, { timeout: 10000 });

    for (let i = 0; i < 20; i++) {
      const box = await mPage.locator(".ps3cp-header").boundingBox();
      assert.ok(box, `Mobile tap ${i + 1}: .ps3cp-header boundingBox missing`);
      await mPage.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      await mPage.waitForFunction(
        () => document.querySelector(".ps3cp-hit")?.getAttribute("data-open") === "1",
        null,
        { timeout: 2000 }
      );
      await mPage.waitForTimeout(300);
      // Close via minimize button
      const minBtn = await mPage.locator('.ps3cp-ibtn[aria-label="Minimize"]').boundingBox();
      assert.ok(minBtn, "Minimize button missing when open");
      await mPage.touchscreen.tap(minBtn.x + minBtn.width / 2, minBtn.y + minBtn.height / 2);
      await mPage.waitForFunction(
        () => document.querySelector(".ps3cp-hit")?.getAttribute("data-open") === "0",
        null,
        { timeout: 2000 }
      );
      await mPage.waitForTimeout(340);
    }
    await mCtx.close();

    // Desktop 1440: 10 open-from-closed clicks
    const dCtx = await browser.newContext(DESKTOP_CONTEXT_OPTIONS);
    const dPage = await dCtx.newPage();
    await dPage.goto(BASE_URL + "/", { waitUntil: "networkidle" });
    await waitForIntro(dPage);
    await dPage.waitForSelector(".ps3cp-header", { timeout: 10000 });
    await dPage.waitForFunction(() => {
      const panel = document.querySelector(".ps3cp");
      return panel && getComputedStyle(panel).pointerEvents !== "none";
    }, null, { timeout: 10000 });

    for (let i = 0; i < 10; i++) {
      const box = await dPage.locator(".ps3cp-header").boundingBox();
      assert.ok(box, `Desktop click ${i + 1}: .ps3cp-header boundingBox missing`);
      await dPage.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await dPage.waitForFunction(
        () => document.querySelector(".ps3cp-hit")?.getAttribute("data-open") === "1",
        null,
        { timeout: 2000 }
      );
      await dPage.waitForTimeout(300);
      await dPage.locator('.ps3cp-ibtn[aria-label="Minimize"]').click();
      await dPage.waitForFunction(
        () => document.querySelector(".ps3cp-hit")?.getAttribute("data-open") === "0",
        null,
        { timeout: 2000 }
      );
      await dPage.waitForTimeout(340);
    }
    await dCtx.close();
  });
});
