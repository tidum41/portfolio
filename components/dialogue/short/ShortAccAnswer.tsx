"use client";

/* Accordion C for every #ask answer that is not the 225 and 75 split (that one is FridayDepth, which #depth-entry shares): by group, ranked asks,
   badge preference, the repeat-shopper follow-up, the quotes answer and the thin answer. One card, the finding sentence pinned with its rows (ShortDepthEntry),
   one tray component for every quote list (ShortQuoteTray). State is local: one row open, one clip playing. */

import { useRef, useState, type ReactNode } from "react";
import ChartVizCard from "@/components/dialogue/product/chart/ChartVizCard";
import ShortDepthEntry, { type DepthRow, type DepthSegment } from "@/components/dialogue/short/ShortDepthEntry";
import ShortQuoteTray, { PlainPeople, type TrayQuote } from "@/components/dialogue/short/ShortQuoteTray";
import { useScrollCap } from "@/components/dialogue/short/useScrollCap";

export type RowQuotes = { quotes: readonly TrayQuote[]; total: number };

type Props = {
  /** The finding sentence. Streams in before the rows do (the card is mounted when the text is whole). */
  title: ReactNode;
  /** The tray for a row. Default: the paged quote tray over quotesFor(id). */
  quotesFor?: (id: string) => RowQuotes;
  renderOpen?: (id: string) => ReactNode;
  lead?: ReactNode;
  /** Under the rows (the preference answer's one line). */
  note?: ReactNode;
} & ({ form: "split"; segments: DepthSegment[]; total: number } | { form: "rows"; rows: DepthRow[] } | { form: "flat"; flat: RowQuotes });

export default function ShortAccAnswer(props: Props) {
  const [open, setOpen] = useState<string | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  useScrollCap(wrap, open);
  const tray = (id: string) => {
    if (props.renderOpen) return props.renderOpen(id);
    const q = props.form === "flat" ? props.flat : props.quotesFor?.(id) ?? { quotes: [], total: 0 };
    return <ShortQuoteTray quotes={q.quotes} total={q.total} playing={playing} onPlay={setPlaying} />;
  };
  return (
    <ChartVizCard>
      <div ref={wrap} style={{ display: "contents" }}>
        <ShortDepthEntry
          form={props.form}
          segments={props.form === "split" ? props.segments : undefined}
          total={props.form === "split" ? props.total : undefined}
          rows={props.form === "rows" ? props.rows : undefined}
          pinTitle={props.title}
          lead={props.lead}
          openId={open}
          onOpenChange={(id) => { setOpen(id); setPlaying(null); }}
          renderSample={tray}
        />
      </div>
      {props.note ? <p className="dp-chart-bars__note">{props.note}</p> : null}
    </ChartVizCard>
  );
}

export { PlainPeople };
