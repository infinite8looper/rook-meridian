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
