#!/usr/bin/env node
/**
 * Dialogue home card gate.
 *   npm run check:dialogue-card -- [base-url]     (default http://localhost:3311)
 * Home page checks run against `next dev` or `next start`. The frame-by-frame
 * checks scrub /dev/dialogue-card, which exists only on `next dev`; against a
 * production server they print SKIP.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, webkit } from "playwright";

const base = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "http://localhost:3311";
const root = fileURLToPath(new URL("..", import.meta.url));
const url = (path) => new URL(path, base).toString();
const read = (path) => readFileSync(join(root, path), "utf8");

const failures = [];
const skips = [];
const check = (ok, msg, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${msg}${!ok && detail ? ` :: ${detail}` : ""}`);
  if (!ok) failures.push(msg);
};
const skip = (msg) => {
  console.log(`SKIP ${msg}`);
  skips.push(msg);
};
async function section(name, fn) {
  try {
    await fn();
  } catch (e) {
    check(false, `${name} did not complete`, e.message.split("\n")[0]);
  }
}

const ORDER = ["project-joola-b2b", "project-bruinlease", "project-dialogue", "project-todolist", "project-sviz", "habit"];
const CARD = '[data-grid-card="project-dialogue"]';
const JOOLA = '[data-grid-card="project-joola-b2b"]';
const DEMO = `${CARD} .dlg-card`;
const TRIGGER = `${CARD} .dlg-lock__trigger`;
const PANEL = `${CARD} .dlg-lock__panel`;
const COPY = `${PANEL} .cs-request-action`;
const CLOSE = `${PANEL} .dlg-lock__close`;
const EMAIL = read("lib/site.ts").match(/CONTACT_EMAIL = "([^"]+)"/)[1];

/* ── Static gates ─────────────────────────────────────────────────── */
await section("static gates", async () => {
  const dir = (d) => readdirSync(join(root, d)).map((f) => `${d}/${f}`);
  const card = dir("components/dialogue-card");
  const files = [...card, "components/DialogueLockedCard.tsx", ...dir("app/dev/dialogue-card")];
  const hits = (list, re) => list.filter((f) => re.test(read(f)));
  const none = (list, re, msg) => check(hits(list, re).length === 0, msg, hits(list, re).join(", "));

  none(files, /(from\s+|import\s*\(\s*|require\(\s*)["'](gsap|framer-motion|motion|lucide[\w-]*)(\/[^"']*)?["']/, "no gsap, framer-motion, motion or lucide import");
  none(files, /teal|#005d5d|#9ef0f0|--dp-chart-secondary/i, "no teal");
  none([...card, "components/DialogueLockedCard.tsx"], /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i, "no raw colour literal in the card or the locked panel");
  none(files, /\u2014/, "no em dash in new files");
  const data = read("components/dialogue-card/data.ts").replace(/\d\d:\d\d/g, "");
  check(!/\b15\b/.test(data), "no 15 in data.ts (clip timestamps aside)");

  const walk = (d) =>
    readdirSync(join(root, d), { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? walk(`${d}/${e.name}`) : /\.(tsx?|css|mjs)$/.test(e.name) ? [`${d}/${e.name}`] : [],
    );
  const outside = ["app", "components", "lib"]
    .flatMap(walk)
    .filter((f) => !f.startsWith("components/dialogue-card/") && f !== "app/globals.css")
    .filter((f) => /--color-dialogue-chart-focal|--dp-chart-focal/.test(read(f)));
  const uses = read("app/globals.css").split("\n").filter((l) => /var\(--(color-dialogue-chart-focal|dp-chart-focal)\)/.test(l));
  check(outside.length === 0 && uses.length === 0, "cherry token is used only by the card's chart rules", [...outside, ...uses].join(", "));
});

const browser = await chromium.launch();

/** Counts animation frames the card requests, and layout shifts inside it. */
function instrument() {
  window.__cardFrames = 0;
  /* An accessor, so dev tools that patch requestAnimationFrame cannot drop the
     counter. Each read binds the implementation current at that moment, which
     keeps a patcher's saved "original" from looping back into itself. */
  let current = window.requestAnimationFrame;
  Object.defineProperty(window, "requestAnimationFrame", {
    configurable: true,
    get() {
      const target = current;
      return (cb) => {
        if (cb.dlgCard) window.__cardFrames++;
        return target.call(window, cb);
      };
    },
    set(next) {
      current = next;
    },
  });
  window.__cardShifts = [];
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        for (const s of entry.sources ?? []) {
          const el = s.node instanceof Element ? s.node : s.node?.parentElement;
          if (el?.closest('[data-grid-card="project-dialogue"]')) window.__cardShifts.push(entry.value);
        }
      }
    }).observe({ type: "layout-shift", buffered: true });
  } catch {}
}

