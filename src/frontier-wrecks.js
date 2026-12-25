'use strict';

// Frontier wreck records. See rift-wrecks.js for the source chart convention.

// Translate the whole Far Passage chart together to preserve its freeport berth.
registerNativeWrecks('Bering',{offset:[-21397,50,-223],orientStations:true,ports:[
 ['Freeport 2',21223,843,90],['Pacifica Base',-21391,7246,0],
 ['gate:Hamburg',3814,38026,-20],['gate:Texas',-4180,-40330,-145],
 ['hole:Hamburg',-12284,23611,0],['hole:Hudson',-26302,-8154,-90]
],lanes:[
 {from:'gate:Hamburg',to:'Freeport 2',rings:[[4876,35808],[8017,28997],[11158,22187],[14298,15376],[17439,8565],[20580,1755]]},
 {from:'gate:Texas',to:'Freeport 2',rings:[[-3006,-38227],[909,-31830],[4823,-25432],[8738,-19035],[12652,-12638],[16567,-6240],[20481,157]]}
]},[
 {name:'Thumbprint',hull:'Hawk',pos:[-21322,1000,26467],angles:[54,58,49],gun:'Adv. Tarantula',
  search:{landmark:'Miners’ Rock',start:[-21600,1000,29800],end:[-21600,1000,23700],bearing:'South sweep',
   record:'Last watch · running south, 1 km above the shipping plane. Watch for a weak return.'},
  interference:{pos:[-21320,1000,26468],r:1000,loss:.5},
  rumor:'“Try the southern side of the miners’ rock, a kilometre above the shipping plane. Thumbprint used to go quiet there while the patrol passed.”',
  note:'There’s a greasy whorl on the inside of the canopy. The pilot left both particle guns on their rails. Someone took the seat cushion.'}
]);

// The dust exclusion is a population boundary. Only the inner 6 km harms a hull.
// The old survey line passes clear of the claim on its eastern side.
nativeWreckCharts.Bering.place=()=>{
 const pieces=[[-22000,1000,29800,170],[-22167,930,30038,65],[-21914,1084,29540,46],[-22221,960,29690,32]];
 for(const [i,[x,y,z,r]] of pieces.entries()){
  add('rock',i?'Claim fragment '+i:'Miners’ Rock · old claim',nativeWreckPoint('Bering',[x,y,z]),
   {model:[4,2,8,5][i],scale:r,r,yaw:i*1.3+.2,roll:i*.84,spin:.002,ore:0,hp:i?140:Infinity,fieldRock:true});
 }
};
nativeWreckCharts.Bering.primary={
 name:'Far Passage primary',pos:nativeWreckPoint('Bering',[0,0,0]),radius:1000,color:'#ffe5a8',
 atmosphere:6000,lethalCenter:nativeWreckPoint('Bering',[9,0,28]),lethalRadius:6000,damage:100
};

// needs names the survey flag of a system whose chart is already in retail coordinates.

// Veil-17. The offset keeps Glass Gate Station on its existing berth. The folds and the gate move with it.
registerNativeWrecks('Sigma-17',{offset:[12200,50,13028],ports:[
 ['Atka Research Station',-12374,-12408,0],
 ['hole:Omicron Theta',15733,14439,0],['hole:Sigma-19',-9401,-21261,-160],['hole:Sigma-13',-22441,-10245,-135],['gate:Sigma-19',7528,-31099,-150]
]},[
 {name:'Brood Hen',hull:'Rhino',pos:[20785,0,-2621],angles:[40,0,20],gun:'Heavy Starbeam',turret:['Adv. Starbeam Turret',5],cargo:['Alien Organisms',20],
  search:{landmark:'Incubator beacon',start:[17500,0,-2900],end:[23900,0,-2900],bearing:'East sweep',
   record:'Feed pump still ticking east of the beacon. Stay level. Leave twenty spaces for live cargo.'},
  rumor:'“The Brood Hen took twenty live flasks out past the last beacon, with five turrets to mind them. She is a long way east of the station and a little north of its line.”',
  note:'The flasks ride in a crate packed with straw, and somebody pencilled a hen on the lid. All five turrets are trained out to starboard. Nothing is trained to port.'},
 {name:'Strike Plate',hull:'Hammerhead',pos:[13065,0,16750],angles:[143,10,57],gun:'BLUE BLAZE',turret:['Gunslinger Mk I Turret',1],warheads:10,
  search:{landmark:'Guild listening post',start:[14800,0,14900],end:[11100,0,18300],bearing:'Northwest sweep',
   record:'Watch change · blue muzzle flashes to the northwest. Follow the old patrol track.'},
  rumor:'“A Guild hunter sat off the Hollow Lantern fold for a month with two blue guns no dealer would price. Look northwest of the fold, inside four kilometres.”',
  note:'She lies nearly on her back. The two guns are a blue I have not seen on any rack, with no plate and a striker worn bright on each. The ten rounds beside them carry the Guild’s thumb-wide bands.'}
]);

