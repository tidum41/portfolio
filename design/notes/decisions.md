# Decisions: why I chose what I chose

Written in my own voice so I can explain each one in an interview. Each entry holds the decision, what else I tried, why this one, and what would make me revisit it. Newest first.

## Round 20

### Soft-rule change: the Data viz heading states the rule the section shows

**Decision.** The Data viz h2 is "Charts count people out of their own group". The old heading, "The AI picks a chart from templates I designed", moves to `design/OPEN-QUESTIONS.md` and comes back once it is settled whether a model or a fixed rule picks the chart. **Tried.** Keeping the P5 heading, which is an approved line in TASTE. **Why.** The heading states the rule the section shows, while how the AI picks stays an open question. **Revisit.** When the model-or-rule question is answered, restore the old heading if it is true.

### TASTE.md is split into hard and soft rules

**Decision.** `design/TASTE.md` has a HARD RULES section (never broken without Mudit's explicit OK) with a core list of twelve rules, then the existing lines that carry them, and a SOFT RULES section (defaults that can bend on judgment with the reason written down) holding everything else. No line was deleted, and the old section titles stay as sub-headings. One header line explains the difference. **Tried.** Splitting by the old section titles. **Why.** The old sections mixed laws with preferences, so an agent could not tell which lines it may bend. The reason for each bend now lives in decisions.md, which is itself a hard rule. **Revisit.** If a soft line keeps being treated as a law, it moves up.

## Round 19

### The hero ties the quote to the 225 with a header and source pills (option C)

**Decision.** After the 225 is tapped, a header with the cherry swatch names the open segment ("Read it as this Friday 225"), a row of source pills holds the timestamps (Ana 04:10 selected, Dev 11:02, +223 more), and Ana's quote sits under them at the full panel width. The selected pill and the quote card share the warm fill. The pills have rest, hover and press, and there is no coloured left bar. **Tried.** My own options A and B on `/dialogue/hero-options`, which are deleted, and Mudit's Paper variants A to C. **Why.** The chips reuse the source pill, so the segment link comes from a shared label rather than a decoration, and the quote keeps full width. **Revisit.** If the header and the legend above it read as the same line twice, I would drop the count from the header.

### The page runs Problem, Levels with Clips, Counts, Data viz with Thin data, Shipped, Takeaway

**Decision.** Six sections in that order. Clips is now the last beat of Levels, and Thin data is the closing rule of Data viz. **Tried.** The old eight sections, where Counts, Clips and Thin data each repeated an explored-then-kept beat. **Why.** Both reviews read the page as a tour of one card from top to bottom. Putting the deepest level inside Levels finishes the depth story in one place, and putting the thin-data gate inside Data viz makes it the chart section's last rule, because it decides when a chart appears. **Revisit.** If Levels gets too long to skim, Clips goes back to its own short section.

### The Problem is about speed against depth, and says the scenario is illustrative

**Decision.** The Problem's first line says Priya and Hearthside are an illustrative scenario with invented data. The body says a fast answer and a deep one pull apart. The "every claim shows how many people hold it" principle is gone, and the constraint line sits under the figure. **Tried.** Keeping the principle and adding a label. **Why.** The principle promised a count on every claim, which is a different product from the page's spine of a fast answer with depth on a tap. A named persona with a deadline reads as fieldwork unless the first line says otherwise. **Revisit.** If the label feels defensive, I would shorten it and keep the per-figure captions.

### Counts opens with the 8 versions and ends on the shipped bar

**Decision.** Counts starts with "the answer format took 8 versions to settle", then shows the early versions (two bars side by side, then stacked) in one frame and the shipped bar under it, with no A and B letters and no check or cross rows. **Tried.** Another explored and kept pair. **Why.** The pair already appears in Levels and in Thin data, and a bar shape is a smaller decision than where depth lives. A sequence reads as iteration. The single bar came from iterating, so it is an iteration choice and nothing here is called a failure. **Revisit.** If a reader wants the reason each version fell away, I would add a line per step.

### Data viz leads with the bar-or-rows rule

**Decision.** The first thing in Data viz is the rule (two short groups fit one bar; three or more groups, or a label over 26 characters, get one row each) and its figure. The template library is second and the thin-data pair closes it. The Carbon paragraph is cut to one line. **Tried.** Leading with the template library. **Why.** The rule is the most concrete decision on the page, measured in the 448px panel, and the library grid shows less judgment than one rule that switches the chart. **Revisit.** If someone asks who picks the template, I would add the override answer once I have it.

### Visible placeholders leave the page and go to OPEN-QUESTIONS

**Decision.** The Team row, the quote-picking line, the model-versus-rules line, the Carbon line, the cutoff reason and the signal line are off the page, plus two placeholders inside chart cards. They are logged in `design/OPEN-QUESTIONS.md`. The Takeaway keeps its one placeholder. **Tried.** Leaving them as markers. **Why.** A visible blank at the top of the page costs more than a missing row, and a claim with a blank under it reads as assertion without judgment. **Revisit.** Each returns when Mudit has the answer.

### Where Levels B starts is "the insight"

**Decision.** The kept option reads "Opens at the insight, with the count", matching the video label and the caption that one tap on Insight brings the count back. **Tried.** "Starts at the count". **Why.** The page used two words for one place. The count is part of the insight, so one word is enough. **Revisit.** If Counts and Levels are read separately, the count could get its own level.

### Illustrative data is back on every mock figure, and 04:10 to 04:24 appears once

**Decision.** Each figure caption ends with "Illustrative data." The clip caption no longer repeats the clip's time range. **Tried.** Only the Problem label. **Why.** The P15 removal let 225 of 300 read as a real result. Captions sit next to the figure a skimmer is looking at. The range was in the body and the caption, which gave a loading detail twice the weight of the shipped bar. **Revisit.** If the repeated caption sentence feels heavy, I would keep it on the first figure of each section only.

### The Takeaway keeps one placeholder and ends on the Levels reversal

**Decision.** The Takeaway is one spine line, "Fast and deep can share one answer when depth waits for a tap", then a placeholder for Mudit's own learning about the reversal in Levels. The old sentence repeated the hero. `DIALOGUE_SUBTITLE` no longer says "every answer shows the interviews behind it". **Why.** The learning has to be in Mudit's words, and the reversal is the page's one real turn. The old subtitle carried the retired framing. **Revisit.** When the learning is written, the spine line may go.

## Round 18

### The hero ties Ana's quote to the 225 with a head line, a selected pill and the segment's fill

**Decision.** After the shopper taps the 225, the 225 keeps its cherry, the 75 steps down to stone-300, a head line with the cherry swatch says "1 quote shown, picked from the 225 who read it as this Friday", a row of source pills (Ana selected, Dev, "+223 more") sits under it, and Ana's quote row sits under the pills. The coloured left edge on the quote is gone. **Tried.** Three builds on `/dialogue/hero-options`: A, the head line and a row for each person; B, the head line, pills and one row; C, a selected pill that names the group, one row and pills for the others. **Why.** B is the one that answers both asks with parts the product already has: the head line and swatch name the group, and the pills put other people's timestamps one tap away without adding rows. A needed a second row, which made the take taller for no new information, and C's group pill read as a button that does nothing. **Revisit.** I would revisit if the pills need to switch the quote on tap, because today they are display only, as they are in the product. The hero frame is 96px taller on desktop and 160px taller on phone so the card and the quote hold in one frame with nothing cut.

### The segment that is not open steps down to stone-300, in both directions

**Decision.** When either segment is open, the other one draws in stone-300, and its legend swatch follows. The old pale pink tint of the 225 and the 2px marker under the open segment are removed. **Tried.** Keeping the 35% cherry tint, no step down at all, and a stone-300 step down on one side only. **Why.** The audit of Every found the receded 225 drawn as a pink that is not on ramp C, and it only happened when the 75 was open, so the two segments followed different rules. Stone-300 is on the ramp, and the same rule both ways means no one has to learn which side recedes. **Revisit.** If the 225 stepping to grey reads as the answer being dismissed when the 75 is open, I would try a lighter stone-200 or no step down in that direction only.

### Every's rows carry no hue, and the open row is a warm fill

**Decision.** Quote rows have no coloured left edge and the open row has no cherry outline; it is the warm fill with the normal stone border. **Tried.** Keeping the edge in the open segment's hue, and keeping the outline only when the 225 is open. **Why.** In Every the 75 is open, so the open row was outlined in cherry from the 225 and the other rows carried a stone edge clipped by the corner radius. Both read as rendering faults. The head line and its swatch already name the group. **Revisit.** If someone loses track of which group a row belongs to once the head line scrolls away, I would put the group name on the row itself rather than bring the edge back.

### Source is not a level, and every timestamp is already a play button

**Decision.** The depth toggles are Insight, Chart and People. Every quote row shows its clip length as a play chip from the start, tapping the row plays it and tapping again pauses it. The Source toggle is gone from the toggles, the picker and the live chat. **Tried.** Keeping Source as a fourth level, and keeping it as a switch that only shows the chips. **Why.** I read the code first. `SourcePill` and `SourcesRow` are display only: a name and a time, and "selected" only tints the pill. In the toggles take the Source level did one thing, which was to set `playable` so the lane showed a play glyph, while a tap on the row already played the clip at any level. A control that adds only an icon is an extra step, so the icon is the default. **Revisit.** If a later product decision makes clips cost something to open, the chip would need a gate again, and I would bring a level back for that reason.

### Selecting a segment no longer underlines it

**Decision.** The 2px marker under the open segment is removed. The selection is shown by the segment's fill, the legend label in ink, and the head line with its swatch. **Tried.** Keeping the marker and removing only the left edge on rows. **Why.** The marker was added in Round 16 so the rows could be tied back to a segment, and the head line with the swatch now does that job in words. Four marks for one selection (underline, left edge, legend, head line) was the funkiness; one fill and one line is enough. **Revisit.** If the open segment is hard to find in a long bar with many groups, I would bring back a mark, but on the legend, not under the bar.

### Toggles and Counts reach the interaction in about a second, and Toggles shows the play chip by resting on Ana's row

**Decision.** Pre-roll is zero on Toggles, Every and Counts, the pointer starts beside its first target, and the first tap lands near 1 second (Toggles 0.8s, Every 0.5s, Counts 1.2s, from 1.3s, 1.4s and 2.0s). The Toggles take ends on the hover on Ana's row and then the Insight tap, and it does not open her clip. The pointer now starts resting on the first tab, so it never fades in on top of a label. **Tried.** Opening Ana's clip and folding it before Insight, which ran 10.1s and carried the tabs out of view. **Why.** The clip beat was already cut once because Insight folding an open player fades it as a ghost, and the Clips still shows the open player. The hover shows the chip is the tap target. **Revisit.** If someone asks where play and pause are shown in motion, I would add a short take on the Clips figure rather than lengthen Toggles.

### The data viz figure spaces itself with the page scale

**Decision.** The figure's padding is 32 and 48, rows are separated by 32 above and below, the question column and chart are 32 apart, a chart and its line are 16 apart, and the names sit 8 under their question, all from `--space-1` to `--space-5`. **Tried.** Only widening the gap between rows. **Why.** The density came from the 24px row padding and 8px chart gaps next to 12px panel gaps; those are off the page scale, so the figure used three spacings the rest of the page does not. **Revisit.** If the figure becomes too tall at a 1471 by 844 view, I would drop to 24 between rows before touching the panel gaps.

### Hovering a chart swaps counts for percents

**Decision.** Hovering the stacked bar (and its legend) swaps each legend count for its percent, and hovering a ranked row swaps its "N of 300" for its percent. Both values sit in one grid cell, so nothing moves. The hover shows in the Hero and Counts takes because the pointer crosses the bar before it taps. **Tried.** The existing row hover that added a muted percent after the label. **Why.** That version added text beside the label and moved the value column, and it only existed on rows that no page figure used. Swapping keeps the one rule the page states, counts out of the group, as the default and gives the percent on request. **Revisit.** If people read the swap as a flicker, I would hold it for 150ms before it starts.

### The thin flag's info icon says why, and the flag itself is shorter

**Decision.** Hovering or focusing the info icon shows the existing tooltip chip with "Not enough data for a chart yet." The flag reads "Early signal from 2 people.", the finding drops "after reading it as this Friday", and the follow-ups label reads "Follow-ups with more data". **Tried.** Two longer tooltip lines that gave the 3 person rule. **Why.** An icon on a flag looks like it can be hovered, so it should answer. The chip opens over the flag's own label, in the same row, so it never covers the finding above it, and the pointer rests left of the icon so it is never on a word; the 3 person rule stays in the figure's intro. **Revisit.** If someone asks what the cutoff is, I would put the rule back in the tooltip as a second sentence.

## Round 17

### The answer card picks a bar or rows for each answer

**Decision.** The answer card keeps the single bar when an answer has two groups with short labels. When it has three or more groups, or a label longer than 26 characters, the card shows one row per group instead, each scaled to the whole. **Tried.** I ran the card through six stress cases (a long question, a long answer sentence, tiny counts, huge counts, long group labels and four groups) and drew three fixes. One patched the bar, one switched by query and one used rows every time. **Why.** The bar is the fastest read for two groups in the stage panel, and the case study already says the template is picked for each answer, so this applies the same idea to the card itself. Patching the bar could not fix four groups, because every group but one is the same stone, and rows every time would have dropped the segment taps the Counts take shows. **Revisit.** I would change the 26 if the panel width changes, since I measured it at 471px, where 26 characters fit on one line and 28 wrap. I would also revisit if rows need to open their people the way the segments do, because rows have no tap yet. The evidence stays on the stress page at `/dialogue/answer-stress`.

### Clips is a still, not a take

**Decision.** The Clips figure is a still of Ana's clip open under the 225's head line, and the take is gone. **Tried.** I compared it with every other take and it repeats Every's Mei beat: tap a row, the player opens, tap again, it folds. I also weighed merging it into Every, which fails because Every needs the 75's people and the count in the same frame as Mei, and a new beat with a loading state and a highlighted transcript line, which needs a part the stage does not have. **Why.** A repeated motion costs scroll time and teaches nothing the first one has not, and the still keeps the point that a quote plays inside the answer. **Revisit.** I would bring a take back if clip loading becomes the thing I need to show, or if a reader cannot tell from the still that the clip plays. The Clips storyboard is still in the recorder, so a new take is a re-record.

### Match the chart is three rows

**Decision.** The Match the chart figure is three rows. Each row pairs a question with the chart it gets and puts one line under it; the first row is a split bar, the second is ranked bars and the third is a flag for fewer than 3 people. **Tried.** Option 2 was one worked example and a text index that names the other charts, and before that the figure carried a By group pair and four awkward-shape frames. **Why.** A skimmer reads the question to chart mapping in one pass when every chart is drawn next to its question, and option 2 hides that mapping in text. The cost is that By group's percent against count comparison and the tie, too many themes, nothing matches and two shapes frames are off the page. **Revisit.** If someone asks how the template handles a tie or too many themes, I would add that one row back instead of restoring the whole set. I would also revisit it if the three rows feel too thin next to the thin data section below.

## Consult r1

### The Problem figure is a frozen frame of the live "before" stage

**Decision.** The Problem figure renders the live `before` stage in a frozen final state, with an emoji heading, the existing Hearthside paragraphs, "Many found" as the one cherry mark, the ranked themes as raw pipe text and three barred quotes from Ana, Dev and Mei. **Tried.** Another recorded JPG. **Why.** The JPG showed a short tidy paragraph, which is not what the shipped chat answers with, and takes are real live UI. The black quote bar is the shipped style we depict, scoped to `.dlg-before`, so it cannot reach our own quotes (no coloured bar on quotes). **Revert.** Remove the `live` prop on the Problem figure; the old JPG path is still on the call.

### Ana's clip carries her transcript line, and nothing is invented around it

**Decision.** `SyncedTranscript` takes rows as props (Mei's rows stay the default) and Ana's open clip shows one active row, 04:10. **Why.** MOCK-DATA holds Ana's line and no Dialogue line around it, so adding one would be invented. The transcript sits inside the quote row, so the clip never covers the count. **Revert.** Drop the `transcript` prop on `QuoteRow`.

### The 75 is stone in every two-segment count split

**Decision.** A `remainder` flag on bar and stacked-bar data draws the non-focal side with `--dp-border-strong`. It is set for the 225 and 75 in the Split template, the rows answer and the Counts explorations. **Why.** The hero and Counts draw the 75 stone, and the pink mid read as a second finding. Ranked charts keep ramp B mid for ranks 2 and 3, and the cherry versus neutral question for ranked charts stays open. **Revert.** Remove `remainder` from the three call sites.

### Two missing states and the 161 sentence

**Decision.** A grouped quote list (a count per group, no chart) sits in Data viz, and the "+223 more" list sits under Counts. The 161 untagged shoppers get one proposed sentence under By group, with no third row. **Why.** STATES S4 and S12 asked for them and TASTE Nov 10 allows the 161 as a sentence only. Only labelled Hearthside people are named, and the rest is a remainder line (225 minus 4 is 221, 75 minus 2 is 73). **Revert.** Remove the three figures and the line.

### Rule-break fixes

**Decision.** The near-miss title now reads "Two of 300 shoppers said they missed a delivery.", the templates caption is a marked proposal without a list of three, and the thin cutoff has a visible `[PLACEHOLDER]` for its reason. **Why.** MOCK-DATA 4g gives no cause, the old caption was a list of three, and OPEN-QUESTIONS 22 is still open. **Revert.** Restore the earlier strings from git.



### +N more is counted on the surface that shows the names

**Decision.** `remainingCount(total, shown)` is the group total minus the named people actually shown on that surface. The pill next to Ana and Dev is +223 (225 − 2). The open list and the grouped quote list show four named Friday people, so both say 221 more (225 − 4). Unsure with Mei and Owen is +73 (75 − 2). **Why.** The three figures looked inconsistent, but each one is already consistent with the names it shows. Unifying every surface to one N would miscount the people on screen. **Revert.** Inline the subtractions and drop the helper.


### Depth r4 (2026-11-24): one chart path for the depth compare, and stacked-bar labels past two segments

**Decision.** Every take on `/dev/dialogue-variants` draws the delivery-date reply through `DeliveryDateTrial`'s `Answer`, and both its charts go through `AnswerCard` (`COUNT_ANSWER`, `ASKS_ANSWER`). The count shows a selected side only while its people are on screen (`people: false` at the Chart depth). `answerLayout(groups, total)` returns rows when the groups do not split the total (ranked asks overlap), and those rows scale to the top ask as the ranked template already did; only a true two-way split draws its second group as the stone remainder. In `ChartStackedBar`, two legend lanes wrap per lane instead of breaking a label mid-name, three or more segments list one legend row per segment (the homepage card's rows), and from three segments the non-focal fills alternate mid and soft so no two neighbours share a fill.
**Why.** The compare's picker had its own hand-built answer: it pinned `sideOpen="friday"` at every depth, so at Chart the 225 was drawn selected with the 75 receded and no people under it, and its asks rows had no hover percent, unlike the count bar. Past two segments the one-line legend broke labels into single letters at 336px and below.
**Revert.** Restore `components/dialogue/live/DeliveryDateTrial.tsx`, `AnswerCard.tsx`, `ChartStackedBar.tsx`, `lib/dialogue/product/answerLayout.ts` and the last block of `dialogue-product.css` from 460912e. /dialogue at 1440 and the homepage card measure identical either way; at 390 three two-lane legends grow 4px because the second lane now wraps whole.

### Depth r4 (2026-11-24): option 4, a composer depth menu, stays on a dev route

**Decision.** `app/dev/dialogue-variants/DepthMenu.tsx` picks the reply's depth from a model-picker style menu in the composer. It is dev only and PENDING Mudit's OK; nothing on /dialogue imports it.
**Why.** No earlier round built a menu-style depth picker (searched iterations, notes, p10-decisions, git history, review-desk and the dlg folders); every picker so far was the tab row. The compare needed the take to judge it.

### Dialogue continued (2026-11-27): the composer pill placement is a prototype awaiting Mudit's OK

**Decision.** `/dev/dialogue-continued?opt=h` puts an existing source pill inside the composer to show the scope a follow-up inherits from the opened group. This placement is new, so it is a prototype awaiting Mudit's OK and nothing on /dialogue uses it. `?opt=h1` (scope only in reply 2's header) and `?opt=h2` (reply 1 folds to a compact count bar) sit beside it.
**Why.** The reader can see and change the scope before pressing send. "Ask about all 300 shoppers" stays the explicit reset. No result is claimed for either.
**Revert.** Delete `HybridPanel.tsx`, `hybridModel.ts` and `hybrid.css` in `app/dev/dialogue-continued/` and their wiring in `ContinuedLab.tsx` and `page.tsx`.

