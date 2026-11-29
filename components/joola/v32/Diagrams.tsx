import type { ReactNode } from "react";
import { VerdictIcon } from "@/components/joola/v30/Verdict";

/* v32 diagrams: layout only. Copy comes in as props from JoolaPartialBody; colors live in globals.css tokens. */

type Line = { y1: number; y2: number; tone?: "accent" | "strong" };
type NodeCopy = { title: string; sub: string };

export function Fan({ lines }: { lines: readonly Line[] }) {
  const ordered = [...lines.filter((l) => !l.tone), ...lines.filter((l) => l.tone)];
  return (
    <svg className="jd-fan" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden focusable="false">
      {ordered.map((l, i) => (
        <line key={i} x1={0} y1={l.y1} x2={100} y2={l.y2} vectorEffect="non-scaling-stroke" className={l.tone ? `is-${l.tone}` : undefined} />
      ))}
    </svg>
  );
}

export function DiagramPanel({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <figure className={`jd-panel ${className ?? ""}`} role="img" aria-label={label}>
      <div aria-hidden="true">{children}</div>
    </figure>
  );
}

function Node({ title, sub, tone, verdict }: { title: string; sub?: string; tone?: "accent" | "strong"; verdict?: boolean }) {
  return (
    <div className={`jd-node${tone ? ` jd-node--${tone}` : ""}`}>
      <p className="jd-node__title">{title}</p>
      {sub ? (
        <p className="jd-node__sub">
          {verdict !== undefined ? <VerdictIcon ok={verdict} /> : null}
          {sub}
        </p>
      ) : null}
    </div>
  );
}

export function OldFlow(p: { label: string; span: string; loop: string; steps: readonly { title: string; sub: string; accent?: boolean }[] }) {
  return (
    <DiagramPanel label={p.label}>
      <div className="jd-flow">
        <p className="jd-accent-label jd-flow__span-label">{p.span}</p>
        <div className="jd-flow__body">
          <div className="jd-flow__span" />
          <div className="jd-flow__row">
            {p.steps.map((s) => <Node key={s.title} title={s.title} sub={s.sub} tone={s.accent ? "accent" : undefined} />)}
          </div>
          <div className="jd-flow__loop" />
        </div>
        <p className="jd-muted-label jd-flow__loop-label">{p.loop}</p>
      </div>
    </DiagramPanel>
  );
}

export function DraftStrip(p: { label: string; heading: string; count: number; keyIndex: number; note: string }) {
  return (
    <DiagramPanel label={p.label} className="jd-panel--draft">
      <p className="jd-head">{p.heading}</p>
      <div className="jd-draft">
        {Array.from({ length: p.count }, (_, i) => (
          <span key={i} className={`jd-draft__pill${i === p.keyIndex ? " is-key" : ""}`}>
            {i === p.keyIndex ? <span className="jd-accent-label jd-draft__note">{p.note}</span> : null}
          </span>
        ))}
      </div>
    </DiagramPanel>
  );
}

