'use strict';

// To add a system's native wrecks: 1. create a file like this one and list it in index.html after frontier-surveys.js.
// 2. Call registerNativeWrecks(system,{offset,ports},rows). Row pos and angles are the retail chart values, unchanged.
// 3. offset moves every fix ([0,0,0] if the game chart is already in retail coordinates). ports ([name,x,z,yaw], retail values) moves the named bases, gates and holes by the same offset.
// 4. Row loot is gun (a pair), turret [registry,count], cargo [good,count] and warheads. A row with none is an empty hull.
// 5. Each row needs an original name, rumor and note. Gating, saves, salvage, bar leads and the notebook follow from the table.

// Rift-5. The offset keeps Crimson Anchor on its existing berth.
registerNativeWrecks('Omega-5',{solarAttitude:true,offset:[7687,50,-9965],legacyPort:'Omega-5 I',fieldRevision:'rift5FieldSurvey',ports:[
 ['Cadiz Base',-7861,10585,0],['Ronneburg Base',11560,-4979,0],
 ['hole:Omega-3',-9094,-15706,-140],['hole:Cambridge',-15991,8815,-90],['hole:Omega-41',-1324,17110,45],
 ['hole:Omega-11',17622,-4038,90],['hole:Omega-7',-6082,-16123,140]
]},[
 {name:'Salt Rind',hull:'Centurion',pos:[1335,0,-4994],angles:[0,0,0],
  rumor:'“The Privateers posted one ship north of everything to count what left the Legion dock. Nobody relieved her.”',
  note:'The seat is cranked fully back and the harness is let out to the last hole. A chalk tally runs along the canopy frame in fives. It stops at thirty-two.'},
 {name:'Borrowed Knife',hull:'Centurion',pos:[3959,0,564],angles:[0,0,0],gun:'Salamanca 1',turret:['Angelito Mk I Turret',1],
  rumor:'“A Privateer flight leader went into the middle of it with guns her wingmen could not afford. Start where the wrecks are thickest and work north.”',
  note:'The gun cases are stencilled with another ship’s name, painted out and painted over. The turret collar is the cheap one. She spent the money on what faced forward.'},
 {name:'Lamp Oil',hull:'Centurion',pos:[6605,0,1941],angles:[0,0,0],
  rumor:'“The Privateers held a line down the east side of the field. Lamp Oil was the north end of it.”',
  note:'The cabin light was rewired to a bottle lamp with a rag wick. The glass is sooted on one side only. She sat facing one way for a long time.'},
 {name:'Second Helping',hull:'Centurion',pos:[7340,0,-924],angles:[0,0,0],
  rumor:'“Second Helping got closer to the Legion’s front door than any Privateer since. Look north of the main scatter, on the plane.”',
  note:'Both rails were unbolted from outside with the right tools. Whoever did it put the cover plates back on afterwards.'},
 {name:'Dry Well',hull:'Centurion',pos:[9565,0,3222],angles:[0,0,0],
  rumor:'“Dry Well went out east of the line, looking for a way round the Legion. There wasn’t one.”',
  note:'The water tank is clean and dry and the filler cap hangs by its chain. There are four full tins in the ration locker.'},
 {name:'Plumb Bob',hull:'Centurion',pos:[7688,300,3298],angles:[70,0,0],
  rumor:'“Middle of the east line, three hundred metres up, standing on end like a builder’s weight.”',
  note:'She stands nearly on end. Somebody hung a brass nut on a string from the canopy bow. The string is wound three times round the frame.'},
 {name:'Quarter Day',hull:'Centurion',pos:[3959,0,3428],angles:[0,0,0],gun:'Angelito Mk I',turret:['Angelito Mk II Turret',1],
  rumor:'“Quarter Day was carrying the rent for her whole wing. The cash went home with somebody. The guns didn’t.”',
  note:'An empty strongbox is bolted where the second seat should be. The lid is open and the key is in the lock. Nobody touched the rails or the turret behind it.'},
 {name:'Far Post',hull:'Centurion',pos:[10864,0,5936],angles:[0,0,0],
  rumor:'“The south end of the east line was a ship called Far Post. She is the easternmost thing in the whole field.”',
  note:'The radio is tuned to the Privateer dock. The volume knob was turned up until it broke off, and it is lying in the footwell.'},
 {name:'Slow Kettle',hull:'Stiletto',pos:[-2853,0,4881],angles:[0,0,0],
  rumor:'“Slow Kettle is the wreck nearest the Privateer dock. Her pilot always said she’d be the first one there.”',
  note:'A heating coil is clamped to the coolant line with a tin cup sitting in it. The cup has a lid, and the lid has a notch worn by a spoon.'},
 {name:'North Peg',hull:'Stiletto',pos:[-4224,0,-2205],angles:[0,0,0],
  rumor:'“The Legion kept a marker ship out west of the field so the others could take a bearing home. She is still out there.”',
  note:'The position lamp housing is intact and the lens is clean. I found a spare bulb under the seat, wrapped in a sock.'},
 {name:'Paid Twice',hull:'Stiletto',pos:[2732,0,2222],angles:[0,0,0],gun:'Natter',turret:['Roter Blitz Turret',1],
  rumor:'“The Legion sold that pilot her guns, then stopped the price out of her share as well. The turret was the only thing aboard she owned outright.”',
  note:'Two receipts are tucked behind the gun breaker, both for the same pair of guns. The turret has a different maker’s plate and a hand-filed key.'},
 {name:'Low Stool',hull:'Stiletto',pos:[3356,-200,7067],angles:[30,0,50],
  rumor:'“South of the centre and two hundred metres down. The Legion mechanic who flew Low Stool was too short for the seat.”',
  note:'A wooden block is screwed to the seat pan and two more to the pedals. The harness has an extra hole punched through with a hot rod.'},
 {name:'Bent Nail',hull:'Stiletto',pos:[468,0,5408],angles:[0,0,0],
  rumor:'“West of the big scatter, on the plane. Bent Nail took a hit early and flew another hour on it.”',
  note:'The port wing root is held by four bolts and one nail, hammered over. All four bolts sheared. The nail held.'},
 {name:'Tally Stick',hull:'Stiletto',pos:[8049,0,10459],angles:[0,0,0],gun:'Natterturn',turret:['Natter Turret',1],
  rumor:'“The Legion’s best pair of guns went south-east with their paymaster and never came back. The Privateers didn’t find her either.”',
  note:'A notched stick is wedged behind the gun breakers. It was split lengthwise and one half is missing. Both guns are greased and capped.'},
 {name:'High Shelf',hull:'Stiletto',pos:[6099,600,14077],angles:[30,0,10],
  rumor:'“Furthest south and six hundred metres up. Sweep only the plane and you will pass under High Shelf without knowing.”',
  note:'She is well above the plane and south of all the others. The harness is buckled across an empty seat and the hatch was closed from outside.'},
 {name:'Wet Match',hull:'Stiletto',pos:[4511,0,7368],angles:[50,30,0],
  rumor:'“Wet Match never fired a shot. Everyone at the Legion dock can tell you whose fault that was. They all name someone different.”',
  note:'Both gun breakers are off, with a tag wired through them. The tag says tested. It has a date and a signature.'},
 {name:'Odd Glove',hull:'Centurion',pos:[7089,0,7015],angles:[0,0,0],
  rumor:'“One Privateer came off the east line and chased the Legion south. Odd Glove got further than she should have.”',
  note:'There is one flight glove on the dash, a left. The right-hand grip is worn to bare metal. I don’t think the pilot ever owned the other glove.'},
 {name:'Chalk Mark',hull:'Centurion',pos:[6075,200,4564],angles:[40,0,20],
  rumor:'“The east line’s spotter sat two hundred metres high and called the shots for the rest. They called her Chalk Mark.”',
  note:'Range rings are drawn on the inside of the canopy in chalk. There is a thumb smear where the centre was moved. The rails are bare.'},
 {name:'Left Hand',hull:'Centurion',pos:[4557,0,1425],angles:[0,0,0],
  rumor:'“Borrowed Knife had one wingman. He is still there, about a kilometre off and level with her.”',
  note:'Every switch on the panel has been moved to the left side on a home-made bracket. The right armrest has a cup holder wired to it.'},
 {name:'Bell Rope',hull:'Centurion',pos:[1857,300,4070],angles:[80,0,0],
  rumor:'“Bell Rope stands on end three hundred metres over the plane. From below you will take her for a marker pole.”',
  note:'She stands almost straight up and down. A length of cord runs from the canopy latch to the stick, with a knot every hand’s width.'},
 {name:'Cold Supper',hull:'Stiletto',pos:[3388,0,9616],angles:[0,0,0],
  rumor:'“Cold Supper is a long way south, alone. A year later the Legion dock was still laying her place at the table.”',
  note:'A meal tin is clipped to the dash with the fork still in it. The pilot ate half and put the lid back on crooked.'},
 {name:'Heel Tap',hull:'Stiletto',pos:[1492,0,4528],angles:[60,-10,10],
  rumor:'“Heel Tap’s pilot was the Legion’s cobbler before he flew. He is under Bell Rope, a little south and west.”',
  note:'The rudder pedals are resoled with boot rubber, neatly nailed. One pedal is worn through to the metal. The other is nearly new.'},
 {name:'Coal Scuttle',hull:'Stiletto',pos:[630,-400,525],angles:[25,9,4],
  rumor:'“Four hundred metres down, west of the middle. The Legion had Coal Scuttle down as a deserter until a tug crew saw her.”',
  note:'I found her well under everything else. The canopy release was pulled. The seat straps were cut, not unbuckled.'},
 {name:'Thin Soup',hull:'Stiletto',pos:[2989,0,-2113],angles:[0,0,0],
  rumor:'“Thin Soup turned for home with nothing left on her rails. She covered about half the distance.”',
  note:'The fuel cock is turned to the reserve cell. The reserve cell is split along the weld.'},
 {name:'Hat Peg',hull:'Stiletto',pos:[5044,-200,236],angles:[20,0,30],
  rumor:'“One Legion pilot dropped two hundred metres under the fight to come up behind the Privateer leader. Look low, east of the Knife.”',
  note:'She lies canted over, low and east of the Privateer leader’s wreck. The trigger guard is taped open.'},
 {name:'Side Saddle',hull:'Stiletto',pos:[7149,0,4779],angles:[0,0,90],
  rumor:'“A Legion ship got in among the east line and stayed there. She is lying on one wingtip beside the spotter.”',
  note:'She is rolled a quarter turn with one wing straight up. The seat cushion is strapped to the left wall. The pilot flew her like this on purpose.'},
 {name:'Last Rung',hull:'Stiletto',pos:[8936,0,5543],angles:[0,0,0],
  rumor:'“Last Rung followed the Privateer line all the way down its length. The Legion wrote up her gunnery without her.”',
  note:'Eleven small ladders are scratched under the canopy rail, each with one more rung than the last. The twelfth has two sides and no rungs.'}
]);

