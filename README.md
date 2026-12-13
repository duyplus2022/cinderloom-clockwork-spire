# Cinderloom: Clockwork Spire

[![Make.fun competition](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![Rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/duyplus2022/cinderloom-clockwork-spire/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![Reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/duyplus2022/cinderloom-clockwork-spire/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

**Cinderloom: Clockwork Spire** is a 100% offline, zero-dependency tactical roguelike deckbuilder built for the Make.fun competition [`best-roguelike-deckbuilder-game-20261212-1600`](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600). You are the Brass Warden, climbing a burning clockwork tower one drafted card at a time.

## Features

- **25 upgradeable cards (`+`)** — Attack / Skill / Power across **Burn**, **Block / Plated Armor**, **Vulnerable**, **Weak**, **Strength**, **Energy**, **Draw** and **Exhaust**, each with procedural SVG art.
- **8 passive relics** — Kindled Heart, Brass Escapement, Cinder Crucible, Gilded Pauldron, Chronometer Lens, Vial of Quicksilver, Runed Anvil, Aether Dynamo.
- **Branching 10-floor spire map** — deterministic seeded runs (Mulberry32): Combat, Elites, the Clockwork Forge (heal or temper a card `+`), the Brasswright Merchant (cards, relics, healing, card purge), Relic Shrines, and the floor-10 boss, **The Automaton Archon**.
- **8 enemy archetypes** (normal / elite / boss) with telegraphed intents, floating combat numbers, a targeting arc, and Web Audio synthesized SFX — no audio assets.
- **Controls** — mouse plus keyboard: `1`–`9` play a card, `Tab` cycle target, `E` / `Space` end turn, `D` inspect deck, `M` mute.

## Running locally

Serve `game/` with any static HTTP server and open `index.html`:

```bash
node serve.ts   # then open http://localhost:8080
```

Build the deterministic Make.fun dossier (copies `game/` + `screenshots/` and writes `dossier.json`):

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Add `?seed=anything` to the game URL to replay a specific spire; `?shot=combat|map|draft|boss` loads the deterministic showcase scenes used for the screenshots.

## Architecture

- `game/index.html` & `game/styles.css` — obsidian & hammered-brass UI shell
- `game/src/rng.js` — Mulberry32 seeded PRNG with forkable streams
- `game/src/cards.js` — 25 cards, upgrades, draft weights, procedural SVG art
- `game/src/relics.js` — 8 passive relics & SVG icons
- `game/src/enemies.js` — 8 enemy archetypes & intent patterns
- `game/src/map.js` — 10-floor branching spire generator
- `game/src/combat.js` — turn-based combat engine & status resolution
- `game/src/state.js` — run progression, rewards, forge, merchant, shrine, showcase states
- `game/src/render-scene.js` — canvas battle stage, sprites, targeting arc, popups
- `game/src/render-ui.js` — HUD, hand fan, spire map, draft, forge & summary UI
- `game/src/audio.js` — zero-asset Web Audio SFX synthesizer
- `game/src/main.js` — bootstrap, animation loop & input bindings

## Screenshots

| Combat (cover) | Spire map | Card draft | Boss |
| --- | --- | --- | --- |
| ![Combat](screenshots/01-combat.jpg) | ![Spire map](screenshots/02-spire-map.jpg) | ![Card draft](screenshots/03-card-draft.jpg) | ![Boss](screenshots/04-boss.jpg) |

## License

MIT — see [LICENSE](./LICENSE).
