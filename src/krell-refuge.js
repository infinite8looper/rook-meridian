'use strict';

const krellTalk={
 decide:['Kade','The man outside has stopped looking at the door. He’s talking into his cuff. Rowan, is that offer of a bed still good?'],
 address:['Rowan Quill','I hope so. Krell wrote the address on the back of a photograph of his daughters. I thought it an odd thing to give away.'],
 offer:['Kade','I need someone I trust on the other wing. We take both ships and the notebooks. Are you coming, Elias?'],
 reoffer:['Kade','While you were out, Tobin moved both ships to the freight lift. Mara’s sitting on the cases. Shall I tell her you’re flying with us?'],
 oldMan:['Elias Rook','What about you, Tobin? Your name is six feet high above the door. They’ll be back.'],
 key:['Tobin','When your mother brought you here you tried every key on my hook. There was only one that fitted the till. Which one are you leaving me this time?'],
 lock:['Elias Rook','Close the shop. Take the back stairs, and come back when the rain has washed the chalk off the pavement.'],
 call:['Elias Rook','Call that tug crew who used to eat here on Sundays. Give them the till key. Let someone look after you for once.'],
 lockReply:['Tobin','I’ll close up when I’ve finished the job on the bench. You never did learn to put a tool away dry.'],
 callReply:['Tobin','Those lads haven’t paid for a Sunday dinner in eleven years. It’s about time somebody collected.'],
 back:['Elias Rook','Keep my mug for me. Even the chip’s in the right place for my thumb.'],
 launch:['Mara Senet','I can still see Tobin’s sign from up here. I don’t like leaving him in there by himself.'],
 roof:['Elias Rook','Look above the sign, Mara. The skylight is open. When he shuts the shop in a hurry, that’s how he gets out.'],
 trace:['Kade','If he came with us, every scanner chasing that stone would be chasing him too. Quill, give us the first leg.'],
 stokes:['Rowan Quill','Cobalt Crossing. Then a second lane to the Drift gate. I’ll fly the Long Measure. Mara has her prints on the Dapple Mare.'],
 agents:['Directorate examiner','Ships departing Greyhaven, you met my colleague on the apron. Hand over the stone. Our ships hold every exit.'],
 signal:['Kade','Two wakes ahead of me. Nothing on the scope. Hold here with the transports, Elias.'],
 refuse:['Elias Rook','You had your answer at the shop. Take your nose off that transport.'],
 warrant:['Directorate examiner','Long Measure, cut your thrust. I have your drive signature and the name on your registry. This is your last warning.'],
 run:['Directorate examiner','I know your ship now, Mister Rook. My colleagues will see you at the gate.'],
 wake:['Mara Senet','His wake is still in front of my bow. I can see where the ship ought to be.'],
 laneClear:['Kade','Let him go, Mara. Cobalt Crossing is the first light to port. Take the lane, Elias. We’ll come in behind you.'],
 cobaltLedger:['Rowan Quill','The exchange keeps a ledger of every ship that takes this lane. My last entry must be twenty years old.'],
 cobaltName:['Kade','What name did you give them then, Rowan? They may be listening for it today.'],
 cobaltStamp:['Mara Senet','His own. I have the freight receipt here. One crate of glass, declared value twelve crowns.'],
 cobaltGlass:['Kade','Keep that receipt, Mara. A ship hauling glass has every reason to ask for a quiet crossing.'],
 cobaltWindow:['Kade','The exchange is the row of white windows past the last hoop. Make room for both transports when you come out.'],
 cobaltDemand:['Directorate examiner','Cobalt traffic, close the outbound relay. We have a warrant for two transports on the planetary line.'],
 cobaltWatch:['Lane control','Cobalt watch to gate traffic. You’re coming through my inbound relay four abreast. Break formation before the tipple.'],
 cobaltCover:['Kade','Put the freight arm between the transports and that lead fighter. I’ll come across the windows with you.'],
 cobaltBerths:['Lane control','Both loading berths are occupied. I have twenty people on the arm. Keep your fire outside the yellow lights.'],
 cobaltOne:['Kade','One down by the loading arm. Watch the other three. They’re still turning in.'],
 cobaltCrew:['Lane control','The arm crew are inside. I’ve shut the freight doors. You have room to turn now.'],
 cobaltGone:['Rowan Quill','I can count two wrecks. The other two just took their lights away. They’ll be telling the gate we’re coming.'],
 cobaltExit:['Lane control','Cobalt watch to the Long Measure. Gate line is yours. I’ll enter that crate of glass in the ledger when you’re clear.'],
 stokesCall:['Kade','Four more at the ore exchange. The two at the back have gone cold on my scope. Keep the other pair off Mara.'],
 cloaked:['Mara Senet','I watched two ships disappear against a lit window. I could still see the people inside the window. Tell me you saw that too.'],
 gate:['Kade','I saw it. Second lane ahead. Rook and I will keep the gate clear until you’re through.'],
 cruiser:['Rowan Quill','There’s a cruiser moored across the throat. I can see the gun crews turning toward us.'],
 gateGlass:['Mara Senet','I can see the gate through the bottom of my window, but the outpost beside it is all lit up on one side.'],
 gateFlare:['Kade','That’s a fire. See the little white flashes above it? Someone is making passes at the station.'],
 gateClose:['Kade','Coming up on the last hoop. Clear its mouth and stay close enough for me to count you.'],
 gateAlarm:['Lane control','Outpost to approaching ships. We have a breach in the freight gallery. If any of you have a tug, we could use it here.'],
 gateTerms:['Directorate examiner','The gate is closed to both survey ships. Come alongside the Registry and leave your drives running.'],
 gateReply:['Kade','Negative. Quill, keep your engines hot. Elias, those three in front of the cruiser are waiting for us to come closer.'],
 gateBreak:['Directorate examiner','Lead section, break and take the freighters. The gallery section stays on the outpost.'],
 gateSunday:['Lane control','Someone answered us on the old tow frequency. Three small drives and a big one, coming down the gate line.'],
 gateHull:['Kade','The cruiser is breaking up. Mind the pieces rolling away from her keel.'],
 gateRoll:['Tobin','I see her. My lads know how to work around a loose hull. Who’s still shooting at those transports?'],
 gateFighters:['Tobin','There are fighters left on the board. I’ll hold the gate mouth. Bring them across my bow.'],
 gateSafe:['Lane control','The gallery bulkhead held. I’ve got everybody on the safe side of it. Sunday Best, is that really you?'],
 gateRoster:['Tobin','It is. Put the two research boats and my apprentice on your flight sheet. They’re crossing with my people.'],
 gateSheet:['Lane control','They’re on the sheet. Your gate is open. Our repair berth can take a ship if anybody needs a minute first.'],
 help:['Tobin','You left your mug on the draining board. Brought a few Sunday regulars along to tell you in person.'],
 helpLock:['Elias Rook','I said close up. I might have known you’d bring the whole shop with you.'],
 helpCall:['Elias Rook','You actually made the call. Put their dinners on my account, Tobin.'],
 flank:['Kade','Tobin, come round with your tugs. Pair off and draw those fighters. Rook, I’ll take the cruiser with you.'],
 clean:['Tobin','Gate control, lock our side after the two transports and my people are through. Someone can open it again with a warrant.'],
 cedarWake:['Rowan Quill','I can see the ice on Sunday Best from here. Tobin, when did you last have that windscreen heater looked at?'],
 cedarPassenger:['Mara Senet','My mother used to chart the weather here. The white on her maps meant water for the planet below us.'],
 cedarWater:['Tobin','We towed it down a block at a time. You could stop for tea on the way home and drink the very stuff you’d hauled.'],
 cedarLane:['Kade','The two transports are with us. Take the first relay to Cedar Hollow. I’ll keep their wakes in sight.'],
 cedarFitters:['Tobin','Those work lights to port are the planet line. A fitter could draw wages on that job for the rest of his natural life.'],
 cedarBook:['Rowan Quill','You remember all these people. I’ve got three notebooks full of places and hardly a name in them.'],
 cedarNames:['Tobin','A place won’t come and tow you home when your drive’s out, Doctor. It pays to remember who will.'],
 cedarWatch:['Kade','Sunday Best, try the pump watch again. We need their outbound lane for Drift-29.'],
 cedarHail:['Kade','Cedar Hollow traffic, this is an outbound civilian convoy. Can you confirm the gate line is clear?'],
 cedarSilence:['Kade','Still nothing. Rook, look along the line of those navigation lamps. Something’s hiding the ones in the middle.'],
 cedarTugs:['Tobin','My lads know where to put a towboat to make a battleship turn. Give them room. We’ll get the scientists clear.'],
 cedarFrames:['Tobin','That bare frame is A-eight. Keep going to the next coil. We wired seven through four before the money ran out.'],
 cedarWire:['Kade','I’ve got a light on A-six. Everybody hold your coupling until you’re past it.'],
 cedarLoad:['Tobin','She wasn’t built to take all of us at once. Let the research boats have the power first.'],
 cedarRead:['Rowan Quill','Mara, I have your stern light. If that goes out, keep talking. I can steer on your voice.'],
 cedarBreak:['Kade','We’re coming out at five. Four’s gone dark. Rook, check your mirrors.'],
 cedarGuns:['Tobin','Two gunboats. Look for the white paint under their bows. They’re hunting by eye down here.'],
 cedarEscort:['Rowan Quill','Tobin, you’ve a damaged drive. Give me the rear and go on with Mara.'],
 cedarRefuse:['Tobin','I know which pipe’s leaking because I put it in. Take your people out, Doctor. That’s your job today.'],
 cedarKill:['Tobin','One gunboat down. Count your own wing before you go looking for the other.'],
 cedarFar:['Tobin','Elias, I’m still here with the gunboats. Bring your guns back where I can see them.'],
 cedarClear:['Tobin','There’s the hole. Ease off before you run into the good doctor. He’s stopped checking his mirrors.'],
 cedarScold:['Tobin','You might have fired a few more rounds on my behalf. It was my paintwork they were taking off.'],
 cedarRoll:['Kade','Both research boats are here. Sunday Best, can you hold your drive together for one more crossing?'],
 cedarHome:['Tobin','She’ll come through. We still need to find a working set to call Krell, and I intend to hear what he has to say.'],
 cold:['Tobin','There’s ice on the inside of my windscreen. Take the lane to Cedar Hollow. I used to haul drill heads through here.'],
 course:['Rowan Quill','Juniper Hollow is a relay station on the rim of a methane field. If you wanted to make a private call in the old survey service, that was the place.'],
 quiet:['Tobin','Cedar Hollow, Sunday Best calling. Anyone on the pump watch? That set used to answer even when the watchman was asleep.'],
 cover:['Kade','We’ll follow the edge of the gas. It should hide our engines until we have to cross the clearing.'],
 pocket:['Shear One','The hole is on the far side of this methane field. Watch for sparks. A pocket that size can tear a shield down.'],
 farewellCrew:['Tobin','You’re safe with Kade now. If there’s a war coming I’d sooner hear it from the people at home. Give me a wave as I turn off.'],
 proud:['Tobin','You held your wing steady out there, Elias. First time I saw you do that, you were standing on a box to reach the controls.'],
 ready:['Mara Senet','From Cedar Hollow it’s the Drift-29 gate, yes? There’s something wrong with the sky where that lane ought to be.'],
 wall:['Kade','A battleship. Two gunboats beside her. All of them were sitting there dark. We can’t take the leading ships through that.'],
 works:['Tobin','Forget that gate. Turn toward the unfinished lane. I know the fitter who wired it. The work lights still have power.'],
 split:['Mara Senet','The rear ring just went dark. Rowan and I are still coupled on the far side!'],
 guard:['Tobin','Keep going, both of you. Elias and I will give these gunboats something to do until your engines are up.'],
 away:['Rowan Quill','Both transports clear. I’ve got a steady reading on a hole into Drift-29. Come on, Tobin. I owe you a hot meal.'],
 bye:['Tobin','You’ll have to owe me, Doctor. My lads are still on the ice side. I brought them out here. I’ll bring them home.'],
 hollowArrival:['Tobin','Look at your wake. The ice has gone. Don’t scrape those grey flecks off your glass until they’ve had time to boil away.'],
 hollowHeading:['Kade','The relay station is ahead, on the edge of the field. Everyone stay on the same side of the channel lights.'],
 hollowWire:['Tobin','A private line on a mining station? At home the fellow who ran the switchboard knew when I was behind on rent.'],
 hollowTape:['Mara Senet','Rowan, you kept the last envelope from that station in the back of your atlas. I wondered what it was doing there.'],
 hollowHand:['Rowan Quill','My father wrote the address himself. His hand was shaking by then. Whoever took it at the counter waited for him to finish.'],
 hollowApproach:['Kade','Leave the channel clear for Long Measure. If the operator is still there, I’d like her looking at Rowan’s face when he asks.'],
 hollowMouth:['Tobin','Look below the two rows of lights. That’s the receiving gallery. They’ve still got the steps painted yellow.'],
 hollowFirst:['Rowan Quill','I’ll land first. Let me see whether she remembers me before you bring the whole party up to her window.'],
 hollowClear:['Kade','Long Measure has the first berth. Rook, you’re cleared straight in behind him. I’ll keep Senet company out here.'],
 station:['Rowan Quill','Juniper Hollow used to relay messages for survey crews. Its operator got a letter to my father the winter he was dying. She’ll know where to send this one.'],
 counter:['Bartender','Rowan Quill. You used to send everything collect. Has a professorship finally taught you to buy a stamp?'],
 wire:['Rowan Quill','I still have the receipt for that last message to Dad, Ingrid. It’s the only bit of his last week I know the exact time of. I need your set again.'],
 word:['Bartender','Krell left a standing call for you. Say one thing his people will know came from you. No names over the wire.'],
 brass:['Rowan Quill','Tell him the passenger brought the photograph back. Both corners have gone soft from riding in my coat.'],
 brass2:['Bartender','Two soft corners. There. His people will meet your ships on the outer edge of the field.'],
 ink:['Mara Senet','Tell him the second hand on the stone writes from right to left. He’ll know Rowan let me read it.'],
 ink2:['Bartender','Right to left. Extraordinary what passes for a signature in your line of work. They’ll meet you outside the field.'],
 stir:['Kade','I’ll top off our batteries while the transmitter cools. Let’s use the time she just bought us.'],
 fieldCount:['Kade','Dapple Mare, Sunday Best, I have you both. Rowan, there you are. Did she get an answer?'],
 fieldPhoto:['Rowan Quill','She held the photograph up to the camera. He tapped the lid twice and sent a position. I used to do that with a spoon when his hearing went.'],
 fieldReading:['Rowan Quill','She read him Mara’s figures. He corrected the last decimal and sent a position. There’s only one man I know who would do both in the same breath.'],
 fieldGoodbye:['Kade','We can find him from here. Give those boys my regards when you get them home, Tobin.'],
 fieldPaper:['Rowan Quill','There used to be a weather station here. We mapped this edge with paper streamers on the ends of the sample arms.'],
 fieldGlove:['Mara Senet','One of those streamers was my glove lining. I’d been looking for it all winter.'],
 fieldRed:['Rowan Quill','Red wool. It showed up on the camera when the white tape didn’t. I put it back in your locker afterward.'],
 fieldWarm:['Rowan Quill','Next time we pass a place that sells them, Mara, remind me I owe you a pair.'],
 fieldQuiet:['Rowan Quill','The paper would have been moving here. I’m getting a hard reflection straight ahead and there’s no rock marked on my chart.'],
 fieldShadow:['Mara Senet','Hold that bearing. I’ve got the same outline on my return. It’s moving across the stars.'],
 fleetWindow:['Rowan Quill','Mara, there are people in those windows. A man just walked past one. How long have they been sitting here watching us?'],
 fleetHold:['Kade','Everyone stay on this frequency. Rook, let them ask the first question.'],
 fleetBoard:['Sundial captain','Transport Long Measure, this is Captain Moritz of the Sundial. Stop your engines. My medical officer is coming aboard.'],
 fleetSick:['Kade','I have both transport captains on the line. Neither of them called for a doctor.'],
 fleetLatch:['Elias Rook','Their launch clamps are still shut, Nami. Whatever they’re about to send us, it isn’t a doctor.'],
 shearCall:['Shear One','Long Measure, I have the two soft corners of your photograph. My flight has you in sight.'],
 shearDial:['Shear One','Long Measure, I have a reading in your own hand. Right to left. Do you have room for four more on this frequency?'],
 shearKnow:['Rowan Quill','That’s our answer. Mara, leave this channel open. Whatever happens, I want them to hear us.'],
 shearLow:['Shear One','Come in underneath their glare. Hold the bright line along the bottom of the battleship. I’ll count you in.'],
 fleetTurn:['Sundial captain','Palinode, there are four more contacts behind the port bow. Turn about. Let me know when you can read their transponders.'],
 fleetGlass:['Sundial captain','I can see their exhaust with my own eyes. Why have I still got a blank page on the bridge?'],
 shearPicket:['Palinode watch','Sundial, the nearest one just dropped his doors. I’m taking our launch across his nose.'],
 shearArmed:['Shear One','Keep her coming. Two, the long plate just above the water tanks. Give me a steady light when you have it.'],
 shearTwo:['Shear Two','Steady light. The round is clear of my rail. Three, watch the boat turning underneath.'],
 shearThree:['Shear Three','I see her. Second round away. I’m pulling up over your tail.'],
 fleetMiss:['Palinode watch','They’ve already fired. Captain, turn your port quarter away from them. You have about two seconds.'],
 fleetVents:['Sundial captain','Port control has gone off the board. Find out how many people were still down there.'],
 shearBreach:['Palinode watch','They’ve split the long plate. I can see the frames underneath and there’s gas coming out between them.'],
 shearBreak:['Shear One','Kade, take their fighters with us. Long Measure and Dapple Mare, get under the fleet and run for the second fix.'],
 fleetRails:['Palinode watch','Guns are local now. We’ll keep the launch clear until the flagship gets her doors shut.'],
 shearFree:['Shear Two','Clear of the flagship. Coming back for the cruiser on your left, One.'],
 shearHigh:['Shear Three','I’ll take her high side. Rook, there’s room underneath if you want it.'],
 fleetLost:['Sundial captain','Emergency power, all hands. Put the people from the port deck in the first boats. I’ll stay on the bridge.'],
 fleetPay:['Palinode watch','Bridge to boat crews, we’ve lost the main bus. If you can hear me, carry on to the nearest friendly ship.'],
 fieldSafe:['Rowan Quill','The last trace on our scope just went dark. We’re at the second fix. All I can hear now is Mara counting the two of us.'],
 fieldClose:['Kade','Long Measure is coming up ahead. Shear One, are those lights on her port side another picket?'],
 fieldGas:['Shear One','Sunlight off oxygen ice. There are a few pockets that will burn if a hot exhaust goes through them.'],
 fieldSlow:['Shear One','I lost a wingman there on my first run. Keep your turns wide and follow me to the hole.'],
 fieldAlive:['Rowan Quill','Mara and I can both see you now. Rook, tell your friend we owe him more than a photograph.'],
 fieldOwe:['Shear One','Tell him yourself when we’re across. There are spare bunks and hot food on the far side.'],
 fieldHold:['Kade','Everyone still on this channel, check your seals. Rook, stay behind Shear One.'],
 fieldMouth:['Rowan Quill','I’ve got the hole on my board. There’s a bright patch just to the right of it. Does anyone else see that?'],
 fieldJump:['Shear One','You have the dark side of the mouth, Rook. Take your people through. I’ll be on the same channel when you get across.'],
 sail:['Bartender','Juniper Hollow calling your flight. Your answer came back. Someone answered with two taps on a metal case. That’s his signal.'],
 fleet:['Directorate examiner','There you are. Forward batteries, hold the center. I want the survey ships able to dock when this is over.'],
 shear:['Shear One','Quill, I have your bearings. Take the two civilian ships into the rock. My people will meet Rook on the battleship’s flank.'],
 armor:['Kade','Shear’s first salvo opened the armor on that battleship. Watch the cruisers crossing beneath her.'],
 meet:['Shear One','The last contact is down. Come to my survey fix. Your scientists are there and the hole is steady.'],
 verdantBearing:['Shear One','Verdant Gate is the dark rock below the belt. Look for three little lights around it. Those are people watching us through gunsights.'],
 verdantKade:['Kade','Our transponders are still broadcasting the warrant. Do those people know who we are?'],
 verdantCodes:['Shear One','They know my ship. Stay on this frequency and let me give them the names.'],
 verdantWatch:['Lane control','Flight approaching from the east, hold your fire. Shear, I have two freighters behind you. Who are they carrying?'],
 hail:['Shear One','Verdant Gate, this is Shear One, bringing Rowan Quill and his company. Please tell the colonel we got them here.'],
 verdantPermit:['Lane control','The colonel is on his way down. Your whole flight has landing clearance. Follow the amber strip cut into the rock.'],
 verdantBerth:['Shear One','Rowan, take Long Measure in. Mara, stay on his wing until he folds his aerials. I’ll bring the others round.'],
 mask:['Kade','Everyone on that landing crew is wearing a pressure hood, and this meter says the air is fine. Stay together until we know the custom.'],
 halt:['Shear One','You wait at the yellow line. Nobody sees the colonel carrying a sidearm. I’ve known him thirty years. That includes me.'],
 stand:['Elias Rook','Then let him come down to the line. Quill spent his fare getting here. He deserves to hear his own name from somebody.'],
 arrive:['Krell','Rowan. You can give me that photograph now. Sergeant, the people with him eat at my table tonight.'],
 thanks:['Rowan Quill','My thumb wore a hole through the smaller girl’s shoe. I’m afraid I kept taking it out to read the address.'],
 child:['Krell','That girl fits pressure seals on our docking collars now. You can tell her what happened to her shoe yourself.'],
 refuge:['Mara Senet','We need a room with a flat table and a door that locks from the inside. We’ve had rooms where they gave the key to anybody who asked.'],
 room:['Krell','Take the old chart room. Keep both keys. Nobody will move your equipment without a signature from one of you.'],
 ask:['Kade','Why did you know which two people needed that room before either of them asked you? Who are you working for?'],
 vigil:['Krell','The Vigil. We’ve watched the disappearances since the first field rubbing. Some of the charges you’ve heard against us are even true. You can ask me which ones.'],
 choice:['Elias Rook','Before we go any further, there’s something I want answered.'],
 names:['Elias Rook','Do you still have that list of names? Mara ought to know who got out before she writes to their families.'],
 list:['Krell','I have it. There are three names with no date against them. I’ll sit with her and go through it tonight.'],
 debt:['Elias Rook','Who drew the short straw outside that ship when you hauled us through? We never even learned their names.'],
 crew:['Krell','They volunteered. Sergeant Pell laid the first charge. The others are helping patch his ship. He’d appreciate someone remembering that part.'],
 book:['Rowan Quill','We can read where the stone points. What it’s for is written on vellum. The Meridian Folio. I saw the case once, in the coast museum. I never saw them open it.'],
 agent:['Krell','Lord Hasumi has a seat on the museum board. He can get you closer to that case than anyone in this room.'],
 go:['Elias Rook','I’ll take the request to him. Rowan stays with his instruments, and this time Mara knows where he is.'],
 together:['Kade','Make that two seats on the ferry. I haven’t been down to that coast since my father was alive.'],
 guide:['Shear One','My last job for the day. I’ll show you the tide hole to Azure Coast. Once you see the pilot light you can take it from there.'],
 coastTable:['Kade','Did you see Mara put her coat over the radio? First time since Greyhaven she hasn’t had to keep one ear on it.'],
 coastLead:['Shear One','That was my bunk before it was a chart room. The heater rattles. I did warn them. Come up on my left for the crossing.'],
 callBack:['Rowan Quill','Krell reached Hasumi. He’ll meet you in the ferry bar on the planet. Mara has spread both notebooks over our table already.'],
 coastAnswer:['Kade','Tell her I kept the pencil she lent me. She can have it back when she shows me what she found.'],
 coastTurn:['Shear One','There’s your pilot light. I’m turning back for Verdant Gate. When you see Hasumi, ask him who still owes him a ferry token.'],
 coastClear:['Kade','Thank you, Shear. Rook, I have the Azure Coast aperture. You go first. I’m right behind you.'],
 azureArrival:['Kade','Azure Coast. Switch to the ferry frequency. We can pick up the factory line halfway down and change at Willow Landing.'],
 // Radio for the Directorate patrol at the hole to Azure Coast.
 azurePatrol:['Kade','Directorate patrol, sitting right in front of the hole. They’ve read the warrant. Stay close and we’ll go through them together.'],
 azurePatrolHalf:['Kade','That’s half of them. Watch the one coming round behind you.'],
 azurePatrolClear:['Kade','That’s the last one. Let’s be through that hole before anybody asks why they’ve stopped answering.'],
 azureWake:['Kade','There goes the last of the grit off our canopy. My father always waited for that sound before he opened his flask.'],
 azureHorizon:['Kade','There’s the coast. The long island under the white cloud is where we caught the ferry. I thought the lights on this ring were boats.'],
 azureClear:['Kade','The harbour watch read back both our names. Take us down, Rook. I know which door he uses when the bar is busy.'],
 coast:['Kade','When I was small, my father made me read the tide boards from the approach lane. Said I’d want to find my own way home someday.'],
 ticket:['Hasumi','Your father sat in that chair, Commander. He put the ferry ticket under a short table leg so my tea stopped spilling. The leg is still short.'],
 reply:['Kade','He could never sit still when something needed fixing. I’m glad somebody here remembers him.'],
 case:['Hasumi','Someone with Governor Takase’s seal removed the museum case last week. They took the page of the register as well. We can find out where it went, but we will need another pair of eyes.'],
 memory:['Elias Rook','At least this time the museum has somebody willing to admit there was a case. That’s a start.'],
 tillLocked:['Tobin','I did lock the shop, by the way. There was a customer waiting in the rain when I got back. Eleven years he’s been eating my dinners, and that day he wanted a receipt.'],
 tillCalled:['Tobin','First Sunday I was home, all three tug crews turned up with money for their dinners. You’ve ruined a perfectly good arrangement, Elias.'],
 mug:['Elias Rook','I brought a cup all the way from the coast. Put it in the cupboard for whoever sits down next to me.'],
 saucer:['Tobin','You can put it away yourself. Second shelf. I haven’t moved the old one.'],
 juliet:['Bartender','Rowan never did ask for the answer to his last message. Man gets scared of the sound of his own father’s voice. I kept the spool dry all these years.'],
 signedPhoto:['Elias Rook','He trusted you with a photograph that went halfway round the frontier. I think he’d trust you to put his name on that parcel.'],
 signedInk:['Elias Rook','Ask Mara to sign for it. You have her handwriting on the transmission card. Right to left, remember?'],
 parcel:['Bartender','There’s a packet going to Verdant Gate tonight. I’ll send it in the mailbag. He can decide for himself when he wants to hear it.'],
 message:['Rowan Quill','Ingrid sent me the spool. I kept thinking Dad would have something dreadful to say. He wanted to know if I’d ever fixed the latch on my kitchen window.'],
 latch:['Mara Senet','Took him three evenings to play it. This morning he borrowed my screwdriver. I’ve never seen him get through a job so fast.'],
 familyList:['Mara Senet','Krell gave me the names you asked him for. I’ve written three letters. Would you sit with me while I sign the last one?'],
 familyCrew:['Mara Senet','I found the woman who kept the tug pilots fed while they hid here. She had the last address I needed. I’ve written the letters. I still have one to sign.'],
 waitHere:['Elias Rook','Take your time. I’ll be here when you’ve finished.'],
 scratch:['Mara Senet','There. That’s my name on it. Rowan, would you take it downstairs before I think of something else to put in?'],
 later:['Hasumi','Give me time to reach my contact. Take work if you need it. When I have a name and a berth, Kade will know where to find you.']
};

