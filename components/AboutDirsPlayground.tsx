"use client";

// ?about=dial playground. Loaded only when the URL asks for it.
// Imports DialKit by path because next.config aliases "dialkit" to a no-op
// stub in production, the same pattern as the ?silk=dial playground.
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { DialRoot, useDialKitController } from "../node_modules/dialkit/dist/index.js";
import "dialkit/styles.css";
import { aboutDirsFromSearch, aboutDirsToDialValues, type AboutDirsState } from "@/lib/aboutDirs";

const CONFIG = {
  direction: { type: "select" as const, options: ["B Disc", "A Crossbar", "C Type to Play"], default: "B Disc" },
  viewport: { type: "select" as const, options: ["1440", "768", "392", "All widths"], default: "1440" },
  theme: { type: "select" as const, options: ["Light", "Dark"], default: "Light" },
  look: { type: "select" as const, options: ["Playing", "Rest"], default: "Playing" },
  caption: { type: "select" as const, options: ["Off", "On"], default: "Off" },
};

function parse(v: { direction: string; viewport: string; theme: string; look: string; caption: string }): AboutDirsState {
  const direction = v.direction.startsWith("A") ? "A" : v.direction.startsWith("C") ? "C" : "B";
  const viewport = v.viewport === "All widths" ? "all" : v.viewport === "392" ? 392 : v.viewport === "768" ? 768 : 1440;
  return {
    direction,
    viewport,
    theme: v.theme === "Dark" ? "dark" : "light",
    look: v.look === "Rest" ? "rest" : "playing",
    caption: v.caption === "On",
  };
}

export default function AboutDirsPlayground({ onChange }: { onChange: (s: AboutDirsState) => void }) {
  const dial = useDialKitController("About directions", CONFIG);
  const api = useRef(dial);
  api.current = dial;
  const v = dial.values as { direction: string; viewport: string; theme: string; look: string; caption: string };
  const serialized = JSON.stringify(v);

  const seeded = useRef(false);
  useEffect(() => {
    if (!seeded.current) {
      seeded.current = true;
      const fromUrl = aboutDirsFromSearch(window.location.search);
      api.current.setValues(aboutDirsToDialValues(fromUrl));
      onChange(fromUrl);
      return;
    }
    onChange(parse(JSON.parse(serialized)));
  }, [serialized, onChange]);

  // next dev already mounts a DialRoot (DevDialRoot); production does not.
  if (process.env.NODE_ENV === "development") return null;
  return createPortal(<DialRoot productionEnabled defaultOpen />, document.body);
}
