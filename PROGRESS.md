# Last Letter checkpoints

- Phase 1 (v0.4) complete. Expanded to 2,102 normalized unique entries across 13 themed categories and a combined category. Verified four difficulty bands, duplicate detection, and rotation.
- Phase 2 (v0.4) complete. Local editor, bounded TXT/JSON import and export, solo and host selection, built-in mixing, and server-only room pools.
- Phase 3 (v0.5) complete. Eight original staged sprites, animated previews and reactions, persistent selection, and multiplayer synchronization.
- Phase 4 (v0.5) complete. Arcade cabinet styling, screen transitions, last-life and timer indicators, responsive controls, and optional CRT and reduced-motion settings.
- Phase 5 (v0.5) complete. Original synthesized sound effects and optional background loop, with persistent volume controls and gesture-based audio startup.
- Phase 6 (v0.6) complete. Help, persistent guest settings, local records and 15 achievements, copy controls, reconnect feedback, and abandon confirmation.
- Phase 7 complete. Clean install, 22 passing Node tests, production build, local Render health endpoint, and Chromium checks at 320 px and 1280 px. No merge or deployment.

## v0.9 release candidate

- Phase 1 — Verified GitHub: draft PR #3 is open and `main` ends at v0.3 merge `2185dc9`. The RC branch was created from `main` and advanced locally to the v0.6 checkpoint `f2e0ac7`. Baseline: 22 tests passed, Vite build 109.82 kB JS (42.92 kB gzip), 15.82 kB CSS (4.55 kB gzip).
- Priorities: high — transitive WebSocket DoS advisory, reusable reconnect credential and missing browser origin policy; medium — connection/room abuse limits, room lifecycle and hostile/corrupt input, repeated server state work; low — responsive and accessibility defects and dictionary inconsistencies.
- Phase 2 — Enforced Socket.IO browser origins and production browser policy, rotated reconnect credentials on transfer, rejected stale lobby/action IDs and duplicate normalized names, constrained action input, and sanitized error responses. Patched `ws` to 8.23.2; npm audit reports zero findings. Fixed a flaky preexisting score expectation for words with different letter counts.
- Phase 3 — Added socket, guess, invalid-action, room and address budgets; unified unavailable room responses; bounded connection counts, output buffering and address tracking; revoked expired sessions and closed idle unjoined sockets. 27 tests passed.
- Phase 4 — Unified authoritative deadlines and move timestamps, skipped departed setters, used cryptographic online word selection, and capped untimed online rounds at 15 minutes. Added regressions for simultaneous final guesses, deadline races, final-state reconnects, rapid starts, and exhausted boards. 32 tests passed.
- Phase 5 — Measured 8 rooms, 48 local WebSocket clients and 240 acknowledgements. Changed the server to build views only on state changes and split the browser's online chunk. Idle view builds fell from 960 to 0 over five seconds, and idle network events stayed at zero. Initial JS fell from 109.82 kB to 54.13 kB (42.92 to 25.61 kB gzip).
- Phase 6 — Corrected low-contrast labels during transitions, long-title wrapping, word-board labels, keyboard focus, reconnect messaging, and corrupted/blocked storage handling. Chromium screen sweeps passed at 320, 375, 768, 1280, and 1920 px, with touch emulation at the smallest widths and no axe WCAG A/AA findings in the tested views at 320 and 1280 px. 34 automated tests passed.
- Phase 7 — Audited all 2,102 raw answers for normalized duplicates, allowable characters, hidden tiles, and both letter and full-phrase solves. Cross-checked the 820 derived vocabulary entries against the local WordNet source (819 matches, plus the editorial entry Weathering), reviewed themed lists, corrected title spellings, and adjusted selected difficulty outliers. Count remains 2,102. 35 tests passed.
- Phase 8 — Bumped to 0.9.0, added GitHub Actions, documented Render and proxy setup, added startup/readiness checks, graceful shutdown, sanitized logs, and the release checklist. 36 tests, production build, and npm audit passed locally.
- Phase 9 — Clean install, 37 automated tests, 0 npm audit findings, production build, assigned PORT, HTTPS origin configuration, and SIGTERM shutdown passed. Chromium passed all five viewport widths, desktop keyboard and mobile touch, two-client refresh/reconnect, 60-letter answer, corrupted storage, unavailable server, audio scheduling, and pack import/export.
- Final bundle (kB, Vite): initial JS 55.69 / 26.23 gzip, online JS 57.98 / 19.23 gzip, CSS 16.05 / 4.59 gzip, font 12.51. The baseline initial JS was 109.82 / 42.92 gzip.
- Final loopback run: 8 rooms, 48 WebSocket clients, 240 guess acknowledgements; p50 5.73 ms, p95 16.05 ms. Server RSS 58.6 MiB at startup and 70.6 MiB at completion. Five idle seconds built 0 views and sent 0 room-state events. This short run measures local behavior only.
- Release gates: confirm hosted CI, then verify a Render staging match and a manual physical-device/screen-reader pass before tagging v1.0.

