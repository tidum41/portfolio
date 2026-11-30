import Link from "next/link";
import { CASE_STUDY_PAGES } from "@/lib/caseStudyRegistry";
import Icon from "./Icon";

/**
 * End of a case study: one quiet "Next: <project>" link to the next case
 * study in home-grid order, wrapping from the last back to the first.
 */
export default function CaseStudyPager({ href }: { href: string }) {
  const i = CASE_STUDY_PAGES.findIndex((p) => p.href === href);
  if (i < 0 || CASE_STUDY_PAGES.length < 2) return null;
  const next = CASE_STUDY_PAGES[(i + 1) % CASE_STUDY_PAGES.length];
  return (
    <nav className="cs-pager" aria-label="Next case study">
      <Link href={next.href} className="cs-next">
        <span className="cs-next-label">Next:</span>
        <span>{next.crumb}</span>
        <Icon name="arrow-right" className="cs-next-arrow" />
      </Link>
    </nav>
  );
}
