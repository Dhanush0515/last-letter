# Last Letter

Last Letter is a retro arcade Hangman game. Play solo, invite a friend to 1v1, or start a Party room for up to six players. The 50 themed categories contain 3,706 distinct words and titles across four difficulties. Mixed Categories draws from all themed categories.

The Party & Performance Update (v1.2.0 in preparation) includes 7,412 authored clues. The 10,000-answer expansion is planned for a future dictionary update. All 3,706 answers, including all 2,102 original answers, have an authored starting riddle and a secondary clue. See [PROGRESS.md](PROGRESS.md) for the current checkpoint.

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

## Controls and solo play

Choose categories, difficulties, a word pack, 4–10 lives, and an optional timer. Type A–Z on a physical keyboard or click or tap the on-screen letters. To guess the full answer, type it into the guess field and press Enter or select **Guess**. Spaces, punctuation, and digits start visible. Incorrect letter and full-word guesses cost one life each. Repeated guesses are free. Full-word guesses ignore punctuation, spaces, case, and diacritics. Use Tab and Shift+Tab to move between controls and Enter or Space to activate a focused button.

You can spend one life per round to reveal a random hidden letter or an available extra clue. Either choice consumes the same allowance, and both require at least two lives. Results show elapsed time, accuracy across unique accepted guesses, and remaining lives. Hints are excluded from accuracy. Replay keeps your settings. Solo draws from unused eligible answers and remembers them in this browser until the pool cycles. Use **Reset solo word history** in Settings to clear the draw history.

## Categories

Choose General English, Gaming, Anime and Manga, Movies, Geography, TV Series, Animals, Food and Drinks, Science and Technology, Sports, Mythology, History, Famous Characters, Cricket, or IPL. Each category supports Easy, Medium, Hard, and Nightmare. Cricket and IPL each have 48 answers, with 12 per difficulty. Cricket covers the rules, grounds, players, and traditions of the wider sport. IPL focuses on franchises, players, awards, auction rules, and moments from Indian Premier League seasons. The regional group includes Indian Cinema, Kannada Cinema, Indian Cuisine, Indian Geography, Indian History, Indian Culture & Festivals, and Karnataka Special. Special interests include Football, Automobiles & Motorsport, Computers & Programming, Brands & Logos, and Everyday Objects. The fiction group includes Marvel & DC, Pokemon, and Mythical Creatures. Other packs cover Music & Artists, Professions, Countries & Capitals, Celebrities, and Technology & Gadgets. The internet group includes Gen Z Slang, Social Media, YouTubers & Streamers, Gaming Characters, and Popular TV & Netflix Shows. Other new packs cover Gaming Slang, Superheroes & Villains, Indian Memes, Kannada Memes & Slang, and Cricket Memes & Nicknames. The remaining groups cover Indian Content Creators, Fast Food & Snacks, Things Everyone Knows, Emoji Phrases, and Nostalgia & Childhood. An answer can belong to more than one category and counts once in a combined pool. When available, common spelling aliases work as full-word guesses while the canonical title stays on the board.

## Full-word guessing

**Classic** is the default. A wrong full-word guess costs one life and leaves the board unchanged. In **Precision**, a wrong guess of the same normalized length also reveals letters in the exact matching positions. Punctuation, case, spaces, and diacritics are normalized the same way as for solving the answer. A wrong guess of a different length still costs one life.

Precision reveals are highlighted and leave the letter keys available. Guessing a letter normally, or revealing it with the paid hint, still reveals every occurrence. A repeated normalized guess is free. Position reveals earn no points, and the full-word guess counts as incorrect for accuracy. Shared-board and turn-based games make the positions visible to everyone. Solo saves this setting locally, and the online host can change it in the lobby before a match.

## Online rooms

Choose a guest name and pixel avatar. Create a room or join using an invitation link or six-letter code. Rooms are unlisted; anyone with the code can join the lobby until it fills or the match starts. The host configures the mode, word pack, difficulty, lives, timer, 1/3/5/10 rounds, word source, and hints. Saving changed settings resets readiness. All players must be connected and ready to start. The host can remove players in the lobby and advance or replay a completed round or match. Players who disconnect can resume in the same browser tab for 90 seconds. Refresh or a browser-created duplicate tab uses the current tab session when available. A successful connection transfer revokes the prior credential. When the host disconnects, the first connected player takes over.

