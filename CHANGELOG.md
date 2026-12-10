# Changelog

## 0.9.0 — Release candidate

- Verified Socket.IO browser origins, rotated reconnect credentials, and rejected stale actions and duplicate normalized guest names within a room. Added request and allocation bounds and updated the WebSocket dependency.
- Standardized server deadlines, finished rounds when setters or eligible guessing players leave, and added a 15-minute safety deadline for online rounds using Timer Off.
- Deferred the online bundle and stopped rebuilding room snapshots while rooms are idle.
- Fixed contrast, keyboard focus, word-board labels, responsive layouts, and handling of unavailable browser storage.
- Audited all 2,102 answers and corrected selected titles and difficulty placements.
- Added automated test/build CI, graceful shutdown, and bounded local load checks.
