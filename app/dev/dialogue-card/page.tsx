import type { Metadata } from "next";
import { redirect } from "next/navigation";
import DialogueCardLab from "./DialogueCardLab";

export const metadata: Metadata = {
  title: "Dialogue card",
};

/** Dev only: compare hero and hero plus dot plot, or scrub with ?t=<ms>&scenes=a|ab. */
export default async function DialogueCardPage({
  searchParams,
}: {
  searchParams: Promise<{ t?: string; scenes?: string; w?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") redirect("/");
  const { t, scenes, w } = await searchParams;
  return (
    <DialogueCardLab
      initialTime={t != null && Number.isFinite(Number(t)) ? Number(t) : null}
      scenes={scenes === "ab" ? "ab" : "a"}
      width={Number(w) > 0 ? Number(w) : 600}
    />
  );
}
