"use client";

import { startTransition, useEffect, useLayoutEffect, useRef, useState, type ComponentType, type CSSProperties, type MouseEvent, type ReactNode, type RefObject } from "react";
import AnnLayer from "./AnnLayer";
import "./figure-zoom.css";

type LiveLightboxProps = {
  label: string;
  aspectRatio: number;
  onClose: () => void;
  returnFocusRef: RefObject<HTMLElement | null>;
  quietReturn: boolean;
  children: ReactNode;
};

let resolvedLiveLightbox: ComponentType<LiveLightboxProps> | null = null;
let liveLightboxPromise: Promise<ComponentType<LiveLightboxProps>> | null = null;

function ensureLiveLightbox(): Promise<ComponentType<LiveLightboxProps>> {
  if (resolvedLiveLightbox) return Promise.resolve(resolvedLiveLightbox);
  if (!liveLightboxPromise) {
    liveLightboxPromise = import("@/components/joola/v68/LiveLightbox").then((m) => {
      resolvedLiveLightbox = m.default;
      return m.default;
    });
  }
  return liveLightboxPromise;
}

function preloadLiveLightbox(canvasEl: HTMLDivElement | null) {
  void ensureLiveLightbox();
  // Decode any visible images inside the figure off the click task so opening is instant.
  if (!canvasEl) return;
  canvasEl.querySelectorAll("img").forEach((img) => {
    if (img.complete && img.naturalWidth > 0 && typeof img.decode === "function") {
      img.decode().catch(() => {});
    }
  });
}

/* Ground inset around the visual in the lightbox, in the visual's own layout px. */
const PAD = 32;

const fit = (w: number) => ({ "--jf-fit-w": `${w}px` }) as CSSProperties;

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

type FitEntry = {
  root: HTMLDivElement;
  scale: HTMLElement;
  canvas: HTMLElement;
  fitW: number;
  cap: number;
  lastRootW: number;
  /* t545: how the figure is scaled, and the root width when that was decided. Decided again only when the width changes. */
  mode: "zoom" | "transform" | null;
  modeW: number;
};

/* Batch all FigureZoom scale passes into a read-first rAF pass:
   0. Root width unchanged since the mode was decided: keep it (transform only updates k and the height in place). Testing
      zoom again here would drop and re-add the fallback on every ResizeObserver tick, a flip on every frame in WebKit.
   1. Read root + canvas widths once. If CSS `tan(atan2(100cqw, --jf-fit-w))` + `zoom`
      already sized the canvas within 1.5px, skip all DOM writes and avoid forcing a
      second full-document style/layout pass.
   2. Only when CSS zoom missed (or inside a zoomed lightbox) write `--jf-k` and run the
      verify/transform fallback on the next animation frame so two layouts never stack. */
const pendingFits = new Set<FitEntry>();
const pendingVerify = new Map<FitEntry, { outer: number; k: number; box: number }>();
let fitBatchRaf = 0;
let verifyBatchRaf = 0;

function flushVerifyBatch() {
  verifyBatchRaf = 0;
  const items = Array.from(pendingVerify.entries());
  pendingVerify.clear();
  if (items.length === 0) return;

  const fallbacks: Array<{ entry: FitEntry; height: number }> = [];
  for (const [entry, { outer, k, box }] of items) {
    const { root, canvas, fitW } = entry;
    if (!root.isConnected || root.classList.contains("jf-fit--fluid")) continue;
    entry.modeW = box;
    entry.mode = "zoom";
    if (Math.abs(canvas.getBoundingClientRect().width / outer - fitW * k) <= 1.5) continue;
    entry.mode = "transform";
    fallbacks.push({ entry, height: canvas.offsetHeight * k });
  }

  for (const { entry, height } of fallbacks) {
    entry.root.setAttribute("data-jf-fit", "transform");
    entry.scale.style.height = `${height}px`;
  }
}

