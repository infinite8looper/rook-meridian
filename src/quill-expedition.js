'use strict';

const quillTalk={
 invitation:['Kade','Rook, I’ve found someone who knew Quill. Meet me at the university bar on Scholar’s Reach. I want you to hear him for yourself.'],
 changed:['Elias Rook','Walked right past you at the door. What happened to the badge on your shoulder?'],
 coat:['Kade','In a station locker, making a very convincing officer of the watch. You haven’t asked how I am.'],
 answer:['Elias Rook','I was waiting to hear whether that was a question you wanted asked in public. How are you, Nami?'],
 ash:['Kade','Tired. I went to Quill’s laboratory. They’d taken his files. The fire had gone all the way down the corridor. A woman outside was looking for her son’s bicycle.'],
 room:['Kade','I found a pilot who used to bring samples in for Quill’s colleague. He’ll talk to us here. Put the stone away, Elias.'],
 cover:['Kade','I told him we handle expedition grants for a Concord institute. You’re Doctor Rook today. If he asks how you like the beer, that one you can answer.'],
 museum:['Voss','Mara will be glad to see you. First that pair from the Eisenmark museum, now another grant in the same week. She went the whole winter without a visitor.'],
 leave:['Kade','A museum? How long ago did those two leave? Never mind. Elias, get what you need. I’ll be ready on the pad.'],
 patrol:['Lane control','Amber Crossing to outbound traffic. The border patrol reports armed Directorate ships in the survey corridor. State your port of call.'],
 reply:['Kade','Golden Anchor, for the university. We’ll stay on this side of the border. Thank you for the warning.'],
 embargo:['Elias Rook','The morning paper said Concord wants the Crown to ban artifacts here, too. Did anybody ask the people who dig them up?'],
 late:['Voss','Sorry. Had to take the tram the long way round. A man in admissions was writing down the numbers on parked ships.'],
 pilot:['Kade','This is Voss. He made the university run for fourteen years. Doctor Mara Senet flew in his right seat.'],
 empty:['Voss','You could tell which field she’d come from by what fell out when you shook the seat cover. White chalk meant I could have Sunday off. The red dust meant another trip.'],
 askPaper:['Elias Rook','That blue slip has a corner burnt off. Did you get there before the fire crew?'],
 paper:['Voss','I got there before the bell. I held the stair door for a lad with his hands wrapped in a shirt. He slipped me this. I never saw his face.'],
 askPilot:['Elias Rook','You talk about Senet as if she crewed for you. Weren’t you working for the university?'],
 trust:['Voss','When my licence went under review Mara swore in front of the board that the ice had moved. She was the only soul who’d seen it. I owe her the ride home.'],
 found:['Kade','Do you have any idea where the professor is? Our foundation was supposed to review his field grant. He missed the appointment.'],
 warning:['Voss','Quill got a visitor before the fire. Afterward he stopped coming in. I don’t know who called. Mara might. He let her handle things he wouldn’t let me carry.'],
 destination:['Voss','I left her on Golden Anchor, in Rift Three. Her field number is on the blue copy. If anybody comes to fetch her, she said to ask for her by that number.'],
 offer:['Kade','There’s no service pay this time, Rook. I can give you the route and cover your back. I’d like to have you with me.'],
 declineRook:['Elias Rook','I’m still using the name on that warrant. Let me settle a few things before I put your friend at the same table.'],
 backAtTable:['Kade','You found me. I kept the chair by the door for you. Voss is still willing to talk, if you’re ready to hear him.'],
 acceptInterview:['Elias Rook','I’m in. Tell me what you’ve told him about me, before I shake his hand.'],
 later:['Kade','I’ll stay at this table. Voss has an afternoon tram to catch. Take what time you need.'],
 launch:['Kade','Got your tail light. Let’s take the first lane up past the research yards. I’ll follow you through the rings.'],
 radioPaper:['Kade','Voss waited at that stair door until the smoke came out under his boots. He left that bit out while we were there.'],
 radioPilot:['Kade','The licence board found ice damage on Voss’s landing skid. He framed the report. Said it was the only decent portrait anyone ever took of him.'],
 border:['Elias Rook','Do you miss the uniform? The first time I saw it, I figured you knew exactly where you were going.'],
 borderReply:['Kade','Most days it saved me saying who I was. That got less comfortable after Beckford. Next lane ends at the Rift gate.'],
 researchHail:['Lane control','Amber Crossing watch calling the two university ships. We have a border alert. Tell me where you’re bound before you enter the east lane.'],
 researchReply:['Kade','Golden Anchor, in Rift Three. We’re carrying instrument parts for a university dig. Have you had trouble out there?'],
 watchReport:['Lane control','Nothing confirmed in Rift Three. I’ll put your destination in the watch book. You’re clear to cross.'],
 glassHail:['Kade','Glass Anchor, university flight inbound from Scholar’s Reach. I can see freighters stacked up beyond your docking lights. What’s happened?'],
 glassHold:['Lane control','A border alert. All commercial ships are to berth at Glass Anchor and stay here until the watch lifts the hold.'],
 glassCargo:['Kade','We have supplies for the excavators at Golden Anchor. Have your scopes picked up any Directorate ships near the site?'],
 glassAnswer:['Lane control','Our scopes are clear. The dig lies outside the line our patrols fly. If you run into trouble down there, we can’t get a ship to you.'],
 glassAck:['Kade','I understand. Thanks for keeping the channel open for us.'],
 glassCoordinates:['Kade','Rook, I’ve sent you the landing fix from Voss’s docket. You should have Golden Anchor on your chart now.'],
 borderClear:['Lane control','Research flight, that puts you outside our patrol line. We can hear the rigs calling from the far side. We cannot reach them from here. You are cleared outbound.'],
 secondLane:['Kade','Understood, Control. Rook, follow the green lights off the battleship’s bow. Our second lane starts there.'],
 riftClear:['Kade','There’s the Rift gate. I’m leaving your wing for the crossing. See you on the other side.'],
 glass:['Kade','Take the lane to Glass Anchor. The dig is beyond the last serviced ring. Voss marked the landing shelf in pencil.'],
 warningPort:['Lane control','Outbound traffic, Directorate patrols are operating across the survey boundary. Glass Anchor cannot send an escort beyond this point.'],
 fieldPaper:['Kade','Would you look at the reverse of that blue slip? There’s a second signature under Voss’s. I know that hand.'],
 fieldName:['Kade','Quill signed the field permit himself. If Mara hands over her finds, it’ll be his name on the receipt. Even now somebody could use it.'],
 fieldCarrier:['Kade','Golden Anchor survey, this is the university flight. Mara, Voss sent us. Come back on the field channel if you can hear me.'],
 fieldSilence:['Kade','Still nothing. On my first posting we kept a lamp burning over the landing desk when our set went out. Look for a light below the ring.'],
 fieldDock:['Kade','There. I have the collar against the limb. Take us in first, Elias. I’ll keep calling the ground.'],
 fieldBreak:['Kade','The outside pair are turning toward us. I’ll take the one on your left. Keep the ring clear so we can get down.'],
 fieldClear:['Kade','Count them for me. Four wakes, four gone. I’ve got a hole through my port panel, but my gear still shows green.'],
 fieldRejoin:['Kade','I’m back on your wing. See that narrow light down in the cut? Somebody on the ground is still there.'],
 quiet:['Elias Rook','I can see the shelf. There’s a bright patch above it where the stars keep disappearing.'],
 reveal:['Kade','Four fighters! They’re coming out of cloak between us and the landing shelf. Break right.'],
 land:['Kade','That’s the last fighter. Bring your ship down. I want to speak to Senet before another flight comes through.'],
 descent:['Kade','There’s no field beacon on the chart. Come under the cloud with me. We’ll have to find the entrance before we can set down.'],
 cloakWake:['Elias Rook','I kept watching the place where the first ship came through. For a second I could see the stars through its wings.'],
 cloakService:['Kade','I signed for some pretty strange equipment in the service. If we’d had that at Beckford, the doctor might have got out with us.'],
 canyonGear:['Elias Rook','Gear down. This cut looked a lot wider from up there. I can see a row of hooks inside. Somebody’s been moving loads through here.'],
 canyonPad:['Kade','Stay close. There’s nobody at the landing desk, and they’ve left the kettle on. I can see a work light farther down.'],
 fieldLatch:['Elias Rook','My mother had a lamp with a switch like that. Used to leave it burning on the step when she went to work nights.'],
 fieldFootsteps:['Kade','Listen. Somebody’s tapping at the back of the cut. Come on, Elias. Let’s find her.'],
 panelCut:['Mara Senet','Put your light low. Start at the notch on the middle crescent. The hand that made the first two went clean through the stone dust. See where this one stops?'],
 panelReading:['Elias Rook','There’s another cut inside it. Shallower. Somebody went back over the part the first hand missed.'],
 panelTrust:['Mara Senet','You come here with a stolen find and tell me to leave with you. How do I know you didn’t set fire to Rowan’s rooms?'],
 panelWitness:['Kade','There was a woman on my watch who kept a photograph of her son in her locker. They’ve stripped the locker. Nobody at the office remembers her name. I remember his.'],
 trenchReport:['Nell Ives','Doctor, the repeater just came back. Twelve drives over the cut, maybe more. They were already inside the fence when the first alarm went.'],
 trenchOrder:['Mara Senet','Nell, get everybody off the lower grid. Count them at the ramp. Pull the two loose panels. We can leave the rest where they stood.'],
 trenchReply:['Nell Ives','Yes, Doctor. Sam’s on the hoist. I’ll go back for the last pair on the lamps.'],
 trenchLeave:['Mara Senet','My father thought I should teach. I wanted to be the person who could go back to the wall and check. Give me that print. I’m coming.'],
 rackCall:['Nell Ives','Two panels in the orange rack, Doctor. Your freighter’s full with the crew. Rook, I can pin the rack across your service rails. Open the hatch for me.'],
 rackSeat:['Elias Rook','Both pins are home. I can feel them through the sill. The panels are riding with me, Mara.'],
 rackCount:['Nell Ives','Six from the trench, two from the lamp run. Eight out of eight. I’ve got the last one by the sleeve.'],
 rackRelease:['Mara Senet','Close up, Nell. Elias, take her out. Whatever happens up there, those two stones have got to reach Rowan.'],
 beacon:['Ship computer','Weak survey transmission. Two reflections inside the canyon.'],
 ridge:['Elias Rook','That glint on the upper ridge is our own beacon bouncing off the hoist. Let me put the receiver on the other reflection.'],
 shelf:['Kade','There. A lamp under the shelf. Follow the cable down to the cut. The dig is inside the rock.'],
 ink:['Mara Senet','Those panels behind you were cut before anything in our museums was alive. The people who made them worked across this whole part of the sky. Here, the same mark appears above every doorway.'],
 alphabet:['Elias Rook','You can read the stone because the same hand wrote on a wall?'],
 letters:['Mara Senet','Different hands. The crew who carved the lintel dropped a stroke on the third sign. Somebody noticed and put it back. That correction gave me my first sound. The stone might give me the rest.'],
 doubtCloak:['Mara Senet','A ship you couldn’t see? I can measure a stone. I can’t measure a frightened pilot’s impression. Rowan used to go quiet for a month just to get his work done.'],
 insist:['Kade','We spoke to their museum delegation’s last contact. Then four armed ships came out of empty space above this site. There are people outside your trench who need a decision from you.'],
 collarFlash:['Kade','That flash was the collar. The section with the approach lights on it just came past my canopy. Keep the freighter moving.'],
 collarWhere:['Elias Rook','Nell’s rack is holding. Where can we take eight people with a cruiser sitting on the way back to Glass Anchor?'],
 collarAsk:['Kade','Mara, you flew survey here before there was a landing ring. Where did Voss take you when the weather closed in?'],
 collarRun:['Kade','I have the fix. Elias, keep that freighter on your glass. All three of us go into the cloud together.'],
 collarEdge:['Kade','Five kilometres. I can still see two drives in the mirror. Give me another few seconds before you cut power.'],
 collarClear:['Kade','There. One sweep, then another. Nobody came through behind us.'],
 collarDestination:['Kade','Mara, this ice won’t keep eight people warm. Where did the survey crew sleep out here?'],
 collarThanks:['Kade','You got eight people off the hill, Doctor. You can thank us when they’ve got somewhere warm to sit.'],
 collarBerth:['Mara Senet','There’s the old survey dock. The lights beside the pressure hatch are green. Bring the panels in with you, Elias.'],
 ringLost:['Mara Senet','The ring is coming apart behind us. All my field books were in the office under that arm. Look at it, Rook. The whole side of the hill.'],
 believe:['Mara Senet','I saw the last ship disappear. The stars came back through it. I owe you both an answer for what I said down there.'],
 window:['Elias Rook','Cold enough in here for frost on the inside. You know the chair by that window hasn’t moved in ten years?'],
 reason:['Mara Senet','I sat there the night I chose this work. There was a star going out beyond the glass. I thought about somebody who had watched it being born. I wanted to know what the sky looked like to them.'],
 still:['Elias Rook','When I was a boy I wanted to get out there so badly I never thought about who’d stood at the window before me.'],
 dig:['Mara Senet','Watch the string. It took my students two days to square that trench, and one boot would put us back to Monday. Who gave you this field number?'],
 voss:['Kade','Your pilot did. We tried Professor Quill’s laboratory first. There was a fire. We haven’t been able to find him.'],
 alone:['Mara Senet','His letters stopped. I told the students he was too busy to write. It sounded kinder than saying he might be dead.'],
 stone:['Elias Rook','Would you look at something before we go any further? A mechanic carried it off Haven. This edge has been broken a long time.'],
 identify:['Mara Senet','Set it there, with the chip to your left. I dug that piece out on Pryce. I still have the photographs from the day we lifted it. Somebody stole it in transit.'],
 ticket:['Elias Rook','Kez kept a ticket from the buyer. You can take the number down. I’d like the paper back when you’re done.'],
 ladder:['Elias Rook','The mechanic found my ship by a bent rung on the ladder. It’s a long way from a field crate to his pocket.'],
 plate:['Mara Senet','Look at the stripes in the photograph. Now look at the same edge in your hand. They’ve moved. I took that exposure myself.'],
 prior:['Mara Senet','Quill knew how to read the repetitions. I can make out a few, enough to be very careful about what we do next.'],
 shock:['Kade','Get down! They’re hitting the field buildings. Doctor, leave the table. Where’s your ship?'],
 away:['Mara Senet','Behind the loading cut. I have a freighter and three people already aboard. Give me room to pull out with that trailer hitch stuck open.'],
 pressure:['Kade','They’ve got gunboats over the shelf. Stay with Senet. Rook, we’re leaving through the ice.'],
 cloud:['Mara Senet','I used to take this channel with Voss. There’s a pocket where the ice is thick enough to scatter a long-range scan. I’ve marked it.'],
 listen:['Kade','Hold here a moment. Let the engines run down. I want to hear what’s on our stern.'],
 hidden:['Mara Senet','They’ve gone past. Wick Sound is buried deeper in the cloud. The last survey crew moved out ten years ago. If the pressure holds, we can still use the darkroom.'],
 photo:['Mara Senet','Put the print on the glass. The date at the bottom is in my handwriting. I was still calling this one a survey weight.'],
 shipper:['Elias Rook','You put it on a ship for the university? Did anyone sign to say it got there?'],
 theft:['Mara Senet','It never did. The carrier said the box weighed the same on arrival. Quill sent me the stones someone had packed in its place. Ordinary river stones, still wet.'],
 why:['Kade','We’ve had military ships following us for that little thing. What would a government want with a survey weight?'],
 map:['Mara Senet','Part of it reads like a set of bearings. The rest only makes sense beside Quill’s work. We worked together twenty years. I used to hate the way he wrote in my margins. I’d give quite a lot to see it now.'],
 siren:['Ship computer','Multiple drive signatures inside the perimeter. Pressure failure in the outer docking gallery.'],
 run:['Mara Senet','Take the print. My ship is on auxiliary power. The crew know the drill. Meet me outside.'],
 vollContact:['Kade','Two Directorate drives, starboard! Keep your guns on the lead ship, Elias. Wait for my call.'],
 vollOrder:['Hanne Voll','Our watch ordered us to fire on an unarmed transport. I called twice to say what she was. A man I’d served with for nine years put a round through my tail instead.'],
 vollPrice:['Kade','You could still turn us in. What does bringing us to a hole buy you and your wingman?'],
 vollWitness:['Mara Senet','I heard her tell her wing to hold fire at Wick Sound. That was her voice. I’ll fly with her.'],
 vollAgree:['Kade','All right, Voll. Keep your guns cold. I’m putting the freighter on your wing.'],
 vollFix:['Hanne Voll','You should have the Greyhaven passage on your chart now. Follow our running lights. We’ll show you how to get past the watch.'],
 wickAcross:['Mara Senet','All eight accounted for. The drive held. From here we can take the Crown lanes to Greyhaven.'],
 wickLead:['Kade','Elias, I’ve sent the first Amber Crossing relay to your chart. You have the lead. If a patrol asks, we’re a university survey flight.'],
 wickOriginAsk:['Kade','Mara, there’s something I’d like to understand. Before any of us knew to be afraid of that stone, what did you see in it?'],
 wickOrigin:['Mara Senet','The little cut under the rim. The same hand corrected it on both panels. I booked a seat to show Quill. The stone went missing before I made the flight. It’s been years since I saw him.'],
 wickRegroup:['Kade','Then we give you a quiet room and time to read the rest. Tobin still owes Elias the use of his back shop.'],
 wickHit:['Kade','Elias, the gunboat is firing through the moorings. The Dapple Mare is clear. Bring your nose around.'],
 wickRefusal:['Wick perimeter channel','Two, hold fire. Look at her running lights. That’s a survey boat. I say again, hold fire.'],
 wickStatus:['Kade','Nothing left on my scope. That gate has a customs transmitter. They’ll be waiting there. Mara, does your auxiliary still answer?'],
 wickWing:['Kade','I see the cut on your chart. Elias, take my wing. We’ll keep Mara between us until she gets the mains back.'],
 wickQuestion:['Mara Senet','You came all the way to my dig with a piece of carved stone. Who sent you looking for Quill?'],
 wickWanted:['Kade','First our own patrols came after him. Then the bounty crews. At Golden Anchor those ships opened fire before anybody asked what we had.'],
 wickVoss:['Kade','I went to Quill’s lab first. There was broken glass on his desk. Voss was the only one who could still tell us where your dig was.'],
 wickMouth:['Mara Senet','There. Look past the ice, a little below my bow. The current opens toward Scholar’s Reach. I used to bring the empty survey boats through here.'],
 wickFirst:['Kade','I have the return on my glass. Elias, go through first. We’ll follow your drive wake.'],
 wickWarn:['Kade','Elias, you’re more than three kilometres off my wing. Bring it back. We still have people aboard that freighter.'],
 brawl:['Kade','Survey station is breaking apart. There’s a gunboat in the debris and six fighters with it. We have to clear them before the freighter can make the hole.'],
 back:['Mara Senet','The survey hole leads back to Scholar’s Reach. I’ve managed the first turn on auxiliary. Keep me company for the next one.'],
 explain:['Mara Senet','I have the receipt, the stone and a dead man’s referral. How on earth did you two come to be carrying them together?'],
 doctor:['Elias Rook','Doctor Van Esch gave us Quill’s name. He stayed behind to get our gate open. Kade knew him when she was little.'],
 defect:['Hanne Voll','Please hold your fire. There are two of us, both off the Directorate roster now. We refused an order to fire on civilians at a survey station.'],
 doubt:['Kade','I can see your weapons. There were people in those field buildings I never even learned the names of. Why come to us?'],
 choose:['Hanne Voll','Because my wingman and I were there. We’ll give the Crown our flight record. There’s a hole to Greyhaven. We can get your freighter through it.'],
 margravinePlan:['Mara Senet','Captain Voll, those patrols knew my ship on sight. How are you planning to get us past another one?'],
 margravineVeil:['Hanne Voll','They fitted both our ships with field screens at the proving yard. My wingman and I can slip off their scopes. They’ll count three ships coming in.'],
 margravineContact:['Kade','That shadow across the mouth is the Margravine. Look at the length of her. Voll, how close do you need us?'],
 ambush:['Hanne Voll','Battleship on the hole. Keep the freighter here. We’ll go in under cloak and make a torpedo pass. When you see us again, take the escort fighters.'],
 margravineDemand:['Directorate examiner','Survey freighter, this is the examiner aboard the Margravine. Cut your drive and put Doctor Senet on the circuit. Surrender the panels and your crew may leave.'],
 margravineEngage:['Directorate examiner','Very well. Escort leader, take the freighter’s engines. Keep your fire off the cargo compartment. I want those panels intact.'],
 margravineAlarm:['Directorate examiner','Those are our own ships! Helm, hard over. Two launches off the port bow!'],
 margravineBreach:['Hanne Voll','We’ve holed her below the bridge and her shield is down. Those deck guns still have power. Elias, take them off her.'],
 margravineMayday:['Directorate examiner','Margravine to escort. We have a breach below the bridge. The forward batteries are gone. Can anybody hear me?'],
 margravineAbandon:['Directorate examiner','All hands clear the tower. Get to the boats while the lifts still have power.'],
 margravineRange:['Kade','Elias, I have three kilometres between us. Turn back toward the freighter. Voll can take the ships that break away.'],
 margravineWing:['Hanne Voll','Five more coming up off your wing, Elias. Stay with the doctor. My number two and I will take the outside pair.'],
 torpedoes:['Kade','Two wakes off her bow. There are your torpedoes. Break across the escort before they find the launch ships.'],
 exit:['Hanne Voll','The hole is clear. My wingman has the flight recorder. Let us go through with you.'],
 homeThanks:['Kade','We’re through. I still have all eight workers on Senet’s manifest. Captain Voll, I owe you an apology for the way I answered your hail.'],
 homeFarewell:['Hanne Voll','I saw what my people did to that survey station. I want that on a Crown record before my old commander can say it never happened.'],
 homeLane:['Kade','There’s the Greyhaven lane. Elias, take the lead. Senet and I will follow you in.'],
 homeAsk:['Mara Senet','Who do you trust with a freighter full of people and two crates the Directorate wants this badly?'],
 homeTobin:['Kade','Elias says Tobin raised him. I’ve met the man on the other end of that radio. I’d like to see the shop he raised him in.'],
 homeBoard:['Kade','I can see the lights on relay three. Doctor, line up behind Elias. This lane will take us down to the planet.'],
 homeSafe:['Mara Senet','When that collar went I thought the dig was the last place I’d ever see. Thank you for bringing my people home.'],
 homeMeet:['Kade','Get them off the flight deck first, Doctor. Elias, put us down at Greyhaven. We’ll meet you inside Tobin’s equipment shop.'],
 surrender:['Hanne Voll','We’ll break here and surrender to the Crown watch. If somebody comes to ask about that log, you know who brought it. Good luck, Doctor.'],
 traffic:['Kade','Greyhaven control has us on the board. Take the marked lane back to the planet. I’d like to meet this man with the crooked shop door.'],
 shopWait:['Tobin','You said you’d be back after the university run. Every time that door rattled I set a second cup out. Where have you been, lad?'],
 shopKnight:['Tobin','Nami Kade. The voice off my receiver. Tobin Hobbs, proprietor, night watchman and the only man in Greyhaven who can make that kettle work.'],
 shopRaised:['Elias Rook','He gave me the bed over the shop when I was nine. Paid me to sort screws. Years later I found out he mixed them up again every night.'],
 shopTease:['Kade','He must have run out of screws. Is that when you started taking ships apart?'],
 shopClear:['Mara Senet','I watched the last worker get on the tram. Nobody left the apron behind them. I came round the long way, just in case.'],
 shopStranger:['Tobin','Doctor Senet, is it? Let me get you away from that window. Elias had a talent for bringing strays home. First time one of them ever had a doctorate.'],
 shopRefuge:['Elias Rook','They burned her station, Tobin. I need somewhere she can sit down without giving a desk clerk her name.'],
 shopStone:['Kade','Doctor, you had those same marks on the field panels. With the stone here beside them, can you read what they say?'],
 shopRack:['Mara Senet','Let me have Nell’s rack the way she packed it. The order of the cuts matters. Hold it steady while I put my name on the receipt.'],
 shopSearch:['Kade','Then we find Quill. If he had a regular pilot, somebody sold that pilot fuel. I can start with the Greenwater receipts.'],
 shopKnew:['Elias Rook','That was my next question. I was rather hoping for an answer that involved staying dry.'],
 shopWork:['Kade','Senet needs time with the panels. I’ll go through the manifests. You know the local brokers, Elias. Find a paying flight. Eight people came off that freighter with nothing.'],
 shopCost:['Tobin','You heard the lady. A bed upstairs I can give you. Eight breakfasts are going to make a sizable hole in my accounts.'],
 shopCoat:['Elias Rook','That was my coat you just gave her. You kept it all this time?'],
 shopJoke:['Tobin','Kept the sleeve you burned on my soldering iron, too. I thought she might like to know what a careful pilot she’d hired.'],
 shopLast:['Elias Rook','Next time I come home, I’m coming in through the back.'],
 host:['Tobin','Elias, if you keep bringing people home in the rain I’ll need another row of hooks. Which one of you wants the kettle?'],
 intro:['Elias Rook','Tobin, Doctor Senet needs a quiet place to work, and we need to find an archaeologist who stopped writing home.'],
 notes:['Mara Senet','I can read part of this, with time. I still need Rowan Quill. Last time he disappeared for a field season he left his itinerary with a pilot out in Greenwater.'],
 shelter:['Tobin','Then work here. I’ll put your freighter down in the book as an engine job. Nami, there’s a dry coat on the end hook.'],
 thanks:['Kade','That’s kind of you. Elias said the bed upstairs was his once. I can see why he wanted to come home.']
};

