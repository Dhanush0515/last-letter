# Last Letter

Last Letter v0.1 is a retro arcade Hangman game. Play solo across five categories and four difficulties, with 400 words and titles. The menu also shows 1v1 and Party as coming soon.

## Local development

Use Node.js 22.12+ or Node.js 20.19+ from the Node 20 release line.

```sh
npm ci
npm run dev
npm test
npm run build
```

The development server listens on port 3000. The production build outputs static files to `dist/`. To try the production build locally, run `npm run preview`.

## How to play

Choose a word pack, difficulty, 4–10 lives, and an optional timer. Click a letter or type it on your physical keyboard. Spaces, punctuation, and digits start visible. A correct letter reveals every occurrence. Incorrect letter and full-word guesses cost one life each. Repeated guesses are free. The full-word field ignores punctuation, spaces, and case.

You can use one hint per round while you have at least two lives. The hint reveals a random hidden letter for one life. The results show elapsed time, accuracy across unique accepted guesses, and remaining lives. Hints are excluded from accuracy. Replay keeps your settings and draws a different word.

## Project structure

- `src/round.js` owns the round rules and exposes action and snapshot methods without browser dependencies.
- `src/words.js` owns category and difficulty packs and word selection.
- `src/main.js` manages the solo screens and maps input to round actions.
- `src/art.js` draws the original pixel character and progressively adds its parts as lives are lost.

A future mode can provide its own word source and coordinate round actions outside the browser UI. The current version runs entirely in the browser.

## Render

For a future Render Static Site, use `npm ci && npm run build` as the build command and `dist` as the publish directory. Set a compatible Node.js version using the range above. No runtime variables or backend are required.

The bundled Press Start 2P font is distributed under the [SIL Open Font License](src/fonts/OFL.txt).