function flushFitBatch() {
  fitBatchRaf = 0;
  const entries = Array.from(pendingFits);
  pendingFits.clear();
  if (entries.length === 0) return;

  // Phase 1: layout reads only
  const needsWrite: Array<{ entry: FitEntry; outer: number; k: number; box: number }> = [];
  const inPlace: Array<{ entry: FitEntry; k: number; height: number }> = [];
  for (const entry of entries) {
    const { root, canvas, fitW, cap } = entry;
    if (!root.isConnected || root.classList.contains("jf-fit--fluid")) continue;
    const box = root.getBoundingClientRect().width;
    if (!box) continue;
    entry.lastRootW = box;
    /* Only the lightbox copy sits inside a pinch-transformed ancestor; inline figures have outer === 1. */
    const outer = root.classList.contains("jf-fit--zoomed")
      ? box / (parseFloat(getComputedStyle(root).width) || box)
      : 1;
    const k = Math.min(cap, box / outer / fitW);
    if (entry.mode && Math.abs(box - entry.modeW) < 0.5) {
      /* The transformed canvas may have grown: the scale box's height is set by hand. */
      if (entry.mode === "transform") inPlace.push({ entry, k, height: canvas.offsetHeight * k });
      continue;
    }
    const canvasW = canvas.getBoundingClientRect().width;
    // Fast path: CSS `zoom: var(--jf-k)` already produced the exact visual width.
    if (!root.hasAttribute("data-jf-fit") && Math.abs(canvasW / outer - fitW * k) <= 1.5) {
      entry.mode = "zoom";
      entry.modeW = box;
      continue;
    }
    needsWrite.push({ entry, outer, k, box });
  }

  // Phase 2: writes only (keep a decided transform up to date, then apply measured --jf-k for entries that missed CSS zoom)
  for (const { entry, k, height } of inPlace) {
    const { scale } = entry;
    if (!(Math.abs(parseFloat(scale.style.getPropertyValue("--jf-k")) - k) < 1e-4)) scale.style.setProperty("--jf-k", String(k), "important");
    if (!(Math.abs(parseFloat(scale.style.height) - height) < 0.05)) scale.style.height = `${height}px`;
  }
  for (const { entry, outer, k, box } of needsWrite) {
    const { root, scale } = entry;
    /* Test zoom afresh each time, so leave any earlier fallback first. */
    if (root.hasAttribute("data-jf-fit")) root.removeAttribute("data-jf-fit");
    if (scale.style.height) scale.style.removeProperty("height");
    /* "important": the measured value outranks any stylesheet value. */
    scale.style.setProperty("--jf-k", String(k), "important");
    /* Undecided until the verify frame. */
    entry.mode = null;
    pendingVerify.set(entry, { outer, k, box });
  }

  // Phase 3+4: verify on the next frame so we never force a second layout in the same task.
  if (!verifyBatchRaf && pendingVerify.size > 0) {
    verifyBatchRaf = requestAnimationFrame(flushVerifyBatch);
  }
}

function scheduleFitEntry(entry: FitEntry) {
  pendingFits.add(entry);
  if (!fitBatchRaf) {
    fitBatchRaf = requestAnimationFrame(flushFitBatch);
  }
}

/* Writes the measured --jf-k for one .jf-fit; falls back to a transform where CSS zoom misses the asked width. */
function useFitScale(ref: RefObject<HTMLDivElement | null>, fitW: number, cap: number) {
  useIsoLayoutEffect(() => {
    const root = ref.current;
    const scale = root?.querySelector<HTMLElement>(":scope > .jf-fit__scale");
    const canvas = scale?.querySelector<HTMLElement>(":scope > .jf-fit__canvas");
    /* A fluid figure is not zoomed inline. */
    if (!root || !scale || !canvas || root.classList.contains("jf-fit--fluid")) return;
    const entry: FitEntry = { root, scale, canvas, fitW, cap, lastRootW: -1, mode: null, modeW: -1 };
    /* CSS computes --jf-k on first paint; batch the verification pass off the
       hydration task so 9+ figures on /joola share a single read frame. */
    scheduleFitEntry(entry);
    if (typeof ResizeObserver === "undefined") {
      return () => {
        pendingFits.delete(entry);
        pendingVerify.delete(entry);
      };
    }
    /* Next frame: writing k inside the callback resizes the observed box and trips the "ResizeObserver loop" error. */
    const observer = new ResizeObserver((obsEntries) => {
      // Skip the redundant initial RO notification when the box width matches our first-pass read.
      const rootEntry = obsEntries.find((e) => e.target === root);
      if (
        rootEntry &&
        entry.lastRootW > 0 &&
        Math.abs(rootEntry.contentRect.width - entry.lastRootW) < 0.5 &&
        /* In transform mode a canvas resize still has to reach the height. */
        !(entry.mode === "transform" && obsEntries.some((e) => e.target === canvas))
      ) {
        return;
      }
      scheduleFitEntry(entry);
    });
    observer.observe(root);
    /* The fallback sets the flow height by hand, so it also has to see the canvas grow. */
    observer.observe(canvas);
    return () => {
      pendingFits.delete(entry);
      pendingVerify.delete(entry);
      observer.disconnect();
    };
  }, [ref, fitW, cap]);
}

