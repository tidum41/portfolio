import type { Metadata } from "next";
import DialogueShortContent from "@/components/dialogue/short/DialogueShortContent";
import "@/components/dialogue/product/dialogue-product.css";
import "@/styles/dialogue-chart-palettes.css";
import "@/components/dialogue/flows/flows.css";
import "@/components/dialogue/short/short.css";

export const metadata: Metadata = {
  title: { absolute: "Dialogue, Mudit Mahajan" },
  robots: { index: false, follow: false },
};

export default function DialogueShortPage() {
  return <DialogueShortContent />;
}
