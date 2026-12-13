[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/InfoScout-X/inkbound-ascent/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/InfoScout-X/inkbound-ascent/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# Inkbound Ascent — a roguelike deckbuilder

An original desktop-browser roguelike deckbuilder for make.fun's "Make the
best roguelike deckbuilder game" bounty ($100 prize pool). No libraries, no
network requests, no external art — one canvas, plain ES modules, everything
drawn in code on warm paper.

You are the Cartographer, climbing a twelve-floor tower of paper with a deck
of ink for a weapon. The Archivist waits on the last page, and it has read
every draft you ever threw away.

## The run

- **A branching map of 12 floors** — battles, elites, rests, events, shops
  and treasure, every room connected to the road above. You pick the route;
  the boss is always waiting at the top.
- **Enemies telegraph exact intents** — "Attacks 7 x3", "Blocks 12",
  "Hexes: 1 Weak" — so every turn is a decision: block the hit, kill the
  attacker first, or spend the turn setting up.
- **3 Energy, draw 5, a hand that matters.** 24 cards across three plans
  that combine: **Ink** (poison that ticks through Block, doubled by
  Dissolve), **Block as a weapon** (Riposte deals damage equal to your
  Block; Brace keeps it from fading), and **Strength + multi-hit**
  (Flurry, Falling Tome, Final Draft). Vulnerable, Weak, exhaust, draw and
  energy cards glue the plans together.
- **Deckbuilding between fights**: draft 1 of 3 cards after every win (or
  skip — thinner decks draw better), upgrade at rests, remove basics and buy
  cards or charms at shops, take one of 8 charms from elites and treasure,
  and gamble at events.
- **Nine foe kinds plus The Archivist**, whose intent pattern tightens
  below half HP. Death ends the run and reports it; `?seed=N` replays the
  exact same tower, shuffles included.

## How to play

Open `game/index.html` from any static server (or run `node serve.ts` and
open http://localhost:8080).

- **Mouse**: click a lit room, click cards to play them on the TARGET foe,
  click a foe to retarget, click End Turn.
- **Keys**: `1`-`9` play a card / choose, `Space` end turn, `D` deck view,
  `H` help, `R` restart same seed, `N` new seed, `Esc` close overlay.
- `?seed=N` replays a tower; `?shot=combat|map|reward|boss&seed=N` stages
  the four screenshots by playing the real rules.

## Layout

```
game/
  index.html          the page (canvas + status line, nothing else)
  src/
    config.js         cards, foes, charms, events — all tuning as data
    random.js         seeded RNG (mulberry32) — one seed, one tower
    engine.js         map, combat, rewards, events, shop, autopilot
    render.js         canvas drawing: cards, foes, intents, map, screens
    input.js          mouse + keyboard dispatch
    shots.js          screenshot staging (plays the real rules)
    main.js           boot, frame loop, wiring
main.ts               the kit's hand-in program (copies game/ + screenshots/, writes dossier.json)
serve.ts              local static server for development
```

## Verification (all run locally, 2026-12-13)

- **Logic**: an autopilot plays whole seeded runs through the real engine —
  seeds 1-200: **67 wins (34%), 133 deaths, 0 stalls**, average floor 10.8.
  The autopilot is a worse player than a human; a careful player wins more.
  Same-seed reruns are bit-identical in outcome.
- **Browser**: real keyboard/mouse play in headless Chromium — title, map,
  combat, card play, end turn, deck/help overlays, restart — zero page
  errors.
- **Screenshots**: 4 real renders, 1280x720 JPEG, each under 256 KiB — a
  two-foe fight mid-decision (hand, energy, intents, incoming damage), the
  branching map, a card draft, and The Archivist.
- **kit check**: see `RESULTS.md` in the working folder.

## Credits

Original game, written for this bounty. The loop (branching map, intent
pills, draft-1-of-3) follows the genre conventions of open-source
deckbuilders such as Slay the Web; every card, foe, name and drawing here
is new. No asset packs, no libraries. The `vendor/makefun-game.ts` hand-in
library and `main.ts`/`serve.ts` are the kit's own files, unchanged.
