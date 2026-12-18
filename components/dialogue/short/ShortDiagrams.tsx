"use client";

/* r1219: compact visual diagrams and real-UI interaction labs (?d1=a|b|c, ?d2=a|b|c). */

import { ArrowCounterClockwise, ArrowLineDown, ArrowLineUp } from "@phosphor-icons/react/dist/ssr";
import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import DialogueChartLibrary from "@/components/dialogue/DialogueChartLibrary";
import DialogueRachelFrame from "@/components/dialogue/DialogueRachelFrame";
import { FRIDAY_TOTAL } from "@/components/dialogue/depth/hearthside";
import ChartBarList from "@/components/dialogue/product/chart/ChartBarList";
import ChartStackedBar from "@/components/dialogue/product/chart/ChartStackedBar";
import ChartVizCard from "@/components/dialogue/product/chart/ChartVizCard";
import { dialogueProductFontClassName } from "@/components/dialogue/product/fonts";
import { ChevronUpIcon, WaveformIcon } from "@/components/dialogue/product/icons";
import SourcePill from "@/components/dialogue/product/SourcePill";
import ShortDepthEntry from "@/components/dialogue/short/ShortDepthEntry";
import ShortQuoteTray from "@/components/dialogue/short/ShortQuoteTray";
import { ACC_REST_CAP, ACCORDION_COMPARE, COUNTS_FRAMES, DEPTH_ARC, SOLUTION_LAYERS } from "@/components/dialogue/short/shortCopy";
import { useShortOpts } from "@/components/dialogue/short/useShortOpts";
import { ASK_ROW_QUOTES } from "@/lib/dialogue/product/sampleData";

const P = "proposal";

function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg className={`dlg-fig__arrow ${className}`} width="24" height="12" viewBox="0 0 48 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      <path d="M2 12H45M35 3L45 12L35 21" />
    </svg>
  );
}

function Frame({ name, children, className = "" }: { name: string; children: ReactNode; className?: string }) {
  return (
    <figure className="cs-figure dialogue-live-block" data-fig={name}>
      <DialogueRachelFrame tone="solution" className={`dlg-fig ${className}`}>{children}</DialogueRachelFrame>
    </figure>
  );
}

/* D3a: compact Before vs. After three-step speed-versus-depth visual. */
export function SolutionLayersFigure() {
  const s = SOLUTION_LAYERS;
  return (
    <Frame name="solution-layers" className="dlg-fig--layers">
      <div className="dlg-layers__before">
        <span className="dlg-layers__tag" data-copy-status={P}>{s.beforeLabel}</span>
        <span className="dlg-fig__sub" data-copy-status={P}>{s.beforeSub}</span>
      </div>
      <div className="dlg-layers__after">
        <div className="dlg-layers__head">
          <span className="dlg-layers__tag dlg-layers__tag--kept" data-copy-status={P}>{s.afterLabel}</span>
          {s.afterSub ? <span className="dlg-fig__sub" data-copy-status={P}>{s.afterSub}</span> : null}
        </div>
        <ol className="dlg-layers__steps" aria-label="Progressive depth inside one answer card">
          {s.steps.map((st, i) => (
            <Fragment key={st.title}>
              {i > 0 ? <li className="dlg-layers__arrow" aria-hidden><Arrow /></li> : null}
              <li className="dlg-fig__node dlg-layers__node">
                <span className="dlg-layers__kicker" data-copy-status={P}>{st.tag}</span>
                <span className="dlg-fig__title" data-copy-status={P}>{st.title}</span>
              </li>
            </Fragment>
          ))}
        </ol>
      </div>
    </Frame>
  );
}

/* D7-arc: 4-step plain-English visual progression strip at the top of #depth. r1219 Opus: each step is a real jump to the figure
   that shows it (a Part 2 reader read the numbered steps as a selector that did nothing). The target briefly outlines on arrival. */
const ARC_TARGET = ["depth-dropped-pairs", "depth-entries", "depth-acc-compare", "depth-acc-compare"] as const;

