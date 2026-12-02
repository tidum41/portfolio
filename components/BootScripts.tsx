"use client";

import { useRef } from "react";
import { useServerInsertedHTML } from "next/navigation";
import { HLS_LIGHT_SRC } from "@/lib/hlsLight";
import { CONTACT_EMAIL } from "@/lib/site";
import { THEME_BG_DARK, THEME_BG_LIGHT } from "@/lib/themeColor";

const THEME_INTRO_BOOT = `(function(){var t=localStorage.getItem("theme");if(t==="light")document.documentElement.setAttribute("data-theme","light");var c=t==="light"?"${THEME_BG_LIGHT}":"${THEME_BG_DARK}";var n=document.querySelectorAll('meta[name="theme-color"]');if(!n.length){var m=document.createElement("meta");m.setAttribute("name","theme-color");m.setAttribute("content",c);document.head.appendChild(m)}else{for(var i=0;i<n.length;i++){n[i].setAttribute("content",c);n[i].removeAttribute("media")}}try{var d=sessionStorage.getItem("ds");sessionStorage.clear();if(d==="1")sessionStorage.setItem("ds","1")}catch(e){}if(location.pathname!=="/")document.documentElement.removeAttribute("data-intro")})()`;

// Defer the grid HLS player and startup segment preloads (480p on narrow/
// constrained connections, 720p on desktop broadband) until the intro is done
// and the browser is idle, keeping the first 3s clear for the silk hero +
// poster images.
const HLS_BOOT = `(function(){if(location.pathname!=="/")return;if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;function warm(){if(!document.querySelector("script[data-hls-light]")){var s=document.createElement("script");s.src="${HLS_LIGHT_SRC}";s.async=true;s.setAttribute("data-hls-light","1");document.head.appendChild(s)}try{var raw=document.getElementById("mux-card-warm");if(!raw||!raw.textContent)return;var map=JSON.parse(raw.textContent);var c=navigator.connection;var slow=Boolean(c&&(c.saveData||c.effectiveType==="slow-2g"||c.effectiveType==="2g"||c.effectiveType==="3g"||(typeof c.downlink==="number"&&c.downlink>0&&c.downlink<2)||(typeof c.rtt==="number"&&c.rtt>=250)));var narrow=window.innerWidth<800||slow;var keys=Object.keys(map);for(var i=0;i<keys.length;i++){if(narrow&&window.innerWidth<768&&i>0)break;var e=map[keys[i]];if(!e||typeof e!=="object")continue;var segs=narrow?(e.segs480||e.segs720):(e.segs720||e.segs480);if(!segs)continue;for(var j=0;j<segs.length;j++){var u=segs[j];if(document.head.querySelector('link[rel="preload"][href="'+u+'"]'))continue;var l=document.createElement("link");l.rel="preload";l.as="fetch";l.crossOrigin="anonymous";l.href=u;document.head.appendChild(l)}}}catch(err){}}function schedule(){if(typeof requestIdleCallback==="function")requestIdleCallback(warm,{timeout:6000});else setTimeout(warm,1200)}function afterIntro(){var d=Math.max(900,3150-performance.now());setTimeout(schedule,d)}if(document.documentElement.getAttribute("data-intro")==="playing")window.addEventListener("intro-done",afterIntro,{once:true});else schedule()})()`;

// Design-system preview gate: ?ds=1 sets <html data-ds="1"> before first
// paint and persists in sessionStorage("ds") across reloads; ?ds=0 clears it.
// Without the param or stored flag nothing changes.
const DS_BOOT = `(function(){try{var q=new URLSearchParams(location.search).get("ds");if(q==="1"){sessionStorage.setItem("ds","1");document.documentElement.setAttribute("data-ds","1")}else if(q==="0"){sessionStorage.removeItem("ds");document.documentElement.removeAttribute("data-ds")}else if(sessionStorage.getItem("ds")==="1"){document.documentElement.setAttribute("data-ds","1")}}catch(e){}})()`;

// Copy-email works before hydration: a capture-phase listener handles clicks
// until CopyEmail mounts and sets window.__copyEmailReady.
const COPY_EMAIL_BOOT = `(function(){document.addEventListener("click",function(e){if(window.__copyEmailReady)return;var b=e.target&&e.target.closest&&e.target.closest(".copy-email-btn");if(!b||b.getAttribute("data-copied")==="true")return;try{navigator.clipboard&&navigator.clipboard.writeText(${JSON.stringify(CONTACT_EMAIL)})}catch(x){}b.setAttribute("data-copied","true");setTimeout(function(){b.setAttribute("data-copied","false")},1600)},true)})()`;

/**
 * Injects blocking boot + JSON-LD scripts into the SSR HTML stream outside
 * the React component tree. Raw <script> / next/script inside layout still
 * trip React 19's "Encountered a script tag while rendering" warning (and
 * can contribute to hydration recovery remounts that wipe client state).
 */
import type { MuxWarmEntry } from "@/lib/muxCardWarmup";

export default function BootScripts({
  jsonLd,
  playlists = {},
}: {
  jsonLd: string;
  /** playbackId → pre-resolved 480p/720p playlists on the homepage. */
  playlists?: Record<string, string | MuxWarmEntry>;
}) {
  const inserted = useRef(false);

  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return (
      <>
        <script
          id="theme-intro-boot"
          dangerouslySetInnerHTML={{ __html: THEME_INTRO_BOOT }}
        />
        <script
          id="ds-boot"
          dangerouslySetInnerHTML={{ __html: DS_BOOT }}
        />
        <script
          id="copy-email-boot"
          dangerouslySetInnerHTML={{ __html: COPY_EMAIL_BOOT }}
        />
        <script
          id="mux-card-warm"
          type="application/json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(playlists) }}
        />
        <script
          id="hls-light-boot"
          dangerouslySetInnerHTML={{ __html: HLS_BOOT }}
        />
        <script
          id="site-jsonld"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd }}
        />
      </>
    );
  });

  return null;
}
