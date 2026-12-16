#!/usr/bin/env node
// Sprint option gate, one runtime script. Run on a local build:
//   npm run check:dialogue-sprints -- http://localhost:3207   (check:dialogue-s2 is the same script)
// Round 1214 part 2: Palette 1 is the official chart palette (Mudit, Dec 14 2026, TASTE line 85; ramp B is retired for chart fills on /dialogue), and the page has one structure:
// hero, #problem, #research, #solution, #counts, #depth, #charts, #ask, #learnings, #takeaway, then the pager. Blocks (q) to (t) are the structure, the retired-fill sweep, the cherry sweep and the sweep self-test.
// Round 1213: /dialogue renders the short case study with palette 1 as the default. The short page does not read the ?s2, ?s3, ?s4, ?s5, ?s6 or ?s8 switches, so only the default-page assertions remain.
// (a) the default page: data-pal="1", kept 225 segment is palette 1 series 1  (b) default palette 1: marks 3:1 on their track, no cherry
// (e) keyboard path on the kept trial  (f) sprint 3 defaults  (g) sprint 4 figure notes on the Problem still
// (m) round 1213 part 2: the hero, side and clip walkthroughs expand with the lane-row accordion, never an underlined open side; the underline trial is marked Dropped
// (n) round 1213 part 4: ?acc=a|b|c, the accordion options. Default has no data-acc and the approved DOM; b and c have the faint chevron, the open tray, the live "+N more" / pager. The parse is off in production.
// (p) removed in r1214 part 2 with #iterations (replaced by (q) to (t))
// (k) sprint 8: the default ends on the h2 alone  (l) sprint 9: at 360 and 1920 no sideways scroll and body figures keep the 640 lock
import { chromium } from "playwright";
import { readFileSync, existsSync } from "node:fs";
import { RETIRED, sweepCherry, sweepRetiredFills } from "./dialogue-sweep.mjs";

const base = (process.argv[2] || "http://localhost:3207").replace(/\/$/, "");
const fails = [];
const warns = [];
const log = (ok, msg, warnOnly = false) => {
  console.log(`${ok ? "PASS" : warnOnly ? "WARN" : "FAIL"} ${msg}`);
  if (!ok) (warnOnly ? warns : fails).push(msg);
};

const CHERRY = [180, 63, 127];
// Palette 1 series 1, read from the token file so the gate follows the palette.
const PAL1_SERIES1 = (() => {
  const css = readFileSync(new URL("../styles/dialogue-chart-palettes.css", import.meta.url), "utf8");
  const block = css.match(/\[data-pal="1"\]\s*\{[^}]*\}/)?.[0] || "";
  const hex = block.match(/--dp-series-1:\s*#([0-9a-fA-F]{6})/)?.[1];
  if (!hex) throw new Error("--dp-series-1 not found in the data-pal=1 block of styles/dialogue-chart-palettes.css");
  return [0, 2, 4].map((k) => parseInt(hex.slice(k, k + 2), 16));
})();
const SERIES2 = { 1: [182, 115, 77], 2: [58, 134, 39], 3: [197, 145, 116] };
const SERIES3 = { 1: [138, 122, 188], 2: [42, 114, 199], 3: [161, 149, 201] };
const WELL = { light: [236, 234, 228], dark: [27, 30, 33] };
const WHITE = [255, 255, 255];
const INK = { a: { light: [91, 74, 153], dark: [180, 168, 227] }, b: { light: [138, 74, 38], dark: [224, 166, 132] }, c: { light: [87, 83, 77], dark: [168, 164, 158] } };
const SCOPE = "#depth .cs-figure, #charts .cs-figure";
const MARKS = ".dp-chart-stack__seg, .dp-chart-bars__bar, .dp-chart-cols__bar, .dlg-dx-denom__bar";

function parseColor(s) {
  let m = s.match(/rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:[ ,/]+([\d.]+))?/);
  if (m) return { rgb: [+m[1], +m[2], +m[3]], a: m[4] === undefined ? 1 : +m[4] };
  m = s.match(/color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?/);
  if (m) return { rgb: [m[1], m[2], m[3]].map((v) => Math.round(v * 255)), a: m[4] === undefined ? 1 : +m[4] };
  return null;
}
const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 1);

async function open(browser, path, theme = "light", width = 1440) {
  const ctx = await browser.newContext({ viewport: { width, height: 1000 } });
  const page = await ctx.newPage();
  await page.addInitScript((t) => { try { localStorage.setItem("theme", t); } catch {} }, theme);
  await page.goto(base + path, { waitUntil: "load", timeout: 90000 });
  await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(350);
  return { ctx, page };
}
const marks = (page) =>
  page.evaluate(([scope, sel]) => {
    const els = new Set([...document.querySelectorAll(scope)].flatMap((r) => [...r.querySelectorAll(sel)]));
    return [...els].filter((el) => el.getBoundingClientRect().width > 0).map((el) => {
      const track = el.closest(".dp-chart-bars__track, .dp-chart-cols__track, .dlg-dx-denom__track");
      return { cls: String(el.className), bg: getComputedStyle(el).backgroundColor, track: track ? getComputedStyle(track).backgroundColor : null, tagged: !!el.closest("figure")?.querySelector(".dlg-match__tag") };
    });
  }, [SCOPE, MARKS]);
