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
      const lbl = document.querySelectorAll(".cs-toc-label")[idx];
      const row = document.querySelectorAll(".cs-toc-row")[idx] ?? lbl;
      if (!lbl || !row) return null;
      const r = lbl.getBoundingClientRect();
      const rowRect = row.getBoundingClientRect();
      const cs = getComputedStyle(lbl);
      const fs = parseFloat(cs.fontSize) || 14;
      const lh = parseFloat(cs.lineHeight) || fs * 1.5;
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const m = ctx.measureText(lbl.textContent ?? "H");
      const mh = ctx.measureText("H");
      const ascent = m.fontBoundingBoxAscent || fs * 0.975;
      const descent = m.fontBoundingBoxDescent || fs * 0.217;
      const cap = mh.actualBoundingBoxAscent || fs * capRatio;
      const capTopInLine = (lh + ascent - descent) / 2 - cap;
      const capCenterY = r.top + capTopInLine + cap / 2;
      const inkLeft = r.left - m.actualBoundingBoxLeft;
      return {
        text: lbl.textContent,
        rect: r,
        rowRect,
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
      willChange: sq.style.willChange,
    };
  });
}

describe("CaseStudyTOC square, full-row click, retarget glide, and Back hover", () => {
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
    assert.equal(sqInit.willChange, "", "Square should not hold will-change while idle");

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
          const lbl = document.querySelectorAll(".cs-toc-label")[idx];
          const sq = document.querySelector(".cs-toc-square");
          if (!lbl || !sq) return false;
          const r = sq.getBoundingClientRect();
          const cy = r.top + r.height / 2;
          return (
            getComputedStyle(lbl).fontWeight === "500" &&
            Math.abs(cy - targetY) <= 1.0 &&
            sq.style.willChange === ""
          );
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

  it("desktop 1440: hovering TOC rows changes CSS color only; square stays completely still", async () => {
    const context = await browser.newContext({
      ...DESKTOP_CONTEXT_OPTIONS,
      colorScheme: "light",
    });
    const { page } = await openCaseStudy(context, "/ucla-sublease", "light");

    const label0 = await getLabelMetrics(page, 0);
    const label4 = await getLabelMetrics(page, 4);
    const label8 = await getLabelMetrics(page, 8);
    assert.ok(label0 && label4 && label8);

    const sqBefore = await getSquareRect(page);
    assert.ok(sqBefore, "Missing .cs-toc-square");

    const samplerPromise = page.evaluate(() => {
      return new Promise((resolve) => {
        const ys = [];
        const t0 = performance.now();
        const step = () => {
          const sq = document.querySelector(".cs-toc-square");
          if (sq) {
            const r = sq.getBoundingClientRect();
            ys.push(r.top + r.height / 2);
          }
          if (performance.now() - t0 < 900) requestAnimationFrame(step);
          else resolve(ys);
        };
        requestAnimationFrame(step);
      });
    });

    // Sweep down across labels, gaps, and trailing space
    await page.mouse.move(label4.rowRect.left + 4, label4.rowRect.top + label4.rowRect.height / 2);
    await page.waitForTimeout(280);
    const hoveredColor4 = await page.evaluate(
      () => getComputedStyle(document.querySelectorAll(".cs-toc-label")[4]).color
    );
    assert.equal(hoveredColor4, "rgb(46, 46, 46)", "CSS :hover should color hovered TOC label primary");

    await page.mouse.move(label8.rowRect.right - 8, label8.rowRect.top + label8.rowRect.height / 2);
    await page.waitForTimeout(300);
    await page.mouse.move(700, 100);
    const ys = await samplerPromise;

    for (let i = 0; i < ys.length; i++) {
      assert.ok(
        Math.abs(ys[i] - sqBefore.centerY) <= 0.1,
        `Square moved during hover at sample ${i}: ${sqBefore.centerY} -> ${ys[i]}`
      );
    }
    const trailCount = await page.locator(".cs-toc-trail").count();
    assert.equal(trailCount, 0, "Expected hover trail DOM nodes to be removed");

    await context.close();
  });

  it("desktop 1440: full-row click (far-left square col and far-right trailing space) scrolls and settles square", async () => {
    const context = await browser.newContext({
      ...DESKTOP_CONTEXT_OPTIONS,
      colorScheme: "light",
    });
    const { page, errors } = await openCaseStudy(context, "/ucla-sublease", "light");

    const geom = await page.evaluate(() => {
      const aside = document.querySelector(".cs-aside");
      const content = document.querySelector(".cs-content");
      const back = document.querySelector(".cs-back");
      const rows = [...document.querySelectorAll(".cs-toc-row")];
      const labels = [...document.querySelectorAll(".cs-toc-label")];
      const navRowH =
        parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-row-h")) || 76;
      return {
        asideRect: aside.getBoundingClientRect(),
        contentRect: content.getBoundingClientRect(),
        backRect: back.getBoundingClientRect(),
        rowRects: rows.map((r) => r.getBoundingClientRect()),
        labelRects: labels.map((l) => l.getBoundingClientRect()),
        navRowH,
      };
    });

    // Verify full-width row does not overlap Back or content column, and spans trailing space
    for (let i = 0; i < geom.rowRects.length; i++) {
      const rr = geom.rowRects[i];
      const lr = geom.labelRects[i];
      assert.ok(rr.left <= lr.left - 15, `Row ${i} should include square column & gap on the left`);
      assert.ok(rr.right >= lr.right + 15, `Row ${i} should extend into trailing space on the right`);
      assert.ok(rr.top >= geom.backRect.bottom - 1, `Row ${i} must not overlap Back`);
      assert.ok(rr.right <= geom.contentRect.left - 8, `Row ${i} must not overlap content column`);
    }

    // 1. Click FAR LEFT (inside the 5px square column) on Design Decision 1 (idx 3)
    const r3 = geom.rowRects[3];
    await page.mouse.click(r3.left + 2, r3.top + r3.height / 2);
    await page.waitForFunction(
      () => {
        const sec = document.getElementById("decision-1");
        const sq = document.querySelector(".cs-toc-square");
        const row3 = document.querySelectorAll(".cs-toc-row")[3];
        const lbl3 = document.querySelectorAll(".cs-toc-label")[3];
        if (!sec || !sq || !row3 || !lbl3) return false;
        const marginTop = parseFloat(getComputedStyle(sec).scrollMarginTop) || 120;
        const sqR = sq.getBoundingClientRect();
        const lr = lbl3.getBoundingClientRect();
        const sqCy = sqR.top + sqR.height / 2;
        const approxLblCy = lr.top + lr.height / 2;
        return (
          Math.abs(sec.getBoundingClientRect().top - marginTop) <= 4 &&
          Math.abs(sqCy - approxLblCy) <= 4 &&
          row3.getAttribute("data-active") === "true" &&
          row3.getAttribute("aria-current") === "location" &&
          sq.style.willChange === ""
        );
      },
      null,
      { timeout: 4000 }
    );
    const label3 = await getLabelMetrics(page, 3);
    const sq3 = await getSquareRect(page);
    assert.ok(
      Math.abs(sq3.centerY - label3.capCenterY) <= 1.0,
      `Square Y (${sq3.centerY.toFixed(2)}) should match Design Decision 1 cap centre (${label3.capCenterY.toFixed(2)})`
    );

    // 2. Click FAR RIGHT (trailing space near aside right edge) on Solution (idx 7)
    const r7Now = await page.evaluate(() =>
      document.querySelectorAll(".cs-toc-row")[7].getBoundingClientRect()
    );
    await page.mouse.click(r7Now.right - 4, r7Now.top + r7Now.height / 2);
    await page.waitForFunction(
      () => {
        const sec = document.getElementById("solution");
        const sq = document.querySelector(".cs-toc-square");
        const row7 = document.querySelectorAll(".cs-toc-row")[7];
        const lbl7 = document.querySelectorAll(".cs-toc-label")[7];
        if (!sec || !sq || !row7 || !lbl7) return false;
        const marginTop = parseFloat(getComputedStyle(sec).scrollMarginTop) || 120;
        const sqR = sq.getBoundingClientRect();
        const lr = lbl7.getBoundingClientRect();
        const sqCy = sqR.top + sqR.height / 2;
        const approxLblCy = lr.top + lr.height / 2;
        return (
          Math.abs(sec.getBoundingClientRect().top - marginTop) <= 4 &&
          Math.abs(sqCy - approxLblCy) <= 4 &&
          row7.getAttribute("data-active") === "true" &&
          row7.getAttribute("aria-current") === "location" &&
          sq.style.willChange === ""
        );
      },
      null,
      { timeout: 4000 }
    );
    const label7 = await getLabelMetrics(page, 7);
    const sq7 = await getSquareRect(page);
    assert.ok(
      Math.abs(sq7.centerY - label7.capCenterY) <= 1.0,
      `Square Y (${sq7.centerY.toFixed(2)}) should match Solution cap centre (${label7.capCenterY.toFixed(2)})`
    );

    assert.equal(errors.length, 0, `Unexpected console errors: ${errors.join("; ")}`);
    await context.close();
  });

  it("desktop 1440: mid-flight retargeting glides smoothly without snap/reset or scroll-spy flicker", async () => {
    const context = await browser.newContext({
      ...DESKTOP_CONTEXT_OPTIONS,
      colorScheme: "light",
    });
    const { page, errors } = await openCaseStudy(context, "/ucla-sublease", "light");

    const m0 = await getLabelMetrics(page, 0);
    const m4 = await getLabelMetrics(page, 4); // Design Decision 2
    const m8 = await getLabelMetrics(page, 8); // Reflection
    assert.ok(m0 && m4 && m8);

    // Attach MutationObserver + rAF sampler synchronously BEFORE clicking so both 8 and 4 are captured
    await page.evaluate(() => {
      const samples = [];
      const activeHistory = [];
      let sawWillChange = false;
      const rows = [...document.querySelectorAll(".cs-toc-row")];
      const mo = new MutationObserver(() => {
        const activeIdx = rows.findIndex((r) => r.getAttribute("data-active") === "true");
        activeHistory.push(activeIdx);
      });
      rows.forEach((r) => mo.observe(r, { attributes: true, attributeFilter: ["data-active"] }));

      const t0 = performance.now();
      let running = true;
      const step = () => {
        if (!running) return;
        const sq = document.querySelector(".cs-toc-square");
        if (sq) {
          const r = sq.getBoundingClientRect();
          if (sq.style.willChange === "transform") sawWillChange = true;
          samples.push({ t: performance.now() - t0, y: r.top + r.height / 2 });
        }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      window.__finishRetargetSample = () => {
        running = false;
        mo.disconnect();
        return { samples, activeHistory, sawWillChange };
      };
    });

    // Click Reflection (idx 8), then 150ms later retarget to Design Decision 2 (idx 4)
    // Query row 4's live rect at 150ms because .cs-aside sticks upward as scroll begins.
    await page.mouse.click(m8.rowRect.left + 40, m8.rowRect.top + m8.rowRect.height / 2);
    await page.waitForTimeout(150);
    const r4Live = await page.evaluate(() =>
      document.querySelectorAll(".cs-toc-row")[4].getBoundingClientRect()
    );
    await page.mouse.click(r4Live.left + 40, r4Live.top + r4Live.height / 2);
    await page.waitForTimeout(1100);

    const { samples, activeHistory, sawWillChange } = await page.evaluate(() =>
      window.__finishRetargetSample()
    );
    assert.ok(samples.length >= 20, "Expected rAF frame samples across retarget glide");
    assert.equal(sawWillChange, true, "Expected will-change: transform while loop runs");

    // Re-read m4 & m8 in sticky coordinates after scroll settled
    const m4Sticky = await getLabelMetrics(page, 4);
    const m8Sticky = await getLabelMetrics(page, 8);

    // Around 150ms, square should clearly be mid-flight (moved well past row 0, not teleported to row 8)
    const mid = samples.find((s) => s.t >= 135) || samples[Math.floor(samples.length / 4)];
    assert.ok(
      mid.y > m0.capCenterY + 25 && mid.y < m8Sticky.capCenterY - 15,
      `Expected square mid-flight at ~150ms (y=${mid.y.toFixed(1)}, row0=${m0.capCenterY.toFixed(1)}, row8=${m8Sticky.capCenterY.toFixed(1)})`
    );

    // Check continuity across every frame (no instant snap/reset)
    let maxStep = 0;
    for (let i = 1; i < samples.length; i++) {
      maxStep = Math.max(maxStep, Math.abs(samples[i].y - samples[i - 1].y));
    }
    assert.ok(maxStep <= 45, `Expected continuous motion without snap, got max frame step ${maxStep.toFixed(2)}px`);

    const finalY = samples[samples.length - 1].y;
    assert.ok(
      Math.abs(finalY - m4Sticky.capCenterY) <= 1.0,
      `Expected square to settle on Design Decision 2 (${m4Sticky.capCenterY.toFixed(2)}), got ${finalY.toFixed(2)}`
    );

    // No intermediate scroll-spy flicker: activeHistory should only contain 8 and 4
    const uniqueActives = [...new Set(activeHistory)];
    assert.deepEqual(
      uniqueActives,
      [8, 4],
      `Expected no intermediate scroll-spy flicker during click scroll, got active sequence ${JSON.stringify(activeHistory)}`
    );

    const sqIdle = await getSquareRect(page);
    assert.equal(sqIdle.willChange, "", "will-change should clear once settled");
    assert.equal(errors.length, 0, `Unexpected console errors: ${errors.join("; ")}`);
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
      const preM = await getLabelMetrics(page, idx);
      await page.mouse.click(preM.rowRect.left + preM.rowRect.width / 2, preM.rowRect.top + preM.rowRect.height / 2);
      await page.waitForTimeout(800);
      await page.waitForFunction(
        ({ rowIdx }) => {
          const sq = document.querySelector(".cs-toc-square");
          const row = document.querySelectorAll(".cs-toc-row")[rowIdx];
          const lbl = document.querySelectorAll(".cs-toc-label")[rowIdx];
          if (!sq || !row || !lbl) return false;
          const r = sq.getBoundingClientRect();
          const lr = lbl.getBoundingClientRect();
          return (
            row.getAttribute("data-active") === "true" &&
            Math.abs(r.top + r.height / 2 - (lr.top + lr.height / 2)) <= 3 &&
            sq.style.willChange === ""
          );
        },
        { rowIdx: idx },
        { timeout: 3500 }
      );
      const m = await getLabelMetrics(page, idx);
      const sq = await getSquareRect(page);
      assert.ok(sq, "Missing .cs-toc-square");
      assert.ok(
        Math.abs(sq.centerY - m.capCenterY) <= 1.0,
        `Square Y (${sq.centerY.toFixed(2)}) should align with "${m.text}" cap centre (${m.capCenterY.toFixed(2)})`
      );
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
    await page.waitForTimeout(800);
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

  it("touch / coarse pointer (hover: none): square stays still on pointer move and reduced motion jumps instantly", async () => {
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
    await page.waitForTimeout(300);
    const sqAfter = await getSquareRect(page);
    assert.ok(
      Math.abs(sqAfter.centerY - sq0.centerY) <= 0.5,
      `Coarse pointer should not move square on mouse move (${sq0.centerY} -> ${sqAfter.centerY})`
    );
    assert.equal(await page.locator(".cs-toc-trail").count(), 0, "Expected no trail nodes");
    await context.close();

    // Reduced motion check: instant jump without rAF
    const rmCtx = await browser.newContext({
      ...DESKTOP_CONTEXT_OPTIONS,
      colorScheme: "light",
      reducedMotion: "reduce",
    });
    const { page: rmPage } = await openCaseStudy(rmCtx, "/ucla-sublease", "light");
    const m8Pre = await getLabelMetrics(rmPage, 8);
    await rmPage.mouse.click(m8Pre.rowRect.left + 40, m8Pre.rowRect.top + m8Pre.rowRect.height / 2);
    await rmPage.waitForTimeout(50);
    const m8 = await getLabelMetrics(rmPage, 8);
    const sqRm = await getSquareRect(rmPage);
    assert.ok(
      Math.abs(sqRm.centerY - m8.capCenterY) <= 1.0,
      `Reduced motion should jump immediately to target (${sqRm.centerY} vs ${m8.capCenterY})`
    );
    assert.equal(sqRm.willChange, "", "Reduced motion should never set will-change");
    await rmCtx.close();
  });
});
