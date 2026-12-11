# Sanity edits to make at merge time (BruinLease, document slug `ucla-sublease`)

The preview branch `preview/bruinlease-cuts-1210` shows these cuts through a code override in
`app/ucla-sublease/page.tsx` (the block between "Preview-only text cuts" and "End preview-only text cuts",
plus two render guards). **Live Sanity has not been edited.** When this PR merges, make the edits below in
Sanity and then delete the code override block and the two guards, so Sanity is the single source again.

All "after" texts are Mudit's own words with some deleted (CUT-AUDIT-1210, main versions).

| # | Sanity field | Current (published) | After |
|---|---|---|---|
| 1 | `problemBody` | Entering my third year, I needed summer housing for my first time outside a dorm. 2 weeks of Reddit threads, Facebook groups, and texting friends-of-friends, I found something. I got lucky and I knew it. I asked friends if they found a place, and kept hearing the same story with different details. | Entering my third year, I needed summer housing for my first time outside a dorm. 2 weeks of Reddit threads, Facebook groups, and texting friends-of-friends, I found something. |
| 2 | `painPoints[0]` | No standardized apartment info. Posts are inconsistent in pricing, dates, room details, forcing constant back-and-forth just to get basics. | No standardized apartment info. |
| 3 | `painPoints[1]` | Platform switching is common. Students juggle Facebook groups, Reddit threads, Instagram stories, and word of mouth with little reliability. | Platform switching is common. |
| 4 | `painPoints[2]` | Trust is always a concern. Communicating across informal channels with no verification adds anxiety to a process of high importance. | Trust is always a concern. |
| 5 | `researchHeading` | We surveyed 60 UCLA students across all years and living situations, then conducted 12 interviews with seekers and renters. | We surveyed 60 UCLA students, then conducted 12 interviews with seekers and renters. |
| 6 | (code only) paragraph above the stats | My subleasing story turned out to be less unique than I thought, deja vu from conversations with friends scrambling to find a last-minute spot. | (removed) |
| 7 | (code only) callout under the stats | Seekers lacked confidence in listings, going through multiple points of entry. Listers had no idea why people weren't responding. | Seekers lacked confidence in listings. Listers had no idea why people weren't responding. |
| 8 | `d1Body` | Based on research insights, I explored card layouts to communicate apartment details without being overwhelming. This is the first interaction with hundreds of listings, so conveying essential info without additional fluff is important. | I explored card layouts to communicate apartment details without being overwhelming. |
| 9 | `d1Insights` (array of 3) + hardcoded label "research insights drove key changes" | 83% valued trust as their top priority → verified student badge on listings and messages, tied to edu email / price moved to top left pill, first things eyes notice when scrolling / students think in distance, not addresses → showing both together is intuitive | (removed: clear the array; the label is hardcoded in page.tsx) |
| 10 | `d3Body` | Subleasing demand follows UCLA's academic calendar, not arbitrary calendar windows. One tap eliminates an initial barrier by filtering date ranges that work for you. | Subleasing demand follows UCLA's academic calendar, not arbitrary calendar windows. |
| 11 | `d4Body` | Students were context-switching between Instagram DMs, texts, and email threads to coordinate a single sublease. Bringing messaging into the platform closes the loop and makes the lister–leaser handoff traceable. | Students were context-switching between Instagram DMs, texts, and email threads to coordinate a single sublease. |
| 12 | `reflectionItems[0].body` (Verification works if scaled) | Verified badges are meaningful callouts, filtering legitimate UCLA students. But right now, our backend only accepts ucla.edu emails. Without opening it to all, the badge adds visual and cognitive noise. | Verified badges are meaningful callouts, filtering legitimate UCLA students. But right now, our backend only accepts ucla.edu emails. |
| 13 | `reflectionItems[1].body` (Minimalist doesn't mean boring) | I prioritized information clarity. But the UI ended up flatter than I wanted, resulting in loose hierarchy. More visual texture would make the experience feel less like a prototype and more like a product, integrated seamlessly in the college student stack. | I prioritized information clarity. But the UI ended up flatter than I wanted, resulting in loose hierarchy. |
| 14 | `reflectionItems[2].body` (Prototyping real time closed the feedback loop) | Using Claude Code, I found interaction problems quickly that would have taken longer to workaround in Figma. I could refine micro-interactions and visual details through real time code manipulation, despite a smaller background in code compared to design engineers or PMs. | Using Claude Code, I found interaction problems quickly that would have taken longer to workaround in Figma. |
| 15 | `reflectionItems[3].body` (Usability tests changed the dates) | Usability tests with 40 UCLA students led me to replace raw sublet dates on listing cards with academic quarter chips, so students could see each sublet's quarters without checking the academic calendar by hand. | Usability tests with 40 UCLA students led me to replace raw sublet dates on listing cards with academic quarter chips. |

Not in this PR: Decision 2 (its last-sentence trim is done on #264 via a code override) and the Before/after table.

## Code-only items (no Sanity field)
- Rows 6 and 7 are rendered from the code constants `researchBodyPre` and `researchCallout` in `app/ucla-sublease/page.tsx`. The Sanity query does not fetch a split of them.
- Sanity does have a `researchBody` field holding both paragraphs together: "My subleasing story turned out to be less unique than I thought, deja vu from conversations with friends scrambling to find a last-minute spot. Seekers lacked confidence in listings, going through multiple points of entry. Listers had no idea why people weren't responding." The page never renders it. If it should match, set it to: "Seekers lacked confidence in listings. Listers had no idea why people weren't responding."
- Row 9's label "research insights drove key changes" is hardcoded in page.tsx. The render guard `{d1Insights.length > 0 && ...}` hides the label and the list while the override empties the array. At merge, either keep the guard, or delete the label + list markup.

## Code fallback `FB` (only used if Sanity is unreachable)
`FB` in page.tsx still holds the old text, and for some fields different text (8 interviews; Decision 4 "Guiding listing creation"; Reflection 4 "If I could do it differently"). The override runs after Sanity is merged in, so the preview renders the cut text either way. Optionally sync FB later.