function jumpToFigure(name: string) {
  const el = document.querySelector<HTMLElement>(`[data-fig="${name}"]`);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  el.removeAttribute("data-flash");
  requestAnimationFrame(() => el.setAttribute("data-flash", ""));
  window.setTimeout(() => el.removeAttribute("data-flash"), 1400);
}

export function DepthArcFigure() {
  return (
    <Frame name="depth-arc" className="dlg-fig--arc">
      <ol className="dlg-arc" aria-label="Depth entry iterations">
        {DEPTH_ARC.map((item, i) => (
          <li key={item.step} className="dlg-fig__node dlg-arc__node" data-kept={"kept" in item ? "" : undefined}>
            <button type="button" className="dlg-arc__jump" onClick={() => jumpToFigure(ARC_TARGET[i])} aria-label={`${item.title}: show it below`}>
              <span className="dlg-fig__title dlg-arc__title" data-copy-status={P}>{item.title}</span>
            </button>
          </li>
        ))}
      </ol>
    </Frame>
  );
}

const ACC_FINDING = "225 of 300 read it as this Friday.";
const ACC_SEGMENTS = [
  { id: "friday", label: "Friday", value: 225, focal: true },
  { id: "unsure", label: "Unsure", value: 75, remainder: true },
];

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

function animateScrollTop(el: HTMLElement | null, to: number, ms = 360) {
  if (!el) return;
  const reduced =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const target = Math.max(0, Math.min(to, el.scrollHeight - el.clientHeight));
  if (reduced || ms <= 0) {
    el.scrollTop = target;
    return;
  }
  const from = el.scrollTop;
  if (Math.abs(target - from) < 1) return;
  const t0 = performance.now();
  const step = (now: number) => {
    const p = Math.min(1, (now - t0) / ms);
    el.scrollTop = from + (target - from) * easeOutCubic(p);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** Real Dialogue UI rendering of Accordion A (unpinned, uncontained, broken +223 more),
 *  Accordion B (boxed tray, still unpinned, broken +223 more), and Final Accordion C
 *  (real ShortDepthEntry + ShortQuoteTray: pinned count, Hover A, 1-2 paging, inline clip). */
function RealAccViewport({
  variant,
  compact = false,
  scrollRef,
  onScrollState,
  playing,
  onPlay,
  deadHit,
  onDeadMore,
}: {
  variant: "a" | "b" | "c";
  compact?: boolean;
  scrollRef: React.RefObject<HTMLDivElement | null>;
  onScrollState?: (scrolled: boolean) => void;
  playing: string | null;
  onPlay: (p: string | null) => void;
  deadHit: boolean;
  onDeadMore: () => void;
}) {
  const [openId, setOpenId] = useState<string | null>("friday");

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el || !onScrollState) return;
    onScrollState(el.scrollTop > 24);
  };

  const legacyQuotes = ASK_ROW_QUOTES.split.friday.slice(0, 2); // two shown + "+223 more" = 225

  return (
    <div
      ref={scrollRef}
      onScroll={handleScroll}
      className={`dp-study-chat__scroll dlg-acc-lab__scroll ${compact ? "dlg-acc-lab__scroll--compact" : ""}`}
      data-acc-variant={variant}
    >
      <div className={`dialogue-product-root dp-chat-panel-typography dlg-acc-lab__root ${dialogueProductFontClassName}`}>
        <ChartVizCard>
          {variant === "c" ? (
            <ShortDepthEntry
              form="split"
              pinTitle={<span data-copy-status={P}>{ACC_FINDING}</span>}
              segments={ACC_SEGMENTS}
              total={FRIDAY_TOTAL}
              openId={openId}
              onOpenChange={(id) => {
                setOpenId(id);
                onPlay(null);
              }}
              renderSample={(id) => {
                const list = id === "unsure" ? ASK_ROW_QUOTES.split.unsure : ASK_ROW_QUOTES.split.friday;
                const total = id === "unsure" ? 75 : 225;
                return <ShortQuoteTray quotes={list} total={total} playing={playing} onPlay={onPlay} />;
              }}
            />
          ) : (
            <div className="dlg-acc-legacy" data-variant={variant}>
              <p className="dp-chart-title" data-copy-status={P}>{ACC_FINDING}</p>
              <div className="dp-chart-root dp-chart-stack" data-segments="2">
                <div className="dp-chart-stack__bar">
                  <span className="dp-chart-stack__seg" data-focal="" data-index="0" data-tone="focal" style={{ width: "75%" }} />
                  <span className="dp-chart-stack__seg" data-index="1" data-tone="neutral" style={{ width: "25%" }} />
                </div>
              </div>
              <div className={`dlg-acc-legacy__group ${variant === "b" ? "dlg-acc-legacy__group--tray" : ""}`}>
                <div className="dlg-acc-legacy__row">
                  <span className="dp-chart-stack__swatch dlg-depth-entry__swatch" data-index="0" aria-hidden />
                  <span className="dlg-depth-entry__label">Friday</span>
                  <span className="dlg-depth-entry__count">225</span>
                  <span className="dlg-depth-entry__chev" aria-hidden><ChevronUpIcon /></span>
                </div>
                <div className="dp-clip-quotes dlg-acc-legacy__quotes">
                  {legacyQuotes.map((q) => (
                    <div key={q.participant} className="dp-clip-quote">
                      <p className="dp-clip-quote__who">
                        <WaveformIcon className="dp-clip-quote__icon" />
                        <span className="dp-clip-quote__name">{q.participant}</span>
                        <span className="dp-clip-quote__time">{q.time}</span>
                      </p>
                      <p className="dp-clip-quote__text">{q.quote}</p>
                    </div>
                  ))}
                </div>
                <div className="dlg-acc-legacy__more" data-dead={deadHit ? "" : undefined}>
                  <SourcePill name="+223 more" time="" onClick={onDeadMore} />
                  {deadHit ? (
                    <span className="dlg-acc-legacy__dead-note" role="status" data-copy-status={P}>
                      Nowhere in chat for 223 more.
                    </span>
                  ) : null}
                </div>
              </div>
              <div className="dlg-acc-legacy__row dlg-acc-legacy__row--closed">
                <span className="dp-chart-stack__swatch dlg-depth-entry__swatch" data-index="1" aria-hidden />
                <span className="dlg-depth-entry__label">Unsure</span>
                <span className="dlg-depth-entry__count">75</span>
              </div>
            </div>
          )}
        </ChartVizCard>
      </div>
    </div>
  );
}

