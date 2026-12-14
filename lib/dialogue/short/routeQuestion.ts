import { validatePick, type DatasetId, type TemplateId } from "@/lib/dialogue/genui/catalog";

/** Round 1211 E: keyword routing for /dialogue/short. Same pick shape and checks as the dev model route (catalog.ts), so a model can replace this function later without touching the UI. */
export type Routed = { dataset: DatasetId; template: TemplateId; matchedBy: "chip" | "keyword"; sample: string } | { none: true };

/* Order is the check order: thin before groups, groups before the Friday catch-all. */
const RULES: { re: RegExp; dataset: DatasetId; template: TemplateId; sample: string }[] = [
  { re: /\b(miss(ed)?|late|lost|never (came|arrived))\b/i, dataset: "missed_delivery", template: "flag", sample: "Did anyone miss a delivery?" },
  { re: /\b(new|repeat|first[- ]time|returning|group|segment)\b/i, dataset: "by_group", template: "compare", sample: "Do new and repeat shoppers read it the same way?" },
  { re: /\b(ask(ed)? for|want(ed)?|wish|request|improve|change)\b/i, dataset: "asks_top5", template: "ranked", sample: "What did shoppers ask for after checkout?" },
  { re: /\b(say|said|quote|words|hear|voice)\b/i, dataset: "friday_read", template: "quotes", sample: "What did shoppers actually say about ‘Arrives by Friday’?" },
  { re: /\b(friday|read|mean|understand|date|arriv|badge)\w*/i, dataset: "friday_read", template: "split", sample: "How do shoppers read ‘Arrives by Friday’?" },
];

/** Chart 4 (?charts=4 only): the badge-preference question. Checked first so "which badge ... confidence" never falls to the Friday catch-all; "badge" alone still does. */
export const PREF_QUESTION = "Which delivery badge most changed confidence to add to cart?";
const PREF_RULE: (typeof RULES)[number] = { re: /\b(prefer\w*|which (delivery )?badge|confidence|pick(ed)?)\b/i, dataset: "badge_pref", template: "ranked", sample: PREF_QUESTION };

/** First matching rule wins; the pick must then pass validatePick, or there is no answer. */
export function routeQuestion(q: string, matchedBy: "chip" | "keyword" = "keyword", charts4 = false): Routed {
  const rule = (charts4 ? [PREF_RULE, ...RULES] : RULES).find((r) => r.re.test(q));
  if (!rule) return { none: true };
  const verdict = validatePick({ template: rule.template, dataset: rule.dataset, focal: null, ruleFired: "keyword", reason: "keyword", text: null }, "");
  if (!verdict.ok) return { none: true };
  return { dataset: rule.dataset, template: rule.template, matchedBy, sample: rule.sample };
}
