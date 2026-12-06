'use strict';
const OrdnanceMarkets=(()=>{
 const mines=[
  ["mooring","Mooring",500,1,-100,25.0,1,326,60],
  ["heelhook","Heelhook",1830,2,-20,91.5,2,498,60],
  ["mudpike","Mudpike",7460,10,0,373.0,10,808,60],
  ["gavel","Gavel",24790,22,0,1239.5,22,1394,60],
  ["klaxon","Klaxon",120480,30,0,6024.0,30,3260,60],
  ["scentline","Scentline",860,1,-100,43.0,1,408,80],
  ["wirefin","Wirefin",3710,6,-20,185.5,6,632,80],
  ["auger","Auger",14300,16,0,715.0,16,1054,80],
  ["shears","Shears",54810,26,0,2740.5,26,2120,80],
  ["serration","Serration",144580,null,null,7229.0,30,3912,80],
 ];
 const flares=[
  ["spangle","Spangle",500,1,-100,25.0,1,70],
  ["picket-flare","Picket Flare",1500,2,-100,30.0,2,80],
  ["whitecap","Whitecap",2500,6,-100,40.0,6,90],
 ];
 const counters=[
  ["heelhook|mudpike|scentline|wirefin|picket-flare", [
   "Aberdeen Border Station", "Akita Border Station", "Ames Research Station", "Aomori Station",
   "Arranmore Base", "BPA Newgate", "Battleship Asahi", "Battleship Asama",
   "Battleship Blackwater", "Battleship Broadland", "Battleship Ridings", "Battleship Wager",
   "Baxter Research Station", "Cambridge", "Cambridge Research Station", "Cardiff Mining Facility",
   "Curacao", "Deshima Station", "Douglas Station", "Durham Border Station",
   "Freeport 1", "Freeport 4", "Fuchu Prison", "Glasgow Outpost",
   "Graves Station", "Honshu", "Islay Base", "Junyo",
   "Kabukicho Depot", "Kansai Research Station", "Kyushu", "LD-14",
   "Leeds", "Luxury Liner Fair Isle", "Mactan Base", "Mining Station Glorious",
   "Montezuma Base", "Narita Outpost", "New Tokyo", "Ohashi Border Station",
   "Osaka Storage Facility", "Perth Station", "Roppongi Station", "Rugen Station",
   "Shinagawa Station", "Shinjuku Station", "Stokes Mining Station", "Trafalgar Base",
   "Tsushima Depot", "Yokohama Shipyard", "Yukawa Shipyard",
  ]],
  ["heelhook|mudpike|wirefin|auger|whitecap", [
   "Ainu Depot", "Alster Shipyard", "Altona Station", "Atka Research Station",
   "Baden-Baden", "Barrow Base", "Battleship Night Ferry", "Battleship Night Ferry · final flight",
   "Battleship Suwa", "Battleship Wetterstein", "Bautzen Station", "Bonn Station",
   "Brandenburg Border Station", "Briesen Mining Facility", "Bruchsal Base", "Cali Base",
   "Chugoku Gate Construction Site", "Darmstadt Depot", "Dawson Base", "Dortmund Station",
   "Elbich Mining Facility", "Essen Station", "Freeport 2", "Freeport 6",
   "Freiburg Station", "Freistadt Base", "Fulda Border Station", "Gas Miner Naha",
   "Gas Miner Ogashawa", "Hamburg", "Harris", "Helgoland Station",
   "Holman Outpost", "Holstein", "Java Station", "Kagoshima Depot",
   "Konstanz Border Station", "Kreuzberg Depot", "Kurile", "Leiden Base",
   "Leipzig Station", "Lubeck Border Station", "Luxury Liner Laniakea", "Mainz Storage Facility",
   "Mannheim Station", "Nago Station", "Nansei Research Complex", "New Berlin",
   "Nome Base", "Oder Shipyard", "Pacifica Base", "Padua Base",
   "Pirna Border Station", "Sapporo Station", "Shinkaku Station", "Solarius Station",
   "Stuttgart", "Tau-31 Construction Site", "The Ring", "Toledo",
   "Ulm Border Station", "Vierlande Prison", "Vogtland Base", "Yanagi Depot",
  ]],
  ["mooring|heelhook|scentline|wirefin|picket-flare", [
   "Alcatraz Depot", "Battleship Atchafalaya", "Battleship Fens", "Battleship Koyukuk",
   "Battleship Red River", "Beaumont Base", "Birmingham Station", "California Minor",
   "Canterbury Station", "Denver", "Houston", "Kensington Shipping Platform",
   "Kingston Border Station", "LPI Huntsville", "LPI Sugarland", "Liverpool Border Station",
   "Los Angeles", "New London", "Ouray Base", "Pueblo Station",
   "Rochester Base", "San Diego Border Station", "Sheffield Station", "Southampton Shipyard",
   "Thames Outpost", "Waterloo Station", "Willard Research Station",
  ]],
  ["mooring|scentline|spangle", [
   "Baltimore Shipyard", "Battleship Platte", "Detroit Munitions", "Fort Bush",
   "Manhattan", "Newark Station", "Norfolk Shipyard", "Pittsburgh",
   "Trenton Outpost", "West Point Military Academy",
  ]],
  ["", [
   "Beckford Research Station", "Ithaca Research Station", "Prison Station Mitchell", "Ryuku Base",
   "Sprague", "Takase's Arch",
  ]],
  ["mooring|heelhook|mudpike|scentline|wirefin|auger|picket-flare", [
   "Buffalo Base",
  ]],
  ["mudpike|gavel|wirefin|auger|whitecap", [
   "Cadiz Base", "Falkland Base", "Freeport 10", "Freital Base",
   "Ronneburg Base", "Ruiz Base",
  ]],
  ["mudpike|gavel|klaxon|wirefin|auger|whitecap", [
   "Crete", "Malta", "Tripoli Shipyard",
  ]],
  ["heelhook|mudpike|gavel|wirefin|auger|shears|picket-flare", [
   "Freeport 5",
  ]],
  ["mudpike|gavel|wirefin|auger|shears|whitecap", [
   "Freeport 9", "Leon Base",
  ]],
  ["heelhook|mudpike|wirefin|auger|picket-flare|whitecap", [
   "Kyoto Base",
  ]],
 ];
 const byPort=new Map();
 for(const [ids,ports] of counters)for(const port of ports)byPort.set(port,new Set(ids?ids.split('|'):[]));
 function stock(system,port){
  const late=port==='Battleship Night Ferry'&&['Omicron Minor','Omicron Major'].includes(system);
  return byPort.get(late?port+' · final flight':port);
 }
 function register(hardware){
  for(const [id,title,price,rank,standing,roundPrice,ammoRank,yieldPoints,speed] of mines){
   const homing=speed===80;
   hardware.mine.push({id,name:title+(homing?' homing dropper':' mine dropper'),cartridge:title+' mine',tier:1,price,rank,standing,roundPrice,ammoRank,
    munitionHull:yieldPoints,damage:yieldPoints*.15,shieldDamage:yieldPoints*.075,radius:16,trigger:4,speed,seek:400,accel:200,drag:.4,mass:.1,ejection:20,ownerSafe:4,lifetime:10,refire:1,
    description:'Seeks the nearest ship or installation surface within 400 m at up to '+speed+' m/s. The owner interlock lasts four seconds.'});
  }
  for(const [id,title,price,rank,standing,roundPrice,ammoRank,chance] of flares){
   hardware.countermeasure.push({id,name:title+' dispenser',cartridge:title+' decoy',tier:1,price,rank,standing,roundPrice,ammoRank,
    radius:1000,aiRange:999,chance:chance/100,lifetime:3,refire:.25,drag:.5,ejection:10,ownerSafe:2,powerUsage:1.88,shellHitPoints:2,description:'On ejection, challenges other ships’ guided rounds within 1,000 m. Diversion rating '+chance+'.'});
  }
 }
 return {stock,register};
})();
