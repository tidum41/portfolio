"use client";

import { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import AboutDirsMock from "@/components/about/AboutDirsMock";
import "@/components/about/AboutDirs.css";
import { aboutDirsFromSearch, type AboutDirsState } from "@/lib/aboutDirs";

const AboutDirsPlayground = dynamic(() => import("@/components/AboutDirsPlayground"), { ssr: false });

const DEFAULT: AboutDirsState = {
  direction: "B",
  viewport: 1440,
  theme: "light",
  look: "playing",
  caption: false,
};

function Frame({
  width,
  state,
}: {
  width: 392 | 768 | 1440;
  state: AboutDirsState;
}) {
  return (
    <div className="about-dirs-col">
      <p className="about-dirs-label">{width}</p>
      <div
        className="about-dirs-frame"
        data-theme={state.theme}
        style={{ ["--about-frame-w" as string]: `${width}px` }}
      >
        <AboutDirsMock
          direction={state.direction}
          theme={state.theme}
          look={state.look}
          caption={state.caption}
        />
      </div>
    </div>
  );
}

export default function AboutDirsViewer() {
  const [state, setState] = useState<AboutDirsState>(() => {
    if (typeof window === "undefined") return DEFAULT;
    return aboutDirsFromSearch(window.location.search);
  });
  const onChange = useCallback((next: AboutDirsState) => setState(next), []);
  const widths: Array<392 | 768 | 1440> =
    state.viewport === "all" ? [392, 768, 1440] : [state.viewport];

  return (
    <div className="about-dirs-studio" data-viewport={state.viewport === "all" ? "all" : "single"}>
      <AboutDirsPlayground onChange={onChange} />
      <div className="about-dirs-studio-inner">
        <div className="about-dirs-row">
          {widths.map((w) => (
            <Frame key={w} width={w} state={state} />
          ))}
        </div>
      </div>
    </div>
  );
}