// Veil-19. The survey shares the liner’s existing berth as its chart origin.
registerNativeWrecks('Sigma-19',{offset:[-460,50,-16392]},[
 {name:'Garden Gate',hull:'Stiletto',pos:[-15952,200,-21049],angles:[45,0,30],gun:'Wyrm Type 1',turret:['Dragoon Type 1 Turret',1],cargo:['Cardamine',20],
  rumor:'“She ran Nightbloom to Crimson Gate’s back door on Castaway guns. Her last bearing was north of the station and well to the west, two hundred metres over the plane.”',
  note:'Twenty cartons under a false deck, each tied with garden twine. The guns are Castaway work on a hull the Castaways never built. Whoever fitted them signed the bracket.'},
 {name:'Gauge Glass',hull:'Falcon',pos:[8672,0,-24758],angles:[40,35,-30],gun:'Sunblast B',turret:['Skyblast A Turret',1],
  rumor:'“The Harvesters lost an escort almost due north of Crimson Gate, further out than their rigs ever went. Her turret was a class better than her guns.”',
  note:'A sight glass from a fuel rig is wired to the dash, half full of something amber. The turret is newer than the guns, and its collar is in another crew’s paint.'},
 {name:'Spade Work',hull:'Centurion',pos:[20803,0,20244],angles:[30,0,30],gun:'Angelito Mk II',turret:['Angelito Mk I Turret',1],cargo:['Artifacts',20],
  rumor:'“A Privateer came through from the Hollow systems with twenty pieces he had dug out of somewhere. He is east of Crimson Gate and a little south, on the plane.”',
  note:'Twenty pieces wrapped in sacking. Each has a tag in a neat hand giving the depth, the date and which wall. There is dried mud on the rudder pedals.'}
]);

// Bw07 uses the liner as a common reference for gates, wrecks, gas and traffic.
const veil19MinerRoute=[{from:'gate:Honshu',to:'Gas Miner Ogashawa',rings:[
 [-29817,-16595],[-25543,-10431],[-21270,-4268],[-16997,1895]]}];
