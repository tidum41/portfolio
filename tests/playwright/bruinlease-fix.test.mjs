import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import https from "node:https";
import path from "node:path";
import { fileURLToPath } from "node:url";

process.env.PLAYWRIGHT_BROWSERS_PATH ??= "/home/box/.cache/ms-playwright";
const { BASE_URL, launchBrowser } = await import("./playwright.config.ts");

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, "../..");
const GLOBALS_CSS_PATH = path.join(REPO_ROOT, "app/globals.css");

const VIEWPORTS = [
  { name: "1440", width: 1440, height: 900, isMobile: false, hasTouch: false },
  { name: "768", width: 768, height: 1024, isMobile: false, hasTouch: false },
  { name: "392", width: 392, height: 844, isMobile: true, hasTouch: true },
];

const THEMES = ["light", "dark"];

const EXPECTED_HASHES = {
  research: "eed2ad3cde07aaea06cc35261d8b70580ead324992e8f2dcdb9060594effd22d",
  "decision-1": "95ea5d6fbc3e72feb4bea50a80c69bf2c8c8769ed1416b733fe0b661e61ba984",
  "decision-2": "4d47a2dab33470bcc517fd1aa6390f71bc1e9c153a64bf7add142ba0bc233fa7",
  "decision-3": "dad01098e2df630429e13460c28c4bd78c15558a4758df579d8caaefcc465703",
  "decision-4": "dbce3e2b2aa9c36e8f7ddc03b2224e3463b43f702c7501d46ee6625848521eb1",
  solution: "635789f34e5293505d4b956e9272a44546be5a954bc2a95daceb40c468b553c6",
  reflection: "f0333825df6f352eb131bf417b9985700033b2d37a3eb7983fb993d2ee63671b",
  problemText: "5d0559e9150996654959b3fa6704e688a4d27d8ef689fa357069e49716e5efb7",
  processCopy: "e7a72b4e5a3ec7fa65fdcd492b848bcf6f5929365a6fa61d68d3bc3b312605ad",
};

const REQUIRED_FLOW_STRINGS = [
  "Before",
  "Scattered across apps",
  "After",
  "In BruinLease",
  "Facebook groups",
  "Reddit threads",
  "Instagram stories",
  "Word of mouth",
  "Compare listings in different formats",
  "Check if each listing is real",
  "Ask the lister for missing details",
  "Hunt for reviews elsewhere",
  "Message across separate apps",
  "Sign up with a UCLA email",
  "Everyone is a verified student",
  "Browse listings in structured format",
  "Filter by quarter",
  "Read community reviews",
  "Message lister in app",
  "Agree on the sublease",
];

const imageCache = new Map();

function fetchIpv4Buffer(urlStr) {
  if (imageCache.has(urlStr)) return Promise.resolve(imageCache.get(urlStr));
  return new Promise((resolve, reject) => {
    const req = https.get(urlStr, { family: 4, timeout: 15000 }, (res) => {
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        fetchIpv4Buffer(res.headers.location).then(resolve, reject);
        res.resume();
        return;
      }
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        const result = {
          status: res.statusCode || 200,
          contentType: res.headers["content-type"] || "application/octet-stream",
          body: Buffer.concat(chunks),
        };
        if (result.status === 200) imageCache.set(urlStr, result);
        resolve(result);
      });
    });
    req.on("error", reject);
    req.on("timeout", () => req.destroy(new Error("timeout")));
  });
}

