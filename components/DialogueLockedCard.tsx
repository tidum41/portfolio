"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import CopyEmail from "@/components/CopyEmail";
import { LockIcon } from "@/components/CaseStudyRequest";

/** Grid hover pill copy: states what a click does. */
export const DIALOGUE_HOVER_LABEL = "Locked";
export const DIALOGUE_LOCK_DESC = "Case study locked. Reach out for more.";

/** Matches the close fade in globals.css. */
const CLOSE_MS = 120;

type Phase = "closed" | "mounting" | "open" | "closing";

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * A card with no case study to open yet. Click, tap, Enter or Space covers the
 * media with a non-modal note that offers the email address. The panel is a
 * sibling of the trigger, so no control is nested inside a button.
 */
export default function DialogueLockedCard({
  media,
  label,
  ariaLabel,
  onOpenChange,
}: {
  media: ReactNode;
  label: ReactNode;
  ariaLabel: string;
  onOpenChange?: (open: boolean) => void;
}) {
  const [phase, setPhase] = useState<Phase>("closed");
  const open = phase === "mounting" || phase === "open";
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const show = () => {
    setPhase("mounting");
    onOpenChange?.(true);
  };

  const close = useCallback(
    (returnFocus: boolean) => {
      setPhase((p) => (p === "closed" ? p : "closing"));
      onOpenChange?.(false);
      if (returnFocus) triggerRef.current?.focus({ preventScroll: true });
    },
    [onOpenChange],
  );

  useIsoLayoutEffect(() => {
    if (phase === "mounting") {
      /* Commit the closed styles so the fade in has somewhere to start. */
      void panelRef.current?.offsetWidth;
      setPhase("open");
    } else if (phase === "open") {
      panelRef.current?.querySelector<HTMLButtonElement>(".cs-request-action")?.focus({ preventScroll: true });
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== "closing") return;
    const id = window.setTimeout(() => setPhase("closed"), CLOSE_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  /* A press outside closes without moving focus. */
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [open, close]);

  return (
    <div
      ref={rootRef}
      className="dlg-lock"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.preventDefault();
          close(true);
        }
      }}
      onBlur={(e) => {
        const next = e.relatedTarget;
        if (!open || !next || e.currentTarget.contains(next)) return;
        /* CopyEmail's clipboard fallback focuses a throwaway textarea. */
        if (next instanceof HTMLTextAreaElement && next.readOnly) return;
        close(false);
      }}
    >
      <div
        ref={triggerRef}
        className="dlg-lock__trigger"
        role="button"
        tabIndex={0}
        aria-expanded={open}
        aria-controls="dlg-lock-panel"
        aria-label={ariaLabel}
        onClick={(e) => {
          e.preventDefault();
          if (open) close(false);
          else show();
        }}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          if (e.repeat) return;
          if (open) close(false);
          else show();
        }}
      >
        {media}
        {label}
      </div>
      <div
        ref={panelRef}
        id="dlg-lock-panel"
        className="dlg-lock__panel"
        role="dialog"
        aria-modal="false"
        aria-labelledby="dlg-lock-title"
        aria-describedby="dlg-lock-msg"
        data-hover-pill=""
        data-open={phase === "open" ? "" : undefined}
        hidden={phase === "closed"}
      >
        <div className="dlg-lock__body">
          <p id="dlg-lock-title" className="cs-request-label" data-copy-status="proposal">
            <LockIcon />
            Case study locked
          </p>
          <p id="dlg-lock-msg" className="cs-request-message" data-copy-status="proposal">
            Reach out for more.
          </p>
          <CopyEmail className="cs-request-action cs-pill-btn" ariaLabel="Copy email address">
            <span data-copy-status="proposal">Copy email</span>
          </CopyEmail>
        </div>
        {/* After the body in the DOM, so Tab goes Copy email, then Close. */}
        <button type="button" className="dlg-lock__close" aria-label="Close" onClick={() => close(true)}>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path d="M1.5 1.5l9 9M10.5 1.5l-9 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}