### Dialogue continued (2026-11-27): equal-weight chart palettes are a dev trial at ?pal

**Decision.** Following Mudit's note of 27 Nov 2026 ("just like posthog, shouldnt we just use other good complimenting colors so all bar segments dont have color weight bias?"), `/dev/dialogue-continued?pal=1|2|3` draws every chart segment by position from six series at one OKLCH lightness and chroma (color2/PALETTES-2.md). Option 2 is the one exception on chroma. Selection is the Nov 11 ink underline, and no fill darkens or recedes. Under ?pal the folded compact bar and reply 1 reopened under reply 2 take series 1 and 2, which retires Round 9's stone-900 225 in the trial only. The default page keeps today's fills.
**Why.** A saturated focal beside a near-white gray reads as the answer and the leftover. Equal lightness and chroma leave hue as the only difference between segments.
**Build notes.** The decision frames stack below 900px, because the two 390px columns side by side would be cut off on a phone. The badge label in the three-part bar carries single quotes (Round 9).
**Open.** All three options change the hard rule "cherry #B43F7F is the one focal". It needs Mudit's explicit OK before any option leaves ?pal. When he picks, the follow-up change moves the six hex values into layer 3 of dialogue-tokens.css and deletes the Round 9 `.dlgh-muted` rules and `cherryAt` in HybridPanel.
**Measured.** [PLACEHOLDER] Nothing was measured in a browser in this build, because starting the dev server needed an approval the session did not have. The frame heights, screenshots and computed colors are still to be checked.
**Revert.** Delete palettes.css, PaletteCheck.tsx and DecisionFrames.tsx, the param wiring in page.tsx and ContinuedLab.tsx, and the three HybridPanel edits (series fallbacks and `data-series`).

