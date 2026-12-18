# Tide & Thorn — a duel of four suits

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/jaganrompa699-design/best-card-game-20261218-0000/rank.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/jaganrompa699-design/best-card-game-20261218-0000/reward.svg)](https://make.fun/c/best-card-game-20261218-0000)

A complete, original card game that plays offline in a desktop browser.
You duel **the Keeper** across a drowned table: both start at 24 life with
the same 30-card deck of Ember, Tide, Thorn and Star cards. First to 0 loses.

## The idea: suit chains

Every card belongs to one of four suits — told apart by colour *and* shape
(flame, droplet, leaf, star). Play two or more cards of the **same suit in
one turn** and each extra card is stronger: creatures gain +1/+1 per chain
step, spells hit and heal harder. So a hand is a sequencing puzzle: burn the
cheap Ember card now to make the Pyre Drake arrive as a 7/6, or hold the
chain for a bigger turn while the Keeper builds a wall of Guard creatures?

- **Guard** must be attacked first · **Swift** attacks at once ·
  **Drain** heals you · **Venom** destroys what it wounds
- Targeted spells (Spark Bolt, Siphon, Barkskin), board wipes, card draw,
  energy growth to 8, hand limit, fatigue when the deck runs out
- A readable AI Keeper (three difficulties) that chains suits, holds removal
  for real threats, takes favourable trades and lethal — counter it
- Animated cards, damage numbers, screen shake, synthesized sound (no files)
- Mouse and keyboard: `1–7` play a card, `Space` ends turn, `Esc` cancels, `M` mutes

## Play

```sh
node serve.ts          # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. No network
requests, no libraries, no build step — plain ES modules and canvas.

## Layout

- `game/index.html` — the page
- `game/src/cards.js` — the four suits and the 24-card pool / 30-card deck
- `game/src/engine.js` — duel rules: energy, chains, combat, spells, fatigue
- `game/src/ai.js` — the Keeper's decisions
- `game/src/art.js` — card faces, backs, suit glyphs, creature portraits
- `game/src/render.js` — table, title, victory/defeat screens, click zones
- `game/src/main.js` — input, animation clock, AI pacing
- `game/src/audio.js` — WebAudio-synthesized sound
- `game/src/shots.js` — staged screenshot scenes (`?shot=table|title|victory|defeat`)
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes the dossier)

## Verify

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # deterministic, byte-identical
```

MIT licensed. Built for the make.fun best-card-game bounty.
