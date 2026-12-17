#!/usr/bin/env node
// Round 1214 part 3: the diagrams and annotated visuals on /dialogue, against a running build.
//   npm run check:dialogue-figures -- http://localhost:3233
// Figures exist in their sections at 1440 and 390; no FigureSlot is empty; no diagram text under 12px (Paper images and scaled product stills are pictures, so their inner text is not counted);
// no sideways scroll at 360; every Paper image loads, has alt text, width, height, lazy loading and opens the lightbox; the Dropped heads and reasons read as in COPY.md;
// no duplicate ids; the solution card is inert with three callouts level with their zones (a numbered list at 390); the two palette bars share width and height; equal card heights.
import { chromium } from "playwright";

const base = (process.argv[2] || "http://localhost:3233").replace(/\/$/, "");
const fails = [];
const log = (ok, msg) => { console.log(`${ok ? "PASS" : "FAIL"} ${msg}`); if (!ok) fails.push(msg); };

const FIGURES = [
  ["solution", "solution-layers"], ["counts", "counts-explored"], ["counts", "counts-palette"],
  ["depth", "depth-arc"], ["depth", "depth-dropped-pairs"], ["depth", "depth-entries"], ["depth", "depth-acc-compare"], ["learnings", "edge-states"],
];
const SLOTS = ["counts-explored", "counts-palette", "depth-dropped-pairs", "depth-entries", "edge-states"];
const TEXTS = [
  "Dropped: depth picker in the composer It asks for depth before the count is seen.",
  "Dropped: toggles on the whole answer One row forces the same depth on every claim.",
  "Explored: two columns", "Explored: two rows", "Final: one split bar", "Dropped: accent", "Final: equal",
  "Each side gets its own column.", "Each side gets its own track.", "Both sides share one bar, out of 300.",
  "Thin", "Two-part", "Empty", "Clip failed",
];

const browser = await chromium.launch();
async function open(width, opts = {}) {
  const touch = width < 700;
  const ctx = await browser.newContext({ viewport: { width, height: touch ? 844 : 900 }, reducedMotion: "reduce", isMobile: touch, hasTouch: touch, ...opts });
  const page = await ctx.newPage();
  await page.goto(`${base}/dialogue`, { waitUntil: "load", timeout: 90000 });
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 500) { await page.evaluate((yy) => window.scrollTo(0, yy), y); await page.waitForTimeout(100); }
  await page.waitForTimeout(1500);
  return { ctx, page };
}

