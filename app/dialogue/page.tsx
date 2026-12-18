import type { Metadata } from "next";
import DialogueShortContent from "@/components/dialogue/short/DialogueShortContent";
import { DIALOGUE_DRAFT } from "@/lib/caseStudies/dialogue";
import { SITE_URL } from "@/lib/site";
import "@/components/dialogue/product/dialogue-product.css";
import "@/styles/dialogue-chart-palettes.css";
import "@/components/dialogue/flows/flows.css";
import "@/components/dialogue/short/short.css";

export const revalidate = 300;

const description =
  "Dialogue case study on visualizing qualitative interview data so UX researchers can trust study chat answers down to the second.";

// Sprint 7 (NEEDS MUDIT OK, OQ 101): the page's own share card. Setting openGraph here replaces the root layout's, so without
// images the link unfurled with no picture. The alt text is a proposal (S7-BUILD-SPEC §5). The description is unchanged (OQ 95).
const OG = {
  url: "/dialogue/og-dialogue.png",
  width: 1200,
  height: 630,
  alt: "Dialogue’s study chat answering that 225 of 300 shoppers read ‘Arrives by Friday’ as this Friday, with Ana’s quote open under the count.",
};

export const metadata: Metadata = {
  title: { absolute: "Dialogue, Mudit Mahajan" },
  description,
  alternates: { canonical: `${SITE_URL}/dialogue` },
  robots: DIALOGUE_DRAFT ? { index: false, follow: false } : undefined,
  openGraph: {
    title: "Dialogue, Mudit Mahajan",
    description,
    url: `${SITE_URL}/dialogue`,
    images: [OG],
  },
  twitter: {
    card: "summary_large_image",
    title: "Dialogue, Mudit Mahajan",
    description,
    images: [OG.url],
  },
};

export default function DialogueCaseStudyPage() {
  return <DialogueShortContent />;
}
