// Dialogue design-system gate. Run: npm run check:dialogue-system [-- <repoRoot>]
// Scans components/dialogue/**, app/dialogue/**, the Dialogue rules in
// app/globals.css (selectors with "dialogue" or "dp-") and
// components/dialogue/product/dialogue-product.css. Raw values may live only in
// styles/dialogue-tokens.css and app/globals.css :root/theme token blocks.
// Rules:
//   raw-color      hex/rgb/hsl literal in a declaration (custom-property token defs exempt)
//   raw-px         px font-size, radius, or off-scale px spacing/size
//   token-fallback var(--x, <literal>) hides a raw value
//   font           font-family outside Helvetica Neue/Arial/Georgia/var(); DM Sans/Zilla only in product-UI scope
//   figure-width   width/max-width over 640px in Dialogue scope
//   inline-px      style={{ ... }} with a px or bare-number length in TSX
//   dup-selector   same selector defined in globals.css and dialogue-product.css
//   figure-class   a figure wrapper in DialogueCaseStudyContent without cs-figure
//   allowlist      DialogueCaseStudyContent imports a component missing from design/SYSTEM-COMPONENTS.md
//   thumbnail-card scripts/check-thumbnail-card.mjs (homepage card states cut, incl. its self-test) failed
//   dialogue-depth scripts/check-dialogue-depth.mjs (depth explorations: tokens, reduced motion, sideways, dev gate) failed
//   copy-scaffold  a visible [PLACEHOLDER, [Proposal or <Placeholder in the page, or [Proposal in the preview's why.tsx
//   trial-palette  the page defaults ?charts=1 to a trial palette (?? "1|2|3" or => "1|2|3" on a palette line); trial palettes need ?pal
//   s2-default     (strict since r1214 part 2) every /dialogue page root sets the literal data-pal="1" (Palette 1 is the official chart palette, TASTE line 85, so no query
//                  switches it), and lib/dialogue/s2.ts has no s2pal parse and no palette default
//   annot-ink      an --dlg-annot-ink-* token is under 4.5:1 on its well (light: #eceae4 and white, dark: #1b1e21), equals a
//                  reserved or series colour (JOOLA #8e0f60, teal #005d5d/#9ef0f0, cherry #b43f7f, any --dp-series-*), or sits
//                  within 30 degrees of JOOLA's or teal's hue; each token needs exactly one light and one dark value
//   one-h2         each <Section id> and the takeaway <section id> has exactly one h2 (ClaimH2 or h2)
//   rule-head      <RuleHead n="NN"> numbers run 01, 02, ... on the page; RuleHead carries data-copy-status="proposal"
//   hero-lede      the "what I did" line is CaseStudyOpen's subtitle (above the hero), and no cs-hero-body remains
//   carbon-credit  a line credits IBM Carbon with counting people out of their own group (OQ 57: that rule is Mudit's)
//   owner-claim    no "is my rule" or "rule I wrote" in /dialogue source (OQ 75; Mudit cut "a rule I wrote" on Dec 8, OQ 104)
//   still-lazy     DialogueDemoStill's <img> loads near view (loading="lazy"), so a still low on the page costs nothing at load
//   toc-sections   every DIALOGUE_TOC_ITEMS id has its section and its kicker on /dialogue
//   proposal-wrap  each sprint 3 proposal renders inside <Proposal> (data-copy-status, no visible prefix)
//   figure-notes   FigureNotes renders only behind ?s4 (s2.s4.ann), each note is 6 words or fewer and a proposal, and no
//                  pin, dot, badge, ring, box or tag rule exists for figure notes (JOOLA CANON §4)
//   hero-held      the held hero take renders only behind ?s5=hero-b and HERO_HELD_READY, and the live hero flow (Dec 11, was today's take) stays the default
//   side-held      the held Counts take renders only behind ?s6=side-b and SIDE_HELD_READY, and the live Counts flow (Dec 11, was today's take) stays the default
//                  and the held Counts take's recorder opens on the 75 open (Round 14)
//   og-card        /dialogue sets its own share image (1200 x 630) and the file exists
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, extname, basename } from "node:path";