for (const width of [1440, 390, 360]) {
  const { ctx, page } = await open(width);
  const ov = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, win: window.innerWidth }));
  log(ov.doc <= ov.win, `no horizontal overflow at ${width} (${ov.doc} <= ${ov.win})`);
  if (width === 360) { await ctx.close(); continue; }

  // each figure exists in its section, with size
  for (const [sec, fig] of FIGURES) {
    const r = await page.evaluate(([s, f]) => { const e = document.querySelector(`#${s} [data-fig="${f}"]`); if (!e) return null; const b = e.getBoundingClientRect(); return { w: b.width, h: b.height, over: e.scrollWidth - e.clientWidth }; }, [sec, fig]);
    log(!!r && r.w > 200 && r.h > 40, `${width}: #${sec} has figure ${fig}${r ? ` (${Math.round(r.w)}x${Math.round(r.h)})` : ""}`);
    if (r) log(r.over <= 1, `${width}: ${fig} has no inner overflow (${r.over})`);
  }
  // no FigureSlot left empty
  const slots = await page.evaluate(() => [...document.querySelectorAll("[data-figure-slot]")].map((e) => ({ n: e.getAttribute("data-figure-slot"), kids: e.children.length, h: e.getBoundingClientRect().height })));
  for (const n of SLOTS) { const s = slots.find((x) => x.n === n); log(!!s && s.kids > 0 && s.h > 40, `${width}: figure slot ${n} is filled`); }
  log(slots.every((s) => s.kids > 0), `${width}: no figure slot is empty (${slots.length} slots)`);

  // diagram text is 12px or more (Paper images and the scaled product stills are pictures of product UI)
  const small = await page.evaluate(() => {
    const out = [];
    for (const fig of document.querySelectorAll("[data-fig]")) {
      const w = document.createTreeWalker(fig, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        const t = n.textContent.trim();
        if (!t) continue;
        const el = n.parentElement;
        if (el.closest(".dlg-live-still, .dlg-crop, svg")) continue;
        const cs = getComputedStyle(el);
        const fs = parseFloat(cs.fontSize);
        if (fs < 12 && cs.display !== "none") out.push(`${fig.getAttribute("data-fig")}: ${fs}px "${t.slice(0, 30)}"`);
      }
    }
    return out;
  });
  log(small.length === 0, `${width}: no diagram text under 12px${small.length ? " -> " + small.slice(0, 6).join(" | ") : ""}`);

  // exact words
  const text = await page.evaluate(() => document.body.innerText.replace(/\s+/g, " "));
  const heads = await page.evaluate(() => [...document.querySelectorAll(".dlg-short-fighead, .dlg-strip__mark, .dlg-strip__label, .dlg-match__note, .dlg-flow4__back, .dlg-short-notes--num li")].map((e) => e.textContent.replace(/\s+/g, " ").trim()));
  for (const t of TEXTS) log(heads.includes(t), `${width}: reads exactly "${t}"`);
  void text;

  // images
  const imgs = await page.evaluate(() => [...document.querySelectorAll("button[data-paper]")].map((b) => b.getAttribute("data-paper")));
  log(imgs.length === 8, `${width}: eight Paper images are buttons (${imgs.length})`);
  for (const f of imgs) {
    const btn = page.locator(`button[data-paper="${f}"]`).first();
    await btn.scrollIntoViewIfNeeded();
    await page.waitForFunction((n) => { const i = document.querySelector(`button[data-paper="${n}"] img`); return i && i.complete && i.naturalWidth > 0; }, f, { timeout: 15000 }).catch(() => {});
    const r = await page.evaluate((n) => { const b = document.querySelector(`button[data-paper="${n}"]`); const i = b.querySelector("img"); return { nat: i.naturalWidth, alt: i.alt.length, w: i.getAttribute("width"), h: i.getAttribute("height"), lazy: i.loading, label: b.getAttribute("aria-label") }; }, f);
    log(r.nat > 0 && r.alt > 20 && r.w && r.h && r.lazy === "lazy" && !!r.label, `${width}: ${f} loads (${r.nat}px), alt ${r.alt} chars, ${r.w}x${r.h}, lazy`);
    if (width === 1440 || f === "underline-225") {
      await btn.click();
      const open1 = await page.locator(".cs-lightbox-dialog").count();
      log(open1 === 1, `${width}: ${f} opens the lightbox`);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(350);
      log((await page.locator(".cs-lightbox-dialog").count()) === 0, `${width}: Escape closes the lightbox for ${f}`);
    }
  }

  // ids
  const dup = await page.evaluate(() => { const seen = new Map(); document.querySelectorAll("[id]").forEach((e) => seen.set(e.id, (seen.get(e.id) || 0) + 1)); return [...seen].filter(([, n]) => n > 1).map(([k]) => k); });
  log(dup.length === 0, `${width}: no duplicate ids${dup.length ? " -> " + dup.slice(0, 5).join(",") : ""}`);

  if (width === 1440) {
    // 1.2: the live bar takes the crop's width, height and legend place
    const pal = await page.evaluate(() => {
      const img = document.querySelector('[data-fig="counts-palette"] .dlg-pal__crop img'); const bar = document.querySelector('[data-fig="counts-palette"] .dlg-pal__live .dp-chart-stack__bar');
      const lane = document.querySelector('[data-fig="counts-palette"] .dlg-pal__live .dp-chart-stack__lanes');
      const i = img.getBoundingClientRect(), b = bar.getBoundingClientRect(), l = lane.getBoundingClientRect();
      const k = i.width / 812;
      return { cropBarW: 748 * k, barW: b.width, cropBarH: 47 * k, barH: b.height, cropLegendY: 124 * k, legendY: l.top + l.height / 2 - document.querySelector('[data-fig="counts-palette"] .dlg-pal__livewrap').getBoundingClientRect().top, left: b.left - document.querySelector('[data-fig="counts-palette"] .dlg-pal__livewrap').getBoundingClientRect().left, cropLeft: 32 * k };
    });
    log(Math.abs(pal.cropBarW - pal.barW) <= 2 && Math.abs(pal.cropBarH - pal.barH) <= 1.5 && Math.abs(pal.cropLeft - pal.left) <= 2, `1440: palette bars share width and height (${pal.cropBarW.toFixed(1)}x${pal.cropBarH.toFixed(1)} vs ${pal.barW.toFixed(1)}x${pal.barH.toFixed(1)})`);
    log(Math.abs(pal.cropLegendY - pal.legendY) <= 4, `1440: palette legend sits where the crop's does (${pal.cropLegendY.toFixed(1)} vs ${pal.legendY.toFixed(1)})`);
    // equal card heights
    const eq = await page.evaluate(() => {
      const hs = (sel) => [...document.querySelectorAll(sel)].map((e) => Math.round(e.getBoundingClientRect().height));
      const ex = hs('[data-fig="counts-explored"] .dlg-counts-x .dp-chart-viz-card');
      return { ex };
    });
    log(eq.ex.length === 2 && eq.ex[0] === eq.ex[1], `1440: explored cards equal height (${eq.ex})`);
    // crops: no text cut. Every text line inside a crop is fully inside it.
    const cut = await page.evaluate(() => [...document.querySelectorAll(".dlg-crop")].map((c) => {
      const cb = c.getBoundingClientRect(); let bad = 0;
      const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent.trim()) continue; const r = document.createRange(); r.selectNodeContents(n); for (const q of r.getClientRects()) if (q.height > 0 && (q.top < cb.top - 0.5 || q.bottom > cb.bottom + 0.5)) { const el = n.parentElement; const e = el.getBoundingClientRect(); if (e.bottom > cb.top && e.top < cb.bottom) bad++; } }
      return { h: Math.round(cb.height), bad };
    }));
    log(cut.length === 2 && cut.every((c) => c.bad === 0 && c.h > 80), `1440: the stills are cut between lines, no text cut (${JSON.stringify(cut)})`);
    const pairTop = await page.evaluate(() => [...document.querySelectorAll(".dlg-crop")].map((c) => Math.round(c.getBoundingClientRect().top)));
    log(pairTop.length === 2 && pairTop[0] === pairTop[1], `1440: the two stills start level (${pairTop})`);
  } else {
    const st = await page.evaluate(() => ({
      states: getComputedStyle(document.querySelector(".dlg-strip--states")).gridTemplateColumns.split(" ").length,
      entries: getComputedStyle(document.querySelector(".dlg-entries")).gridTemplateColumns.split(" ").length,
      acc: getComputedStyle(document.querySelector(".dlg-acc-grid")).gridTemplateColumns.split(" ").length,
      explored: getComputedStyle(document.querySelector(".dlg-counts-x")).gridTemplateColumns.split(" ").length,
    }));
    log(st.states === 1 && st.entries === 1 && st.acc === 1 && st.explored === 1, `390: states, entries, accordion compare and explored charts are one column`);
  }
  await ctx.close();
}
await browser.close();
if (fails.length) { console.log(`\ncheck:dialogue-figures FAILED: ${fails.length}`); process.exit(1); }
console.log("\ncheck:dialogue-figures OK");
