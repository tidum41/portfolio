import CaseStudyLoadingSilhouette from "@/components/CaseStudyLoadingSilhouette";
import { JOOLA_TITLE } from "@/lib/caseStudies/joola";

export default function Loading() {
  return (
    <CaseStudyLoadingSilhouette
      title={JOOLA_TITLE}
      heroAspectRatio={16 / 10}
      heroFluid
    />
  );
}
