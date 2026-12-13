import type { CSSProperties, ReactNode } from "react";
import FigureZoom from "@/components/joola/v68/FigureZoom";

/* v33 diagrams: layout only. Copy comes in as props from JoolaPartialBody; colors live in globals.css tokens. */

export type DiagramHead = { step?: string; final?: boolean; verdict?: string };

/** v35: every diagram sits on the shared frame (.jf-frame), with an optional step label and verdict (v38: no pill or icon). */
/* zoom (t462u): the diagram's desktop width. It then scales as one image at narrower widths and opens in the lightbox. */
export function DiagramPanel({ label, className, head, zoom, phone, children }: { label: string; className?: string; head?: DiagramHead; zoom?: number; phone?: ReactNode; children: ReactNode }) {
  const body = (
    <div aria-hidden="true">
      {head ? (
        <div className={`jf-head${head.final ? " is-final" : ""}`}>
          {head.step ? <span className="jf-step">{head.step}</span> : null}
          {head.verdict ? <span className="jf-verdict">{head.verdict}</span> : null}
        </div>
      ) : null}
      {children}
    </div>
  );
  const cls = `jd-panel jf-frame jf-frame--diagram${head ? " jf-frame--head" : ""}${phone ? " jd-panel--rwd" : ""} ${className ?? ""}`;
  return zoom ? (
    <figure className={cls}>
      <FigureZoom width={zoom} name={label}>
        <div role="img" aria-label={label}>{body}</div>
      </FigureZoom>
      {/* t535u: native phone body (< 768, flow-phone.css). Exactly one of the two bodies is rendered (display:none on the other), so one role=img at any width. */}
      {phone ? <div className="jd-rwd" role="img" aria-label={label}><div aria-hidden="true">{phone}</div></div> : null}
    </figure>
  ) : (
    <figure className={cls} role="img" aria-label={label}>{body}</figure>
  );
}

export function Node({ title, sub, tone }: { title: string; sub?: string; tone?: "accent" }) {
  return (
    <div className={`jd-node${tone ? ` jd-node--${tone}` : ""}`}>
      <p className="jd-node__title">{title}</p>
      {sub ? <p className="jd-node__sub">{sub}</p> : null}
    </div>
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
      <div className="jd-channels" style={{ "--jd-cols": p.items.length } as CSSProperties}>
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
