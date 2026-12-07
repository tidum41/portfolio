/** Pure client-safe project constants — kept separate from lib/sanity/queries.ts
 *  so client components don't pull @sanity/client + rxjs into browser bundles. */

/** Same-origin Allinone demo embed (seed trimmed; see public/allinone-demo). */
export const ALLINONE_APP_URL = "/allinone-demo/index.html";

export const DIALOGUE_PROJECT_ID = "project-dialogue";
