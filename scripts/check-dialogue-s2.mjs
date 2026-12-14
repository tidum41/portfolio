#!/usr/bin/env node
// Sprint option gate, one runtime script. Run on a local build:
//   npm run check:dialogue-sprints -- http://localhost:3207   (check:dialogue-s2 is the same script)
// Round 1213: /dialogue renders the short case study with palette 1 as the default. The short page does not read the ?s2, ?s3, ?s4, ?s5, ?s6 or ?s8 switches, so only the default-page assertions remain.
// (a) the default page: data-pal="1", kept 225 segment is palette 1 series 1  (b) default palette 1: marks 3:1 on their track, no cherry
// (e) keyboard path on the kept trial  (f) sprint 3 defaults  (g) sprint 4 figure notes on the Problem still
// (m) round 1213 part 2: the hero, side and clip walkthroughs expand with the lane-row accordion, never an underlined open side; the underline trial is marked Dropped
// (n) round 1213 part 4: ?acc=a|b|c, the accordion options. Default has no data-acc and the approved DOM; b and c have the faint chevron, the open tray, the live "+N more" / pager. The parse is off in production.
// (p) round 1213 part 6: #iterations strip, five cards, twelve [ask Mudit] items, copy and overflow rules
// (k) sprint 8: the default ends on the h2 alone  (l) sprint 9: at 360 and 1920 no sideways scroll and body figures keep the 640 lock
import { chromium } from "playwright";
import { readFileSync } from "node:fs";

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
const SCOPE = '#levels [data-annotate="dialogue-trial/root"], #counts .cs-figure, #data-viz .cs-figure';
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
  await page.goto(base + path, { waitUntil: "networkidle", timeout: 90000 });
  await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
  await page.waitForTimeout(800);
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
    const seg = parseColor(await page.$eval('#levels [data-annotate="dialogue-trial/root"] .dp-chart-stack__seg[data-index="0"]', (el) => getComputedStyle(el).backgroundColor)).rgb;
    log(same(seg, PAL1_SERIES1) && !same(seg, CHERRY), `default: kept 225 segment is palette 1 series 1 ${PAL1_SERIES1} and not cherry (${seg})`);
    // TASTE 2026-11-23: a closed claim is dotted ink. An open claim is solid (dialogue-product.css .dlg-trial__point[aria-expanded="true"], unchanged since eab56f0).
    const closed = await page.$eval('#levels .dlg-trial__point[data-target="trial-asks"]', (el) => [el.getAttribute("aria-expanded"), getComputedStyle(el).textDecorationStyle]);
    log(closed[0] === "false" && closed[1] === "dotted", `default: closed claim underline is dotted (${closed})`);
    const opened = await page.$eval('#levels .dlg-trial__point[data-target="trial-count"]', (el) => [el.getAttribute("aria-expanded"), getComputedStyle(el).textDecorationStyle]);
    log(opened[0] === "true" && opened[1] === "solid", `default: open claim underline is solid (${opened})`);
    const more = await page.$eval("#levels .dlg-trial__more", (el) => el.textContent.trim());
    log(/^\+\d+ more who read it as this Friday$/.test(more), `default: kept C +N line "${more}"`);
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
  // (e) Keyboard: claim to people to clip, Escape closes the innermost level and focus returns to what opened it.
  {
    const { ctx, page } = await open(browser, "/dialogue");
    const count = '#levels .dlg-trial__point[data-target="trial-count"]';
    const asks = '#levels .dlg-trial__point[data-target="trial-asks"]';
    const ana = '#levels [data-annotate="dialogue-trial/root"] .dp-clip-quote[role="button"]';
    const exp = (sel) => page.$eval(sel, (el) => el.getAttribute("aria-expanded"));
    const active = () => page.evaluate(() => document.activeElement?.getAttribute("data-target") || document.activeElement?.className || "");
    await page.focus(count);
    const ctrl = await page.$eval(count, (el) => el.getAttribute("aria-controls"));
    log((await exp(count)) === "true" && !!ctrl && (await page.evaluate((id) => !!document.getElementById(id), ctrl)), "count claim: aria-expanded true and aria-controls resolves");
    await page.focus(ana); await page.keyboard.press("Enter"); await page.waitForTimeout(700);
    log((await page.$eval(ana, (el) => el.getAttribute("aria-pressed"))) === "true", "Enter on Ana opens her clip");
    await page.keyboard.press("Escape"); await page.waitForTimeout(700);
    log((await page.$eval(ana, (el) => el.getAttribute("aria-pressed"))) === "false" && (await exp(count)) === "true" && (await active()).includes("quote-ana"), "Escape in the clip closes the clip, focus stays on Ana, count stays open");
    await page.keyboard.press("Escape"); await page.waitForTimeout(700);
    log((await exp(count)) === "false" && (await active()) === "trial-count", "Escape again closes the count and focus returns to the claim");
    await page.keyboard.press("Enter"); await page.waitForTimeout(700);
    log((await exp(count)) === "true", "Enter on the claim reopens the count");
    await page.focus(asks); await page.keyboard.press("Enter"); await page.waitForTimeout(700);
    await page.keyboard.press("Escape"); await page.waitForTimeout(700);
    log((await exp(asks)) === "false" && (await active()) === "trial-asks", "Escape on the asks claim closes it and keeps focus on the claim");
    await ctx.close();
  }
  // (f) Sprint 3: the default page (the ?s3 options are not read by the short page).
  {
    let { ctx, page } = await open(browser, "/dialogue");
    const d = await page.evaluate(() => ({
      s3: document.querySelector(".dialogue-case-study")?.getAttribute("data-s3"),
      rules: document.querySelectorAll(".cs-rule-head").length,
      h2: document.querySelector("#levels .cs-claim-h2")?.textContent.replace(/\s+/g, " ").trim(),
      lede: !!document.querySelector(".cs-hero-header")?.textContent.includes("Dialogue runs AI-moderated interviews"),
      carbon: /Carbon[^.]{0,80}counts people out of their own group/.test(document.querySelector("#data-viz")?.textContent || ""),
      final: document.body.textContent.includes("The final answer"),
    }));
    log(d.s3 === null && d.rules === 0, `s3 default: no data-s3, no rule heads (${d.s3}, ${d.rules})`);
    log(d.h2 === "Every level at once was too slow, so depth became optional", `s3 default: Levels h2 is the approved one ("${d.h2}")`);
    log(d.lede, "s3 default: the what-I-did line sits in the open, above the hero");
    log(!d.carbon, "s3: the Data viz lead does not credit Carbon with the own-group rule");
    log(!d.final, 's3: the hero caption no longer says "The final answer"');
    await ctx.close();
  }
  // (g) Sprint 4: figure notes on the Problem still and the By group same-element outline. The short page always shows them (data-s4="short"), so these run on the default /dialogue (S4 fixes F1 to F5).
  {
    const VALUE = "#data-viz .dlg-counts-x .dlg-dx-denom__row:first-child .dp-chart-bars__value";
    const settle = async (page) => {
      await page.locator("#problem .dialogue-rachel-frame").scrollIntoViewIfNeeded();
      await page.waitForTimeout(600);
    };
    const probe = (page) =>
      page.evaluate((value) => {
        const frame = document.querySelector("#problem .dialogue-rachel-frame");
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
    await p.goto(base + "/dialogue", { waitUntil: "networkidle", timeout: 90000 });
    await p.$eval("#takeaway", (el) => el.scrollIntoView());
    await p.waitForTimeout(800);
    const d = await p.$eval("#takeaway", (el) => ({ imgs: el.querySelectorAll("img").length, proposals: el.querySelectorAll('[data-copy-status="proposal"]').length, figures: el.querySelectorAll("figure").length }));
    await c.close();
    log(d.figures === 0 && d.imgs === 0 && d.proposals === 0, `s8 default: the close is the h2 alone (${d.figures} figures, ${d.imgs} images, ${d.proposals} proposals)`);
  }
  // (m) Round 1213 part 2. On /dialogue and /dialogue/short the hero, side and clip walkthroughs open their depth with the lane-row accordion
  // (ShortDepthEntry). At the end beat each slot holds .dlg-depth-entry with exactly one aria-expanded="true" row, and no open-side underline
  // (.dlg-live__side buttons, or the bar's data-side mark the underline hangs on). The delivery-date trial is the dropped underline iteration.
  {
    const END = { hero: (st) => st.open[0] === "friday", side: (st) => st.open[0] === "unsure", clip: (st) => st.open[0] === "friday" && st.clip > 0 };
    const slotState = (page, id) => page.evaluate((i) => {
      const s = document.querySelector(`[data-short-slot="${i}"]`);
      return { live: !!s.querySelector('[class*="dlg-flow"]'), entry: s.querySelectorAll(".dlg-depth-entry").length, open: [...s.querySelectorAll('.dlg-depth-entry__row[aria-expanded="true"]')].map((r) => r.getAttribute("data-side-id")), clip: s.querySelectorAll(".dp-clip-quote--selected").length, sides: s.querySelectorAll(".dlg-live__side, .dlg-live__bar[data-side]").length };
    }, id);
    for (const route of ["/dialogue", "/dialogue/short"]) {
      const { ctx, page } = await open(browser, route);
      for (const id of ["hero", "side", "clip"]) {
        await page.evaluate((i) => document.querySelector(`[data-short-slot="${i}"]`).scrollIntoView({ block: "center" }), id);
        // Poster first (what a reader sees before the flow mounts, and all the time under reduced motion): the beat frame, already an accordion.
        const t0 = Date.now();
        let st = await slotState(page, id), sawStart = false;
        while (Date.now() - t0 < 40000) {
          st = await slotState(page, id);
          if (st.live && id === "side" && st.open[0] === "friday") sawStart = true;
          if (st.live && END[id](st) && (id !== "side" || sawStart)) break;
          await page.waitForTimeout(100);
        }
        await page.waitForTimeout(200);
        st = await slotState(page, id);
        log(st.live && END[id](st), `${route} ${id}: live flow reached its end beat (open ${st.open}, clip ${st.clip})`);
        log(st.entry === 1 && st.open.length === 1, `${route} ${id}: end beat is the accordion, one row expanded (${st.entry} entry, ${st.open.length} open)`);
        log(st.sides === 0, `${route} ${id}: no open-side underline at the end beat (${st.sides} .dlg-live__side or bar[data-side])`);
        if (id === "clip") {
          // The count stays in view while Ana's clip plays under it: the finding sentence, the bar and the open row sit fully inside the panel's visible scroll viewport.
          const v = await page.evaluate(() => {
            const s = document.querySelector('[data-short-slot="clip"]');
            const body = s.querySelector(".dlg-stage__body").getBoundingClientRect();
            const inside = (sel) => { const e = s.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return r.top >= body.top - 1 && r.bottom <= body.bottom + 1 && r.height > 0; };
            return { title: inside(".dp-chart-title"), bar: inside(".dlg-depth-entry .dp-chart-stack__bar"), row: inside('.dlg-depth-entry__row[aria-expanded="true"]'), clip: inside(".dp-clip-quote--selected .dlg-live__clip") };
          });
          log(v.title === true && v.bar === true && v.row === true, `${route} clip: finding, bar and open row are fully inside the panel's scroll viewport at the end beat (${JSON.stringify(v)})`);
        }
      }
      await ctx.close();
    }
    {
      // The posters (reduced motion never mounts a flow; phones never fit one): the same accordion, one row open.
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
      const page = await ctx.newPage();
      await page.goto(base + "/dialogue", { waitUntil: "networkidle", timeout: 90000 });
      for (const id of ["hero", "side", "clip"]) {
        const st = await slotState(page, id);
        log(!st.live && st.entry === 1 && st.open.length === 1 && st.sides === 0, `390 reduced motion ${id}: poster is the accordion with one row open, no underline (${st.entry} entry, ${st.open.length} open, ${st.sides} sides)`);
      }
      await ctx.close();
    }
    for (const route of ["/dialogue", "/dialogue/short"]) {
      const { ctx, page } = await open(browser, route);
      const d = await page.evaluate(() => {
        const fig = document.querySelector("#levels .dlg-short-trial");
        const status = fig?.previousElementSibling;
        const cap = fig?.nextElementSibling;
        return { status: status?.className, text: status?.textContent.trim(), proposal: !!status?.querySelector('[data-copy-status="proposal"]'), cap: cap?.textContent.trim(), capProposal: !!cap?.querySelector('[data-copy-status="proposal"]'), trial: !!fig?.querySelector(".dlg-trial__point") };
      });
      log(/cs-status-line/.test(d.status || "") && d.text === "Dropped" && d.proposal, `${route} #levels: the underline trial figure carries a Dropped status line marked as a proposal (${d.text})`);
      log(/^Dropped: /.test(d.cap || "") && d.capProposal && d.trial, `${route} #levels: its caption gives the reason and is marked as a proposal`);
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
  // (n) Round 1213 part 4: ?acc. Counts are by visible quote rows in #depth-entry's open sample.
  {
    const { parseAcc } = await import("../lib/dialogue/acc.ts");
    log(parseAcc("?acc=b", "production") === "a" && parseAcc("?acc=c", "production") === "a" && parseAcc("?acc=b", "preview") === "b" && parseAcc("?acc=c", undefined) === "c" && parseAcc("?acc=z", "preview") === "a" && parseAcc("", "preview") === "a", "acc: parseAcc returns a in production, b and c elsewhere, a for missing or unknown");
    const NOTE = "That is every quote in this sample study.";
    const rowBtn = (p, id) => p.locator(`#depth-entry .dlg-depth-entry__row[data-side-id="${id}"]`);
    const state = (p) => p.evaluate(() => {
      const sec = document.querySelector("#depth-entry");
      const vis = (el) => getComputedStyle(el).visibility !== "hidden" && !el.closest("[inert]");
      return {
        acc: document.querySelector(".dlg-short")?.getAttribute("data-acc"),
        tray: sec.querySelectorAll(".dlg-depth-entry__tray").length,
        trayOpen: sec.querySelectorAll(".dlg-depth-entry__tray[data-open]").length,
        pager: sec.querySelectorAll(".dlg-depth-entry__pager").length,
        names: [...sec.querySelectorAll(".dp-clip-quote")].filter(vis).map((q) => q.querySelector(".dp-clip-quote__name")?.textContent),
        pill: [...sec.querySelectorAll(".dlg-more")].map((b) => b.textContent.trim()),
        note: [...sec.querySelectorAll(".dlg-depth-entry__end")].filter(vis).map((n) => n.textContent),
        pagerText: sec.querySelector(".dlg-depth-entry__pager-label")?.textContent,
        prevDis: sec.querySelector("[data-acc-prev]")?.disabled,
        nextDis: sec.querySelector("[data-acc-next]")?.disabled,
        chev: parseFloat(getComputedStyle(sec.querySelector(".dlg-depth-entry__chev")).opacity),
        marked: [...sec.querySelectorAll(".dlg-depth-entry__end, .dlg-depth-entry__pager-label, .dlg-depth-entry__pager-btn")].every((n) => n.getAttribute("data-copy-status") === "proposal"),
      };
    });
    const names = (d) => d.names.join(",");
    // default: nothing of b or c
    {
      const { ctx, page } = await open(browser, "/dialogue/short");
      await rowBtn(page, "unsure").scrollIntoViewIfNeeded();
      const rest = await state(page);
      await rowBtn(page, "unsure").click(); await page.waitForTimeout(500);
      const d = await state(page);
      log(rest.acc === null && rest.tray === 0 && rest.pager === 0 && rest.chev === 0 && d.acc === null && d.tray === 0 && d.pager === 0 && names(d) === "Mei,Owen" && d.pill.join() === "+73 more" && d.note.length === 0, `acc default: no data-acc, no tray, no pager, chevron hidden at rest (${rest.chev}), "+73 more" pill kept (${d.pill})`);
      await ctx.close();
    }
    for (const acc of ["b", "c"]) {
      const { ctx, page } = await open(browser, `/dialogue/short?acc=${acc}`);
      await rowBtn(page, "unsure").scrollIntoViewIfNeeded();
      const rest = await state(page);
      log(rest.acc === acc && rest.chev >= 0.3 && rest.tray === 2 && rest.trayOpen === 0, `acc=${acc}: data-acc on the root, chevron visible at rest (opacity ${rest.chev}), a tray per row, none open`);
      await rowBtn(page, "unsure").click(); await page.waitForTimeout(500);
      let d = await state(page);
      log(d.trayOpen === 1 && names(d) === "Mei,Owen", `acc=${acc}: Unsure open shows the open tray and Mei, Owen (${names(d)})`);
      if (acc === "b") {
        log(d.pill.join() === "+73 more" && d.pager === 0, `acc=b: "+73 more" is a live button on the 75 side`);
        await page.locator("#depth-entry .dlg-more").click(); await page.waitForTimeout(300);
        d = await state(page);
        log(names(d) === "Mei,Owen" && d.note.join() === NOTE && d.pill.length === 0 && d.marked, `acc=b: "+73 more" gives the end-of-sample note and no extra quote rows (${names(d)})`);
        await rowBtn(page, "friday").click(); await page.waitForTimeout(500);
        d = await state(page);
        log(names(d) === "Ana,Dev" && d.pill.join() === "+223 more", `acc=b: 225 side opens with Ana, Dev and "+223 more" (${names(d)}; ${d.pill})`);
        await page.locator("#depth-entry .dlg-more").click(); await page.waitForTimeout(300);
        d = await state(page);
        log(names(d) === "Ana,Dev,Kai,Rae" && d.note.join() === NOTE && d.pill.length === 0, `acc=b: "+223 more" adds exactly Kai and Rae, then the note (${names(d)})`);
      } else {
        log(d.pagerText === "1-2 of 75" && d.prevDis === true && d.nextDis === false && d.pill.length === 0 && d.marked, `acc=c: pager reads "${d.pagerText}", previous disabled, next enabled, no pill`);
        await page.locator("#depth-entry [data-acc-next]").click(); await page.waitForTimeout(300);
        d = await state(page);
        log(d.names.length === 0 && d.note.join() === NOTE && d.nextDis === true && d.prevDis === false, `acc=c: next on the 75 side shows the note with zero quote rows, next disabled (${names(d) || "none"})`);
        await page.locator("#depth-entry [data-acc-prev]").click(); await page.waitForTimeout(300);
        d = await state(page);
        log(names(d) === "Mei,Owen" && d.pagerText === "1-2 of 75", `acc=c: previous returns to Mei, Owen`);
        await rowBtn(page, "friday").click(); await page.waitForTimeout(500);
        d = await state(page);
        log(names(d) === "Ana,Dev" && d.pagerText === "1-2 of 225", `acc=c: 225 side starts at Ana, Dev, "${d.pagerText}"`);
        const hBefore = await page.evaluate(() => document.querySelector("#depth-entry .dlg-depth-entry__tray[data-open]").getBoundingClientRect().height);
        await page.locator("#depth-entry [data-acc-next]").click(); await page.waitForTimeout(300);
        d = await state(page);
        const hAfter = await page.evaluate(() => document.querySelector("#depth-entry .dlg-depth-entry__tray[data-open]").getBoundingClientRect().height);
        log(names(d) === "Kai,Rae" && d.pagerText === "3-4 of 225" && Math.abs(hBefore - hAfter) < 0.5, `acc=c: next shows Kai, Rae, "${d.pagerText}", the tray keeps its height (${hBefore} to ${hAfter})`);
        await page.locator("#depth-entry [data-acc-next]").click(); await page.waitForTimeout(300);
        d = await state(page);
        log(d.names.length === 0 && d.note.join() === NOTE && d.nextDis === true, `acc=c: next again shows the end note`);
      }
      await ctx.close();
    }
    // ?acc=b|c: opening Unsure in the #ask panel never scrolls the finding sentence above the thread's top (measured defect: -23px at 1440, -89px at 390 under a).
    for (const [w, acc] of [[1440, "b"], [390, "b"], [1440, "c"]]) {
      const { ctx, page } = await open(browser, `/dialogue/short?acc=${acc}`, "light", w);
      await page.locator("#ask").scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
      await page.locator("#ask .dlg-suggest").first().click();
      await page.waitForSelector("#ask .dlg-depth-entry", { timeout: 15000 }); await page.waitForTimeout(1500);
      await page.locator('#ask .dlg-depth-entry__row[data-side-id="unsure"]').click(); await page.waitForTimeout(1500);
      const top = await page.evaluate(() => { const sc = document.querySelector("#ask .dp-study-chat__scroll"); return Math.round(document.querySelector("#ask .dp-chart-title").getBoundingClientRect().top - sc.getBoundingClientRect().top); });
      log(top >= 0, `acc=${acc} ${w}: opening Unsure in #ask keeps the finding sentence in view (${top}px from the thread top)`);
      await ctx.close();
    }
  }
  // (o) Round 1213 part 5: chart 4 (preference rows) in #ask, behind ?charts=4; and the four-charts placeholder block in #data-viz.
  {
    const { parseCharts4 } = await import("../lib/dialogue/charts4.ts");
    log(parseCharts4("?charts=4", "production") === false && parseCharts4("?charts=4", "preview") === true && parseCharts4("", "preview") === false && parseCharts4("?charts=3", undefined) === false, "?charts=4 parse: on in preview and dev, off in production, off without it");
    const PREF_Q = "Which delivery badge most changed confidence to add to cart?";
    for (const route of ["/dialogue", "/dialogue/short"]) {
      for (const w of [1440, 390]) {
        const { ctx, page } = await open(browser, route, "light", w);
        const four = await page.$$eval("#data-viz .dlg-four__item", (els) => els.map((e) => ({ s: e.getAttribute("data-copy-status"), tag: e.textContent.includes("[placeholder]") })));
        log(four.length === 4 && four.every((f) => f.s === "proposal" && f.tag), `${route} ${w}: #data-viz four-charts block has exactly 4 items, each data-copy-status="proposal" with a [placeholder] tag (${four.length})`);
        const cols = await page.$eval("#data-viz .dlg-four", (e) => getComputedStyle(e).gridTemplateColumns.split(" ").length);
        log(cols === (w === 1440 ? 4 : 2), `${route} ${w}: four-charts block is ${w === 1440 ? "4 across" : "2x2"} (${cols} columns)`);
        const order = await page.evaluate(() => { const b = document.querySelector("#data-viz .dlg-four"); const f = document.querySelector("#data-viz figure"); const c = document.querySelector("#data-viz .dialogue-caption, #data-viz .cs-caption"); return f.compareDocumentPosition(b) & 4 && b.compareDocumentPosition(c) & 4 ? 1 : 0; });
        log(order === 1, `${route} ${w}: four-charts block sits after the pairs figure and before the caption`);
        await page.locator("#ask").scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
        const chips = await page.$$eval("#ask .dlg-empty .dlg-suggest", (els) => els.map((e) => e.textContent));
        log(chips.length === 4 && !chips.some((c) => c.includes(PREF_Q)), `${route} ${w}: default #ask has four chips and no preference chip (${chips.length})`);
        const input = page.locator("#ask .dlg-ask__input");
        await input.fill("Which delivery badge most changed confidence"); await page.keyboard.press("Enter"); await page.waitForTimeout(6000);
        log((await page.locator("#ask .dp-chart-bars__row").count()) === 0, `${route} ${w}: default #ask has no preference route (no preference rows)`);
        await ctx.close();
      }
    }
    // Chart 4 bars are drawn like the ranked answer's: same fill, nothing at rest (no outline, shadow or border).
    for (const w of [1440, 390]) {
      const bars = (page) => page.evaluate(() => [...document.querySelectorAll("#ask .dp-chart-bars__bar")].map((e) => { const c = getComputedStyle(e); return { bg: c.backgroundColor, ol: c.outlineStyle === "none" || parseFloat(c.outlineWidth) === 0, sh: c.boxShadow === "none", bd: parseFloat(c.borderTopWidth) === 0 }; }));
      const a = await open(browser, "/dialogue/short", "light", w);
      await a.page.locator("#ask").scrollIntoViewIfNeeded(); await a.page.waitForTimeout(600);
      await a.page.locator("#ask .dlg-ask__input").fill("What did shoppers ask for after checkout"); await a.page.keyboard.press("Enter");
      await a.page.waitForFunction(() => document.querySelectorAll("#ask .dp-chart-bars__row").length === 5, null, { timeout: 20000 }); await a.page.waitForTimeout(1200);
      const rk = await bars(a.page); await a.ctx.close();
      const c4 = await open(browser, "/dialogue/short?charts=4", "light", w);
      await c4.page.locator("#ask").scrollIntoViewIfNeeded(); await c4.page.waitForTimeout(600);
      await c4.page.locator("#ask .dlg-empty .dlg-suggest").nth(4).click();
      await c4.page.waitForFunction(() => document.querySelectorAll("#ask .dp-chart-bars__row").length === 3, null, { timeout: 20000 }); await c4.page.mouse.move(0, 0); await c4.page.waitForTimeout(1200);
      const pf = await bars(c4.page); await c4.ctx.close();
      log(pf.length === 3 && pf.every((b) => b.bg === rk[0].bg && b.ol && b.sh && b.bd) && rk.every((b) => b.ol && b.sh && b.bd), `?charts=4 ${w}: chart 4 bars share the ranked answer's fill (${pf[0]?.bg} vs ${rk[0]?.bg}) with no outline, shadow or border at rest`);
    }
    for (const w of [1440, 390]) {
      for (const how of ["chip", "typed", "typed-keyword"]) {
        const { ctx, page } = await open(browser, "/dialogue/short?charts=4", "light", w);
        await page.locator("#ask").scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
        const chips = await page.$$eval("#ask .dlg-empty .dlg-suggest", (els) => els.map((e) => e.textContent));
        if (how === "chip") log(chips.length === 5 && chips[4].includes(PREF_Q), `?charts=4 ${w}: #ask has five chips, the fifth is the preference question (${chips.length})`);
        if (how === "chip") await page.locator("#ask .dlg-empty .dlg-suggest").nth(4).click();
        else { await page.locator("#ask .dlg-ask__input").fill(how === "typed" ? PREF_Q : "Which badge do shoppers prefer"); await page.keyboard.press("Enter"); }
        await page.waitForFunction(() => document.querySelectorAll("#ask .dp-chart-bars__row").length === 3, null, { timeout: 20000 }).catch(() => {});
        await page.waitForTimeout(800);
        const r = await page.evaluate(() => {
          const rows = [...document.querySelectorAll("#ask .dp-chart-bars__row")].map((e) => e.textContent.replace(/\s+/g, " ").trim());
          const card = document.querySelector("#ask .dp-chart-viz-card");
          return { rows, nums: ([...document.querySelectorAll("#ask .dp-chart-bars__value, #ask .dp-chart-bars__note")].map((e) => e.textContent).join(" ").match(/\d+/g) || []), values: [...document.querySelectorAll("#ask .dp-chart-bars__value")].map((e) => e.textContent.trim()) };
        });
        log(r.rows.length === 3 && r.values.join("|") === "118 of 300|110 of 300|72 of 300", `?charts=4 ${w} ${how}: preference rows read ${r.values.join(", ")} in that order (${r.rows.length} rows)`);
        log(r.nums.every((n) => ["118", "110", "72", "300"].includes(n)), `?charts=4 ${w} ${how}: no other numbers in the chart card (${r.nums.join(",")})`);
        await ctx.close();
      }
      const { ctx, page } = await open(browser, "/dialogue/short?charts=4", "light", w);
      await page.locator("#ask").scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
      await page.locator("#ask .dlg-ask__input").fill("How do shoppers read the badge"); await page.keyboard.press("Enter");
      await page.waitForSelector("#ask .dlg-depth-entry, #ask .dp-chart-stack", { timeout: 20000 }); await page.waitForTimeout(800);
      const split = await page.evaluate(() => ({ title: document.querySelector("#ask .dp-chart-title")?.textContent, rows: document.querySelectorAll("#ask .dp-chart-bars__row").length }));
      log(/225 of 300/.test(split.title || "") && split.rows === 0, `?charts=4 ${w}: "How do shoppers read the badge" still routes to the Friday split ("${split.title}")`);
      await ctx.close();
    }
  }
  // (p) Round 1213 part 6: the #iterations strip and the Ask Mudit placeholders.
  {
    // Source strings copied from their files; the check reads them off the card, so a reworded quote fails.
    const QUOTES = [
      "lengthy, hard to glance at", // STORY.md:29
      "the underline to select logic still feels so weird", // TRIED.md:16
      "I assumed that honing in on the smallest levels of detail might be useful, but this might not be feasible and efficient for teams, rather optional.", // T:239
      "No real 1 to 5 rating exists in the study data, so drawing one would invent data.", // CHART-RATIONALE.md:352
      "Mudit picked unequal segments. New shoppers are 14 and repeat shoppers are 125.", // CHART-RATIONALE.md:356
    ];
    for (const route of ["/dialogue", "/dialogue/short"]) {
      for (const w of [1440, 390]) {
        const { ctx, page } = await open(browser, route, "light", w);
        const r = await page.evaluate(() => {
          const sec = document.querySelector("#iterations");
          if (!sec) return null;
          const loose = [];
          const walker = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT);
          for (let n = walker.nextNode(); n; n = walker.nextNode()) { if (n.textContent.trim() && !n.parentElement.closest('[data-copy-status="proposal"]')) loose.push(n.textContent.trim()); }
          const heading = document.querySelector(".dlg-short-part__label");
          const after = [...document.querySelectorAll(".dlg-short-part__label")].find((e) => e.textContent === "Design decisions");
          return {
            cards: sec.querySelectorAll(".dlg-iter__card").length,
            asks: [...sec.querySelectorAll("[data-ask-mudit]")].map((e) => [e.textContent, e.getAttribute("data-copy-status")]),
            loose, text: sec.textContent, h2: sec.querySelector("h2")?.textContent,
            order: !!after && !!(after.compareDocumentPosition(sec) & 4) && !!(sec.compareDocumentPosition(document.querySelector("#counts")) & 4),
            cols: getComputedStyle(sec.querySelector(".dlg-iter")).gridTemplateColumns.split(" ").length,
            hrefs: [...sec.querySelectorAll(".dlg-iter__card a")].map((a) => a.getAttribute("href")),
            targets: [...sec.querySelectorAll(".dlg-iter__card a")].every((a) => document.querySelector(a.getAttribute("href"))),
            over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          };
        });
        log(!!r, `${route} ${w}: #iterations exists`);
        if (!r) { await ctx.close(); continue; }
        log(r.cards === 5, `${route} ${w}: #iterations has exactly five strip cards (${r.cards})`);
        log(r.asks.length === 12 && r.asks.every(([t, st]) => t.includes("[ask Mudit]") && st === "proposal"), `${route} ${w}: exactly twelve [data-ask-mudit] items, each with "[ask Mudit]" and data-copy-status="proposal" (${r.asks.length})`);
        log(r.loose.every((t) => QUOTES.some((q) => t.includes(q))) , `${route} ${w}: every text node sits inside data-copy-status="proposal" or a listed source quote (${r.loose.length} loose)`);
        log(QUOTES.every((q) => r.text.includes(q)), `${route} ${w}: the five source quotes appear verbatim`);
        log(!/[\u2013\u2014]/.test(r.text), `${route} ${w}: no em or en dash in #iterations`);
        log(r.h2 === "What changed along the way" && r.order, `${route} ${w}: h2 present and the section sits after the Design decisions heading and before #counts`);
        log(r.cols === (w === 1440 ? 5 : 1), `${route} ${w}: strip is ${w === 1440 ? "five across" : "one column"} (${r.cols})`);
        log(r.hrefs.join(",") === "#problem,#counts,#levels,#depth-entry,#data-viz" && r.targets, `${route} ${w}: card links go to #problem, #counts, #levels, #depth-entry, #data-viz and each exists`);
        if (w === 390) log(r.over <= 0, `${route} 390: no horizontal overflow (${r.over}px)`);
        await ctx.close();
      }
    }
  }
} finally {
  await browser.close();
}
console.log(`\ncheck:dialogue-s2 ${fails.length ? "FAILED" : "OK"}: ${fails.length} fail, ${warns.length} warn`);
process.exit(fails.length ? 1 : 0);
