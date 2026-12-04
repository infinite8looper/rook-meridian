'use strict';
// Retail market_misc.ini. A weapon can share a rank with another emitter and
// still require a different relationship with the faction running the counter.
globalThis.GunMarkets=(()=>{
 const terms=[
  [1,-100,"Azrael|Barrager Mk I|Barrager Mk I Turret|Brave Mk I|Gunslinger Mk I|Gunslinger Mk I Turret|Justice Mk I|Justice Mk I Turret|Lavablade Mk I|Lavablade Mk I Turret|Scorpion|Starbeam|Starbeam Turret|Stunpulse|Stunpulse Turret|Zaphiel Turret"],
  [1,-20,"Adv. Starbeam|Justice Mk II|Lavablade Mk II"],
  [2,-100,"Avenger|Helios|Masterthief 1|Masterthief Turret"],
  [2,-20,"Adv. Scorpion|Adv. Starbeam Turret|Adv. Stunpulse|Badariel Turret|Drail|Justice Mk II Turret|Lavablade Mk II Turret"],
  [2,10,"Heavy Starbeam|Justice Mk III|Lavablade Mk III"],
  [6,-100,"Brave Turret|Dragoon Type 1|Dragoon Type 1 Turret|Helios Turret|Hellflurry Mk I|Hellflurry Mk I Turret|Protector Mk I|Pyros Type 1|Pyros Type 1 Turret|Ripper|Ripper Turret|Skyrail|Skyrail Turret|Suncannon A|Vulture"],
  [6,0,"Avenger Type B|Barrager Mk II|Barrager Mk II Turret|Brave Mk II|Gunslinger Mk II|Gunslinger Mk II Turret|Helios 2|Masterthief 2"],
  [6,10,"Raphael"],
  [6,30,"Magma Hammer Mk I|Vengeance Mk I"],
  [10,-100,"Angelito Mk I|Angelito Mk I Turret|Borroco|Death's Hand Mk I|Death's Hand Mk I Turret|Devastator|Dublin Duster Mk I|Dublin Duster Mk I Turret|Natter|Natter Turret|Reaper Mk I|Reaper Mk I Turret|Scrambler 1|Scrambler 1 Turret|Sunfury 1|Sunfury 1 Turret|Tanto"],
  [10,0,"Adv. Ripper|Adv. Ripper Turret|Adv. Skyrail|Adv. Skyrail Turret|Dragoon Type 2|Hellflurry Mk II|Pyros Type 2|Vulture 2"],
  [10,20,"Gaia's Savior|Magma Hammer Turret|Sapiel Turret|Tarantula|Vengeance Turret"],
  [10,30,"Usiel"],
  [10,40,"Magma Hammer Mk II|Vengeance Mk II"],
  [16,-100,"Borroco Turret|Drake Type A|Drake Type A Turret|Flamecurse Mk I|Flamecurse Mk I Turret|Luger Type A|Luger Type A Turret|Stealthblade Mk I|Stealthblade Mk I Turret|Sunblast A|Sunblast Turret|Tanto Turret"],
  [16,0,"Adv. Devastator|Angelito Mk II|Death's Hand Mk II|Debilitator Turret|Dragoon Type 2 Turret|Dublin Duster Mk II|Fury Turret|Hellflurry Mk II Turret|Natter Zwei|Protector Mk II|Pyros Type 2 Turret|Reaper Mk II|Scrambler 2|Scrambler 2 Turret|Suncannon B|Sunfury 2|Sunfury 2 Turret|Vampire 1 Turret|Wakizashi"],
  [16,20,"Barrager Mk III|Barrager Mk III Turret|Dissolver|Dissolver Turret|Dragoon Type 3|Fury|Hellflurry Mk III|Pyros Type 3|Sunrail|Sunrail Turret|Vampire 1|Vulture 3|Warrior Mk I|Winchester Mk I|Winchester Turret"],
  [16,40,"Adv. Tarantula|Flashpoint|Gaia's Savior Type B"],
  [16,60,"Magma Hammer Mk III|Vengeance Mk III"],
  [22,10,"Angelito Mk II Turret|Drake Type B|Dublin Duster Mk II Turret|Flamecurse Mk II|Flamecurse Mk II Turret|Luger Type B|Rapier|Roter Blitz Turret|StealthBlade Mk II|Stealthblade Mk II Turret|Sunblast B|Warrior Turret"],
  [22,40,"Adv. Dissolver|Adv. Sunrail|Angelito Mk III|Debilitator|Disinfector 1|Disinfector Turret|Dublin Duster Mk III|Eliminator|Flashpoint Turret|Fury 2|Katana|RoterBlitz|Sunfrenzy 1|Sunfrenzy 1 Turret|Thoth Turret|Vampire 2|Warrior Mk II|Winchester Mk II"],
  [22,60,"Adv. Flashpoint|Vassago"],
  [26,10,"Drake Type B Turret|Katana Turret|Luger Type B Turret|Rapier Turret|Skyblast A Turret"],
  [26,40,"Adv. Debilitator Turret|Drake Type C|FireKiss Mk I|Firekiss Turret|Fury 2 Turret|HornViper Mk I|Hornviper Turret|Kraken Turret|Luger Type C|Protector Mk III|Skyblast A|Suncannon C|Vampire 2 Turret|Wyrm Turret"],
  [26,50,"Adv. Debilitator|Adv. Eliminator|Disinfector 2|Gendaito|Kraken Type 1|Natterturn|Reaver Turret|Salamanca 1|Sunfrenzy 2|Wyrm Type 1"],
  [26,60,"Heavy Flashpoint"],
  [26,75,"Fury 3|Reaver Mk I|Vampire 3"],
  [30,40,"Buckshot Turret|Salamanca Turret|Skyblast B Turret|Tizona del Cid"],
  [30,50,"Firekiss Mk II|HornViper Mk II|Skyblast B"],
  [30,60,"Reaver Mk II"],
  [30,75,"Buckshot|Kraken Type 2|Salamanca Mk II|Wyrm Type 2"],
 ];
 const counters=[
  [
   "Aberdeen Border Station|Cambridge|Durham Border Station",
   "Ripper|Adv. Ripper|Dissolver|Skyrail|Adv. Skyrail|Sunrail|Ripper Turret|Adv. Ripper Turret|Dissolver Turret"
  ],
  [
   "Ainu Depot",
   "Suncannon A|Suncannon B|Suncannon C|Heavy Starbeam|Flashpoint|Adv. Stunpulse|Adv. Starbeam Turret|Debilitator Turret"
  ],
  [
   "Akita Border Station|Battleship Asahi|Fuchu Prison|Honshu|Narita Outpost|Ohashi Border Station",
   "Scrambler 1|Disinfector 1|Sunfury 1|Sunfrenzy 1|Sunfury 1 Turret|Sunfrenzy 1 Turret"
  ],
  [
   "Alcatraz Depot",
   "Azrael|Drail|Raphael|Zaphiel Turret|Badariel Turret"
  ],
  [
   "Alster Shipyard|Altona Station|Atka Research Station|Baden-Baden|Bautzen Station|Bonn Station|Briesen Mining Facility|Chugoku Gate Construction Site|Dortmund Station|Elbich Mining Facility|Essen Station|Freiburg Station|Harris|Helgoland Station|Holstein|Kurile|Leipzig Station|Luxury Liner Laniakea|Mainz Storage Facility|Mannheim Station|Nago Station|Solarius Station|Tau-31 Construction Site|The Ring",
   "Heavy Starbeam|Flashpoint|Adv. Stunpulse|Adv. Starbeam Turret|Debilitator Turret"
  ],
  [
   "Ames Research Station",
   "Helios|Helios 2|Helios Turret|Adv. Starbeam|Heavy Starbeam|Stunpulse|Adv. Stunpulse|Adv. Starbeam Turret|Stunpulse Turret"
  ],
  [
   "Aomori Station",
   "Sunblast B|Skyblast A|Skyblast A Turret|Adv. Starbeam|Heavy Starbeam|Stunpulse|Adv. Stunpulse|Adv. Starbeam Turret|Stunpulse Turret"
  ],
  [
   "Arranmore Base",
   "Dublin Duster Mk I|Dublin Duster Mk II|Dublin Duster Mk III|Dublin Duster Mk I Turret|Dublin Duster Mk II Turret"
  ],
  [
   "BPA Newgate|Kingston Border Station|New London",
   "Ripper|Adv. Ripper|Skyrail|Adv. Skyrail|Skyrail Turret|Adv. Skyrail Turret"
  ],
  [
   "Baltimore Shipyard|Newark Station|Trenton Outpost",
   "Starbeam|Adv. Starbeam|Stunpulse|Adv. Stunpulse|Starbeam Turret|Adv. Starbeam Turret|Stunpulse Turret"
  ],
  [
   "Barrow Base",
   "Adv. Scorpion|Tarantula|Adv. Tarantula|Heavy Starbeam|Flashpoint|Adv. Stunpulse|Adv. Starbeam Turret|Debilitator Turret"
  ],
  [
   "Battleship Asama|Junyo|Kansai Research Station|Kyushu|New Tokyo",
   "Scrambler 1|Disinfector 1|Sunfury 1|Sunfrenzy 1|Scrambler 1 Turret|Disinfector Turret"
  ],
  [
   "Battleship Atchafalaya|Battleship Platte|Denver|Houston|Los Angeles",
   "Justice Mk I|Justice Mk II|Justice Mk III|Vengeance Mk I|Lavablade Mk I|Lavablade Mk II|Lavablade Mk III|Magma Hammer Mk I|Lavablade Mk I Turret|Lavablade Mk II Turret"
  ],
  [
   "Battleship Blackwater",
   "Ripper|Adv. Ripper|Adv. Dissolver|Skyrail|Adv. Skyrail|Adv. Sunrail|Skyrail Turret|Adv. Skyrail Turret"
  ],
  [
   "Battleship Broadland|Battleship Ridings",
   "Ripper|Adv. Ripper|Dissolver|Skyrail|Adv. Skyrail|Sunrail|Skyrail Turret|Adv. Skyrail Turret|Sunrail Turret"
  ],
  [
   "Battleship Fens|Liverpool Border Station",
   "Ripper|Adv. Ripper|Skyrail|Adv. Skyrail|Ripper Turret|Adv. Ripper Turret"
  ],
  [
   "Battleship Koyukuk|Battleship Red River|LPI Huntsville|LPI Sugarland|San Diego Border Station",
   "Justice Mk I|Justice Mk II|Justice Mk III|Vengeance Mk I|Lavablade Mk I|Lavablade Mk II|Lavablade Mk III|Magma Hammer Mk I|Justice Mk I Turret|Justice Mk II Turret"
  ],
  [
   "Battleship Night Ferry|Toledo",
   "Death's Hand Mk I|Death's Hand Mk II|Reaper Mk I|Reaper Mk II|Death's Hand Mk I Turret|Reaper Mk I Turret|Heavy Starbeam|Flashpoint|Adv. Stunpulse|Adv. Starbeam Turret|Debilitator Turret"
  ],
  [
   "Battleship Night Ferry · final flight",
   "Death's Hand Mk I|Death's Hand Mk II|Reaper Mk I|Reaper Mk II|Death's Hand Mk I Turret|Reaper Mk I Turret"
  ],
  [
   "Battleship Suwa|Nansei Research Complex",
   "Scrambler 1|Scrambler 2|Disinfector 2|Sunfury 1|Sunfury 2|Sunfrenzy 2|Scrambler 1 Turret|Scrambler 2 Turret"
  ],
  [
   "Battleship Wager",
   "Masterthief 2|Vampire 1|Vampire 1 Turret|Ripper|Adv. Ripper|Dissolver|Skyrail|Adv. Skyrail|Sunrail|Adv. Ripper Turret|Skyrail Turret"
  ],
  [
   "Battleship Wetterstein|Brandenburg Border Station|Fulda Border Station|Lubeck Border Station|New Berlin|Ulm Border Station",
   "Stealthblade Mk I|HornViper Mk I|Flamecurse Mk I|FireKiss Mk I|Stealthblade Mk I Turret|Hornviper Turret"
  ],
  [
   "Baxter Research Station",
   "Justice Mk II|Justice Mk III|Vengeance Mk I|Vengeance Mk II|Lavablade Mk II|Lavablade Mk III|Magma Hammer Mk I|Magma Hammer Mk II|Justice Mk II Turret|Vengeance Turret|Lavablade Mk II Turret|Magma Hammer Turret"
  ],
  [
   "Beaumont Base|Rochester Base|Trafalgar Base",
   "Barrager Mk I|Barrager Mk II|Barrager Mk I Turret|Barrager Mk II Turret"
  ],
  [
   "Beckford Research Station|Ithaca Research Station|Prison Station Mitchell|Ryuku Base|Sprague|Takase's Arch",
   ""
  ],
  [
   "Birmingham Station|California Minor|Canterbury Station|Kensington Shipping Platform|Southampton Shipyard|Thames Outpost|Waterloo Station",
   "Starbeam|Adv. Starbeam|Heavy Starbeam|Stunpulse|Adv. Stunpulse|Starbeam Turret|Adv. Starbeam Turret|Stunpulse Turret"
  ],
  [
   "Bruchsal Base",
   "Luger Type A|Luger Type B|Luger Type C|Luger Type A Turret|Luger Type B Turret|Flashpoint|Adv. Flashpoint"
  ],
  [
   "Buffalo Base",
   "Drail|Raphael|Usiel|Vassago|Badariel Turret|Sapiel Turret|Thoth Turret|Flashpoint|Debilitator Turret"
  ],
  [
   "Cadiz Base",
   "Angelito Mk I|Angelito Mk II|Angelito Mk III|Borroco|Rapier|Tizona del Cid|Angelito Mk I Turret|Angelito Mk II Turret|Borroco Turret"
  ],
  [
   "Cali Base",
   "Dragoon Type 1|Dragoon Type 2|Dragoon Type 3|Pyros Type 1|Pyros Type 2|Pyros Type 3|Dragoon Type 1 Turret|Dragoon Type 2 Turret|Pyros Type 1 Turret|Pyros Type 2 Turret"
  ],
  [
   "Cambridge Research Station|Curacao|LD-14|Mining Station Glorious|Stokes Mining Station",
   "Adv. Starbeam|Heavy Starbeam|Stunpulse|Adv. Stunpulse|Adv. Starbeam Turret|Stunpulse Turret"
  ],
  [
   "Cardiff Mining Facility|Freeport 4|Freistadt Base",
   "Masterthief 1|Masterthief 2|Vampire 1|Masterthief Turret|Vampire 1 Turret"
  ],
  [
   "Crete",
   "Angelito Mk I|Angelito Mk II|Angelito Mk III|Salamanca Mk II|Borroco|Rapier|Angelito Mk I Turret|Angelito Mk II Turret|Borroco Turret"
  ],
  [
   "Darmstadt Depot",
   "Devastator|Adv. Devastator|Eliminator|Adv. Eliminator"
  ],
  [
   "Dawson Base|Montezuma Base|Padua Base",
   "Drail|Raphael|Usiel|Badariel Turret|Sapiel Turret"
  ],
  [
   "Deshima Station",
   "Gunslinger Mk I|Gunslinger Mk II|Winchester Mk I|Winchester Mk II|Reaver Mk I|Reaver Mk II|Brave Mk I|Brave Mk II|Warrior Mk I|Warrior Mk II|Buckshot|Gunslinger Mk I Turret|Gunslinger Mk II Turret|Winchester Turret|Reaver Turret|Brave Turret|Warrior Turret|Buckshot Turret"
  ],
  [
   "Detroit Munitions",
   "Starbeam|Adv. Starbeam|Adv. Flashpoint|Heavy Flashpoint|Stunpulse|Adv. Stunpulse|Debilitator|Adv. Debilitator|Starbeam Turret|Adv. Starbeam Turret|Flashpoint Turret|Stunpulse Turret|Adv. Debilitator Turret"
  ],
  [
   "Douglas Station|Graves Station|Osaka Storage Facility|Rugen Station|Tsushima Depot|Yukawa Shipyard",
   "Adv. Starbeam|Heavy Starbeam|Adv. Flashpoint|Stunpulse|Adv. Stunpulse|Adv. Starbeam Turret|Stunpulse Turret|Adv. Debilitator Turret"
  ],
  [
   "Falkland Base",
   "Masterthief 2|Vampire 1|Vampire 2|Vampire 1 Turret"
  ],
  [
   "Fort Bush|Norfolk Shipyard",
   "Justice Mk I|Justice Mk II|Justice Mk III|Lavablade Mk I|Lavablade Mk II|Lavablade Mk III|Justice Mk I Turret|Justice Mk II Turret"
  ],
  [
   "Freeport 1|Freeport 2|Freeport 6",
   "Helios|Helios 2|Fury|Helios Turret|Fury Turret"
  ],
  [
   "Freeport 10|Freeport 9",
   "Helios 2|Fury|Fury 2|Fury 3|Helios Turret|Fury Turret|Fury 2 Turret"
  ],
  [
   "Freeport 5",
   "Helios|Helios 2|Fury|Fury 2|Helios Turret|Fury Turret"
  ],
  [
   "Freital Base|Ronneburg Base",
   "Natter|Natter Zwei|RoterBlitz|Natterturn|Natter Turret|Roter Blitz Turret"
  ],
  [
   "Gas Miner Naha",
   "Sunblast A|Skyblast B|Sunblast Turret|Skyblast B Turret"
  ],
  [
   "Gas Miner Ogashawa",
   "Sunblast A|Skyblast A|Sunblast Turret|Skyblast A Turret"
  ],
  [
   "Glasgow Outpost",
   "Adv. Ripper|Adv. Skyrail|Adv. Ripper Turret|Adv. Skyrail Turret|Adv. Starbeam|Heavy Starbeam|Stunpulse|Adv. Stunpulse|Adv. Starbeam Turret|Stunpulse Turret"
  ],
  [
   "Hamburg|Konstanz Border Station|Oder Shipyard|Stuttgart|Vierlande Prison",
   "Stealthblade Mk I|HornViper Mk I|Flamecurse Mk I|FireKiss Mk I|Flamecurse Mk I Turret|Firekiss Turret"
  ],
  [
   "Holman Outpost",
   "Masterthief 1|Masterthief 2|Vampire 1|Vampire 3|Masterthief Turret|Vampire 1 Turret|Vampire 2 Turret"
  ],
  [
   "Islay Base",
   "Avenger|Avenger Type B|Gaia's Savior|Gaia's Savior Type B"
  ],
  [
   "Java Station",
   "Masterthief 1|Masterthief 2|Vampire 1|Vampire 1 Turret|Vampire 2 Turret"
  ],
  [
   "Kabukicho Depot",
   "Drake Type A|Drake Type B|Drake Type C|Drake Type A Turret|Drake Type B Turret"
  ],
  [
   "Kagoshima Depot",
   "Vulture|Vulture 2|Vulture 3|Heavy Starbeam|Flashpoint|Adv. Stunpulse|Adv. Starbeam Turret|Debilitator Turret"
  ],
  [
   "Kreuzberg Depot|Yanagi Depot",
   "Barrager Mk II|Barrager Mk III|Barrager Mk II Turret|Barrager Mk III Turret"
  ],
  [
   "Kyoto Base",
   "Tanto|Wakizashi|Katana|Gendaito|Tanto Turret|Katana Turret|Heavy Starbeam|Flashpoint|Adv. Stunpulse|Adv. Starbeam Turret|Debilitator Turret"
  ],
  [
   "Leeds",
   "Ripper|Adv. Ripper|Dissolver|Skyrail|Adv. Skyrail|Sunrail|Ripper Turret|Adv. Ripper Turret|Dissolver Turret|Adv. Starbeam|Heavy Starbeam|Stunpulse|Adv. Stunpulse|Adv. Starbeam Turret"
  ],
  [
   "Leiden Base",
   "Hellflurry Mk I|Hellflurry Mk II|Hellflurry Mk III|Hellflurry Mk I Turret|Hellflurry Mk II Turret"
  ],
  [
   "Leon Base",
   "Angelito Mk I|Angelito Mk II|Angelito Mk III|Salamanca 1|Borroco|Rapier|Angelito Mk I Turret|Angelito Mk II Turret|Salamanca Turret|Borroco Turret"
  ],
  [
   "Luxury Liner Fair Isle|Perth Station",
   "Adv. Starbeam|Heavy Starbeam|Stunpulse|Adv. Stunpulse|Starbeam Turret|Adv. Starbeam Turret|Stunpulse Turret"
  ],
  [
   "Mactan Base",
   "Hellflurry Mk I|Hellflurry Mk II|Hellflurry Mk I Turret|Adv. Starbeam|Heavy Starbeam|Stunpulse|Adv. Stunpulse|Adv. Starbeam Turret|Stunpulse Turret"
  ],
  [
   "Malta",
   "Dragoon Type 1|Dragoon Type 2|Dragoon Type 3|Wyrm Type 1|Wyrm Type 2|Pyros Type 1|Pyros Type 2|Pyros Type 3|Kraken Type 1|Dragoon Type 1 Turret|Dragoon Type 2 Turret|Wyrm Turret|Pyros Type 1 Turret|Pyros Type 2 Turret|Kraken Turret"
  ],
  [
   "Manhattan",
   "Justice Mk I|Justice Mk II|Justice Mk III|Vengeance Mk II|Lavablade Mk I|Lavablade Mk II|Lavablade Mk III|Magma Hammer Mk II|Justice Mk I Turret|Justice Mk II Turret|Vengeance Turret|Magma Hammer Turret"
  ],
  [
   "Nome Base|Ouray Base",
   "Scorpion|Adv. Scorpion|Tarantula|Adv. Tarantula"
  ],
  [
   "Pacifica Base",
   "Protector Mk I|Protector Mk II|Protector Mk III|Heavy Starbeam|Flashpoint|Adv. Stunpulse|Adv. Starbeam Turret|Debilitator Turret"
  ],
  [
   "Pirna Border Station",
   "Stealthblade Mk I|StealthBlade Mk II|HornViper Mk II|Flamecurse Mk I|Flamecurse Mk II|Firekiss Mk II|Stealthblade Mk I Turret|Stealthblade Mk II Turret|Flamecurse Mk I Turret|Flamecurse Mk II Turret"
  ],
  [
   "Pittsburgh",
   "Starbeam|Adv. Starbeam|Starbeam Turret|Stunpulse Turret"
  ],
  [
   "Pueblo Station",
   "Starbeam|Adv. Starbeam|Heavy Starbeam|Stunpulse|Adv. Stunpulse|Debilitator|Adv. Debilitator|Starbeam Turret|Adv. Starbeam Turret|Flashpoint Turret|Stunpulse Turret"
  ],
  [
   "Roppongi Station|Shinagawa Station|Shinjuku Station|Yokohama Shipyard",
   "Adv. Starbeam|Heavy Starbeam|Adv. Flashpoint|Heavy Flashpoint|Stunpulse|Adv. Stunpulse|Adv. Starbeam Turret|Stunpulse Turret|Adv. Debilitator Turret"
  ],
  [
   "Ruiz Base",
   "Dragoon Type 1|Dragoon Type 2|Dragoon Type 3|Wyrm Type 1|Pyros Type 1|Pyros Type 2|Pyros Type 3|Kraken Type 1|Kraken Type 2|Dragoon Type 1 Turret|Dragoon Type 2 Turret|Wyrm Turret|Pyros Type 1 Turret|Pyros Type 2 Turret|Kraken Turret"
  ],
  [
   "Sapporo Station",
   "Scrambler 1|Scrambler 2|Disinfector 2|Sunfury 1|Sunfury 2|Sunfrenzy 2|Sunfury 1 Turret|Sunfury 2 Turret"
  ],
  [
   "Sheffield Station",
   "Gunslinger Mk I|Gunslinger Mk II|Winchester Mk I|Brave Mk I|Brave Mk II|Warrior Mk I|Gunslinger Mk I Turret|Gunslinger Mk II Turret|Winchester Turret|Brave Turret|Warrior Turret"
  ],
  [
   "Shinkaku Station",
   "Scrambler 1|Sunfury 1|Scrambler 1 Turret|Sunfury 1 Turret|Heavy Starbeam|Flashpoint|Adv. Stunpulse|Adv. Starbeam Turret|Debilitator Turret"
  ],
  [
   "Tripoli Shipyard",
   "Angelito Mk I|Angelito Mk II|Angelito Mk III|Salamanca 1|Borroco|Rapier|Tizona del Cid|Angelito Mk I Turret|Angelito Mk II Turret|Borroco Turret|Rapier Turret"
  ],
  [
   "Vogtland Base",
   "Natter|Natter Zwei|RoterBlitz|Natter Turret|Roter Blitz Turret"
  ],
  [
   "West Point Military Academy",
   "Justice Mk I|Justice Mk II|Justice Mk III|Lavablade Mk I|Lavablade Mk II|Lavablade Mk III|Lavablade Mk I Turret|Lavablade Mk II Turret"
  ],
  [
   "Willard Research Station",
   "Justice Mk I|Justice Mk II|Justice Mk III|Vengeance Mk I|Vengeance Mk II|Vengeance Mk III|Lavablade Mk I|Lavablade Mk II|Lavablade Mk III|Magma Hammer Mk I|Magma Hammer Mk II|Magma Hammer Mk III|Justice Mk I Turret|Justice Mk II Turret|Vengeance Turret|Lavablade Mk I Turret|Lavablade Mk II Turret|Magma Hammer Turret"
  ],
 ];
 const byPort=new Map(),byRegistry=new Map();
 const indexes=new Map(Universe.guns.map((g,i)=>[g.registry,i]));
 for(const [rank,standing,names] of terms)for(const name of names.split('|'))byRegistry.set(name,{rank,standing});
 for(const [ports,names] of counters){
  const stock=names?names.split('|').map(n=>indexes.get(n)):[];
  for(const port of ports.split('|'))byPort.set(port,stock);
 }
 function stock(system,port){
  const late=port==='Battleship Night Ferry'&&['Omicron Minor','Omicron Major'].includes(system);
  return byPort.get(late?port+' · final flight':port);
 }
 return {stock,requirements:item=>byRegistry.get(item.registry)};
})();
