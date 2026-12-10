"use client";

import { useState } from "react";
import DialogueFlow from "./DialogueFlow";
import { FLOW_LIST, type FlowId } from "./flowScripts";

export default function DialogueFlowsWorkbench({ initialFlow, ul }: { initialFlow: FlowId; ul: "a" | "b" }) {
  const [activeId, setActiveId] = useState<FlowId>(initialFlow);

  return (
    <main className="dialogue-case-study dlg-flows-page" data-pal="1" data-ul={ul}>
      <div className="dlg-flows-shell">
        <header className="dlg-flows-head">
          <h1 className="dlg-flows-head__title" data-copy-status="proposal">
            Dialogue interaction flows
          </h1>
          <div className="dlg-flows-head__meta">
            <p className="dlg-flows-head__sub" data-copy-status="proposal">Every study chat interaction played live in real code.</p>
            <p className="dlg-flows-head__note" data-copy-status="proposal">Loading and thinking states are out of scope, so answers land without them.</p>
          </div>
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
            <DialogueFlow key={activeId} id={activeId} />
          </div>
        </div>
      </div>
    </main>
  );
}