## v1.0.0

- Verified that draft PR #4 pointed to RC commit `157a45d`. Reused its branch and review thread.
- Added original pixel art and deployment-aware social metadata, set the version to 1.0.0, and finalized controls, privacy, Render and rollback documentation.
- Local validation passed: 38 tests, 2,102 unchanged dictionary entries, production build, npm audit, asset delivery, health, configured WebSocket origins, and Chromium solo and multiplayer smoke checks at 320–1920 px. The Render staging, physical mobile, and screen-reader checks remain open.

## v1.1.0 development — The Riddle Update

- Existing branch `pre-round-riddle` includes the v1.0 merge `9de7674`. Preserved the existing reading phase, reconnect behavior, clue modes and free star reveal. Baseline: 45 tests passed.
- Next: paid hint choice, rich packs, player submissions, and reviewed clue batches. Keep release status in development until all 2,102 entries have both clues.
- Paid hints implemented across all five modes. The two choices share one allowance and each costs one life. Purchased extra clues are private to the buyer in multiplayer state and restored on reconnect. Added focused hint and simultaneous-request regressions.
- Rich packs preserve legacy strings and one-entry-per-line TXT. Rich objects and tab-separated TXT preserve all five fields. The editor shows missing clues. Player-selected words require a category and primary riddle. Private pack words and purchased extra clues are scoped to the server and recipient.
- Batch 1: 109 complete built-in entries (109 primary and 109 secondary clues) out of 2,102, or 5.19%. Unwritten entries: 1,993. They show their category and use no spelling fallback. `node scripts/clue-audit.mjs --require-complete` is the release gate. The previous spelling-clue generator has been removed.
- Batch 2: 94 additional complete entries across the themed dictionary. Total: 203 primary riddles and 203 secondary clues, 203/2,102 complete (9.66%). Remaining: 1,899 primary and 1,899 secondary clues. Category-only fallbacks: 1,899 built-in entries. Spelling-based fallbacks: zero.
- Batch 3: 96 additional complete entries. Total: 299 primary riddles and 299 secondary clues, 299/2,102 complete (14.22%). Remaining: 1,803 primary and 1,803 secondary clues. Category-only fallbacks: 1,803. Remaining spelling-based fallbacks: zero.
- Latest content checkpoint: `248eb19` (batch 3). The following verification checkpoint records the development version, tests, and this handoff.
- Validation at the handoff: 57 automated tests; Vite production build; npm audit (zero findings); production `/health`; Chromium desktop keyboard/hover and mobile-emulated tap, paid hints in solo and 1v1, per-player clue privacy, round reconnect, rich pack editing, and TXT/JSON exports. Local load passed with 8 rooms, 48 clients, and 240 acknowledged guesses.
- Known limitations: the built-in solo clue catalog is a public asset loaded by solo play. Multiplayer room state withholds the chosen answer and extra-clue text until their respective reveal, and private authored room clues are never in the public solo asset. Native mobile, manual screen-reader and Render staging checks are pending.
- Exact next step: run `npm run audit:clues -- --list-missing`, select the next ~100 uncatalogued entries with emphasis on General English Medium and underrepresented categories, add their primary/secondary pairs as a separate module and register it in `src/dictionary/riddles.js`. Run the audit and tests before committing and pushing that batch. Continue until the strict completeness gate passes, review clues across all four difficulties, rerun manual and automated release checks, then set stable 1.1.0. PR #5 covered this checkpoint and has since merged.

## v1.1 Precision and dictionary continuation

