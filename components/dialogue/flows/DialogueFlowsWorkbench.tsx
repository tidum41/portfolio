"use client";

import { useState } from "react";
import DialogueFlow from "./DialogueFlow";
import { FLOW_LIST, type FlowId } from "./flowScripts";

type CountHighlightOption = "plain" | "chip";
type PillSurfaceOption = "always" | "hover";

export default function DialogueFlowsWorkbench({ initialFlow }: { initialFlow: FlowId }) {
  const [activeId, setActiveId] = useState<FlowId>(initialFlow);
  const [countHighlight, setCountHighlight] = useState<CountHighlightOption>("plain");
  const [pillSurface, setPillSurface] = useState<PillSurfaceOption>("always");

  const optionBar = (
    <div className="dlg-flows-ab" role="region" aria-label="Proposal options">
      <div className="dlg-flows-ab__group" role="group" aria-label="Count phrase treatment">
        <span className="dlg-flows-ab__label" data-copy-status="proposal">
          Count phrase
        </span>
        <div className="dlg-flows-ab__seg">
          <button
            type="button"
            className="dlg-flows-ab__opt"
            aria-pressed={countHighlight === "plain"}
            data-ab-toggle="count-plain"
            data-copy-status="proposal"
            onClick={() => setCountHighlight("plain")}
          >
            Plain text (A)
          </button>
          <button
            type="button"
            className="dlg-flows-ab__opt"
            aria-pressed={countHighlight === "chip"}
            data-ab-toggle="count-chip"
            data-copy-status="proposal"
            onClick={() => setCountHighlight("chip")}
          >
            Tinted highlight (B)
          </button>
        </div>
      </div>

      <div className="dlg-flows-ab__group" role="group" aria-label="Play pill surface">
        <span className="dlg-flows-ab__label" data-copy-status="proposal">
          Play pill surface
        </span>
        <div className="dlg-flows-ab__seg">
          <button
            type="button"
            className="dlg-flows-ab__opt"
            aria-pressed={pillSurface === "always"}
            data-ab-toggle="pill-always"
            data-copy-status="proposal"
            onClick={() => setPillSurface("always")}
          >
            Always (A)
          </button>
          <button
            type="button"
            className="dlg-flows-ab__opt"
            aria-pressed={pillSurface === "hover"}
            data-ab-toggle="pill-hover"
            data-copy-status="proposal"
            onClick={() => setPillSurface("hover")}
          >
            On hover (B)
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <main className="dialogue-case-study dlg-flows-page">
      <div className="dlg-flows-shell">
        <header className="dlg-flows-head">
          <h1 className="dlg-flows-head__title" data-copy-status="proposal">
            Dialogue interaction flows
          </h1>
          <p className="dlg-flows-head__sub" data-copy-status="proposal">
            Every study chat interaction played live in real code.
          </p>
        </header>

        <div className="dlg-flows-grid">
          <nav className="dlg-flows-nav" aria-label="Interaction flows">
            <ul className="dlg-flows-nav__list">
              {FLOW_LIST.map((flow) => {
                const active = flow.id === activeId;
                return (
                  <li key={flow.id} className="dlg-flows-nav__item">
                    <button
                      type="button"
                      className="dlg-flows-nav__btn"
                      aria-current={active ? "true" : undefined}
                      data-flow-tab={flow.id}
                      data-copy-status="proposal"
                      onClick={() => setActiveId(flow.id)}
                    >
                      {flow.title}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="dlg-flows-stage-col">
            <DialogueFlow
              key={activeId}
              id={activeId}
              countHighlight={countHighlight}
              pillSurface={pillSurface}
              optionBar={optionBar}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
