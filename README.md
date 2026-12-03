# Drift Chain

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/khaliefk/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/khaliefk/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A word chain game where the rule drifts. Every word you play must start with the last letter of the word before it, and every four words a new constraint drifts in: no letter E, a double letter, at least seven letters, no repeated letters, and more. The drift only lands on rules that still leave playable words for your letter, so a round is always winnable with the right vocabulary. Link 20 words to complete the chain. You get 15 seconds per word and 3 hearts; a refusal always names the exact problem and costs 2 seconds.

## Play

Serve the `game/` folder with any static HTTP server and open `index.html` in desktop Chrome. With Node 22:

```
node serve.ts
```

Then open http://localhost:8080. No install step and no network requests: every script, style and sound is a local file or generated in the browser.

Controls: type on your keyboard or click the on-screen keys (every letter types during play, M included), Enter plays the word, Backspace deletes, Esc clears, Alt+M mutes (plain M mutes on the title and end screens), R restarts from the end screen. Hint (-30 points) shows a word that fits; Skip (-25) jumps the chain to a fresh letter. When no word fits the current letter and rule, the game says so at once, Hint repeats the warning for free, and Skip is free.

## Layout

- `game/index.html` and `game/styles.css`: the three screens (title with how-to-play, play, end) and the look.
- `game/src/words.js`: the word list (about 1,900 common English words, every start letter covered) and continuation counts.
- `game/src/rules.js`: the drift rules, each with its own plain-language refusal reason, plus the feasibility filter.
- `game/src/game-state.js`: round logic with no DOM code: submit, timer, hearts, scoring, hint, skip, win and loss.
- `game/src/render.js`, `game/src/input.js`, `game/src/sound.js`, `game/src/shots.js`, `game/src/main.js`: drawing, keyboard and mouse input, generated WebAudio effects, screenshot scenes, and boot.
- `main.ts`: the make.fun hand-in. It copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored library in `vendor/makefun-game.ts`.
- `screenshots/`: four renders of the game (title, mid-round, a drift landing, a completed chain), staged through `?shot=title|play|drift|end&seed=7` as listed in `shots.json`.

MIT licensed. See `LICENSE`.
