# Last Letter v1.2.0 release checklist

## Release scope

- [x] Keep the 4,000-answer catalog with 4,000 primary riddles and 4,000 secondary clues, including all 2,102 original answers.
- [x] Preserve all five game modes, the 35 added categories, and the existing party and performance systems.
- [x] Set the application and package versions to 1.2.0.

The 10,000-answer expansion is deferred to a future dictionary update.

## Verification

- [x] Pass the full automated regression suite, including keyboard processing, rotation, power-ups, Chaos, and Second Chance.
- [x] Pass the strict clue audit, production build, and local health check.
- [x] Verify desktop and touch-emulated mobile layouts in Chromium.

GitHub Actions on Node 22 and 24 must pass before the release pull request is marked ready for review.

## Before public release

- [ ] Play a real match on Render staging over HTTPS and WebSocket, including reconnect.
- [ ] Run physical mobile checks for tap targets, on-screen keyboard and riddle revisits.
- [ ] Run a manual screen-reader pass for reading, play and results.
- [ ] Review the release PR and approve merge, tagging and deployment.

See the [progress log](PROGRESS.md) and [deployment and rollback instructions](README.md#deployment-and-rollback).
