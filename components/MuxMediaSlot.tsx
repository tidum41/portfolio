"use client";


import { useCallback, useEffect, useRef, type CSSProperties } from "react";
import type Hls from "hls.js";
import { HLS_LIGHT_SRC } from "@/lib/hlsLight";
import {
  cardFocusAllowsVideoPlay,
  cardFocusPlay,
  videoWantsPaused,
} from "@/lib/cardFocusVideo";
import { constrainedNetwork } from "@/lib/networkHint";


type HlsStatic = typeof import("hls.js").default;


export function muxPosterUrl(playbackId: string, width: number, time = 1) {
  return `https://image.mux.com/${playbackId}/thumbnail.webp?time=${time}&width=${width}`;
}


function muxHlsUrl(playbackId: string) {
  return `https://stream.mux.com/${playbackId}.m3u8`;
}


type CardCap = "480p" | "720p" | "1080p";

/** Physical pixels (CSS px × DPR) above which a 720p rung is visibly soft. */
const RETINA_CARD_PHYSICAL_PX = 1100;

/**
 * Card streams cap the ladder. Phones and slow connections stay on 480p.
 * A desktop card is capped by its rendered physical pixels (CSS width × DPR):
 * 1× screens (~680–920 px) are already crisp at 720p, 2× Retina screens
 * (~1350–1830 px) get 1080p. The hero (fill=false) keeps the full ladder.
 */
function cardResolutionCap(el?: Element | null): CardCap {
  if (typeof window === "undefined") return "720p";
  const phone = window.innerWidth < 800;
  if (constrainedNetwork() || phone) return "480p";
  const cssWidth = el?.getBoundingClientRect().width || 0;
  const dpr = window.devicePixelRatio || 1;
  // Before layout, fall back to DPR alone.
  const physical = cssWidth > 0 ? cssWidth * dpr : dpr >= 1.5 ? RETINA_CARD_PHYSICAL_PX + 1 : 0;
  return physical > RETINA_CARD_PHYSICAL_PX ? "1080p" : "720p";
}

export function muxCardStreamUrl(playbackId: string, el?: Element | null) {
  return `${muxHlsUrl(playbackId)}?max_resolution=${cardResolutionCap(el)}`;
}

/**
 * Desktop Retina cards start on the warmed 720p rendition (fast first frame),
 * then move to the capped master playlist so hls.js can step up to 1080p.
 * hls.js recreates the MediaSource on loadSource, which would blank the
 * visible <video>, so the master loads on a second <video> stacked on top and
 * takes over only once it shows the same moment at a sharper rung.
 */
const UPGRADE_DELAY_MS = 400;
const UPGRADE_TIMEOUT_MS = 20000;


function cardStartEstimate() {
  if (constrainedNetwork()) return 280_000;
  // A phone-width tile starts on the 480p rung. Desktop can take 720p.
  if (typeof window !== "undefined" && window.innerWidth < 800) return 350_000;
  return 2_500_000;
}


let hlsModulePromise: Promise<HlsStatic> | null = null;


type WarmEntry = {
  url480?: string;
  url720?: string;
  text480?: string;
  text720?: string;
};


let warmCacheRaw: string | null = null;
let warmCacheMap: Record<string, string | WarmEntry> | null = null;
const warmBlobUrls = new Map<string, string>();


function getWarmMap(): Record<string, string | WarmEntry> | null {
  const raw = document.getElementById("mux-card-warm")?.textContent;
  if (!raw) return null;
  if (raw === warmCacheRaw && warmCacheMap) return warmCacheMap;
  try {
    warmCacheRaw = raw;
    warmCacheMap = JSON.parse(raw) as Record<string, string | WarmEntry>;
    return warmCacheMap;
  } catch {
    return null;
  }
}


