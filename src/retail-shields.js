'use strict';
// Retail generator ratings and cases. One point of flight-shield strength
// corresponds to 6 2/3 source capacity units throughout the catalogue.
const ShieldMarkets=(()=>{
 const generators=[
  ["vigil","Night Ferry","graviton",6,null,[3143.56,69.9,100,16],null],
  ["graviton-1","Lookout I","graviton",1,[600.0,13.3,1000,1],[654.0,14.5,1080,1],[765.18,17.0,1270,1]],
  ["graviton-2","Lookout II","graviton",2,[821.0,18.2,1720,1],[894.89,19.9,1860,1],[1047.021,23.3,2190,1]],
  ["graviton-3","Gatewatch I","graviton",3,[1124.0,25.0,3660,2],[1225.16,27.2,3950,2],[1433.437,31.9,4650,2]],
  ["graviton-4","Gatewatch II","graviton",4,[1539.0,34.2,7420,6],[1677.51,37.3,8010,6],[1962.687,43.6,9420,6]],
  ["graviton-5","Picket I","graviton",5,[2107.0,46.8,14920,10],[2296.63,51.0,16110,10],[2687.057,59.7,18940,10]],
  ["graviton-6","Picket II","graviton",6,[2884.0,64.1,28590,16],[3143.56,69.9,30880,16],[3677.965,81.7,36310,16]],
  ["graviton-7","Breakwall I","graviton",7,[3948.0,87.7,49580,22],[4303.32,95.6,53550,22],[5034.884,111.9,62970,22]],
  ["graviton-8","Breakwall II","graviton",8,null,[5890.36,130.9,118380,null],null],
  ["molecular-1","Earthwork I","molecular",1,[450.0,10.0,1000,1],[490.0,10.9,1080,1],[570.0,12.7,1270,1]],
  ["molecular-2","Earthwork II","molecular",2,[620.0,13.8,1720,1],[670.0,14.9,1860,1],[790.0,17.6,2190,1]],
  ["molecular-3","Lantern I","molecular",3,[840.0,18.7,3660,2],[920.0,20.4,3950,2],[1080.0,24.0,4650,2]],
  ["molecular-4","Lantern II","molecular",4,[1150.0,25.6,7420,6],[1260.0,28.0,8010,6],[1470.0,32.7,9420,6]],
  ["molecular-5","Stockade I","molecular",5,[1580.0,35.1,14920,10],[1720.0,38.2,16110,10],[2020.0,44.9,18940,10]],
  ["molecular-6","Stockade II","molecular",6,[2160.0,48.0,28590,16],[2360.0,52.4,30880,16],[2760.0,61.3,36310,16]],
  ["molecular-7","Redoubt I","molecular",7,[2960.0,65.8,49580,22],[3230.0,71.8,53550,22],[3780.0,84.0,62970,22]],
  ["molecular-8","Redoubt II","molecular",8,[4050.0,90.0,109610,26],[4420.0,98.2,118380,26],[5170.0,114.9,139200,26]],
  ["molecular-9","Cordon I","molecular",9,[5550.0,123.3,240960,30],[6050.0,134.4,260240,30],[7080.0,157.3,306020,30]],
  ["positron-1","Visor I","positron",1,[450.0,10.0,1000,1],[490.0,10.9,1080,1],[570.0,12.7,1270,1]],
  ["positron-2","Visor II","positron",2,[620.0,13.8,1720,1],[670.0,14.9,1860,1],[790.0,17.6,2190,1]],
  ["positron-3","Greave I","positron",3,[840.0,18.7,3660,2],[920.0,20.4,3950,2],[1080.0,24.0,4650,2]],
  ["positron-4","Greave II","positron",4,[1150.0,25.6,7420,6],[1260.0,28.0,8010,6],[1470.0,32.7,9420,6]],
  ["positron-5","Jackplate I","positron",5,[1580.0,35.1,14920,10],[1720.0,38.2,16110,10],[2020.0,44.9,18940,10]],
  ["positron-6","Jackplate II","positron",6,[2160.0,48.0,28590,16],[2360.0,52.4,30880,16],[2760.0,61.3,36310,16]],
  ["positron-7","Rondel I","positron",7,[2960.0,65.8,49580,22],[3230.0,71.8,53550,22],[3780.0,84.0,62970,22]],
  ["positron-8","Rondel II","positron",8,[4050.0,90.0,109610,26],[4420.0,98.2,118380,26],[5170.0,114.9,139200,26]],
  ["positron-9","Brigade I","positron",9,[5550.0,123.3,240960,30],[6050.0,134.4,260240,30],[7080.0,157.3,306020,30]],
  ["positron-10","Brigade II","positron",10,[7600.0,168.9,289150,30],[8280.0,184.0,312280,30],[9690.0,215.3,367220,30]],
 ];
 const counters=[
  ["positron-1|positron-2|positron-3|positron-4", [
   "Aberdeen Border Station", "BPA Newgate", "Battleship Broadland", "Battleship Ridings",
   "Battleship Wager", "Cambridge", "Cardiff Mining Facility", "Durham Border Station",
   "Freeport 4", "Glasgow Outpost", "LD-14", "Leeds",
   "Perth Station", "Stokes Mining Station",
  ]],
  ["graviton-4|graviton-5|graviton-6|graviton-7", [
   "Ainu Depot", "Atka Research Station", "Darmstadt Depot", "Gas Miner Naha",
   "Kurile", "Pacifica Base",
  ]],
  ["graviton-2|graviton-3|graviton-4|graviton-5", [
   "Akita Border Station", "Aomori Station", "Arranmore Base", "Battleship Asahi",
   "Battleship Asama", "Baxter Research Station", "Fuchu Prison", "Honshu",
   "Islay Base", "Junyo", "Kansai Research Station", "Kyushu",
   "Mactan Base", "Narita Outpost", "New Tokyo", "Ohashi Border Station",
   "Osaka Storage Facility", "Roppongi Station", "Shinagawa Station", "Shinjuku Station",
   "Tsushima Depot", "Yokohama Shipyard", "Yukawa Shipyard",
  ]],
  ["molecular-1|molecular-2|molecular-3", [
   "Alcatraz Depot", "Beaumont Base", "Buffalo Base", "Ouray Base",
   "Rochester Base", "Sheffield Station",
  ]],
  ["molecular-3|molecular-4|molecular-5|molecular-6", [
   "Alster Shipyard", "Altona Station", "Battleship Wetterstein", "Brandenburg Border Station",
   "Dortmund Station", "Essen Station", "Freeport 6", "Freiburg Station",
   "Fulda Border Station", "Hamburg", "Holstein", "Konstanz Border Station",
   "Lubeck Border Station", "Mainz Storage Facility", "Mannheim Station", "New Berlin",
   "Nome Base", "Oder Shipyard", "Padua Base", "Stuttgart",
   "The Ring", "Ulm Border Station", "Vierlande Prison",
  ]],
  ["molecular-2|molecular-3|molecular-4|molecular-5", [
   "Ames Research Station", "Deshima Station", "Kabukicho Depot", "Montezuma Base",
   "Rugen Station", "Trafalgar Base",
  ]],
  ["graviton-3|graviton-4|graviton-5|graviton-6", [
   "Baden-Baden", "Battleship Suwa", "Bonn Station", "Chugoku Gate Construction Site",
   "Gas Miner Ogashawa", "Kagoshima Depot", "Kyoto Base", "Leiden Base",
   "Luxury Liner Laniakea", "Nago Station", "Nansei Research Complex", "Sapporo Station",
   "Shinkaku Station",
  ]],
  ["graviton-1|graviton-2", [
   "Baltimore Shipyard", "Battleship Atchafalaya", "Battleship Koyukuk", "Battleship Platte",
   "Battleship Red River", "Denver", "Detroit Munitions", "Fort Bush",
   "Houston", "LPI Huntsville", "LPI Sugarland", "Los Angeles",
   "Manhattan", "Newark Station", "Norfolk Shipyard", "Pittsburgh",
   "Pueblo Station", "San Diego Border Station", "Trenton Outpost", "West Point Military Academy",
  ]],
  ["molecular-4|molecular-5|molecular-6|molecular-7", [
   "Barrow Base", "Bautzen Station", "Briesen Mining Facility", "Bruchsal Base",
   "Dawson Base", "Elbich Mining Facility", "Freeport 2", "Helgoland Station",
   "Kreuzberg Depot", "Leipzig Station", "Pirna Border Station", "Solarius Station",
   "Yanagi Depot",
  ]],
  ["positron-2|positron-3|positron-4|positron-5", [
   "Battleship Blackwater", "Douglas Station", "Graves Station",
  ]],
  ["positron-1|positron-2|positron-3", [
   "Battleship Fens", "Birmingham Station", "California Minor", "Canterbury Station",
   "Kensington Shipping Platform", "Kingston Border Station", "Liverpool Border Station", "New London",
   "Southampton Shipyard", "Thames Outpost",
  ]],
  ["molecular-6|vigil", [
   "Battleship Night Ferry", "Battleship Night Ferry · final flight", "Toledo",
  ]],
  ["", [
   "Beckford Research Station", "Ithaca Research Station", "Prison Station Mitchell", "Ryuku Base",
   "Sprague", "Takase's Arch",
  ]],
  ["positron-5|positron-6|positron-7|positron-8", [
   "Cadiz Base", "Falkland Base", "Freital Base", "Ronneburg Base",
   "Vogtland Base",
  ]],
  ["positron-4|positron-5|positron-6|positron-7", [
   "Cali Base", "Freistadt Base",
  ]],
  ["graviton-1|graviton-2|graviton-3|graviton-4", [
   "Cambridge Research Station", "Curacao", "Luxury Liner Fair Isle",
  ]],
  ["positron-10|positron-8|positron-9", [
   "Crete", "Malta", "Ruiz Base", "Tripoli Shipyard",
  ]],
  ["molecular-1|molecular-2|molecular-3|molecular-4", [
   "Freeport 1", "Mining Station Glorious",
  ]],
  ["molecular-5|molecular-6|molecular-7|molecular-8", [
   "Freeport 10",
  ]],
  ["molecular-6|molecular-7|molecular-8|molecular-9", [
   "Freeport 5", "Freeport 9",
  ]],
  ["positron-3|positron-4|positron-5|positron-6", [
   "Harris", "Holman Outpost", "Java Station", "Tau-31 Construction Site",
  ]],
  ["positron-10|positron-7|positron-8|positron-9", [
   "Leon Base",
  ]],
  ["graviton-1|graviton-2|graviton-3", [
   "Waterloo Station", "Willard Research Station",
  ]],
 ];
 const byPort=new Map();
 for(const [families,ports] of counters)for(const port of ports)byPort.set(port,new Set(families?families.split('|'):[]));
 const hullKits={
  "Anubis":"vigil-heavy",
  "Banshee":"graviton-5-light",
  "Barracuda":"graviton-4-heavy",
  "Bloodhound":"graviton-2-light",
  "Cavalier":"graviton-3-light",
  "Centurion":"graviton-7-heavy",
  "Clydesdale":"graviton-3-freight",
  "Crusader":"graviton-3-heavy",
  "Dagger":"graviton-2-light",
  "Defender":"graviton-2-heavy",
  "Dragon":"graviton-4-heavy",
  "Drake":"graviton-4-light",
  "Dromedary":"graviton-4-freight",
  "Drone":"graviton-4-freight",
  "Eagle":"graviton-7-heavy",
  "Falcon":"graviton-6-heavy",
  "Hammerhead":"graviton-7-heavy",
  "Hawk":"graviton-4-light",
  "Humpback":"graviton-5-freight",
  "Legionnaire":"graviton-3-light",
  "Mule":"graviton-2-freight",
  "Patriot":"graviton-1-light",
  "Piranha":"graviton-2-light",
  "Rhino":"graviton-1-freight",
  "Sabre":"graviton-7-heavy",
  "Starflier":"graviton-1-light",
  "Startracker":"graviton-2-light",
  "Stiletto":"graviton-5-heavy",
  "Titan":"graviton-8-heavy",
  "Valkyrie":"graviton-6-heavy",
  "Wolfhound":"graviton-4-heavy",
 };
 const plants={
  "Anubis":{capacity:4000,recharge:395},
  "Banshee":{capacity:4700,recharge:465},
  "Barracuda":{capacity:3400,recharge:345},
  "Bloodhound":{capacity:1500,recharge:157},
  "Cavalier":{capacity:2100,recharge:213},
  "Centurion":{capacity:8900,recharge:890},
  "Clydesdale":{capacity:1800,recharge:183},
  "Crusader":{capacity:2500,recharge:248},
  "Dagger":{capacity:1800,recharge:183},
  "Defender":{capacity:1500,recharge:157},
  "Dragon":{capacity:3400,recharge:345},
  "Drake":{capacity:2900,recharge:290},
  "Dromedary":{capacity:2900,recharge:290},
  "Drone":{capacity:2700,recharge:265},
  "Eagle":{capacity:10400,recharge:1040},
  "Falcon":{capacity:6400,recharge:645},
  "Hammerhead":{capacity:7400,recharge:750},
  "Hawk":{capacity:3400,recharge:345},
  "Humpback":{capacity:4700,recharge:465},
  "Legionnaire":{capacity:2500,recharge:248},
  "Mule":{capacity:1800,recharge:183},
  "Patriot":{capacity:1300,recharge:126},
  "Piranha":{capacity:1800,recharge:183},
  "Rhino":{capacity:1300,recharge:126},
  "Sabre":{capacity:10400,recharge:1040},
  "Starflier":{capacity:1000,recharge:95},
  "Startracker":{capacity:1800,recharge:183},
  "Stiletto":{capacity:4700,recharge:465},
  "Titan":{capacity:11900,recharge:1190},
  "Valkyrie":{capacity:5400,recharge:545},
  "Wolfhound":{capacity:3400,recharge:345},
 };
 const cases=['light','heavy','freight'];
 const caseNames={light:'light fighter',heavy:'heavy fighter',freight:'freighter'};
 const fields={
  graviton:'Its graviton field absorbs laser, photon and pulse fire especially well. Plasma and particle rounds drain it faster.',
  molecular:'Its molecular field resists plasma and particle rounds. Tachyon and neutron fire drive the coils out of balance.',
  positron:'Its positron field resists tachyon and neutron fire. Laser, photon and pulse fire drain it faster.'
 };
 const models=new Map();
 for(const [family,title,technology,tier,...variants] of generators){
  variants.forEach((values,index)=>{
   if(!values)return;
   const [originalCapacity,recovery,price,rank]=values,frame=cases[index],id=family+'-'+frame;
   const spec={id,family,frame,technology,tier,price,rank,shieldPoints:originalCapacity*.15,regen:recovery/originalCapacity,rebuild:12,threshold:.15,
    name:title+' · '+caseNames[frame],description:fields[technology]};
   models.set(id,spec);
  });
 }
 function stock(system,port){
  const late=port==='Battleship Night Ferry'&&['Omicron Minor','Omicron Major'].includes(system);
  return byPort.get(late?port+' · final flight':port);
 }
 function casing(hull){
  if(/freighter|transport|tug/i.test(hull.role))return 'freight';
  return /heavy/i.test(hull.role)?'heavy':'light';
 }
 function powerPlant(hull){
  return hull?.powerPlant||plants[hull?.registry]||plants[Universe.ships[hull?.model]?.registry]||plants.Starflier;
 }
 return {models,stock,casing,caseNames,powerPlant,reactor:hull=>powerPlant(hull).capacity,kit:hull=>models.get(hullKits[hull.registry])};
})();
