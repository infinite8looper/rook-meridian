# Research scripts

Run from the repository root with Node 22 or newer. They read the pinned retail data
(`Makeshift/freelancer_binis` at `777221c`) and write only to the folder you name.

- `node scripts/research/retail-wrecks.mjs <folder>` downloads every system chart into
  `<folder>` and prints each system's wreck count, lootable field count and jump links.
- `node scripts/research/wreck-census.mjs <folder>` reads those charts, pairs retail
  systems with game systems by jump links and prints retail wrecks, tabled survey rows and
  the wrecks a new free-flight pilot finds in flight. It writes `wreck-table.json` beside
  `<folder>`.
- `node scripts/research/retail-zones.mjs <chart.ini> '<name pattern>'` prints the
  population, shape and encounter lines of the matching zones in one chart.
- `node scripts/research/mining-census.mjs <folder> [--json <file>]` reads the charts in `<folder>`, fetches the
  asteroid and nebula field files they name into `<folder>/fields` (60 s limit per file) and prints every
  retail lootable zone (shape, size, fix, heading, commodity, static and dynamic yield, difficulty, mobile
  rocks) above the game's field for the paired system. It reuses `wreck-table.json` beside `<folder>`.
- `node scripts/research/platform-census.mjs <folder> <data folder> [--json <file>] [pattern]` prints each
  system's fixed weapon platforms (fix, heading, owner, hull points, loadout, guns) and its patrol and trade
  path labels. `<data folder>` holds `SOLAR_solararch.ini`, `SOLAR_loadouts.ini` and
  `EQUIPMENT_weapon_equip.ini` from the pinned commit. The default pattern is the frontier charts.
