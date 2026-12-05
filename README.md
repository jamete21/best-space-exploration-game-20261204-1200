# Starlight Prospector

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/jamete21/best-space-exploration-game-20261204-1200/rank.svg)
![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/jamete21/best-space-exploration-game-20261204-1200/reward.svg)

A complete, original 2D space exploration game that runs offline in a desktop browser from static files. You pilot the survey ship **SS Kestrel** across a procedurally generated star sector (fixed seed, so every run maps the same sky): eight original worlds, a derelict station and an asteroid belt, each hiding a resource worth credits.

## The game

- **Explore** a 5200×3600 sector with a parallax starfield, nebula clouds, a camera that follows your ship, and a live minimap.
- **Fly with real inertia** — thrust, drift, brake, or click anywhere to set a nav beacon and let the autopilot fly you there.
- **Scan (E)** a nearby body to reveal its resource and credit value, then **harvest (F)** it into your cargo.
- **Manage fuel and hull**: thrust burns fuel, asteroid collisions damage your hull, and running dry adrift ends the run. Refuel at the green fuel depots or beside ice worlds; harvesting Water Ice tops your tanks up.
- **Win** by charting all 10 sites **and** banking 500 credits — "Sector Charted". Every route is a decision: the richest claims (Xenocrystals on Kessho, Dark Matter Traces on Zephar) sit furthest from the depots.
- **Feel**: thrust particles and engine trail, screen shake on collisions, expanding scan rings, discovery toasts, a timestamped discovery log, and tiny WebAudio beeps (oscillator only, no sound files).

The ten sites: Thalos Prime (ice, Water Ice), Virelle (jungle, Bio Samples), Kessho (crystal, Xenocrystals), Durnak (lava, Titanium), Ostra (ocean, Helium-3), Zephar (gas giant, Dark Matter Traces), Mirage (desert, Ancient Data), Varkul (dead world, Relic Alloys), the SS Meridian Wreck (derelict station, Salvage Cache) and the Krell Belt (asteroid field, Titanium Ore).

## How to play

| Key / mouse | Action |
|---|---|
| WASD / arrow keys | Thrust (inertia + drift) |
| Space | Brake |
| Mouse click | Set a nav beacon (autopilot) — clicking a nearby planet scans it |
| E | Scan a nearby body (costs 2 fuel) |
| F | Harvest a scanned body in range |
| P | Pause · R restart · M mute · Enter launch |

## Run locally

```sh
node serve.ts
# open http://localhost:8080/
```

No build step, no network: every script, image and sound the game loads is a file under `game/` (sounds are synthesized with WebAudio). Screenshot staging is supported with `?shot=cover|scan|harvest|victory&seed=7` for reproducible staged scenes.

## Screenshots

The four staged shots in `screenshots/` are real renders of the game in Chrome at 1280×800:

1. `1-cover.jpg` — cruising past Kessho, the crystal world, with HUD, minimap and discovery log
2. `2-scan.jpg` — the scan ring bursting over Virelle, the jungle world
3. `3-harvest.jpg` — Xenocrystals secured from Kessho, +120 cr
4. `4-victory.jpg` — "Sector Charted": all 10 sites surveyed, 730 cr banked

## Structure

- `game/index.html` — page, HUD, overlays
- `game/src/config.js` — constants and planet definitions
- `game/src/rng.js` — seeded PRNG
- `game/src/world.js` — sector generation
- `game/src/ship.js` — ship physics and condition
- `game/src/input.js` — keyboard + mouse
- `game/src/scan.js` — scan / harvest / discovery log
- `game/src/render.js` — all canvas drawing
- `game/src/audio.js` — WebAudio beeps
- `game/src/shots.js` — screenshot staging
- `game/src/main.js` — game loop, states, HUD
- `main.ts` — hand-in program (copies `game/` + `screenshots/`, writes `dossier.json`)
- `serve.ts` — tiny static server for local play

## License

MIT — see [LICENSE](LICENSE).