const blueDocket={type:'artifact',id:'voss-docket',name:'Voss’s blue docket'};
const docketFace=back=>back?['Two red stamps · visitors','Read the field number']:['Golden Anchor · field GA 4716','Turn the docket over'];
let tableViewer;
function frameFieldObject(entry,heading,zoom){
 tableViewer??={heading:counter.heading,tilt:counter.tilt,spin:counter.spin,zoom:counter.zoom};
 counter.spin=false;counter.heading=heading;counter.tilt=.08;counter.zoom=zoom;
 mountViewer(entry);
}
function frameDocket(reverse){
 frameFieldObject(blueDocket,reverse?Math.PI+.08:.08,1);
}
function turnFieldObject(reverse,caption,action,actionLabel){
 setModelSpin(false);
 const heading=reverse?Math.PI+.08:.08;
 if(counter.view)counter.view.turn={from:counter.heading,tilt:counter.tilt,delta:normAngle(heading-counter.heading),time:0};
 const label=ui.querySelector('.vlabel'),control=ui.querySelector('[data-action="'+action+'"]');
 if(label)label.textContent=caption;
 if(control)control.textContent=actionLabel;
}
function releaseDocket(){
 if(tableViewer){Object.assign(counter,tableViewer);tableViewer=null}
}
const quillRooms={
 pub:{title:'University public house',place:'Scholar’s Reach',art:'voss-docket'},
 dig:{title:'The western trench',place:'Golden Anchor',art:'senet-field'},
 darkroom:{title:'Survey darkroom',place:'Wick Sound',art:'wick-darkroom'},
 shop:{title:'Tobin’s equipment shop',place:'Greyhaven',art:'tobin-visitors'}
};
function expeditionRoom(){const st=step();return st?.quillRoom&&p.system===st.system&&p.port===st.targetName?st.quillRoom:null}
function expeditionLines(room){
 switch(room){
 case 'pub':{
  if(p.mission.quillDeclining)return ['declineRook','later'];
  const opening=p.mission.quillReoffer?['backAtTable']:['changed','coat','answer','ash','room'];
  return [...opening,'offer',...(p.mission.universityOffer?['acceptInterview']:[]),'cover','late','pilot','empty',...(p.vossQuestion==='paper'?['askPaper','paper']:['askPilot','trust']),'found','warning','destination','museum','leave'];
 }
 case 'dig':if(p.mission.goldenVisit)return goldenLines();return ['descent','beacon','shelf','dig','voss','alone','stone','identify',p.havenStone?.evidence==='ticket'?'ticket':'ladder','plate','ink','alphabet','letters','prior','doubtCloak','insist','shock','away'];
 case 'darkroom':return wickLines;
 case 'shop':if(p.mission.shopVisit)return tobinHomeLines;return ['host','intro','notes','shelter','thanks'];
 }
}
let pubStage=null;
function renderPubTable(dt){
 if(pubStage.key==='destination')viewerFrame(dt);
 if(!pubStage.live){
  if(!pubTable.ready(pubStage))return;
  setBackdrop('');overlay.style.display='none';
  ui.classList.add('pub-live');pubStage.live=true;
 }
 pubTable.render(pubStage,dt);
}
function showExpeditionRoom(){
 const room=expeditionRoom();if(!room)return;
 const previous=pubStage;pubStage=null;
 if(room==='shop'&&(p.mission.shopVisit||p.senetPanels==='aboard'&&p.mission.wickPassage&&!p.mission.quillLine)){
  p.mission.shopVisit??={age:0};showTobinHome();return;
 }
 if(room==='darkroom'&&beginWickVisit()){showWickScene();return}
 if(room==='dig'&&beginGoldenVisit()){showGoldenScene();return}
 clearTimeout(notify.timer);$('#toast').classList.remove('show');
 const d=quillRooms[room],lines=expeditionLines(room),i=p.mission.quillLine||0,key=lines[i];
 const missed=key==='beacon'&&p.mission.ridgeEcho,[actor,line]=quillTalk[missed?'ridge':key];
 const declining=room==='pub'&&p.mission.quillDeclining;
 if(room==='pub'&&p.mission.universityOffer)p.mission.universityAtTable=true;
 if(room==='pub')Art.cache('paper/voss');
 const beforeVoss=room==='pub'&&(declining||i<lines.indexOf('late'));
 const art=beforeVoss?'university-table':room==='dig'&&i<3?'golden-anchor-descent':d.art;
 mode='station';page='station';lastPortTab='expedition';
 setBackdrop('dock');backdrop.style.backgroundImage='linear-gradient(0deg,#051018 0%,transparent 42%),url("'+Art.url('art/'+art+'.webp')+'")';
 const act=(label,action,primary=false)=>button(label,'expedition:'+action,primary?'act primary':'act');
 let buttons=act(i<lines.length-1?'Continue':declining?'Return to the concourse':({pub:'Return to the landing pad',dig:'Evacuate the excavation',darkroom:'Return to the hangar',shop:'Leave the shop'})[room],'next',true);
 if(key==='beacon')buttons=(missed?'':act('Check the ridge reflection','ridge'))+act('Track the light below the shelf','shelf',true);
 if(key==='offer')buttons=act('Join the interview','join',true)+act('Come back later','later');
 if(key==='empty')buttons=act('Ask about the burnt docket','paper',true)+act('Ask about flying with Senet','pilot');
 const offer=room==='pub'&&key==='offer';
 const terms=offer?'<h2>Find Rowan Quill</h2><p>Interview Voss, the pilot who flew samples for Quill’s colleague.</p><small>With Nami Kade · Unpaid</small>':'';
 const docket=room==='pub'&&key==='destination';
 const reverse=docket&&p.mission.docketBack;
 if(docket){
  recordObservation(blueDocket.type,blueDocket.id,blueDocket.name,'At the university table with Voss');
  buttons=act(docketFace(reverse)[1],'turn')+buttons;
 }else releaseDocket();
 const table=room==='pub'&&!docket;
 ui.className=table?'hearth-meeting voss-table'+(beforeVoss?'':' voss-company'):docket?'hearth-meeting golden-inspection voss-inspection':'hearth-meeting';
 const print=table?'<div class="pub-print"><div style="background-image:url('+esc(Art.url('art/'+art+'.webp'))+')"></div></div>':'';
 ui.innerHTML=print+'<header class="hearth-top"><div><span class="eyebrow">'+esc(d.place)+'</span>'+(terms||'<h1>'+esc(d.title)+'</h1>')+'</div><nav>'+button('Flight menu','pause','smallBtn')+'</nav></header>'+
  (docket?modelViewerControls(docketFace(reverse)[0]):'')+
  '<section class="hearth-dialogue"><span class="eyebrow">'+esc(actor)+'</span><p>'+esc(line)+'</p><div class="actions">'+buttons+'</div></section>';
 if(docket)frameDocket(reverse);
 ensurePadFocus();AudioDeck.speak(line,actor);save();
 if(room==='pub'){
  pubTable.preload();
  pubStage=pubTable.open(actor,line,i||declining?previous:null);
  renderPubTable(0);
 }
}
function expeditionRoomAction(action){
 const room=expeditionRoom();if(!room||mode!=='station'||lastPortTab!=='expedition')return;
 if(room==='darkroom'&&p.mission.wickVisit){wickSceneAction(action);return}
 if(room==='dig'&&p.mission.goldenVisit){goldenAction(action);return}
 const m=p.mission,i=m.quillLine||0,lines=expeditionLines(room),key=lines[i];
 if(room==='pub'&&key==='destination'){
  if(action==='turn'){
   m.docketBack=!m.docketBack;
   if(m.docketBack)p.vossStamps=true;
   const [caption,actionLabel]=docketFace(m.docketBack);
   turnFieldObject(m.docketBack,caption,'expedition:turn',actionLabel);
   save();return;
  }
  if(action==='next')delete m.docketBack;
 }
 if(key==='offer'){
  if(action==='later'){m.quillDeclining=true;m.quillLine=0;showExpeditionRoom();return}
  if(action!=='join')return;
  delete p.quillBookmark;p.rep['Bretonia Police']=100;
 }else if(key==='shopRack'){
  const v=m.shopVisit;
  if(broughtBlueCopy()&&(action==='copy'||action==='flip'&&v.reading)){
   if(action==='copy')v.reading=!v.reading;
   else v.numberUp=!v.numberUp;
   showTobinHome(true);return;
  }
  if(action!=='receipt')return;
  v.reading=false;
  p.senetPanels='delivered';recordObservation('artifact',senetPanelEntry.id,senetPanelEntry.name,'Signed Nell’s panel rack over to Senet at Tobin’s shop');
  log('Tobin’s shop · Nell’s panel rack signed over to Mara Senet.');sound('dock');
 }else if(key==='beacon'){
  if(action==='ridge'&&!m.ridgeEcho){m.ridgeEcho=true;showExpeditionRoom();return}
  if(action!=='shelf')return;delete m.ridgeEcho;
 }else if(key==='empty'){if(!['paper','pilot'].includes(action))return;p.vossQuestion=action}
 else if(action!=='next')return;
 if(i<lines.length-1){m.quillLine=i+1;showExpeditionRoom();return}
 delete m.quillLine;delete m.universityAtTable;AudioDeck.stopVoice();
 if(room==='pub'&&m.quillDeclining){
  pubStage=null;
  p.quillBookmark=5;p.quillPlotPending=true;p.mission=null;
  log('University public house · Kade kept the seat by the door. I can come back when I’m ready.');
  stationPage('concourse');save();return;
 }
 if(room==='pub')log('Voss’s blue docket · Golden Anchor, Rift-3 · GA 4716. '+(p.vossQuestion==='paper'?'Voss rescued the docket from the fire.':'Senet testified for Voss at his licence hearing.')+' She may know who visited Quill. Two museum visitors have already asked for her.');
 if(room==='dig'){p.senetPrint=true;log('Golden Anchor · Senet identified the missing Pryce stone. Its markings differ from the original field print.')}
 if(room==='shop'){if(p.senetPanels==='aboard'){p.senetPanels='delivered';log('Tobin’s shop · Nell’s panel rack signed over to Mara Senet.')}p.senetSheltered=true;p.rank=Math.max(10,p.rank||1);log('Greyhaven · Senet has the prints and a room at Tobin’s. Quill’s old pilot is in Greenwater.')}
 progressStage();
 if(room==='shop'&&m.shopVisit){
  Object.assign(p.rep,{'Liberty Navy':-90,'Liberty Security Force':-90,'Liberty Police, Inc.':-90,'Bounty Hunters Guild':-70,'Bretonia Armed Forces':0,'Bretonia Police':0});
  log('Crown space · the patrol has lifted its watch. The warrant still stands back home.');
 }
 if(room==='dig'){launch();return}stationPage('concourse');save();
}
function waitingForHollis(){return p.slot==='classic'&&p.chapter===5&&p.senetSheltered&&belowDispatchRank(11)}
function universityBrief(){
 const m=p.mission;
 if(!p.port)return 'Kade found a pilot who knew Quill. Objective (N) → Dock (F3) at Scholar’s Reach.';
 if(!expeditionRoom())return 'Launch and head for Scholar’s Reach to meet Kade.';
 if(lastPortTab!=='expedition')return 'Kade is waiting at the university bar. On the Concourse, choose Join Kade at the table.';
 const key=expeditionLines('pub')[m.quillLine||0];
 if(m.quillDeclining)return key==='later'?'Return to the concourse. When you’re ready, choose Join Kade at the table.':'Continue to hear where Kade will wait.';
 switch(key){
  case 'offer':return 'Voss may know where Rowan Quill went. Join the interview or come back later. This is unpaid.';
  case 'acceptInterview':case 'cover':return 'Continue with Kade. Agree on a cover story before Voss arrives.';
  case 'late':case 'pilot':return 'Listen to Voss. He flew samples for the university before the fire.';
  case 'empty':return 'Ask Voss about the burnt docket or about flying with Senet. Either question keeps the interview going.';
  case 'askPaper':case 'paper':return 'Continue to hear how Voss got the blue copy during the fire.';
  case 'askPilot':case 'trust':return 'Continue to hear why Voss trusts Mara Senet.';
  case 'found':case 'warning':return 'Quill missed his appointment. Continue to hear what Voss knows about his disappearance.';
  case 'destination':return 'Senet may know who called on Quill. '+(m.docketBack?'Two visitor stamps. Read the field number to turn the docket back.':'Golden Anchor · GA 4716. Turn the docket over to inspect the stamps.')+' Continue when ready.';
  case 'museum':return 'Two museum visitors got there first. Continue with Kade to plan the flight to Golden Anchor.';
  case 'leave':return 'Find Mara Senet at Golden Anchor, field GA 4716. Return to the landing pad, then launch with Kade.';
  default:return 'Kade found a pilot who knew Quill. Continue with her at the university table.';
 }
}
function quillBrief(st){
 if(st.quillRoom==='pub')return universityBrief();
 if(st.quillRoom==='dig')return goldenBrief();
 if(st.quillRoom==='darkroom')return wickBrief();
 if(st.quillRoom==='shop'||st.expedition==='homeward')return quillHomeBrief(st);
 if(st.expedition==='breakout'&&p.port==='Wick Sound Survey Station'&&p.mission.wickPrint)
  return 'You have Senet’s print. The crew are aboard the Dapple Mare. Launch to meet Kade at the outer hatch.';
 if(!p.port&&(st.expedition==='breakout'||st.expedition==='defectors')){
  const s=expeditionState();
  if(s.wickAssault||s.wickReturn){
   const reason=s.wickAssault?'Senet has the crew. You have the field print. ':
    s.wickReturn.heard.includes('vollWitness')?'Senet recognized the pilot who tried to stop the attack at Wick Sound. ':
    s.wickReturn.heard.includes('wickRegroup')?'All eight made it out. Kade wants to take Senet to Tobin’s shop in Greyhaven. ':
    s.wickReturn.heard.includes('wickAcross')?'All eight made it through the survey hole. ':'';
   return reason+expeditionOrders().join(' ');
  }
 }
 if(st.expedition==='ice'){
  if(p.port)return 'Launch with Senet’s freighter and Kade.';
  return (p.senetPanels==='aboard'?'You carry the panels. Senet has the crew. ':'')+expeditionOrders().join(' ');
 }
 if(!['yards','field'].includes(st.expedition))return null;
 const lead='Senet may know who visited Quill before the fire. ';
 if(p.port)return lead+'Launch with Kade to reach Golden Anchor in Rift-3.';
 const s=p.mission.expeditionState;
 return (st.expedition==='yards'?lead:s?.phase==='approach'?'Voss’s docket puts Senet at field GA 4716. ':'')+expeditionOrders().join(' ');
}
// Kade marks a route without taking the helm. Each press authorizes
// just the current crossing or the final approach to the university.
function universityControl(){
 if(p?.slot!=='classic'||p.chapter!==4||!p.tobinGift||p.mission||p.port||
    !p.quillCourse||p.quillPlotPending||mode!=='flight'||warp||transit||flight.sequence||
    flight.localCourse||flight.auto||flight.dockingWait||flight.berthQueued||flight.gateQueued||heldDockOrder())return;
 const e=obj();
 if(!e||!canRouteToBerth(e))return;
 if(p.system==='Cambridge'){
  if(routeEnd||e!==laneRoutePort('Cambridge'))return;
 }else if(routeEnd!=='Cambridge'||!e.destination||e!==routeTarget())return;
 const label=e.destination?'Jump to '+DisplayNames.text(e.destination):'Dock at '+DisplayNames.text(e.name);
 return {id:e.id,label,action:'university:'+p.system+'/'+e.id};
}
function quillIntervalOrders(){
 if(p?.slot!=='classic'||p.chapter!==4||p.mission||!p.tobinGift)return null;
 const work=currentStoryWork();
 if(!work?.earned){
  const left=(work?.target??rankThresholds[8])-pilotWorth();
  if(left>0&&(work?.target!=null||p.rank<9))return ['Earn '+num(left)+' cr more in net worth for rank 9.',
   'Kade is tracing Quill. Take work at Dispatch, trade or sell salvage.'];
 }
 const title=p.quillBookmark!=null?'Return to Kade about the interview.':'Meet Kade at the university bar on Scholar’s Reach.';
 if(p.system==='Cambridge'&&p.port==='Cambridge')return [title,'Concourse → Join Kade at the table'];
 if(p.port==='Leeds'&&(birthdayAvailable()||carryingReply()))return [title,carryingReply()?
  'Optional · Bar → Give Els the reply. Launch for Kade.':'Optional · Dispatch → Four birthdays. Launch for Kade.'];
 if(p.port)return [title,p.quillCourse?'Launch to follow the plotted route.':'Dispatch → Plot a course to Scholar’s Reach'];
 if(p.quillPlotPending)return [title,'Wait for Kade’s transmission to finish. The course will be marked.'];
 if(p.quillCourse){
  if(birthdayAvailable()||carryingReply()){
   const port=laneRoutePort('Leeds');
   if(port&&(flight.localCourse?.destination===port.id||flight.auto===port.id&&flight.autoMode==='dock')){
    return carryingReply()?['Return Pip’s letter to Greyhaven.','Bar → Give Els the reply. Kade can wait.']:
     ['Collect Pip’s birthday cards at Greyhaven.','Dispatch → Four birthdays. Kade can wait.'];
   }
  }
  const leg=obj();
  if(leg&&(flight.auto===leg.id&&flight.autoMode==='dock'||flight.sequence?.port===leg||flight.dockingWait===leg.id)&&
    (p.system==='Cambridge'?leg===laneRoutePort('Cambridge'):routeEnd==='Cambridge'&&leg.destination&&leg===routeTarget())){
   const name=DisplayNames.text(leg.destination||leg.name);
   return [leg.destination?'Jump to '+name:'Dock at '+name,
    flight.dockingWait===leg.id?'Waiting for clearance':flight.sequence?'Port control has the helm':'Automatic approach · '+displayDistance(dist(flight.pos,contactFix(leg)))];
  }
  if(p.system==='Cambridge'&&leg===laneRoutePort('Cambridge'))return [title,'Objective (N) → Dock (F3) at Scholar’s Reach'];
  if(routeEnd==='Cambridge'&&obj()?.destination){
   const diversion=birthdayDiversion();
   return [title,diversion?'Optional · Controls → Nav → '+diversion.label:'Objective (N) → Dock (F3) at the marked crossing'];
  }
  return [title,'Dock and open Dispatch to plot Kade’s route again.'];
 }
 return [title,p.quillDispatch?'Dock and open Dispatch to plot Kade’s course.':'Listen for Kade or dock and open Dispatch.'];
}
function canMeetVoss(){return p.slot==='classic'&&p.chapter===4&&!p.mission&&!waitingForQuill()&&p.system==='Cambridge'&&p.port==='Cambridge'}
function dispatchItinerary(from,to){
 return systemPath(from,to,(a,b)=>{
  const key=passageKey(a,b);
  return PassageDetails[key]?.physical!=='hole'||p.knownPassages?.[key]||p.charted?.[a]||p.charted?.[b]||
   !p.knownPassages&&p.visited?.includes(a)&&p.visited?.includes(b);
 });
}
function dispatchCourse(a,b){
 if(p.mission)return null;
 const path=b==='Cambridge'&&p.quillCourse?(p.quillPath||[]):b==='Dublin'&&p.wagerCourse?(p.wagerPath||[]):null;
 if(!path)return null;
 return path.includes(a)?path.slice(path.indexOf(a)):dispatchItinerary(a,b);
}
function plotQuillInvitation(){
 const path=dispatchItinerary(p.system,'Cambridge');
 if(!path.length){delete p.quillPlotPending;notify('No charted route to Scholar’s Reach');save();return}
 p.quillCourse=true;p.quillPath=path;delete p.quillPlotPending;
 learnPassagePath(path);p.knownSystems=[...new Set([...(p.knownSystems||[]),...path])];routeEnd=p.system==='Cambridge'?null:'Cambridge';
 const dest=routeTarget()||laneRoutePort('Cambridge');
 if(dest){
  // Kade can call during the skirmish after a job. Mark the route for
  // Select objective without switching away from a pilot's live contact.
  const selected=target();
  objectiveId=dest.id;
  if(!selected||!isHostile(selected)||!sensorVisible(selected))focusId=dest.id;
 }
 notify('Meet Kade in the university bar on Scholar’s Reach.');save();
}
const expeditionLanes={
 yards:['Cambridge → Battleship Broadland','Battleship Broadland → gate:Omega-3'],
 field:['gate:Cambridge → Freeport 1'],homeward:['Glasgow Outpost → Leeds']
};
function addWickGallery(){
 if(world.some(e=>e.wickPart===0))return;
 for(let i=0;i<3;i++){
  const piece=add(i===1?'wreck':'wickDebris',['Wick Sound foundations','Wick Sound gallery','Wick Sound aerial'][i],wickSite().slice(),
   {wickPart:i,scale:48,r:i===1?27:24,entry:i===1?'Omega-3/Wick Sound gallery':null,loot:'Scrap Metal',amount:5,salvaged:!!p.discovered?.['Omega-3/Wick Sound gallery']});
  positionWickFragment(piece);
 }
}
function positionWickFragment(piece){
 const age=Math.min(18,p.wickFractureAge??18),i=piece.wickPart;
 piece.pos=V.add(wickSite(),V.mul([[0,-.35,0],[3.7,.8,.7],[-3.2,1.1,-.5]][i],age));piece.yaw=age*.009*(i+1);piece.roll=age*(i===2?-.024:.008);
}
function addDigCollar(){
 if(world.some(e=>e.digQuarter===0))return;
 const planet=laneRoutePort('Sprague'),axis=V.unit(V.sub(planet.landingRing||laneRoutePort('Freeport 1').pos,planet.pos));
 const center=planet.landingRing||V.add(planet.pos,V.mul(axis,planet.r+84));
 for(let i=0;i<4;i++){
  const piece=add('surveyCollar','Golden Anchor orbital collar',center.slice(),{digQuarter:i,center,collarAxis:axis,scale:38,r:3});
  positionDigCollar(piece);
 }
}
function fracturedDigCollar(e){return e.digQuarter!==undefined&&p.digRingLost}
function digQuarterContact(piece,against){
 return against(Landmarks.surveyCollar(piece.digQuarter),piece.pos,V.basis(piece.yaw,piece.pitch,piece.roll),piece.scale);
}
function positionDigCollar(piece){placeCollarAt(piece,p.digFractureAge||0)}
function placeCollarAt(piece,age){
 const t=Math.min(16,age),angle=(piece.digQuarter+.5)*Math.PI/2,basis=lookAt([0,0,0],piece.collarAxis).basis;
 const outward=V.add(V.mul(basis[0],Math.cos(angle)),V.mul(basis[1],Math.sin(angle)));
 piece.pos=V.add(piece.center,V.add(V.mul(outward,t*(2.3+piece.digQuarter*.4)),[0,-t*t*.07,0]));
 piece.yaw=Math.atan2(piece.collarAxis[0],piece.collarAxis[2])+t*.012*(piece.digQuarter-1.4);
 piece.pitch=Math.asin(piece.collarAxis[1]);piece.roll=t*.018*(piece.digQuarter%2?1:-1);
}
function expeditionSector(){
 const s=p.system,relocate=(name,pos)=>{const e=laneRoutePort(name);if(e)e.pos=pos.slice()};
 if(s==='Cambridge'&&p.scholarsReachSurvey){
  placeScholarsReachPorts();
 }else if(s==='Cambridge'){
  relocate('Battleship Broadland',[-35000,780,46500]);relocate('gate:Omega-3',[-82500,620,86500]);
  const hole=world.find(e=>e.kind==='hole'&&e.destination==='Leeds');if(hole)hole.pos=[-21500,120,-16800];
 }else if(s==='Omega-3'){
  if(p.riftSurvey)placeRiftSurvey();
  else{
   relocate('gate:Cambridge',[41000,780,53400]);relocate('Freeport 1',[6900,-380,8400]);relocate('Sprague',[4500,-1250,-15500]);
   const h=world.find(e=>e.kind==='hole'&&e.destination==='Cambridge');if(h)h.pos=[40700,-420,-31700];
  }
  if(p.riftSurvey||p.digRingLost||p.slot==='classic'&&p.mission?.source==='story'&&p.mission.index===4)addDigCollar();
  if(p.wickDestroyed)addWickGallery();
  else if(p.slot==='classic'&&p.mission?.source==='story'&&p.mission.index===4&&p.mission.step>=4)add('station','Wick Sound Survey Station',wickSite().slice(),{wick:true,r:74,scale:29,model:2});
 }else if(s==='Leeds')relocate('Glasgow Outpost',[-14900,380,-16500]);
}
function expeditionLeg(){return step()?.expedition}
function expeditionState(){
 const m=p.mission,leg=expeditionLeg();
 if(m.expeditionState?.leg!==leg){
  const rendezvous=m.expeditionState?.frostlineCheckpoint;
  m.expeditionState={leg,phase:'start',age:0,route:0,section:0,ships:{},lost:[],heard:[]};
  if(leg==='sphereCity'&&m.insideWall)m.expeditionState.innerFlight={clock:0,calls:[],heard:[],population:{arrival:true,contacts:[],hostiles:0,nextBeat:3}};
  if(leg==='sphereBarrier'&&m.sphereWing)m.expeditionState.outerFlight={clock:0,calls:[],heard:[]};
  if(leg==='choirIngress'&&m.sortieChart)m.expeditionState.gateSortie={clock:0,calls:[],heard:[]};
  if(leg==='juniperLift'&&m.liftChart)m.expeditionState.liftRun={clock:0,calls:[],heard:[],glassSurvey:true};
  if(leg==='juniperDefense'&&m.orbitChart)m.expeditionState.ridgeFlight={clock:0,calls:[],heard:[],waves:[0,0,0,0],waveAt:[0,0,0,0]};
  if(leg==='rescueDeparture'&&p.vigilSurvey)m.expeditionState.vigilDeparture={calls:[],heard:[],clock:0};
  if(leg==='rescueAmbush'&&p.vigilSurvey){
   m.expeditionState.phase='ambush';m.expeditionState.vigilAmbush={clock:0,calls:[],heard:[]};
  }
  if(leg==='rescueHome'&&m.prisonWing&&p.downriverBoats)m.expeditionState.prisonReturn={clock:0,calls:[],heard:[],ferryDeck:'ventral'};
  if(leg==='rescueEscape'&&chartedPrison()&&m.prisonWing)m.expeditionState.prisonEscape={clock:0,calls:[],heard:[]};
  if(leg==='rescuePrison'&&m.prisonWing){
   m.expeditionState.prisonArrival={clock:0,calls:[],heard:[]};
   if(rendezvous)m.expeditionState.frostlineCheckpoint=rendezvous;
  }
  if(leg==='rescueFence'&&m.foldCrossed)m.expeditionState.vigilArray={clock:0,calls:[],heard:[]};
  if(leg==='rescueShortcut'&&p.vigilSurvey)m.expeditionState.vigilFold={clock:0,calls:[],heard:[]};
  if(leg==='kesselFerry'&&chartedTidehaven())m.expeditionState.tidalFlight={clock:0,calls:[],heard:[]};
  if(leg==='kesselYard'&&chartedForge())m.expeditionState.forgeSortie={strikeRevision:1,clock:0,pilots:{},calls:[],heard:[]};
  if(leg==='kesselRelief'&&chartedForge())m.expeditionState.amberDefense={calls:[],heard:[],pairedGuns:true};
  if(leg==='kesselWater'&&chartedForge())m.expeditionState.forgeConvoy={calls:[],heard:[]};
  if(leg==='kesselPapers'&&chartedEisenmark())m.expeditionState.eisenmarkInspection={calls:[],heard:[]};
  if(leg==='kesselCapital'&&chartedEisenmark())m.expeditionState.eisenmarkApproach={elapsed:0};
  if(leg==='kesselVeil'&&m.veilCrossing&&p.veilSurvey)m.expeditionState.veilFleet={calls:[],heard:[],pairedGuns:true,reserves:[false,false],deployed:[false,false],homeward:{},screenLosses:0,windowAge:0};
  if(leg==='kesselDepart'&&m.kesselRevision>=2&&p.brassSpireSurvey)m.expeditionState.veilDeparture={calls:[],heard:[]};
  if((leg==='archEscape'&&m.cedarVisit||leg==='archReturn'&&m.cedarCrossing)&&m.archRevision>=2)m.expeditionState.cedarEscort={calls:[],heard:[]};
  if(leg==='archAttack'&&m.archRevision>=2&&p.silentArchSurvey)m.expeditionState.silverFlight={calls:[],heard:[],patrols:{},battle:{losses:0,reported:0,hits:{}}};
  if(leg==='archDeparture'&&m.archRevision>=2&&chartedBrassSpire())m.expeditionState.archDeparture={calls:[],heard:[],marked:!!m.ondaCopied};
  if(leg==='yardHome'&&chartedBrassSpire()&&m.yardRevision>=2)m.expeditionState.spireArrival={calls:[],heard:[]};
  if(leg==='yardConvoy'&&p.heartwaterSurvey&&m.yardRevision>=2)m.expeditionState.heronEscort={calls:[],heard:[]};
  if(leg==='yardRaid'&&p.heartwaterSurvey&&m.yardRevision>=2)m.expeditionState.heartwaterFlight={calls:[],heard:[]};
  if(leg==='yardOutbound'&&p.hoshinSurvey&&m.yardRevision>=2)m.expeditionState.serpentFlight={calls:[],heard:[]};
  if(leg==='coastLane'&&p.azureSurvey&&m.krellRevision>=3)m.expeditionState.azureFlight={calls:[],heard:[]};
  if(leg==='refugeRun'&&p.verdantSurvey&&m.krellRevision>=3)m.expeditionState.verdantApproach={calls:[],heard:[]};
  if(leg==='coastRun'&&p.verdantSurvey&&m.krellRevision>=3)m.expeditionState.coastGuide={calls:[],heard:[],patrol:{}};
  if(leg==='fleetRun'&&p.hollowSurvey&&m.krellRevision>=3)m.expeditionState.fieldDeparture={calls:[],heard:[]};
  if(leg==='relayRun'&&p.hollowSurvey&&m.krellRevision>=3)m.expeditionState.hollowFlight={calls:[],heard:[]};
  if(leg==='iceRun'&&p.cedarSurvey&&m.krellRevision>=3)m.expeditionState.cedarFlight={calls:[],heard:[]};
  if(leg==='greyRun'&&p.greyhavenSurvey&&p.greyhavenHorizon&&m.krellRevision>=3)m.expeditionState.examinerFlight={calls:[],heard:[]};
  if(leg==='defectors'&&m.wickPassage){
   m.expeditionState.wickReturn={calls:m.wickRelayCalls||[],heard:[]};delete m.wickRelayCalls;
  }
  if(leg==='breakout'&&m.wickPrint)m.expeditionState.wickAssault={cue:0};
  if(leg==='ice'&&m.escapeCollar)m.expeditionState.escapeCollar={calls:[],heard:[]};
  if(p.scholarsReachSurvey&&m.universityOffer){
   if(leg==='yards')m.expeditionState.departure={calls:[],heard:[],cleared:-1};
   if(leg==='field')m.expeditionState.glassContact={calls:[],heard:[]};
  }
 }
 const state=m.expeditionState;
 if(leg==='kesselYard'&&chartedForge()&&state.phase==='start'&&!state.forgeSortie)state.forgeSortie={strikeRevision:1,clock:0,pilots:{},calls:[],heard:[]};
 if(state.forgeSortie&&!state.forgeSortie.strikeRevision){
  const run=state.forgeSortie;
  run.legacyStrike=!run.firstSlip&&(state.phase==='outbound'||state.phase==='open'||
   state.phase==='attack'&&state.lost.some(role=>role==='anja'||role.startsWith('prototype')||role.startsWith('rebel')));
  run.strikeRevision=1;
 }
 // Adopt untouched arrival saves. A pilot already receiving the earlier clearance can finish it.
 if(leg==='kesselRelief'&&chartedForge()&&state.phase==='start'&&!state.amberDefense&&!state.heard.includes('records'))state.amberDefense={calls:[],heard:[],pairedGuns:true};
 if(leg==='homeward'&&p.greyhavenSurvey&&m.wickPassage&&state.phase==='start'&&!state.homeFlight&&!state.heard.includes('surrender'))state.homeFlight={calls:[],heard:[]};
 return state;
}
function expeditionShips(){return flightActors().filter(e=>e.expeditionRole&&!e.dead)}
function expeditionShip(role){return flightActors().find(e=>e.expeditionRole===role&&!e.dead)}
function expeditionPortal(kind,destination){return world.find(e=>e.kind===kind&&e.destination===destination)}
function expeditionEntrance(){if(step()?.sphere||step()?.evac||step()?.lair||step()?.president)return null;if(step()?.kessel)return kesselLane();if(step()?.arch)return null;if(step()?.yard)return yardLane();if(step()?.krell)return krellLane();const s=expeditionState();if(s.homeFlight&&!s.homeFlight.open)return null;if(s.leg==='homeward'&&p.greyhavenSurvey)return !s.section&&!s.route?greyhavenEscortRing(false):null;if(s.departure&&s.departure.cleared<s.route||s.glassContact&&!s.glassContact.open)return null;return escapeLane(expeditionLanes[s.leg]?.[s.route],s.section)}
function expeditionMark(name,pos){return world.find(e=>e.expeditionMark===name)||add('waypoint',name,pos.slice(),{mission:true,expeditionMark:name,r:18})}
function expeditionAnchor(){
 const leg=expeditionLeg();
 if(leg==='field'||leg==='ice')return chartOrigin(laneRoutePort('Sprague'));
 if(leg==='breakout')return wickSite();
 return expeditionPortal('hole','Leeds')?.pos||flight.pos;
}
function snapshotExpedition(){
 if(lairSpeechCue())sampleLairSpeech();
 if(p?.evacCue)sampleEvacSpeech();
 const deckCue=rescueSpeechCue();
 if(deckCue&&lastPortTab==='president'&&!wardShutterMoving())sampleRescueSpeech(deckCue);
 const visit=p?.mission?.shopVisit;
 if(visit?.key==='shopClear')tobinDoorSpeechTime(visit,VoiceBank.key(quillTalk.shopClear[1],quillTalk.shopClear[0]));
 const s=p?.mission?.expeditionState;if(!s||s.leg!==expeditionLeg()||p.mission.system!==p.system)return;
 const surveyed=s.eisenmarkApproach||s.eisenmarkInspection||s.forgeConvoy||s.amberDefense||s.forgeSortie||s.tidalFlight||s.vigilDeparture||s.vigilAmbush||s.vigilFold||s.vigilArray||s.prisonArrival||s.prisonEscape||s.prisonReturn||s.plasmaWatch||s.colonyRescue||s.ridgeFlight||s.liftRun||s.gateSortie||s.outerFlight||s.innerFlight;if(surveyed)saveFieldHelm(surveyed);
 if(s.homeFlight)saveFieldHelm(s.homeFlight,true);
 if(p.mission.yardPatients)rememberYardPods();
 if(s.plasmaWatch?.inside)saveCoreTow(s.plasmaWatch);
 if(s.plasmaWatch&&p.mission.plasmaRocks&&!s.plasmaWatch.inside&&flight.plasmaDrift)savePlasmaDrift(s.plasmaWatch);
 const sphere=s.innerFlight||s.outerFlight;if(sphere)sphere.emitterRounds=saveSphereEmitterRounds();
 if(s.plasmaWatch&&!s.plasmaWatch.inside)s.plasmaWatch.emitterRounds=saveSphereEmitterRounds();
 if(sphere||s.gateSortie||s.plasmaWatch&&!s.plasmaWatch.inside)saveSphereEscortFire(sphere||s.gateSortie||s.plasmaWatch);
 const ships=expeditionShips();if(!ships.length)return;
 if(s.forgeSortie?.helm&&s.phase==='attack'&&mode==='flight'&&!transit){
  s.forgeSortie.helm.sight=target()?.expeditionRole;
 }
 const targeting=frostlineTargeting();
 if(targeting&&mode==='flight')targeting.focus=frostlineFocusKey(target());
 if(s.vigilAmbush&&s.phase==='ambush'&&mode==='flight'){
  const lock=target();
  s.vigilAmbush.combatFocus=lock?.expeditionFoe?lock.expeditionRole:null;
 }
 if(s.vigilFold&&mode==='flight')s.vigilFold.watchTarget=striderWatchMember(target())?target().expeditionRole:null;
 if(s.outerFlight&&mode==='flight'){
  const selected=target();
  s.outerFlight.feedFocus=selected?.feedIndex!=null?selected.expeditionRole:null;
 }
 if(s.innerFlight&&mode==='flight'){const selected=target();s.innerFlight.focus=selected?.expeditionRole||selected?.spherePart||null}
 if(s.silverFlight?.battle)snapshotCedarMissiles(s.silverFlight.battle);
 if(s.tidalFlight)saveTidalRounds(s.tidalFlight);
 if(s.prisonReturn)saveRecoveryGunRounds(s.prisonReturn);
 if(s.prisonReturn&&laneRoutePort(ferryName)?.tidalGuns)saveTidalRounds(s.prisonReturn,false);
 if(s.liftRun){
  const lighter=expeditionShip('lighter'),port=laneRoutePort(ferryName);
  if(lighter?.npcPort)s.liftRun.berth=escortPortVisit(lighter);
  if(port?.shutterCycle){const c=port.shutterCycle;s.liftRun.shutters={from:c.from,elapsed:worldClock-c.start,remaining:c.until-worldClock}}
 }
 if(s.ridgeFlight){
  const kade=expeditionShip('kade');
  if(kade?.npcPort)s.ridgeFlight.kadePort=escortPortVisit(kade);
  if(mode==='flight'&&s.phase==='screen')s.ridgeFlight.combatFocus=ridgeInterceptor(target())?target().expeditionRole:null;
 }
 if(s.colonyRescue){
  if(mode==='flight')s.colonyRescue.combatFocus=visibleColonyFoe(target())?target().expeditionRole:null;
  s.colonyRescue.portVisits=Object.fromEntries(ships.filter(e=>e.npcPort).map(e=>[e.expeditionRole,escortPortVisit(e)]));
 }
 if(s.vigilAmbush||s.vigilArray)saveBadlandsStores(s.vigilAmbush||s.vigilArray);
 if(s.veilDeparture||s.veilFleet)saveFieldHelm(s.veilDeparture||s.veilFleet);
 if(s.veilFleet&&s.phase==='screen'){
  const lock=target();
  s.veilFleet.combatFocus=veilScreenTarget(lock)?lock.expeditionRole:null;
 }
 if(s.archDeparture||s.silverFlight||s.cedarEscort)saveFieldHelm(s.archDeparture||s.silverFlight||s.cedarEscort);
 if(s.serpentFlight||s.heartwaterFlight||s.heronEscort||s.spireArrival)saveFieldHelm(s.serpentFlight||s.heartwaterFlight||s.heronEscort||s.spireArrival);
 if(s.fieldDeparture||s.coastGuide||s.azureFlight)saveFieldHelm(s.fieldDeparture||s.coastGuide||s.azureFlight);
 if(s.driftBlockade||s.cedarFlight)saveFieldHelm(s.driftBlockade||s.cedarFlight);
 if(s.coastGuide){const guide=expeditionShip('shear0');s.coastGuide.berth=guide&&escortPortVisit(guide)}
 const approach=s.hollowFlight||s.verdantApproach;
 if(approach){
  const q=expeditionShip('quill');approach.berth=q&&!q.docked?escortPortVisit(q):null;
  if(mode==='flight'&&!transit){delete approach.onApproach;saveFieldHelm(approach)}
 }
 if(s.examinerFlight&&mode==='flight')s.examinerFlight.following=flight.autoMode==='formation'&&getE(flight.auto)?.expeditionRole==='kade';
 if(s.wickAssault?.formation&&mode==='flight')s.wickAssault.following=flight.autoMode==='formation'&&getE(flight.auto)?.expeditionRole==='kade';
 if(s.escapeCollar?.formation&&mode==='flight')s.escapeCollar.following=flight.autoMode==='formation'&&getE(flight.auto)?.expeditionRole==='kade';
 if(s.boreLeg!=null)s.boreDriving=!!getE(flight.auto)?.archRoute;
 for(const e of ships)s.ships[e.expeditionRole]={...storyCombatCondition(e),...(e.storyArmor?{storyArmor:e.storyArmor,maxHealth:e.maxHealth}:{}),pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,roll:e.roll,health:e.health,shield:e.shield,fire:e.fire,cloak:e.cloak,
  ...(e.plasmaEscort?npcDriveSnapshot(e):{}),
  ...(s.vigilAmbush&&e.pass?{pass:e.pass.slice()}:{}),
  ...(e.forgeScorch?{forgeScorch:e.forgeScorch}:{}),
  ...(e.gunDeck?{hullRating:e.hullRating,batteries:e.batteries,batteryReload:e.batteryReload}:{}),
  ...(e.amberWing&&s.phase!=='berth'&&e.pass?{pass:e.pass.slice()}:{}),
  ...(e.digInterdictor||e.collarPursuit?{pass:e.pass,missileStock:e.missileStock,disruptorStock:e.disruptorStock}:{}),
  ...(e.escortFit?{escortFit:JSON.parse(JSON.stringify(e.escortFit)),mountAim:e.mountAim}:{}),
  ...(e.cedarGunStates?{cedarGunScan:e.cedarGunScan,cedarGunStates:e.cedarGunStates}:{}),
  ...(e.sphereGunnery?{sphereGunnery:e.sphereGunnery}:{}),
  ...(sphereInterceptor(e)?{guardBots:e.guardBots,mountAim:e.mountAim}:{}),
  ...((e.cityGun!=null||e.recoveryCapital)&&e.trackedGun?{trackedGun:e.trackedGun}:{}),
  ...(e.cedarRails?{cedarScan:e.cedarScan,cedarRails:e.cedarRails.map(state=>state&&{...state,axis:state.axis.slice()})}:{}),
  ...((s.vigilAmbush||s.vigilFold||s.vigilArray||s.prisonArrival||s.prisonEscape||s.prisonReturn||s.plasmaWatch||s.colonyRescue||s.ridgeFlight||s.liftRun||s.gateSortie||s.outerFlight||s.innerFlight)&&e.gunLoadout?{missileStock:e.missileStock,mineStock:e.mineStock,torpedoStock:e.torpedoStock,disruptorStock:e.disruptorStock,nextMine:e.nextMine,cmStock:e.cmStock,cmCooldown:e.cmCooldown,rackFeed:e.rackFeed}:{}),
  ...(s.prisonReturn&&(!e.expeditionFoe||e.recoveryPursuit)?{...npcDriveSnapshot(e),pass:e.pass,weaponBank:e.weaponBank,mountAim:e.mountAim}:{}),
  ...(s.liftRun&&e.evacTransport?{cruise:!!e.cruise,cruiseCharge:e.cruiseCharge||0,cruiseDisabled:e.cruiseDisabled||0,weaponBank:e.weaponBank,mountAim:e.mountAim}:{}),
  ...((s.amberDefense||s.tidalFlight)&&e.npcPort?{pressBerth:escortPortVisit(e)}:{}),
  ...((s.veilFleet||s.tidalFlight||s.vigilArray||s.prisonArrival||s.prisonEscape||s.prisonReturn||s.plasmaWatch||s.colonyRescue||s.ridgeFlight||s.liftRun||s.gateSortie||s.outerFlight||s.innerFlight)&&(e.capital||e.yardBattery||e.plasmaBattery||e.outerBattery!=null||e.cityGun!=null)?{batteries:e.batteries,batteryReload:e.batteryReload,batteryTube:e.batteryTube}:{}),
  pendingLane:e.pendingLane?{...e.pendingLane}:null,lane:e.npcLane?{...e.npcLane,...escortLaneMarker(getE(e.npcLane.entry)),exitIndex:getE(e.npcLane.exit)?.gridIndex}:null};
 if(transit&&((s.vigilDeparture||s.vigilFold)&&transit.hole&&transit.e===rescuePortal()||
  s.vigilDeparture&&transit.lane&&transit.e.texasRing)){
  const {e,gate,...motion}=transit;
  s.transit={motion,...(transit.hole?{mouth:e.rescueMouth}:escortLaneMarker(e)),velocity:flight.vel.slice()};
 }else if(s.leg==='cellRaid'&&s.phase==='open'&&transit?.hole&&transit.e===cellPortal()){
  const {e,gate,...motion}=transit;
  s.transit={motion,cellPassage:true,drive:pilotDriveRecord()};
 }else if((s.vigilArray||s.prisonEscape)&&s.phase==='open'&&transit&&!transit.lane&&transit.e===rescueGate()){
  const {e,gate,...motion}=transit;
  s.transit={motion,rescuePassage:true,drive:pilotDriveRecord()};
 }else if((s.veilDeparture||s.veilFleet||s.eisenmarkInspection||s.forgeSortie)&&s.phase==='open'&&transit&&!transit.lane&&transit.e===kesselPortal()){
  const {e,gate,...motion}=transit;
  s.transit={motion,kesselPassage:true,drive:pilotDriveRecord()};
 }else if(step()?.arch&&s.phase==='open'&&transit?.hole&&transit.e===archPortal()){
  const {e,gate,...motion}=transit;
  s.transit={motion,archPassage:true,drive:pilotDriveRecord()};
 }else if(step()?.yard&&s.phase==='open'&&transit?.hole&&transit.e===yardPortal()){
  const {e,gate,...motion}=transit;
  s.transit={motion,yardPassage:true,drive:pilotDriveRecord()};
 }else if(step()?.krell&&s.phase==='open'&&transit&&!transit.lane&&transit.e===krellPortal()){
  // The queued dock order is gone. Save the crossing itself and bind the
  // gate to its new local id when the pilot returns.
  const {e,gate,...motion}=transit;
  s.transit={motion,krellPassage:true,drive:pilotDriveRecord()};
 }else if(transit?.lane&&!transit.formation){
  const {e,gate,...motion}=transit;s.transit={motion,...escortLaneMarker(e)};
  if(s.homeFlight)s.transit.drive=pilotDriveRecord();
  // A pilot may inspect Kade, a planet or a different relay mid-ride.
  // Reuse the persistent contact keys, never a local world id.
  if(s.azureFlight&&e===azureEntry(s)||s.serpentFlight&&e===yardLane())s.transit.sight=frostlineFocusKey(target());
 }
 else delete s.transit;
}
function resumeExpeditionLane(){
 const state=p.mission?.expeditionState;
 if(state?.homeFlight&&!state.transit&&expeditionLeg()==='homeward')resumeFieldHelm(state.homeFlight);
 const sphere=state?.innerFlight||state?.outerFlight;if(sphere)restoreSphereEmitterRounds(sphere);
 if(state?.plasmaWatch&&!state.plasmaWatch.inside)restoreSphereEmitterRounds(state.plasmaWatch);
 if(sphere||state?.gateSortie||state?.plasmaWatch&&!state.plasmaWatch.inside)restoreSphereEscortFire(sphere||state.gateSortie||state.plasmaWatch);
 if((state?.vigilDeparture||state?.vigilFold)&&state.transit?.velocity){
  const t=state.transit,e=t.mouth?rescueMouth(t.mouth):resolveEscortLane(t);if(e){
   transit={...t.motion,e,gate:e.id};flight.vel=t.velocity.slice();flight.speed=V.len(flight.vel);
   flight.boost=transit.age>=transit.align;return;
  }
 }
 const vigil=state?.vigilDeparture||state?.vigilAmbush||state?.vigilFold||state?.vigilArray||state?.prisonArrival||state?.prisonEscape||state?.prisonReturn||state?.plasmaWatch||state?.colonyRescue||state?.ridgeFlight||state?.liftRun||state?.gateSortie||state?.outerFlight||state?.innerFlight;if(vigil&&!state.transit?.rescuePassage&&!state.transit?.cellPassage)resumeFieldHelm(vigil);
 const focus=frostlineTargeting()?.focus;
 if(focus){
  const selected=world.find(e=>frostlineFocusKey(e)===focus&&sensorVisible(e));
  if(selected)focusId=selected.id;
 }
 if(state?.ridgeFlight?.combatFocus&&state.phase==='screen'){
  const lock=expeditionShip(state.ridgeFlight.combatFocus);
  if(ridgeInterceptor(lock))focusId=objectiveId=lock.id;
 }
 if(state?.colonyRescue&&['fight','relief'].includes(state.phase)){
  const role=state.colonyRescue.combatFocus,lock=role?expeditionShip(role):target();
  if(visibleColonyFoe(lock))focusId=objectiveId=lock.id;
 }
 if(state?.vigilAmbush&&state.phase==='ambush'){
  const role=state.vigilAmbush.combatFocus,lock=role?expeditionShip(role):target();
  if(lock?.expeditionFoe&&sensorVisible(lock)){
   focusId=lock.id;
   if(!state.vigilAmbush.outside)objectiveId=lock.id;
  }
 }
 if(state?.vigilFold?.watchTarget){const watch=expeditionShip(state.vigilFold.watchTarget);if(watch)focusId=watch.id}
 if(state?.outerFlight?.feedFocus&&state.outerFlight.cutAt==null){
  const selected=expeditionShip(state.outerFlight.feedFocus);
  if(selected?.feedIndex!=null)focusId=selected.id;
 }
 // Formation restores its leader to the helm. The pilot may be aiming elsewhere.
 if(state?.innerFlight&&Object.hasOwn(state.innerFlight,'focus')){
  const key=state.innerFlight.focus;
  const selected=key&&world.find(e=>(e.expeditionRole===key||e.spherePart===key)&&!(e.cloak>=.99)&&sensorVisible(e));
  focusId=selected?.id??null;
 }
 const watch=p.mission?.expeditionState?.eisenmarkApproach||p.mission?.expeditionState?.eisenmarkInspection||p.mission?.expeditionState?.forgeConvoy||p.mission?.expeditionState?.amberDefense||p.mission?.expeditionState?.forgeSortie||p.mission?.expeditionState?.tidalFlight;if(watch&&!state.transit?.kesselPassage)resumeFieldHelm(watch);
 if(state?.forgeSortie&&!state.transit?.kesselPassage)resumeForgeSight(state);
 const veil=p.mission?.expeditionState?.veilDeparture||p.mission?.expeditionState?.veilFleet;if(veil&&!state.transit?.kesselPassage)resumeFieldHelm(veil);
 // The ship can be in formation with Hasumi while aiming at a cruiser.
 // Restore by role because local contact IDs change on system rebuild.
 if(state?.veilFleet&&state.phase==='screen'){
  const role=state.veilFleet.combatFocus,lock=role?expeditionShip(role):target();
  if(veilScreenTarget(lock)&&sensorVisible(lock)){
   focusId=lock.id;
   if(!state.veilFleet.rejoin)objectiveId=lock.id;
  }
 }
 if(state?.cedarEscort&&!state.transit?.archPassage)resumeFieldHelm(state.cedarEscort);
 if(expeditionLeg()==='archAttack'&&p.mission.expeditionState?.silverFlight)resumeFieldHelm(p.mission.expeditionState.silverFlight);
 if(expeditionLeg()==='archDeparture'&&state?.archDeparture&&!state.transit?.archPassage)resumeFieldHelm(state.archDeparture);
 if(expeditionLeg()==='yardHome'&&p.mission.expeditionState?.spireArrival)resumeFieldHelm(p.mission.expeditionState.spireArrival);
 if(!state?.transit?.yardPassage&&expeditionLeg()==='yardConvoy'&&p.mission.expeditionState?.heronEscort)resumeFieldHelm(p.mission.expeditionState.heronEscort);
 if(expeditionLeg()==='yardRaid'&&p.mission.expeditionState?.heartwaterFlight)resumeFieldHelm(p.mission.expeditionState.heartwaterFlight);
 // A saved gate-line ride replaces the earlier Dock order. Replaying both
 // turns the ship back to Slate Landing as soon as the lane releases it.
 if(state?.serpentFlight&&!state.transit&&expeditionLeg()==='yardOutbound')resumeFieldHelm(state.serpentFlight);
 if(expeditionLeg()==='fleetRun'&&p.mission.expeditionState?.fieldDeparture)resumeFieldHelm(p.mission.expeditionState.fieldDeparture);
 if(expeditionLeg()==='coastRun'&&p.mission.expeditionState?.coastGuide)resumeFieldHelm(p.mission.expeditionState.coastGuide);
 const convoy=state?.driftBlockade||state?.cedarFlight||state?.hollowFlight||state?.verdantApproach||state?.azureFlight;
 if(convoy&&!state.transit){
  // Earlier Juniper and Verdant saves only identified the final Dock approach.
  if(convoy.onApproach)maneuver('dock',krellPort());
  resumeFieldHelm(convoy);
 }
 if(expeditionLeg()==='greyRun'&&p.mission.expeditionState?.examinerFlight?.following)maneuver('formation',expeditionShip('kade'));
 if(expeditionLeg()==='breakout'&&p.mission.expeditionState?.wickAssault?.following)maneuver('formation',expeditionShip('kade'));
 if(expeditionLeg()==='ice'&&p.mission.expeditionState?.escapeCollar?.following)maneuver('formation',expeditionShip('kade'));
 const t=p.mission?.expeditionState?.transit;if(!expeditionLeg()||!t)return;
 const passage=t.cellPassage||t.rescuePassage||t.kesselPassage||t.archPassage||t.yardPassage||t.krellPassage||t.driftGate;
 const e=t.cellPassage?cellPortal():t.rescuePassage?rescueGate():t.kesselPassage?kesselPortal():t.archPassage?archPortal():t.yardPassage?yardPortal():passage?krellPortal():resolveEscortLane(t);
 if(!e)return;
 transit={...t.motion,e,gate:e.id};
 if(passage){restoreManualDrive(t.drive);flight.boost=transit.age>=transit.align;return}
 if(state.homeFlight)markGreyhavenExit();
 if(state.azureFlight)markAzureExit(state,t.sight);
 if(state.serpentFlight&&transit.lane&&e===yardLane())markFlightRelayExit(t.sight);
 if(state.homeFlight&&t.drive){restoreManualDrive(t.drive);flight.boost=transit.age>0}
 // Early Drift saves captured the blockade before the ride and wing orders.
 // Rebuild those fields in place without spawning a second gate watch.
 if(state.driftBlockade&&transit.lane&&!transit.end){
  prepareLaneMotion(transit);
  assignExpeditionLane(state,e);
 }
}
// Hull these fighters were drawn with suits a chapter 5 gun bank. Chapters 7 and
// 8 and the first battle over Juniper meet a bank two or three classes on.
function storyFighterArmor(s){
 if(s.leg==='juniperDefense')return 1.5;
 return [6,7].includes(p.mission.index)?1.6:1;
}
function expeditionActor(role,name,model,pos,hull,foe=false,options={}){
 const s=expeditionState(),live=expeditionShip(role);if(live||s.lost.includes(role))return live;
 // Ships already met keep the hull they were saved with.
 const armor=foe&&hull<=400&&!options.capital&&!options.structure&&!s.ships[role]?storyFighterArmor(s):1;
 const e=add(foe?'enemy':'traffic',name,pos,{mission:true,expeditionRole:role,expeditionFoe:foe,model,health:hull,maxHealth:hull,shield:foe?65:150,scale:3,r:8,gunIndex:foe?5:6,
  cloak:0,faction:foe?'Rheinland Military':'Bretonia Police',fire:2,t0:role.length,...options,...s.ships[role]});
 if(armor>1&&e.maxHealth===hull){e.health=Math.min(hull,e.health)*armor;e.maxHealth=hull*armor;e.storyArmor=armor}
 if(e.lane)restoreEscortLane(e,e.lane);
 return e;
}
function expeditionHostiles(){return expeditionShips().filter(e=>e.expeditionFoe)}
function spawnExpeditionWing(count,center,cloak=false){
 for(let i=0;i<count;i++)expeditionActor('fighter'+i,'Directorate survey wing '+(i+1),15,V.add(center,[(i%3-1)*170,70+60*(i%2),230+i*76]),145,true,{cloak:cloak?1:0});
}
function expeditionOrigin(){
 const s=expeditionState(),port=(kind,dest)=>expeditionPortal(kind,dest)?.pos;
 if(s.origin)return s.origin;
 const university=laneRoutePort('Cambridge'),dig=laneRoutePort('Sprague');
 const place=({yards:university&&chartOrigin(university),ice:dig&&chartOrigin(dig),breakout:wickSite(),
  field:port('gate','Cambridge'),defectors:port('hole','Omega-3'),homeward:port('hole','Cambridge')})[s.leg]||flight.pos;
 return s.origin=dist(flight.pos,place)<2500?flight.pos.slice():place.slice();
}
function buildExpedition(){
 if(step()?.sphere)return buildSphereFlight();
 if(step()?.evac)return buildEvacuationFlight();
 if(step()?.lair)return buildLairFlight();
 if(step()?.president)return buildRescueFlight();
 if(step()?.kessel)return buildKesselFlight();
 if(step()?.arch)return buildArchFlight();
 if(step()?.yard)return buildYardFlight();
 if(step()?.krell)return buildKrellFlight();
 const s=expeditionState(),leg=s.leg,at=expeditionAnchor(),start=expeditionOrigin(),people=p.mission.expeditionHull||{};
 if(leg==='ice'&&!p.wickDestroyed&&!laneRoutePort('Wick Sound Survey Station'))add('station','Wick Sound Survey Station',wickSite().slice(),{wick:true,r:74,scale:29,model:2});
 const kade=expeditionActor('kade','Nami Kade',6,s.homeFlight?V.add(start,[0,-200,0]):s.wickReturn?[67162,78,-50298]:s.escapeCollar?[-16080,5,4646]:s.departure?[-8048,10,36765]:V.add(start,[70,85,130]),640,false,{health:people.kade??640});
 if(s.departure?.crossed&&kade)kade.docked=true;
 if(['ice','breakout','defectors','homeward'].includes(leg))expeditionActor('senet','Senet · Dapple Mare',10,s.homeFlight?V.add(start,[0,100,0]):s.wickReturn?[67062,78,-50298]:s.escapeCollar?[-15986,14,4707]:V.add(start,[-120,110,170]),800,false,{health:people.senet??800,scale:4.8,r:15});
 if(leg==='field'&&['reveal','fight'].includes(s.phase)){
  if(s.digWing)buildDigInterdictors(s);else spawnExpeditionWing(4,s.contact,true);
 }
 if(s.escapeCollar)buildCollarFleet(s);
 else if(leg==='ice'&&s.phase!=='shelter'){
  for(let i=0;i<3;i++)expeditionActor('gunboat'+i,'Directorate picket '+(i+1),35,V.add(at,[i*260-360,420,740+i*90]),800,true,{capital:true,gunboat:true,scale:13,r:29,gunIndex:reliefGunIndex()});
  spawnExpeditionWing(4,V.add(at,[100,400,450]));
 }
 if(leg==='breakout'&&s.phase!=='hole'&&p.mission.wickPrint)buildWickPickets();
 else if(leg==='breakout'&&s.phase!=='hole'){
  expeditionActor('gunboat','Directorate survey gunboat',35,V.add(at,[410,90,420]),590,true,{capital:true,gunboat:true,scale:13,r:29,gunIndex:reliefGunIndex()});
  spawnExpeditionWing(6,at);
 }
 if(leg==='defectors'&&s.phase!=='start'||leg==='homeward'&&s.phase==='start'){
  const pos=s.homeFlight?V.add(start,[0,326,0]):s.defectorFix||start;
  for(let i=0;i<2;i++){
   const entry=s.wickReturn||s.homeFlight?surveyFormation(pos,[.998859,.046037,.003736,-.012130],(x,y,z)=>[x,y,z]):null;
   const fix=entry?entry.position(i?[-45,0,14]:[0,0,0]):V.add(pos,[i?160:-180,55,270]);
   expeditionActor('defector'+i,i?'Voll’s wingman':'Hanne Voll',15,fix,390,false,{yaw:entry?.yaw||0,pitch:entry?.pitch||0,faction:'Rheinland Military',hiddenDefector:!!s.wickReturn,health:s.homeFlight?Math.max(273,people['defector'+i]??390):390,cloak:s.phase==='decloak'?1:0});
  }
 }
 if(s.margravineSurvey&&['guide','intercept','attack','battle','hole'].includes(s.phase))buildMargravineScreen();
 else if(leg==='defectors'&&['attack','battle','hole'].includes(s.phase)){
  expeditionActor('flag','IDS Margravine',36,V.add(at,[430,190,330]),1050,true,{capital:true,escapeBattery:true,blockadeFoe:true,scale:25,r:60,gunIndex:reliefGunIndex()});
  spawnExpeditionWing(5,V.add(at,[40,110,140]));
 }
 return expeditionObjective();
}