async function openCaseStudyPage(browser, route, vp, theme) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    hasTouch: vp.hasTouch,
    isMobile: vp.isMobile,
    colorScheme: theme,
    deviceScaleFactor: 2,
  });

  await context.addInitScript((t) => {
    try {
      localStorage.setItem("theme", t);
    } catch {}
    const apply = () => document.documentElement?.setAttribute("data-theme", t);
    apply();
    document.addEventListener("DOMContentLoaded", apply);
  }, theme);

  const page = await context.newPage();

  // In this sandbox, Sanity CDN resolves to 198.18.0.1 which Next's /_next/image
  // SSRF guard blocks locally. Fetch cdn.sanity.io directly over IPv4 (cached)
  // while leaving local static /_next/image assets untouched.
  await page.route("**/_next/image*", async (routeHandler) => {
    const reqUrl = routeHandler.request().url();
    const parsed = new URL(reqUrl);
    const upstream = parsed.searchParams.get("url");
    if (upstream && upstream.startsWith("https://cdn.sanity.io/")) {
      try {
        const fetched = await fetchIpv4Buffer(upstream);
        await routeHandler.fulfill({
          status: fetched.status,
          contentType: fetched.contentType,
          body: fetched.body,
        });
        return;
      } catch {}
    }
    await routeHandler.continue();
  });

  const consoleErrors = [];
  const pageErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => pageErrors.push(err.message));

  await page.goto(BASE_URL + route, { waitUntil: "domcontentloaded", timeout: 90000 });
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
      { timeout: 15000 }
    )
    .catch(() => {});
  await page.evaluate(async () => {
    await document.fonts.ready;
    document.body && document.body.offsetHeight;
  });
  await page.waitForTimeout(400);

  return { context, page, consoleErrors, pageErrors };
}

