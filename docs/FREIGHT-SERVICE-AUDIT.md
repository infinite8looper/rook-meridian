# Functional freight service audit

## December 11 integrated check

The clean development checkout at `8dcdc176` passed all 522 trials across the 57 installations. Both Free Flight and a completed campaign pilot used the same game revision. The 354 admitted approaches completed a saved approach, freight transaction, docked reload and release. The counters settled 354 purchases and 2,268 sales. The other 168 hulls were refused as expected. The greatest distance errors were 0.592 mm at contact, 0.539 mm on approach and 0.600 mm on release. The local report is `dist/review/freight-service-audit/integrated-8dcdc176.json`. This checks the game from each outer hold. Long-range navigation and the appearance of the hardware need their own browser flights.

After the moving ore couplers and scout controls landed, a clean checkout at `96bc763b` repeated all 522 trials with zero failures. Comparing the complete JSON reports found one change, the runtime digest. Each result, contact distance, trade and refusal matched the earlier sweep. The second report is `dist/review/freight-service-audit/integrated-96bc763b.json`.

Run the survey from the repository root with the decoded retail release and the English name registry. Supply an output file for the full per-coupling report.

```sh
python3 scripts/play/freight-service-audit.py \
  /path/to/freelancer_binis.tar.gz \
  /path/to/NameResources.rc \
  --output /tmp/freight-services.json
```

Use `--system Omega-7` to repeat one system. A catalog mismatch or failed flight check returns a nonzero status. The report identifies each system, original object ID, game port, pilot mode, hull size and hardpoint. It includes SHA-256 digests for both reference files and the registered game scripts, plus the actual amount paid or received for each good.

The survey enumerates objects that dock with the shared commodity-only base identity 60225, then reads their enabled docking spheres. The 57 installations comprise 27 ore cutters, 27 medium-only gas pumps and three older gas extractors. The retail archetypes specify 177 freight sockets. A fresh Free Flight and a fresh Chapter 13 pilot exercise every socket, for 354 dockings in total. An additional 168 trials attempt F3 with a hull class excluded by the original archetype. The start for each accepted flight is the outer approach fix of that coupling. [Solar archetypes](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SOLAR/solararch.ini) · [Original sector placements](https://github.com/Makeshift/freelancer_binis/tree/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS)

For each socket, the tool checks that the local Ports chart includes the installation, uses the F3 command and reloads the pilot during approach. When docked, it transforms the ship's physical bow fitting into world coordinates and compares it with the original model's hardpoint and chart rotation. The three sets of root hardpoint measurements in the driver were read independently from the released models. It checks the accepted contact radius and compares the approach and release fixes against the original first and second points. [Original ore cutter](https://github.com/HeIIoween/opensirius/blob/59ea961a/DATA/SHIPS/UTILITY/MINING/mining.cmp) · [Guild gas pump](https://github.com/HeIIoween/opensirius/blob/59ea961a/DATA/SOLAR/DOCKABLE/gas_miner_lod.cmp) · [Older gas extractor](https://github.com/HeIIoween/opensirius/blob/59ea961a/DATA/SOLAR/DOCKABLE/gas_miner_a_lod.3db)

The price check resolves each retail market good through its equipment ID and English display name and applies its retail price multiplier to the original good's base price. The fresh pilot starts with neutral operator standing, enough credits and one unit of each named local import. The ordinary dealer handlers buy one of every exporter listing and sell one of each import, checking the exact credit and cargo changes. The pilot then reopens the docked save and launches through the counter's release command. The approach and release run to completion in quarter-second simulation steps. Both reloads read the pilot slot in the same isolated game VM. The VM runs actual gameplay and UI-action code. It uses a headless renderer and staged approach fixes. Longer native inbound flights and renderer evidence are recorded in the [regional port survey](POSTGAME-PORTS.md). [Equipment names](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/select_equip.ini) · [Goods](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/goods.ini) · [Retail markets](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/market_commodities.ini) · [English names](https://github.com/FreelancerDecomp/Freelancer-Decomp/blob/70a098152100552d4e22bc7a7d310b3d967f80ee/src/Resources/NameResources/NameResources.rc)

## December 8 baseline

The initial 522 trials covered 11 sectors. The incoming save lost its approach in all 16 admitted Omega-7 flights. Each failure occurred on one of the four original Union cutters, at either the medium A or large B coupling. All 338 admitted flights in the other ten systems completed the original-price check, docked save and release. All 168 unsupported hull trials correctly refused F3. The first pass stopped each failed incoming flight at Continue.

The second run uses the expanded checks above and a clean copy of the game at `ef82889baf17d7b2e12ecc3ef5108e8a5db0f364`. It also checks the Ports chart for excluded hulls, and reissues F3 if an incoming save loses its berth so the subsequent geometry and transactions can still be measured. Both game modes begin at the outer fix with neutral standings. Repeating the command on a newer game will record its own runtime digest.

On that revision 24 of 522 trials failed, all at Omega-7. Its four cutters were missing from Ports in both modes, including the eight fighter checks. Their compact berths placed the medium and large bows 51.863 m and 143.491 m from their respective original couplings. The release points missed by 249.365 m and 285.556 m. After the failed approaches were reissued, all 354 purchases and 2,268 import sales settled at the original values. The other 53 sites passed each physical and service assertion.

The full JSON receipts are local review outputs at `dist/review/freight-service-audit/initial-57.json` and `dist/review/freight-service-audit/function-57-ef82889b.json`. The second run's per-site progress and failed assertions are in `function-57-ef82889b.log` in the same directory.

### Four repaired Omega-7 cutters

A separate run of the same driver against clean game revision `0a92c74f36aa479c3af0bb29cb00dd46a0f4e47d` passed all 24 Omega-7 trials. All four sites appeared on the Ports chart in both modes. Sixteen physical A/B approaches continued from their saved positions. Each counter completed one purchase and eight sales, kept the hold and credits after reopening, then released the ship. Eight fighter approaches were refused. The largest measured errors were 0.061 mm at the coupling, 0.072 mm at the inner approach point and 0.080 mm at release. The remaining ten sectors were exercised on the earlier build. The scoped receipt is `dist/review/freight-service-audit/omega7-0a92c74f.json`.

To repeat a historical result, put that revision's `index.html`, `src/` and `scripts/play/seed-chapter.mjs` in a fresh directory with the same structure. Copy the current pair of audit scripts into its `scripts/play/`, then run the command above from that directory. Add `--system Omega-7` for the repair check.
