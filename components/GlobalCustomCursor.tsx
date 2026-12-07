"use client";

import { useEffect } from "react";
import { useDialKit } from "dialkit";
import { cssEase, EASE_OPACITY } from "@/lib/motion";
import {
  type ProjectCardId,
  type TrailColor,
  type TrailMode,
  PROJECT_PALETTE,
  SITE_ACCENT_FALLBACK,
  isProjectCardId,
  parseTrailMode,
  pickTrailHex,
  projectFromPath,
  resolveCycleColor,
  resolveSectionColor,
} from "@/lib/trailPalette";

const PRESS_EASE = cssEase(EASE_OPACITY);
const PRESS_IN_MS = 90;
const PRESS_OUT_MS = 140;

// Pool size for the echo trail — always allocated in full so the Trail
// "echoCount" dial can be tuned live without remounting the cursor; only the
// first N (per dial) are ever animated/shown, the rest sit hidden.
const MAX_ECHO = 16;
const CURSOR_COLOR_KEY = "ps3cp_cursor_color";
const CURSOR_POS_KEY   = "ps3cp_cursor_pos";
const TRAIL_LAST_CARD_KEY = "ps3cp_trail_last_card";

let lastSessionCardId: ProjectCardId | null = null;

declare global {
  interface Window {
    gc_syncColor?:   (color: string) => void;
    gc_applyColor?:  (color: string) => void;
    gc_morphConfig?: {
      duration: number; textDelay: number;
      collapseDur: number; textFadeDur: number;
      textOffsetX: number; textOffsetY: number;
      timeScale: number;
      expandX1: number; expandY1: number; expandX2: number; expandY2: number;
      collapseX1: number; collapseY1: number; collapseX2: number; collapseY2: number;
      fillEffect: string;
      solidSaturate: number; solidBrightness: number;
      sheenAngle: number; sheenAlpha: number; sheenSpread: number;
      ringFlashColor: string; ringFlashWidth: number; ringFlashAlpha: number; ringFlashDur: number;
      frostedBlur: number; frostedSaturate: number; frostedAlpha: number;
    };
    gc_dotConfig?: {
      restOpacity: number;
      pressScaleAmount: number;
      idleFadeDelay: number;
      idleFadeDuration: number;
      wrapFadeDuration: number;
    };
    gc_trailConfig?: {
      style: "classic" | "xmb";
      echoCount: number;
      // XMB stamp trail
      lifetime: number;   // ms — full drop→die window
      driftMs: number;    // ms of slight path drift before freeze
      spawnGap: number;   // px of travel between stamps
      opacity: number;
      scale: number;
      scatter: number;     // perpendicular push on freeze (0 = off)
      pop: number;         // spawn scale overshoot (0 = off)
      variance: number;    // per-stamp size/opacity rhythm (0 = off)
      // Classic follow-chain knobs
      lag: number;
      stretch: number;
      velocityDecay: number;
      velocitySmoothing: number;
      lerpMin: number;
      speedDivisor: number;
    };
  }
}