const cherryUses = (page) =>
  page.evaluate((scope) => {
    const out = new Set();
    for (const root of document.querySelectorAll(scope)) for (const el of root.querySelectorAll("*")) {
      const cs = getComputedStyle(el);
      for (const p of ["color", "backgroundColor", "borderTopColor", "textDecorationColor"]) if (/^rgba?\(180,\s*63,\s*127/.test(cs[p])) out.add(`${String(el.className).slice(0, 60)} ${p}`);
    }
    return [...out];
  }, SCOPE);

const browser = await chromium.launch();
try {
  // (a) Default page: palette 1 (blue and brown), no sprint switch attributes, kept 225 segment is palette 1 series 1 (not cherry), +N copy is option a.
  {
    const { ctx, page } = await open(browser, "/dialogue");
    const attrs = await page.$eval(".dialogue-case-study", (el) => [el.getAttribute("data-pal"), el.getAttribute("data-s2"), el.getAttribute("data-s3"), el.getAttribute("data-s5"), el.getAttribute("data-s6"), el.getAttribute("data-s8")]);
    log(attrs[0] === "1" && attrs.slice(1).every((a) => a === null), `default: data-pal is "1" and no data-s2, data-s3, data-s5, data-s6 or data-s8 on the page root (${attrs})`);
    const seg = parseColor(await page.$eval('#depth .dlg-short-lanes .dp-chart-stack__seg[data-index="0"]', (el) => getComputedStyle(el).backgroundColor)).rgb;
    log(same(seg, PAL1_SERIES1) && !same(seg, CHERRY), `default: the 225 segment of the live card in #depth is palette 1 series 1 ${PAL1_SERIES1} and not cherry (${seg})`);
    await ctx.close();
  }
  // (b) Default palette 1: every static mark is 3:1 on its track, none is cherry, no cherry colour anywhere in the static figures.
  // (The ?s2pal and ?s2=ink-* trial switches, and the ?s2=claim-* options, are not read by the short page: see BUILD.md.)
  {
    const { ctx, page } = await open(browser, "/dialogue");
    const ms = await marks(page);
    log(ms.length > 0, `default pal 1: found ${ms.length} marks`);
    for (const m of ms) {
      const c = parseColor(m.bg);
      if (!c || c.a === 0) continue;
      const t = m.track ? parseColor(m.track) : null;
      const ground = t && t.a > 0 ? t.rgb : WHITE;
      const r = ratio(c.rgb, ground);
      log(r >= 3, `default pal 1: ${m.cls.split(" ")[0]} ${c.rgb} is ${r.toFixed(2)}:1 on its track`);
      log(!same(c.rgb, CHERRY), `default pal 1: ${m.cls.split(" ")[0]} is not cherry`);
    }
    const ch = await cherryUses(page);
    log(ch.length === 0, `default pal 1: no cherry colour in static figures ${ch.join("; ")}`);
    await ctx.close();
  }
  // (e) Keyboard path on the underline trial: removed in r1214 part 2 with the trial figure (its elements are gone). The keyboard path on the live card in #depth is block (n): Escape, aria-expanded, aria-controls.
  // (f) Sprint 3: the default page (the ?s3 options are not read by the short page).
  {
    let { ctx, page } = await open(browser, "/dialogue");
    const d = await page.evaluate(() => ({
      s3: document.querySelector(".dialogue-case-study")?.getAttribute("data-s3"),
      rules: document.querySelectorAll(".cs-rule-head:not(.dlg-short-lead)").length,
      h2: document.querySelector("#depth .cs-claim-h2")?.textContent.replace(/\s+/g, " ").trim(),
      lede: !!document.querySelector(".cs-hero-header")?.textContent.includes("Dialogue runs AI-moderated interviews"),
      carbon: /Carbon[^.]{0,80}counts people out of their own group/.test(document.querySelector("#charts")?.textContent || ""),
      final: document.body.textContent.includes("The final answer"),
    }));
    log(d.s3 === null && d.rules === 7, `s3 default: no data-s3, seven numbered heads 1.1 to 3.2 (${d.s3}, ${d.rules})`);
    log(d.h2 === "Every level at once buried the count, so depth opens from each row", `s3 default: the Depth h2 is the COPY.md one ("${d.h2}")`);
    log(d.lede, "s3 default: the what-I-did line sits in the open, above the hero");
    log(!d.carbon, "s3: the Charts lead does not credit Carbon with the own-group rule");
    log(!d.final, 's3: the hero caption no longer says "The final answer"');
    await ctx.close();
  }
  // (g) Sprint 4: figure notes on the Problem still and the By group same-element outline. The short page always shows them (data-s4="short"), so these run on the default /dialogue (S4 fixes F1 to F5).
  {
    const VALUE = "#charts .dlg-counts-x .dlg-dx-denom__row:first-child .dp-chart-bars__value";
    const settle = async (page) => {
      await page.locator("#problem .dlg-short-before").scrollIntoViewIfNeeded();
      await page.waitForTimeout(600);
    };
    const probe = (page) =>
      page.evaluate((value) => {
        const frame = document.querySelector("#problem .dlg-short-before");
        const panel = frame.querySelector(".dlg-live-still__panel").getBoundingClientRect();
        const notes = [...frame.querySelectorAll(".dlg-fig-note")].map((n) => {
          const t = n.querySelector(".dlg-fig-note__text");
          const l = n.querySelector(".dlg-fig-note__leader");
          return {
            left: n.getBoundingClientRect().left,
            lines: Math.round(t.getBoundingClientRect().height / parseFloat(getComputedStyle(t).lineHeight)),
            words: t.textContent.trim().split(/\s+/).length,
            color: getComputedStyle(t).color,
            leader: getComputedStyle(l).display === "none" ? null : l.getBoundingClientRect().left,
          };
        });
        const values = [...document.querySelectorAll(value)].map((el) => {
          const rg = document.createRange();
          rg.selectNodeContents(el);
          return { outline: getComputedStyle(el).outlineStyle, slack: Math.round(el.getBoundingClientRect().width - rg.getBoundingClientRect().width) };
        });
        return {
          s4: document.querySelector(".dialogue-case-study").getAttribute("data-s4"),
          panelRight: panel.right,
          notes,
          well: getComputedStyle(frame).backgroundColor,
          outlines: values.map((v) => v.outline),
          slack: values.map((v) => v.slack),
        };
      }, VALUE);
    let ctx, page, r;
    for (const theme of ["light", "dark"]) {
      ({ ctx, page } = await open(browser, "/dialogue", theme));
      await settle(page);
      r = await probe(page);
      const tag = `figure notes ${theme}`;
      log(r.s4 === "short", `${tag}: the page root carries data-s4="short" (${r.s4})`);
      const well = parseColor(r.well).rgb;
      log(r.notes.length === 4, `${tag}: 4 notes on the Problem still (${r.notes.length})`);
      log(r.notes.every((n) => n.left >= r.panelRight + 8), `${tag}: every note sits on the well, off the panel`);
      log(r.notes.every((n) => n.words <= 6), `${tag}: every note is 6 words or fewer`);
      log(r.notes.every((n) => n.lines <= 2), `${tag}: every note is 2 lines or fewer (${r.notes.map((n) => n.lines)})`);
      log(r.notes.every((n) => !same(parseColor(n.color).rgb, CHERRY)), `${tag}: no note is cherry`);
      log(r.notes.every((n) => ratio(parseColor(n.color).rgb, well) >= 4.5), `${tag}: notes 4.5:1 on the well (${r.notes.map((n) => ratio(parseColor(n.color).rgb, well).toFixed(2))})`);
      log(r.notes.every((n) => n.leader !== null && Math.abs(n.leader - r.panelRight) <= 1), `${tag}: each leader starts at the panel edge (${r.notes.map((n) => n.leader === null ? "none" : (n.leader - r.panelRight).toFixed(1))})`);
      await ctx.close();
    }
    for (const w of [360, 390, 768, 1024]) {
      ({ ctx, page } = await open(browser, "/dialogue", "light", w));
      await settle(page);
      r = await probe(page);
      if (w <= 600) log(r.notes.length === 0, `figure notes ${w}: no notes on phones, the caption carries them (${r.notes.length})`);
      else log(r.notes.length === 4 && r.notes.every((n) => n.left >= r.panelRight + 8 && n.lines <= 2), `figure notes ${w}: 4 notes off the panel, 2 lines or fewer (${r.notes.length}, ${r.notes.map((n) => n.lines)})`);
      await ctx.close();
    }
  }
  // (h) Sprint 5, (i) Sprint 6, (j) Sprint 7: removed in round 1213. The held hero and Counts takes (?s5=hero-b, ?s6=side-b) and the take-loading check
  // targeted the long page's mp4 players, which the short page does not render (it has no <video> and fetches no take).
  // (k) Sprint 8: the default ends on the spine h2 with nothing under it. (?s8=close-a and close-b are not read by the short page.)
  {
    const c = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: "light" });
    const p = await c.newPage();
    await p.goto(base + "/dialogue", { waitUntil: "load", timeout: 90000 });
    await p.evaluate(() => document.fonts.ready);
    await p.$eval("#takeaway", (el) => el.scrollIntoView());
    await p.waitForTimeout(800);
    const d = await p.$eval("#takeaway", (el) => ({ imgs: el.querySelectorAll("img").length, proposals: el.querySelectorAll('[data-copy-status="proposal"]').length, figures: el.querySelectorAll("figure").length }));
    await c.close();
    log(d.figures === 0 && d.imgs === 0 && d.proposals === 0, `s8 default: the close is the h2 alone (${d.figures} figures, ${d.imgs} images, ${d.proposals} proposals)`);
  }
  // (m) Round 1214 part 4: on /dialogue and /dialogue/short the hero starts on the finished closed answer (never an empty chat), opens 225 ("1–2 of 225"),
  // and resets via Loop A into the typed question and back to the closed answer; the clip walkthrough opens 225, plays Ana's clip with the finding and bar
  // pinned, folds, then pages once to "3–4 of 225" (Kai, Rae) so its end frame differs from the hero's.
  {
    const EN = "–";
    const slotState = (page, id) => page.evaluate((i) => {
      const s = document.querySelector(`[data-short-slot="${i}"]`);
      const vis = (sel) => [...s.querySelectorAll(sel)].filter((el) => el.getBoundingClientRect().height > 0);
      return {
        live: !!s.querySelector('[class*="dlg-flow"]'),
        entry: vis(".dlg-depth-entry").length,
        open: vis('.dlg-depth-entry__row[aria-expanded="true"]').map((r) => r.getAttribute("data-side-id")),
        clip: vis(".dp-clip-quote--selected").length,
        pager: vis(".dlg-depth-entry__pager-label")[0]?.textContent ?? "",
        names: vis(".dp-clip-quote .dp-clip-quote__name").map((n) => n.textContent),
        sides: vis(".dlg-live__side, .dlg-live__bar[data-side]").length,
      };
    }, id);
    for (const route of ["/dialogue", "/dialogue/short"]) {
      const { ctx, page } = await open(browser, route);
      // Hero: starts on closed finished answer (225 and 75, chevrons at rest), opens 225 ("1–2 of 225"), no underline.
      await page.evaluate(() => document.querySelector('[data-short-slot="hero"]').scrollIntoView({ block: "center" }));
      const h0 = await slotState(page, "hero");
      log(h0.entry === 1 && h0.sides === 0, `${route} hero: first frame is the finished answer card, never an empty chat (${h0.entry} entry, open ${h0.open})`);
      const t0 = Date.now();
      let st = h0;
      while (Date.now() - t0 < 30000) {
        st = await slotState(page, "hero");
        if (st.live && st.open[0] === "friday" && st.pager === `1${EN}2 of 225`) break;
        await page.waitForTimeout(100);
      }
      log(st.live && st.open[0] === "friday" && st.pager === `1${EN}2 of 225` && st.sides === 0, `${route} hero: live flow opens 225 with "${st.pager}" and no underline (open ${st.open})`);
      // Clip: opens 225, plays Ana's clip with finding/bar/open row in view, folds, then pages to "3–4 of 225" (Kai, Rae).
      await page.evaluate(() => document.querySelector('[data-short-slot="clip"]').scrollIntoView({ block: "center" }));
      let sawClip = false, clipVis = null, sawPage2 = false;
      const t1 = Date.now();
      while (Date.now() - t1 < 35000) {
        st = await slotState(page, "clip");
        if (st.live && st.open[0] === "friday" && st.clip > 0 && !sawClip) {
          await page.waitForTimeout(350);
          clipVis = await page.evaluate(() => {
            const s = document.querySelector('[data-short-slot="clip"]');
            const body = s.querySelector(".dlg-stage__body").getBoundingClientRect();
            const inside = (sel) => { const e = s.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return r.top >= body.top - 1 && r.bottom <= body.bottom + 1 && r.height > 0; };
            return { title: inside(".dp-chart-title"), bar: inside(".dlg-depth-entry .dp-chart-stack__bar"), row: inside('.dlg-depth-entry__row[aria-expanded="true"]'), clip: inside(".dp-clip-quote--selected .dlg-live__clip") };
          });
          sawClip = true;
        }
        if (st.live && sawClip && st.clip === 0 && st.pager === `3${EN}4 of 225`) { sawPage2 = true; break; }
        await page.waitForTimeout(100);
      }
      log(sawClip && clipVis?.title === true && clipVis?.bar === true && clipVis?.row === true, `${route} clip: finding, bar and open row stay inside the panel viewport while Ana's clip plays (${JSON.stringify(clipVis)})`);
      log(sawPage2 && st.names.join(",") === "Kai,Rae" && st.sides === 0, `${route} clip: folds Ana and pages to "${st.pager}" (${st.names.join(",")}), distinct from hero's "1${EN}2 of 225"`);
      await ctx.close();
    }
    {
      // The posters (reduced motion never mounts a flow; phones never fit one): the same accordion, one row open, never an empty chat.
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
      const page = await ctx.newPage();
      await page.goto(base + "/dialogue", { waitUntil: "load", timeout: 90000 });
      for (const id of ["hero", "clip"]) {
        const st = await slotState(page, id);
        log(!st.live && st.entry === 1 && st.open.length === 1 && st.sides === 0, `390 reduced motion ${id}: poster is the accordion with one row open, no underline (${st.entry} entry, ${st.open.length} open, ${st.sides} sides)`);
      }
      await ctx.close();
    }
  }
  // (l) Sprint 9: the edge widths. At 360 and 1920, light and dark, no sideways scroll, and every body figure keeps the 640 lock
  // (Round L; the hero spans the wrap by design, P14 item 13). The close-a still check was removed with ?s8=close-a.
  {
    for (const w of [360, 1920]) for (const theme of ["light", "dark"]) {
      const { ctx, page } = await open(browser, "/dialogue", theme, w);
      const r = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
        wide: [...document.querySelectorAll(".dialogue-case-study .cs-figure")]
          .filter((f) => !f.closest(".cs-hero-media-frame"))
          .map((f) => Math.round(f.getBoundingClientRect().width))
          .filter((x) => x > 641),
      }));
      log(r.sw <= r.cw, `edge ${w} ${theme}: no sideways scroll (${r.sw} of ${r.cw})`);
      log(r.wide.length === 0, `edge ${w} ${theme}: body figures keep the 640 lock (${r.wide.join(", ") || "none wider"})`);
      await ctx.close();
    }
  }
  // (n) Round 1214 part 1 (selectors moved in part 2: the live card is #depth .dlg-short-lanes): accordion C is the default depth entry for every data type. ?acc=a (the r1213 look) and ?acc=b still work outside production.
  // Counts are by the quote rows rendered in #depth .dlg-short-lanes's open sample (only the active page renders).
  {
    const { parseAcc } = await import("../lib/dialogue/acc.ts");
    log(["a", "b", "c", "z", ""].every((v) => parseAcc(v ? `?acc=${v}` : "", "production") === "c") && parseAcc("?acc=a", "preview") === "a" && parseAcc("?acc=b", "preview") === "b" && parseAcc("?acc=c", undefined) === "c" && parseAcc("?acc=z", "preview") === "c" && parseAcc("", "preview") === "c", "acc: the production parse always returns c; elsewhere ?acc=a and ?acc=b still work; missing or unknown is c");
    log(!existsSync(new URL("../lib/dialogue/charts4.ts", import.meta.url)), "?charts=4 is gone: lib/dialogue/charts4.ts no longer exists");
    const html = await (await fetch(base + "/dialogue/short")).text();
    log(/class="dialogue-case-study dlg-short"[^>]*data-acc="c"/.test(html), "acc c: the server-rendered .dlg-short root already carries data-acc=\"c\", so the first paint is right");
    const NOTE = "That is every quote in this sample study.";
    const EN = "–";
    const rowBtn = (p, id) => p.locator(`#depth .dlg-short-lanes .dlg-depth-entry__row[data-side-id="${id}"]`);
    const state = (p) => p.evaluate(() => {
      const sec = document.querySelector("#depth .dlg-short-lanes");
      return {
        acc: document.querySelector(".dlg-short")?.getAttribute("data-acc"),
        tray: sec.querySelectorAll(".dlg-depth-entry__tray").length,
        trayOpen: sec.querySelectorAll(".dlg-depth-entry__tray[data-open]").length,
        pager: sec.querySelectorAll(".dlg-depth-entry__pager").length,
        names: [...sec.querySelectorAll(".dp-clip-quote")].map((q) => q.querySelector(".dp-clip-quote__name")?.textContent),
        pill: [...sec.querySelectorAll(".dlg-more")].map((b) => b.textContent.trim()),
        note: [...sec.querySelectorAll(".dlg-depth-entry__end")].map((n) => n.textContent),
        pagerText: sec.querySelector(".dlg-depth-entry__pager-label")?.textContent,
        prevDis: sec.querySelector("[data-acc-prev]")?.disabled,
        nextDis: sec.querySelector("[data-acc-next]")?.disabled,
        arrows: sec.querySelectorAll("[data-acc-prev], [data-acc-next]").length,
        chev: parseFloat(getComputedStyle(sec.querySelector(".dlg-depth-entry__chev")).opacity),
        marked: [...sec.querySelectorAll(".dlg-depth-entry__end, .dlg-depth-entry__pager-label, .dlg-depth-entry__pager-btn")].every((n) => n.getAttribute("data-copy-status") === "proposal"),
      };
    });
    const names = (d) => d.names.join(",");
    // ?acc=a: the r1213 DOM is untouched.
    {
      const { ctx, page } = await open(browser, "/dialogue/short?acc=a");
      await page.waitForSelector('.dlg-short[data-acc="a"]', { timeout: 10000 });
      await rowBtn(page, "unsure").scrollIntoViewIfNeeded();
      const rest = await state(page);
      await rowBtn(page, "unsure").click(); await page.waitForTimeout(500);
      const d = await state(page);
      log(rest.acc === "a" && rest.tray === 0 && rest.pager === 0 && rest.chev === 0 && d.tray === 0 && d.pager === 0 && names(d) === "Mei,Owen" && d.pill.join() === "+73 more" && d.note.length === 0, `acc=a: the old DOM still works (data-acc "a", no tray, no pager, chevron hidden at rest (${rest.chev}), "+73 more" pill kept (${d.pill}))`);
      log((await page.locator("#depth .dlg-short-lanes .dlg-depth-entry[data-c]").count()) === 0 && (await page.evaluate(() => getComputedStyle(document.querySelector('#depth .dlg-short-lanes .dlg-depth-entry__seg[aria-expanded="true"]')).boxShadow)) === "none", "acc=a: no padded ring on the open segment and no C marker on the entry");
      await ctx.close();
    }
    // ?acc=b: kept for comparison.
    {
      const { ctx, page } = await open(browser, "/dialogue/short?acc=b");
      await page.waitForSelector('.dlg-short[data-acc="b"]', { timeout: 10000 });
      await rowBtn(page, "unsure").scrollIntoViewIfNeeded();
      const rest = await state(page);
      log(rest.acc === "b" && rest.chev >= 0.3 && rest.tray === 2 && rest.trayOpen === 0, `acc=b: data-acc on the root, chevron visible at rest (opacity ${rest.chev}), a tray per row, none open`);
      await rowBtn(page, "unsure").click(); await page.waitForTimeout(500);
      let d = await state(page);
      log(d.trayOpen === 1 && names(d) === "Mei,Owen" && d.pill.join() === "+73 more" && d.pager === 0, `acc=b: Unsure open shows the open tray, Mei, Owen and a live "+73 more"`);
      await page.locator("#depth .dlg-short-lanes .dlg-more").click(); await page.waitForTimeout(300);
      d = await state(page);
      log(names(d) === "Mei,Owen" && d.note.join() === NOTE && d.pill.length === 0 && d.marked, `acc=b: "+73 more" gives the end-of-sample note and no extra quote rows`);
      await rowBtn(page, "friday").click(); await page.waitForTimeout(500);
      await page.locator("#depth .dlg-short-lanes .dlg-more").click(); await page.waitForTimeout(300);
      d = await state(page);
      log(names(d) === "Ana,Dev,Kai,Rae" && d.note.join() === NOTE, `acc=b: "+223 more" adds exactly Kai and Rae, then the note`);
      await ctx.close();
    }
    // Default (c), the live specimen in #depth .dlg-short-lanes.
    {
      const { ctx, page } = await open(browser, "/dialogue/short");
      await rowBtn(page, "unsure").scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
      const rest = await state(page);
      log(rest.acc === "c" && rest.chev >= 0.99 && rest.tray === 2 && rest.trayOpen === 0 && rest.pager === 0, `acc default is c: data-acc "c" on the root, chevron visible at rest (opacity ${rest.chev}), a tray per row, none open, no pager`);
      const geom = () => page.evaluate(() => {
        const q = (s) => document.querySelector(`#depth .dlg-short-lanes ${s}`);
        const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; };
        const tray = q(".dlg-depth-entry__tray[data-open]");
        const seg = (id) => q(`.dlg-depth-entry__seg[data-side-id="${id}"]`);
        const row = (id) => q(`.dlg-depth-entry__row[data-side-id="${id}"]`);
        return { bar: r(q(".dp-chart-stack__bar")), title: r(q(".dp-chart-title")), segF: r(seg("friday")), segU: r(seg("unsure")), rowF: r(row("friday")), rowU: r(row("unsure")), tray: r(tray), pager: r(q(".dlg-depth-entry__pager")), prev: r(q("[data-acc-prev]")), next: r(q("[data-acc-next]")), swatch: r(row("friday")?.querySelector(".dlg-depth-entry__swatch")), chev: r(row("friday")?.querySelector(".dlg-depth-entry__chev")), label: r(tray?.querySelector(".dlg-depth-entry__label")), end: r(q(".dlg-depth-entry__end")), ring: seg("unsure") && getComputedStyle(seg("unsure")).boxShadow, ringF: getComputedStyle(seg("friday")).boxShadow, quotes: [...document.querySelectorAll("#depth .dlg-short-lanes .dp-clip-quote")].map((e) => r(e)) };
      });
      const sameBox = (a, b) => ["l", "r", "t", "b"].every((k) => Math.abs(a[k] - b[k]) < 0.005);
      const g0 = await geom();
      // alignment at rest: swatch and bar share a left edge, chevron and bar a right edge, to 0.5px
      log(Math.abs(g0.swatch.l - g0.bar.l) <= 0.5 && Math.abs(g0.chev.r - g0.bar.r) <= 0.5, `acc c rest: swatch left ${g0.swatch.l.toFixed(2)} vs bar left ${g0.bar.l.toFixed(2)}, chevron right ${g0.chev.r.toFixed(2)} vs bar right ${g0.bar.r.toFixed(2)} (within 0.5px)`);
      await rowBtn(page, "unsure").click(); await page.waitForTimeout(500);
      let d = await state(page); let g = await geom();
      log(d.trayOpen === 1 && names(d) === "Mei,Owen", `acc c: Unsure open shows the open tray and Mei, Owen (${names(d)})`);
      log(d.pagerText === `1${EN}2 of 75` && d.prevDis === true && d.nextDis === false && d.pill.length === 0 && d.marked && d.arrows === 2, `acc c: pager reads "${d.pagerText}" with an en dash, previous disabled, next enabled, no pill, every new string marked as a proposal`);
      log(["bar", "title", "segF", "segU", "rowF"].every((k) => sameBox(g0[k], g[k])), "acc c: opening Unsure moves nothing above it (bar, both segments, title, the 225 row: 0.00px shift in x and y)");
      log(/0px 0px 0px 2px/.test(g.ring) && /0px 0px 0px 3px/.test(g.ring) && g.ringF === "none", `acc c: the open segment has the padded ring (${g.ring}) and its neighbour has none (${g.ringF})`);
      log(Math.abs(g.swatch.l - g.bar.l) <= 0.5 && Math.abs(g.chev.r - g.bar.r) <= 0.5, "acc c open: swatch and bar left edges, chevron and bar right edges still align to 0.5px");
      log(Math.abs(g.tray.b - g.pager.b - 10) <= 0.5, `acc c: the open tray has 10px of warm under its pager (${(g.tray.b - g.pager.b).toFixed(2)})`);
      const px75 = [g.prev.l, g.next.l];
      await page.locator("#depth .dlg-short-lanes [data-acc-next]").click(); await page.waitForTimeout(300);
      d = await state(page); g = await geom();
      log(d.names.length === 0 && d.note.join() === NOTE && d.pagerText === "2 of 75 in sample" && d.nextDis === true && d.prevDis === false && d.marked, `acc c: next on the 75 side is the end page: "${d.pagerText}", the note, no quote rows, next disabled`);
      log(Math.abs(g.tray.b - g.pager.b - 10) <= 0.5 && g.end.b <= g.pager.t, `acc c: the end page keeps 10px under its pager and the note sits above the pager, never on the tray's last line (${(g.tray.b - g.pager.b).toFixed(2)})`);
      log(Math.abs(g.prev.l - px75[0]) < 0.01 && Math.abs(g.next.l - px75[1]) < 0.01, `acc c: the pager arrows keep their x from page 1 to the end page (${px75} to ${[g.prev.l, g.next.l]})`);
      await page.locator("#depth .dlg-short-lanes [data-acc-prev]").click(); await page.waitForTimeout(300);
      d = await state(page);
      log(names(d) === "Mei,Owen" && d.pagerText === `1${EN}2 of 75`, "acc c: previous returns to Mei, Owen");
      await rowBtn(page, "friday").click(); await page.waitForTimeout(500);
      d = await state(page); g = await geom();
      log(names(d) === "Ana,Dev" && d.pagerText === `1${EN}2 of 225` && d.trayOpen === 1, `acc c: 225 side starts at Ana, Dev, "${d.pagerText}" (one tray open at a time)`);
      log(Math.abs(g.swatch.l - g.bar.l) <= 0.5 && Math.abs(g.chev.r - g.bar.r) <= 0.5 && Math.abs(g.tray.b - g.pager.b - 10) <= 0.5, "acc c: 225 open: alignment to 0.5px and 10px under the pager");
      const h1 = g.tray.b - g.tray.t; const xs = [g.prev.l, g.next.l];
      await page.locator("#depth .dlg-short-lanes [data-acc-next]").click(); await page.waitForTimeout(300);
      d = await state(page); g = await geom();
      log(names(d) === "Kai,Rae" && d.pagerText === `3${EN}4 of 225` && d.prevDis === false && d.nextDis === false && Math.abs(g.prev.l - xs[0]) < 0.01 && Math.abs(g.next.l - xs[1]) < 0.01 && Math.abs(g.tray.b - g.pager.b - 10) <= 0.5, `acc c: next shows Kai, Rae, "${d.pagerText}", both arrows enabled at the same x, 10px under the pager`);
      await page.locator("#depth .dlg-short-lanes [data-acc-next]").click(); await page.waitForTimeout(300);
      d = await state(page); g = await geom();
      const h3 = g.tray.b - g.tray.t;
      log(d.names.length === 0 && d.note.join() === NOTE && d.pagerText === `4 of 225 in sample` && d.nextDis === true && Math.abs(g.prev.l - xs[0]) < 0.01 && Math.abs(g.tray.b - g.pager.b - 10) <= 0.5, `acc c: the end page label reads "${d.pagerText}" (never a stuck range), with the note and 10px under the pager`);
      log(h3 < h1 - 20, `acc c: the tray hugs the end page instead of keeping its tallest height (${h1.toFixed(0)} then ${h3.toFixed(0)})`);
      // Escape closes and focus returns to the row; a second row replaces the first.
      await page.locator("#depth .dlg-short-lanes [data-acc-prev]").focus(); // the clicked next arrow is disabled on the end page, so focus would have dropped to the body
      await page.keyboard.press("Escape"); await page.waitForTimeout(300);
      const esc = await page.evaluate(() => ({ open: document.querySelectorAll('#depth .dlg-short-lanes [aria-expanded="true"]').length, active: document.activeElement?.getAttribute("data-side-id"), cls: document.activeElement?.className }));
      log(esc.open === 0 && esc.active === "friday", `acc c: Escape from inside the tray closes the open row and returns focus to it (${esc.open} expanded left, focus on ${esc.active})`);
      const aria = await page.evaluate(() => { const r = document.querySelector('#depth .dlg-short-lanes .dlg-depth-entry__row[data-side-id="friday"]'); return { ex: r.getAttribute("aria-expanded"), ctl: !!r.getAttribute("aria-controls") }; });
      log(aria.ex === "false" && aria.ctl, "acc c: rows carry aria-expanded and aria-controls");
      await ctx.close();
    }
    // The clip walkthrough and every #ask answer: nothing above moves on open, only the right quotes show, and the title never leaves the thread.
    const WORDS = (s) => s.replace(/\s+/g, " ").trim();
    const view = (p) => p.evaluate(() => {
      const sc = document.querySelector("#ask .dp-study-chat__scroll");
      const entry = [...document.querySelectorAll("#ask .dlg-depth-entry")].at(-1);
      const card = entry.closest(".dp-chart-viz-card");
      const title = card.querySelector(".dp-chart-title");
      const open = entry.querySelector('.dlg-depth-entry__row[aria-expanded="true"]');
      const ctl = open && document.getElementById(open.getAttribute("aria-controls"));
      return {
        titleTop: title.getBoundingClientRect().top - sc.getBoundingClientRect().top,
        names: [...entry.querySelectorAll(".dp-clip-quote .dp-clip-quote__name")].map((n) => n.textContent),
        times: [...entry.querySelectorAll(".dp-clip-quote__time")].map((n) => n.textContent),
        texts: [...entry.querySelectorAll(".dp-clip-quote__text")].map((n) => n.textContent),
        label: entry.querySelector(".dlg-depth-entry__pager-label")?.textContent,
        note: [...entry.querySelectorAll(".dlg-depth-entry__end")].map((n) => n.textContent.trim()),
        open: entry.querySelectorAll('.dlg-depth-entry__row[aria-expanded="true"]').length,
        wired: !!ctl && ctl.contains(entry.querySelector(".dlg-depth-entry__qt, .dlg-depth-entry__sample > *")),
        prevDis: entry.querySelector("[data-acc-prev]")?.disabled, nextDis: entry.querySelector("[data-acc-next]")?.disabled,
        arrows: entry.querySelectorAll("[data-acc-prev], [data-acc-next]").length,
        over: sc.scrollWidth - sc.clientWidth,
        people: [...entry.querySelectorAll(".dlg-depth-entry__person")].map((n) => ({ t: n.innerText.replace(/\s+/g, " ").trim(), tab: n.tabIndex, cur: getComputedStyle(n).cursor, pill: n.querySelectorAll(".dlg-dur").length })),
        marked: [...entry.querySelectorAll(".dlg-depth-entry__end, .dlg-depth-entry__pager-label")].every((n) => n.getAttribute("data-copy-status") === "proposal"),
        emdash: /—/.test(card.textContent),
      };
    });
    const ask = async (page, how) => {
      const before = await page.locator("#ask .dlg-depth-entry").count();
      if (how.chip !== undefined) await page.locator("#ask .dlg-empty .dlg-suggest").nth(how.chip).click();
      else { await page.locator("#ask .dlg-ask__input").fill(how.text); await page.keyboard.press("Enter"); }
      await page.waitForFunction((n) => document.querySelectorAll("#ask .dlg-depth-entry").length > n, before, { timeout: 60000 });
      await page.waitForTimeout(1400);
    };
    const CASES = [
      { id: "split", how: { chip: 0 }, rows: [["Ana,Dev", `1${EN}2 of 225`], ["Mei,Owen", `1${EN}2 of 75`]] },
      { id: "by group", how: { chip: 1 }, rows: [["Kai,Rae", `1${EN}2 of 9`], ["Ana", "1 of 88"]] },
      { id: "ranked", how: { chip: 2 }, rows: [["Owen", "1 of 41"], ["Mei", "1 of 28"], ["", "0 of 17 in sample"], ["", "0 of 11 in sample"], ["", "0 of 8 in sample"]] },
      { id: "preference", how: { chip: 4 }, rows: [["Hannah", "1 of 118"], ["Tomas", "1 of 110"], ["", "0 of 72 in sample"]] },
    ];
    const EMPTY = "No quotes are loaded for this row in the sample study.";
    for (const w of [1440, 390]) {
      for (const c of CASES) {
        const { ctx, page } = await open(browser, "/dialogue/short", "light", w);
        await page.locator("#ask").scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
        await ask(page, c.how);
        const rows = page.locator("#ask .dlg-depth-entry").last().locator(".dlg-depth-entry__row");
        const closed = await view(page);
        log(closed.open === 0 && closed.names.length === 0, `#ask ${c.id} ${w}: every row is closed when the answer lands`);
        let allOk = true; const bad = [];
        for (let i = 0; i < c.rows.length; i++) {
          await rows.nth(i).click(); await page.waitForTimeout(900);
          const v = await view(page);
          const ok = v.names.join() === c.rows[i][0] && v.label === c.rows[i][1] && v.open === 1 && v.wired && v.titleTop >= 7.5 && v.over <= 0 && (c.rows[i][0] ? v.note.length === 0 : v.note.join() === EMPTY && v.arrows === 0) && v.marked && !v.emdash;
          if (!ok) { allOk = false; bad.push(`${i}: ${JSON.stringify({ names: v.names, label: v.label, open: v.open, wired: v.wired, top: Math.round(v.titleTop), over: v.over, note: v.note, arrows: v.arrows })}`); }
        }
        log(allOk, `#ask ${c.id} ${w}: each row opens to exactly its mapped names and label, single-open, aria-controls wired, the finding sentence stays 8px or more below the thread top, no sideways overflow${bad.length ? " | " + bad.join(" ; ") : ""}`);
        // Escape closes the open row and returns focus to it.
        await page.keyboard.press("Escape"); await page.waitForTimeout(300);
        const esc = await page.evaluate(() => ({ open: [...document.querySelectorAll("#ask .dlg-depth-entry")].at(-1).querySelectorAll('[aria-expanded="true"]').length, focus: document.activeElement?.classList.contains("dlg-depth-entry__row") }));
        log(esc.open === 0 && esc.focus, `#ask ${c.id} ${w}: Escape closes the open row and returns focus to its row`);
        if (c.id === "split") {
          await rows.nth(0).click(); await page.waitForTimeout(700);
          const n1 = await page.locator("#ask [data-acc-next]").last(); await n1.click(); await page.waitForTimeout(500);
          let v = await view(page);
          log(v.names.join() === "Kai,Rae" && v.label === `3${EN}4 of 225`, `#ask split ${w}: next shows Kai, Rae, "${v.label}"`);
          await n1.click(); await page.waitForTimeout(500);
          v = await view(page);
          log(v.names.length === 0 && v.label === "4 of 225 in sample" && v.note.join() === NOTE && v.nextDis === true && v.titleTop >= 7.5, `#ask split ${w}: end page "${v.label}" with the note, next disabled, title in view`);
        }
        if (c.id === "preference") {
          // Hannah and Tomas: MOCK-DATA 4c, times and words copied (curly apostrophes, as the other quotes).
          await rows.nth(0).click(); await page.waitForTimeout(600); const a = await view(page);
          await rows.nth(1).click(); await page.waitForTimeout(600); const b = await view(page);
          log(a.times[0] === `09:18${EN}09:35` && a.texts[0] === "I just want to know it’s here before the weekend." && b.times[0] === `12:04${EN}12:31` && b.texts[0] === "If I can send it back I’ll take the chance on a couch I haven’t sat on.", `#ask preference ${w}: Hannah 09:18${EN}09:35 and Tomas 12:04${EN}12:31 carry the MOCK-DATA 4c words`);
        }
        if (c.id === "ranked" || c.id === "by group") {
          const al = await page.evaluate(() => { const row = [...document.querySelectorAll("#ask .dlg-depth-entry__row--bar")].at(-1); const r = (e) => e.getBoundingClientRect(); const l = row.querySelector(".dlg-depth-entry__label"), t = row.querySelector(".dlg-depth-entry__track"), ch = row.querySelector(".dlg-depth-entry__chev"); return [Math.abs(r(l).left - r(t).left), Math.abs(r(ch).right - r(t).right)]; });
          log(al[0] <= 0.5 && al[1] <= 0.5, `#ask ${c.id} ${w}: label and bar track left edges, chevron and track right edges align to 0.5px (${al.map((x) => x.toFixed(2))})`);
        }
        await ctx.close();
      }
      // quotes: a flat paged tray, two at a time, no end page.
      {
        const { ctx, page } = await open(browser, "/dialogue/short", "light", w);
        await page.locator("#ask").scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
        await ask(page, { text: "What did shoppers say" });
        let v = await view(page);
        log(v.names.join() === "Ana,Dev" && v.label === `1${EN}2 of 4` && v.prevDis === true && v.nextDis === false && v.titleTop >= 7.5 && v.marked, `#ask quotes ${w}: flat tray opens at Ana, Dev, "${v.label}", previous disabled, title in view`);
        await page.locator("#ask [data-acc-next]").last().click(); await page.waitForTimeout(500);
        v = await view(page);
        log(v.names.join() === "Mei,Owen" && v.label === `3${EN}4 of 4` && v.nextDis === true && v.note.length === 0 && v.titleTop >= 7.5, `#ask quotes ${w}: next shows Mei, Owen, "${v.label}", and there is no end page (next disabled, no note)`);
        await ctx.close();
      }
      // thin: one closed row, two plain people, then the follow-up split.
      {
        const { ctx, page } = await open(browser, "/dialogue/short", "light", w);
        await page.locator("#ask").scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
        await ask(page, { chip: 3 });
        let v = await view(page);
        const row = await page.evaluate(() => { const e = document.querySelector("#ask .dlg-ask__flag .dlg-depth-entry"); return { rows: e.querySelectorAll(".dlg-depth-entry__row").length, text: e.querySelector(".dlg-depth-entry__row").innerText.replace(/\s+/g, " ").trim(), ex: e.querySelector(".dlg-depth-entry__row").getAttribute("aria-expanded"), bars: e.querySelectorAll(".dlg-depth-entry__track, .dp-chart-stack__bar").length, proposal: !!e.querySelector('.dlg-depth-entry__label[data-copy-status="proposal"]'), flag: !!document.querySelector("#ask .dlg-ask__flag .dp-low-signal") }; });
        log(row.rows === 1 && row.text === "View the 2 people 2" && row.ex === "false" && row.bars === 0 && row.proposal && row.flag, `#ask thin ${w}: under the stone flag one closed C row "${row.text}" with no bar, marked as a proposal`);
        await page.locator("#ask .dlg-ask__flag .dlg-depth-entry__row").click(); await page.waitForTimeout(900);
        v = await view(page);
        log(v.people.length === 2 && v.people[0].t === `Jen 08:15${EN}08:44` && v.people[1].t === `Noah 10:02${EN}10:20` && v.people.every((p) => p.tab === -1 && p.cur !== "pointer" && p.pill === 0) && v.names.length === 0 && v.arrows === 0 && v.note.join() === "Full transcripts for Jen and Noah are not included in this sample study." && v.marked && v.titleTop >= 7.5, `#ask thin ${w}: the 2 people are plain rows (no pill, no tab stop, no pointer) with Jen 08:15${EN}08:44 and Noah 10:02${EN}10:20, then the transcript note (the comma after the name is the shared ::after, so the DOM text has none)`);
        await page.locator("#ask .dlg-ask__flag .dlg-suggest").last().click();
        await page.waitForFunction(() => document.querySelectorAll("#ask .dlg-depth-entry__seg").length === 2, null, { timeout: 60000 }); await page.waitForTimeout(1400);
        const f = await page.evaluate(() => { const e = [...document.querySelectorAll("#ask .dlg-depth-entry")].at(-1); const bar = e.querySelector(".dp-chart-stack__bar").getBoundingClientRect(); const s = [...e.querySelectorAll(".dlg-depth-entry__seg")].map((x) => x.getBoundingClientRect().width / bar.width); const rows = [...e.querySelectorAll(".dlg-depth-entry__row")].map((r) => r.innerText.replace(/\s+/g, " ").trim()); return { s, rows, title: e.closest(".dp-chart-viz-card").querySelector(".dp-chart-title").textContent }; });
        log(f.rows.join("|") === "Read it as this Friday 88|Other 37" && Math.abs(f.s[0] - 88 / 125) < 0.02 && f.title.startsWith("88 of 125 repeat shoppers"), `#ask thin ${w}: the follow-up draws the 88 and 37 of 125 split (${f.rows.join(" | ")}; 88 segment ${(f.s[0] * 100).toFixed(1)}% of the bar)`);
        const fr = page.locator("#ask .dlg-depth-entry").last().locator(".dlg-depth-entry__row");
        await fr.nth(0).click(); await page.waitForTimeout(900); v = await view(page);
        const ok88 = v.names.join() === "Ana" && v.label === "1 of 88" && v.titleTop >= 7.5;
        await fr.nth(1).click(); await page.waitForTimeout(900); v = await view(page);
        log(ok88 && v.names.join() === "Owen" && v.label === "1 of 37" && v.open === 1 && v.titleTop >= 7.5, `#ask thin ${w}: follow-up 88 opens Ana ("1 of 88"), 37 opens Owen ("1 of 37"), title in view`);
        await ctx.close();
      }
    }
    // The chips never leave an orphan word, and the preference question is a normal fifth chip.
    for (const w of [1440, 390]) {
      const { ctx, page } = await open(browser, "/dialogue/short", "light", w);
      await page.locator("#ask").scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
      const chips = await page.$$eval("#ask .dlg-empty .dlg-suggest", (els) => els.map((e) => {
        // React renders "+ " and the question as two text nodes, so walk them all and group the words by line.
        const lines = new Map(); let all = "";
        const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
        for (let tn = walker.nextNode(); tn; tn = walker.nextNode()) {
          const text = tn.textContent; all += text; const re = /\S+/g; let m;
          while ((m = re.exec(text))) { const r = document.createRange(); r.setStart(tn, m.index); r.setEnd(tn, m.index + m[0].length); const top = Math.round(r.getBoundingClientRect().top); lines.set(top, (lines.get(top) || 0) + 1); }
        }
        return { text: all.replace(/\u00a0/g, " ").trim(), lines: [...lines.entries()].sort((x, y) => x[0] - y[0]).map((x) => x[1]) };
      }));
      log(chips.length === 5 && chips[4].text.includes("Which delivery badge most changed confidence to add to cart?"), `#ask ${w}: five chips, the fifth is the preference question (${chips.length})`);
      log(chips.every((c) => c.lines.length === 1 || c.lines[c.lines.length - 1] >= 2), `#ask ${w}: no chip ends on an orphan word (words per line: ${chips.map((c) => c.lines.join("+")).join(" | ")})`);
      await ctx.close();
    }
    // 360: nothing runs off the side with an answer open.
    {
      const { ctx, page } = await open(browser, "/dialogue/short", "light", 360);
      await page.locator("#ask").scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
      await ask(page, { chip: 2 });
      await page.locator("#ask .dlg-depth-entry").last().locator(".dlg-depth-entry__row").first().click(); await page.waitForTimeout(900);
      const o = await page.evaluate(() => ({ page: document.documentElement.scrollWidth - document.documentElement.clientWidth, thread: (() => { const sc = document.querySelector("#ask .dp-study-chat__scroll"); return sc.scrollWidth - sc.clientWidth; })(), tray: (() => { const t = document.querySelector("#ask .dlg-depth-entry__tray[data-open]").getBoundingClientRect(); const c = document.querySelector("#ask .dp-study-chat__scroll").getBoundingClientRect(); return [t.left - c.left, c.right - t.right]; })() }));
      log(o.page <= 0 && o.thread <= 0 && o.tray[0] >= 0 && o.tray[1] >= 0, `360: no horizontal overflow with a ranked row open (page ${o.page}px, thread ${o.thread}px, tray inside the thread by ${o.tray.map((x) => x.toFixed(1))})`);
      await ctx.close();
    }
    // The clip walkthrough: the finding sentence and its bar are pinned inside the card with the card's own fill; the quotes and the clip sit in the tray.
    {
      const { ctx, page } = await open(browser, "/dialogue/short", "light", 390);
      await page.evaluate(() => document.querySelector('[data-short-slot="clip"]').scrollIntoView({ block: "center" }));
      await page.waitForTimeout(600);
      const c = await page.evaluate(() => {
        const s = document.querySelector('[data-short-slot="clip"]');
        const pin = s.querySelector(".dlg-depth-pin");
        const tray = s.querySelector(".dlg-depth-entry__tray[data-open]");
        return { pin: !!pin, sticky: pin && getComputedStyle(pin).position, bg: pin && getComputedStyle(pin).backgroundColor, card: getComputedStyle(pin.closest(".dp-chart-viz-card")).backgroundColor, quoteInTray: !!tray?.querySelector(".dp-clip-quote"), clipInTray: !!tray?.querySelector(".dp-clip-quote--selected"), pager: tray?.querySelector(".dlg-depth-entry__pager-label")?.textContent, titleInPin: !!pin.querySelector(".dp-chart-title"), barInPin: !!pin.querySelector(".dp-chart-stack__bar"), stickyBand: s.querySelectorAll(".dlg-clip-sticky").length };
      });
      log(c.pin && c.sticky === "sticky" && c.bg === c.card && c.titleInPin && c.barInPin && c.quoteInTray && c.clipInTray && c.stickyBand === 0 && c.pager === `1${EN}2 of 225`, `390 clip poster: the finding sentence and bar are one sticky header on the card's own fill (${c.bg}), Ana and her open clip sit inside the tray with "${c.pager}" (no separate sticky band)`);
      await ctx.close();
    }
    // The ask thread's top edge fades once scrolled, so a bubble never runs hard under the subtitle.
    {
      const { ctx, page } = await open(browser, "/dialogue/short", "light", 1440);
      await page.locator("#ask").scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
      await ask(page, { chip: 2 });
      await page.locator("#ask .dlg-depth-entry").last().locator(".dlg-depth-entry__row").first().click(); await page.waitForTimeout(900);
      const m = await page.evaluate(() => { const sc = document.querySelector("#ask .dp-study-chat__scroll"); const cs = getComputedStyle(sc); return { st: sc.scrollTop, attr: sc.hasAttribute("data-scrolled"), mask: cs.maskImage || cs.webkitMaskImage }; });
      log(m.st > 0 && m.attr && /linear-gradient/.test(m.mask), `#ask: once the thread is scrolled (${Math.round(m.st)}px) its top edge is masked (${m.mask.slice(0, 40)}...)`);
      await ctx.close();
    }
  }
  // (o) Round 1214 part 1: the preference question is a normal fifth #ask chip (the ?charts=4 flag is gone); the four-charts placeholder block was removed in part 2 (see (q)).
  {
    const PREF_Q = "Which delivery badge most changed confidence to add to cart?";
    for (const route of ["/dialogue", "/dialogue/short"]) {
      for (const w of [1440, 390]) {
        const { ctx, page } = await open(browser, route, "light", w);
        await page.locator("#ask").scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
        const chips = await page.$$eval("#ask .dlg-empty .dlg-suggest", (els) => els.map((e) => e.textContent));
        log(chips.length === 5 && chips[4].includes(PREF_Q), `${route} ${w}: default #ask has five chips, the fifth is the preference question (${chips.length})`);
        await ctx.close();
      }
    }
    // Preference bars are drawn like the ranked answer's: same fill, nothing at rest (no outline, shadow or border).
    for (const w of [1440, 390]) {
      const bars = (page) => page.evaluate(() => [...document.querySelectorAll("#ask .dlg-depth-entry__fill")].map((e) => { const c = getComputedStyle(e); return { bg: c.backgroundColor, ol: c.outlineStyle === "none" || parseFloat(c.outlineWidth) === 0, sh: c.boxShadow === "none", bd: parseFloat(c.borderTopWidth) === 0 }; }));
      const a = await open(browser, "/dialogue/short", "light", w);
      await a.page.locator("#ask").scrollIntoViewIfNeeded(); await a.page.waitForTimeout(600);
      await a.page.locator("#ask .dlg-ask__input").fill("What did shoppers ask for after checkout"); await a.page.keyboard.press("Enter");
      await a.page.waitForFunction(() => document.querySelectorAll("#ask .dlg-depth-entry__row--bar").length === 5, null, { timeout: 60000 }); await a.page.mouse.move(0, 0); await a.page.waitForTimeout(1200);
      const rk = await bars(a.page); await a.ctx.close();
      const c4 = await open(browser, "/dialogue/short", "light", w);
      await c4.page.locator("#ask").scrollIntoViewIfNeeded(); await c4.page.waitForTimeout(600);
      await c4.page.locator("#ask .dlg-empty .dlg-suggest").nth(4).click();
      await c4.page.waitForFunction(() => document.querySelectorAll("#ask .dlg-depth-entry__row--bar").length === 3, null, { timeout: 60000 }); await c4.page.mouse.move(0, 0); await c4.page.waitForTimeout(1200);
      const pf = await bars(c4.page); await c4.ctx.close();
      log(pf.length === 3 && pf.every((b) => b.bg === rk[0].bg && b.ol && b.sh && b.bd) && rk.every((b) => b.ol && b.sh && b.bd), `${w}: preference bars share the ranked answer's fill (${pf[0]?.bg} vs ${rk[0]?.bg}) with no outline, shadow or border at rest`);
    }
    for (const w of [1440, 390]) {
      for (const how of ["chip", "typed", "typed-keyword"]) {
        const { ctx, page } = await open(browser, "/dialogue/short", "light", w);
        await page.locator("#ask").scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
        if (how === "chip") await page.locator("#ask .dlg-empty .dlg-suggest").nth(4).click();
        else { await page.locator("#ask .dlg-ask__input").fill(how === "typed" ? PREF_Q : "Which badge do shoppers prefer"); await page.keyboard.press("Enter"); }
        await page.waitForFunction(() => document.querySelectorAll("#ask .dlg-depth-entry__row--bar").length === 3, null, { timeout: 60000 }).catch(() => {});
        await page.waitForTimeout(800);
        const r = await page.evaluate(() => {
          const card = document.querySelector("#ask .dp-chart-viz-card");
          return { rows: document.querySelectorAll("#ask .dlg-depth-entry__row--bar").length, nums: (card.textContent.match(/\d+/g) || []), values: [...document.querySelectorAll("#ask .dlg-depth-entry__count")].map((e) => e.textContent.trim()), buttons: [...document.querySelectorAll("#ask .dlg-depth-entry__row--bar")].every((e) => e.tagName === "BUTTON") };
        });
        log(r.rows === 3 && r.buttons && r.values.join("|") === "118 of 300|110 of 300|72 of 300", `${w} ${how}: preference rows are buttons and read ${r.values.join(", ")} in that order (${r.rows} rows)`);
        log(r.nums.every((n) => ["118", "110", "72", "300", "30", "50"].includes(n)), `${w} ${how}: no other numbers in the chart card (30 and 50 are in the existing badge names) (${r.nums.join(",")})`);
        await ctx.close();
      }
      const { ctx, page } = await open(browser, "/dialogue/short?charts=4", "light", w);
      await page.locator("#ask").scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
      const five = await page.locator("#ask .dlg-empty .dlg-suggest").count();
      await page.locator("#ask .dlg-ask__input").fill("How do shoppers read the badge"); await page.keyboard.press("Enter");
      await page.waitForSelector("#ask .dlg-depth-entry", { timeout: 60000 }); await page.waitForTimeout(800);
      const split = await page.evaluate(() => ({ title: document.querySelector("#ask .dp-chart-title")?.textContent, bars: document.querySelectorAll("#ask .dlg-depth-entry__row--bar").length, segs: document.querySelectorAll("#ask .dlg-depth-entry__seg").length }));
      log(/225 of 300/.test(split.title || "") && split.bars === 0 && split.segs === 2 && five === 5, `${w}: "How do shoppers read the badge" still routes to the Friday split ("${split.title}"), and ?charts=4 changes nothing (${five} chips)`);
      await ctx.close();
    }
  }
  // (q) Round 1214 part 2: the page structure, on /dialogue and /dialogue/short at 1440 and 390 (and 360 for overflow).
  {
    const IDS = ["problem", "research", "solution", "counts", "depth", "charts", "ask", "learnings", "takeaway"];
    const TOC = ["Problem", "Research", "Solution", "Decision 1: Counts", "Decision 2: Depth", "Decision 3: Charts", "Interactive demo", "Learnings"];
    // Strings that were already on the site and so carry no proposal mark (COPY.md "keep"): everything else in the prose must sit inside data-copy-status="proposal".
    const KEPT = new Set([
      "Interactive insights for UX research teams", "Dialogue runs AI-moderated interviews, and each study gets a chat. I redesigned its answer so a research team can move fast on an insight and still check the people behind it.",
      "Role", "Timeline", "Scope", "Product designer (contract)", "Dec 2025 to Mar 2026", "Product design", "Prototyping in code",
      "Teams needed answers fast, and the detail got lost", "Every claim leads with how many, and both sides open", "Shipped", "Concept", "Charts count people out of their own group",
      "Says “many” but gives no number", "Table answers a different question", "Raw markdown, hard to scan", "Quotes aren’t tied to any claim",
      "The chat before: themes in prose, with no count and no way back to a person. Recreated with invented data.",
      "Fast and deep can share one answer when depth waits for a tap", "Back",
    ]);
    for (const route of ["/dialogue", "/dialogue/short"]) {
      for (const w of [1440, 390]) {
        const tag = `${route} ${w}`;
        const { ctx, page } = await open(browser, route, "light", w);
        await page.evaluate(async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 80)); } window.scrollTo(0, 0); });
        await page.waitForTimeout(600);
        const r = await page.evaluate(([kept]) => {
          const K = new Set(kept);
          const norm = (t) => t.replace(/\s+/g, " ").trim();
          const content = document.querySelector(".cs-content");
          const secs = [...document.querySelectorAll(".dlg-short article > section, .dlg-short article > .dialogue-cs-section")].map((e) => e.id);
          const tocBtns = [...document.querySelectorAll('.cs-aside nav[aria-label="Table of contents"] button')].map((b) => norm(b.textContent));
          const kick = IDS_ => IDS_.map((id) => norm(document.querySelector(`#${id} .cs-kicker`)?.textContent || ""));
          const heads = [...content.querySelectorAll("h1, h2, h3, h4, h5, h6")].filter((h) => !h.closest(".dialogue-product-root, .dlg-short-ask")).map((h) => +h.tagName[1]);
          let skipped = 0; heads.forEach((l, i) => { if (i > 0 && l - heads[i - 1] > 1) skipped++; });
          const body = content.innerText;
          const SKIP = ".dialogue-product-root, .dialogue-rachel-frame, [data-short-slot], .dlg-fig-note, .cs-pager, .dlg-short-ask, .dlg-short-viz, svg, script, style"; // .dlg-short-viz: the four approved pairs (ShortDataViz), unchanged copy
          const loose = [];
          const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            const t = norm(n.textContent);
            if (!t || n.parentElement.closest(SKIP) || n.parentElement.closest('[data-copy-status="proposal"]')) continue;
            if (n.parentElement.closest(".dlg-short-notes") && K.has(t)) continue;
            if (!K.has(t)) loose.push(t);
          }
          const ids = (sel) => [...document.querySelectorAll(sel)].length;
          const cap = [...document.querySelectorAll("#problem .cs-caption")].map((c) => ({ shown: getComputedStyle(c).display !== "none", text: norm(c.textContent) }));
          const notes = document.querySelector(".dlg-short-notes");
          const beats = [...document.querySelectorAll("#problem .dlg-short-beat")].map((e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, w: b.width }; });
          const tiles = [...document.querySelectorAll("#learnings .dlg-short-tile")].map((e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, bg: getComputedStyle(e).backgroundColor, n: getComputedStyle(e, "::before").content }; });
          const ch = (el) => { const d = document.createElement("div"); d.style.cssText = "position:absolute;visibility:hidden;width:65ch"; el.appendChild(d); const w = d.getBoundingClientRect().width; d.remove(); return w; };
          const proseWide = [...content.querySelectorAll("article .cs-prose, article .cs-caption, article .dlg-short-line")].filter((e) => !e.closest(".dialogue-product-root")).filter((e) => e.getBoundingClientRect().width > ch(e) + 1).map((e) => norm(e.textContent).slice(0, 40));
          const figs = [...document.querySelectorAll("article .cs-figure")].map((f) => Math.round(f.getBoundingClientRect().width)).filter((x) => x > 641);
          const gap = (a, b) => { const x = document.querySelector(a), y = document.querySelector(b); return x && y ? Math.round((y.getBoundingClientRect().top - x.getBoundingClientRect().bottom) * 10) / 10 : null; };
          const gapLast = (a, b) => { const x = [...document.querySelectorAll(a)].at(-1), y = [...document.querySelectorAll(b)].at(-1); return x && y ? Math.round((y.getBoundingClientRect().top - x.getBoundingClientRect().bottom) * 10) / 10 : null; };
          return {
            secs, tocBtns, kick: kick(["problem", "research", "solution", "counts", "depth", "charts", "ask", "learnings"]), h1: heads.filter((l) => l === 1).length, heads, skipped,
            ph: /\[placeholder\]|\[ask Mudit\]/i.test(content.textContent), em: /—/.test(body), loose,
            pager: document.querySelectorAll("nav.cs-pager").length, pagerAfter: !!(document.querySelector("article")?.compareDocumentPosition(document.querySelector("nav.cs-pager")) & 4),
            removed: ["#iterations", "#levels", "#clips", "#depth-entry", "#data-viz", ".dlg-four", ".dlg-iter", ".dlg-trial__point", ".dlg-short-cap--phone", ".dlg-short-trial", "[data-ask-mudit]", "[data-ask-card]"].filter((q) => document.querySelector(q)),
            ids: ids("[id=iterations],[id=levels],[id=clips],[id=depth-entry],[id=data-viz]"),
            cap, notesShown: notes ? getComputedStyle(notes).display !== "none" : false, noteItems: notes ? notes.querySelectorAll("li").length : 0, gutterNotes: document.querySelectorAll("#problem .dlg-fig-note").length,
            beats, tiles, tileCols: getComputedStyle(document.querySelector(".dlg-short-tiles")).gridTemplateColumns.split(" ").length, proseWide, figs,
            gHeadBody: gap("#research .cs-claim-h2", "#research .cs-prose"), gSub: gap("#counts .cs-prose", "#counts .cs-rule-head"), gHeadLine: gap("#counts .cs-rule-head", "#counts .dlg-short-line"),
            gFigCap: gapLast("#charts .cs-figure", "#charts .cs-caption"), gLineFig: gap("#depth .dlg-short-line:last-of-type", "#depth .dlg-short-lanes"),
            over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            well: getComputedStyle(document.querySelector(".dlg-short-tile")).backgroundColor,
          };
        }, [[...KEPT]]);
        log(r.secs.join() === IDS.join(), `${tag}: section ids in order ${IDS.join(", ")} (${r.secs.join(", ")})`);
        log(r.ids === 0 && r.removed.length === 0, `${tag}: the old sections and boxes are gone (#iterations, #levels, #clips, #depth-entry, #data-viz, four-charts, iterations, trial, phone caption, ask-Mudit): still found ${r.removed.join(" ") || "none"}`);
        log(r.kick.join() === TOC.join(), `${tag}: every section kicker is its TOC label (${r.kick.join(" | ")})`);
        if (w === 1440) {
          log(r.tocBtns.join() === TOC.join(), `${tag}: TOC items equal the sections, in order (${r.tocBtns.join(" | ")})`);
        } else {
          log(r.tocBtns.length === 0, `${tag}: the sticky TOC is not drawn at ${w} (mobile keeps the back control only, ${r.tocBtns.length} items)`);
        }
        log(!r.ph, `${tag}: no "[placeholder]" and no "[ask Mudit]" text on the page`);
        log(!r.em, `${tag}: no em dash in the page text`);
        log(r.loose.length === 0, `${tag}: every new string sits inside data-copy-status="proposal" (${r.loose.length} loose: ${r.loose.slice(0, 5).join(" | ")})`);
        log(r.pager === 1 && r.pagerAfter, `${tag}: the case study pager is present, after the article (${r.pager})`);
        log(r.h1 === 1 && r.skipped === 0, `${tag}: one h1 and no skipped heading level (levels ${r.heads.join("")})`);
        log(r.over <= 0, `${tag}: no horizontal overflow (${r.over}px)`);
        log(r.figs.length === 0, `${tag}: body figures keep the 640 lock (${r.figs.join(", ") || "none wider"})`);
        log(r.proseWide.length === 0, `${tag}: body text, lines and captions are 65ch at most (${r.proseWide.join(" | ") || "none wider"})`);
        log(r.cap.length === 1 && r.cap[0].shown, `${tag}: the Before caption is the one wide caption at every width (${r.cap.length} caption, shown ${r.cap[0]?.shown})`);
        log(r.beats.length === 2 && (w === 1440 ? Math.abs(r.beats[0].t - r.beats[1].t) < 1 && r.beats[1].l > r.beats[0].l + 100 : Math.abs(r.beats[0].l - r.beats[1].l) < 1 && r.beats[1].t > r.beats[0].t), `${tag}: Goal and Challenge are ${w === 1440 ? "side by side" : "stacked"} (${JSON.stringify(r.beats.map((b) => [Math.round(b.l), Math.round(b.t)]))})`);
        log(r.noteItems === 4 && r.notesShown === (w <= 600) && (w <= 600 ? r.gutterNotes === 0 : r.gutterNotes === 4), `${tag}: the four Before notes are ${w <= 600 ? "a list under the figure and no gutter notes" : "gutter notes, and the list is hidden"} (list ${r.notesShown}, gutter ${r.gutterNotes})`);
        log(r.tiles.length === 4 && r.tiles.every((t, i) => /counter\(/.test(t.n) || t.n === `"${i + 1}"`) && r.tileCols === (w === 1440 ? 2 : 1), `${tag}: four numbered measuring tiles by CSS counter (${r.tiles.map((t) => t.n).join(" ")}), ${r.tileCols} column${r.tileCols === 1 ? "" : "s"}`);
        if (w === 1440) log(r.tiles[0].t === r.tiles[1].t && r.tiles[2].t > r.tiles[0].t && r.tiles[0].l === r.tiles[2].l, `${tag}: the tiles are 2 x 2`);
        else log(r.tiles.every((t) => t.l === r.tiles[0].l), `${tag}: the tiles stack in one column`);
        log(r.gHeadBody === 16 && r.gFigCap === 16 && r.gHeadLine === 16 && r.gSub === (w === 1440 ? 48 : 32), `${tag}: rhythm, h2 to body ${r.gHeadBody}, h3 to line ${r.gHeadLine}, figure to caption ${r.gFigCap} (16 each), sub-decision ${r.gSub} (${w === 1440 ? 48 : 32})`);
        if (w === 1440) {
          const tv = await page.evaluate(() => {
            const aside = document.querySelector(".cs-aside").getBoundingClientRect(); const content = document.querySelector(".cs-content").getBoundingClientRect();
            return [...document.querySelectorAll('.cs-aside nav button')].map((b) => { const q = b.getBoundingClientRect(); return { h: Math.round(q.height), r: q.right, aside: aside.right, content: content.left }; });
          });
          log(tv.every((b) => b.h <= 22 && b.r <= b.aside && b.r <= b.content - 8), `${tag}: TOC labels stay on one line and clear the content (${tv.map((b) => b.h).join(",")}px high, widest right edge ${Math.max(...tv.map((b) => b.r))} vs content ${tv[0].content})`);
          // The TOC follows the page: scrolling a section to the top makes its label the active one.
          for (const [id, label] of [["research", "Research"], ["depth", "Decision 2: Depth"], ["learnings", "Learnings"]]) {
            await page.evaluate((i) => document.getElementById(i).scrollIntoView({ behavior: "instant" }), id); await page.waitForTimeout(1200);
            const act = await page.evaluate(() => [...document.querySelectorAll('.cs-aside nav button')].filter((b) => parseFloat(getComputedStyle(b).fontWeight) >= 500).map((b) => b.textContent.trim()));
            log(act.join() === label, `${tag}: with #${id} at the top the active TOC item is "${label}" (${act.join()})`);
          }
        }
        await ctx.close();
      }
    }
    // The TOC at 1280 and 1200 (the narrowest width with a sidebar): no label wraps or runs into the content. At 1024 the sidebar is hidden and the back control stays.
    for (const w of [1280, 1200, 1024]) {
      const { ctx, page } = await open(browser, "/dialogue", "light", w);
      const tv = await page.evaluate(() => {
        const aside = document.querySelector(".cs-aside"); const content = document.querySelector(".cs-content").getBoundingClientRect();
        const shown = getComputedStyle(aside).display !== "none";
        return { shown, back: !!document.querySelector(".cs-mobile-back a"), items: shown ? [...aside.querySelectorAll("nav button")].map((b) => { const q = b.getBoundingClientRect(); return { h: Math.round(q.height), r: q.right, content: content.left }; }) : [] };
      });
      if (w >= 1200) log(tv.shown && tv.items.length === 8 && tv.items.every((b) => b.h <= 22 && b.r <= b.content - 8), `/dialogue ${w}: the 8 TOC labels are one line each and clear the content (${tv.items.map((b) => b.h).join(",")}px; right edge ${Math.max(...tv.items.map((b) => b.r)).toFixed(0)} vs content ${tv.items[0]?.content.toFixed(0)})`);
      else log(!tv.shown && tv.back, `/dialogue ${w}: the sidebar is hidden and the back control stays (${tv.shown}, ${tv.back})`);
      await ctx.close();
    }
    for (const w of [390, 360]) {
      const { ctx, page } = await open(browser, "/dialogue", "light", w);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      log(over <= 0, `/dialogue ${w}: no horizontal overflow (${over}px)`);
      await ctx.close();
    }
    // Dark mode reads: the tiles, the head and the notes keep readable ink on their grounds.
    {
      const { ctx, page } = await open(browser, "/dialogue", "dark", 1440);
      const r = await page.evaluate(() => { const t = document.querySelector(".dlg-short-tile"); return { bg: getComputedStyle(t).backgroundColor, fg: getComputedStyle(t).color, num: getComputedStyle(t, "::before").color }; });
      const bg = parseColor(r.bg).rgb;
      log(ratio(parseColor(r.fg).rgb, bg) >= 4.5 && ratio(parseColor(r.num).rgb, bg) >= 4.5, `dark: the measuring tiles are 4.5:1 for text and number (${ratio(parseColor(r.fg).rgb, bg).toFixed(2)}, ${ratio(parseColor(r.num).rgb, bg).toFixed(2)})`);
      await ctx.close();
    }
  }
  // (r) Round 1214 part 2 (Mudit, Dec 14, TASTE line 85): Palette 1 is the official chart palette. No chart bar, segment, swatch or track on /dialogue, /dialogue/short or /dialogue/flows may draw a retired fill
  // (ramp B #B43F7F #D392AB #D5B3BE, the Wide steps #E892BB #CE689D, the ramp C teal #005D5D #9EF0F0). Computed styles, 1440 and 390, light and dark, at rest and after each #ask answer. No exceptions; images are not swept.
  const R_JSON = JSON.stringify(RETIRED);
  const sweepFills = (page, root) => page.evaluate(`(${sweepRetiredFills.toString()})(document.querySelector(${JSON.stringify(root)}), ${R_JSON})`);
  const sweepCherryAt = (page, root) => page.evaluate(`(${sweepCherry.toString()})(document.querySelector(${JSON.stringify(root)}), ${R_JSON})`);
  const settleScroll = async (page) => {
    await page.evaluate(async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 90)); } window.scrollTo(0, 0); });
    await page.mouse.move(0, 0); await page.waitForTimeout(700);
  };
  {
    const FLOWS = ["hero", "side", "clip", "every", "picker", "toggles", "thin", "before"];
    for (const theme of ["light", "dark"]) await Promise.all([1440, 390].map(async (w) => {
      for (const [route, root] of [["/dialogue", ".cs-content"], ["/dialogue/short", ".cs-content"], ["/dialogue/flows", "main"]]) {
        const { ctx, page } = await open(browser, route, theme, w);
        await settleScroll(page);
        const hits = await sweepFills(page, root);
        log(hits.length === 0, `${route} ${w} ${theme}: no chart fill is a retired colour at rest (${hits.length}${hits.length ? ": " + hits.slice(0, 4).map((h) => `${h.el} ${h.prop} ${h.color}`).join("; ") : ""})`);
        if (route === "/dialogue/flows") {
          for (const f of FLOWS) {
            await page.goto(`${base}/dialogue/flows?flow=${f}`, { waitUntil: "load", timeout: 90000 }); await page.waitForTimeout(800);
            await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
            let bad = [];
            for (const ms of [400, 2500, 5000]) { await page.waitForTimeout(ms === 400 ? 400 : 2100); bad = bad.concat(await sweepFills(page, "main")); }
            log(bad.length === 0, `/dialogue/flows?flow=${f} ${w} ${theme}: no retired chart fill while the flow plays (${bad.length}${bad.length ? ": " + bad.slice(0, 3).map((h) => `${h.el} ${h.prop} ${h.color}`).join("; ") : ""})`);
          }
        }
        await ctx.close();
      }
      // #ask: the chart marks of each answer type, and with its first row open.
      const { ctx, page } = await open(browser, "/dialogue/short", theme, w);
      await page.locator("#ask").scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
      for (const i of [0, 1, 2, 3, 4]) {
        if (i > 0) { await page.reload({ waitUntil: "load" }); await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme); await page.locator("#ask").scrollIntoViewIfNeeded(); await page.waitForTimeout(450); }
        await page.locator("#ask .dlg-empty .dlg-suggest").nth(i).click();
        await page.waitForSelector("#ask .dp-chart-viz-card, #ask .dp-low-signal", { timeout: 60000 }); await page.waitForTimeout(2500);
        let hits = await sweepFills(page, "#ask");
        const row = page.locator("#ask .dlg-depth-entry__row").first();
        if (await row.count()) { await row.click(); await page.waitForTimeout(600); hits = hits.concat(await sweepFills(page, "#ask")); }
        await page.mouse.move(0, 0);
        log(hits.length === 0, `/dialogue/short ${w} ${theme}: #ask chip ${i + 1} answer draws no retired chart fill, closed and open (${hits.length}${hits.length ? ": " + hits.slice(0, 3).map((h) => `${h.el} ${h.prop} ${h.color}`).join("; ") : ""})`);
      }
      await ctx.close();
    }));
  }
  // (s) Round 1214 part 2, item 7: no cherry is left in live UI on /dialogue and /dialogue/short. Every visible element's colour, background, border, outline, text decoration, box-shadow, fill and stroke,
  // plus ::before and ::after, at rest, light and dark, 1440 and 390. Nothing is exempt. (Focus rings that use --dp-brand are not drawn at rest, so they are not seen here: BUILD.md lists them.)
  {
    for (const route of ["/dialogue", "/dialogue/short"]) for (const theme of ["light", "dark"]) await Promise.all([1440, 390].map(async (w) => {
      const { ctx, page } = await open(browser, route, theme, w);
      await settleScroll(page);
      const hits = await sweepCherryAt(page, ".cs-content");
      log(hits.length === 0, `${route} ${w} ${theme}: no cherry in live UI at rest (${hits.length}${hits.length ? ": " + hits.slice(0, 5).map((h) => `${h.el} ${h.prop} ${h.color}`).join("; ") : ""})`);
      await ctx.close();
    }));
    // The Before figure's "Many found" mark is muted ink through a token: 3:1 or better on the panel, light and dark, same thickness and offset, and the callout leader still lands on it.
    for (const theme of ["light", "dark"]) {
      const { ctx, page } = await open(browser, "/dialogue", theme, 1440);
      await page.locator("#problem .dlg-short-before").scrollIntoViewIfNeeded(); await page.waitForTimeout(1200);
      const m = await page.evaluate(() => {
        const mark = document.querySelector("#problem .dlg-mark"); const cs = getComputedStyle(mark);
        const panel = document.querySelector("#problem .dlg-live-still__panel");
        const note = document.querySelector('#problem .dlg-fig-note'); const lead = note?.querySelector(".dlg-fig-note__leader")?.getBoundingClientRect();
        const mr = mark.getBoundingClientRect();
        return { img: cs.backgroundImage, size: cs.backgroundSize, pos: cs.backgroundPosition, on: mark.hasAttribute("data-on"), panelBg: (() => { for (let e = mark; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; const m = c.match(/rgba?\(([^)]*)\)/); if (m && (m[1].split(/[ ,\/]+/)[3] ?? "1") !== "0") return c; } return "rgb(255, 255, 255)"; })(), leaderY: lead ? lead.top + lead.height / 2 : null, markTop: mr.top, markBottom: mr.bottom, src: [...document.styleSheets].length };
      });
      const rgb = m.img.match(/rgb\((\d+), (\d+), (\d+)\)/)?.slice(1, 4).map(Number);
      const bg = parseColor(m.panelBg);
      const ground = bg.rgb; // the nearest opaque background behind the mark (the product panel)
      log(!!rgb && !same(rgb, CHERRY) && ratio(rgb, ground) >= 3 && /100% 2px/.test(m.size) && m.pos.endsWith("100%"), `${theme}: the "Many found" mark is muted ink ${rgb}, ${ratio(rgb, ground).toFixed(2)}:1 on the panel (3:1 or better), 2px thick at the bottom, drawn in (size ${m.size}, position ${m.pos})`);
      await ctx.close();
    }
    {
      const css = readFileSync(new URL("../components/dialogue/product/dialogue-product.css", import.meta.url), "utf8");
      const line = css.split("\n").find((l) => l.startsWith(".dlg-mark {")) || "";
      log(/var\(--dp-muted\)/.test(line) && !/#[0-9a-fA-F]{3,6}|--dp-brand/.test(line), `the .dlg-mark rule takes its colour from the semantic token --dp-muted, no hex and no cherry (${line.slice(0, 110)})`);
    }
  }
  // (t) Self-test of the sweeps: each one must fire on a planted retired fill, on a cherry tint, on a ::before cherry and on a teal bar, and stay silent on Palette 1 and ink. A sweep that cannot fail proves nothing.
  {
    const { ctx, page } = await open(browser, "/dialogue", "light", 1440);
    const before = { f: (await sweepFills(page, ".cs-content")).length, c: (await sweepCherryAt(page, ".cs-content")).length };
    await page.evaluate(() => {
      const host = document.querySelector("#problem"); const add = (cls, css, text = "") => { const d = document.createElement("div"); d.className = cls; d.style.cssText = `width:30px;height:12px;${css}`; d.textContent = text; d.setAttribute("data-selftest", ""); host.appendChild(d); };
      add("dp-chart-stack__seg", "background:#B43F7F"); add("dp-chart-bars__bar", "background:#D392AB"); add("dp-chart-bars__track", "background:#D5B3BE"); add("dlg-dx-denom__bar", "background:#E892BB");
      add("dp-chart-stack__swatch", "background:#CE689D"); add("dp-chart-cols__bar", "background:#005D5D");
      add("zz-tint", "color:color-mix(in srgb, #b43f7f 40%, white)", "x"); add("zz-shadow", "box-shadow:0 0 0 2px #D392AB"); add("zz-border", "border:2px solid #b43f7f");
      const s = document.createElement("style"); s.setAttribute("data-selftest", ""); s.textContent = ".zz-before::before{content:'';display:block;width:10px;height:10px;background:#b43f7f}"; document.head.appendChild(s); add("zz-before", "");
      add("dp-chart-stack__seg", "background:#5c88c1"); add("dp-chart-stack__seg", "background:#b6734d"); add("zz-ink", "color:#1c1917;background:#f1eeea");
    });
    const f = await sweepFills(page, ".cs-content"); const c = await sweepCherryAt(page, ".cs-content");
    log(f.length - before.f === 6, `self-test: the retired-fill sweep fires on all six planted bars, swatches and tracks (${f.length - before.f} of 6) and not on Palette 1 or ink`);
    log(c.length - before.c >= 10 && ["zz-tint", "zz-shadow", "zz-border", "zz-before"].every((k) => c.some((h) => h.el.includes(k))), `self-test: the cherry sweep fires on the planted fills, a cherry tint, a box-shadow, a border and a ::before (${c.length - before.c} hits) and stays silent on Palette 1 and ink`);
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(`\ncheck:dialogue-s2 ${fails.length ? "FAILED" : "OK"}: ${fails.length} fail, ${warns.length} warn`);
process.exit(fails.length ? 1 : 0);
