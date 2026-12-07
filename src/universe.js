/* Sirius flight atlas. Hull resilience, drive characteristics and prices are tuned
   for these flight distances and contracts. The sector chart uses a schematic layout. */
// Express original munition yields on the same flight gauge as shield generators.
function retailGunDamage(hull,energy=0){
  return {munitionHull:hull,damage:hull*.15,shieldDamage:(hull*.5+energy)*.15};
}
globalThis.Universe = (() => {
  "use strict";
  const L = "Liberty", B = "Bretonia", K = "Kusari", R = "Rheinland";
  const I = "Independent Worlds", W = "Border Worlds", E = "Edge Worlds", U = "Uncharted";
  const light = "Light fighter", heavy = "Heavy fighter", veryHeavy = "Very heavy fighter", freight = "Freighter";
  // Model order is shared with the shipyard's geometry library.
  const ships = [
    ["Starflier","Civilian",light,100,90,94,1.84,20,0,3,0,3,1100],
    ["Startracker","Civilian",light,145,110,93,1.65,30,3100,3,0,4,1800],
    ["Hawk","Civilian",light,185,145,106,1.86,45,9700,4,0,6,3300],
    ["Falcon","Civilian",heavy,266,186,98,1.46,60,19400,5,1,8,6200],
    ["Eagle","Civilian",veryHeavy,345,253,100,1.65,70,37800,6,1,10,9900],
    ["Patriot",L,light,120,100,105,1.95,25,1800,4,0,3,1300],
    ["Defender",L,heavy,160,119,90,1.48,30,2900,5,1,4,1600],
    ["Rhino",L,freight,163,100,77,1.02,80,2400,3,5,3,1600],
    ["Cavalier",B,light,164,125,103,1.79,30,4700,4,0,5,2100],
    ["Crusader",B,heavy,197,141,92,1.39,35,6900,6,0,5,2600],
    ["Clydesdale",B,freight,193,122,75,0.94,125,5600,3,5,4,2200],
    ["Drake",K,light,184,150,110,2.03,35,7900,4,0,6,2800],
    ["Dragon",K,heavy,216,162,102,1.56,40,10300,6,0,6,3600],
    ["Drone",K,freight,224,138,83,1.02,175,10600,2,6,6,3600],
    ["Banshee",R,light,234,153,109,1.72,45,14900,4,0,7,4500],
    ["Valkyrie",R,heavy,276,178,97,1.38,50,18200,5,1,8,5800],
    ["Humpback",R,freight,297,160,72,0.77,250,19800,2,6,7,5800],
    ["Piranha","Bounty Hunters",light,145,116,103,1.75,35,3520,4,0,4,1800],
    ["Barracuda","Bounty Hunters",heavy,215,161,99,1.50,45,10100,6,0,6,3600],
    ["Hammerhead","Bounty Hunters",veryHeavy,305,215,96,1.42,70,26800,6,1,9,7900],
    ["Dagger",W,light,150,101,109,1.91,35,3420,4,1,4,1800],
    ["Stiletto",W,heavy,245,163,102,1.56,45,15100,6,0,7,4900],
    ["Sabre",W,veryHeavy,368,236,96,1.42,70,38600,6,1,10,10800],
    ["Dromedary",W,freight,222,144,86,1.13,275,14300,3,5,6,3600],
    ["Legionnaire","Corsairs",light,178,132,105,1.75,35,6200,4,0,5,2400],
    ["Centurion","Corsairs",heavy,320,212,98,1.44,45,29700,6,0,9,9200],
    ["Titan","Corsairs",veryHeavy,416,266,88,1.15,70,43900,6,1,10,12600],
    ["Bloodhound","Pirates",light,148,92,106,1.80,35,2830,3,1,4,1900],
    ["Wolfhound","Pirates",heavy,213,148,95,1.45,40,9250,5,1,6,3600],
    ["Mule","Pirates",freight,184,106,81,1.10,90,3810,4,4,4,2200],
    ["Anubis","The Order",veryHeavy,250,186,99,1.48,70,15600,6,1,6,4200]
  ].map(([name,maker,role,hull,shield,speed,turn,cargo,price,mounts,turrets,weaponClass,retailHull],model) =>
    ({name:Registry.hulls[name],registry:name,maker,role,hull,retailHull,shield,speed,turn,cargo,price,model,mounts,turrets,weaponClass}));

  // Shiparch hull mass supplies the drag response of each flyable frame. Variants inherit their donor.
  const hullMasses=[100,100,100,150,150,100,150,300,100,150,300,100,150,300,100,150,300,100,150,150,100,150,75,300,50,150,150,100,150,300,150];
  ships.forEach((s,i)=>s.flightMass=hullMasses[i]);

  // Nanobot and shield-battery capacities follow the original hull table.
  const repairStores=[10,15,26,43,63,12,14,12,15,20,15,23,26,23,33,38,33,15,26,49,15,33,63,23,20,55,71,14,26,15,29];
  ships.forEach((s,i)=>s.repairCapacity=repairStores[i]);

  // The navigation computer labels newly charted orbital bodies with their system
  // and survey number. Original stations and settled planets keep their proper names.
  const systemRows = [
    ["New York",L,"Manhattan","Newark Station",48,47,"#82bbeb","Tankers stack up over Manhattan while the Pittsburgh lane shepherds ore carriers through Liberty patrols."],
    ["California",L,"Los Angeles","Willard Research Station",38,47,"#e2ad70","Sunlight turns the sea below Los Angeles copper. Research tenders slip out of the traffic pattern for Willard."],
    ["Colorado",L,"Denver","Pueblo Station",53,36,"#85c8de","Rail-thin ore trains peel away from Denver and drop toward the independent border."],
    ["Texas",L,"Houston","Beaumont Base",53,58,"#ce846f","Long tows crawl past Houston's drilling fields. An unregistered beacon blinks near the debris."],
    ["Alaska",L,"Alaska I","Prison Station Mitchell",61,46,"#93aacc","The buoys transmit a warning in four languages. None of them identify the installation beyond the minefield."],
    ["New London",B,"New London","Waterloo Station",14,52,"#b0b8ea","Courier skiffs cut between the orbital elevators. The freighters wait their turn above New London."],
    ["Manchester",B,"Wight","Sheffield Station",25,53,"#9799c3","Ice haulers give Sheffield's bounty ships a wide berth before turning toward the commercial lanes."],
    ["Cambridge",B,"Cambridge","Cambridge Research Station",16,66,"#8fc8bd","On the night side, the university domes are the last lights to disappear under the cloud."],
    ["Leeds",B,"Leeds","Stokes Mining Station",19,35,"#bd987e","Slag carriers drag long blue engine trails over Leeds. Across the lane, another shift leaves Stokes."],
    ["Dublin",B,"Dublin I","Battleship Wager",6,43,"#b69883","A retired battleship keeps its lights burning for miners, card players and race pilots."],
    ["Edinburgh",B,"Gaia","Perth Station",8,26,"#9cba9e","Cloud breaks over Gaia show whole continents without a single runway light."],
    ["New Tokyo",K,"New Tokyo","Shinagawa Station",70,22,"#e69ba7","The city shines through its cloud decks. Cargo drones carry machine parts up from the equator."],
    ["Shikoku",K,"Junyo","Deshima Station",60,27,"#eab9bf","Quiet agricultural convoys pass the naval pickets on the approach to Junyo."],
    ["Kyushu",K,"Kyushu","Nansei Research Complex",55,14,"#cea1a5","Fast interceptors keep station around a bright world crossed by thin white weather fronts."],
    ["Honshu",K,"Honshu","Yukawa Shipyard",80,34,"#dca68e","Weld arcs ripple along unfinished hulls at Yukawa, bright enough to cast shadows in a passing cockpit."],
    ["Hokkaido",K,"Hokkaido I","Sapporo Station",75,10,"#9cb9e1","Sapporo relays icefield soundings as the construction ships mark out another navigable corridor."],
    ["Chugoku",K,"Chugoku I","Kyoto Base",88,20,"#c89dc7","A narrow gap in the cloud leads to Kyoto. Only the pilots who know the signal call it home."],
    ["Tohoku",K,"Tohoku I","Ryuku Base",92,8,"#a4a1d0","Cut engines outside the patrol arc and the giant silhouette of Takase's Arch appears against the dust."],
    ["New Berlin",R,"New Berlin","The Ring",65,78,"#9bbd9f","Fabrication yards circle the capital. Their shift lights tick on in sequence across the nightside."],
    ["Hamburg",R,"Hamburg","Altona Station",69,61,"#a8c9ac","Stacks of prefabricated hull plates drift in formation just off the Alster approaches."],
    ["Frankfurt",R,"Holstein","Mannheim Station",79,69,"#bbad8b","Border pilots gather at Mannheim to trade routes through the brown light of the outer belts."],
    ["Stuttgart",R,"Stuttgart","Freiburg Station",52,79,"#9bc9b9","Liners carry passengers to Baden-Baden while industrial traffic takes the shorter Stuttgart lane."],
    ["Dresden",R,"Dresden I","Leipzig Station",65,88,"#b8a18a","Stone dust sandwiches itself between hull plates. Captains know when a ship last put in at Leipzig."],
    ["Bering",I,"Bering I","Freeport 2",62,58,"#a1b7cb","Every ship can buy a meal and a berth at Freeport 2. The trip back to the gate is its captain's problem."],
    ["Hudson",I,"Atka","Barrow Base",61,69,"#83b3ba","The easiest course on the chart runs through the place smugglers expect to find you."],
    ["Magellan",I,"Magellan I","Freeport 4",31,37,"#ba92be","Miners wait at Freeport 4 while Lane Hacker signals dance on the edge of the scope."],
    ["Cortez",I,"Curacao","Montezuma Base",30,46,"#9ec4cf","The resort shuttles have clean windows. Their escorts keep their gun ports open."],
    ["Kepler",I,"Kepler I","Ames Research Station",50,25,"#8aaebf","Ames broadcasts a steady time signal, the only fixed reference in a shifting field of contacts."],
    ["Galileo",I,"Galileo I","Leiden Base",63,36,"#ae9ac3","Faint emission lines wash out a ship's transponder at precisely the wrong moment."],
    ["Omega-3",W,"Sprague","Freeport 1",23,76,"#c7b09a","A red dust front spreads between Freeport 1 and the research landing zone on Sprague."],
    ["Omega-5",W,"Omega-5 I","Cadiz Base",28,86,"#cf9586","Cadiz and Ronneburg watch the same stretch of space from opposite sides of a long feud."],
    ["Omega-7",W,"Omega-7 I","Freistadt Base",36,76,"#b1bd91","Pilots follow the interrupted shadows of ore collectors through the mining cloud."],
    ["Omega-11",W,"Schutz","Solarius Station",45,87,"#e39177","A swollen red sun lights shields from the inside. The diamond miners have learned to work quickly."],
    ["Omega-41",E,"Omega-41 I","Freeport 5",35,94,"#d799a3","The remains of a star still light up the wrecks near Leon. Freeport 5 keeps a berth for whoever gets back."],
    ["Sigma-13",W,"Sigma-13 I","Yanagi Depot",81,52,"#94aab8","Warship skeletons fill the clouds. Salvagers travel by the names of wrecks instead of by coordinates."],
    ["Sigma-17",W,"Kurile","Atka Research Station",89,61,"#a9a0d5","A silent gap in the convoy schedule outlasted Freeport 7. Traders still call in as they pass the wreck."],
    ["Sigma-19",W,"Hiran","Luxury Liner Laniakea",91,44,"#e1be8f","From the promenade the gas miners look like jewels. Down on the rigs the stars are almost lost in the flare."],
    ["Tau-23",W,"Tau-23 I","Java Station",39,15,"#8cbfcb","Java's survey lights mark a passage through the ice. The route changes every few watches."],
    ["Tau-29",W,"Tau-29 I","Freeport 6",41,27,"#95c5d3","Long merchant routes from both houses meet around the neutral docks of Freeport 6."],
    ["Tau-31",W,"Harris","Holman Outpost",26,23,"#b8c9af","Terraformers on Harris time the next descent between the long shadows cast by convoys."],
    ["Tau-37",E,"Tau-37 I","Freeport 10",37,5,"#92a9d7","Past the last ice hauler the radio clears. One strong return leads out toward Outcast space."],
    ["Omicron Alpha",E,"Malta","Alborada Anchorage",54,4,"#c79ab9","The old colony ship sits in the outskirts of Malta's sky. Her descendants still fly out to meet strangers."],
    ["Omicron Beta",E,"Elysium","Ruiz Base",92,33,"#b99dc9","Ruiz answers on a quiet channel before a ship's computer has even recognized the docking silhouette."],
    ["Omicron Gamma",E,"Crete","Tripoli Shipyard",53,94,"#dfb780","From orbit, Crete looks tranquil. In the yards below, a new wing of Corsair fighters rolls toward launch."],
    ["Omicron Theta",E,"Vespus","Freeport 9",79,88,"#b69ee0","Freeport 9 draws traders who can afford a good escort and pilots who hope to become one."],
    ["Unknown Alpha",U,"Survey 01","Listening Buoy Alpha",68,3,"#b68cd7","There is no traffic on the band. The only repeating signal arrives one beat ahead of your transmitter."],
    ["Unknown Gamma",U,"Primus","Gammu Orbital",67,96,"#d8a6cc","Two worlds return docking clearances in impeccable standard protocol. Their inhabitants do not answer questions."],
    ["Omicron Minor",U,"Toledo","Order Anchorage",95,56,"#93b8c9","A handful of small craft guard the approach to Toledo. Their bearings vanish from the civilian charts."],
    ["Omicron Major",U,"Sphere Interior","Hypergate Watch",94,76,"#a3a7dc","Stars disappear behind a curve that refuses to fit the rangefinder. A blue opening widens in the dark."]
  ];

  // Base survey frequently has several anchors in one grid square. Sector is advisory.
  const baseSurvey = `Bering|Freeport 2~F4~Zoners~0|Pacifica Base~C5~Unioners~0
California|Alcatraz Depot~F5~Rogues~0|Battleship Koyukuk~C4~Navy~0|California Minor~E6~Planetform~1|Los Angeles~C4~Police~1|San Diego Border Station~C6~Police~0|Willard Research Station~D6~Navy~0
Cambridge|Battleship Broadland~F5~Armed Forces~0|Cambridge Research Station~D6~Cryer~0|Cardiff Mining Facility~E3~IMG~0|Cambridge~D6~Police~1
Chugoku|Kyoto Base~D4~Dragons~0
Colorado|Battleship Red River~C4~Navy~0|Ouray Base~C6~Xenos~0|Denver~E4~Police~1|Pueblo Station~C5~Ageira~0
Cortez|Montezuma Base~E6~Rogues~0|Curacao~D3~Spa and Cruise~1
Dresden|Bautzen Station~F4~Kruger~0|Leipzig Station~C6~Daumann~0|Pirna Border Station~E6~Police~0|Vogtland Base~D3~Hessians~0
Dublin|Arranmore Base~C6~Mollys~0|Battleship Blackwater~F4~Armed Forces~0|Battleship Wager~D4~IMG~0|Graves Station~E6~BMM~0
Edinburgh|Aberdeen Border Station~F4~Police~0|Islay Base~F3~Gaians~0|Luxury Liner Fair Isle~E3~Spa and Cruise~0|Perth Station~E5~Planetform~0
Frankfurt|Bruchsal Base~D3~Bundschuh~0|Fulda Border Station~D2~Police~0|Mainz Storage Facility~D4~Republican~0|Mannheim Station~C5~Kruger~0|Holstein~D3~Daumann~1
Galileo|Leiden Base~B2~Hackers~0|Padua Base~C6~Rogues~0
Hamburg|Alster Shipyard~E5~Republican~0|Altona Station~F4~Republican~0|Battleship Wetterstein~D3~Military~0|Lubeck Border Station~E7~Police~0|Hamburg~F4~Police~1|Vierlande Prison~D6~Police~0
Hokkaido|Ainu Depot~C5~GC~0|Battleship Suwa~D3~Naval Forces~0|Chugoku Gate Construction Site~D3~DSE~0|Sapporo Station~D6~Police~0
Honshu|Akita Border Station~F5~Police~0|Aomori Station~G4~GMG~0|Kansai Research Station~C3~Naval Forces~0|Osaka Storage Facility~D6~Samura~0|Honshu~E3~Police~1|Yukawa Shipyard~C4~Kishiro~0
Hudson|Barrow Base~E3~Xenos~0|Dawson Base~E5~Rogues~0
Kepler|Ames Research Station~D4~Zoners~0|Nome Base~B6~Xenos~0
Kyushu|Battleship Asahi~B5~Naval Forces~0|Kagoshima Depot~G4~Alliance~0|Nansei Research Complex~C4~Naval Forces~0|Kyushu~E3~Police~1|Tsushima Depot~D3~Samura~0
Leeds|Battleship Ridings~E3~Armed Forces~0|Durham Border Station~D7~Police~0|Glasgow Outpost~F2~Bowex~0|LD-14~D3~BMM~0|Leeds~E6~Police~1|Stokes Mining Station~F4~BMM~0
Magellan|Freeport 4~E5~IMG~0|Mactan Base~C4~Hackers~0
Manchester|Birmingham Station~D4~BMM~0|BPA Newgate~E5~Police~0|Kingston Border Station~F2~Police~0|Liverpool Border Station~G4~Police~0|Sheffield Station~E4~Bounty Hunters~0
New Berlin|Bonn Station~C5~Interspace~0|Brandenburg Border Station~D6~Police~0|Dortmund Station~D3~ALG~0|Essen Station~D3~Kruger~0|Kreuzberg Depot~C4~Junkers~0|Oder Shipyard~F5~Military~0|New Berlin~F5~Police~1|The Ring~F5~Daumann~0
New London|Battleship Fens~C6~Armed Forces~0|Canterbury Station~F4~Planetform~0|Kensington Shipping Platform~F4~Gateway~0|New London~D6~Police~1|Southampton Shipyard~D3~BMM~0|Thames Outpost~D6~BMM~0|Trafalgar Base~C3~Junkers~0|Waterloo Station~D6~Interspace~0
New Tokyo|Kabukicho Depot~C5~Hogosha~0|Narita Outpost~E4~Police~0|New Tokyo~D6~Police~1|Roppongi Station~D6~Interspace~0|Shinagawa Station~F5~Kishiro~0|Shinjuku Station~C5~Samura~0|Yokohama Shipyard~D3~Samura~0
New York|Baltimore Shipyard~E3~DSE~0|Battleship Platte~F5~Navy~0|Buffalo Base~E7~Rogues~0|Detroit Munitions~B4~Ageira~0|Fort Bush~E3~Police~0|Newark Station~C4~Interspace~0|Norfolk Shipyard~F5~Navy~0|Manhattan~C3~Police~1|Pittsburgh~F2~DSE~1|Rochester Base~D3~Junkers~0|Trenton Outpost~D4~Universal~0|West Point Military Academy~C5~Navy~0
Omega-3|Douglas Station~D6~BMM~0|Freeport 1~C4~Zoners~0|Rugen Station~F6~Daumann~0
Omega-5|Cadiz Base~D5~Corsairs~0|Ronneburg Base~E4~Hessians~0
Omega-7|Briesen Mining Facility~F5~Daumann~0|Elbich Mining Facility~E3~Kruger~0|Freistadt Base~D5~IMG~0
Omega-11|Freital Base~C4~Hessians~0|Solarius Station~C3~Daumann~0
Omega-41|Freeport 5~E5~Zoners~0|Leon Base~D5~Corsairs~0
Omicron Alpha|Malta~D5~Outcasts~1
Omicron Beta|Ruiz Base~E4~Outcasts~0
Omicron Gamma|Crete~E5~Corsairs~1|Tripoli Shipyard~D6~Corsairs~0
Omicron Theta|Freeport 9~E4~Zoners~0
Shikoku|Battleship Asama~F6~Naval Forces~0|Deshima Station~E6~Bounty Hunters~0|Fuchu Prison~F6~Police~0|Ohashi Border Station~E2~Police~0|Junyo~F4~Samura~1
Sigma-13|Gas Miner Naha~D4~GMG~0|Helgoland Station~D6~ALG~0|Yanagi Depot~C5~Junkers~0
Sigma-17|Atka Research Station~C3~Cryer~0|Kurile~F5~Samura~1
Sigma-19|Gas Miner Ogashawa~C5~GMG~0|Luxury Liner Laniakea~D6~Spa and Cruise~0
Stuttgart|Darmstadt Depot~F4~LWB~0|Freiburg Station~C3~Republican~0|Konstanz Border Station~C7~Police~0|Baden-Baden~E6~Spa and Cruise~1|Stuttgart~E3~Police~1|Ulm Border Station~B4~Police~0
Tau-23|Cali Base~F4~Outcasts~0|Java Station~D3~IMG~0|Tau-31 Construction Site~C6~BMM~0
Tau-29|Freeport 6~D6~Zoners~0|Nago Station~F5~Kishiro~0|Shinkaku Station~C5~Samura~0
Tau-31|Holman Outpost~E6~IMG~0|Harris~B4~Planetform~1
Tau-37|Falkland Base~C6~IMG~0|Freeport 10~F4~Zoners~0
Texas|Battleship Atchafalaya~F4~Navy~0|Beaumont Base~D3~Junkers~0|LPI Huntsville~F4~Police~0|LPI Sugarland~F5~Police~0|Houston~F4~Police~1
Unknown Gamma|Gammu~F6~Robots~1|Primus~C5~Monkeys~1`;

  // Registry key, family, hardpoint class, seconds per shot, muzzle m/s, projectile lifetime in seconds, power units per shot, base price in credits, hull damage, energy damage and case hit points.
  const gunSurvey = `Justice Mk I|laser|1|0.12|750|0.8|5.09|500|16.299999|0|400
Azrael|laser|1|0.12|750|0.8|6.11|500|19.6|0|400
Lavablade Mk I|plasma|1|0.5|500|1.2|20.379999|500|97.800003|0|400
Starbeam|laser|1|0.12|750|0.8|4.58|450|14.7|0|400
Adv. Starbeam|laser|2|0.12|750|0.8|5.74|770|18.4|0|548
Barrager Mk I|photon|2|0.12|600|1|9.18|860|30.6|0|548
Brave Mk I|particle|2|0.25|650|1|15.3|860|49|0|548
Gunslinger Mk I|laser|2|0.12|700.400024|0.928|7.65|860|20.4|0|548
Justice Mk II|laser|2|0.12|750|0.8|6.38|860|20.4|0|548
Lavablade Mk II|plasma|2|0.5|500|1.2|25.5|860|122.400002|0|548
Scorpion|particle|2|0.25|699.700012|0.786|15.3|860|73.400002|0|548
Stunpulse|pulse|2|0.25|750|0.8|9.18|770|4.6|153|548
Adv. Scorpion|particle|3|0.25|699.700012|0.786|18.68|1830|89.599998|0|750
Adv. Stunpulse|pulse|3|0.25|750|0.8|11.21|1650|5.6|186.800003|750
Avenger|photon|3|0.17|750|0.8|9.96|1830|41.5|0|750
Drail|laser|3|0.12|750|0.8|9.34|1830|29.9|0|750
Heavy Starbeam|laser|3|0.12|750|0.8|7|1650|22.4|0|750
Helios|photon|3|0.17|700.400024|0.928|12.45|1830|41.5|0|750
Justice Mk III|laser|3|0.12|750|0.8|7.78|1830|24.9|0|750
Lavablade Mk III|plasma|3|0.5|500|1.2|31.120001|1830|149.399994|0|750
Masterthief 1|tachyon|3|0.25|700|1|14.94|1830|49.799999|0|750
Avenger Type B|photon|4|0.17|750|0.8|12.64|3710|52.700001|0|1026
Barrager Mk II|photon|4|0.12|600|1|14.22|3710|47.400002|0|1026
Brave Mk II|particle|4|0.25|650|1|23.700001|3710|75.800003|0|1026
Dragoon Type 1|tachyon|4|0.33|700|1|31.6|3710|126.400002|0|1026
Gunslinger Mk II|laser|4|0.12|700.400024|0.928|11.85|3710|31.6|0|1026
Helios 2|photon|4|0.17|700.400024|0.928|15.8|3710|52.700001|0|1026
Hellflurry Mk I|tachyon|4|0.25|700|1|23.700001|3710|79|0|1026
Magma Hammer Mk I|plasma|4|0.5|500|1.2|39.5|3710|189.600006|0|1026
Masterthief 2|tachyon|4|0.25|700|1|18.959999|3710|63.200001|0|1026
Protector Mk I|neutron|4|0.25|600.400024|0.916|15.8|3710|79|0|1026
Pyros Type 1|particle|4|0.25|600|1|23.700001|3710|113.800003|0|1026
Raphael|laser|4|0.12|750|0.8|11.85|3710|37.900002|0|1026
Ripper|tachyon|4|0.25|700|1|23.700001|3710|79|0|1026
Skyrail|particle|4|0.25|600|1|23.700001|3710|94.800003|0|1026
Suncannon A|photon|4|0.17|750|0.8|15.8|3710|52.700001|0|1026
Vengeance Mk I|laser|4|0.12|750|0.8|9.88|3710|31.6|0|1026
Vulture|neutron|4|0.33|600.400024|0.916|21.07|3710|126.400002|0|1026
Adv. Ripper|tachyon|5|0.25|700|1|30.299999|7460|101|0|1405
Adv. Skyrail|particle|5|0.25|600|1|30.299999|7460|121.199997|0|1405
Angelito Mk I|neutron|5|0.25|600|1|24.24|7460|121.199997|0|1405
Borroco|pulse|5|0.25|600|1|24.24|7460|10.1|303|1405
Death's Hand Mk I|laser|5|0.12|750|0.8|12.62|70|40.400002|0|1405
Devastator|tachyon|5|0.33|700|1|32.32|7460|134.699997|0|1405
Dragoon Type 2|tachyon|5|0.33|700|1|40.400002|7460|161.600006|0|1405
Dublin Duster Mk I|neutron|5|0.25|600.400024|0.916|20.200001|7460|101|0|1405
Gaia's Savior|photon|5|0.17|750|0.8|16.16|7460|67.300003|0|1405
Hellflurry Mk II|tachyon|5|0.25|700|1|30.299999|7460|101|0|1405
Magma Hammer Mk II|plasma|5|0.5|500|1.2|50.5|7460|242.399994|0|1405
Natter|laser|5|0.17|750|0.8|16.83|7460|53.900002|0|1405
Pyros Type 2|particle|5|0.25|600|1|30.299999|7460|145.399994|0|1405
Reaper Mk I|neutron|5|0.25|600.400024|0.916|20.200001|70|101|0|1405
Scrambler 1|neutron|5|0.25|600.400024|0.916|20.200001|7460|101|0|1405
Sunfury 1|photon|5|0.12|600|1|15.15|7460|50.5|0|1405
Tanto|laser|5|0.12|750|0.8|12.62|7460|40.400002|0|1405
Tarantula|particle|5|0.25|699.700012|0.786|30.299999|7460|145.399994|0|1405
Usiel|laser|5|0.12|750.299988|0.933|15.15|7460|48.5|0|1405
Vengeance Mk II|laser|5|0.12|750|0.8|12.62|7460|40.400002|0|1405
Vulture 2|neutron|5|0.33|600.400024|0.916|26.93|7460|161.600006|0|1405
Adv. Devastator|tachyon|6|0.33|700|1|42.16|14300|175.699997|0|1923
Adv. Tarantula|particle|6|0.25|699.700012|0.786|39.52|14300|189.699997|0|1923
Angelito Mk II|neutron|6|0.25|600|1|31.620001|14300|158.100006|0|1923
Barrager Mk III|photon|6|0.12|600|1|23.719999|14300|79.099998|0|1923
Death's Hand Mk II|laser|6|0.12|750|0.8|16.469999|140|52.700001|0|1923
Dissolver|tachyon|6|0.25|700|1|39.52|14300|131.800003|0|1923
Dragoon Type 3|tachyon|6|0.33|700|1|52.700001|14300|210.800003|0|1923
Drake Type A|plasma|6|0.25|550|1|32.939999|14300|158.100006|0|1923
Dublin Duster Mk II|neutron|6|0.25|600.400024|0.916|26.35|14300|131.800003|0|1923
Flamecurse Mk I|plasma|6|0.5|500|1.2|65.879997|14300|316.200012|0|1923
Flashpoint|laser|6|0.12|750|0.8|14.82|12870|47.400002|0|1923
Fury|photon|6|0.17|700.400024|0.928|26.35|14300|87.800003|0|1923
Gaia's Savior Type B|photon|6|0.17|750|0.8|21.08|14300|87.800003|0|1923
Hellflurry Mk III|tachyon|6|0.25|700|1|39.52|14300|131.800003|0|1923
Luger Type A|tachyon|6|0.33|700|1|52.700001|14300|210.800003|0|1923
Magma Hammer Mk III|plasma|6|0.5|500|1.2|65.879997|14300|316.200012|0|1923
Natter Zwei|laser|6|0.17|750|0.8|21.959999|14300|70.300003|0|1923
Protector Mk II|neutron|6|0.25|600.400024|0.916|26.35|14300|131.800003|0|1923
Pyros Type 3|particle|6|0.25|600|1|39.52|14300|189.699997|0|1923
Reaper Mk II|neutron|6|0.25|600.400024|0.916|26.35|140|131.800003|0|1923
Scrambler 2|neutron|6|0.25|600.400024|0.916|26.35|14300|131.800003|0|1923
Stealthblade Mk I|tachyon|6|0.17|700|1|26.35|14300|70.300003|0|1923
Sunblast A|photon|6|0.12|750|0.8|19.76|14300|79.099998|0|1923
Suncannon B|photon|6|0.17|750|0.8|26.35|14300|87.800003|0|1923
Sunfury 2|photon|6|0.12|600|1|19.76|14300|65.900002|0|1923
Sunrail|particle|6|0.25|600|1|39.52|14300|158.100006|0|1923
Vampire 1|tachyon|6|0.25|700|1|31.620001|14300|105.400002|0|1923
Vengeance Mk III|laser|6|0.12|750|0.8|16.469999|14300|52.700001|0|1923
Vulture 3|neutron|6|0.33|600.400024|0.916|35.130001|14300|210.800003|0|1923
Wakizashi|laser|6|0.12|750|0.8|16.469999|14300|52.700001|0|1923
Warrior Mk I|particle|6|0.25|650|1|39.52|14300|126.5|0|1923
Winchester Mk I|laser|6|0.12|700.400024|0.928|19.76|14300|52.700001|0|1923
Adv. Dissolver|tachyon|7|0.25|700|1|52.279999|24790|174.300003|0|2632
Adv. Flashpoint|laser|7|0.12|750|0.8|19.6|22310|62.700001|0|2632
Adv. Sunrail|particle|7|0.25|600|1|52.279999|24790|209.100006|0|2632
Angelito Mk III|neutron|7|0.25|600|1|41.82|24790|209.100006|0|2632
Death's Hand Mk III|laser|7|0.12|750|0.8|21.780001|250|69.699997|0|2632
Debilitator|pulse|7|0.25|750|0.8|31.360001|22310|15.7|522.799988|2632
Disinfector 1|neutron|7|0.25|600.400024|0.916|34.849998|24790|174.300003|0|2632
Drake Type B|plasma|7|0.25|550|1|43.560001|24790|209.100006|0|2632
Dublin Duster Mk III|neutron|7|0.25|600.400024|0.916|34.849998|24790|174.300003|0|2632
Eliminator|tachyon|7|0.33|700|1|55.759998|24790|232.300003|0|2632
Flamecurse Mk II|plasma|7|0.5|500|1.2|87.120003|24790|418.200012|0|2632
Fury 2|photon|7|0.17|700.400024|0.928|34.849998|24790|116.199997|0|2632
Heavy Flashpoint|laser|8|0.12|750|0.8|29.809999|49320|95.400002|0|4215
Katana|laser|7|0.12|750|0.8|21.780001|24790|69.699997|0|2632
Luger Type B|tachyon|7|0.33|700|1|69.699997|24790|278.799988|0|2632
Rapier|pulse|7|0.25|600|1|41.82|24790|17.4|522.799988|2632
Reaper Mk III|neutron|7|0.25|600.400024|0.916|34.849998|250|174.300003|0|2632
RoterBlitz|laser|7|0.17|750|0.8|29.040001|24790|92.900002|0|2632
StealthBlade Mk II|tachyon|7|0.17|700|1|34.849998|24790|92.900002|0|2632
Sunblast B|photon|7|0.12|750|0.8|26.139999|24790|104.599998|0|2632
Sunfrenzy 1|photon|7|0.12|600|1|26.139999|24790|87.099998|0|2632
Vampire 2|tachyon|7|0.25|700|1|41.82|24790|139.399994|0|2632
Vassago|laser|7|0.12|750.299988|0.933|26.139999|24790|83.599998|0|2632
Warrior Mk II|particle|7|0.25|750|1|52.279999|24790|167.300003|0|2632
Winchester Mk II|laser|7|0.12|700.400024|0.928|26.139999|24790|69.699997|0|2632
Adv. Debilitator|pulse|8|0.25|750|0.8|47.700001|49320|23.9|795|4215
Adv. Eliminator|tachyon|8|0.33|700|1|84.800003|54810|353.299988|0|4215
Disinfector 2|neutron|8|0.25|600.400024|0.916|53|54810|265|0|4215
Drake Type C|plasma|8|0.25|550|1|66.25|54810|318|0|4215
FireKiss Mk I|plasma|8|0.5|500|1.2|132.5|54810|636|0|4215
Fury 3|photon|8|0.17|700.400024|0.928|53|54810|176.699997|0|4215
Gendaito|laser|8|0.12|750|0.8|33.119999|54810|106|0|4215
HornViper Mk I|tachyon|8|0.17|700|1|53|54810|141.300003|0|4215
Kraken Type 1|particle|8|0.25|700|1|79.5|54810|381.600006|0|4215
Luger Type C|tachyon|8|0.33|700|1|106|54810|424|0|4215
Natterturn|laser|8|0.17|750|0.8|44.169998|54810|141.300003|0|4215
Protector Mk III|neutron|8|0.25|600.400024|0.916|53|54810|265|0|4215
Reaver Mk I|laser|8|0.12|700.400024|0.928|39.75|54810|106|0|4215
Salamanca 1|neutron|8|0.25|600|1|63.599998|54810|318|0|4215
Skyblast A|photon|8|0.12|750|0.8|39.75|54810|159|0|4215
Suncannon C|photon|8|0.17|750|0.8|53|54810|176.699997|0|4215
Sunfrenzy 2|photon|8|0.12|600|1|39.75|54810|132.5|0|4215
Vampire 3|tachyon|8|0.25|700|1|63.599998|54810|212|0|4215
Wyrm Type 1|tachyon|8|0.33|700|1|106|54810|424|0|4215
Buckshot|particle|9|0.25|750|1|122.25|120480|391.200012|0|6752
Firekiss Mk II|plasma|9|0.5|500|1.2|203.75|120480|978|0|6752
HornViper Mk II|tachyon|9|0.17|700|1|81.5|120480|217.300003|0|6752
Kraken Type 2|particle|9|0.25|700|1|122.25|120480|586.799988|0|6752
Reaver Mk II|laser|9|0.12|700.400024|0.928|61.119999|120480|163|0|6752
Salamanca Mk II|neutron|9|0.25|600|1|97.800003|120480|489|0|6752
Skyblast B|photon|9|0.12|750|0.8|61.119999|120480|244.5|0|6752
Tizona del Cid|pulse|9|0.25|600|1|97.800003|120480|40.799999|1222.5|6752
Wyrm Type 2|tachyon|9|0.33|700|1|163|120480|652|0|6752`;
  const systems = systemRows.map(([name,house,planet,base,x,y,color,description]) =>
    ({name,house,planet,base,x,y,color,description,links:[],ports:[]}));
  const atlas = new Map(systems.map(s => [s.name,s]));

  const factionNames = {
    Zoners:"Zoners", Unioners:"Unioners", Rogues:"Liberty Rogues",
    Planetform:"Planetform, Inc.", Cryer:"Cryer Pharmaceuticals", IMG:"Independent Miners Guild",
    Dragons:"Blood Dragons", Xenos:"Xenos", Ageira:"Ageira Technologies",
    "Spa and Cruise":"Orbital Spa and Cruise", Kruger:"Kruger Minerals",
    Daumann:"Daumann Heavy Construction", Hessians:"Red Hessians", Mollys:"Mollys",
    BMM:"Bretonia Mining and Manufacturing", Gaians:"Gaians", Bundschuh:"Bundschuh",
    Republican:"Republican Shipping", Hackers:"Lane Hackers", GC:"Golden Chrysanthemums",
    DSE:"Deep Space Engineering", GMG:"Gas Miners Guild", Samura:"Samura Industries",
    Kishiro:"Kishiro Technologies", Alliance:"Farmers Alliance", Bowex:"Border World Exports",
    "Bounty Hunters":"Bounty Hunters Guild", Interspace:"Interspace Commerce", ALG:"ALG Waste Disposal",
    Junkers:"Junkers", Gateway:"Gateway Shipping", Hogosha:"Hogosha", Universal:"Universal Shipping",
    Corsairs:"Corsairs", Outcasts:"Outcasts", LWB:"LWB", Robots:"Robots", Monkeys:"Monkeys",
    "Naval Forces":"Kusari Naval Forces", "Armed Forces":"Bretonia Armed Forces",
    Military:"Rheinland Military", Navy:"Liberty Navy"
  };
  const police = {Liberty:"Liberty Police, Inc.",Bretonia:"Bretonia Police",Kusari:"Kusari State Police",Rheinland:"Rheinland Police"};
  for (const row of baseSurvey.split("\n")) {
    const [systemName,...records] = row.split("|");
    const system = atlas.get(systemName);
    for (const record of records) {
      const [name,sector,owner,planetFlag] = record.split("~");
      system.ports.push({name,sector,type:planetFlag === "1" ? "planet" : "station",
        owner:owner === "Police" ? (police[system.house] || "Planetform, Inc.") : (factionNames[owner] || owner)});
    }
  }

  const extraPorts = {
    "Alaska":[["Prison Station Mitchell","station","Liberty Navy"],["Juneau Shipyard","station","Liberty Navy"]],
    "Tohoku":[["Ryuku Base","station","Blood Dragons"],["Takase's Arch","station","Kusari Naval Forces"]],
    "Omega-3":[["Sprague","planet","Bretonia Police"]],
    "Omicron Minor":[["Toledo","planet","The Order"]],
    "Omicron Major":[["Sphere Interior","planet","Nomads"]]
  };
  for (const [system,entries] of Object.entries(extraPorts)) {
    for (const [name,type,owner] of entries) atlas.get(system).ports.push({name,type,owner,sector:""});
  }
  for (const system of systems) {
    // The open-flight adaptation gives every route a service dock and an approach
    // to its principal world. A few campaign-only or uninhabited systems need one.
    if (!system.ports.some(p => p.name === system.base)) {
      system.ports.push({name:system.base,type:"station",owner:"Independent",sector:"",adapted:true});
    }
    if (!system.ports.some(p => p.name === system.planet)) {
      system.ports.push({name:system.planet,type:"planet",owner:"Independent",sector:"",adapted:true});
    }
  }

  const connections = [
    ["New York","Alaska","California","Colorado","Magellan","Texas"],
    ["California","Cortez","Magellan","Texas"],
    ["Colorado","Galileo","Kepler"],
    ["Texas","Bering","Hudson"],
    ["Bering","Hamburg","Hudson"],["Hudson","Hamburg"],
    ["Cortez","Magellan","Manchester"],["Magellan","Leeds","Manchester"],
    ["Galileo","Kepler","Shikoku"],["Kepler","Shikoku"],
    ["New London","Cambridge","Leeds","Dublin","Manchester"],
    ["Cambridge","Leeds","Omega-3","Omega-5"],["Dublin","Leeds"],["Manchester","Leeds"],
    ["Edinburgh","Leeds","Tau-31"],["Leeds","Tau-31"],
    ["New Tokyo","Hokkaido","Honshu","Kyushu","Shikoku"],
    ["Honshu","Chugoku","Sigma-13","Sigma-19"],["Hokkaido","Chugoku","Kyushu","Tohoku"],
    ["Kyushu","Shikoku","Tau-23","Tau-29"],["Chugoku","Sigma-13","Tohoku"],
    ["New Berlin","Dresden","Frankfurt","Hamburg","Sigma-13","Stuttgart"],
    ["Dresden","Frankfurt","Omega-11","Stuttgart"],["Frankfurt","Hamburg","Sigma-13"],
    ["Stuttgart","Omega-7","Omega-11"],["Omega-3","Omega-5","Omega-7"],
    ["Omega-5","Omega-7","Omega-11","Omega-41"],["Omega-7","Omega-11"],["Omega-11","Omega-41"],
    ["Omega-41","Omicron Gamma","Omicron Theta"],
    ["Sigma-13","Sigma-17","Sigma-19"],["Sigma-17","Sigma-19","Omicron Theta"],
    ["Sigma-19","Omicron Beta"],["Tau-31","Tau-23","Tau-29"],["Tau-23","Tau-29","Tau-37"],
    ["Omicron Alpha","Omicron Beta","Omicron Theta","Tau-37","Unknown Alpha"],
    ["Omicron Beta","Omicron Major","Omicron Minor"],["Omicron Gamma","Omicron Theta","Unknown Gamma"],
    // Sector gate traversable in the final campaign passage.
    ["Omicron Minor","Omicron Major"]
  ];
  for (const [origin,...destinations] of connections) {
    for (const destination of destinations) {
      atlas.get(origin).links.push(destination);
      atlas.get(destination).links.push(origin);
    }
  }

  const goods = [
    ["Food Rations",58,[L,K],[W,E,U]],["Water",30,[L,B,K],[I,E,U]],["Oxygen",10,[L,B],[I,E,U]],
    ["H-Fuel",300,[K,W],[L,B,E]],["Pharmaceuticals",152,[L,B],[I,E,U]],
    ["Consumer Goods",60,[L,K],[I,W,E]],["Scrap Metal",5,[I,W],[R,B]],
    ["Hull Panels",80,[R,L],[I,W,U]],["Engine Components",225,[R,L],[K,W,E]],
    ["Optronics",210,[K,R],[L,W,E]],["Mining Machinery",150,[B,R],[I,W,E]],
    ["Construction Machinery",100,[L,R],[W,E,U]],["Diamonds",660,[R,W],[K,L]],
    ["Niobium",320,[E,W],[R,B]],["Gold",425,[I,B],[K,R]],["Silver",280,[B,W],[R,K]],
    ["Copper",40,[W,R],[L,K]],["Cobalt",120,[R,I],[L,B]],["Beryllium",120,[L,W],[R,K]],
    ["Boron",120,[L,I],[R,B]],["Basic Alloy",40,[I,R],[K,E]],["Super Alloy",120,[L,B],[K,E]],
    ["High-Temperature Alloy",80,[R,L],[B,W]],["Hydrocarbons",40,[I,K],[L,B]],
    ["Superconductors",100,[L,K],[I,W]],["Polymers",60,[L,R],[I,E]],["Optical Chips",80,[K,L],[R,E]],
    ["Gate/Lane Parts",140,[L],[W,I,U]],["Light Arms",280,[L,R],[I,E]],
    ["Luxury Consumer Goods",180,[K,R],[L,E]],["Luxury Food",160,[B,K],[L,U]],
    ["Fertilizer",30,[L,B],[K,W]],["Terraforming Gases",5,[K,W],[B,L]],
    ["MOX",240,[R,W],[L,B]],["Toxic Waste",2,[R,B],[I,E]],
    ["Alien Organisms",100,[E,W],[L,B]],["Artifacts",270,[U,E],[R,B]],
    ["Cardamine",750,[E],[L,R,B]]
  ].map(([name,base,supply,demand]) => ({name,base,supply,demand,standardCommodity:true}));

  const colors = {laser:"#80d9ff",photon:"#ffe5a0",particle:"#ffad76",pulse:"#6affee",
    tachyon:"#b48fff",neutron:"#8cffa6",plasma:"#ff806d",nomad:"#a99bff",prototype:"#d5e8ff"};
  const guns = gunSurvey.split("\n").map(row => {
    const [name,kind,level,delay,muzzle,lifetime,draw,basePrice,hullDamage,energyDamage,hitPoints] = row.split("|");
    const tier = +level;
    const rate = 1/Number(delay);
    const projectileSpeed = Number(muzzle);
    const powerUsage = Number(draw);
    const price = Number(basePrice);
    return {name:Registry.guns[name],registry:name,kind,tier,hitPoints:Number(hitPoints),...retailGunDamage(Number(hullDamage),Number(energyDamage)),powerUsage,energy:powerUsage/10,rate,price,color:colors[kind],projectileSpeed,range:projectileSpeed*Number(lifetime)};
  });
  // The order of the wreck prototypes and Choir guns is part of the pilot save format.
  const prototypes = [
    ["ARCHANGEL",0.5,978,268.950012],
    ["BLOODSTONE",0.5,880.200012,220.050003],
    ["BLUE BLAZE",0.5,1075.800049,244.5],
    ["CERBERUS",0.5,1173.599976,293.399994],
    ["DARK BLOSSOM",0.5,978,268.950012],
    ["DIAMONDBACK",0.5,1173.599976,293.399994],
    ["GOLDEN BLADE",0.5,782.400024,195.600006],
    ["GUARDIAN",0.5,1075.800049,268.950012],
    ["IRON HAMMER",0.5,880.200012,220.050003],
    ["JADE",0.33,652,163],
    ["ONYX",0.5,1075.800049,268.950012],
    ["PROMETHEUS",0.33,586.799988,146.699997],
    ["SILVER FIRE",0.33,717.200012,179.300003],
    ["THOR'S HAMMER",0.5,880.200012,244.5],
    ["WILDFIRE",0.5,1075.800049,220.050003]
  ];
  for (const [name,delay,hullYield,powerDraw] of prototypes) {
    guns.push({name:Registry.guns[name],registry:name,kind:"prototype",tier:10,hitPoints:6752,
      ...retailGunDamage(hullYield),powerUsage:powerDraw,energy:powerDraw*.1,
      rate:1/delay,price:115660,color:colors.prototype,projectileSpeed:600.299988,range:600.299988*1.166});
  }
  for (const [name,delay,hullYield] of [["Nomad Energy Blaster",.25,635.700012],["Nomad Energy Cannon",.33,847.599976]]) {
    guns.push({name:Registry.guns[name],registry:name,kind:"nomad",tier:10,hitPoints:6752,...retailGunDamage(hullYield),
      powerUsage:0,energy:0,rate:1/delay,price:14460,color:colors.nomad,projectileSpeed:600.299988,range:600.299988*1.166,
      missionLoot:true,yards:[]});
  }

  const secondaries = [
    ["Javelin","missile",1,45,0.8,50],["Slingshot","missile",3,65,0.8,80],["Catapult","missile",5,92,0.8,130],
    ["Lancer","missile",7,130,0.75,210],["Cannonball","missile",9,171,0.7,320],
    ["Stalker","homing",1,34,1.8,55],["Moonstalker","homing",5,79,2.3,145],["Firestalker","homing",9,152,2.65,330],
    ["Starkiller","torpedo",5,185,0.28,200],["Sunslayer","torpedo",10,350,0.32,460],
    ["Wasp","disruptor",2,12,2.6,58],["Hornet","disruptor",6,26,3,125]
  ].map(([name,kind,tier,damage,tracking,ammoPrice]) => ({name:Registry.launchers[name],registry:name,kind,tier,damage,tracking,ammoPrice,price:ammoPrice*16}));
  const factions = [...new Set([...Object.values(police),...Object.values(factionNames),
    "Liberty Security Force","The Order","Nomads","Synth Foods","Lane Hackers","Xenos","Zoners"])];
  return {ships,systems,goods,guns,secondaries,factions};
})();
