# Changelog

## 1.0.0

- Added original pixel-art branding, a favicon, descriptive screen titles, and a social sharing image with deployment-aware URLs.
- Published in-game privacy information and documented controls, temporary room data, browser-local records, Render deployment, and rollback.
- Retained all five gameplay modes, 2,102 dictionary entries, and the multiplayer safeguards from the release candidate.

## 0.9.0 — Release candidate

- Verified Socket.IO browser origins, rotated reconnect credentials, and rejected stale actions and duplicate normalized guest names within a room. Added request and allocation bounds and updated the WebSocket dependency.
- Standardized server deadlines, finished rounds when setters or eligible guessing players leave, and added a 15-minute safety deadline for online rounds using Timer Off.
- Deferred the online bundle and stopped rebuilding room snapshots while rooms are idle.
- Fixed contrast, keyboard focus, word-board labels, responsive layouts, and handling of unavailable browser storage.
- Audited all 2,102 answers and corrected selected titles and difficulty placements.
- Added automated test/build CI, graceful shutdown, and bounded local load checks.