- **1v1** gives both players independent boards. With computer words both solve the same word. With player words each person submits the other's word.
- **Independent race** gives two to six players the same secret and separate boards. Other players see progress counts and lives without seeing guesses or letters.
- **Turn-based** gives players one shared board. A valid action advances the turn. A connected player has 15 seconds to act before losing a life and passing the turn. Disconnected and eliminated players are skipped.
- **Shared-board race** lets eligible players guess simultaneously on one board. The server credits the first accepted reveal.

In Party games with player-selected words, the setter rotates and spectates their own round. Any missing submissions at the 60-second deadline use a computer word. Hosts can disable hints. Each eligible player may spend one life on an available extra clue or a letter reveal. In shared modes, revealed letters are visible to everyone and award no points. A purchased extra clue stays private to its buyer and remains visible to them on reconnect. The server reveals answers in the round results only. Online rounds with the timer off have a 15-minute safety deadline.

## Word rotation

Solo and online setup support searchable category groups, Select all, Clear all, and explicit exclusions. Choose one or more difficulties, or use Mixed to select all four. Setup shows how many distinct answers are eligible. Custom pack mixing applies the category filters to the built-in portion and the difficulty filters to both portions. Computer-selected rounds draw without replacement from that pool, then reshuffle on exhaustion. The next cycle avoids using the last answer immediately when the pool has alternatives. Overlapping filters prioritize answers the player or room has yet to see. The host sees a warning when the pool is smaller than the number of rounds.

Solo history is stored in this browser profile. Online history is held by the server for the lifetime of the room, including rematches, reconnects, and host migration. A server restart or room expiry clears online history.

## Reactions and predictions

Online players can send preset emoji reactions and quick messages within their room. A room member can send three in six seconds. Players who submitted the answer or already solved their individual board wait until results to send again. Reaction sounds and motion have independent controls in Settings.

An eliminated player can predict the winner when at least two active competitors remain. Each spectator gets one private prediction per round. Results show correct picks, including a pick for a tied winner. Predictions never change competitive scores.

## Presets and Second Chance

Casual, Competitive, and Hardcore fill in the host’s lobby settings. Edit any field before saving. Custom uses the current settings as entered. Casual enables optional perks including a three-slot loadout, while Competitive and Hardcore default to power-ups and Chaos off.

Second Chance offers one full-word attempt after an accepted incorrect guess costs the player their last life. It lasts up to eight seconds and ends by the existing round deadline. A turn-based attempt also ends by the current turn deadline. Missing a whole turn offers no extra decision time. The final attempt uses zero lives for scoring and grants no partial reveals. Letter guesses, hints, and power-ups are unavailable during it.

## Personal power-ups

Online hosts can allow up to three single-use power-ups per player and choose which types are offered. Each player confirms their own loadout before the match. Unused powers carry into later rounds, and each player can activate at most one per round. A rematch with power-ups returns to loadout selection. Other players receive remaining counts only.

- **Extra Life** restores one missing life up to the round’s starting total.
- **Time Boost** adds 15 seconds to the activating player’s timer in timed 1v1 or Independent Race. Shared boards and untimed matches leave it unavailable.
- **Free Letter** reveals one letter’s occurrences without awarding points or spending a paid hint.
- **Shield** prevents one life loss from an accepted wrong guess. It expires when the round ends and still counts as spent.

## Chaos modifiers

Hosts can schedule up to three distinct modifiers, independently of personal power-ups. The server assigns each one to a different round and announces it during the reading phase. Each selected modifier occurs once in a normally completed match.

- **Extra Life** adds one to every player’s starting and maximum lives, up to ten. Personal Extra Life can restore a missing life within that round’s cap.
- **Time Rush** cuts the timer by 25%, with a 30-second minimum. A personal Time Boost can add 15 seconds once to a compatible individual board.
- **Safety Net** protects each player from one wrong guess. When a personal Shield is also active, Safety Net is used first.
- **Head Start** reveals one letter. Free Letter later draws from letters with at least one hidden occurrence.
- **Double Trouble** doubles base round points and adds any earned streak bonuses once.
- **Lucky Round** applies one compatible host-approved effect equally to all players without changing inventory. It requires an enabled power-up pool with at least one compatible effect.

Head Start and a Lucky Round that can reveal a letter require eligible answers with at least two distinct letters.

## Scoring

