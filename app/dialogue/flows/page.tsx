import type { Metadata } from "next";
import DialogueFlowsWorkbench from "@/components/dialogue/flows/DialogueFlowsWorkbench";
import { isFlowId, type FlowId } from "@/components/dialogue/flows/flowScripts";
import "@/components/dialogue/product/dialogue-product.css";
import "@/styles/dialogue-chart-palettes.css";
import "@/components/dialogue/flows/flows.css";

export const metadata: Metadata = {
  title: "Dialogue interaction flows",
  robots: { index: false, follow: false },
};

export default async function DialogueFlowsPage({
  searchParams,
}: {
  searchParams: Promise<{ flow?: string; ul?: string }>;
}) {
  const { flow, ul } = await searchParams;
  const initialFlow: FlowId = isFlowId(flow) ? flow : "hero";
  return <DialogueFlowsWorkbench initialFlow={initialFlow} ul={ul === "b" ? "b" : "a"} />;
}
