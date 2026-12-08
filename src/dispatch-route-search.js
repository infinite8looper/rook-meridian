'use strict';
// Pinned release universe 777221c0. FindDockObject in Content/BaseDB.cpp uses
// the first solar whose dock_with matches. For planets that is the landing ring.
// Sprague has no source dock and its terminal has zero offers.
const dispatchSourceDocks={
 "Aberdeen Border Station":["Edinburgh",[32890,0,-1091]],
 "Ainu Depot":["Hokkaido",[-27182,0,18326]],
 "Akita Border Station":["Honshu",[38680,175,30465]],
 "Alcatraz Depot":["California",[48605,0,13882]],
 "Alster Shipyard":["Hamburg",[33590,0,23407]],
 "Altona Station":["Hamburg",[43403,0,-29735]],
 "Ames Research Station":["Kepler",[-10429,0,-2605]],
 "Aomori Station":["Honshu",[83829,0,-19239]],
 "Arranmore Base":["Dublin",[-22554,0,19664]],
 "Atka Research Station":["Sigma-17",[-12374,0,-12408]],
 "BPA Newgate":["Manchester",[3572,0,30750]],
 "Baden-Baden":["Stuttgart",[31336,0,44753]],
 "Baltimore Shipyard":["New York",[5752,0,-52385]],
 "Barrow Base":["Hudson",[17972,0,-21771]],
 "Battleship Asahi":["Kyushu",[-90564,0,18235]],
 "Battleship Asama":["Shikoku",[37422,0,36795]],
 "Battleship Atchafalaya":["Texas",[39989,0,-15661]],
 "Battleship Blackwater":["Dublin",[18589,0,-6495]],
 "Battleship Broadland":["Cambridge",[37986,0,8129]],
 "Battleship Fens":["New London",[-33822,0,52837]],
 "Battleship Koyukuk":["California",[-33881,0,-12641]],
 "Battleship Platte":["New York",[48523,50,6690]],
 "Battleship Red River":["Colorado",[-43137,0,-22305]],
 "Battleship Ridings":["Leeds",[28738,0,-51293]],
 "Battleship Suwa":["Hokkaido",[-4603,0,-24841]],
 "Battleship Wager":["Dublin",[-5000,0,-12461]],
 "Battleship Wetterstein":["Hamburg",[-24733,0,-45922]],
 "Bautzen Station":["Dresden",[20474,0,-6301]],
 "Beaumont Base":["Texas",[-2157,0,-48423]],
 "Birmingham Station":["Manchester",[-2772,0,-29003]],
 "Bonn Station":["New Berlin",[-43863,0,11637]],
 "Brandenburg Border Station":["New Berlin",[-1187,0,44589]],
 "Briesen Mining Facility":["Omega-7",[23171,0,6562]],
 "Bruchsal Base":["Frankfurt",[-302,0,-42959]],
 "Buffalo Base":["New York",[25390,0,74163]],
 "Cadiz Base":["Omega-5",[-7861,0,10585]],
 "Cali Base":["Tau-23",[15888,0,-5780]],
 "California Minor":["California",[3619,0,37853]],
 "Cambridge":["Cambridge",[-9073,0,36967]],
 "Cambridge Research Station":["Cambridge",[-6909,0,39325]],
 "Canterbury Station":["New London",[41338,0,-10083]],
 "Cardiff Mining Facility":["Cambridge",[6204,0,-39285]],
 "Chugoku Gate Construction Site":["Hokkaido",[-1903,0,-30550]],
 "Crete":["Omicron Gamma",[12788,0,11400]],
 "Curacao":["Cortez",[-1649,0,-19101]],
 "Darmstadt Depot":["Stuttgart",[60215,0,-16859]],
 "Dawson Base":["Hudson",[17081,0,13626]],
 "Denver":["Colorado",[31888,0,-24814]],
 "Deshima Station":["Shikoku",[27655,0,37830]],
 "Detroit Munitions":["New York",[-92447,0,-12925]],
 "Dortmund Station":["New Berlin",[-6779,0,-48007]],
 "Douglas Station":["Omega-3",[-3232,0,29923]],
 "Durham Border Station":["Leeds",[1083,0,86933]],
 "Elbich Mining Facility":["Omega-7",[11248,0,-14323]],
 "Essen Station":["New Berlin",[-4622,0,-47973]],
 "Falkland Base":["Tau-37",[-11509,0,11851]],
 "Fort Bush":["New York",[6173,0,-50515]],
 "Freeport 1":["Omega-3",[-17702,30,-15291]],
 "Freeport 10":["Tau-37",[14360,0,-2251]],
 "Freeport 2":["Bering",[21223,0,843]],
 "Freeport 4":["Magellan",[6366,0,3462]],
 "Freeport 5":["Omega-41",[10739,0,6042]],
 "Freeport 6":["Tau-29",[-691,0,26572]],
 "Freeport 9":["Omicron Theta",[9899,0,-1063]],
 "Freiburg Station":["Stuttgart",[-41377,0,-36579]],
 "Freistadt Base":["Omega-7",[-5226,0,1560]],
 "Freital Base":["Omega-11",[-25883,0,-2486]],
 "Fuchu Prison":["Shikoku",[64526,0,37620]],
 "Fulda Border Station":["Frankfurt",[691,0,-94739]],
 "Gas Miner Naha":["Sigma-13",[-4675,100,-12092]],
 "Gas Miner Ogashawa":["Sigma-19",[-16585,0,3026]],
 "Glasgow Outpost":["Leeds",[39528,0,-67988]],
 "Graves Station":["Dublin",[17667,0,18513]],
 "Hamburg":["Hamburg",[44130,0,-30345]],
 "Harris":["Tau-31",[-33884,0,-170]],
 "Helgoland Station":["Sigma-13",[-9537,0,19442]],
 "Holman Outpost":["Tau-31",[16112,0,24540]],
 "Holstein":["Frankfurt",[-8488,0,-30074]],
 "Honshu":["Honshu",[34967,0,-40557]],
 "Houston":["Texas",[41931,0,-16544]],
 "Islay Base":["Edinburgh",[24498,0,-22438]],
 "Java Station":["Tau-23",[320,0,-15700]],
 "Junyo":["Shikoku",[36278,0,-16442]],
 "Kabukicho Depot":["New Tokyo",[-47778,0,27164]],
 "Kagoshima Depot":["Kyushu",[73859,0,-13463]],
 "Kansai Research Station":["Honshu",[-59273,0,-58418]],
 "Kensington Shipping Platform":["New London",[40670,0,-12442]],
 "Kingston Border Station":["Manchester",[40998,0,-72837]],
 "Konstanz Border Station":["Stuttgart",[-32562,0,87865]],
 "Kreuzberg Depot":["New Berlin",[-51380,0,-27967]],
 "Kurile":["Sigma-17",[19855,0,4934]],
 "Kyoto Base":["Chugoku",[63,0,460]],
 "Kyushu":["Kyushu",[34289,0,-41269]],
 "LD-14":["Leeds",[-18641,0,-52736]],
 "LPI Huntsville":["Texas",[42208,0,-21538]],
 "LPI Sugarland":["Texas",[40730,0,18549]],
 "Leeds":["Leeds",[13215,0,35862]],
 "Leiden Base":["Galileo",[-43247,0,-33661]],
 "Leipzig Station":["Dresden",[-19632,0,19483]],
 "Leon Base":["Omega-41",[-7599,0,14227]],
 "Liverpool Border Station":["Manchester",[89221,0,-9974]],
 "Los Angeles":["California",[-32741,0,-12574]],
 "Lubeck Border Station":["Hamburg",[26479,0,85066]],
 "Luxury Liner Fair Isle":["Edinburgh",[4189,0,-25794]],
 "Luxury Liner Laniakea":["Sigma-19",[286,0,17012]],
 "Mactan Base":["Magellan",[-19724,0,-10073]],
 "Mainz Storage Facility":["Frankfurt",[-16500,0,-27534]],
 "Malta":["Omicron Alpha",[-13794,0,10658]],
 "Manhattan":["New York",[-33267,0,-28810]],
 "Mannheim Station":["Frankfurt",[-35802,0,31053]],
 "Montezuma Base":["Cortez",[2918,0,23758]],
 "Nago Station":["Tau-29",[23423,156,14793]],
 "Nansei Research Complex":["Kyushu",[-37176,0,-1689]],
 "Narita Outpost":["New Tokyo",[30915,0,-13162]],
 "New Berlin":["New Berlin",[51956,0,9796]],
 "New London":["New London",[-21121,0,57497]],
 "New Tokyo":["New Tokyo",[-4755,0,49962]],
 "Newark Station":["New York",[-35763,0,-25450]],
 "Nome Base":["Kepler",[-34716,0,20248]],
 "Norfolk Shipyard":["New York",[47551,-50,5517]],
 "Oder Shipyard":["New Berlin",[51437,0,5459]],
 "Ohashi Border Station":["Shikoku",[4946,0,-87529]],
 "Osaka Storage Facility":["Honshu",[-25871,0,44196]],
 "Ouray Base":["Colorado",[-33028,0,54687]],
 "Pacifica Base":["Bering",[-21391,0,7246]],
 "Padua Base":["Galileo",[-20375,0,22166]],
 "Perth Station":["Edinburgh",[14905,0,11568]],
 "Pirna Border Station":["Dresden",[13441,0,17433]],
 "Pittsburgh":["New York",[50655,0,-77595]],
 "Prison Station Mitchell":["Alaska",[65165,0,14730]],
 "Pueblo Station":["Colorado",[-36818,0,26362]],
 "Rochester Base":["New York",[-30763,0,-60916]],
 "Ronneburg Base":["Omega-5",[11560,0,-4979]],
 "Roppongi Station":["New Tokyo",[-2362,0,50736]],
 "Rugen Station":["Omega-3",[23017,0,24157]],
 "Ruiz Base":["Omicron Beta",[1742,0,851]],
 "Ryuku Base":["Tohoku",[-52535,0,7387]],
 "San Diego Border Station":["California",[-63749,0,60979]],
 "Sapporo Station":["Hokkaido",[720,0,23352]],
 "Sheffield Station":["Manchester",[34643,0,-13224]],
 "Shinagawa Station":["New Tokyo",[48096,0,31185]],
 "Shinjuku Station":["New Tokyo",[-46047,0,2378]],
 "Shinkaku Station":["Tau-29",[-20505,0,2897]],
 "Solarius Station":["Omega-11",[-15637,0,-15599]],
 "Southampton Shipyard":["New London",[-25697,0,-37664]],
 "Stokes Mining Station":["Leeds",[37995,0,-19398]],
 "Stuttgart":["Stuttgart",[20991,0,-40651]],
 "Takase\\'s Arch":["Tohoku",[-37988,1000,20578]],
 "Tau-31 Construction Site":["Tau-23",[-14694,0,22393]],
 "Thames Outpost":["New London",[-20645,0,55582]],
 "The Ring":["New Berlin",[54072,0,5459]],
 "Toledo":["Omicron Minor",[1500,0,-2191]],
 "Trafalgar Base":["New London",[-45169,0,-49370]],
 "Trenton Outpost":["New York",[-30642,0,-29671]],
 "Tripoli Shipyard":["Omicron Gamma",[-4419,0,20210]],
 "Tsushima Depot":["Kyushu",[-28893,0,-40238]],
 "Ulm Border Station":["Stuttgart",[-90448,0,-12679]],
 "Vierlande Prison":["Hamburg",[-24681,0,50806]],
 "Vogtland Base":["Dresden",[-14917,0,-23680]],
 "Waterloo Station":["New London",[-18774,0,57733]],
 "West Point Military Academy":["New York",[-35488,-300,28321]],
 "Willard Research Station":["California",[-9921,0,49526]],
 "Yanagi Depot":["Sigma-13",[-23313,0,10714]],
 "Yokohama Shipyard":["New Tokyo",[916,210,-50402]],
 "Yukawa Shipyard":["Honshu",[-35292,-130,-26334]]
};
// Each pair is the first and last ring of an entire next_ring/prev_ring chain.
const dispatchSourceLanes={
 "New York":[
  [[3628,0,-52369],[-11163,0,-78469]],
  [[8145,0,-53071],[47207,0,-75413]],
  [[-38557,0,-26255],[-89518,0,-13639]],
  [[-37646,0,28999],[-80170,0,43719]],
  [[-34808,0,29961],[-17899,0,71663]],
  [[3534,0,-49978],[-28267,0,-30104]],
  [[-33356,0,-25834],[-35542,0,26621]],
  [[48365,0,8358],[67457,0,57263]],
  [[46237,0,5058],[5929,0,-49085]],
  [[-34074,0,27771],[45741,0,6895]]
 ],
 "California":[
  [[57737,0,-41516],[25958,0,-21608]],
  [[22095,0,-20885],[-29735,0,-12528]],
  [[-79863,0,-6884],[-35124,0,-11717]],
  [[-33076,0,-10196],[-61744,0,59109]],
  [[24528,0,-19829],[3805,0,36479]],
  [[2180,0,37775],[-60881,0,60741]]
 ],
 "Colorado":[
  [[4997,0,81909],[-34420,0,27113]],
  [[-35816,0,24567],[-42247,0,-19971]],
  [[-43333,0,-24118],[-64506,0,-45371]],
  [[13769,0,-85160],[31385,0,-27804]],
  [[8105,0,80033],[30965,0,-22449]],
  [[-40988,0,-22259],[30024,0,-24747]]
 ],
 "Texas":[
  [[13502,0,-88298],[40326,0,-18260]],
  [[42932,0,-13999],[80342,0,22834]],
  [[40306,0,-13134],[23499,0,82906]]
 ],
 "New London":[
  [[-19777,0,56311],[39965,0,-10021]],
  [[-23895,0,-36992],[38847,0,-12100]],
  [[70703,0,59793],[-19286,0,58396]],
  [[71553,0,59310],[42644,0,-9894]],
  [[78492,0,-50724],[42431,0,-12568]],
  [[-12650,0,-90302],[-24611,0,-39182]],
  [[-25210,0,-35609],[-21515,0,55020]],
  [[-75175,0,56116],[-22676,0,55801]]
 ],
 "Manchester":[
  [[40012,0,-72513],[-1660,0,-29345]],
  [[-4057,0,-28201],[-71555,0,-28201]],
  [[33686,0,-14568],[-1362,0,-27904]],
  [[88368,0,-9644],[36036,0,-13841]]
 ],
 "Cambridge":[
  [[-78005,0,-44864],[4304,0,-39246]],
  [[6677,0,-37931],[36006,0,5612]],
  [[77096,0,-16835],[38757,0,6727]],
  [[-78680,0,-43498],[-9361,0,35368]],
  [[-7354,0,36374],[36256,0,8355]]
 ],
 "Leeds":[
  [[11224,0,40474],[2336,0,84587]],
  [[14521,0,30571],[36199,0,-17244]],
  [[37182,0,-21598],[40353,0,-66486]],
  [[-86963,0,31867],[10460,0,35737]],
  [[34803,0,-20002],[-16496,0,-51121]]
 ],
 "New Tokyo":[
  [[-5603,0,47653],[-45978,0,3269]],
  [[9590,0,94649],[-3794,0,51686]],
  [[-2640,0,49170],[46740,0,31342]],
  [[92424,0,486],[49236,0,30337]],
  [[47283,0,29713],[30140,0,-11893]],
  [[29662,0,-13344],[1444,0,-48397]],
  [[-486,0,-51810],[-7320,0,-96288]],
  [[-48083,0,2626],[-85581,0,3009]],
  [[-1210,0,-49124],[-46124,0,1265]]
 ],
 "Shikoku":[
  [[5861,0,-86455],[35278,0,-17465]],
  [[35821,0,-14920],[28791,0,37107]],
  [[52642,0,77729],[29408,0,39192]],
  [[28041,0,38963],[-17529,0,77994]]
 ],
 "Kyushu":[
  [[35807,0,-40765],[80807,0,-40765]],
  [[32913,0,-40712],[-27084,0,-40080]],
  [[-29664,0,-39051],[-90483,0,16692]]
 ],
 "Honshu":[
  [[37074,0,-39631],[83891,0,-20242]],
  [[35116,0,-38298],[38673,0,29108]],
  [[-33933,0,-27252],[32453,0,-39467]],
  [[39763,0,29511],[84640,0,-18034]],
  [[-35969,-207,-28131],[-58866,-73,-57829]],
  [[-86436,-70,8022],[-36967,-210,-25930]],
  [[-86234,0,10240],[-27086,0,42763]],
  [[37509,0,30698],[-24296,0,42911]],
  [[64915,0,58846],[39347,0,31414]]
 ],
 "New Berlin":[
  [[-44697,0,10984],[-89062,0,18515]],
  [[-42920,0,11427],[-1360,0,43507]],
  [[-820,0,90317],[-624,0,45318]],
  [[-43169,0,9976],[-6572,0,-46742]],
  [[1083,0,-93469],[-5669,0,-48979]],
  [[52909,0,8597],[90800,0,-15679]],
  [[50478,0,10044],[711,0,43560]],
  [[50769,0,8316],[-4819,0,-46787]]
 ],
 "Hamburg":[
  [[26950,0,84030],[32967,0,24333]],
  [[42564,0,-29384],[33238,0,22281]],
  [[41850,0,-30737],[-23918,0,-45928]],
  [[-39303,0,-81495],[-25062,0,-46805]],
  [[43275,0,-83958],[42650,0,-31461]]
 ],
 "Stuttgart":[
  [[-89709,0,-13425],[-42193,0,-35751]],
  [[-40278,0,-36189],[19604,0,-39949]],
  [[72287,0,-56996],[22454,0,-40473]],
  [[21263,0,-38581],[31000,0,43342]],
  [[-31571,0,87688],[30177,0,45118]]
 ],
 "Frankfurt":[
  [[-77714,0,49852],[-36725,0,31281]],
  [[-35766,0,30068],[-16366,0,-26709]],
  [[756,0,-93613],[-16032,0,-28234]]
 ],
 "Dresden":[
  [[8813,0,-35132],[19740,0,-7193]],
  [[19905,0,-5313],[13390,0,16223]],
  [[12174,0,17249],[-17741,0,19506]]
 ],
 "Bering":[
  [[4876,0,35808],[20580,0,1755]],
  [[-3006,0,-38227],[20481,0,157]]
 ],
 "Hudson":[
  [[28,0,33868],[-18826,0,1452]],
  [[-2939,0,-34062],[-19071,0,-210]]
 ],
 "Magellan":[
  [[34828,0,-9369],[7340,0,2648]],
  [[-31676,0,10214],[5175,0,3265]]
 ],
 "Cortez":[
  [[-35812,0,-1049],[-2575,0,-18414]],
  [[33168,0,-2189],[-643,0,-18409]]
 ],
 "Kepler":[
  [[-775,0,34771],[-9729,0,-1644]],
  [[-6384,0,-33299],[-9816,0,-3496]]
 ],
 "Galileo":[
  [[836,0,35141],[18195,0,10673]],
  [[18135,0,9034],[-5383,0,-20175]],
  [[9024,0,-47983],[-5600,0,-21789]]
 ],
 "Omega-3":[
  [[38280,0,461],[20806,0,-13714]],
  [[15478,0,-15694],[-14509,0,-16594]],
  [[-19983,0,-14989],[-38548,0,-2278]]
 ],
 "Omega-7":[
  [[-28740,0,972],[-6262,0,1980]],
  [[25779,0,846],[-4200,0,1975]]
 ],
 "Sigma-13":[
  [[-11539,0,-34324],[-4285,0,-13025]],
  [[-4296,0,-11176],[-9125,0,18471]],
  [[1074,0,40670],[-8834,0,20354]]
 ],
 "Sigma-19":[
  [[-29817,0,-16595],[-16997,0,1895]]
 ],
 "Tau-29":[
  [[-30943,0,16222],[-2509,0,25789]],
  [[21199,0,15288],[1149,0,25498]],
  [[31840,0,-15832],[23476,0,12979]]
 ],
 "Tau-31":[
  [[-30149,0,34536],[13614,0,24057]],
  [[43548,0,-5664],[22944,0,16142]],
  [[16324,0,-11767],[16236,0,10733]]
 ]
};