### Chart templates (2026-11-28): the equal-weight palettes reach the template library at ?pal

**Decision.** `/dialogue?pal=1|2|3` draws the chart templates in the three trial palettes, and `/dev/dialogue-charts` shows every template in `ChartTemplates` at once (pal 1 by default). The series values moved unchanged to `styles/dialogue-chart-palettes.css`, shared with `/dev/dialogue-continued`. Two-part charts take series 1 and 2, including the 75 and the repeat shoppers. Ranked bars take series 1 on every row. With By group open under ?pal, the other row turns Dialogue stone at full opacity (it fades to 0.35 by default) and an ink underline marks the open row. Without ?pal no new rule applies, and production ignores the param.
**Why.** Mudit's 27 Nov rule asks for an equal-weight set where no segment carries color weight, selection is marked by the ink underline, and receded states use stone. The param is read on the client so `/dialogue` stays statically rendered.
**Open.** Which palette ships is Mudit's call. The 1 to 5 scale was cut on 9 Nov but is still in the picker templates, so the sheet shows it.
**Measured.** [PLACEHOLDER] Nothing was checked in a browser. No dev server was reachable on 3117 and starting one needed an approval the session did not have.
**Revert.** Delete `app/dev/dialogue-charts/`, `chartPalette.ts` and `styles/dialogue-chart-palettes.css`, and restore `DialogueChartLibrary.tsx`, `ContinuedLab.tsx` and `palettes.css` from ce93c21.