// Rift-41. The offset keeps Cedar Gate on its existing berth.
registerNativeWrecks('Omega-41',{solarAttitude:true,offset:[-10913,50,-5422],legacyPort:'Omega-41 I',fieldRevision:'rift41FieldSurvey',ports:[
 ['Freeport 5',10739,6042,0],['Leon Base',-7599,14227,0],
 ['hole:Omicron Theta',17057,-4618,110],['hole:Omega-11',-3712,-16723,180],['hole:Omicron Gamma',10814,13879,70],['hole:Omega-5',-17089,1242,-90]
]},[
 {name:'Lamplighter',hull:'Sabre',pos:[-13446,100,-7547],angles:[-20,30,20],gun:'ARCHANGEL',warheads:10,
  rumor:'“A Legion pilot came through with two guns nobody at this bar could put a maker to. She went out west, a hundred metres over the plane. Nobody heard from her after that.”',
  note:'The two long guns have no maker’s plate, only a stamped row of nine dots. There are ten rounds in the rack, banded like the ones I have seen on Guild wrecks. She did not buy those at a Legion dock.'},
 {name:'Slow Dowry',hull:'Clydesdale',pos:[-115,-100,-6826],angles:[40,-60,30],gun:'Heavy Starbeam',turret:['Flashpoint Turret',4],cargo:['Diamonds',20],
  rumor:'“A freighter left Rift-11 with twenty sleeves of diamonds and four turrets to keep them. She is a hundred metres under the plane, a long way north-west of Cedar Gate.”',
  note:'Twenty sleeves in a rack built for forty, all on the port side. Four turret collars, and every one is trained aft.'}
]);
