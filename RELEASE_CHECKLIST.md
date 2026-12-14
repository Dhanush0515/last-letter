# Last Letter v1.1.0 development checklist

- [x] Preserve the v1.0.0 release and the existing reading phase.
- [x] Implement the paid hint choice, rich custom pack compatibility, and validated player-selected riddles.
- [x] Implement and test Precision Guessing in Solo, 1v1, and all three Party modes.
- [x] Keep all 2,102 built-in answers and audit submitted clue pairs.
- [x] Complete the original clue catalog. The strict clue audit passed with 2,102/2,102 original answers and 2,198/2,198 answers overall.
- [x] Add Cricket and IPL, with 48 complete answers per category and coverage across all five game modes.
- [ ] Add the six remaining India-focused categories, then Football, Automobiles, and Computers and Programming. Check complete clue pairs, normalized uniqueness, all four difficulties, Mixed Categories, and rotation and pack mixing.
- [ ] Repeat the full automated, production browser, and multiplayer regression checks against the release candidate.
- [ ] Set the stable version to 1.1.0 after clue completeness and required regression checks pass.
- [ ] Validate a real Render staging match over HTTPS and WebSocket.
- [ ] Test on physical mobile hardware and with a manual screen-reader pass.
- [ ] Review and approve the merge, tag, and public deployment.

See [PROGRESS.md](PROGRESS.md) for checkpoints and [deployment and rollback instructions](README.md#deployment-and-rollback). The v1.0 public deployment is unchanged.