/* The lightbox copy: mounted with the dialog, and free to scale past 1. */
function ZoomedFit({ fitW, pad, children }: { fitW: number; pad: number; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useFitScale(root, fitW, Infinity);
  return (
    <div ref={root} className="jf-fit jf-fit--zoomed" style={fit(fitW)}>
      <div className="jf-fit__scale">
        <div className="jf-fit__canvas" style={{ padding: pad }}>{children}</div>
      </div>
      <AnnLayer fitRef={root} />
    </div>
  );
}

/*
 * t462u: every case-study visual is laid out once, at its desktop width, and scales uniformly (UI, outlines, leaders and
 * labels together) when the column is narrower. No phone layout. Tapping it opens the same desktop composition in the
 * lightbox, where phones can pinch to zoom.
 * Scale (t499): CSS gives the first paint (figure-zoom.css); after hydration --jf-k is measured; if zoom does not size the
 * canvas to match, a transform does; .jf-fit__scale clips sideways as a last net.
 */
export default function FigureZoom({
  width,
  frame,
  name,
  fluid,
  pad = PAD,
  children,
}: {
  /** The visual's desktop layout width in CSS px. */
  width: number;
  /** Desktop width of the inline canvas; the visual is centered inside it. Defaults to width. */
  frame?: number;
  /** Short accessible name for the trigger and the dialog. */
  name: string;
  /** The visual sizes itself in percentages: it fills any column inline, and only the lightbox lays it out at `width`. */
  fluid?: boolean;
  /** Ground inset in the lightbox; 0 for a visual that already carries its own ground. */
  pad?: number;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [zoom, setZoom] = useState<{ ratio: number; byPointer: boolean } | null>(null);
  const [LightboxComp, setLightboxComp] = useState<ComponentType<LiveLightboxProps> | null>(
    () => resolvedLiveLightbox,
  );
  useFitScale(root, frame ?? width, 1);

  const open = (e: MouseEvent) => {
    /* The canvas height keeps the visual's own margins (leader room); the visual's width sets the scale. */
    const c = canvas.current?.getBoundingClientRect();
    const v = (frame ? canvas.current?.firstElementChild : canvas.current)?.getBoundingClientRect();
    const box = root.current;
    if (!c || !v || !box || !c.height || !v.width) return;
    /* t545: the leader room is .jf-fit padding (real px), no longer canvas margin. */
    const pads = getComputedStyle(box);
    const lead = ((parseFloat(pads.paddingTop) + parseFloat(pads.paddingBottom)) * (frame ?? width)) / (box.clientWidth || 1);
    const height = (width * c.height) / v.width + lead;
    const nextZoom = { ratio: (width + 2 * pad) / (height + 2 * pad), byPointer: e.detail > 0 };
    if (!resolvedLiveLightbox) {
      void ensureLiveLightbox().then((Comp) => setLightboxComp(() => Comp));
    }
    const commit = () => {
      if (resolvedLiveLightbox && !LightboxComp) setLightboxComp(() => resolvedLiveLightbox);
      setZoom(nextZoom);
    };
    /* Coarse pointers (mobile): schedule lightbox mount as a transition so cloning
       the live figure + scrollLock/focus does not stack onto the click task.
       Desktop fine-pointer stays synchronous to preserve 139ms open latency. */
    if (window.matchMedia("(pointer: coarse)").matches) {
      startTransition(commit);
    } else {
      commit();
    }
  };

  const warmLightbox = () => {
    preloadLiveLightbox(canvas.current);
  };

  const ActiveLightbox = LightboxComp ?? resolvedLiveLightbox;

  return (
    <div ref={root} className={fluid ? "jf-fit jf-fit--fluid" : "jf-fit"} style={fit(frame ?? width)}>
      <div className="jf-fit__scale">
        <div ref={canvas} className="jf-fit__canvas">{children}</div>
      </div>
      {fluid ? null : <AnnLayer fitRef={root} />}
      <button
        ref={trigger}
        type="button"
        className="jf-zoom"
        aria-haspopup="dialog"
        aria-label={`Enlarge: ${name}`}
        onPointerEnter={warmLightbox}
        onPointerDown={warmLightbox}
        onFocus={warmLightbox}
        onClick={open}
      />
      {zoom && ActiveLightbox ? (
        <ActiveLightbox label={name} aspectRatio={zoom.ratio} onClose={() => setZoom(null)} returnFocusRef={trigger} quietReturn={zoom.byPointer}>
          <div className="jo-cs jv jf-zoomed">
            <ZoomedFit fitW={width + 2 * pad} pad={pad}>{children}</ZoomedFit>
          </div>
        </ActiveLightbox>
      ) : null}
    </div>
  );
}