function bootCursor(lightColor: string, darkColor: string, size: number, zIndex: number): (() => void) | undefined {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(pointer: coarse)").matches) return;
  // Reduced-motion: skip trail/pill JS. Native OS cursor still applies.
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const getThemeColor = () =>
    document.documentElement.getAttribute("data-theme") === "dark" ? darkColor : lightColor;

  const isDarkTheme = () =>
    document.documentElement.getAttribute("data-theme") === "dark";

  if (!lastSessionCardId) {
    try {
      const storedCard = sessionStorage.getItem(TRAIL_LAST_CARD_KEY);
      if (isProjectCardId(storedCard)) lastSessionCardId = storedCard;
    } catch {}
  }

  const getTextColor = () => contrastColor(currentColor);

  let currentColor = getThemeColor();

  function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
    const c = hex.replace("#", "");
    const full = c.length === 3 ? c.split("").map(x => x + x).join("") : c;
    if (full.length < 6) return null;
    return {
      r: parseInt(full.slice(0, 2), 16),
      g: parseInt(full.slice(2, 4), 16),
      b: parseInt(full.slice(4, 6), 16),
    };
  }

  function contrastColor(hex: string): string {
    const rgb = hexToRgb(hex);
    if (!rgb) return "#000000";
    return (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255 > 0.55 ? "#000000" : "#ffffff";
  }

  // Translucent variant of the pill fill — lets the blurred backdrop show
  // through, PS3-XMB style, instead of a flat opaque chip.
  function withAlpha(hex: string, alpha: number): string {
    const rgb = hexToRgb(hex);
    if (!rgb) return hex;
    return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
  }

  const ac  = new AbortController();
  const sig = ac.signal;

  let seededPos: { x: number; y: number } | null = null;
  try {
    const raw = sessionStorage.getItem(CURSOR_POS_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (typeof p.x === "number" && typeof p.y === "number") seededPos = p;
    }
  } catch {}

  // Echo / stamp pool — classic mode uses these as a follow chain; XMB mode
  // stamps short-lived flat disks that drift briefly, freeze, then dissolve.
  const echoEls: HTMLDivElement[] = [];
  for (let i = 0; i < MAX_ECHO; i++) {
    const el = document.createElement("div");
    Object.assign(el.style, {
      position: "fixed", top: "0", left: "0",
      width: `${size}px`, height: `${size}px`,
      backgroundColor: currentColor, borderRadius: "0",
      pointerEvents: "none", zIndex: `${zIndex - 1 - i}`,
      opacity: "0", willChange: "auto",
      backgroundImage: "none",
      boxShadow: "none",
      mixBlendMode: "normal",
    });
    document.body.appendChild(el);
    echoEls.push(el);
  }

  type Stamp = {
    active: boolean;
    x: number; y: number;
    vx: number; vy: number;
    born: number;
    frozen: boolean;
    /** Spawn scale pop — settles to 1 over the drift window. */
    pop: number;
    /** Per-stamp size rhythm (deterministic). */
    variance: number;
    /** Independent opacity rhythm so size and dimness don't lock in step. */
    opVariance: number;
    /** Per-stamp lifetime multiplier. */
    lifeMul: number;
    /** Path direction at spawn — used for perpendicular scatter on freeze. */
    dirX: number;
    dirY: number;
    /** Palette pair captured at spawn so theme flips re-tint without wiping to gray. */
    color: TrailColor | null;
  };
  const stamps: Stamp[] = Array.from({ length: MAX_ECHO }, () => ({
    active: false, x: 0, y: 0, vx: 0, vy: 0, born: 0, frozen: false,
    pop: 1, variance: 1, opVariance: 1, lifeMul: 1, dirX: 1, dirY: 0,
    color: null,
  }));
  let stampCursor = 0;
  let lastStampX = 0;
  let lastStampY = 0;
  let stampTravel = 0;
  let lastTrailStyle: "classic" | "xmb" | "" = "";
  const lastEchoBg = new Array<string>(MAX_ECHO).fill("");

  let lastSearch = window.location.search;
  let trailMode: TrailMode = parseTrailMode(lastSearch);
  const syncTrailMode = () => {
    const search = window.location.search;
    if (search !== lastSearch) {
      lastSearch = search;
      trailMode = parseTrailMode(search);
      lastTrailStyle = "";
    }
  };

  const setEchoBg = (i: number, bg: string) => {
    const el = echoEls[i];
    if (!el || lastEchoBg[i] === bg) return;
    el.style.backgroundColor = bg;
    lastEchoBg[i] = bg;
  };

  // ph: pill height when expanded — 4px taller than the resting dot.
  const ph = size + 4;
  // No permanent stroke on the cursor — used as the box-shadow transition
  // target everywhere (rest and pill alike) so nothing is ever left with a
  // visible ring. Kept as a structured (zero-alpha) inset value rather than
  // "none" so it still interpolates cleanly from the ringFlash pulse.
  const noStroke = (px: number) => `inset 0 0 0 ${px}px rgba(255,255,255,0)`;

  // JS wrap is the hover pill only. Resting tip is the native OS cursor.
  const wrap = document.createElement("div");
  Object.assign(wrap.style, {
    position: "fixed", top: "0", left: "0",
    pointerEvents: "none", zIndex: `${zIndex}`,
    opacity: "0",
    transition: "none",
    willChange: "transform",
    transform: seededPos
      ? `translate3d(${Math.round(seededPos.x * 2) / 2}px,${Math.round(seededPos.y * 2) / 2}px,0)`
      : "translate3d(-9999px,-9999px,0)",
  });
  document.body.appendChild(wrap);

  const pressEl = document.createElement("div");
  Object.assign(pressEl.style, {
    transform: "scale(1)",
    transformOrigin: "0 0",
    willChange: "transform",
    transition: "none",
  });
  wrap.appendChild(pressEl);

  const cursorEl = document.createElement("div");
  Object.assign(cursorEl.style, {
    boxSizing: "border-box",
    display: "flex", alignItems: "center", justifyContent: "center", gap: "5px",
    width: `${size}px`, height: `${size}px`, padding: "0px",
    borderRadius: "999px",
    backgroundColor: currentColor,
    backdropFilter: "blur(0px) saturate(100%)",
    WebkitBackdropFilter: "blur(0px) saturate(100%)",
    boxShadow: noStroke(1),
    overflow: "hidden",
    willChange: "auto",
    transform: "translate(-50%,-50%)",
    opacity: String(window.gc_dotConfig?.restOpacity ?? 0.88),
  });
  pressEl.appendChild(cursorEl);

  // Sheen overlay for the "gradient" fill effect — a fixed diagonal highlight
  // whose OPACITY fades in/out (fully animatable), instead of trying to
  // CSS-transition between two gradients (browsers don't interpolate those).
  const sheenEl = document.createElement("div");
  Object.assign(sheenEl.style, {
    position: "absolute", inset: "0",
    pointerEvents: "none",
    opacity: "0",
    zIndex: "0",
  });
  cursorEl.appendChild(sheenEl);

  // Text inside pill — separate element for opacity/offset control
  const textSpan = document.createElement("span");
  Object.assign(textSpan.style, {
    position: "relative", zIndex: "1",
    color: getTextColor(),
    fontSize: "14px",
    fontWeight: "500",
    letterSpacing: "0px",
    lineHeight: "1",
    marginRight: "0px",
    textAlign: "center",
    whiteSpace: "nowrap",
    opacity: "0",
    userSelect: "none",
    pointerEvents: "none",
    fontFamily: "var(--font-sans)",
  });
  cursorEl.appendChild(textSpan);

  // Arrow icon — SVG northeast arrow, fades in with text. Swapped for a
  // Phosphor "MagnifyingGlass" glyph specifically for the "View Case Study"
  // pill — see morphToPill below — since that pill means "look closer," not
  // "leave the page," which the arrow implies for every other label.
  const ARROW_ICON_SVG = `<svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><line x1="2" y1="10" x2="10" y2="2"/><polyline points="4,2 10,2 10,8"/></svg>`;
  // Magnifier for the "View Case Study" pill. Tuned at 11px so the lens stays
  // open (old 1.9 stroke at 10px sealed the hole), the handle clears the ring
  // instead of blobbing into it, and the glyph sits on the text midline.
  const CASE_STUDY_ICON_SVG = `<svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="4.75" cy="4.75" r="3.25"/><line x1="7.7" y1="7.7" x2="10.9" y2="10.9"/></svg>`;
  const arrowEl = document.createElement("span");
  Object.assign(arrowEl.style, {
    position: "relative", zIndex: "1",
    display: "inline-flex", alignItems: "center", justifyContent: "center",
    width: "10px", height: "10px",
    flexShrink: "0",
    color: getTextColor(),
    opacity: "0",
    pointerEvents: "none",
    userSelect: "none",
    transition: "none",
    lineHeight: "1",
    transform: "translateZ(0)",
  });
  arrowEl.innerHTML = ARROW_ICON_SVG;
  cursorEl.appendChild(arrowEl);

  const isCursorNode = (node: Element | null) =>
    !node || node === wrap || wrap.contains(node) || echoEls.includes(node as HTMLDivElement);

  const elementUnderPointer = (x: number, y: number, target?: EventTarget | null): Element | null => {
    if (
      target instanceof Element &&
      target.isConnected &&
      target !== document.documentElement &&
      target !== document.body &&
      !isCursorNode(target)
    ) {
      return target;
    }
    if (typeof document.elementsFromPoint === "function") {
      const hits = document.elementsFromPoint(x, y);
      for (const hit of hits) {
        if (!isCursorNode(hit)) return hit;
      }
      return null;
    }
    const hit = document.elementFromPoint(x, y);
    return isCursorNode(hit) ? null : hit;
  };

  const resolveColorAtPoint = (x: number, y: number, target?: EventTarget | null): TrailColor => {
    const pathname = window.location.pathname;
    if (trailMode === "accent") {
      const routeProject = projectFromPath(pathname);
      if (routeProject) return PROJECT_PALETTE[routeProject];
      const el = elementUnderPointer(x, y, target);
      const cardId = el?.closest("[data-grid-card]")?.getAttribute("data-grid-card");
      if (isProjectCardId(cardId)) {
        lastSessionCardId = cardId;
        try { sessionStorage.setItem(TRAIL_LAST_CARD_KEY, cardId); } catch {}
        return PROJECT_PALETTE[cardId];
      }
      return lastSessionCardId ? PROJECT_PALETTE[lastSessionCardId] : SITE_ACCENT_FALLBACK;
    }
    if (trailMode === "section") {
      const el = elementUnderPointer(x, y, target);
      return resolveSectionColor(el, pathname);
    }
    return SITE_ACCENT_FALLBACK;
  };

  const paintEchoAppearance = (style: "classic" | "xmb") => {
    const dark = isDarkTheme();
    echoEls.forEach((el, i) => {
      el.style.backgroundImage = "none";
      el.style.boxShadow = "none";
      el.style.mixBlendMode = "normal";
      // Flat hard disk — XMB dimness comes from stamp opacity, not glow/gradients.
      if (trailMode === "mono") {
        setEchoBg(i, currentColor);
      } else if (style === "xmb") {
        const stampColor = stamps[i]?.color;
        if (stampColor) setEchoBg(i, pickTrailHex(stampColor, dark));
      } else if (trailMode === "cycle") {
        setEchoBg(i, pickTrailHex(resolveCycleColor(i), dark));
      } else {
        const c = mouse.inside
          ? resolveColorAtPoint(mouse.x, mouse.y)
          : (lastSessionCardId && trailMode === "accent"
            ? PROJECT_PALETTE[lastSessionCardId]
            : SITE_ACCENT_FALLBACK);
        setEchoBg(i, pickTrailHex(c, dark));
      }
    });
    lastTrailStyle = style;
  };

  const mouse = {
    x: seededPos?.x ?? -999,
    y: seededPos?.y ?? -999,
    inside: seededPos != null,
  };
  const echoes = Array.from({ length: MAX_ECHO }, () => ({ x: mouse.x, y: mouse.y }));

  let lastX = mouse.x, lastY = mouse.y, vel = 0;
  let lastMove = seededPos != null ? performance.now() : 0;
  let raf = 0, isIdle = false;
  let gpuPromoted = false, lastPosWrite = 0;
  let isPill = false, pillLabel = "", pillVisible = false, renderedLabel = "";
  let pillIsTimed = false;
  let pillNoIcon = false;
  // Captured at morph-in time — checkPillHover can reset the live pillNoIcon
  // flag (mouse already moved to a new target) before morphToRest actually
  // runs for the PREVIOUS pill, so morphToRest must consult this snapshot
  // rather than the live flag to know whether to keep the arrow out of flow.
  let renderedHideIcon = false;
  let lastHoverCheck = 0;
  let showPillTimer = 0, timedPillTimeout = 0;
  let pillGen = 0;
  const lastOpacity    = new Array(MAX_ECHO).fill(-1);
  const lastTransform  = new Array(MAX_ECHO).fill("");

  const wrapPos = () => {
    const rx = Math.round(mouse.x * 2) / 2;
    const ry = Math.round(mouse.y * 2) / 2;
    return `translate3d(${rx}px,${ry}px,0)`;
  };

  const syncWrap = () => {
    wrap.style.transform = wrapPos();
    if (pillVisible && mouse.inside) wrap.style.opacity = "1";
  };

  const applyPressScale = (amount: number, durationMs: number) => {
    pressEl.style.transition = `transform ${durationMs}ms ${PRESS_EASE}`;
    pressEl.style.transform = `scale(${amount})`;
  };

  const resetPressEl = () => {
    pressEl.style.transition = "none";
    pressEl.style.transform = "scale(1)";
  };

  const beginPress = () => {
    // Native OS cursor is the tip; don't squash a hidden JS rest-dot on click.
  };

  const endPress = (instant = false) => {
    if (instant) {
      resetPressEl();
      return;
    }
    applyPressScale(1, PRESS_OUT_MS);
  };

  const setWillChange = (v: string) => {
    wrap.style.willChange = v;
    echoEls.forEach(el => { el.style.willChange = v; });
  };
  const promoteGPU = () => { if (!gpuPromoted) { gpuPromoted = true; setWillChange("transform"); } };
  const wakeUp = () => {
    if (isIdle) { isIdle = false; setWillChange("transform"); raf = requestAnimationFrame(tick); }
  };

  const morphToPill = (label: string) => {
    endPress(true);
    wrap.style.opacity = "1";
    wrap.style.transform = wrapPos();
    clearTimeout(showPillTimer);
    pillGen++;
    const genAtStart = pillGen;
    const cfg = window.gc_morphConfig ?? {} as NonNullable<typeof window.gc_morphConfig>;
    const duration    = cfg.duration    ?? 220;
    const textDelay   = cfg.textDelay   ?? 80;
    const textFadeDur = cfg.textFadeDur ?? 120;
    const timeScale   = cfg.timeScale   ?? 1;
    const expandX1    = cfg.expandX1    ?? 0.4;
    const expandY1    = cfg.expandY1    ?? 0;
    const expandX2    = cfg.expandX2    ?? 0.2;
    const expandY2    = cfg.expandY2    ?? 1;
    const textOffsetX = cfg.textOffsetX ?? 0;
    const textOffsetY = cfg.textOffsetY ?? 0;
    const scaledDur   = duration / timeScale;
    const scaledText  = textDelay / timeScale;
    const scaledFade  = textFadeDur / timeScale;

    // Always restore arrow to flow first — handles switching from a timed pill
    // (where it was display:none) to a non-timed one without leaving it hidden.
    const hideIcon = pillIsTimed || pillNoIcon;
    // No-icon pills ("open", "try demo!") only have label text — a single line
    // at flex center reads optically low vs icon+text pills like "View Case Study".
    const opticalTextY = hideIcon ? -1 : 0;
    renderedHideIcon = hideIcon;
    arrowEl.style.display     = hideIcon ? "none" : "";
    if (!hideIcon) {
      const isCaseStudy = label === "View Case Study";
      arrowEl.innerHTML       = isCaseStudy ? CASE_STUDY_ICON_SVG : ARROW_ICON_SVG;
      // Mag is 11×11 with a SE handle — give it its own slot and a hair of lift
      // so the lens (not the bbox) sits on the text midline. Slightly wider gap
      // than the default 5px keeps "Study" from crowding the circle.
      arrowEl.style.width     = isCaseStudy ? "11px" : "10px";
      arrowEl.style.height    = isCaseStudy ? "11px" : "10px";
      arrowEl.style.transform = isCaseStudy ? "translateY(-0.5px) translateZ(0)" : "translateZ(0)";
      cursorEl.style.gap      = isCaseStudy ? "6px" : "5px";
    } else {
      cursorEl.style.gap = "5px";
    }
    textSpan.textContent      = label;
    textSpan.style.transition = "none";
    textSpan.style.opacity    = "0";
    textSpan.style.transform  = `translate(${textOffsetX}px,${textOffsetY + opticalTextY}px)`;
    arrowEl.style.transition  = "none";
    arrowEl.style.opacity     = "0";

    // Capture the box's current size before measuring — this is normally the
    // resting dot size, but if we're interrupting an in-flight collapse it's
    // whatever partial size that was at, so re-expanding never snaps.
    const startRect    = cursorEl.getBoundingClientRect();
    const startPadding = getComputedStyle(cursorEl).padding;
    const startW = startRect.width, startH = startRect.height;

    const fillEffect = cfg.fillEffect ?? "solid";

    const pillPad = "0 12px";
    // For timed / no-icon pills, remove the arrow from layout during
    // measurement so max-content doesn't include its invisible width + gap.
    if (pillIsTimed || pillNoIcon) arrowEl.style.display = "none";
    cursorEl.style.transition = "none";
    cursorEl.style.padding    = pillPad;
    cursorEl.style.height     = `${ph}px`;
    cursorEl.style.overflow   = "visible";
    cursorEl.style.width      = "max-content";
    // Ceil to an integer pixel so the animated width target is always a whole
    // number — prevents a sub-pixel snap at transition-end that shifts flex children.
    const naturalW = Math.ceil(Math.max(cursorEl.getBoundingClientRect().width, size * 2));
    cursorEl.style.overflow   = "hidden";
    cursorEl.style.width      = `${startW}px`;
    cursorEl.style.height     = `${startH}px`;
    cursorEl.style.padding    = startPadding;
    // Do NOT restore arrowEl.display here for timed pills — stays hidden until morphToRest.

    // ringFlash needs its bright frame set *instantly* (transition:none,
    // same context as above) so the upcoming transition eases it back down
    // to the resting ring rather than starting from the resting value.
    if (fillEffect === "ringFlash") {
      const flashColor = cfg.ringFlashColor ?? "#ffffff";
      const flashWidth = cfg.ringFlashWidth ?? 3;
      const flashAlpha = cfg.ringFlashAlpha ?? 0.9;
      cursorEl.style.boxShadow = `inset 0 0 0 ${flashWidth}px ${withAlpha(flashColor, flashAlpha)}`;
    }

    requestAnimationFrame(() => {
      if (pillGen !== genAtStart) return;
      const easing = `cubic-bezier(${expandX1},${expandY1},${expandX2},${expandY2})`;
      let extra = "";

      if (fillEffect === "solid") {
        const sat = cfg.solidSaturate   ?? 100;
        const bri = cfg.solidBrightness ?? 114;
        extra = `, filter ${scaledDur}ms ${easing}`;
        cursorEl.style.filter = `saturate(${sat}%) brightness(${bri}%)`;
      } else if (fillEffect === "frosted") {
        const blur = cfg.frostedBlur     ?? 18;
        const sat  = cfg.frostedSaturate ?? 180;
        const a    = cfg.frostedAlpha    ?? 0.55;
        extra = `, background-color ${scaledDur}ms ${easing}, ` +
                `backdrop-filter ${scaledDur}ms ${easing}, -webkit-backdrop-filter ${scaledDur}ms ${easing}`;
        cursorEl.style.backgroundColor = withAlpha(currentColor, a);
        cursorEl.style.backdropFilter  = `blur(${blur}px) saturate(${sat}%)`;
        (cursorEl.style as unknown as { webkitBackdropFilter: string }).webkitBackdropFilter = `blur(${blur}px) saturate(${sat}%)`;
      } else if (fillEffect === "ringFlash") {
        const flashDur  = (cfg.ringFlashDur ?? 220) / timeScale;
        const flashWidth = cfg.ringFlashWidth ?? 3;
        extra = `, box-shadow ${flashDur}ms ease`;
        cursorEl.style.boxShadow = noStroke(flashWidth); // eases the bright flash frame away to nothing
      } else if (fillEffect === "gradient") {
        const angle  = cfg.sheenAngle  ?? 125;
        const alpha  = cfg.sheenAlpha  ?? 0.35;
        const spread = cfg.sheenSpread ?? 55;
        sheenEl.style.background  = `linear-gradient(${angle}deg, rgba(255,255,255,${alpha}) 0%, rgba(255,255,255,0) ${spread}%)`;
        sheenEl.style.transition  = `opacity ${scaledDur}ms ${easing}`;
        sheenEl.style.opacity     = "1";
      }

      const borderExtra = fillEffect !== "ringFlash" ? `, box-shadow ${scaledDur}ms ${easing}` : "";
      cursorEl.style.transition =
        `width ${scaledDur}ms ${easing}, height ${scaledDur}ms ${easing}, padding ${scaledDur}ms ${easing}, opacity ${scaledDur}ms ${easing}${extra}${borderExtra}`;
      cursorEl.style.width   = `${naturalW}px`;
      cursorEl.style.height  = `${ph}px`;
      cursorEl.style.padding = pillPad;
      cursorEl.style.opacity = "1";
      if (fillEffect !== "ringFlash") {
        cursorEl.style.boxShadow = `inset 0 0 0 1.5px rgba(255,255,255,0.28)`;
      }

      showPillTimer = window.setTimeout(() => {
        if (pillGen !== genAtStart) return;
        const c = window.gc_morphConfig ?? {} as NonNullable<typeof window.gc_morphConfig>;
        textSpan.style.transform  = `translate(${c.textOffsetX ?? 0}px,${(c.textOffsetY ?? 0) + opticalTextY}px)`;
        textSpan.style.transition = `opacity ${scaledFade}ms ease`;
        textSpan.style.opacity    = "1";
        if (!pillIsTimed && !pillNoIcon) {
          arrowEl.style.transition  = `opacity ${scaledFade}ms ease`;
          arrowEl.style.opacity     = "1";
        }
      }, scaledText) as unknown as number;
    });
  };

  const morphToRest = () => {
    clearTimeout(showPillTimer);
    pillGen++;
    const cfg = window.gc_morphConfig ?? {} as NonNullable<typeof window.gc_morphConfig>;
    const colDur      = cfg.collapseDur  ?? 250;
    const textFadeDur = cfg.textFadeDur  ?? 120;
    const timeScale   = cfg.timeScale    ?? 1;
    const collapseX1  = cfg.collapseX1  ?? 0.4;
    const collapseY1  = cfg.collapseY1  ?? 0;
    const collapseX2  = cfg.collapseX2  ?? 0.2;
    const collapseY2  = cfg.collapseY2  ?? 1;
    const scaledCol   = colDur / timeScale;
    const scaledFade  = textFadeDur / timeScale;
    const fillEffect  = cfg.fillEffect  ?? "solid";

    textSpan.style.transition = `opacity ${scaledFade}ms ease`;
    textSpan.style.opacity    = "0";
    arrowEl.style.transition  = `opacity ${scaledFade}ms ease`;
    arrowEl.style.opacity     = "0";
    // Reset case-study mag slot extras so the next (possibly arrow) pill
    // measures against the default gap / 10×10 icon box.
    cursorEl.style.gap        = "5px";
    arrowEl.style.width       = "10px";
    arrowEl.style.height      = "10px";
    arrowEl.style.transform   = "translateZ(0)";

    // Same element, same transition mechanism as the expand — just animating
    // back to the resting dot size. No swap, so nothing to hand off.
    const curve = `cubic-bezier(${collapseX1},${collapseY1},${collapseX2},${collapseY2})`;
    let extra = "";
    if (fillEffect === "solid")        extra = `, filter ${scaledCol}ms ${curve}, box-shadow ${scaledCol}ms ${curve}`;
    else if (fillEffect === "frosted") extra = `, background-color ${scaledCol}ms ${curve}, ` +
                                                `backdrop-filter ${scaledCol}ms ${curve}, -webkit-backdrop-filter ${scaledCol}ms ${curve}` +
                                                `, box-shadow ${scaledCol}ms ${curve}`;
    else if (fillEffect === "gradient") extra = `, box-shadow ${scaledCol}ms ${curve}`;
    else if (fillEffect === "ringFlash") extra = `, box-shadow ${scaledCol}ms ${curve}`;

    cursorEl.style.transition =
      `width ${scaledCol}ms ${curve}, height ${scaledCol}ms ${curve}, padding ${scaledCol}ms ${curve}, opacity ${scaledCol}ms ${curve}${extra}`;
    cursorEl.style.width   = `${size}px`;
    cursorEl.style.height  = `${size}px`;
    cursorEl.style.padding = "0px";
    cursorEl.style.opacity = String(window.gc_dotConfig?.restOpacity ?? 0.88);
    // Back to a plain flat dot regardless of which effect was active.
    cursorEl.style.filter          = "none";
    cursorEl.style.backgroundColor = currentColor;
    cursorEl.style.backdropFilter  = "blur(0px) saturate(100%)";
    (cursorEl.style as unknown as { webkitBackdropFilter: string }).webkitBackdropFilter = "blur(0px) saturate(100%)";
    cursorEl.style.boxShadow = noStroke(1);

    sheenEl.style.transition = `opacity ${scaledCol}ms ${curve}`;
    sheenEl.style.opacity    = "0";
    // Restore arrow visibility (was hidden for timed/no-icon pills during
    // expand) — but only if the pill actually collapsing had an icon in the
    // first place. For a no-icon pill (e.g. "try demo!"), pillNoIcon may
    // already have been reset by checkPillHover by the time this runs (the
    // mouse has moved on), so restoring display here unconditionally would
    // pop the arrow back into the flex layout mid-collapse and visibly
    // shift the label text — this is what renderedHideIcon guards against.
    if (!renderedHideIcon) arrowEl.style.display = "";
    wrap.style.opacity = "0";
    endPress(true);
  };

  // Instant reset to the resting dot — no transition. Used specifically when a
  // click is about to trigger real navigation: a graceful animated collapse
  // would otherwise compete for main-thread paint time with the destination
  // page mounting (video, motion reveals, etc.), which is what reads as a
  // jittery/rubberbanding cursor. Snapping removes that contention entirely.
  const snapToRest = () => {
    clearTimeout(showPillTimer);
    pillGen++;
    textSpan.style.transition = "none";
    textSpan.style.opacity    = "0";
    arrowEl.style.transition  = "none";
    arrowEl.style.opacity     = "0";
    cursorEl.style.transition = "none";
    cursorEl.style.width      = `${size}px`;
    cursorEl.style.height     = `${size}px`;
    cursorEl.style.padding    = "0px";
    cursorEl.style.opacity    = String(window.gc_dotConfig?.restOpacity ?? 0.88);
    cursorEl.style.filter          = "none";
    cursorEl.style.backgroundColor = currentColor;
    cursorEl.style.backdropFilter   = "blur(0px) saturate(100%)";
    (cursorEl.style as unknown as { webkitBackdropFilter: string }).webkitBackdropFilter = "blur(0px) saturate(100%)";
    cursorEl.style.boxShadow = noStroke(1);
    arrowEl.style.display = "";
    sheenEl.style.transition = "none";
    sheenEl.style.opacity    = "0";
    wrap.style.opacity = "0";
    endPress(true);
  };

  const tick = () => {
    if (!wrap.isConnected) return; // cursor was cleaned up — stop RAF chain
    const dc = window.gc_dotConfig   ?? {} as NonNullable<typeof window.gc_dotConfig>;
    const tc = window.gc_trailConfig ?? {} as NonNullable<typeof window.gc_trailConfig>;

    const now = performance.now();
    vel *= tc.velocityDecay ?? 0.78;
    const fadeDelay = dc.idleFadeDelay    ?? 150;
    const fadeDur   = dc.idleFadeDuration ?? 200;
    const msSinceMove = now - lastMove;
    const idleFade    = msSinceMove < fadeDelay ? 1 : Math.max(0, 1 - (msSinceMove - fadeDelay) / fadeDur);
    const speedFactor = Math.min(1, vel / (tc.speedDivisor ?? 4));
    const lerpMin     = tc.lerpMin ?? 0.08;

    if (mouse.inside) {
      if (isPill) {
        if (!pillVisible || pillLabel !== renderedLabel) {
          pillVisible = true; renderedLabel = pillLabel; morphToPill(pillLabel);
        }
      } else if (pillVisible) {
        pillVisible = false; renderedLabel = ""; morphToRest();
      } else if (wrap.style.opacity !== "0") {
        wrap.style.opacity = "0";
      }
    } else {
      if (wrap.style.opacity !== "0") wrap.style.opacity = "0";
      if (pillVisible) { pillVisible = false; morphToRest(); }
    }

    syncTrailMode();
    const style = tc.style === "classic" ? "classic" : "xmb";
    if (style !== lastTrailStyle) paintEchoAppearance(style);

    const count = Math.max(0, Math.min(MAX_ECHO, Math.round(tc.echoCount ?? 6)));
    const opacityBase = tc.opacity ?? (style === "xmb" ? 0.18 : 0.55);
    const scaleBase   = tc.scale   ?? (style === "xmb" ? 0.5  : 0.78);

    let allSettled = true;

    if (style === "xmb") {
      // ── XMB: short stamp chain — drop, brief path drift, freeze, dissolve ──
      const lifetime = tc.lifetime ?? 360;
      const driftMs  = Math.max(1, tc.driftMs ?? 40);
      const spawnGap = tc.spawnGap ?? 42;
      const scatter  = tc.scatter  ?? 1.15;
      const popAmt   = tc.pop      ?? 0.65;
      const varAmt   = tc.variance ?? 1;

      // Spawn stamps along travel — left behind at gaps, never chasing the tip.
      if (mouse.inside && count > 0 && vel > 0.4) {
        const dx = mouse.x - lastStampX;
        const dy = mouse.y - lastStampY;
        const step = Math.hypot(dx, dy);
        stampTravel += step;
        lastStampX = mouse.x;
        lastStampY = mouse.y;
        // Spacing jitters per stamp so the chain isn't a metronome.
        const gapMul = 0.68 + 0.64 * (((stampCursor * 53) % 11) / 10);
        if (stampTravel >= spawnGap * gapMul && step > 0.01) {
          stampTravel = 0;
          const slot = stampCursor % count;
          const gen = stampCursor++;
          const s = stamps[slot];
          const inv = 1 / step;
          const dirX = dx * inv;
          const dirY = dy * inv;
          // Variance dial: 0 = uniform; 1 = up to ~32% size / ~38% opacity.
          const unit = (n: number, mod: number) => ((n % mod) / (mod - 1));
          const rhythm = varAmt > 0.01
            ? 1 - varAmt * (0.32 * unit(gen * 37, 10))
            : 1;
          const opRhythm = varAmt > 0.01
            ? 1 - varAmt * (0.38 * unit(gen * 41, 11))
            : 1;
          s.active = true;
          s.frozen = false;
          s.born = now;
          s.x = mouse.x - dirX * 5;
          s.y = mouse.y - dirY * 5;
          s.vx = dirX * Math.min(vel, 7) * 0.2;
          s.vy = dirY * Math.min(vel, 7) * 0.2;
          s.dirX = dirX;
          s.dirY = dirY;
          s.variance = rhythm;
          s.opVariance = opRhythm;
          s.lifeMul = varAmt > 0.01
            ? 0.82 + 0.36 * unit(gen * 29, 10)
            : 1;
          // Pop dial: 0 = no overshoot; 1 ≈ 22% spawn scale pop, hashed per stamp.
          const popJitter = 0.7 + 0.6 * unit(gen * 19, 8);
          s.pop = 1 + 0.22 * popAmt * popJitter;
          if (trailMode === "mono") {
            s.color = null;
            setEchoBg(slot, currentColor);
          } else {
            const stampColor = trailMode === "cycle"
              ? resolveCycleColor(gen)
              : resolveColorAtPoint(mouse.x, mouse.y);
            s.color = stampColor;
            setEchoBg(slot, pickTrailHex(stampColor, isDarkTheme()));
          }
        }
      } else {
        lastStampX = mouse.x;
        lastStampY = mouse.y;
        stampTravel = 0;
      }

      for (let i = 0; i < MAX_ECHO; i++) {
        const el = echoEls[i];
        const s = stamps[i];
        if (!el) continue;
        if (i >= count || !s.active) {
          if (lastOpacity[i] !== 0) { el.style.opacity = "0"; lastOpacity[i] = 0; }
          s.active = false;
          continue;
        }

        const age = now - s.born;
        const life = lifetime * s.lifeMul;
        if (age >= life) {
          s.active = false;
          if (lastOpacity[i] !== 0) { el.style.opacity = "0"; lastOpacity[i] = 0; }
          continue;
        }

        if (!s.frozen) {
          if (age < driftMs) {
            s.x += s.vx;
            s.y += s.vy;
            s.vx *= 0.86;
            s.vy *= 0.86;
            if (popAmt > 0.01) s.pop += (1 - s.pop) * 0.18;
            allSettled = false;
          } else {
            s.frozen = true;
            s.vx = 0;
            s.vy = 0;
            s.pop = 1;
            // Perpendicular scatter on freeze — off when scatter dial is 0.
            if (scatter > 0.01) {
              const sign = ((i * 13 + stampCursor) % 2) === 0 ? 1 : -1;
              const scatterMul = 0.35 + 1.45 * (((i * 17 + stampCursor) % 10) / 9);
              const amt = scatter * scatterMul * (0.8 + 0.5 * s.variance) * sign;
              s.x += -s.dirY * amt;
              s.y +=  s.dirX * amt;
            }
          }
        }

        const age01 = age / life;
        // Soft dissolve: hold presence, then ease off (PS3-ish, not linear).
        const hold = 0.32;
        const dissolve = age01 <= hold
          ? 1
          : 1 - Math.pow((age01 - hold) / (1 - hold), 1.55);
        const op = opacityBase * dissolve * idleFade * s.opVariance;
        const sc = scaleBase * s.pop * s.variance * (1 - 0.28 * age01);

        const rx = Math.round(s.x * 2) / 2;
        const ry = Math.round(s.y * 2) / 2;
        const tr = `translate3d(${rx - size / 2}px,${ry - size / 2}px,0) scale(${Math.max(0.08, sc)})`;
        if (tr !== lastTransform[i]) { el.style.transform = tr; lastTransform[i] = tr; }
        const opR = Math.round(op * 100) / 100;
        if (opR !== lastOpacity[i]) { el.style.opacity = String(opR); lastOpacity[i] = opR; }
        if (s.active && !s.frozen) allSettled = false;
        if (s.active && opR > 0.01) allSettled = false;
      }
    } else {
      // ── Classic: follow-chain echoes ──
      const lag     = tc.lag     ?? 0.5;
      const stretch = tc.stretch ?? 0.28;
      const dark    = isDarkTheme();
      const classicFill =
        trailMode === "mono"
          ? currentColor
          : trailMode === "cycle"
            ? ""
            : pickTrailHex(
                mouse.inside
                  ? resolveColorAtPoint(mouse.x, mouse.y)
                  : (lastSessionCardId && trailMode === "accent"
                    ? PROJECT_PALETTE[lastSessionCardId]
                    : SITE_ACCENT_FALLBACK),
                dark,
              );

      for (let i = 0; i < MAX_ECHO; i++) {
        const el = echoEls[i];
        if (!el) continue;
        if (i >= count) {
          if (lastOpacity[i] !== 0) { el.style.opacity = "0"; lastOpacity[i] = 0; }
          continue;
        }
        if (trailMode === "cycle") {
          setEchoBg(i, pickTrailHex(resolveCycleColor(i), dark));
        } else {
          setEchoBg(i, classicFill);
        }
        const tx = i === 0 ? mouse.x : echoes[i - 1].x;
        const ty = i === 0 ? mouse.y : echoes[i - 1].y;
        const lerpF = Math.max(lerpMin, lag - i * stretch * speedFactor);
        echoes[i].x += (tx - echoes[i].x) * lerpF;
        echoes[i].y += (ty - echoes[i].y) * lerpF;

        const t = count <= 1 ? 1 : (i + 1) / count;
        const sc = scaleBase - t * 0.56;
        const op = opacityBase * (1 - t) * idleFade;

        const rx = Math.round(echoes[i].x * 2) / 2;
        const ry = Math.round(echoes[i].y * 2) / 2;
        const tr = `translate3d(${rx - size / 2}px,${ry - size / 2}px,0) scale(${Math.max(0.08, sc)})`;
        if (tr !== lastTransform[i]) { el.style.transform = tr; lastTransform[i] = tr; }
        const opR = Math.round(op * 100) / 100;
        if (opR !== lastOpacity[i]) { el.style.opacity = String(opR); lastOpacity[i] = opR; }
        if (Math.abs(echoes[i].x - tx) > 0.1 || Math.abs(echoes[i].y - ty) > 0.1) allSettled = false;
      }
    }

    if (allSettled && idleFade <= 0 && !isPill && !pillVisible) {
      isIdle = true; setWillChange("auto"); return;
    }
    raf = requestAnimationFrame(tick);
  };

  raf = requestAnimationFrame(tick);

  function checkPillHover(x: number, y: number, target?: EventTarget | null) {
    // Prefer the browser's already-resolved PointerEvent target; fall back to
    // elementFromPoint only when no Element target is available.
    const now = performance.now();
    if (now - lastHoverCheck < 8) return;
    lastHoverCheck = now;
    const el =
      target instanceof Element && target.isConnected && target !== document.documentElement && target !== document.body
        ? target
        : document.elementFromPoint(x, y);
    const labelEl  = el?.closest("[data-cursor-label]");
    const newLabel = labelEl?.getAttribute("data-cursor-label") ?? "";
    if (newLabel !== pillLabel) {
      pillLabel    = newLabel;
      isPill       = !!newLabel;
      pillIsTimed  = newLabel ? (labelEl?.hasAttribute("data-cursor-timed") ?? false) : false;
      pillNoIcon   = newLabel ? (labelEl?.hasAttribute("data-cursor-no-icon") ?? false) : false;
      clearTimeout(timedPillTimeout);
      if (newLabel && pillIsTimed) {
        timedPillTimeout = window.setTimeout(() => {
          isPill = false;
          wakeUp();
        }, 1000) as unknown as number;
      }
    }
  }

  // Tip follows the pointer on the event itself. Trail stays RAF-driven —
  // during soft-nav the main thread can miss frames; the tip still updates here.

  window.addEventListener("pointermove", (e: PointerEvent) => {
    promoteGPU();
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    const smoothing = window.gc_trailConfig?.velocitySmoothing ?? 0.4;
    vel = vel * (1 - smoothing) + Math.sqrt(dx * dx + dy * dy) * smoothing;
    lastX = e.clientX; lastY = e.clientY;
    mouse.x = e.clientX; mouse.y = e.clientY;
    mouse.inside = true; lastMove = performance.now();
    syncWrap();
    checkPillHover(e.clientX, e.clientY, e.target);
    if (trailMode === "accent") {
      resolveColorAtPoint(e.clientX, e.clientY, e.target);
    }
    const now = performance.now();
    if (now - lastPosWrite > 500) {
      try { sessionStorage.setItem(CURSOR_POS_KEY, JSON.stringify({ x: e.clientX, y: e.clientY })); } catch {}
      lastPosWrite = now;
    }
    wakeUp();
  }, { passive: true, signal: sig });

  window.addEventListener("pointerleave", () => {
    mouse.inside = false; vel = 0; wrap.style.opacity = "0";
    endPress(true);
    if (pillVisible) { pillVisible = false; morphToRest(); }
    isPill = false; pillLabel = ""; renderedLabel = "";
  }, { signal: sig });
  window.addEventListener("pointerenter", (e: PointerEvent) => {
    promoteGPU();
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.inside = true;
    lastX = e.clientX; lastY = e.clientY; lastMove = performance.now(); vel = 0;
    echoes.forEach(ec => { ec.x = e.clientX; ec.y = e.clientY; });
    syncWrap();
    wakeUp();
  }, { signal: sig });
  window.addEventListener("pointerdown", (e: PointerEvent) => {
    if (e.button !== 0) return;
    mouse.x = e.clientX; mouse.y = e.clientY;
    syncWrap();
    beginPress();
  }, { capture: true, signal: sig });
  window.addEventListener("pointerup", () => {
    endPress();
  }, { signal: sig });
  window.addEventListener("pointercancel", () => {
    endPress(true);
  }, { signal: sig });
  // Collapse the pill on click — prevents it staying open if the user clicks
  // a case-study card and doesn't move the mouse after navigation.
  document.addEventListener("click", (e) => {
    clearTimeout(timedPillTimeout);
    // Collapse pill but keep pillLabel so a stationary mouse doesn't re-trigger
    // on the same element. It re-arms when the mouse leaves and re-enters.
    isPill = false; pillIsTimed = false; pillNoIcon = false; renderedLabel = "";
    // A link click is about to trigger real navigation — snap instantly
    // instead of animating, so the collapse doesn't compete with the new
    // page's own mount work (see snapToRest above).
    const willNavigate = !!(e.target as Element)?.closest?.("a[href]");
    if (willNavigate) endPress(true);
    // Project cards ("View Case Study") should always play the normal
    // hover-off morph on click, even though navigation is imminent — the pill
    // collapsing back to a dot is part of the interaction feedback there.
    // Other links still snap instantly to avoid competing with page mount.
    const wasCaseStudyPill = pillLabel === "View Case Study";
    if (pillVisible) {
      pillVisible = false;
      (willNavigate && !wasCaseStudyPill) ? snapToRest() : morphToRest();
    }
  }, { capture: true, signal: sig });
  window.addEventListener("resize", () => {
    if (!mouse.inside) return;
    mouse.x = Math.min(mouse.x, window.innerWidth);
    mouse.y = Math.min(mouse.y, window.innerHeight);
    mouse.inside = true; wakeUp();
  }, { signal: sig });

  window.addEventListener("popstate", () => {
    syncTrailMode();
    paintEchoAppearance(window.gc_trailConfig?.style === "classic" ? "classic" : "xmb");
  }, { signal: sig });

  const applyColor = (color: string) => {
    currentColor = color;
    const cfg = window.gc_morphConfig ?? {} as NonNullable<typeof window.gc_morphConfig>;
    const isFrostedPill = pillVisible && (cfg.fillEffect ?? "solid") === "frosted";
    cursorEl.style.backgroundColor = isFrostedPill ? withAlpha(color, cfg.frostedAlpha ?? 0.55) : color;
    const tc = getTextColor();
    textSpan.style.color = tc;
    arrowEl.style.color  = tc;
    lastTrailStyle = "";
    paintEchoAppearance((window.gc_trailConfig?.style === "classic" ? "classic" : "xmb"));
    try { sessionStorage.setItem(CURSOR_COLOR_KEY, color); } catch {}
  };

  window.addEventListener("ps3-cursor-update", ((e: CustomEvent) => {
    if (e.detail?.color) applyColor(e.detail.color);
  }) as EventListener, { signal: sig });

  window.gc_syncColor = (newDefault: string) => {
    let persisted: string | null = null;
    try { persisted = sessionStorage.getItem(CURSOR_COLOR_KEY); } catch {}
    if (!persisted || persisted === currentColor) { applyColor(newDefault); currentColor = newDefault; }
  };

  window.gc_applyColor = applyColor;

  // Respond to theme changes (light ↔ dark)
  const themeObserver = new MutationObserver(() => {
    const themeColor = getThemeColor();
    let persisted: string | null = null;
    try { persisted = sessionStorage.getItem(CURSOR_COLOR_KEY); } catch {}
    // Only auto-switch if no manual override, or override was one of the two theme defaults
    if (!persisted || persisted === lightColor || persisted === darkColor) {
      applyColor(themeColor);
    } else {
      // Color stays, but blend mode (plus-lighter vs normal) still needs a paint.
      lastTrailStyle = "";
      paintEchoAppearance((window.gc_trailConfig?.style === "classic" ? "classic" : "xmb"));
    }
  });
  themeObserver.observe(document.documentElement, {
    attributes: true, attributeFilter: ["data-theme"],
  });

  return () => {
    ac.abort();
    cancelAnimationFrame(raf);
    clearTimeout(showPillTimer);
    clearTimeout(timedPillTimeout);
    themeObserver.disconnect();
    wrap.remove();
    echoEls.forEach(el => el.remove());
  };
}