function warmPlaylist(playbackId: string, narrow: boolean, allowBlob: boolean): string | null {
  if (typeof window === "undefined") return null;
  if ((window as Window & { __disableMuxWarm?: boolean }).__disableMuxWarm) return null;
  if (
    typeof MediaSource !== "undefined" &&
    typeof MediaSource.isTypeSupported === "function" &&
    !MediaSource.isTypeSupported('video/mp4; codecs="avc1.42E01E"')
  ) {
    return null;
  }
  const map = getWarmMap();
  if (!map) return null;
  const hit = map[playbackId];
  if (!hit) return null;
  if (typeof hit === "string") {
    return narrow ? hit : null;
  }
  const cap = narrow ? "480" : "720";
  const text = narrow ? (hit.text480 ?? hit.text720) : (hit.text720 ?? hit.text480);
  if (allowBlob && text && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
    const key = `${playbackId}:${cap}`;
    let blobUrl = warmBlobUrls.get(key);
    if (!blobUrl) {
      blobUrl = URL.createObjectURL(new Blob([text], { type: "application/vnd.apple.mpegurl" }));
      warmBlobUrls.set(key, blobUrl);
    }
    return blobUrl;
  }
  return narrow ? (hit.url480 ?? hit.url720 ?? null) : (hit.url720 ?? hit.url480 ?? null);
}


type UpgradeOptions = {
  Hls: HlsStatic;
  base: HTMLVideoElement;
  root: HTMLDivElement | null;
  masterUrl: string;
  thumbnailTime: number;
  isCancelled: () => boolean;
};

