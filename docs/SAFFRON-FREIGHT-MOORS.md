# Freight moorings at the four Union excavators

A medium freighter uses the lower collar at Union Silver One, Union Copper Two, Union Copper Three and Union Silver Four. A large freighter uses the collar 130.31 m above it. A claim train loading silver or copper occupies the lower collar and leaves the upper one available. The four source objects use the same Independent Miners Guild excavator hull. Their individual bearings and silver or copper exchanges come from the system chart. [BW03 objects](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/UNIVERSE/SYSTEMS/BW03/Bw03.ini#L771-L827) · [Roid_Miner2 freight classes](https://github.com/Makeshift/freelancer_binis/blob/777221c0be87d3db86fb5769ba5b0827ab975f82/fl_release/DATA/SOLAR/solararch.ini#L1968-L1984)

| Freight class | Local mount (x, y, z), metres | Inner hold z | Outer hold z |
| --- | --- | ---: | ---: |
| Medium, A | 0.154328, 0.578537, 115.852715 | 416.887482 | 469.377960 |
| Large, B | 0.154333, 130.884949, 115.852715 | 419.527496 | 472.296906 |

A pilot resuming an older visit keeps the side-by-side collars, old approach sightlines and any latched claim train. A fresh independent entry adopts the stacked hulls. Saves made during either visit now retain the physical approach or launch, including elapsed time and velocity. Earlier builds stored the pilot’s airborne pose but omitted the elapsed Omega-7 docking sequence. Those original saves reopen at the recorded position on the matching chart. The legacy side collars retain their animated jaws.

On a surveyed rig, open **Transfer camera → Coupler close-up** at the exchange. Six shoes grip the bow probe. Use **Release mooring** from that view to see them open before the ship moves. The lower head stays on the stern pump. For large ships the pump pays out a reinforced hose, raising a second head during final approach. It waits for the probe to clear before descending. A claim train on the lower head can stay connected throughout.

Both the rendered parts and their collision surfaces follow the saved docking clock. Run `node --test tests/ore-transfer.test.mjs` to check the two heads, the NPC bow probe and resuming mid-stroke.

A Chapter 13 Anvil Expedition crossed the built gate from Copperfield (Stuttgart) in Chrome Canvas. At 30.753 km from Union Silver One the pilot selected the mine under Local chart → Ports and ordered docking. Reloading at 2.000 seconds into the upper approach restored the same position and time. The desk sold one Silver for 14 credits. Launch released the freighter at the upper outer hold with its Silver aboard, and O identified ten gun cases. The regression also exercises the old side collars, medium-collar occupancy and preservation of a partially transferred train manifest.