### Rebuild1 (2026-11-30): Levels kept label, Data viz order, no visible scaffold

**Decision.** In Levels, B (toggles) is labelled Explored and the delivery-date trial is labelled C, Kept, following TASTE Nov 24 ("depth final is D, click a point; the tab row stays an exploration"). In Data viz on /dialogue, the Carbon own-group line and the By group figure lead. The templates, the 26-character rows frame and thin data follow, and the quote-groups figure is cut. The thin cutoff and takeaway placeholders are cut (OPEN-QUESTIONS 38, 39). Draft copy renders without a visible prefix and carries data-copy-status="proposal". check:dialogue-system fails on a visible scaffold. /dialogue?charts=1 defaults to palette 2, because the thin take is a cherry recording. **Tried.** Keeping B as Kept with D after it unlabelled; leading Data viz with the rows rule; visible "[Proposal, Mudit writes the final]" prefixes. **Why.** Headings plus captions have to tell the story, and the kept label has to match TASTE. The h2's first figure has to prove the h2. A prefix is the first thing a skimmer reads. Reasons per section: dialogue-claude/rebuild1/DECISIONS.md. **Revert.** `git revert` the rebuild1 commit. To restore only the prefixes, return `Proposal` in DialogueCaseStudyContent.tsx and `Copy` in why.tsx to their 4aba3f9 bodies, and drop the copy-scaffold rule.