export function Channels(p: { label: string; flag: string; items: readonly { title: string; sub: string; accent?: boolean }[] }) {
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

function Mini({ kind, accent, label }: { kind: "search" | "file"; accent: boolean; label: string }) {
  const page =
    kind === "search" ? (
      accent ? (
        <div className="jd-mini__page">
          <span className="jd-mini__field is-accent" />
          <span className="jd-mini__bar" />
          <span className="jd-mini__bar jd-mini__bar--short" />
          <span className="jd-mini__bar" />
        </div>
      ) : (
        <div className="jd-mini__page">
          <span className="jd-mini__bar" />
          <span className="jd-mini__bar jd-mini__bar--short" />
          <span className="jd-mini__bar" />
          <span className="jd-mini__bar jd-mini__bar--short" />
          <span className="jd-mini__field jd-mini__field--end" />
        </div>
      )
    ) : accent ? (
      <div className="jd-mini__page jd-mini__page--file is-accent">
        <span className="jd-mini__bar jd-mini__bar--half" />
        <span className="jd-mini__bar jd-mini__bar--half" />
        <span className="jd-mini__rule" />
        <span className="jd-mini__bar" />
        <span className="jd-mini__bar jd-mini__bar--short" />
        <span className="jd-mini__bar" />
      </div>
    ) : (
      <div className="jd-mini__page jd-mini__page--file">
        <span className="jd-mini__strip" />
        <span className="jd-mini__bar" />
        <span className="jd-mini__bar jd-mini__bar--short" />
        <span className="jd-mini__bar" />
        <span className="jd-mini__bar jd-mini__bar--short" />
      </div>
    );
  return (
    <div className="jd-mini">
      {page}
      <p className={accent ? "jd-accent-label" : "jd-muted-label"}>{label}</p>
    </div>
  );
}

export function PortalAudit(p: { panels: readonly { title: string; line: string; label: string; kind: "search" | "file"; left: string; right: string }[] }) {
  return (
    <div className="jd-audit">
      {p.panels.map((pn) => (
        <div key={pn.title}>
          <p className="jd-audit__title">{pn.title}</p>
          {pn.line ? <p className="jd-audit__line">{pn.line}</p> : null}
          <DiagramPanel label={pn.label} className="jd-panel--audit">
            <Mini kind={pn.kind} accent={false} label={pn.left} />
            <Mini kind={pn.kind} accent label={pn.right} />
          </DiagramPanel>
        </div>
      ))}
    </div>
  );
}

export function OverLimitOptions(p: { label: string; root: string; options: readonly { title: string; cost: string; chosen?: boolean }[] }) {
  return (
    <DiagramPanel label={p.label}>
      <div className="jd-options">
        <div className="jd-options__root"><Node title={p.root} /></div>
        <Fan lines={p.options.map((o, i) => ({ y1: 50, y2: [14.29, 50, 85.71][i] ?? 50, tone: o.chosen ? ("strong" as const) : undefined }))} />
        <div className="jd-options__list">
          {p.options.map((o) => <Node key={o.title} title={o.title} sub={o.cost} verdict={!!o.chosen} tone={o.chosen ? "strong" : undefined} />)}
        </div>
      </div>
    </DiagramPanel>
  );
}

const TILE_Y = [5.95, 27.98, 50, 72.02, 94.05];
const END_Y = [22.62, 77.38];

export function SystemMap(p: {
  before: { heading: string; label: string; hub: NodeCopy; end: NodeCopy };
  after: { heading: string; label: string; hub: NodeCopy; ends: readonly [NodeCopy, NodeCopy & { accent: true }] };
}) {
  return (
    <div className="jd-system">
      <DiagramPanel label={p.before.label}>
        <p className="jd-head">{p.before.heading}</p>
        <div className="jd-map">
          <div className="jd-map__tiles">{TILE_Y.map((y) => <span key={y} className="jd-tile" />)}</div>
          <Fan lines={TILE_Y.map((y) => ({ y1: y, y2: 50 }))} />
          <div className="jd-map__hub"><Node {...p.before.hub} /></div>
          <Fan lines={[{ y1: 50, y2: 50 }]} />
          <div className="jd-map__ends jd-map__ends--one"><Node {...p.before.end} /></div>
        </div>
      </DiagramPanel>
      <DiagramPanel label={p.after.label}>
        <p className="jd-head">{p.after.heading}</p>
        <div className="jd-map">
          <div className="jd-map__tiles">{TILE_Y.map((y, i) => <span key={y} className={`jd-tile${i === 4 ? " is-accent" : ""}`} />)}</div>
          <Fan lines={TILE_Y.map((y, i) => ({ y1: y, y2: 50, tone: i === 4 ? ("accent" as const) : undefined }))} />
          <div className="jd-map__hub"><Node {...p.after.hub} /></div>
          <Fan lines={[{ y1: 50, y2: END_Y[0] }, { y1: 50, y2: END_Y[1], tone: "accent" }]} />
          <div className="jd-map__ends">
            <Node {...p.after.ends[0]} />
            <Node title={p.after.ends[1].title} sub={p.after.ends[1].sub} tone="accent" />
          </div>
        </div>
      </DiagramPanel>
    </div>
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
