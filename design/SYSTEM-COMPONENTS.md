# Dialogue system components (allowlist)

Read design/TASTE.md first. The Dialogue case study is built only by composing the components below. They are the set pinned at b056865 (cursor/dialogue-figure-parity-b9b1) plus the case-study shell.

A new component needs Mudit's explicit OK before it is built. When he approves one, add it to this list in the same PR. `npm run check:dialogue-system` fails when DialogueCaseStudyContent imports a component that is not listed here.

## Case-study shell
- `CaseStudyBody`
- `CaseStudyOpen`
- `CaseStudyPager`
- `CaseStudyTOC`
- `ScrollReveal`

## Figures and frames
- `DialogueProductFigure`
- `DialogueRachelFrame`
- `DialogueLiveFigure`
- `DialogueReactFigure`
- `StaticFigure`
- `DialogueLeadAnswerCompare`
- `DialogueChartLibrary`
- `DialogueInterviewPlayer`

## Product UI (Dialogue's real design system, DM Sans allowed inside)
- `StudyChatShell`
- `ScaledChatViewport`
- `UserMessageBubble`
- `ChatComposer`
- `QuerySearchStep`
- `QueryingIndicator`: Round 1211, Mudit-requested, interactive demo only, N from FRIDAY_TOTAL
- `QuoteFrequencyCard`
- `ThemeRankingCard`
- `CounterEvidence`
- `EvidenceFooter`
- `FollowUpChips`
- `SourcePill`
- `SourcesRow`
- `ClipCard`
- `ClipQuotes`
- `ClipThumbnails`
- `SyncedTranscript`
- `StudyPageChrome`
- `DialogueWordmark`
- `DialogueLauncherButton`
- `DialogueProductScenario`
- `FunnelChart`
- `LineChart`
- `icons`

## Charts
- `ChartVizCard`
- `ChartStackedBar`
- `ChartBarList`
- `ChartDotPlot`
- `ChartGroupedBars`
- `ChartRankList`
- `ChartLinePlot`

- `DenominatorReveal` (PENDING Mudit's OK: added in round depth-r1 at the supervising agent's request so exploration 2 can sit in the Data viz section. Built only from ChartVizCard and chart tokens. Revert: remove this line and the figure; see design/dialogue-explorations/STORY-CHANGES.md)

- `MoreList` (PENDING Mudit's OK: added in consult r1, STATES S12. Lives in DialogueMotionStage.tsx and is shown through `DialogueDemoStill live`. Built only from SourcePill, the quote row and the hero head line. Revert: remove the function, the `still="more"` branch and the Counts figure.)
- `DialogueDemoStill live` (PENDING Mudit's OK: an option on the existing still, not a new file. It renders a frozen final frame of DialogueMotionStage instead of a recorded JPG. Revert: drop the `live` prop and the `LiveStill` function; the JPG paths remain.)

## Scenarios
- `HeroChatCard`
- `HeroStructuredFigure`
- `AnatomyStructureFigure`
- `ChartGalleryFigure`
- `ChartOnlyFigure`
- `FullAnswerFigure`
- `LeadCompareAnswerCard`
- `ParagraphAnswerFigure`
- `QuoteFrameFigure`
- `QuoteListFigure` (consult r1: `grouped` shows quotes under a count per group with no chart, STATES S4)
- `SideSample` (round P8, pending Mudit OK: composed of QuoteListFigure and SourcePill, shows the quotes behind one side of a count as a sample with +N more)
- `DialogueDemoVideo` (round P10: muted looping recording of the live recreation with pause and replay; poster under reduced motion)
- `DialogueChatLive` (round P10: interactive recreation of the study chat on Dialogue's real keyframes, composed of UserMessageBubble, ChartVizCard, ChartStackedBar, SideSample and DialogueInterviewPlayer)
- `StructuredAnswerFigure`
- `ThinDataFigure`
- `DeliveryDateTrial` (approved Nov 23 2026; depth r2 variant D: composed of UserMessageBubble, AnswerCard, ChartVizCard, ChartBarList, QuoteRow and Grow; the case study's single interaction trial, with a stepped static fallback under reduced motion and on phones)

## Not allowed without approval
- Round P "hearthside" figures (BeforeChatFigure, ScopePairFigure, CountsOpenFigure, ComparisonRowsFigure, LevelsToggleFigure, ClipsFigure, ThinPlanFigure, HeroLayeredFigure, QuoteCardH, HearthsideViewport). Their content can be rebuilt from the components above.
- PENDING Mudit's OK, dev page only (`/dev/dialogue-depth`), not importable on /dialogue until moved up into the allowlist: `EvidenceLayer` (explorations 1 and 4), `ChartChosen` (exploration 3), `LiveFigure` (exploration 5). Each lives in components/dialogue/depth/<Name>/ with a README and is gated by `npm run check:dialogue-depth`.
- PENDING Mudit's OK, behind `?s2=claim-c` only (sprint 2, 2026-12-08): the kept trial's count drawn as a quiet pill (`--dp-warm` fill, `--dp-radius-chip`, `--dp-nav-active-bg` on hover and open). A styling of the existing `.dlg-trial__point` button, not a new file. Revert: delete the two `claim-c` rules in components/dialogue/s2-options.css.
- PENDING Mudit's OK, behind `?s3=rule-a` only (sprint 3, 2026-12-08; option b removed in the sprint 3 fixes): `RuleHead`, a local numbered h3 in DialogueCaseStudyContent.tsx, like Kicker; tokens only (--fs-lg, caption ink). Revert: delete the function, its four uses, the .cs-rule-head rules in globals.css, and the rule-head check.
- PENDING Mudit's OK, behind `?s4=ann-a` only (sprint 4, 2026-12-08; S4 fixes): `FigureNotes`, a local function in DialogueCaseStudyContent.tsx that places 13px notes on a figure's well beside the product panel (never over it), level with a named element, each 2 lines or fewer, with a 20px hairline leader that starts at the panel edge. None on phones (600px and under). Plus a dashed same-element outline on the By group pair that hugs the value. Ink `--dlg-annot-ink` (violet unless `?s2=ink-*`). ann-b (notes only) was removed; its stills stay. Revert: delete FigureNotes, PROBLEM_NOTES and the NOTE_* constants, its one use, the sprint 4 block in s2-options.css, the figure-notes check and block (g).