// The ordinary solar survey tables carry the source positions of both ends.
// Hamburg–Frankfurt has two distinct holes. Each source goto names the end
// with the identical suffix, even if the local objects were placed differently.
function dispatchSourcePassages(system){
 const gates=(builtGateCharts[system]||[]).map(([destination,id,pos])=>({kind:'gate',destination,id,pos}));
 const holes=(jumpHoleCharts[system]||[]).map(({destination,nickname,pos})=>({kind:'hole',destination,id:nickname,pos}));
 // GetNextHopConnectionObject(any) returns the first connection to that
 // system in source file order. The Sigma-17/19 pair lists the hole first.
 if(system==='Sigma-17'||system==='Sigma-19')return holes.concat(gates);
 return gates.concat(holes);
}
function dispatchReturnPassage(from,passage){
 return dispatchSourcePassages(passage.destination).find(back=>
  back.destination===from&&back.kind===passage.kind&&
  back.id.toLowerCase().endsWith('_holeb')===passage.id.toLowerCase().endsWith('_holeb'));
}
function dispatchJumpPreference(employer){
 const index=factionLedgerNames.indexOf(employer);
 if(index<0)return null;
 if(index>=26&&index<=42)return 'hole';
 return index<=25||index===44?'gate':'any';
}

// Content/DestroyMission.cpp::PickObjectiveZone starts single player at 90
// minus 10. A lane costs 10 to enter and 10 to resume the search at its far
// end; a jump costs 45 and 10. Each budget unit also pays for 300 m of flight.
// The budget makes two system crossings impossible in single player, so every
// jump lock can be checked from this pilot's actual issuing system.
function dispatchReachableSites(employer){
 const dock=Object.hasOwn(dispatchSourceDocks,p.port)?dispatchSourceDocks[p.port]:null;
 const preference=dispatchJumpPreference(employer);
 if(!dock||dock[0]!==p.system||!preference)return [];
 const found=new Map(),catalog=new Map(),visited=new Map();
 function visit(system,pos,budget,passageToSite){
  if(!(budget>0))return;
  const key=system+'/'+pos.join('/');
  if(visited.has(key)&&visited.get(key)>=budget)return;
  visited.set(key,budget);
  if(!catalog.has(system))catalog.set(system,dispatchObjectiveSites(system,employer));
  const reach=budget*300;
  for(const site of catalog.get(system)){
   if(!found.has(site.id)&&dist(pos,site.pos)<reach+site.radius)
    found.set(site.id,passageToSite?{...site,system,passage:passageToSite}:{...site,system});
  }
  if(budget>20)for(const [start,end] of dispatchSourceLanes[system]||[]){
   // The source also checks proximity to the line segment. A payable
   // distance to either endpoint necessarily passes that broader test.
   const a=Math.fround(dist(pos,start)**2),b=Math.fround(dist(pos,end)**2);
   const distance=Math.fround(Math.sqrt(Math.min(a,b)));
   if(distance>0)visit(system,a<b?end:start,Math.fround(budget-distance/300-20),passageToSite);
  }
  if(budget<=55)return;
  const passages=dispatchSourcePassages(system);
  for(const passage of passages){
   if(preference!=='any'&&preference!==passage.kind)continue;
   const distance=Math.fround(dist(pos,passage.pos)),remaining=Math.fround(budget-distance/300-45)-10;
   if(distance===0||remaining<=0||concordGateRestriction(passage))continue;
   // A second source check tests the selected destination's ordinary
   // next-hop connection, even when a different mouth paid for this route.
   const nextHop=passages.find(e=>e.destination===passage.destination);
   if(nextHop!==passage&&concordGateRestriction(nextHop))continue;
   const back=dispatchReturnPassage(system,passage);
   if(back)visit(passage.destination,back.pos,Math.fround(remaining),{
    from:system,to:passage.destination,kind:passage.kind,id:passage.id,backId:back.id
   });
  }
 }
 visit(dock[0],dock[1],80);
 return [...found.values()];
}