Streak scoring is optional in Solo and online host settings. Consecutive manual letters that reveal at least one position award 50, 100, and 150 bonus points at 3, 5, and 7 guesses. Each threshold pays once per player per round. An accepted incorrect guess resets the active streak. Repeats, full-word solves, hints, and other automatic reveals never increase it.

| Independent round component | Points |
| --- | ---: |
| Solve the word | 400 |
| Remaining lives | 250 × remaining lives ÷ starting lives |
| Accuracy | 200 × correct accepted guesses ÷ accepted guesses |
| Speed on a solve | 150 × max(0, 1 − elapsed seconds ÷ speed window) |

The speed window is the selected timer, or 90 seconds for untimed rounds. The server rounds the total once, for a maximum of 1,000. Repeated guesses and hints are excluded from guess accuracy. A player who forfeits an unfinished independent round scores zero.

Independent round standings put finishers first, then sort by points and faster completion. Shared modes award 100 points for each distinct letter newly revealed by a correct guess, plus 300 for a correct full-word guess. The same letter cannot award points twice. Match standings sum round points and ties share a place. The final podium reflects match standings.

## Deployment and rollback

The [Render Blueprint](render.yaml) defines one free Node Web Service. It installs locked dependencies with `npm ci --include=dev`, runs `npm run build`, and starts `node server/index.js` on Render's assigned `PORT`. It uses Node 24.22.3 and checks `/health`. The server refuses to start if the production frontend is missing.

1. In Render, apply the Blueprint to the intended repository and branch, or configure a single staging Web Service with the same settings. Turn off automatic deploys if you want to promote a specific commit manually.
2. Deploy the release commit to staging. Confirm `GET /health` returns `{"ok":true}`, the home page and social image load over HTTPS, and two separate browser sessions can join a room, play a round, and reconnect. In the browser network panel, verify Socket.IO upgrades to WebSocket.
3. For the default Render hostname, Render supplies `RENDER_EXTERNAL_URL`. The server accepts that exact origin for Socket.IO and uses it for the canonical URL and social image. If a different HTTPS domain is primary, set `PUBLIC_SITE_URL` to its root URL and also add that origin to comma-separated `ARCADE_ORIGINS`. The latter takes exact origins without a trailing slash or path. The preview uses the configured public URL and omits room invitation codes.
4. Keep one instance. By default, request limits use the socket peer address. Set `TRUST_PROXY_HOPS` only after verifying the number of trusted ingress hops and the forwarded address chain in staging. Confirm valid clients can connect through the intended origin and that an unrelated browser origin is rejected. Keep the previous healthy deployment available during promotion.

If a production release fails, pause automatic deploys. In the Render service's dashboard, select the previous successful deployment and use **Rollback**. If the previous deploy is unavailable, manually deploy its known-good commit. Review the current environment variables and Blueprint settings separately. After rollback, check `/health`, reload the page in both clients, and play a new online round. A rollout or rollback ends rooms held in the old process.

## Structure

- `src/round.js`, `src/words.js`, and `src/art.js` contain solo rules, built-in word packs, and the original Hangman art.
- `server/rooms.js` owns membership, host permissions, and the public Socket.IO views. `server/match.js` owns round rules and scoring.
- `src/online.js` renders online screens and sends moves to the server. `src/avatars.js` draws the original pixel avatars.

The bundled Press Start 2P font is distributed under the [SIL Open Font License](src/fonts/OFL.txt).

The dictionary combines curated themed lists and selected Princeton WordNet headwords. The development catalog favors familiar answers in Easy and Medium, and reserves more specialized subjects for Hard and Nightmare. It currently has 816 Easy, 822 Medium, 649 Hard, and 519 Nightmare answers. See the [WordNet license](public/licenses/WORDNET.txt).

## Custom word packs

Open **Word packs** from the main menu to create, edit, rename, delete, import, or export personal packs. Legacy TXT packs use one answer per line, and legacy JSON arrays of strings still work. Rich TXT uses one row per answer with up to five tab-separated fields in order: answer, category, difficulty, starting riddle, extra clue. JSON accepts an array of answers or an object with `name` and `words`; each rich entry uses `answer`, `category`, `difficulty`, `riddle`, and `secondary`. Empty optional fields can be omitted. Packs contain 2–80 distinct answers of up to 60 characters, within the 12 KB pack limit.