async function openHome(options = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  await ctx.addInitScript(instrument);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(url("/"), { waitUntil: "load", timeout: 120000 });
  await page.waitForSelector(DEMO, { state: "attached", timeout: 60000 });
  await page.waitForFunction(() => document.documentElement.getAttribute("data-intro") !== "playing", null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  return { ctx, page, errors };
}

const centre = (page) =>
  page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: "center", behavior: "instant" }), CARD);
const demo = (page) => page.$eval(DEMO, (el) => ({ playing: el.dataset.playing, t: Number(el.dataset.t) }));
const waitPlaying = (page, value, timeout = 15000) =>
  page.waitForFunction(([s, v]) => document.querySelector(s)?.dataset.playing === v, [DEMO, value], { timeout, polling: 20 });

/* ── Grid order ───────────────────────────────────────────────────── */
for (const width of [1440, 1024, 768, 390, 360]) {
  await section(`grid order @${width}`, async () => {
    const touch = width < 500;
    const { ctx, page } = await openHome({ viewport: { width, height: 900 }, hasTouch: touch, isMobile: touch });
    const cards = await page.$$eval("[data-grid-card]", (els) =>
      els.map((e) => {
        const r = e.getBoundingClientRect();
        return { id: e.dataset.gridCard, x: Math.round(r.x), y: r.y + window.scrollY };
      }),
    );
    const xs = [...new Set(cards.map((c) => c.x))].sort((a, b) => a - b);
    const columns = xs.map((x) => cards.filter((c) => c.x === x).sort((a, b) => a.y - b.y).map((c) => c.id));
    const expected = xs.length === 1 ? [ORDER] : [ORDER.filter((_, i) => i % 2 === 0), ORDER.filter((_, i) => i % 2 === 1)];
    check(JSON.stringify(columns) === JSON.stringify(expected), `visual order @${width} (${xs.length} col)`, JSON.stringify(columns));
    /* DOM order is column by column, as on main; CSS order restores reading order on one column. */
    const dom = cards.map((c) => c.id);
    const domExpected = [...ORDER.filter((_, i) => i % 2 === 0), ...ORDER.filter((_, i) => i % 2 === 1)];
    check(JSON.stringify(dom) === JSON.stringify(domExpected), `DOM order unchanged @${width}`, dom.join(" "));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check(overflow <= 0, `no horizontal overflow @${width}`, `${overflow}px`);
    await ctx.close();
  });
}

