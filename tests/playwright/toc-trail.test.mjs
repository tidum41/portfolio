import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import {
  BASE_URL,
  MOBILE_CONTEXT_OPTIONS,
  DESKTOP_CONTEXT_OPTIONS,
  launchBrowser,
} from "./playwright.config.ts";

const CAP_RATIO = 11.8 / 16.5;

async function openCaseStudy(context, path, theme = "light") {
  await context.addInitScript((t) => {
    try {
      localStorage.setItem("theme", t);
    } catch {}
    const apply = () => {
      if (document.documentElement) document.documentElement.setAttribute("data-theme", t);
    };
    apply();
    document.addEventListener("DOMContentLoaded", apply);
  }, theme);

  const page = await context.newPage();
  const errors = [];
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    // Ignore sandboxed /_next/image 400s, local /_vercel/insights 404, and pre-existing Server key warning
    if (
      text.includes("status of 400") ||
      text.includes("status of 404") ||
      text.includes('unique "key" prop')
    ) {
      return;
    }
    errors.push(text);
  });
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("response", (res) => {
    if (res.status() >= 400) {
      const url = res.url();
      if (url.includes("/_next/image") || url.includes("/_vercel/insights")) return;
      errors.push(`HTTP ${res.status()} ${url}`);
    }
  });

  await page.goto(BASE_URL + path, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector(".cs-back", { state: "attached", timeout: 20000 });
  await page.evaluate((t) => {
    document.documentElement.setAttribute("data-theme", t);
    try {
      localStorage.setItem("theme", t);
    } catch {}
  }, theme);
  await page
    .waitForFunction(
      () => (document.documentElement.getAttribute("data-intro") || "done") === "done",
      null,
      { timeout: 20000 }
    )
    .catch(() => {});
  await page.evaluate(async () => {
    await document.fonts.ready;
    document.body && document.body.offsetHeight;
  });
  const isDesktop = (await page.viewportSize())?.width >= 1200;
  if (isDesktop) {
    await page
      .waitForFunction(
        () => {
          const sq = document.querySelector(".cs-toc-square");
          return sq && sq.style.opacity === "1" && sq.style.transform !== "";
        },
        null,
        { timeout: 15000 }
      )
      .catch(() => {});
  }
  await page.waitForTimeout(300);
  return { page, errors };
}

async function getLabelMetrics(page, index) {
  return page.evaluate(
    ({ idx, capRatio }) => {
      const btn = document.querySelectorAll(".cs-toc-label")[idx];
      if (!btn) return null;
      const r = btn.getBoundingClientRect();
      const cs = getComputedStyle(btn);
      const fs = parseFloat(cs.fontSize) || 14;
      const lh = parseFloat(cs.lineHeight) || fs * 1.5;
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const m = ctx.measureText(btn.textContent ?? "H");
      const mh = ctx.measureText("H");
      const ascent = m.fontBoundingBoxAscent || fs * 0.975;
      const descent = m.fontBoundingBoxDescent || fs * 0.217;
      const cap = mh.actualBoundingBoxAscent || fs * capRatio;
      const capTopInLine = (lh + ascent - descent) / 2 - cap;
      const capCenterY = r.top + capTopInLine + cap / 2;
      const inkLeft = r.left - m.actualBoundingBoxLeft;
      return {
        text: btn.textContent,
        rect: r,
        fontWeight: cs.fontWeight,
        color: cs.color,
        fontSize: cs.fontSize,
        lineHeight: cs.lineHeight,
        letterSpacing: cs.letterSpacing,
        capCenterY,
        inkLeft,
      };
    },
    { idx: index, capRatio: CAP_RATIO }
  );
}

async function getSquareRect(page) {
  return page.evaluate(() => {
    const sq = document.querySelector(".cs-toc-square");
    if (!sq) return null;
    const cs = getComputedStyle(sq);
    const r = sq.getBoundingClientRect();
    return {
      rect: r,
      centerY: r.top + r.height / 2,
      opacity: parseFloat(cs.opacity),
      transform: cs.transform,
    };
  });
}

