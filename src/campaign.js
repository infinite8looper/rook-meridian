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
      "Dock Control lists tug captain Kojo Vale as dead. He called security officer Nami Kade this morning. Read the approach beacon’s clock to find out when his tug disappeared.", 4500,
      [
        frame(juni, "I owe a tug captain in Manhattan a drink. Dock Control says he died yesterday.", "planet"),
        frame(pilot, "You sound unconvinced.", "ship"),
        frame(juni, "He called this morning to ask if he could bring his wife. Start with the approach beacon.", "signal")
      ],
      [
        task("scan", "Scan the Manhattan approach beacon for Vale’s last crossing.", "Kade — Straight ahead. Get close enough to read its clock.", "Manhattan approach beacon"),
        task("kill", "Defend the beacon. Destroy the interceptor.", "Kade — Somebody else came for the recording. Watch your shields.", "Claims interceptor", 1),
        task("dock", "Deliver the beacon recording to Vale on Manhattan.", "Vale — Ah, there you are. First round's on whoever declared me dead.", "Manhattan")
      ],
      [
        frame(bell, "Hear the minute where the beacon goes quiet? That's where my ship used to be.", "station"),
        frame(juni, "I hear another engine behind yours.", "signal"),
        frame(bell, "Twenty-seven more. Nobody at the claims desk wants to hear that part.", "convoy")
      ]),
    chapter(2, "Second Shift", "Colorado", "Pueblo freight approach",
      "Vale's tug, Second Shift, carries the only crew willing to testify. Keep her alive long enough to give their account.", 5500,
      [
        frame(bell, "She's forty-three years old. She rattles at eighty. If you see a blue flame, that's normal.", "convoy"),
        frame(pilot, "What would a bad flame look like?", "ship"),
        frame(bell, "Ada will tell you. Loudly.", "convoy"),
        frame(ida, "That's what he pays me for.", "ship")
      ],
      [
        task("escort", "Escort Second Shift through the freight corridor.", "Vale — Hold close. At this speed you could walk alongside and sell us a paper.", "Second Shift"),
        task("kill", "Drive off the two claims interceptors.", "Ada — Company on the port side. They've painted over their tail numbers.", "Claims cutter", 2),
        task("dock", "File the crew’s statement at Pueblo Station.", "Vale — All hands accounted for. I keep a pencil list now.", "Pueblo Station")
      ],
      [
        frame(ida, "Our cargo was marked abandoned before the first shot. Somebody bought the salvage rights in advance.", "station"),
        frame(juni, "Can you tell me who signed?", "signal"),
        frame(ida, "Give me the pieces of the claim buoy. I used to mend those things.", "ship")
      ]),
    chapter(3, "Under Seal", "California", "California salvage field",
      "A claims buoy broke apart on its way to a scrap dealer. Recover its sealed memory cells before the dealer melts them down.", 6500,
      [
        frame(ida, "People think the orange paint means danger. It means the memory inside survives a furnace.", "signal"),
        frame(bell, "You might have mentioned that before I spent my morning in a scrapyard with a teaspoon.", "station"),
        frame(ida, "I enjoyed your photographs.", "ship")
      ],
      [
        task("scan", "Scan the wreck marker.", "Ada — Look for a second pulse under the first. The casing's still spinning.", "Claim buoy wreck"),
        task("salvage", "Recover two sealed memory cells.", "Ada — Bring me both halves. The stamp lives in one and its time of issue in the other.", "Sealed memory cell", 2),
        task("dock", "Return the sealed cells to Los Angeles for inspection.", "Kade — Keep the seals intact. We'll open them in front of witnesses.", "Los Angeles")
      ],
      [
        frame(ida, "Underwriter's stamp, New London. Twenty-eight ships sold as one lot.", "station"),
        frame(pilot, "Date of sale?", "ship"),
        frame(ida, "Six hours before they left port.", "signal")
      ]),
    chapter(4, "The Bidder", "New London", "Thames freight exchange",
      "A Crown League underwriter has put the disputed cargo back up for sale. Read the auction relay while the bids are still live.", 7800,
      [
        frame(aster, "If you're here about the convoy, you've been quoted the wrong price.", "station"),
        frame(juni, "I'm here for the passenger manifest, Ms Yarrow.", "ship"),
        frame(aster, "Then you have the wrong building. We only count things you can insure.", "station")
      ],
      [
        task("scan", "Scan the auction relay.", "Kade — Listen on the outgoing side. That's where the winning bid goes.", "Auction relay"),
        task("kill", "Destroy the exchange's three armed cutters.", "Vale — Those cutters have the same blank tails as the ones in Colorado.", "Exchange cutter", 3),
        task("salvage", "Recover the auction receipt.", "Ada — The receipt survived in its courier case. Bring it aboard.", "Auction receipt", 1)
      ],
      [
        frame(bell, "Lot number seven includes an infirmary launch. My niece was working the night it sailed.", "ship"),
        frame(aster, "Ask him what route he filed for that launch.", "signal"),
        frame(bell, "Leeds. I filed Leeds. And I wasn't the only one who lied that day.", "convoy")
      ]),
    chapter(5, "Half Fare", "Leeds", "Leeds coal run",
      "Rescue crews kept an unregistered evacuation route through the industrial fields. Vale wants to show you why.", 8800,
      [
        frame(bell, "The heat went out in a workers' block. Our insurer wouldn't cover an evacuation without an inspector.", "planet"),
        frame(ida, "The inspector came on Tuesday. It froze on Friday.", "station"),
        frame(bell, "So we put the families down as spare pump assemblies. Half the freight rate.", "convoy")
      ],
      [
        task("escort", "Escort the relief freighter along Vale's route.", "Vale — Follow the freighter. We haven't flown this run in daylight before.", "Relief freighter"),
        task("scan", "Scan the surviving route recorder.", "Ada — I used to tap the housing twice for luck. You'll hear it.", "Route recorder"),
        task("dock", "Take the route recording to Leeds.", "Vale — If I get called to answer for the paperwork, fair enough. First we bring them back.", "Leeds")
      ],
      [
        frame(ida, "All twenty-eight ships were carrying people off the books.", "signal"),
        frame(juni, "Then the public register never held a single passenger name.", "station"),
        frame(bell, "The night shift kept its own. Paper, pencil, thumbprints. Ask for Ena in Cambridge.", "ship")
      ]),
    chapter(6, "Carbon Copy", "Cambridge", "Cambridge research orbit",
      "Ena Senda found an unexpected second use for an acoustic experiment. Her field samples may locate the missing convoy.", 10200,
      [
        frame(rika, "Every jump gate sings a little flat. Cambridge is a third of a tone low. My students hate it.", "gate"),
        frame(pilot, "You can hear one ship in a whole gate?", "ship"),
        frame(rika, "No. But a loose plate on Vale's infirmary launch plays a perfectly awful B.", "signal")
      ],
      [
        task("salvage", "Collect three acoustic sample capsules.", "Ena — Three recordings make a bearing. Two make a very convincing guess.", "Acoustic sample capsule", 3),
        task("scan", "Scan the reference transmitter.", "Ena — Now give me a note whose source we actually know.", "Reference transmitter"),
        task("kill", "Clear the three ships attacking the array.", "Ena — They're trying to make the whole observatory go quiet.", "Array attacker", 3)
      ],
      [
        frame(rika, "There. One bad note all the way through the gate to Kusari. They're under their own power.", "gate"),
        frame(bell, "Play it once more.", "ship"),
        frame(rika, "I've sent you the recording, Captain.", "signal")
      ]),
    chapter(7, "The Third Vale", "New Tokyo", "New Tokyo customs orbit",
      "New Tokyo customs sent over the launch’s crossing papers. Kojo recognizes two names on them. His own, and his sister’s. A third Vale signed in pencil. Get the customs tender through safely and its pilot will tell us where the launch went.", 11500,
      [
        frame(rika, "The tender's pilot is my brother. We haven't spoken in nine years.", "planet"),
        frame(pilot, "How did you get him to answer?", "ship"),
        frame(rika, "I rang twice, waited, then rang again. We grew up with one bedroom door.", "convoy")
      ],
      [
        task("kill", "Clear three interceptors from the customs corridor.", "Kade — Make a hole for the tender. Leave the cargo traffic room to turn.", "Customs interceptor", 3),
        task("escort", "Escort the customs tender to clear space.", "Ena — Easy on the throttle. My brother gets seasick in his own ship.", "Customs tender"),
        task("dock", "Exchange the customs records at Shinagawa Station.", "Vale — The tender's in the clear. I've saved her a berth.", "Shinagawa Station")
      ],
      [
        frame(rika, "The infirmary launch flashed a quarantine code. Customs sent the whole convoy to Kyushu.", "station"),
        frame(juni, "What did the medical team find?", "ship"),
        frame(rika, "They had the coordinates. Nobody ever ordered a medical team.", "signal")
      ]),
    chapter(8, "The Long Ward", "Kyushu", "Quarantine anchorage",
      "The quarantine anchorage is empty. Search the intake buoy and recover the emergency cases left by the infirmary launch.", 12800,
      [
        frame(bell, "My niece's name is Nell. I don't think I've said it out loud to you.", "convoy"),
        frame(pilot, "Tell me something I'll recognize.", "ship"),
        frame(bell, "She writes a seven with two crossbars. Her mother does it too.", "signal")
      ],
      [
        task("scan", "Read the quarantine intake buoy.", "Ada — No pressure signatures. The berths are cold. Try the emergency recorder.", "Quarantine intake buoy"),
        task("salvage", "Tractor the three yellow-handled courier cases. They hold the written orders.", "Vale — Get the cases with the yellow handles. That's where crews keep written orders.", "Medical courier case", 3),
        task("dock", "Deliver the medical records to Kyushu.", "Ena — I can read the carbon impressions if the sheets got wet.", "Kyushu")
      ],
      [
        frame(bell, "Seventy-seven. Look at all four little crossbars.", "station"),
        frame(juni, "Nell wrote her own transfer order. The captains took everyone out before the cutters came.", "signal"),
        frame(bell, "Of course she did. Always was the first sensible one in the family.", "ship")
      ]),
    chapter(9, "Bearer Bond", "New Berlin", "New Berlin registry orbit",
      "The stamp on Nell’s order leads to a bond courier in New Berlin. The courier sealed the captains’ destination. Get the bearer seal before Yarrow’s claims service does.", 14400,
      [
        frame(aster, "You have one nice story and twenty-eight missing ships. I have twenty-eight signed captains' orders.", "station"),
        frame(juni, "Identical orders. Including the coffee ring on page four.", "signal"),
        frame(aster, "Take that to a hearing. See how long a hearing takes.", "ship")
      ],
      [
        task("escort", "Protect the bond courier on its approach.", "Ada — The courier can open the archive for exactly one bearer. Stay with it.", "Bond courier"),
        task("kill", "Destroy four claims-service fighters.", "Vale — Four armed arguments coming your way. The courier still needs a berth.", "Claims-service fighter", 4),
        task("salvage", "Recover the courier's ejected bearer seal.", "Ada — The courier's dropped the seal for you. Get it before anybody bids on it.", "Bearer seal", 1)
      ],
      [
        frame(rika, "Yarrow guaranteed the freight personally. If the ships stayed missing, the auction covered her bond.", "signal"),
        frame(pilot, "And if they come home?", "ship"),
        frame(juni, "Then twenty-eight claimants get to sit across a table from her.", "station")
      ]),
    chapter(10, "Proof of Life", "Frankfurt", "Deep relay chain",
      "Get the bearer seal to a public relay and open the impounded convoy archive for every receiving station in range.", 16200,
      [
        frame(ida, "We can send it to the authorities or we can send it to everyone.", "station"),
        frame(juni, "I am the authorities, Ada.", "ship"),
        frame(ida, "Good. Saves us sending it twice.", "signal")
      ],
      [
        task("scan", "Scan the public relay. Your scanner sends the bearer seal automatically.", "Ena — It'll ask for an owner. Give it the courier seal.", "Public relay"),
        task("kill", "Destroy four fighters attempting to silence the relay.", "Kade — Hold the frequency open. The data's going out on ordinary freight weather.", "Relay interceptor", 4),
        task("dock", "File the relay transmission at Mannheim Station.", "Ada — Get that transmission copy into a station log where a clerk can sign for it.", "Mannheim Station")
      ],
      [
        frame(bell, "Thirty-one replies. Then sixty. People asking if someone's seen a husband or a sister.", "convoy"),
        frame(rika, "There's a reply from the launch itself. The ship can hear us. Can you hear her?", "signal"),
        frame(bell, "I can. Nell says their water plant is down.", "ship")
      ]),
    chapter(11, "Borrowed Water", "Omicron Alpha", "Outer ice field",
      "The refugees traded for a water condenser in the border worlds. Recover its scattered modules and protect their delivery.", 18500,
      [
        frame(bell, "Last time I came this far out, the locals bought our spare ice, then tried to sell it back as tea.", "planet"),
        frame(rika, "They answered the distress call in four minutes. New London is still asking which form we filed.", "signal"),
        frame(bell, "I'll buy the tea.", "ship")
      ],
      [
        task("salvage", "Recover three condenser modules.", "Ada — Look for the pressure cylinders. We can build the rest out of what we've got.", "Condenser module", 3),
        task("escort", "Escort the water tender through the field.", "Vale — Cargo secured. Keep pace with the tender until she clears the ice.", "Water tender"),
        task("kill", "Clear four fighters from the tender's wake.", "Kade — Tail's getting crowded. Give the tender room to leave.", "Claims fighter", 4)
      ],
      [
        frame(rika, "Water plant's running. And I've finally got the refuge on a clear channel.", "signal"),
        frame(bell, "Tell them Second Shift is coming to tow them home.", "convoy"),
        frame(rika, "They've sent a reply. 'Bring cups.'", "ship")
      ]),
    chapter(12, "Dead Reckoning", "Omicron Gamma", "Unmarked assembly point",
      "The convoy is ready to leave hiding. Find its assembly beacon and protect the first ships as they take the long way home.", 21500,
      [
        frame(aster, "I can pay to keep them fed. I can replace their ships. If they come back, every claim I've settled gets reopened.", "signal"),
        frame(pilot, "That sounds like a lot of paperwork.", "ship"),
        frame(aster, "It is. My husband is on one of those ships. Ask him who lent me the money.", "planet"),
        frame(bell, "We'll give him a seat at the hearing too.", "convoy")
      ],
      [
        task("scan", "Scan the hidden assembly beacon.", "Ena — Nell's little B is in there. Put the scanner on the beacon.", "Assembly beacon"),
        task("kill", "Break the blockade of five hostile ships.", "Kade — We've got slow haulers and children aboard. Take the blockade apart.", "Blockade fighter", 5),
        task("escort", "Escort the convoy lead ship to the departure corridor.", "Vale — First ship's underway. Stay on her wing. The rest will follow.", "Convoy lead ship")
      ],
      [
        frame(ida, "All twenty-eight through. They're coming into Alaska in two columns, like they practiced it.", "gate"),
        frame(bell, "They've had quite a lot of time to practice.", "convoy"),
        frame(juni, "Alaska wants somebody to sign responsibility for their entry. That'll be me.", "ship")
      ]),
    chapter(13, "In Good Order", "Alaska", "Reception corridor",
      "Guide the returning convoy across the reception line and put the second register on record with the people it names.", 30000,
      [
        frame(juni, "The harbor master asked if these are freight arrivals or passenger arrivals.", "station"),
        frame(bell, "Tell him we'll unload the tea first. That'll give him time to think.", "convoy"),
        frame(rika, "One more thing, pilot. Turn your receiver up. They want to hear their names when they're called.", "ship")
      ],
      [
        task("kill", "Defeat the five remaining claims interceptors.", "Kade — The last cutters are breaking cover. You have a clear line.", "Claims interceptor", 5),
        task("escort", "Guide the lead ship through the reception corridor.", "Vale — Second Shift to all ships. Come across in your own time. We're all getting counted.", "Convoy lead ship"),
        task("scan", "Scan the arrival beacon to certify the convoy.", "Ada — That's the new clock. Let's see if it'll keep an honest minute.", "Arrival beacon"),
        task("dock", "File the second register at Juneau Shipyard.", "Kade — We're keeping both books. Bring yours inside.", "Juneau Shipyard")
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