/* ── Label, media box, hover ──────────────────────────────────────── */
await section("label and card chrome", async () => {
  const { ctx, page, errors } = await openHome();
  const text = await page.$eval(CARD, (el) => ({
    label: el.querySelector(".card-label-tag").textContent,
    status: el.querySelector(".card-label-tag").dataset.copyStatus,
    title: el.querySelector(".card-title").textContent,
  }));
  check(text.label === "Dialogue AI, Case study", "label reads Dialogue AI, Case study", text.label);
  check(text.status === "proposal", "label is marked as a copy proposal");
  check(text.title === "Generative answers for UX research", "title unchanged", text.title);

  const type = (sel) =>
    page.$eval(sel, (el) => {
      const cs = getComputedStyle(el);
      return ["fontFamily", "fontWeight", "fontSize", "lineHeight", "color", "margin", "letterSpacing"].map((k) => `${k}:${cs[k]}`).join(";");
    });
  for (const part of [".card-label-tag", ".card-title"]) {
    const [a, b] = [await type(`${CARD} ${part}`), await type(`${JOOLA} ${part}`)];
    check(a === b, `${part} type matches JOOLA`, `${a} vs ${b}`);
  }

  const box = (sel) =>
    page.$eval(sel, (card) => {
      const media = card.querySelector(".project-img-wrap");
      const r = media.getBoundingClientRect();
      const label = card.querySelector(".card-text").getBoundingClientRect();
      return {
        radius: getComputedStyle(media).borderRadius,
        ratio: (r.width / r.height).toFixed(2),
        width: Math.round(r.width),
        gap: Math.round(label.top - r.bottom),
      };
    });
  const [d, j] = [await box(CARD), await box(JOOLA)];
  check(JSON.stringify(d) === JSON.stringify(j) && d.ratio === "1.33", "media radius, 4/3 box, width and label gap match JOOLA", `${JSON.stringify(d)} vs ${JSON.stringify(j)}`);

  const hover = async (sel) => {
    await page.$eval(sel, (el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await page.locator(`${sel} .project-img-wrap`).hover();
    await page.waitForTimeout(500);
    return page.$eval(sel, (card) => {
      /* Video cards carry .project-card one level in. */
      const host = card.matches(".project-card") ? card : card.querySelector(".project-card");
      const plate = getComputedStyle(host, "::before");
      const lift = getComputedStyle(card.querySelector(".project-card-lift"));
      return [plate.opacity, plate.top, plate.left, plate.borderRadius, plate.backgroundColor, lift.transform].join("|");
    });
  };
  const [hd, hj] = [await hover(CARD), await hover(JOOLA)];
  check(hd === hj && hd.startsWith("1|"), "hover plate and lift match JOOLA", `${hd} vs ${hj}`);

  await centre(page);
  await page.locator(`${CARD} .project-img-wrap`).hover();
  await page.waitForTimeout(100);
  const pill = await page.$eval(".grid-hover-pill", (el) => (el.hidden ? "" : el.textContent));
  check(pill === "Locked", 'hover pill reads "Locked"', pill);

  const shifts = await page.evaluate(() => window.__cardShifts);
  check(shifts.reduce((a, b) => a + b, 0) === 0, "no layout shift attributed to the card on load", JSON.stringify(shifts));
  check(errors.length === 0, "no page errors on /", errors.join(" | "));
  await ctx.close();
});

/* ── Playback gating ──────────────────────────────────────────────── */
await section("playback gating", async () => {
  const { ctx, page } = await openHome({ viewport: { width: 390, height: 700 } });
  await centre(page);
  await waitPlaying(page, "true");
  await page.waitForTimeout(1200);
  const running = await demo(page);
  check(running.t > 800, "demo plays in view", JSON.stringify(running));
  check((await page.evaluate(() => window.__cardFrames)) > 20, "frame instrumentation sees the running clock");

  const frames = await page.evaluate(async (sel) => {
    const el = document.querySelector(sel);
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
    let n = 0;
    while (el.dataset.playing !== "false" && n < 60) {
      await new Promise((r) => requestAnimationFrame(r));
      n++;
    }
    return n;
  }, DEMO);
  check(frames <= 3, `pauses when scrolled out (${frames} frames)`);
  check((await demo(page)).t === 0, "paused demo sits on the poster");

  const back = async (what) => {
    await waitPlaying(page, "true");
    const s = await demo(page);
    check(s.t <= 400, `restarts from the start ${what}`, `t=${s.t}`);
  };
  await centre(page);
  await back("back in view");

  const setHidden = (hidden) =>
    page.evaluate((h) => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => h });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
  await page.waitForTimeout(800);
  await setHidden(true);
  await waitPlaying(page, "false", 2000);
  check(true, "pauses when the page is hidden (visibilitychange)");
  await setHidden(false);
  await back("when the page is shown");

  await page.waitForTimeout(800);
  await page.locator(TRIGGER).click();
  await waitPlaying(page, "false", 2000);
  check((await demo(page)).t === 0, "pauses on the poster while the locked panel is open");
  await page.keyboard.press("Escape");
  await back("when the panel closes");

  await page.locator(`${JOOLA} a`).first().click();
  await page.waitForURL("**/joola", { timeout: 60000 });
  await waitPlaying(page, "false", 5000);
  check(true, "pauses on /joola (work shell hidden)");
  await page.waitForTimeout(800);
  await page.goBack();
  await page.waitForURL((u) => u.pathname === "/", { timeout: 30000 });
  await centre(page);
  await waitPlaying(page, "true");
  check(true, "plays again after coming back");
  await ctx.close();
});

/* ── Reduced motion ───────────────────────────────────────────────── */
await section("reduced motion", async () => {
  const { ctx, page } = await openHome({ reducedMotion: "reduce" });
  await centre(page);
  await page.waitForTimeout(3000);
  const s = await page.$eval(DEMO, (el) => ({
    static: el.hasAttribute("data-static"),
    playing: el.dataset.playing,
    cursorHidden: el.querySelector(".dlg-card__cursor").hidden,
    side: el.dataset.side,
    quote: [...el.querySelectorAll(".dp-clip-quote__text")].filter((q) => getComputedStyle(q).visibility === "visible").map((q) => q.textContent),
    frames: window.__cardFrames,
  }));
  check(s.static, "reduced motion: data-static set");
  check(s.cursorHidden, "reduced motion: no cursor");
  check(s.side === "friday" && s.quote.length === 1 && s.quote[0] === "Friday means the closest one to me.", "reduced motion: Friday open with Dev's quote", JSON.stringify(s));
  check(s.playing === "false", "reduced motion: not playing after 3s");
  check(s.frames === 0, "reduced motion: zero card animation frames", String(s.frames));
  await page.locator(TRIGGER).click();
  const dur = await page.$eval(PANEL, (el) => getComputedStyle(el).transitionDuration);
  /* The site's global reduced-motion rule pins durations to 0.01ms. */
  check(parseFloat(dur) < 0.001, "reduced motion: panel is instant", dur);
  await ctx.close();
});

/* ── Locked panel, desktop ────────────────────────────────────────── */
await section("locked panel", async () => {
  const { ctx, page } = await openHome();
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: new URL(base).origin });
  await centre(page);
  const panel = page.locator(PANEL);
  const focused = () =>
    page.evaluate(() => {
      const a = document.activeElement;
      return a?.classList.contains("dlg-lock__trigger") ? "trigger" : (a?.getAttribute("aria-label") ?? a?.tagName);
    });
  const opened = async () => {
    await panel.waitFor({ state: "visible", timeout: 3000 });
    await page.waitForTimeout(220);
  };
  const closed = () => panel.waitFor({ state: "hidden", timeout: 3000 });

  const name = await page.getAttribute(TRIGGER, "aria-label");
  check(
    name === "Generative answers for UX research. Dialogue AI, Case study. Case study locked. Reach out for more.",
    "trigger name has title, label and locked description",
    name,
  );
  check((await page.getAttribute(TRIGGER, "aria-expanded")) === "false", "trigger starts collapsed");

  await page.locator(TRIGGER).click();
  await opened();
  check((await page.getAttribute(TRIGGER, "aria-expanded")) === "true", "click opens");
  /* No pointer move since the click: the pill must not be left over the panel. */
  const stale = await page.$eval(".grid-hover-pill", (el) => getComputedStyle(el).display);
  check(stale === "none", "hover pill is gone right after the click", stale);
  check((await focused()) === "Copy email address", "focus moves to Copy email", await focused());
  const fit = await page.$eval(CARD, (card) => {
    const m = card.querySelector(".project-img-wrap").getBoundingClientRect();
    const p = card.querySelector(".dlg-lock__panel").getBoundingClientRect();
    return Math.max(Math.abs(m.x - p.x), Math.abs(m.y - p.y), Math.abs(m.width - p.width), Math.abs(m.height - p.height));
  });
  check(fit <= 0.5, "panel covers exactly the media box", `${fit}px`);
  await page.locator(PANEL).hover({ position: { x: 40, y: 80 } });
  await page.waitForTimeout(100);
  check(await page.$eval(".grid-hover-pill", (el) => el.hidden), "hover pill hidden over the open panel");

  await page.keyboard.press("Tab");
  check((await focused()) === "Close", "Tab goes from Copy email to Close", await focused());
  await page.keyboard.press("Escape");
  await closed();
  check((await focused()) === "trigger", "Escape closes and returns focus to the card", await focused());

  await page.keyboard.press("Enter");
  await opened();
  check((await focused()) === "Copy email address", "Enter opens");
  await page.keyboard.press("Escape");
  await closed();

  const y = await page.evaluate(() => window.scrollY);
  await page.keyboard.press("Space");
  await opened();
  check((await page.evaluate(() => window.scrollY)) === y, "Space opens without scrolling");
  check((await page.getAttribute(COPY, "data-copied")) === "false", "the opening keypress does not also copy");

  await page.locator(CLOSE).click();
  await closed();
  check((await focused()) === "trigger", "Close button closes and returns focus", await focused());

  await page.locator(TRIGGER).click();
  await opened();
  await page.mouse.click(4, 450);
  await closed();
  check(true, "a press outside closes");

  await page.locator(TRIGGER).focus();
  await page.keyboard.press("Enter");
  await opened();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await closed();
  check(true, "tabbing out of the card closes");

  await page.locator(TRIGGER).click();
  await opened();
  await page.locator(COPY).click();
  await page.waitForFunction((s) => document.querySelector(s)?.dataset.copied === "true", COPY, { timeout: 2000 });
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  check(clip === EMAIL, "Copy email copies the contact address", clip);
  await page.waitForTimeout(2200);
  check(await panel.isVisible(), "panel does not dismiss itself");
  await ctx.close();
});