describe("CaseStudyTOC trail, spacing, and Back hover", () => {
  let browser;

  before(async () => {
    browser = await launchBrowser();
  });

  after(async () => {
    await browser?.close();
  });

  it("desktop 1440: active item tracks scroll and square settles to cap centre", async () => {
    const context = await browser.newContext({
      ...DESKTOP_CONTEXT_OPTIONS,
      colorScheme: "light",
    });
    const { page, errors } = await openCaseStudy(context, "/ucla-sublease", "light");

    const sectionIds = [
      "problem",
      "research",
      "process",
      "decision-1",
      "decision-2",
      "decision-3",
      "decision-4",
      "solution",
      "reflection",
    ];

    const sqInit = await getSquareRect(page);
    assert.ok(sqInit && sqInit.opacity > 0, "Expected .cs-toc-square to be mounted and visible");

    for (let i = 0; i < sectionIds.length; i++) {
      const id = sectionIds[i];
      await page.evaluate((sid) => {
        const el = document.getElementById(sid);
        if (!el) return;
        const top = el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.25;
        window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
      }, id);

      const label = await getLabelMetrics(page, i);
      assert.ok(label, `Missing TOC label at index ${i}`);
      await page.waitForFunction(
        ({ idx, targetY }) => {
          const btn = document.querySelectorAll(".cs-toc-label")[idx];
          const sq = document.querySelector(".cs-toc-square");
          if (!btn || !sq) return false;
          const r = sq.getBoundingClientRect();
          const cy = r.top + r.height / 2;
          return getComputedStyle(btn).fontWeight === "500" && Math.abs(cy - targetY) <= 1.0;
        },
        { idx: i, targetY: label.capCenterY },
        { timeout: 3000 }
      );
      const updatedLabel = await getLabelMetrics(page, i);
      const sq = await getSquareRect(page);
      assert.equal(updatedLabel.fontWeight, "500", `Expected active label "${updatedLabel.text}" to have weight 500`);
      assert.equal(updatedLabel.color, "rgb(46, 46, 46)", `Expected active label "${updatedLabel.text}" to have primary color`);
      assert.ok(
        Math.abs(sq.centerY - updatedLabel.capCenterY) <= 1.0,
        `Square centre Y (${sq.centerY.toFixed(2)}) should match "${updatedLabel.text}" cap centre (${updatedLabel.capCenterY.toFixed(2)}) within 1px`
      );
    }

    assert.equal(errors.length, 0, `Unexpected console errors: ${errors.join("; ")}`);
    await context.close();
  });

  it("desktop 1440: hovering TOC item eases square monotonically, spawns trail stamps, and mouse leave returns to active", async () => {
    const context = await browser.newContext({
      ...DESKTOP_CONTEXT_OPTIONS,
      colorScheme: "light",
    });
    const { page } = await openCaseStudy(context, "/ucla-sublease", "light");

    const label0 = await getLabelMetrics(page, 0);
    const label4 = await getLabelMetrics(page, 4); // "Design Decision 2" — far enough to spawn stamps
    assert.ok(label0 && label4);

    const sqBefore = await getSquareRect(page);
    assert.ok(sqBefore, "Missing .cs-toc-square");

    // Sample via rAF inside the page while hovering so IPC polling doesn't throttle animation frames
    const samplerPromise = page.evaluate(() => {
      return new Promise((resolve) => {
        const samples = [];
        let maxTrail = 0;
        const t0 = performance.now();
        const step = () => {
          const sq = document.querySelector(".cs-toc-square");
          const trails = [...document.querySelectorAll(".cs-toc-trail")];
          if (sq) {
            const r = sq.getBoundingClientRect();
            samples.push(r.top + r.height / 2);
          }
          for (const el of trails) {
            maxTrail = Math.max(maxTrail, parseFloat(getComputedStyle(el).opacity) || 0);
          }
          if (performance.now() - t0 < 1700) {
            requestAnimationFrame(step);
          } else {
            resolve({ samples, maxTrail });
          }
        };
        requestAnimationFrame(step);
      });
    });

    await page.mouse.move(
      label4.rect.left + label4.rect.width / 2,
      label4.rect.top + label4.rect.height / 2
    );
    const { samples, maxTrail: maxTrailOpacity } = await samplerPromise;

    assert.ok(samples.length >= 10, "Expected multiple animation samples");
    // Not instant: early sample shouldn't already be at final target
    assert.ok(
      Math.abs(samples[0] - label4.capCenterY) > 5,
      `Square moved instantaneously (${samples[0]} vs target ${label4.capCenterY})`
    );
    // Monotonically approaching downward (with 0.5px subpixel tolerance)
    for (let i = 1; i < samples.length; i++) {
      assert.ok(
        samples[i] >= samples[i - 1] - 0.5,
        `Square Y moved backward at sample ${i}: ${samples[i - 1]} -> ${samples[i]}`
      );
    }
    const finalHoverY = samples[samples.length - 1];
    assert.ok(
      Math.abs(finalHoverY - label4.capCenterY) <= 1.0,
      `Settled hover square Y (${finalHoverY}) should be within 1px of label 4 cap centre (${label4.capCenterY})`
    );
    assert.ok(maxTrailOpacity > 0, `Expected trail stamps to appear (maxTrailOpacity=${maxTrailOpacity})`);
    assert.ok(maxTrailOpacity <= 0.2, `Expected subtle trail opacity <= 0.2 (got ${maxTrailOpacity})`);

    // Mouse leave: square settles back to active row (0)
    await page.mouse.move(700, 100);
    await page.waitForTimeout(1600);
    const sqAfterLeave = await getSquareRect(page);
    assert.ok(
      Math.abs(sqAfterLeave.centerY - label0.capCenterY) <= 1.0,
      `After mouse leave square Y (${sqAfterLeave.centerY}) should return to active row cap centre (${label0.capCenterY})`
    );

    await context.close();
  });

  it("desktop 1440: square-to-ink gap is equal across labels (within 0.5px) and equals 12px (calc(--space-1 + --space-05))", async () => {
    const context = await browser.newContext({
      ...DESKTOP_CONTEXT_OPTIONS,
      colorScheme: "light",
    });
    const { page } = await openCaseStudy(context, "/ucla-sublease", "light");

    const indices = [0, 3, 7, 8]; // Problem (P), Design Decision 1 (D), Solution (S), Reflection (R)
    const gaps = [];
    for (const idx of indices) {
      const m = await getLabelMetrics(page, idx);
      await page.mouse.move(m.rect.left + m.rect.width / 2, m.rect.top + m.rect.height / 2);
      await page.waitForTimeout(1200);
      const sq = await getSquareRect(page);
      assert.ok(sq, "Missing .cs-toc-square");
      const gap = m.inkLeft - sq.rect.right;
      gaps.push({ text: m.text, gap });
      assert.ok(
        Math.abs(gap - 12) <= 0.5,
        `Gap for "${m.text}" (${gap.toFixed(2)}px) should equal 12px (calc(var(--space-1) + var(--space-05))) within 0.5px`
      );
    }

    const minGap = Math.min(...gaps.map((g) => g.gap));
    const maxGap = Math.max(...gaps.map((g) => g.gap));
    assert.ok(
      maxGap - minGap <= 0.5,
      `Gap variance across labels (${(maxGap - minGap).toFixed(2)}px) exceeds 0.5px: ${JSON.stringify(gaps)}`
    );

    await context.close();
  });

  it("desktop 1440: Back matches TOC type, animates chevron -2px on hover without moving box or 44px hit area, and zero layout shift", async () => {
    const context = await browser.newContext({
      ...DESKTOP_CONTEXT_OPTIONS,
      colorScheme: "light",
    });
    const { page } = await openCaseStudy(context, "/ucla-sublease", "light");

    const before = await page.evaluate(() => {
      const back = document.querySelector(".cs-back");
      const icon = document.querySelector(".cs-back-icon");
      const toc0 = document.querySelector(".cs-toc-label");
      const stack = document.querySelector(".cs-toc-stack");
      const labels = [...document.querySelectorAll(".cs-toc-label")];
      const csBack = getComputedStyle(back);
      const csToc = getComputedStyle(toc0);
      const csIcon = getComputedStyle(icon);
      const beforePseudo = getComputedStyle(back, "::before");
      return {
        backRect: back.getBoundingClientRect(),
        iconRect: icon.getBoundingClientRect(),
        stackRect: stack.getBoundingClientRect(),
        labelRects: labels.map((l) => l.getBoundingClientRect()),
        backFontSize: csBack.fontSize,
        backLineHeight: csBack.lineHeight,
        backLetterSpacing: csBack.letterSpacing,
        backColor: csBack.color,
        tocFontSize: csToc.fontSize,
        tocLineHeight: csToc.lineHeight,
        tocLetterSpacing: csToc.letterSpacing,
        iconTransform: csIcon.transform,
        hitWidth: parseFloat(beforePseudo.width),
        hitHeight: parseFloat(beforePseudo.height),
      };
    });

    assert.equal(before.backFontSize, before.tocFontSize, "Back fontSize at >=1200 must match TOC");
    assert.equal(before.backLineHeight, before.tocLineHeight, "Back lineHeight at >=1200 must match TOC");
    assert.equal(before.backLetterSpacing, before.tocLetterSpacing, "Back letterSpacing at >=1200 must match TOC");
    assert.ok(before.hitWidth >= 44 && before.hitHeight >= 44, "Back hit area must be >= 44x44");
    assert.equal(before.backRect.left, 24, "Back left margin should stay at 24px");

    // Hover Back
    await page.mouse.move(
      before.backRect.left + before.backRect.width / 2,
      before.backRect.top + before.backRect.height / 2
    );
    await page.waitForTimeout(350);

    const afterBackHover = await page.evaluate(() => {
      const back = document.querySelector(".cs-back");
      const icon = document.querySelector(".cs-back-icon");
      const beforePseudo = getComputedStyle(back, "::before");
      return {
        backRect: back.getBoundingClientRect(),
        backColor: getComputedStyle(back).color,
        iconTransform: getComputedStyle(icon).transform,
        hitWidth: parseFloat(beforePseudo.width),
        hitHeight: parseFloat(beforePseudo.height),
      };
    });

    assert.equal(afterBackHover.backColor, "rgb(46, 46, 46)", "Hovered Back color must be text-primary");
    assert.match(
      afterBackHover.iconTransform,
      /matrix\(1,\s*0,\s*0,\s*1,\s*-2,\s*0\)/,
      `Expected Back icon transform translateX(-2px), got ${afterBackHover.iconTransform}`
    );
    for (const k of ["left", "top", "width", "height"]) {
      assert.ok(
        Math.abs(afterBackHover.backRect[k] - before.backRect[k]) <= 0.1,
        `Back rect.${k} shifted on hover: ${before.backRect[k]} -> ${afterBackHover.backRect[k]}`
      );
    }
    assert.ok(
      Math.abs(afterBackHover.hitHeight - before.hitHeight) <= 0.1 && afterBackHover.hitHeight >= 44,
      "Back 44px hit height must not change"
    );

    // Hover a TOC label and confirm zero layout shift on stack/labels/Back
    const targetLabel = before.labelRects[4];
    await page.mouse.move(targetLabel.left + targetLabel.width / 2, targetLabel.top + targetLabel.height / 2);
    await page.waitForTimeout(300);

    const duringTocHover = await page.evaluate(() => ({
      stackRect: document.querySelector(".cs-toc-stack").getBoundingClientRect(),
      labelRects: [...document.querySelectorAll(".cs-toc-label")].map((l) => l.getBoundingClientRect()),
    }));

    for (const k of ["left", "top", "width", "height"]) {
      assert.ok(
        Math.abs(duringTocHover.stackRect[k] - before.stackRect[k]) <= 0.1,
        `TOC stack rect.${k} shifted on hover: ${before.stackRect[k]} -> ${duringTocHover.stackRect[k]}`
      );
    }
    duringTocHover.labelRects.forEach((r, i) => {
      for (const k of ["left", "top", "width", "height"]) {
        assert.ok(
          Math.abs(r[k] - before.labelRects[i][k]) <= 0.1,
          `TOC label[${i}] rect.${k} shifted on hover: ${before.labelRects[i][k]} -> ${r[k]}`
        );
      }
    });

    await context.close();
  });

  it("desktop 1440: /sviz and /joola smoke check with zero errors", async () => {
    const context = await browser.newContext({
      ...DESKTOP_CONTEXT_OPTIONS,
      colorScheme: "light",
    });
    const { page, errors } = await openCaseStudy(context, "/sviz", "light");

    const sq0 = await getSquareRect(page);
    assert.ok(sq0 && sq0.opacity > 0, "Expected .cs-toc-square on /sviz");
    const labelCount = await page.locator(".cs-toc-label").count();
    assert.ok(labelCount >= 3, "Expected TOC labels on /sviz");

    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight * 0.6, behavior: "instant" }));
    await page.waitForTimeout(1500);
    const sq1 = await getSquareRect(page);
    assert.ok(sq1.centerY > sq0.centerY + 10, "Expected square to move down on /sviz scroll");
    assert.equal(errors.length, 0, `Unexpected /sviz console errors: ${errors.join("; ")}`);

    // /joola uses ProductCaseStudy (no CaseStudyTOC); verify Back hover & no errors
    await page.goto(BASE_URL + "/joola", { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForSelector(".cs-back", { state: "visible", timeout: 15000 });
    const joolaBack = await page.locator(".cs-back").boundingBox();
    assert.ok(joolaBack, "Expected Back on /joola");
    await page.mouse.move(joolaBack.x + joolaBack.width / 2, joolaBack.y + joolaBack.height / 2);
    await page.waitForTimeout(350);
    const joolaTransform = await page.evaluate(() =>
      getComputedStyle(document.querySelector(".cs-back-icon")).transform
    );
    assert.match(joolaTransform, /matrix\(1,\s*0,\s*0,\s*1,\s*-2,\s*0\)/, "Expected Back chevron nudge on /joola");
    assert.equal(errors.length, 0, `Unexpected /joola console errors: ${errors.join("; ")}`);

    await context.close();
  });

  it("mobile 392 and tablet 768: TOC hidden, no square visible, arrow-only Back at 392, no console errors", async () => {
    for (const width of [392, 768]) {
      const context = await browser.newContext({
        ...MOBILE_CONTEXT_OPTIONS,
        viewport: { width, height: 844 },
        colorScheme: "light",
      });
      const { page, errors } = await openCaseStudy(context, "/ucla-sublease", "light");

      const state = await page.evaluate(() => {
        const aside = document.querySelector(".cs-aside");
        const sq = document.querySelector(".cs-toc-square");
        const backLabel = document.querySelector(".cs-back-label");
        const back = document.querySelector(".cs-back");
        return {
          asideDisplay: aside ? getComputedStyle(aside).display : null,
          sqVisible: sq ? sq.getBoundingClientRect().width > 0 && getComputedStyle(sq).opacity !== "0" : false,
          backLabelDisplay: backLabel ? getComputedStyle(backLabel).display : null,
          backFontSize: back ? getComputedStyle(back).fontSize : null,
        };
      });

      assert.equal(state.asideDisplay, "none", `At ${width}px .cs-aside must be display:none`);
      assert.equal(state.sqVisible, false, `At ${width}px .cs-toc-square must not be visible`);
      if (width === 392) {
        assert.equal(state.backLabelDisplay, "none", "At 392px Back must be arrow-only");
      } else {
        assert.notEqual(state.backLabelDisplay, "none", "At 768px Back label must be visible");
        assert.equal(state.backFontSize, "15px", "At 768px Back must retain 15px chrome font size");
      }
      assert.equal(errors.length, 0, `At ${width}px unexpected console errors: ${errors.join("; ")}`);

      await context.close();
    }
  });

  it("touch / coarse pointer (hover: none): no hover trail runs on desktop width", async () => {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      hasTouch: true,
      isMobile: false,
      colorScheme: "light",
    });
    const { page } = await openCaseStudy(context, "/ucla-sublease", "light");

    const sq0 = await getSquareRect(page);
    assert.ok(sq0, "Expected .cs-toc-square at 1440 even on coarse pointer");
    const label4 = await getLabelMetrics(page, 4);
    await page.mouse.move(label4.rect.left + label4.rect.width / 2, label4.rect.top + label4.rect.height / 2);
    await page.waitForTimeout(400);
    const sqAfter = await getSquareRect(page);
    const maxTrail = await page.evaluate(() =>
      [...document.querySelectorAll(".cs-toc-trail")].reduce(
        (mx, el) => Math.max(mx, parseFloat(getComputedStyle(el).opacity) || 0),
        0
      )
    );
    assert.ok(
      Math.abs(sqAfter.centerY - sq0.centerY) <= 0.5,
      `Coarse pointer should not move square on mouse move (${sq0.centerY} -> ${sqAfter.centerY})`
    );
    assert.equal(maxTrail, 0, "Coarse pointer should not spawn trail stamps");

    await context.close();
  });
});