describe("BruinLease Problem figure outline and Process flow fix", () => {
  let browser;

  before(async () => {
    browser = await launchBrowser();
  });

  after(async () => {
    await browser?.close();
  });

  it("removes undefined --color-bg-secondary from app/globals.css and keeps /sviz and /joola frame styles identical", async () => {
    const cssText = fs.readFileSync(GLOBALS_CSS_PATH, "utf8");
    assert.equal(
      cssText.includes("--color-bg-secondary"),
      false,
      "Expected app/globals.css to contain zero references to --color-bg-secondary"
    );

    for (const theme of THEMES) {
      for (const route of ["/sviz", "/joola"]) {
        const { context, page } = await openCaseStudyPage(
          browser,
          route,
          VIEWPORTS[0],
          theme
        );
        const styles = await page.evaluate(() => {
          const els = Array.from(
            document.querySelectorAll(".cs-hero-media-frame, .cs-figure-media, .cs-request-card")
          );
          return els.map((el) => {
            const s = getComputedStyle(el);
            return {
              cls: el.className,
              bg: s.backgroundColor,
              radius: s.borderRadius,
              shadow: s.boxShadow,
              borderTopWidth: s.borderTopWidth,
            };
          });
        });
        assert.ok(styles.length > 0, `Expected framed media/request cards on ${route}`);
        for (const item of styles) {
          assert.equal(
            item.bg,
            "rgba(0, 0, 0, 0)",
            `Expected transparent background on ${route} (${theme}) ${item.cls}, got ${item.bg}`
          );
          assert.equal(
            item.radius,
            "8px",
            `Expected 8px radius on ${route} (${theme}) ${item.cls}, got ${item.radius}`
          );
        }
        await context.close();
      }
    }
  });

  for (const vp of VIEWPORTS) {
    for (const theme of THEMES) {
      it(`${vp.name} ${theme}: Problem figure hugs image, Process flow renders >=14px without overflow/clipping, other copy unchanged`, async () => {
        const { context, page, consoleErrors, pageErrors } = await openCaseStudyPage(
          browser,
          "/ucla-sublease",
          vp,
          theme
        );

        // (a) Problem figure media frame hugs the image's displayed rect within 1px
        const probImgLocator = page.locator("#problem .cs-figure-media img");
        await probImgLocator.waitFor({ state: "attached", timeout: 60000 });
        await probImgLocator.scrollIntoViewIfNeeded({ timeout: 60000 });
        await page.waitForFunction(
          () => {
            const img = document.querySelector("#problem .cs-figure-media img");
            return Boolean(img && img.complete && img.naturalWidth > 0);
          },
          null,
          { timeout: 20000 }
        );

        const probMeasure = await page.evaluate(() => {
          const frame = document.querySelector("#problem .cs-figure-media");
          const img = frame?.querySelector("img");
          if (!frame || !img) return null;
          const fr = frame.getBoundingClientRect();
          const ir = img.getBoundingClientRect();
          const objectFit = getComputedStyle(img).objectFit;
          const natRatio = img.naturalWidth / img.naturalHeight;
          const boxRatio = ir.width / ir.height;

          let dispLeft = ir.left;
          let dispRight = ir.right;
          let dispTop = ir.top;
          let dispBottom = ir.bottom;

          if (objectFit === "contain") {
            if (natRatio < boxRatio) {
              const dispW = ir.height * natRatio;
              const gutter = (ir.width - dispW) / 2;
              dispLeft = ir.left + gutter;
              dispRight = ir.right - gutter;
            } else if (natRatio > boxRatio) {
              const dispH = ir.width / natRatio;
              const gutter = (ir.height - dispH) / 2;
              dispTop = ir.top + gutter;
              dispBottom = ir.bottom - gutter;
            }
          }

          return {
            frame: { left: fr.left, right: fr.right, top: fr.top, bottom: fr.bottom, width: fr.width, height: fr.height },
            displayed: { left: dispLeft, right: dispRight, top: dispTop, bottom: dispBottom, width: dispRight - dispLeft, height: dispBottom - dispTop },
            naturalWidth: img.naturalWidth,
            naturalHeight: img.naturalHeight,
            objectFit,
          };
        });

        assert.ok(probMeasure, "Missing Problem figure or img");
        assert.ok(
          Math.abs(probMeasure.frame.left - probMeasure.displayed.left) <= 1 &&
            Math.abs(probMeasure.frame.right - probMeasure.displayed.right) <= 1 &&
            Math.abs(probMeasure.frame.top - probMeasure.displayed.top) <= 1 &&
            Math.abs(probMeasure.frame.bottom - probMeasure.displayed.bottom) <= 1,
          `Problem frame gutter detected at ${vp.name} ${theme}: frame=${JSON.stringify(probMeasure.frame)} displayed=${JSON.stringify(probMeasure.displayed)}`
        );

        // (c) Process section: live flow diagram present, no old Figma wireframe, no overflow, >=14px text, no clipping/mid-word breaks
        await page.locator("#process").scrollIntoViewIfNeeded();
        await page.waitForTimeout(300);

        const procData = await page.evaluate((requiredStrings) => {
          const proc = document.getElementById("process");
          const flow = proc?.querySelector("[data-process-flow]");
          const oldFigmaImg = proc?.querySelector('img[alt*="Figma"]');
          const flowText = flow ? flow.innerText.replace(/\s+/g, " ").trim() : "";

          const missingStrings = requiredStrings.filter((s) => !flowText.includes(s));

          const textEls = flow
            ? Array.from(flow.querySelectorAll("p, span, div")).filter((el) => {
                const directText = Array.from(el.childNodes).some(
                  (n) => n.nodeType === 3 && n.textContent && n.textContent.trim().length > 0
                );
                return directText;
              })
            : [];

          const caption = proc?.querySelector(".cs-figcaption");
          if (caption) textEls.push(caption);

          const tinyEls = [];
          const clippedEls = [];
          const midWordWrapped = [];

          for (const el of textEls) {
            const style = getComputedStyle(el);
            const fs = parseFloat(style.fontSize);
            if (fs < 14) {
              tinyEls.push({ text: el.textContent?.trim(), fontSize: fs });
            }
            if (el.scrollWidth > el.clientWidth + 1) {
              clippedEls.push({ text: el.textContent?.trim(), scrollW: el.scrollWidth, clientW: el.clientWidth });
            }
            // Check each word stays on a single visual line (no mid-word wrap like "communit y")
            for (const node of el.childNodes) {
              if (node.nodeType !== 3 || !node.textContent?.trim()) continue;
              const txt = node.textContent;
              const wordRe = /\S+/g;
              let m;
              while ((m = wordRe.exec(txt)) !== null) {
                const r = document.createRange();
                r.setStart(node, m.index);
                r.setEnd(node, m.index + m[0].length);
                const rects = Array.from(r.getClientRects()).filter((rc) => rc.width > 0 && rc.height > 0);
                if (rects.length > 1) {
                  // Allow distinct line boxes only if tops differ > 2px -> indicates mid-word wrap
                  const distinctTops = new Set(rects.map((rc) => Math.round(rc.top)));
                  if (distinctTops.size > 1) {
                    midWordWrapped.push({ word: m[0], tops: Array.from(distinctTops) });
                  }
                }
              }
            }
          }

          return {
            hasFlow: Boolean(flow),
            hasOldFigma: Boolean(oldFigmaImg),
            missingStrings,
            tinyEls,
            clippedEls,
            midWordWrapped,
            docOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
            docScrollW: document.documentElement.scrollWidth,
            docClientW: document.documentElement.clientWidth,
            procOverflow: proc ? proc.scrollWidth > proc.clientWidth + 1 : true,
          };
        }, REQUIRED_FLOW_STRINGS);

        assert.equal(procData.hasFlow, true, `Expected [data-process-flow] inside #process (${vp.name} ${theme})`);
        assert.equal(procData.hasOldFigma, false, `Expected old Figma wireframe image removed (${vp.name} ${theme})`);
        assert.deepEqual(procData.missingStrings, [], `Missing approved flow strings (${vp.name} ${theme})`);
        assert.deepEqual(procData.tinyEls, [], `Found <14px text inside Process flow/caption (${vp.name} ${theme})`);
        assert.deepEqual(procData.clippedEls, [], `Found horizontally clipped text in Process (${vp.name} ${theme})`);
        assert.deepEqual(procData.midWordWrapped, [], `Found mid-word wrapped text in Process (${vp.name} ${theme})`);
        assert.equal(
          procData.docOverflow,
          false,
          `Document horizontal overflow at ${vp.name} ${theme}: ${procData.docScrollW} > ${procData.docClientW}`
        );
        assert.equal(procData.procOverflow, false, `Process section horizontal overflow at ${vp.name} ${theme}`);

        // TOC tracking check on 1440 desktop
        if (vp.width === 1440) {
          const tocState = await page.evaluate(() => {
            const buttons = Array.from(document.querySelectorAll(".cs-toc-label"));
            const procBtn = buttons.find((b) => b.textContent?.trim() === "Process");
            if (!procBtn) return { hasProcess: false };
            const procEl = document.getElementById("process");
            if (procEl) {
              const rect = procEl.getBoundingClientRect();
              window.scrollTo({ top: window.scrollY + rect.top - 120, behavior: "instant" });
            }
            return { hasProcess: true, labels: buttons.map((b) => b.textContent?.trim()) };
          });
          assert.equal(tocState.hasProcess, true, "Expected TOC to contain Process");
          await page.waitForTimeout(200);
          const activeLabel = await page.evaluate(() => {
            const buttons = Array.from(document.querySelectorAll(".cs-toc-label"));
            const active = buttons.find((b) => getComputedStyle(b).fontWeight === "500");
            return active?.textContent?.trim() ?? null;
          });
          assert.equal(activeLabel, "Process", `Expected active TOC item to switch to Process, got ${activeLabel}`);
        }

        // (d) Other sections' DOM text hashes identical
        const hashes = await page.evaluate(async () => {
          async function sha(txt) {
            const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(txt));
            return Array.from(new Uint8Array(buf))
              .map((b) => b.toString(16).padStart(2, "0"))
              .join("");
          }
          const ids = ["research", "decision-1", "decision-2", "decision-3", "decision-4", "solution", "reflection"];
          const out = {};
          for (const id of ids) {
            const el = document.getElementById(id);
            out[id] = el ? await sha(el.innerText.replace(/\s+/g, " ").trim()) : null;
          }
          const prob = document.getElementById("problem");
          const probText = prob
            ? Array.from(prob.querySelectorAll("p:not(.cs-figcaption)"))
                .map((p) => p.innerText.trim())
                .join("\n")
            : "";
          out.problemText = await sha(probText);
          const proc = document.getElementById("process");
          const procHeading = proc?.querySelector("h2")?.innerText.trim() ?? "";
          const procBody = proc?.querySelector(".cs-prose")?.innerText.trim() ?? "";
          const procTools = proc?.querySelector(".cs-process-tools")?.innerText.replace(/\s+/g, " ").trim() ?? "";
          out.processCopy = await sha([procHeading, procBody, procTools].join("\n"));
          return out;
        });

        for (const [k, expected] of Object.entries(EXPECTED_HASHES)) {
          assert.equal(hashes[k], expected, `Unexpected DOM text change in ${k} (${vp.name} ${theme})`);
        }

        assert.deepEqual(pageErrors, [], `Page errors at ${vp.name} ${theme}: ${pageErrors.join("; ")}`);
        assert.deepEqual(
          consoleErrors.filter(
            (e) =>
              !e.includes("Failed to load resource") &&
              !e.includes("Mux") &&
              !e.includes('unique "key" prop')
          ),
          [],
          `Console errors at ${vp.name} ${theme}: ${consoleErrors.join("; ")}`
        );

        await context.close();
      });
    }
  }
});
