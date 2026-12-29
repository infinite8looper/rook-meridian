'use strict';

const rescueTalk={
 bunk:['Ward','You slept in the top one. I left you the bottom one. Have you always climbed a ladder to get away from my snoring?'],
 ashore:['Rook','I wanted to hear a ship creak without having to get up and see what was going to fall off. How long have we been under way?'],
 proof:['Orrel','This came in an hour ago. President Ivers signed for a clean shirt at a prison infirmary. Someone took the trouble to send us both halves of the laundry ticket.'],
 live:['Kade','That little loop below the name. She signs everything like that. I used to take the Monday patrol returns to her office.'],
 terms:['Orrel','I want you to bring her out alive. If someone else is living behind that signature, I cannot let them send her home to give orders. Do you understand what I am asking?'],
 question:['Rook','Who gets to decide which person is in there? I once spoke to a man under my ship and read he was dead in the same afternoon.'],
 promise:['Kade','I want to be the one who speaks to her. You can hold me to that when we find her.'],
 roster:['Orrel','The officer who got us the ticket runs a repair berth in the Badlands. Captain Strider will meet you inside.'],
 alive:['Kade','I kept calling his civilian frequency all the way out of Meridian. Nobody ever answered. He actually got them out?'],
 sail:['Hasumi','He can tell you himself. I am leaving by the other bay, Elias. I would rather say goodbye to your face this time.'],
 offer:['Ward','I’ve got a flight suit drying on a pipe. Give me a minute to get into it. Are we all going?'],
 lead:['Rook','I’m going. Leave the same channel open. If anybody aboard that station wants to talk, I want to hear them.'],
 wake:['Kade','Take the lead, Elias. Ellis and I are on your wings. Night Ferry has to stay outside their tracking net.'],
 hole:['Orrel','There is a hole in the debris field. It comes out behind their patrol line. Strider has a light burning for you in the Badlands.'],
 carbon:['Kade','I have the bearing. Who got the other half of that laundry ticket to you?'],
 steam:['Orrel','A woman who mends the steam pipes. She made us promise to ask for all six names on the duty book.'],
 cap:['Ward','Nami, when we lost Strider, somebody sent his cap to my office. I had no idea where to send it on.'],
 peak:['Kade','There’s a white stitch under the peak. He used to tuck his daughter’s school pictures in there.'],
 parcel:['Ward','Then I’ve got a parcel to deliver. I hope it still fits him.'],
 bearing:['Kade','I have the far beacon now, Elias. Bring us in on your heading.'],
 lip:['Kade','Five kilometres. The dust is heavier on the far side. Hold your course until you see the lamps.'],
 three:['Ward','I make three ship lights in the glass. Nobody’s going through there alone.'],
 suitcase:['Ward','The last time we went through that way you had your whole business in one suitcase. I remember thinking it was a funny place to keep a spare shirt.'],
 ambush:['Kade','There’s a flight sitting right on the exit. They’ve turned across us. Ellis, cover the slow ship until Rook gets some room.'],
 mend:['Kade','That was the last one. Close up, both of you. I can see a weld flashing in the rock. That’s our berth.'],
 selvedge:['Lane control','Selvedge Two to the three arrivals. You’ll see red lamps along the rail. The crane swings over that upper door, so take the lower one.'],
 third:['Kade','Lower door, red lamps. Thank you, Two. Tell the man in the machine shop we’ve brought his parcel.'],
 clear:['Ward','Everybody’s on this side. I can see the red work lights in the rocks. The old smuggling berth, of all places.'],
 berth:['Strider','I can see you from the machine shop. Take the lower dock. Mind the line of washing. Nobody told us we were having visitors in uniform.'],
 boots:['Strider','Nami. You look as if you’ve just seen one of the dead come in with his boots on the right feet.'],
 chair:['Kade','There was a service for you on Copper Reach. I wrote something down to say if I ever got back there. You’ve saved me from reading it out loud.'],
 crew:['Strider','I took down the nameplates when we went off the register. The dockmaster hung them over the empty bunks. When a man comes back he takes his off the hook.'],
 duty:['Strider','You asked who signed my orders on Copper Reach. Look at the back of that roster. Even the cook signed before we turned the transponders off.'],
 frequency:['Strider','Still got that civilian frequency? We listened out for you. My signalman caught half a weather report from the Crown border and swore it was your voice.'],
 choose:['Strider','I can give you five minutes before my ship leaves. What do you want to know?'],
 aunt:['Rook','Who gets the plates that stay on the wall? There’s a family somewhere that still thinks your whole ship went down.'],
 wall:['Strider','My sister has the addresses. We agreed she’d write after it was safe. She’s already written every one of them. They’re sitting on her piano.'],
 ticket:['Rook','How did you get the laundry ticket all the way out of a naval prison?'],
 nurse:['Strider','A nurse used to send her father his shirts to wash. Somebody signed the sort slip twice. You have no idea how much we can get through on a clean shirt.'],
 ready:['Kade','Keep one plate back for us, Captain. We’ll see you out by the restricted gate.'],
 away:['Strider','I’m going round the long way to collect my ships. Kade has the short cut through this cloud. See you at the mine fence.'],
 package:['Kade','Captain, Ellis left something for you in the machine shop. Did you find it before they shut the airlock?'],
 brim:['Kade','I can see the peak under your helmet strap. You’ll bend it like that. All right, Captain. Bring them home.'],
 dish:['Kade','There’s a new listening station in Meridian. The dish picks up the cooling wake of a cloaked ship. As long as it’s working, Night Ferry can’t come in to collect us.'],
 passage:['Ward','The two returns on that screen are the ends of the same hole. I knew a fellow who went through twice because he wanted to see himself coming.'],
 collector:['Kade','The listening crew bolted their receiver to a gas collector. The collectors used to send out weather warnings on that band.'],
 silence:['Kade','If they get our engine traces they’ll find the carrier as well. We need to leave them with nothing to send.'],
 lowEnd:['Kade','There’s our fold. The far mouth is five kilometres below us. Check the height on your scope when you come through.'],
 lowLight:['Kade','Ellis, I have your light again. Elias, the collector should be below your right wing. Take us in.'],
 needle:['Kade','See the three scoops? The one on top of the works is new. Watch it turn when I open my transmitter.'],
 unmask:['Kade','Six more contacts. They’ve dropped their cloaks. Those fighters have our markings, Ellis.'],
 crossingBook:['Ward','I was on the pay run the last time that gate opened. They made me sign a receipt for each of the nine men who went through.'],
 crossingNames:['Kade','Did you get nine signatures when you came back?'],
 crossingBlank:['Ward','I brought back an empty launch. The clerk said to leave the bottom half of the form blank.'],
 quiet:['Ward','Big dish in the middle. Nothing on the ship band. Look at the square shadows beside it. Those are gun platforms.'],
 scramble:['Kade','Got a scramble from the near platform. They’ve called fighters off the patrol. Take the dish and get us clear.'],
 blind:['Ward','Dish has gone cold. I can hear the noise of the field again. That must be what the sound man on the carrier hears all day.'],
 oldPaint:['Kade','Is that really the Greyfin, Captain? Somebody’s painted over the letters. I used to be able to read them from half a dock away.'],
 permit:['Kade','My aunt thinks she sent you fuel for a heating co-operative. She keeps your thank-you letter in the kitchen.'],
 gauge:['Strider','It heated the mess for twenty-seven people. You tell her I meant every word.'],
 lampTest:['Strider','See those two white lights on the stern? When one covers the other you’re lined up with the passage. There’s room for both cruisers.'],
 reunion:['Strider','My ships are up here. Rook, those white strobes mark the safe turn. Form up alongside the Greyfin.'],
 rebel:['Strider','We spent the winter taking fuel out of Directorate depots. Career naval officer, and the best reference I could give a landlord these days is a man who steals heating oil.'],
 fence:['Kade','The gate is inside the fence. Follow Strider’s marks. A scanner gives you the distance to a mine, but it won’t tell you which side of it the cruiser can fit through.'],
 guards:['Strider','Three test fighters at the gate. See the pale weapons under the wings? Those are not Concord guns. Keep them out of Kade’s approach.'],
 fenceChallenge:['Directorate examiner','Greyfin, your pennant was struck from the register on Tuesday. Shut down both cruisers. I have your officers’ names in front of me.'],
 fenceReply:['Lane control','Gate watch to all stations. The ships alongside Greyfin are carrying live ammunition. Close the iris.'],
 frostRecall:['Kade','Elias, come back within four kilometres of my ship. We need your guns here.'],
 frostGateRecall:['Kade','Elias, take the Frostline gate. We’ll follow you through.'],
 fenceBreak:['Kade','Ellis, take my left wing. Elias, those two on the gate have turned their guns on the cruiser. Break them off.'],
 fenceGlass:['Kade','Six heavy fighters behind the watch. See the white flash? I saw it over the receiving deck the night Hearth burned.'],
 fenceGuns:['Strider','The test ships are mine to answer for. My signature is on the order that let those guns aboard. Greyfin, give the fighters everything forward.'],
 fenceWire:['Ward','Last one’s down. Nami, can you open it from out here? There’s no air in that control booth.'],
 fenceDigits:['Ward','Something’s coming up the passage behind us. Take your time with the numbers. I’ll keep them off your back.'],
 fenceCover:['Kade','Thank you, Ellis. There’s a little green window for each digit. I used to count them in my father’s launch.'],
 codes:['Kade','I’m at the control throat. Orrel’s codes are older than the gate software. It wants each character separately. Give me cover until the amber lamps go out.'],
 accepted:['Kade','Clearance came back. Rook, you first. Then Ellis. The cruisers will take the gate in column.'],
 deadend:['Ward','The gate we just came through is the only one on the chart. I hope the people who built this place never had to get out in a hurry.'],
 prisonCourseRecall:['Kade','Elias, check your course. The prison is at the end of the beacon lane.'],
 prisonDockRecall:['Ward','Elias, take the visitors’ berth. We’ll stay out here.'],
 wardAir:['Kade','Ellis, check your mask seal. I can hear you breathing over the intercom again. Elias, form up on the Greyfin.'],
 wardList:['Strider','There’s the prison on the far side of the lamps. If anyone asks, these two cruisers are bringing in a change of watch. Ride between us.'],
 emptyBerths:['Strider','Six empty building slips. They used to keep two tugs tied up at each one. I served my first winter here counting the tugs back in.'],
 wardRegister:['Ward','What did you put in the book when one didn’t come back, Captain?'],
 wardPencil:['Strider','A pencil mark. The superintendent did the ink on Fridays. I kept a pencil stub in my pocket for years after I went to sea.'],
 wardSilence:['Strider','Six kilometres. Still no answer from the duty officer. Downriver, keep the visitors’ door in sight. Hold your fire.'],
 wardLatch:['Ward','There’s heat behind that door. Somebody’s worked the lock since we came through the gate.'],
 port:['Kade','The prison’s approach lights are on. No challenge, no duty officer counting us in. I’ll take the first berth. Come in after me.'],
 wardLanding:['Ward','No hands at the marshalling rail. One of those deck lamps is still warm. Whoever was bringing us in left while we were landing.'],
 wardPairs:['Kade','Ellis, take the service hall. Elias, with me. If you find her first, call me on the ship channel. The station can hear our suits.'],
 wardConsent:['President Ivers','Lieutenant, I remember you unbuttoning my sleeve so the doctor could set this shoulder. I thought I was among friends then. Did you know who you were taking me to?'],
 wardBorrow:['Chancellor Vey','I used to sit outside that door too. The first thing I noticed was that I could hear someone breathing with my lungs. After a while I couldn’t bear the quiet without him.'],
 wardWatch:['Ward','Got a man down on this side of the passage. His radio’s still calling for a stretcher. The voice on the other end is his own.'],
 wardFace:['Rook','That’s Vey. My father stood on a packing case in the rain to hear that man speak. Nami, give me a second.'],
 wardHesitate:['Kade','We had a second when we came through the door. He put his hand on her bad shoulder and you let him keep it there.'],
 wardTrigger:['Rook','I had her in the glass behind him. Both faces were in my sight. I wanted to know which one was real before I fired.'],
 wardTwice:['President Ivers','On the glass, Colonel. It’s climbing again. The first shot only knocked it off his coat.'],
 wardSeal:['Kade','I see it. Madam President, stay behind the doorpost. Elias, keep your hand on that shutter.'],
 wardAfter:['Rook','That’s twice it’s tried to get to her. I’ll stay here until the latch catches. Take my jacket for her shoulder.'],
 bedside:['President Ivers','You’ve left the price on the nightdress. Did anyone remember to ask my secretary what size I take?'],
 medic:['Chancellor Vey','Your secretary has been very cooperative. I would have preferred to receive you in my own office. The doctors tell me time is important.'],
 habit:['President Ivers','My secretary died two winters ago. Her name is still on an office door because her husband comes on Fridays and polishes it. Who have you been talking to?'],
 sample:['Chancellor Vey','Someone who can carry a memory quite as faithfully as you do. I would like to show you. There is a quieter kind of government than either of us has known.'],
 orderly:['President Ivers','Lieutenant, that is your name on the duty book. You held my coat at the winter reception. Could you look me in the eye while he does this?'],
 intercom:['Chancellor Vey','The lieutenant remembers your coat. He remembers the smell of snow when the doors opened. Is there anything else you require of him?'],
 corridor:['Ward','There’s a voice coming through the hot-water line. The doors have numbers, but the pipes still have the old ward colours. Follow the green one.'],
 latch:['Kade','I can see the glass. Her left arm is in a sling. Somebody’s standing between me and the bed. Madam President?'],
 monday:['President Ivers','Patrol returns on Monday, Colonel. You used to take the little cakes off my tray and bring the saucer back empty. I should like your help getting out of here.'],
 open:['Kade','Apricot ones. I never liked the others. Elias, when I get her past the glass, open the visitors’ door.'],
 veil:['Rook','I saw him in the other room while he was still standing in this one. There’s something on the glass moving after him. Ellis, get that door shut.'],
 alarm:['Kade','That blue thing came out of the chancellor. The lieutenant’s on the floor beside him. Elias, close the glass before it crosses the sill.'],
 curtain:['Rook','The shutter’s down. I can see two bodies on the far side. Nami, you can let go of the handle now.'],
 dutybook:['President Ivers','Take that book. There were six occupied beds when they brought me in. I want to know where those other people went.'],
 files:['Ward','She’s through. I’ve got the duty book and the medical recorder. The man running this ward has made his last round. Let’s get the president out.'],
 cabin:['President Ivers','Your friend offered me his jacket. I’ve got a shoulder full of pins. Tell him it’s very kind and I’ll have to wear it like a cape.'],
 wardOutbound:['Ward','Close your collar, Madam President. Nami, I have your starboard side. The prison has just taken our names off its board.'],
 wakeLights:['Strider','Follow Greyfin. My deck lights are on. If you lose sight of my stern in the cloud, count the white lamps down the middle.'],
 wardGunboat:['Kade','There’s a Directorate gunboat at our gate. Ellis, those are Concord recognition lights on the two big ships. How did he get past them?'],
 wardContact:['Kade','Three shapes, right alongside the captain. They were in the cloud with us when we left the ward.'],
 insideScreen:['Kade','Two more. I can see them through the side glass. Keep moving, Elias. We still have room to go around.'],
 holdWakes:['Strider','Nobody goes wide. The prison wing is driving us onto those ships. Downriver, give the small craft the water between our wakes.'],
 lift:['Kade','Ivers is with me. We’re going straight back to the gate. Nobody breaks away to chase a target.'],
 blue:['Ward','Choir ships coming off the prison. I’ve got a whole screen of blue returns. Stay with the cruisers.'],
 gateSilhouette:['Kade','That’s the Old Republic. The one behind her is October. They’ve turned broadside and there isn’t enough room to get the president through.'],
 downriverBridge:['Mira Rusk','Greyfin, this is Rusk on Downriver. We’re taking the inside turn. I’ve got your laundry and thirty-two people who’d like to get home with it.'],
 guardDownriver:['Kade','Escort flight, break off and cover Captain Rusk. We can take care of the president for a minute.'],
 gateCrossfire:['Ward','Their ships are firing past us. They’re aiming at Downriver. Elias, see what you can draw away from her.'],
 downriverHit:['Mira Rusk','Both after compartments are open to space. Ring the engine room on the hard line. Their lamps are still on.'],
 downriverHelp:['Mira Rusk','Greyfin, we’re losing pressure on three decks. Can you put a light on your side door? I’m sending our boats over.'],
 linnetLight:['Ward','The second boat’s lost her receiver. Elias, flash your signal lamp twice. Wait for her to flash back, then give her one more.'],
 linnetFound:['Ward','She’s picked up your light. I’ve got the second boat back on course.'],
 linnetGone:['Ward','I’ve lost the second boat in the ice. I’ll keep her last bearing for the search crews.'],
 mayCaught:['Ward','The last boat’s caught on a cable. Get within fifteen hundred metres and pull her free with your tractor. Stay close until the line parts.'],
 mayClear:['Ward','The line’s gone slack. I can see her running lights. She’s away.'],
 mayLost:['Ward','I saw the boat break up. Keep listening for a raft. I’ll tell his father myself.'],
 downriverLast:['Mira Rusk','Third boat, cast off. Go on, lad. Your father taught me that knot. I can get it from this end.'],
 noCarrier:['Ward','Downriver, come back. Mira, I have your third boat. Can you hear me?'],
 watchBoats:['Ward','Downriver, come back. Mira, I’m still on the boat channel. Can you hear me?'],
 emptyChannel:['Ward','Nami, our receiver’s working. The sound stopped at her end.'],
 takeBridge:['Strider','I have the boats on my board. Ellis, take their bearings. I’m going to need you to keep them off my bow.'],
 askCourse:['Kade','You’re the wrong side of your own screen, Captain. Come around behind me.'],
 ramCourse:['Strider','Look at October’s port beam. She’s holding that whole gate shut. I’ve enough left in the forward magazine to shift her.'],
 askHelm:['Kade','Send the helm across to me. I can put your ship on that course from here.'],
 manualHelm:['Strider','We ran that wire through the engine room. It went when we lost the after phones. Somebody has to hold the wheel.'],
 hearBoats:['Kade','I can hear your boats, Captain. I can hear them asking you to come down.'],
 wheelTurns:['Strider','They know what to do. My sister’s address is in the back of my book. Ellis has it.'],
 promiseLetter:['Kade','I’ll go see her myself. You don’t have to put that in the book.'],
 keepNames:['Strider','Ellis, read the boat names to me. I’d like to know who got clear.'],
 boatsThree:['Ward','Dipper, Linnet, and Little May. Three lamps, Captain. I have all three.'],
 boatsTwo:['Ward','Two lamps burning, Captain. I have their names in my book. I’ll find out who was in the other boat.'],
 boatsOne:['Ward','One lamp, Captain. They’re taking names in there now. I’ll stay with them.'],
 boatsNone:['Ward','I can’t find a lamp. I’m sorry, Captain. I’m going to leave their channel open.'],
 turnAway:['Kade','Elias, give him the channel. I can see him at the wheel from here.'],
 strikeFlash:['Kade','Captain! Ellis, can you raise the bridge?'],
 gatePassage:['Kade','I see the far side. Take the president through first. Leave the receiver on until we lose this system.'],
 prisonReturnCourseRecall:['Kade','Elias, follow Greyfin to the Hearth gate. Stay on the captain’s course.'],
 prisonReturnExitRecall:['Ward','Elias, take the Hearth gate. We’ll follow you through.'],
 gateRecall:['Kade','Elias, come back towards Greyfin. You’re six kilometres from the ship and I can’t cover both of you.'],
 net:['Strider','Two capital ships across the gate. Our launch has casualties and I can’t raise her engine room. Cover the launch while we clear her people off.'],
 aboard:['Kade','The last boat’s away. The Greyfin is still moving in. Captain, you’ve left the formation.'],
 magazine:['Strider','I have the charges we took off the supply ships. If I can bring my hull between those two, I can give you back the gate.'],
 please:['Kade','Get yourself into the boat. We’ve got room beside me. I’ve still got that dreadful speech, you know.'],
 goodbye:['Strider','Read it to my sister when you get a chance. I never did thank you for keeping the frequency open. Get her home, Nami.'],
 gap:['Ward','There’s a gap where his ship was. Kade, listen to me. Take the president through. I’ll count the others in.'],
 recoveryMouthRecall:['Kade','Elias, follow the white lights to the mouth of the passage. I have the president.'],
 recoveryBerthRecall:['Kade','Elias, bring her aboard Night Ferry. My landing light is still on.'],
 homePursuit:['Ward','More of them off the gate. Nobody turn around. The same white lights lead us back through the passage, if we can reach them.'],
 homeCapital:['Kade','Three cruisers at the mouth. There’s another ship above them. They knew which way we’d have to come.'],
 holdPresident:['Directorate examiner','Flight with the hospital passenger, stop your engines. Hand her over alive. Helmstead will take the small ships aboard and the rest of you may go.'],
 askIvers:['Ward','Madam President, that really is Helmstead calling. Is there anybody on that bridge we can still talk to?'],
 answerIvers:['President Ivers','I commissioned her. I can tell you the names on her bell. I don’t recognize the man using her radio. Keep flying.'],
 homeCover:['Kade','I’m pulling them off your port side. Come round the outside of the cruisers. Leave the middle open.'],
 carrierWake:['Rook','There’s a shadow right between them. Ellis, I can see those little yellow windows in it. It’s our flight deck.'],
 carrierInvitation:['Orrel','Ivers, this is Orrel on Night Ferry. You’re welcome aboard. Kade, stay above our gun line until my people show you a landing light.'],
 carrierBerth:['Kade','There’s my lamp. Elias, take the berth beside me. I’d like you with me when we tell them who came back.'],
 count:['Kade','I make three flights. There should be a cruiser light behind them. I keep looking back for it.'],
 demand:['Directorate examiner','This is the Concord cruiser Helmstead. Surrender your passenger. We have enough ships here to take her from you.'],
 answer:['President Ivers','They have my voice on file. Put me on the open channel. This is Ada Ivers. No one aboard these ships has my authority to surrender another person.'],
 rescue:['Orrel','Helmstead, clear my landing line. Rook, you and the president’s flight are cleared aboard.'],
 homeWounded:['Ward','Doctor, it’s her left shoulder. The sling’s under the coat. They made her do without it till we got the ward door open.'],
 homeAdmiral:['President Ivers','My aide once spent a morning working out which side of you a president should stand on. I wish he could see you fetching a chair.'],
 homePeople:['Orrel','He’d have stood beside the wrong man. Rook took the latch off your door. Kade stayed there till you could stand up. I had a chair fetched.'],
 homeHelm:['Orrel','Signal the helm. Set our course for Juniper Beacon. Tell Quill I have brought him the prison records and somebody who can actually read the minister’s handwriting.'],
 homeQuestion:['Kade','You remember what I said back at Hearth? Once the report’s stamped, that’s what happened. I’ve spent my whole working life believing that.'],
 homeChange:['Rook','I remember. I also remember you carrying a laundry ticket across four borders because you thought the report was wrong.'],
 homeWrist:['President Ivers','Elias, come here. In the ward I could feel your fingers on my wrist. For the first time that week somebody was taking my pulse to see whether I was alive. Thank you.'],
 homeDispatch:['Orrel','Three of these fleet orders went out under free signatures. The fourth came from somebody we know was already in the infirmary. How far does it go?'],
 homeSpread:['President Ivers','Every colony we can still reach. Some offices order the arrests. Some just send the fuel. We’ll have to speak to the people who drive the tankers as well as the ones who sign.'],
 homeScientist:['Ward','I’ll take the originals down to Quill myself. And I’ll stop at the mess on the way. He and Senet have forgotten to come up for supper again.'],
 hand:['President Ivers','I can walk the last ten steps. If I go in on a stretcher that will be the only thing the next thousand people hear about.'],
 report:['Kade','We brought out the ward recorder. The chancellor and the officer who held the president died at the prison. Captain Strider was lost at the gate.'],
 name:['Orrel','My name is Orrel, Madam President. You may have seen another man’s photograph under it. I would like a chance to put that right.'],
 thanks:['President Ivers','The first thing I want from you is a piece of writing paper. I understand a sister is going to have to open an envelope. I don’t want it to come from an office.'],
 letters:['Rook','She keeps the other letters on her piano. If you leave the envelope open I’ll put the nameplate in with it.'],
 linen:['Rook','A nurse folded your ticket into some linen. When you can write again I think she’d like to have your answer.'],
 chairback:['Kade','You asked me who was to decide. I heard her remember a saucer I hadn’t thought of since I was twenty-four. Thank you for leaving that channel open.'],
 map:['President Ivers','Those transfer records go right across the colonies. Some of the dates are before the war started. Please give the scientists the original. I’ve spent long enough making decisions from copies.'],
 home:['Ward','I’ll put a lamp up over the spare bunk. You can find the ladder in the dark. I’m the one that keeps walking into it.']
};