- Baseline: PR #5 merged at `1ec93d2` on `main`. The audit confirmed 2,102 entries, 299 complete clue pairs, and 1,803 missing pairs. Continued from that merge on `last-letter-v1.1`.
- Precision Guessing completed for all five modes and independently committed. Classic remains default. Server-validated position reveals are separate from letters and hints, appear on the shared boards where appropriate, and survive reconnect. Focused regression suite passed (66 total tests).
- Batch 4: authored and reviewed 98 existing entries, with emphasis on General English Medium and a selection across other categories and all four difficulties. Running total: 397/2,102 complete, 1,705 still missing both clues. The normalized answer list is unchanged, and no spelling fallbacks were added.
- Batch 5: completed 96 more original answers across General English and the themed categories. Running total: 493/2,102 complete, 1,609 missing. Passed the clue audit and 66 automated tests. Production Chromium also verified 320 px touch Solo (including rule persistence) and desktop Shared-board Precision with reconnect; the 48-client load run completed 240 guesses.
- Batch 6: recovered and reviewed 93 authored pairs from the interrupted workspace. Running total: 586/2,102 complete, 1,516 missing. The clue audit and all 66 automated tests passed.
- Batch 7: added 92 complete pairs across all 13 categories. Running total: 678/2,102 complete (32.25%), with 1,424 pairs missing. All entries without a pair use the category fallback.
- Batch 8: completed 103 additional pairs, including general vocabulary and entries from all 12 other categories. Running total: 781/2,102 complete (37.16%), with 1,321 pairs missing. The clue audit and focused catalog tests passed.
- Batch 9: added 100 original clue pairs across all 13 categories and all four difficulties. Running total: 881/2,102 complete (41.91%), with 1,221 pairs missing. The clue audit and focused catalog tests passed.
- Batch 10: added 106 original clue pairs. Running total: 987/2,102 complete (46.96%), with 1,115 pairs missing. The clue audit and focused catalog tests passed.
- Batch 11: added 106 original clue pairs and passed the clue audit and focused catalog tests. Running total: 1,093/2,102 complete (52.00%), with 1,009 pairs missing.
- Batch 12: added 104 original clue pairs. Running total: 1,197/2,102 complete (56.95%), with 905 pairs missing. The clue audit and focused catalog tests passed.

- Batch 13: added 103 reviewed clue pairs, emphasizing Geography and General English. Running total: 1,300/2,102 complete (61.85%), with 802 pairs missing. The standard audit and focused catalog tests passed.

- Batch 14: completed 100 additional original clue pairs. Running total: 1,400/2,102 complete (66.60%), with 702 pairs missing. The standard audit and focused catalog tests passed.

- Batch 15: completed 104 more original clue pairs. Running total: 1,504/2,102 complete (71.55%), with 598 pairs missing. The standard audit and focused catalog tests passed.

- Batch 16: completed 97 more original clue pairs. Running total: 1,601/2,102 complete (76.17%), with 501 pairs missing. The standard audit and focused catalog tests passed.

- Batch 17: completed all remaining Gaming, Anime and Manga, and Geography entries, adding 100 pairs. Running total: 1,701/2,102 complete (80.92%), with 401 pairs missing.

- Batch 18: added 100 reviewed pairs, completing Movies, TV Series, Animals, Food and Drinks, and Science and Technology. Running total: 1,801/2,102 complete (85.68%), with 301 pairs missing.

- Batch 19: wrote 99 pairs, completing Sports, Mythology, History, and Famous Characters. Running total: 1,900/2,102 complete (90.39%), with 202 pairs missing, all in General English.

- Batch 20: added 100 General English pairs, completing the remaining Medium and Hard entries. Running total: 2,000/2,102 complete (95.15%), with 102 Nightmare pairs missing.

- Batch 21: completed the final 102 original pairs. The strict clue audit passed with 2,102 primary riddles and 2,102 secondary clues (100% of the original catalog).

- Batch 22: added 96 unique answers with two complete clues each. Cricket and IPL each contribute 48 entries, 12 per difficulty. The categories use the existing Solo and host selectors, built-in rotation, Mixed Categories, and custom pack mixing.

### Current preview checkpoint

