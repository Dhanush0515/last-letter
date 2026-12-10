# Last Letter

Last Letter v0.9 is a retro arcade Hangman game. Play solo, invite a friend to 1v1, or start a Party room for up to six players. The 13 themed categories contain 2,102 distinct words and titles across four difficulties. Mixed Categories draws from all themed categories.

## Local development

Use Node.js 22.12+ or Node.js 20.19+ from the Node 20 release line.

```sh
npm ci
npm run dev
npm test
npm run build
npm start
```

Stop the developer server before running `npm start` on the same port. Both commands use `PORT` or default to 3000. The dev server combines Vite and Socket.IO on the same origin. The production server serves `dist/` and the Socket.IO endpoint; `GET /health` returns readiness. Checks use Node's test runner and real Socket.IO clients with a controlled clock.

## Solo

Choose a word pack, difficulty, 4–10 lives, and an optional timer. Click or type a letter to reveal every occurrence. Spaces, punctuation, and digits start visible. Incorrect letter and full-word guesses cost one life each. Repeated guesses are free. Full-word guesses ignore punctuation, spaces, and case.

You can use one hint per round while you have at least two lives. It reveals a random hidden letter for one life. Results show elapsed time, accuracy across unique accepted guesses, and remaining lives. Hints are excluded from accuracy. Replay keeps your settings and draws a different word.

## Online rooms

Choose a guest name and pixel avatar. Create a room or join using an invitation link or six-letter code. Rooms are unlisted; anyone with the code can join the lobby until it fills or the match starts. The host configures the mode, word pack, difficulty, lives, timer, 1/3/5/10 rounds, word source, and hints. Saving changed settings resets readiness. All players must be connected and ready to start. The host can remove players in the lobby and advance or replay a completed round or match. Players who disconnect can resume in the same browser tab for 90 seconds. Refresh or a browser-created duplicate tab uses the current tab session when available. A successful connection transfer revokes the prior credential. When the host disconnects, the first connected player takes over.

- **1v1** gives both players independent boards. With computer words both solve the same word. With player words each person submits the other's word.
- **Independent race** gives two to six players the same secret and separate boards. Other players see progress counts and lives without seeing guesses or letters.
- **Turn-based** gives players one shared board. A valid action advances the turn. A connected player has 15 seconds to act before losing a life and passing the turn. Disconnected and eliminated players are skipped.
- **Shared-board race** lets eligible players guess simultaneously on one board. The server credits the first accepted reveal.

In Party games with player-selected words, the setter rotates and spectates their own round. Any missing submissions at the 60-second deadline use a computer word. Hints are optional, cost one life, and are available once per player per round while they have at least two lives. In the shared modes, everyone sees the hint and it awards no points. The server reveals answers in the round results only. Online rounds with the timer off have a 15-minute safety deadline.

## Scoring

| Independent round component | Points |
| --- | ---: |
| Solve the word | 400 |
| Remaining lives | 250 × remaining lives ÷ starting lives |
| Accuracy | 200 × correct accepted guesses ÷ accepted guesses |
| Speed on a solve | 150 × max(0, 1 − elapsed seconds ÷ speed window) |

The speed window is the selected timer, or 90 seconds for untimed rounds. The server rounds the total once, for a maximum of 1,000. Repeated guesses and hints are excluded from guess accuracy. A player who forfeits an unfinished independent round scores zero.

Independent round standings put finishers first, then sort by points and faster completion. Shared modes award 100 points for each distinct letter newly revealed by a correct guess, plus 300 for a correct full-word guess. The same letter cannot award points twice. Match standings sum round points and ties share a place. The final podium reflects match standings.

## Deployment

The Blueprint defines one free Render Web Service. The build command installs locked dependencies and builds Vite. The start command runs `node server/index.js` directly so Render can signal the server for graceful shutdown. The server requires a production build and listens on Render's assigned `PORT`. `/health` returns a JSON health response. Startup and shutdown logs contain event names, safe status fields, and no player data or invitations.

The Socket.IO endpoint accepts its same origin, Render's `RENDER_EXTERNAL_URL`, and exact origins listed in optional comma-separated `ARCADE_ORIGINS`. Add custom HTTPS domains there when using a reverse proxy. Address limits use the socket peer by default. If your trusted ingress overwrites or reliably appends the client-address chain, set `TRUST_PROXY_HOPS` to the verified number of proxy hops and keep the service behind that ingress. Without that setting, clients behind a shared proxy or NAT share room-creation and join budgets.

Use one service instance. Rooms and session identifiers are in memory and are lost on process restart or service spin-down. Empty rooms expire after the reconnect window and inactive rooms after 30 minutes. Free Render services may sleep and take time to wake.

## Structure

- `src/round.js`, `src/words.js`, and `src/art.js` contain solo rules, built-in word packs, and the original Hangman art.
- `server/rooms.js` owns membership, host permissions, and the public Socket.IO views. `server/match.js` owns round rules and scoring.
- `src/online.js` renders online screens and sends moves to the server. `src/avatars.js` draws the original pixel avatars.

The bundled Press Start 2P font is distributed under the [SIL Open Font License](src/fonts/OFL.txt).

The dictionary combines curated themed lists and selected Princeton WordNet headwords. Difficulty considers familiarity, spelling patterns, and uncommon letters. See the [WordNet license](public/licenses/WORDNET.txt).

## Custom word packs

Open **Word packs** from the main menu to create, edit, rename, delete, import, or export personal packs. TXT files use one answer per line. JSON accepts an array of answers or an object with `name` and `words`. Packs contain 2–80 distinct entries of up to 60 characters. Imports are limited to 12 KB.

Select a pack in solo setup or as a private room host. A pack can replace the built-in category or mix with the configured difficulty. Custom entries are available at all difficulties. A room retains its server-side copy through host migration. Guests receive the pack name and count, with answers revealed only in the round results.

**Characters** lets you preview and select eight original Hangman sprites. Your choice is saved on this browser and appears in multiplayer independently of your guest avatar.

## Player settings and records

Display, volume, optional music, guest profile, and Hangman character choices stay in this browser. Synthesized effects and music start after a keyboard or pointer interaction. CRT scanlines and reduced motion are configurable, and the game also respects the operating system's reduced-motion setting.

Player Records tracks finished solo rounds and online matches, including wins, losses, weighted guess accuracy, best score, fastest solve, and current and best solo win streaks. An online match records its cumulative score and counts first-place ties as wins. Unfinished games are excluded. The latest 20 games and 15 local achievements cover solo streaks, difficulty, speed, word packs, multiplayer wins, Party modes, and six-player rooms.

## Release checks

Run `npm test` for solo regressions, room lifecycle, all four online modes, secret-answer handling, word-pack validation, character synchronization, and local record calculations. Run `npm run build` and `npm start` to exercise the same static bundle and Node entry point used by Render. With that process running, `curl -fsS http://127.0.0.1:3000/health` should return `{"ok":true}`.

Run `npm run test:load` for eight concurrent rooms and 48 WebSocket clients on an ephemeral loopback port. See the [release checklist](RELEASE_CHECKLIST.md) and [changelog](CHANGELOG.md).