const presidentialRooms={
 brief:{title:'The laundry ticket',place:'Night Ferry · flight line',art:'night-ferry-relief',button:'Speak to Orrel'},
 roster:{title:'The empty bunks',place:'Badlands · repair berth',art:'badlands-roster',button:'Find Captain Strider'},
 ward:{title:'The visitors’ door',place:'Frostline · prison infirmary',art:'prison-ward',button:'Enter the infirmary'},
 report:{title:'The open envelope',place:'Night Ferry · recovery deck',art:'night-ferry-letter',button:'Meet the president'}
};
const ferryName='Battleship Night Ferry';
function rescueOriginSystem(){return p.mission?.ferryOrigin||(p.ferryCrossed&&p.chapter===10?'Texas':p.campaignPorts?.find(port=>port.name===ferryName)?.system)||'Hamburg'}
function presidentialRoom(){
 if(p.slot!=='classic')return null;
 if(!p.mission)return p.chapter===10&&p.system===rescueOriginSystem()&&p.port===ferryName?'brief':null;
 const st=step();return st?.rescueRoom&&p.system===st.system&&p.port===st.targetName?st.rescueRoom:null;
}
function rescueRoomBrief(room){
 if(room==='brief')return flightLineBrief();
 if(lastPortTab!=='president')return 'Concourse → '+presidentialRooms[room].button+'.';
 const key=rescueLine(room);
 if(p.mission.rescuePending?.includes(key))return 'Finish the approach recording to return to the conversation.';
 if(key===rescueLines(room).at(-1))return 'Return to the concourse.';
 if(room==='roster'){
  if(key==='choose')return 'Ask Strider about the missing crew or the laundry ticket. Both questions lead to the prison route.';
  return 'Speak with Captain Strider at the repair berth. He sent the laundry ticket to Night Ferry.';
 }
 if(room==='ward')return key==='alarm'?'Close the visitors’ shutter.':'Stay with Kade in the infirmary. Listen to President Ivers.';
 if(key==='letters')return 'Slip Strider’s plate into the envelope.';
 if(key==='linen')return 'Address the reply to the laundry.';
 return 'Stay on the recovery deck with President Ivers for the handover.';
}
function flightLineBrief(){
 if(lastPortTab!=='president')return 'Concourse → Speak to Orrel when you’re ready to leave Night Ferry.';
 const key=rescueLine('brief');
 if(key==='proof')return 'Choose “Join the two halves” to show Kade both signatures on the laundry ticket.';
 if(key==='live')return 'Look at the loop below each name. Kade recognizes the president’s handwriting.';
 if(key==='offer')return 'Choose “Bring the president home” to join the rescue, or “Let me refit first” to visit the ship dealers.';
 if(key==='lead')return 'Return to the concourse to launch with Kade and Ward.';
 return 'Stay on the flight line. Orrel has news from the prison infirmary.';
}
function vigilOfferPlaying(){
 if(!p?.ferryCrossed||presidentialRoom()!=='brief')return false;
 if(p.mission)return p.mission.rescueLine==='lead';
 // The briefing waits on the flight line until the pilot speaks to Orrel.
 // Once it has started, a reload goes back to the line on screen. Older saves
 // used the same bookmark for the decision and an explicit refit.
 return p.rescueOfferOpen??(!!p.rescueBookmark&&p.rescueBookmark!=='offer');
}
function infirmaryTicket(joined=true){
 // Use the same cut in both copies of the form. Both sides have
 // a receipt number, a signature and half of the desk stamp.
 const edge='50% 0,50.4% 8%,49.7% 16%,50.5% 21%,49.7% 28%,50.6% 33%,49.9% 39%,50.7% 44%,49.5% 48%,50.1% 59%,49.5% 63%,50.4% 75%,49.7% 82%,50.2% 90%,49.5% 96%,50% 100%';
 const face=id=>`<div class="linen-form" aria-hidden="true">
   <span>Infirmary</span><span>Patient’s copy</span>
   <b>14 · 082</b><b>14 · 082</b>
   <div>Shirt &nbsp; × 1<br>Clean issue</div><div>Shirt &nbsp; × 1<br>Received</div>
   <svg viewBox="0 0 360 65" aria-hidden="true">
    <g fill="none" stroke="#183f61" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2">
     <defs><path id="ada-stroke-${id}" d="M0 35 Q12 30 26 4 L18 32 M8 22 L29 19 M32 22 C30 13 21 29 26 29 Q35 28 40 5 Q29 37 43 24 C46 12 33 33 43 28 L50 18 Q38 38 63 23 M66 10 Q87 8 89 5 M78 9 L68 29 M60 33 L81 25 M84 17 Q78 40 96 13 C98 30 85 23 101 24 L108 15 L105 25 Q111 15 120 15 C110 25 129 23 108 30 C100 28 77 35 86 43 C94 53 105 26 78 33 L24 39"/></defs>
     <use href="#ada-stroke-${id}" x="22" y="10"/><use href="#ada-stroke-${id}" x="208" y="7"/>
    </g>
   </svg></div>`;
 return '<figure class="linen-ticket '+(joined?'joined':'apart')+'" aria-label="Two halves of infirmary laundry ticket 14 · 082. Both signed Ada Ivers with the same loop below the name." style="--tear:'+edge+'">'+face('desk')+face('shirt')+'</figure>';
}
// The sister worked the Haven landing at Hearth. Keep her correspondence
// private, available on a later visit even after the last story flight.
function greyfinInvitation(){
 return p.slot==='classic'&&p.chapter>=11&&p.system==='New York'&&
  ['waiting','open'].includes(p.greyfinPost);
}
function atGreyfinDesk(){return greyfinInvitation()&&p.port==='Manhattan'}
function greyfinLetter(){
 const enclosure=p.plateQuestion==='ticket'?
  'The nurse’s father put Ada’s answer in the pocket of a clean shirt. He says he checked it three times before he let the bag go.':
  'The plate came through the corner of the President’s envelope. I knew his name by the dent under the S before I’d even got it open.';
 return '<p>Elias,</p><p>'+enclosure+'</p>'+
  '<p>Nami called last night. She read me the speech she wrote for the first service. Halfway down the second page she stopped. I could hear her turning it over and over.</p>'+
  '<p>“You can skip the bit about his singing,” I said. She laughed so hard we had to start again. We got to the end this time.</p>'+
  '<p>His daughter is putting a book together. Could you send her one thing you remember about her father? There’s plenty in the papers about his ship.</p>'+
  '<p>His sister<br>Hearth passenger enquiries</p>';
}
function greyfinMemory(){
 if(p.greyfinPost==='eyelet'&&p.eyelet){
  const end=p.eyelet.choice==='pocket'?
   'When I decided to keep the sketch, he gave me his pencil as well. I’ve sharpened it down to the last inch. I’m writing this with it.':
   'I asked him to take the sketch to your aunt. He told me she’d make him stand in line. He sounded pleased about it.';
  return 'Your father drew a pair of shoes on a napkin at Copper Reach. He told me you used to colour in the umbrellas in the lost property book. '+end;
 }
 if(p.greyfinPost==='cap')return 'Your dad got his cap back just before we left the repair berth. Nami caught him trying to get it on under his helmet. She told him he’d bend the peak. I hear you had a picture tucked in there.';
 if(p.greyfinPost==='clock')return 'Nami told me she once gave your father a bad tide table. He corrected her in front of me. The table was right. His clock was eleven minutes slow. He still remembered it to the minute.';
 return '';
}
function greyfinDesk(){
 const opening=p.greyfinPost==='waiting';
 return '<article class="leftcard section"><span class="eyebrow">Hearth · Passenger enquiries</span><h2>The second page</h2>'+
  (opening?'<p>The woman behind the glass takes a folded sheet from under the telephone. It has my name on it in the same square hand as the labels on the unclaimed shoes.</p>':'<div class="hearth-letter">'+greyfinLetter()+'</div>')+
  '<div class="actions">'+(opening?button('Read the letter from Strider’s sister','greyfinPost:open','act primary'):
    button('Write about his cap','greyfinPost:cap','act primary')+button('Write about the slow clock','greyfinPost:clock','act')+
    (p.eyelet?button('Write about the umbrellas','greyfinPost:eyelet','act'):''))+'</div></article>';
}
function greyfinReceipt(tab){
 return '<article class="leftcard section"><span class="eyebrow">Hearth · Passenger enquiries</span><h2>For Strider’s daughter</h2>'+
  '<div class="hearth-letter carbon"><p>'+greyfinMemory()+'</p><p>Elias Rook</p></div>'+
  '<p>She slips the top sheet into a brown envelope and slides the blue copy back under the glass. “Keep this one.”</p>'+
  '<div class="actions">'+button('Take the copy','dock:'+tab,'act primary')+button('Read in pilot log','greyfinCopy','act')+'</div></article>';
}
function answerGreyfinPost(action){
 if(mode!=='station'||!['concourse','bar'].includes(lastPortTab)||!atGreyfinDesk())return;
 if(p.greyfinPost==='waiting'?action!=='open':!['cap','clock'].includes(action)&&!(p.eyelet&&action==='eyelet'))return;
 p.greyfinPost=action;
 if(action!=='open')log('Hearth · I left a page for Strider’s daughter. '+greyfinMemory());
 stationPage(lastPortTab,action==='open'?null:'greyfin');save();
}
function greyfinPostLog(){
 if(!p.greyfinPost||p.chapter<11)return '';
 const reply=greyfinMemory();
 return '<details class="section" id="greyfin-letter"><summary>Hearth · The second page</summary>'+
  (p.greyfinPost==='waiting'?'':greyfinLetter())+
  (reply?'<p class="dim">My page for Strider’s daughter</p><p>'+reply+'</p>'+(p.greyfinBook?'<p>The flyleaf · '+greyfinBookNote()+'</p>':''):
   (p.greyfinPost==='open'?'<p>I owe his daughter a page for her book. I can leave it at passenger enquiries on the Hearth landing concourse in Concord.</p>':
    '<p>Strider’s sister has left a letter for me at passenger enquiries on the Hearth landing concourse in Concord.</p>')+
   '<p>Orrel signed a visitor pass for Hearth. It covers the family visit between jobs and expires when I send my page. My police record still stands.</p>')+'</details>';
}
const downriverNames=['Dipper','Linnet','Little May'];
function downriverManifest(s){
 const boats={escaped:[...(s.evacuated||[])],lost:s.lost.filter(role=>/^boat[0-2]$/.test(role)).map(role=>Number(role.slice(4)))};
 // Keep the last fix if Linnet needs a search. Little May only needs a
 // record of the successful tow, never the tractor's live timer or position.
 if(s.prisonEscape.linnet)boats.linnet=s.prisonEscape.linnet;
 if(s.prisonEscape.may?.outcome==='free'&&boats.escaped.includes(2))boats.mayTowed=true;
 return boats;
}
function downriverReturns(){
 // Ward reads them in launch order. Both saved lists hold zero-based boat
 // numbers, not arrival order. A missing return is no proof of a loss.
 const boats=p.downriverBoats;
 return downriverNames.map((name,i)=>{
  const clear=Array.isArray(boats?.escaped)&&boats.escaped.includes(i);
  const lost=Array.isArray(boats?.lost)&&boats.lost.includes(i);
  const missing=i===1&&boats?.linnet?.outcome==='missing';
  return {name,status:clear===lost?'unknown':clear?'clear':missing?'missing':'lost'};
 });
}
function downriverBoatLog(){
 const returns=downriverReturns();
 const rows=returns.map(({name,status})=>{
  const search=p.downriverDesk?.answer?'found by the search crew':'missing in the ice';
  return status==='unknown'?'':'<li>'+name+' · '+(status==='clear'?'through the gate':status==='missing'?search:'lost')+'</li>';
 }).join('');
 if(!rows)return '';
 let book='<p>I copied the names of Downriver’s boats into my book. I’ll want them when I get asked who came through.</p><ul>'+rows+'</ul>';
 if(returns[1].status==='clear'&&p.downriverBoats.linnet?.outcome==='guided')
  book+='<p>Two flashes for Linnet. I had my thumb on the switch for a third when she blinked back. One more from me and she turned for the gate.</p>';
 if(returns[2].status==='clear'&&p.downriverBoats.mayTowed===true)
  book+='<p>I thought I’d lost Little May when the tractor went slack. Then Ward spotted her running lights pulling ahead of us.</p>';
 return book;
}
function vigilRescueLog(){
 const signed=p.mission?.source==='story'&&p.mission.index===10;
 if(p.slot!=='classic'||(!signed&&p.chapter<11))return '';
 const entry=(id,title,body)=>'<details class="section" id="vigil-'+id+'"><summary>'+title+'</summary><p class="dim">Elias Rook · Personal flight log</p>'+body+'</details>';
 const through=room=>!signed||p.mission.step>ClassicStory[10].steps.findIndex(stage=>stage.rescueRoom===room);
 // A migrated pilot can start at the gate without ever visiting the berth.
 const question=['aunt','ticket'].includes(p.plateQuestion)?p.plateQuestion:null;
 let pages='';
 if(p.vigilSurvey||question||signed&&p.mission.ferryOrigin)pages+=entry('dispatch','Night Ferry · The presidential dispatch',
  '<p>The last time I came back to Concord I kept the fare for the Hearth shuttle in my boot. Today Kade laid a prison laundry ticket on the chart table. Ivers signed it. Her name was on the warrants they put out for us, too.</p>'+
  infirmaryTicket()+'<p>Nami asked to be the first one to speak to her. I promised to keep the channel open.</p>');
 const onDeck=signed&&step()?.rescueRoom==='roster';
 if(onDeck||through('roster')&&(p.vigilSurvey||question)){
  let berth='<p>There’s a line of washing across the lower dock. I could see the shirts from the hatch.</p>';
  if(!onDeck||!p.mission.rescuePending?.includes(rescueLine('roster')))berth+='<p>We’d heard Strider on the radio all the way in. It was different seeing him there in his work boots.</p>';
  if(question&&(!onDeck||p.mission.rescueLine==='ready')){
   berth+=question==='ticket'?'<p>I asked how the ticket got out. A nurse sends her father shirts to wash. I’d been looking for a man with a fast ship.</p>':
    '<p>I asked who got the plates left over the empty bunks. His sister had written to every family. All those letters sitting on her piano, waiting for him to say it was safe to post them.</p>';
  }
  pages+=entry('berth','Badlands · Strider’s repair berth',berth);
 }
 const reported=p.chapter>=11&&p.wardRecorder==='Vigil';
 if(through('ward')&&(p.iversAboard||reported))pages+=entry('ward','Frostline · The visitors’ door',
  (p.vigilSurvey?'<p>All that way with the two halves of a signature. In the end it was an empty saucer. Ada remembered the cakes Nami used to pinch off her tray. Nami remembered which ones.</p>':'')+
  '<p>Nami took the president and the ward recorder aboard her fighter.</p>');
 if(through('ward')){
  const boats=downriverBoatLog();
  if(p.striderFell||boats)pages+=entry('evacuation','Frostline · The return gate',
   (p.striderFell?'<p>Strider stayed at the wheel. I kept the channel open till the last of Greyfin’s lights went out.</p>':'')+boats);
 }
 if(reported){
  let report='<p>The Vigil has the ward records. Ivers made the last ten steps on her own.</p>';
  if(p.striderFell)report+='<p>The first thing she asked for was writing paper. She was going to write to Strider’s sister herself.</p>';
  if(question==='ticket')report+='<p>I asked her to send a reply back through the laundry, too. Somebody took a chance on us with that shirt.</p>';
  if(question==='aunt')report+='<p>I slipped his plate into the envelope. I should have put a piece of card round the corners.</p>';
  pages+=entry('report','Night Ferry · The open envelope',report);
 }
 return pages+greyfinPostLog()+nightListLog();
}
function rescueLines(room){
 const scenes={
  brief:['bunk','ashore','proof','live','terms','question','promise','roster','alive','sail','offer','lead'],
  roster:['boots','chair','crew',p.striderReply==='duty'?'duty':'frequency','choose',...(p.plateQuestion==='ticket'?['ticket','nurse']:['aunt','wall']),'ready'],
  ward:['wardLanding','wardPairs','bedside','medic','wardConsent','habit','sample','orderly','intercom','wardBorrow','corridor','wardWatch','latch','monday','open','wardFace','veil','wardHesitate','wardTrigger','wardTwice','wardSeal','alarm','curtain','wardAfter','dutybook','files','cabin'],
  report:['hand','homeWounded','report','homeAdmiral','name','homePeople','thanks',p.plateQuestion==='ticket'?'linen':'letters','homeHelm','homeQuestion','homeChange','chairback','homeWrist','homeDispatch','map','homeSpread','homeScientist','home']
 };
 return [...(p.mission?.rescuePending||[]),...scenes[room]];
}
function rescueLine(room){return p.mission?.rescueLine||p.rescueBookmark||rescueLines(room)[0]}
// Durations of the installed Strider reunion takes in seconds. The same
// beat stays readable when the pilot plays with voices switched off.
const striderDeckSeconds={boots:5.52,chair:6.32,crew:9.52,duty:8.48,frequency:10,choose:4.24,
 aunt:5.68,wall:8.88,ticket:3.68,nurse:9.76,ready:3.84};
