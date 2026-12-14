# Last Letter v1.1.0 development checklist

- [x] Preserve the v1.0.0 release and the existing reading phase.
- [x] Implement the paid hint choice, rich custom pack compatibility, and validated player-selected riddles.
- [x] Implement and test Precision Guessing in Solo, 1v1, and all three Party modes.
- [x] Keep all 2,102 built-in answers and audit submitted clue pairs.
- [ ] Write and review the remaining 905 clue pairs for the original dictionary. Current coverage is 1,197/2,102 (56.95%). Run `npm run audit:clues -- --require-complete`.
- [ ] Add Cricket and IPL, the six remaining India-focused categories, then Football, Automobiles, and Computers and Programming. Check complete clue pairs, normalized uniqueness, all four difficulties, Mixed Categories, and rotation and pack mixing.
- [ ] Repeat the full automated, production browser, and multiplayer regression checks against the release candidate.
- [ ] Set the stable version to 1.1.0 after clue completeness and required regression checks pass.
- [ ] Validate a real Render staging match over HTTPS and WebSocket.
- [ ] Test on physical mobile hardware and with a manual screen-reader pass.
- [ ] Review and approve the merge, tag, and public deployment.

See [PROGRESS.md](PROGRESS.md) for checkpoints and [deployment and rollback instructions](README.md#deployment-and-rollback). The v1.0 public deployment is unchanged.