Select a pack in solo setup or as a private room host. A pack can replace the built-in category or mix with the configured difficulty. Entries without a difficulty are available at all difficulties. If a pack has no entry for the chosen difficulty, the round draws from the selected built-in category. The editor lists missing clues and lets you add them; legacy entries show their category and retain only the letter hint. A room retains its server-side copy through host migration. Guests receive the pack name and count. Submitting a secret word for another player requires a category and starting riddle, with an optional extra clue. Online play sends each player their assigned clue and reveals answers in round results. The solo catalog is a public browser asset, so its built-in clue mapping is inspectable. Room word pools, submitted answers, and unpurchased custom extra clues stay server-side.

**Characters** lets you preview and select eight original Hangman sprites. Your choice is saved on this browser and appears in multiplayer independently of your guest avatar.

## Player settings and records

Display, volume, optional music, guest profile, and Hangman character choices stay in this browser. Synthesized effects and music start after a keyboard or pointer interaction. CRT scanlines and reduced motion are configurable, and the game also respects the operating system's reduced-motion setting.

Player Records tracks finished solo rounds and online matches, including wins, losses, weighted guess accuracy, best score, fastest solve, and current and best solo win streaks. An online match records its cumulative score and counts first-place ties as wins. Unfinished games are excluded. The latest 20 games and 15 local achievements cover solo streaks, difficulty, speed, word packs, multiplayer wins, Party modes, and six-player rooms.

## Reading phase and clues

Every solo and online round begins with a reading phase. Set it to 5–10 seconds in solo setup or host match settings. The default is 8 seconds. Choose **Category + Riddle**, **Category Only**, or **Riddle Only**. Mixed Categories shows the actual category when categories are enabled. Custom entries use their own category or the pack name. Entries without a written riddle show their category and offer no extra clue.

Guessing and hints become available when the countdown ends. Online players share a start time, including after reconnecting. During play, hover over the stars with a mouse, tap the control on a touch screen, or focus it and press Enter or Space to revisit the same riddle. Moving the mouse away or pressing Escape conceals it. Revisits are unlimited and cost no lives, points, or hints. The gameplay timer continues to run. Run `npm run audit:clues -- --strict --categories` to require complete clue coverage and show per-difficulty category sizes.

## Privacy and data retention

| Data | Where it stays |
| --- | --- |
| Preferences, guest profile, personal packs, achievements, and player records | Browser storage on this site. Clear the site's browser data to remove them. |
| Reconnect credential | The current browser tab's session storage. It is removed on leaving or when resuming fails. The server rotates it on successful transfer and expires a disconnected session after 90 seconds. |
| Online room settings, display names, avatars, guesses, words or packs submitted to a room, and scores | In server memory. Room members see profiles, progress, and results. Answers are revealed at round end. Server restarts clear all rooms. Rooms close when emptied, after all players have been disconnected for the reconnect window, or after 30 minutes of inactivity. |
| Network address | Used temporarily for in-memory anti-abuse limits. The hosting provider may retain normal request and connection logs under its own policies. |

There are no player accounts, advertising integrations, or built-in analytics. Application lifecycle logs record event names and safe status fields. Share room codes and invites only with intended players. Anyone with a code can try to join its lobby.

## Known limitations and future ideas

- Rooms are process-local and don't survive restarts or free-tier spin-down. Run a single instance so every player in a room reaches the same process. Free services may take time to wake.
- Statistics and packs don't sync between browsers. Packs can be backed up through TXT or JSON export. Clearing the site's browser data removes local records and preferences.
- Mobile browser and screen-reader behavior varies. See the [release checklist](RELEASE_CHECKLIST.md) for manual coverage still pending.
- Possible follow-ups include additional locale-specific dictionaries and keyboard layouts, better invite-link handling on mobile, and expanded assistive-technology testing.

## Release checks

Run `npm test` for solo regressions, room lifecycle, all four online modes, secret-answer handling, word-pack validation, character synchronization, and local record calculations. Run `npm run build` and `npm start` to exercise the same static bundle and Node entry point used by Render. With that process running, `curl -fsS http://127.0.0.1:3000/health` should return `{"ok":true}`.

Run `npm run test:load` for eight concurrent rooms and 48 WebSocket clients on an ephemeral loopback port. See the [release checklist](RELEASE_CHECKLIST.md) and [changelog](CHANGELOG.md).
