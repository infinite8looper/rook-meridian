/* Original Sirius radio writing. Faction roles and attitudes were checked against
 * the Freelancer manual, SWAT Portal's faction guide, and the community faction wiki.
 * Numeric standings use the game's -100..100 display scale. All text is local.
 */
(() => {
  "use strict";

  // Two independent bar conversations per system. Local sayings are fictional.
  const localNews = {
    "New York": ["On Manhattan a clean flight suit gets you into dinner. On Pittsburgh it gets you handed a shovel.", "I know a tug pilot who can tell which ring just fired by the way her coffee moves. She grew up under the Pittsburgh lane."],
    "California": ["Willard pays for samples by weight. A fellow tried to charge them for the jar.", "Once you can see the Los Angeles lights you'll think the trip is over. Then San Diego asks for page two."],
    "Colorado": ["A shift boss at Pueblo buys lunch for the first crew that brings in a drill bit in one piece. The money's been in the tin all year.", "Silverton is beautiful if you turn the scanner off. Personally I prefer to live."],
    "Texas": ["A Beaumont salvager sells pieces of Houston skyhook. They keep getting bigger the longer he tells the story.", "Houston's drilling crews stamp their name on every valve. They got tired of buying the same one twice."],
    "Alaska": ["Mitchell's supply boat requests the weather every day. One day a new operator asked which planet they meant. Longest silence I ever heard.", "Juneau's machinists could build a dock around a cruiser. Getting them to tell you which cruiser is another matter."],
    "New London": ["Waterloo's dock bell rings through the evening news. Londoners say they can hear it even when their sets are off.", "They sell bottled air from New London on the export deck. Curiously, the bottle works is next to the compressor."],
    "Manchester": ["A Sheffield bounty pilot claims the best way to spot a fugitive is to announce a free meal and watch who stays in his ship.", "Wight's sky looks clean enough from up here. My last freight bill included a full set of intake filters."],
    "Cambridge": ["Cambridge researchers ordered a hundred specimen bottles. The pilot opened one and suddenly had ninety-nine specimens.", "At the research station a little brass plaque commemorates the repair of the original commemorative plaque."],
    "Leeds": ["You can buy a bedtime recording of the Stokes crushers. Kids who grow up on mining stations miss the sound.", "Leeds keeps its best tea in the machinery store. On the books it's listed as a vital heat exchanger."],
    "Dublin": ["The Wager's race book takes wagers in gold. The mechanic takes them in spare thrusters. The mechanic owns a nicer ship.", "A prospector in Dublin calls every speck gold until he gets home. Says it makes the flying sweeter."],
    "Edinburgh": ["A dealer tried to sell a framed view of Gaia at Perth. A local turned the chair round and put the dealer out of business.", "Perth gets two sorts of visitors. One wants to look at Gaia. The other wants to buy whatever the first one forgot to pack."],
    "New Tokyo": ["Slate Landing freighters book their berths before they buy their cargo. Around Hoshin the berth is the scarce part.", "Those bright lines on the planet are cities. The equally bright lines overhead are pilots waiting to unload."],
    "Shikoku": ["An agricultural combine can keep running with half its panels missing. An Ember Landing shipping order can't move with one box unticked.", "At Silver Landing a bounty pilot can finish breakfast in the time it takes the kitchen to read the list of ships he's looking for."],
    "Kyushu": ["Copper Landing gets fine instruments from all over Meridian. The best tool in the workshop is still a mallet somebody made on Azure Coast.", "An Azure Coast pilot I know whistles while he couples to the lane. Says the ship will think he's confident."],
    "Honshu": ["Quiet Landing's night shift welds its name inside each new hull. You'll need a lamp and a flexible neck to find it.", "There's always a launch being tested at Quiet Landing. Its first words on the radio are usually the name of an electrician."],
    "Hokkaido": ["When Slate Spire changes shifts, every tug in range asks for the score. Doesn't seem to matter who's playing.", "The gate construction crews measure time in parts shipments. 'Next Friday' means considerably less to them than 'new bearing arrived.'"],
    "Chugoku": ["A Brass Spire pilot gave me the way in on a scrap of paper. By the time I unfolded it he'd already found me.", "At Brass Spire the berth number comes over a narrow beam. If you hear it twice, the second time is because someone trusts you."],
    "Tohoku": ["A Silver Spire captain keeps a pebble from the Arch above her bunk. Nobody at her table asks how she got it.", "You can be looking directly at the Arch and still take it for a hill. Then the docking lamps come on."],
    "New Berlin": ["The Ring stamps every hull plate with a serial. The fitters add a little mark of their own for the ships they want to see again.", "At The Ring the morning horn takes a while to go round. The welders at one end finish their tea before the other end pours."],
    "Hamburg": ["The Altona canteen charges extra for a window seat when they float a new ship past. Worth every credit.", "I hauled one crate into Hamburg and four signed certificates out. Took up about the same amount of room."],
    "Frankfurt": ["A pilot on Holstein traded his ship for a farm. Every time a freighter comes overhead he looks at the same patch of sky.", "Mannheim's a good place to ask how a ship handles. It's an even better place to ask the mechanic who has to fix it."],
    "Stuttgart": ["Baden-Baden sells holidays to people who claim they love space travel. Every room comes with curtains.", "A Freiburg mechanic charges by the bolt. She once worked all afternoon for the price of one very large bolt."],
    "Dresden": ["Leipzig will buy a diamond small enough to fit in your eye. Bring it in a box though. The cashier has heard all the jokes.", "Ask an old Dresden driller how deep his first shaft went. His answer will depend on who's buying."],
    "Bering": ["At Freeport 2 the lost-property desk keeps odd gloves in separate boxes. One's for the left-handed spacers; the other's for everybody who's still hopeful.", "The best seat in the Freeport 2 bar faces the arrivals board. Saves buying dinner for someone who missed the gate."],
    "Hudson": ["A guide at Barrow offered me a private view of Atka. I asked whose gun I'd be looking down on the way back.", "In Hudson a quiet frequency can be excellent news or the exact opposite. I usually buy the guide a drink."],
    "Magellan": ["Freeport 4 sells used lane couplers. If one's got Ageira stamped on both sides, a Lane Hacker's already had it open.", "A Hacker once drew me a diagram of a trade ring on a napkin. The barkeep framed it upside down for insurance purposes."],
    "Cortez": ["Curacao guests complain if the liner turns too sharply. Montezuma pilots complain if it doesn't turn sharply enough.", "A hotel on Curacao advertises no engine noise. The balcony faces the landing field. They hand out very good earplugs."],
    "Kepler": ["Ames tried to run a quiet experiment beside the traffic channel. The resulting paper has seventeen tug captains in the acknowledgments.", "In Kepler the scientists trade noise readings with the pilots. Sometimes a faulty instrument turns out to be a perfectly good freighter."],
    "Galileo": ["Ask at Leiden who paid for the bypass. Be prepared to buy another round while the answer works its way back to Ageira.", "Every lane relay in Galileo has two drawings. The one in the manual, and the one the ex-Ageira pilots will sell you."],
    "Omega-3": ["Freeport 1 has a shelf of unclaimed field notebooks. Half describe Sprague. The other half describe how cold the launch was.", "Sprague's landing is quiet these days. Archaeologists still ask the old pilots if they kept pictures."],
    "Omega-5": ["Cadiz and Ronneburg show the same field on their charts. Each calls the other side the wrong end.", "A tug brought in a hull with Corsair metal on one side and Hessian metal on the other. The broker valued them separately."],
    "Omega-7": ["A driller at Freistadt can name a claim by the dust on your boots. She gets extra points for the month.", "Your first day hauling ore out here you learn the weight of stone. On the second you learn the price of brake parts."],
    "Omega-11": ["Solarius miners save their old visors. Hang enough in a window and you can finally look at the sun without blinking.", "Schutz has diamonds and heat in generous quantities. We have buyers for one. Work continues on the other."],
    "Omega-41": ["Freeport 5's old hands mark their exposure in pencil on the bulkhead. None of them treat a second trip as free.", "You can see the radiation weather before you feel it. The repair shop's bookings fill up in the same order."],
    "Sigma-13": ["Yanagi salvagers have a name for every big wreck from the Eighty Years War. Most of the names have nothing to do with its navy.", "A gas miner will show you where the old fleet died. Ask where the good gas is and he'll remember he's on shift."],
    "Sigma-17": ["At the hour Freeport 7 went dark, some ships leave their running lights on an extra minute. It costs almost nothing.", "A Kurile pilot still calls Freeport 7 on his way past. He says an empty frequency deserves a hello."],
    "Sigma-19": ["The Laniakea serves a drink colored like the mining clouds. The gas crews order water; they've seen the inside of the real thing.", "On the liner the window is part of the ticket price. On a gas rig it's part of your job to look out of it."],
    "Tau-23": ["Java drill crews and Cali couriers both know the shortcut. Each would rather eat his chart than say who taught it to him.", "If a Java miner offers you some privacy, she means turn off the recorder and let her swear at the drill."],
    "Tau-29": ["Freeport 6 keeps spare mess chairs in every airlock. If there's a long wait there will soon be a card game.", "The local tug pilots carry a sand clock. They say it keeps better time than a freighter captain promising he'll only be a minute."],
    "Tau-31": ["On Harris a terraformer printed the first local weather forecast before there was weather. Framed copy's still above the bar.", "A Holman miner once ordered a houseplant from Harris. The pilot brought the sample back with its own soil analysis."],
    "Tau-37": ["Crews off Freeport 10 swap Outcast sightings by the price of a drink. If the news is free, watch the door.", "The miners past the Malvinas Cloud don't paint their numbers very large. They've got neighbors who read."],
    "Omicron Alpha": ["A Maltesan pilot showed me a piece of Alborada small enough to wear on a chain. No offer I made got a second look.", "Cardamine smells different to someone raised on Malta. You're never just talking business when you ask about the crop."],
    "Omicron Beta": ["At Ruiz a courier asked for a berth with her transponder off. They knew who she was by the sound of that loose pump.", "An Outcast will cross half of Sirius in a ship held together with wire. Try sending him out with a leaking breather and see what happens."],
    "Omicron Gamma": ["A Tripoli apprentice can identify a Titan by the welder who fitted its fins. Ask twice and you'll get the welder's entire family history.", "A Crete pilot bought back a relic her grandfather sold. Neither of them ever called it cargo."],
    "Omicron Theta": ["At Freeport 9 a Corsair and an Outcast can queue for the same berth. Nobody makes them admire each other's paint.", "Freeport 9 sells plain flight jackets. They're especially popular with people who already own a uniform."],
    "Unknown Alpha": ["A survey pilot played me the recording. When she keyed the mic, the echo came first. I asked her to switch it off.", "The buoy is still transmitting. The scratch notes on the last chart end halfway through a word."],
    "Unknown Gamma": ["I requested a torque wrench at Gammu and got an inventory number for myself. I have kept the receipt.", "A visitor to Primus tried explaining our docking customs. Her audience already had a considerably better set of tools."],
    "Omicron Minor": ["On Toledo the hangar deck lights stay dim when a patrol is late. No one wants the incoming pilot looking for a place to land.", "The Order gets supplies in fifty different companies' boxes. Somehow the quartermaster knows where the tea is."],
    "Omicron Major": ["The pilot who charted the inside of the sphere started by drawing a horizon. There are three more pencil lines where she changed her mind.", "I've seen that control point in a telescope. Without the range figures you'd swear it was a lamp in the next room."]
  };

  // One response per event per voice, plus a second line for most unsolicited hails.
  // Friendly and hostile openings are complete lines so no broken sentence fragments
  // are possible when snippets are presented in short radio captions.
  const packs = {};
  const register = (id, hail, alternate, approach, scan, hostile, bar, clearance, warning, thanks, friendly, refused) => {
    packs[id] = {hail, alternate, approach, scan, hostile, bar, clearance, warning, thanks, friendly, refused};
  };
  register("libertyLaw","Liberty patrol. I have your transponder. What brings you out this way?","Your registration just crossed my desk. Come back on this frequency, pilot.","Traffic is stacking up. Keep the marked lane clear for the next transport.","Liberty cargo inspection. Steady course, please. I'll return your manifest when the equipment finishes.","Dispatch, confirm the hostile ident. All units clear of my line of fire.","Everybody wants the badge when there's a Rogue on their tail. Gets real quiet when we start checking manifests.","Your ident checks out. Proceed to the dock named on your clearance.","Keep your guns cold around the freighters. Half those pilots are on their first run.","Nicely done. My report's going to have your tail number in the good column.","I know that registration. Good to have another steady pilot on the lane.","We have an active hostile flag against this hull. Stay clear of the docking ring.");
  register("bretoniaLaw","Bretonia patrol here. Give us your destination and we'll see you on your way.","Afternoon, pilot. The watch has you on its board.","Mind the ore tow ahead. She'll take most of that space to come about.","Customs inspection. Keep your bay seals intact; the scanner works perfectly well through them.","Patrol to station. Confirmed hostile contact. Divert the civilian traffic.","Ever try issuing a citation to a tug towing the actual lane marker? Took a little discussion.","You're entered in the arrival book. The berth is yours.","Too much speed for this queue, pilot. Leave the racing to the people at the Wager.","That's a watch report I'd be happy to write again. Thank you.","Ah, that ship again. You've friends on this watch, pilot.","This station has withheld your clearance. Turn out of the approach.");
  register("kusariLaw","State patrol. Your identity and destination for the traffic register, please.","Your signal has been received. Identify your escort if travelling in company.","Freight traffic has precedence on this approach. I will call when it is clear.","A customs scan is in progress. Please maintain your vector until I acknowledge receipt.","We have a confirmed hostile. Patrol wing, clear the civilian corridor.","An empty company freighter with a full escort interests me more than a full freighter with an empty one.","Identity confirmed. You may proceed through the arrival corridor.","Our patrol has marked this corridor for civilian shipping. Keep your fire clear of it.","The convoy reached port intact. Your assistance will appear in our report.","We remember the assistance you gave our ships. Welcome back.","Your identification matches the exclusion list. Docking permission is denied.");
  register("rheinlandLaw","Federal patrol. We have a ship return and no destination. Kindly supply the latter.","Traffic watch calling the independent contact. Give me your registration for the log.","A heavy tow is moving across the approach. Hold the present line until it passes.","Inspection sweep underway. Cut your lateral thrust until I have a clean cargo return.","Patrol leader to wing. The hostile registration is confirmed. Engage.","The difference between a loose valve and a smuggler is how anxious the captain gets when you find it.","The arrival record is complete. You are cleared to enter.","Do not cross the yard tugs. Their cargo can outweigh your entire wing.","Good work. The convoy master asked that you hear that from him.","Your previous assistance is on record. Good to see you back, pilot.","Entry refused. The station is retaining a record of this approach.");
  register("navy","Fleet patrol. Identify yourself and state whether you require assistance.","Patrol lead to contact. Transmit your flight plan on the civilian band.","Our formation is crossing your course. Give the lead element room.","Military inspection. Maintain your heading until the check is complete.","All flights, weapons free on the marked contact. Keep the transports covered.","When you see the escorts come home without their cruiser, you save your questions for tomorrow.","Docking control has verified the military approach code. Continue inbound.","This ship has a firing sector ahead. Clear it and hold your fire.","Your intervention kept my people in formation. We owe you one.","Your ident's familiar. Good to have your ship on our side of the scope.","That transponder is on standing orders. Do not close with this installation.");
  register("kusariNavy","Naval command to the arriving pilot. Your course will cross a fleet maneuver.","Stand by for the naval watch. We have you in the outer screen.","Form up beyond our outer wing. The shipyard tenders need the inside track.","The naval watch requires a manifest check. Hold this vector for our instruments.","All wings, intercept. Leave the transport crews a clear withdrawal course.","Quiet Landing trials generate excellent engine figures. A pilot still has to bring the engine home.","The naval watch authorizes your approach. Continue on the assigned vector.","Clear the shipyard perimeter. Test vessels will not alter course for private traffic.","The crews under my command have reason to remember your flight today.","Your arrival has been reported to the watch. We welcome your company.","The fleet recognizes your vessel as hostile. This approach is closed.");
  register("merchant","Independent freight. If you're coming through on my side, give me room to swing the stern.","Anybody seeing a berth light ahead? I've got a hold full of things that dislike waiting.","I'm slowing for approach. Don't sit too close behind a loaded hauler.","You want the manifest? Sending the commercial copy. The last page is all packing material.","Mayday to any escort. I've got a hostile closing and a hold that won't take evasive turns.","The best paying freight I ever hauled was a single replacement bearing. It had a whole station waiting for it.","My tow's clear of the berth. It's yours when Port calls.","Leave more space than that. The cargo can keep going long after I've told it to stop.","Freight's intact, crew's intact. Remind me to buy you something better than station coffee.","There's a tail number I like seeing in my mirror. Welcome alongside.","I'm breaking contact. You and my insurer are still having a disagreement.");
  register("kusariCorp","Company traffic office. Please supply your vessel ident and consignment reference.","The next company tender is running on schedule. Amendments need a counter-signature.","Our priority consignment is on final approach. Please use the outer corridor.","Corporate security is verifying cargo seals. We have your manifest reference.","Security control, divert the tender. This contact is threatening company shipping.","The company times the haul in minutes; the customer measures it in fresh fruit. Both have a point.","Berth reservation verified. The receiving crew has signed for your arrival.","That space is reserved for a lead tug. A late delivery already costs more than anyone's lunch.","Delivery acknowledged in good condition. We'll record the name of your ship.","Our dispatchers have a good record for that hull. Welcome back.","Your ident has been suspended from the receiving schedule. Keep the approach clear.");
  register("miner","Claim crew here. You after the ore or the people who know where to look?","Hold on while I stop the drill. I didn't get a word of that.","Swing round the piece with the lamp on it. Everything else out here is rock.","Assay scanner's on. Mostly interested in what that dust on your belly is made of.","Somebody's shooting across a live claim. All rigs, pull in the cutting heads.","A rich seam makes a little radio noise of its own. The pilot who tells you what it sounds like has already worked it out.","We're clear of the ore gantry. You can bring her in now.","Those chips look tiny from your cockpit. You should see them from inside a helmet.","I'll be eating dinner at home on account of you. Thanks.","Come on in. I know somebody who'll clear a seat at the mess for you.","The claim crews remember your guns. We're keeping the gantry shut.");
  register("rheinlandHauler","Independent load out of Rheinland. Dispatch swears the mass estimate is right this time.","I'm running on one good drive and one very expensive opinion from the yard.","Stay ahead of my turn, pilot. My brake test was done without the cargo.","Check the seal numbers. You can tell which parts came from The Ring without opening a box.","Yard control, a hostile's spoiling the delivery. I'm marking my position.","When a foreman says 'fits all Rheinland hulls,' buy the return ticket before you buy the part.","Tugs are out of the way. The cargo deck is ready for you.","Keep clear of my load. It took six people two shifts to get it balanced.","I'd have lost a week's pay waiting for another tug. Much obliged.","Always glad to see your hull alongside one of ours.","I haven't forgotten that tail number. There'll be no berth for you on my deck.");
  register("zoner","Freeport watch. We're open to traffic. What's the name on your hull?","You can leave your flag flying. We just need a call sign for the berth board.","Take the next open approach. A damaged ship has the one beside it.","We're checking the traffic return. Keep your clamps in until we know who's where.","Keep the fighting off our docks. Everyone else, get inside.","Our first rule is simple. Finish your argument in your own airlock, and don't take the door with you.","Berth is open. Welcome aboard. Whatever your last port called you, we use ship names here.","Weapons cold inside the Freeport perimeter. Same rule for every flag.","We'll set a place for you. That's what ships do for one another.","There's always a berth for someone who keeps the Freeports flying.","Freeport neutrality is no permit to shoot at us. Stay away until this is settled.");
  register("corsair","Crete patrol to the stranger. Give your name before our wing has to guess it.","Hold steady, outsider. The next invitation may be less courteous.","Approach where we can see your whole ship. A hiding wingman impresses nobody.","Our scouts want a look at your cargo. Don't make us come round for a second pass.","Tripoli wing, close in. This one's had their last warning.","My family's mark is pressed into a part of every ship we send up from Tripoli. We like to see the parts come home.","The guards have your name. Come in with your guns quiet.","An uninvited ship gets one pass to explain itself.","You held your place beside us. Crete remembers who does that.","You're welcome here. Our scouts already told us what you did.","No berth for an enemy of Crete. Take the warning while you have it.");
  register("outcast","Malta flight calling the unfamiliar ship. Tell us who vouched for you.","Our runners are in this lane. Give your name so nobody makes a mistake.","Let the outbound courier pass. Her clock matters more than yours.","We've seen the hold signature. Tell us who expects that delivery.","Mark the hostile. Keep the runners moving while we deal with it.","The houses call cardamine a commodity when they put a price on a seizure. Back home that word sounds very thin.","The watch has recognized your signal. Bring her in.","Leave the cargo hatches shut until one of ours calls you by name.","You kept the route open. Our people on Malta will hear who did it.","I know that voice. Pull up beside the runner; you're among friends.","You have no welcome at this port. Go, before the patrol comes around.");
  register("raider","A moment of your time, freighter. Just enough for you to tell me what you're carrying.","Easy, pilot. I see your hold before I see your guns.","Nice and slow. No one needs to lose a drive over a cargo dispute.","That cargo looks interesting. What part of it would you miss least?","Enough talk. Break on my mark.","An honest cargo label tells you what's in a box. A really honest one tells you why somebody might shoot at it.","You're on the list. Come in quietly.","I wouldn't reach for the thrusters while we're still talking.","That's one debt settled. You know where to find us.","Relax. Someone I trust put in a good word for your ship.","You picked the wrong anchorage. Take your chances somewhere else.");
  register("hacker","Your last ring handshake had a funny bit in it. Happily, I know the people who wrote it.","You wouldn't believe what a lane tells the neighbors if you ask the right way.","Stay just outside the ring until I give the word. Its idea of traffic differs from mine.","I read the cargo tags on the way through your lane handshake. Clever trick, isn't it?","Hostile on the network. Pass the trace to the wing.","A few of us still own our old Ageira manuals. My copy has a very long errata sheet.","I've spoken to the relay. For the next minute, you're completely expected.","If the ring goes dark, don't ride it out. The next thing through won't be your freighter.","Good flying. You just saved me a whole afternoon of rebuilding that relay.","I know your handshake. You're clear to ride with us.","Your handshake's been struck from the access list. Try someone else's gate.");
  register("rebels","You're on our frequency now. Tell us which side of the checkpoints sent you.","Keep it short on the open band. We're listening.","Come in low on the return signal. The patrols have the outer approaches.","We're reading your transponder. A company seal isn't a satisfactory introduction.","Break their screen. The transports behind us get clear first.","A map can show a whole district in one color. Talk to the people who live there before you believe it.","Your word checked out. The guide will meet you on the inside.","This route shelters people. Do not bring a patrol back along your wake.","You stood between our people and the guns. We'll remember that.","One of our guides knows you. That's enough. Welcome aboard.","Our watch has had word about you. Keep away from this base.");
  register("bounty","Guild flight. Send your registration; it'll save us both some time.","Good afternoon. I'm checking one ship, and I'd be perfectly happy if it isn't yours.","Keep your transponder clear of the station shadow. I want one clean look.","Comparing your registry against an active warrant. That is the whole of my interest.","Target identified. Guild flight has the engagement.","One bounty paid me in full on the first try. I checked the contract twice to see what I'd missed.","You've cleared the Guild register. The approach is open.","Turn slowly when somebody has a warrant display open. Let them read the number.","The Guild counts witnesses. Today I'm glad you were one.","I know your record. I'll save my scanner for the next contact.","There's a live warrant on that hull. Docking is the least of your worries.");
  register("order","Order watch. Give a short identification, then change back to the receiving channel.","Your signal's reached the watch. Send nothing more than you need to.","Follow the narrow-beam reply. Leave the open band for the traffic you want people to hear.","Checking your signature independently. A familiar human voice isn't proof enough out here.","Move the civilians first. I'll mark the target when our line is clear.","Hardest part of a secret is knowing which friend it might get killed.","We have verified your return. Come inside the screen.","The closest return may not be the ship that transmitted it. Check the bearing twice.","The watch has your report. The people you brought home have our thanks.","We've heard your voice on some difficult days. Welcome back.","Identity rejected. There will be no approach through this screen.");
  register("unknown","A carrier wave rises and falls. No human call sign follows.","The receiver finds the same interval again, at a different bearing.","An answering pulse arrives before the range counter settles.","The scanner returns a second copy of your own ping.","Your warning receiver fills with a rising, almost musical interference.","A surveyor once held the receiver to a glass of water. The surface moved before the speaker did.","A thin opening appears in the signal. No spoken clearance follows.","The signal has changed direction. The source is closing.","Three pulses fade, leaving your receiver unusually quiet.","Your transponder meets a familiar, measured sequence.","The reply closes into a solid wall of static.");
  register("port","Traffic control calling the independent contact. State your destination.","We have you on the board, pilot. Is that an inbound request?","Line up with the beacon and watch for the outbound tug.","We're matching the hull return against the incoming manifest.","All civilian ships clear the approach. Control has a hostile contact.","Dock crews bet on how long a ship will take to reverse into a tight berth. They do appreciate a little suspense.","Your berth is ready. Continue to the docking point.","Keep the approach clear. The next ship is already committed.","Traffic can move again. Thank you, pilot.","Your last visit left a good entry in the log. Welcome back.","The station has listed your vessel as hostile. Keep clear of the perimeter.");

  // Faction-specific dispatches sit alongside the situation-specific voice packs.
  // Keeping the operational and off-duty voices separate makes the same caller
  // recognizable on the radio and in a station bar.
  const identities = {};
  const faction = (name, voice, hail, bar) => identities[name.toLowerCase()] = {name, voice, hail, bar};
  faction("Liberty Police, Inc.","libertyLaw","Police dispatch has your hull return. Any trouble since your last ring?","My partner can tell a Rogue by the way they answer a cargo query. I prefer the scanner.");
  faction("Liberty Security Force","libertyLaw","Liberty Security Force. We are following up a flight record. Confirm your last port.","Navy had the ship, Police had the witness, LSF had the paperwork. Guess who bought dinner.");
  faction("Liberty Navy","navy","Liberty Navy patrol to the independent ship. Can you account for the contact on your six?","I used to call Manhattan a busy sky. Then I saw it through a cruiser's traffic display.");
  faction("Bretonia Police","bretoniaLaw","Constabulary traffic watch. Bound for the docks, are you?","Once stopped a hauler for dodging a customs check. She'd turned round for the cat.");
  faction("Bretonia Armed Forces","navy","Bretonia Armed Forces patrol. Our wing is turning to cover the commercial approach.","The Crown can give a ship a very long name. A fighter pilot still has to get it out in one breath.");
  faction("Kusari State Police","kusariLaw","State Police. Give your port of origin for the customs record.","The clever smugglers remember the seal. Their borrowed freight pilots remember nothing else.");
  faction("Kusari Naval Forces","kusariNavy","Kusari Naval Forces to the independent pilot. Our wing has confirmed your approach.","You can tell how new a ship is by the number of engineers who accompany its first pilot.");
  faction("Rheinland Police","rheinlandLaw","Rheinland Federal Police. Your registry is on our screen. Give your destination.","Every freighter that turns round at the sight of a patrol makes another four forms for somebody.");
  faction("Rheinland Military","navy","Rheinland Military patrol. This convoy is under fleet protection. Identify yourself.","My father called the Sigma wrecks history. The quartermaster still calls some of those parts inventory.");
  faction("Zoners","zoner","Freeport watch here. Got room for one more ship if you need a place to stop.","Somebody once asked which house owned the air in this bar. I told him to breathe slowly until we worked it out.");
  faction("Unioners","rebels","Union watch. Does that cargo have a crew contract or just a company seal?","They used to price every minute of our loading shifts. We got very good at making those minutes expensive.");
  faction("Liberty Rogues","raider","Nobody in this wing has a badge to show you. Let's talk about freight.","Liberty's riches run on a schedule. You'd think they'd vary it now and again.");
  faction("Planetform, Inc.","merchant","Planetform tender on your scope. Leave us a little room. Soil cultures travel badly.","A farmer asked when we'd finished making the sky. We were still arguing about the invoice.");
  faction("Cryer Pharmaceuticals","merchant","Cryer dispatch. We're carrying temperature-controlled stock and need a clean approach.","I know the company says fragile. I've seen a single vial make a hardened flight engineer go pale.");
  faction("Independent Miners Guild","miner","Independent Miners Guild calling. They're working this seam today. Give the cutters room.","Big companies buy a claim after somebody shows the ore exists. We usually meet the rock first.");
  faction("Blood Dragons","rebels","Dragon wing. If you need sanctuary, transmit on the frequency our guide gave you.","Brass Spire has no use for a pilot who knows exactly whom to bow to and can't say why.");
  faction("Xenos","raider","An outsider on our scope. Best explain yourself before you get any closer.","There's a chair permanently empty by the door. The Xenos argue about who is local enough to sit in it.");
  faction("Ageira Technologies","merchant","Ageira lane service. Tag the ring number for us if the field starts fluttering.","Ex-Ageira pilots still send us corrections to the lane manual. From the oddest return addresses.");
  faction("Orbital Spa and Cruise","merchant","Liner traffic. My passengers include an entire observation deck with drinks balanced on tables.","We charge more for rooms with a view of the lanes. Working pilots invariably choose the inside cabins.");
  faction("Kruger Minerals","miner","Kruger Minerals survey flight. Our testing charges are live; clear the marked rock.","A Kruger bill of sale tells you the mineral down to a fraction of a percent. Ask for the assay before you ask for the price.");
  faction("Daumann Heavy Construction","miner","Daumann heavy lift. We're moving a prefabricated section wider than both your wings.","A Daumann crane pilot can thread a weld beam through a hatch. Never ask him to park your speeder.");
  faction("Red Hessians","raider","Hessian wing. If you're running for Cadiz, this would be a good time to turn round.","A Corsair and a Hessian can agree the rocks are dangerous. That's about the last thing they agree on.");
  faction("Mollys","rebels","Dublin flight. Quiet on the band; the company has a watch out.","There's gold in the rock and Dublin names on the gravestones. The company likes to count only the first.");
  faction("Bretonia Mining and Manufacturing","miner","BMM freight control. Stand clear of the production tow until she drops her last pallet.","Management called it a record year. We asked if that meant we could have the other drill back.");
  faction("Gaians","rebels","Gaian flight. We keep a watch on what these freighters put into the sky.","Look at Gaia through a scope and tell me a company can improve it. Then look through the scope again.");
  faction("Bundschuh","rebels","Free Rheinland flight. Check for shadows before you answer us.","The people who owned the Bruchsal charts were supposed to surrender them. Funny how paper goes missing.");
  faction("Republican Shipping","rheinlandHauler","Republican Shipping on your scope. Schedule says Hamburg. My drive says we'll see.","At Republican Shipping the border crossing takes a minute. Getting the four offices to agree it happened takes a day.");
  faction("Lane Hackers","hacker","That ring told me your name before you hailed me. Old Ageira habit.","Our last little bypass wasn't profitable for quite the people the directors had in mind.");
  faction("Golden Chrysanthemums","rebels","Keep your carrier low. We do not need the companies to hear our introductions.","A corporation can take your strip of land with one stamp. It discovers rather more paperwork when you come to take it back.");
  faction("Deep Space Engineering","merchant","DSE maintenance rig. If it looks like a loose ring segment, it belongs to us.","When a whole trade lane goes down, somehow the nearest DSE fitter becomes the house government.");
  faction("Gas Miners Guild","miner","Gas Miners Guild. Our collection booms are extended. Keep your drive wash well clear.","An H-fuel hauler and a miner can look at the same pretty cloud and have completely different kinds of nightmare.");
  faction("Samura Industries","kusariCorp","Samura flight office. Please identify your consignment before entering the company approach.","The first thing a Samura dispatcher learns is how to say 'time sensitive' without raising their voice.");
  faction("Kishiro Technologies","kusariCorp","Kishiro transfer control. Bonded components inbound. Confirm you're clear of the shipyard corridor.","Kishiro once shipped an instrument to measure the vibration of the ship carrying the next instrument.");
  faction("Farmers Alliance","rebels","Growers' watch. There's a harvest shipment coming through. Give our people a clear lane.","My grandmother could tell you exactly what a good harvest cost. Ask a company man and he'll tell you what it sold for.");
  faction("Border World Exports","merchant","Border World Exports lead freighter here. Got any news from the next port?","A house office once asked for our permanent frontier address. Dispatch sent them a chart and a pencil.");
  faction("Bounty Hunters Guild","bounty","Bounty Hunters Guild patrol. Just verifying a tail number. I'll leave you to it if you're clean.","Worst contract I ever took paid by the day. The target was quicker than I was.");
  faction("Interspace Commerce","merchant","Interspace Commerce traffic detail. We're validating the next inbound consignment.","There's a number on every shipping invoice. It's how the paperwork recognizes its young.");
  faction("ALG Waste Disposal","rheinlandHauler","ALG transport. Whatever your business, may I suggest you keep upwind of my exhaust?","Nobody wants to see an ALG ship twice. Until we skip one collection.");
  faction("Junkers","miner","Salvage crew calling. If that panel is still attached to your ship, don't wave it at the grabber.","A house calls a thing scrap so it won't have to carry it home. We call that a purchase order.");
  faction("Gateway Shipping","merchant","Gateway Shipping, loaded outbound. Which side of the ring would you prefer?","A lost crate can go through several house customs offices without once moving off the dock.");
  faction("Hogosha","raider","A quiet exchange, pilot. Nothing we need to discuss on an open commercial frequency.","An artifact takes up very little space. Its new owner can occupy a surprising amount of your time.");
  faction("Universal Shipping","merchant","Universal Shipping here. I have a slot at the ring and just enough drive left to make it.","A manifest never gets tired. It ought to fly the return trip sometime.");
  faction("Corsairs","corsair","A patrol out of Crete. Who cleared your approach?","Some pilots count their faith in credits. On Crete you name the people who'd come if your ship went missing.");
  faction("Outcasts","outcast","Malta patrol. Do we know your ship, or only the name on the transmitter?","When a runner gets home to Malta, we ask about the crew first. The price of the cargo can wait.");
  faction("LWB","rebels","Farm watch. Keep your work away from our transports and we'll discuss your business.","Ask one of us how many acres are under the next factory floor. Somebody will remember.");
  faction("Robots","unknown","Machine carrier received. The next transmission assigns a maintenance category to your landing gear.","The local machine asked for a warranty on my coat. I told it I'd been wondering about that myself.");
  faction("Monkeys","unknown","A soft chattering signal is followed by an impeccably timed docking pulse.","Visitors to Primus report that everyone understands the docking signals. Very few understand who is in charge.");
  faction("The Order","order","Order relay. Your call is being checked. Leave this frequency free until we answer.","You learn to recognize your wingmate through a bad channel. Then you learn to verify the voice anyway.");
  faction("Nomads","unknown","A pattern of low notes builds in the receiver. No human voice answers.","I heard a Nomad signal in a repair bay once. Even the tools on the wall seemed to be listening.");
  faction("Synth Foods","merchant","Synth Foods distribution. Cold-chain cargo here. If you're waving us through, now is good.","People say it tastes just like the real thing. Then they argue over what the real thing used to taste like.");

  const EVENTS = new Set(["hail", "approach", "scan", "hostile", "bar", "clearance", "warning", "thanks"]);
  const factionAliases = {
    lsf:"Liberty Security Force", img:"Independent Miners Guild", gmg:"Gas Miners Guild", bmm:"Bretonia Mining and Manufacturing",
    "bretonia mining and metals":"Bretonia Mining and Manufacturing", "gas mining guild":"Gas Miners Guild",
    bowex:"Border World Exports", "republican":"Republican Shipping", "lsf patrol":"Liberty Security Force",
    "bretonia constabulary":"Bretonia Police", "rheinland federal police":"Rheinland Police", "samura heavy industries":"Samura Industries",
    "naval forces":"Kusari Naval Forces", dragons:"Blood Dragons", "daumann":"Daumann Heavy Construction", "gmg patrol":"Gas Miners Guild", "nomad":"Nomads"
  };
  const pirateSystems = {
    "New York":"Liberty Rogues","Texas":"Liberty Rogues","Colorado":"Xenos","California":"Liberty Rogues","Magellan":"Lane Hackers","Galileo":"Lane Hackers",
    "Dublin":"Mollys","Edinburgh":"Gaians","Tohoku":"Blood Dragons","Chugoku":"Blood Dragons","Hokkaido":"Golden Chrysanthemums","Omega-5":"Corsairs",
    "Omicron Gamma":"Corsairs","Omicron Alpha":"Outcasts","Omicron Beta":"Outcasts","Omega-41":"Corsairs","Tau-37":"Outcasts","Tau-23":"Outcasts",
    "Omicron Major":"Nomads","Unknown Alpha":"Nomads"
  };

  function systemOf(value) {
    if (value && typeof value === "object") return value;
    const name = typeof value === "string" ? value : "New York";
    return globalThis.Universe?.systems?.find(system => system.name === name) || {name};
  }
  function attitude(standing) {
    if (typeof standing === "string") {
      if (/^(friendly|allied|ally|trusted|green)$/i.test(standing)) return "friendly";
      if (/^(hostile|enemy|red|wanted)$/i.test(standing)) return "hostile";
    }
    const value = Number(standing);
    return value >= 30 ? "friendly" : value <= -30 ? "hostile" : "neutral";
  }
  function variantIndex(value) {
    return Number.isFinite(Number(value)) ? Math.abs(Math.trunc(Number(value))) : 0;
  }
  function rumor(location, variant = 0) {
    const sys = systemOf(location), entries = localNews[sys.name];
    return entries?.[variantIndex(variant) % entries.length] || "A long-haul pilot just bought a round for the night watch. Every story tonight will get a little longer.";
  }
  function identityOf(value) {
    const key = String(value || "").trim().toLowerCase();
    return identities[key] || identities[(factionAliases[key] || "").toLowerCase()];
  }
  function callerFor(sys, role) {
    const explicit = typeof role === "object" ? role?.faction || role?.owner : role;
    const identity = identityOf(explicit);
    if (identity) return identity;
    const name = String(typeof role === "object" ? role?.role || role?.kind || "traffic" : role || "traffic").toLowerCase();
    const law = {Liberty:"libertyLaw",Bretonia:"bretoniaLaw",Kusari:"kusariLaw",Rheinland:"rheinlandLaw"}[sys.house];
    let voice;
    if (/pirat|raider|hostile|outlaw|bandit|enemy|rogue/.test(name)) {
      const political = identityOf(pirateSystems[sys.name] || ({Rheinland:"Red Hessians",Kusari:"Blood Dragons",Bretonia:"Mollys",Liberty:"Liberty Rogues"}[sys.house]));
      if (political) return political;
      voice = "raider";
    } else if (/police|patrol|law|customs|security/.test(name)) {
      voice = law || (sys.name==="Omicron Minor" ? "order" : "zoner");
    } else if (/navy|military|armed|naval|escort/.test(name)) {
      voice = sys.house === "Kusari" ? "kusariNavy" : "navy";
    } else if (/min|prospect|drill|salvag/.test(name)) {
      voice = "miner";
    } else if (/merchant|freight|haul|trader|cargo|corporat|courier|transport|freelance|convoy/.test(name)) {
      voice = sys.house === "Kusari" ? "kusariCorp" : sys.house === "Rheinland" ? "rheinlandHauler" : "merchant";
    } else if (/order|nomad|hunter|zoner|hacker/.test(name)) {
      voice = /nomad/.test(name) ? "unknown" : /hunter/.test(name) ? "bounty" : /zoner/.test(name) ? "zoner" : /hacker/.test(name) ? "hacker" : "order";
    } else if (/traffic|port|station|dispatch|control|bartend|bar/.test(name)) {
      if (sys.name === "Omicron Minor") voice = "order";
      else if (/^Unknown/.test(sys.name) || sys.name === "Omicron Major") voice = "unknown";
      else if (sys.name === "Omicron Alpha" || sys.name === "Omicron Beta") voice = "outcast";
      else if (sys.name === "Omicron Gamma") voice = "corsair";
      else if (String(sys.base || "").startsWith("Freeport")) voice = "zoner";
      else voice = "port";
    } else voice = "merchant";
    return {voice};
  }
  function line(location, role, event = "hail", standing = 0, variant = 0) {
    const sys = systemOf(location), person = callerFor(sys, role), pack = packs[person.voice];
    const kind = EVENTS.has(event) ? event : "hail", relation = attitude(standing);
    const rotation = variantIndex(variant);
    // Regional radio supplies occasional site-specific transmissions on open-band
    // hails. Named visitors retain their own faction's voice when away from home.
    const profile = kind === "hail" ? globalThis.Regions?.profile?.(sys) : undefined;
    const isLocalPatrol = !person.name || person.name === profile?.faction;
    const pirate = ["corsair","outcast","raider","hacker","rebels"].includes(person.voice);
    const trader = ["merchant","kusariCorp","rheinlandHauler","miner"].includes(person.voice);
    const channel = pirate ? "hostile" : trader ? "merchant" : person.voice === "port" ? "port" : "patrol";
    const areaLines = profile?.radio?.[channel];
    if (kind === "hostile") return pack.hostile;
    if (relation === "hostile") {
      if (kind === "bar") return person.voice === "unknown" ? pack.bar : "You know how the watch feels about your ship. You'll have to ask somebody else.";
      if (kind === "thanks") return "That settles today's debt. Our old disagreement still stands.";
      if (kind === "hail" || kind === "scan") return pack.hostile;
      return pack.refused;
    }
    if (kind === "bar") {
      // The first bar visit is always tied to the actual system. Subsequent
      // visits alternate local gossip with faction-specific or occupational lines.
      return [rumor(sys,0), person.bar || pack.bar, rumor(sys,1), pack.bar][rotation % 4];
    }
    if (kind === "hail") {
      if (relation === "friendly" && rotation % 3 !== 2) return pack.friendly;
      if (!pirate && isLocalPatrol && rotation % 4 === 3 && Array.isArray(areaLines) && areaLines.length) {
        return areaLines[Math.floor(rotation / 4) % areaLines.length];
      }
      return [person.hail || pack.hail, pack.alternate, pack.hail][rotation % 3];
    }
    if (kind === "scan" && relation === "friendly" && ["corsair","outcast","raider","hacker","rebels"].includes(person.voice)) return pack.friendly;
    if (kind === "clearance" && relation === "friendly" && rotation % 2 === 1) return pack.friendly + " " + pack.clearance;
    if (kind === "approach" && rotation % 3 === 2 && sys.base && sys.name) return sys.base + " traffic, " + sys.name + ". " + pack.approach;
    return pack[kind];
  }

  globalThis.Voices = Object.freeze({line, rumor, attitude});
})();
