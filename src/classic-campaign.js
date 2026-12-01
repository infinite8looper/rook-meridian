/*
 * Thirteen chapters with original dialogue and encounter scripting.
 * Reference footage and the reconstruction status of each chapter appear
 * in docs/CAMPAIGN-REBUILD.md.
 */
(() => {
  "use strict";
  const say = (speaker, line, shot) => ({ speaker, line, shot });
  const action = (kind, text, radio, details = {}) => ({ kind, text, radio, ...details });
  const mission = (number, title, system, location, brief, reward, scenes, steps, outro) => ({
    number, title, system, location, brief, reward, scenes, steps, outro,
    cast: [...new Set([...scenes, ...outro].map(line => line.speaker))]
  });

  globalThis.ClassicStory = [
    mission(1, "After Freeport 7", "New York", "Manhattan · Pittsburgh trade lane",
      "You are Elias Rook. Freeport 7 is gone, along with your ship and the deal that would have made you rich. Nami Kade, a Liberty officer on Manhattan, can put you back in the pilot's seat.", 4500,
      [
        say("Elias Rook", "Last thing I remember from Freeport 7 was a glass rolling uphill across the bar. Then the whole room went dark.", "battle"),
        say("Kade", "I checked the hospital on Manhattan. Lonner's alive. They'll call when he's awake.", "planet"),
        say("Elias Rook", "He owes me a fortune. At the moment I can't afford the trip to go collect it.", "station"),
        say("Kade", "Then take the Waylark. Ellis Ward needs an extra gun on the Pittsburgh run. Bring it back with the paint on.", "ship")
      ],
      [
        action("meet", "Rendezvous with Ellis Ward above Manhattan.", "Ward — Gamma Six calling the Waylark. I have you on scope, Rook. Come alongside."),
        action("incident", "Join Ward at the diplomatic cruiser.", "Ward — Look off the station bow. That’s the Isar bringing the admiral in."),
        action("escort", "Escort the Alder, Rowan and Larch toward Pittsburgh.", "Ward — There's the Alder. Rowan and Larch follow her through. Pick a transport and take a formation slot.", { targetName:"USV Alder", convoy:true }),
        action("kill", "Clear the Rogue fighters at the convoy lane.", "Ward — Lane disruption. The Rogues like to catch a freighter while her drives are cold.", { count:2, enemyName:"Liberty Rogue", convoy:true }),
        action("escape", "Bring the convoy through the restored lane to Pittsburgh.", "Ward — Second flight coming in behind us. Stay with the transports. All three ships through the ring.", {convoy:true}),
        action("dock", "Land at Pittsburgh to settle the convoy contract.", "Alder — Cargo is intact. Ward, our agreement ends at the landing pad.", {targetName:"Pittsburgh", landingBrief:"alder", installment:1500}),
        action("sweep", "Join Ward’s search patrol outside Pittsburgh.", "Ward — Four wings are checking the approaches. Join us on the near sweep, Rook.", {patrol:true}),
        action("rescue", "Divert to the prison transport and protect her crew.", "Ward — We have your fix, Cinder. Linden wing, break off the sweep. Rook, the prison ship is marked on your scope.", {
          prison:true, patrol:true, reinforcement:"Ward — Second flight at the stern! Stay between their guns and those dark windows.",
          targetName:"Prison transport Cinder 19", enemyName:"Rogue raider", offset:[1600,440,-1120], model:7, scale:7, radius:20, health:180,
          count:5, waveEnds:[2,5], distress:"Cinder 19 — Fire on the lower deck. We’ve brought the prisoners up to the bridge. Please keep those fighters off us."
        }),
        action("relief", "Hold near Cinder 19 for the damage report.", "Ward — Radar’s clear. Cinder, how many people still need to come off that ship?", {patrol:true}),
        action("search", "Lead Ward through the debris field.", "Ward — Your lead, Rook. Sweep the broken towers on the far edge of the field.", {patrol:true,offset:[-620,610,-1170]}),
        action("rescue", "Reach the surviving patrol pilot and clear her pursuers.", "Kestrel Four — Anybody on patrol frequency? I’m outbound from the cloud with five ships behind me. I can’t turn toward home.", {
          survivor:true, patrol:true, targetName:"Kestrel Four", enemyName:"Rogue pursuer", offset:[-850,640,-1950], model:5, scale:3, radius:7, health:90, speed:46,
          count:5, waveEnds:[5], distress:"Kestrel Four — I lost the others in the cloud. The canopy won’t seal. I can still send you our last fix."
        }),
        action("statement", "Rendezvous with Kestrel Four for the last patrol fix.", "Ward — Four, the fighters are clear. Where are the other three ships from your patrol?", {patrol:true}),
        action("assault", "Break the depot defenses and cover the torpedo wing.", "Kestrel Four — Sending my last fix now. Follow the contact into the cloud. I need to get this ship home.", {patrol:true,offset:[-1750,580,-2750]}),
        action("dock", "Return to Pittsburgh with Ward.", "Ward — That’s the last fighter. Kiln, take the wreck watch. Rook, let’s get you home.", {patrol:true,homeward:true,targetName:"Pittsburgh"})
      ],
      [
        say("Ward", "Pittsburgh has its supplies. That ore convoy might actually ship on time.", "convoy"),
        say("Kade", "Meanwhile a Rheinland admiral died over Manhattan. Everyone who saw the Isar burn will be giving statements for a week.", "station"),
        say("Elias Rook", "Put mine down as 'first day on the job.'", "ship")
      ]),
    mission(2, "Ashby", "Colorado", "Pueblo · Silverton asteroid field",
      "Kade has a lead on Soren Ashby, a smuggler running cargo through the Colorado gate. She needs a live prisoner.", 5800,
      [
        say("Silas Lonner", "Look at the Freeport rescue list, Rook. Now try to find the people on it.", "station"),
        say("Elias Rook", "I found you. Although I liked you better when I thought you were going to pay me.", "ship"),
        say("Kade", "A smuggler's trying to cross the Colorado border. Bring me Ashby and I'll see what I can find out about your friend.", "gate")
      ],
      [
        action("dock", "Meet Kade and Ward at the Hearth arrivals bar.", "Kade — Ward has the customs key. I’ll meet you downstairs at the Hearth bar.", {system:"New York",targetName:"Manhattan",briefing:"ashby"}),
        action("crossing", "Take Ward through the Colorado jump gate.", "Ward — I’ll take your wing. Fly us out to the Colorado gate and I’ll call the controller when we get there.", {system:"New York",destination:"Colorado"}),
        action("scan", "Take the customs watch and investigate the arriving convoy.", "Ward — Read its papers first. Plenty of innocent pilots sweat when they see an LSF wing.", {targetName:"Suspect transport",bondedManifest:true}),
        action("hunt", "Follow the tagged cargo and bring Ashby in alive.", "Ward — Pueblo tagged their ship. Ashby's running the Silverton field in a Lurcher."),
        action("salvage", "Tractor in Ashby's escape pod.", "Ward — His ship's gone. We've got a live transmitter on the pod. Bring him aboard.", {count:1,targetName:"Ashby's pod",livePod:true}),
        action("crossing", "Carry the prisoner to the Meridian gate.", "Ward — His beacon is steady in your hold. Set course for the Meridian gate. Kade still wants us at Hearth.", {system:"Colorado",destination:"New York",custodyCrossing:true}),
        action("custody", "Escort the prisoner to the receiving ship.", "Kade — Change of berth, Rook. The prisoner transport never showed at Hearth. My team is on the battleship at Slate Reach. Bring Ashby here.", {system:"New York"}),
        action("dock", "Deliver Ashby to the battleship in New York.", "Kade — Prisoner transfer is ready. I'll meet the transport myself.", {system:"New York",targetName:"Battleship Platte",ashbyHandoff:true})
      ],
      [
        say("Elias Rook", "The pod’s holding pressure. Have your medic look at the return valve before anybody opens it.", "deck"),
        say("Kade", "Bay three has its own air. Doctor, he goes with you. The watch can take his statement after you’ve seen him.", "deck"),
        say("Elias Rook", "Quite a reception for a man who needed a blanket and a lift.", "receipt"),
        {...say("Kade", "I’ve signed for the pod. Check the customs key, Rook. All the Concord gates this time. The bounty’s already in your account.", "station"),signsCustody:true},
        say("Kade", "Ward brought him in with all his teeth. That's rarer than you'd think.", "station"),
        say("Elias Rook", "Did anybody get a name off his buyers?", "ship"),
        say("Kade", "I asked to sit in on the questioning. Somebody higher up had me taken off the list.", "signal")
      ]),
    mission(3, "The Pale Reach Incident", "California", "Barrera Passage · Willard Research Station",
      "A routine research convoy crosses a poorly charted stretch of California. Kade is flying escort in person.", 7100,
      [
        say("Kade", "I kept Ashby’s docket open until a real person signed for him. His interview gave us a warehouse full of the same stones. Someone cleared the convoy before my office even filed for a route.", "station"),
        say("Elias Rook", "Who had the authority to do that?", "ship"),
        say("Kade", "People in my own building. That’s why I asked for you. My commander wants an outsider’s account of the delivery. I’m flying it with you.", "station"),
        {...say("Meridian Wire", "Concord Security has identified the man it calls Orrel. Officials say he was killed crossing the border. They have released his civilian name. Silas Lonner, a freight broker from Hearth.", "signal"),bulletin:true},
        say("Elias Rook", "The news says Lonner was Orrel, and the LSF shot him. I knew him. The man could barely run a bar tab.", "planet"),
        say("Kade", "You spoke to him today? Then remember the time. Write down which hand he held against the ship. If the notice changes tomorrow, I want something we can put beside it.", "station"),
        say("Kade", "Willard has the instruments to examine Ashby's cargo. Come with me. I'd like one person there whose report I can trust.", "station"),
        say("Strider", "California patrol to incoming convoy. I'll keep a channel open for you.", "convoy")
      ],
      [
        action("dock", "Return to the Hearth arrivals bar to meet Kade.", "Kade — Rook, I’m back in Meridian. Come to the Hearth arrivals bar when you can. I have news about Ashby.", {system:"New York",targetName:"Manhattan",briefing:"willard",willardMeeting:"hearth"}),
        action("witness", "Cross into California and answer a civilian hailing your ship.", "Kade — Rook, they moved my assignment. Ashby gave us a location. I can explain in person at the terraforming station on California Minor. I need an independent pilot for this.", {system:"California"}),
        action("dock", "Find Kade at the terraforming station on California Minor.", "Elias Rook — I need to tell Kade what happened at that gate.", {system:"California",targetName:"California Minor",willardMeeting:"moon"}),
        action("escort", "Take the border lane with Kade and escort the research convoy.", "Kade — Meet me above the terraforming station. We’ll take the border lane together.", {barrera:true}),
        action("dock", "Land at Willard Research Station with the convoy.", "Kade — The cargo crews have the collars. Request your own clearance. I’ll call you when you launch.", {targetName:"Willard Research Station",convoyStop:true}),
        action("returnPatrol", "Fly the short crossing back to Copper Reach with Kade.", "Kade — I’ll take you back by the short crossing. I have the moon on my scope. Come up on my private frequency."),
        action("dock", "Land on California Minor and meet Kade’s cruiser captain in the canteen.", "Kade — I’ll get us a table at the terraforming canteen. Give the landing control your own number.", {targetName:"California Minor",captainMeeting:true}),
        action("cruiserRun", "Rendezvous with Strider’s cruisers beyond Copper Reach.", "Kade — Strider’s ships are holding beyond the moon. I have their assembly point. Form up there."),
        action("stationDefense", "Relieve the station and its damaged guard ship.", "Strider — Greyfin to all hands. Break formation. Put our cruisers between the gunboats and the station. Rook, you have the smaller ships.", {stationDefense:true}),
        action("standDown", "Hold for the rescue crews’ report.", "Kade — Strider, thank you. Rook, I’ll land here and get the lab staff out myself. Find me on Hearth once you’ve had time to get some work.", {stationDefense:true})
      ],
      [
        say("Strider", "My people saw cloaked ships. If the inquiry wants to hear something else, it'll have to find another captain.", "ship"),
        say("Kade", "A Rheinland warship opens fire in Liberty. Before my engines cool, the report on my desk says it never happened.", "station")
      ]),
    mission(4, "Out of Liberty", "New York", "Hearth · Beckford · Wayfarer · Greyhaven",
      "Another Freeport survivor finds Rook on Manhattan. Seconds later an artifact changes hands, a man lies dead, and both Rook and Kade are wanted.", 0,
      [
        say("Freeport survivor", "They took everyone else off the rescue list. Take what's in my pocket. Don't let them put you in that transport.", "station"),
        say("Kade", "Rook, the officer who just shot him had my own security clearance. Get moving.", "ship"),
        say("Ward", "The Navy's broadcasting your pictures. Strider and I can buy you a few minutes in the Badlands.", "battle")
      ],
      [
        action("dock", "Meet Kade beside your ship on the Hearth landing apron.", "Kade — Rook, I’m back on Hearth. I have a casualty report I want you to read with your own eyes. I’ll wait by your ship.", {system:"New York",targetName:"Manhattan",briefing:"departure"}),
        action("escapeCordon", "Escape the Hearth cordon and take the old lane to the badlands.", "Kade — Take the Juniper lane with me. When the watch finds those two men on the apron they’ll close the whole ring.", {escapeFlight:true}),
        action("dock", "Dock at Beckford and speak to Doctor Van Esch.", "Kade — Beckford runs on a weak locator. It ought to be buried in the noise here.", {targetName:"Beckford Research Station",labMeeting:true}),
        action("outlaw", "Cover Kade at Beckford and escape through Van Esch’s survey gate.", "", {wayfarer:"siege"}),
        action("outlaw", "Make for Slate Anchor with Kade and repel the warrant wing.", "", {system:"Magellan",wayfarer:"hunters"}),
        action("dock", "Follow Bell home and meet her at the repair press.", "", {system:"Magellan",targetName:"Mactan Base",refugeRoom:"lantern"}),
        action("outlaw", "Defend Lantern Anchor, then take the Greyhaven jump hole.", "", {system:"Magellan",wayfarer:"raid"}),
        action("dock", "Land on Greyhaven and visit Tobin’s equipment shop.", "", {system:"Leeds",targetName:"Leeds",refugeRoom:"tobin"})
      ], []),
    mission(5, "The Sprague Excavation", "Cambridge", "Scholar’s Reach · Golden Anchor · Greyhaven",
      "Quill’s laboratory has burned and his letters have stopped. Kade has arranged to meet a pilot who flew for the university.", 0, [],
      [
        action("dock", "Meet Kade at the university bar on Scholar’s Reach.", "", {system:"Cambridge",targetName:"Cambridge",briefing:"quill",quillRoom:"pub"}),
        action("expedition", "Fly with Kade through the two lanes and take the Rift-3 gate.", "", {system:"Cambridge",expedition:"yards"}),
        action("expedition", "Take the Glass Anchor lane and clear the landing shelf.", "", {system:"Omega-3",expedition:"field"}),
        action("dock", "Land on Golden Anchor and find Doctor Senet at the excavation.", "", {system:"Omega-3",targetName:"Sprague",quillRoom:"dig"}),
        action("expedition", "Get Senet and her crew clear of the dig and into the ice cloud.", "", {system:"Omega-3",expedition:"ice"}),
        action("dock", "Dock at Wick Sound Survey Station and examine Senet’s field prints.", "", {system:"Omega-3",targetName:"Wick Sound Survey Station",quillRoom:"darkroom"}),
        action("expedition", "Fight through the station attack and escape by the survey hole.", "", {system:"Omega-3",expedition:"breakout"}),
        action("expedition", "Return through Scholar’s Reach with Senet and the Directorate deserters.", "", {system:"Cambridge",expedition:"defectors"}),
        action("expedition", "Escort the freighter through the Greyhaven trade lane.", "", {system:"Leeds",expedition:"homeward"}),
        action("dock", "Land on Greyhaven and introduce Kade and Senet to Tobin.", "", {system:"Leeds",targetName:"Leeds",quillRoom:"shop"})
      ], []),
    mission(6, "Hollis's Wager", "Dublin", "Battleship Wager · Bellwether Mine",
      "Kade’s inquiry leads to a former passenger pilot aboard a retired battleship in Greenwater.", 0, [],
      [
        action("dock","Ask the bartender aboard the Wager about Denny Hollis.","",{targetName:"Battleship Wager",briefing:"wager",wagerRoom:"offer"}),
        action("wagerRace","Meet Hollis on the starting grid and beat him in one lap.",""),
        action("dock","Land on the Wager and collect Hollis’s information in person.","",{targetName:"Battleship Wager",wagerRoom:"winner"}),
        action("bellSortie","Fly the ore lane, cross the minefield and defend Bellwether.","",{bellFlight:"station"}),
        action("dock","Land at Bellwether Mine and find Rowan Quill.","",{targetName:"Bellwether Mine",bellRoom:"mine"}),
        action("bellSortie","Protect Quill’s armored transport through the Greyhaven hole.","",{bellFlight:"convoy"}),
        action("bellSortie","Bring the survey transport through the approach lane to Greyhaven.","",{system:"Leeds",bellFlight:"inbound"}),
        action("dock","Take Quill to Tobin’s shop on Greyhaven.","",{system:"Leeds",targetName:"Leeds",bellRoom:"home"})
      ], []),
    mission(7, "Krell’s Refuge", "Leeds", "Greyhaven · Drift frontier · Azure Coast",
      "The officials outside Tobin’s shop have called in a patrol. Quill knows someone who can shelter the scientists beyond the Crown border.", 4000, [],
      [
        action("dock","Return to Tobin’s shop and decide whether to go with Kade.","",{briefing:"krell",krellRoom:"farewell",targetName:"Leeds"}),
        action("expedition","Get Quill and Senet off Greyhaven and through the Drift-31 gate.","",{expedition:"greyRun",krell:true}),
        action("expedition","Escape the blockade through the construction lane and the Drift-29 hole.","",{system:"Tau-31",expedition:"iceRun",krell:true}),
        action("expedition","Escort the transports to Juniper Hollow Station.","",{system:"Tau-29",expedition:"relayRun",krell:true}),
        action("dock","Land on Juniper Hollow and find Krell’s radio contact.","",{system:"Tau-29",targetName:"Shinkaku Station",krellRoom:"relay"}),
        action("expedition","Protect the scientists from the fleet and reach the Drift-23 hole.","",{system:"Tau-29",expedition:"fleetRun",krell:true}),
        action("expedition","Accompany Shear flight to Verdant Gate Station.","",{system:"Tau-23",expedition:"refugeRun",krell:true}),
        action("dock","Land and meet Colonel Krell in person.","",{system:"Tau-23",targetName:"Cali Base",krellRoom:"refuge"}),
        action("dock","Speak with Krell and the scientists about the missing manuscript.","",{system:"Tau-23",targetName:"Cali Base",krellRoom:"archive"}),
        action("expedition","Follow the guide to the Azure Coast jump hole.","",{system:"Tau-23",expedition:"coastRun",krell:true}),
        action("expedition","Fly with Kade down the Azure Coast approach lane.","",{system:"Kyushu",expedition:"coastLane",krell:true}),
        action("dock","Meet Lord Hasumi at the ferry bar.","",{system:"Kyushu",targetName:"Kyushu",krellRoom:"ferry"})
      ], []),
    mission(8, "The Glass Heron", "New Tokyo", "Slate Landing · Quiet Landing Shipyard · Brass Spire",
      "Kade has a lead on the Meridian Folio. A former yard worker can get her aboard the governor’s transport, if Rook will help bring his people home.", 13200, [],
      [
        action("dock","Meet Kade and Lieutenant Onda below the arrivals deck.","",{briefing:"yard",yardRoom:"offer",targetName:"Shinagawa Station"}),
        action("expedition","Join Onda and his pilots on the route to Heartwater.","",{expedition:"yardOutbound",yard:true}),
        action("expedition","Cover the boarding of Glass Heron at Quiet Landing Shipyard.","",{expedition:"yardRaid",yard:true,system:"Honshu"}),
        action("expedition","Escort the captured transport through the nebula to the western jump hole.","",{expedition:"yardConvoy",yard:true,system:"Honshu"}),
        action("expedition","Accompany the transport to Brass Spire.","",{expedition:"yardHome",yard:true,system:"Chugoku"}),
        action("dock","Open the museum shipment with Kade at Brass Spire.","",{yardRoom:"hold",targetName:"Kyoto Base",system:"Chugoku"})
      ], []),
    mission(9, "The Governor’s Arch", "Chugoku", "Brass Spire · Silver Spire · the governor’s retreat",
      "Onda’s scouts have located the Meridian Folio. He wants a private word before he tells his pilots where they are going. Onda offers the Meridian Folio as payment.", 0, [],
      [
        action("dock","Speak with Onda in private at Brass Spire.","",{briefing:"arch",archRoom:"map",system:"Chugoku",targetName:"Kyoto Base"}),
        action("expedition","Take the passage to Silent Arch with Onda.","",{expedition:"archDeparture",arch:true,system:"Chugoku"}),
        action("expedition","Join the Serpent flights and breach the governor’s retreat.","",{expedition:"archAttack",arch:true,system:"Tohoku"}),
        action("dock","Enter the governor’s gallery.","",{archRoom:"chamber",system:"Tohoku",targetName:"Takase's Arch"}),
        action("expedition","Escape with Hasumi and the Meridian Folio.","",{expedition:"archEscape",arch:true,system:"Tohoku"}),
        action("expedition","Bring the Folio back to Brass Spire.","",{expedition:"archReturn",arch:true,system:"Chugoku"}),
        action("dock","Meet Kade at Onda’s table.","",{archRoom:"home",system:"Chugoku",targetName:"Kyoto Base"})
      ], []),
    mission(10, "The Shipyard at Forge Vale", "Chugoku", "Brass Spire · Eisenmark · Juniper Rest · Amber Rest · Tidehaven",
      "Hasumi has heard from his missing informant. Reach the Directorate capital under a neutral passport and bring von Kessel out alive.", 0, [],
      [
        action("dock","Speak with Hasumi and Kade at Brass Spire.","",{"briefing":"kessel","kesselRoom":"map","system":"Chugoku","targetName":"Kyoto Base"}),
        action("expedition","Join Hasumi at the unregistered passage into Veil-13.","",{"expedition":"kesselDepart","kessel":true,"system":"Chugoku"}),
        action("expedition","Cross the Directorate fleet and the old war graveyard.","",{"expedition":"kesselVeil","kessel":true,"system":"Sigma-13"}),
        action("expedition","Take the inbound trade lane and land on Eisenmark.","",{"expedition":"kesselCapital","kessel":true,"system":"New Berlin"}),
        action("dock","Find von Kessel’s contacts in the landing market.","",{"kesselRoom":"scales","system":"New Berlin","targetName":"New Berlin"}),
        action("expedition","Meet Marta Seifert and clear the freight inspection.","",{"expedition":"kesselPapers","kessel":true,"system":"New Berlin"}),
        action("expedition","Ride the Forge Vale lanes with Marta to Juniper Rest.","",{"expedition":"kesselWater","kessel":true,"system":"Frankfurt"}),
        action("dock","Find the informant at the old desalination pump.","",{"kesselRoom":"terrace","system":"Frankfurt","targetName":"Holstein"}),
        action("expedition","Fly with von Kessel to Amber Rest and help the rebel base.","",{"expedition":"kesselRelief","kessel":true,"system":"Frankfurt"}),
        action("dock","Meet the rebel commander in the print room.","",{"kesselRoom":"shop","system":"Frankfurt","targetName":"Bruchsal Base"}),
        action("expedition","Take the mine passage, attack the experimental ships and escape.","",{"expedition":"kesselYard","kessel":true,"system":"Frankfurt"}),
        action("expedition","Find the Vigil carrier in Tidehaven and land with von Kessel.","",{"expedition":"kesselFerry","kessel":true,"system":"Hamburg"}),
        action("dock","Deliver the construction plans on the flight deck.","",{"kesselRoom":"deck","system":"Hamburg","targetName":"Battleship Night Ferry","carrier":true})
      ], []),
    mission(11, "Into Alaska", "Hamburg", "Night Ferry · Badlands · Prison Station Mitchell",
      "A laundry ticket bearing President Ivers’s signature has reached Night Ferry. Orrel wants to speak to Rook and Kade aboard the carrier.", 0, [], [
        action("dock","Meet Orrel on the carrier flight deck.","",{system:"Hamburg",targetName:"Battleship Night Ferry",carrier:true,briefing:"president",rescueRoom:"brief"}),
        action("expedition","Fly with Kade and Ward to the Badlands hole.","",{system:"Hamburg",expedition:"rescueDeparture",president:true}),
        action("expedition","Clear the ambush and land at Buffalo Base.","",{system:"New York",expedition:"rescueAmbush",president:true}),
        action("dock","Find Strider at the repair berth.","",{system:"New York",targetName:"Buffalo Base",rescueRoom:"roster"}),
        action("expedition","Join Kade and Ward at the short passage.","",{system:"New York",expedition:"rescueShortcut",president:true}),
        action("expedition","Disable the listening station and reach Strider’s attack group.","",{system:"New York",expedition:"rescueFence",president:true}),
        action("expedition","Cover the cruisers on the flight to Prison Station Mitchell.","",{system:"Alaska",expedition:"rescuePrison",president:true}),
        action("dock","Join Kade inside the visitors’ ward.","",{system:"Alaska",targetName:"Prison Station Mitchell",rescueRoom:"ward"}),
        action("expedition","Protect the evacuation and bring the president through the gate.","",{system:"Alaska",expedition:"rescueEscape",president:true}),
        action("expedition","Escape the pursuit and dock aboard Night Ferry.","",{system:"New York",expedition:"rescueHome",president:true}),
        action("dock","Meet President Ivers on the carrier.","",{system:"New York",targetName:"Battleship Night Ferry",carrier:true,rescueRoom:"report"})
      ], []),
    mission(12, "The Nomad Power Cell", "Omicron Beta", "Nomad lair · unstable jump hole",
      "Quill and Senet need a living Nomad power source. The Night Ferry has found a lair reachable through an unstable jump hole.", 21400,
      [
        say("Mara Senet", "The artifact has a socket that fits no human coupling. I think we've been trying to read a map with the lights out.", "signal"),
        say("Orrel", "There is a power cell in the lair. The hole that brought us here is already shrinking.", "gate"),
        say("Ward", "Just once I'd like to steal something that fits in an envelope.", "ship")
      ],
      [
        action("kill", "Destroy the lair's three shield generators.", "Kade — Three feeds on the rim. Take them down and the structure opens up.", {count:3,targetType:"platform",enemyName:"Lair shield generator"}),
        action("salvage", "Tractor in the Nomad power cell.", "Ward — That's the cell. Pull it aboard and get clear of its radiation.", {count:1,targetName:"Nomad power cell"}),
        action("race", "Reach the jump hole before it collapses.", "Kade — Follow the marked escape corridor. The readings are falling by the second.", {count:4,targetName:"Escape marker"}),
        action("kill", "Drive the Nomads from the Toledo approach.", "von Kessel — You have allies out here, Rook. We'll take the gunboats. You handle the fighters.", {count:4,enemyName:"Nomad interceptor"})
      ],
      [
        say("Rowan Quill", "The map extends beyond Sirius. Those lines are hypergates. What we thought was a relic is the key to the whole network.", "signal"),
        say("Mara Senet", "Changing the flow through the network could draw the Nomads away. We have to reach its control point.", "gate"),
        say("Kade", "Take a look outside. They know it too.", "battle")
      ]),
    mission(13, "The Hypergate", "Omicron Major", "Toledo · Dyson sphere · Nomad city",
      "Toledo is under attack. The Order has one chance to evacuate the scientists and carry their key into the city beyond the Dyson sphere.", 30000,
      [
        say("Orrel", "Order ships, cover the transports. Rook, the scientists are fitting the artifact to your ship.", "battle"),
        say("Mara Senet", "When you get inside the sphere, don't look for the horizon. Look for the city and the shield feeds around it.", "gate"),
        say("Kade", "Whatever else you see in there, you'll see my ship on your wing.", "ship")
      ],
      [
        action("kill", "Break the Nomad battleship attacking Toledo.", "Orrel — Form up on the battleship. We need time to get the last transport off the ground.", {count:1,targetType:"capital",enemyName:"Nomad battleship"}),
        action("escort", "Cover the scientists' evacuation.", "Ward — Transport away. The Night Ferry is holding her bay open on the far side.", {targetName:"Science transport"}),
        action("kill", "Break the sphere's four barrier generators.", "Kade — That surface fills the whole canopy. Work around the entrance. Four shield feeds.", {count:4,targetType:"platform",enemyName:"Sphere barrier generator"}),
        action("kill", "Destroy the two city shield generators.", "Orrel — We have the fleet's attention. Open the city shield while they're looking our way.", {count:2,targetType:"platform",enemyName:"City shield generator"}),
        action("scan", "Bring the artifact to the hypergate control point.", "Senet — The network is reading you. Take the ship close enough for the artifact to answer.", {targetName:"Hypergate control point"})
      ],
      [
        say("Ward", "Every contact just changed direction. They're being pulled through the gate.", "gate"),
        say("Kade", "Rook? Answer me. Or at least put a dent in my wing so I know you're still there.", "ship"),
        say("President Ivers", "Liberty awards Elias Rook the Lone Star. His record, along with the records of those who stood with him, is cleared.", "planet"),
        say("Orrel", "I'll need someone in Liberty who can tell me what the official reports leave out. You know where to find me.", "station"),
        say("Elias Rook", "Manhattan bar. Same view as the day I got here. This time I can afford the drink.", "planet")
      ])
  ];

  globalThis.ClassicSources = [
    {title:"Freelancer story mission index", publisher:"Wedge009", url:"https://wedge009.net/freelancer/"},
    {title:"Freelancer walkthrough", publisher:"GameSpot", url:"https://www.gamespot.com/articles/freelancer-walkthrough/1100-6025600/"},
    {title:"Full campaign playthrough with chapter timestamps", publisher:"N0mad · YouTube", url:"https://www.youtube.com/watch?v=JqtNN2-J1yc"},
    {title:"Mission 8 · Tekagi's transport playthrough", publisher:"GenM · YouTube", url:"https://www.youtube.com/watch?v=uXXgBzMAWM8"},
    {title:"Mission 9 · Tekagi's Arch playthrough", publisher:"Secrets revealed · YouTube", url:"https://www.youtube.com/watch?v=BUE7rN-aGZI"}
  ];
})();
