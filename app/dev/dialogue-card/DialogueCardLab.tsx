"use client";

import { useState } from "react";
import DialogueCardDemo from "@/components/dialogue-card/DialogueCardDemo";
import { loopLength, type DialogueCardScenes } from "@/components/dialogue-card/timeline";

const SCENES: { id: DialogueCardScenes; name: string }[] = [
  { id: "a", name: "Hero only" },
  { id: "ab", name: "Hero and dot plot" },
];

function Card({ width, scenes, timeMs }: { width: number; scenes: DialogueCardScenes; timeMs: number | null }) {
  return (
    <div
      data-lab-card={`${scenes}-${width}`}
      style={{ width, maxWidth: "100%", aspectRatio: "4 / 3", borderRadius: "var(--radius-card)", overflow: "hidden" }}
    >
      <DialogueCardDemo playing scenes={scenes} timeMs={timeMs} />
    </div>
  );
}

export default function DialogueCardLab({
  initialTime,
  scenes,
  width,
}: {
  initialTime: number | null;
  scenes: DialogueCardScenes;
  width: number;
}) {
  const [time, setTime] = useState(initialTime);
  const scrubbing = time != null;
  const max = loopLength(scrubbing ? scenes : "ab");

  return (
    <main
      data-copy-status="proposal"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--space-3)",
        padding: "calc(var(--space-4) * 3) var(--space-3) var(--space-4)",
        color: "var(--color-text-primary)",
        fontFamily: "var(--font-sans)",
      }}
    >
      <label style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", maxWidth: 600 }}>
        Time
        <input
          id="dlg-scrub"
          type="range"
          min={0}
          max={max}
          step={10}
          value={time ?? 0}
          onChange={(e) => setTime(Number(e.target.value))}
          style={{ flex: 1 }}
        />
        <span style={{ fontVariantNumeric: "tabular-nums", minWidth: "6ch" }}>
          {scrubbing ? `${time} ms` : "Live"}
        </span>
        {scrubbing ? (
          <button type="button" className="cs-request-action cs-pill-btn" onClick={() => setTime(null)}>
            Play
          </button>
        ) : null}
      </label>

      {initialTime != null ? (
        <Card width={width} scenes={scenes} timeMs={time} />
      ) : (
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: "var(--space-3)" }}>
          {SCENES.map((s) => (
            <section key={s.id} style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)", maxWidth: "100%" }}>
              <h2 style={{ margin: 0, fontSize: "var(--fs-body)" }}>{s.name}</h2>
              <Card width={600} scenes={s.id} timeMs={time} />
              <Card width={342} scenes={s.id} timeMs={time} />
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