- Original catalog checkpoint `5c05d7f`. All 2,102 original answers are preserved with both clues. The expanded catalog contains 2,198 primary riddles and 2,198 secondary clues (100% coverage). The strict audit found zero missing pairs.
- Batch 22 passed 74 automated tests, including both new categories in each of the four online modes. Those tests cover category and difficulty, shared reading clues, answer secrecy, private paid clues, and solving. Production build and local `/health` passed. Chromium passed Cricket in 320 px touch-emulated Solo play and IPL in desktop Solo, including reading, the paid clue, and a correct answer. npm audit found zero vulnerabilities.
- Next: add Indian Cinema, Indian Cuisine, Indian Geography, Indian History, Indian Culture and Festivals, and Karnataka Special. Then add Football, Automobiles, and Computers and Programming. Continue in batches of roughly 100 unique, fully clued entries and preserve all four difficulty levels. The approximate dictionary target remains 3,000–3,500 entries, subject to clue quality.
- Continue on `last-letter-v1.1` using draft PR [#6](https://github.com/Dhanush0515/last-letter/pull/6). Retain `1.1.0-dev.0` until the remaining release requirements pass. Physical mobile, screen-reader, and Render staging checks remain pending.

## v1.2.0 development — The Party & Performance Update

- Baseline is the user-merged PR #6 at `a328b80`. Verified 2,198 unique answers with complete clue pairs, including Cricket and IPL. The v1.2 branch starts from this merge.
- Keyboard baseline. The client silently ignored guesses while waiting for an acknowledgement. The browser rebuilt the online board, input, keyboard and artwork on each accepted state. On loopback Chromium with an artificial 180 ms acknowledgement delay, one of five rapid desktop keypresses was sent, four were dropped and no key showed pending feedback. The lone underlying acknowledgement took 3.59 ms.
- Keyboard checkpoint. Online play keeps an ordered queue of up to eight additional letters with pending-key feedback. The server still confirms all reveals and life changes. Round transitions, turn changes, disconnects and failed acknowledgements clear obsolete input. Active play keeps the input, keyboard, riddle control and artwork mounted. Full-word text stays available if a pending or rejected submission prevents acceptance.
- Controlled Chromium rerun sent all five guesses in order with zero drops. Observed input-to-feedback-frame p95 was 11.60 ms across five presses, and underlying acknowledgement p95 was 36.36 ms before the artificial delay. Suppressing an acknowledgement produced a timeout message, cleared the queue and allowed a fresh guess. Shared-board Precision, reconnect and 320 px touch-emulated Solo also passed. These are local measurements from a small test run.
- Optional browser reproducer: run the production build on port 3104 and execute `node scripts/keyboard-smoke.mjs` with Playwright and Chromium available. Set `LAST_LETTER_PLAYWRIGHT_MODULE` and `LAST_LETTER_CHROMIUM` to use externally installed tooling. Pass `baseline` when comparing with the previous production build.
- Word rotation. The previous selector drew randomly from the pool on every round, excluding only the immediately previous answer. The new rotation tracks normalized answers and a cycle boundary per eligible filter, draws from the remaining answers, and reshuffles only after exhaustion. Overlapping filters prioritize unseen answers. Computer fallback consumes a draw only when a round uses it.
- Solo history survives reloads and restarts of the same browser profile. Settings includes a reset. Online history is private to each in-memory room and survives reconnects, host migration, and rematches. It ends when the room expires or the service restarts.
- Solo and online setup show the eligible count. The lobby warns when a pool is smaller than the match. A custom pack that has no matching entries at the selected difficulty visibly falls back to the built-in pool for that difficulty.
- Rotation validation passed 79 tests, including a deterministic 100-draw sequence and a real Socket.IO 10-round match plus two rounds after a rematch. Chromium verified Solo history across reload and reset. Production build, health, strict clue audit and the repeated delayed-ACK smoke passed. The repeated input run delivered all five letters with immediate visual frame p95 of 15.60 ms and underlying ACK p95 of 28.16 ms.
- Verified rotation commit `e1d3dbb` on the remote v1.2 branch and in open draft PR #7.
- Filters. Solo and host setup support one or many categories, grouped search, Select all, Clear all, exclusions, multiple difficulties and Mixed. The server validates selections and locks them during play. Legacy single-category settings still work. Setup counts the normalized eligible pool and blocks invalid empty selections. A saved private room pack publishes its eligible count without sending its entries to guests.
- Filter validation passed 81 tests, production build, health, the strict clue audit and npm audit. Desktop host and 320 px touch-emulated Solo filters passed in Chromium. The delayed-ACK run sent all five inputs with 9.90 ms visual frame p95 and 14.57 ms underlying acknowledgement p95 before the 180 ms artificial delay. The lost-ACK timeout and recovery passed.
- Performance and variety checkpoint. Reassigned 424 answers across five categories, primarily moving familiar objects and well-known titles into Easy or Medium. Revised eight primary clues. All 2,198 answers and both clue types remain. Difficulty totals changed from 551 Easy, 549 Medium, 549 Hard, and 549 Nightmare to 664 Easy, 670 Medium, 497 Hard, and 367 Nightmare.
- Validation passed 82 automated tests, strict clue audit, production build and health. Chromium passed 320 px touch-emulated Solo filters, desktop host filters, shared-board Precision, and reconnect. Local load with eight rooms and 48 clients completed 240 guesses at 21.28 ms acknowledgement p95. Render staging, physical mobile, and a manual screen-reader pass remain open.
- Streak scoring. Added opt-in Solo and host settings, per-player round streaks and single milestone bonuses of 50, 100 and 150 points. Streaks affect score and presentation only. All 84 automated tests passed, including an authoritative shared-board scoring check.
- Personal power-ups. Host limits from zero through three and approved type selection are server-validated. Players confirm private loadouts with Ready, carry unused inventory between rounds, and pick fresh on rematch. Each activation consumes one item and the round allowance only after validation. Shared and turn-based timers exclude personal Time Boost. Paid hints and manual guess accuracy retain their existing behavior.
- Power-up validation passed 87 tests, production build and local health. Desktop Shield, 320 px touch-emulated Free Letter, private controls, and subsequent physical-keyboard events passed in Chromium. Online tests covered loadout validation and privacy, reconnect, migration, one-use inventory, rematch reset, and independent deadline handling.
- Chaos. Added independent host limits and compatibility validation for all six modifiers. The server privately schedules distinct modifiers on distinct rounds and announces each during reading. Safety Net precedes Shield, Lucky Round applies a temporary equal effect with no inventory changes, and Double Trouble multiplies base points only.
- Chaos validation passed 93 tests, production build and health. Chromium confirmed both players saw the Safety Net announcement and retained desktop and touch power controls and keyboard input. Automated cases covered distinct scheduling, hidden future rounds, timed interaction, protection order, Lucky Round inventory, and streak scoring.
- Presets and Second Chance. Added editable Casual, Competitive and Hardcore shortcuts and retained Custom settings. Optional Second Chance accepts one final full-word submission with zero lives and no Precision reveals, within the existing round and turn deadlines. The offer survives reconnects, ends on resolution or timeout, and grants no extra action after a turn times out.
- Preset and Second Chance validation passed 96 tests, production build and health. Chromium passed all three desktop presets, editable Custom values and a 320 px touch-emulated final guess. Automated regressions covered individual deadline and scoring, shared-board privacy, a wrong final guess under Precision, and turn expiry.
- Room interactions. Added allowlisted emoji reactions and quick messages with a per-player budget that survives reconnect. Answer setters and completed individual boards cannot send during play. Eligible eliminated players can lock one private prediction when at least two competitors are active. Results show correct picks without awarding points.
- Interaction validation passed 98 automated tests, production build and health. Chromium passed 320 px touch-emulated predictions and quick messages, desktop solving, and the correct-prediction results. Automated checks covered room isolation, message validation, rate limits through reconnect, prediction privacy, and score independence.
- Regional dictionary batch. Added 112 unique answers with both clues across Indian Cinema, Kannada Cinema, Indian Cuisine, Indian Geography, Indian History, Indian Culture & Festivals, and Karnataka Special. Counts including shared memberships are 32, 20, 18, 19, 21, 19, and 19 respectively. Total canonical answers are 2,310, with 692 Easy, 698 Medium, 525 Hard, and 395 Nightmare. Mixed selection and custom mixing count a canonical answer once.
- Regional validation passed 101 tests, strict clue audit (2,310 complete pairs), production build and health. Chromium touch emulation solved the canonical Mysuru Palace answer using the alternate spelling Mysore Palace. Tests also covered category membership, exclusions and rotational deduplication.
- General interests batch. Added 96 canonical answers, 32 each in Football, Automobiles & Motorsport, and Computers & Programming. Category pools including shared memberships contain 40, 38, and 37 answers respectively. New total is 2,406 complete pairs, with 716 Easy, 722 Medium, 549 Hard, and 419 Nightmare.
- The batch passed 101 tests, strict clue audit, production build and health. Chromium passed desktop and touch-emulated filters, presets, Second Chance and social controls. The delayed-ACK run sent all five inputs in order with 10.10 ms visual frame p95 and 18.05 ms underlying acknowledgement p95 before the artificial delay. The lost-ACK retry passed.
- Fandom and everyday interests batch. Added 100 complete pairs in Marvel & DC, Brands & Logos, Pokemon, Everyday Objects, and Mythical Creatures. These pools have 26, 25, 21, 35, and 29 eligible answers across all difficulties, including shared memberships. Total canonical answers are 2,506, with 741 Easy, 747 Medium, 574 Hard, and 444 Nightmare. All 101 tests, the strict audit, and the production build passed.
- People, places and technology batch. Added 100 complete pairs in Music & Artists, Professions, Countries & Capitals, Celebrities, and Technology & Gadgets. Including memberships, the pools contain 20, 24, 123, 28, and 28 answers. Total canonical answers are 2,606, with 766 Easy, 772 Medium, 599 Hard, and 469 Nightmare. An exclusion removes only that membership, so a title can still be eligible through another selected category. All 101 tests and the strict audit passed.
- Internet and entertainment batch. Added 100 complete pairs in Gen Z Slang, Social Media, YouTubers & Streamers, Gaming Characters, and Popular TV & Netflix Shows. Including shared memberships, the pools contain 20, 20, 20, 25, and 30 answers respectively. Total canonical answers are 2,706, with 791 Easy, 797 Medium, 624 Hard, and 494 Nightmare. All 101 tests and the strict audit passed.
- Gaming slang, comics, and meme batch. Added 100 complete pairs. Gaming Slang, Superheroes & Villains, Indian Memes, Kannada Memes & Slang, and Cricket Memes & Nicknames have 20, 41, 21, 20, and 21 eligible answers including memberships. Total canonical answers are 2,806, with 816 Easy, 822 Medium, 649 Hard, and 519 Nightmare. All 101 tests and the strict clue audit passed.
- Creators, snacks, familiar things, emoji, and nostalgia batch. Added 100 fully clued entries. Including shared memberships, Indian Content Creators has 22 eligible answers, Fast Food & Snacks 28, Things Everyone Knows 28, Emoji Phrases 20, and Nostalgia & Childhood 24. All 35 approved new categories are selectable across the four difficulties. The catalog has 2,906 unique answers with both clues (100%), including all 2,102 originals, with 841 Easy, 847 Medium, 674 Hard, and 544 Nightmare. All 101 automated tests and the strict clue audit passed.
- Dictionary expansion still needs 7,094 complete answers. Expand the narrowest theme pools in independently audited batches and favor recognizable Easy and Medium entries. Keep normalized overlap as shared memberships.
- Clue delivery. The production Solo client now loads a 17.70 kB gzip answer-to-batch index plus one authored clue file of at most 11.65 kB gzip for its first round. The previous 2,506-answer build transferred a 212.91 kB gzip clue bundle at once. Chromium at 320 px verified that the online entry screen requests no clue batches, Solo setup requests none, and a built-in Solo round requests exactly one and accepts its validated alias. The production build, local health, 101 tests, and strict audit passed. The 180 ms acknowledgement-delay benchmark again delivered all five guesses, with 16.20 ms visual frame p95 and 27.03 ms underlying acknowledgement p95. A deliberately lost acknowledgement recovered visibly.
- Familiar answers batch. Added 100 complete pairs across five existing categories, with 50 Easy, 35 Medium, 10 Hard, and five Nightmare answers. Eligible pools are now 48 for Fast Food & Snacks, 55 for Everyday Objects, 40 for Emoji Phrases, 44 for Professions, and 143 for Countries & Capitals. Current tally is 3,006 answers with 3,006 primary riddles and 3,006 extra clues. All 2,102 originals remain playable. Across the whole catalog there are 891 Easy, 882 Medium, 684 Hard, and 549 Nightmare answers. The four new Socket.IO cases exercised Emoji Phrases in 1v1 and all three Party modes. All 105 tests, the strict audit, and production build passed.
- Current expansion balance is 6,994 complete entries short of the full v1.2 target. Prioritize the 18–22 answer pools, particularly Indian Cuisine, Indian Geography, Indian Culture & Festivals, Karnataka Special, and Kannada Cinema. Use `npm run audit:clues -- --strict --categories` after the next batch to check clue completeness and difficulty counts.
- Regional variety batch. Added 100 unique answers with complete pairs, including 75 Easy or Medium entries. Indian Cuisine has 43 eligible answers, Indian Geography 47, Indian Culture & Festivals 43, Karnataka Special 44, Kannada Cinema 40, and overlapping Indian Cinema 52. Current catalog has 3,106 answers with both clues (100%), including all 2,102 originals. Difficulty totals are 931 Easy, 917 Medium, 699 Hard, and 559 Nightmare. All 105 tests, the strict audit, and the production build passed. Local load covered eight rooms, 48 clients, and 240 guess acknowledgements with 17.08 ms p95.
- Next, expand the small internet, entertainment, and music pools using the same canonical registry and one lazy clue file per batch. The remaining target at this checkpoint is 6,894 pairs.
- Music, internet, and nostalgia batch. Added 100 unique answers with complete pairs, including 85 Easy or Medium entries. The Music & Artists, Gen Z Slang, Social Media, Gaming Slang, and Nostalgia & Childhood pools now contain 40, 40, 40, 40, and 44 eligible answers. The strict audit passes for 3,206 answers with 3,206 starting riddles and 3,206 secondary clues. Canonical difficulty distribution is 981 Easy, 952 Medium, 709 Hard, and 564 Nightmare.
- Remaining at this checkpoint are 6,794 pairs. Expand YouTubers & Streamers, Indian Content Creators, Kannada Memes & Slang, Indian Memes, and Cricket Memes & Nicknames next. Keep all additions in a separately loaded numbered clue batch.
- Creators and local internet culture batch. Added 100 complete pairs across YouTubers & Streamers, Indian Content Creators, Kannada Memes & Slang, Indian Memes, and Cricket Memes & Nicknames. These pools have 40, 42, 40, 41, and 41 eligible answers including existing memberships. The catalog totals 3,306 unique answers, 3,306 primary riddles, and 3,306 secondary clues. It has 1,031 Easy, 987 Medium, 719 Hard, and 569 Nightmare answers. The strict audit and nine focused dictionary and rotation tests passed.
- Remaining target is 6,694 complete pairs. Next, expand narrow pools for Pokemon, Brands & Logos, Nostalgia & Childhood, Technology & Gadgets, and Things Everyone Knows with familiar Easy and Medium entries. Keep standalone clue batches and run focused tests during content development.
- Familiar culture and gadgets batch. Added 100 unique pairs in Pokemon, Brands & Logos, Nostalgia & Childhood, Technology & Gadgets, and Things Everyone Knows. Eligible pools are 41, 48, 64, 48, and 50 respectively. There are now 3,406 unique answers with 3,406 starting riddles and 3,406 secondary clues (100% coverage), including all 2,102 original answers. Difficulty counts are 1,081 Easy, 1,022 Medium, 729 Hard, and 574 Nightmare.
- Next, deepen Indian History, Indian Cinema, Marvel & DC, Mythical Creatures, and Gaming Characters. There are 6,594 clue pairs left to add. Keep the standalone numbered clue files and run `npm run audit:clues -- --strict --categories` plus the focused dictionary, clue audit, and word history tests after the next batch.
- History and storytelling batch. Added 100 complete pairs to Indian History, Indian Cinema, Marvel & DC, Mythical Creatures, and Gaming Characters. These pools now contain 41, 72, 46, 50, and 46 eligible answers respectively. The catalog has 3,506 unique answers and 7,012 genuine clues (100% coverage), preserving all 2,102 originals and both Cricket and IPL. Difficulty counts are 1,131 Easy, 1,057 Medium, 739 Hard, and 579 Nightmare.

## v1.2.0 release preparation

- The first release review used the 3,506-answer catalog from PR #7, with 7,012 authored clues. The revised release results are below. The 10,000-answer expansion is deferred to a future dictionary update.
- PR #7 was already merged at `df55d88`. The release version and documentation use a follow-up branch from that merge.
- All 105 automated tests passed, covering Solo, 1v1 and all three Party modes, word rotation, power-ups, Chaos, and Second Chance. The strict clue audit, production build, local `/health`, and dependency audit passed.
- Chromium passed desktop and touch-emulated layout checks at 1,280 px and 320 px. With 180 ms added acknowledgement latency all five rapid keys were delivered in order. Feedback p95 was 13.30 ms, and underlying acknowledgement p95 was 11.32 ms before the artificial delay. Lost-acknowledgement recovery and Solo history across reload and reset passed.
- Render staging over HTTPS and WebSocket, physical mobile checks, and a manual screen-reader pass remain pending before public release.

## Revised release scope

- Target exactly 4,000 canonical answers and 8,000 authored clues. The new audit baseline was 3,506 answers. PR #8 returns to draft during the expansion.
- Expand television, music, social media, gaming slang and emoji pools. The catalog now contains 3,606 unique answers and 7,212 authored clues. The strict audit and nine focused tests passed.
- Expand Kannada, Karnataka, Indian history and snack pools. The catalog now contains 3,706 unique answers and 7,412 authored clues. The strict audit and nine focused tests passed.
- Expand creator, internet slang, Indian meme and childhood pools. The catalog now contains 3,806 unique answers and 7,612 authored clues. The strict audit and nine focused tests passed.
- Expand cricket culture, games, Indian cinema and everyday knowledge pools. The catalog now contains 3,906 unique answers and 7,812 authored clues. The strict audit and nine focused tests passed.
- Complete the 4,000-answer release catalog. The catalog now contains 4,000 unique answers and 8,000 authored clues. The strict audit and nine focused tests passed.

### Final v1.2.0 catalog

The five release batches added 494 canonical answers and 988 clues. The strict audit counts 4,000 primary riddles and 4,000 secondary clues, with zero missing. All 2,102 original answers and all 35 additional categories remain. Difficulty totals are 1,378 Easy, 1,230 Medium, 788 Hard, and 604 Nightmare. Of the 494 additions, 420 (85.0%) are Easy or Medium.

| Priority pool | Eligible answers |
| --- | ---: |
| Gen Z Slang | 74 |
| Indian Memes | 61 |
| Kannada Memes & Slang | 60 |
| Cricket Memes & Nicknames | 61 |
| YouTubers & Streamers | 60 |
| Indian Content Creators | 62 |
| Gaming Characters | 66 |
| Gaming Slang | 60 |
| Social Media | 60 |
| Music & Artists | 60 |
| Popular TV & Netflix Shows | 50 |
| Indian Cinema | 92 |
| Kannada Cinema | 60 |
| Karnataka Special | 64 |
| Indian History | 61 |
| Fast Food & Snacks | 68 |
| Nostalgia & Childhood | 84 |
| Things Everyone Knows | 70 |
| Emoji Phrases | 60 |

Run `npm run audit:clues -- --strict --categories` for all pools and their difficulty counts. Pool sizes include shared memberships. Mixed counts each canonical answer once.

Final local validation passed all 105 automated tests, including all five modes, online rotation and rematches, power-up consumption, distinct Chaos scheduling, Second Chance and traditional play. The strict audit, production build, local `/health` and dependency audit passed. Chromium checks covered 320 px touch and 1,280 px desktop layouts, filtered pools, Solo reload and reset, private power-up loadouts, a Chaos announcement and Second Chance. Five rapid keypresses were delivered in order with a simulated 180 ms acknowledgement delay and recovered after an intentionally lost acknowledgement. Feedback p95 was 11.30 ms and underlying acknowledgement p95 was 15.87 ms. The browser requested one selected clue batch in Solo and none on online entry.

## v1.2.2 dictionary expansion (development)

- Baseline `7093791` includes the merged v1.2.1 lobby hotfix and 4,000 canonical answers with 8,000 clues. The target is exactly 7,000 answers and 14,000 clues. Release versioning remains pending until that target and all release checks pass.
- Batch 41 added 160 pairs across familiar objects, professions, gadgets, brands, Pokémon, Indian cuisine, automobiles, and emoji phrases. The catalog now has 4,160 answers, 4,160 primary riddles, and 4,160 secondary clues. Difficulty totals are 1,458 Easy, 1,286 Medium, 804 Hard, and 612 Nightmare. Updated eligible pools are Everyday Objects 75, Professions 64, Technology & Gadgets 68, Brands & Logos 68, Pokemon 61, Indian Cuisine 63, Automobiles & Motorsport 78, Emoji Phrases 80. The strict clue audit and all nine focused tests passed. 2,840 answers remain.
- Batch 42 added 160 pairs across gaming slang, creators, social media, childhood, Gen Z slang, comics, and television. The catalog now has 4,320 answers, 4,320 primary riddles, and 4,320 secondary clues. Difficulty totals are 1,538 Easy, 1,342 Medium, 820 Hard, and 620 Nightmare. Updated eligible pools are Gaming Slang 80, YouTubers & Streamers 80, Social Media 80, Nostalgia & Childhood 104, Gen Z Slang 94, Marvel & DC 66, Superheroes & Villains 61, Popular TV & Netflix Shows 70. The strict clue audit and all nine focused tests passed. 2,680 answers remain.
- Batch 43 added 160 pairs across Indian geography, Karnataka, Indian and Kannada cinema, football, cricket, IPL, and Indian festivals. The catalog now has 4,480 answers, 4,480 primary riddles, and 4,480 secondary clues. Difficulty totals are 1,618 Easy, 1,398 Medium, 836 Hard, and 628 Nightmare. Updated eligible pools are Indian Geography 67, Karnataka Special 84, Indian Cinema 112, Kannada Cinema 80, Football 80, Cricket 68, IPL 68, Indian Culture & Festivals 83. The strict clue audit and all nine focused tests passed. 2,520 answers remain.