/* ── Touch ────────────────────────────────────────────────────────── */
for (const width of [390, 360]) {
  await section(`touch @${width}`, async () => {
    const { ctx, page } = await openHome({ viewport: { width, height: 844 }, hasTouch: true, isMobile: true });
    await centre(page);
    const scale = await page.$eval(`${DEMO} .dlg-card__panel`, (p) => p.getBoundingClientRect().width / p.offsetWidth);
    check(scale < 0.99 && scale >= 0.4, `card scales down @${width}`, String(scale));
    await page.locator(TRIGGER).tap();
    await page.locator(PANEL).waitFor({ state: "visible", timeout: 3000 });
    await page.waitForTimeout(250);
    const m = await page.$eval(CARD, (card) => {
      const r = (s) => card.querySelector(s).getBoundingClientRect();
      const media = r(".project-img-wrap");
      const inside = (b) => b.left >= media.left - 0.5 && b.right <= media.right + 0.5 && b.top >= media.top - 0.5 && b.bottom <= media.bottom + 0.5;
      const panel = card.querySelector(".dlg-lock__panel");
      const copy = r(".cs-request-action");
      const close = r(".dlg-lock__close");
      return {
        fits: panel.scrollHeight <= panel.clientHeight + 1 && [".dlg-lock__panel", ".dlg-lock__body", ".cs-request-action", ".dlg-lock__close"].every((s) => inside(r(s))),
        clear: close.bottom <= r(".cs-request-label").top + 0.5,
        copyH: copy.height,
        closeW: close.width,
        closeH: close.height,
      };
    });
    check(m.fits, `tap opens and the panel fits the media box @${width}`);
    check(m.clear, `close button clears the text @${width}`);
    check(m.copyH >= 44, `Copy email is at least 44px tall @${width}`, String(m.copyH));
    check(m.closeW >= 44 && m.closeH >= 44, `close hit area is 44px @${width}`, `${m.closeW}x${m.closeH}`);
    await page.locator(CLOSE).tap();
    await page.locator(PANEL).waitFor({ state: "hidden", timeout: 3000 });
    check(true, `tap on close closes @${width}`);
    await ctx.close();
  });
}

