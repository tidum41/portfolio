import "@/components/joola/v81/glyph-flow.css";
import "@/components/joola/v69/research.css";
import "@/components/joola/v57/flow-phone.css";
import { DiagramPanel } from "@/components/joola/v32/Diagrams";
import { FlowArrow, FlowWire } from "@/components/joola/v65/FlowArrow";
import { FlowGlyph, type FlowGlyphName } from "@/components/joola/v81/FlowGlyph";

/* The diagrams' width inside the 910px desktop column (910 minus the 32px frame pads). */
const FLOW_W = 846;

/* Problem flow column centres in canvas px, measured from the A2 mock (t536 a2/s7) with the site fonts: the widest line of each
   outer column sits flush with the canvas edge ("Fills the order form" 125.86, "Order entered" 93.1), and the centres are evenly spaced. */
const CX = [62.93, 308.44, 553.95, 799.45];

/*
 * v57 (Mudit t379u, t380u): the old order flow. t536 A2: one glyph per step standing on the ground, the one manual step's glyph in
 * the accent, and a return wire back to the buyer for stock and card questions. No time span bar (t331u). Copy comes in as props
 * from JoolaPartialBody; colours live in globals.css tokens.
 */
export function ProblemFlow(p: { label: string; loop: string; steps: readonly { title: string; sub: string; glyph: FlowGlyphName; accent?: boolean }[] }) {
  /* The return loop runs from the accent step (Rep) back to the first step (Buyer). */
  const back = p.steps.findIndex((s) => s.accent);
  const last = p.steps.length - 1;
  /* t535u/t536: phone stack. The loop is one wire piece per row; its label sits on the loop's middle row (Email). */
  const phone = (
    <div className="jg-pp" data-align-card="">
      {p.steps.map((s, i) => (
        <div key={s.title} className="jg-pp__row">
          <FlowGlyph name={s.glyph} accent={s.accent} />
          <div className="jg-pp__text">
            <p className="jg-title">{s.title}</p>
            <p className={`jg-sub${s.accent ? " jg-strong" : ""}`}>{s.sub}</p>
          </div>
          {back > 0 && i === Math.floor(back / 2) ? <p className="jg-pp__loop">{p.loop}</p> : null}
          {i < last ? <span className="jg-pp__next"><FlowArrow dir="y" /></span> : null}
          {back > 0 && i === 0 ? (
            <span className="jg-pp__lp">
              <svg className="fa-s jg-pp__chev" width={1} height={1}><path d="M4.5 -4.5 L0 0 L4.5 4.5" /></svg>
              <span className="jg-pp__stub jg-pp__stub--in"><FlowWire dir="x" /></span>
              <svg className="fa-s jg-pp__turn-in" width={8} height={8}><path d="M0 0 A8 8 0 0 1 8 8" /></svg>
              <span className="jg-pp__rise jg-pp__rise--in"><FlowWire dir="y" /></span>
            </span>
          ) : null}
          {back > 0 && i > 0 && i < back ? (
            <span className="jg-pp__lp"><span className="jg-pp__rise jg-pp__rise--through"><FlowWire dir="y" /></span></span>
          ) : null}
          {back > 0 && i === back ? (
            <span className="jg-pp__lp">
              <span className="jg-pp__stub jg-pp__stub--out"><FlowWire dir="x" /></span>
              <svg className="fa-s jg-pp__turn-out" width={8} height={10}><path d="M8 0 V2 A8 8 0 0 1 0 10" /></svg>
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
  return (
    <DiagramPanel label={p.label} zoom={FLOW_W} phone={phone}>
      <div className="jg-canvas jg-pd">
        {p.steps.map((s, i) => (
          <div key={s.title} className="jg-pd__step" style={{ left: CX[i] }}>
            <FlowGlyph name={s.glyph} accent={s.accent} />
            <p className="jg-title">{s.title}</p>
            <p className={`jg-sub${s.accent ? " jg-strong" : ""}`}>{s.sub}</p>
          </div>
        ))}
        {p.steps.slice(0, last).map((s, i) => (
          <span key={s.title} className="jg-pd__link" style={{ left: (CX[i] + CX[i + 1]) / 2 - 32 }}><FlowArrow dir="x" /></span>
        ))}
        {back > 0 ? (
          <>
            <svg className="fa-s jg-pd__up" style={{ left: CX[0] }} width={12} height={24}>
              <path d="M12 24 A12 12 0 0 1 0 12 V0" />
              <path d="M-4.5 4.5 L0 0 L4.5 4.5" />
            </svg>
            <div className="jg-pd__run" style={{ left: CX[0] + 12, width: CX[back] - CX[0] - 24 }}>
              <span className="jg-pd__wire"><FlowWire dir="x" /></span>
              <p className="jg-sub">{p.loop}</p>
              <span className="jg-pd__wire"><FlowWire dir="x" /></span>
            </div>
            <svg className="fa-s jg-pd__down" style={{ left: CX[back] - 12 }} width={12} height={24}>
              <path d="M12 0 V12 A12 12 0 0 1 0 24" />
            </svg>
          </>
        ) : null}
      </div>
    </DiagramPanel>
  );
}

/** t505 (note 1): his three issues wired into the one place they all ended up, the email back-and-forth. t536 A2: a glyph per issue. */
export function StallPoints(p: { label: string; channel: string; items: readonly { title: string; glyph: FlowGlyphName }[] }) {
  const phone = (
    <div className="jg-rp" data-align-card="">
      {p.items.map((it) => (
        <div key={it.title} className="jg-rp__row">
          <FlowGlyph name={it.glyph} />
          <p className="jg-issue">{it.title}</p>
        </div>
      ))}
      <div className="jg-rp__row jg-rp__row--sink">
        <FlowGlyph name="mails" accent />
        <p className="jg-title">{p.channel}</p>
      </div>
      <span className="jg-rp__trunk">
        <svg className="fa-s" width={16} height={8}><path d="M16 0 H8 A8 8 0 0 0 0 8" /></svg>
        <span><FlowWire dir="y" /></span>
      </span>
      <span className="jg-rp__foot">
        <span><FlowWire dir="y" /></span>
        <svg className="fa-s" width={16} height={8}>
          <path d="M0 0 A8 8 0 0 0 8 8 H16" />
          <path d="M11.5 3.5 L16 8 L11.5 12.5" />
        </svg>
      </span>
    </div>
  );
  return (
    <DiagramPanel label={p.label} zoom={FLOW_W} phone={phone}>
      <div className="jg-canvas jg-rd">
        <div className="jg-rd__rows">
          {p.items.map((it) => (
            <div key={it.title} className="jg-rd__row">
              <FlowGlyph name={it.glyph} />
              <p className="jg-issue">{it.title}</p>
            </div>
          ))}
        </div>
        <span className="jg-rd__bracket">
          {/* Rows 1 and 3 turn (r12) into one vertical and join row 2's line; y 16 / 68 / 120 are the three first-line centres. */}
          <svg className="fa-s" width={56} height={136}>
            <path d="M20 16 H32 A12 12 0 0 1 44 28 V56 A12 12 0 0 0 56 68" />
            <path d="M20 68 H56" />
            <path d="M20 120 H32 A12 12 0 0 0 44 108 V80 A12 12 0 0 1 56 68" />
          </svg>
        </span>
        <span className="jg-rd__feed"><FlowArrow dir="x" /></span>
        <FlowGlyph name="mails" accent />
        <p className="jg-title jg-rd__label">{p.channel}</p>
      </div>
    </DiagramPanel>
  );
}
