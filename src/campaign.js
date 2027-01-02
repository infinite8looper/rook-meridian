/*
 * The Second Register — an original, self-contained campaign set in Sirius.
 * "count" is the number of separate hostile ships or salvage units required.
 * "radio" plays when an objective becomes active. "shot" selects a camera rig.
 */
(() => {
  "use strict";

  const juni = "Kade";
  const bell = "Kojo Vale";
  const ida = "Ada Linn";
  const rika = "Ena Senda";
  const aster = "Marta Yarrow";
  const pilot = "Rook";

  const frame = (speaker, line, shot) => ({ speaker, line, shot });
  const task = (kind, text, radio, subject, count) => {
    const label = kind === "kill" ? { enemyName: subject } : { targetName: subject };
    return { kind, text, radio, ...label, ...(count ? { count } : {}) };
  };
  const chapter = (number, title, system, location, brief, reward, scenes, steps, outro) => ({
    number, title, system, location, brief, reward,
    cast: [...new Set([...scenes, ...outro].map(cue => cue.speaker))],
    scenes, steps, outro
  });

  globalThis.Story = [
    chapter(1, "A Minute Missing", "New York", "Manhattan approach",
      "The register says tug captain Kojo Vale is dead, lost with his whole convoy. He called security officer Nami Kade this morning. She is paying you to read the approach beacon that last logged his ship, before the claims office wipes it.", 4500,
      [
        frame(juni, "I owe a tug captain in Manhattan a drink. Dock Control says he died yesterday.", "planet"),
        frame(pilot, "They had me down as dead once. It took weeks to argue my way back. What do you need?", "ship"),
        frame(juni, "He called this morning to ask if he could bring his wife. The approach beacon logged his ship. Read it before the claims office wipes it. I can't send a patrol, so I'm paying you.", "signal")
      ],
      [
        task("scan", "Scan the Manhattan approach beacon. It logged Vale’s ship before he was listed dead.", "Kade — Straight ahead. Get close enough to read its clock.", "Manhattan approach beacon"),
        task("kill", "Destroy the claims interceptor before it can wipe the beacon’s recording.", "Kade — Somebody else came for the recording. Watch your shields.", "Claims interceptor", 1),
        task("dock", "Take the recording to Vale on Manhattan. He can tell us what’s missing from it.", "Vale — Ah, there you are. First round's on whoever declared me dead.", "Manhattan")
      ],
      [
        frame(bell, "Hear the minute where the beacon goes quiet? That's where my ship used to be.", "station"),
        frame(juni, "I hear another engine behind yours.", "signal"),
        frame(bell, "Twenty-seven more. That was our convoy, and somebody cut us all out of the record. My crew saw who did the shooting. Help me get them to a clerk.", "convoy")
      ]),
    chapter(2, "Second Shift", "Colorado", "Pueblo freight approach",
      "Second Shift is the one ship that got away when Vale’s convoy was attacked. The other twenty-seven are still missing. Her crew will swear to what they saw at Pueblo, if they live to reach it.", 5500,
      [
        frame(bell, "She's forty-three years old. She rattles at eighty. If you see a blue flame, that's normal.", "convoy"),
        frame(pilot, "What would a bad flame look like?", "ship"),
        frame(bell, "Ada will tell you. Loudly.", "convoy"),
        frame(ida, "That's what he pays me for. Today I also get to tell a clerk who shot at us.", "ship")
      ],
      [
        task("escort", "Escort Second Shift to Pueblo. Her crew are the only witnesses to the attack.", "Vale — Hold close. At this speed you could walk alongside and sell us a paper.", "Second Shift"),
        task("kill", "Drive off the two claims cutters. They want the crew silenced.", "Ada — Company on the port side. They've painted over their tail numbers.", "Claims cutter", 2),
        task("dock", "Dock at Pueblo Station so the crew can swear their statement.", "Vale — All hands accounted for. I keep a pencil list now.", "Pueblo Station")
      ],
      [
        frame(ida, "Our cargo was marked abandoned before the first shot. Somebody bought the salvage rights in advance. They get paid when we don't come home.", "station"),
        frame(juni, "Can you tell me who signed?", "signal"),
        frame(ida, "The claim buoy they dropped on us has a stamp on it. Whoever sold us out put it there. It went for scrap in California. I used to mend those things. Bring me the pieces.", "ship")
      ]),
    chapter(3, "Under Seal", "California", "California salvage field",
      "A claim buoy marks a wreck for whoever owns it next. The one dropped on Vale’s convoy broke apart on its way to a scrap dealer. Its memory cells name whoever sold the convoy for salvage. Get them before he melts them down.", 6500,
      [
        frame(ida, "People think the orange paint means danger. It means the memory inside survives a furnace.", "signal"),
        frame(bell, "You might have mentioned that before I spent my morning in a scrapyard with a teaspoon.", "station"),
        frame(ida, "I enjoyed your photographs. One of them shows where the casing went.", "ship")
      ],
      [
        task("scan", "Scan the wreck marker to find what’s left of the claim buoy.", "Ada — Look for a second pulse under the first. The casing's still spinning.", "Claim buoy wreck"),
        task("salvage", "Recover two sealed memory cells. They name whoever sold the convoy, and when.", "Ada — Bring me both halves. The stamp lives in one and its time of issue in the other.", "Sealed memory cell", 2),
        task("dock", "Take the cells to Los Angeles, where Ada can open them in front of witnesses.", "Kade — Keep the seals intact. We'll open them in front of witnesses.", "Los Angeles")
      ],
      [
        frame(ida, "Underwriter's stamp, New London. Twenty-eight ships sold as one lot.", "station"),
        frame(pilot, "Date of sale?", "ship"),
        frame(ida, "Six hours before they left port. She knew they weren't coming back. And she's auctioning the cargo today.", "signal")
      ]),
    chapter(4, "The Bidder", "New London", "Thames freight exchange",
      "The stamp belongs to Marta Yarrow, the underwriter who insured Vale’s convoy and then sold it for salvage. Today she is auctioning its cargo in New London. Read the auction relay while the bids are live and find out what she thinks those ships were carrying.", 7800,
      [
        frame(aster, "If you're here about the convoy, you've been quoted the wrong price.", "station"),
        frame(juni, "I'm here for twenty-eight crews, Ms Yarrow. You sold their ships before they sailed.", "ship"),
        frame(aster, "Then you have the wrong building. We only count things you can insure.", "station")
      ],
      [
        task("scan", "Scan the auction relay. It lists everything Yarrow is selling from the convoy.", "Kade — Listen on the outgoing side. That's where the winning bid goes.", "Auction relay"),
        task("kill", "Destroy the exchange’s three cutters. They don’t want us leaving with the list.", "Vale — Those cutters have the same blank tails as the ones in Colorado.", "Exchange cutter", 3),
        task("salvage", "Recover the auction receipt. It’s proof of what was sold, and when.", "Ada — The receipt survived in its courier case. Bring it aboard.", "Auction receipt", 1)
      ],
      [
        frame(bell, "Lot number seven includes an infirmary launch. My niece was working the night it sailed.", "ship"),
        frame(aster, "Ask him what route he filed for that launch.", "signal"),
        frame(bell, "Leeds. I filed Leeds. That's where she loaded, not where she was going. Meet me there and I'll show you what we were really carrying.", "convoy")
      ]),
    chapter(5, "Half Fare", "Leeds", "Leeds coal run",
      "Vale lied about his route and his cargo. He wants you to see why before anyone else hears it. Follow the next relief freighter along the run his convoy used to make out of Leeds.", 8800,
      [
        frame(bell, "The heat went out in a workers' block. Our insurer wouldn't cover an evacuation without an inspector.", "planet"),
        frame(ida, "The inspector came on Tuesday. It froze on Friday.", "station"),
        frame(bell, "So we put the families down as spare pump assemblies. Half the freight rate. That's what was in my hold, Rook.", "convoy")
      ],
      [
        task("escort", "Escort the relief freighter along Vale’s route. There are families aboard this one too.", "Vale — Follow the freighter. We haven't flown this run in daylight before.", "Relief freighter"),
        task("scan", "Scan the route recorder. It logged every ship that carried people, and nobody else kept a count.", "Ada — I used to tap the housing twice for luck. You'll hear it.", "Route recorder"),
        task("dock", "Take the route recording to Leeds. Kade needs proof that people were aboard the missing ships.", "Vale — If I get called to answer for the paperwork, fair enough. First we bring them back.", "Leeds")
      ],
      [
        frame(ida, "All twenty-eight ships were carrying people off the books.", "signal"),
        frame(juni, "Then the public register never held a single passenger name. Nobody knows to look for them.", "station"),
        frame(bell, "The night shift kept its own. Paper, pencil, thumbprints. It was on my niece's launch. Ask for Ena in Cambridge. She can hear a ship nobody logged.", "ship")
      ]),
    chapter(6, "Carbon Copy", "Cambridge", "Cambridge research orbit",
      "Every ship leaves a sound in a jump gate. Ena Senda records them. If she can pick out the infirmary launch Vale’s niece was working on, we’ll know which way the convoy went, and whether it got there.", 10200,
      [
        frame(rika, "Every jump gate sings a little flat. Cambridge is a third of a tone low. My students hate it.", "gate"),
        frame(pilot, "You can hear one ship in a whole gate?", "ship"),
        frame(rika, "No. But a loose plate on Vale's infirmary launch plays a perfectly awful B.", "signal")
      ],
      [
        task("salvage", "Collect three sound capsules from the gate. Ena needs all three for a bearing.", "Ena — Three recordings make a bearing. Two make a very convincing guess.", "Acoustic sample capsule", 3),
        task("scan", "Scan the reference transmitter so Ena can tell the launch from the noise.", "Ena — Now give me a note whose source we actually know.", "Reference transmitter"),
        task("kill", "Clear the three ships attacking the array before they destroy the recordings.", "Ena — They're trying to make the whole observatory go quiet.", "Array attacker", 3)
      ],
      [
        frame(rika, "There. One bad note all the way through the gate to Kusari. They're under their own power.", "gate"),
        frame(bell, "Play it once more.", "ship"),
        frame(rika, "I've sent you the recording, Captain. New Tokyo customs must have logged them in. My brother flies the tender.", "signal")
      ]),
    chapter(7, "The Third Vale", "New Tokyo", "New Tokyo customs orbit",
      "New Tokyo customs logged the convoy in. Three people named Vale signed for the infirmary launch: Kojo, his sister, and a third in pencil. Ena’s brother is bringing the rest of the file by tender. Get him in safely and we’ll learn where the convoy was sent.", 11500,
      [
        frame(rika, "The tender's pilot is my brother. We haven't spoken in nine years. He has the convoy's papers, and somebody is following him.", "planet"),
        frame(pilot, "How did you get him to answer?", "ship"),
        frame(rika, "I rang twice, waited, then rang again. We grew up with one bedroom door.", "convoy")
      ],
      [
        task("kill", "Clear three interceptors waiting for the tender and the papers it carries.", "Kade — Make a hole for the tender. Leave the cargo traffic room to turn.", "Customs interceptor", 3),
        task("escort", "Escort the customs tender. Ena’s brother has the convoy’s file aboard.", "Ena — Easy on the throttle. My brother gets seasick in his own ship.", "Customs tender"),
        task("dock", "Dock at Shinagawa Station and read where customs sent the convoy.", "Vale — The tender's in the clear. I've saved her a berth.", "Shinagawa Station")
      ],
      [
        frame(rika, "The infirmary launch flashed a quarantine code. Customs sent the whole convoy to Kyushu.", "station"),
        frame(juni, "What did the medical team find?", "ship"),
        frame(rika, "They had the coordinates. Nobody ever ordered a medical team. As far as customs knows, they're all still waiting there.", "signal")
      ]),
    chapter(8, "The Long Ward", "Kyushu", "Quarantine anchorage",
      "Customs sent all twenty-seven ships into quarantine at Kyushu, and no doctor ever came. Vale’s niece Nell ran the infirmary launch. Go to the anchorage and find out whether they’re still there.", 12800,
      [
        frame(bell, "My niece's name is Nell. I don't think I've said it out loud to you.", "convoy"),
        frame(pilot, "Tell me something I'll recognize.", "ship"),
        frame(bell, "She writes a seven with two crossbars. Her mother does it too.", "signal")
      ],
      [
        task("scan", "Read the quarantine intake buoy. It should show whether the convoy is still here.", "Ada — No pressure signatures. The berths are cold. Try the emergency recorder.", "Quarantine intake buoy"),
        task("salvage", "Tractor the three yellow-handled cases the crews left. They should hold their written orders.", "Vale — Get the cases with the yellow handles. That's where crews keep written orders.", "Medical courier case", 3),
        task("dock", "Take the cases to Kyushu, where Ena can read who ordered the convoy out.", "Ena — I can read the carbon impressions if the sheets got wet.", "Kyushu")
      ],
      [
        frame(bell, "Seventy-seven. Look at all four little crossbars. That's Nell's hand.", "station"),
        frame(juni, "Nell wrote her own transfer order. The captains got everyone out before the cutters came. They left word of how to reach them, sealed, with a bond courier in New Berlin.", "signal"),
        frame(bell, "Of course she did. Always was the first sensible one in the family.", "ship")
      ]),
    chapter(9, "Bearer Bond", "New Berlin", "New Berlin registry orbit",
      "Nell’s captains left a sealed record with a bond courier in New Berlin: who is aboard, and how to reach them. Whoever holds the seal can open it. Yarrow’s cutters have followed us this far, and if the convoy is found alive she owes for every ship. Get the seal first.", 14400,
      [
        frame(aster, "You have one nice story and twenty-seven missing ships. I have twenty-eight signed captains' orders to abandon them.", "station"),
        frame(juni, "Identical orders. Including the coffee ring on page four.", "signal"),
        frame(aster, "Take that to a hearing. See how long a hearing takes.", "ship")
      ],
      [
        task("escort", "Protect the bond courier. It carries the seal on the convoy’s record.", "Ada — The courier can open the archive for exactly one bearer. Stay with it.", "Bond courier"),
        task("kill", "Destroy four of Yarrow’s claims fighters before they take the courier.", "Vale — Four armed arguments coming your way. The courier still needs a berth.", "Claims-service fighter", 4),
        task("salvage", "Recover the bearer seal the courier ejected. It opens the convoy’s record.", "Ada — The courier's dropped the seal for you. Get it before anybody bids on it.", "Bearer seal", 1)
      ],
      [
        frame(rika, "Yarrow guaranteed the freight personally. If the ships stay missing, the auction covers her bond. That's why she keeps sending cutters.", "signal"),
        frame(pilot, "And if they come home?", "ship"),
        frame(juni, "Then twenty-eight claimants get to sit across a table from her. We have the seal. Let's find a relay loud enough to call them.", "station")
      ]),
    chapter(10, "Proof of Life", "Frankfurt", "Deep relay chain",
      "The seal opens the record the captains left: every name aboard, and the channel the ships are listening on. We still don’t know where they are. Broadcast it from a public relay and ask them to answer.", 16200,
      [
        frame(ida, "We can send it to the authorities or we can send it to everyone.", "station"),
        frame(juni, "I am the authorities, Ada.", "ship"),
        frame(ida, "Good. Saves us sending it twice.", "signal")
      ],
      [
        task("scan", "Scan the public relay. Your scanner sends the seal, and the relay calls the convoy.", "Ena — It'll ask for an owner. Give it the courier seal.", "Public relay"),
        task("kill", "Destroy four fighters before they silence the relay. The convoy may still be listening.", "Kade — Hold the frequency open. The data's going out on ordinary freight weather.", "Relay interceptor", 4),
        task("dock", "Dock at Mannheim Station. Once a clerk signs for the replies, Yarrow can’t say they were faked.", "Ada — Get that transmission copy into a station log where a clerk can sign for it.", "Mannheim Station")
      ],
      [
        frame(bell, "Thirty-one replies. Then sixty. People asking if someone's seen a husband or a sister.", "convoy"),
        frame(rika, "There's a reply from the launch itself. The ship can hear us. Can you hear her?", "signal"),
        frame("Nell", "Uncle Kojo? It’s Nell. We’re all here, every ship. The water plant isn’t. Please hurry.", "signal"),
        frame(bell, "I can. It's Nell. They're all alive, out in the border worlds. She says their water plant is down.", "ship")
      ]),
    chapter(11, "Borrowed Water", "Omicron Alpha", "Outer ice field",
      "Nell’s refuge is alive but its water plant has failed. They traded for a condenser, and the cargo was shot open on the way. Recover the modules and see the tender off. Nell has told only us where they are, and the claims fighters would love to follow it.", 18500,
      [
        frame(bell, "Last time I came this far out, the locals bought our spare ice, then tried to sell it back as tea.", "planet"),
        frame(rika, "They answered the distress call in four minutes. New London is still asking which form we filed.", "signal"),
        frame(bell, "I'll buy the tea.", "ship")
      ],
      [
        task("salvage", "Recover three condenser modules. Nell’s people are running out of water.", "Ada — Look for the pressure cylinders. We can build the rest out of what we've got.", "Condenser module", 3),
        task("escort", "Escort the water tender through the ice. It’s taking the condenser to the refuge.", "Vale — Cargo secured. Keep pace with the tender until she clears the ice.", "Water tender"),
        task("kill", "Clear four fighters before they can follow the tender to the convoy.", "Kade — Tail's getting crowded. Give the tender room to leave.", "Claims fighter", 4)
      ],
      [
        frame(rika, "Water plant's running. And I've finally got the refuge on a clear channel.", "signal"),
        frame(bell, "Tell them Second Shift is coming to tow them home.", "convoy"),
        frame(rika, "They've sent a reply. 'Bring cups.'", "ship")
      ]),
    chapter(12, "Dead Reckoning", "Omicron Gamma", "Unmarked assembly point",
      "The convoy has water again and wants to come home. A voice on the radio can’t cancel a claim, but a ship in port can, so Yarrow’s cutters are waiting. Find the assembly beacon, break the blockade and bring the first ship out.", 21500,
      [
        frame(aster, "I can pay to keep them fed. I can replace their ships. If they come back, every claim I've settled gets reopened.", "signal"),
        frame(pilot, "That sounds like a lot of paperwork.", "ship"),
        frame(aster, "It is. My husband is on one of those ships. Ask him who lent me the money.", "planet"),
        frame(bell, "We'll give him a seat at the hearing too.", "convoy")
      ],
      [
        task("scan", "Scan the hidden assembly beacon to find where the convoy is gathering.", "Ena — Nell's little B is in there. Put the scanner on the beacon.", "Assembly beacon"),
        task("kill", "Break the blockade. Five ships are keeping the convoy from coming home.", "Kade — We've got slow haulers and children aboard. Take the blockade apart.", "Blockade fighter", 5),
        task("escort", "Escort the lead ship to the departure corridor. The others will follow her.", "Vale — First ship's underway. Stay on her wing. The rest will follow.", "Convoy lead ship")
      ],
      [
        frame(ida, "All twenty-eight through. They're coming into Alaska in two columns, like they practiced it.", "gate"),
        frame(bell, "They've had quite a lot of time to practice.", "convoy"),
        frame(juni, "Alaska wants somebody to sign responsibility for their entry. That'll be me. Yarrow still has cutters there, so stay close.", "ship")
      ]),
    chapter(13, "In Good Order", "Alaska", "Reception corridor",
      "Until a clerk counts them in, six hundred people are still officially dead. Bring the convoy across the reception line at Alaska and file Nell’s pencil register beside the public one.", 30000,
      [
        frame(juni, "The harbor master asked if these are freight arrivals or passenger arrivals.", "station"),
        frame(bell, "Tell him we'll unload the tea first. That'll give him time to think.", "convoy"),
        frame(rika, "One more thing, pilot. Turn your receiver up. They want to hear their names when they're called.", "ship")
      ],
      [
        task("kill", "Defeat the last five claims interceptors before the convoy crosses.", "Kade — The last cutters are breaking cover. You have a clear line.", "Claims interceptor", 5),
        task("escort", "Guide the lead ship through the reception corridor to be counted.", "Vale — Second Shift to all ships. Come across in your own time. We're all getting counted.", "Convoy lead ship"),
        task("scan", "Scan the arrival beacon. Its clock puts every ship on the record as home.", "Ada — That's the new clock. Let's see if it'll keep an honest minute.", "Arrival beacon"),
        task("dock", "Dock at Juneau Shipyard and file the second register beside the first.", "Kade — We're keeping both books. Bring yours inside.", "Juneau Shipyard")
      ],
      [
        frame(ida, "Twenty-eight hulls. Six hundred and nineteen people. One passenger added during the crossing.", "station"),
        frame(rika, "The entry says 'Baby'. Is that enough for the register?", "signal"),
        frame(juni, "It's enough to get in the door.", "ship"),
        frame(bell, "Rook. Manhattan. Two drinks, whenever it's convenient.", "planet")
      ])
  ];

  globalThis.RadioLore = {
    Liberty: [
      "A lane fitter on Manhattan keeps every broken station clock. Says someday he'll own a whole minute nobody else has.",
      "Pueblo loaders paint their boots different colors. In a bunk with twelve people, it saves a great deal of shouting.",
      "A happy tug captain will name his ship after his wife. An experienced one names it after his shift.",
      "If you're new to hauling, check the price at the other end before you fill the hold. Space is full of cheap water."
    ],
    Bretonia: [
      "In Leeds the kettle in the freight office is older than the airlock. They both stick. You only thump the kettle.",
      "A Cambridge astronomer tried to patent silence. The dockers sent him a recording of the lunch break.",
      "Look at a New London salvage contract sideways. The little writing casts a longer shadow than the big writing.",
      "One trader ran luxury goods into a mining station and came home with six months' worth of birthdays booked."
    ],
    Kusari: [
      "In New Tokyo the best broth comes from the stall with a crooked counter. A jump tug bumped it thirty years ago.",
      "A customs pilot told me you can tell a loaded freighter by the patience of its turn.",
      "There's an old game in Kyushu. Name the gate by the note its bearings sing. Mechanics win most years.",
      "A courier's first question is where you want the package. A good courier's second question is who'll be there to take it."
    ],
    Rheinland: [
      "The dock clocks in New Berlin all agree. The clerks who set them haven't spoken for years.",
      "An ice hauler took on engine components and wondered why the next launch felt different. Cargo has a vote.",
      "A Frankfurt claims witness took a carbon copy home to line the birdcage. Suddenly everybody wanted the bird.",
      "The brewery beside the freight bond market opens early on days when the figures come out."
    ],
    "Border Worlds": [
      "Two ships answer a distress call out here. One asks how much. One asks how many. Remember which is which.",
      "A freighter once came in with twenty cases of empty cups. Before the bar closed she'd sold the lot.",
      "There's a place beyond the shipping routes where you can leave a message in a can. Someone always picks it up.",
      "A pilot who knows three ways home will happily draw you two of them."
    ]
  };
  // House aliases keep local rumors available in atlas variants.
  for (const label of ["Independent", "Independent Worlds", "Edge Worlds", "Unknown", "Frontier", "Outcasts", "Corsairs"]) {
    globalThis.RadioLore[label] = globalThis.RadioLore["Border Worlds"];
  }
})();
