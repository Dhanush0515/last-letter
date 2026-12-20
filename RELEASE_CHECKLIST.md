# Last Letter v1.2.0 development checklist

## Performance and variety checkpoint

- [x] Reproduce and fix dropped keyboard inputs and validate pending feedback with delayed and lost acknowledgements.
- [x] Verify persistent Solo rotation, room-level online rotation and rematches.
- [x] Validate multi-category and multi-difficulty selection and eligible counts.
- [x] Rebalance familiar answers and validate the production preview.
- [ ] Verify the checkpoint on Render staging, physical mobile devices, and a screen reader before any public release.

## Full update

- [x] Add editable presets and optional streak scoring.
- [x] Implement single-use personal loadouts and independently scheduled Chaos modifiers.
- [x] Implement second chance, preset reactions and messages, and spectator predictions.
- [x] Add all 35 approved categories with selectable pools across all four difficulties.
- [ ] Reach 10,000 uniquely identified answers with complete, genuine clues.
- [ ] Run full release validation and review approval for release actions.

## Prior v1.1 content gates

- [x] Preserve the v1.0.0 release and the existing reading phase.
- [x] Implement the paid hint choice, rich custom pack compatibility, and validated player-selected riddles.
- [x] Implement and test Precision Guessing in Solo, 1v1, and all three Party modes.
- [x] Keep all 2,102 built-in answers and audit submitted clue pairs.
- [x] Complete the original clue catalog. The strict clue audit passed with 2,102/2,102 original answers and 2,198/2,198 answers overall.
- [x] Add Cricket and IPL, with 48 complete answers per category and coverage across all five game modes.
- [x] Carry the preceding category expansion into the full v1.2 plan.
- [ ] Repeat the full automated, production browser, and multiplayer regression checks against the release candidate.
- [ ] Validate a real Render staging match over HTTPS and WebSocket.
- [ ] Test on physical mobile hardware and with a manual screen-reader pass.
- [ ] Review and approve the merge, tag, and public deployment.

See [PROGRESS.md](PROGRESS.md) for checkpoints and [deployment and rollback instructions](README.md#deployment-and-rollback). The v1.0 public deployment is unchanged.
