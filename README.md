# DAWNWATER ANGLER: 20 Species, 3 Waters, Day Log & Tackle Shop

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/supremexcell/best-fishing-game-20261213/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200/leaderboard)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/supremexcell/best-fishing-game-20261213/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200/leaderboard)

A complete day-cycle fishing game that plays offline in a desktop browser
from its own files — no network, no build step, no external assets. Cast at
dawn on Dawn Pond, work the seams of Reed River, and on Day 2 face the cold
dark of Deep Lake, where the Firstlight Leviathan waits for a dawn cast.

## How it plays

- **Cast with intent.** Move the mouse to aim (distance + depth band),
  hold SPACE or the mouse to charge the power meter, release to cast.
  The bobber lands with a splash and the line sags from rod tip to float.
- **Read the bite.** A fish shadow slides toward your bobber underwater.
  Nibbles dip the float as a telegraph; when it plunges, click or press
  SPACE inside the strike window. Early scares the fish, late loses it.
- **Fight with tension, not mashing.** Hold to reel and tension climbs;
  release to ease it. Fish surge in bursts — reeling through a surge
  spikes tension and snaps the line, while total slack lets the fish
  shake free. Bigger fish surge harder and longer.
- **Every catch counts.** The HUD always shows today's fish count and
  haul value. Each catch lands on a card: species, rarity stars, weight,
  length, coin value — then into your creel for the shop.
- **20 species, 3 waters.** Pebble Perch to the Firstlight Leviathan,
  each with depth band, preferred bait and active hours. The Fishdex
  records every species and your best weight.
- **Days and weather.** A 05:00–22:00 clock tints dawn, day, dusk and
  night; clear, overcast and rain change bite rates. Nightfall closes
  the day with a full log — every catch, the earnings, the best fish.
- **Tackle shop.** Sell the creel, then upgrade: four rods (cast range +
  tension forgiveness), three lines (snap threshold), four baits
  (Mayfly, Copper Spinner, Live Minnow) and bigger creels.
- **Quests & achievements.** Eight coin-paying quests and ten
  achievements with toasts — First Five, Three Waters, Surge Rider,
  Legend Hunter and more.
- **Saves itself.** Coins, gear, Fishdex, day and achievements persist
  in localStorage; Continue waits on the title screen. `?seed=N` makes
  fish and weather deterministic.

## Controls

Mouse aim · hold/release SPACE or mouse to cast · click/SPACE to hook ·
hold to reel, release to ease · 1–3 spots · Tab bait · B shop ·
F Fishdex · Q quests · M mute · Esc back. Arrow keys aim without a mouse.

## Run it

`node serve.ts` then open http://localhost:8080 — or open
`game/index.html` through any static server. `node playtest.mjs` drives
the whole loop headlessly (52 assertions). Hand in with
`mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Structure

`game/src/sim.js` is the DOM-free simulation (cast, bite, fight, day,
weather, saves); `species.js` holds the 20-fish table; `economy.js` the
shop; `quests.js` quests and achievements; `render.js` draws the water,
fish and panels on canvas; `main.js` wires input, saves and the frame
loop. All art is procedural canvas, all sound is WebAudio synth.