export default function GlobalCustomCursor({
  color     = "#4A4A4A",
  darkColor = "#EDEDEC",
  size      = 20,
  zIndex    = 999999,
}: {
  color?:     string;
  darkColor?: string;
  size?:      number;
  zIndex?:    number;
}) {
  // Slim panel: style toggle + the few knobs that actually change the feel.
  // Pill beziers / sheen / ring-flash / frost micro-params are hard-coded to
  // their prior defaults so the DialKit surface stays usable while tuning
  // the new XMB trail.
  const dk = useDialKit("Cursor", {
    size: [20, 8, 48],
    trailStyle: { type: "select", options: ["classic", "xmb"], default: "xmb" },

    Trail: {
      echoCount: [6,    1,   8,   1],
      lifetime:  [360,  80,  500, 10],
      driftMs:   [40,   0,   160, 5],
      spawnGap:  [42,   6,   64,  1],
      opacity:   [0.18, 0.05, 1,  0.01],
      scale:     [0.5,  0.2, 1.1, 0.01],
      scatter:   [1.15, 0,   1.8, 0.05],
      pop:       [0.65, 0,   1,   0.05],
      variance:  [1,    0,   1,   0.05],
    },

    Dot: {
      restOpacity: [0.88, 0.2,  1,   0.01],
      pressScale:  [0.6,  0.3,  1,   0.01],
    },

    Pill: {
      morphDuration: [260, 60, 900, 10],
      fillEffect: { type: "select", options: ["solid", "frosted", "ringFlash"], default: "solid" },
    },
  });

  // Single serialized snapshot keeps the useEffect dep array length stable
  // across HMR when DialKit knobs are added/removed (avoids React's
  // "final argument [deps] changed size" console error).
  const dialSnapshot = JSON.stringify({
    trailStyle: dk.trailStyle,
    Trail: dk.Trail,
    Dot: dk.Dot,
    Pill: dk.Pill,
  });

  useEffect(() => {
    window.gc_morphConfig = {
      duration:         dk.Pill.morphDuration,
      textDelay:        100,
      collapseDur:      300,
      textFadeDur:      150,
      textOffsetX:      0,
      textOffsetY:      0,
      timeScale:        1,
      expandX1:         0.4,
      expandY1:         0,
      expandX2:         0.2,
      expandY2:         1,
      collapseX1:       0.4,
      collapseY1:       0,
      collapseX2:       0.2,
      collapseY2:       1,
      fillEffect:       dk.Pill.fillEffect,
      solidSaturate:    100,
      solidBrightness:  114,
      sheenAngle:       125,
      sheenAlpha:       0.35,
      sheenSpread:      55,
      ringFlashColor:   "#ffffff",
      ringFlashWidth:   3,
      ringFlashAlpha:   0.9,
      ringFlashDur:     220,
      frostedBlur:      18,
      frostedSaturate:  180,
      frostedAlpha:     0.55,
    };

    window.gc_dotConfig = {
      restOpacity:      dk.Dot.restOpacity,
      pressScaleAmount: dk.Dot.pressScale,
      idleFadeDelay:    150,
      idleFadeDuration: 220,
      wrapFadeDuration: 180,
    };

    window.gc_trailConfig = {
      style:             dk.trailStyle === "classic" ? "classic" : "xmb",
      echoCount:         dk.Trail.echoCount,
      lifetime:          dk.Trail.lifetime,
      driftMs:           dk.Trail.driftMs,
      spawnGap:          dk.Trail.spawnGap,
      opacity:           dk.Trail.opacity,
      scale:             dk.Trail.scale,
      scatter:           dk.Trail.scatter,
      pop:               dk.Trail.pop,
      variance:          dk.Trail.variance,
      lag:               0.5,
      stretch:           0.28,
      velocityDecay:     0.78,
      velocitySmoothing: 0.4,
      lerpMin:           0.08,
      speedDivisor:      4,
    };
  }, [dialSnapshot]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return bootCursor(color, darkColor, dk.size, zIndex);
  }, [color, darkColor, dk.size, zIndex]);

  return null;
}