function expeditionObjective(){
 if(step()?.sphere)return sphereObjective();
 if(step()?.evac)return evacuationObjective();
 if(step()?.lair)return lairObjective();
 if(step()?.president)return rescueObjective();
 if(step()?.kessel)return kesselObjective();
 if(step()?.arch)return archObjective();
 if(step()?.yard)return yardObjective();
 if(step()?.krell)return krellObjective();
 const s=expeditionState(),leg=s.leg;
 if(leg==='yards')return s.departure&&s.departure.cleared<s.route?null:expeditionEntrance()||expeditionPortal('gate','Omega-3');
 if(s.homeFlight)return s.phase==='orbit'?laneRoutePort('Leeds'):s.homeFlight.marked?greyhavenEscortRing(false):expeditionShip('kade');
 if(leg==='homeward')return expeditionEntrance()||laneRoutePort('Leeds');
 if(leg==='field'){
  if(s.phase==='reveal'||s.phase==='regroup')return null;
  if(s.phase==='clearance')return s.glassContact.hailed?null:laneRoutePort('Freeport 1');
  if(s.phase==='start')return expeditionEntrance();
  if(s.phase==='fight')return expeditionHostiles()[0]||laneRoutePort('Sprague');
  return laneRoutePort('Sprague');
 }
 if(s.escapeCollar&&!s.escapeCollar.route)return null;
 if(leg==='ice')return s.phase==='shelter'?laneRoutePort('Wick Sound Survey Station'):expeditionMark('Quiet pocket',wickIcePocket());
 if(leg==='breakout')return s.phase==='hole'?expeditionPortal('hole','Cambridge'):expeditionHostiles()[0]||expeditionShip('senet');
 if(leg==='defectors'&&s.wickReturn&&s.phase==='start')return s.wickReturn.route?wickReturnRing():expeditionShip('kade');
 if(s.phase==='decloak')return null;
 if(s.phase==='start'){
  const arrival=expeditionPortal('hole','Omega-3');
  return world.filter(e=>e.kind==='lane'&&e.laneRoute).sort((a,b)=>dist(a.pos,arrival.pos)-dist(b.pos,arrival.pos))[0]||laneRoutePort('Battleship Broadland');
 }
 if(s.phase==='hail')return expeditionShip('defector0');
 if(s.phase==='intercept'||s.phase==='attack'||s.phase==='battle')return expeditionShip('flag')||expeditionHostiles()[0]||expeditionPortal('hole','Leeds');
 return expeditionPortal('hole','Leeds');
}
function selectExpedition(keepTarget=false){
 const e=expeditionObjective(),current=target();
 const s=p.mission?.expeditionState;
 // At release the next order changes, but a manual sight stays on its contact.
 if(s?.azureFlight&&s.route>0&&obj()?.laneRoute===azureRelayCourses[s.route-1]&&current!==obj())keepTarget=true;
 if(frostlineTargeting()&&current&&current.id!==objectiveId)keepTarget=true;
 if(current?.yardTow&&!current.dead&&currentPressFlight())keepTarget=true;
 objectiveId=e?.id;
 if(!current||!keepTarget&&(!isHostile(current)||!expeditionHostiles().length))focusId=e?.id;
}
function expeditionPhase(phase,keepTarget=false){
 const s=expeditionState();snapshotExpedition();s.phase=phase;s.age=0;buildExpedition();selectExpedition(keepTarget);save();
}
function queueExpedition(...keys){
 const m=p.mission,s=expeditionState();m.expeditionCalls??=[];
 for(const key of keys){if(s.heard.includes(key))continue;s.heard.push(key);m.expeditionCalls.push(key)}
}
// A call still waiting for the channel is dropped once its event is over.
function dropExpeditionCalls(...keys){
 const m=p.mission;if(m?.expeditionCalls)m.expeditionCalls=m.expeditionCalls.filter(key=>!keys.includes(key));
}
function speakExpedition(){
 const q=p.mission?.expeditionCalls;if(!q?.length||radio?.priority>=1&&radio.time>0)return;
 const key=q.shift();if(p.mission.evacRevision)p.mission.evacOnAir=key;if(p.mission.lairRevision)p.mission.lairOnAir=key;if(p.mission.rescueRevision)p.mission.rescueOnAir=key;if(p.mission.kesselRevision)p.mission.kesselOnAir=key;if(p.mission.archRevision)p.mission.archOnAir=key;
 const [actor,line]=(p.mission.evacRevision&&sphereTalk[key])||(p.mission.evacRevision?evacuationTalk:p.mission.lairRevision?lairTalk:p.mission.rescueRevision?rescueTalk:p.mission.kesselRevision?kesselFlightTalk:p.mission.archRevision?archTalk:p.mission.yardRevision?yardTalk:p.mission.krellRevision?krellTalk:quillTalk)[key];say(line,actor,1);
}
function protectExpeditionHull(){
 const m=p.mission;m.expeditionHull??={};
 for(const role of ['senet','kade','defector0','defector1','quill','tobin','shear0','onda','heron','serpent0','serpent1','serpent2','hasumi','marta','otto','anja','ward','strider','tender']){const e=expeditionShip(role);if(e)m.expeditionHull[role]=Math.max(1,e.health)}
}
function finishExpeditionLeg(arriving){
 fileFerryWatch(p.mission?.expeditionState);
 const departure=p.mission?.expeditionState?.vigilDeparture;
 if(departure)for(const key of departure.calls){
  const [speaker,line]=rescueTalk[key];recordTransmission(line,speaker);
 }
 const sortie=p.mission?.expeditionState?.gateSortie;
 if(sortie){
  for(const key of sortie.calls){const [actor,line]=evacuationTalk[key];recordTransmission(line,actor)}
  snapshotExpedition();const s=expeditionState();
  p.mission.sphereWing=Object.fromEntries(expeditionShips().filter(e=>!e.expeditionFoe).map(e=>[e.expeditionRole,s.ships[e.expeditionRole]]));
  // The St01 officer protection is a timed order; crossing early skips it.
  for(const role of ['ward','otto','orrel']){
   const fit=p.mission.sphereWing[role]?.escortFit;
   if(fit)fit.sortieGuard=sortie.departAt!=null&&sortie.clock-sortie.departAt>=15;
  }
 }
 const watch=p.mission?.expeditionState?.plasmaWatch;
 if(watch?.exitAt!=null){p.mission.colonyWing=true;p.juniperSurvey=1}
 if(watch?.exitAt!=null&&watch.calls.length){
  fileShellCalls(watch,key=>!['keelLeave','holeRequest','holeSignal','holeAnswer'].includes(key));
  queueExpedition(...watch.calls.filter(key=>['keelLeave','holeRequest','holeSignal','holeAnswer'].includes(key)&&radio?.flightOrder!==key));
 }
 if(p.mission?.expeditionState?.vigilArray?.gateWatch){
  stopFrostlineRecall(p.mission.expeditionState.vigilArray);
  rememberPrisonWing(p.mission.expeditionState);
 }
 if(p.mission?.expeditionState?.prisonEscape){
  const s=p.mission.expeditionState;stopFrostlineRecall(s.prisonEscape);rememberPrisonWing(s);
  p.downriverBoats=downriverManifest(s);
 }
 if(p.mission?.expeditionState?.vigilFold){p.mission.foldCrossed=true;p.zone21Survey=1}
 const run=p.mission?.expeditionState?.wickAssault;
 if(expeditionLeg()==='breakout'&&run?.calls?.length)p.mission.wickRelayCalls=run.calls.slice();
 if(p.mission.expeditionState?.serpentFlight||p.mission.expeditionState?.heronEscort){
  p.mission.serpentShields=Object.fromEntries(expeditionShips().filter(e=>!e.dead&&!e.expeditionFoe).map(e=>[e.expeditionRole,e.shield]));
 }
 if(p.mission.expeditionState?.veilDeparture)rememberVeilWing(p.mission.expeditionState);
 if(p.mission.expeditionState?.veilFleet)p.veilRoll=veilRoll(p.mission.expeditionState);
 if(p.mission.expeditionState?.forgeSortie)closePressWatch();
 if(expeditionLeg()==='archEscape'&&p.mission.expeditionState?.cedarEscort)rememberCedarCrossing();
 if(p.mission.expeditionState?.archDeparture)p.mission.archCrossingShield=expeditionShip('onda').shield;
 if(p.mission.expeditionState?.fieldDeparture)rememberShearCrossing();
 protectExpeditionHull();
 if(p.mission.expeditionState?.vigilFold){
  // dst_sathole removes both near-side jumpers. sye_Li01again spawns
  // juni2 and king2, with fresh equipment at the lower mouth.
  delete p.mission.expeditionHull.kade;delete p.mission.expeditionHull.ward;
 }
 for(const e of expeditionShips()){
  if(e.expeditionFoe)continue;
  // The wing flew the whole order as allies. A round that grazed one in the
  // fight must not turn it on Rook once the order is done.
  if(expeditionWingmate(e)){delete e.aggressed;delete e.retaliating}
  e.mission=false;if(!e.spireFreighter)e.pastExpeditionRole=e.expeditionRole;delete e.expeditionRole;
  const port=step().expedition==='ice'?laneRoutePort('Wick Sound Survey Station'):step().expedition==='field'?laneRoutePort('Sprague'):step().expedition==='homeward'?laneRoutePort('Leeds'):null;
  if(port){e.routeDestination=port.id;e.routeWait=0}
 }
 progressStage(arriving);
}
function expeditionCrossing(e){
 const leg=expeditionLeg();if(!leg||!e||p.mission.system!==p.system)return false;
 const s=expeditionState();
 if(step()?.evac)return leg==='choirIngress'&&s.phase==='open'&&e===evacGate();
 if(step()?.lair)return s.phase==='open'&&leg==='cellRaid'&&e===cellPortal();
 if(step()?.president)return (!!s.vigilFold||vigilHoleUnlocked(s))&&e===rescuePortal();
 if(step()?.kessel)return s.phase==='open'&&e===kesselPortal();
 if(step()?.arch)return s.phase==='open'&&['archDeparture','archEscape'].includes(leg)&&e===archPortal()&&(!s.archDeparture||archDepartureReady())&&(!s.cedarEscort||!cedarLateShips().length);
 if(step()?.yard)return s.phase==='open'&&e===yardPortal()&&(!s.serpentFlight||serpentWingAtHole())&&(!s.heronEscort||heronWingAtHole());
 if(step()?.krell)return s.phase==='open'&&(!s.fieldDeparture||s.fieldDeparture.jumpCleared)&&e===krellPortal();
 return leg==='yards'&&s.route===2&&(!s.departure||s.departure.cleared===2)&&e===expeditionPortal('gate','Omega-3')||
  leg==='breakout'&&s.phase==='hole'&&(!s.wickAssault?.calls||s.wickAssault.open)&&e===expeditionPortal('hole','Cambridge')||
  leg==='defectors'&&s.phase==='hole'&&e===expeditionPortal('hole','Leeds');
}
function holdExpedition(e){
 if(!expeditionLeg()||p.mission.system!==p.system||!e)return false;
 const drift=p.mission.expeditionState?.driftBlockade;
 if(drift){
  const berth=e.name==='Glasgow Outpost',phase=p.mission.expeditionState.phase;
  if(berth&&phase==='open')return false;
  if(phase==='blockade'&&drift.cleared&&(berth||e===krellPortal())){
   flight.auto=null;flight.cruise=false;flight.throttle=0;
   if(!drift.waiting){
    drift.waiting=berth?'berth':true;
    notify((berth?'Repair berth':'Jump')+' queued · waiting for flight clearance');save();
   }
   return true;
  }
 }
 if(e.wick&&expeditionState().wickAssault){flight.auto=null;notify('Wick Sound has sealed every docking hatch.');return true}
 // Kade marks relay three well before she clears it. Let Dock fly the
 // approach. If we arrive early, keep the request at the mouth of the lane.
 const home=expeditionState().homeFlight;
 if(home?.rejoin?.coast&&greyhavenCoastTarget(e)){flight.auto=null;flight.cruise=false;flight.throttle=0;notify(expeditionOrders()[0]);return true}
 if(home?.marked&&!home.open&&expeditionState().phase==='start'&&e.kind==='lane'&&e===greyhavenEscortRing(false)){
  if(!inInteractionRange(e,flight.pos))return false;
  flight.auto=null;flight.cruise=false;flight.throttle=0;
  if(!home.waiting){home.waiting=true;notify('Holding at relay three for Kade and Senet');save()}
  return true;
 }
 if((expeditionState().departure||expeditionState().glassContact||expeditionState().homeFlight)&&e.kind==='lane'&&e!==expeditionEntrance()){
  flight.auto=null;flight.cruise=false;flight.throttle=0;notify(expeditionOrders()[0]);return true;
 }
 if(step()?.sphere){if(!['gate','hole'].includes(e.kind))return false;flight.auto=null;notify(sphereOrders()[0]);return true}
 if(step()?.evac)return holdEvacuation(e);
 if(step()?.lair)return holdLairCourse(e);
 if(step()?.president){
  if(expeditionState().vigilDeparture&&e.texasRing)return false;
  if(expeditionState().prisonReturn&&e===laneRoutePort(ferryName)){
   const s=expeditionState();
   if(s.phase==='berth')return false;
   if(s.prisonReturn.revealAt==null||s.prisonReturn.clock-s.prisonReturn.revealAt<3){
    flight.auto=null;notify('No carrier docking signal');return true;
   }
   if(!inInteractionRange(e,flight.pos))return false;
   s.prisonReturn.waiting=true;flight.auto=null;flight.cruise=false;flight.throttle=0;
   notify('Night Ferry has your request. Wait for Kade’s landing light.');save();return true;
  }
  if(expeditionState().prisonEscape&&expeditionCrossing(e))return false;
  if(expeditionState().prisonArrival&&e.prisonWard){
   const s=expeditionState();
   if(s.phase==='berth')return false;
   if(inInteractionRange(e,flight.pos)){s.prisonArrival.waiting=true;flight.auto=null;flight.throttle=0;flight.cruise=false;notify('Wait for Kade to clear the visitors’ entrance.');save();return true}
   return false;
  }
  if(expeditionState().vigilArray?.gateWatch&&e===rescuePortal())return holdFrostlineGate(expeditionState());
  if(expeditionState().vigilFold&&e===rescuePortal())return false;
  if(expeditionState().vigilDeparture&&e===rescuePortal())return holdVigilCrossing(expeditionState(),e);
  if(expeditionState().vigilAmbush&&e===laneRoutePort('Buffalo Base'))return holdBadlandsBerth(expeditionState(),e);
  if(e===rescueBerth()||expeditionCrossing(e)){
   if(dist(flight.pos,e.pos)>=fieldRange(e)||['kade','ward'].every(role=>{const q=expeditionShip(role);return q&&dist(q.pos,e.pos)<=e.r+900}))return false;
   flight.auto=null;flight.throttle=0;flight.cruise=false;notify('Waiting for Kade and Ward');return true;
  }
  if(['gate','hole','station','planet','lane'].includes(e.kind)){flight.auto=null;flight.throttle=0;notify(rescueOrders()[0]);return true}
 }
 if(step()?.kessel){
  const state=expeditionState();if(state.tidalFlight){const hold=holdTidehavenBerth(state,e);if(hold!=null)return hold}
  if(state.veilDeparture||state.veilFleet){const hold=holdVeilDeparture(state,e);if(hold!=null)return hold}
  if(e===kesselLane())return false;
  if(e===kesselBerth()||expeditionCrossing(e)){
   const role=({kesselDepart:'hasumi',kesselPapers:'marta',kesselWater:'marta',kesselRelief:'otto',kesselYard:'otto',kesselFerry:'otto'})[expeditionLeg()];
   const escort=role&&expeditionShip(role);
   const berth=e.orbitalChart?berthFrame(e).mouth:e.pos;
   if(role&&dist(flight.pos,berth)<(e.orbitalChart?240:fieldRange(e))&&(!escort||dist(escort.pos,berth)>(e.orbitalChart?1000:e.r+900))){
    if(state.forgeConvoy)state.forgeConvoy.waiting=true;
    if(state.forgeSortie)state.forgeSortie.waiting=true;
    flight.auto=null;flight.cruise=false;flight.throttle=0;notify('Waiting for '+(escort?.name||'the convoy'));return true;
   }
   return false;
  }
  if(['gate','hole','station','planet','lane'].includes(e.kind)){flight.auto=null;flight.throttle=0;notify(kesselOrders()[0]);return true}
 }
 if(step()?.arch){
  const escort=expeditionState();
  if(escort.cedarEscort){const hold=holdCedarEscort(escort,e);if(hold!=null)return hold}
  if(expeditionState().archDeparture&&e===archPortal())return holdArchDeparture(e);
  if(e===archBerth()){
   const b=p.mission.expeditionState?.silverFlight?.battle;
   if(e.cedarRetreat&&b&&!b.landing){
    const r=p.mission.expeditionState.silverFlight;b.landing=true;
    r.calls=r.calls.filter(k=>k!=='retreatWait');queueFlightOrders(r,'retreatComeIn');selectExpedition();save();
   }
   return false;
  }
  if(['gate','hole','station','planet','lane'].includes(e.kind)&&!expeditionCrossing(e)){
   flight.auto=null;flight.throttle=0;notify(archOrders()[0]);return true;
  }
 }
 if(step()?.yard){
  const leg=expeditionLeg(),phase=expeditionState().phase;
  if(expeditionState().heronEscort&&e===yardPortal())return holdHeronHole(expeditionState(),e);
  if(expeditionState().serpentFlight&&e===yardPortal())return holdSerpentHole(expeditionState(),e);
  if(expeditionState().spireArrival&&e===yardPort()&&!expeditionState().spireArrival.permit&&inInteractionRange(e,flight.pos)){
   flight.auto=null;flight.throttle=0;notify('Brass Spire watch · hold for clearance');return true;
  }
  if(leg==='yardHome'&&phase==='berth'&&e===yardPort())return false;
  if(e.kind==='lane'&&e!==yardLane()||leg==='yardConvoy'&&expeditionCrossing(e)&&dist(flight.pos,e.pos)<fieldRange(e)&&!yardNear(yardShip('heron'),850)){
   flight.auto=null;flight.throttle=0;notify(yardOrders()[0]);return true;
  }
 }
 if(step()?.krell){
  if(p.mission.expeditionState?.fieldDeparture&&expeditionState().phase==='open'&&e===krellPortal())return holdFieldPassage(expeditionState(),e);
  const s=expeditionState();
  if(s.azureFlight&&e===krellPort())return holdAzureBerth(s,e);
  if(s.verdantApproach&&e===krellPort())return holdVerdantBerth(e);
  if(s.coastGuide&&e===krellPortal()&&s.phase!=='open'){
   if(!inInteractionRange(e,flight.pos))return false;
   flight.auto=null;flight.throttle=0;flight.cruise=false;
   if(!s.coastGuide.waiting){s.coastGuide.waiting=true;notify('Holding at the aperture for Kade’s clearance');save()}
   return true;
  }
  if(p.mission.expeditionState?.hollowFlight&&e===krellPort())return holdHollowBerth(e);
  if(p.mission.expeditionState?.cedarFlight&&holdCedarRing(e))return true;
  const berth=e===krellPort()&&['relayRun','refugeRun'].includes(expeditionLeg());
  if((berth||expeditionCrossing(e))&&dist(flight.pos,e.pos)<fieldRange(e)&&!['coastRun','coastLane'].includes(expeditionLeg())&&!krellArrived(e.pos,e.r+850)){
   flight.auto=null;flight.throttle=0;flight.cruise=false;
   const blockade=p.mission.expeditionState.driftBlockade;
   if(!blockade?.waiting)notify('Waiting for the two science transports');
   if(blockade&&!blockade.waiting&&expeditionCrossing(e)){blockade.waiting=true;save()}
   return true;
  }
  if(berth)return false;
 }
 if(step()?.krell&&e.kind==='lane'&&e!==krellLane()||['gate','hole'].includes(e.kind)&&!expeditionCrossing(e)||['station','planet'].includes(e.kind)){
  flight.auto=null;flight.cruise=false;flight.throttle=0;notify(expeditionOrders()[0]);return true;
 }
 return false;
}
// The entry owns the coupling and wing orders. Only move the markers.
function markAzureExit(s,sight){
 if(!transit?.lane||transit.e!==azureEntry(s))return;
 markFlightRelayExit(sight);
}
function markFlightRelayExit(sight){
 const exit=coupledExit(transit.e,transit.axis);
 if(!exit||!transit.to||dist(exit.pos,transit.to)>1)return;
 objectiveId=exit.id;
 if(sight===null){focusId=null;return}
 const selected=sight?world.find(e=>!e.dead&&!e.docked&&frostlineFocusKey(e)===sight):target();
 focusId=!selected||selected===transit.e?exit.id:selected.id;
}
function resetFlightRelayEntry(ride){
 const s=p.mission?.expeditionState;
 if(!ride?.lane||ride.e!==(s?.azureFlight?azureEntry(s):s?.serpentFlight?yardLane():yardApproachLane()))return;
 if(target()===obj())focusId=ride.e.id;
 objectiveId=ride.e.id;
}
function boardExpeditionLane(e,exit){
 if(e.texasRing&&p.mission?.expeditionState?.vigilDeparture){queueTexasWingLane(e,exit);return}
 if(!expeditionLeg()||e!==expeditionEntrance())return;
 const s=expeditionState();
 if(s.eisenmarkInspection)s.eisenmarkInspection.rode=true;
 if(s.serpentFlight){serpentLaneRide(s,e);return}
 if(s.examinerFlight&&s.phase==='secondLane'&&!s.driftBlockade){
  s.driftBlockade={calls:[],heard:[],calledOff:[],arrivals:[],boarded:[]};buildDriftBlockade(s);
 }
 if(s.examinerFlight&&s.phase==='firstLane'){
  const run=s.exchangeFlight??={calls:[],heard:[],losses:0,passage:{}};
  run.riding=true;queueFlightOrders(run,'cobaltLedger','cobaltName','cobaltStamp','cobaltGlass','cobaltWindow');
 }
 if(s.cedarFlight&&s.phase==='start')queueFlightOrders(s.cedarFlight,'cedarFitters','cedarBook','cedarNames','course');
 if(s.cedarFlight&&s.phase==='divert')queueFlightOrders(s.cedarFlight,'cedarWire','cedarLoad','cedarRead');
 if(s.glassContact)s.glassContact.riding=true;
 if(s.departure){
  if(s.route===0)queueFlightOrders(s.departure,p.vossQuestion==='paper'?'radioPaper':'radioPilot','border','borderReply');
  else queueFlightOrders(s.departure,'embargo');
 }
 assignExpeditionLane(s,e);
 if(s.azureFlight)markAzureExit(s);
 if(s.cedarFlight||s.azureFlight||s.examinerFlight&&(s.phase==='firstLane'||s.phase==='secondLane'))save();
}
function assignExpeditionLane(s,e){
 for(const q of expeditionShips())if(!q.expeditionFoe&&!q.eisenmarkWatch&&!q.npcLane&&!(s.cedarFlight?.revealed&&(q.expeditionRole.startsWith('tug')||cedarLeadRoles.includes(q.expeditionRole))))q.pendingLane=escortLaneMarker(e);
}
function exitExpeditionLane(e){
 if(!expeditionLeg()||e!==expeditionEntrance())return false;
 if(step()?.kessel)return exitKesselLane();
 if(step()?.yard){
  const s=expeditionState();if(s.serpentFlight)return serpentLaneExit(s);s.section++;if(yardLane()){selectExpedition();save()}else{queueExpedition('detour');yardCheckpoint('assembly')}return true;
 }
 if(step()?.krell)return exitKrellLane(e);
 const s=expeditionState();s.section++;
 if(!expeditionEntrance()){
  s.route++;s.section=0;
  if(s.leg==='yards'){
   if(s.departure){
    if(s.route===1)queueFlightOrders(s.departure,'researchHail','researchReply','watchReport','secondLane');
    else s.departure.gateWait=2;
   }else if(s.route===1)queueExpedition('patrol','reply','borderReply');else queueExpedition('embargo');
  }
  if(s.leg==='field'){
   s.phase=s.glassContact?'clearance':'approach';s.age=0;
   if(s.glassContact){flight.throttle=0;flight.cruise=false}else queueExpedition('warningPort');
  }
  if(s.leg==='homeward'){if(s.homeFlight)expeditionPhase('orbit');else finishExpeditionLeg();return true}
 }
 selectExpedition();save();return true;
}
function expeditionVictim(e){
 if(step()?.sphere){const s=expeditionState();return s.innerFlight?innerVictim(e,s):s.outerFlight?outerVictim(e,s):rescueVictim(e)}
 if(step()?.evac)return evacuationVictim(e);
 if(step()?.lair)return lairVictim(e);
 if(step()?.president)return rescueVictim(e);
 if(step()?.kessel)return kesselVictim(e);
 if(step()?.arch)return archVictim(e);
 if(step()?.yard&&p.mission.expeditionState?.heartwaterFlight&&!e.expeditionFoe){
  if(e.expeditionRole==='heron'||e.expeditionRole==='yardScout')return null;
  return expeditionHostiles().filter(q=>q.yardScreen&&isHostile(q)&&dist(e.pos,q.pos)<1100).sort((a,b)=>dist(a.pos,e.pos)-dist(b.pos,e.pos))[0];
 }
 if(step()?.yard&&e.expeditionFoe&&!e.yardBattery){
  const n=e.passSlot||0;if(expeditionLeg()==='yardConvoy'&&n%3!==0)return yardShip('heron');
  return n%3===1?yardShip('onda'):n%3===2?yardShip('kade'):null;
 }
 if(step()?.krell&&p.mission.expeditionState?.fieldDeparture)return fieldBattleTarget(e,p.mission.expeditionState);
 if(step()?.krell&&p.mission.expeditionState?.cedarFlight)return cedarVictim(e);
 if(step()?.krell&&p.mission.expeditionState?.driftBlockade)return driftGateVictim(e,p.mission.expeditionState);
 if(step()?.krell&&p.mission.expeditionState?.coastGuide)return coastPatrolVictim(e);
 if(step()?.krell&&expeditionState().phase==='challenge')return null;
 if(p.mission?.expeditionState?.phase==='reveal')return null;
 if(!e.expeditionFoe)return expeditionHostiles().filter(q=>!q.krellLeaving&&q.cloak<.9&&dist(e.pos,q.pos)<800).sort((a,b)=>dist(a.pos,e.pos)-dist(b.pos,e.pos))[0];
 if(e.margravineGuard){
  const screen=expeditionHostiles().filter(q=>q.margravineGuard);
  return screen.indexOf(e)<2?null:expeditionShip(Number(e.expeditionRole.at(-1))%2?'senet':'kade');
 }
 if(e.wickPicket!=null&&expeditionState().wickAssault)return wickAssaultTarget(e);
 if(e.collarPursuit)return e.collarPursuit==='pilot'?null:expeditionShip(e.collarPursuit);
 if(e.capital||/[12]$/.test(e.expeditionRole))return expeditionShip('senet')||expeditionShip('kade');
 return null;
}
function moveExpedition(e,dt){
 if(e.escortFit)updateSphereEscort(e,dt);
 const s=expeditionState(),role=e.expeditionRole;
 if(moveMargravineContact(e,s,dt)||moveMargravineFlyby(e,s,dt))return true;
 if(moveWickPassageShip(e,s,dt))return true;
 if(moveHailingDefector(e,s,dt))return true;
 if(s.wickAssault&&e.gunboat&&!p.wickDestroyed){
  const port=laneRoutePort('Wick Sound Survey Station');if(port)updateDefenseBattery(e,port,dt);return true;
 }
 if(s.escapeCollar&&(e.collarPursuit||role==='senet'||role==='kade'))return moveCollarShip(e,s,dt);
 if(e.digInterdictor&&s.phase==='reveal'){
  e.cloak=clamp(1-(s.age-2)/1.7,0,1);return true;
 }
 if(s.driftBlockade&&e.npcLane&&(role==='tobin'||role.startsWith('tug')))return moveDriftShip(e,s,dt);
 if(e.cobaltInterceptor&&moveCobaltInterceptor(e,s,dt))return true;
 if(e.npcLane&&updateNpcLane(e,dt))return true;
 if(e.pendingLane){
  const entry=resolveEscortLane(e.pendingLane);
  const exit=entry&&getE(entry.gridRings?.[e.pendingLane.exitIndex]);
  const mouth=entry?.texasRing&&exit?texasLaneBore(entry,V.sub(exit.pos,entry.pos)):entry?.pos;
  if(entry&&(!entry.texasRing||!laneOffline(entry))&&dist(e.pos,mouth)>140){
   const aim=s.homeFlight&&entry.gridRings?greyhavenWingMouth(e,entry,getE(entry.gridRings[0])):mouth;
   steerPatrol(e,aim,525,dt);return true;
  }
  delete e.pendingLane;if(entry&&startNpcLane(e,entry,exit))return true;
 }
 if(step()?.sphere)return moveSphereShip(e,dt);
 if(step()?.evac)return moveEvacuationShip(e,dt);
 if(step()?.lair)return moveLairShip(e,dt);
 if(step()?.president)return moveRescueShip(e,dt);
 if(step()?.kessel&&moveKesselShip(e,dt))return true;
 if(step()?.arch&&moveArchShip(e,dt))return true;
 if(step()?.yard&&moveYardShip(e,dt))return true;
 if(step()?.krell&&moveKrellShip(e,dt))return true;
 if(e.cloak>0&&!(role.startsWith('defector')&&s.phase==='attack'))e.cloak=Math.max(0,e.cloak-dt*.42);
 if(role.startsWith('defector')&&s.phase==='attack'){
  const flag=expeditionShip('flag');
  if(flag){
   const elapsed=s.pass?s.age-s.pass.start:0,side=role==='defector0'?1:-1;
   e.cloak=s.margravineRun?.revealed?0:clamp((e.cloak||0)+dt*(elapsed>=2?-.9:.7),0,1);
   steerPatrol(e,V.add(flag.pos,[side*(140+Math.min(8,elapsed)*9),70,-160+Math.min(8,elapsed)*28]),440,dt);return true;
  }
 }
 if(s.leg==='defectors'&&s.phase==='attack'&&e.expeditionFoe&&!e.margravineGuard&&(e.capital||e.health>=e.maxHealth)){
  const flag=expeditionShip('flag');
  if(flag&&e===flag){
   const pilot=expeditionShip('defector0');
   if(e.gunDeck){
    // She fires on Voll's pass, then saves her guns for Rook.
    if(s.margravineRun?.fuseAt==null)updateGunDeck(e,s,dt,s.margravineRun.breachedAt==null&&s.pass&&pilot?.cloak<.7?pilot:null);
   }else if(s.margravineRun?.fuseAt==null&&s.pass&&pilot&&pilot.cloak<.7)updateDefenseBattery(e,pilot,dt);
   return true;
  }
  if(flag){
   const slot=Number(role.slice(-1)),angle=s.age*.14+slot*2*Math.PI/5;
   steerPatrol(e,V.add(flag.pos,[Math.cos(angle)*280,55+slot*15,Math.sin(angle)*280]),92,dt);return true;
  }
 }
 if(e.expeditionFoe&&e.capital){
  const victim=expeditionVictim(e);if(victim&&dist(e.pos,victim.pos)<1300){
   if(!e.escapeBattery&&dist(e.pos,victim.pos)>420)steerPatrol(e,victim.pos,46,dt);
   updateDefenseBattery(e,victim,dt);
  }return true;
 }
 // At Greyhaven a leading wingman would cross the ring housing
 // before the pilot had even requested coupling. Trail in the same
 // quadrant as Kade's assigned lane, including on an emergency rejoin.
 if(s.homeFlight&&role==='kade'){followWingSlot(e,dt,[24,16,-70]);return true}
 if(role==='senet'){followWingSlot(e,dt,[-100,30,-130]);return true}
 if(role.startsWith('defector')&&s.phase==='guide'){
  const hole=expeditionPortal('hole','Leeds'),slot=role==='defector0'?80:-80;
  if(dist(flight.pos,e.pos)<850)steerPatrol(e,V.add(hole.pos,[slot,100,0]),440,dt);
  else steerPatrol(e,V.add(flight.pos,[slot,60,130]),300,dt);
  return true;
 }
 if(role==='kade'&&s.departure?.cleared===2){
  if(e.docked)return true;
  const gate=expeditionPortal('gate','Omega-3');steerPatrol(e,gate.pos,510,dt);
  if(dist(e.pos,gate.pos)<65){effect3D('jump',e.pos,30);e.docked=true;s.departure.crossed=true;save()}
  return true;
 }
 if(e.expeditionFoe||expeditionVictim(e))return false;
 followWingSlot(e,dt,role==='kade'?[65,15,85]:[role==='defector0'?125:-130,50,180]);return true;
}
function expeditionLoss(e,credit){
 const role=e.expeditionRole;if(!role)return false;
 const s=expeditionState();
 if(s.forgeSortie&&e.kesselHull)(s.forgeSortie.releasedAt??={})[role]=s.forgeSortie.clock;
 if(!e.expeditionFoe){
  if(s.margravineRun&&s.margravineCheckpoint){retryExpeditionFlight('margravineCheckpoint');notify(e.name+' lost · Margravine approach restored');return true}
  if(step()?.sphere||step()?.evac)return evacuationCasualty(e);
 if(step()?.lair)return lairCasualty(e);
 if(step()?.president)return rescueCasualty(e);
 if(step()?.kessel)return kesselCasualty(e);
  if(step()?.arch)return archCasualty(e);
  if(step()?.yard)return yardCasualty(e);
 if(step()?.krell)return krellCasualty(e);
  // Restore the encounter, including its vulnerable freighter, at the last navigation fix.
  const point=s.phase==='fight'?(s.contact||flight.pos):s.leg==='defectors'&&['attack','battle'].includes(s.phase)?V.add(expeditionAnchor(),[0,250,1100]):s.leg==='ice'&&s.phase==='listen'?wickIcePocket():expeditionOrigin();
  const savedPhase=s.phase;world=world.filter(q=>!q.expeditionRole);bolts=[];flight.auto=null;flight.pos=V.add(point,[0,280,330]);flight.vel=[0,0,0];
  s.ships={};if(savedPhase!=='hole')s.lost=[];delete s.salvo;delete s.pass;s.age=0;
  if(s.leg==='defectors'&&savedPhase==='battle')s.phase='attack';
  if(p.mission.expeditionHull)delete p.mission.expeditionHull[role];
  buildExpedition();for(const ally of expeditionShips().filter(q=>!q.expeditionFoe))ally.pos=V.add(flight.pos,[ally.expeditionRole==='kade'?80:-100,25,120]);
  selectExpedition();save();notify(e.name+' lost · expedition checkpoint restored');return true;
 }
 s.lost.push(role);delete s.ships[role];const paid=p.mission.expeditionPaid??=[],key=s.leg+'/'+role;
 if(s.outerFlight&&e.feedIndex!=null)recordOuterGeneratorLoss(s);
 if(s.innerFlight&&e.innerCrystal!=null){rememberCityBeamLoss(s,e.innerCrystal);recordInnerSupplyLoss(s)}
 dropStorySalvage(e,'expedition',key);
 if(credit&&!paid.includes(key)){paid.push(key);p.kills++}
 if(e.plasmaGuard&&s.plasmaWatch)reinforcePlasmaSector(e,s);
 if(e.lairFeed&&s.plasmaWatch)for(const role of ['ward','kade']){
  const wing=expeditionShip(role);if(wing)wing.health=Math.min(wing.maxHealth,wing.health+wing.maxHealth*.9);
 }
 if(s.cedarFlight&&role.startsWith('rearGun')&&!s.cedarFlight.debrief)queueFlightOrders(s.cedarFlight,'cedarKill');
 if(e.cedarDefense&&s.silverFlight?.battle){const b=s.silverFlight.battle;b.defendersLost=(b.defendersLost||0)+1}
 if(s.heartwaterFlight&&e.yardScreen)checkHeartwaterScreen(s);
 if(s.driftBlockade)driftGateLoss(s,role);
 if(e.cobaltInterceptor)cobaltLoss(s);
 if(e.greyhavenExaminer&&s.phase==='agents'&&!s.withdraw){
  repairKrellConvoy();krellCloakExit('agent');selectExpedition();
 }
 if(role==='flag'){effect3D('detonation',e.pos,140);log('IDS Margravine destroyed at the Greyhaven hole.')}
 if(e.id===objectiveId||e.id===focusId)selectExpedition(!!s.innerFlight);save();return true;
}
function expeditionSalvo(s){
 const flag=expeditionShip('flag');if(!flag)return;
 const pilots=[expeditionShip('defector0'),expeditionShip('defector1')];
 if(pilots.some(e=>!e||(!s.pass||!s.margravineRun?.revealed)&&dist(e.pos,flag.pos)>520))return;
 const launches=s.salvo??={};
 if(!s.pass){s.pass={start:s.age,from:pilots[0].pos.slice(),target:flag.pos.slice(),broadside:V.basis(flag.yaw,flag.pitch,flag.roll)}}
 const elapsed=s.age-s.pass.start;
 for(let rank=0;rank<3;rank++)for(let wing=0;wing<pilots.length;wing++){
  const key='defector'+wing+(rank?'-'+rank:'');
  if(launches[key]||elapsed<2+rank*1.5+wing*.44)continue;
  const pilot=pilots[wing],rail=V.basis(pilot.yaw,pilot.pitch)[0];
  const origin=V.add(pilot.pos,V.mul(rail,wing?3.7:-3.7));
  const impact=V.add(flag.pos,[(rank-1)*14,wing?9:-7,(wing?1:-1)*(rank+1)*9]);
  launches[key]={from:origin,to:impact,t:0,duration:Math.max(2,dist(origin,impact)/135)};
 }
}
function advanceExpeditionSalvo(s,dt,role='flag',damage=205,kind='explosive'){
 const flag=expeditionShip(role);
 for(const shot of Object.values(s.salvo||{})){
  if(shot.hit)continue;shot.t+=dt;
  if(shot.t>=shot.duration){shot.hit=true;if(flag&&!flag.dead){effect3D('detonation',shot.to,35);if(kind==='shear-torpedo')soundAt('explosion',shot.to,{size:35});hurt(flag,damage,255,kind,false)}}
 }
}
function drawExpeditionSalvo(r){
 for(const shot of Object.values(p?.mission?.expeditionState?.salvo||{})){
  if(shot.hit||!expeditionLeg())continue;
  const pos=V.mix(shot.from,shot.to,clamp(shot.t/shot.duration,0,1)),b=lookAt(shot.from,shot.to).basis;
  const body=missileBody('torpedo'),size=shot.bodyScale||.9;
  r.mesh('expedition-torpedo',()=>body,pos,size,b);
  drawRocketPlume(r,pos,b[2],body,size,'torpedo',smoothStep(clamp(shot.t/.14,0,1)));
 }
}
function vollCameraActive(){
 const s=p?.mission?.expeditionState;
 return !!(s?.leg==='defectors'&&s.phase==='attack'&&s.pass&&!s.pass.manual&&p.mission.system===p.system);
}
function vollCamera(chase){
 const s=expeditionState(),pass=s.pass,elapsed=s.age-pass.start;
 const approach=smoothStep(clamp(elapsed/6,0,1)),axis=lookAt(pass.from,pass.target).basis,aim=V.mix(pass.from,pass.target,.80+.17*approach);
 const broadside=pass.broadside||V.basis(),wide=V.add(V.mul(axis[0],165),V.add(V.mul(axis[1],50),V.mul(axis[2],-185)));
 const side=V.dot(wide,broadside[0])<0?-1:1;
 const close=V.add(V.mul(broadside[0],168*side),V.add(V.mul(broadside[1],54),V.mul(broadside[2],65)));
 const fuse=s.margravineRun?.fuseAt,age=fuse==null?0:Math.max(0,s.age-fuse);
 const aspect=renderer.canvas.clientWidth/renderer.canvas.clientHeight||1.6;
 const retreat=(1+.8*smoothStep(clamp(age/15,0,1)))/Math.min(1,aspect+.12);
 const eye=V.add(aim,V.mul(V.mix(wide,close,approach),retreat));
 // The torpedo camera is across the battlespace from the cockpit.
 if(s.margravineSurvey)return lookAt(eye,aim,.98);
 const cameraAge=s.age-(pass.resumeAt??pass.start);
 return blendCamera(chase,lookAt(eye,aim,.98),smoothStep(clamp(cameraAge/1.7,0,1)));
}
function drawPhasingShip(e,r,b){
 if(e.cloak>=1)return;
 const flag=e.expeditionRole==='flag',tint=skinFor(e);
 const key=isCedarDestroyer(e)?'crown-finch':e.krellFlag?e.gunDeck?'sundial-deck':'sundial-battleship':flag?'ids-margravine':e.gunboat?'directorate-gunboat':'h'+e.model+(tint||'');
 let hull=r.cache.get(key)?.m;
 if(!hull)hull=isCedarDestroyer(e)?Landmarks.cedarDestroyer():e.krellFlag?Landmarks.sundial(!!e.gunDeck):flag?Landmarks.margravine():e.gunboat?Landmarks.directorateGunboat(e.name):imported?.meshes?.get(Models.names[e.model]?.toLowerCase())||Models.ship(e.model,tint||undefined);
 const bounds=contactTree(hull),cut=bounds.lo[2]+(bounds.hi[2]-bounds.lo[2])*smoothStep(clamp(e.cloak,0,1));
 r.mesh(key,hull,e.pos,e.scale,b,0,'#ffffff',null,0,cut);
 if(e.hiddenDefector){drawCloakBand(e,r,b,hull,cut,e.cloak,'#63bbcc','#e3fbff');return}
 if(e.sundialScreen){drawCloakBand(e,r,b,hull,cut,e.cloak,'#bb83ff','#eee4ff');return}
 r.glow(mountToWorld([0,0,cut],e.pos,b,e.scale),'#a5dafa',e.scale*.7*Math.sin(Math.PI*e.cloak));
}
function buildDigInterdictors(state){
 const formation=surveyFormation([-16442,-33,2907],[.998859,.046037,.003736,-.012130],(x,y,z)=>[x,y,z]);
 const slots=[[0,0,0],[-45,0,14],[45,0,14],[-90,0,26]];
 for(const [i,offset] of slots.entries()){
  expeditionActor('fighter'+i,'Directorate survey wing '+(i+1),15,formation.position(offset),145,true,
   {digInterdictor:true,yaw:formation.yaw,pitch:formation.pitch,cloak:state.phase==='reveal'?clamp(1-(state.age-2)/1.7,0,1):0});
 }
}
function flyDigPass(e,destination,dt){
 // The four cloaked ships are abreast along system X. Keep that order
 // on the first dive, then peel the two members of each pair apart.
 const slot=Number(e.expeditionRole.at(-1)),side=slot%2?-1:1;
 const lane=side*((slot<2?24:72)*clamp(dist(e.pos,destination)/450,0,1));
 const start=e.pos;
 flyCombatPass(e,V.add(destination,[lane,0,0]),dt,slot);
 separateCombatPass(e,start,dt,expeditionHostiles().filter(q=>q.digInterdictor));
}
// Side thrusters bleed closing speed when two attack runs cross. Only
// the velocity toward a neighbour is constrained, so the pass continues.
function separateCombatPass(e,start,dt,ships){
 // Preserve any earlier rock sweep and slide. Only apply the extra
 // velocity correction, never reconstruct the whole step from velocity.
 const before=e.vel;
 for(const other of ships){
  if(other===e)continue;
  const away=V.sub(start,other.pos),gap=V.len(away);
  if(gap>90)continue;
  const axis=gap>1e-6?V.mul(away,1/gap):[e.expeditionRole<other.expeditionRole?1:-1,0,0];
  const closing=V.dot(e.vel,axis),limit=(e.r+other.r+10-gap)*2;
  if(closing<limit)e.vel=V.add(e.vel,V.mul(axis,limit-closing));
 }
 if(e.vel!==before)e.pos=V.add(e.pos,V.mul(V.sub(e.vel,before),dt));
}
function updateDigApproach(state){
 const contact=state.glassContact,planet=laneRoutePort('Sprague');
 if(state.phase==='approach'){
  const range=dist(flight.pos,chartOrigin(planet));
  for(const [radius,...keys] of [[19000,'fieldPaper','fieldName'],[14000,'fieldCarrier'],[10000,'fieldSilence'],[5000,'fieldDock']]){
   if(range<=radius)queueFlightOrders(contact,...keys);
  }
  if(dist(flight.pos,planet.landingRing)<=3000){
   // The last ground call may still be playing when a fast ship gets
   // here. Stay behind the glass until Kade has finished pointing out the collar.
   state.digWing=true;state.digListening=contact.calls.includes('fieldDock');
   manualFlight(false);flight.throttle=0;flight.cruise=false;
   expeditionPhase('reveal');
  }
 }else if(state.phase==='reveal'&&state.digListening){
  state.age=0;
  if(contact.heard.includes('fieldDock')){state.digListening=false;save()}
 }else if(state.phase==='reveal'&&state.age>=2){
  if(!contact.calls.includes('reveal')&&!contact.heard.includes('reveal'))sound('alert');
  queueFlightOrders(contact,'reveal','fieldBreak');
  if(contact.heard.includes('fieldBreak')){
   if(digCameraActive())flight.broadcastReturn={age:0,started:simTime,cam:renderer.cam};
   expeditionPhase('fight');
  }
 }else if(state.phase==='fight'&&!expeditionHostiles().length){
  const kade=expeditionShip('kade');if(kade)kade.health=Math.max(kade.health,kade.maxHealth*.7);
  queueFlightOrders(contact,'fieldClear','fieldRejoin');expeditionPhase('regroup');
 }else if(state.phase==='regroup'&&contact.heard.includes('fieldRejoin')){
  delete state.digCheckpoint;queueExpedition('land');finishExpeditionLeg();
 }
}
function retryDigApproach(){retryExpeditionFlight('digCheckpoint')}
function retryExpeditionFlight(key,record=null){
 const point=p.mission.expeditionState[key];
 p=restoreStoryCombatPilot(record?.pilot||point);
 p.mission.expeditionState[key]=point;
 if(record)p.mission.expeditionState[key==='silverCheckpoint'?'galleryRecord':'sphereRecord']=record;
 radio=null;AudioDeck.stopVoice();warp=null;stack.length=0;routeEnd=p.route;
 spawnLocal(true);enterFlight();if(key==='innerCheckpoint'||key==='outerCheckpoint'||key==='sortieCheckpoint'||key==='liftCheckpoint'||key==='ridgeCheckpoint'||key==='colonyCheckpoint'||key==='coreCheckpoint'||key==='homeCheckpoint'||key==='prisonCheckpoint'||key==='prisonGateCheckpoint'||key==='frostlineCheckpoint'||key==='tidalCheckpoint'||key==='forgeCheckpoint'||key==='amberCheckpoint'||key==='veilBattleCheckpoint'||key==='veilCheckpoint'||key==='cedarEscapeCheckpoint'||key==='silverCheckpoint'||key==='hollowCheckpoint'||key==='fieldCheckpoint'||key==='verdantCheckpoint'||key==='serpentCheckpoint'||key==='heartwaterCheckpoint')resumeExpeditionLane();selectExpedition();save();
}
function updateGlassContact(state){
 const contact=state.glassContact;
 if(!contact.open&&state.age>=2){
  contact.open=true;queueFlightOrders(contact,'glass');selectExpedition();save();
 }
 if(contact.riding&&!contact.hailed&&dist(flight.pos,laneRoutePort('Freeport 1').pos)<=3000){
  contact.hailed=true;queueFlightOrders(contact,'glassHail','glassHold','glassCargo','glassAnswer','glassAck','glassCoordinates');save();
 }
 playFlightOrders(contact,quillTalk);
 if(!p.quillSigned&&contact.heard.includes('fieldName')&&broughtBlueCopy()){
  p.quillSigned=true;save();
 }
 if(state.phase==='clearance'&&contact.heard.includes('glassCoordinates')){
  state.phase='approach';state.age=0;selectExpedition();save();
  if(p.riftSurvey){state.digCheckpoint=JSON.parse(JSON.stringify(p));save()}
 }
}
function updateExpedition(dt){
 if(step()?.sphere)return updateSphereFlight(dt);
 if(step()?.evac)return updateEvacuationFlight(dt);
 if(step()?.lair)return updateLairFlight(dt);
 if(step()?.president)return updateRescueFlight(dt);
 if(step()?.kessel)return updateKesselFlight(dt);
 if(step()?.arch)return updateArchFlight(dt);
 if(step()?.yard)return updateYardFlight(dt);
 if(step()?.krell)return updateKrellFlight(dt);
 const s=expeditionState();s.age+=dt;speakExpedition();
 if(s.leg==='yards'){
  if(s.departure){updateScholarsDeparture(s,dt);return}
  queueExpedition('launch');if(s.age>12)queueExpedition(p.vossQuestion==='paper'?'radioPaper':'radioPilot');if(s.age>27)queueExpedition('border');
 }else if(s.leg==='field'){
  if(s.glassContact)updateGlassContact(s);else if(s.phase==='start')queueExpedition('glass');
  if(p.riftSurvey&&s.glassContact&&(s.digWing||s.phase!=='fight'))updateDigApproach(s);
  else if(s.phase==='approach'&&dist(flight.pos,expeditionAnchor())<3700){
   queueExpedition('quiet','reveal');s.contact=V.mix(flight.pos,expeditionAnchor(),.18);expeditionPhase('fight');
  }else if(s.phase==='fight'&&!expeditionHostiles().length){queueExpedition('land');finishExpeditionLeg()}
 }else if(s.leg==='ice'){
  if(s.escapeCollar){updateCollarEscape(s,dt);return}
  if(s.phase==='start'){
   if(s.age>=2&&!p.digRingLost){
    const collar=world.find(e=>e.digQuarter===0);if(collar){effect3D('detonation',collar.center,75);burst(collar.center,'#ffb076',30,50);soundAt('explosion',collar.center,{size:75})}
    p.digRingLost=true;p.digFractureAge=0;queueExpedition('ringLost','pressure','cloud');save();
   }
   if(dist(flight.pos,wickIcePocket())<800&&dist(expeditionShip('senet').pos,wickIcePocket())<1200){queueExpedition('listen');expeditionPhase('listen')}
  }else if(s.phase==='listen'&&s.age>=14){
   queueExpedition('hidden','believe');for(const e of expeditionHostiles()){e.mission=false;delete e.expeditionRole;e.fleeing=true}
   expeditionPhase('shelter');
  }else if(s.phase==='shelter'&&dist(flight.pos,wickSite())<1150&&dist(expeditionShip('senet').pos,wickSite())<1450)finishExpeditionLeg();
 }else if(s.leg==='breakout'){
  if(s.wickAssault)return updateWickPassage(s);
  if(!p.wickDestroyed){
   const port=laneRoutePort('Wick Sound Survey Station');if(port)port.dead=true;
   p.wickDestroyed=true;p.wickFractureAge=0;effect3D('detonation',wickSite(),155);burst(wickSite(),'#ff965e',50,90);soundAt('explosion',wickSite(),{size:155});addWickGallery();queueExpedition('brawl');save();
  }
  if(s.phase!=='hole'&&p.wickDestroyed&&!expeditionHostiles().length){
   queueExpedition('back');expeditionPhase('hole');
  }
 }else if(s.leg==='defectors'){
  if(s.margravineSurvey&&['guide','intercept'].includes(s.phase))return updateMargravineContact(s);
  if(s.margravineRun?.revealed&&s.phase==='attack')return updateMargravineAttack(s,dt);
  if(s.margravineRun?.secondWing&&s.phase==='battle')return updateMargravineRelief(s);
  if(s.wickReturn&&['start','decloak','hail'].includes(s.phase))return updateWickReturn(s,dt);
  if(s.phase==='start'){
   queueExpedition('explain','doctor');const ring=expeditionObjective();
   if(s.age>22&&dist(flight.pos,ring.pos)<9000){s.defectorFix=flight.pos.slice();expeditionPhase('hail');queueExpedition('defect','doubt','choose')}
  }else if(s.phase==='hail'&&s.age>=26&&!p.mission.expeditionCalls.length)expeditionPhase('guide');
  else if(s.phase==='guide'&&(!s.margravineRetry||s.age>=3)&&dist(flight.pos,expeditionAnchor())<2200&&
   (!s.wickReturn||['defector0','defector1'].every(role=>{const ship=expeditionShip(role);return ship&&dist(ship.pos,expeditionAnchor())<2400}))){expeditionPhase('attack');queueExpedition('ambush')}
  else if(s.phase==='attack'){
   if(s.age>4)expeditionSalvo(s);advanceExpeditionSalvo(s,dt);
   if(!expeditionShip('flag')){if(vollCameraActive())flight.broadcastReturn={age:0,started:simTime,cam:renderer.cam};queueExpedition('torpedoes');expeditionPhase('battle')}
  }else if(s.phase==='battle'&&!expeditionHostiles().length){queueExpedition('exit');expeditionPhase('hole')}
 }else if(s.leg==='homeward'){
  if(s.homeFlight)return updateGreyhavenHome(s);
  queueExpedition('surrender','traffic');if(s.age>=14&&s.phase==='start'){
   for(const e of expeditionShips().filter(q=>q.expeditionRole.startsWith('defector'))){e.mission=false;delete e.expeditionRole;e.routeDestination=laneRoutePort('Battleship Ridings')?.id;e.routeWait=0}
   s.phase='lane';save();
  }
 }
}
// Orders, the pilot log and the touch control all use the same live clearance.
// The action includes the objective id so a second tap cannot cancel an approach
// or engage a freshly selected ring while the HUD is updating.
function quillRouteGuide(s,e){
 const note=(title,hint)=>({title,hint});
 const navigate=(title,label,approach=false)=>{
  const active=e&&flight.auto===e.id&&flight.autoMode===(approach?'goto':'dock');
  const guide=note(title,active?(approach?'Approaching the marked fix.':'Docking autopilot engaged.'):
   approach?'Objective (N) → Go To (F2)':'Objective (N) → Dock (F3)');
  if(!active&&e&&obj()===e&&mode==='flight'&&!transit&&!warp&&!flight.sequence&&!flight.dockingWait){
   const select=target()!==e;
   guide.control={label:select?'Select objective':label,action:'quillhelm:'+(select?'KeyN':approach?'F2':'F3')+'/'+e.id};
  }
  return guide;
 };
 if(!s)return e?.wick||step()?.quillRoom==='darkroom'?
  navigate('Dock at Wick Sound for the darkroom.','Dock at Wick Sound'):
  navigate('Land at Golden Anchor.','Dock at Golden Anchor');
 if(s.wickAssault||s.wickReturn)return wickRouteGuide(s,e,note,navigate);
 if(s.leg==='ice'){
  const run=s.escapeCollar;
  if(run&&!run.route)return run.attack?
   note('Evade the pursuit near Senet.','More ships will come. Senet is plotting an escape.') :
   note('Clear the ring with the Dapple Mare.','Stay near Senet’s freighter.');
  if(s.phase==='start')return navigate('Lose the pursuit in the Quiet pocket.','Go To Quiet pocket',true);
  const following=flight.autoMode==='formation'&&getE(flight.auto)?.expeditionRole==='kade';
  if(s.phase==='listen'&&!run?.formation)return note('Hold in the Quiet pocket.',run?
   'Kade will take the lead automatically.':'Listen for Senet’s route.');
  if(s.phase==='listen')return following?
   note('Follow Kade through the ice.','Formation engaged. Listen to Senet.'):
   note('Wait for Senet’s next fix.','The freighter has cleared the pursuit.');
  if(run&&dist(flight.pos,wickSite())<=1500)return note('Hold outside Wick Sound.','Wait for Senet to confirm the berth.');
  if(following)return note('Follow Kade to Wick Sound.','Formation engaged. Wait for the berth.');
  return navigate('Catch up with Senet at Wick Sound.','Go To Wick Sound',true);
 }
 if(transit?.lane)return note(s.leg==='field'?'Inbound to Glass Anchor.':s.route?'Riding the border lane.':'Passing the research yards.',
  'Stay coupled. Wait for the next call.');
 if(transit?.e?.kind==='gate')return note('Crossing into Rift-3.','Kade will meet you beyond the gate.');
 if(s.leg==='yards'){
  const d=s.departure;
  if(d&&d.cleared<s.route){
   if(!s.route)return note('Wait for Kade’s launch call.','The first lane will be marked automatically.');
   if(s.route===2)return note('Wait for Kade to leave formation.','Gate clearance in '+Math.ceil(d.gateWait||0)+' s');
   if(d.heard.includes('watchReport'))return note('Border crossing approved.','Wait for Kade to mark the second lane.');
   return note('Hold for the battleship’s reply.',d.heard.includes('researchHail')?'Kade is requesting border clearance.':'Listen to the watch on Amber Crossing.');
  }
  if(s.route===2)return navigate('Take the Rift-3 jump gate.','Dock with Rift gate');
  return navigate(s.route?'Take the second lane off the battleship’s bow.':'Take the first lane past the research yards.',s.route?'Dock with second lane':'Dock with first lane');
 }
 const c=s.glassContact;
 if(c&&!c.open)return note('Hold at the Rift gate.','Kade will mark the lane to Glass Anchor.');
 if(s.phase==='start')return navigate('Take the lane to Glass Anchor.','Dock with Glass lane');
 if(s.phase==='clearance'){
  if(!c.hailed)return navigate('Close to 3 km of Glass Anchor.','Go To Glass Anchor',true);
  if(c.heard.includes('glassAnswer'))return note('No patrols beyond Glass Anchor.','Wait for Kade to send the landing fix.');
  if(c.heard.includes('glassHold'))return note('Commercial traffic is grounded.','Hold here while Kade explains the university flight.');
  return note('Listen to Glass Anchor traffic control.','Wait for the university flight to be cleared.');
 }
 if(s.phase==='approach')return navigate('Approach Golden Anchor’s landing ring.','Go To landing ring',true);
 if(s.phase==='reveal')return s.digListening?
  note('Hold above the landing ring.','Wait for Kade to finish calling the ground.'):
  note('Watch the landing ring.','Wait for the contacts to appear.');
 if(s.phase==='regroup')return note('Wait for Kade to rejoin you.','Landing clearance follows her report.');
 const count=expeditionHostiles().length;
 return count?note('Clear the landing ring · '+count+' left','Objective (N) selects a hostile contact.'):note('Hold above Golden Anchor.','Wait for Kade’s report.');
}
function guidedExpedition(s){
 return s.leg==='yards'||s.leg==='field'||s.leg==='ice'||s.wickAssault||s.wickReturn;
}
function quillFlightGuide(){
 const st=step();
 if(!st||p.port||p.system!==p.mission.system||p.slot!=='classic'||p.mission.index!==4||p.mission.source!=='story')return;
 if(st.quillRoom==='dig'||st.quillRoom==='darkroom')return quillRouteGuide(null,laneRoutePort(st.targetName));
 if(!st.expedition)return;
 const s=p.mission.expeditionState;
 if(s&&s.leg===st.expedition&&guidedExpedition(s))return quillRouteGuide(s,expeditionObjective());
}
function quillHelm(key){
 if(mode!=='flight'||quillFlightGuide()?.control?.action!=='quillhelm:'+key)return;
 keyFlight(key.split('/')[0],{});
}
function expeditionOrders(){
 if(step()?.sphere)return sphereOrders();
 if(step()?.evac)return evacuationOrders();
 if(step()?.lair)return lairOrders();
 if(step()?.president)return rescueOrders();
 if(step()?.kessel)return kesselOrders();
 if(step()?.arch)return archOrders();
 if(step()?.yard)return yardOrders();
 if(step()?.krell)return krellOrders();
 const s=expeditionState(),e=expeditionObjective();
 if(guidedExpedition(s)){
  const guide=quillRouteGuide(s,e);return [guide.title,guide.hint];
 }
 if(s.leg==='breakout')return [s.phase==='hole'?'Take the survey hole back to Scholar’s Reach.':'Protect Senet and clear the station attack.',s.phase==='hole'?'Objective (N) → Dock (F3)':expeditionHostiles().length+' hostile contacts'];
 const deck=s.leg==='defectors'&&gunDeckStage(expeditionShip('flag'));if(deck)return [deck.order,deck.detail];
 if(s.leg==='defectors'&&margravineAbandoned(s))return ['Get clear of the Margravine.','Her crew is abandoning ship.'];
 if(s.leg==='defectors')return [({start:'Head for the Amber Crossing lane.',hail:'Listen to the two Directorate pilots.',guide:'Follow Voll to the Greyhaven hole.',intercept:'Hold with Senet while Voll approaches the Margravine.',attack:'Cover the cloaked torpedo run.',battle:'Eliminate the battleship’s escorts.',hole:'Jump to Greyhaven with Senet.'})[s.phase],e?.name||'Stay with the freighter.'];
 if(s.homeFlight){
  if(s.phase==='orbit')return ['Hold for clearance.','Wait for Senet and Kade.'];
  if(!s.homeFlight.marked)return ['Rejoin the freighter at the survey hole.','Listen to Kade and Captain Voll.'];
  return greyhavenRecoveryOrders(false)||[s.homeFlight.open?'Enter relay three for Greyhaven.':'Fly to relay three with Senet and Kade.',s.homeFlight.open?'Objective (N) → Dock (F3) · planet-bound side of the lane':'Kade will clear the lane on approach.'];
 }
 return ['Take the Greyhaven approach lane.',e?.name||'Stay with Senet and Kade.'];
}
