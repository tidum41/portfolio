import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChartTemplateSheet } from "@/components/dialogue/DialogueChartLibrary";
import { parseChartPalette } from "@/components/dialogue/product/chart/chartPalette";
import "@/components/dialogue/product/dialogue-product.css";
import "./charts.css";
import "./readability.css";
import "./why.css";
import { ReadabilityCompare, ReadabilityOption, type OptKey } from "./readability";
import { WhyCompare, WhyFigure, type WhyForm } from "./why";

export const metadata: Metadata = { title: "Dialogue chart templates", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/* The keys of OPTIONS in readability.tsx. Listed here because a server component cannot read a value from a client module.
   The Record type makes tsc fail if the two ever differ. */
const OPT_KEYS: Record<OptKey, true> = {
  "ranked-a": true, "ranked-b": true, "ranked-c": true,
  "split-a": true, "split-b": true, "split-c": true,
  "group-a": true, "group-b": true,
  "pref-a": true, "pref-b": true, "pref-c": true,
};
const parseOpt = (v?: string) => (v && Object.hasOwn(OPT_KEYS, v) ? (v as OptKey) : undefined);
const parseWhy = (v?: string): WhyForm | undefined => (v === "a" || v === "b" || v === "c" ? v : undefined);

/** Every template in ChartTemplates on one page. ?pal=1|2|3 picks the equal-weight palette (1 by default).
 *  ?opt= shows one readability option, ?why=a|b|c one reasoning form, ?compare=1 all of both. */
export default async function DialogueChartsPage({ searchParams }: { searchParams: Promise<{ pal?: string; opt?: string; why?: string; compare?: string }> }) {
  if (process.env.NEXT_PUBLIC_VERCEL_ENV === "production" || process.env.VERCEL_ENV === "production") notFound();
  const params = await searchParams;
  const pal = parseChartPalette(params.pal) ?? "1";
  const opt = parseOpt(params.opt);
  const why = parseWhy(params.why);
  if (params.compare === "1") {
    return (
      <main className="dialogue-case-study-root dialogue-case-study dlg-chart-page dlg-ro-page">
        <h1 className="dlg-chart-page__title">Chart templates, readability and reasoning options, palette {pal}</h1>
        <p className="dlg-chart-page__sub">Illustrative data. Part 1 shows each template{"’"}s card today, then its options, at the 390 and 1440 card widths. Part 2 shows three ways to say why these charts and what was ruled out, at the 390 and 1440 figure widths.</p>
        <h2 className="dlg-chart-sheet__set dlg-why-part">Part 1, readability</h2>
        <ReadabilityCompare pal={pal} />
        <h2 className="dlg-chart-sheet__set dlg-why-part">Part 2, reasoning forms</h2>
        <WhyCompare pal={pal} />
      </main>
    );
  }
  return (
    <main className="dialogue-case-study-root dialogue-case-study dlg-chart-page">
      <h1 className="dlg-chart-page__title">Chart templates, palette {pal}</h1>
      <p className="dlg-chart-page__sub">Illustrative data. The 1 to 5 scale was cut on Nov 9 and is shown because it is still in ChartTemplates.</p>
      {why ? <WhyFigure pal={pal} why={why} opt={opt} /> : opt ? <ReadabilityOption pal={pal} opt={opt} /> : null}
      <ChartTemplateSheet pal={pal} />
    </main>
  );
}