const veil19Moons=[
 {name:'Deep Bell',fix:[8085,0,-31556],tilt:.24,roll:-.18,
  note:'Two blue worlds in the same clearing. The eastern one has a pale curl in its cloud belt that kept turning after I cut the engine.'},
 {name:'Last Lantern',fix:[3176,0,-33154],tilt:-.47,roll:.34,
  note:'From this side of the clearing the other world hangs just over the clouds. The radiation counter is still moving with both of them in plain sight.'}
];
const veil19Suns=[
 {name:'Veil-19 primary',pos:nativeWreckPoint('Sigma-19',[3803,0,2669]),lethalCenter:nativeWreckPoint('Sigma-19',[3505,0,2669]),
  radius:1000,atmosphere:9000,lethalRadius:8000,texture:'blueStar',tint:[.80,.89,1],color:'#c4ebff',
  note:'The brighter disk lit the liner on one side. My heat alarm came on about a kilometre inside the atmosphere warning.',photosphere:true,lightPos:nativeWreckPoint('Sigma-19',[0,0,0])},
 {name:'Veil-19 companion',pos:nativeWreckPoint('Sigma-19',[21102,0,-6634]),lethalCenter:nativeWreckPoint('Sigma-19',[21251,0,-6634]),
  radius:1000,atmosphere:8000,lethalRadius:7000,texture:'yellowStar',tint:[1,.96,.85],color:'#fff2b8',photosphere:true,
  note:'A yellow pinprick in a broad blue-green glow. I logged them separately after the glass darkened enough to see the centre.'}
];
function veil19Photosphere(star){return stellarPhotosphere(star,'Sigma-19',star.tint)}
function placeVeil19Landmarks(restore=false,arrival=null){
 const miner=laneRoutePort('Gas Miner Ogashawa'),liner=laneRoutePort('Luxury Liner Laniakea'),hiran=laneRoutePort('Hiran');
 miner.pos=veil19Point([-16585,0,3026]);miner.yaw=Math.PI/4;
 liner.pos=veil19Point([286,0,17012]);liner.yaw=-70*Math.PI/180;
 // Hiran keeps the expanded landing service and 65 km horizon. Lay its
 // approach on the native traffic plane facing the liner, clear of its berth.
 hiran.pos=veil19Point([988,0,19607]);hiran.r=hiran.scale=2000;hiran.texture='iceGas';
 hiran.landingRing=V.add(hiran.pos,V.mul(V.unit(V.sub(liner.pos,hiran.pos)),2084));
 placeChartedPlanet(hiran,...frontierHorizons['Sigma-19']);
 // Tilt the expanded horizon away from the twin suns while retaining clearance
 // for both Veil-17 passages, the star survey shells and all refinery moors.
 // The chart datum and receiving ring stay fixed above the traffic plane.
 const horizon=[-.20,-Math.sqrt(1-.20**2-.40**2),.40];
 const expanded=V.add(hiran.orbitalChart.origin,V.mul(horizon,hiran.r+3000));
 const legacy=restore&&!arrival&&p.loc?.pos&&!p.port&&!p.veil19MinerSurvey;
 const obstructed=legacy&&(p.veil19MinerSurvey===false||dist(expanded,p.loc.pos)<hiran.r+150||
  [miner.pos,...veil19MinerFixes.map(([x,y,z])=>veil19Point([x,y,z]))].some(pos=>dist(p.loc.pos,pos)<400));
 p.veil19MinerSurvey=!obstructed;
 if(obstructed){
  // An older pilot can be in the new surface or a newly built extractor.
  // Leave that saved flight in its original chart until the next arrival.
  const prior=[-.35,-Math.sqrt(1-.35**2-.425**2),.425];
  hiran.pos=V.add(hiran.orbitalChart.origin,V.mul(prior,hiran.r+1800));
 }else{hiran.pos=expanded;placeVeil19Miners(miner)}
 for(const e of [miner,liner,hiran]){
  const known=p.localDiscoveries?.[locationKey(e)];if(known)known.position=contactFix(e).slice();
 }
 for(const {name,fix,tilt,roll} of veil19Moons)add('planet',name,veil19Point(fix),{
  uninhabited:true,surveySurface:true,r:1000,scale:1000,avoidRadius:1170,texture:'cobalt',polarBasis:V.basis(0,tilt,roll),spin:tilt
 });
 for(const [i,star] of veil19Suns.entries())add('planet',star.name,star.pos.slice(),{
  uninhabited:true,r:star.radius,scale:star.radius,avoidRadius:star.atmosphere+dist(star.pos,star.lethalCenter),
  veil19Star:i,texture:star.texture,vesselClass:i?'Yellow star':'Blue star',surveyRange:star.atmosphere+1350
 });
}
function placeVeil19Atmospheres(){
 const companion=veil19Suns[1],hiran=laneRoutePort('Hiran');
 hazardZones.push({name:companion.name,kind:'stellar atmosphere',pos:companion.pos,r:companion.atmosphere,star:companion});
 for(const body of [hiran,...veil19Moons.map(m=>laneRoutePort(m.name))]){
  const primary=body===hiran;
  hazardZones.push({name:body.name,kind:'planetary atmosphere',pos:body.pos,r:body.r+(primary?100:150),
   star:{lethalRadius:body.r+(primary?100:75),damage:2000000}});
 }
}

