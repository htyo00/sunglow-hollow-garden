[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/htyo00/sunglow-hollow-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/htyo00/sunglow-hollow-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

# Sunglow Hollow — a gardening game

A complete, original gardening game that plays offline in a desktop browser
from its own static files. Built for the [make.fun best gardening game
bounty](https://make.fun/bounty/best-gardening-game-20261201-2200).

## How to play

Open `game/index.html` in desktop Chrome (or `node serve.ts` and visit
http://localhost:8080). No network, no build step.

- **Plant** seeds in the 6 beds (24 plots) — pick a seed with keys 1–6 or by
  clicking its row in the seed shop.
- **Water** with the watering can (Q, or click the pond to refill). A crop
  only grows on days its soil is moist — water and rain carry between days.
- **Harvest** ripe crops (E) into the basket, then **Sell** for coins.
  Crops in season sell for 2×; each season has a star crop.
- **Tend** (T) pulls weeds and works compost into tired soil — harvests
  drain fertility, rich soil grows faster.
- **End Day** (Space) to sleep: crops grow overnight, rain waters free,
  weeds may sprout. Four seasons of 7 days make a year; reach 400 coins
  for the Master Gardener rating.

Six original crops — Sunpetal, Starbean, Ember Root, Cloudberry, Moonmelon,
Frostberry — ripen on different schedules (2–5 watered days), so what you
plant now vs. what the season rewards is a real choice every week.

## Layout

- `game/` — the playable game (plain HTML/CSS/ES modules, WebAudio bleeps)
  - `game/src/config.js` — crops, seasons, tuning
  - `game/src/state.js` — game state and the day-cycle rules
  - `game/src/render.js` — everything drawn on the canvas
  - `game/src/input.js` — mouse and keyboard input
  - `game/src/audio.js` — tiny WebAudio sounds, no audio files
  - `game/src/shots.js` — deterministic demo states for the screenshots
  - `game/src/main.js` — bootstrap, loop, save
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes
  `dossier.json` with the kit's `vendor/makefun-game.ts`)
- `screenshots/` — 4 real renders of the game's own code

## Screenshots

1. Spring Day 3 — beds at every growth stage, can in hand
2. Summer Day 5 — rainy day, full basket, harvest time
3. Autumn Day 6 — Moonmelons ripe, star-crop 2× prices
4. Winter Day 7 — the year-end summary, Master Gardener rating

## License

MIT — see `LICENSE`.
