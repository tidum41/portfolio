import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChartTemplateSheet } from "@/components/dialogue/DialogueChartLibrary";
import { parseChartPalette } from "@/components/dialogue/product/chart/chartPalette";
import "@/components/dialogue/product/dialogue-product.css";
import "./charts.css";

export const metadata: Metadata = { title: "Dialogue chart templates", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Every template in ChartTemplates on one page. ?pal=1|2|3 picks the equal-weight palette (1 by default). */
export default async function DialogueChartsPage({ searchParams }: { searchParams: Promise<{ pal?: string }> }) {
  if (process.env.NEXT_PUBLIC_VERCEL_ENV === "production" || process.env.VERCEL_ENV === "production") notFound();
  const pal = parseChartPalette((await searchParams).pal) ?? "1";
  return (
    <main className="dialogue-case-study-root dialogue-case-study dlg-chart-page">
      <h1 className="dlg-chart-page__title">Chart templates, palette {pal}</h1>
      <p className="dlg-chart-page__sub">Illustrative data. The 1 to 5 scale was cut on Nov 9 and is shown because it is still in ChartTemplates.</p>
      <ChartTemplateSheet pal={pal} />
    </main>
  );
}
