/* Sirius regional simulation.
   Canonical settlement, factions and shipyard locations follow the underlying atlas
   and the 2003 ship/dealer tables. Expansion prices, traffic densities, new civilian services,
   radio writing and music are original tuning for this flight simulation.
   Reference: https://gamefaqs.gamespot.com/pc/913966-freelancer/faqs/23875
   https://www.cheatbook.de/wfiles/freelancerc.htm (ship and trade tables)
   https://freelancer.fandom.com/wiki/Factions */
globalThis.Regions = (() => {
  "use strict";
  const U = globalThis.Universe;
  const cargo = Object.fromEntries(U.goods.map((g,i)=>[g.name,i]));
  const code = {
    food:"Food Rations",water:"Water",air:"Oxygen",fuel:"H-Fuel",med:"Pharmaceuticals",retail:"Consumer Goods",
    scrap:"Scrap Metal",panels:"Hull Panels",eng:"Engine Components",optron:"Optronics",drills:"Mining Machinery",
    build:"Construction Machinery",gem:"Diamonds",nio:"Niobium",gold:"Gold",sil:"Silver",copper:"Copper",
    cobalt:"Cobalt",ber:"Beryllium",bor:"Boron",alloy:"Basic Alloy",super:"Super Alloy",hot:"High-Temperature Alloy",
    hc:"Hydrocarbons",sc:"Superconductors",poly:"Polymers",chips:"Optical Chips",gates:"Gate/Lane Parts",
    arms:"Light Arms",lux:"Luxury Consumer Goods",feast:"Luxury Food",fert:"Fertilizer",gas:"Terraforming Gases",
    mox:"MOX",waste:"Toxic Waste",alien:"Alien Organisms",relic:"Artifacts",card:"Cardamine"
  };
  const names = raw => raw.split(' ').filter(Boolean).map(k=>code[k]);
  const authorities={
    LF:"Liberty Security Force",LN:"Liberty Navy",LP:"Liberty Police, Inc.",BP:"Bretonia Police",BN:"Bretonia Armed Forces",
    KN:"Kusari Naval Forces",KP:"Kusari State Police",RP:"Rheinland Police",RN:"Rheinland Military",
    BH:"Bounty Hunters Guild",IM:"Independent Miners Guild",DX:"Deep Space Engineering",AGE:"Ageira Technologies",
    BMM:"Bretonia Mining and Manufacturing",DA:"Daumann Heavy Construction",PF:"Planetform, Inc.",KK:"Kishiro Technologies",
    SAM:"Samura Industries",GM:"Gas Miners Guild",ZO:"Zoners",HC:"Lane Hackers",LR:"Liberty Rogues",J:"Junkers",
    X:"Xenos",CO:"Corsairs",OC:"Outcasts",RH:"Red Hessians",BU:"Bundschuh",UN:"Unioners",MO:"Mollys",
    GA:"Gaians",BD:"Blood Dragons",GC:"Golden Chrysanthemums",HA:"Hogosha",FA:"Farmers Alliance",LW:"LWB",
    OS:"Orbital Spa and Cruise",OR:"The Order",NO:"Nomads",RO:"Robots",MX:"Monkeys"
  };
  // Name | industry | authority | adversary | security/traffic | economic exports/imports/field yields | local landmark or risk.
  const rows = `New York|Shipbuilding and securities|LF|LR|91 95|bor arms panels|gem card feast|scrap bor|Manhattan orbital traffic
California|Frontier terraforming|LN|LR|73 71|gas food water|eng alien gold|hc copper|Willard research perimeter
Colorado|Optics manufacture|AGE|X|65 67|optron gold chips|ber cobalt retail|sil copper|Pueblo ore shuttles
Texas|Manufacturing and reclamation|LP|LR|68 79|eng retail sil poly|optron waste bor|scrap sil|Huntsville prison transports
Alaska|Restricted naval logistics|LN|NO|96 12|panels sc|food fuel med|scrap alloy|Juneau exclusion corridor
New London|Financial services and luxury exports|BP|J|92 97|lux retail food|gem relic feast|scrap copper|Waterloo approach stack
Manchester|Bounty licensing and ore processing|BH|HC|64 72|bor arms drills|food fuel hot|ber bor|Sheffield warrant corridor
Cambridge|Biomedicine and agricultural research|BP|CO|80 72|med feast ber|gold eng build|ber copper|Cardiff research approaches
Leeds|Heavy machinery and refinery work|BMM|MO|63 84|drills build alloy|bor gold ber|scrap sil|LD-14 industrial haze
Dublin|Gold extraction|IM|MO|48 43|gold sil scrap|fuel food drills|gold sil|Graves mining claims
Edinburgh|Terraforming and ice harvesting|PF|GA|52 42|water gas|lux feast build|water air|Perth ice traffic
New Tokyo|Precision electronics and shipping|KP|HA|94 97|chips sc lux|gem bor sil|scrap copper|Shinagawa cargo exchange
Shikoku|Agriculture and food packing|SAM|FA|83 69|feast food fert|fuel eng med|water copper|Junyo agricultural lifts
Kyushu|Niobium trade and applied science|KN|FA|76 71|nio sc chips|drills gold med|nio water|Nansei research line
Honshu|Ship construction and energy commerce|KK|HA|77 84|fuel panels hot|nio feast eng|hc copper|Yukawa approach grid
Hokkaido|Gate construction and ice prospecting|KN|GC|60 43|water ber card|gates mox lux|water ber|unfinished Chugoku gate
Chugoku|Covert resupply|BD|KN|24 24|relic arms optron|gates food mox|scrap cobalt|Kyoto silent approach
Tohoku|Restricted naval research|KN|BD|82 19|sc chips mox|med arms hot|scrap bor|Takase restricted volume
New Berlin|Capital shipbuilding|RN|BU|89 97|eng super arms|nio gem gold|scrap sil|The Ring construction orbit
Hamburg|Commercial shipyards|RN|UN|81 81|med panels alloy|gold optron hot|copper scrap|Alster shipyard
Frankfurt|Fuel storage and border shipping|RP|BU|63 71|fuel optron hot|sil gem gold|hc sil|Fulda freight narrows
Stuttgart|Agriculture and resort trade|RP|LW|82 69|food ber nio|lux feast med|water ber|Baden-Baden shuttle lanes
Dresden|Diamond extraction|DA|RH|42 59|gem copper cobalt|fuel food med|gem copper|Bautzen claim line
Bering|Neutral cargo transfer|ZO|UN|37 54|retail scrap copper|water panels fuel|copper scrap|Freeport 2 perimeter
Hudson|Smuggler transshipment|X|LR|22 34|scrap arms|food fuel eng|air scrap|Atka ice shadow
Magellan|Cargo diversion and brokerage|IM|HC|34 67|panels scrap|eng med arms|scrap cobalt|Freeport 4 handoff
Cortez|Tourism and salvage|OS|LR|46 61|feast water|eng lux med|hc scrap|Curacao liner route
Kepler|Independent scientific support|ZO|X|38 39|eng fuel chips|alien water med|scrap bor|Ames listening volume
Galileo|Unlicensed jump brokerage|HC|LR|23 41|fuel card panels|food med arms|scrap bor|Leiden lane shadow
Omega-3|Diamond brokerage and laboratories|ZO|CO|43 50|gem ber|build med fuel|gem ber|Sprague research exclusion
Omega-5|Front-line ordnance and salvage|CO|RH|17 32|relic scrap|fuel eng arms|scrap cobalt|Cadiz–Ronneburg front
Omega-7|Copper, cobalt and silver mining|IM|RH|38 50|copper cobalt sil|fuel eng arms|copper cobalt sil|Freistadt mining zone
Omega-11|Diamond mining under irradiation|DA|RH|21 30|gem scrap|med fuel water|gem scrap|red giant radiation
Omega-41|Neutron-star salvage|ZO|CO|16 24|relic scrap|med food panels|scrap gem|supernova remnant
Sigma-13|War wrecks and gas mining|GM|J|39 60|fuel eng panels|gas air med|hc scrap|graveyard of the Eighty Years War
Sigma-17|Research and specimen handling|SAM|OC|44 43|alien food|med chips fuel|alien water|Freeport 7 wreckage
Sigma-19|Fuel extraction and tourism|GM|OC|48 66|fuel hc|feast lux water|hc water|Laniakea approach stream
Tau-23|Ice mining and lane construction|IM|OC|36 42|water air card|gates build fuel|water nio|unfinished trade-lane works
Tau-29|Terraforming supply exchange|ZO|OC|46 64|gas panels water|eng food med|water ber|Freeport 6 transfer lanes
Tau-31|Planetary reclamation|PF|OC|49 58|water drills gates|nio med gas|water hc|Harris terraforming operation
Tau-37|Niobium extraction|IM|OC|30 38|nio water|panels drills food|nio water|Falkland prospecting claims
Omicron Alpha|Cardamine agriculture|OC|BH|19 46|card relic|eng water lux|alien water|Alborada wreck perimeter
Omicron Beta|Outer-system smuggling|OC|BH|16 31|card relic|med food super|cobalt scrap|Ruiz covert approaches
Omicron Gamma|Artifact trade and Corsair shipbuilding|CO|BH|24 52|relic arms|food gold eng|scrap gold|Tripoli patrol perimeter
Omicron Theta|Independent outfitting|ZO|CO|33 51|panels sc arms|med water food|scrap nio|Freeport 9 neutral zone
Unknown Alpha|Exotic material recovery|NO|OR|3 6|alien relic|sc med food|relic alien|unstable alien emissions
Unknown Gamma|Isolated technical exchange|RO|NO|14 14|chips alien relic|alloy food water|scrap alien|Gammu machine relays
Omicron Minor|Order fleet logistics|OR|NO|67 29|optron sc panels|food fuel med|bor scrap|Toledo rendezvous
Omicron Major|Hypergate investigation|OR|NO|7 8|relic alien sc|super med fuel|relic scrap|Dyson structure interference`;
  // Each line is written for one place; these are new in-world transmissions.
  const localRadio = `New York|Missouri has the Newark approach. Traffic for Manhattan, stay port of the beacon.|My Pittsburgh ore lot got a faster berth than I did.|Your freight docket says Detroit. We know what Detroit ships.|Newark has a clamp available. Mind the tugs.
California|Yukon flight, leave the Willard exclusion lights on your right.|No room for another atmosphere tank. We're lifting off California Minor heavy.|Alcatraz wants an engine crate. Your scanner says you carry one.|Los Angeles control, bring your formation down to single file.
Colorado|Pueblo escort, keep the survey flight clear of Ouray.|Denver paid me for the gold. I'm taking the optical chips myself.|That Pueblo escort can't reach you before I do.|Pueblo has fresh vectors for the Kepler run.
Texas|Huntsville transport crossing. Hold clear until the last cabin passes.|The Houston plants buy back half the parts I bring them.|Out here you can lose an entire barge behind one slag pile.|Sugarland reclamation takes sealed containers on berth three.
Alaska|Mitchell escort, transmit your prisoner count on the shielded channel.|Juneau requisition signed twice. Nobody will tell me what the order is for.|One light in the minefield just moved. That was no buoy.|Mitchell control will issue one approach bearing. Copy it exactly.
New London|The Suffolk is holding the crossing for the royal mail.|My consignee wants the silver polished before we leave Waterloo.|All that New London money and just one ship keeping it safe.|Waterloo is accepting freighters on its outer collar.
Manchester|Sheffield warrants flight. We are matching signatures at the next gate.|These boron sacks weigh more every time customs wants them opened.|Someone paid Sheffield for your heading. I paid more.|Newgate prison traffic uses the lower approach.
Cambridge|Give the Cardiff sampling tender an undisturbed approach.|Those refrigerated bays are carrying Cambridge food cultures. Mind the heat.|Leave the research crates alone and we can talk about the rest.|Cambridge lab control, your sample locker is booked.
Leeds|York patrol, the refinery shift has right of way at LD-14.|They can see a crack in a pressure tank under those Stokes work lamps.|Kill the transponder in the Stokes plume. Nobody will see the exchange.|Stokes crew asks that you vent loose dust before docking.
Dublin|Essex watch, no live weapons inside the gold claims.|Found a speck of gold on the deck. Cost more to stop than to pick it up.|Graves took our claim. Your contract buys a little of it back.|The Wager's race marshals are using the outside channel.
Edinburgh|Perth tugs are moving a berg. Watch the dark side as you pass.|All this water for Ayr and I'm out of coffee.|The next terraform load stays outside Gaia's orbit.|Fair Isle shuttles have priority while the launch is open.
New Tokyo|State police to Narita. Split the outbound line around the customs cutters.|Shinagawa's last ship took every optical chip I had.|Kabukicho gets its cut before your container reaches Roppongi.|Shinagawa has assigned your berth by cargo mass.
Shikoku|Myoko is holding a corridor for the Junyo food ships.|The hydroponic grower signed the seals herself. Junyo takes these seriously.|Samura's escort turns at the prison. We don't.|Junyo traffic wants your refrigeration manifest first.
Kyushu|Nagumo to all wings. Keep the Nansei research array off your gun line.|Taking niobium out, bringing replacement drill heads back.|Farmers waited twelve weeks for that freight. Hold where you are.|Tsushima is staging a convoy around the next gate cycle.
Honshu|Aomori sent a tanker off course. Give it a wide turn.|Yukawa's new hull rang like a bell when my tug took the load.|Those new engines have a buyer before they leave the shipyard.|Yukawa requires covered gun ports under the welding gantries.
Hokkaido|Matsumoto patrol, the unlit section ends at the gate works.|The welders need trade-lane parts. I've had worse excuses to go to Hokkaido.|Keep your little convoy away from Ainu and we'll call it even.|Sapporo is reading ice on your forward radiator.
Chugoku|Kyoto patrol. Flash your lamp twice when you clear the cloud.|I carried my invoice in memory. Nothing for a boarding party to find.|Your running lights turn that mist into a target marker.|Kyoto is answering on the low-power carrier.
Tohoku|Hold beyond the Arch. A direct approach will be interpreted as a commitment.|I was told to send the crates down without asking for a receipt.|You may have a route into this place. Do you have a route back out?|Ryuku has an open cradle behind the ridge.
New Berlin|Oder shipyard has cleared the Ring corridor for outbound military traffic.|Half this cargo will come back as a hull next quarter.|Do you know how little a serial number matters past Kreuzberg?|The Ring is turning a new frame into berth four.
Hamburg|Wetterstein has the lead. Hold before the Alster maneuvering zone.|Alster paid extra if I delivered the gold before the morning shift.|Your patrol just turned toward Vierlande. Convenient.|Altona requests engines idle for the crossing tenders.
Frankfurt|Fulda wants a fresh tally of ships clearing the storage corridor.|Taking H-fuel from Mainz. Can't afford a single bad seal.|Turn your scanner toward Holstein. We want the other direction.|Mainz offers thermal-grounding lines for fuel shipments.
Stuttgart|Ulm patrol requests separation between cargo vessels and resort shuttles.|The first class heading to Baden-Baden eats better than my whole crew.|They can afford the ticket. They can afford a toll.|Baden-Baden accepts passengers at the illuminated ring.
Dresden|Survey the ore tow on its return from Bautzen. Ignore the decoys.|Three industrial diamonds for every one I can sell to a jeweler.|Vogtland has a better use for those crates.|Leipzig is weighing incoming ore before it leaves the holds.
Bering|Freeport 2 is neutral. Leave the argument outside its firing arc.|If the old charts were worth anything I'd have stayed in Texas.|We watched you clear Hudson. That last turn cost you your escort.|Freeport 2 has independent inspectors available on request.
Hudson|Atka is cold enough to hide a ship. Check the shadow before you move.|Only Dawson knows which crates are mine. That suits me.|You stayed too close to Atka and your drive froze up, right?|Barrow is taking low-power transponder calls.
Magellan|Freeport 4 watch. A merchant wing lost a ship beside the last ring.|The Dromedary lot at Mactan is worth the detour if they know your name.|Traffic control doesn't control this part of the lane.|Mactan requests a private approach signal.
Cortez|Keep a clear lane for the Curacao shuttles. Everybody else can wait.|My hold smells of expensive wine and cheap packing foam.|I have a reservation at Montezuma. You're carrying the deposit.|Curacao asks for passengers first, cargo second.
Kepler|Ames requests a quiet instrument window. Cut active sweeps on approach.|These spares for Ames are packed better than a wedding present.|We're from Nome. You just flew past the last friendly scan.|Ames will relay an updated local star fix once you dock.
Galileo|Keep the lane reports short. Leiden has ears on this frequency.|My declared cargo and my actual schedule are two different things.|Padua has been waiting for someone with your transponder.|Leiden has a magnetic clamp on the underside.
Omega-3|Freeport 1 has logged a research craft en route to Sprague.|Taking rough diamonds back through Cambridge. Trying not to look pleased.|Insurance only covers stones that reach the other end.|Douglas wants every stone bag sealed before it comes aboard.
Omega-5|Cadiz flight, check the Ronneburg approach again.|Fuel for Cadiz, spare engine for the return. I'll be lucky to keep either.|There's no middle lane between our guns and those Hessians.|Ronneburg has an alert up; hold away from the forward guns.
Omega-7|Freistadt escorts, keep your turn radius outside the ore trains.|Elbich had copper. Briesen had cobalt. I can sell both before midnight.|A loaded ore tug always turns the same way.|Freistadt asks incoming miners to ground their cutting heads.
Omega-11|Solarius requests short patrols. Watch your dose meter.|I put a second shield over the diamond box. Nothing left over for the pilot.|The star does half the work for us out here.|Solarius has coolant crews standing by.
Omega-41|Freeport 5 watch, clear the remnant's central line.|The radiation badge is newer than my tug, and it shows.|Go ahead and sit still. See what the star does first.|Freeport 5 is cycling a shielded berth now.
Sigma-13|Gas Miners Guild patrol. Treat every derelict contact as live until checked.|A wreck off Yanagi still had a set of unburned engine mounts.|Half the blips on your scope are dead. Which half are you watching?|Naha asks you to keep your jets off the gas bags.
Sigma-17|Atka research escort, remain outside the Freeport 7 debris footprint.|My old pilot still calls Freeport 7 before he remembers.|Kurile can hear your distress call. They can't get here in time.|Atka requests biological material stay in cold storage.
Sigma-19|Ogashawa escorts have the inbound route; liners use the high arc.|The liner paid more for a crate of berries than I paid for my radiator.|Look at Laniakea if you like. We'll be down here with your cargo.|Laniakea is spinning to receive another passenger tender.
Tau-23|Java control, move the work lights. The build crew is coming through.|There are gate parts on my manifest for a gate that isn't there yet.|You brought supplies for the lane? Leave them outside Cali.|Java is checking ice accretion before admitting cargo.
Tau-29|Freeport 6 patrol. Samura and Kishiro freighters will alternate at the ring.|Enough terraforming gas to start a little weather of my own.|You passed the patrol at Nago. It won't turn around.|Shinkaku will arbitrate overlapping cargo slots.
Tau-31|Harris shuttle escort. Give the weather barges the clear side of the lane.|Holman sells water by the block, before anybody bothers to melt it.|Harris is a long way down without your thrusters.|Holman has a cold berth for the ice train.
Tau-37|Falkland watch. Sweep the niobium cutters back to Freeport 10.|The niobium is in the third hopper. The other two carry plain old ice.|Out here a distress call is just a bid for an audience.|Freeport 10 asks every arrival for news of the next pass.
Omicron Alpha|Malta flight, leave the Alborada approach clear for the returning wing.|Cardamine on the manifest means never using the same route twice.|You crossed our old ship without hailing. Correct that.|Malta control confirms your identity on the tight beam.
Omicron Beta|Ruiz wing, pick up the contact before it reaches Elysium's shadow.|I make two quiet runs to Ruiz for every loud one into Sigma.|We don't need a scanner. We know who packed your hold.|Ruiz is listening only on its narrow approach cone.
Omicron Gamma|Tripoli patrol, escort the new hulls home to Crete.|The yard wants gold before it welds another engine mount.|You have flown into Corsair space. Wait for terms.|Tripoli is clearing an outer scaffold for your approach.
Omicron Theta|Freeport 9 maintains a ceasefire inside the neutral marker.|I saw a Crowned Kite on the dealer's pad. Not a scratch on the canopy.|The moment you leave nine's guns, we discuss the bill.|Freeport 9's ship dealer is accepting private appointments.
Unknown Alpha|Contact no longer returns a readable drive signature. Stay together.|Transponder log shows our own call arriving before we sent it.|A low harmonic builds where a voice should be.|The relay folds your own beacon back through an unfamiliar carrier.
Unknown Gamma|Machine registry complete. Collision probabilities recomputed.|The Gammu invoice came in seventeen number systems. The total was fair.|Something blue just crossed the machine traffic grid.|Gammu docking control has allocated a berth to your hull geometry.
Omicron Minor|Toledo has the returning flights. Hold all beacons to minimum power.|Those crates carry no serials. Everybody on Toledo signed for them anyway.|Turn away from that planet before it learns your name.|Order control requests dark running to the final marker.
Omicron Major|Tight formation. Keep the bright seam in the structure on your left.|The survey rig says that wall extends farther than its navigation memory.|An answering pulse crosses the entire inner surface.|The Watch will talk you home on a single bearing.`;
  const byPlace = Object.fromEntries(rows.split('\n').map(r => {
    const [name,industry,faction,rival,ratings,ex,im,ore,locality] = r.split('|');
    const [security,traffic] = ratings.split(' ').map(n=>+n/100);
    return [name,{industry,faction:authorities[faction],rival:authorities[rival],security,traffic,exports:names(ex),imports:names(im),ores:names(ore),locality}];
  }));
  const speech = Object.fromEntries(localRadio.split('\n').map(line=>{const [name,...voice]=line.split('|');return [name,voice]}));
  const maps = {
    Liberty:{theme:"liberty",root:47,scale:[0,2,4,7,9,11],tempo:78,color:"triangle",meter:4,civil:[0,1,7,7,32],police:[5,6],foe:[27,20,28]},
    Bretonia:{theme:"bretonia",root:50,scale:[0,2,3,5,7,9,10],tempo:67,color:"triangle",meter:6,civil:[1,8,10,10,32],police:[8,9],foe:[24,27,28]},
    Kusari:{theme:"kusari",root:52,scale:[0,1,5,7,8],tempo:74,color:"sine",meter:5,civil:[2,11,13,13,33],police:[11,12],foe:[11,20,12]},
    Rheinland:{theme:"rheinland",root:41,scale:[0,2,3,5,7,8,11],tempo:80,color:"sawtooth",meter:4,civil:[2,14,16,16,34],police:[14,15],foe:[21,20,27]},
    "Independent Worlds":{theme:"independent",root:46,scale:[0,2,5,7,10],tempo:71,color:"triangle",meter:4,civil:[0,17,7,29,23],police:[17,18],foe:[27,20,28]},
    "Border Worlds":{theme:"border",root:44,scale:[0,2,3,6,7,10],tempo:72,color:"sine",meter:5,civil:[2,3,13,23,29],police:[17,18,19],foe:[20,24,25]},
    "Edge Worlds":{theme:"edge",root:42,scale:[0,1,3,6,8,10],tempo:61,color:"sine",meter:7,civil:[3,18,19,23,29],police:[18,19,21],foe:[21,25,22]},
    Uncharted:{theme:"uncharted",root:38,scale:[0,1,4,6,7,10],tempo:54,color:"sine",meter:5,civil:[30,23,3],police:[30,11],foe:[38]}
  };
  const fleets={
    "Liberty Navy":[5,6,6],"Liberty Police, Inc.":[5,5,6],"Liberty Security Force":[6,5],
    "Bretonia Police":[8,8,9],"Bretonia Armed Forces":[8,9,9],"Kusari Naval Forces":[11,12,12],
    "Kusari State Police":[11,11,12],"Rheinland Military":[14,15,15],"Rheinland Police":[14,14,15],
    "Lane Hackers":[20,21,23],"Liberty Rogues":[27,28,29],"Junkers":[31,27,29],"Xenos":[1,27,17],
    "Corsairs":[24,25,26],"Outcasts":[20,21,22],"Red Hessians":[20,21,22],"Bundschuh":[20,21],"Unioners":[27,28],
    "Mollys":[27,28,20],"Gaians":[27,28],"Blood Dragons":[11,12],"Golden Chrysanthemums":[20,21],
    "Hogosha":[27,28],"Farmers Alliance":[27,28],"LWB":[27,28],"Bounty Hunters Guild":[17,18,19],
    "Zoners":[2,3,4],"Independent Miners Guild":[3,17,19],"Gas Miners Guild":[2,3,18],
    "The Order":[30,30],"Nomads":[38,38],"Robots":[3,14],"Monkeys":[1,2]
  };
  // Pilot rank and shipyards from the retail ship market. Manhattan also
  // replaces starter hulls, and the Order maintains its expansion anchorage.
  const hullMarkets={
    Starflier:[1,"Manhattan"],
    Startracker:[4,"Manhattan|Denver|Los Angeles|Houston"],
    Hawk:[13,"Kyoto Base|Honshu|Kyushu"],
    Falcon:[24,"Hamburg|New Berlin|Stuttgart|Baden-Baden|Kurile"],
    Eagle:[30,"Freeport 9"],
    Patriot:[1,"California Minor|Manhattan|Denver|Houston|Los Angeles"],
    Defender:[2,"Battleship Koyukuk|Battleship Red River|Battleship Platte|Battleship Atchafalaya"],
    Rhino:[1,"Denver|Manhattan|Pittsburgh|Houston|Los Angeles"],
    Cavalier:[6,"Cambridge|Leeds|New London|Battleship Wager"],
    Crusader:[8,"Battleship Broadland|Battleship Blackwater|Battleship Ridings|Battleship Fens"],
    Clydesdale:[4,"Cambridge|Leeds|New London"],
    Drake:[10,"New Tokyo|Honshu|Kyushu"],
    Dragon:[13,"Battleship Suwa|Battleship Asahi|Battleship Asama"],
    Drone:[10,"New Tokyo|Junyo"],
    Banshee:[20,"Hamburg|New Berlin|Stuttgart"],
    Valkyrie:[22,"Battleship Wetterstein"],
    Humpback:[20,"Holstein|Hamburg|New Berlin|Stuttgart|Harris"],
    Piranha:[4,"Sheffield Station|New London|Leeds|Cambridge|Liverpool Border Station"],
    Barracuda:[13,"Honshu|Kyushu|New Tokyo|Curacao"],
    Hammerhead:[26,"Freistadt Base"],
    Dagger:[4,"Buffalo Base"],
    Stiletto:[20,"Bruchsal Base"],
    Sabre:[30,"Malta|Vogtland Base"],
    Dromedary:[10,"Mactan Base"],
    Legionnaire:[8,"Trafalgar Base"],
    Centurion:[28,"Cadiz Base"],
    Titan:[32,"Crete|Leon Base"],
    Bloodhound:[2,"Rochester Base"],
    Wolfhound:[13,"Arranmore Base|Montezuma Base"],
    Mule:[4,"Alcatraz Depot"],
    Anubis:[16,"Toledo|Order Anchorage|Battleship Night Ferry"]
  };
  // Weapon families stock regional armourers and grow rarer with their class.
  // Upper-class wreck weapons enter circulation at remote salvage exchanges.
  const armories=[
    [/justice|lavablade|vengeance|magma hammer/i,"Battleship Platte|Battleship Koyukuk|Battleship Atchafalaya|Battleship Red River|West Point Military Academy"],
    [/starbeam|stunpulse|flashpoint|debilitator/i,"Manhattan|Detroit Munitions|Cambridge Research Station|Freeport 6|Freeport 9"],
    [/skyrail|dissolver|sunrail|skyrail|ripper|devastator/i,"Battleship Fens|Battleship Ridings|Battleship Blackwater|Battleship Broadland"],
    [/wakizashi|katana|tanto|gendaito|suncannon/i,"Battleship Asama|Battleship Asahi|Battleship Suwa|Shinagawa Station"],
    [/stealthblade|hornviper|firekiss|flamecurse|roterblitz/i,"Battleship Wetterstein|Oder Shipyard|Fulda Border Station|Alster Shipyard"],
    [/kraken|wyrm|pyros|dragoon/i,"Ruiz Base|Malta|Cali Base"],
    [/salamanca|angelito|borroco|tizona/i,"Cadiz Base|Crete|Leon Base|Tripoli Shipyard"],
    [/barrager|masterthief|matterthief/i,"Rochester Base|Kreuzberg Depot|Yanagi Depot|Beaumont Base"],
    [/scorpion|tarantula/i,"Ouray Base|Nome Base|Barrow Base"],
    [/dublin duster/i,"Arranmore Base"],[/gaia.s savior/i,"Islay Base"],
    [/skyblast|sunblast/i,"Gas Miner Naha|Gas Miner Ogashawa|Aomori Station"],
    [/reaver|vulture|buckshot|gunslinger|winchester/i,"Sheffield Station|Deshima Station|Freistadt Base"],
    [/lug[e]?r|natter/i,"Darmstadt Depot|Vogtland Base|Ronneburg Base"],
    [/brave|hellflurry|reaper|death.s hand/i,"Buffalo Base|Alcatraz Depot|Montezuma Base|Dawson Base"],
    [/azrael|hel[i]?os|usiel|raphael/i,"Kyoto Base|Ryuku Base|Kabukicho Depot"],
    [/suns?fury|sunfrenzy|vampire/i,"Mactan Base|Leiden Base|Bruchsal Base"],
    [/disinfector|scrambler|drake type/i,"Ainu Depot|Kagoshima Depot|Kyoto Base"],
    [/nomad energy/i,"Listening Buoy Alpha|Gammu Orbital|Hypergate Watch"]
  ];
  const salvage=["Freeport 5","Yanagi Depot","Ruiz Base","Alborada Anchorage","Freeport 9","Tripoli Shipyard","Order Anchorage","Hypergate Watch"];
  const independent=["Freeport 2","Freeport 4","Mactan Base","Ames Research Station","Freeport 6","Freeport 9","Freistadt Base","Falkland Base"];
  const customs = new Set(["Liberty Navy","Liberty Security Force","Liberty Police, Inc.","Bretonia Police","Bretonia Armed Forces","Kusari Naval Forces","Kusari State Police","Rheinland Police","Rheinland Military","The Order"]);
  const outlaws=new Set(["Corsairs","Outcasts","Liberty Rogues","Lane Hackers","Junkers","Red Hessians","Mollys","LWB","Unioners","Golden Chrysanthemums","Hogosha","Xenos","Gaians","Farmers Alliance","Bundschuh","Blood Dragons"]);
  const shipVendors=new Map(),gunVendors=new Map();
  const add=(store,key,value)=>{let vals=store.get(key);if(!vals)store.set(key,vals=[]);if(!vals.includes(value))vals.push(value)};
  U.ships.forEach((ship,i)=>(ship.yards||(hullMarkets[ship.registry]?.[1]||"Manhattan").split('|')).forEach(port=>add(shipVendors,port,i)));
  const hash=s=>{let v=2166136261;for(const ch of String(s))v=Math.imul(v^ch.charCodeAt(0),16777619);return v>>>0};
  U.guns.forEach((gun,i)=>{
    if(gun.workshop)return;
    if(gun.yards){gun.yards.forEach(port=>add(gunVendors,port,i));return}
    let outlets=armories.find(([re])=>re.test(gun.registry))?.[1].split('|');
    if(!outlets)outlets=gun.tier===10?salvage:independent;
    // Rotate family outlets, but keep the low-tier signature weapons at home.
    const start=gun.tier<=2?0:hash(gun.registry)%outlets.length;
    const count=Math.min(outlets.length,gun.tier<=3?4:gun.tier<=7?3:2);
    for(let j=0;j<count;j++)add(gunVendors,outlets[(start+j)%outlets.length],i);
  });

  function localGunStock(system,port){
    const extra=gunVendors.get(port)||[],retail=GunMarkets.stock(system,port);
    if(!retail)return extra;
    return union(retail,extra.filter(i=>!GunMarkets.requirements(U.guns[i])));
  }
  // Verified local routes include Manhattan/Stokes (boron), Dresden diamond mines,
  // Ogashawa (fuel), Falkland (niobium), and the source of Cardamine at Malta.
  const specialties={
    "Detroit Munitions":["arms","bor eng"],Pittsburgh:["bor alloy","drills"],Manhattan:["bor retail","card gem"],
    "Stokes Mining Station":["drills","bor med"],"Alcatraz Depot":["card","gold arms"],
    "LPI Sugarland":["alloy","waste"],"Battleship Red River":["waste","retail"],
    "LPI Huntsville":["","arms"],"Ouray Base":["arms","bor retail"],"Sheffield Station":["bor arms","eng"],
    "Cardiff Mining Facility":["ber","drills"],"LD-14":["drills","ber"],"Arranmore Base":["gold","fuel drills"],
    "Luxury Liner Fair Isle":["","feast lux"],"Luxury Liner Laniakea":["","feast lux"],
    "Cambridge":["feast med","eng gold"],"New London":["lux","relic"],Junyo:["feast food","fert"],
    "Shinjuku Station":["chips","ber"],"Roppongi Station":["gates lux","card"],"Yokohama Shipyard":["mox","alloy"],
    "Chugoku Gate Construction Site":["","mox gates"],"Gas Miner Naha":["fuel","food med"],
    "Gas Miner Ogashawa":["fuel","lux"],"Ohashi Border Station":["","fuel"],"The Ring":["eng","nio"],
    "Kreuzberg Depot":["card relic","panels"],"Alster Shipyard":["panels","gold optron"],"Mainz Storage Facility":["fuel optron","hot sil"],
    "Freiburg Station":["nio gold ber","retail"],"Bautzen Station":["gem","fuel med"],"Vogtland Base":["gem","arms"],
    "Yanagi Depot":["eng panels arms","med"],"Freeport 6":["panels","food"],"Atka Research Station":["","alien"],
    "Holman Outpost":["water drills gates","nio"],"Tau-31 Construction Site":["","gates build"],
    "Shinkaku Station":["gas","fuel"],"Falkland Base":["nio","drills"],"Freeport 10":["","panels gas"],
    "Freistadt Base":["copper sil cobalt","fuel eng"],"Briesen Mining Facility":["copper","water eng"],"Solarius Station":["gem","med water"],
    Malta:["card","eng"],Crete:["relic","food"],"Tripoli Shipyard":["panels","eng gold food"],"Ruiz Base":["card","med"]
  };
  const extras = Object.fromEntries(Object.entries(specialties).map(([key,[ex,im]])=>[key,{exports:names(ex),imports:names(im)}]));
  const sysNames = new Map(U.systems.map(s=>[s.name,s]));
  const systemObject = s => typeof s==='string' ? (sysNames.get(s)||{name:s}) : s||U.systems[0];
  const union=(...groups)=>Array.from(new Set(groups.flat()));
  const knownIndex=(arr,indices)=>indices.filter(i=>Number.isInteger(i)&&i>=0&&i<arr.length);
  const goodsIndices=words=>knownIndex(U.goods,words.map(w=>cargo[w]));
  const profileCache=new WeakMap(), dealerCache=new WeakMap();
  function profile(input) {
    const s=systemObject(input);
    if(profileCache.has(s))return profileCache.get(s);
    const d=byPlace[s.name]||{industry:"Independent charter trade",faction:"Zoners",rival:"Outcasts",security:.45,traffic:.43,exports:names("water panels"),imports:names("eng med"),ores:names("copper scrap"),locality:s.base||s.name};
    const family=maps[s.house]||maps["Independent Worlds"];
    const seed=hash(s.name),offset=seed%7-3;
    const theme=s.name.startsWith("Sigma-")?"sigma":s.name.startsWith("Tau-")?"tau":s.name.startsWith("Omega-")?"omega":family.theme;
    const remarks=speech[s.name]||["Patrol is checking the approach.","My destination just cleared its berth.","Your escort has fallen behind.","Hold for a docking lock."];
    const radio={patrol:[remarks[0],d.faction+" to local traffic. Report any unlit returns near "+d.locality+"."],
      merchant:[remarks[1],"Outbound load is "+(d.exports[0]||"supplies").toLowerCase()+". Keep a space in the convoy."],
      hostile:[remarks[2],"Pilot, "+d.rival+" has the approach covered."],port:[remarks[3],"Control has assigned an approach to "+(s.base||s.name)+"."]};
    const basePorts=(s.ports||[]).map(p=>p.name);
    const shipCatalog=union(...basePorts.map(p=>shipVendors.get(p)||[]));
    const gunCatalog=union(...basePorts.map(p=>localGunStock(s.name,p)));
    const goods=union(d.exports,d.imports,names("food air water retail"));
    const result={...d,theme,region:theme,desc:s.description||d.industry,description:s.description||d.industry,palette:s.color||"#88bfcc",radio,
      hazard:/radiation|remnant/.test(d.locality)?"radiation":/mine|exclusion/.test(d.locality)?"restricted":/ice/.test(d.locality)?"ice":theme==="sigma"?"gas":theme==="uncharted"?"interference":"debris",
      policeModels:fleets[d.faction]||family.police,hostileModels:fleets[d.rival]||family.foe,
      civilianModels:[...family.civil.slice(seed%family.civil.length),...family.civil.slice(0,seed%family.civil.length)],
      shipCatalog,gunCatalog,weapons:gunCatalog.map(i=>U.guns[i].name),goods,offerGoods:goodsIndices(goods),
      music:{root:family.root+offset,scale:family.scale.slice(),tempo:family.tempo+(seed%15)-7,
        color:family.color,meter:family.meter,motif:[0,(seed>>>4)%family.scale.length,2,(seed>>>11)%family.scale.length,0,(seed>>>16)%family.scale.length]}};
    profileCache.set(s,result);return result;
  }
  function lookupPort(s,port) {
    const name=typeof port==="string"?port:port?.name||s.base||s.name;
    const ports=s.ports||[];
    return ports.find(x=>x.name===name)||((port&&typeof port==='object')?port:{name,type:name===s.planet?"planet":"station",owner:profile(s).faction});
  }
  function portSituation(s,port) {
    const p=lookupPort(s,port), special=extras[p.name]||{exports:[],imports:[]};
    return {p,special,black:outlaws.has(p.owner),military:customs.has(p.owner)||/battleship|prison|fort |military academy/i.test(p.name)};
  }
  function dealer(system,port) {
    const s=systemObject(system), profileData=profile(s), loc=portSituation(s,port);
    let docks=dealerCache.get(s);if(!docks)dealerCache.set(s,docks=new Map());
    if(docks.has(loc.p.name))return docks.get(loc.p.name);
    const {p,special,black,military}=loc, h=hash(s.name+'|'+p.name);
    let stock=union(profileData.exports,special.exports,["Food Rations","Water","Oxygen"]);
    // Industries sell capital equipment and consume raw material. Illegal cargo is
    // quoted to every pilot, but only a criminal broker lists it for sale here.
    const dockMarket=black?names("scrap arms panels"):military?names("arms fuel panels"):p.type==="planet"?names("retail food med fert"):names("eng water alloy fuel");
    const localAdds=dockMarket.filter((_,i)=>(h+i)%4!==0);
    stock=union(stock,localAdds);
    if(!black&&p.name!=="Malta")stock=stock.filter(n=>n!==code.card);
    if(!black&&s.house==="Liberty")stock=stock.filter(n=>n!==code.relic);
    const ships=(shipVendors.get(p.name)||[]).slice(),guns=localGunStock(s.name,p.name).slice();
    // Modded or minor docks with no named armourer still offer a used low class gun.
    if(!guns.length&&!GunMarkets.stock(s.name,p.name)){
      const basic=black?[5,7,10,12,20,24]:military?[0,2,8,9,13,18]:[3,4,11,16,14,15];
      guns.push(basic[h%basic.length],basic[(h+3)%basic.length]);
    }
    if(p.carrier&&p.owner==='The Order')ships.push(30);
    let secondaries=LauncherMarkets.stock(p.name);
    if(!secondaries){
      secondaries=[0];
      if(military||black||p.type==="planet")secondaries.push(1,5,10);
      if(military||black||profileData.security<.6)secondaries.push(2,6);
      if(/battleship|shipyard|freeport/i.test(p.name)||black)secondaries.push(3,8,11);
      if(["Crete","Tripoli Shipyard","Ruiz Base","Freeport 9","Order Anchorage","Toledo"].includes(p.name))secondaries.push(4,7,9);
    }
    const surveyedGoods=CommodityMarkets.stock(s.name,p.name);
    if(surveyedGoods)stock=surveyedGoods.slice();
    // Local refit yards stock the new scout; major markets offer heavier variants.
    U.ships.forEach((ship,index)=>{if(!ship.yards&&ship.expansion&&(!ship.region||ship.region===s.house)&&(ship.role==='Scout'||military||p.type==='planet'))ships.push(index)});
    U.guns.forEach((gun,index)=>{if(!gun.yards&&gun.expansion&&(!gun.region||gun.region===s.house)&&(gun.tier<=2||military||black||p.type==='planet'))guns.push(index)});
    U.goods.forEach(g=>{if(g.expansion&&!CommodityMarkets.external(s.name,p.name)&&g.supply.includes(s.house))stock.push(g.name)});
    U.secondaries.forEach((launcher,index)=>{if(launcher.yards?.includes(p.name))secondaries.push(index)});
    const result={ships:[...new Set(ships)],guns:[...new Set(guns)].sort((a,b)=>U.guns[a].tier-U.guns[b].tier||a-b),
      secondaries:knownIndex(U.secondaries,secondaries),goods:goodsIndices(stock),exports:union(profileData.exports,special.exports),imports:union(profileData.imports,special.imports)};
    docks.set(p.name,result);return result;
  }
  function quote(system,port,good) {
    const s=systemObject(system),d=profile(s),{p,special}=portSituation(s,port);
    const name=typeof good==="number"?U.goods[good]?.name:typeof good==="string"?good:good?.name;
    if(!name)return 1;
    const posted=CommodityMarkets.price(s.name,p.name,name);
    if(posted!=null)return posted/U.goods.find(g=>g.name===name).base;
    const localBias=(hash(p.name+'|'+name)%11-5)*.008;
    const ex=special.exports.includes(name),im=special.imports.includes(name);
    if(ex)return .53+localBias;
    if(im)return 1.74+localBias;
    if(U.goods.find(g=>g.name===name)?.supply.includes(s.house))return .68+localBias;
    if(U.goods.find(g=>g.name===name)?.demand.includes(s.house))return 1.52+localBias;
    if(d.exports.includes(name))return .72+localBias;
    if(d.imports.includes(name))return 1.43+localBias;
    return 1+localBias;
  }
  const outletCache=new Map();
  function outlets(kind,index) {
    const category={ship:"ships",gun:"guns",secondary:"secondaries",good:"goods"}[kind]||kind;
    if(!["ships","guns","secondaries","goods"].includes(category))return [];
    const key=category+":"+index;
    if(!outletCache.has(key)){
      const matches=[];
      U.systems.forEach(s=>(s.ports||[]).forEach(p=>{if(dealer(s,p)[category].includes(index))matches.push(p.name+" · "+s.name)}));
      outletCache.set(key,matches);
    }
    return outletCache.get(key).slice();
  }
  function hullMarketRank(ship){return hullMarkets[ship?.registry]?.[0]}
  return {profile,dealer,quote,outlets,hullMarketRank};
})();