const ROOT = process.argv[2] || ".";
const rel = (p) => p.slice(ROOT.length).replace(/^\/+/, "") || p;
const read = (p) => readFileSync(join(ROOT, p), "utf8");
const problems = [];
const report = (file, line, rule, text) =>
  problems.push({ file, line, rule, text: String(text).trim().slice(0, 110) });

const SCALE = new Set([0, 1, 2, 4, 6, 8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 56, 64, 72, 80, 96, 120, 128, 160, 200, 240, 272, 320, 384, 448, 480, 560, 600, 640]);
const HEX = /#[0-9a-fA-F]{3,8}\b/;
const COLOR_FN = /\b(?:rgba?|hsla?|oklch|lab|lch)\(/i;
const PX = /(-?\d*\.?\d+)px\b/g;
const ALLOWED_FONT = /^(?:var\([^)]*\)|inherit|"?Helvetica Neue"?|Helvetica|Arial|Georgia|"Times New Roman"|serif|sans-serif|system-ui|-apple-system)$/i;
const PRODUCT_FONT = /DM Sans|Zilla/i;

function walk(dir, out = []) {
  const abs = join(ROOT, dir);
  if (!existsSync(abs)) return out;
  for (const n of readdirSync(abs)) {
    const p = join(dir, n);
    if (statSync(join(ROOT, p)).isDirectory()) walk(p, out);
    else if ([".css", ".ts", ".tsx"].includes(extname(p))) out.push(p);
  }
  return out;
}

// Minimal CSS walker: yields {selector, prop, value, line} with the nearest rule selector.
function* cssDecls(src) {
  const clean = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  const stack = [];
  let buf = "", line = 1, bufLine = 1;
  for (const ch of clean) {
    if (ch === "{") { stack.push(buf.trim()); buf = ""; }
    else if (ch === "}") { yield* flush(); stack.pop(); buf = ""; }
    else if (ch === ";") { yield* flush(); buf = ""; }
    else { if (!buf.trim()) bufLine = line; buf += ch; }
    if (ch === "\n") line++;
  }
  function* flush() {
    const m = buf.match(/^\s*([-\w]+)\s*:\s*([\s\S]+)$/);
    const sel = [...stack].reverse().find((s) => !s.startsWith("@")) || "";
    if (m) yield { selector: sel, prop: m[1], value: m[2].trim(), line: bufLine + (buf.match(/^\s*\n*/)[0].split("\n").length - 1) };
  }
}
function* cssRules(src) {
  const clean = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  const re = /([^{}@;][^{};]*)\{/g; let m;
  while ((m = re.exec(clean))) {
    const sel = m[1].trim();
    if (/^(from|to|\d+%)/.test(sel)) continue;
    yield { sel, line: clean.slice(0, m.index).split("\n").length + (m[1].match(/^\s*/)[0].split("\n").length - 1) };
  }
}

const isTokenScope = (sel) => /^(:root|html(\[data-theme[^\]]*\])?|html:not\([^)]*\))$/.test(sel.trim());
const productScope = (file, sel) =>
  /components\/dialogue\/product\//.test(file) || /dialogue-product-root|\.dp-/.test(sel);