// These are measured clip lengths. The same pauses apply to silent reading.
const wardSeconds={
 wardLanding:9.2,wardPairs:5.92,bedside:6.96,medic:8.24,wardConsent:9.84,habit:10.16,sample:9.36,
 orderly:9.12,intercom:8.48,wardBorrow:9.76,corridor:9.28,wardWatch:7.84,latch:5.84,monday:10.48,
 open:5.52,wardFace:6.4,veil:8.88,wardHesitate:5.52,wardTrigger:7.52,wardTwice:6.4,wardSeal:4.4,
 alarm:7.36,curtain:6.32,wardAfter:6.8,dutybook:6.72,files:9.2,cabin:7.6
};
const recoveryDeckSeconds={
 hand:8.08,homeWounded:6.8,report:6.72,homeAdmiral:7.84,name:8.24,homePeople:9.12,thanks:9.68,
 linen:5.84,letters:5.68,homeHelm:9.28,homeQuestion:6.56,homeChange:6.4,chairback:8,
 homeWrist:9.92,homeDispatch:9.76,map:11.84,homeSpread:10.32,homeScientist:9.36,home:6.56
};
function rescueSpeechCue(){
 const m=p?.mission;
 return m?.reportCue||m?.wardCue||m?.striderDeckCue;
}
// The stroke belongs to this rendering only. A restored curtain is already down.
let closingWardPanel=null;
function wardShutterMoving(){
 return !!closingWardPanel?.isConnected&&mode==='station'&&lastPortTab==='president';
}
function rescueSpeechLength(key){
 return recoveryDeckSeconds[key]??wardSeconds[key]??striderDeckSeconds[key]??badlandsCallSeconds[key]??Math.max(3.5,rescueTalk[key][1].length*.065);
}
function sampleRescueSpeech(cue,dt=0){
 const [actor,line]=rescueTalk[cue.key],time=AudioDeck.recordedTime?.(VoiceBank.key(line,actor));
 cue.age=Number.isFinite(time)?time:cue.age+dt;
}
function updateRescueDialogue(dt){
 const cue=rescueSpeechCue();
 if(!cue||wardShutterMoving())return;
 const key=cue.key,length=rescueSpeechLength(key);
 sampleRescueSpeech(cue,dt);
 if(key==='choose'||key==='alarm'||key==='letters'||key==='linen'){cue.age=Math.min(cue.age,length);return}
 if(cue.age>=length+.45&&!AudioDeck.isSpeaking())presidentialAction('next');
}
// Registration in the painting's 1000 × 563 frame. The left edge of the
// pane follows Kade's collar and shoulder plate. The sill recedes to port.
function wardGlass(key,closing){
 const sealed=key==='curtain'||key==='wardAfter';
 const blades=Array.from({length:16},(_,i)=>{
  const y=i*30;
  return '<path d="M712 '+(y-34)+' L980 '+(y-33+i*3)+' v34 L712 '+(y-3)+'Z" fill="url(#ward-alloy)" stroke="#171c1c" stroke-width="2"/>'+
   '<path d="M722 '+(y-31)+' L972 '+(y-30+i*3)+'" stroke="#d6c9a4" stroke-opacity=".3"/>'+
   [737,935].map(x=>{
    const h=y-19+(x-712)*i*3/268;
    return '<path d="M'+x+' '+h+'h7" stroke="#0f1519" stroke-width="5" stroke-linecap="round"/>'+
     '<path d="M'+x+' '+(h+1)+'h5" stroke="#849092" stroke-width="1.5"/>';
   }).join('');
 }).join('');
 return `<svg class="ward-glass ${sealed?'sealed':'open'}${sealed&&closing?' closing':''}" viewBox="0 0 1000 563" preserveAspectRatio="none" aria-hidden="true">
  <defs>
   <clipPath id="ward-pane"><path d="M721 0H975V479L779 439V428L793 427L796 411Q786 352 765 328Q752 314 722 298Z"/></clipPath>
   <linearGradient id="ward-alloy" x2="0" y2="1">
    <stop stop-color="#798083"/><stop offset=".15" stop-color="#3c494f"/><stop offset=".66" stop-color="#2e373c"/><stop offset=".93" stop-color="#171f24"/><stop offset="1" stop-color="#727069"/>
   </linearGradient>
   <pattern id="ward-pitting" patternUnits="userSpaceOnUse" width="71" height="47">
    <path d="M4 3l17 1m-8 1h4m29 13h16M12 38l26 3M58 45h6" fill="none" stroke="#c6d3ce" stroke-opacity=".14" stroke-width=".6"/>
    <path d="M19 27h6m9-14h24m-5 20h7M0 31h8" stroke="#040d15" stroke-opacity=".26" stroke-width=".8"/>
   </pattern>
   <linearGradient id="ward-reflection">
    <stop stop-color="#090e13" stop-opacity=".85"/><stop offset=".17" stop-color="#ffbd72" stop-opacity=".12"/><stop offset=".38" stop-color="#07161e" stop-opacity=".35"/><stop offset=".9" stop-color="#fff3cc" stop-opacity=".11"/><stop offset="1" stop-color="#060f15" stop-opacity=".7"/>
   </linearGradient>
  </defs>
  <g clip-path="url(#ward-pane)">
   <path class="ward-filament" pathLength="100" d="M768 359C770 331 830 340 797 300S860 260 848 205Q845 168 880 140" fill="none" stroke="#dedbff" stroke-linecap="round" stroke-width="2"/>
   ${sealed?`<g class="ward-blades">${blades}
    <path d="M718 406L978 452V482L718 434Z" fill="#161e22" stroke="#a48b65" stroke-width="3"/>
    <path d="M720 414L978 460" stroke="#cb9555" stroke-width="7" stroke-dasharray="14 9"/>
    <path d="M715 -20H980V492L715 450Z" fill="url(#ward-pitting)"/>
    <path d="M715 -20H980V492L715 450Z" fill="url(#ward-reflection)"/>
   </g>`:''}
   <path d="M968 0V478" stroke="#100f10" stroke-width="9" opacity=".64"/>
   <rect x="947" y="290" width="27" height="48" rx="4" fill="#1b2228" stroke="#867967" stroke-width="2"/>
   <rect class="ward-catch" x="955" y="298" width="10" height="20" rx="2"/>
   <path d="M954 328h12" stroke="#717477" stroke-width="3"/>
  </g>
 </svg>`;
}
// The last radio line plays over the wide view. Cut to the speaker at
// the bench, and only reveal the remembered room after Rook asks.
const repairBerthShots={
 intercom:'Strider calls the arrivals from the machine shop above the red approach lights.',
 roster:'Rook and Strider at the machine shop counter, three loose nameplates on the steel beside the ledger.',
 strider:'Captain Strider turns to Kade in the light of the machinist’s lamp.',
 kade:'Kade looks across at Strider, a smile just breaking through.',
 bunks:'The brass hook at bunk 47 is empty. The next bunks still have their plates.',
 signatures:'The back of the duty roster is covered with the crew’s signatures.',
 letters:'Bundles of unsent letters on an upright piano beside a photograph of a brother and sister.',
 linen:'A sort slip is pinned to a white shirt. A folded note peeks out of its pocket.',
 parcel:'Kade walks out to the repair bay. On the bench lies a cap with a white stitch under its peak.'
};
function repairBerthShot(key){
 const shot=({berth:'intercom',third:'intercom',selvedge:'intercom',clear:'intercom',boots:'strider',chair:'kade',crew:'bunks',duty:'signatures',frequency:'strider',
  choose:'roster',aunt:'bunks',wall:'letters',ticket:'roster',nurse:'linen',ready:'parcel'})[key]||'roster';
 return {art:'badlands-'+shot,alt:repairBerthShots[shot]};
}
function repairBerthScene(lines,key){
 const scene=repairBerthShot(key);
 // The choice can sit open indefinitely. Do not load a branch until
 // it has been selected, or show its illustration in the other answer.
 const next=lines[lines.indexOf(key)+1];
 if(next&&key!=='choose'){
  const shot=repairBerthShot(next);
  if(shot.art!==scene.art)Art.cache('art/'+shot.art+'.webp');
 }
 return {...presidentialRooms.roster,...scene,layout:'story-illustration cedar-gallery strider-gallery',unshaded:true};
}
// Hold the seated interview apart from the rescue. The audience sees
// the evidence and the lieutenant before Rook and Kade get to the door.
const wardShots={
 rail:'A lit deck lamp and heavy work gloves abandoned at an empty marshalling rail.',
 pairs:'Kade and Rook listen at a branch in the service hall, under the green pipe.',
 ward:'Ivers sits by the speaker in the infirmary. Chancellor Vey is across the glass.',
 ivers:'The price tag is still on the gown. Ivers looks up, her left arm in a sling.',
 vey:'Vey leans towards the microphone on the other side of the window.',
 lieutenant:'The lieutenant looks down at the book instead of meeting the president’s eyes.',
 duty:'Six ticks on the open duty ledger. The medical recorder is beside it.',
 echo:'An unattended radio transmits from the floor under the green pipe.',
 rescue:'Ivers recognises Kade in the doorway.',
 mirror:'Rook sees the president’s reflection beside Vey. A blue thread has reached the glass.',
 shutter:'Rook and Kade at the partition. A blue thread climbs the pane beside Kade.',
 cape:'Ivers wears Rook’s flight jacket over her sling like a cape.'
};
const infirmaryCuts={
 wardLanding:'rail',wardPairs:'pairs',bedside:'ivers',medic:'ward',wardConsent:'lieutenant',
 habit:'ivers',sample:'vey',orderly:'duty',intercom:'lieutenant',wardBorrow:'vey',
 corridor:'rail',wardWatch:'echo',latch:'pairs',monday:'rescue',open:'rescue',
 wardFace:'mirror',veil:'mirror',wardHesitate:'shutter',wardTrigger:'mirror',wardTwice:'shutter',
 wardSeal:'shutter',alarm:'shutter',curtain:'shutter',wardAfter:'shutter',dutybook:'duty',files:'duty',cabin:'cape'
};
function infirmaryScene(lines,key){
 const shot=infirmaryCuts[key]||'ward',next=infirmaryCuts[lines[lines.indexOf(key)+1]];
 if(next&&next!==shot)Art.cache('art/prison-'+next+'.webp');
 const sealed=key==='curtain'||key==='wardAfter';
 // Dissolving from the bare shutter painting would briefly reopen it.
 return {...presidentialRooms.ward,art:'prison-'+shot,cut:key==='dutybook',
  alt:sealed?'Metal slats cover the glass beside Kade. The latch shines green.':wardShots[shot],
  layout:'story-illustration cedar-gallery infirmary-gallery',unshaded:true};
}
const recoveryDeckCuts={
 hand:'steps',homeWounded:'steps',report:'recorder',homeAdmiral:'chair',name:'introduction',
 homePeople:'chair',thanks:'letter',letters:'plate',linen:'fold',homeHelm:'orders',
 homeQuestion:'saucer',homeChange:'saucer',chairback:'saucer',homeWrist:'wrist',
 homeDispatch:'orders',map:'letter',homeSpread:'wrist',homeScientist:'messenger',home:'bunk'
};
const recoveryDeckShots={
 steps:'Ivers walks past an empty stretcher with Rook’s jacket over her sling. Ward follows.',
 recorder:'Kade has set the ward recorder and the closed ledger on the recovery desk.',
 chair:'Orrel pulls out a chair beside the brass lamp.',
 introduction:'Orrel and Ivers meet on Night Ferry’s recovery deck.',
 letter:'A blank sheet lies in front of Ivers. Kade stands beside her.',
 plate:'Strider’s brass nameplate beside an open envelope.',
 fold:'Two halves of the laundry ticket on striped linen beside an envelope.',
 saucer:'Rook and Kade exchange a look. An empty saucer sits on the sill.',
 wrist:'Ivers looks up at Rook from the desk.',
 orders:'Four dispatches by the duty book. Someone has circled the fourth signature.',
 messenger:'Ward takes the original documents through the mess hatch.',
 bunk:'A reading lamp shines on the ladder of an empty bunk.'
};
function recoveryDeckScene(lines,key){
 const shot=recoveryDeckCuts[key]||'steps',next=recoveryDeckCuts[lines[lines.indexOf(key)+1]];
 if(next&&next!==shot)Art.cache('art/night-ferry-'+next+'.webp');
 return {...presidentialRooms.report,art:'night-ferry-'+shot,alt:recoveryDeckShots[shot],
  layout:'story-illustration cedar-gallery recovery-gallery',unshaded:true};
}
// The ship changed systems overnight. Keep the earlier blueprint welcome
// in Forge Vale. These interior angles also work for old Hamburg saves.
const flightLineCuts={
 bunk:'relief',ashore:'relief',
 proof:'infirmary-slip',live:'infirmary-slip',terms:'infirmary-slip',question:'infirmary-slip',
 promise:'infirmary-slip',roster:'infirmary-slip',alive:'infirmary-slip',
 sail:'other-bay',offer:'wingmen',lead:'wingmen'
};
const flightLineShots={
 relief:'Ward leans against the jamb beside Rook’s bunk. Behind them a ladder leads to the top berth.',
 'infirmary-slip':'Orrel watches Kade across the table. Rook studies two halves of a laundry ticket.',
 'other-bay':'Hasumi says goodbye to Rook beneath the hangar crane.',
 wingmen:'Ward and Kade flank Rook on the flight line. A flight suit hangs from a pipe behind Ward.'
};
function flightLineScene(lines,key){
 const shot=flightLineCuts[key]||'relief',next=flightLineCuts[lines[lines.indexOf(key)+1]];
 if(next&&next!==shot)Art.cache('art/night-ferry-'+next+'.webp');
 return {...presidentialRooms.brief,art:'night-ferry-'+shot,alt:flightLineShots[shot]};
}
function showPresidentialRoom(closing=false){
 const room=presidentialRoom();if(!room)return;
 if(room==='brief'&&!p.mission&&p.ferryCrossed)p.rescueOfferOpen=true;
 closingWardPanel=null;
 if(room==='ward'||room==='report')p.mission.rescueVisit=room;
 const lines=rescueLines(room),key=rescueLine(room);
 let offset=0;
 if(room==='ward'||room==='report'){
  const m=p.mission,field=room==='ward'?'wardCue':'reportCue';
  if(m[field]?.key!==key)m[field]={key,age:0};
  offset=m[field].age>=rescueSpeechLength(key)?null:m[field].age;
 }
 if(room==='roster'){
  const m=p.mission;
  if(key==='crew'&&p.bunkRail?.copy&&!p.bunkRail.found){
   p.bunkRail.found=true;
   log('Selvedge · '+bunkHookNote());
  }
  recordBuffaloCheckpoint();
  if(m.striderDeckCue?.key!==key)m.striderDeckCue={key,age:0};
  offset=m.striderDeckCue.age;
  // Let a matching live take run through touchdown without seeking or
  // reloading the file. A later Continue starts the take at its saved age.
  if(m.rescuePending?.includes(key)&&AudioDeck.isSpeaking()&&
     Number.isFinite(AudioDeck.recordedTime?.(VoiceBank.key(rescueTalk[key][1],rescueTalk[key][0]))))offset=null;
  if(offset>=(striderDeckSeconds[key]??badlandsCallSeconds[key]??Infinity))offset=null;
 }
 const act=(label,action,primary=false)=>button(label,'president:'+action,primary?'act primary':'act');
 let actions=act(key===lines.at(-1)?'Return to the concourse':'Continue','next',true);
 if(key==='offer')actions=act('Bring the president home','sign',true)+act('Let me refit first','later');
 if(key==='alarm')actions=act('Close the visitors’ shutter','shutter',true);
 if(key==='letters')actions=act('Slip the plate into the envelope','next',true);
 if(key==='linen')actions=act('Address the reply to the laundry','next',true);
 if(key==='choose')actions=act('Ask about the missing crew','aunt',true)+act('Ask about the laundry ticket','ticket');
 if(key==='choose'&&p.bunkRail?.found)actions='<aside class="timing-strip"><strong>Rook’s notes</strong> '+esc(bunkHookNote())+'</aside>'+actions;
 let scene=room==='roster'?repairBerthScene(lines,key):presidentialRooms[room];
 if(room==='roster'&&key==='ticket')scene={...presidentialRooms.roster,paper:infirmaryTicket()};
 if(room==='brief')scene=flightLineScene(lines,key);
 if(room==='brief'&&['proof','live'].includes(key)){
  scene={...scene,paper:infirmaryTicket(key==='live')};
  if(key==='proof')actions=act('Join the two halves','next',true);
 }
 if(room==='ward')scene=infirmaryScene(lines,key);
 if(room==='report')scene=recoveryDeckScene(lines,key);
 const latching=closing&&key==='curtain';
 if(latching)AudioDeck.stopVoice();
 showPortDialogue('president',scene,rescueTalk[key],actions,latching?null:offset,undefined,null,key==='offer'?ferryPreflight():'');
 if(!scene.paper)ui.classList.add('story-illustration');
 if(scene.art==='prison-shutter'){
  const camera=backdrop.querySelector('.story-camera');
  if(camera){
   camera.classList.add('ward-camera');
   camera.setAttribute('aria-label',scene.alt);
   camera.innerHTML=wardGlass(key,closing);
  }
  if(latching){
   const dialogue=ui.querySelector('.hearth-dialogue');
   const stroke=backdrop.querySelector('.ward-blades')?.getAnimations?.()[0];
   const speak=()=>AudioDeck.speak(rescueTalk[key][1],rescueTalk[key][0]);
   // Continue restores a sealed window. Only a live closing stroke delays the line.
   if(!stroke||!dialogue){speak();return}
   closingWardPanel=dialogue;
   dialogue.inert=true;dialogue.style.visibility='hidden';
   const finish=()=>{
    if(closingWardPanel!==dialogue)return;
    closingWardPanel=null;
    if(!dialogue.isConnected||mode!=='station'||lastPortTab!=='president'||presidentialRoom()!=='ward'||rescueLine('ward')!==key)return;
    dialogue.inert=false;dialogue.style.visibility='';speak();ensurePadFocus();
   };
   stroke.finished.then(finish,finish);
  }
 }
}
function presidentialAction(action){
 if(wardShutterMoving())return;
 const room=presidentialRoom();if(!room||mode!=='station'||lastPortTab!=='president')return;
 const key=rescueLine(room),m=p.mission;
 if(key==='offer'){
  if(action==='later'){p.rescueOfferOpen=false;p.rescueBookmark=key;AudioDeck.stopVoice();stationPage('concourse');save()}
  if(action==='sign')startMission('story',10,{signed:true});return;
 }
 if(key==='choose'){if(!['aunt','ticket'].includes(action))return;p.plateQuestion=action}
 else if(key==='alarm'){if(action!=='shutter')return}
 else if(action!=='next')return;
 const lines=rescueLines(room),next=lines[lines.indexOf(key)+1];
 if(next){if(m)m.rescueLine=next;else p.rescueBookmark=next;showPresidentialRoom(key==='alarm');if(key==='alarm')sound('ward-shutter',{pan:.35});return}
 if(room==='ward'){p.iversAboard=true;p.wardRecorder='Kade';log('Frostline · Ivers boarded Kade’s fighter with the prison ward recorder.')}
 if(room==='report'){
  p.iversAboard=false;p.wardRecorder='Vigil';p.rank=Math.max(19,p.rank||1);
  log('Night Ferry · Ivers asked for Strider’s family address. The scientists have the ward records.');
  if(p.vigilSurvey&&p.striderFell&&p.plateQuestion){
   p.greyfinPost='waiting';
   log('Hearth · Orrel signed a visitor pass. Strider’s sister will leave word at passenger enquiries on the landing concourse.');
  }
 }
 delete m.rescueVisit;delete m.rescueLine;delete m.rescuePending;delete m.striderDeckCue;delete m.wardCue;delete m.reportCue;AudioDeck.stopVoice();progressStage();stationPage('concourse');save();
}
function plotRescueCourse(){
 p.rescueCourse=true;const dest=rescueOriginSystem(),path=systemPath(p.system,dest);
 learnPassagePath(path);p.knownSystems=[...new Set([...(p.knownSystems||[]),...path])];routeEnd=dest===p.system?null:dest;
 const e=routeTarget()||laneRoutePort(ferryName);if(e)objectiveId=focusId=e.id;
 notify('Orrel is waiting aboard Night Ferry.');save();
}
// The last approach order can still be playing as the berth goes dark.
// Keep its place across the change from the radio to the deck dialogue.
function carryBadlandsOrder(m,key){
 const watch=m.expeditionState?.vigilAmbush,length=badlandsCallSeconds[key];
 if(!watch||!length||watch.calls[0]!==key)return;
 if(radio?.orderBook===watch)rememberFlightOrderRecording();
 const cue=watch.orderRecording;
 if(cue?.key!==key)return;
 const [actor,line]=rescueTalk[key];
 const elapsed=Number.isFinite(cue.remaining)?length+.35-cue.remaining:
  cue.voice===VoiceBank.key(line,actor)?cue.time:null;
 if(Number.isFinite(elapsed))m.striderDeckCue={key,age:clamp(elapsed,0,length)};
}
function landRescueLeg(){
 if(p.mission.expeditionState?.prisonArrival){stopFrostlineRecall(p.mission.expeditionState.prisonArrival);rememberPrisonWing(p.mission.expeditionState)}
 if(p.mission.expeditionState?.prisonReturn&&!p.mission.prisonSettled){
  stopFrostlineRecall(p.mission.expeditionState.prisonReturn);
  p.mission.prisonSettled=true;p.mission.legacyReward=p.mission.balancePaid=10000;p.credits+=10000;
  log('Night Ferry · 10,000 cr for bringing President Ivers home.');
 }
 const m=p.mission,calls=[...(m.expeditionState?.vigilAmbush?.calls||[]),...(m.expeditionCalls||[])];
 if(rescueTalk[m.rescueOnAir]?.[1]===radio?.line&&AudioDeck.isSpeaking())calls.unshift(m.rescueOnAir);
 carryBadlandsOrder(m,calls[0]);
 m.rescuePending=calls;m.expeditionCalls=[];delete m.rescueOnAir;finishExpeditionLeg();
}
function migratePresidentialRescue(){
 const m=p.mission,old=m.step,n=m.n;m.rescueRevision=1;m.legacyReward=19300;m.step=[5,5,6,8][old]??0;m.n=0;
 m.system=step().system;const s=expeditionState();
 if(old===1){s.phase='prototypes';s.legacyGate=true;s.lost.push('dish');for(let i=0;i<Math.min(3,n);i++)s.lost.push('prototype'+i)}
 if(old===2){s.phase='berth';if(p.port==='Prison Station Mitchell'&&p.system==='Alaska')m.step=7}
 if(old===3){p.iversAboard=true;p.wardRecorder='Kade';if(Number.isFinite(m.escortState?.health))m.expeditionHull={kade:Math.max(1,900*m.escortState.health/150)}}
 delete m.escortState;learnMissionRoutes();
}
const rescueSites={
 entry:[-24000,470,31800],buffalo:[-11900,190,22200],shortIn:[-4200,-330,33300],shortOut:[14600,-420,-15100],
 dish:[20200,680,-24100],muster:[6900,550,-33300],gate:[-2540,310,-46450],
 alaskaGate:[6200,410,24100],prison:[-11200,-450,-29000],recovery:[-10400,-500,-36000]
};
const rescueFenceMarks=[[2200,600,-37500],[860,430,-40000],[1400,500,-41600],[-500,380,-43500],[-1500,390,-44900]];
function rescueMouth(key){return world.find(e=>e.rescueMouth===key)}
function placeBadlandsFolds(charted){
 const ends=[['shortIn','Badlands inner fold',[36040,0,76380],82],['shortOut','Badlands outer fold',[68033,-5000,36720],83]];
 for(const [key,name,survey,portalIndex] of ends){
  if(rescueMouth(key))continue;
  const pos=charted?slateSurveyPoint(...survey):rescueSites[key].slice();
  const angle=key==='shortIn'?50*Math.PI/180:0;
  const heading=charted?surveyFormation(survey,[Math.cos(angle/2),0,Math.sin(angle/2),0]).yaw:0;
  add('hole',name,pos,{rescueMouth:key,destination:'New York',portalIndex,chartedFold:charted,yaw:heading,r:55,scale:25});
 }
}
function rescueSector(){
 if(p.system==='New York'&&chartedFrostline()){placeFrostlineGate();placeFrostlinePlatforms()}
 if(p.system==='New York'&&(p.vigilSurvey||!p.mission?.rescueRevision&&(p.hearthSurvey||p.slot==='free'&&p.hearthHorizon))){
  Art.cache('art/badlands-slate.webp');
  const quay=laneRoutePort('Buffalo Base');Object.assign(quay,{badlandsQuay:true,r:266,scale:1,pos:slateSurveyPoint(...hearthPorts['Buffalo Base']),
   concourseNotice:'Machine shop receiving is at the lower berth under the red lamps. Keep the crane track clear while unloading.'});
 }
 if(p.system==='New York'&&(p.vigilSurvey||p.slot==='free'&&p.hearthHorizon))placeBadlandsFolds(true);
 if(p.system==='Alaska'){
  const prison=laneRoutePort('Prison Station Mitchell');
  if(prison)Object.assign(prison,{prisonWard:true,scale:37,r:118});
  if(chartedPrison())placePrisonSystem();
 }
 if(p.slot!=='classic')return;
 const active=!!p.mission?.rescueRevision,origin=rescueOriginSystem();
 if(p.chapter===10&&!p.mission&&p.system===origin&&!laneRoutePort(ferryName))campaignDockTarget({carrier:true,targetName:ferryName});
 if(!active&&!p.striderFell)return;
 function hole(key,name,pos,destination,portalIndex){add('hole',name,pos.slice(),{rescueMouth:key,destination,portalIndex,r:55,scale:25})}
 if(active&&p.system===origin&&p.system!=='New York'){
  if(p.vigilSurvey&&origin==='Texas')laneRoutePort('hole:New York').rescueMouth='departure';
  else hole('departure','Badlands debris passage',V.add(laneRoutePort(ferryName)?.pos||kesselFerry,[9200,470,13400]),'New York',81);
 }
 if(p.system==='Alaska'){
  laneRoutePort('gate:New York').pos=prisonGatePosition().slice();
  const prison=laneRoutePort('Prison Station Mitchell');prison.pos=prisonPosition().slice();
 }
 if(p.system!=='New York')return;
 if(active){
  if(p.vigilSurvey&&origin==='Texas'){
   const entry=laneRoutePort('hole:Texas');entry.rescueMouth='entry';entry.pos=slateSurveyPoint(...hearthPorts['hole:Texas']);
  }else hole('entry','Carrier debris passage',rescueSites.entry,origin,81);
 }
 placeBadlandsFolds(!!p.vigilSurvey);
 laneRoutePort('Buffalo Base').pos=p.vigilSurvey?slateSurveyPoint(...hearthPorts['Buffalo Base']):rescueSites.buffalo.slice();if(!chartedFrostline())laneRoutePort('gate:Alaska').pos=rescueSites.gate.slice();
 const carrier=laneRoutePort(ferryName);if(carrier)placeRecoveryFerry(carrier,p.mission?.expeditionState?.prisonReturn);
 if(chartedFrostline())return;
 const rng=seeded('Badlands mine boundary');for(let j=0;j<rescueFenceMarks.length;j++){
  const a=rescueFenceMarks[j],b=rescueFenceMarks[j+1]||rescueSites.gate,side=V.unit(V.cross(V.sub(b,a),[0,1,0]));
  for(let i=0;i<7;i++)for(const sign of [-1,1]){
   const mid=V.mix(a,b,(i+.5)/7),pos=V.add(V.add(mid,V.mul(side,sign*(105+rng()*105))),[0,(rng()-.5)*100,0]);
   const id='fence/'+j+'/'+i+'/'+sign;if(p.clearedFenceMines?.includes(id))continue;
   add('hazard','Exclusion mine',pos,{fenceMine:id,hazardType:'minefield',r:7,scale:2.3,health:22,trigger:32,damage:58});
  }
 }
}
function rescueGate(){return laneRoutePort(p.system==='Alaska'?'gate:New York':'gate:Alaska')}
function rescuePortal(){
 switch(expeditionLeg()){
 case 'rescueDeparture':return rescueMouth('departure');
 case 'rescueShortcut':return rescueMouth('shortIn');
 case 'rescueFence':case 'rescueEscape':return rescueGate();
 }return null;
}
function silentPrison(port){
 return port.prisonWard&&['rescuePrison','rescueEscape'].includes(expeditionLeg());
}
function rescueBerth(){
 const phase=expeditionState().phase;
 if(phase!=='berth'&&!(expeditionLeg()==='rescuePrison'&&phase==='landing'))return null;
 const name=({rescueAmbush:'Buffalo Base',rescuePrison:'Prison Station Mitchell',rescueHome:ferryName})[expeditionLeg()];return name&&laneRoutePort(name);
}
function rescuePhase(phase,...calls){
 const s=expeditionState();world=world.filter(e=>!e.expeditionMark);s.checkpoint=flight.pos.slice();queueExpedition(...calls);expeditionPhase(phase);
}
function rescueActor(role,name,model,pos,hull,foe=false,options={}){
 return expeditionActor(role,name,model,pos,hull,foe,{health:p.mission.expeditionHull?.[role]??hull,gunIndex:foe?6:8,faction:foe?'Liberty Navy':'The Order',...options});
}
function rescueWing(prefix,name,n,at,model=6,options={}){
 for(let i=0;i<n;i++)rescueActor(prefix+i,name+' '+(i+1),model,V.add(at,[(i%3-1)*143,40+45*(i%2),155+i*83]),options.hull||190,true,{passSlot:i,...options});
}
function rescueCruiser(role,name,at,foe=false,choir=false){
 return rescueActor(role,name,choir?39:35,at,choir?5100:3100,foe,{vesselClass:choir?'Choir gate ship':'Concord cruiser',faction:choir?'Nomads':'Liberty Navy',capital:true,rescueCapital:true,blockadeFoe:foe,gunIndex:reliefGunIndex(true),r:choir?75:58,scale:choir?48:32});
}
function rescueMark(name,at){return expeditionMark(name,at)}
function rescueOrigin(){
 const s=expeditionState();if(s.origin)return s.origin;
 const starts={rescueDeparture:laneRoutePort(ferryName)?.pos,rescueAmbush:rescueMouth('entry')?.pos,rescueShortcut:laneRoutePort('Buffalo Base')?.pos,
  rescueFence:rescueMouth('shortOut')?.pos,rescuePrison:prisonGatePosition(),rescueEscape:prisonPosition(),rescueHome:rescueGate()?.pos||rescueSites.gate};
 return s.origin=(starts[s.leg]||flight.pos).slice();
}
function rescueCameraActive(){
 const s=p?.mission?.expeditionState;return !!(step()?.president&&p.mission.system===p.system&&s&&!s.manualCamera&&
  (s.phase==='sacrifice'&&(!s.prisonEscape||s.prisonEscape.fuseAt==null||s.prisonEscape.clock-s.prisonEscape.fuseAt<21)||s.phase==='reveal'&&(s.prisonReturn?s.prisonReturn.clock-s.prisonReturn.revealAt<20&&!s.prisonReturn.heard.includes('carrierInvitation'):s.age<9)));
}
// The flight monitor in the released carrier scene selects Cam_4a. It
// interpolates to the second camera for four seconds and holds that framing.
const recoveryCameraStart={eye:[64782.5,83.02621,17634.98],basis:[
 [-.998454,0,.055580],[-.009985,.983731,-.179371],[-.054676,-.179649,-.982210]],fov:0};
