"use client";

/* The one paged quote tray (accordion C). Every data type draws its open row's quotes with it: #depth-entry and the walkthroughs, and every #ask answer.
   Quotes show two at a time. The footer reads "1–2 of 225", then "3–4 of 225"; when the study holds more people than we do (total larger than the
   quotes held) one last page says so, labelled "4 of 225 in sample". Arrows appear only when there is more than one page. A tray with no quotes opens
   to one quiet note. Only the active page is rendered, so the tray hugs its content. Playing is owned by the caller (one clip at a time). */

import { useState, type KeyboardEvent, type ReactNode } from "react";
import { DialogueInterviewPlayer } from "@/components/dialogue/DialogueInterviewPlayer";
import { ChevronDownIcon, ChevronUpIcon, WaveformIcon } from "@/components/dialogue/product/icons";

export type TrayQuote = { participant: string; time: string; quote: string };

export const EMPTY_NOTE = "No quotes are loaded for this row in the sample study.";
export const END_NOTE = "That is every quote in this sample study.";

/** One quote row with its clip player: tap to open, tap again to close. Selection only; playing is the caller's state. */
export function LiveQuote({ q, playing, onPlay, focusable = true }: { q: TrayQuote; playing: string | null; onPlay: (p: string | null) => void; focusable?: boolean }) {
  const on = playing === q.participant;
  const [start, end] = q.time.split(/[–-]/);
  return (
    <div
      className={["dp-clip-quote", on ? "dp-clip-quote--selected" : ""].filter(Boolean).join(" ")}
      data-target={`quote-${q.participant.toLowerCase()}`}
      data-playing={on ? "" : undefined}
      onClick={() => onPlay(on ? null : q.participant)}
      {...(focusable
        ? {
            tabIndex: 0,
            onKeyDown: (e: KeyboardEvent) => {
              if (e.target !== e.currentTarget) return;
              if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPlay(on ? null : q.participant); }
            },
          }
        : {})}
    >
      <p className="dp-clip-quote__who">
        <WaveformIcon className="dp-clip-quote__icon" />
        <span className="dp-clip-quote__name">{q.participant}</span>
        <span className="dp-clip-quote__time">{q.time}</span>
      </p>
      <p className="dp-clip-quote__text">{q.quote}</p>
      {on ? (
        <div className="dlg-live__clip" data-who={q.participant.toLowerCase()}>
          <DialogueInterviewPlayer start={start} current={start} total={end} playing={on} participant={q.participant} />
        </div>
      ) : null}
    </div>
  );
}

export default function ShortQuoteTray({
  quotes,
  total,
  emptyNote = EMPTY_NOTE,
  playing,
  onPlay,
  renderQuote,
  pageSize = 2,
}: {
  quotes: readonly TrayQuote[];
  /** How many people this row counts. Larger than the quotes held: the pages end with the sample note. */
  total: number;
  emptyNote?: string;
  playing: string | null;
  onPlay: (p: string | null) => void;
  /** The walkthroughs draw their own quote row (play pill, transcript). Default: LiveQuote. */
  renderQuote?: (q: TrayQuote) => ReactNode;
  pageSize?: number;
}) {
  const [page, setPage] = useState(0);
  const held = quotes.length;
  const quotePages = Math.ceil(held / pageSize);
  const hasEnd = held > 0 && total > held;
  const pageCount = quotePages + (hasEnd ? 1 : 0);
  const onEnd = hasEnd && page === quotePages;
  const draw = renderQuote ?? ((q: TrayQuote) => <LiveQuote key={q.participant} q={q} playing={playing} onPlay={onPlay} />);

  let label: string;
  let body: ReactNode;
  if (held === 0) {
    label = `0 of ${total} in sample`;
    body = <p className="dlg-depth-entry__end" data-copy-status="proposal">{emptyNote}</p>;
  } else if (onEnd) {
    label = `${held} of ${total} in sample`;
    body = <p className="dlg-depth-entry__end" data-copy-status="proposal">{END_NOTE}</p>;
  } else {
    const from = page * pageSize + 1;
    const to = Math.min(held, (page + 1) * pageSize);
    label = `${to > from ? `${from}–${to}` : from} of ${total}`;
    body = <div className="dp-clip-quotes">{quotes.slice(from - 1, to).map(draw)}</div>;
  }
  const go = (n: number) => { onPlay(null); setPage(n); };

  return (
    <div className="dlg-depth-entry__qt" data-annotate-part="side-sample">
      {body}
      <div className="dlg-depth-entry__pager">
        <span className="dlg-depth-entry__pager-label" data-copy-status="proposal" aria-live="polite">{label}</span>
        {pageCount > 1 ? (
          <>
            <button type="button" className="dlg-depth-entry__pager-btn" data-acc-prev data-copy-status="proposal" aria-label="Previous quotes" disabled={page === 0} onClick={() => go(page - 1)}><ChevronUpIcon /></button>
            <button type="button" className="dlg-depth-entry__pager-btn" data-acc-next data-copy-status="proposal" aria-label="Next quotes" disabled={page === pageCount - 1} onClick={() => go(page + 1)}><ChevronDownIcon /></button>
          </>
        ) : null}
      </div>
    </div>
  );
}

/** The thin answer's two people: plain rows (waveform, name, time), not clickable, no play pill, no topic; then one note. */
export function PlainPeople({ people, note }: { people: readonly { participant: string; time: string }[]; note: string }) {
  return (
    <div className="dlg-depth-entry__qt dlg-depth-entry__qt--plain">
      <div className="dp-clip-quotes">
        {people.map((p) => (
          <div key={p.participant} className="dlg-depth-entry__person">
            <p className="dp-clip-quote__who">
              <WaveformIcon className="dp-clip-quote__icon" />
              <span className="dp-clip-quote__name">{p.participant}</span>
              <span className="dp-clip-quote__time">{p.time}</span>
            </p>
          </div>
        ))}
      </div>
      <p className="dlg-depth-entry__end" data-copy-status="proposal">{note}</p>
    </div>
  );
}
