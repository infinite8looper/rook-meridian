'use strict';
// Original thruster dealers. The Order carrier retains its two fittings on both flights.
const ThrusterMarkets=(()=>{
 const outlets=[
  [["coaster", "tug"], [
   "Alcatraz Depot", "Battleship Atchafalaya", "Battleship Fens", "Battleship Koyukuk",
   "Battleship Red River", "Beaumont Base", "Birmingham Station", "Buffalo Base",
   "California Minor", "Canterbury Station", "Denver", "Houston",
   "Kensington Shipping Platform", "Kingston Border Station", "LPI Huntsville", "LPI Sugarland",
   "Liverpool Border Station", "Los Angeles", "New London", "Ouray Base",
   "Pueblo Station", "Rochester Base", "San Diego Border Station", "Sheffield Station",
   "Southampton Shipyard", "Thames Outpost", "Waterloo Station", "Willard Research Station",
  ]],
  [["tug"], [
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
  [[], [
   "Beckford Research Station", "Ithaca Research Station", "Prison Station Mitchell", "Ryuku Base",
   "Sprague", "Takase's Arch",
  ]],
  [["relay"], [
   "Ainu Depot", "Alster Shipyard", "Altona Station", "Atka Research Station",
   "Baden-Baden", "Barrow Base", "Battleship Suwa", "Battleship Wetterstein",
   "Bautzen Station", "Bonn Station", "Brandenburg Border Station", "Briesen Mining Facility",
   "Bruchsal Base", "Cadiz Base", "Cali Base", "Chugoku Gate Construction Site",
   "Crete", "Darmstadt Depot", "Dawson Base", "Dortmund Station",
   "Elbich Mining Facility", "Essen Station", "Falkland Base", "Freeport 10",
   "Freeport 2", "Freeport 5", "Freeport 6", "Freeport 9",
   "Freiburg Station", "Freistadt Base", "Freital Base", "Fulda Border Station",
   "Gas Miner Naha", "Gas Miner Ogashawa", "Hamburg", "Harris",
   "Helgoland Station", "Holman Outpost", "Holstein", "Java Station",
   "Kagoshima Depot", "Konstanz Border Station", "Kreuzberg Depot", "Kurile",
   "Leiden Base", "Leipzig Station", "Leon Base", "Lubeck Border Station",
   "Luxury Liner Laniakea", "Mainz Storage Facility", "Malta", "Mannheim Station",
   "Nago Station", "Nansei Research Complex", "New Berlin", "Nome Base",
   "Oder Shipyard", "Pacifica Base", "Padua Base", "Pirna Border Station",
   "Ronneburg Base", "Ruiz Base", "Sapporo Station", "Shinkaku Station",
   "Solarius Station", "Stuttgart", "Tau-31 Construction Site", "The Ring",
   "Tripoli Shipyard", "Ulm Border Station", "Vierlande Prison", "Vogtland Base",
   "Yanagi Depot",
  ]],
  [["coaster", "vigil"], [
   "Battleship Night Ferry", "Toledo",
  ]],
  [["tug", "relay"], [
   "Kyoto Base",
  ]],
  [["yard"], [
   "Baltimore Shipyard", "Battleship Platte", "Detroit Munitions", "Fort Bush",
   "Manhattan", "Newark Station", "Norfolk Shipyard", "Pittsburgh",
   "Trenton Outpost", "West Point Military Academy",
  ]],
 ];
 const byPort=new Map();
 for(const [ids,ports] of outlets)for(const port of ports)byPort.set(port,ids);
 return {stock:port=>byPort.get(port)};
})();
