'use strict';

const cedarSalvageCast={
 fix_bartender:['Ess Vane','Yard steward','That bell came out of a tug we cut up. One ring buys the cutters a round. Two means the tug’s old captain has found the bell again.'],
 junkers_001_m:['Caro Wren','Weighbridge clerk','Put your cup on the scale. Three ounces short. I knew Ess was using the thick-bottomed mugs again.'],
 junkers_002_m:['Len Tavik','Hull appraiser','Run a finger over that table. Every dent was there when it was a hatch. I saved the side with the captain’s initials.'],
 junkers_003_m:['Edan Tack','Recovery pilot','I bought a whole cabin for the price of its copper. Found the owner’s height marks for his kids inside the locker. I kept the door.'],
 junkers_004_m:['Gil Rill','Salvage dispatcher','The yellow tags go back to the owner if we can find one. Blue means you can bid. Please leave the brass one on my lunch.'],
 rogues_001_m:['Ansel Grey','Cache runner','My hold smells of oranges. Empty crates make a good partition. You can see straight through the expensive ones.'],
 rogues_002_m:['Bram Cale','Border pilot','See that nick in the rim? My cup jumped when the hole shut behind me. I keep it turned toward me when somebody asks if I know the way.']
};
const cedarSalvageReports={
 253717:['New York','Buffalo Base'],253718:['Texas','Beaumont Base'],253719:['Hudson','Dawson Base'],
 253720:['Galileo','Padua Base'],253721:['Texas','Beaumont Base'],253722:['New York','Buffalo Base'],
 253723:['Galileo','Padua Base'],253724:['New York','Buffalo Base'],253725:['Galileo','Padua Base']
};
const cedarSalvageRumorPorts={
 131141:['New York','Buffalo Base'],131143:['Galileo','Padua Base'],131146:['New York','Buffalo Base'],
 132597:['New York','Buffalo Base'],132599:['New York','Buffalo Base'],132600:['Galileo','Padua Base'],132601:['New York','Buffalo Base']
};
const cedarSalvageFixes={
 252609:{kind:'hole',target:'Colorado',title:'Red Mesa passage',quote:'Four thousand for the Red Mesa cut. I can put the mouth on your Meridian chart from this table.'},
 252610:{kind:'hole',target:'Texas',title:'Cinder Reach passage',quote:'I brought the cutter home from Cinder Reach through a hole in the cloud. Five thousand for my fix on this side.'},
 252614:{kind:'hole',system:'Colorado',target:'Galileo',title:'Red Mesa to Lens Reach passage',quote:'You’ll need to get to Red Mesa first. Look at the crease in my chart. Five thousand gets you the mouth of the hole there and the system on the other side.'}
};
const cedarSalvageLines={
 131139:'I sold a gold ingot to a man on Hearth. He recognized the little half-moon his forklift had knocked out of it. Paid me anyway.',
 131140:'The Broken Oath bought sidearms here for their Badlands stores. Half their fuel bill is getting around the patrols before they can even start the run home.',
 131141:'I’ve run Nightbloom and relics into Hearth. On the way back I stop at the repair base in the Badlands. Here, put a thumb on the chart.',
 131142:'A runner brings relics out of Ivory Anchor in Lens Reach. Says he has to show a token to the people who pass them across the lock. Never shown it to me.',
 131143:'A patrol comes asking and the yard hands over a pilot with an overdue bill and a hold full of contraband. They go away happy. I keep the border address in my book.',
 131144:'There’s precious little left to cut in the near field. Try the piles off Foundry and the munitions works. If a hull still has its lettering, look twice before you tow it.',
 131145:'Even raiders bring cash through that door. I give them all a chair. Most weeks I end up with their repair bills too.',
 131146:'We watch the relay from here or the Badlands. A station depot on the way home will cover the fuel if the train slips past.',
 131380:'The yard wants us to drive off the Exiles. A couple of our captains think they’re after the Nightbloom run. Either way it’s our hulls that go out there.',
 132597:'I’ve got stores for the Badlands and a thin fee for the run. The patrols sit right where I have to cross the freight line.',
 132598:'Good place to wait for a convoy. Keep an eye toward the eastern piles while you wait. An Exile once watched me watch the same ship.',
 132599:'We brought gold and diamonds back from the Badlands. Someone had knocked every serial off. You can still see where the stamps went.',
 132600:'The Guild watches that long open stretch of Red Mesa. Then you get to the field and the Exiles take over. I buy the relics at Ivory Anchor. Sable Anchor is where I’d put in if I had to turn back.',
 132601:'Badlands Nightbloom pays, but we take all the risk in Meridian. I’ve never seen the people who grow it bring a single case this far themselves.',
 393342:'A civilian escort caught me with pulse fire once. The shield gauge went black while the hull still looked fit for inspection.',
 393346:'I’ve had luck with tachyon and neutron guns against the Brass ships’ molecular shields. I still check the case before I pick a fight.',
 393347:'I put a whole rack of laser fire into a Harvester’s graviton shield. The thing was still lit when I ran dry.',
 393348:'An independent miner showed me his positron case. I quit wasting neutron rounds on that kind of hull after that.',
 393394:'My plasma bank barely scratched a Broken Oath molecular shield. Took me a long walk home to learn that.',
 393406:'I saw a border light fighter on the dealer’s board at the Badlands repair base. Haven’t found another local yard that sells one.',
 393407:'The Cutters have a border freighter on their books. You’ll need someone at Lantern Anchor to vouch for you before you see the price.',
 393408:'When a shipper says the load needs two trips, I show him the depth of my border freighter’s hold. Usually he finds a third pallet.',
 393409:'We cut a very heavy fighter apart last winter. Took us a second shift just to lift the armor off its frame.'
};