// Drift-23. The surveyed chart is already in retail coordinates.
registerNativeWrecks('Tau-23',{needs:'verdantSurvey'},[
 {name:'Deep Pocket',ordnance:[['launcher/Wasp',5],['mine/mooring',5],['countermeasure/spangle',20]],hull:'Barracuda',pos:[7302,-1000,10479],angles:[45,0,50],gun:'Winchester Mk II',turret:['Gunslinger Mk I Turret',1],
  rumor:'“A Guild hunter followed a warrant into the first mine bank and went under it to wait. A full kilometre under. Nobody told him the warrant was paid.”',
  note:'She lies a kilometre under the plane with the mines overhead. The pilot sewed a pocket inside the seat cover. It holds a dock chit for two guns and a turret, paid in full.'},
 {name:'Milk Run',trainPaint:'#87816c',hull:'Train',scale:32,pos:[21340,0,22673],angles:[30,0,20],pods:[4,6,3,2],cargo:['Beryllium',15],
  rumor:'“The beryllium train ran the same four wagons every week until the week it didn’t. Fifteen cases. A long way south of Verdant Gate and a little east.”',
  note:'Four wagons, loaded four, six, three and two. The driver chalked each count on its coupling and initialled it. The initials change at the third wagon.'}
]);

// Drift-31. The surveyed chart is already in retail coordinates.
registerNativeWrecks('Tau-31',{needs:'cedarSurvey'},[
 {name:'Site Hut',hull:'Rhino',pos:[-2591,0,-15716],angles:[30,0,20],gun:'Heavy Starbeam',turret:['Adv. Starbeam Turret',5],cargo:['Construction Machinery',20],
  rumor:'“The Site Hut was bringing twenty crates of plant for the works and never signed in. Her course ran north of Cedar Hollow and west of the Drift-23 lane.”',
  note:'Twenty crates of plant, strapped down and labelled for a works that was never finished. Somebody hung a kettle and two mugs from the turret ring.'},
 {name:'Pressed Flower',ordnance:[['countermeasure/spangle',20]],hull:'Hawk',pos:[-10213,0,-28016],angles:[30,30,20],gun:'Suncannon B',
  rumor:'“One of the Golden Petals flew escort for a freighter she had no business near. Find the freighter first. She is past it, further north and further west.”',
  note:'A flower is pressed flat under the canopy seal. It has five petals and has gone the colour of paper. Both guns are on their rails. The flare cover is missing. Twenty copper caps gleam through the torn canvas sleeve.'}
]);

// Copperfield. The offset puts the retail position of Cedar Rest Station on its existing berth. No port moves.
registerNativeWrecks('Stuttgart',{offset:[41203,50,37199]},[
 {name:'Beat Book',hull:'Banshee',pos:[-28557,500,42245],angles:[30,45,50],gun:'StealthBlade Mk II',
  rumor:'“Two Watch pilots flew the southern beat as a pair. Beat Book kept low, five hundred metres over the plane. A long way south of Cedar Rest and a little east.”',
  note:'The patrol book is still clipped to the knee board. Every entry reads nothing to report. The last one is not signed.'},
 {name:'Whistle Cord',hull:'Banshee',pos:[-27468,2000,40234],angles:[20,60,40],gun:'Stealthblade Mk I',
  rumor:'“Whistle Cord flew top cover for the Beat Book, two thousand metres up. Find the low one first, then look north of her and high.”',
  note:'A whistle hangs from the canopy bow on a braided cord. Her guns are a mark older than her partner’s. The Watch gave the better pair to the pilot who flew low.'},
 {name:'Hat Box',hull:'Armored Transport',scale:15,pos:[62235,-1000,11231],angles:[30,45,70],turret:['Starbeam Turret',6],cargo:['Luxury Consumer Goods',10],
  rumor:'“An armoured lighter went out east with ten cases of finery for somebody’s wedding. She is far east of Cedar Rest and south of its line, a kilometre under the plane.”',
  note:'Ten cases. The top one is a hat box with the ribbon still tied. Six of her nine turrets came away clean, and the other three are welded to the hull.'},
 {name:'Oiled Rag',hull:'Stiletto',pos:[-51484,0,52389],angles:[-56,61,118],gun:'Natter',turret:['Natter Turret',1],cargo:['Light Arms',20],
  rumor:'“The Legion sent twenty cases of small arms south for a rising that never rose. Their courier is a long way south of Cedar Rest and a little west.”',
  note:'Twenty cases of light arms, and every piece in them is wrapped in an oiled rag. The rags were all cut from one blue curtain.'},
 {name:'Cold Buffet',hull:'Transport',scale:15,pos:[77324,0,-19531],angles:[20,0,30],cargo:['Luxury Food',20],
  rumor:'“The caterers still bill the yard for a transport that left with two pods of table delicacies. She went further east than the armoured lighter and not as far south.”',
  note:'Two pods of ten cases each, packed in ice that is long gone. The manifest lists the courses in order. Someone ticked them off as far as the fish.'}
]);