function scheduleCardUpgrade({
  Hls,
  base,
  root,
  masterUrl,
  thumbnailTime,
  isCancelled,
}: UpgradeOptions): () => void {
  let disposed = false;
  let started = false;
  let overlay: HTMLVideoElement | null = null;
  let hls: Hls | null = null;
  let delayId = 0;
  let timeoutId = 0;
  let rafId = 0;
  let handedOff = false;
  let overlayEndedHandler: (() => void) | null = null;

  const removeOverlay = () => {
    if (hls) {
      try { hls.destroy(); } catch { /* ignore */ }
      hls = null;
    }
    if (overlay) {
      if (overlayEndedHandler) overlay.removeEventListener("ended", overlayEndedHandler);
      overlayEndedHandler = null;
      try { overlay.pause(); } catch { /* ignore */ }
      overlay.remove();
      overlay = null;
    }
  };

  const dispose = () => {
    disposed = true;
    window.clearTimeout(delayId);
    window.clearTimeout(timeoutId);
    if (rafId) cancelAnimationFrame(rafId);
    base.removeEventListener("playing", onPlaying);
    removeOverlay();
    if (handedOff) {
      base.style.removeProperty("opacity");
      base.removeAttribute("data-upgraded");
    }
  };

  const frameTolerance = () => 1.5 / 30;

  const begin = () => {
    if (disposed || started || isCancelled() || !root) return;
    if (!base.isConnected) return;
    started = true;
    const v = document.createElement("video");
    overlay = v;
    v.className = base.className;
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    v.setAttribute("playsinline", "");
    v.setAttribute("aria-hidden", "true");
    v.disablePictureInPicture = true;
    v.preload = "auto";
    v.loop = base.loop;
    // Stacked exactly over the startup video, invisible until the handoff.
    v.style.cssText = base.style.cssText;
    v.style.opacity = "0";
    v.style.pointerEvents = "none";
    root.appendChild(v);

    const instance = new Hls({
      startPosition: Math.max(base.currentTime, thumbnailTime),
      testBandwidth: false,
      // Desktop is not constrained here, so this is the desktop estimate.
      abrEwmaDefaultEstimate: 2_500_000,
      capLevelToPlayerSize: true,
      maxBufferLength: 2.5,
      maxMaxBufferLength: 8,
      startFragPrefetch: false,
      enableWorker: true,
    });
    hls = instance;
    let sharp = false;
    instance.on(Hls.Events.LEVEL_SWITCHED, (_e, data) => {
      const level = instance.levels[data.level];
      if (level && level.height > base.videoHeight) sharp = true;
    });
    instance.on(Hls.Events.ERROR, (_e, data) => {
      if (data?.fatal && !handedOff) removeOverlay();
    });
    instance.attachMedia(v);
    instance.loadSource(masterUrl);

    const deadline = performance.now() + UPGRADE_TIMEOUT_MS;
    const tick = () => {
      rafId = 0;
      if (disposed || isCancelled() || !overlay) return;
      if (!handedOff && performance.now() > deadline) {
        removeOverlay();
        return;
      }
      if (!sharp && v.videoHeight > base.videoHeight && base.videoHeight > 0) sharp = true;
      const synced =
        v.readyState >= 2 &&
        !v.seeking &&
        Math.abs(v.currentTime - base.currentTime) <= frameTolerance() &&
        v.paused === base.paused;
      if (!handedOff && sharp && synced && root.getAttribute("data-frame") === "shown") {
        // Same moment, sharper rung: reveal the overlay and hide the startup
        // video underneath in the same frame, so nothing flashes.
        v.style.opacity = "1";
        base.style.opacity = "0";
        base.setAttribute("data-upgraded", "");
        handedOff = true;
        root.setAttribute("data-quality", `${v.videoWidth}x${v.videoHeight}`);
        window.clearTimeout(timeoutId);
        try { base.pause(); } catch { /* ignore */ }
        return;
      }
      if (handedOff) {
        // The startup video was paused at the handoff, so follow page-level
        // pause (soft-nav, reduced motion) and card-focus policy directly.
        const blocked =
          root?.hasAttribute("data-media-paused") ||
          videoWantsPaused(v) ||
          !cardFocusAllowsVideoPlay(v) ||
          v.dataset.vpOut === "1";
        if (blocked && !v.paused) v.pause();
        else if (!blocked && v.paused && !v.ended && document.visibilityState === "visible") {
          v.play().catch(() => {});
        }
        rafId = requestAnimationFrame(tick);
        return;
      }
      if (!handedOff) {
        // Keep the overlay parked on the startup video's timeline.
        if (v.readyState >= 1 && !v.seeking) {
          const drift = base.currentTime - v.currentTime;
          if (Math.abs(drift) > frameTolerance()) {
            try { v.currentTime = base.currentTime; } catch { /* ignore */ }
          }
        }
        if (!base.paused && v.paused && v.readyState >= 2) {
          v.play().catch(() => {});
        } else if (base.paused && !v.paused) {
          v.pause();
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    const onOverlayEnded = () => {
      if (disposed || thumbnailTime <= 0) return;
      // Same loop point as the startup video: restart from the poster frame.
      try { v.currentTime = thumbnailTime; } catch { /* ignore */ }
      v.play().catch(() => {});
    };
    v.addEventListener("ended", onOverlayEnded);
    overlayEndedHandler = onOverlayEnded;

    timeoutId = window.setTimeout(() => {
      if (!handedOff) {
        disposed = true;
        if (rafId) cancelAnimationFrame(rafId);
        removeOverlay();
      }
    }, UPGRADE_TIMEOUT_MS + 500);
  };

  function onPlaying() {
    if (started) return;
    delayId = window.setTimeout(begin, UPGRADE_DELAY_MS);
  }

  if (!base.paused && base.readyState >= 2) onPlaying();
  else base.addEventListener("playing", onPlaying);

  return dispose;
}

/**
 * The light player is a real script tag (preloaded from the homepage HTML)
 * so it can download during the intro, before this component hydrates.
 */
export function preloadHlsModule() {
  if (typeof window === "undefined") return;
  void loadHlsCtor();
}


function loadHlsCtor(): Promise<HlsStatic> {
  const w = window as Window & { Hls?: HlsStatic };
  if (w.Hls) return Promise.resolve(w.Hls);
  if (hlsModulePromise) return hlsModulePromise;
  hlsModulePromise = new Promise((resolve, reject) => {
    const finish = () => {
      if (w.Hls) resolve(w.Hls);
      else reject(new Error("Hls missing"));
    };
    let script = document.querySelector("script[data-hls-light]") as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.src = HLS_LIGHT_SRC;
      script.async = true;
      script.setAttribute("data-hls-light", "1");
      document.head.appendChild(script);
    }
    if (w.Hls) {
      finish();
      return;
    }
    script.addEventListener("load", finish, { once: true });
    script.addEventListener("error", () => reject(new Error("Hls failed")), { once: true });
    // The homepage boot script can finish in the gap before this listener exists.
    if (w.Hls) finish();
  });
  hlsModulePromise.catch(() => {
    hlsModulePromise = null;
  });
  return hlsModulePromise;
}


/**
 * Native <video> + HLS so muted autoplay is a real media element.
 * Default: poster <img> is in-flow so the slot is the video's real ratio.
 * `fill`: cover a parent aspect box (work-grid cards) — no mux-player chrome.
 * The video stays invisible until it is actually on the poster frame, so a
 * rejected autoplay (iOS Low Power Mode) leaves the still in place.
 */
export default function MuxMediaSlot({
  playbackId,
  thumbnailTime = 1,
  className,
  style,
  fill = false,
  playing = true,
  posterWidth,
  posterHeight,
  objectFit,
  videoBackground,
}: {
  playbackId: string;
  thumbnailTime?: number;
  className?: string;
  style?: CSSProperties;
  /** Fill a parent box (work-grid cards) with object-fit: cover. */
  fill?: boolean;
  /** Pause playback; soft-nav also destroys the HLS loader so it stops fetching. */
  playing?: boolean;
  /**
   * Intrinsic poster size. CSS is `width: 100%; height: auto`, so without
   * these the slot is 0px tall until the thumbnail arrives and the hero jumps.
   */
  posterWidth?: number;
  posterHeight?: number;
  /** Override object-fit when a card video is letterboxed over a matching backdrop. */
  objectFit?: "cover" | "contain";
  /** Backdrop color painted by the <video> element when objectFit="contain". */
  videoBackground?: string;
}) {
  const poster = muxPosterUrl(playbackId, fill ? 640 : 1280, thumbnailTime);
  const videoRef = useRef<HTMLVideoElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const upgradeCleanupRef = useRef<(() => void) | null>(null);
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const revealedRef = useRef(false);
  const inViewportRef = useRef(false);
  const attachedRef = useRef(false);
  const detachRevealListenersRef = useRef<(() => void) | null>(null);


  const revealIfOnPoster = useCallback(() => {
    if (revealedRef.current) return;
    const video = videoRef.current;
    const root = rootRef.current;
    if (!video || !root) return;
    if (root.getAttribute("data-frame") === "shown") {
      revealedRef.current = true;
      detachRevealListenersRef.current?.();
      return;
    }
    // Stay on the still until the decoded frame is the one the poster shows.
    if (thumbnailTime > 0 && video.currentTime < thumbnailTime - 0.35) return;
    if (video.readyState < 2) return;
    revealedRef.current = true;
    root.setAttribute("data-frame", "shown");
    detachRevealListenersRef.current?.();
  }, [thumbnailTime]);


  const kickPlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || !playingRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    cardFocusPlay(video);
  }, []);


  const attachVideo = useCallback(
    (video: HTMLVideoElement | null) => {
      videoRef.current = video;
      upgradeCleanupRef.current?.();
      upgradeCleanupRef.current = null;
      hlsRef.current?.destroy();
      hlsRef.current = null;
      if (!video) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;


      let cancelled = false;
      video.muted = true;
      video.controls = false;
      video.setAttribute("playsinline", "");
      video.setAttribute("webkit-playsinline", "");


      const start = async () => {
        let Hls: HlsStatic | null = null;
        try {
          Hls = await loadHlsCtor();
        } catch {
          Hls = null;
        }
        if (cancelled) return;


        const narrow = window.innerWidth < 800 || constrainedNetwork();
        const useHlsJs = Boolean(Hls?.isSupported());
        const live = fill ? muxCardStreamUrl(playbackId, rootRef.current ?? video) : muxHlsUrl(playbackId);
        const scheduleUpgrade = () => {
          // Only a warmed single-rendition start needs the handoff; the live
          // master already carries the 1080p rung.
          if (!fill || !useHlsJs || !Hls || stream === live) return;
          if (cardResolutionCap(rootRef.current ?? video) !== "1080p") return;
          upgradeCleanupRef.current?.();
          upgradeCleanupRef.current = scheduleCardUpgrade({
            Hls,
            base: video,
            root: rootRef.current,
            masterUrl: live,
            thumbnailTime,
            isCancelled: () => cancelled,
          });
        };
        const warmed = fill ? warmPlaylist(playbackId, narrow, useHlsJs) : null;
        const stream = warmed || live;


        // Prefer hls.js in Chrome; native HLS is Safari. canPlayType("maybe")
        // on Chromium is not enough to skip MSE.
        if (useHlsJs && Hls) {
          const hls = new Hls({
            // Begin on the poster frame instead of frame 0 (that mismatch is the pop).
            startPosition: thumbnailTime,
            // Don't spend a round trip probing the lowest rung before playback.
            testBandwidth: false,
            abrEwmaDefaultEstimate: cardStartEstimate(),
            capLevelToPlayerSize: true,
            maxBufferLength: fill ? 2.5 : 8,
            maxMaxBufferLength: fill ? 8 : 24,
            startFragPrefetch: false,
            enableWorker: true,
          });
          hlsRef.current = hls;
          hls.attachMedia(video);
          hls.loadSource(stream);
          hls.on(Hls.Events.MANIFEST_PARSED, kickPlay);
          hls.on(Hls.Events.FRAG_BUFFERED, () => {
            revealIfOnPoster();
            kickPlay();
          });
          let recovered = false;
          hls.on(Hls.Events.ERROR, (_evt, data) => {
            if (cancelled) return;
            const isWarmFailure =
              !recovered &&
              stream !== live &&
              (data?.fatal ||
                data?.details === "fragLoadError" ||
                data?.details === "manifestLoadError" ||
                data?.details === "levelLoadError");
            if (isWarmFailure) {
              recovered = true;
              hls.loadSource(live);
              hls.startLoad(thumbnailTime);
              return;
            }
            if (!data?.fatal) return;
            rootRef.current?.setAttribute("data-hls", `error:${data.type}:${data.details}`);
          });
          rootRef.current?.setAttribute("data-hls", "hls.js");
          scheduleUpgrade();
          return;
        }


        if (video.canPlayType("application/vnd.apple.mpegurl")) {
          // Native-HLS only: set the poster imperatively here so the
          // hls.js / Chromium path has no poster attr and paints like main.
          video.poster = muxPosterUrl(playbackId, fill ? 640 : 1280, thumbnailTime);
          const seekToPoster = () => {
            if (thumbnailTime <= 0) {
              kickPlay();
              return;
            }
            let target = thumbnailTime;
            if (Number.isFinite(video.duration) && video.duration > 0) {
              target = Math.min(target, Math.max(0, video.duration - 0.1));
            }
            if (video.currentTime < target - 0.35) {
              try { video.currentTime = target; } catch { /* metadata not ready */ }
            } else {
              kickPlay();
            }
          };
          const onSeeked = () => {
            if (cancelled) return;
            kickPlay();
          };
          let nativeRecovered = false;
          const onNativeError = () => {
            if (cancelled || nativeRecovered || stream === live) return;
            nativeRecovered = true;
            video.addEventListener("loadedmetadata", seekToPoster, { once: true });
            video.src = live;
          };
          let watchdogId: number | null = null;
          let watchdogTicks = 0;
          watchdogId = window.setInterval(() => {
            if (cancelled) {
              if (watchdogId !== null) window.clearInterval(watchdogId);
              watchdogId = null;
              return;
            }
            watchdogTicks += 1;
            if (watchdogTicks >= 20) {
              if (watchdogId !== null) window.clearInterval(watchdogId);
              watchdogId = null;
              return;
            }
            if (!playingRef.current) return;
            if (video.paused || video.ended) kickPlay();
          }, 500);
          video.addEventListener("loadedmetadata", seekToPoster, { once: true });
          video.addEventListener("seeked", onSeeked);
          video.addEventListener("error", onNativeError, { once: true });
          video.src = stream;
          rootRef.current?.setAttribute("data-hls", "native");
          return;
        }


        rootRef.current?.setAttribute("data-hls", "unsupported");
      };


      void start();
      return () => {
        cancelled = true;
      };
    },
    [playbackId, kickPlay, revealIfOnPoster, fill, thumbnailTime],
  );


  useEffect(() => {
    revealedRef.current = rootRef.current?.getAttribute("data-frame") === "shown";
    attachedRef.current = false;
    const video = videoRef.current;
    const root = rootRef.current;
    let stop: (() => void) | undefined;
    let io: IntersectionObserver | null = null;

    // Load hls.js and attach MSE only when this video nears the viewport (and is playing),
    // so below-fold or offscreen video slots never pay for hls-light.min.js eagerly.
    const maybeAttach = () => {
      if (attachedRef.current || !video) return;
      if (!playingRef.current) return;
      attachedRef.current = true;
      stop = attachVideo(video);
    };

    if (root && typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        ([entry]) => {
          if (entry?.isIntersecting) {
            inViewportRef.current = true;
            io?.disconnect();
            io = null;
            maybeAttach();
          }
        },
        { rootMargin: "250px 0px" },
      );
      io.observe(root);
    } else {
      inViewportRef.current = true;
      maybeAttach();
    }

    const onFrame = () => revealIfOnPoster();


    let rvfcId = 0;
    const vWithRvfc = video as (HTMLVideoElement & {
      requestVideoFrameCallback?: (cb: () => void) => number;
      cancelVideoFrameCallback?: (id: number) => void;
    }) | null;


    const detachReveal = () => {
      detachRevealListenersRef.current = null;
      if (rvfcId && vWithRvfc && typeof vWithRvfc.cancelVideoFrameCallback === "function") {
        vWithRvfc.cancelVideoFrameCallback(rvfcId);
        rvfcId = 0;
      }
      video?.removeEventListener("loadeddata", onFrame);
      video?.removeEventListener("canplay", onFrame);
      video?.removeEventListener("canplaythrough", onFrame);
      video?.removeEventListener("playing", onFrame);
      video?.removeEventListener("timeupdate", onFrame);
      video?.removeEventListener("seeked", onFrame);
    };
    detachRevealListenersRef.current = detachReveal;


    if (!revealedRef.current) {
      video?.addEventListener("loadeddata", onFrame);
      video?.addEventListener("canplay", onFrame);
      video?.addEventListener("canplaythrough", onFrame);
      video?.addEventListener("playing", onFrame);
      video?.addEventListener("timeupdate", onFrame);
      video?.addEventListener("seeked", onFrame);


      if (vWithRvfc && typeof vWithRvfc.requestVideoFrameCallback === "function") {
        const stepFrame = () => {
          rvfcId = 0;
          revealIfOnPoster();
          if (!revealedRef.current && vWithRvfc.requestVideoFrameCallback) {
            rvfcId = vWithRvfc.requestVideoFrameCallback(stepFrame);
          }
        };
        rvfcId = vWithRvfc.requestVideoFrameCallback(stepFrame);
      }
    }


    const onEnded = () => {
      const el = videoRef.current;
      if (!el || thumbnailTime <= 0) return;
      // Loop from the poster frame so the card doesn't flash frame 0.
      try { el.currentTime = thumbnailTime; } catch { /* ignore */ }
      kickPlay();
    };
    video?.addEventListener("ended", onEnded);
    const t1 = window.setTimeout(kickPlay, 60);
    const t2 = window.setTimeout(kickPlay, 400);
    const onVis = () => {
      if (document.visibilityState === "visible") kickPlay();
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) kickPlay();
    };
    // Soft-nav click: stop segment fetches immediately so case-study RSC/LCP
    // aren't competing with homepage HLS. pause() alone left the loader
    // buffering. Defer detach/destroy off the click task — sync MediaSource
    // teardown across N cards blocked router.push under 4x CPU.
    const destroyHls = () => {
      upgradeCleanupRef.current?.();
      upgradeCleanupRef.current = null;
      const hls = hlsRef.current;
      const el = videoRef.current;
      try { el?.pause(); } catch { /* ignore */ }
      if (hls) {
        try { hls.stopLoad(); } catch { /* ignore */ }
      }
      window.setTimeout(() => {
        const live = hlsRef.current;
        if (live) {
          try { live.detachMedia(); } catch { /* ignore */ }
          try { live.destroy(); } catch { /* ignore */ }
          hlsRef.current = null;
        }
        const video = videoRef.current;
        if (video) {
          try {
            video.removeAttribute("src");
            video.load();
          } catch { /* ignore */ }
        }
        // Hide the empty video so the poster underneath stays painted.
        revealedRef.current = false;
        attachedRef.current = false;
        rootRef.current?.removeAttribute("data-frame");
      }, 0);
    };
    window.addEventListener("soft-nav-start", destroyHls);
    window.addEventListener("pageshow", onPageShow);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io?.disconnect();
      stop?.();
      attachedRef.current = false;
      detachReveal();
      video?.removeEventListener("ended", onEnded);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener("soft-nav-start", destroyHls);
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("visibilitychange", onVis);
      upgradeCleanupRef.current?.();
      upgradeCleanupRef.current = null;
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
  }, [attachVideo, kickPlay, revealIfOnPoster, thumbnailTime]);


  useEffect(() => {
    if (playing) {
      // Returning home after soft-nav destroy, or entering playing while already
      // near viewport: attach the stream on demand, then play.
      if (!hlsRef.current && !attachedRef.current && inViewportRef.current && videoRef.current) {
        attachedRef.current = true;
        attachVideo(videoRef.current);
      }
      kickPlay();
    } else {
      try { videoRef.current?.pause(); } catch { /* ignore */ }
    }
  }, [playing, kickPlay, attachVideo]);


  const letterbox = Boolean(fill && objectFit === "contain" && videoBackground);
  const slotStyle = (
    letterbox
      ? ({
          ...style,
          background: videoBackground,
          ["--mux-letterbox" as string]: videoBackground,
        } as CSSProperties)
      : style
  );

  return (
    <div
      ref={rootRef}
      className={[
        "mux-media-slot",
        fill ? "mux-media-slot--fill" : "",
        letterbox ? "mux-media-slot--letterbox" : "",
        className,
      ].filter(Boolean).join(" ")}
      style={slotStyle}
      data-hls="pending"
      data-media-paused={playing ? undefined : ""}
    >
      {/* Intrinsic Mux thumbnail — native img so the slot is the video's real ratio.
          Cover/fill cards already paint a poster underneath; letterbox fill cards
          keep an in-slot poster so the opaque slot color never blanks the media. */}
      {(!fill || letterbox) && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="mux-media-sizer"
          src={poster}
          srcSet={
            !fill
              ? `${muxPosterUrl(playbackId, 640, thumbnailTime)} 640w, ${muxPosterUrl(playbackId, 960, thumbnailTime)} 960w, ${poster} 1280w`
              : undefined
          }
          sizes={!fill ? "(max-width: 767px) 100vw, 910px" : undefined}
          alt=""
          aria-hidden
          width={posterWidth}
          height={posterHeight}
          decoding="async"
          fetchPriority="high"
          style={
            letterbox
              ? ({
                  objectFit: "contain",
                  background: videoBackground,
                } as CSSProperties)
              : undefined
          }
          onLoad={kickPlay}
        />
      )}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <video
        ref={videoRef}
        className="mux-cover ph-no-capture"
        style={
          objectFit || videoBackground
            ? ({
                ...(objectFit ? { objectFit, "--media-object-fit": objectFit } : null),
                ...(videoBackground
                  ? {
                      background: videoBackground,
                      "--media-background-color": videoBackground,
                    }
                  : null),
              } as CSSProperties)
            : undefined
        }
        autoPlay
        muted
        loop={thumbnailTime <= 0}
        playsInline
        disablePictureInPicture
        controlsList="nodownload nofullscreen noremoteplayback"
        preload="auto"
        onCanPlay={kickPlay}
        onLoadedData={kickPlay}
      />
    </div>
  );
}
