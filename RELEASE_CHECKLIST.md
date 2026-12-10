# Last Letter v1.1.0 development checklist

- [x] Preserve the v1.0.0 release and the existing reading phase.
- [x] Implement the paid hint choice, rich custom pack compatibility, and validated player-selected riddles.
- [x] Keep all 2,102 built-in answers and audit submitted clue pairs.
- [ ] Write, review, and validate both clues for every entry. Current coverage: 299/2,102. Run `npm run audit:clues -- --require-complete`.
- [ ] Set the stable version to 1.1.0 after the completeness gate passes.
- [ ] Repeat the full production browser and multiplayer checks after completing the dictionary.
- [ ] Validate a real Render staging match over HTTPS and WebSocket.
- [ ] Test on physical mobile hardware and with a manual screen-reader pass.
- [ ] Review and approve the merge, tag, and public deployment.

See [PROGRESS.md](PROGRESS.md) for checkpoints and [deployment and rollback instructions](README.md#deployment-and-rollback). The v1.0 public deployment is unchanged.