// Ashenwald. The offset puts the retail position of Copper Rest Station on its existing berth. No port moves.
registerNativeWrecks('Dresden',{offset:[19458,50,-18863]},[
 {name:'Ring Finger',hull:'Humpback',pos:[-6314,0,-31379],angles:[20,0,10],gun:'Adv. Starbeam',turret:['Adv. Starbeam Turret',4],cargo:['Diamonds',20],
  rumor:'“A freighter left the diamond cut with twenty sleeves and four turrets, and turned north instead of home. She is far north of Copper Rest and a little east.”',
  note:'Twenty sleeves in the port rack. One has been opened and closed again. There is a band of ship’s wire on the dash, bent to fit a finger.'}
]);

// Wayfarer. The surveyed chart is already in retail coordinates.
registerNativeWrecks('Magellan',{needs:'wayfarerSurvey'},[
 {name:'Spare Ring',hull:'Transport',scale:20,pos:[-25659,3000,38036],angles:[0,0,0],cargo:['Gate/Lane Parts',13],
  interference:{pos:[-25640,3000,38045],r:800,loss:.6},
  rumor:'“A transport with thirteen cases of lane parts climbed three kilometres over the plane to get round the ice. South-west of Slate Anchor. She never came back down.”',
  note:'Thirteen cases, and each holds part of one lane ring. Somebody laid a whole ring out on the pod floor to see what was missing. There is a gap the width of two cases.'}
]);

// Solstice. The offset puts the retail position of Juniper Anchor Station on its existing berth. No port moves.
registerNativeWrecks('Cortez',{offset:[-3092,50,-23138]},[
 {name:'Sinking Fund',hull:'Armored Transport',scale:15,pos:[-27337,-2000,9704],angles:[10,0,20],turret:['Starbeam Turret',6],cargo:['Gold',10],
  interference:{pos:[-27337,-2000,9708],r:1000,loss:.5},
  rumor:'“Ten bars of gold went west in an armoured lighter, and the insurers paid out inside the week. She is west of Juniper Anchor and north of its line, two kilometres under the plane.”',
  note:'The strongroom door stands open. Ten bars on the manifest. I counted nine collars on the hull and three of them twisted shut.'}
]);

