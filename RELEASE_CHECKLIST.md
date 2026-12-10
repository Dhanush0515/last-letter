# v0.9 release checklist

- [x] Verify the GitHub base and preserve the v0.6 checkpoint.
- [x] Run existing and new automated tests and check runtime and build dependencies.
- [x] Build and serve production assets with the Render entry point and assigned port. Check `/health` and graceful shutdown.
- [x] Verify local multiplayer load and key browser flows from 320 to 1920 px.
- [x] Audit dictionary spellings, formatting, duplicate keys, categories, and playable masks.
- [ ] Confirm GitHub Actions runs on the pushed draft PR.
- [ ] Validate a Render staging deployment with its HTTPS origin, proxy behavior, assigned port, WebSocket upgrade, and a real multiplayer match.
- [ ] Complete a manual pass with VoiceOver or TalkBack and a physical mobile device before the v1.0 tag.

See [PROGRESS.md](PROGRESS.md) for local results. Rooms are process-local, and browser preferences and records stay on their originating browser.
