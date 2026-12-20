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