// The two interchanges in Iw06 are open space between consecutive lane ends.
registerNativeWrecks('Galileo',{
 offset:[43073,50,34281],orientStations:true,legacyPort:'Galileo I',wreckFuseDamage:retailGunDamage(10).damage,
 ports:[
  ['Leiden Base',-43247,-33661,0],['Padua Base',-20375,22166,0],
  ['gate:Colorado',-638,37264,-35],['gate:Shikoku',10194,-50276,151],
  ['hole:Colorado',-16788,24596,0],['hole:Kepler',-42308,-28758,90],['hole:Shikoku',-43012,-41995,180]
 ],lanes:[
  {from:'gate:Colorado',to:'South Lens interchange',rings:[[836,35141],[5176,29024],[9515,22907],[13855,16790],[18195,10673]]},
  {from:'South Lens interchange',to:'North Lens interchange',rings:[[18135,9034],[13432,3192],[8728,-2650],[4025,-8492],[-679,-14333],[-5383,-20175]]},
  {from:'gate:Shikoku',to:'North Lens interchange',rings:[[9024,-47983],[5368,-41434],[1712,-34886],[-1944,-28337],[-5600,-21789]]}
 ],place(restore,arrival){
  world=world.filter(e=>e.name!=='Galileo I');
  setupLensBases(restore,arrival);
  placeLensLookouts();
  for(const [name,x,z] of [['South Lens interchange',18165,9853.5],['North Lens interchange',-5491.5,-20982]]){
   add('beacon',name,nativeWreckPoint('Galileo',[x,0,z]),{laneJunction:true,r:9,scale:3});
  }
  for(const e of world)if(e.kind==='hole')e.chartedFold=true;
 }
},[
 // The solar archetype references co_fighter.cmp. The similarly named loot record uses pi_freighter.
 {name:'Counterweight',hull:'Legionnaire',pos:[-15553,300,9164],angles:[20,0,20],gun:'Vassago',turret:['Badariel Turret',1],cargo:['Artifacts',20],
  rumor:'“The Counterweight never made her turn for the Colorado hole. Her last call put her above the traffic plane, northeast of the southern rock berth.”',
  note:'A brass weight hangs over the pilot’s chart. They used it to hold the paper down. The cargo seals are still intact.'},
 {name:'Night Dispensary',hull:'Two-pod Transport',scale:18,pos:[-22457,600,-29901],angles:[20,0,80],podPaint:'#975449',fixedTurrets:5,pods:[10,10],cargo:['Pharmaceuticals',20],
  rumor:'“Look east of the northern rock berth for two red medicine pods. The Night Dispensary filed a separate claim ticket for each one.”',
  note:'Each red pod has its own cold-chain recorder. The clocks stopped five minutes apart. Ten cases in each, all stamped for the same ward.'}
]);

// The two house charts already use native coordinates, including the altitude
// of the traffic plane. A pilot can follow these leads between story orders.
registerNativeWrecks('Leeds',{needs:'greyhavenSurvey',solarAttitude:true,campaignWrecks:true,individualFittings:true,wreckFuseDamage:retailGunDamage(10).damage},[
 {name:'Walking Wages',strippedWings:true,hull:'Dagger',pos:[-25288,-500,47727],angles:[-5,-16,60],gun:'Dragoon Type 2',turret:['Dragoon Type 1 Turret',1],
  search:{landmark:'West smog watch',start:[-22200,-500,48000],end:[-28100,-500,48000],bearing:'West sweep',
   record:'Westbound, 500 m below the lanes. Look for a weak hull return.'},
  interference:{pos:[-25288,-500,47728],r:1000,loss:.7},
  rumor:'“We lost Walking Wages in the west smog, half a kilometre below the lanes. Scan the watch mark for her last heading. Her guns are yours if you find her.”',
  note:'A brass pay token hangs from the empty throttle grip. The number stamped through its middle matches the number on both gun sleeves.'},
 {name:'Borrowed Sunday',strippedWings:true,hull:'Dagger',pos:[-38188,700,-70465],angles:[-27,-12,-5],gun:'Pyros Type 2',turret:['Dragoon Type 1 Turret',1],cargo:['Cardamine',20],
  interference:{pos:[-38713,0,-67918],r:8000,loss:.7},
  rumor:'“The stack surveyors came back from beyond LD-14 with black film badges and a photograph of a fighter. Her belly was seven hundred metres above the plane.”',
  note:'The twenty packets are numbered in two different hands. Someone has drawn a little Sunday dinner on the last one. My dose badge had already turned while I was reading it.'}
]);
registerNativeWrecks('Cambridge',{needs:'scholarsReachSurvey',solarAttitude:true,campaignWrecks:true,individualFittings:true,wreckFuseDamage:retailGunDamage(10).damage},[
 {name:'Errata',strippedWings:true,hull:'Legionnaire',pos:[30968,-500,51574],angles:[83,42,80],gun:'Angelito Mk I',cargo:['Artifacts',20],
  interference:{pos:[30968,-500,51575],r:2000,loss:.7,edge:.2},
  rumor:'“An archivist had a Privateer bring her twenty pieces. He went missing about twelve kilometres from the Rift-5 fold, five hundred metres low.”',
  note:'Every piece has a catalogue slip. Someone went through them with a red pencil and corrected the dates. Whoever hired this pilot knew exactly what she was buying.'},
 {name:'Two Signatures',hull:'Armored Transport',scale:15,pos:[43680,1000,30171],angles:[-55,-6,-77],turret:['Starbeam Turret',6],fixedTurrets:3,cargo:['Gold',10],
  interference:{pos:[43686,1000,30175],r:1000,loss:.7},
  rumor:'“The bank wrote off ten bars with the armoured courier. Put the Rift-5 fold behind you and fly sixteen kilometres toward the battleship. Look a kilometre up.”',
  note:'There are two locks on the assay chest. One key was still tied to the captain’s belt loop. The other was taped under the lid.'}
]);