const recoveryCameraEnd={eye:[64773,174.2537,17593.22],basis:[
 [-.996902,0,.078651],[.008809,.993708,.111652],[-.078156,.111998,-.990630]],fov:0};
function recoveryRevealCamera(seconds,aspect){
 const pose=blendCamera(recoveryCameraStart,recoveryCameraEnd,smoothStep(clamp(seconds/4,0,1)));
 const surveyEye=slateSurveyPoint(...pose.eye);
 const axes=pose.basis.map(row=>V.unit(V.sub(slateSurveyPoint(...V.add(pose.eye,row)),surveyEye)));
 const eye=V.add(frostlineRecovery(),V.sub(surveyEye,slateSurveyPoint(64810,235,18400)));
 return {eye,basis:[axes[0],axes[1],V.mul(axes[2],-1)],fov:2*Math.atan(Math.tan(35*Math.PI/180)/aspect)};
}
function rescueCamera(chase){
 const s=expeditionState(),sacrifice=s.phase==='sacrifice',length=sacrifice?16:9,at=sacrifice?s.impact:frostlineRecovery();
 if(sacrifice&&s.prisonEscape)return prisonRamCamera(s);
 if(s.prisonReturn){
  const c=renderer.canvas,aspect=(c.clientWidth||c.width||16)/(c.clientHeight||c.height||9);
  return recoveryRevealCamera(s.prisonReturn.clock-s.prisonReturn.revealAt,aspect);
 }
 const subject=sacrifice&&expeditionShip('strider'),focus=subject?V.mix(subject.pos,at,clamp(s.age/length,0,1)):at;
 const eye=V.add(focus,sacrifice?[-300+s.age*3,103,-330]:[-180+s.age*5,68,-260]);
 const mix=smoothStep(clamp(s.age/1.8,0,1))*smoothStep(clamp((length-s.age)/1.8,0,1));
 return blendCamera(chase,lookAt(eye,focus,.92),mix);
}
function bringCarrierToMeridian(){
 const m=p.mission;if(!m.ferryOrigin)m.ferryOrigin=rescueOriginSystem();
 p.campaignPorts=(p.campaignPorts||[]).filter(port=>port.name!==ferryName||port.system==='New York');
 const carrier=campaignDockTarget({carrier:true,targetName:ferryName});placeRecoveryFerry(carrier,m.expeditionState?.prisonReturn);carrier.gunIndex=reliefGunIndex(true);return carrier;
}
function rescueGateOffset(offset){return V.add(rescueGate().pos,offset)}
function vigilEscortSlot(role){return [role==='kade'?-45:45,0,-14]}
// Only a live crossing supplies an exit attitude. A restored encounter
// already has individual positions, including pilots who broke formation.
function releaseVigilWing(){
 for(const role of ['kade','ward']){
  const e=expeditionShip(role);
  if(!e)continue;
  e.pos=mountToWorld(vigilEscortSlot(role),flight.pos,flight.direction,1);
  e.vel=flight.vel.slice();
  e.yaw=flight.yaw;e.pitch=flight.pitch;e.roll=flight.roll;
 }
}
function buildRescueFlight(){
 const s=expeditionState(),phase=s.phase,leg=s.leg,home=s.checkpoint||rescueOrigin();
 const lower=s.vigilArray;
 const arrival=p.vigilSurvey&&leg==='rescueAmbush';
 const kadeSite=s.prisonReturn?slateSurveyPoint(79977,0,11930):s.prisonEscape?[65065,0,15530]:s.prisonArrival?[65405,0,33975]:lower?slateSurveyPoint(67767,-4690,36445):s.vigilDeparture?[-18220,0,-72425]:s.vigilFold?slateSurveyPoint(26469,248,74510):arrival?slateSurveyPoint(15425,0,83660):V.add(home,[95,75,140]);
 const wardSite=s.prisonReturn?slateSurveyPoint(79780,0,12244):s.prisonEscape?[65065,0,15630]:s.prisonArrival?[65355,0,33925]:lower?slateSurveyPoint(67801,-4726,36364):s.vigilDeparture?[-18120,0,-72400]:s.vigilFold?slateSurveyPoint(26235,253,74407):arrival?slateSurveyPoint(15500,0,83760):V.add(home,[-90,60,160]);
 const kadeBearing=s.prisonReturn?recoveryPrincipalBearing('kade'):lower?surveyFormation([67767,-4690,36445],[-.3,0,1,.0213]):s.vigilDeparture?tidehavenBearing([-.3,0,1,.0213]):{};
 const wardBearing=s.prisonReturn?recoveryPrincipalBearing('ward'):lower?surveyFormation([67801,-4726,36364],[-.3584,.0175,.9331,.0213]):s.vigilDeparture?tidehavenBearing([-.3584,.0175,.9331,.0213]):{};
 const wing=s.prisonArrival||s.prisonEscape||s.prisonReturn?p.mission.prisonWing:null;
 const kade=rescueActor('kade','Nami Kade',6,kadeSite,900,false,{vesselClass:'Wing fighter',...wing?.kade,yaw:s.prisonArrival?Math.PI:kadeBearing.yaw||0,pitch:kadeBearing.pitch||0,roll:kadeBearing.roll||0});
 if(leg==='rescuePrison'&&kade){
  const prison=laneRoutePort('Prison Station Mitchell');
  if(phase==='berth'){
   kade.docked=true;kade.npcPort=null;kade.pos=berthFrame(prison).inside;kade.vel=[0,0,0];
  }else if(phase==='landing'&&!kade.npcPort&&!kade.docked){
   // Restore the original approach rather than drawing a second arc from mid-tunnel.
   const saved=s.kadeApproach;
   if(saved)Object.assign(kade,{pos:saved.start.slice(),vel:saved.velocity.slice(),yaw:saved.yaw,pitch:saved.pitch,roll:saved.roll});
   queueNpcBerth(kade,prison,true);
   if(saved&&kade.npcPort?.phase==='approach'){
    const visit=kade.npcPort,route=visit.berthRoute;
    route.duration+=saved.hold-route.hold;route.hold=saved.hold;visit.duration=route.duration;
    const age=Math.min(saved.age,visit.duration);
    Object.assign(prison.shutterCycle,{start:worldClock-age,until:worldClock-age+visit.duration+.8,from:saved.opening});
    updateNpcPort(kade,age);
   }
  }
 }
 rescueActor('ward','Ellis Ward',6,wardSite,830,false,{vesselClass:'Wing fighter',...wing?.ward,yaw:s.prisonArrival?Math.PI:wardBearing.yaw||0,pitch:wardBearing.pitch||0,roll:wardBearing.roll||0});
 if(s.vigilAmbush||s.vigilFold)buildBadlandsWatch(s);
 else if(leg==='rescueAmbush'&&phase==='ambush')rescueWing('watch','Border picket',5,p.vigilSurvey?slateSurveyPoint(15570,300,81822):V.add(rescueSites.entry,[160,130,-450]));
 if(leg==='rescueFence'){
  if(s.vigilArray)buildBadlandsArray(s);
  if(!s.vigilArray&&phase!=='start'&&!s.legacyGate){
   rescueActor('dish','Wake-tracking array',0,rescueSites.dish.slice(),780,true,{structure:true,rescueDish:true,r:40,scale:24,shield:180});
   for(let i=0;i<3;i++)rescueActor('battery'+i,'Tracking station battery '+(i+1),0,V.add(rescueSites.dish,[(i-1)*310,75,i===1?-270:210]),350,true,{structure:true,yardBattery:true,r:22,scale:11,gunIndex:reliefGunIndex(true),blockadeFoe:true});
   if(s.heard.includes('scramble'))rescueWing('screen','Listening station intercept',5,V.add(rescueSites.dish,[-250,90,330]));
  }
  if(!s.vigilArray&&['muster','fence','prototypes','codes','open'].includes(phase)){
   rescueCruiser('strider','CNS Greyfin',V.add(rescueSites.muster,[-100,100,280]));
   rescueCruiser('tender','CNS Downriver',V.add(rescueSites.muster,[150,140,350]));
  }
  if(s.vigilArray?.gateWatch)buildFrostlineWatch(s);
  else if(['prototypes','codes','open'].includes(phase)){
   const hullIndex=U.ships.findIndex(q=>q.name==='Morrowglass');
   rescueWing('prototype','Morrowglass test flight',3,rescueGateOffset([100,80,480]),U.ships[hullIndex].model,{hull:330,hullIndex,gunIndex:U.guns.findIndex(g=>g.name==='Afterimage')});
   if(phase!=='prototypes')rescueWing('gatewing','Gate reinforcement',5,rescueGateOffset([-350,90,-400]));
  }
 }
 if(s.prisonArrival||s.prisonEscape)buildPrisonEscort(s);
 else if(leg==='rescuePrison'||leg==='rescueEscape'&&!p.striderFell){
  rescueCruiser('strider','CNS Greyfin',V.add(home,[180,150,290]));
  if(!p.mission.rescueTenderLost)rescueCruiser('tender','CNS Downriver',V.add(home,[-290,120,330]));
 }
 if(s.prisonEscape)buildPrisonBlockade(s);
 if(leg==='rescueEscape'&&['run','blockade','evacuate','sacrifice','open'].includes(phase)){
  if(!s.prisonEscape)rescueWing('tail','Choir interceptor',4,V.add(prisonPosition(),[250,100,420]),38,{faction:'Nomads',gunIndex:U.guns.findIndex(g=>g.kind==='nomad')});
  if(phase==='blockade'||s.prisonEscape&&s.prisonEscape.blockedAt!=null)buildEvacuationBoats();
  if(['blockade','evacuate','sacrifice','open'].includes(phase)){
   if(!s.prisonEscape)rescueCruiser('block0','Choir gate ship · port',rescueGateOffset([-160,65,-390]),true,true);
   if(!s.prisonEscape)rescueCruiser('block1','Choir gate ship · starboard',rescueGateOffset([150,55,-490]),true,true);
   if(!s.prisonEscape)rescueWing('gateChoir','Choir gate wing',5,rescueGateOffset([60,125,-740]),38,{faction:'Nomads',gunIndex:U.guns.findIndex(g=>g.kind==='nomad')});
  }
 }
 if(s.prisonReturn)buildFrostlineRecovery(s);
 else if(leg==='rescueHome'&&['pursuit','reveal','berth'].includes(phase)){
  rescueCruiser('helmstead','CNS Helmstead',V.add(frostlineRecovery(),[440,100,-380]),true);
  rescueWing('escort','Helmstead screen',4,V.add(frostlineRecovery(),[680,220,-190]));
  if(phase!=='pursuit')bringCarrierToMeridian();
 }
 return rescueObjective();
}
function rescueObjective(){
 const s=expeditionState(),phase=s.phase;
 if(s.prisonReturn)return recoveryObjective(s);
 if(phase==='open')return rescuePortal();
 if(phase==='berth'||phase==='landing')return rescueBerth();
 const first=prefix=>expeditionHostiles().find(q=>q.expeditionRole.startsWith(prefix));
 switch(s.leg){
 case 'rescueDeparture':return s.vigilDeparture?(phase==='start'?null:rescuePortal()):expeditionShip('kade');
 case 'rescueAmbush':
  if(s.vigilAmbush&&phase==='approach')return laneRoutePort('Buffalo Base');
  if(s.vigilAmbush&&phase==='ambush'){
   if(s.vigilAmbush.outside)return expeditionShip('kade');
   if(target()?.expeditionFoe)return target();
  }
  return first('watch')||expeditionShip('ward');
 case 'rescueShortcut':return s.vigilFold?(phase==='start'?expeditionShip('striderFighter'):rescuePortal()):expeditionShip('ward');
 case 'rescueFence':
  if(s.vigilArray&&arrayEngagement(phase))return arrayObjective(s);
  if(['start','dish','scramble'].includes(phase))return expeditionShip('dish')||rescueMark('Listening station coordinates',rescueSites.dish);
  if(phase==='muster')return expeditionShip('strider');
  if(phase==='fence'&&s.vigilArray&&chartedFrostline()){
   const entrance=rescueMark('Mine passage entrance',slateSurveyPoint(63990,150,18110));
   return s.vigilArray.gateWatch||s.vigilArray.cruiserTurn?rescueGate():entrance;
  }
  if(phase==='fence')return rescueMark('Exclusion corridor '+(s.section+1),frostlineFenceMark(s.section));
  if(s.vigilArray?.gateWatch&&phase==='open')return rescueGate();
  if(s.vigilArray?.gateWatch&&phase==='prototypes')return first('gateWatch')||first('prototype')||expeditionShip('kade');
  if(phase==='prototypes')return first('prototype')||expeditionShip('kade');
  return first('gatewing')||expeditionShip('kade');
 case 'rescuePrison':if(s.prisonArrival)return s.prisonArrival.orderedAt!=null||s.prisonArrival.reached!=null?laneRoutePort('Prison Station Mitchell'):null;
  return rescueMark('Prison approach light',V.add(prisonPosition(),[-160,100,950]));
 case 'rescueEscape':
  if(s.prisonEscape)return s.prisonEscape.heard.includes('wakeLights')&&!s.prisonEscape.heard.includes('guardDownriver')?rescueGate():downriverApproach(s);
  if(['sacrifice','evacuate'].includes(phase))return expeditionShip('strider')||rescueGate();
  if(phase==='blockade')return first('gateChoir')||rescueMark('Evacuation boat rendezvous',rescueGateOffset([300,140,-1080]));
  return rescueMark('Frostline outbound corridor',rescueGateOffset([280,180,-1260]));
 case 'rescueHome':return phase==='reveal'?laneRoutePort(ferryName):rescueMark('Fleet recovery bearing',V.add(frostlineRecovery(),[-310,200,510]));
 }
}
function buildEvacuationBoats(){
 const s=expeditionState(),source=expeditionShip('tender')||expeditionShip('strider');
 for(let i=0;i<3;i++){
  if((s.evacuated||[]).includes(i)||expeditionShip('boat'+i))continue;
  if(s.prisonEscape?i>=(s.prisonEscape.boatsAway||0)&&!s.ships['boat'+i]:(s.cover||0)<i*16)continue;
  if(s.prisonEscape&&(s.lost.includes('boat'+i)||!s.ships['boat'+i]&&s.prisonEscape.lostAt!=null))continue;
  const start=V.add(source?.pos||rescueGate().pos,[(i-1)*22,-20,54]);
  const name=s.prisonEscape?downriverNames[i]:'Greyfin evacuation boat '+(i+1);
  rescueActor('boat'+i,name,1,start,240,false,{vesselClass:'Evacuation boat',rescueBoat:i,r:5,scale:1.8});
 }
}
function downriverCrossing(){
 return downriverNames.filter((_,i)=>expeditionShip('boat'+i));
}
function downriverLosses(s,brief){
 const missing=s.prisonEscape?.linnet?.outcome==='missing';
 const lost=s.lost.filter(q=>/^boat[0-2]$/.test(q)&&!(missing&&q==='boat1')).length;
 return (missing?' · Linnet missing':'')+(lost||!brief&&!missing?' · '+lost+' lost':'');
}
function downriverRadio(s){
 if(!s?.prisonEscape?.boatsAway||!['blockade','evacuate'].includes(s.phase))return '';
 const crossing=downriverCrossing();
 if(crossing.length)return crossing.join(' · ')+' crossing';
 return (s.evacuated?.length||0)+'/3 clear'+downriverLosses(s,true);
}
function downriverTally(s){
 const crossing=downriverCrossing();
 if(crossing.length)return crossing.join(' · ')+' still crossing';
 return (s.evacuated?.length||0)+' of 3 boats clear'+downriverLosses(s,false);
}
function rescueFireCue(e=obj(),select='N'){
 if(!e||target()!==e)return select+' to select';
 // A held assisted burst pauses between contacts, even at point-blank
 // range. The orders and the projected gun cue must agree on how to resume.
 if(flight.trackedBurst&&keys.has('KeyJ')&&canTrackContact(e)&&
    (flight.auto!==e.id||flight.autoMode!=='track'))return 'F2 to track · Keep holding J';
 if(dist(flight.pos,e.pos)<=gun().range)return 'In range · Aim and fire';
 return flight.auto===e.id?'Closing on target':'F2 to track';
}
// Keep the blockade ships marked. R acquires the fighter, leaving N for the
// course out. Lamp and tractor calls have their own time-critical controls.
function nearbyPrisonFighter(e){
 return e?.prisonPursuit&&dist(e.pos,flight.pos)<2600;
}
function downriverApproach(s){
 if(s.phase!=='blockade'||!s.prisonEscape?.heard.includes('guardDownriver'))return null;
 const tender=expeditionShip('tender');
 return tender&&dist(tender.pos,flight.pos)>2600?tender:null;
}
function downriverThreat(s){
 if(!s.prisonEscape?.heard.includes('guardDownriver')||
    !(s.phase==='blockade'||s.phase==='evacuate'&&downriverCrossing().length)||
    linnetRequest(s)||littleMayRequest(s)||downriverApproach(s))return;
 const lock=target();
 if(nearbyPrisonFighter(lock)&&isHostile(lock)&&!(lock.cloak>=.99)&&sensorVisible(lock))return lock;
 const e=nearestCombatTarget();
 if(nearbyPrisonFighter(e))return e;
}
function downriverOrders(s){
 const ship=downriverApproach(s);
 if(ship)return (flight.auto===ship.id?'Closing on Downriver':'N → F2 to reach Downriver')+' · '+Math.ceil(dist(flight.pos,ship.pos))+' m';
 const e=downriverThreat(s);
 return downriverTally(s)+(e?' · '+rescueFireCue(e,'R'):'');
}
function rescueHelmControl(){
 const s=p.mission?.expeditionState;
 if(!s||!step()?.president||p.port||p.mission.system!==p.system||mode!=='flight'||transit||warp||flight.sequence||flight.dockingWait)return;
 const r=s.vigilDeparture||s.vigilAmbush||s.vigilFold||s.vigilArray||s.prisonArrival||s.prisonEscape||s.prisonReturn;
 if(!r||r.waiting||r.requested)return;
 const fighter=downriverThreat(s)||recoveryThreat(s);
 if(fighter){
  const select=target()!==fighter;
  if(!select&&flight.auto===fighter.id)return;
  return {label:(select?'Select ':'Track ')+DisplayNames.text(fighter.name),
   action:'rescuehelm:'+(select?'KeyR':'F2')+'/'+s.leg+'/'+s.phase+'/'+fighter.id};
 }
 const e=obj();if(!e||e.dead)return;
 let key='F3',label;
 if(s.prisonReturn){
  if(s.phase==='pursuit'&&e.expeditionMark===recoveryMouthName){key='F2';label='Follow the white lights'}
  else if(r.heard.includes('carrierInvitation')&&e===laneRoutePort(ferryName))label='Land on Night Ferry';
  else return;
 }else if(s.prisonArrival){
  if(!e.prisonWard||r.orderedAt==null&&!r.heard.includes('port'))return;
  if(e===rescueBerth())label='Request visitors’ berth';
  else if(!inInteractionRange(e,flight.pos)){key='F2';label='Follow the beacons'}
  else return;
 }else if(s.vigilArray||s.prisonEscape){
  if(s.phase==='open'&&e===rescueGate())label=s.prisonEscape?'Return to Meridian':'Cross to Frostline';
  else if(e===downriverApproach(s)){
   if(linnetRequest(s)||littleMayRequest(s)||flight.autoMode==='formation')return;
   key='F2';label='Reach Downriver';
  }
  else if(s.prisonEscape){
   if(e!==rescueGate()||!r.heard.includes('wakeLights')||r.heard.includes('guardDownriver')||flight.autoMode==='formation')return;
   key='F2';label='Follow Greyfin';
  }
  else if(s.phase==='dish'&&e.rescueDish){key='F2';label='Approach collector'}
  else if(s.phase==='muster'&&e===expeditionShip('strider')&&dist(flight.pos,e.pos)>=1000){key='F2';label='Approach Greyfin'}
  else if(s.phase==='fence'&&chartedFrostline()&&flight.autoMode!=='formation'){key='F2';label='Follow cleared passage'}
  else if((s.phase==='scramble'&&(e.rescueDish||e.arrayAce)||s.phase==='prototypes'&&r.breakAt!=null&&e.gateOriginal||s.phase==='codes'&&r.unlockedAt==null&&e.frostlineGuard)&&isHostile(e)){
   key='F2';label=e.rescueDish?'Approach receiver':'Track '+DisplayNames.text(e.name);
  }else return;
 }else if(s.vigilAmbush){
  if(s.phase==='ambush'&&r.outside&&e===expeditionShip('kade')){
   if(flight.auto===e.id&&flight.autoMode==='formation')return;
   key='F4';label='Rejoin Kade';
  }else if(s.phase==='ambush'&&r.heard.includes('ambush')&&e.expeditionFoe&&!r.outside){
   key='F2';label='Track '+DisplayNames.text(e.name);
  }else if(['approach','berth'].includes(s.phase)&&e===laneRoutePort('Buffalo Base'))label='Request repair berth';
  else return;
 }else if(['course','open'].includes(s.phase)&&e===rescuePortal()){
  label=s.vigilDeparture?'Cross to Meridian':'Take inner fold';
 }else return;
 if(flight.auto===e.id&&(key==='F2'||flight.autoMode==='dock'))return;
 if(target()!==e){key='KeyN';label='Select '+DisplayNames.text(e.name)}
 return {label,action:'rescuehelm:'+key+'/'+s.leg+'/'+s.phase+'/'+e.id};
}
function rescueOrders(){
 const s=expeditionState();
 if((s.vigilArray||s.prisonEscape)&&s.phase==='open'&&transit?.e===rescueGate())return s.prisonEscape?
  ['Crossing to Meridian.','Kade has the president aboard.']:['Crossing to Frostline.','Wait for Greyfin to regroup beyond the gate.'];
 if(s.prisonEscape&&s.phase==='open')return ['Return to Meridian (N → F3).','Follow Kade through the gate.'];
 const tow=littleMayRequest(s);
 if(tow)return [tow.fired==null?'Pull Little May free with the tractor (B).':'Hold within 1,500 m until the cable parts.',downriverTally(s)];
 if(s.prisonEscape){
  const light=linnetRequest(s);
  if(light){
   if(linnetSequence(light))return light.autoAt!=null?
    ['Cover Linnet.','The lamp is signalling automatically. Keep the fighters off her.']:
    ['Guide Linnet to the gate.','Tap Guide boat once (]). The lamp flashes twice and answers the reply.'];
   const signal=light.replyAt!=null?(s.prisonEscape.clock<light.replyAt?'Wait for Linnet’s reply.':'Flash once to guide Linnet.'):light.count?'Flash again to guide Linnet.':'Flash twice to guide Linnet.';
   return [signal,'Use the signal lamp (]) · '+Math.ceil(light.until-s.prisonEscape.clock)+' s left'];
  }
 }
 if(s.prisonReturn)return recoveryFlightOrders(s);
 if(s.prisonEscape&&(['start','run'].includes(s.phase)||s.phase==='blockade'&&!s.prisonEscape.heard.includes('guardDownriver')))return [s.prisonEscape.heard.includes('wakeLights')?'Follow Greyfin to the return gate.':'Listen to Ward and Strider.',s.prisonEscape.secondPair?'Keep the Choir pursuit off the cruisers.':s.prisonEscape.heard.includes('wakeLights')?'N → F2 to follow the beacons back to the gate.':'The president is aboard Kade’s fighter.'];
 if(s.prisonEscape&&s.phase==='blockade')return ['Keep the gate fighters off Downriver.',downriverOrders(s)];
 if(s.prisonEscape&&s.phase==='evacuate'){
  const active=downriverCrossing().length;
  return [active?'Cover the surviving boats.':'Listen to Greyfin’s bridge channel.',downriverOrders(s)];
 }
 if(s.prisonEscape&&s.phase==='sacrifice')return [p.striderFell?'Stand by for gate clearance.':'Stay clear of Greyfin’s bow.',p.striderFell?'Kade has the president aboard.':'October is across the gate.'];
 if(s.prisonArrival){
  if(s.prisonArrival.waiting)return ['Landing queued. Hold for Kade.','Esc to cancel'];
  if(s.phase==='berth')return ['Dock at the visitors’ ward.','N → F3. Kade has cleared the visitors’ entrance.'];
  if(s.prisonArrival.heard.includes('port'))return ['Dock at the visitors’ ward.',s.phase==='landing'?'N → F3 to queue behind Kade.':'Approach with N → F2 and wait for Kade at the entrance.'];
  if(s.prisonArrival.orderedAt!=null)return ['Fly to the prison station.','N → F2 to follow the beacons. Wait for docking clearance.'];
  return ['Monitor Greyfin’s frequency.','Await the captain’s course through the ice.'];
 }
 if(s.vigilAmbush)return badlandsOrders(s);
 if(s.vigilFold)return badlandsFoldOrders(s);
 if(s.vigilArray&&arrayEngagement(s.phase))return arrayOrders(s);
 if(s.vigilArray&&s.phase==='muster'&&chartedFrostline())return ['Join Strider’s cruiser group.',dist(flight.pos,expeditionShip('strider')?.pos||flight.pos)<1000?'Hold alongside Greyfin for the convoy order.':'N → F2 to approach Greyfin.'];
 if(s.vigilArray?.gateWatch&&s.phase==='prototypes'){
  const count=expeditionShips().filter(e=>e.gateOriginal).length;
  return [s.vigilArray.breakAt==null?'Listen to the Frostline gate watch.':'Clear the two sentries and six test fighters.',count+' of 8 remaining'+(s.vigilArray.breakAt!=null&&count?' · '+rescueFireCue():'')];
 }
 if(s.vigilArray?.gateWatch&&s.phase==='codes'){
  const r=s.vigilArray;
  if(r.requested)return ['Crossing queued. Defend Strider’s ships.','Wait for Kade’s clearance · Esc to cancel'];
  if(r.unlockedAt!=null)return ['Defend Strider’s ships.','Codes accepted · wait for Kade’s clearance.'];
  if(!r.heard.includes('codes'))return ['Cover Kade at the gate.','Listen to Ward and Kade.'];
  const progress=Math.floor(100*clamp((r.clock-r.hackAt)/frostlineHackSeconds,0,1));
  const relief=obj()?.frostlineGuard?rescueFireCue()+' · ':'';
  return ['Defend Strider’s ships.',relief+'Kade entering gate codes · '+progress+'%'];
 }
 if(s.vigilArray?.gateWatch&&s.phase==='open')return ['Take the Frostline gate.','N → F3. Kade has cleared the crossing.'];
 if(s.vigilArray&&chartedFrostline()&&s.phase==='fence')return ['Escort Strider’s two cruisers through the mine passage.',flight.autoMode==='formation'||flight.auto===obj()?.id?'Follow the white stern lights toward the gate.':'N → F2 to follow the cleared route to the gate.'];
 if(s.vigilDeparture){
  if(s.phase==='start')return ['Await Kade’s call.','Kade and Ward are forming on your wings.'];
  if(transit?.hole)return ['Crossing to Meridian.','Watch for the patrol at the Badlands exit.'];
  if(s.vigilDeparture.waiting)return ['Crossing queued. Hold for Kade and Ward.','Esc to cancel'];
  return ['Lead the flight to the Meridian jump hole.','N → F3 to cross into the Badlands with Kade and Ward.'];
 }
 const captions={open:'Dock with the cleared passage.',ambush:'Clear the patrol from the Badlands exit.',berth:'Dock at the marked berth.',
  dish:'Approach the listening station.',scramble:'Destroy the tracking dish.',muster:'Join Strider’s cruiser group.',fence:'Follow the marked route between the mines.',
  prototypes:'Destroy the experimental fighters at the gate.',codes:'Cover Kade while she enters the gate codes.',run:'Take the president to the gate.',
  blockade:'Protect the evacuation at the gate.',evacuate:'Cover Strider and the evacuation boat.',sacrifice:'Stay clear of the Greyfin’s last run.',
  pursuit:'Bring the president to the recovery bearing.',reveal:'Join Night Ferry at her landing line.'};
 if(s.phase==='landing')return ['Dock after Kade.','First berth occupied · request docking clearance'];
 if(s.phase==='codes')return [captions.codes,'Code accepted · '+Math.floor(100*Math.min(48,s.codeTime||0)/48)+'%'];
 if(s.phase==='blockade')return [captions.blockade,(s.evacuated?.length||0)+' of 3 evacuation boats through'];
 return [captions[s.phase]||step().text,rescueObjective()?.name||''];
}
const vigilCallSeconds={wake:5.12,hole:8.48,carbon:2.88,steam:6.64,cap:7.6,peak:4.24,parcel:4.08,bearing:2.64,lip:5.28,three:4.96};
function vigilWingReady(hole){
 return ['kade','ward'].every(role=>{const e=expeditionShip(role);return e&&dist(e.pos,hole.pos)<350});
}
function vigilHoleUnlocked(s){
 return s.phase==='open'||!!s.vigilDeparture?.heard.includes('parcel');
}
function holdVigilCrossing(s,hole){
 if(!inInteractionRange(hole,flight.pos))return false;
 const r=s.vigilDeparture||s.vigilFold;
 if(vigilHoleUnlocked(s)&&vigilWingReady(hole)){delete r.waiting;return false}
 if(!r.waiting)notify(vigilHoleUnlocked(s)?'Waiting for Kade and Ward to form up.':'Hold for the far beacon.');
 r.waiting=true;flight.auto=null;flight.throttle=0;flight.charge=0;flight.cruise=false;save();return true;
}
function updateVigilDeparture(s,dt){
 const r=s.vigilDeparture,hole=rescuePortal();if(mode!=='flight'||transit&&!transit.e?.texasRing||!hole)return;
 r.clock+=dt;
 if(r.clock>=10)queueFlightOrders(r,'wake');
 if(s.phase==='start'&&r.heard.includes('wake')){
  queueFlightOrders(r,'hole','carbon','steam');rescuePhase('course');
 }
 if(r.heard.includes('steam')&&r.answeredAt==null){r.answeredAt=r.clock;save()}
 if(r.answeredAt!=null&&r.clock-r.answeredAt>=5)queueFlightOrders(r,'cap','peak','parcel','bearing');
 playFlightOrders(r,rescueTalk,vigilCallSeconds);
 if(r.heard.includes('parcel')&&dist(flight.pos,hole.pos)<=5000)queueFlightOrders(r,'lip','three');
 if(s.phase!=='open'&&r.heard.includes('three'))rescuePhase('open');
 if(r.waiting&&vigilHoleUnlocked(s)&&vigilWingReady(hole)){
  delete r.waiting;if(inInteractionRange(hole,flight.pos))maneuver('dock',hole);save();
 }
}
function updateRescueFlight(dt){
 const s=expeditionState(),phase=s.phase,leg=s.leg;s.age+=dt;speakExpedition();
 if(s.prisonReturn){updateFrostlineRecovery(s,dt);return}
 if(s.prisonEscape){updatePrisonBreakout(s,dt);updatePrisonEscapeRecall(s);return}
 if(s.prisonArrival){updatePrisonApproach(s,dt);return}
 if(s.vigilDeparture){updateVigilDeparture(s,dt);return}
 if(s.vigilAmbush){updateBadlandsWatch(s,dt);return}
 if(s.vigilFold){updateBadlandsFold(s,dt);return}
 if(s.vigilArray&&arrayEngagement(phase)){updateBadlandsArray(s,dt);return}
 const near=(e,r)=>e&&dist(flight.pos,e.pos)<r,alive=prefix=>expeditionHostiles().some(e=>e.expeditionRole.startsWith(prefix));
 if(leg==='rescueDeparture'&&phase==='start'&&near(expeditionShip('kade'),930))rescuePhase('open','wake','hole','suitcase');
 if(leg==='rescueAmbush'){
  if(phase==='start'&&s.age>=2)rescuePhase('ambush','ambush');
  if(phase==='ambush'&&!alive('watch'))rescuePhase('berth','clear','berth');
 }
 if(leg==='rescueShortcut'&&phase==='start'&&near(expeditionShip('ward'),950))rescuePhase('open','away','dish','passage');
 if(leg==='rescueFence'){
  if(s.vigilArray?.gateWatch&&['prototypes','codes','open'].includes(phase)){updateFrostlineWatch(s,dt);return}
  if(s.vigilArray&&chartedFrostline()&&phase==='fence'){updateFrostlineConvoy(s,dt);return}
  if(s.vigilArray&&chartedFrostline()&&phase==='muster'){updateFrostlineMuster(s,dt);return}
  if(s.vigilArray&&phase==='muster'){
   const r=s.vigilArray;r.clock+=dt;
   if(r.clock-r.departed>=2)queueFlightOrders(r,'crossingBook','crossingNames','crossingBlank');
   playFlightOrders(r,rescueTalk,foldCallSeconds);
   if(!r.heard.includes('crossingBlank'))return;
  }
  if(phase==='start')rescuePhase('dish');
  if(phase==='dish'&&near(expeditionShip('dish'),1400))rescuePhase('scramble','quiet','scramble');
  if(['dish','scramble'].includes(phase)&&!expeditionShip('dish'))rescuePhase('muster','blind');
  if(phase==='muster'&&near(expeditionShip('strider'),s.vigilArray?2500:680))rescuePhase('fence','reunion','rebel','fence');
  if(phase==='fence'&&near(rescueObjective(),170)){
   if(s.section===rescueFenceMarks.length-1)rescuePhase('prototypes','guards');
   else{world=world.filter(e=>!e.expeditionMark);s.section++;selectExpedition();save()}
  }
  if(phase==='prototypes'&&!alive('prototype'))rescuePhase('codes','codes');
  const kade=expeditionShip('kade');
  if(phase==='codes'&&kade&&dist(kade.pos,rescueGate().pos)<430&&near(rescueGate(),1600)){
   s.codeTime=(s.codeTime||0)+dt;if(s.codeTime>=48)rescuePhase('open','accepted');
  }
 }
 if(leg==='rescuePrison'){
  if(phase==='start')rescuePhase('approach','deadend');
  if(phase==='approach'&&near(rescueObjective(),850))rescuePhase('arrival','port');
  const kade=expeditionShip('kade');
  if(phase==='arrival'&&s.age>=5&&kade&&dist(kade.pos,prisonPosition())<380)rescuePhase('landing');
  if(phase==='landing'&&kade?.docked){delete s.kadeApproach;rescuePhase('berth');}
 }
 if(leg==='rescueEscape'){
  if(phase==='start')rescuePhase('run','lift','blue');
  if(phase==='run'&&near(rescueObjective(),790))rescuePhase('blockade','net');
  if(phase==='blockade'&&near(rescueGate(),2200)){
   s.cover=(s.cover||0)+dt;buildEvacuationBoats();if(s.cover>=52&&s.evacuated?.length===3)rescuePhase('evacuate','aboard','magazine','please','goodbye');
  }
  if(phase==='evacuate'&&s.age>=18&&!p.mission.expeditionCalls?.length&&!(radio?.priority>=1&&radio.time>0)){
   s.ramFrom=expeditionShip('strider').pos.slice();s.impact=rescueGateOffset([0,60,-425]);s.manualCamera=false;rescuePhase('sacrifice');
  }
  if(phase==='sacrifice'){
   if(s.age>=12&&!p.striderFell){
    for(const role of ['strider','block0','block1']){
     const e=expeditionShip(role);if(e){effect3D('detonation',e.pos,role==='strider'?190:145);burst(e.pos,'#ffc588',38,120);e.dead=true}
     if(!s.lost.includes(role))s.lost.push(role);delete s.ships[role];
    }
    p.striderFell=true;soundAt('explosion',s.impact,{size:190});log('Frostline gate · Captain Strider stayed aboard the Greyfin.');save();
   }
   if(s.age>=16)rescuePhase('open','gap');
  }
 }
 if(leg==='rescueHome'){
  if(phase==='start')rescuePhase('pursuit','count');
  if(phase==='pursuit'&&near(rescueObjective(),1500)){
   queueExpedition('demand','answer');s.challenge=(s.challenge||0)+dt;
   if(s.challenge>=17&&!p.mission.expeditionCalls.length){s.manualCamera=false;rescuePhase('reveal','rescue')}
  }
  if(phase==='reveal'||phase==='berth'){
   const foe=expeditionShip('helmstead');if(foe&&(phase==='berth'||s.age>4))updateDefenseBattery(laneRoutePort(ferryName),foe,dt);
   if(phase==='reveal'&&s.age>=9)rescuePhase('berth');
  }
 }
}
function rescueVictim(e){
 if(e.rescueDish)return null;
 const s=p.mission?.expeditionState;
 if(s?.prisonReturn&&(e.recoveryPursuit||e.recoveryCapital||e.recoveryBattery||e.recoveryEscort!=null&&s.prisonReturn.mouthAt!=null)){const enemy=recoveryOpponent(e,s);return enemy===flight?null:enemy}
 if(s?.prisonEscape&&e.prisonPursuit)return prisonPursuitTarget(e);
 if(s?.vigilArray?.gateWatch&&(e.frostlineGuard||!e.expeditionFoe))return frostlineGateTarget(e,s);
 if(p.mission?.expeditionState?.vigilArray){
  if(e.arrayAce&&e.passSlot>=4)return expeditionShip(e.passSlot===4?'kade':'ward');
  if((e.arrayEscort||e.rescueCapital)&&arrayEngagement(p.mission.expeditionState.phase))return null;
 }
 const targets=expeditionShips().filter(q=>q.expeditionFoe!==e.expeditionFoe&&dist(e.pos,q.pos)<1000);
 if(e.expeditionFoe&&!e.capital&&(e.passSlot||0)%3===0)return null;
 return targets.sort((a,b)=>dist(e.pos,a.pos)-dist(e.pos,b.pos))[0]||null;
}
function moveRescueShip(e,dt){
 const s=expeditionState(),role=e.expeditionRole;
 if(s.prisonReturn?.gateRelease&&!s.prisonReturn.heard.includes('homePursuit')&&(role==='kade'||role==='ward')){
  followWingSlot(e,dt,vigilEscortSlot(role));return true;
 }
 if(s.prisonReturn){const moved=moveRecoveryShip(e,s,dt);if(moved!==null)return moved}
 if(s.prisonEscape){const moved=movePrisonBreakout(e,s,dt);if(moved!==null)return moved}
 if(s.prisonArrival){const moved=movePrisonEscort(e,s,dt);if(moved!==null)return moved}
 if(s.vigilAmbush)return moveBadlandsPilot(e,s,dt);
 if(s.vigilFold)return moveBadlandsFold(e,s,dt);
 if(s.vigilArray?.gateWatch&&(e.frostlineGuard||s.phase!=='fence')){const moved=moveFrostlineWatch(e,s,dt);if(moved!==null)return moved}
 if(s.vigilArray&&chartedFrostline()&&s.phase==='fence'){const moved=moveFrostlineConvoy(e,s,dt);if(moved!==null)return moved}
 if(s.vigilArray){const handled=moveBadlandsArray(e,s,dt);if(handled!==null)return handled}
 if(s.vigilDeparture){
  // Carry both wing slots through the aperture. Steering directly to
  // the jump point stacks both escorts in the pilot’s flight path.
  const clearance=Math.min(35,Math.max(24,trafficClearance(e)+pilotModelRadius()+6));
  followWingSlot(e,dt,vigilEscortSlot(role),flight,null,180,1,clearance);return true;
 }
 if(e.rescueBoat!==undefined){
  if(e.rescueBoat===2&&s.prisonEscape?.may&&!s.prisonEscape.may.outcome){
   holdLittleMay(e,s.prisonEscape,dt);return true;
  }
  if(e.rescueBoat===1&&s.prisonEscape?.linnet){
   const light=s.prisonEscape.linnet;
   if(!light.outcome){
    // Give the launch a diverging course into the ice. A late signal
    // means a longer return leg. The stored ship position survives Continue.
    steerPatrol(e,rescueGateOffset([4900,1550,-600]),102,dt);return true;
   }
   e.signalFlash=false;
  }
  if(s.prisonEscape?steerPrisonBoat(e,dt):steerPatrol(e,rescueGateOffset([(e.rescueBoat-1)*48,0,0]),165,dt)){
   if(s.prisonEscape)log('Downriver · '+e.name+' through the gate.');
   (s.evacuated??=[]).push(e.rescueBoat);e.dead=true;delete s.ships[role];effect3D('jump',e.pos,26);save();
  }return true;
 }
 if(e.rescueDish)return true;
 if(e.yardBattery||e.rescueCapital&&e.expeditionFoe){updateDefenseBattery(e,rescueVictim(e)||flight,dt);return true}
 if(e.expeditionFoe){
  const stationScreen=role.startsWith('screen'),gateScreen=role.startsWith('gatewing')||role.startsWith('gateChoir');
  if(stationScreen||gateScreen){
   const anchor=stationScreen?rescueSites.dish:rescueGate().pos;
   if(dist(anchor,flight.pos)>1900&&dist(anchor,e.pos)>350){
    steerPatrol(e,V.add(anchor,[(e.passSlot-2)*90,90,160]),165,dt);return true;
   }
  }
  return false;
 }
 if(s.leg==='rescuePrison'&&role==='kade'){
  if(e.docked)return true;
  if(s.phase==='landing'&&e.npcPort){
   updateNpcPort(e,dt);
   const visit=e.npcPort;
   if(visit?.phase==='approach'){
    s.kadeApproach??={start:visit.start,velocity:visit.velocity,yaw:visit.yaw,pitch:visit.pitch,roll:visit.roll,hold:visit.berthRoute.hold,opening:getE(visit.port).shutterCycle.from};
    s.kadeApproach.age=visit.age;
   }
   if(e.docked)e.npcPort=null;
   return true;
  }
 }
 const goal=s.leg==='rescuePrison'&&s.phase==='arrival'?berthFrame(laneRoutePort('Prison Station Mitchell')).exit:
  s.phase==='codes'?rescueGateOffset([110,75,80]):null;
 if(goal&&role==='kade'){steerPatrol(e,goal,260,dt);return true}
 if(e.rescueCapital){
  const victim=rescueVictim(e);if(victim)updateDefenseBattery(e,victim,dt);
  if(role==='strider'&&s.phase==='sacrifice'){
   const dest=V.mix(s.ramFrom,s.impact,smoothStep(clamp(s.age/12,0,1)));steerPatrol(e,dest,1500,dt);return true;
  }
  if(s.phase==='muster')return true;
  if(['blockade','evacuate'].includes(s.phase)){steerPatrol(e,rescueGateOffset(role==='strider'?[-300,130,-1200]:[360,170,-1050]),185,dt);return true}
  followWingSlot(e,dt,role==='strider'?[-100,90,-300]:[100,65,-470]);return true;
 }
 if(['ambush','scramble','prototypes','codes','blockade'].includes(s.phase)&&rescueVictim(e)&&!(p.iversAboard&&role==='kade'))return false;
 followWingSlot(e,dt,role==='kade'?[85,30,100]:[-85,30,80]);return true;
}
function rescueCasualty(e){
 const s=expeditionState(),m=p.mission,role=e.expeditionRole;
 if(e.recoveryEscort!=null||e.watchSlot!=null||e.arrayEscort){s.lost.push(role);delete s.ships[role];save();return true}
 if(e.rescueBoat!==undefined){
  delete s.ships[role];
  if(e.rescueBoat===1&&s.prisonEscape?.linnet)s.prisonEscape.linnet.outcome='lost';
  if(s.prisonEscape){s.lost.push(role);log(e.name+' lost on the gate approach.');save();return true}
  s.cover=e.rescueBoat*16;
  notify(e.name+' lost · retrying the evacuation launch');buildEvacuationBoats();save();return true;
 }
 if(role==='tender'){m.rescueTenderLost=true;s.lost.push(role);delete s.ships[role];log('Downriver lost.');selectExpedition();save();return true}
 snapshotExpedition();world=world.filter(q=>!q.expeditionRole);bolts=[];transit=null;
 flight.pos=V.add(s.checkpoint||rescueOrigin(),[0,65,-80]);flight.vel=[0,0,0];flight.auto=null;flight.cruise=false;flight.charge=0;
 for(const r of ['kade','ward','strider']){delete s.ships[r];if(m.expeditionHull)delete m.expeditionHull[r]}
 buildRescueFlight();selectExpedition();notify(e.name+' lost · rescue checkpoint restored');save();return true;
}
