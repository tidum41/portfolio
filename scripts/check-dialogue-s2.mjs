#!/usr/bin/env node
// Sprint option gate (sprints 2 to 9), one runtime script. Run on a local build:
//   npm run check:dialogue-sprints -- http://localhost:3207   (check:dialogue-s2 is the same script)
// (a) the default page is unchanged  (b) trial palettes: no cherry, marks 3:1 on their track, the ink's series slot stays free
// (c) annotation inks 4.5:1 on their well  (d) claim options render  (e) keyboard path on the kept trial
// (f) sprint 3 defaults and the ?s3 options
// (g) sprint 4 figure notes and the same-element outline behind ?s4=ann-a (ann-b removed)
// (h) sprint 5 held hero behind ?s5=hero-b (WARN until its recording job has run)
// (i) sprint 6 held Counts take behind ?s6=side-b (WARN until its recording job has run)
// (j) sprint 7: takes load near view (?s7=load-a was removed in the S7 fix pass)
// (k) sprint 8: the close behind ?s8=close-a (close-b removed); the default ends on the h2 alone
// (l) sprint 9: the close-a still loads near view; at 360 and 1920 no sideways scroll and body figures keep the 640 lock
import { chromium } from "playwright";
import { readFileSync, statSync } from "node:fs";

const base = (process.argv[2] || "http://localhost:3207").replace(/\/$/, "");
const fails = [];
const warns = [];
const log = (ok, msg, warnOnly = false) => {
  console.log(`${ok ? "PASS" : warnOnly ? "WARN" : "FAIL"} ${msg}`);
  if (!ok) (warnOnly ? warns : fails).push(msg);
};

