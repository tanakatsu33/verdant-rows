[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/tanakatsu33/verdant-rows/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/tanakatsu33/verdant-rows/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# Verdant Rows

A small, offline 2D gardening game for a desktop browser. Walk around a walled cottage garden,
till the soil, plant four kinds of crops, water them, pull weeds, and harvest what ripens for
coins — across one ten-day spring season that ends with a summary screen.

Everything is a plain `<canvas>` drawing: no images, no sound files, no build step and no
external library. The whole game is static files under `game/` that a browser loads straight
off disk; it never makes a network request.

![Verdant Rows title screen](screenshots/1-start.png)

## Playing it

```
node serve.ts
```

then open <http://localhost:8080> in a desktop browser (Chrome or any current browser). The
title screen shows over a fresh garden; press any key to begin.

### Controls

| Key | Action |
| --- | --- |
| `W` / `A` / `S` / `D` or the arrow keys | Walk around the garden |
| `E` (or `Space` / `Enter`) | Use the selected tool on the tile you're facing, or sleep if you're standing at the cottage door |
| `1` | Hoe — till grass into soil, or clear a patch of weeds back to soil |
| `2` | Watering can — waters a planted bed (refills automatically near the well) |
| `3` | Basket — harvests a fully ripe crop for coins |
| `4` `5` `6` `7` | Carrot / tomato / pumpkin / sunflower seeds — plants on tilled soil |

Everything you need is always on screen: a calendar strip across the top (month, day and the
season's progress bar, with a rain or sun indicator and the coin count), a seed inventory panel
in the top-left corner, a harvest inventory panel in the top-right corner, a hotbar along the
bottom showing all seven tools, and a watering-can gauge that appears whenever the can is
selected.

### Growing a crop

1. Face an untilled grass (or weedy) tile and till it with the hoe.
2. Select a seed and plant it on the tilled soil.
3. Water the bed with the can (free on rain days — rain waters the whole garden at once).
4. Walk to the cottage door and press `E` to sleep: watered beds grow one of their four stages,
   a few new weeds creep in, the watering can refills and the next day's weather is rolled.
5. Once a bed reaches its fourth, glowing stage it is ripe — harvest it with the basket for
   coins and a place in your harvest inventory.

Sleep through all ten days of the season to see the summary screen: total days tended, total
crops harvested and the coins earned, broken down by crop.

## Screenshots

The game supports a `?shot=` query parameter for deterministic, reproducible scenes, used to take
real screenshots of the running game (no separate mock-ups):

- `?shot=start` — the title screen over a freshly tilled garden on day one.
- `?shot=grow` — a mid-season demonstration bed laid out as one row per crop and one column per
  growth stage, so all four crops and all four stages are visible side by side, gardener holding
  the watering can.
- `?shot=harvest` — late season, most beds ripe and ready, a full harvest inventory and a
  healthy coin count.
- `?shot=end` — the season summary screen.

`shots.json` lists the exact query string for each of the four screenshots in `screenshots/`
(each a PNG render straight off the `<canvas>` element, 1024×640 pixels, well under 256 KiB).

## File layout

```
game/                 The playable game: plain static files, loads offline, no library.
  index.html           The page and its one <canvas>.
  src/config.js         Shared constants: tile grid, timing, crop and tool definitions.
  src/rng.js            A small seeded PRNG (mulberry32) for deterministic weeds and rain.
  src/world.js          Game state and rules: tiles, the gardener, growth, weather, inventory.
  src/render.js         All drawing: tiles, crops, the gardener, every HUD panel and overlay.
  src/input.js          Keyboard handling (movement, tool selection, actions).
  src/shots.js          Builds the four deterministic ?shot= scenes.
  src/main.js           Wires it together: the canvas, the game loop, and the ?shot= branch.
screenshots/           The four PNG screenshots listed in shots.json (the cover is first by name).
vendor/makefun-game.ts  make.fun's dossier-building library, vendored unchanged.
main.ts                 Copies game/ and screenshots/ to the output directory and writes
                        output/dossier.json with vendor/makefun-game.ts's buildDossier.
serve.ts                A tiny static file server for game/, for local play.
shots.json              The query string for each screenshot in screenshots/.
LICENSE                 MIT.
.makefun/owner.json     The claim file naming this entry's payout wallet.
```

## Running the hand-in program

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` into `out/` and writes `out/dossier.json`.

## License

MIT — see [LICENSE](LICENSE).
