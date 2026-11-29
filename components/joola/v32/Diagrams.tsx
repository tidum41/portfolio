import type { ReactNode } from "react";
import { VerdictIcon } from "@/components/joola/v30/Verdict";

/* v33 diagrams: layout only. Copy comes in as props from JoolaPartialBody; colors live in globals.css tokens. */

export type DiagramHead = { pill?: string; ok?: boolean; verdict?: string };

/** v35: every diagram sits on the shared frame (.jf-frame), with an optional pill and verdict row. */
export function DiagramPanel({ label, className, head, children }: { label: string; className?: string; head?: DiagramHead; children: ReactNode }) {
  return (
    <figure className={`jd-panel jf-frame jf-frame--diagram${head ? " jf-frame--head" : ""} ${className ?? ""}`} role="img" aria-label={label}>
      <div aria-hidden="true">
        {head ? (
          <div className="jf-head">
            {head.pill ? <span className="jf-pill">{head.pill}</span> : null}
            {head.verdict ? (
              <span className="jf-verdict">
                {head.ok === undefined ? null : <VerdictIcon ok={head.ok} />}
                <span>{head.verdict}</span>
              </span>
            ) : null}
          </div>
        ) : null}
        {children}
      </div>
    </figure>
  );
}

function Node({ title, sub, tone }: { title: string; sub?: string; tone?: "accent" }) {
  return (
    <div className={`jd-node${tone ? ` jd-node--${tone}` : ""}`}>
      <p className="jd-node__title">{title}</p>
      {sub ? <p className="jd-node__sub">{sub}</p> : null}
    </div>
  );
}

export type StripStep = { label: string; note?: string; state: "idle" | "active" | "gone" };

export function ProcessStrip(p: { label: string; span?: string; steps: readonly StripStep[] }) {
  return (
    <figure className="jd-strip" role="img" aria-label={p.label}>
      <div aria-hidden="true">
        {p.span ? <p className="jd-strip__span">{p.span}</p> : null}
        <ol className="jd-strip__track">
          {p.steps.map((s, i) => (
            <li key={i} className={`jd-strip__step is-${s.state}`}>
              <span className="jd-strip__dot" />
              <span className="jd-strip__label">{s.label}</span>
              {s.note ? <span className="jd-strip__note">{s.note}</span> : null}
            </li>
          ))}
        </ol>
      </div>
    </figure>
  );
}

export function DraftStrip(p: { label: string; heading: string; items: readonly string[]; keyIndex: number; note: string; head?: DiagramHead }) {
  return (
    <DiagramPanel label={p.label} className="jd-panel--draft" head={p.head}>
      <p className="jd-head">{p.heading}</p>
      <div className="jd-draft">
        {p.items.map((it, i) => (
          <span key={it} className={`jd-draft__pill${i === p.keyIndex ? " is-key" : ""}`}>
            {it}
            {i === p.keyIndex ? <span className="jd-accent-label jd-draft__note">{p.note}</span> : null}
          </span>
        ))}
      </div>
    </DiagramPanel>
  );
}

export function Compare(p: { label: string; flag: string; items: readonly { title: string; sub: string; accent?: boolean }[] }) {
  return (
    <DiagramPanel label={p.label}>
      <div className="jd-channels">
        {p.items.map((it) => (
          <div key={it.title} className="jd-channels__item">
            <p className="jd-accent-label jd-channels__flag">{it.accent ? p.flag : ""}</p>
            <Node title={it.title} sub={it.sub} tone={it.accent ? "accent" : undefined} />
          </div>
        ))}
      </div>
    </DiagramPanel>
  );
}

export function StatusTrack(p: { label: string; steps: readonly { title: string; sub: string; state: "done" | "now" | "next" }[] }) {
  return (
    <DiagramPanel label={p.label}>
      <ol className="jd-track">
        {p.steps.map((s) => (
          <li key={s.title} className={`jd-track__step is-${s.state}`}>
            <span className="jd-track__dot" />
            <p className="jd-node__title">{s.title}</p>
            <p className="jd-node__sub">{s.sub}</p>
          </li>
        ))}
      </ol>
    </DiagramPanel>
  );
}
