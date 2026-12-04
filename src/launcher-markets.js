'use strict';
// Retail market_misc.ini lists twelve distinct launcher assortments. Each row
// lists a complete counter, including ports with no launcher dealer.
globalThis.LauncherMarkets=(()=>{
 const requirements={
  Javelin:{rank:1,standing:-100},
  Slingshot:{rank:2,standing:-20},
  Catapult:{rank:10,standing:0},
  Lancer:{rank:22,standing:0},
  Cannonball:{rank:30,standing:0},
  Stalker:{rank:1,standing:-100},
  Windstalker:{rank:2,standing:-20},
  Moonstalker:{rank:10,standing:20},
  Sunstalker:{rank:22,standing:40},
  Firestalker:{rank:30,standing:75},
  Eraser:{rank:1,standing:-100},
  Sweeper:{rank:6,standing:-20},
  Neutralizer:{rank:22,standing:0},
  Starkiller:{rank:10,standing:0},
  Sunslayer:{rank:30,standing:0},
  Wasp:{rank:2,standing:-100},
  Hornet:{rank:26,standing:0},
 };
 const counters=[
  ["Slingshot Catapult Stalker Windstalker Sweeper Wasp Starkiller", [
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
  ["Slingshot Catapult Windstalker Moonstalker Sweeper Wasp Starkiller", [
   "Ainu Depot", "Alster Shipyard", "Altona Station", "Atka Research Station",
   "Baden-Baden", "Barrow Base", "Battleship Night Ferry", "Battleship Suwa",
   "Battleship Wetterstein", "Bautzen Station", "Bonn Station", "Brandenburg Border Station",
   "Briesen Mining Facility", "Cali Base", "Chugoku Gate Construction Site", "Darmstadt Depot",
   "Dawson Base", "Dortmund Station", "Elbich Mining Facility", "Essen Station",
   "Freeport 2", "Freeport 6", "Freiburg Station", "Freistadt Base",
   "Fulda Border Station", "Gas Miner Naha", "Gas Miner Ogashawa", "Hamburg",
   "Harris", "Helgoland Station", "Holman Outpost", "Holstein",
   "Java Station", "Kagoshima Depot", "Konstanz Border Station", "Kreuzberg Depot",
   "Kurile", "Kyoto Base", "Leiden Base", "Leipzig Station",
   "Lubeck Border Station", "Luxury Liner Laniakea", "Mainz Storage Facility", "Mannheim Station",
   "Nago Station", "Nansei Research Complex", "New Berlin", "Nome Base",
   "Oder Shipyard", "Pacifica Base", "Padua Base", "Pirna Border Station",
   "Sapporo Station", "Shinkaku Station", "Solarius Station", "Stuttgart",
   "Tau-31 Construction Site", "The Ring", "Toledo", "Ulm Border Station",
   "Vierlande Prison", "Vogtland Base", "Yanagi Depot",
  ]],
  ["Javelin Slingshot Stalker Windstalker Eraser Sweeper Wasp", [
   "Alcatraz Depot", "Battleship Atchafalaya", "Battleship Fens", "Battleship Koyukuk",
   "Battleship Red River", "Beaumont Base", "Birmingham Station", "California Minor",
   "Canterbury Station", "Denver", "Houston", "Kensington Shipping Platform",
   "Kingston Border Station", "LPI Huntsville", "LPI Sugarland", "Liverpool Border Station",
   "Los Angeles", "New London", "Ouray Base", "Pueblo Station",
   "Rochester Base", "San Diego Border Station", "Sheffield Station", "Southampton Shipyard",
   "Thames Outpost", "Waterloo Station", "Willard Research Station",
  ]],
  ["Javelin Stalker Eraser", [
   "Baltimore Shipyard", "Battleship Platte", "Detroit Munitions", "Fort Bush",
   "Manhattan", "Newark Station", "Norfolk Shipyard", "Pittsburgh",
   "Trenton Outpost", "West Point Military Academy",
  ]],
  ["", [
   "Beckford Research Station", "Ithaca Research Station", "Prison Station Mitchell", "Ryuku Base",
   "Sprague", "Takase's Arch",
  ]],
  ["Slingshot Catapult Windstalker Moonstalker Sweeper Wasp Starkiller Sunslayer", [
   "Bruchsal Base",
  ]],
  ["Javelin Slingshot Stalker Windstalker Moonstalker Eraser Sweeper Wasp Starkiller", [
   "Buffalo Base",
  ]],
  ["Catapult Lancer Windstalker Moonstalker Sunstalker Sweeper Neutralizer Hornet Starkiller", [
   "Cadiz Base", "Freital Base", "Leon Base", "Ronneburg Base",
  ]],
  ["Catapult Lancer Cannonball Windstalker Moonstalker Sunstalker Firestalker Sweeper Neutralizer Hornet Starkiller", [
   "Crete", "Malta", "Tripoli Shipyard",
  ]],
  ["Catapult Lancer Windstalker Moonstalker Sweeper Neutralizer Hornet Starkiller", [
   "Falkland Base", "Freeport 10", "Freeport 9",
  ]],
  ["Slingshot Catapult Lancer Windstalker Moonstalker Sweeper Neutralizer Wasp Hornet Starkiller", [
   "Freeport 5",
  ]],
  ["Catapult Lancer Cannonball Windstalker Moonstalker Sunstalker Sweeper Neutralizer Hornet Starkiller", [
   "Ruiz Base",
  ]],
 ];
 const indexes=new Map(Universe.secondaries.map((item,i)=>[item.registry,i]));
 const byPort=new Map();
 for(const [names,ports] of counters){
  const stock=names?names.split(' ').map(name=>indexes.get(name)):[];
  for(const port of ports)byPort.set(port,stock);
 }
 function clearance(item,ammo=false){
  const required=requirements[item.registry];
  if(!required||!ammo||item.kind==='homing')return required;
  return {rank:required.rank,standing:-100};
 }
 return {stock:port=>byPort.get(port)?.slice(),requirements:clearance};
})();
