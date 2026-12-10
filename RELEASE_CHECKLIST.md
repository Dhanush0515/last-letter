# Last Letter v1.0.0 release

## Automated and local verification

- [x] Verify the branch contains RC commit `157a45d` and use the existing release PR.
- [x] Confirm package, lockfile, and visible version match at 1.0.0.
- [ ] Confirm the test suite, dictionary checks, production build, and npm audit pass.
- [ ] Confirm local production health, metadata, assets, and solo and multiplayer smoke tests pass.
- [ ] Confirm GitHub Actions passes on the release head.

## Manual release checks

- [ ] Validate the Render Blueprint in staging, including HTTPS, the public preview URL, the assigned port, proxy behavior, WebSocket upgrade, and a real multiplayer match.
- [ ] Play on a physical mobile device and do a manual screen-reader pass with VoiceOver or TalkBack.
- [ ] Review staging results and approve the merge, tag, and public deployment.

See [deployment and rollback instructions](README.md#deployment-and-rollback).