const krellRooms={
 farewell:{place:'Greyhaven',title:'The key to the shop',art:'tobin-workshop',button:'Speak to Tobin'},
 relay:{place:'Juniper Hollow',title:'The ship-to-shore counter',art:'juniper-radio',button:'Ask the operator for Krell'},
 refuge:{place:'Verdant Gate',title:'The landing line',art:'krell-hangar',button:'Approach the colonel’s guard'},
 archive:{place:'Verdant Gate',title:'Krell’s chart room',art:'krell-chart-room',button:'Join the scientists and Krell'},
 workshopVisit:{place:'Greyhaven',title:'The second shelf',art:'tobin-workshop',button:'Take a cup back to Tobin'},
 relayVisit:{place:'Juniper Hollow',title:'The unsent spool',art:'juniper-radio',button:'Ask Ingrid about Quill’s father'},
 spoolVisit:{place:'Verdant Gate',title:'A voice on the spool',art:'krell-chart-room',button:'Ask Rowan about the parcel'},
 archiveVisit:{place:'Verdant Gate',title:'The last letter',art:'krell-chart-room',button:'Visit Senet and Quill'},
 ferry:{place:'Azure Coast',title:'The ferry bar',art:'hasumi-ferry',button:'Meet Lord Hasumi'}
};
function waitingForHasumi(){return p.slot==='classic'&&p.chapter===7&&p.metHasumi&&belowDispatchRank(14)}
function atKrellOffer(){return p.slot==='classic'&&p.chapter===6&&!p.mission&&p.system==='Leeds'&&p.port==='Leeds'}
function hasumiIntervalOrders(){
 if(p?.slot!=='classic'||p.chapter!==7||p.mission||!p.metHasumi)return;
 const work=currentStoryWork();
 if(!work?.earned){
  const legacy=Number.isFinite(p.hasumiWorth)?Math.min(rankThresholds[13],p.hasumiWorth+14000):rankThresholds[13];
  const left=(work?.target??legacy)-pilotWorth();
  if(left>0&&(work?.target!=null||p.rank<14))return ['Earn '+num(left)+' cr more in net worth for rank 14.',
   'Hasumi is tracing the museum case. Take a contract at Dispatch, trade or sell salvage.'];
 }
 const title=p.yardDeferred?'Onda is holding your place.':'Meet Kade at Slate Landing in Hoshin.';
 if(p.port==='Shinagawa Station'&&p.system==='New Tokyo')return [title,slateOfferBrief()];
 if(flight?.sequence?.kind==='dock'&&flight.sequence.port?.name==='Shinagawa Station')return [title,'Landing at Slate Landing. Take the stairs below arrivals.'];
 const plotted=p.yardCourse&&(!routeEnd||routeEnd==='New Tokyo');
 if(p.port)return [title,plotted?'Launch to follow the marked course.':'Dispatch → Plot a course to Slate Landing'];
 if(!plotted)return [title,p.yardCalled?'Dock and plot the route from Dispatch.':'Listen for Kade’s call.'];
 if(transit)return [title,transit.lane?'Stay coupled to the exit relay.':'Wait for the crossing to finish.'];
 const e=slateRouteObjective();
 if(!e)return [title,'Dock and plot the route from Dispatch.'];
 if(e.kind==='lane'&&laneOffline(e))return [title,'Relay offline. Wait for the lane to reopen.'];
 if(flight.auto===e.id&&flight.autoMode==='dock')return [title,'Docking autopilot engaged.'];
 return [title,'Objective (N) → Dock (F3) at '+(e.kind==='lane'?'the marked relay.':e.name==='Shinagawa Station'?'Slate Landing.':'the marked crossing.')];
}
function krellIntervalOrders(){
 if(p?.slot!=='classic'||p.chapter!==6||p.mission||!p.quillReturned)return;
 if(atKrellOffer()){
  if(lastPortTab==='krell')return [krellFarewellBrief(), ''];
  return [p.krellDeferred?'Kade is holding your place.':'Krell offered the scientists shelter.', 'Concourse → Speak to Tobin'];
 }
 if(p.port)return ['Return to Kade at Tobin’s shop.',p.krellCourse?'Launch for Greyhaven.':'Dispatch → Plot a course to Greyhaven'];
 if(!p.krellCourse||routeEnd&&routeEnd!=='Leeds')return ['Kade is waiting at Tobin’s shop.','Dock and plot a course to Greyhaven at Dispatch.'];
 if(transit)return ['Return to Greyhaven.','Wait for the crossing to finish.'];
 return ['Return to Kade at Tobin’s shop.',p.system==='Leeds'?'Objective (N) → Dock (F3) at Greyhaven':'Objective (N) → Dock (F3) at the marked crossing'];
}
function krellFarewellBrief(opening=false){
 if(!opening&&lastPortTab!=='krell')return 'You agreed to fly with Kade. Concourse → Speak to Tobin before leaving.';
 const i=p.mission?.krellLine??p.krellBookmark??0,key=krellLines('farewell')[i];
 if(key==='offer')return 'Fly with Kade to take Senet and Quill across the border, or finish business here and return to Tobin.';
 if(key==='decide'||key==='address')return 'Quill has a way out. Hear where Krell offered to hide the scientists.';
 if(key==='key')return 'Tobin is staying. Ask him to close up or to call the tug crews.';
 if(key==='back')return 'Return to port and Launch to join Kade above Greyhaven.';
 if(p.tobinPromise)return p.tobinPromise==='call'?'You asked Tobin to call the tug crews. Say goodbye.':'You asked Tobin to close the shop. Say goodbye.';
 return 'You agreed to fly with Kade. Find out what Tobin will do when you leave.';
}
function krellRelayBrief(opening=false){
 const key=krellLines('relay')[p.mission.krellLine||0];
 if(!opening&&lastPortTab!=='krell')return 'Concourse → Ask the operator for Krell. Quill knows Ingrid at the ship-to-shore counter.';
 if(key==='word')return 'Krell will recognize either the photograph or the stone reading.';
 if(key==='stir')return ship().repairCapacity>p.bats?'Return to port for Kade’s spare shield batteries.':'Return to port. Your shield batteries are fully stocked.';
 if(p.krellWire)return (p.krellWire==='ink'?'Senet gave Ingrid her reading.':'Quill described the photograph.')+' Hear Ingrid’s reply.';
 return 'Quill knows Ingrid. Ask her for a private line to Krell.';
}
function verdantBrief(room,opening=false){
 if(!p.port){
  if(mode==='approach'||flight?.autoMode==='dock'&&getE(flight.auto)?.name===step()?.targetName)return 'Following Quill into Verdant Gate. Meet the guard on the landing line.';
  return 'Quill is inside. Dock (F3) at Verdant Gate to meet Krell.';
 }
 const showing=opening||lastPortTab==='krell';
 if(room==='refuge')return showing?'Stay with Quill at the landing line. He needs to see Krell in person.':'Concourse → Approach the colonel’s guard. Shear brought the scientists here for shelter.';
 if(!showing)return 'Concourse → Join the scientists and Krell. Find out who can help read the stone.';
 const line=p.mission.krellLine||0;
 if(line===4)return 'Ask Krell about the people who disappeared or the pilots who got you out.';
 if(line>=9)return 'Hasumi can get you closer to the Meridian Folio. Kade and Rook will take the request to Azure Coast.';
 if(line>=8)return 'The missing instruction is in the Meridian Folio. Find out who can open the museum case.';
 if(line===7)return 'Find out what Quill still needs to read the stone.';
 if(line>=5)return p.krellQuestion==='debt'?'Find out who helped the scientists escape.':'Find out whose names are still unaccounted for.';
 return 'Find a safe place for the stone and learn why Krell was expecting the scientists.';
}
function ferryBrief(opening=false){
 if(!opening&&lastPortTab!=='krell')return 'Concourse → Meet Lord Hasumi in the ferry bar. Ask him to trace the Meridian Folio.';
 const key=krellLines('ferry')[p.mission.krellLine||0];
 if(key==='later')return 'Return to the port. Hasumi needs time to reach his contact.';
 if(key==='memory')return 'The museum case and register page are missing. Find out who else can help.';
 if(key==='case')return 'Ask what happened to the titanium case that held the Folio.';
 return 'Stay with Kade. Hasumi knew her father and may know where the Folio went.';
}
function krellDepartureBrief(st){
 if(['refuge','archive'].includes(st.krellRoom))return verdantBrief(st.krellRoom);
 if(st.expedition==='refugeRun'&&!p.port)return krellOrders().join(' ');
 if(st.expedition==='coastRun'&&p.port&&p.krellShelter)return 'Quill and Senet have both keys to the chart room. Launch with Kade to find Hasumi at Azure Coast. Shear One will show you the way.';
 if(st.krellRoom==='relay'){
  if(krellRoom())return krellRelayBrief();
  if(mode==='approach'||flight?.autoMode==='dock'&&getE(flight.auto)?.name===st.targetName)return 'Docking at Juniper Hollow. Meet Ingrid at the ship-to-shore counter.';
  return 'Quill has the first berth. Dock (F3) at Juniper Hollow to meet Ingrid at the ship-to-shore counter.';
 }
 if(st.expedition==='fleetRun'){
  if(p.port)return (p.krellWire==='ink'?'Ingrid sent Senet’s reading.':'Ingrid sent word about the photograph.')+' Launch to meet Krell’s people at the edge of the field.';
  return krellOrders().join(' ');
 }
 if(st.expedition==='coastRun'||st.expedition==='coastLane'){
  if(p.port)return 'Launch with Kade to reach Hasumi at Azure Coast.';
  return krellOrders().join(' ');
 }
 if(st.krellRoom==='ferry'){
  if(krellRoom())return ferryBrief();
  if(p.port)return 'Launch and return to Azure Coast to meet Hasumi.';
  if(mode==='approach'||flight?.autoMode==='dock'&&getE(flight.auto)?.name===st.targetName)return 'Landing at Azure Coast. Meet Hasumi in the ferry bar.';
  return 'The harbour watch cleared both ships. Objective (N) → Dock (F3) at Azure Coast to meet Hasumi.';
 }
 if(st.expedition==='relayRun'&&!p.port)return krellOrders().join(' ');
 if(st.krellRoom==='farewell'&&krellRoom())return krellFarewellBrief();
 if(st.expedition==='iceRun'&&!p.port){
  const task=krellOrders().join(' '),s=expeditionState(),run=s.cedarFlight;
  if(!run)return task;
  if(run.heard.includes('cedarHome'))return task+' We need a working transmitter to call Krell. Quill knows a relay at Juniper Hollow.';
  if(run.heard.includes('away'))return task+' Quill found a way through the ice. We can bypass the gate.';
  if(run.heard.includes('works'))return task+' A battleship blocks the Drift-29 gate. Tobin knows a powered stretch of the unfinished line where the convoy can escape.';
  if(s.phase==='divert')return task+' No one answered the pump watch. Tobin is looking for a way around the gate.';
  if(run.heard.includes('quiet'))return task+' The pump watch usually answers Tobin. We need to see what happened to the gate line.';
  return task;
 }
 if(st.expedition!=='greyRun')return;
 if(p.port==='Glasgow Outpost')return 'Finish repairs and launch to take both scientists through the Drift-31 gate.';
 if(p.port)return 'Quill has Krell’s address. Launch to escort both scientists out of Greyhaven with Kade.';
 const task=krellOrders().join(' '),s=expeditionState();
 if(!s.examinerFlight)return task;
 // Keep a reminder in the log when a pilot comes back mid-conversation.
 // The cockpit keeps the shorter instruction and the live helm control.
 const b=s.driftBlockade;
 if(b?.heard.includes('help'))return task+' '+(p.tobinPromise==='call'?
  'Tobin made the call I asked for. The Sunday crew brought their tugs.':
  'I asked Tobin to lock up. He brought the Sunday crew to get us through instead.');
 if(b?.cleared)return task+' The outpost held. Both science boats need clearance on the same flight sheet.';
 if(b?.heard.includes('gateTerms'))return task+' The Registry has orders to stop both science boats.';
 if(s.exchangeFlight?.heard.includes('cobaltDemand'))return task+' The examiners sent our warrant ahead to Cobalt Crossing.';
 if(s.examinerFlight.heard.includes('warrant'))return task+' They have Quill’s drive signature. He and Senet need to reach Krell before the Directorate takes the stone.';
 return task+' Krell offered shelter. Quill is flying the Long Measure and Senet has the Dapple Mare.';
}
function krellRoom(){const st=step();return st?.krellRoom&&p.system===(st.system||currentDef().system)&&p.port===st.targetName?st.krellRoom:atKrellOffer()?'farewell':null}
function krellVisit(){
 if(!p.metHasumi)return null;
 const room=p.system==='Leeds'&&p.port==='Leeds'?'workshopVisit':p.system==='Tau-29'&&p.port==='Shinkaku Station'?'relayVisit':p.system==='Tau-23'&&p.port==='Cali Base'?'archiveVisit':null;
 if(room==='archiveVisit'&&p.krellVisits?.archiveVisit&&p.krellVisits?.relayVisit&&!p.krellVisits?.spoolVisit)return 'spoolVisit';
 return room&&!p.krellVisits?.[room]?room:null;
}
function krellLines(room){
 if(room==='workshopVisit')return [p.tobinPromise==='call'?'tillCalled':'tillLocked','mug','saucer'];
 if(room==='relayVisit')return ['juliet',p.krellWire==='ink'?'signedInk':'signedPhoto','parcel'];
 if(room==='spoolVisit')return ['message','latch'];
 if(room==='archiveVisit')return [...(p.krellVisits?.relayVisit?['message','latch']:[]),p.krellQuestion==='debt'?'familyCrew':'familyList','waitHere','scratch'];
 if(room==='farewell')return ['decide','address','offer','oldMan','key',p.tobinPromise==='call'?'call':'lock',p.tobinPromise==='call'?'callReply':'lockReply','back'];
 if(room==='relay')return ['counter','wire','word',p.krellWire==='ink'?'ink':'brass',p.krellWire==='ink'?'ink2':'brass2','stir'];
 if(room==='refuge')return ['mask','halt','stand','arrive','thanks','child'];
 if(room==='archive')return ['refuge','room','ask','vigil','choice',p.krellQuestion==='debt'?'debt':'names',p.krellQuestion==='debt'?'crew':'list','book','agent','go','together'];
 return ['ticket','reply','case','memory','later'];
}
function showKrellRoom(visit=false){
 const room=visit?krellVisit():krellRoom();if(!room)return;
 const d=krellRooms[room],keys=krellLines(room),i=visit?p.krellVisitLines?.[room]||0:p.mission?.krellLine??p.krellBookmark??0,key=keys[i],[actor,line]=krellTalk[key==='offer'&&p.krellDeferred?'reoffer':key];

 const act=(label,id,primary=false)=>button(label,'krell:'+id,primary?'act primary':'act');
 let buttons=act(i+1===keys.length?'Return to the port':'Continue','next',true);
 if(key==='offer')buttons=act('Fly with Kade','sign',true)+act('Finish business here','later');
 if(key==='key')buttons=act('Ask him to close the shop','lock',true)+act('Ask him to call the tug crews','call');
 if(key==='word')buttons=act('Use Quill’s photograph','brass',true)+act('Use Senet’s field reading','ink');
 if(key==='stir'&&!p.juniperReceipt&&ship().repairCapacity>p.bats){
  const count=ship().repairCapacity-p.bats;
  buttons=act('Collect '+count+(count===1?' shield battery':' shield batteries')+' and return to port','next',true);
 }
 if(key==='choice')buttons=act('Ask about the missing people','names',true)+act('Ask about the pilots who helped','debt');
 const caption=actor==='Bartender'?'Ingrid · Relay operator':actor;
 // Kade and Quill are still at the counter through the offer, including
 // when Rook returns from errands. Cut to Tobin only when Rook turns to him.
 const reunion=room==='farewell'&&['decide','address','offer'].includes(key);
 // Keep the landing guard in frame until Krell reaches the line. The
 // saved dialogue key determines which side of the handoff we resume.
 const guard=room==='refuge'&&['mask','halt','stand'].includes(key);
 const seal=room==='ferry'&&['case','memory','later'].includes(key);
 const shot=reunion?{...d,art:'quill-reunion',title:'Krell’s address'}:
  guard?{...d,art:'krell-guard'}:seal?{...d,art:'hasumi-seal'}:d;
 const note=room==='farewell'?krellFarewellBrief(true):room==='relay'?krellRelayBrief(true):
  room==='ferry'?ferryBrief(true):['refuge','archive'].includes(room)?verdantBrief(room,true):'';
 const desk=d.art==='krell-chart-room'&&chartDeskCue(key);
 if(d.art==='krell-chart-room')for(const art of chartDeskArt)Art.cache(art);
 showPortDialogue(visit?'krellVisit':'krell',desk?{...shot,desk,key}:shot,[actor,line],buttons,0,caption,null,note);
}
// Arrival can interrupt the last calls on approach. Play them in order
// from the flight log without presenting them as speech in the room.
function showApproachRecording(tab,room,talk,index,count,offset=0,extra=''){
 const caption='Flight log · Recorded on approach · '+(index+1)+' of '+count+' · '+talk[0];
 const next=index+1<count?'Next transmission':'Close the flight log';
 showPortDialogue(tab,room,talk,button(next,tab+':next','act primary')+extra,offset,caption);
}
function showPortDialogue(tab,d,[actor,line],buttons,offset=0,caption=actor,inspection=null,note=''){
 $('#toast').classList.remove('show');mode='station';page='station';lastPortTab=tab;
 if(d.desk)openChartDesk(d.desk,d.key);
 else{chartShot=null;setStoryBackdrop(d.art,d);frameStorySpeaker(d.art,actor)}
 const layout=d.layout||(tab==='yard'||d.art==='brass-spire-pegs'||d.art==='arch-supper-chart'||d.art==='arch-bar-chart'?'story-illustration slate-counter'+(inspection?' slate-pass':''):
  d.art==='juniper-radio'?'story-illustration juniper-counter':
  ['krell-guard','krell-hangar','krell-chart-room'].includes(d.art)?'story-illustration verdant-room':
  ['hasumi-ferry','hasumi-seal'].includes(d.art)?'story-illustration hasumi-room':
  d.art==='quill-reunion'||d.art==='tobin-workshop'?'story-illustration':
  d.paper?'address-reading':inspection?'golden-inspection':'');
 ui.className=layout?'hearth-meeting '+layout:'hearth-meeting';
 ui.innerHTML='<header class="hearth-top'+(note?' hearth-brief':'')+'"><div><span class="eyebrow">'+d.place+'</span><h1>'+d.title+'</h1>'+(note?'<p>'+esc(note)+'</p>':'')+'</div><nav>'+button('Flight menu','pause','smallBtn')+'</nav></header>'+(d.paper||'')+(inspection?modelViewerControls(inspection.label):'')+'<section class="hearth-dialogue"><span class="eyebrow">'+esc(caption)+'</span><p>'+esc(line)+'</p><div class="actions">'+buttons+'</div></section>';
 if(inspection)frameFieldObject(inspection.entry,inspection.heading,1);
 ensurePadFocus();if(offset!==null)AudioDeck.speak(line,actor,offset);save();
}
function krellRoomAction(action){
 const visit=lastPortTab==='krellVisit',room=visit?krellVisit():krellRoom();if(!room||mode!=='station'||!visit&&lastPortTab!=='krell')return;
 const keys=krellLines(room),m=p.mission,i=visit?p.krellVisitLines?.[room]||0:m?.krellLine??p.krellBookmark??0,key=keys[i];
 if(key==='offer'){
  if(action==='later'){p.krellDeferred=true;p.krellBookmark=i;AudioDeck.stopVoice();stationPage('concourse');save();return}
  if(action==='sign'&&!m)startMission('story',6,{signed:true});return;
 }
 const options={key:['tobinPromise','lock','call'],word:['krellWire','brass','ink'],choice:['krellQuestion','names','debt']};
 if(options[key]){const [field,a,b]=options[key];if(action!==a&&action!==b)return;p[field]=action}
 else if(action!=='next')return;
 if(visit){
  if(i+1<keys.length){(p.krellVisitLines??={})[room]=i+1;showKrellRoom(true);return}
  if(p.krellVisitLines)delete p.krellVisitLines[room];(p.krellVisits??={})[room]=true;
  if(room==='archiveVisit'&&p.krellVisits.relayVisit)p.krellVisits.spoolVisit=true;
  log(({spoolVisit:'Verdant Gate · Rowan played his father’s last message.',workshopVisit:'Greyhaven · Rook and Tobin put the new cup on the second shelf.',relayVisit:'Juniper Hollow · Ingrid sent Quill his father’s recording.',archiveVisit:'Verdant Gate · Senet signed the last letter to the missing surveyors’ families.'})[room]);
  AudioDeck.stopVoice();stationPage('concourse');save();return;
 }
 if(i+1<keys.length){if(m)m.krellLine=i+1;else p.krellBookmark=i+1;showKrellRoom();return}
 delete m.krellLine;AudioDeck.stopVoice();
 if(room==='relay'){
  if(!p.juniperReceipt){
   const added=Math.max(0,ship().repairCapacity-(p.bats||0));
   p.juniperReceipt={batteries:added};
   if(added){
    p.bats=ship().repairCapacity;
    log('Juniper Hollow · Kade brought '+added+(added===1?' shield battery':' shield batteries')+' down to the ship.');
   }
  }
  if(p.bellPost&&!p.bellPost.forwarded){
   p.bellPost.forwarded=true;
   log('Juniper Hollow · Ingrid put the replies from Bellwether under the counter for me.');
  }
 }
 if(room==='archive'){p.krellShelter=true;log('Verdant Gate · Krell gave the scientists both keys to the chart room.')}
 if(room==='ferry'){
  p.metHasumi=true;p.hasumiWorth=pilotWorth()+(m.legacyReward??currentDef().reward);p.rank=Math.max(13,p.rank);
  log('Azure Coast · Someone used Governor Takase’s seal to take the Folio case. The register page is gone. Hasumi will ask his contact.');
 }
 progressStage();stationPage('concourse');save();
}
function routeToKrellOffer(){
 p.krellCourse=true;const path=systemPath(p.system,'Leeds');learnPassagePath(path);p.knownSystems=[...new Set([...(p.knownSystems||[]),...path])];routeEnd=p.system==='Leeds'?null:'Leeds';
 const e=routeTarget()||laneRoutePort('Leeds');if(e)focusId=objectiveId=e.id;notify('Meet Kade in Tobin’s shop on Greyhaven.');save();
}

