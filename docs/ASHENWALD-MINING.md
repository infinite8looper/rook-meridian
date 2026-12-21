# The seven Ashenwald mining berths

Enter Ashenwald from Eisenmark through the built gate, or take the natural passage from Forge Vale. Select a works under **Local chart → Ports**. F2 flies to it, O scans the battery and F3 requests a freight coupling. A medium freighter uses the lower coupling; a large freighter uses the upper one. The exchange opens at the ship. **Transfer camera**, **Cutter watch** and **Process skid** show the same machinery flying alongside the pilot.

| RH05 miner | Meridian freight desk | Original position (m) | Yaw | Export | Credits per unit |
| --- | --- | --- | ---: | --- | ---: |
| 1 | Cinder Sieve One | 31059, 0, 553 | −50° | Diamonds | 22 |
| 2 | Cinder Sieve Two | 31436, 0, 2325 | −115° | Diamonds | 22 |
| 3 | Cinder Sieve Three | 30422, 0, 3423 | 180° | Diamonds | 22 |
| 4 | Copper Rest Cobalt Four | −21772, 0, 8118 | 25° | Cobalt | 12 |
| 6 | Copper Rest Copper Six | −18379, 0, 7054 | −30° | Copper | 4 |
| 7 | Copper Rest Copper Seven | −17736, 0, 9283 | −70° | Copper | 4 |
| 9 | Copper Rest Cobalt Nine | −23426, 0, 11148 | 115° | Cobalt | 12 |

The eastern three belong to Daumann Heavy Construction. All sell through `rh_m_diamond_miner`. The western four belong to Kruger Minerals. Four and Nine share `co_khc_cobalt_miner`; Six and Seven share `co_khc_copper_miner`. These three desks buy incoming freight under their own market rows. For example, Kruger bids for diamonds at 0.8333 of base price. A pilot can buy a diamond in the east and sell it directly to a western cutter. [Eastern placements](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/RH05/Rh05.ini#L846-L891) · [Western placements](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/RH05/Rh05.ini#L1084-L1143) · [Commodity markets](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/EQUIPMENT/market_commodities.ini)

All seven use the working `Roid_Miner2` hull. Its 5 m docking spheres serve medium and large freight at separate heights. Its `mining_co_02` outfit puts four grade-one, four grade-two and two grade-three corporate turrets on ten measured foundations. Both cutters press against the fixed 60 m working face. The eastern faces are lava, the cobalt faces use `ast_solar_mineable_60`, and the copper faces use `ast_solar_mineable2_60`. Ashenwald retains face orientation and uses original Meridian meshes, pigments, screens and assay bins. The level-12 pilot at Four holds a three-degree aim cone for 0.30 s. The six level-13 pilots use two degrees and 0.25 s. The shared excavator battery governs turret fire and physical clearance. [Solar hull](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SOLAR/solararch.ini#L1968-L1984) · [Outfit](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SOLAR/loadouts.ini#L5521-L5551) · [Working faces](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/RH05/Rh05.ini#L3358-L3393) · [Solar pilots](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/MISSIONS/pilots_population.ini#L1284-L1341)

Every fix uses the existing Ring Finger wreck-chart offset of +19,458, +50, −18,863 m. Copper Rest Station (Leipzig, RH05_01) keeps its existing berth centre. Sable Rest Station (Bautzen, RH05_02) sits at its original position relative to the eastern mine. The district includes three four-tank racks beneath Copper Rest and four two-tank racks beneath Sable Rest. A pilot already flying or moored on the earlier chart keeps that visit. Returning independently, or first entering on a newly issued independent contract, grants the survey. Active campaign chapters keep their authored charts. The wider field ecology, industrial escorts and mining-area buoy routes remain separate work.

![Diamond cutters working the lava face](https://infinite8looper.github.io/rook-meridian/previews/ashenwald-diamond-cutter.webp?capture=28991a9d916f7ca9)

![Copper Rest Cobalt Four's assay deck](https://infinite8looper.github.io/rook-meridian/previews/ashenwald-cobalt-assay.webp?capture=43c06d7b2f4c052e)

![Copper Rest Copper Six's freight exchange](https://infinite8looper.github.io/rook-meridian/previews/ashenwald-copper-exchange.webp?capture=e8df91a442253a32)

Two postcampaign Chrome flights used the normal chart and freight controls after staging their pilots at the departure passage. An Anvil Expedition crossed the Eisenmark gate and flew 44.275 km to Cinder Sieve One. Cold Continue restored its upper coupling approach at 2.000 s. A diamond cost 22 credits and remained aboard on release. An independent Lantern Expedition crossed the Forge Vale hole, flew 60.912 km to Cobalt Nine, reopened its lower approach at the same clock and bought cobalt for 12 credits. Both pilots scanned all ten turrets after releasing. The regional census checks the seven source positions, all three market prices, both companies and the two coupling sizes in Free Flight and after chapter 13. [Regression tests](../tests/ashenwald-extractors.test.mjs)
