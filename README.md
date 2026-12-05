# best-space-exploration-game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/leekun-poko/best-space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/leekun-poko/best-space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Starfall Survey** — an original space exploration game. You fly the survey ship *Petrel* across a wide star chart (3600×2400, far larger than the screen) on one tank of fuel and one sol of clock, and try to scan all nine sites of the Petrel Reach before either runs out.

Every site is a place with its own look and its own find: the green world **Verdance**, the cracked fuel world **Cindervault**, the singing ring station **The Hollow Choir**, the ice giant **Pale Shepherd**, the shore-less ocean **Morrow Deep**, the ancient beacon **The First Lantern**, the melted **Glass Ruins of Aro**, **The Singing Field** of crystals, and the star nursery **Ember Nursery** inside its nebula. Discoveries are never just points: Cindervault refills the tank, the Lantern charts a warp lane home, the Singing Field hardens the hull against the three radiation storms that cross every good route, and the richest data waits farthest from the start — so fuel, time and the order of visits make every route a decision. The HUD always shows fuel, hull, data, sites found and the sol clock, a live star-chart minimap, and the discovery log filling up on the right.

The ship flies on near-Newtonian drift with a whisper of drag: fuel burns only under thrust, so a good pilot burns once and lets the chart come to them. Scanning is a held, visible act — closing rings, a progress arc around the world, and a discovery banner when the find lands. Sound is synthesized live with Web Audio (scan ticks, a discovery chime, and a quiet ambient pad that hums under the flight from launch on), with no files and no network: the game plays fully offline.

Controls — WASD or arrow keys to fly, Space (or E) held near a site to scan, Enter to launch and to survey again. The mouse steers while held.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
# hand it in / build the dossier:
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=qp6hze5p&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