/* ── Frame by frame (dev page) ────────────────────────────────────── */
await section("frame by frame", async () => {
  const ctx = await browser.newContext({ viewport: { width: 700, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(url("/dev/dialogue-card?t=0"), { waitUntil: "load", timeout: 120000 });
  if (!new URL(page.url()).pathname.startsWith("/dev/")) {
    skip("layout, single frame and frame jump checks need `next dev` (/dev redirects in production)");
    await ctx.close();
    return;
  }
  const differ = await ctx.newPage();
  /* The motion checklist's metric: mean absolute luma difference at 320 wide. */
  const luma = (a, b) =>
    differ.evaluate(
      async ([a, b]) => {
        const grey = async (d) => {
          const img = new Image();
          img.src = `data:image/png;base64,${d}`;
          await img.decode();
          const c = document.createElement("canvas");
          c.width = 320;
          c.height = 180;
          const g = c.getContext("2d", { willReadFrequently: true });
          g.drawImage(img, 0, 0, 320, 180);
          const px = g.getImageData(0, 0, 320, 180).data;
          const out = new Float32Array(320 * 180);
          for (let i = 0; i < out.length; i++) out[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
          return out;
        };
        const [x, y] = await Promise.all([grey(a), grey(b)]);
        let sum = 0;
        for (let i = 0; i < x.length; i++) sum += Math.abs(x[i] - y[i]);
        return sum / x.length;
      },
      [a, b],
    );

  for (const [scenes, length] of [["a", 9200], ["ab", 14590]]) {
    await page.goto(url(`/dev/dialogue-card?t=0&scenes=${scenes}`), { waitUntil: "networkidle", timeout: 120000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    const seek = async (t) => {
      await page.locator("#dlg-scrub").fill(String(t));
      await page.waitForFunction((t) => document.querySelector(".dlg-card").dataset.t === String(t), t, { timeout: 3000, polling: "raf" });
    };
    const card = page.locator("[data-lab-card]");
    const sample = () =>
      page.evaluate((scenes) => {
        const demo = document.querySelector(".dlg-card");
        const els = demo.querySelectorAll(".dlg-card__panel, .dp-chart-stack__seg, .dp-chart-stack__lane, .dlg-thumb__swap");
        /* Scene B's return rises the whole A body by transform; compare layout boxes there. */
        const layout = (e) => {
          let x = 0;
          let y = 0;
          for (let n = e; n && !n.classList.contains("dlg-card__panel"); n = n.offsetParent) {
            x += n.offsetLeft;
            y += n.offsetTop;
          }
          return [x, y, e.offsetWidth, e.offsetHeight];
        };
        const boxes = [...els].map((e) => {
          if (scenes === "ab") return layout(e);
          const r = e.getBoundingClientRect();
          return [r.x, r.y, r.width, r.height];
        });
        const bar = demo.querySelector(".dlg-live__bar");
        /* A segment carries the full frame when its ring is shown in ink above its neighbour. */
        const ink = getComputedStyle(demo).getPropertyValue("--dp-ink").trim();
        const probe = document.createElement("i");
        probe.style.color = ink;
        demo.appendChild(probe);
        const inkRgb = getComputedStyle(probe).color;
        probe.remove();
        return {
          boxes: JSON.stringify(boxes),
          count: els.length,
          framed: [...demo.querySelectorAll(".dp-chart-stack__seg")].filter((s) => {
            const ring = getComputedStyle(s, "::after");
            return ring.opacity === "1" && ring.borderTopColor === inkRgb && getComputedStyle(s).zIndex === "2";
          }).length,
          expected: bar.dataset.side !== "none" || bar.dataset.press ? 1 : 0,
        };
      }, scenes);

    const times = [];
    /* The range input steps in 10ms, so the AB end is 14590. */
    for (let t = 0; t < length; t += 40) times.push(t);
    times.push(length);
    let first = null;
    let previous = null;
    let moved = 0;
    let wrongFrames = 0;
    let worst = { diff: 0, t: 0 };
    let firstShot = null;
    let lastShot = null;
    for (const t of times) {
      await seek(t);
      const s = await sample();
      first ??= s;
      if (s.boxes !== first.boxes) moved++;
      if (s.framed !== s.expected) wrongFrames++;
      const shot = (await card.screenshot()).toString("base64");
      if (previous) {
        const diff = await luma(previous, shot);
        if (diff > worst.diff) worst = { diff, t };
      }
      firstShot ??= shot;
      previous = shot;
      lastShot = shot;
    }
    check(moved === 0 && first.count === 6, `${scenes}: panel, segments, legend rows and people region never move (${times.length} frames)`, `${moved} frames moved, ${first.count} boxes`);
    check(wrongFrames === 0, `${scenes}: exactly one full selection frame whenever a side is open or pressed`, `${wrongFrames} frames wrong`);
    check(worst.diff <= 20, `${scenes}: no frame jump over 20 (worst ${worst.diff.toFixed(2)} at ${worst.t}ms)`);
    const wrap = await luma(firstShot, lastShot);
    check(wrap < 0.01, `${scenes}: frame at the loop's end equals frame 0`, wrap.toFixed(4));
  }

  /* The cursor is the macOS art at 32 screen px, with its hotspot on the
     target (segment centre x, a tenth of the way down) at every scale. A press
     scales about the hotspot, so it must not move it. t=1600 is the arrow at
     its off-stage start, 110 panel px under the first target. */
  const hotspots = JSON.parse(read("public/cursors/hotspots.json"));
  const beats = [
    [1600, "arrow", "off", false],
    [2300, "hand", "unsure", false],
    [2500, "hand", "unsure", true],
    [5800, "hand", "friday", false],
    [6000, "hand", "friday", true],
  ];
  for (const width of [342, 677]) {
    for (const [t, glyph, anchor, down] of beats) {
      await page.goto(url(`/dev/dialogue-card?t=${t}&w=${width}`), { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => [...document.querySelectorAll(".dlg-card__cursor img")].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 5000 });
      await page.waitForTimeout(200);
      const c = await page.$eval(
        ".dlg-card",
        (el, [anchor, hot]) => {
          const panel = el.querySelector(".dlg-card__panel");
          const pr = panel.getBoundingClientRect();
          const scale = pr.width / panel.offsetWidth;
          const cursor = el.querySelector(".dlg-card__cursor");
          const shown = [...cursor.querySelectorAll("img")].filter((i) => getComputedStyle(i).display !== "none");
          const img = shown[0].getBoundingClientRect();
          const [hx, hy] = hot[cursor.dataset.glyph];
          const seg = el.querySelector(anchor === "friday" ? ".dp-chart-stack__seg[data-focal]" : ".dp-chart-stack__seg:not([data-focal])").getBoundingClientRect();
          let target = { x: seg.x + seg.width / 2, y: seg.y + seg.height * 0.1 };
          if (anchor === "off") {
            const stage = el.querySelector(".dlg-card__stage").clientWidth;
            target = { x: pr.x + ((stage / scale + 448) / 2 + 12) * scale, y: target.y + 110 * scale };
          }
          return {
            scale,
            glyph: cursor.dataset.glyph,
            shown: shown.length,
            down: cursor.hasAttribute("data-down"),
            src: shown[0].getAttribute("src"),
            box: cursor.getBoundingClientRect().width,
            art: img.width,
            filter: getComputedStyle(cursor).filter,
            dx: img.x + (hx / 32) * img.width - target.x,
            dy: img.y + (hy / 32) * img.height - target.y,
          };
        },
        [anchor, { arrow: hotspots.arrow.hotspotCssPx, hand: hotspots.hand.hotspotCssPx }],
      );
      const at = `@${width} t=${t}`;
      if (t === 2300) check(Math.abs(c.scale - Math.min(1, (width - 48) / 448)) < 0.005, `${width}px card scales to min(1, (width - 48) / 448)`, String(c.scale));
      check(c.glyph === glyph && c.shown === 1 && c.src === `/cursors/macos-${glyph}.svg` && c.down === down, `cursor is the macOS ${glyph}${down ? ", pressed" : ""} ${at}`, JSON.stringify(c));
      check(Math.abs(c.box - 32) < 0.1 && Math.abs(c.art - (down ? 28.8 : 32)) < 0.1, `cursor is ${down ? "32 screen px pressed to 0.9" : "32 screen px"} ${at}`, `box ${c.box}, art ${c.art}`);
      check(Math.abs(c.dx) <= 0.5 && Math.abs(c.dy) <= 0.5, `cursor hotspot is on its target ${at}`, `off by ${c.dx.toFixed(3)}, ${c.dy.toFixed(3)}`);
      check(c.filter === "none", `cursor adds no CSS shadow ${at}`, c.filter);
    }
  }
  await ctx.close();
});

await browser.close();

/* ── WebKit: the CSS-only scale ───────────────────────────────────── */
let safari = null;
try {
  safari = await webkit.launch();
} catch (e) {
  const why = /missing dependencies|install-deps/i.test(e.message)
    ? "system libraries missing (sudo npx playwright install-deps webkit)"
    : "browser not installed (npx playwright install webkit)";
  skip(`WebKit scale check NOT RUN, Safari scale unverified: ${why}`);
}
if (safari) {
  await section("webkit", async () => {
    const page = await safari.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
    await page.goto(url("/"), { waitUntil: "load", timeout: 120000 });
    await page.waitForSelector(DEMO, { state: "attached", timeout: 60000 });
    await page.waitForTimeout(2000);
    const scale = await page.$eval(`${DEMO} .dlg-card__panel`, (p) => p.getBoundingClientRect().width / p.offsetWidth);
    check(scale < 0.99, "WebKit resolves the CSS scale at 390", String(scale));
  });
  await safari.close();
}

console.log(`\n${failures.length ? `${failures.length} FAILED` : "All checks passed"}${skips.length ? `, ${skips.length} skipped` : ""}`);
process.exit(failures.length ? 1 : 0);