### Rebuild1 iteration 2 (2026-11-30): preview palette back to ramp B, kept trial opens, caption fixes

**Decision.** /dialogue?charts=1 with no ?pal draws ramp B, like the default page. The trial palettes show only with an explicit ?pal, and check:dialogue-system fails on a defaulted one (trial-palette). The Levels kept trial opens with the count's people showing on desktop. The templates caption says every template states its count and its group, so it no longer says who picks the chart. The pager drops its aria-labels for a visually hidden ": ". A missing space in the Levels body is fixed. **Tried.** Palette 2 as the preview default (iteration 1). **Why.** Every trial palette changes the cherry hard rule and needs Mudit's OK before it leaves ?pal (2026-11-27 entry). The old caption ("The AI picks each template") contradicted the rule line under it, and the model-or-rule question is open (TASTE Round 20). A closed trial showed no evidence for the kept decision at 1440. axe label-content-name-mismatch. Reasons: dialogue-claude/rebuild1/CRITIQUE-2.md. **Revert.** `git revert` this commit. To restore only the palette default, set `?? "2"` and `() => "2" as const` again and drop the trial-palette rule.

### Rebuild1 iteration 3 (2026-11-30): no dead segment buttons in the kept trial

**Decision.** AnswerCard takes `sides` (default true). The delivery-date trial passes `sides={false}`, so its bar has no segment buttons, and the underlined count is the one trigger. Every other caller is unchanged. **Tried.** The default buttons with no `onSide` (since the trial was approved on Nov 23). **Why.** With no `onSide` they did nothing on click, yet they showed a pointer, deepened on hover, and sat in the tab order as "Open Read it as this Friday, 225 of 300" with aria-expanded true. Once the trial rested open at 1440 (iteration 2), that dead UI was on screen at rest, against "takes are real live UI". The selected look on the open segment is keyed to data-side, so it stays. Reasons: dialogue-claude/rebuild1/CRITIQUE-3.md. **Revert.** `git revert` this commit, or drop `sides={false}` from DeliveryDateTrial.tsx line 77.

### Rebuild2 round 1 (2026-11-30): copy fixes live, six visual options behind ?r2

**Decision.** Copy and kicker fixes show with no param: kickers read as TOC labels, the Problem, Levels A and B, templates header and sources lines are corrected, two headings keep a phrase together, and the phone strip says tap. Six visual findings (D1, D2, D3, D4, S1, S6) each have options a and b behind `?r2=<id>-<a|b>`, off in production. With no param the visuals are meant to match rebuild1. `--dlg-recording-scale` sits in the `:root` block of dialogue-tokens.css, because the product token block does not reach the trial or the Counts cards. **Tried.** The token beside `--dp-chart-neutral-focal`, as the spec placed it; zoom could not resolve it there. **Why.** Reasons per id: dialogue-claude/rebuild2/DECISIONS.md. Mudit picks each option. **Revert.** `git revert` the rebuild2 round 1 commit. Once an option is picked, move its rule out of the `[data-r2~=...]` scope and delete the other.

### Rebuild2 round 2 (2026-11-30): picks promoted, ?r2 removed

