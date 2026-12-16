"use client";

/* r1214 part 2: the small pieces every /dialogue section is built from. One gap rule lives in short.css (head to body 16, body to figure 24,
   figure to caption 16, sub-decision 48), so no section sets its own spacing. Every string passed to these parts that is not already on
   the site is a proposal (r1214/claude/COPY.md), so each part marks its own text data-copy-status="proposal" unless `keep` is set. */

import type { ReactNode } from "react";
import CaseStudyBody from "@/components/CaseStudyBody";
import { ScrollReveal } from "@/components/ScrollReveal";

const status = (keep?: boolean) => (keep ? undefined : "proposal");

export function Section({ id, decision, children }: { id: string; /** A design decision: set apart from the one before it by a hairline and extra space. */ decision?: boolean; children: ReactNode }) {
  return (
    <section
      id={id}
      className={decision ? "dialogue-cs-section dlg-short-decision" : "dialogue-cs-section"}
    >
      <ScrollReveal>{children}</ScrollReveal>
    </section>
  );
}

/** Before, Design decisions, Interactive demo. */
export function PartHeading({ children }: { children: ReactNode }) {
  return (
    <div className="dlg-short-part">
      <p className="dlg-short-part__label" data-copy-status="proposal">{children}</p>
    </div>
  );
}

/** The section's TOC label over its h2 (the existing .cs-kicker). */
export function Kicker({ children }: { children: ReactNode }) {
  return <p className="cs-kicker dialogue-caption__label" data-copy-status="proposal">{children}</p>;
}

export function ClaimH2({ children, keep }: { children: ReactNode; keep?: boolean }) {
  return <h2 className="cs-claim-h2" data-copy-status={status(keep)}>{children}</h2>;
}

export function StatusLine({ children, keep }: { children: ReactNode; keep?: boolean }) {
  return <p className="cs-status-line" data-copy-status={status(keep)}>{children}</p>;
}

/** A numbered sub-decision head: h3, the existing .cs-rule-head. */
export function RuleHead({ n, children }: { n: string; children: ReactNode }) {
  return (
    <h3 className="cs-rule-head" data-copy-status="proposal">
      <span className="cs-rule-head__num">{n}</span>
      <span>{children}</span>
    </h3>
  );
}

/** A learning's lead: h3 in the same type as a numbered head, without the number. */
export function LeadHead({ children }: { children: ReactNode }) {
  return <h3 className="cs-rule-head dlg-short-lead" data-copy-status="proposal"><span>{children}</span></h3>;
}

export function Body({ children }: { children: ReactNode }) {
  return <CaseStudyBody><span data-copy-status="proposal">{children}</span></CaseStudyBody>;
}

/** The one line under a numbered head: body type, same measure. */
export function Line({ children }: { children: ReactNode }) {
  return <p className="cs-prose dlg-short-line" data-copy-status="proposal">{children}</p>;
}

export function Caption({ children, keep }: { children: ReactNode; keep?: boolean }) {
  return (
    <p className="dialogue-caption cs-caption" data-copy-status={status(keep)}>
      <span className="dialogue-caption__sentence">{children}</span>
    </p>
  );
}

/** The small head above a figure: the step word in medium ("Dropped:", "Before"), then a short line in muted. A string with a colon splits there,
 *  so "Dropped: first try" reads as written. `line` is a second muted sentence under the head (the reason). One style everywhere. */
export function FigHead({ tag, children, line }: { tag?: string; children?: ReactNode; line?: string }) {
  let t = tag;
  let rest: ReactNode = children;
  if (!t && typeof children === "string") {
    const i = children.indexOf(": ");
    if (i > 0) { t = `${children.slice(0, i)}:`; rest = children.slice(i + 2); }
  }
  return (
    <p className="dlg-short-fighead" data-copy-status="proposal">
      {t ? <span className="dlg-short-fighead__tag">{t}</span> : null}
      {t && rest ? " " : null}
      {rest ? <span className="dlg-short-fighead__text">{rest}</span> : null}
      {line ? <> <span className="dlg-short-fighead__line">{line}</span></> : null}
    </p>
  );
}

/** Where a figure goes. It takes no space and draws nothing until its figure is placed in it, so the section's text reads without a stand-in box. */
export function FigureSlot({ name, children }: { name: string; children?: ReactNode }) {
  return <div className="dlg-short-slot" data-figure-slot={name}>{children}</div>;
}