const krellPortals={greyRun:['gate','Tau-31'],iceRun:['hole','Tau-29'],fleetRun:['hole','Tau-23'],coastRun:['hole','Kyushu']};
const krellLanes={greyRun:['Leeds → Stokes Mining Station','Stokes Mining Station → gate:Tau-31'],iceRun:['gate:Leeds → Holman Outpost','Holman Outpost → gate:Tau-23'],coastLane:['hole:Tau-23 → Kyushu']};
const krellFleetFix=[19500,580,22100],krellRally=[26200,260,18500],krellIceRally=[-26000,540,29200];
function krellSector(){
 if(p.system==='Kyushu'&&p.azureSurvey){placeAzureSurvey();return}
 if(p.system==='Tau-23'&&p.verdantSurvey){placeVerdantSurvey();return}
 if(p.system==='Tau-29'&&p.hollowSurvey){placeHollowSurvey();return}
 if(p.system==='Tau-31'&&p.cedarSurvey){placeCedarSurvey();return}
 const layouts={
 Leeds:{'Stokes Mining Station':[20600,460,-17200],'gate:Tau-31':[48400,760,-42000]},
 'Tau-31':{'gate:Leeds':[-38800,340,-17900],'Holman Outpost':[-3500,500,-3400],'gate:Tau-29':[37400,420,12000],'gate:Tau-23':[-28700,420,23000],'hole:Tau-29':[-27300,300,33000]},
 'Tau-29':{'hole:Tau-31':[-28500,300,-21500],'Shinkaku Station':[-8400,180,-11600],'hole:Tau-23':[36700,910,31600]},
 'Tau-23':{'hole:Tau-29':[24200,440,-19700],'Cali Base':[5800,120,-11900],'hole:Kyushu':[-28500,670,15000]},
 Kyushu:{'hole:Tau-23':[-36100,520,25100]}
 };
 for(const [name,pos] of Object.entries(layouts[p.system]||{})){const e=laneRoutePort(name);if(e)e.pos=pos.slice()}
}
function krellPortal(){const dest=krellPortals[expeditionLeg()];return dest&&expeditionPortal(...dest)}
function krellPort(){const name=({relayRun:'Shinkaku Station',refugeRun:'Cali Base',coastLane:'Kyushu'})[expeditionLeg()];return name&&laneRoutePort(name)}
function krellLane(){
 const s=expeditionState(),index=({firstLane:0,secondLane:1,start:0,divert:1})[s.phase];
 if(s.azureFlight)return azureEntry(s);
 if(s.cedarFlight&&(s.phase==='start'&&!s.cedarFlight.laneOpen||s.phase==='divert'&&!s.cedarFlight.constructionOpen))return null;
 if(s.leg==='greyRun'&&!['firstLane','secondLane'].includes(s.phase))return null;
 return index===undefined?null:escapeLane(krellLanes[s.leg]?.[index],s.section);
}
function krellEntry(){
 const s=expeditionState();
 if(s.leg==='greyRun'){
  const home=laneRoutePort('Leeds');
  if(!s.origin||dist(s.origin,home.pos)<home.r){
   const frame=berthFrame(home);s.origin=V.add(frame.exit,V.mul(frame.axis,220));
  }
  return s.origin;
 }
 if(s.origin)return s.origin;
 const origin=({iceRun:expeditionPortal('gate','Leeds'),relayRun:expeditionPortal('hole','Tau-31'),fleetRun:laneRoutePort('Shinkaku Station'),refugeRun:expeditionPortal('hole','Tau-29'),coastRun:laneRoutePort('Cali Base'),coastLane:expeditionPortal('hole','Tau-23')})[s.leg];
 const point=origin?.pos||flight.pos;
 return s.origin=dist(flight.pos,point)<2400?flight.pos.slice():V.add(point,[150,110,225]);
}
function krellActor(role,name,model,center,offset,hull,enemy=false,detail={}){
 if(!enemy&&p.mission.krellLost?.includes(role))return;
 return expeditionActor(role,name,model,V.add(center,offset),hull,enemy,{...detail,health:(enemy?null:p.mission.expeditionHull?.[role])??detail.health??hull});
}
function krellWing(prefix,n,center,cloak=0){
 for(let i=0;i<n;i++)krellActor(prefix+i,'Directorate '+(prefix==='agent'?'examiner ':'interceptor ')+(i+1),15,center,[(i%3-1)*165,50+60*(i%2),140+(i%5)*83],138,true,{cloak,passSlot:i});
}
function krellHeavy(role,name,position,kind){
 const gunboat=kind==='gunboat',flag=kind==='flag';
 return krellActor(role,name,flag?36:35,position,[0,0,0],flag?1600:gunboat?410:820,true,{gunboat,escapeBattery:!gunboat,blockadeFoe:true,krellFlag:flag,capital:true,scale:flag?30:gunboat?12:20,r:flag?74:gunboat?26:47,gunIndex:reliefGunIndex(true),cloak:expeditionLeg()==='greyRun'?0:1});
}
function krellTobin(center){
 return krellActor('tobin','Tobin · Sunday Best',42,center,[160,60,-190],660,false,{hullIndex:U.ships.findIndex(h=>h.model===42),gunIndex:U.guns.findIndex(g=>g.name==='Towline Arc')});
}
function krellTugs(center){
 krellTobin(center);
 for(let i=0;i<3;i++)krellActor('tug'+i,'Greyhaven tug watch '+(i+1),8,center,[210-i*160,90,-240-i*36],280);
}
function krellShear(center){
 for(let i=0;i<5;i++)krellActor('shear'+i,i?'Shear '+(i+1):'Shear One',22,center,[i*115-230,85,-110-80*(i%2)],450,false,{passSlot:i,gunIndex:U.guns.findIndex(g=>g.name==='Shear Repeater')});
}
function buildKrellFlight(){
 const s=expeditionState(),leg=s.leg,phase=s.phase,start=krellEntry(),at=s.contact||start;
 if(s.fieldDeparture){
  buildFieldParty(s);
  if(!['rally','open'].includes(phase))buildSundialScreen(s);
  if(s.fieldDeparture.shear)buildFieldShear(s);
  return krellObjective();
 }
 const departure=s.examinerFlight;
 krellActor('kade','Nami Kade',6,departure?[12864,0,35593]:start,departure?[0,0,0]:[74,40,92],700);
 if(!['coastRun','coastLane'].includes(leg)){
  krellActor('quill','Quill · Long Measure',41,departure?[12823,-34,35572]:start,departure?[0,0,0]:[-110,35,-155],950,false,{r:17,scale:4.4,hullIndex:U.ships.findIndex(h=>h.model===41)});
  krellActor('senet','Senet · Dapple Mare',10,departure?[12832,-10,35638]:start,departure?[0,0,0]:[118,18,-105],850,false,{r:15,scale:4.5});
 }
 if(leg==='greyRun'){
  if(phase==='start'&&!departure){
   const home=laneRoutePort('Leeds');
   for(const e of expeditionShips())if(dist(e.pos,home.pos)<home.r+e.r){
    const side=e.expeditionRole==='quill'?-120:e.expeditionRole==='senet'?120:0;
    e.pos=V.add(start,[side,45,-100]);e.vel=[0,0,0];
   }
  }
  if(departure&&['start','challenge','agents'].includes(phase)){
   const wing=surveyFormation([14297,100,31190],[.206917,0,.978359,0],(x,y,z)=>[x,y,z]);
   for(let i=0;i<2;i++){
    const pos=wing.position(i?[-45,0,14]:[0,0,0]);
    krellActor('agent'+i,'Directorate examiner '+(i+1),15,pos,[0,0,0],138,true,{greyhavenExaminer:true,cloak:phase==='start'?1:0,yaw:wing.yaw,passSlot:i,krellLeaving:!!s.withdraw});
   }
  }else if(['agents','challenge'].includes(phase))krellWing('agent',2,at);
  if(s.exchangeFlight?.spawned&&['firstLane','pit'].includes(phase))buildCobaltWing(s.exchangeFlight);
  else if(phase==='pit'&&!s.exchangeFlight)krellWing('exchange',4,at);
  if(s.driftBlockade&&['secondLane','blockade','open'].includes(phase))buildDriftBlockade(s);
  else if(['blockade','open'].includes(phase)){
   krellHeavy('cruiser','IDS Registry',V.add(at,[50,65,170]),'cruiser');krellWing('gateWing',6,at);
   if(s.relief)krellTugs(V.add(at,[25,80,-280]));
  }
 }else if(leg==='iceRun'){
  krellTugs(start);
  if(s.cedarFlight){buildCedarFleet(s);return krellObjective()}
  if(['divert','rearguard'].includes(phase)&&s.wall){
   krellHeavy('wall','IDS Fallow',s.wall,'flag');
   for(let i=0;i<2;i++)krellHeavy('wallGun'+i,'Fallow picket '+(i+1),V.add(s.wall,[i?270:-270,50,130]),'gunboat');
   krellWing('wallWing',5,s.wall,1);
  }
  if(phase==='rearguard')for(let i=0;i<2;i++)krellHeavy('rearGun'+i,'Construction lane gunboat '+(i+1),V.add(at,[i?260:-180,60,260]),'gunboat');
 }else if(leg==='relayRun'||leg==='fleetRun'&&phase==='start'){
  krellTobin(start);
  const run=s.hollowFlight,quill=expeditionShip('quill');
  if(run&&quill){
   if(run.docked)quill.docked=true;
   else if(run.berth&&!quill.npcPort)quill.npcPort={...run.berth,port:krellPort().id,ticket:++portQueueTicket};
  }
 }
 else if(leg==='fleetRun'&&['fleet','rally','open'].includes(phase)){
  if(phase==='fleet'){
   krellHeavy('sundial','IDS Sundial',V.add(at,[0,100,450]),'flag');
   krellHeavy('cruiser','Sundial escort cruiser',V.add(at,[420,40,320]),'cruiser');
   for(let i=0;i<2;i++)krellHeavy('patrolGun'+i,'Survey interdiction boat '+(i+1),V.add(at,[i?350:-330,-40,90]),'gunboat');
   krellWing('outerWing',6,at,1);
  }
  krellShear(V.add(at,[100,-80,-350]));
 }else if(s.verdantApproach)buildVerdantScreen(s,start);
 else if(leg==='refugeRun'||leg==='coastRun'){
  krellActor('shear0','Shear One',22,start,[80,50,140],450);
  if(phase==='patrol')buildCoastPatrol(s);
 }
 return krellObjective();
}
function krellObjective(){
 const s=expeditionState(),phase=s.phase,leg=s.leg;
 if(s.driftBlockade?.cleared&&phase==='blockade')return krellPortal();
 if(phase==='open')return krellPortal();
 if(s.fieldDeparture&&phase==='start')return fieldObjective(s);
 if(s.azureFlight)return azureObjective(s);
 if(s.verdantApproach&&!s.verdantApproach.marked||s.coastGuide&&!s.coastGuide.course)return expeditionShip('shear0');
 if(s.hollowFlight&&!s.hollowFlight.marked)return expeditionShip('kade');
 if(leg==='greyRun'){
  if(s.examinerFlight&&(phase==='start'||phase==='challenge'||s.withdraw&&phase==='agents'))return expeditionShip('kade');
  if(phase==='start'){
   const home=laneRoutePort('Leeds'),fix=V.add(chartOrigin(home),[1700,240,-1650]);
   // On the older 3 km globe this fix lay under the surface. Use the outer
   // side of its original ring so an in-progress save can still meet the agents.
   const frame=berthFrame(home),clear=dist(fix,home.pos)>home.r+250;
   return expeditionMark('Greyhaven departure beacon',clear?fix:mountToWorld([1700,240,1650],frame.exit,frame.basis,1));
  }
  if(phase==='firstLane'||phase==='secondLane')return krellLane();
  if(phase==='pit'&&s.exchangeFlight&&(!s.exchangeFlight.engaged||s.exchangeFlight.escapeAge!=null))return laneRoutePort('Stokes Mining Station');
  return expeditionShip('cruiser')||expeditionHostiles().find(e=>!e.krellLeaving)||expeditionShip('kade');
 }
 if(leg==='iceRun'){
  const hold=s.cedarFlight&&cedarObjective(s);if(hold)return hold;
  if(phase==='start'||phase==='divert')return krellLane();
  if(phase==='approach')return expeditionMark('Drift-29 gate approach',p.cedarSurvey?gridRing(['Holman Outpost → gate:Tau-29',0]).pos:V.mix(laneRoutePort('Holman Outpost').pos,expeditionPortal('gate','Tau-29').pos,.23));
  if(phase==='rearguard')return expeditionShip('rearGun0')||expeditionShip('rearGun1')||expeditionShip('tobin');
  return expeditionMark('Ice field rendezvous',cedarRallyPoint());
 }
 if(leg==='fleetRun'){
  if(phase==='start')return expeditionMark('Juniper methane field',V.mix(laneRoutePort('Shinkaku Station').pos,hollowFleetFix(),.52));
  if(phase==='clearing')return expeditionMark('Shear flight contact',hollowFleetFix());
  if(phase==='fleet')return expeditionShip('sundial')||expeditionHostiles()[0]||expeditionShip('shear0');
  return expeditionMark('Shear survey fix',hollowRallyFix());
 }
 if(leg==='coastRun')return phase==='patrol'&&(s.coastGuide?.patrol?.sighted?expeditionHostiles()[0]:expeditionShip('kade'))||krellPortal();
 if(leg==='coastLane')return krellLane()||krellPort();
 return krellPort();
}
function krellDepartShip(e){
 const s=expeditionState();if(!s.lost.includes(e.expeditionRole))s.lost.push(e.expeditionRole);
 delete s.ships[e.expeditionRole];e.dead=true;
}
function krellPhase(name,point){
 const s=expeditionState();if(point)s.contact=point.slice();s.section=0;expeditionPhase(name);
}
function krellArrived(point,range){
 return dist(flight.pos,point)<range&&['quill','senet'].every(role=>{const ship=expeditionShip(role);return ship&&dist(ship.pos,point)<range+780});
}
function finishKrellApproach(port,run){
 // Clearance can arrive while Dock is still flying to the berth, before
 // the ship joins the queue. Advancing the objective clears its helm target.
 const waiting=run.waiting,inbound=flight.auto===port.id&&flight.autoMode==='dock';
 delete run.waiting;finishExpeditionLeg();
 if(waiting)maneuver('dock',port);
 else if(inbound)flight.auto=port.id;
}
function exitKrellLane(e){
 const s=expeditionState();if(e!==krellLane())return false;
 if(s.azureFlight){s.route++;selectExpedition();save();return true}
 if(s.leg==='iceRun'&&s.phase==='divert'){interruptKrellLane(e);return true}
 s.section++;if(krellLane()){selectExpedition();save();return true}
 if(s.leg==='greyRun'){
  if(s.phase==='firstLane'){
   if(!s.exchangeFlight)queueExpedition('stokesCall');
   krellPhase('pit',getE(e.mate).pos);
  }
  else{if(!s.driftBlockade)queueExpedition('cruiser');krellPhase('blockade',V.add(krellPortal().pos,[80,180,-380]))}
 }else if(s.leg==='iceRun'){if(!s.cedarFlight)queueExpedition('ready','quiet');krellPhase('approach')}
 else if(s.leg==='coastLane'){finishExpeditionLeg()}
 return true;
}
function interruptKrellLane(e){
 const s=expeditionState(),far=getE(e.mate);
 s.breakPoint=flight.pos.slice();
 for(const a of expeditionShips().filter(e=>!e.expeditionFoe&&e.expeditionRole!=='quill'&&e.expeditionRole!=='senet')){
  // Each escort coasts out at its own position on the disrupted lane.
  if(a.npcLane){const pose=npcLanePose(a.npcLane,a.npcLane.age);a.pos=pose.pos;a.vel=pose.vel;delete a.npcLane}
  delete a.pendingLane;
 }
 s.exitFix=far.pos.slice();e.disabledUntil=simTime+35;far.disabledUntil=e.disabledUntil;
 // The civilian pilots are past the break and can coast out of the field.
 for(const a of [expeditionShip('quill'),expeditionShip('senet')])if(a){delete a.pendingLane;delete a.npcLane}
 releaseDisruptedLane();if(s.cedarFlight)queueFlightOrders(s.cedarFlight,'cedarBreak','split','cedarGuns','guard','cedarEscort','cedarRefuse');else queueExpedition('split','guard');krellPhase('rearguard',s.breakPoint);
}
function krellCloakExit(prefix){
 const s=expeditionState(),group=expeditionHostiles().filter(e=>e.expeditionRole.startsWith(prefix));
 if(!s.withdraw){s.withdraw=true;s.withdrawAt=s.age;save()}
 for(const e of group)e.krellLeaving=true;
 return !group.length;
}
// Kade leads the two transports away from the ring. The pilots' last words
// release the weapons and lane orders, including when a transmission resumes.
const greyhavenExaminerFix=[14392,100,30957];
function updateExaminerFlight(s){
 const run=s.examinerFlight,kade=expeditionShip('kade'),lead=expeditionShip('agent0');
 if(s.phase==='start'){
  if(!run.launched&&kade&&!flight.sequence&&!transit){run.launched=true;maneuver('formation',kade);save()}
  queueFlightOrders(run,'launch','roof','trace','stokes');
  if(kade&&lead&&dist(kade.pos,lead.pos)<=350){
   queueFlightOrders(run,'signal','agents','refuse','warrant');krellPhase('challenge',lead.pos);
  }
 }else if(s.phase==='challenge'&&run.heard.includes('warrant')){
  if(examinerCameraActive()&&renderer.cam)flight.broadcastReturn={age:0,started:simTime,cam:renderer.cam};
  if(flight.autoMode==='formation'&&getE(flight.auto)===kade)manualFlight();
  krellPhase('agents');
 }else if(s.phase==='agents'&&s.withdraw){
  queueFlightOrders(run,'run','wake','laneClear');
  if(run.heard.includes('laneClear')&&!expeditionHostiles().length){delete s.withdraw;krellPhase('firstLane')}
 }
 playFlightOrders(run,krellTalk,examinerClipSeconds);
}
function examinerCameraActive(){return flight?.launchFeed==='Greyhaven'&&examinerFeedAvailable()}
function examinerFeedAvailable(){
 const s=p?.mission?.expeditionState;
 return !!(s?.examinerFlight?.launched&&!s.examinerFlight.manualCamera&&p.mission.system===p.system&&['start','challenge'].includes(s.phase));
}
function examinerCamera(chase){
 const s=expeditionState(),lead=expeditionShip('kade'),quill=expeditionShip('quill'),one=expeditionShip('agent0'),two=expeditionShip('agent1');
 if(!lead||!quill||!one||!two)return chase;
 const course=V.unit(V.sub(greyhavenExaminerFix,[12864,0,35593])),side=V.unit(V.cross([0,1,0],course));
 const aspect=renderer.canvas.clientWidth/Math.max(1,renderer.canvas.clientHeight)||1.6;
 const distance=1/Math.min(1,aspect);
 const aim=V.mix(quill.pos,lead.pos,.36);
 const outer=lookAt(V.add(aim,V.add(V.mul(side,145*distance),[0,29,0])),aim,.86);
 const shoulder=lookAt(V.add(lead.pos,V.add(V.mul(course,-31*distance),V.add(V.mul(side,13),[0,7,0]))),V.add(lead.pos,V.mul(course,44)),.88);
 if(s.phase==='start'){
  const formation=blendCamera(outer,shoulder,smoothStep(clamp((s.age-15)/2.2,0,1)));
  return blendCamera(chase,formation,smoothStep(clamp(s.age/1.5,0,1)));
 }
 const center=V.mix(one.pos,two.pos,.5);
 const eye=V.add(center,V.add(V.mul(course,-72*distance),V.add(V.mul(side,26),[0,14,0])));
 return blendCamera(shoulder,lookAt(eye,center,.70),smoothStep(clamp(s.age/1.9,0,1)));
}
function moveExaminerFlight(e,s,dt){
 const role=e.expeditionRole;
 if(e.greyhavenExaminer){
  if(s.withdraw){
   const elapsed=s.age-s.withdrawAt;e.krellLeaving=true;e.cloak=clamp(elapsed/2,0,1);
   steerPatrol(e,[0,0,0],215,dt);
   if(elapsed>=5){krellDepartShip(e);selectExpedition();save()}return true;
  }
  if(s.phase==='agents')return false;
  e.cloak=s.phase==='start'?1:clamp(1-s.age/1.7,0,1);e.vel=[0,0,0];return true;
 }
 if(!['start','challenge'].includes(s.phase))return false;
 const kade=expeditionShip('kade');
 if(role==='kade'){steerPatrol(e,greyhavenExaminerFix,s.phase==='challenge'?23:s.age<15?23:400,dt);return true}
 if(kade&&(role==='quill'||role==='senet')){
  followWingSlot(e,dt,role==='quill'?[-45,-34,-65]:[45,-10,-50],kade);return true;
 }
 return false;
}
const examinerClipSeconds={launch:5.76,roof:7.12,trace:6.72,stokes:9.28,signal:5.12,agents:7.44,refuse:3.68,warrant:8.56,run:4.8,wake:5.12,laneClear:5.76};
function buildCobaltWing(run){
 const formation=surveyFormation([37779,-275,-29685],[-.032600,.003300,.999200,.023100],(x,y,z)=>[x,y,z]);
 const offsets=[[0,0,0],[-45,0,14],[45,0,14],[0,0,55]];
 for(const [i,offset] of offsets.entries()){
  krellActor('exchange'+i,'Directorate interceptor '+(i+1),15,formation.position(offset),[0,0,0],138,true,
   {cobaltInterceptor:true,yaw:formation.yaw,pitch:formation.pitch,passSlot:i,krellLeaving:run.escapeAge!=null});
 }
}
function updateCobaltFlight(s,dt){
 const run=s.exchangeFlight,station=laneRoutePort('Stokes Mining Station');
 if(run.riding&&!run.spawned&&dist(flight.pos,station.pos)<=10000){
  run.spawned=true;buildCobaltWing(run);save();
 }
 if(run.escapeAge!=null)run.escapeAge+=dt;
 if(run.arrived&&!run.engaged&&run.heard.includes('cobaltCover')){
  run.engaged=true;selectExpedition();save();
 }
 if(s.phase==='pit'&&run.escapeAge>=5&&run.heard.includes('gate')&&!expeditionHostiles().some(e=>e.cobaltInterceptor)){
  krellPhase('secondLane');
  s.driftCheckpoint=JSON.parse(JSON.stringify(p));save();return;
 }
 playFlightOrders(run,krellTalk,cobaltClipSeconds);
}
function repairKrellConvoy(){
 for(const role of ['kade','senet','quill','tobin','shear0']){
  const ship=expeditionShip(role);if(ship)ship.health=Math.min(ship.maxHealth,ship.health+.75*ship.maxHealth);
 }
}
function cobaltLoss(s){
 const run=s.exchangeFlight;if(!run||run.escapeAge!=null)return;
 if(++run.losses===1){queueFlightOrders(run,'cobaltOne','cobaltCrew');return}
 run.escapeAge=0;repairKrellConvoy();
 // Rapid kills can overtake the radio. A tactical call that has not yet
 // started should not report three fighters turning after both survivors flee.
 const outdated=['cobaltCover','stokesCall','cobaltOne'];
 run.calls=run.calls.filter(key=>!outdated.includes(key)||radio?.orderBook===run&&radio.flightOrder===key);
 for(const e of expeditionHostiles().filter(a=>a.cobaltInterceptor)){
  delete e.npcLane;
  e.krellLeaving=true;
 }
 queueFlightOrders(run,'cloaked','cobaltGone','cobaltExit','gate');
 selectExpedition();
}
function moveCobaltInterceptor(e,s,dt){
 const run=s.exchangeFlight,role=e.expeditionRole;
 if(run.escapeAge!=null){
  e.cloak=clamp(run.escapeAge/2,0,1);steerPatrol(e,[0,0,0],215,dt);
  if(run.escapeAge>=5){krellDepartShip(e);selectExpedition();save()}return true;
 }
 const joined=run.passage[role];
 if(joined==='clear'){
  const victim=expeditionVictim(e)||flight;
  if(dist(e.pos,victim.pos)>900){steerPatrol(e,victim.pos,390,dt);return true}
  return false;
 }
 const entry=gridRing([krellLanes.greyRun[1],1]),exit=gridRing([krellLanes.greyRun[1],0]);
 if(joined==='lane'&&e.npcLane)updateNpcLane(e,dt);
 else if(!joined&&dist(e.pos,entry.pos)>65){steerPatrol(e,entry.pos,390,dt);return true}
 else if(!joined&&startNpcLane(e,entry,exit)){run.passage[role]='lane';return true}
 if(e.npcLane)return true;
 run.passage[role]='approach';
 // If a relay was disrupted, finish the approach under engine power.
 if(dist(e.pos,exit.pos)>160){steerPatrol(e,exit.pos,390,dt);return true}
 run.passage[role]='clear';
 if(!run.arrived){
  run.arrived=true;queueFlightOrders(run,'cobaltDemand','cobaltWatch','cobaltCover','stokesCall','cobaltBerths');selectExpedition();
 }
 save();return true;
}
const cobaltClipSeconds={cobaltLedger:7.12,cobaltName:3.6,cobaltStamp:7.44,cobaltGlass:4.72,cobaltWindow:5.76,cobaltDemand:7.36,cobaltWatch:5.68,cobaltCover:5.2,cobaltBerths:6.48,cobaltOne:3.52,cobaltCrew:4.72,cobaltGone:7.04,cobaltExit:5.2,cloaked:8.4,gate:4.64,stokesCall:6.08};
function updateKrellFlight(dt){
 const s=expeditionState();s.age+=dt;speakExpedition();
 const phase=s.phase,leg=s.leg;
 if(s.fieldDeparture&&phase==='start'){updateFieldDeparture(s);return}
 if(s.fieldDeparture){fieldFight(s,dt);return}
 if(s.azureFlight){updateAzureFlight(s);return}
 if(s.verdantApproach){updateVerdantApproach(s);return}
 if(s.coastGuide){updateCoastDeparture(s);return}
 if(s.hollowFlight){updateHollowApproach(s);return}
 if(leg==='greyRun'){
  if(s.examinerFlight&&['start','challenge','agents'].includes(phase)){updateExaminerFlight(s);return}
  if(s.driftBlockade&&['secondLane','blockade','open'].includes(phase)){updateDriftBlockade(s,dt);return}
  if(s.exchangeFlight&&['firstLane','pit'].includes(phase)){updateCobaltFlight(s,dt);return}
  if(phase==='start'){
   queueExpedition('launch','trace','stokes');const beacon=krellObjective();if(krellArrived(beacon.pos,480)){queueExpedition('agents','refuse');krellPhase('challenge',V.add(beacon.pos,[0,100,-360]))}
  }else if(phase==='challenge'&&s.age>12)krellPhase('agents');
  else if(phase==='agents'&&expeditionHostiles().length<=1&&krellCloakExit('agent')){delete s.withdraw;queueExpedition('run');krellPhase('firstLane')}
  else if(phase==='pit'&&expeditionHostiles().length<=2&&krellCloakExit('exchange')){delete s.withdraw;queueExpedition('cloaked','gate');krellPhase('secondLane')}
  else if(phase==='blockade'){
   if(!s.relief&&s.age>8){s.relief=true;buildExpedition();queueExpedition('help',p.tobinPromise==='call'?'helpCall':'helpLock','flank');save()}
   if(s.relief&&!expeditionHostiles().length){queueExpedition('clean');krellPhase('open')}
  }
 }else if(leg==='iceRun'){
  if(s.cedarFlight){updateCedarFlight(s,dt);return}
  if(phase==='start')queueExpedition('cold','course');
  if(phase==='approach'&&dist(flight.pos,krellObjective().pos)<760){
   s.wall=V.add(krellObjective().pos,[0,160,250]);queueExpedition('wall','works');krellPhase('divert');
  }else if(phase==='rearguard'){
   const civilians=[expeditionShip('quill'),expeditionShip('senet')];
   if(s.lost.some(r=>r.startsWith('rearGun'))&&civilians.every(a=>a&&dist(a.pos,s.breakPoint)>2300)){
    for(const e of expeditionHostiles())krellDepartShip(e);
    queueExpedition('away');krellPhase('rally');
   }
  }else if(phase==='rally'&&krellArrived(cedarRallyPoint(),520)){queueExpedition('proud');krellPhase('open')}
 }else if(leg==='fleetRun'){
  if(phase==='start'){
   queueExpedition('sail','bye','farewellCrew','cover');if(krellArrived(krellObjective().pos,900))krellPhase('clearing');
  }else if(phase==='clearing'){if(krellArrived(hollowFleetFix(),1200)){queueExpedition('fleet','shear');krellPhase('fleet',hollowFleetFix())}
  }else if(phase==='fleet'){
   shearBroadside(s,dt);
   if(!expeditionHostiles().length){queueExpedition('meet','pocket');krellPhase('rally')}
  }
  else if(phase==='rally'&&krellArrived(hollowRallyFix(),540))krellPhase('open');
 }else if(leg==='coastRun'){
  queueExpedition('guide');if(s.age>8&&phase==='start'){queueExpedition('callBack');krellPhase('open')}
 }else if(leg==='coastLane')queueExpedition('coast');
 else{
  queueExpedition(leg==='relayRun'?'station':'hail');const port=krellPort();
  if(krellArrived(port.pos,port.r+850))finishExpeditionLeg();
 }
}
function shearCameraActive(){
 const s=p?.mission?.expeditionState;
 return !!(s?.leg==='fleetRun'&&s.phase==='fleet'&&(s.fieldDeparture?!s.fieldDeparture.battle:s.age<9)&&!s.manualCamera&&p.mission.system===p.system&&expeditionShip('sundial'));
}
function shearCamera(chase){
 const s=expeditionState(),flag=expeditionShip('sundial'),t=clamp(s.age/9,0,1);
 if(s.fieldDeparture)return sundialCamera(s,chase);
 const eye=V.add(flag.pos,[-236+22*t,89+18*t,-92+34*t]),aim=V.add(flag.pos,[35,-6,-38]);
 return blendCamera(chase,lookAt(eye,aim,.93),smoothStep(clamp(s.age/1.8,0,1))*smoothStep(clamp((9-s.age)/1.8,0,1)));
}
function shearBroadside(s,dt){
 const flag=expeditionShip('sundial');s.salvo??={};
 if(flag)for(let i=0;i<5;i++){
  const key='shear'+i,ship=expeditionShip(key);
  if(!ship||s.salvo[key]||s.age<2+i*.6)continue;
  const from=ship.pos.slice(),to=V.add(flag.pos,[(i-2)*11,5,-12]);
  s.salvo[key]={from,to,t:0,duration:Math.max(1.5,dist(from,to)/190)};
 }
 advanceExpeditionSalvo(s,dt,'sundial',145);
 if(Object.values(s.salvo).some(shot=>shot.hit))queueExpedition('armor');
}
function moveKrellShip(e,dt){
 const s=expeditionState(),role=e.expeditionRole;
 if(s.fieldDeparture&&moveFieldShip(e,s,dt))return true;
 if(s.coastGuide&&moveCoastGuide(e,s,dt))return true;
 if((s.hollowFlight||s.verdantApproach)&&moveQuillToBerth(e,s.hollowFlight||s.verdantApproach,dt))return true;
 if(s.cedarFlight&&moveCedarShip(e,s,dt))return true;
 if(s.driftBlockade&&moveDriftShip(e,s,dt))return true;
 if(s.examinerFlight&&moveExaminerFlight(e,s,dt))return true;
 if(s.withdraw&&(role.startsWith('agent')||role.startsWith('exchange'))){
  e.krellLeaving=true;e.cloak=Math.min(1,e.cloak+dt*.32);
  const away=V.unit(V.sub(e.pos,flight.pos));e.pos=V.add(e.pos,V.mul(away,dt*215));
  if(e.cloak>=1){krellDepartShip(e);selectExpedition();save()}return true;
 }
 if(role.startsWith('agent')&&s.phase==='challenge'){e.vel=[0,0,0];return true}
 if(e.expeditionFoe)return false;
 if(role==='quill'||role==='senet'){
  const offset=role==='quill'?[-120,45,-160]:[120,35,-115];
  const fix=s.leg==='iceRun'&&['rearguard','rally'].includes(s.phase)?cedarRallyPoint():s.leg==='fleetRun'&&['fleet','rally'].includes(s.phase)?hollowRallyFix():null;
  if(fix){const berth=V.add(fix,offset);if(dist(e.pos,berth)>85)steerPatrol(e,berth,390,dt);else e.vel=[0,0,0];return true}
  followWingSlot(e,dt,offset);return true;
 }
 if(role==='tobin'&&s.leg==='fleetRun'){
  const hole=expeditionPortal('hole','Tau-31');steerPatrol(e,hole.pos,370,dt);if(dist(e.pos,hole.pos)<220)krellDepartShip(e);return true;
 }
 if(role==='tobin'||role.startsWith('tug')||role.startsWith('shear')){
  if(expeditionVictim(e))return false;
  const n=Number(role.slice(-1))||0;followWingSlot(e,dt,role==='tobin'?[-80,30,75]:[(n%2?1:-1)*(95+n*22),45+n*12,110-n*45]);return true;
 }
 return false;
}
function krellCasualty(e){
 const s=expeditionState(),m=p.mission,role=e.expeditionRole;
 if(role.startsWith('tug')||role.startsWith('shear')&&role!=='shear0'){
  (m.krellLost??=[]).push(role);krellDepartShip(e);selectExpedition();save();return true;
 }
 if(s.fieldCheckpoint){retryExpeditionFlight('fieldCheckpoint');notify(e.name+' lost · Shear flight restored');return true}
 if(s.verdantCheckpoint){retryExpeditionFlight('verdantCheckpoint');notify(e.name+' lost · '+(s.coastGuide?'patrol fight':'Verdant Gate approach')+' restored');return true}
 if(s.hollowCheckpoint){retryExpeditionFlight('hollowCheckpoint');notify(e.name+' lost · Juniper Hollow approach restored');return true}
 if(s.cedarCheckpoint){retryExpeditionFlight('cedarCheckpoint');notify(e.name+' lost · construction approach restored');return true}
 if(s.driftBlockade&&s.driftCheckpoint){
  retryExpeditionFlight('driftCheckpoint');notify(e.name+' lost · Cobalt Crossing flight restored');return true;
 }
 const near=s.phase==='rally'?(s.leg==='iceRun'?cedarRallyPoint():hollowRallyFix()):s.contact||krellEntry();
 for(const ally of expeditionShips().filter(a=>a.expeditionFoe))if(s.phase==='open')krellDepartShip(ally);
 world=world.filter(a=>!a.expeditionRole);bolts=[];transit=null;delete s.transit;s.ships={};
 // Reinstate only the current encounter, keeping earlier cleared and escaped waves retired.
 const prefixes=({agents:['agent'],pit:['exchange'],blockade:['gateWing','cruiser'],rearguard:['rearGun'],fleet:['outerWing','patrolGun','sundial','cruiser']})[s.phase]||[];
 if(s.driftBlockade&&s.phase==='blockade'){
  const run=s.driftBlockade;
  run.relief=run.engaging=run.diverted=run.cleared=run.reported=run.silent=false;run.arrivals=[];run.boarded=[];run.calledOff=[];run.delay=0;
  run.calls=[];run.heard=run.heard.filter(key=>['gateGlass','gateFlare','gateClose'].includes(key));
  if(radio?.orderBook===run){AudioDeck.stopVoice();radio=null}
 }
 if(s.exchangeFlight&&s.phase==='pit'){
  const run=s.exchangeFlight;
  run.calls=[];run.heard=run.heard.filter(key=>['cobaltLedger','cobaltName','cobaltStamp','cobaltGlass','cobaltWindow'].includes(key));
  run.passage={};run.losses=0;run.arrived=false;run.engaged=false;delete run.escapeAge;
  if(radio?.orderBook===run){AudioDeck.stopVoice();radio=null}
 }
 if(s.examinerFlight&&s.phase==='agents'&&s.withdraw){
  // A convoy loss restarts this engagement with two examiners on station.
  const run=s.examinerFlight,postBattle=['run','wake','laneClear'];
  run.calls=run.calls.filter(key=>!postBattle.includes(key));run.heard=run.heard.filter(key=>!postBattle.includes(key));
  if(radio?.orderBook===run&&postBattle.includes(radio.flightOrder)){AudioDeck.stopVoice();radio=null}
 }
 s.lost=s.lost.filter(k=>!prefixes.some(pre=>k.startsWith(pre)));delete s.withdraw;delete s.withdrawAt;delete s.salvo;s.age=0;
 if(m.expeditionHull)delete m.expeditionHull[role];flight.pos=V.add(near,[0,220,-480]);flight.vel=[0,0,0];flight.auto=null;flight.charge=0;flight.cruise=false;
 buildExpedition();for(const [i,ship] of expeditionShips().filter(a=>!a.expeditionFoe).entries())ship.pos=V.add(flight.pos,[(i%2?1:-1)*(50+30*i),50,120]);
 selectExpedition();save();notify(e.name+' lost · convoy regrouped at the last fix');return true;
}
// This is a local stop on the way to Drift-31. It must never replace
// the mission waypoint or survive the crossing as a remote dock request.
function driftRepairBerth(){
 const mission=p?.mission,s=mission?.expeditionState,watch=s?.driftBlockade;
 if(!watch?.cleared||watch.waiting==='berth'||expeditionLeg()!=='greyRun'||
    p.system!==mission.system||p.port||mode!=='flight'||transit||warp||flight.sequence||flight.dockingWait)return;
 const berth=laneRoutePort('Glasgow Outpost');
 if(berth&&!berth.dead&&!(flight.auto===berth.id&&flight.autoMode==='dock'))return berth;
}
// Use the flight's own orders for the log and the helm. A phase can change
// several transmissions before the pilot hears the reason for the change.
function krellFlightGuide(){
 const leg=expeditionLeg();
 if(!['greyRun','iceRun','relayRun','fleetRun','refugeRun','coastRun','coastLane'].includes(leg)||p.port||p.mission.system!==p.system)return;
 const s=expeditionState(),{phase,examinerFlight:exam,exchangeFlight:exchange,driftBlockade:watch,cedarFlight:cedar}=s;
 const field=s.fieldDeparture;
 if(!exam&&!exchange&&!watch&&!cedar&&!s.hollowFlight&&!s.verdantApproach&&!field&&!s.coastGuide&&!s.azureFlight)return;
 const e=krellObjective(),auto=e&&flight.auto===e.id&&flight.autoMode;
 const order=(title,hint,key,label)=>{
  const guide={title,hint};
  const fighting=phase==='agents'&&!s.withdraw||phase==='pit'&&exchange?.engaged&&exchange.escapeAge==null||
   phase==='blockade'&&watch?.engaging||phase==='rearguard'||phase==='patrol'||phase==='fleet'&&field?.battle;
  if(!key&&fighting&&e?.expeditionFoe&&
     target()!==e&&!e.krellLeaving&&isHostile(e)&&sensorVisible(e))key='KeyN';
  if(!key||!e||e.dead||mode!=='flight'||transit||warp||flight.sequence||flight.dockingWait||obj()!==e)return guide;
  const select=target()!==e;
  guide.control={label:select?'Select '+DisplayNames.text(e.name):label,
   action:'krellhelm:'+(select?'KeyN':key)+'/'+leg+'/'+phase+'/'+e.id};
  return guide;
 };
 const lane=place=>{
  if(transit?.lane){
   const left=Math.max(1,Math.ceil(transit.duration-transit.age));
   return order('Riding to '+place+'.','Stay coupled · '+left+' s to the exit.');
  }
  if(laneOffline(e))return order('Relay offline.','Stay clear of the hoop until the lane reopens.');
  if(auto==='dock')return order('Joining the lane to '+place+'.','Autopilot is lining up with the relay.');
  return order('Take the lane to '+place+'.','Objective (N) → Dock (F3) at the relay.','F3','Join lane');
 };
 if(s.coastGuide){
  const r=s.coastGuide;
  if(transit)return order('Crossing to Azure Coast.','Kade is following you through.');
  if(!r.course)return order('Stay with Shear One.','Wait for his bearing to the Azure Coast hole.');
  if(phase==='patrol'&&!r.patrol.sighted)return order('Contacts at the Azure Coast hole.','Form up with Kade (F4) and wait for the report.');
  if(phase==='patrol')return order('Break the Directorate patrol.','Destroy the interceptors at the Azure Coast hole. Kade and Shear One are with you.');
  if(r.waiting)return order('Jump queued.',r.turning?'Shear is turning home. Hold for Kade’s clearance.':'Hold at the pilot light for Shear and Kade.');
  const clear=phase==='open';
  if(auto==='dock')return order('Approaching the Azure Coast hole.',clear?'You go first. Kade will follow.':r.turning?'Shear is heading home. Wait for Kade.':'Autopilot will hold for clearance.');
  return order(clear?'Take the Azure Coast hole.':'Fly to the Azure Coast hole.',
    clear?'Objective (N) → Dock (F3). Kade will follow.':'Objective (N) → Dock (F3) to queue the jump.','F3',clear?'Jump to Azure Coast':'Queue jump');
 }
 if(s.azureFlight){
  const r=s.azureFlight;
  if(!r.course)return order('Stay with Kade.','Wait for the ferry frequency.');
  if(s.route<2){
   const change=s.route===1;
   if(transit?.lane)return order(change?'Ride the harbour line to Azure Coast.':'Ride the factory line to Willow Landing.',
     change?'Watch for the orbital ring at the end of the line.':'Change for Azure Coast at the next stop.');
   const relay=change?'harbour':'factory';
   if(laneOffline(e))return order('Relay offline.','Wait for the '+relay+' line to reopen.');
   if(auto==='dock')return order('Joining the '+relay+' line.',change?'Next stop · Azure Coast.':'Change at Willow Landing.');
   return order(change?'Change lanes at Willow Landing.':'Join the factory lane at the marked relay.',
    'Objective (N) → Dock (F3) for '+(change?'Azure Coast.':'Willow Landing.'),'F3','Join '+relay+' line');
  }
  if(r.waiting)return order('Landing queued.','Hold at the orbital ring for Kade’s clearance.');
  if(auto==='dock')return order('Approaching the orbital ring.',r.harbour?'Stand by for the harbour watch.':'Kade will call the harbour watch.');
  return order('Land at Azure Coast.','Objective (N) → Dock (F3) at the orbital ring.','F3','Request landing');
 }
 if(s.verdantApproach){
  const v=s.verdantApproach;
  if(!v.marked)return order('Stay with Shear One.','Wait for his bearing through the belt.');
  if(v.waiting)return order('Berth queued at Verdant Gate.',v.landing?'The Long Measure is going in first.':'Hold for the landing watch.');
  if(auto==='dock')return order('Approaching Verdant Gate.',v.hailed?'Stand by while Shear calls the landing watch.':'Stay with the transports through the three lookouts.');
  return order('Escort Quill and Senet.','N → Dock (F3) inside the rock.','F3','Dock at Verdant Gate');
 }
 if(field&&phase!=='start')return fieldOrders(s,e,auto,order);
 if(field){
  if(!field.course)return order('Rendezvous outside Juniper Hollow.','Wait for Quill to confirm the reply from the relay.');
  if(dist(flight.pos,e.pos)<=500)return order('Hold at the coordinates.','Stay with the scientists and listen to Senet.');
  if(auto==='goto')return order('Flying to Krell’s coordinates.',field.near?'Watch the outline against the stars.':'Autopilot · keep both science boats in sight.');
  return order('Fly to Krell’s coordinates.','Objective (N) → Go To (F2) through the methane field.','F2','Fly to coordinates');
 }
 if(transit&&!transit.lane)return order(cedar?'Crossing to Drift-29.':'Crossing to Drift-31.','Stay with the science transports.');
 if(cedar)return cedarOrders(s,e,auto,order,lane);
 if(s.hollowFlight){
  const run=s.hollowFlight;
  if(!run.marked)return order('Stay with Kade.','Quill needs a private line to Krell. Wait for the station fix.');
  if(run.waiting)return order('Berth queued at Juniper Hollow.',run.landing?'The Long Measure is docking first.':'Wait for the receiving gallery to clear both ships.');
  if(auto==='dock')return order('Approaching Juniper Hollow.',run.hailed?'Give Quill room to land first.':'Follow the channel lights to the relay station.');
  return order('Escort the transports to Juniper Hollow.','Objective (N) → Dock (F3) to follow Quill into the station.','F3','Dock at relay');
 }
 if(exam&&phase==='start'){
  if(!exam.launched||auto==='formation')return order('Fly on Kade’s wing.','Formation will guide you and both scientists out of Greyhaven.');
  return order('Rejoin Kade’s wing.','Objective (N) → Formation (F4).','F4','Join formation');
 }
 if(exam&&phase==='challenge'){
  if(!exam.heard.includes('stokes'))return order('Stay with Kade.','Quill is explaining the route for both transports.');
  if(!exam.heard.includes('signal'))return order('Hold with the transports.','Kade is checking two wakes ahead.');
  return order('Hold fire.','The examiners want the stone. Wait for their final warning.');
 }
 if(exam&&phase==='agents')return s.withdraw?
  order('Stay with Quill and Senet.','Let the examiner go. Wait for Kade’s lane call.'):
  order('Drive the examiners off the Long Measure.','Protect both transports · Objective (N) selects an examiner.');
 if(phase==='firstLane')return lane('Cobalt Crossing');
 if(exchange&&phase==='pit'){
  if(exchange.escapeAge!=null)return order('Hold at Cobalt Crossing.','Let the survivors go. Wait for clearance on the gate line.');
  if(!exchange.engaged)return order('Guard both transports at Cobalt Crossing.','Stay clear of the exit. Watch the inbound relay for Kade’s signal.');
  return order('Keep interceptors off Senet and Quill.',(4-exchange.losses)+' still attacking · Objective (N) selects a fighter.');
 }
 if(phase==='secondLane')return lane('the Drift-31 gate');
 if(!watch)return;
 if(!watch.cleared){
  if(!watch.engaging)return order('Stay close to the transports.','The gate is blocked. Listen to the outpost and Kade.');
  const foes=expeditionHostiles();
  if(!foes.length)return order('Hold at the gate.','Wait for the outpost to account for both transports.');
  const helped=watch.heard.includes('help')||radio?.orderBook===watch&&radio.flightOrder==='help'||watch.orderRecording?.key==='help';
  const title=helped?'Clear the gate with Tobin.':'Defend the transports and the outpost.';
  return order(title,foes.some(ship=>ship.expeditionRole==='cruiser')?'Objective (N) selects the cruiser blocking the gate.':
   'Cruiser down · '+foes.length+' fighter'+(foes.length===1?'':'s')+' left. Select with N.');
 }
 const berth=laneRoutePort('Glasgow Outpost');
 if(berth&&flight.sequence?.port?.name===berth.name){
  if(flight.sequence.kind==='dock')return order('Docking at '+DisplayNames.text(berth.name)+'.','Repair and restock before crossing with the transports.');
  if(flight.sequence.kind==='launch')return order('Leaving '+DisplayNames.text(berth.name)+'.','Rejoin the transports at the Drift-31 gate.');
 }
 if(watch.waiting)return order(watch.waiting==='berth'?'Repair berth queued.':'Jump queued.',
  phase==='open'?'Waiting for Quill and Senet to reach the gate.':'The outpost will release you after roll call.');
 if(auto==='dock')return order('Approaching the Drift-31 gate.','Both transports must arrive before you cross.');
 if(berth&&flight.auto===berth.id&&flight.autoMode==='dock')return order('Approaching the repair berth.','Launch after repairs to finish the crossing.');
 if(berth&&target()===berth)return order('Repair before crossing?','Dock (F3) for repairs or select the gate with N.','KeyN','Select gate');
 return order('Take the Drift-31 gate.','N → Dock (F3) or Nav → Repair berth.','F3',phase==='open'?'Take gate':'Queue jump');
}
function krellHelm(key){
 if(krellFlightGuide()?.control?.action==='krellhelm:'+key)keyFlight(key.split('/')[0],{});
}
function krellOrders(){
 const guide=krellFlightGuide();if(guide)return [guide.title,guide.hint];
 const s=expeditionState(),leg=s.leg,e=krellObjective();
 const orders={greyRun:{start:'Lead the scientists to the departure beacon.',challenge:'Listen to the examiners.',agents:'Engage the two examiners.',firstLane:'Take the lane to Cobalt Crossing.',pit:'Protect the transports at the ore exchange.',secondLane:'Take the Drift-31 gate lane.',blockade:'Break the cruiser blockade with Tobin.',open:'Take the Drift-31 gate.'},
 iceRun:{start:'Take the lane to Cedar Hollow.',approach:'Approach the Drift-29 gate lane.',divert:'Run for the construction lane.',rearguard:'Hold the gunboats while the scientists escape.',rally:'Rejoin the scientists in the ice.',open:'Take the Drift-29 hole.'},
 fleetRun:{start:'Lead the convoy into the Juniper methane field.',clearing:'Cross open space to Shear’s contact fix.',fleet:'Defeat the Directorate fleet with Shear wing.',rally:'Regroup at the survey fix.',open:'Jump to Drift-23.'},
 relayRun:{start:'Escort the transports to Juniper Hollow.'},refugeRun:{start:'Follow Shear to Verdant Gate.'},coastRun:{start:'Fly with Shear One.',patrol:'Break the Directorate patrol at the Azure Coast hole.',open:'Take the Azure Coast hole.'},coastLane:{start:'Take the approach lane to Azure Coast.'}};
 return [orders[leg][s.phase],['pit','fleet','blockade','agents','rearguard','patrol'].includes(s.phase)?expeditionHostiles().filter(a=>a.cloak<.95).length+' hostile contacts · keep the transports safe':e?.name||'Stay in formation'];
}