**Decision.** The page ships D1-a (phone stills on the 320px phone-take card), D2-a (rows grid restored in MatchPanel), D3-a extended (live product figures at the recordings' 640/535 scale at 1024px and up, including thin A and the rows frame, with the Counts tags un-zoomed), D4-a (phones get the live trial, and reduced motion keeps the strip), S1-b (ruled-out percent card above the kept counts in one well) and S6-a (the takeaway as an h2 claim with its kicker, without the period). On the page, the trial panel lifts off its well with --shadow-chat instead of a border. The A and B caption now matches A's poster. The ?r2 switch (lib/dialogue/r2.ts) and every losing option are deleted. **Tried.** Each b (or a) option behind ?r2 at 2b06a8a. Shots are in dialogue-agent/shots-rebuild2/r2-1/pairs. **Why.** dialogue-claude/rebuild2/CRITIQUE-2.md, step 1. **Revert.** `git revert` this commit. To restore one pick's old look, restore its hunk from 2b06a8a (the default branch of each option).

### Rebuild2 round 3 (2026-12-01): cold-read fixes

**Decision.** (1) LiveStill keys its stage on the phone layout, so the "+N more" still re-pins its rows box at 320px. It no longer clips "221 more shoppers in this group" on phones (TASTE P16 round 3: no held frame clips content at the card's bottom edge). (2) The Data viz By group pair takes .dlg-thin-miss, the class the Counts versions use. It sits on the 448px card at the recordings' 1.196 at 1024px and up, so the section's first figure matches the rows frame and thin A below it (D3-a's rule, OQ 58). **Tried.** Leaving the pair at 1.0 (CRITIQUE-2's S1-b done-when). Read cold, its 12px rows sat two figures above 16.7px ones. **Why.** dialogue-claude/rebuild2/CRITIQUE-3.md. **Revert.** (1) Remove the `key` on .dlg-live-still__panel in DialogueDemoVideo.tsx. (2) Remove `dlg-thin-miss` from the By group div in DialogueCaseStudyContent.tsx.

### Sprint 2 (2026-12-08): palette, ink and answer-card options behind ?s2pal and ?s2, keyboard path live

**Decision.** Ramp B stays the default fill on every figure (Mudit, Dec 7 brief: "Keep ramp B as the default"). `?s2pal=1|2|3` puts `data-pal` on the page root, so every static /dialogue figure takes the equal-weight trial palette: kept C, the Counts First and Next ladder, the shipped Counts more-list still, both By group cards, the three templates, the rows frame and thin A. Takes are untouched until S6. Under a trial palette, Ranked is one hue stepped darker by rank (`?s2=ranked-b` keeps equal weight). Three annotation inks sit behind `?s2=ink-a|b|c` and paint the in-well frame tags as a specimen. The claim affordance options sit behind `?s2=claim-a|b|c`, and the default stays dotted ink (TASTE 2026-11-23). The Counts more-list line now reads "+221 more who read it as this Friday", one pattern with the kept trial (proposal; `?s2=more-b` shows "+N more in this group"). The kept trial's claims carry aria-controls while open, and Escape closes the innermost open level and returns focus to the row or claim that opened it. **Tried.** Pal 3 as the default: every mark is under 3:1 on the track (2.30 to 2.37). Lighter rank steps for Ranked: under 3:1. Copper ink: it passes contrast but shares series 2's hue, which every two-group figure uses. **Why.** program-1207/sprints/S2-BUILD-SPEC.md section 1 (contrast by formula), SPRINT-PLAN.md S2 and S3, STORY-WHY W5 (three chart colour systems on one page), E14 (the dotted underline is the quietest per-claim mark among peers). **Revert.** `git revert` this commit. Once Mudit picks, move each chosen rule out of its `[data-s2~=...]` or `[data-pal]` scope, delete the losers and lib/dialogue/s2.ts, and re-record the takes in S6.

### Sprint 2 fixes (2026-12-08): picks recorded, two switches removed, claim gate corrected

**Decision.** The palette (`?s2pal`), ink (`?s2=ink-*`) and claim (`?s2=claim-*`) options stay switchable for Mudit's pick. The recommendations are pal 1, ink a and claim a. Ranked under a trial palette is equal weight, and `?s2=ranked-*` is removed. "+N more who read it as this Friday" is the one pattern, and `?s2=more-b` is removed. check:dialogue-s2 judges the closed claim for dotted and the open claim for solid. **Tried.** Ranked stepped by rank (70, 85 and 100% of series 1 against ink): it passes 3:1, but it adds a focal weight that length already carries. **Why.** program-1207/sprints/S2-CRITIQUE.md. The S2 gate FAIL was the gate reading the open count claim, which has been solid by design since before S2 (dialogue-product.css:4506; compare-s2/default-levels-1440-light.png). **Revert.** `git revert` this commit.

### Sprint 3 (2026-12-08): case-study truth and structure (rebuild3, revised)

**Decision.** (1) The "Dialogue runs AI-moderated interviews... I redesigned its answer..." line moves, unchanged, above the hero as CaseStudyOpen's subtitle. (2) The section gap is 96px (64px at 600px and under), and the open ends with it. (3) The Data viz lead keeps the Carbon credit for the templates (TASTE Oct 27) and stops crediting Carbon with the own-group rule (proposal: "Each template is adapted from IBM Carbon. Counting each group out of its own size is my rule, since 64% hides that the group is 14 people."). (4) A Problem bridge closes Problem (proposal; `?s3=bridge-b` puts it at the top of Levels). (5) The hero caption drops "final" (proposal, OQ 51). (6) The proposed Levels h2 "buried the count" sits behind `?s3=h2-b`, because TASTE Oct 28 approved "too slow". (7) Data viz rule heads 01 to 04 sit behind `?s3=rule-a|b` (NEEDS MUDIT OK). With them on, the templates header is off and the thin lead and caption are trimmed. (8) DenominatorReveal rows take focus only when they respond. Gates: one-h2, rule-head, hero-lede, carbon-credit and proposal-wrap in check:dialogue-system, and block (f) in check:dialogue-s2. **Tried.** Rebuild3's poster re-pick and the startAt entry seek (dropped: S6 re-records every take). "2 of 300" in thin A alone (moved to S6: A and the B take sit in one pair and would disagree). Dropping the Carbon credit entirely (STORY-WHY D3) was rejected, because TASTE Oct 27 records the templates as adapted from Carbon. **Why.** program-1207/sprints/S3-BUILD-SPEC.md and S2-CRITIQUE.md, STORY-WHY W1, W2, W10 and W12, rebuild3 DECISIONS. **Revert.** `git revert` this commit.

### Sprint 3 fixes (2026-12-08): picks recorded, two switches removed, runtime gate named

**Decision.** The bridge stays at the end of Problem, and `?s3=bridge-b` is removed. Rule heads are option a, and `?s3=rule-b` is removed. Rule heads stay off by default behind `?s3=rule-a` (NEEDS MUDIT OK). The Levels h2 recommendation is b, and the default stays a (TASTE Oct 28) behind `?s3=h2-b`. `npm run check:dialogue-sprints` names the one runtime option gate (scripts/check-dialogue-s2.mjs, blocks a to f). **Tried.** Bridge at the top of Levels (the next paragraph contradicts it). Rule heads as a Georgia h3 (they compete with the h2 at 390). **Why.** program-1207/sprints/S3-CRITIQUE.md. Stills: shots-sprints/s3-options/. **Revert.** `git revert` this commit.

### Sprint 4 (2026-12-08): figure notes behind ?s4, in violet

**Decision.** The Problem still gets two notes on its well, in the right gutter, level with what they name: "“Many” in place of a count" at "Many found", and "Quotes tied to no claim" at the first quote. Both are proposals and both are 6 words or fewer. ann-a adds a 12px hairline leader from the panel edge, and a dashed outline on the same value in the ruled-out and kept By group cards (64% and 9 of 14). ann-b is the notes alone. Notes are off by default, and they hide below a 96px gutter, where the caption already carries the words (TASTE P16 round 3). The ink is violet under `?s4` unless `?s2=ink-*` picks another. Gates: figure-notes in check:dialogue-system, and block (g) in check:dialogue-sprints. **Tried.** The plan's nine notes. Cut: Counts versions (Round 13: an iteration, not a failure, and the page states no reason per version), thin B (P16 round 4: no gutter note), thin A and Levels A, B and C (their reason rows already say why), and every take (no DOM to anchor to, and S6 re-records them). Curved leaders into the UI were rejected, because TASTE P15 keeps notes off the product UI and JOOLA's t462u found more marks read worse. **Why.** program-1207/sprints/S4-BUILD-SPEC.md, TASTE P15 and P16 round 4, JOOLA CANON t327u, t419u, t420u and t462u. **Revert.** `git revert` this commit.

### Sprint 4 fixes (2026-12-08): notes held off phones, leader attached, outline on the value, ann-b out

**Decision.** FigureNotes now looks up the panel each time it measures. LiveStill remounts the panel when the phone layout flips, and the old node measured 0 by 0, which put both notes over the product text at 390. That was a check:dialogue-sprints FAIL, behind ?s4 only. A 600px CSS floor backs the fix up. The leader now runs 20px from the panel edge to 8px before the note: floating 8px off the panel, it read as an em dash. The By group outline now hugs "64%" and "9 of 14" instead of the whole value column. Note 1 is now "“Many”, no count" (proposal), so every note fits in 2 lines in the 72px gutter. The figure is 640px wide at every desktop width. ann-b is removed, and its stills stay. **Tried.** Widening the gutter by shifting the panel left while notes show. Not done: it's a new figure layout, and it changes P16's centred stage. **Why.** program-1207/sprints/S4-CRITIQUE.md. **Revert.** `git revert` this commit.

### Sprint 5 (2026-12-08): the hero held on counts, behind ?s5=hero-b

**Decision.** The hero take gets a second storyboard, `live-hero-held`, recorded from the same live stage with the same cursor at 28px. It opens and closes on the answer held on counts (225 of 300 with Ana's row, no hover), so poster = first frame = last frame, and first paint and reduced motion show counts. In the middle, the chat clears, the question is asked again, and one tap on the 225 brings Ana back. Right after the press the pointer leaves the bar for the blank after the answer's last word, so 75% / 25% shows only during the press. Today's take stays the default, because b reorders the P16 hero storyboard and moves the add-only pre-roll to mid-loop (Round 18 item 3). Gates: hero-held in check:dialogue-system, and block (h) in check:dialogue-sprints. The take passes check-dialogue-motion.py, loop seam included. **Tried.** Re-recording every take now (rejected: the palette is unpicked, so they would be recorded twice). A frozen live still for the hero (rejected: the hero is a take, and the tap is its proof). Keeping the P16 order with only the pointer moved (not built: the fold would still open on an empty chat). **Why.** program-1207/sprints/S5-BUILD-SPEC.md, OQ 70, CANON t478. **Revert.** `git revert` this commit and the takes commit.

### Sprint 5 fixes (2026-12-08): the held hero's pointer enters beside text

**Decision.** Correction to the sprint 5 entry: the first held takes showed the hover percent for about 1.8 s (frames in program-1207/sprints/s5-frames/), not only during the press. `cursorTo` fades the pointer in 70px right of its target at the same height, which is still on the bar. herohold now fades the pointer in after the answer's last word, then moves it to the 225 for the press (rest 120 ms), so hover lasts under a second. Holds trimmed (opening 1000 to 900 ms, after the answer 800 to 300 ms) to keep the take inside 9 s. Retake in sprint 6 Part B. **Why.** program-1207/sprints/S5-CRITIQUE.md, OQ 90. **Revert.** `git revert` this commit.

### Sprint 6 (2026-12-08): the Counts take held on counts behind ?s6=side-b, and the stage audit at 0

**Decision.** The Counts take gets a second storyboard, `live-side-held`, from the same live stage with the shared 28px cursor. It opens and closes on 225 open with no pointer, so poster = first frame = last frame and reduced motion shows 225 / 75. The pointer fades in beside the answer's last word, taps 75, rests beside text, taps 225, rests beside text and fades out, so 75% / 25% shows only around each press. Today's take stays the default, because b reverses P15 round 2 ("225 open with the cursor resting on it"). The held hero is re-recorded with the pointer entering beside text (sprint 5 fix). On the stage, the "N quotes shown" collapse row gets a press state (P14). audit:dialogue-ui now reads the approved 1px selection ring on a bar segment as paint, not a shift. Gates: side-held in check:dialogue-system, block (i) in check:dialogue-sprints, audit:dialogue-ui 0 of 144. **Tried.** Leaving OQ 89 to S9 (rejected: the Counts take records on the failing side states). Treating every inset shadow as paint (rejected: the old seam was an inset shadow). **Why.** program-1207/sprints/S6-BUILD-SPEC.md, S5-CRITIQUE.md, OQ 70, 89, 92. **Revert.** `git revert` this commit and the takes commit.

### Sprint 6 fix (2026-12-08): the held Counts take rests on the 75 open

**Decision.** `live-side-held` is re-recorded to open and close on the 75 open (Mei and Owen's quotes), with no pointer. The pointer taps 225 near 1 s, rests beside text, taps 75, rests beside text and fades out. The sprint 6 entry's "opens and closes on 225 open" is superseded. **Why.** Round 14 (HARD RULES): the Counts poster shows the 75 open, the side the hero does not show. With hero-b and the 225-open side-b, no frame on the page showed the 75's people at rest, under an h2 that says both sides open. **Press rest.** `press(120)` stays in both held storyboards. The frame sheets show hover from about 0.3 s before press-down (s6-frames/live-side-held-press1.png: hover 1.2 s, down 1.5 s; live-hero-held-press.png: hover 5.0 s, down 5.3 s), which meets Round 16 item 3's "about a quarter second". The argument is the extra wait after the move, not the whole rest. **Tried.** Keeping 225 open (rejected: Round 14). `press()` at 260 (rejected: it adds about 0.14 s of percent per press, and the desktop hero is at its 9-frame limit). **Why, in full.** program-1207/sprints/S6-CRITIQUE.md, OQ 92, 97, 98. **Revert.** `git revert` this commit and its takes commit.

### Sprint 7 (2026-12-08): takes load near view, and /dialogue gets its share card

**Decision.** A take's video gets its source only once it is within 600px of the viewport. The poster paints at once, reduced motion is unchanged (poster only, no source), and a take still plays only in view and keeps a pause the reader set. ?s7=load-a keeps the old load (every take at load) for one sprint, so block (j) can log the bytes. /dialogue gets its own 1200 x 630 share card: the held hero's light poster, whole, on its own well colour, with no text (scripts/make-dialogue-og.mjs). The page's openGraph had replaced the root layout's, so the link unfurled with no image. Gates: og-card in check:dialogue-system, block (j) in check:dialogue-sprints. **Tried.** `preload="none"` alone (rejected: the mount effect's play() fetches anyway). A cropped card (option b, kept as a still). The site default card (option c, kept as a still). **Why.** program-1207/sprints/S7-BUILD-SPEC.md, S6-CRITIQUE.md, OQ 95, 101, 102. **Revert.** `git revert` this commit.

### Sprint 7 fixes (2026-12-08): a neutral own-group lead, and ?s7=load-a removed

**Decision.** The Data viz lead reads "Each template is adapted from IBM Carbon. The templates count each group out of its own size, since 64% hides that the group is 14 people." (proposal). The sprint 3 wording called the rule Mudit's, and no source he wrote shows that (program-1207/sprints/S7-SUMMARY.md, "OQ 75 origin"). New static rule owner-claim. ?s7=load-a is removed: block (j) logged 6 takes and 902,927 bytes at load for it, against 1 take and 154,390 bytes for the default. **Why.** OQ 75, S7-CRITIQUE.md. **Revert.** `git revert` this commit.

### Sprint 8 (2026-12-08): the close returns to Priya's answer, behind ?s8

**Decision.** Behind ?s8=close-a, the Takeaway shows the held answer (225 of 300 with Ana's quote open) as a still under the spine h2. Its caption answers Priya's question from the Problem, without saying what she did with it. ?s8=close-b says the same in one body line with no figure. The default still ends on the h2 alone, because the page's last beat is Mudit's call (OQ 105). It follows RULES.md "the page ends by returning to the hero card as the win" (Round J). New static check toc-sections: every TOC item has its section and kicker. Runtime block (k). **Tried.** Writing a lesson line (rejected: it is Mudit's words, OQ 39). A share-out figure (rejected: it would show a feature the page doesn't build, W6). **Why.** program-1207/sprints/S8-BUILD-SPEC.md, STORY-WHY W6 and W9. **Revert.** `git revert` this commit.

### Sprint 8 fix (2026-12-08): close-b removed

**Decision.** ?s8=close-b (one body line under the spine h2) is removed. close-a (the held answer still with a proposal caption) stays behind ?s8 and the default still ends on the h2 alone until Mudit picks (OQ 105, 106). **Why.** close-a shows Priya's answer and follows RULES.md Round J; close-b read as a subtitle with no space under the h2. program-1207/sprints/S8-CRITIQUE.md. **Revert.** `git revert` this commit.

### Sprint 9 (2026-12-08): "a rule I wrote" cut, Data viz lead rewritten

**Decision.** Mudit cut "The chart follows a rule I wrote." (OQ 104, Dec 8 11:53 AM). The rows rule keeps its sentence without it. The Data viz lead is rewritten as a proposal that leads with the point: a percent hides how few people stand behind it, so the chart leads with the count and the size of its group. owner-claim now also fails on "rule I wrote" in any /dialogue source. **Why.** Mudit: the old rule content was surface level and meant nothing to a reader; no Mudit source shows the rule is his (OQ 103). program-1207/sprints/S9-BUILD-SPEC.md F0, S8-SUMMARY.md. **Revert.** `git revert` this commit.

### Round 1209b (2026-12-09): flows retimed to real Dialogue, one pointer, one annotation style

- Item 1, both A/B toggles and the count-phrase chip removed: the toggle sat above every flow and did nothing on seven of them, plain text stays, and the tinted chip would be a new component that needs Mudit's OK.
- Item 3, quote-row hover is 150 ms (shared with /dialogue): real Dialogue's hovers run 150 ms at cubic-bezier(0.4, 0, 0.2, 1), and ours ran 520 ms.
- Item 8, one pointer, the macOS pointing hand: Cursor's own demo video keeps one hand with no shadow and no ripple, and shrinks it slightly on press.
- Item 9, one annotation style: every off mark uses the "Unstated count" leader and text, so the warn-colour dot labels are gone, and off marks appear only on Before.
- Item 10, segment fill comes from position in one equal-weight set: pal 1 on /dialogue/flows only, NEEDS MUDIT OK before it reaches /dialogue; Ramp C hard-rule sentence unchanged. Three overlapping colour rules made five fills.
- Item 11, hover and press darken only the touched segment and selection is an ink underline: hovering marked the whole bar, so pointing at the 225 darkened the 75, and the underline follows Mudit's Nov 27 line.
- Item 13, the "quotes shown" head aligns its dot and chevron to the first line and only the chevron chip fills on hover or press (shared bug fix).
- Item 14, a closing sample keeps its own group: closing the 225 swapped in the unsure quotes while it folded (shared bug fix).
- Item 15, the pinned clip band has even 16px padding (shared bug fix).
- Item 16, a clip opens as one 300 ms scroll that lands the row under the pinned count, and the "pills hide while pinned" off mark is dropped.
- Item 17, thin follow-up chips show no counts (Mudit's call, shared with /dialogue).
- Item 18, Thin carries one "Ruled out" line (proposal): counts on follow-ups cost engineering effort and add complexity for an unlikely case.
- Item 19, Before is one still with four notes.

**Why.** demos-1208/claude/ANSWERS-1209b.md, demos-1208/claude/opus-plan/BUILD-SPEC.md. **Revert.** `git revert` this round's commit.

### Round 1211 C (2026-12-10): /dialogue/short annotates its Before

**Decision.** The Problem still on /dialogue/short gets a "Dialogue today" status line and four gutter notes, with its panel moved 24px from the well's left edge at 760px and up. Phones show no notes and get a caption that names two of the faults. All new words are proposals: "Dialogue today"; "“Many”, no count"; "Counts answer another question"; "Raw table, hard to glance at"; "Quotes tied to no claim"; "The chat before: “Many” has no count, and the quotes are tied to no claim. Recreated with invented data." The cherry "Many found" mark stays (NEEDS MUDIT, D3:130). Note ink is the muted default, since violet is open (OQ 79). **Why.** short-1211/cde/SPEC.md section 2. **Revert.** `git revert` this round's part C commit.

### Round 1211 D2 (2026-12-10): /dialogue/short gets a data-viz decision

**Decision.** A new section, "Charts count people out of their own group", shows four questions, each with the chart that was ruled out beside the template kept. The depth-entry decision (D1) is held while Mudit redesigns it in Paper. New words are proposals: "Kept: ranked rows"; "Ruled out: one bar, three parts"; "Kept: one row each"; and the reasons already proposed in why.tsx. The preference row is drawn on MOCK-DATA.md section 7's 2026-11-09 line (118, 72 and 110 as mock data), NEEDS MUDIT to confirm. **Why.** short-1211/cde/SPEC.md section 3. **Revert.** `git revert` this round's part D2 commit.

## Round 1211 D1 and E on /dialogue/short: copy proposals (not approved)
D1: "A count opens the people behind it from its own row"; "Concept"; "Each legend row is one button with its count. Tapping it opens that side’s quotes right under it, and tapping it again closes them."; "Illustrative data."
E: "Ask the sample study a question"; "Every chart here follows the decisions above, and every number comes from the same illustrative study."; caption "Illustrative data. Typed questions are matched to the closest sample by keyword." / "Matched to “{sample}” by keyword. Illustrative data." / "Illustrative data."; reply "This sample study can’t answer that. Try one of the questions below."
E routes by keyword in the browser; no model is called.