// The Coast's ports and lanes reflect east/west. Reflect both the position
// and the yaw/roll of its wrecks through that same plane.
registerNativeWrecks('Kyushu',{needs:'azureSurvey',reflectEast:true,solarAttitude:true,campaignWrecks:true,individualFittings:true,wreckFuseDamage:retailGunDamage(10).damage},[
 {name:'Seventh Bell',strippedWings:true,hull:'Dagger',pos:azurePoint(-79504,-500,-19443),angles:[35,-20,0],gun:'Wakizashi',turret:['Tanto Turret',1],
  rumor:'“Come out of the Drift-23 fold and turn toward the western dust. The bell tender missed the next change of watch. Look half a kilometre below the traffic plane.”',
  note:'The switch for the watch bell is polished bare. Somebody kept ringing it after the receiver went dead.'},
 {name:'Kite String',strippedWings:true,hull:'Hawk',pos:azurePoint(-11213,0,-75383),angles:[-76,27,-62],gun:'Suncannon B',
  rumor:'“A convoy escort lost both wings in the Lotus veil. Her last lamp check came from inside the cloud, west of the Hokkaido fold.”',
  note:'Three escort lamps on the panel. She pencilled the names of the freighters under them. Two names have ticks.'}
]);
registerNativeWrecks('Honshu',{needs:'heartwaterSurvey',solarAttitude:true,campaignWrecks:true,individualFittings:true,wreckFuseDamage:retailGunDamage(10).damage},[
 {name:'Blind Hem',strippedWings:true,hull:'Dagger',pos:[-43949,-1000,-57822],angles:[30,40,20],gun:'Tanto',turret:['Tanto Turret',1],
  rumor:'“At the research station, ask about the courier that never cleared the night watch. Her transponder kept calling from one kilometre below the traffic plane.”',
  note:'There is a sewing needle tucked into the lining of the seat. Someone patched the same split twice, first with black thread and then with blue.'},
 {name:'Last Impression',strippedWings:true,hull:'Legionnaire',pos:[40956,600,69874],angles:[0,56,30],gun:'Angelito Mk II',
  rumor:'“Leave the Veil-13 fold behind and follow the southern ice toward the thick interference. The fighter last reported six hundred metres high.”',
  note:'The clearance stamp is still bolted to the desk. Its final impression is across the back of a glove. The ink must have been wet when the pilot took it off.'}
]);

