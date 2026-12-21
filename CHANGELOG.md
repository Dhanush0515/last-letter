# Changelog

## 1.2.1 — Lobby UI Hotfix

- Aligned category selection labels and separated exclusion controls in Solo setup and the online lobby. Improved keyboard focus, search, difficulty selection and eligible-pool warnings.
- Grouped advanced round and word-pack settings behind expandable panels and gave setup dropdowns and lobby controls more consistent sizing.

## 1.2.0 — The Party & Performance Update

- Added an ordered online keyboard queue and pending-key feedback. Gameplay updates retain active controls and full-word input.
- Added non-repeating answer rotation, browser-local Solo history and reset, room-level history across rematches, and eligible pool counts and warnings.
- Added searchable category selection, exclusions, and multiple difficulties with a Mixed shortcut in Solo and the online lobby.
- Added optional correct-letter streak scoring in Solo and online modes.
- Added private pre-match power-up loadouts with single-use inventory, one activation per round, and fresh selections on rematch.
- Added six optional Chaos modifiers scheduled privately on distinct rounds and announced during reading.
- Added editable Casual, Competitive, and Hardcore presets and an optional one-guess Second Chance.
- Added room-scoped preset reactions and quick messages, plus optional winner predictions for eligible eliminated players.
- Added 112 fully clued regional answers across seven India-focused categories, with overlapping category memberships and validated spelling aliases.
- Added 96 complete pairs for Football, Automobiles & Motorsport, and Computers & Programming.
- Added 100 complete pairs in Marvel & DC, Brands & Logos, Pokemon, Everyday Objects, and Mythical Creatures.
- Added 100 complete pairs in Music & Artists, Professions, Countries & Capitals, Celebrities, and Technology & Gadgets.
- Added 100 complete pairs for Gen Z Slang, Social Media, YouTubers & Streamers, Gaming Characters, and Popular TV & Netflix Shows.
- Added 100 pairs to Indian History, Indian Cinema, Marvel & DC, Mythical Creatures, and Gaming Characters.
- Added 100 pairs to Pokemon, Brands & Logos, Nostalgia & Childhood, Technology & Gadgets, and Things Everyone Knows.
- Added 100 pairs to YouTubers & Streamers, Indian Content Creators, Kannada Memes & Slang, Indian Memes, and Cricket Memes & Nicknames.
- Added another 100 pairs for Music & Artists, Gen Z Slang, Social Media, Gaming Slang, and Nostalgia & Childhood.
- Added 100 complete pairs to Indian Cuisine, Indian Geography, Indian Culture & Festivals, Karnataka Special, and Kannada Cinema, with more shared memberships and accepted spellings.
- Added another 100 pairs to Fast Food & Snacks, Everyday Objects, Emoji Phrases, Professions, and Countries & Capitals, with 85 of those answers in Easy or Medium.
- Added 100 complete pairs for Indian Content Creators, Fast Food & Snacks, Things Everyone Knows, Emoji Phrases, and Nostalgia & Childhood. All 35 planned new categories are selectable.
- Added 100 complete pairs for Gaming Slang, Superheroes & Villains, Indian Memes, Kannada Memes & Slang, and Cricket Memes & Nicknames.
- Rebalanced 424 existing difficulty assignments and clarified selected clues while retaining the complete catalog.
- The release includes 4,000 unique answers and 8,000 authored clues. The 10,000-answer expansion is deferred to a future dictionary update.

## 1.1.0-dev.0 — The Riddle Update (in development)

- Added optional Precision Guessing in Solo, 1v1, and all three Party modes. Incorrect equal-length guesses reveal exact positions without scoring or using the paid hint. Classic remains the default.
- Added a synchronized, configurable reading phase, three clue display modes and a free riddle reveal with hover, touch and keyboard support.
- Added a one-life choice between a private extra clue and a letter reveal, with one shared use per player per round.
- Added rich TXT/JSON word packs and required categories and starting riddles for player-selected secret words.
- Completed primary and secondary clues for all 2,102 original answers.
- Added Cricket and IPL, each with 48 fully clued answers across four difficulty levels. The dictionary now has 2,198 distinct answers.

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