const CHERRY = [180, 63, 127];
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
  // (a) Default page: no switch attributes, kept C's 225 still ramp B cherry, +N copy is option a.
  {
    const { ctx, page } = await open(browser, "/dialogue");
    const attrs = await page.$eval(".dialogue-case-study", (el) => [el.getAttribute("data-pal"), el.getAttribute("data-s2"), el.getAttribute("data-s3"), el.getAttribute("data-s4"), el.getAttribute("data-s5"), el.getAttribute("data-s6"), el.getAttribute("data-s8")]);
    log(attrs.every((a) => a === null), `default: no data-pal, data-s2, data-s3, data-s4, data-s5, data-s6 or data-s8 on the page root (${attrs})`);
    const seg = parseColor(await page.$eval('#levels [data-annotate="dialogue-trial/root"] .dp-chart-stack__seg[data-index="0"]', (el) => getComputedStyle(el).backgroundColor)).rgb;
    log(same(seg, CHERRY), `default: kept C 225 stays ramp B cherry (${seg})`);
    // TASTE 2026-11-23: a closed claim is dotted ink. An open claim is solid (dialogue-product.css .dlg-trial__point[aria-expanded="true"], unchanged since eab56f0).
    const closed = await page.$eval('#levels .dlg-trial__point[data-target="trial-asks"]', (el) => [el.getAttribute("aria-expanded"), getComputedStyle(el).textDecorationStyle]);
    log(closed[0] === "false" && closed[1] === "dotted", `default: closed claim underline is dotted (${closed})`);
    const opened = await page.$eval('#levels .dlg-trial__point[data-target="trial-count"]', (el) => [el.getAttribute("aria-expanded"), getComputedStyle(el).textDecorationStyle]);
    log(opened[0] === "true" && opened[1] === "solid", `default: open claim underline is solid (${opened})`);
    const more = await page.$eval("#levels .dlg-trial__more", (el) => el.textContent.trim());
    log(/^\+\d+ more who read it as this Friday$/.test(more), `default: kept C +N line "${more}"`);
    const rest = await page.$eval("#counts .dlg-more-list__rest", (el) => el.textContent.trim());
    log(/^\+\d+ more who read it as this Friday$/.test(rest), `default: Counts more-list line "${rest}"`);
    await ctx.close();
  }
  // (b) Trial palettes with ink a, then ink b.
  for (const pal of ["1", "2", "3"]) for (const ink of ["a", "b"]) {
    const { ctx, page } = await open(browser, `/dialogue?s2pal=${pal}&s2=ink-${ink}`);
    const ms = await marks(page);
    log(ms.length > 0, `pal ${pal} ink-${ink}: found ${ms.length} marks`);
    if (ink === "a") {
      for (const m of ms) {
        const c = parseColor(m.bg);
        if (!c || c.a === 0) continue;
        const t = m.track ? parseColor(m.track) : null;
        const ground = t && t.a > 0 ? t.rgb : WHITE;
        const r = ratio(c.rgb, ground);
        log(r >= 3, `pal ${pal}: ${m.cls.split(" ")[0]} ${c.rgb} is ${r.toFixed(2)}:1 on its track`, pal !== "1");
        if (pal !== "2") log(!same(c.rgb, CHERRY), `pal ${pal}: ${m.cls.split(" ")[0]} is not cherry`);
      }
      if (pal !== "2") { const ch = await cherryUses(page); log(ch.length === 0, `pal ${pal}: no cherry colour in static figures ${ch.join("; ")}`); }
    }
    const slot = ink === "a" ? SERIES3[pal] : SERIES2[pal];
    const hit = ms.filter((m) => m.tagged && parseColor(m.bg) && same(parseColor(m.bg).rgb, slot));
    log(hit.length === 0, `pal ${pal} ink-${ink}: no annotated figure uses the ink's series slot (${hit.length} hits)`, ink !== "a");
    await ctx.close();
  }
  // (c) Ink contrast and wiring, light and dark.
  for (const ink of ["a", "b", "c"]) for (const theme of ["light", "dark"]) {
    const { ctx, page } = await open(browser, `/dialogue?s2pal=1&s2=ink-${ink}`, theme);
    const c = parseColor(await page.$eval("#data-viz .dlg-match__tag", (el) => getComputedStyle(el).color)).rgb;
    log(same(c, INK[ink][theme]), `ink-${ink} ${theme}: tag colour ${c} matches the token`);
    const r = ratio(c, WELL[theme]);
    log(r >= 4.5, `ink-${ink} ${theme}: ${r.toFixed(2)}:1 on the well`);
    if (theme === "light") { const w = ratio(c, WHITE); log(w >= 4.5, `ink-${ink} light: ${w.toFixed(2)}:1 on panel white`); }
    log(!same(c, [142, 15, 96]) && !same(c, [0, 93, 93]) && !same(c, CHERRY), `ink-${ink} ${theme}: not JOOLA, teal or cherry`);
    await ctx.close();
  }
  // (d) Claim options.
  {
    let { ctx, page } = await open(browser, "/dialogue?s2=claim-b");
    log((await page.$eval('#levels .dlg-trial__point[data-target="trial-asks"]', (el) => getComputedStyle(el).textDecorationStyle)) === "solid", "claim-b: solid underline");
    await ctx.close();
    ({ ctx, page } = await open(browser, "/dialogue?s2=claim-c"));
    log((await page.$eval("#levels .dlg-trial__point", (el) => getComputedStyle(el).textDecorationLine)) === "none", "claim-c: no underline");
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
  // (f) Sprint 3: the default page and each ?s3 option.
  {
    const BRIDGE = "Every decision below keeps the count in view";
    let { ctx, page } = await open(browser, "/dialogue");
    const d = await page.evaluate((bridge) => ({
      s3: document.querySelector(".dialogue-case-study")?.getAttribute("data-s3"),
      rules: document.querySelectorAll(".cs-rule-head").length,
      flow: !!document.querySelector("#data-viz .dlg-templates .dlg-flow"),
      h2: document.querySelector("#levels .cs-claim-h2")?.textContent.replace(/\s+/g, " ").trim(),
      inProblem: document.querySelector("#problem")?.textContent.includes(bridge),
      inLevels: document.querySelector("#levels")?.textContent.includes(bridge),
      lede: !!document.querySelector(".cs-hero-header")?.textContent.includes("Dialogue runs AI-moderated interviews"),
      carbon: /Carbon[^.]{0,80}counts people out of their own group/.test(document.querySelector("#data-viz")?.textContent || ""),
      final: document.body.textContent.includes("The final answer"),
    }), BRIDGE);
    log(d.s3 === null && d.rules === 0 && d.flow, `s3 default: no data-s3, no rule heads, templates header on (${d.s3}, ${d.rules}, ${d.flow})`);
    log(d.h2 === "Every level at once was too slow, so depth became optional", `s3 default: Levels h2 is the approved one ("${d.h2}")`);
    log(d.inProblem && !d.inLevels, "s3 default: the bridge closes Problem");
    log(d.lede, "s3 default: the what-I-did line sits in the open, above the hero");
    log(!d.carbon, "s3: the Data viz lead does not credit Carbon with the own-group rule");
    log(!d.final, 's3: the hero caption no longer says "The final answer"');
    await ctx.close();
    for (const v of ["a"]) {
      ({ ctx, page } = await open(browser, `/dialogue?s3=rule-${v}`));
      const r = await page.evaluate(() => ({ nums: [...document.querySelectorAll("#data-viz .cs-rule-head__num")].map((e) => e.textContent.trim()), flow: !!document.querySelector("#data-viz .dlg-templates .dlg-flow") }));
      log(r.nums.join(",") === "01,02,03,04" && !r.flow, `rule-${v}: rule heads ${r.nums.join(",")}, templates header off`);
      await ctx.close();
    }
    ({ ctx, page } = await open(browser, "/dialogue?s3=h2-b"));
    const h2b = await page.$eval("#levels .cs-claim-h2", (el) => el.textContent.replace(/\s+/g, " ").trim());
    log(h2b === "Every level at once buried the count, so depth became optional", `h2-b: "${h2b}"`);
    await ctx.close();
  }
  // (g) Sprint 4: figure notes on the Problem still and the By group same-element outline, behind ?s4=ann-a (S4 fixes F1 to F5).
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
    let { ctx, page } = await open(browser, "/dialogue");
    await settle(page);
    let r = await probe(page);
    log(r.s4 === null && r.notes.length === 0 && r.outlines.every((o) => o === "none"), `s4 default: no data-s4, no notes, no outline (${r.s4}, ${r.notes.length}, ${r.outlines})`);
    await ctx.close();
    for (const theme of ["light", "dark"]) {
      ({ ctx, page } = await open(browser, "/dialogue?s4=ann-a", theme));
      await settle(page);
      r = await probe(page);
      const tag = `ann-a ${theme}`;
      const well = parseColor(r.well).rgb;
      log(r.notes.length === 2, `${tag}: 2 notes on the Problem still (${r.notes.length})`);
      log(r.notes.every((n) => n.left >= r.panelRight + 8), `${tag}: every note sits on the well, off the panel`);
      log(r.notes.every((n) => n.words <= 6), `${tag}: every note is 6 words or fewer`);
      log(r.notes.every((n) => n.lines <= 2), `${tag}: every note is 2 lines or fewer (${r.notes.map((n) => n.lines)})`);
      log(r.notes.every((n) => same(parseColor(n.color).rgb, INK.a[theme])), `${tag}: notes draw the violet ink`);
      log(r.notes.every((n) => ratio(parseColor(n.color).rgb, well) >= 4.5), `${tag}: notes 4.5:1 on the well (${r.notes.map((n) => ratio(parseColor(n.color).rgb, well).toFixed(2))})`);
      log(r.notes.every((n) => n.leader !== null && Math.abs(n.leader - r.panelRight) <= 1), `${tag}: each leader starts at the panel edge (${r.notes.map((n) => n.leader === null ? "none" : (n.leader - r.panelRight).toFixed(1))})`);
      log(r.outlines.length === 2 && r.outlines.every((o) => o === "dashed"), `${tag}: the By group pair marks the same value, dashed (${r.outlines})`);
      log(r.slack.length === 2 && r.slack.every((s) => s <= 2), `${tag}: each outline hugs its value (${r.slack} px wider than the text)`);
      await ctx.close();
    }
    ({ ctx, page } = await open(browser, "/dialogue?s4=ann-b"));
    await settle(page);
    r = await probe(page);
    log(r.s4 === null && r.notes.length === 0 && r.outlines.every((o) => o === "none"), `ann-b removed: ?s4=ann-b renders the default (${r.s4}, ${r.notes.length})`);
    await ctx.close();
    ({ ctx, page } = await open(browser, "/dialogue?s4=ann-a&s2=ink-c"));
    await settle(page);
    r = await probe(page);
    log(r.notes.length === 2 && r.notes.every((n) => same(parseColor(n.color).rgb, INK.c.light)), "ann-a with ink-c: the notes take today's muted P15 ink");
    await ctx.close();
    for (const w of [360, 390, 768, 1024]) {
      ({ ctx, page } = await open(browser, "/dialogue?s4=ann-a", "light", w));
      await settle(page);
      r = await probe(page);
      if (w <= 600) log(r.notes.length === 0, `ann-a ${w}: no notes on phones, the caption carries them (${r.notes.length})`);
      else log(r.notes.length === 2 && r.notes.every((n) => n.left >= r.panelRight + 8 && n.lines <= 2), `ann-a ${w}: 2 notes off the panel, 2 lines or fewer (${r.notes.length}, ${r.notes.map((n) => n.lines)})`);
      await ctx.close();
    }
  }
  // (h) Sprint 5: the held hero behind ?s5=hero-b. Until Part B records it, the switch falls back to today's take (WARN).
  {
    const HELD = ["live-hero-held", "live-hero-held-dark", "live-hero-held-m", "live-hero-held-m-dark"];
    const times = JSON.parse(readFileSync(new URL("../public/dialogue/motion/poster-times.json", import.meta.url), "utf8"));
    const recorded = HELD.every((k) => k in times);
    const hero = (page) => page.$eval(".cs-hero-media-frame video", (v) => [v.getAttribute("src") || "", v.getAttribute("poster") || ""]);
    let { ctx, page } = await open(browser, "/dialogue");
    let [src] = await hero(page);
    const s5 = await page.$eval(".dialogue-case-study", (el) => el.getAttribute("data-s5"));
    log(s5 === null && src.includes("live-hero-ask"), `s5 default: no data-s5, the hero is today's take (${s5}, ${src})`);
    await ctx.close();
    ({ ctx, page } = await open(browser, "/dialogue?s5=hero-b"));
    [src] = await hero(page);
    if (!recorded) {
      log(false, "hero-b: the held take is not recorded yet (S5-BUILD-SPEC Part B)", true);
      log(src.includes("live-hero-ask"), `hero-b: falls back to today's take until then (${src})`);
    } else {
      log(src.includes("live-hero-held"), `hero-b: the hero plays the held take (${src})`);
      log(HELD.every((k) => times[k] === 0), `hero-b: every held poster is its first frame (${HELD.map((k) => times[k])})`);
      log(Object.keys(times).filter((k) => !HELD.includes(k)).every((k) => k.startsWith("live-") || k.startsWith("variant-")), "hero-b: poster-times.json kept every other take");
    }
    await ctx.close();
    if (recorded) for (const w of [1440, 390]) {
      const c = await browser.newContext({ viewport: { width: w, height: 1000 }, reducedMotion: "reduce" });
      const p = await c.newPage();
      await p.goto(base + "/dialogue?s5=hero-b", { waitUntil: "networkidle", timeout: 90000 });
      await p.waitForTimeout(800);
      const [s, poster] = await hero(p);
      log(!s && poster.includes(w === 390 ? "live-hero-held-m" : "live-hero-held"), `hero-b ${w} reduced motion: no video source, the held poster (${poster})`);
      await c.close();
    }
  }
  // (i) Sprint 6: the held Counts take behind ?s6=side-b. Until Part B records it, the switch falls back to today's take (WARN).
  {
    const SIDE = ["live-side-held", "live-side-held-dark", "live-side-held-m", "live-side-held-m-dark"];
    const times = JSON.parse(readFileSync(new URL("../public/dialogue/motion/poster-times.json", import.meta.url), "utf8"));
    const recorded = SIDE.every((k) => k in times);
    const take = async (page) => {
      await page.$eval("#counts", (el) => el.scrollIntoView());
      await page.waitForTimeout(800);
      return page.$$eval("#counts video", (vs) => vs.map((v) => [v.getAttribute("src") || "", v.getAttribute("poster") || ""]).find(([s, p]) => (s + p).includes("live-side")) || ["", ""]);
    };
    let { ctx, page } = await open(browser, "/dialogue");
    let [src] = await take(page);
    const s6 = await page.$eval(".dialogue-case-study", (el) => el.getAttribute("data-s6"));
    log(s6 === null && src.includes("live-side.mp4"), `s6 default: no data-s6, the Counts take is today's (${s6}, ${src})`);
    await ctx.close();
    ({ ctx, page } = await open(browser, "/dialogue?s6=side-b"));
    [src] = await take(page);
    if (!recorded) {
      log(false, "side-b: the held Counts take is not recorded yet (S6-BUILD-SPEC Part B)", true);
      log(src.includes("live-side.mp4"), `side-b: falls back to today's take until then (${src})`);
    } else {
      log(src.includes("live-side-held"), `side-b: the Counts frame plays the held take (${src})`);
      log(SIDE.every((k) => times[k] === 0), `side-b: every held poster is its first frame (${SIDE.map((k) => times[k])})`);
    }
    await ctx.close();
    if (recorded) for (const w of [1440, 390]) {
      const c = await browser.newContext({ viewport: { width: w, height: 1000 }, reducedMotion: "reduce" });
      const p = await c.newPage();
      await p.goto(base + "/dialogue?s6=side-b", { waitUntil: "networkidle", timeout: 90000 });
      const [s, poster] = await take(p);
      log(!s && poster.includes(w === 390 ? "live-side-held-m" : "live-side-held"), `side-b ${w} reduced motion: no video source, the held poster (${poster})`);
      await c.close();
    }
  }
  // (j) Sprint 7: takes load near view. At load only the hero's take is fetched, the Counts take is fetched once scrolled
  // to, and reduced motion fetches none. ?s7=load-a logged 6 takes, 902,927 bytes at load before its removal (S7-CRITIQUE).
  {
    const takes = async (path, reducedMotion, scrollTo) => {
      const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...(reducedMotion ? { reducedMotion: "reduce" } : {}) });
      const p = await c.newPage();
      const seen = new Set();
      p.on("request", (r) => { const m = r.url().match(/\/dialogue\/motion\/([^/?]+\.mp4)/); if (m) seen.add(m[1]); });
      await p.goto(base + path, { waitUntil: "networkidle", timeout: 90000 });
      await p.waitForTimeout(2500);
      const atLoad = [...seen];
      if (scrollTo) { await p.$eval(scrollTo, (el) => el.scrollIntoView()); await p.waitForTimeout(1500); }
      const after = [...seen];
      await c.close();
      return { atLoad, after };
    };
    const bytes = (names) => names.reduce((n, f) => n + statSync(new URL(`../public/dialogue/motion/${f}`, import.meta.url)).size, 0);
    const d = await takes("/dialogue", false, "#counts");
    log(d.atLoad.length > 0 && d.atLoad.every((f) => f.startsWith("live-hero-")), `load: only the hero's take at load (${d.atLoad.join(", ")}; ${bytes(d.atLoad)} bytes)`);
    log(d.after.some((f) => f.startsWith("live-side")), `load: the Counts take is fetched once scrolled to (${d.after.length} takes)`);
    const r = await takes("/dialogue", true, "#counts");
    log(r.after.length === 0, `load: reduced motion fetches no take (${r.after.length})`);
    const gone = await takes("/dialogue?s7=load-a", false, null);
    log(gone.atLoad.every((f) => f.startsWith("live-hero-")), `load-a removed: ?s7=load-a loads like the default (${gone.atLoad.join(", ")})`);
  }
  // (k) Sprint 8: the close. The default ends on the spine h2 with nothing under it; close-a adds the held answer still
  // with a proposal caption. Both themes, 1440 and 390. close-b was removed in the S8 fix pass, so it renders like the default.
  {
    const close = async (path, w, theme) => {
      const c = await browser.newContext({ viewport: { width: w, height: 1000 }, colorScheme: theme });
      const p = await c.newPage();
      await p.goto(base + path, { waitUntil: "networkidle", timeout: 90000 });
      await p.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
      await p.$eval("#takeaway", (el) => el.scrollIntoView());
      await p.waitForTimeout(800);
      const r = await p.$eval("#takeaway", (el) => ({
        imgs: [...el.querySelectorAll("img")].map((i) => [i.getAttribute("src") || "", i.getAttribute("alt") || "", i.naturalWidth]),
        proposals: el.querySelectorAll('[data-copy-status="proposal"]').length,
        figures: el.querySelectorAll("figure").length,
      }));
      await c.close();
      return r;
    };
    const d = await close("/dialogue", 1440, "light");
    log(d.figures === 0 && d.proposals === 0, `s8 default: the close is the h2 alone (${d.figures} figures, ${d.proposals} proposals)`);
    for (const w of [1440, 390]) for (const theme of ["light", "dark"]) {
      const a = await close("/dialogue?s8=close-a", w, theme);
      const want = `live-hero-held${w === 390 ? "-m" : ""}${theme === "dark" ? "-dark" : ""}.jpg`;
      log(a.imgs.length === 1 && a.imgs[0][0].includes(want) && a.imgs[0][2] > 0, `close-a ${w} ${theme}: one loaded still, ${want} (${a.imgs.map((i) => i[0]).join(", ")})`);
      log(a.imgs.length === 1 && a.imgs[0][1].length > 0 && a.proposals === 1, `close-a ${w} ${theme}: alt text and one proposal caption (${a.proposals})`);
    }
    const b = await close("/dialogue?s8=close-b", 1440, "light");
    log(b.figures === 0 && b.imgs.length === 0 && b.proposals === 0, `close-b removed: ?s8=close-b ends on the h2 alone (${b.figures}, ${b.proposals})`);
  }
  // (l) Sprint 9: the close-a still is not fetched at load, only once the takeaway is near. Then the edge widths: at 360
  // and 1920, light and dark, no sideways scroll, and every body figure keeps the 640 lock (Round L; the hero spans the
  // wrap by design, P14 item 13).
  {
    const c = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await c.newPage();
    const seen = [];
    p.on("request", (r) => { if (/live-hero-held[^/]*\.jpg/.test(r.url())) seen.push(r.url()); });
    await p.goto(base + "/dialogue?s8=close-a", { waitUntil: "networkidle", timeout: 90000 });
    await p.waitForTimeout(1500);
    const atLoad = seen.length;
    await p.$eval("#takeaway", (el) => el.scrollIntoView());
    await p.waitForTimeout(1500);
    log(atLoad === 0 && seen.length > 0, `still: close-a's still loads near view (${atLoad} at load, ${seen.length} after scroll)`);
    await c.close();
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
} finally {
  await browser.close();
}
console.log(`\ncheck:dialogue-s2 ${fails.length ? "FAILED" : "OK"}: ${fails.length} fail, ${warns.length} warn`);
process.exit(fails.length ? 1 : 0);