function checkCss(file, src, dialogueOnly) {
  for (const d of cssDecls(src)) {
    if (dialogueOnly && !/dialogue|\bdp-/.test(d.selector)) continue;
    // Product recreation internals mirror Dialogue's real UI measurements, so the
    // spacing scale and 640 lock apply to the case-study layer only.
    const product = /components\/dialogue\/product\//.test(file);
    if (/app\/dialogue\/ds-parity\//.test(file)) continue;
    const { prop, value, line, selector } = d;
    const isTokenDef = prop.startsWith("--");
    if (isTokenDef && (isTokenScope(selector) || !dialogueOnly)) continue; // token definitions are the system
    if (!isTokenDef || dialogueOnly) {
      const noVar = value.replace(/var\([^()]*\)/g, "");
      if (HEX.test(noVar) || COLOR_FN.test(noVar)) report(file, line, "raw-color", `${selector} { ${prop}: ${value} }`);
    }
    const fb = value.match(/var\(--[\w-]+\s*,\s*([^)]*)\)/);
    if (fb && prop !== "font-family" && (/#[0-9a-f]{3,8}/i.test(fb[1]) || (!product && /(^|\s)-?(?!0px)\d*\.?\d+(px|rem)/.test(fb[1])))) report(file, line, "token-fallback", `${prop}: ${value}`);
    const bare = value.replace(/var\([^()]*\)/g, "");
    if (prop === "font-size" && PX.test(bare)) report(file, line, "raw-px", `font-size: ${value}`);
    PX.lastIndex = 0;
    if (/border(-[a-z]+)*-radius$/.test(prop) && /\d+px/.test(bare)) report(file, line, "raw-px", `${prop}: ${value}`);
    if (!product && /^(margin|padding|gap|row-gap|column-gap|width|height|min-|max-|top|left|right|bottom)/.test(prop) && !/^calc|clamp/.test(bare)) {
      for (const [, n] of bare.matchAll(PX)) {
        const v = Math.abs(parseFloat(n));
        if (!SCALE.has(v)) { report(file, line, "raw-px", `${prop}: ${value} (off-scale ${n}px)`); break; }
      }
    }
    if (!product && /^(max-)?width$/.test(prop)) {
      for (const [, n] of bare.matchAll(PX)) if (parseFloat(n) > 640) report(file, line, "figure-width", `${selector} { ${prop}: ${value} }`);
    }
    if (prop === "font-family") {
      for (const f of value.replace(/var\(--[\w-]+\s*,?/g, "").replace(/\)\s*$/, "").split(",").filter((x) => x.trim()).map((x) => x.trim().replace(/^'|'$/g, ""))) {
        if (PRODUCT_FONT.test(f)) { if (!productScope(file, selector)) report(file, line, "font", `${selector}: ${value}`); }
        else if (!ALLOWED_FONT.test(f)) report(file, line, "font", `${selector}: ${value}`);
      }
    }
  }
}

function checkTsx(file, src) {
  src.split("\n").forEach((raw, i) => {
    const line = raw.replace(/^\s*(\/\/|\*|\/\*).*$/, "");
    const n = i + 1;
    const style = line.match(/style=\{\{([^}]*)\}\}/);
    if (style && /(\b[1-9]\d*(\.\d+)?px|:\s*-?[1-9]\d*(\.\d+)?\s*[,}])/.test(style[1] + "}") && !/opacity|zIndex|flex:|order|lineHeight:\s*1(\.\d+)?\b/.test(style[1]))
      report(file, n, "inline-px", raw);
    if (/className=\{?[`"][^`"]*\b(dialogueDmSans|font-dm)/.test(line) || (/dialogueDmSans\.className/.test(line) && !/product/.test(file)))
      report(file, n, "font", raw);
    if (/(fontFamily)\s*:\s*["'`](?!var\()/.test(line) && !/Georgia|Helvetica|Arial/.test(line)) report(file, n, "font", raw);
    if (HEX.test(line.replace(/&#\d+;/g, "")) && !/tokens\.ts$/.test(file)) report(file, n, "raw-color", raw);
  });
}

// 1. Files
const tsx = [...walk("components/dialogue"), ...walk("app/dialogue")];
for (const f of tsx) {
  if (/app\/dialogue\/ds-parity\//.test(f)) continue; // dev parity harness, not the case study
  const src = read(f);
  if (extname(f) === ".css") checkCss(f, src, false);
  else checkTsx(f, src);
}
if (existsSync(join(ROOT, "app/globals.css"))) checkCss("app/globals.css", read("app/globals.css"), true);

// 2. Duplicate selectors across globals.css and dialogue-product.css
const PRODUCT_CSS = "components/dialogue/product/dialogue-product.css";
if (existsSync(join(ROOT, PRODUCT_CSS)) && existsSync(join(ROOT, "app/globals.css"))) {
  const prod = new Map();
  for (const r of cssRules(read(PRODUCT_CSS))) prod.set(r.sel, r.line);
  for (const r of cssRules(read("app/globals.css")))
    if (prod.has(r.sel) && /dp-|dialogue/.test(r.sel))
      report("app/globals.css", r.line, "dup-selector", `${r.sel}  (also ${PRODUCT_CSS}:${prod.get(r.sel)})`);
}

// 3. Allowlist + figure class on the page
const PAGE = "components/dialogue/DialogueCaseStudyContent.tsx";
if (existsSync(join(ROOT, PAGE))) {
  const page = read(PAGE);
  const allowPath = existsSync(join(ROOT, "design/SYSTEM-COMPONENTS.md"))
    ? join(ROOT, "design/SYSTEM-COMPONENTS.md")
    : new URL("../design/SYSTEM-COMPONENTS.md", import.meta.url).pathname;
  const allowSrc = readFileSync(allowPath, "utf8").split("## Not allowed")[0];
  const allow = new Set([...allowSrc.matchAll(/^- `([\w]+)`/gm)].map((m) => m[1]));
  page.split("\n").forEach((l, i) => {
    const m = l.match(/import\s+(?:type\s+)?([A-Z]\w*)[^"]*from\s+"@\/components\/([^"]+)"/);
    if (m && !/^import type/.test(l) && !allow.has(m[1]) && !allow.has(basename(m[2])))
      report(PAGE, i + 1, "allowlist", `${m[1]} from ${m[2]}`);
  });
  const open = page.match(/<CaseStudyOpen[\s\S]*?<\/CaseStudyOpen>/);
  if (open && /<(DialogueRachelFrame|figure|\w+Figure)\b/.test(open[0]) && !/cs-hero-media-frame|cs-figure/.test(open[0]))
    report(PAGE, page.slice(0, open.index).split("\n").length, "figure-class", "hero figure has no .cs-hero-media-frame/.cs-figure wrapper (escapes the 640 lock)");
  page.split("\n").forEach((l, i) => {
    if (/<figure\b/.test(l) && !/cs-figure/.test(l)) report(PAGE, i + 1, "figure-class", l);
  });
  // Rebuild1: no visible copy scaffold on the page. Drafts use <Proposal>, which renders plain text with data-copy-status.
  page.split("\n").forEach((l, i) => {
    if (/\[PLACEHOLDER|\[Proposal|<Placeholder\b/.test(l)) report(PAGE, i + 1, "copy-scaffold", l.trim());
    if (/alette/.test(l) && /(\?\?|=>)\s*"[123]"/.test(l)) report(PAGE, i + 1, "trial-palette", l.trim());
  });
  // Sprint 3 (program-1207/sprints/S3-BUILD-SPEC.md).
  const lineOf = (idx) => page.slice(0, idx).split("\n").length;
  const starts = [...page.matchAll(/<Section id="([\w-]+)"|<section\s+id="([\w-]+)"/g)];
  starts.forEach((m, k) => {
    const end = k + 1 < starts.length ? starts[k + 1].index : page.indexOf("</article>");
    const n = (page.slice(m.index, end).match(/<ClaimH2\b|<h2\b/g) || []).length;
    if (n !== 1) report(PAGE, lineOf(m.index), "one-h2", `section ${m[1] || m[2]} has ${n} h2`);
  });
  const mainSrc = page.slice(page.indexOf("export function DialogueCaseStudyContent"));
  const ruleNums = [...mainSrc.matchAll(/<RuleHead n="(\d{2})"/g)].map((x) => Number(x[1]));
  if (ruleNums.some((v, k) => v !== k + 1)) report(PAGE, 0, "rule-head", `rule heads must run 01, 02, ... (got ${ruleNums.join(", ")})`);
  if (/function RuleHead/.test(page) && !/function RuleHead[\s\S]{0,400}data-copy-status="proposal"/.test(page))
    report(PAGE, 0, "rule-head", 'RuleHead must carry data-copy-status="proposal" until Mudit signs off');
  if (!/<CaseStudyOpen[\s\S]*?subtitle=/.test(page) || /cs-hero-body/.test(page))
    report(PAGE, 0, "hero-lede", "the what-I-did line must be CaseStudyOpen's subtitle, above the hero");
  page.split("\n").forEach((l, i) => {
    if (/Carbon[^.<]{0,80}counts people out of their own group/.test(l)) report(PAGE, i + 1, "carbon-credit", "Carbon is credited with the own-group rule (OQ 57)");
    // Sprint 7 fix (program-1207/sprints/S7-FIX-SPEC.md F1, OQ 75): no source Mudit wrote has the own-group rule, so the page must not call it his.
    if (/is my rule|rule I wrote/i.test(l)) report(PAGE, i + 1, "owner-claim", "the page claims the chart rule as Mudit's (OQ 75, 104)");
  });
  // Sprint 9 (program-1207/sprints/S9-BUILD-SPEC.md F0.3, OQ 104): no /dialogue source file may claim the chart rule as Mudit's.
  for (const f of [...walk("components/dialogue"), ...walk("app/dialogue"), ...walk("lib/dialogue")])
    if (f !== PAGE) read(f).split("\n").forEach((l, i) => { if (/is my rule|rule I wrote/i.test(l)) report(f, i + 1, "owner-claim", "a /dialogue source claims the chart rule as Mudit's (OQ 104)"); });
  // Sprint 9 F1: the still loads near view.
  const MOTION = "components/dialogue/motion/DialogueDemoVideo.tsx";
  if (existsSync(join(ROOT, MOTION)) && !/<img className="dlg-demo__video"[^>]*loading="lazy"/.test(read(MOTION)))
    report(MOTION, 0, "still-lazy", 'DialogueDemoStill <img> must carry loading="lazy"');
  // Sprint 8 (program-1207/sprints/S8-BUILD-SPEC.md §2): the TOC must track the sections, so a renamed or cut section can't leave a dead link.
  const tocIds = [...(page.match(/DIALOGUE_TOC_ITEMS = \[([\s\S]*?)\];/)?.[1] ?? "").matchAll(/id: "([a-z-]+)"/g)].map((x) => x[1]);
  if (tocIds.length < 6) report(PAGE, 0, "toc-sections", `expected 6 TOC items, found ${tocIds.length}`);
  for (const id of tocIds) {
    if (!new RegExp(`(<Section id="${id}"|\\bid="${id}"\\s)`).test(page)) report(PAGE, 0, "toc-sections", `TOC item ${id} has no section`);
    if (!page.includes(`<Kicker id="${id}" />`)) report(PAGE, 0, "toc-sections", `TOC item ${id} has no kicker`);
  }
  const MUST_PROPOSE = [
    "Every decision below keeps the count in view and makes it the way in to the people behind it.",
    "A percent hides how few people stand behind it: 64% of new shoppers is 9 people out of 14. So the chart leads with the count and the size of its group, and the percent comes second. The templates are adapted from IBM Carbon.",
    "The answer: 225 of 300 shoppers.",
    "Every level at once buried the&nbsp;count, so depth became optional",
    "The flag comes with follow-ups the same interviews can count.",
    "A follow-up answers with a count out of 125. Recorded from my live code recreation. Illustrative data.",
  ];
  for (const s of MUST_PROPOSE) if (!page.includes(`<Proposal>${s}`)) report(PAGE, 0, "proposal-wrap", s);
  // Sprint 4 (program-1207/sprints/S4-BUILD-SPEC.md).
  const noteUses = (mainSrc.match(/<FigureNotes\b/g) || []).length;
  const noteGated = (mainSrc.match(/s2\.s4\.ann \? <FigureNotes\b/g) || []).length;
  if (noteUses !== noteGated) report(PAGE, 0, "figure-notes", `FigureNotes must render only behind ?s4 (${noteGated} of ${noteUses} gated)`);
  for (const [, t] of page.matchAll(/\{ anchor: "[^"]+", text: "([^"]+)" \}/g))
    if (t.trim().split(/\s+/).length > 6) report(PAGE, 0, "figure-notes", `note over 6 words: ${t}`);
  if (/function FigureNotes/.test(page) && !/function FigureNotes[\s\S]{0,3000}data-copy-status="proposal"/.test(page))
    report(PAGE, 0, "figure-notes", 'figure notes must carry data-copy-status="proposal"');
  if (/\.dlg-fig-(pin|dot|badge|ring|box|tag)\b/.test(read("components/dialogue/s2-options.css")))
    report("components/dialogue/s2-options.css", 0, "figure-notes", "no pins, dots, badges, rings, boxes or tags on figure notes");
  // Sprint 5 (program-1207/sprints/S5-BUILD-SPEC.md).
  const heldUses = (mainSrc.match(/live-hero-held\.mp4/g) || []).length;
  const heldGated = /s2\.s5\.hero === "b" && HERO_HELD_READY \? \(\s*<DialogueRachelFrame tone="solution">\s*<StaticFigure figure="hero">\s*<DialogueDemoVideo key="hero-held" src="\/dialogue\/motion\/live-hero-held\.mp4"/.test(mainSrc);
  if (heldUses !== 1 || !heldGated) report(PAGE, 0, "hero-held", `the held hero must render once, only behind ?s5=hero-b and HERO_HELD_READY (${heldUses} uses)`);
  if (!/\) : \(\s*<StaticFigure figure="hero">\s*<ShortFlowSlot id="hero" full/.test(mainSrc)) report(PAGE, 0, "hero-held", "today's hero take must stay the default branch");
  // Sprint 6 (program-1207/sprints/S6-BUILD-SPEC.md).
  const sideUses = (mainSrc.match(/live-side-held\.mp4/g) || []).length;
  const sideGated = /s2\.s6\.side === "b" && SIDE_HELD_READY \? \(\s*<DialogueRachelFrame tone="solution">\s*<StaticFigure figure="counts-open">\s*<DialogueDemoVideo key="side-held" src="\/dialogue\/motion\/live-side-held\.mp4"/.test(mainSrc);
  if (sideUses !== 1 || !sideGated) report(PAGE, 0, "side-held", `the held Counts take must render once, only behind ?s6=side-b and SIDE_HELD_READY (${sideUses} uses)`);
  if (!/\) : \(\s*<StaticFigure figure="counts-open">\s*<ShortFlowSlot id="side" full/.test(mainSrc)) report(PAGE, 0, "side-held", "today's Counts take must stay the default branch");
  // Sprint 6 fix (S6-FIX-SPEC F1, Round 14): the held Counts take opens on the 75, the side the hero does not show.
  const recSrc = readFileSync(new URL("./record-dialogue-motion.mjs", import.meta.url), "utf8");
  if (!/if \(demo === "sidehold"\) \{[^\n]*api\('side\("unsure"\)'\)/.test(recSrc)) report("scripts/record-dialogue-motion.mjs", 0, "side-held", "the held Counts take must open on the 75 open (Round 14)");
  // Sprint 7 (program-1207/sprints/S7-BUILD-SPEC.md §2): /dialogue's openGraph replaces the root's, so it must carry its own image.
  const ogPage = readFileSync(new URL("../app/dialogue/page.tsx", import.meta.url), "utf8");
  if (!/openGraph:\s*\{[\s\S]*images:\s*\[OG\]/.test(ogPage) || !/og-dialogue\.png/.test(ogPage)) report("app/dialogue/page.tsx", 0, "og-card", "the page's openGraph must carry its own share image");
  if (!existsSync(new URL("../public/dialogue/og-dialogue.png", import.meta.url))) report("public/dialogue/og-dialogue.png", 0, "og-card", "the share card file is missing (node scripts/make-dialogue-og.mjs)");
}

// Rebuild1: the preview's template figure renders on /dialogue?charts=1, so its drafts carry no visible prefix either.
const WHY = "app/dev/dialogue-charts/why.tsx";
if (existsSync(join(ROOT, WHY)))
  read(WHY).split("\n").forEach((l, i) => {
    if (/\[Proposal/.test(l)) report(WHY, i + 1, "copy-scaffold", l.trim());
  });

// 4. The homepage card's own gate (states cut, ramp tokens, role tokens), self-test included.
const THUMB_GATE = new URL("./check-thumbnail-card.mjs", import.meta.url).pathname;
if (existsSync(THUMB_GATE)) {
  const r = spawnSync(process.execPath, [THUMB_GATE, ROOT], { encoding: "utf8" });
  if (r.status !== 0) {
    const lines = `${r.stdout}${r.stderr}`.split("\n").filter((l) => /\s(seg-|fill|tone-token|raw-color|travel-dev-only)|FAILED|did not fire/.test(l));
    for (const l of lines.length ? lines : ["check:thumbnail-card failed"]) report("scripts/check-thumbnail-card.mjs", 0, "thumbnail-card", l);
  }
}

// 5. The depth explorations' gate (tokens, reduced motion, sideways switches, dev gate), self-test included.
const DEPTH_GATE = new URL("./check-dialogue-depth.mjs", import.meta.url).pathname;
if (existsSync(DEPTH_GATE)) {
  const r = spawnSync(process.execPath, [DEPTH_GATE, ROOT], { encoding: "utf8" });
  if (r.status !== 0) {
    const lines = `${r.stdout}${r.stderr}`.split("\n").filter((l) => /\s(raw-color|shadow|blur|motion-guard|sideways|duration|lucide|teal|readme|escape-hatch|dev-gate)\s|FAILED|did not fire|good snippet/.test(l));
    for (const l of lines.length ? lines : ["check:dialogue-depth failed"]) report("scripts/check-dialogue-depth.mjs", 0, "dialogue-depth", l);
  }
}

// 6. Palette 1 (blue and brown) is the official chart palette on /dialogue (Mudit, Dec 14 2026, TASTE line 85; it retires ramp B for chart fills). Strict since r1214 part 2:
// every page root on /dialogue, /dialogue/short and /dialogue/flows sets the literal data-pal="1", with no expression and no query override, and lib/dialogue/s2.ts
// has no s2pal parse. (Earlier rounds allowed a query override that fell back to "1", and ramp B was the default.)
{
  const S2 = "lib/dialogue/s2.ts";
  for (const f of ["components/dialogue/short/DialogueShortContent.tsx", PAGE, "components/dialogue/flows/DialogueFlowsWorkbench.tsx"]) if (existsSync(join(ROOT, f))) {
    const lines = read(f).split("\n");
    const idx = lines.findIndex((l) => /\bdata-pal=/.test(l));
    if (idx < 0) report(f, 1, "s2-default", 'page root has no data-pal, it must be the literal "1"');
    else if (!/data-pal="1"/.test(lines[idx]) || /data-pal=\{/.test(lines[idx])) report(f, idx + 1, "s2-default", `data-pal is not the literal "1": ${lines[idx].trim().slice(0, 140)}`);
    lines.forEach((l, i) => { if (/s2pal|s2\.pal\b|searchParams[^;]*\bpal\b/.test(l) && !/^\s*(\/\/|\/\*|\*)/.test(l) && !/removed|is gone/.test(l)) report(f, i + 1, "s2-default", `a query reads the palette: ${l.trim().slice(0, 140)}`); });
  }
  if (existsSync(join(ROOT, S2)))
    read(S2).split("\n").forEach((l, i) => {
      if (/s2pal|\bpal\b\s*[:=?]|\.pal\b/.test(l) && !/^\s*(\/\/|\/\*|\*)/.test(l) && !/is gone/.test(l)) report(S2, i + 1, "s2-default", `palette parse in s2.ts: ${l.trim()}`);
    });
  if (existsSync(join(ROOT, "app/globals.css"))) {
    const g = read("app/globals.css").split("\n");
    const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    const rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
    const lum = (h) => { const [r, gg, b] = rgb(h).map(lin); return 0.2126 * r + 0.7152 * gg + 0.0722 * b; };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const hsl = (h) => {
      const [r, gg, b] = rgb(h).map((v) => v / 255);
      const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), d = mx - mn;
      if (!d) return { h: 0, s: 0 };
      const l = (mx + mn) / 2, s = d / (1 - Math.abs(2 * l - 1));
      const hh = mx === r ? ((gg - b) / d) % 6 : mx === gg ? (b - r) / d + 2 : (r - gg) / d + 4;
      return { h: (hh * 60 + 360) % 360, s };
    };
    const RESERVED = ["#8e0f60", "#005d5d", "#9ef0f0", "#b43f7f"];
    const PAL_CSS = "styles/dialogue-chart-palettes.css";
    const series = existsSync(join(ROOT, PAL_CSS)) ? [...read(PAL_CSS).matchAll(/--dp-series-\d:\s*(#[0-9a-fA-F]{6})/g)].map((m) => m[1].toLowerCase()) : [];
    const darkAt = g.findIndex((l) => /--figure-well-dialogue:\s*#1b1e21/i.test(l));
    for (const name of ["violet", "copper", "muted"]) {
      const hits = g.map((l, i) => ({ i, m: l.match(new RegExp(`--dlg-annot-ink-${name}:\\s*(#[0-9a-fA-F]{6})`)) })).filter((x) => x.m);
      if (hits.length !== 2) { report("app/globals.css", 0, "annot-ink", `--dlg-annot-ink-${name} needs one light and one dark value, found ${hits.length}`); continue; }
      for (const { i, m } of hits) {
        const hex = m[1].toLowerCase();
        const dark = darkAt >= 0 && Math.abs(i - darkAt) <= 6;
        for (const w of dark ? ["#1b1e21"] : ["#eceae4", "#ffffff"]) {
          const r = ratio(hex, w);
          if (r < 4.5) report("app/globals.css", i + 1, "annot-ink", `${hex} is ${r.toFixed(2)}:1 on ${w}, needs 4.5`);
        }
        if (RESERVED.includes(hex) || series.includes(hex)) report("app/globals.css", i + 1, "annot-ink", `${hex} is a reserved or series colour`);
        const a = hsl(hex);
        if (a.s >= 0.15) for (const ref of ["#8e0f60", "#005d5d"]) {
          const dh = Math.abs(a.h - hsl(ref).h), d = Math.min(dh, 360 - dh);
          if (d < 30) report("app/globals.css", i + 1, "annot-ink", `${hex} hue is ${d.toFixed(0)} degrees from ${ref}`);
        }
      }
    }
  }
}

const byRule = {};
for (const p of problems) byRule[p.rule] = (byRule[p.rule] || 0) + 1;
for (const p of problems) console.log(`${p.file}:${p.line}  ${p.rule}  ${p.text}`);
const summary = Object.entries(byRule).map(([k, v]) => `${k}=${v}`).join(" ") || "clean";
if (problems.length) {
  console.error(`\ncheck:dialogue-system FAILED, ${problems.length} problems (${summary})`);
  process.exit(1);
}
console.log(`check:dialogue-system OK, ${tsx.length + 1} files`);