function splitTag(text: string) {
  const i = text.indexOf(": ");
  return (
    <span className="dlg-short-fighead" data-copy-status={P}>
      <span className="dlg-short-fighead__tag">{text.slice(0, i + 1)}</span>{" "}
      <span className="dlg-short-fighead__text">{text.slice(i + 2)}</span>
    </span>
  );
}

/** Where a panel rests: its first quote just under the top edge (under the pinned header in C), so the count is visibly gone
 *  in A and B and visibly pinned in C, in a still, with no click. */
function restScrollTop(el: HTMLElement, target?: HTMLElement | null) {
  const q = target ?? el.querySelector<HTMLElement>(".dp-clip-quote");
  if (!q) return 0;
  const pin = el.querySelector<HTMLElement>(".dlg-depth-pin");
  // The pin sticks at its own `top` (negative inside the padded compact scroll), so only offsetHeight + top of it covers the view.
  const covered = pin ? pin.offsetHeight + (parseFloat(getComputedStyle(pin).top) || 0) : 0;
  const contentTop = q.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop;
  return Math.max(0, contentTop - covered - 8);
}

/* r1219 Opus default (?d2=a): Dropped A or B beside Final C, both resting at the same point down the thread. Every Neon flow still
   works inside it: "+223 more" dead-ends, the C pager pages, a tapped quote plays its clip in place, and the well button scrolls both
   back to the top (where they look the same) and down again (where they part). */