// Crownwell, Greenwater and Four Winds still fly generated ports. Their natural
// folds and most outer gates already stand at original fixes, so the hulls use
// that same frame with no offset. The local signal loss is the charted zone
// around each hull.
registerNativeWrecks('New London',{solarAttitude:true,campaignWrecks:true,individualFittings:true,wreckFuseDamage:retailGunDamage(10).damage},[
 {name:'Peat Money',strippedFins:true,hull:'Bloodhound',pos:[-58685,-800,29827],angles:[-70,45,0],gun:'Dublin Duster Mk I',turret:['Angelito Mk I Turret',1],cargo:['Gold',20],
  ordnance:[['launcher/Wasp',5,'port'],['mine/mooring',5,'mine'],['countermeasure/spangle',20,'countermeasure']],
  interference:{pos:[-58340,0,28514],r:10000,loss:.5,edge:.2},
  rumor:'“The Black Cur came through the Dublin hole with twenty bars aboard and never reached the buyer. Fly twelve kilometres east from the fold and look eight hundred metres low.”',
  note:'The bars are wrapped in feed sacks. Each sack has a family name on it and a share worked out in pencil. The shares add up to nineteen.'},
 {name:'Late Attribution',strippedWings:true,hull:'Legionnaire',pos:[77397,1200,-5728],angles:[-43,-31,90],gun:'Angelito Mk I',cargo:['Artifacts',20],
  interference:{pos:[76990,0,-7003],r:6000,loss:.5,edge:.2},
  rumor:'“A dealer paid in advance for twenty pieces. Her courier stopped answering twenty kilometres northwest of the Cambridge hole. He was twelve hundred metres above the plane.”',
  note:'The labels name a museum that had not opened yet. Whoever typed them left the date of the donation blank.'},
 {name:'Clean Bandages',strippedWings:true,hull:'Dagger',pos:[-53923,2000,-33534],angles:[-47,-14,50],gun:'Dragoon Type 2',turret:['Dragoon Type 1 Turret',1],cargo:['Cardamine',20],
  interference:{pos:[-53559,0,-32362],r:7000,loss:.7,edge:.1},radiation:{pos:[-53559,0,-32362],r:7000,dose:.72},
  rumor:'“The scrap crews call it the hot pocket. It’s thirty-three kilometres south of the Leeds hole. There is a fighter two kilometres above the plane, if your shield can take the dose.”',
  note:'The first-aid locker holds twenty packets under one roll of gauze. The gauze is the only thing listed on the customs form.'}
]);
registerNativeWrecks('Dublin',{solarAttitude:true,campaignWrecks:true,individualFittings:true,wreckFuseDamage:retailGunDamage(10).damage},[
 {name:'Short Assay',strippedFins:true,hull:'Wolfhound',pos:[14312,-400,23867],angles:[-46,27,-62],gun:'Dublin Duster Mk II',turret:['Angelito Mk I Turret',1],cargo:['Gold',20],
  interference:{pos:[14271,-400,23825],r:1000,loss:.7},
  rumor:'“One of ours left the south diggings with twenty bars and a bad radio. Put the New London hole behind you and fly forty-three kilometres south. She is four hundred metres low.”',
  note:'The assay slip is torn off below the weight. On the back, someone has added up the week’s wages three times and got the same answer.'},
 {name:'Dry Powder',strippedWings:true,strippedFins:true,hull:'Crusader',pos:[-13018,500,22292],angles:[-40,0,0],gun:'Adv. Ripper',gunCount:3,gunMounts:[0,1,4],fixedGun:5,
  ordnance:[['launcher/Javelin',4,'port'],['launcher/Javelin',4,'starboard'],['launcher/Wasp',5,'keel'],['mine/mooring',20,'mine'],['countermeasure/spangle',20,'countermeasure']],
  interference:{pos:[-13017,500,22294],r:800,loss:.7},
  rumor:'“An Admiralty escort was lost chasing the Mollys. Find the gold runner south of the New London hole, then fly twenty-seven kilometres west. The escort lies five hundred metres high.”',
  note:'All eight missiles are still in their racks. The arming key is in the pilot’s breast pocket, wrapped in the order to hold fire.'}
]);
registerNativeWrecks('Shikoku',{solarAttitude:true,campaignWrecks:true,individualFittings:true,wreckFuseDamage:retailGunDamage(10).damage},[
 {name:'Unlisted Lot',hull:'CSV',pos:[-59193,2000,17956],angles:[-21,-33,-13],gun:'Drake Type A',cargo:['Artifacts',20],
  interference:{pos:[-60998,0,15287],r:8000,loss:.8},
  rumor:'“A salvage tug took a private job on the western side and filed no manifest. Start at the Kyushu hole. Go thirty-five kilometres west and seventy-four south, then climb two kilometres.”',
  note:'There are twenty numbered crates and nineteen receipts. The last receipt is for the tug.'},
 {name:'Paper Lantern',strippedWings:true,hull:'Hawk',pos:[-25635,0,51985],angles:[135,-30,90],gun:'Suncannon B',cargo:['Cardamine',20],
  interference:{pos:[-24802,0,52851],r:8000,loss:.7},
  rumor:'“She was bringing twenty packets in from the Kepler gate. Patrol heard one call, twenty-eight kilometres north of it, and then the cloud took the signal. She was flying level with the lanes.”',
  note:'A folded paper lantern hangs from the canopy latch. The packets are behind the seat, under a blanket.'}
]);
