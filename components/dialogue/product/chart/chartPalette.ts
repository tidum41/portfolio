/** The equal-weight chart palette trial (?pal=1|2|3). Values live in styles/dialogue-chart-palettes.css. */
export const CHART_PALETTES = ["1", "2", "3"] as const;
export type ChartPalette = (typeof CHART_PALETTES)[number];

export function parseChartPalette(value: string | null | undefined): ChartPalette | undefined {
  return CHART_PALETTES.find((p) => p === value);
}