function AccSplitAtRest() {
  const { words } = useShortOpts();
  const { scrapped, final: fin } = ACCORDION_COMPARE;
  const [pick, setPick] = useState<"a" | "b">("a");
  const [atTop, setAtTop] = useState(false);
  const [playing, setPlaying] = useState<string | null>(null);
  const [deadHit, setDeadHit] = useState(false);
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);

  const settle = useCallback((ms: number) => {
    for (const el of [left.current, right.current]) if (el) animateScrollTop(el, restScrollTop(el), ms);
    setAtTop(false);
  }, []);

  // Rest scrolled on first paint, after fonts settle, on resize and whenever A and B swap.
  useEffect(() => {
    let raf = requestAnimationFrame(() => requestAnimationFrame(() => settle(0)));
    const onResize = () => settle(0);
    document.fonts?.ready.then(() => settle(0)).catch(() => {});
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      raf = 0;
      window.removeEventListener("resize", onResize);
    };
  }, [pick, settle]);

  // C pages two quotes at a time: after a page turn, or a quote that starts its clip, bring that quote up under the pinned count.
  useEffect(() => {
    const el = right.current;
    if (!el) return;
    const onClick = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest("[data-acc-next], [data-acc-prev]")) return;
      requestAnimationFrame(() => requestAnimationFrame(() => animateScrollTop(el, restScrollTop(el), 240)));
    };
    el.addEventListener("click", onClick);
    return () => el.removeEventListener("click", onClick);
  }, []);
  useEffect(() => {
    const el = right.current;
    if (!el || !playing) return;
    const raf = requestAnimationFrame(() => {
      const q = el.querySelector<HTMLElement>(".dp-clip-quote[data-playing]");
      if (q) animateScrollTop(el, restScrollTop(el, q), 320);
    });
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const toggleTop = () => {
    if (atTop) settle(380);
    else {
      animateScrollTop(left.current, 0, 380);
      animateScrollTop(right.current, 0, 380);
      setAtTop(true);
    }
  };

  return (
    <Frame name="depth-acc-compare" className="dlg-fig--acc dlg-fig--acc-split dlg-fig--acc-rest">
      {/* Icon-only, on the well like the player's controls: up shows both panels at the top, where A and C look the same; down returns to rest. */}
      <button
        type="button"
        className="dlg-acc-act dlg-acc-act--icon dlg-acc-rest__top"
        aria-label={atTop ? "Scroll both down to the quotes" : "Scroll both to the top"}
        title={atTop ? "Scroll down" : "Back to top"}
        onClick={toggleTop}
      >
        {atTop ? <ArrowLineDown size={16} weight="bold" aria-hidden /> : <ArrowLineUp size={16} weight="bold" aria-hidden />}
      </button>
      <div className="dlg-acc-grid dlg-acc-split-grid">
        <div className="dlg-acc-split__col">
          <div className="dlg-acc-split__head">
            <span className="dlg-short-fighead" data-copy-status={P}>
              <span className="dlg-short-fighead__tag">Dropped:</span> <span className="dlg-short-fighead__text">Accordion</span>
            </span>
            <span className="dlg-seg-bar dlg-acc-split__pick" role="group" aria-label="Dropped accordion A or B">
              {scrapped.map((it) => (
                <button
                  key={it.id}
                  type="button"
                  className="dlg-seg-bar__btn"
                  aria-pressed={pick === it.id}
                  onClick={() => {
                    setPick(it.id);
                    setDeadHit(false);
                  }}
                >
                  <span data-copy-status={P} aria-label={it.short}>{it.id.toUpperCase()}</span>
                </button>
              ))}
            </span>
          </div>
          <RealAccViewport
            variant={pick}
            compact
            scrollRef={left}
            playing={null}
            onPlay={() => {}}
            deadHit={deadHit}
            onDeadMore={() => {
              setDeadHit(false);
              requestAnimationFrame(() => setDeadHit(true));
            }}
          />
        </div>
        <div className="dlg-acc-split__col dlg-acc-split__col--final">
          <div className="dlg-acc-split__head">{splitTag(fin.tag)}</div>
          <RealAccViewport
            variant="c"
            compact
            scrollRef={right}
            playing={playing}
            onPlay={setPlaying}
            deadHit={false}
            onDeadMore={() => {}}
          />
        </div>
      </div>
      {/* r1219 Part 3: all three Part 2 readers asked why C beat A and B, so the reason stays in the default, in its shortest form. */}
      <p className="dlg-fig__sub dlg-acc-rest__cap" data-copy-status={P}>
        {words !== "b" ? (pick === "a" ? ACC_REST_CAP.leanA : ACC_REST_CAP.leanB) : pick === "a" ? ACC_REST_CAP.a : ACC_REST_CAP.b}
      </p>
    </Frame>
  );
}

/* D7e: Real Dialogue UI Accordion A/B vs Final C. ?d2=a (r1219 Opus default): AccSplitAtRest above. ?d2=b: Neon's interactive 448px
   flow lab with its 3-way comparison rail. ?d2=c: the same lab, paired with the tabbed EntriesFigure. */
export function AccordionCompareFigure() {
  const { d2 } = useShortOpts();
  const [active, setActive] = useState<"a" | "b" | "c">("c");
  const [scrolled, setScrolled] = useState(false);
  const [playing, setPlaying] = useState<string | null>(null);
  const [deadHit, setDeadHit] = useState(false);

  const mainScroll = useRef<HTMLDivElement>(null);

  const { scrapped, final: fin } = ACCORDION_COMPARE;
  const items = [
    { id: "a" as const, tag: scrapped[0].tag, short: scrapped[0].short, text: scrapped[0].fault, final: false },
    { id: "b" as const, tag: scrapped[1].tag, short: scrapped[1].short, text: scrapped[1].fault, final: false },
    { id: "c" as const, tag: fin.tag, short: fin.short, text: fin.win, final: true },
  ];

  const selectVariant = useCallback((v: "a" | "b" | "c") => {
    setActive(v);
    setPlaying(null);
    setDeadHit(false);
    requestAnimationFrame(() => {
      const el = mainScroll.current;
      if (!el) return;
      if (v === "c") {
        animateScrollTop(el, 0, 240);
        setScrolled(false);
      } else {
        // Demonstrate A/B's core failure immediately: scrolling pushes the count off-screen.
        animateScrollTop(el, 116, 360);
        setScrolled(true);
      }
    });
  }, []);

  const toggleScroll = () => {
    const next = !scrolled;
    setScrolled(next);
    animateScrollTop(mainScroll.current, next ? 128 : 0, 360);
  };

  const toggleClip = () => {
    const next = playing ? null : "Ana";
    setPlaying(next);
    if (next) {
      requestAnimationFrame(() => {
        animateScrollTop(mainScroll.current, 96, 320);
        setScrolled(true);
      });
    }
  };

  const triggerDeadMore = () => {
    setDeadHit(false);
    requestAnimationFrame(() => {
      setDeadHit(true);
      animateScrollTop(mainScroll.current, 260, 320);
      setScrolled(true);
    });
  };

  // r1219 Opus: the default is the split that rests already scrolled (AccSplitAtRest); ?d2=b|c keep Neon's 448px lab.
  if (d2 !== "b" && d2 !== "c") return <AccSplitAtRest />;

  return (
    <Frame name="depth-acc-compare" className="dlg-fig--acc dlg-fig--acc-lab">
      <div className="dlg-acc-lab">
        <div className="dlg-acc-bar">
          <span className="dlg-acc-status" data-pinned={active === "c" ? "" : undefined} data-copy-status={P}>
            {active === "c"
              ? scrolled
                ? "Count pinned at top"
                : "Count stays pinned"
              : scrolled
                ? "Count scrolled off"
                : "Header unpinned"}
          </span>
          <div className="dlg-acc-bar__acts">
            <button
              type="button"
              className="dlg-acc-act"
              aria-pressed={scrolled}
              onClick={toggleScroll}
              data-copy-status={P}
            >
              {scrolled ? "Top" : "Scroll"}
            </button>
            {active === "c" ? (
              <button
                type="button"
                className="dlg-acc-act"
                aria-pressed={playing !== null}
                onClick={toggleClip}
                data-copy-status={P}
              >
                {playing ? "Hide clip" : "Play clip"}
              </button>
            ) : (
              <button
                type="button"
                className="dlg-acc-act"
                aria-pressed={deadHit}
                onClick={triggerDeadMore}
                data-copy-status={P}
              >
                +223 more
              </button>
            )}
          </div>
        </div>

        <div className="dlg-acc-lab__stage" data-final={active === "c" ? "" : undefined}>
          <RealAccViewport
            variant={active}
            scrollRef={mainScroll}
            onScrollState={setScrolled}
            playing={playing}
            onPlay={setPlaying}
            deadHit={deadHit}
            onDeadMore={triggerDeadMore}
          />
        </div>

        <div className="dlg-acc-grid dlg-acc-rail" role="group" aria-label="Compare Accordion A, B, and C">
          {items.map((it) => (
            <button
              key={it.id}
              type="button"
              className={`dlg-fig__node dlg-acc-rail__btn ${it.final ? "dlg-acc-rail__btn--final" : ""}`}
              aria-pressed={active === it.id}
              onClick={() => selectVariant(it.id)}
            >
              {splitTag(it.tag)}
              <span className="dlg-fig__sub" data-copy-status={P}>{it.text}</span>
            </button>
          ))}
        </div>
      </div>
    </Frame>
  );
}

/* D5 (r1219 Opus): why one split bar. ?d1=a (default): one real 448px answer card plays the actual iteration as motion. The two
   columns lie down into two rows, then the 75 slides into the empty end of the 225 track and the second track folds away, so the
   card ends as the shipped split bar. A rail of three steps (Mudit's verbatim labels and captions, each with a small glyph of its
   shape) morphs the card to that step; Replay on the well replays it. Reduced motion and the first paint rest on the split bar.
   ?d1=b: the three shapes as 448px cards stacked at chat scale. ?d1=c: the r1218 2-up explored cards and the final card, with the
   rejected hatching and 225 + 75 = 300 bracket removed. Labels and captions stay verbatim in every option. */
type D1Shape = "cols" | "rows" | "bar";
const D1_SHAPES: readonly D1Shape[] = ["cols", "rows", "bar"];
const D1_SIDES = [
  { id: "friday", label: "Friday", value: 225, index: 0, tone: "focal" as const, focal: true },
  { id: "unsure", label: "Unsure", value: 75, index: 1, tone: "neutral" as const, focal: false },
];

function D1Glyph({ shape }: { shape: D1Shape }) {
  return (
    <span className="dlg-d1g" data-shape={shape} aria-hidden>
      <span className="dlg-d1g__t" data-side="friday" />
      <span className="dlg-d1g__t" data-side="unsure" />
      <span className="dlg-d1g__b" data-side="friday" />
      <span className="dlg-d1g__b" data-side="unsure" />
    </span>
  );
}

function CountsMorphFigure() {
  const f = COUNTS_FRAMES;
  // First paint, no-JS and reduced motion all rest on the shipped split bar.
  const [shape, setShape] = useState<D1Shape>("bar");
  const [instant, setInstant] = useState(false);
  const [playing, setPlaying] = useState(false);
  const fig = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const played = useRef(false);

  const reduced = () =>
    typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  /* Jump to a shape with no transition (the rewind before a replay), then let transitions back on two frames later. */
  const jump = useCallback((to: D1Shape) => {
    setInstant(true);
    setShape(to);
    requestAnimationFrame(() => requestAnimationFrame(() => setInstant(false)));
  }, []);
  const play = useCallback(() => {
    clear();
    if (reduced()) {
      jump("bar");
      return;
    }
    jump("cols");
    setPlaying(true);
    timers.current.push(window.setTimeout(() => setShape("rows"), 900));
    timers.current.push(window.setTimeout(() => setShape("bar"), 900 + 1500));
    timers.current.push(window.setTimeout(() => setPlaying(false), 900 + 1500 + 700));
  }, [jump]);

  /* Plays once, the first time the card is mostly in view. It rewinds to two columns while still below the fold, so the
     reader never sees the split bar flick back. */
  useEffect(() => {
    const el = fig.current;
    if (!el || reduced() || typeof IntersectionObserver === "undefined") return;
    const early = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !played.current && e.boundingClientRect.top > window.innerHeight * 0.6) jump("cols");
    }, { rootMargin: "0px 0px 240px 0px" });
    const inView = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !played.current) {
        played.current = true;
        play();
      }
    }, { threshold: 0.6 });
    early.observe(el);
    inView.observe(el);
    return () => {
      early.disconnect();
      inView.disconnect();
      clear();
    };
  }, [jump, play]);

  const pick = (to: D1Shape) => {
    clear();
    played.current = true;
    setPlaying(false);
    if (reduced()) jump(to);
    else setShape(to);
  };

  return (
    <Frame name="counts-explored" className="dlg-fig--counts dlg-fig--counts-morph">
      <div ref={fig} className="dlg-d1m-wrap">
        <button
          type="button"
          className="dlg-acc-act dlg-acc-act--icon dlg-d1m__replay"
          onClick={() => { played.current = true; play(); }}
          aria-label="Replay columns to one bar"
          title="Replay"
          data-playing={playing ? "" : undefined}
        >
          <ArrowCounterClockwise size={16} weight="bold" aria-hidden />
        </button>
        <div className="dlg-d1-stage dlg-d1m-stage">
          <div className="dlg-live dlg-fig__card dlg-d1m" data-shape={shape} data-instant={instant ? "" : undefined} inert aria-hidden>
            <div className={`dialogue-product-root dp-chat-panel-typography ${dialogueProductFontClassName}`}>
              <ChartVizCard>
                <div className="dlg-d1m__plot">
                  {D1_SIDES.map((s) => (
                    <span key={`t-${s.id}`} className="dlg-d1m__track" data-side={s.id} />
                  ))}
                  {D1_SIDES.map((s) => (
                    <span
                      key={`b-${s.id}`}
                      className="dp-chart-stack__seg dlg-d1m__bar"
                      data-side={s.id}
                      data-index={s.index}
                      data-tone={s.tone}
                      data-focal={s.focal ? "" : undefined}
                    />
                  ))}
                  {/* One label set per shape; only the active one is visible (the others are visibility: hidden, so they stay out of innerText). */}
                  <span className="dlg-d1m__labels" data-for="cols">
                    {D1_SIDES.map((s) => (
                      <Fragment key={s.id}>
                        <span className="dlg-d1m__num" data-side={s.id}>{s.value}</span>
                        <span className="dlg-d1m__name" data-side={s.id}>{s.label}</span>
                      </Fragment>
                    ))}
                  </span>
                  <span className="dlg-d1m__labels" data-for="rows">
                    {D1_SIDES.map((s) => (
                      <span key={s.id} className="dlg-d1m__rowhead" data-side={s.id}>
                        <span className="dlg-d1m__name">{s.label}</span>
                        <span className="dlg-d1m__num">{s.value}</span>
                      </span>
                    ))}
                  </span>
                  <span className="dlg-d1m__labels dp-chart-stack__lanes" data-for="bar">
                    {D1_SIDES.map((s) => (
                      <span key={s.id} className="dp-chart-stack__lane" data-focal={s.focal ? "" : undefined}>
                        <span className="dp-chart-stack__swatch" data-focal={s.focal ? "" : undefined} data-index={s.index} data-tone={s.tone} aria-hidden />
                        <span className="dp-chart-stack__lane-label">{s.label}</span>
                        <span className="dp-chart-stack__lane-value"><span className="dp-chart-stack__lane-count">{s.value}</span></span>
                      </span>
                    ))}
                  </span>
                </div>
              </ChartVizCard>
            </div>
          </div>
        </div>
        <ol className="dlg-d1-rail" aria-label="Count shapes, in the order they were tried">
          {D1_SHAPES.map((sh, i) => {
            const [t, r] = f.explored[i].split(": ");
            return (
              <li key={sh} className="dlg-d1-rail__item">
                <button
                  type="button"
                  className="dlg-fig__node dlg-d1-rail__btn"
                  data-final={sh === "bar" ? "" : undefined}
                  aria-pressed={shape === sh}
                  onClick={() => pick(sh)}
                >
                  <D1Glyph shape={sh} />
                  <span className="dlg-short-fighead" data-copy-status={P}>
                    <span className="dlg-short-fighead__tag">{t}:</span> <span className="dlg-short-fighead__text">{r}</span>
                  </span>
                  <span className="dlg-match__note" data-copy-status={P}>{f.under[i]}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </Frame>
  );
}

export function CountsExploredFigure() {
  const { d1 } = useShortOpts();
  const f = COUNTS_FRAMES;
  const rows = [
    { label: "Friday", value: 225, display: "225", focal: true, remainder: false },
    { label: "Unsure", value: 75, display: "75", focal: false, remainder: true },
  ];
  const [tag, rest] = [f.explored[2].split(": ")[0], f.explored[2].split(": ")[1]];

  if (d1 !== "b" && d1 !== "c") return <CountsMorphFigure />;

  const finalCard = (
    <div className="dlg-live dlg-fig__card" inert aria-hidden>
      <div className={`dialogue-product-root dp-chat-panel-typography ${dialogueProductFontClassName}`}>
        <ChartVizCard>
          <ChartStackedBar
            lanes
            total={FRIDAY_TOTAL}
            segments={[
              { label: "Friday", value: 225, display: "225", focal: true },
              { label: "Unsure", value: 75, display: "75", remainder: true },
            ]}
          />
        </ChartVizCard>
      </div>
    </div>
  );

  const colsCard = (
    <div className="dlg-live dlg-fig__card dlg-d1-cols" inert aria-hidden>
      <div className={`dialogue-product-root dp-chat-panel-typography dlg-templates__panel dlg-mini ${dialogueProductFontClassName}`} data-neutral="">
        <ChartVizCard>
          <ChartBarList vertical rows={rows} max={FRIDAY_TOTAL} />
        </ChartVizCard>
      </div>
    </div>
  );

  const rowsCard = (
    <div className="dlg-live dlg-fig__card dlg-d1-rows" inert aria-hidden>
      <div className={`dialogue-product-root dp-chat-panel-typography dlg-templates__panel dlg-mini ${dialogueProductFontClassName}`} data-neutral="">
        <ChartVizCard>
          <ChartBarList rows={rows} max={FRIDAY_TOTAL} />
        </ChartVizCard>
      </div>
    </div>
  );

  if (d1 === "b") {
    const items = [
      { head: f.explored[0], note: f.under[0], card: colsCard },
      { head: f.explored[1], note: f.under[1], card: rowsCard },
      { head: f.explored[2], note: f.under[2], card: finalCard },
    ];
    return (
      <Frame name="counts-explored" className="dlg-fig--counts dlg-fig--counts-stack">
        <div className="dlg-d1-stack">
          {items.map((it) => {
            const [t, r] = it.head.split(": ");
            return (
              <div key={it.head} className="dlg-d1-stack__item">
                <p className="dlg-short-fighead" data-copy-status={P}>
                  <span className="dlg-short-fighead__tag">{t}:</span> <span className="dlg-short-fighead__text">{r}</span>
                </p>
                {it.card}
                <p className="dlg-match__note" data-copy-status={P}>{it.note}</p>
              </div>
            );
          })}
        </div>
      </Frame>
    );
  }

  return (
    <Frame name="counts-explored" className="dlg-fig--counts">
      <div className="dlg-fig__explored">
        <DialogueChartLibrary countsExplored countsCompact countsNotes={[f.under[0], f.under[1]]} />
      </div>
      <div className="dlg-fig__final">
        <p className="dlg-short-fighead" data-copy-status={P}>
          <span className="dlg-short-fighead__tag">{tag}:</span> <span className="dlg-short-fighead__text">{rest}</span>
        </p>
        {finalCard}
        <p className="dlg-match__note" data-copy-status={P}>{f.under[2]}</p>
      </div>
    </Frame>
  );
}
