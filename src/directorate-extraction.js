'use strict';

const kesselTalk = {
  pressProof: ['Rika Mohn', 'If the ink comes off on his hands, let it. That press is older than anybody in this room and we just got her running sweet again.'],
  pressDate: ['Jens Palm', 'Wednesday is still in the chase. I can change it when we get back. Anybody asks, tell them today is Wednesday.'],
  pressLift: ['Ira Voigt', 'Rika, there is a little tin in my locker for the lift boy. He has worn two holes in his gloves working on that cable.'],
  pressType: ['Lea Brand', 'I put your tin on his chair. And I saw what you set in the bottom margin, Jens. Your mother will want six copies.'],
  pressKey: ['Niko Stern', 'Anja, take my key. If I have to put down somewhere else, one of you will have to let the morning shift in.'],

  saucer: ['Kade', 'Put your cup down here a minute. You’ve got a cut across the back of that hand. Sumi left a tin of dressings on the sill.'],
  roll: ['Elias Rook', 'I thought I’d nicked it on the case. I didn’t feel it until she asked me to write his name.'],
  photo: ['Elias Rook', 'Sumi says there’s a photograph of his father. Someone who used to go to the hearings kept a copy.'],
  pins: ['Kade', 'The nurses at the yard still fold the paper in around the pin. Here. Bend your fingers. Can you feel them all?'],
  time: ['Hasumi', 'Von Kessel used to ring on Sundays. We had an agreement. He would let it ring three times even if he had nothing to tell me. My niece thought it was the milk account.'],
  silent: ['Elias Rook', 'You said he was alive. Did he call?'],
  offer: ['Hasumi', 'Yesterday. He had time to give me an address on Eisenmark. If we lose him, we won’t see those ships until they are overhead. Will you go and bring him out?'],
  hold: ['Elias Rook', 'Keep the address for a bit. Sumi’s downstairs trying to tell somebody their boy isn’t coming home. I’d like to offer her a lift.'],
  number: ['Hasumi', 'Of course. If they ask at the desk, the call to Onda’s family goes on my account. I used to make him pay for ringing his mother from the yard.'],
  pocket: ['Kade', 'Give me that bit of paper, Hasumi. You’ve folded it so many times the street’s coming off along the crease. I’ll copy it while he’s out.'],
  copiesReady: ['Kade', 'Here. One copy for the inside pocket and one to leave with me. I made out the street name. The last number could be a six or an eight.'],
  pencil: ['Hasumi', 'Six. He had to get up and change the ribbon halfway through that number. I could hear him winding it on. I used to own that machine.'],
  choiceAgain: ['Hasumi', 'I need someone he hasn’t been seen with. I’ll give you papers in another name for the border. Can I tell him to expect you?'],
  laterAgain: ['Elias Rook', 'Give me a little longer. Keep both copies here. If they search my ship I’d rather they only found one name on it.'],
  keepBoth: ['Kade', 'All right. I’ll keep them in the lining with my ticket. Come and get me before you go.'],
  passport: ['Hasumi', 'This passport is Crown League, in another name. They still admit League citizens on business. A Jade ship would be impounded before it reached the landing ring.'],
  address: ['Elias Rook', 'Number six. If I’m asked, I’m going to collect something I left in the house. What will he know me by?'],
  recognition: ['Hasumi', 'He’ll know the handwriting. I taught him to make that six when we were boys. He took me for my first flight the same afternoon.'],
  folio: ['Kade', 'I have to get the Folio to Quill. I thought I’d get to tell you what it says before they sent either of us out again.'],
  pad: ['Elias Rook', 'You can tell me over supper. I remember which door to come in now.'],
  collar: ['Kade', 'Wait. Your collar’s caught under the strap. There. Come back with him, Elias.'],
  scale: ['Greta Vahl', 'Keep your hand on the scales, sir. We do lost things as well as lost people. Emil needs something that’s been against your skin. Your watch would do.'],
  hands: ['Elias Rook', 'That watch hasn’t run since Haven. My thumb will do the same job.'],
  left: ['Greta Vahl', 'Emil lost the use of his voice before I met him. He can hear you. If you want to ask him something, turn the chair round. He reads people better when he can see them.'],
  frost: ['Elias Rook', 'All right, Emil. A man asked me to come the whole way out here. What happened to his house?'],
  knock: ['Greta Vahl', 'They took the door off the hinges to get the furniture out. Emil’s been to see. Now he needs to know who’s come to collect its owner.'],
  read: ['Greta Vahl', 'On the other side of a pane of glass someone is holding on to a red handle. You keep looking back to see whether he’s let go. Does that mean anything to you?'],
  yes: ['Elias Rook', 'I never told anyone here about the glass. Will he remember what he saw when he lets my hand go?'],
  stop: ['Elias Rook', 'That belongs to someone who can’t be here to answer you. Take your hand off mine, Emil.'],
  forgive: ['Greta Vahl', 'He says he’s sorry. When they got into the safe house the first thing they took was the address book. A face and a name don’t tell us as much as they used to.'],
  saw: ['Greta Vahl', 'Emil kept the little cover over the brass this time. He said you’d had enough of lending people your memories. He’s quite good at asking with his hands when he remembers to.'],
  letter: ['Greta Vahl', 'A letter came for you. Marta says the girl who counted the pump seals has been promoted. She’s now in charge of getting the jam off them. She wants paying by the drum.'],
  pouch: ['Elias Rook', 'I’d give her the job. Are you and Emil staying on here, now they’ve taken the house apart?'],
  answer: ['Greta Vahl', 'We bought the scales when everyone was leaving the district. There were so many people with a suitcase who wanted to know what they could take. It’s a very good place to hear when somebody comes back.'],
  ticket: ['Greta Vahl', 'A counterfoil from the Ilex? Give me the date. Someone sat on that very stool last winter looking for a relative who had been her cook.'],
  carbonCopy: ['Elias Rook', 'There are names on the back. Make her a copy before I take it away. Forty-three names ought to be worth more than what the exchange offered me.'],
  stamp: ['Greta Vahl', 'Emil’s got good ink. We’ll leave a copy at the families’ desk too. Nobody should have to weigh a suitcase to ask what happened to their people.'],
  terrace: ['Greta Vahl', 'There’s a desalination pump above the west terraces on Juniper Rest. Go up the stairs with the chipped green paint. You’ll find him there.'],
  rings: ['Greta Vahl', 'Marta will meet you above the ring when you’re ready to leave. She’s carried our parcels for years. She can tell you which inspector reads the little print.'],
  coat: ['von Kessel', 'Do sit down. I put my coat over the pump in winter to keep the bearing from freezing. Nobody has ever asked why a man who lives on a water world owns such a good coat.'],
  trade: ['Elias Rook', 'Your friends in the city knew things about me I’d have liked to keep. Was that your idea?'],
  wire: ['von Kessel', 'My first courier was my sister’s boy. Somebody put him on the wire to me after he was taken. He knew what I’d given him for his birthday. I never found out who else was there with him.'],
  consent: ['von Kessel', 'I should have told the Vahls to ask you first. I’m sorry. I’m glad you came all the same.'],
  wet: ['Elias Rook', 'Can you tell me about the coat some other time? They’ve closed our way west. Hasumi wants to meet us at Tidehaven.'],
  leave: ['von Kessel', 'Then I can leave it where it is. But first we stop at Amber Rest. I drew the yard where they are building those ships. The people there mean to destroy it. I’m afraid you’ll get your boots wet.'],
  grease: ['Anja Reiss', 'Otto. You’re late. Give me your sleeve. You’ve got grease on the cuff, just like my husband used to get from that wretched pump.'],
  list: ['von Kessel', 'He taught me to lay a clean strip of cloth under the bearing. I found the other half of it behind the motor this morning.'],
  manifest: ['Anja Reiss', 'Four of us can fly. The others are still working on the base. They took the glass out of the schoolroom after the first attack. There’s a whole class down there sorting screws.'],
  plot: ['von Kessel', 'There are six ships in those berths that our own yards could not have built. If we leave them there, they’ll be overhead in a week. I brought you the original yard drawings.'],
  cost: ['von Kessel', 'I designed part of that dock. There’s a brass plate on the stairs with my name on it. I’d have liked to show it to my sister’s boy.'],
  promise: ['Elias Rook', 'I won’t tell you I know how that feels. I can carry a copy of those drawings out, if you let me.'],
  carbon: ['Anja Reiss', 'I’ll make two. My husband spent thirty years taking orders from your ministry. I’d like them to know whose name to look for on our copy.'],
};

const kesselFlightTalk = {
  veilBearing: ['Hasumi', 'Seven transponders. Good. Set your course below the bright patch of gas. The Eisenmark hole is on the other side of it.'],
  veilAkiContact: ['Aki Noda', 'Hasumi, the cloud is thinning. I have two long hulls and four smaller ones. They’re sitting right across our course.'],
  veilKaoruContact: ['Kaoru Imai', 'Six heavy returns inside the clearing. Those two at the back are battleships. I make eight fighters out ahead.'],
  veilStrike: ['Hasumi', 'Strike flight, take the screen. Rook, pick your target. As soon as we have room we’re going through.'],
  veilAkiCover: ['Aki Noda', 'I’ll take the pair on the outside. Rook, keep a little space between yourself and those big guns.'],
  veilKaoruCover: ['Kaoru Imai', 'I’ve marked the outer pair. If you lose my lights, keep the two battleships on the same side of your canopy.'],
  veilAkiGrave: ['Aki Noda', 'Something knocked half the aerials off my ship. I thought those were rocks. They’re pieces of another fleet.'],
  veilKaoruGrave: ['Kaoru Imai', 'Those are old drive frames, Rook. Somebody took their tools and left the dead behind. My uncle used to work this field.'],
  veilAkiGauge: ['Aki Noda', 'I can see our hole. The radiation needle is coming off the stop. Do you still have your papers, Rook?'],
  veilKaoruGauge: ['Kaoru Imai', 'The radiation is easing. I’ve got a return from the hole. Keep those papers where you can reach them.'],
  veilPapers: ['Hasumi', 'Let him keep both hands on the controls. We can still put ourselves between him and the picket until he gets there.'],
  veilAkiLeave: ['Aki Noda', 'There’s the turn, Rook. Tell Kade I put the little ship through in one piece. I owe her that much.'],
  veilKaoruLeave: ['Kaoru Imai', 'I’m turning for home with Hasumi. When you get to the address, don’t say who brought you.'],
  veilLastWindow: ['Hasumi', 'Rook, take the hole. Their watch is turning back from the gas field.'],
  veilClosed: ['Hasumi', 'We held them as long as we could. I have to bring the wing home. The way to Eisenmark is closed.'],
  veilWing: ['Aki Noda', 'Five strike ships on your lamp, Hasumi. I’ll take the Lintel ahead. Rook, the black patch beyond my port wing is the way out.'],
  veilRelief: ['Kaoru Imai', 'I’ve got Aki’s place, Hasumi. Five strike pilots behind us. Rook, watch my port wing when we turn out of the rocks.'],
  veilSounding: ['Aki Noda', 'I’ve got the other side on the sounder. Breaking off. I’ll cross below the equator of the hole so you can see my flash.'],
  veilReliefSounding: ['Kaoru Imai', 'There’s the return on my sounder. I’m crossing low. Watch for the light on the other side, then follow me through.'],
  veilHold: ['Hasumi', 'Bring the five in close, Rook. The freighters used to come through here two abreast with every running light out.'],
  veilClear: ['Hasumi', 'There’s her flash. Go through now, Rook. Hold that bearing until the stars come back.'],
  veilReminder: ['Hasumi', 'Rook, are you still with us? I can see your transponder on this side of the hole. Take the passage while the far side is clear.'],
  veilMissed: ['Hasumi', 'The picket has turned. We can’t bring a ship across in front of them. Break off, Rook. I’m calling our scout home.'],
  change: ['Hasumi', 'Rook, leave the gate be. The Directorate took the Veil depots this morning. They have the gates, the control rooms, everything.'],
  path: ['Hasumi', 'One of the ore inspectors showed the Serpents a hole that opens straight onto Eisenmark. The survey hasn’t put it on a chart yet. We’ll take you to it.'],
  apart: ['Kade', 'There’s a tug coming up for me. You ought to get moving too. Give me a call when you can.'],
  fallbackSpot: ['Hasumi', 'The near cruiser is launching fighters. Draw them off the passage or they’ll see us make the turn.'],
  column: ['Hasumi', 'The blue lights down there aren’t on buoys. They’re the turning lamps of the first division. I was wrong about how much time we had.'],
  spot: ['Aki Noda', 'Drive flashes on the near cruiser. Their fighters are coming up to us. Break and draw them away from the passage.'],
  run: ['Hasumi', 'We’ve bought the time we needed. Let them have the field. Get your cruise engines up and follow me through the wrecks.'],
  silence: ['Elias Rook', 'Are those things on the scanner dead ships or live ones? I keep waiting for one ahead to move.'],
  grave: ['Hasumi', 'Dead. My grandmother claimed one of those freighters on her insurance every year until the government admitted it had been carrying soldiers. They used to mine gas in here. Watch your radiation gauge.'],
  border: ['Hasumi', 'This is where we turn back. A ship from the Compact ran its lights and asked for inspection yesterday. They arrested the crew while the passengers were still getting off. You should be all right alone.'],
  house: ['Hasumi', 'Elias, he’s had to leave the flat. The people at the market downstairs saw a van come for the door. I’m still trying to find where he’s gone.'],
  freight: ['Marta Seifert', 'Was it Greta who said I knew the inspectors? I spent a winter in the same third-form classroom as their captain. He made a miserable milk monitor too. Come up on my right.'],
  bill: ['Marta Seifert', 'My manifest says pump seals. There really are pump seals in the hold. My little girl counted them out for me at the kitchen table. Two of them still have jam on.'],
  papersCourse: ['Marta Seifert', 'Take Forty with me. When the lamps turn over, look above the gate. The Salt Wren keeps the upper berth because her captain gets sick watching ships go over his head.'],
  papersClear: ['Directorate examiner', 'Tin Kettle, I have your stamp. Both transponders cleared for the gate. Tell your fitter to keep the receipt this time.'],
  papersAside: ['Marta Seifert', 'He kept his end of it. Remind me to put a jar of that jam aside for him when we get home.'],
  halt: ['Directorate examiner', 'Westbound freight, cut your drive at the lane head. Give me your carrier number and a destination. One ship is flying empty.'],
  bluff: ['Marta Seifert', 'Carrier nine six three. Juniper Rest water board. That’s my fitter coming out to install them. Somebody stamped him as cargo last time and I had to pay for a seventy-kilo parcel.'],
  release: ['Directorate examiner', 'I can see the receipt. You can both use the lane. Please move off.'],
  waterArrival: ['Marta Seifert', 'Keep me on your port side. Two lanes from here. My daughter could pick out which deck I was on by the dents in these tanks.'],
  waterStores: ['Marta Seifert', 'Those sheds were full of seed grain last winter. See the new locks? My sister went in there to weigh a delivery. Her coat is still in our hall.'],
  lockup: ['Marta Seifert', 'See that mesh over the windows at Brass Rest? They used to print the evening paper in there. My daughter and I still walk round to the kiosk on Saturdays. We get an ice instead.'],
  newPort: ['Hasumi', 'We’ve lost the return corridor. The Directorate crossed into Heartwater. The Vigil can send a ship to Tidehaven. I will meet you there when you have him.'],
  wetFarewell: ['Marta Seifert', 'Juniper Rest, right-hand side. I have to go and meet a woman on the southern continent. If you see von Kessel, tell him I’d like my coat back before we get another winter.'],
  records: ['von Kessel', 'I thought I’d send the plans by freight and let you take me to the border. Then one of the people who drew them turned up for work, and didn’t know how to read his own drawing. I should like you to see what they’re building.'],
  yardHelp: ['Anja Reiss', 'Amber Rest calling any friendly ship. We have a patrol firing on the dock. The lower hangar is still occupied.'],
  secondWave: ['Anja Reiss', 'Two more callsigns off the lane. Otto, nobody can get through the outer doors until those ships disengage.'],
  pressClearance: ['von Kessel', 'Keep the coast on your left until we clear the pumps. Anja flies from an old iron mine. The press was there before the fighters were.'],
  pressBreak: ['von Kessel', 'That is her launch on the near side. Break formation here, Rook. I will take the pair coming down on it.'],
  pressShutters: ['Anja Reiss', 'We have twenty people on the freight lift. I need another minute to get them below deck.'],
  pressReserve: ['Anja Reiss', 'Five fresh returns on the same bearing. The ones you just took down were calling them in.'],
  pressTwoLost: ['von Kessel', 'Two of the print-shop pilots are down. Mark their suits. We can send the tug when the firing stops.'],
  pressLastWing: ['von Kessel', 'One of Anja’s fighters still answering. Stay with that pilot if you can.'],
  pressSeven: ['von Kessel', 'Three Directorate fighters left. There is one climbing back across your bow.'],
  pressDock: ['von Kessel', 'The last one is gone. Anja, bring your people in. I can cover the tug from here.'],
  welcome: ['Anja Reiss', 'My rigger has a green lamp out for you. Come in above the damaged arm. She’ll show you where there’s still a piece of deck.'],
  meters: ['Anja Reiss', 'We measured a hundred metres between the mines where they’re closest. My right wing will take the markers in single file. Keep clear of the pilot in front if she slows down.'],
  yardLaunch: ['von Kessel', 'Watch the headframe on your left. We will turn once the last ship clears the rock.'],
  yardRoster: ['Anja Reiss', 'My five are at the survey light. Three of them were on shift with me yesterday. I promised their foreman he would get his press crew back.'],
  yardLayout: ['von Kessel', 'The yard is beyond the red cloud. There were nine fitting slips on the survey. The station stopped publishing manifests last spring.'],
  yardSounding: ['Anja Reiss', 'We laid the lamps from a tug. I was sitting on the bow with a lead line because the sounder had stopped giving us a bottom.'],
  yardMeters: ['von Kessel', 'At the first white lamp take your cruise engine off line. I am going in first. Watch the change in height at the third lamp.'],
  yardReady: ['Anja Reiss', 'Riveter to the shop flight. Four, you follow Otto. Three, take the next opening. One and Two, wait for my light. Five, you bring up the rear.'],
  yardEcho: ['Anja Reiss', 'A lamp went out while we were laying the cable. That is why there is a bend between the fourth and fifth pair.'],
  pressThreeGone: ['Ira Voigt', 'Three here. The canopy has gone opaque. I can hear the lamp on the dash clicking. Rika, am I clear of you?'],
  pressFourGone: ['Lea Brand', 'My port side is open. I cannot bring the nose up. Keep going, Otto. I am below the track.'],
  pressFiveGone: ['Niko Stern', 'There is a light coming through where my feet should be. Anja, hold on to that key for me.'],
  pressOneGone: ['Rika Mohn', 'One to Riveter. The stick has gone loose in my hand. I am turning the motor off. Give my love to the shop.'],
  pressTwoGone: ['Jens Palm', 'Anja, can you see me? There is a fire in the back and I cannot reach the handle.'],
  pressSilent: ['Anja Reiss', 'Jens? Rika? Riveter calling any of the press flight. Otto, that is all five.'],
  pressAnswer: ['von Kessel', 'I can see you. Come back up past the gantry. You can still get out with us.'],
  pressGoodbye: ['Anja Reiss', 'Otto, I have the big ship right in front of me. Take the key to my sister. She is on days this month.'],
  pressCopy: ['von Kessel', 'I have it written down. Rook, get on the far row of lamps. I will be right behind you.'],
  yardFarLip: ['von Kessel', 'I am through the last pair. I am climbing. Anja, take the low side. Rook, the water planet should be behind your right shoulder.'],
  heat: ['von Kessel', 'We’re losing shield charge in here. My scanner couldn’t see this far from the outside. We’ll have to identify what’s at the far end when we come out.'],
  hull: ['Elias Rook', 'I see the drawings now. That’s a hull hanging in each berth. The lights are moving under the skin.'],
  attack: ['Anja Reiss', 'All flights, those are the ships we came to destroy. Take a berth and go in. The heavy gunners on the far side can only turn so fast.'],
  exit: ['von Kessel', 'There’s a second service channel across the yard. I can see the marks they drilled for it. That will get us out.'],
  stay: ['Anja Reiss', 'I brought these people here. I can still see a light on at the aft berth. Get Otto outside. He has the plans. Let him take them to someone who can use them.'],
  walk: ['von Kessel', 'At the dock she gave me a second copy. She even wrote her address on the back in case it went astray. I’ll keep it inside my coat.'],
  allClear: ['Anja Reiss', 'The last berth’s dark. That was every hull on the print. I think I can still make the far channel. Leave me space behind you, Otto.'],
  noSignal: ['von Kessel', 'I can’t raise Anja. We have people listening for us at the other end of the hole. We must take the drawings through.'],
  jump: ['von Kessel', 'The line on the old plan ends here. Navigation gives me Tidehaven on the far side. Go first.'],
  tidalTrap: ['von Kessel', 'Rook, look high to port. See those rows of windows coming on? That is an entire battleship. She was waiting at the mouth.'],
  tidalHail: ['Hasumi', 'Hold that course, Otto. Your signal reached us on the other side. Watch the empty space above her. We have been here since the change of watch.'],
  tidalBerth: ['Hasumi', 'Night Ferry to both fighters. The blue lamps on our stern mark your bay. Cross below our gun line. I will meet you at the pressure door.'],
  ferry: ['Hasumi', 'The ship off your bow is ours. We’re lowering the cloak. Stay clear of the port guns, they have a target. Both pilots, land aboard Night Ferry at once.'],
};

const kesselDeckTalk = {
  berth: ['Kade', 'The first time I came through that hatch I had the museum case in both hands and salt all over the front of my shirt. The landing party thought I’d been crying. It was the ferry spray.'],
  laboratories: ['Elias Rook', 'You got the book to Quill then? I kept thinking of his face if you turned up and told him we’d both forgotten it.'],
  moved: ['Kade', 'Quill, Senet, half the laboratory. They’ve got a microscope clamped to a table in what used to be the captain’s pantry. Nobody’s had a hot breakfast in two days.'],
  paper: ['Hasumi', 'Otto. We have a clean table in the sail room. Did you bring the construction plans?'],
  copies: ['von Kessel', 'Both sets, and the name of the woman who flew cover for us. Put hers on your report. You and I can manage without the credit.'],
  signedFor: ['Hasumi', 'The Riveter signed in at another port twenty minutes ago. Anja asked me to tell you that she got her copy dirty and wants a clean one. There’s a printer in the sail room, Otto.'],
  remaining: ['von Kessel', 'We had a clear look at the surviving berths before we left. Give me a pencil and I’ll mark them. She stayed so that number could get out.'],
  missing: ['Hasumi', 'I’ve given the listening stations Anja’s call. They will keep a watch. I wish I could tell you more than that.'],
  reunion: ['Ward', 'Look at the state of that collar. They said you were coming aboard so I turned the second bunk down myself. You’d better sleep in it once so I haven’t wasted my time.'],
  notice: ['Elias Rook', 'You’re Orrel? The news said you were killed at the border. The man they named was Silas Lonner. I’d spoken to him that same day.'],
  namesake: ['Orrel', 'I read the notice. They needed Orrel to be dead, and your friend was in no state to argue. When somebody will hear us, I’ll give him his own name back.'],
  labs: ['Elias Rook', 'That little star on the hatch cover. I’ve seen it in a Concord naval yard. Where did you get a ship with their lab stamp on every door?'],
  theft: ['Orrel', 'I signed her out for a pressure test. My name was still on the list of officers with authority to do that. I imagine they’ve had time to cross it off since.'],
  switch: ['Orrel', 'The night my commanding officer changed, he called my desk and asked me to bring him my wife. He knew I lived alone. I checked the duty log to see who had put him up to it. He was the only person on the floor.'],
  was: ['Elias Rook', 'Hasumi told me about the Isar. I could see the people at the windows when the torpedoes struck. Who made the decision to fire?'],
  chair: ['Orrel', 'I did. Hasumi carried my order. There’s a chair in my office for anyone who wants to ask me why. I know he doesn’t have one for all the people you saw at those windows.'],
  survey: ['Orrel', 'A survey ship drilled down to a buried chamber. It sent a routine landing report home. So did the party that followed it. We can account for nearly every minister the crews visited when they came back.'],
  politics: ['Elias Rook', 'If the Choir can step straight into a man with a fleet, why go to the trouble of getting us to fight each other?'],
  guns: ['Orrel', 'Those annotated drawings you carried out have Directorate steel wrapped round a hull their yards couldn’t have built. They still need our ships and our crews. Every colony that turns its guns on a neighbour gives them the time they need.'],
  rest: ['Kade', 'They made me a colonel while you were gone. Ellis has been standing up every time I come into the mess. Please talk some sense into him before I have to start saluting him back.'],
  tidalSail: ['Orrel', 'Feel the deck lift? The tow cradles have let us go. By the time we finish supper those blue windows will have a different sky behind them. I had your flight pay sent to the purser.'],
  invitation: ['Ward', 'Come below when you’ve stowed your things. We can pick this up over a plate of something. And there’s a ship down on the flight line I think you ought to see.'],
};

const kesselRooms={
 map:{place:'Brass Spire · station bar',title:'Three rings on Sunday',art:'spire-border-papers',button:'Meet Hasumi and Kade'},
 scales:{place:'Eisenmark landing market',title:'The Vahls’ scales',art:'eisenmark-scales',button:'Visit the weighmaster’s stall'},
 terrace:{place:'Juniper Rest · west terraces',title:'The pump keeper',art:'juniper-coat',button:'Climb the green stairs'},
 shop:{place:'Amber Rest Station',title:'Two copies',art:'amber-print-room',button:'Find the rebel print room'},
 deck:{place:'Battleship Night Ferry',title:'The pressure test',art:'night-ferry-deck',button:'Meet the flight deck crew'}
};
function kesselIntervalOrders(){
 if(p.slot!=='classic'||p.chapter!==9||p.mission)return;
 const title=p.kesselConversation==='return'?'Hasumi is holding the address.':'Meet Hasumi and Kade at Brass Spire.';
 if(!atOndaMeeting())return spireMeetingOrders(title,p.kesselCourse);
 if(!p.kesselAtTable)return [title,'Concourse → Meet Hasumi and Kade at the chart table.'];
 const key=kesselCurrent('map');
 if(key==='offer'||key==='choiceAgain')return ['Decide whether to bring von Kessel out.','Ask for time to finish business here, or accept the flight.'];
 if(['decline','deferAgain'].includes(p.kesselConversation))return ['Hasumi will wait.','Finish the conversation, then leave the table.'];
 return ['Listen to Hasumi’s proposal.','Kade has the Folio for the scientists.'];
}
function kesselTableBrief(room){
 const key=kesselCurrent(room),atTable=lastPortTab==='kessel'||lastPortTab==='bar'&&p.kesselAtTable;
 if(!atTable)return 'Concourse → '+kesselRooms[room].button+'.';
 if(key.startsWith('radio/'))return 'Finish the approach recording to return to the conversation.';
 if(room==='map'){
  if(key==='passport'&&p.mission.kesselRevision>=2)return p.mission.addressCopied?'Take Kade’s copy of the Eisenmark address.':'Take the folded address from Hasumi.';
  if(key==='address'){
   const face=p.mission.addressBack?'Read the address again':'Turn it over to see the call record';
   return face+' or ask about the handwriting. Both sides will be in the pilot log.';
  }
  if(key==='recognition')return 'Pocket the address. Number six on Bellfoundry Row, above the scales in Eisenmark.';
  if(key==='collar')return 'Return to the concourse and launch with Hasumi.';
  return 'Finish your conversation with Kade. She’s taking the Folio to Quill.';
 }
 if(room==='terrace'){
  if(key==='leave')return 'Return to the concourse. Von Kessel has a ship on the next terrace.';
  return 'Speak with von Kessel at the pump. Hasumi will meet you at Tidehaven.';
 }
 if(room==='shop'){
  if(key==='manifest'&&chartedForge()){
   const {missing}=amberWatch();
   return (missing.length?'No reply from '+missing.join(', ')+'. ':'All five answered. ')+amberTugOrder(missing)+'.';
  }
  if(key==='carbon')return 'Return to the concourse with Anja’s signed copy of the yard plans.';
  if(p.amberWatches)return 'Stay with Anja and Otto to get a signed copy of the yard plans.';
  return 'Talk to Anja Reiss and Otto about the yard plans.';
 }
 if(room==='deck'){
  if(key==='copies')return 'Hand the plans to Hasumi. Anja’s signature is on the copy.';
  if(key==='missing'&&amberKeyOffer())return 'Decide how Niko’s key will reach Anja’s sister. Mail it or carry it back to Amber Rest.';
  if(key==='invitation')return 'Collect your flight pay. Stay aboard Night Ferry for the crossing, then join Ward from the concourse.';
  return p.kesselPlans==='Vigil'?'Stay for the flight deck briefing with Ward and Orrel.':'Meet Hasumi on the flight deck to deliver both sets of plans.';
 }
 if(key==='read')return 'Ask what Emil remembers, or take your hand back. Either choice lets you continue.';
 if(key==='slate')return 'Read Emil’s reply on the slate, then continue with Greta.';
 if(key==='terrace')return 'Remember the green stairs to the pump on Juniper Rest. Listen for your pilot’s name.';
 if(key==='rings')return 'Return to the concourse. Marta will meet you above the landing ring.';
 return 'Speak with the Vahls at the scales to find out where von Kessel went.';
}
function openKesselInvitation(){
 if(p.kesselInvited)return;
 setCampaignStandings([['Blood Dragons',65]],'Hasumi’s invitation to Brass Spire');
 p.kesselInvited=true;
}
function plotKesselMeeting(){
 openKesselInvitation();
 p.kesselCourse=true;const path=systemPath(p.system,'Chugoku');learnPassagePath(path);
 p.knownSystems=[...new Set([...(p.knownSystems||[]),...path])];routeEnd=p.system==='Chugoku'?null:'Chugoku';
 const dest=routeTarget()||yardPort();if(dest)focusId=objectiveId=dest.id;
 notify('Hasumi is waiting at Brass Spire.');save();
}
function kesselRoom(){
 if(p.slot!=='classic')return null;
 if(!p.mission)return p.chapter===9&&atOndaMeeting()?'map':null;
 const st=step();return st?.kesselRoom&&st.system===p.system&&st.targetName===p.port?st.kesselRoom:null;
}
function kesselLines(room){
 return [...(p.mission?.kesselRecalled||[]),...kesselRoomLines(room)];
}
function kesselRoomLines(room){
 if(room==='map'){
  if(!p.mission&&p.kesselConversation==='decline')return ['hold','number','pocket'];
  if(!p.mission&&p.kesselConversation==='deferAgain')return ['laterAgain','keepBoth'];
  if(!p.mission&&p.kesselConversation==='return')return ['copiesReady','pencil','choiceAgain'];
  return ['saucer',p.ondaWakeVisited&&p.ondaAccount==='hearing'?'photo':'roll','pins','time','silent','offer','passport',...(p.mission?.kesselRevision>=2?['address','recognition']:[]),'folio','pad','collar'];
 }
 if(room==='scales')return ['scale','hands','left','frost','knock','read',p.kesselReading||'yes','slate','forgive','terrace','rings'];
 if(room==='terrace')return ['coat','trade','wire','consent','wet','leave'];
 if(room==='shop')return ['grease','list','manifest','plot',...(chartedForge()?['pressProof','pressDate','pressLift','pressType','pressKey']:[]),'cost','promise','carbon'];
 const report=p.kesselShipsDestroyed==null?null:p.kesselAnjaLost?'missing':p.kesselShipsDestroyed===(p.kesselShipTotal||3)?'signedFor':'remaining';
 return ['berth','laboratories','moved','paper','copies',...(report?[report]:[]),'reunion','notice','namesake','labs','theft','switch','was','chair','survey','politics','guns','rest',...(p.mission?.tidalBoarded?['tidalSail']:[]),'invitation'];
}
function kesselCurrent(room){
 return p.mission?.kesselLine||(!p.mission&&p.kesselBookmark)||kesselLines(room)[0];
}
const spireBarFrames=[
 {art:'spire-cup',cues:['saucer'],alt:'Kade reaches for the tin as Rook puts his cup down. Hasumi waits beneath the wall phone.'},
 {art:'spire-dressing',cues:['photo','roll','pins'],alt:'Kade supports Rook’s left hand and presses the gauze into place. A safety pin rests on folded paper.'},
 {art:'spire-sunday',cues:['time','silent','number'],alt:'A black receiver hangs under the bar lamp. The call light sits just above the grille, beside the station clock.'},
 {art:'spire-copy',cues:['copiesReady','pencil','choiceAgain','keepBoth','laterAgain'],alt:'Kade copies the worn address onto blue paper while Hasumi watches. The closed Folio sits at her elbow.'},
 {art:'spire-writing-table',cues:['address','recognition'],alt:'The polished bar table between the dressing tin and the brass corner of the Folio.'},
 {art:'spire-collar',cues:['folio','pad','collar'],alt:'Kade frees Rook’s collar from his shoulder strap before he leaves.'},
 {art:'spire-border-papers',alt:'Hasumi holds out a creased slip. Rook rests his bandaged hand beside the cup.'}
];
function spireBarFrame(key){
 if(key==='passport'&&p.mission?.addressCopied)key='copiesReady';
 return spireBarFrames.find(frame=>frame.cues?.includes(key))||spireBarFrames.at(-1);
}
function eisenmarkSlip(copy,back){
 const six='<svg class="pencil-six" viewBox="0 0 74 94" role="img" aria-label="6"><path d="M58 8 C34 17 4 53 15 76 C22 92 48 84 55 65 C64 39 26 49 13 66 M13 65 Q13 69 17 74" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>';
 const face=back?
  '<span>BRASS SPIRE &nbsp; / &nbsp; NIGHT DESK</span><strong>Sunday calls</strong>'+
  '<div class="ring-tally">III &nbsp; III &nbsp; III &nbsp; III &nbsp; III</div><small>Last call &nbsp; / &nbsp; connected</small>':
  '<span>EISENMARK &nbsp; / &nbsp; LOWER MARKET</span><strong>Bellfoundry Row</strong>'+
  '<div>Upstairs &nbsp; · &nbsp; over the scales</div><small>Collect in person</small>'+six;
 return '<article class="eisenmark-slip'+(copy?' carbon':'')+(back?' reverse':'')+'">'+face+
  '<i>'+(copy?'N. K. &nbsp; / &nbsp; 02':'H. &nbsp; / &nbsp; 01')+'</i></article>';
}
// Two leaves hinged down the crease. Each carries half of both print runs,
// with the reverse halves swapped. Expose just one whole side to readers.
function foldedAddress(copy,back){
 const leaf=side=>'<div class="slip-leaf '+side+'" aria-hidden="true">'+
  '<div class="slip-side">'+eisenmarkSlip(copy,false)+'</div>'+
  '<div class="slip-side verso">'+eisenmarkSlip(copy,true)+'</div></div>';
 return '<div class="slip-table"><div class="slip-fold'+(back?' turned':'')+'">'+leaf('left')+leaf('right')+
  '</div><div class="slip-readable" aria-live="polite">'+eisenmarkSlip(copy,back)+'</div></div>';
}
function showKesselAddress(turning,recognition){
 const m=p.mission,copy=p.kesselAddress==='copy',back=!!m.addressBack;
 const d=kesselRooms.map,[actor,line]=recognition?kesselTalk.recognition:kesselTalk.address;
 const turnLabel=back?'Read the address':'Turn it over';
 // Reuse the same leaves so the reverse turns back under Hasumi’s line.
 const paper=recognition&&ui.querySelector('.spire-desk .slip-table');
 const reverse=paper?.querySelector?.('.slip-fold');
 const fold=turning?ui.querySelector('.slip-fold'):null;
 if(fold?.classList.toggle){
  fold.classList.toggle('turned',back);
  if(!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
   fold.animate?.([{translate:'0 0 0'},{translate:'0 -.3em 6em',offset:.4},{translate:'0 0 0'}],
    {duration:720,easing:'ease-in-out'});
  }
  ui.querySelector('.slip-readable').innerHTML=eisenmarkSlip(copy,back);
  ui.querySelector('[data-action="kessel:turn"]').textContent=turnLabel;
  save();return;
 }
 ui.className='hearth-meeting address-reading spire-desk';
 ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">'+d.place+'</span><h1>'+
  (copy?'Kade’s copy':'The folded address')+'</h1></div>'+button('Flight menu','pause','smallBtn')+'</header>'+
  foldedAddress(copy,back)+'<section class="hearth-dialogue"><span class="eyebrow">'+actor+'</span><p>'+esc(line)+
  '</p><div class="actions">'+(recognition?'':button(turnLabel,'kessel:turn','act'))+
  button(recognition?'Slip it into your pocket':'Ask about the handwriting','kessel:next','act primary')+'</div></section>';
 if(recognition){
  const slot=ui.querySelector('.slip-table');
  if(reverse?.classList.contains('turned')&&slot?.replaceWith){
   slot.replaceWith(paper);
   paper.querySelector('.slip-readable').innerHTML=eisenmarkSlip(copy,false);
   paper.getBoundingClientRect();reverse.classList.remove('turned');
  }
  ui.querySelector('.slip-table')?.classList.add('show-six');
 }
 ensurePadFocus();if(!turning)AudioDeck.speak(line,actor);save();
}
// The hand stays on the brass until Rook answers. After the slate, never
// cut back to a picture of Emil holding on, even on a later visit.
function vahlFrame(key,returning=false){
 const covered=returning||p.kesselReading==='stop';
 if(key==='slate')return [covered?'covered':'slate',covered?
  'Emil’s slate beside the leather cap over the brass contact.':'Emil’s slate and the chalk beside the bare brass contact.'];
 if(returning)return ['ticket','carbonCopy','stamp'].includes(key)?
  ['counterfoil','The Vahls examine the Ilex passenger record at the families’ desk.']:
  ['letter','Greta and Emil have a letter for Rook. The brass is covered.'];
 if(['scale','hands','left'].includes(key))return ['scales','Rook rests his right hand on a brass contact next to Greta’s scales.'];
 if(['frost','knock'].includes(key))return ['chair','Rook has turned in his chair to face Emil.'];
 if(['read','yes','stop'].includes(key))return ['contact','Emil lays his hand over Rook’s on the brass.'];
 return ['released','Greta leans forward to speak. Emil has gone back to his scales.'];
}
function terraceFrame(key){
 if(key==='leave')return ['wet','Otto leads the way down the wet steps toward his ship.'];
 if(key==='wet')return ['pump','The coat hangs over the motor. Water runs over the spillway and drips from the bearing.'];
 if(key==='wire'||key==='consent')return ['wire','Otto turns to Rook as he tells him about his first courier.'];
 return ['coat','Otto and Rook stand by the pump on the west terrace.'];
}
function vahlShot(key,returning=false){
 const [name,alt]=vahlFrame(key,returning);
 const lines=returning?kesselVisitKeys():kesselRoomLines('scales');
 for(const cue of lines.slice(lines.indexOf(key)+1)){
  const next=vahlFrame(cue,returning)[0];
  if(next!==name){Art.cache('art/eisenmark-'+next+'.webp');break}
 }
 return {...(returning?kesselVisitRoom:kesselRooms.scales),art:'eisenmark-'+name,alt,
  unshaded:true,layout:'story-illustration cedar-gallery'};
}
// Emil writes his own answer. Keep the room and the sound of the market,
// and never send the chalk text to the voice or mouth animation systems.
function showEmilReply(tab,returning){
 const stopped=p.kesselReading==='stop';
 const words=returning?'I remember the man at the door. I still don’t know his name. I thought you might like to know I kept my word.':
  stopped?'I’ve let go. The brass is covered. You can stay where you are. I’ll move the scales.':
  'Yes. I remember the man at the door. I don’t know his name. I won’t ask you for it, and I won’t put him in the book.';
 const label=returning?'Give Emil the chalk back':stopped?'Make room on the counter':'Wipe the slate clean';
 AudioDeck.stopVoice();
 showPortDialogue(tab,vahlShot('slate',returning),['Emil Vahl',words],button(label,tab+':next','act primary'),null,'Emil Vahl · On the weighing slate');
 // The caption doubles as a live transcript on small screens and in forced colors.
 const camera=backdrop.querySelector('.story-camera');
 if(camera?.insertAdjacentHTML&&!camera.querySelector('.emil-writing')){
  camera.insertAdjacentHTML('beforeend',slateWriting(words));
 }
}
// The harbour interceptors (press0…4) and the compositors who leave with
// Riveter (rebel0…4) are separate watches. A missing hull is no death notice.
function amberWatch(){
 const lost=p.mission.kesselLost||[],missing=[],answering=[];
 for(let i=0;i<5;i++)(lost.includes('press'+i)?missing:answering).push(i+1);
 return {missing,answering};
}
function amberOrderText(){
 const missing=p.amberWatches?.missing;
 if(!Array.isArray(missing))return '';
 return missing.length?'Harbour patrol · The tug took the last suit bearings for '+missing.join(', ')+'. I left their return times blank.':
  'Harbour patrol · All five checked in. The tug went back to the freight lift.';
}
function currentPressFlight(){
 const s=p.mission?.expeditionState;
 return s?.leg==='kesselYard'&&s.forgeSortie&&!s.forgeSortie.legacyStrike?s:null;
}
// The shipyard beacon shares the lifeboat shortcut. Selecting a pilot
// must never leave formation, break off a firing pass or start a tow.
function pressPodReceiver(){
 const s=currentPressFlight();
 return (s?.phase==='attack'||s?.phase==='outbound')&&mode==='flight'&&!p.port&&
  p.mission.system===p.system&&!flight.sequence&&!flight.dockingWait&&!transit&&!warp;
}
function nearestPressPod(){
 if(!pressPodReceiver()||!p.mission.yardPatients?.length)return;
 return nearest(world.filter(e=>e.yardTow&&!e.tractor&&sensorVisible(e)&&tractorRoom(e)),tractorOrigin());
}
function locatePressPod(){
 const pod=nearestPressPod();
 if(!pod){notify('No free pod signal in range');return}
 focusId=pod.id;
 notify(pod.name+' · '+displayDistance(dist(tractorOrigin(),pod.pos))+
  (inTractorRange(pod)?' · B to tractor':' · F2 to approach'));
}
function pressDiversion(){
 // The primary helm handles a pilot already selected or in tractor range.
 // Keep the optional detour separate from continuing a strike or escape.
 if(!pressPodReceiver()||pressRescueTarget()||getE(flight.auto)?.yardTow)return;
 const pod=nearestPressPod();
 if(!pod||inTractorRange(pod))return;
 const air=Math.ceil(p.mission.yardPatients.find(w=>w.name===pod.yardPatient).oxygen);
 return {label:'Fly to '+pod.yardPatient+' · '+air+'s',pod,
  action:'pressdivert:'+currentPressFlight().phase+'/'+pod.id};
}
function pressWatchLog(active=false){
 const s=currentPressFlight(),live=!!s;
 const watch=p.amberWatches,across=Array.isArray(watch?.aboard);
 if(live!==active||!live&&!watch)return '';
 const rows=pressFlightNames.map((name,i)=>{
  const pod=live&&p.mission.yardPatients?.find(w=>w.pressSlot===i);
  const signal=pod?.state==='adrift'&&world.find(e=>!e.dead&&e.yardPatient===pod.name);
  const action=signal&&!transit&&!warp&&!flight.sequence&&!signal.tractor?
   (inTractorRange(signal)?button('Tractor','presstow:'+signal.id,'smallBtn','Recover '+name):
    sensorVisible(signal)?'<div class="actions">'+button('Target','lock:'+signal.id,'smallBtn','Select '+name+'’s pod')+
     button('Fly to pod','goto:'+signal.id,'smallBtn','Approach '+name+'’s pod')+'</div>':'<span>Beyond sensor range</span>'):'';
  const range=signal?' · '+(signal.tractor?'Under tow':displayDistance(dist(tractorOrigin(),signal.pos))):'';
  const status=across?(watch.aboard.includes(i)?'Crossed aboard':'No arrival recorded'):
   pod?.state==='aboard'?'Safe aboard':pod?.state==='adrift'?Math.ceil(pod.oxygen)+' s air'+range:
   live&&s.lost.includes('rebel'+i)?'Signal lost':live?'On frequency':'On the flight sheet';
  return '<div class="equiprow veil-pilot'+(signal?' caution':'')+'"><div><strong>'+esc(name)+'</strong><div class="veil-signal">Press '+(i+1)+' · '+status+'</div></div>'+action+'</div>';
 }).join('');
 const title='Amber Rest · Change of watch';
 return (live?'<section class="section veil-roll"><h2>'+title+'</h2>':'<details class="section veil-roll"><summary>'+title+'</summary>')+
  (amberOrderText()?'<p>'+esc(amberOrderText())+'</p>':'')+
  '<p>Yard flight · Anja Reiss, Riveter</p>'+rows+(live?'<p>Use Tractor All ('+esc(pilotKey('KeyB'))+') within '+displayDistance(tractorReach)+
   ' of an escape pod. The air clock keeps running until the pilot is inside. Choose Fly to pod to leave your current course. Use '+esc(pilotKey('KeyN'))+' to return to mission guidance.</p></section>':'</details>');
}
function towPressPilot(id){
 if(mode!=='menu'||page!=='log'||!currentPressFlight()||transit||warp||flight.sequence)return;
 const e=getE(Number(id));
 if(!e?.yardTow||e.dead||e.tractor||!inTractorRange(e)||!tractorRoom(e))return;
 stack.length=0;enterFlight(true,true);startSalvageTractor(e);
}
function pressWire(){
 const aboard=p.amberWatches?.aboard;
 if(!aboard?.length)return 'If you have heard from Riveter or any of the five on the yard flight, the night desk is taking calls. Ring twice. The first ring wakes the man who answers.';
 const names=pressFlightNames.filter((_,i)=>aboard.includes(i));
 const still=['Riveter',...pressFlightNames.filter((_,i)=>!aboard.includes(i))];
 return 'The night desk has word from '+names.join(', ')+'. Rook picked up '+(names.length===1?'one pod':names.length+' pods')+
  ' inside the yard. We are still taking calls about '+still.join(', ')+'. Ring twice. The first ring wakes the man who answers.';
}
function nightFerryRegister(){
 const aboard=p.amberWatches.aboard;
 const rows=pressFlightNames.map((name,i)=>'<li>'+esc(name)+'<b>'+(aboard.includes(i)?'Sick bay':'No reply')+'</b></li>').join('');
 const notes=[
  'Mohn had ink on her thumb. She left a print beside her name so we’d know it was her.',
  'Palm asked three times what day it was. On the fourth try he asked for six sheets of paper.',
  'Voigt asked about the boy at the lift. I told her what Lea said about the tin on his chair.',
  'Brand made me read the list back. She found two letters the clerk had set upside down.',
  'Stern kept reaching for his key. I showed him the red cord on Otto’s copy of the plans.'
 ];
 const note=aboard.length===pressFlightNames.length?
  'All five signed. Jens left a sixth line for Anja and made the clerk promise to keep the pen there.':
  notes[aboard[0]]||'The receiving clerk drew a line through the spaces. Otto made him rub it out.';
 return '<article class="eisenmark-slip press-sheet"><span>Night Ferry &nbsp; / &nbsp; Receiving desk</span>'+
  '<strong>Yard flight</strong><ol>'+rows+'</ol><p>'+note+'</p><small>Copy for the families</small><i>E. Rook</i></article>';
}
function amberTugOrder(missing){return missing.length?'Pass the search order to the tug':'Send the tug to the lift'}
function showPrintManifest(){
 const {missing,answering}=amberWatch();
 const names=pressFlightNames.map((name,i)=>'<li>'+esc(name)+'<b>Press '+(i+1)+'</b></li>').join('');
 const ticks=missing.length?'':'<svg class="watch-ticks" viewBox="0 0 126 28" aria-hidden="true">'+
  answering.map((n,i)=>'<g transform="translate('+(3+25*i)+' '+(i%2?2:0)+') rotate('+[-6,4,-3,6,-4][i]+' 10 12)">'+
   '<path d="M0 11 L9 2 20 10 M2 10 L3 22 18 21 18 10 M5 14 l4 4 7 -10"/></g>').join('')+'</svg>';
 const status=missing.length?'No reply from '+missing.join(', ')+'. Send the tug to the last suit signals.':
  'All five answered. Release the tug to the freight lift.';
 const note=missing.length?'Leave the space for the return time blank. The families get the first sheets off this press.':
  'Five pencil ticks in the margin. Someone has drawn a little house around each one.';
 AudioDeck.stopVoice();mode='station';page='station';lastPortTab='kessel';
 setStoryBackdrop('amber-press',{unshaded:true});
 Art.cache('art/amber-print-room.webp');
 ui.className='hearth-meeting amber-desk';
 ui.innerHTML='<div class="press-view"><div class="press-bed" style="background-image:url('+Art.url('art/amber-press.webp')+')">'+
  '<canvas width="1672" height="198" aria-hidden="true"></canvas><div class="press-slot">'+
  '<article class="press-paper" aria-label="Amber Rest change of watch">'+
  '<header><b>Amber Rest</b> Wednesday &nbsp; / &nbsp; Watch sheet</header>'+
  '<h2>Harbour patrol</h2>'+ticks+'<div>Answering '+(answering.join(' · ')||'None')+'</div>'+
  '<p class="press-status">'+status+'</p>'+
  '<h2>Outgoing yard flight</h2><ol><li>Anja Reiss<b>Riveter</b></li>'+names+'</ol>'+
  '<footer>Tractor pods &nbsp; / &nbsp; 90 seconds of air <i>A. Reiss</i></footer></article>'+
  '</div></div></div>'+
  '<div class="press-caption"><header class="hearth-top"><div><span class="eyebrow">Amber Rest · Print room</span><h1>Change of watch</h1></div>'+
  button('Flight menu','pause','smallBtn')+'</header>'+
  '<section class="hearth-dialogue"><span class="eyebrow">'+(missing.length?'Anja’s handwriting':'In the margin')+'</span><p>'+note+
  ' Below it Anja has written, “If my crew have to eject in the yard, use your tractor. The bottles hold ninety seconds.”'+
  '</p></section><div class="actions">'+button(amberTugOrder(missing),'kessel:next','act primary')+
  button('Print another copy','kessel:reprint','act')+'</div></div>';
 startAmberProof();ensurePadFocus();save();
}
function amberKeyOffer(){
 // Only the surveyed yard has Niko's handoff and Anja's last call.
 return !p.amberKey&&p.mission?.tidalBoarded&&p.kesselShipTotal===6&&p.kesselAnjaLost&&
  p.mission.kesselLost?.includes('anja')&&p.kesselPlans==='Vigil';
}
function amberKeyReturn(){
 return p.slot==='classic'&&p.amberKey==='aboard'&&p.chapter>=10&&p.system==='Frankfurt'&&p.port==='Bruchsal Base';
}
function morningKeyTag(){
 return `<article class="eisenmark-slip morning-key">
  <span>Amber Rest &nbsp; / &nbsp; Print hall</span>
  <strong>For my sister</strong>
  <div>Day shift. Lift the door as you turn.</div>
  <svg viewBox="0 0 400 106" role="img" aria-label="Niko’s worn brass key, tied to the card with red cord">
   <defs>
    <linearGradient id="pressBrass" x2="0" y2="1">
     <stop stop-color="#ffe6aa"/><stop offset=".21" stop-color="#b17639"/><stop offset=".4" stop-color="#ffe79c"/>
     <stop offset=".72" stop-color="#994c1f"/><stop offset=".95" stop-color="#cb9754"/><stop offset="1" stop-color="#724227"/>
    </linearGradient>
    <path id="pressBlank" fill-rule="evenodd" d="M119 35h19l6 6h185l10 8v11h-13v13h-13V61h-10v19h-16V60h-10V49H144l-7 6h-18l-18 20H71L43 55V32l29-20h28Z M97 28H75L60 39v10l15 10h22l10-13v-6Z"/>
   </defs>
   <circle cx="14" cy="68" r="9" fill="#402d1c" stroke="#a17043" stroke-width="4"/>
   <g transform="rotate(5 70 46)">
    <use href="#pressBlank" fill="#4d2814" stroke="#452719" stroke-width="2" y="4"/>
    <use href="#pressBlank" fill="url(#pressBrass)" stroke="#633c25" stroke-width="1.5"/>
    <path fill="none" stroke="#fff0bd" stroke-width="1.6" d="M45 33l28-19h26l17 21M145 43h183M69 56l7 5h22l11-14"/>
    <path stroke="#623417" stroke-width="2" d="M146 47h174M121 36v18m5-18v18m6-18v18M286 54l7 3m-3-6 6 3m11-5 5 3"/>
   </g>
   <path fill="none" stroke="#883723" stroke-width="4" d="M14 68Q39 71 66 42Q57 32 14 68M67 42l-6-7m8 5-9-8"/>
  </svg><small>Press &nbsp; / &nbsp; 05</small><i>A. Reiss</i>
 </article>`;
}
function returnAmberKey(){
 if(mode!=='station'||!['concourse','bar'].includes(lastPortTab)||!amberKeyReturn())return;
 p.amberKey='delivered';
 log('Amber Rest · Anja’s sister put Niko’s key in the lock. I had to lift the door by the handle before it would turn.');
 currentReport='amber-shift';stationPage('news');save();
}
// Keep each speaker with the press or object they are handling. The tug
// decision interrupts this sequence with the actual harbour return sheet.
const amberFrames={
 cuff:'Anja cleans the grease off Otto’s sleeve while Rook watches.',
 'print-room':'Otto holds the shipyard plan beneath the lamp. Anja is at the press.',
 proof:'Rika and Jens check the ink and the type on the proof.',
 tin:'Ira and Lea talk about the tin left for the lift boy.',
 key:'Niko offers Anja his brass key on a red cord.',
 cost:'Otto looks down at the drawings. Rook listens across the bench.',
 copy:'Anja signs her copy of the yard plans.'
};
function amberShot(key){
 const tag=({grease:'cuff',list:'cuff',manifest:chartedForge()?'press':'print-room',plot:'print-room',
  pressProof:'proof',pressDate:'proof',pressLift:'tin',pressType:'tin',pressKey:'key',
  cost:'cost',promise:'cost',carbon:'copy'})[key]||'print-room';
 return {art:'amber-'+tag,alt:amberFrames[tag]};
}
// Keep the rolls with Rook until the handover. The remaining exchanges
// are keyed to the line, not its index, so the rescue variants can resume
// on the right side of the counter.
const ferryDeckViews={
 deck:'Rook arrives with two blue rolls on Night Ferry’s flight deck.',
 'sail-room':'Otto looks at Hasumi, who has both sets of plans under his hand.',
 collar:'Ellis Ward greets Rook and inspects the battered collar of his flight jacket.',
 pressure:'Admiral Orrel faces Rook beside the little star pressed into the hatch.',
 isar:'Rook looks Orrel in the eye across the open hatch.',
 colonel:'Kade teases Ward as the three pilots meet again by the rail.'
};
function ferryDeckShot(key){
 const view=({
  berth:'deck',laboratories:'deck',moved:'deck',paper:'deck',copies:'deck',
  signedFor:'sail-room',remaining:'sail-room',missing:'sail-room',
  reunion:'collar',notice:'isar',namesake:'pressure',labs:'pressure',theft:'pressure',switch:'pressure',
  was:'isar',chair:'pressure',survey:'pressure',politics:'isar',guns:'pressure',
  rest:'colonel',tidalSail:'pressure',invitation:'colonel'
 })[key]||'deck';
 return {art:'night-ferry-'+view,alt:ferryDeckViews[view]};
}
function showKesselRoom(turning=false){
 const room=kesselRoom();if(!room)return;
 p.kesselAtTable=true;
 if(room==='map'&&!p.mission)openKesselInvitation();
 const key=kesselCurrent(room),lines=kesselLines(room),talk=room==='deck'?kesselDeckTalk:kesselTalk;
 if(room==='scales'&&key==='slate')return showEmilReply('kessel',false);
 if(room==='shop'&&key==='manifest'&&chartedForge())return showPrintManifest();
 if(room==='map'&&(key==='address'||key==='recognition')&&p.mission?.kesselRevision>=2){
  p.kesselAddress??=p.mission.addressCopied?'copy':'original';
  const frame=spireBarFrame(key);
  mode='station';page='station';lastPortTab='kessel';setStoryBackdrop(frame.art,{alt:frame.alt,unshaded:true});
  showKesselAddress(turning,key==='recognition');return;
 }
 if(key.startsWith('radio/')){
  showApproachRecording('kessel',kesselRooms[room],kesselFlightTalk[key.slice(6)],lines.indexOf(key),p.mission.kesselRecalled.length);
  ui.classList.add('story-illustration');return;
 }
 const act=(text,action,primary=false)=>button(text,'kessel:'+action,primary?'act primary':'act');
 const last=key===lines.at(-1);
 let buttons=act(last?'Return to the concourse':key==='copies'?'Hand the plans to Hasumi':'Continue','next',true);
 if(room==='deck'&&key==='invitation')buttons=act('Collect flight pay','next',true);
 if(key==='offer'||key==='choiceAgain')buttons=act('Bring von Kessel out','sign',true)+act('Give me some time','later');
 if(last&&['decline','deferAgain'].includes(p.kesselConversation))buttons=act('Leave the table','next',true);
 if(key==='passport'&&p.mission?.kesselRevision>=2)buttons=act(p.mission.addressCopied?'Take Kade’s copy':'Take the folded address','next',true);
 if(key==='read')buttons=act('Ask what Emil remembers','yes',true)+act('Take your hand back','stop');
 if(room==='deck'){
  const frame=ferryDeckShot(key);
  for(const cue of lines.slice(lines.indexOf(key)+1)){
   const next=ferryDeckShot(cue);
   if(next.art!==frame.art){Art.cache('art/'+next.art+'.webp');break}
  }
  let paper;
  if(key==='copies'&&Array.isArray(p.amberWatches?.aboard))paper=nightFerryRegister();
  if(key==='missing'&&amberKeyOffer()){
   buttons=act('Mail Niko’s key to Anja’s sister','next',true)+act('Carry it back to Amber Rest','carry');
   paper=morningKeyTag();
  }
  const layout='story-illustration cedar-gallery pressure-deck';
  return showPortDialogue('kessel',{...kesselRooms.deck,...frame,layout,paper,unshaded:true},talk[key],buttons);
 }
 if(room==='map'){
  const frame=spireBarFrame(key);
  for(const cue of lines.slice(lines.indexOf(key)+1)){
   const next=spireBarFrame(cue);
   if(next!==frame){Art.cache('art/'+next.art+'.webp');break}
  }
  showPortDialogue('kessel',{...kesselRooms.map,...frame,unshaded:true,layout:'story-illustration cedar-gallery'},talk[key],buttons);
  if(frame.art==='spire-sunday')showSundayClock(key);
  return;
 }
 if(room==='shop'){
  const frame=amberShot(key);
  for(const cue of lines.slice(lines.indexOf(key)+1)){
   const next=amberShot(cue);
   if(next.art!==frame.art){Art.cache('art/'+next.art+'.webp');break}
  }
  return showPortDialogue('kessel',{...kesselRooms.shop,...frame,unshaded:true,layout:'story-illustration cedar-gallery'},talk[key],buttons);
 }
 if(room==='terrace'){
  const [name,alt]=terraceFrame(key);
  for(const cue of lines.slice(lines.indexOf(key)+1)){
   const next=terraceFrame(cue)[0];
   if(next!==name){Art.cache('art/juniper-'+next+'.webp');break}
  }
  return showPortDialogue('kessel',{...kesselRooms.terrace,art:'juniper-'+name,alt,
   unshaded:true,layout:'story-illustration cedar-gallery'},talk[key],buttons);
 }
 if(room==='scales'){
  // Carry the ink into the outgoing dissolve only if the player has
  // actually read it. Never finish a skipped message in a flash.
  const ink=key==='forgive'&&p.kesselReading==='yes'&&backdrop.querySelector('.story-camera .emil-writing');
  const complete=ink?.getAnimations?.({subtree:true}).length===0;
  showPortDialogue('kessel',vahlShot(key),talk[key],buttons);
  if(complete)backdrop.querySelector('.story-dissolve')?.append(ink);
  return;
 }
 showPortDialogue('kessel',kesselRooms[room],talk[key],buttons);
 ui.classList.add('story-illustration');
}
function kesselRoomAction(action){
 const room=kesselRoom();if(!room||mode!=='station'||lastPortTab!=='kessel')return;
 const m=p.mission,key=kesselCurrent(room);
 if(room==='shop'&&key==='manifest'&&chartedForge()&&action==='reprint'){
  startAmberProof();return;
 }
 if(action==='turn'&&m?.kesselRevision>=2&&key==='address'){
  m.addressBack=!m.addressBack;showKesselRoom(true);return;
 }
 if(!m&&(key==='offer'||key==='choiceAgain')){
  if(action==='later'){
   p.kesselConversation=key==='offer'?'decline':'deferAgain';
   p.kesselBookmark=kesselRoomLines(room)[0];
   if(key==='offer')log('Brass Spire bar · Hasumi is holding the Eisenmark address.');
   showKesselRoom();
  }else if(action==='sign')startMission('story',9,{signed:true});
  return;
 }
 if(key==='missing'&&amberKeyOffer()){
  if(!['next','carry'].includes(action))return;
  p.amberKey=action==='carry'?'aboard':'mail';
  log(p.amberKey==='aboard'?'Night Ferry · I promised Otto I’d take Niko’s key to Anja’s sister. Day shift, Amber Rest print room, Forge Vale.':
   'Night Ferry · Otto sewed Niko’s key into the hem of the mail pouch. I wrote “Day shift, Amber Rest” on the tag.');
 }
 else if(key==='read'){if(!['yes','stop'].includes(action))return;p.kesselReading=action}
 else if(action!=='next')return;
 if(key==='slate')p.vahlSlateRead=true;
 if(key==='manifest'&&chartedForge()){
  const {missing}=amberWatch();
  p.amberWatches={missing};
  log(missing.length?'Amber Rest · Sent the tug to search for harbour interceptor'+(missing.length===1?' ':'s ')+missing.join(', ')+'. No word yet.':
   'Amber Rest · Five harbour interceptors answered. Sent the tug to the lift.');
 }
 if(key==='address')delete m.addressBack;
 if(key==='carbon'){
  p.kesselPlans='Rook';
  log('Amber Rest · Anja signed both sets of construction plans. Rook carries the copy.');
  if(chartedForge())log('Anja took Niko’s key out of her pocket and tied it to Otto’s plans with red cord. “He loses everything else,” she said.');
 }
 if(key==='copies'){p.kesselPlans='Vigil';log('Night Ferry · Hasumi received the original plans and Anja’s signed copy.')}
 const lines=kesselLines(room),next=lines[lines.indexOf(key)+1];
 if(next){if(m)m.kesselLine=next;else p.kesselBookmark=next;showKesselRoom();return}
 if(!m){
  p.kesselConversation='return';delete p.kesselBookmark;
  AudioDeck.stopVoice();stationPage('concourse');save();return;
 }
 delete p.kesselAtTable;delete m.kesselLine;delete m.kesselRecalled;AudioDeck.stopVoice();
 progressStage();if(room!=='deck')stationPage('concourse');save();
}
function migrateKesselContract(){
 const m=p.mission,old=m.step;
 m.kesselRevision=1;m.legacyReward??=17000;
 if(old===3){m.step=12;m.kesselLegacyBerth=true;p.kesselPlans='Rook'}
 else if(old===0){m.step=8}
 else{
  m.step=10;p.kesselPlans='Rook';
  const s=expeditionState();s.phase='attack';s.checkpoint=V.add(kesselYard,[-450,90,-480]);
  if(old===2)for(let i=0;i<Math.min(4,m.n||0);i++)s.lost.push('yardGuard'+i);
  if(p.system==='Frankfurt'&&!p.port)p.loc={pos:s.checkpoint.slice(),yaw:0,pitch:0};
 }
 m.n=0;m.system=step().system;learnMissionRoutes();
}

const kesselYard=[18400,570,9900],kesselFleet=[8500,-450,16000],kesselBreak=[13500,-550,21800],kesselWreck=[20200,-700,34000],kesselFerry=[-1640,650,6920];
const kesselChannels={
 inbound:[[-3550,-85,-1490],[-2800,-75,-1360],[-2210,35,-1020],[-1580,70,-1120],[-920,100,-700]],
 outbound:[[800,115,380],[1410,95,650],[2010,-35,770],[2670,-65,1190],[3250,5,1540]]
};
const kesselRoute={
 kesselDepart:{start:'Kyoto Base',portal:'hole:Sigma-13'},
 kesselVeil:{start:'hole:Chugoku',portal:'hole:New Berlin'},
 kesselCapital:{start:'hole:Sigma-13',berth:'New Berlin',lanes:['hole:Sigma-13 → New Berlin']},
 kesselPapers:{start:'New Berlin',portal:'gate:Frankfurt',lanes:['New Berlin → gate:Frankfurt']},
 kesselWater:{start:'gate:New Berlin',berth:'Holstein',lanes:['gate:New Berlin → Mannheim Station','Mannheim Station → Holstein']},
 kesselRelief:{start:'Holstein',berth:'Bruchsal Base'},
 kesselYard:{start:'Bruchsal Base',portal:'hole:Hamburg'},
 kesselFerry:{start:'hole:Frankfurt',berth:'Battleship Night Ferry'}
};
function kesselCameraActive(){
 const s=p?.mission?.expeditionState;
 return !!(step()?.kessel&&s?.leg===expeditionLeg()&&p.mission.system===p.system&&(forgeDepartureBroadcast(s)||!s.manualCamera&&
  ((s.leg==='kesselYard'&&s.phase==='attack')||(s.leg==='kesselFerry'&&s.phase==='reveal'))&&s.age<8));
}
function kesselCamera(chase){
 const s=expeditionState();if(forgeDepartureBroadcast(s))return forgeDepartureCamera(s,chase);
 if(s.tidalFlight)return tidalRevealCamera(s,chase);
 const yard=s.leg==='kesselYard',prototype=yard&&chartedForge()?kesselTargets('prototype')[0]:null;
 const at=prototype?prototype.pos:yard?prototypeYardCenter():kesselFerry;
 const offset=prototype?[-185+s.age*4,82,-210+s.age*6]:yard?[-510+s.age*13,230,-740+s.age*16]:[-180+s.age*4,55,215-s.age*4];
 const mix=smoothStep(clamp(s.age/1.6,0,1))*smoothStep(clamp((8-s.age)/1.6,0,1));
 return blendCamera(chase,lookAt(V.add(at,offset),at,.94),mix);
}
function kesselSector(){
 // The war graveyard, lane mouths and carrier use the same coordinates on return visits.
 const map={
 'Sigma-13':{'hole:Chugoku':[-1100,330,-5200],'hole:New Berlin':[28900,-600,46500]},
 'New Berlin':{'hole:Sigma-13':[-17000,460,-32500],'gate:Frankfurt':[34500,260,31800]},
 Frankfurt:{'gate:New Berlin':[-28200,400,-33700],'Mannheim Station':[-9800,300,-15200],Holstein:[5200,-1200,7600],'Bruchsal Base':[11700,620,6600],'hole:Hamburg':[22600,740,15100]}
 };
 for(const [key,pos] of Object.entries(map[p.system]||{})){const e=laneRoutePort(key);if(e)e.pos=pos.slice()}
 if(chartedEisenmark())placeEisenmark();
 if(chartedForge())placeForgeVale();
 if(chartedTidehaven())placeTidehaven();
 if(chartedVeil())placeVeilSystem();
 else if(p.system==='Sigma-13'){
  const rand=seeded('Ilex flotilla');
  for(let i=0;i<15;i++){
   const pos=V.add(kesselWreck,[(rand()-.5)*3450,(rand()-.5)*700,(rand()-.5)*4100]);
   add('kesselWreck','Gas-war hulk '+(i+1),pos,{r:22,scale:i%3===0?16:8,model:[36,33,34][i%3],yaw:rand()*6,roll:rand()*.9});
  }
 }
 if(p.system==='Frankfurt'){
  for(const [i,berth] of prototypeBerths().entries()){
   const center=berth.frame;
   if(chartedForge())add('kesselFrame','Slip cross girder '+(i+1),V.add(center,[0,-23,-79]),{forgeSlip:i+1,slipMember:'cross',r:79,scale:1,size:[9,12,154],yaw:Math.PI/2});
   for(const side of [-1,1]){
    add('kesselFrame','Fitting slip '+(i+1),V.add(center,[side*77,-22,0]),{forgeSlip:i+1,slipMember:'rail',r:105,scale:1,size:[12,18,205]});
    for(const z of [-72,72])add('kesselFrame','Slip service tower',V.add(center,[side*77,12,z]),{forgeSlip:i+1,slipMember:z<0?'aft':'tower',r:39,scale:1,size:[12,62,12]});
   }
  }
 }
 if(chartedForge()&&p.forgeRuinedSlips?.length)for(const e of world)if(p.forgeRuinedSlips.includes(e.forgeSlip))damageForgeGirder(e);
 if(p.system==='Hamburg'){const carrier=laneRoutePort('Battleship Night Ferry');if(carrier){placeKesselCarrier(carrier)}}
}
function kesselPortal(){if(chartedForge()&&expeditionLeg()==='kesselYard')return forgeEscapeHole();const name=kesselRoute[expeditionLeg()]?.portal;return name&&laneRoutePort(name)}
function kesselBerth(){
 if(expeditionState().phase!=='berth')return null;
 const name=kesselRoute[expeditionLeg()]?.berth;return name&&laneRoutePort(name);
}
function kesselLane(){
 const s=expeditionState(),route=chartedForge()&&s.leg==='kesselWater'&&s.route===1?'Mannheim Station → Mainz Storage Facility':kesselRoute[s.leg]?.lanes?.[s.route];
 if(s.leg==='kesselCapital'&&chartedEisenmark())return s.phase==='lane'?eisenmarkInboundRelay():null;
 return s.phase==='lane'&&route?escapeLane(route,s.section):null;
}
function exitKesselLane(){
 const s=expeditionState();
 if(s.forgeConvoy){
  s.section=0;s.route++;
  if(s.route===2)s.phase='approach';
  selectExpedition();save();return true;
 }
 if(s.eisenmarkApproach){clearEisenmarkApproach(s);return true}
 if(s.eisenmarkInspection){
  // Relay 46 releases inside the inspection wall. Drop the drive here
  // and let normal deceleration carry the ship off the lane. A pilot
  // holding formation still follows the leader through the check.
  if(flight.autoMode!=='formation'&&(s.eisenmarkInspection.hailed||dist(flight.pos,kesselPortal().pos)<7000))flight.throttle=0;
  s.eisenmarkInspection.rode=true;s.phase='inspect';selectExpedition();save();return true;
 }
 s.section++;
 if(!kesselLane()){s.section=0;s.route++;if(!kesselLane()){
  if(s.leg==='kesselPapers')kesselPhase('open');
  else kesselPhase('berth',...(s.leg==='kesselWater'?['newPort','wetFarewell']:['house']));
 }else if(s.leg==='kesselWater')queueExpedition('lockup')}
 selectExpedition();save();return true;
}
function kesselPhase(phase,...calls){
 const s=expeditionState();s.checkpoint=flight.pos.slice();queueExpedition(...calls);expeditionPhase(phase);
 if(s.leg==='kesselFerry'&&phase==='reveal'){
  const carrier=laneRoutePort(ferryName);if(carrier)soundAt('carrier-cloak',carrier.pos);
 }
}
function kesselAnchor(){
 const s=expeditionState();if(!s.origin){
  const port=s.tidalFlight?tidehavenSecret():laneRoutePort(kesselRoute[s.leg].start);
  s.origin=port.orbitalChart?berthFrame(port).exit:V.add(port.pos,[0,port.r+85,-110]);
 }
 return s.origin;
}
// A short-range shield breaker flies with a lance ship. The other two
// forward mounts and turret still draw from each system's local supply.
// Version this per encounter so continuing a fight cannot change a scan
// or put a different weapon on a half-destroyed mount.
function directoratePair(slot){
 const index=name=>U.guns.findIndex(g=>g.registry===name);
 const ion=index('Ionshear 4'),lance=index('Violet Lance 4');
 const gunLoadout=slot%2?[lance,ion,index('Longwatch Lance')]:[ion,ion,lance];
 return {gunIndex:gunLoadout[0],gunLoadout};
}
function kesselActor(role,name,model,pos,hull,options={}){
 if(p.mission.kesselLost?.includes(role))return;
 return expeditionActor(role,name,model,pos,hull,!!options.foe,{faction:options.foe?'Rheinland Military':'The Order',health:p.mission.expeditionHull?.[role]??hull,...options});
}
function kesselWing(prefix,name,n,center,foe,model=15){
 for(let i=0;i<n;i++)kesselActor(prefix+i,name+' '+(i+1),model,V.add(center,[(i%3-1)*145,55+i%2*85,130+i*85]),foe?185:430,{foe,passSlot:i,gunIndex:foe?6:8});
}
function kesselCapital(role,name,center,foe){
 return kesselActor(role,name,36,center,4200,{foe,faction:'Rheinland Military',capital:true,kesselCapital:true,blockadeFoe:foe,scale:35,r:84,gunIndex:reliefGunIndex(true)});
}
function kesselLocal(name,pos){return expeditionMark(name,pos)}
function kesselChannelFix(){
 const s=expeditionState(),points=yardChannel(s.phase),i=s.section;
 if(chartedForge())return world.find(e=>e.forgeBuoy===s.phase&&e.forgeMark===i);
 return kesselLocal((s.phase==='inbound'?'Survey mark ':'Escape mark ')+(i+1),points[i]);
}
function kesselMineField(){
 const s=expeditionState();const used=s.spentMines||[];
 for(const route of Object.keys(kesselChannels)){
  const points=yardChannel(route),clearance=chartedForge()?111:57;
  for(let i=0;i<points.length-1;i++){
   const a=points[i],b=points[i+1],side=V.unit(V.cross(V.sub(b,a),[0,1,0]));
   for(let j=0;j<7;j++)for(const sign of [-1,1]){
    const id=[route,i,j,sign].join('/');if(used.includes(id)||world.some(e=>e.kesselMine===id))continue;
    const pos=V.add(V.mix(a,b,(j+.5)/7),V.mul(side,sign*(clearance+5*Math.sin(i+j))));
    if(chartedForge()&&insideForgePassage(pos))continue;
    add('hazard','Perimeter mine',pos,{mission:true,kesselMine:id,hazardType:'minefield',r:6,scale:2,health:20,trigger:22,damage:38});
   }
  }
 }
}
function placeKesselCarrier(carrier){
 const tidal=chartedTidehaven();
 carrier.pos=(tidal?tidehavenCarrier:kesselFerry).slice();carrier.scale=tidal?83:43;carrier.r=tidal?188:88;carrier.yaw=tidal?tidehavenHeading:.63;
}
function makeKesselCarrier(){
 const carrier=campaignDockTarget({carrier:true,targetName:'Battleship Night Ferry'});placeKesselCarrier(carrier);carrier.gunIndex=reliefGunIndex(true);return carrier;
}
function buildKesselFlight(){
 const s=expeditionState(),leg=s.leg,phase=s.phase,start=kesselAnchor(),home=s.checkpoint||start;
 if(s.eisenmarkApproach?.deployed)buildEisenmarkWatch();
 if(s.eisenmarkInspection)buildEisenmarkInspection();
 if(s.forgeConvoy){
  // Existing saves may have a Go To order for the former point marker.
  // Restore its helm on the actual receiving port, preserving momentum.
  const helm=s.forgeConvoy.helm;
  if(helm?.mark==='Juniper Rest receiving approach'){
   delete helm.mark;helm.port='Holstein';
  }
  buildForgeGarrison();
 }
 if(['kesselDepart','kesselVeil'].includes(leg)){
  if(s.veilDeparture||leg==='kesselVeil'&&p.mission.veilCrossing)buildVeilWing(s);
  else{
  kesselActor('hasumi','Lord Hasumi',12,V.add(home,[-90,36,110]),860);
  kesselWing('serpent','Serpent escort',3,start,false,12);
  const lead=expeditionShip('serpent0');
  if(!p.reliefLeadLost&&lead)Object.assign(lead,{name:'Aki Noda · Silver lead',model:44,hullIndex:U.ships.findIndex(h=>h.model===44)});
  }
  if(s.veilFleet)buildVeilFleet(s);
  else if(leg==='kesselVeil'&&phase!=='start'){
   const hostile=['screen','withdraw'].includes(phase);
   for(let i=0;i<3;i++)kesselCapital('line'+i,'Directorate northern division '+(i+1),V.add(chartedVeil()?veilBattle:kesselFleet,[520+i*460,125,600+i*380]),hostile);
   if(phase!=='fleet')kesselWing('picket','Fleet screening wing',6,chartedVeil()?veilBattle:kesselFleet,hostile);
  }
 }
 if(['kesselPapers','kesselWater'].includes(leg)){
  kesselActor('marta','Marta Seifert · Tin Kettle',45,s.eisenmarkInspection?[51381,23,8912]:s.forgeConvoy?[-78800,0,50006]:V.add(home,[80,35,140]),870,{scale:5,r:15,turretIndex:U.guns.findIndex(g=>g.registry==='Pilot Light'),hullIndex:U.ships.findIndex(h=>h.model===45),faction:'Daumann Heavy Construction'});
  if(leg==='kesselPapers'&&!s.eisenmarkInspection)kesselCapital('inspector','IDS Salt Wren',V.add(chartOrigin(laneRoutePort('New Berlin')),[1450,250,-2300]),false);
 }
 if(['kesselRelief','kesselYard','kesselFerry'].includes(leg))kesselActor('otto','Otto von Kessel',15,s.tidalFlight?tidehavenOtto.slice():s.forgeSortie?[-751,-65,-42929]:V.add(home,[-95,55,135]),950);
 if(s.amberDefense)buildAmberDefense(s);
 else if(leg==='kesselRelief'&&['attack','reinforce'].includes(phase)){
  const base=laneRoutePort('Bruchsal Base');kesselWing('siege','Directorate base patrol',5,V.add(base.pos,[150,110,380]),true);
  if(phase==='reinforce')kesselWing('relief','Directorate reinforcement',4,V.add(base.pos,[-260,90,340]),true);
 }
 if(leg==='kesselYard'){
  if(s.forgeSortie)buildForgeWing(s);
  else{
   kesselActor('anja','Anja Reiss · Riveter',25,V.add(home,[65,40,100]),850);
   kesselWing('rebel','Amber Rest strike wing',3,start,false,25);
  }
  kesselMineField();
  if(s.forgeSortie)buildForgeGuard(s);
  else if(['attack','outbound','open'].includes(phase)){
   for(const [i,berth] of loadedPrototypeBerths()){
    const at=berth.hull;
    if(chartedForge())fitForgeCouplings(i,berth);
    kesselActor('prototype'+i,'Experimental battleship '+(i+1),39,at,3250,{foe:true,capital:true,kesselHull:true,r:71,scale:48,shield:420,yaw:berth.orientation?(berth.orientation[1]?Math.PI:0):.53,roll:berth.orientation?.[1]?Math.PI:0});
   }
   for(let i=0;i<2;i++)kesselCapital('guardShip'+i,'Directorate yard battleship '+(i+1),V.add(prototypeYardCenter(),[i?670:-735,110,i?410:180]),true);
   kesselWing('yardGuard','Shipyard defense wing',8,V.add(prototypeYardCenter(),[-170,120,-220]),true);
  }
 }
 if(s.tidalFlight)buildTidehavenFlight(s);
 else if(leg==='kesselFerry'&&['reveal','berth'].includes(phase)){
  makeKesselCarrier();kesselCapital('pursuit','Directorate pursuit cruiser',V.add(kesselFerry,[500,100,360]),true);
 }
 return kesselObjective();
}

function kesselTargets(prefix){return expeditionHostiles().filter(e=>e.expeditionRole.startsWith(prefix))}
function kesselNavFix(){
 const s=expeditionState();
 if(s.leg==='kesselVeil'){
  if(s.phase==='fleet')return kesselLocal('Northern division crossing',chartedVeil()?veilBattle:kesselFleet);
  if(s.phase==='withdraw')return kesselLocal('Gas tender approach',chartedVeil()?veilClearing:kesselBreak);
  if(s.phase==='wrecks')return kesselLocal('Old gas-war anchorage',chartedVeil()?veilGrave:kesselWreck);
 }
 if(s.leg==='kesselPapers')return kesselLocal('Tin Kettle inspection position',V.add(expeditionShip('inspector').pos,[-225,-35,120]));
 if(s.leg==='kesselRelief')return kesselLocal('Amber Rest distress transmission',V.add(laneRoutePort('Bruchsal Base').pos,[-200,150,-460]));
 if(s.leg==='kesselYard')return kesselLocal('Mine survey beacon',yardChannel('inbound')[0]);
 if(s.leg==='kesselFerry')return kesselLocal('Hasumi’s extraction coordinates',V.add(kesselFerry,[-650,170,-850]));
 return null;
}
function kesselObjective(){
 const s=expeditionState();
 if(s.phase==='lane')return kesselLane();
 if(s.phase==='open')return kesselPortal();
 if(s.phase==='berth')return kesselBerth();
 switch(s.leg){
  case 'kesselDepart':return s.veilDeparture?.formed?kesselPortal():expeditionShip('hasumi');
  case 'kesselVeil':return s.veilFleet?veilFightObjective(s):s.phase==='screen'?kesselTargets('picket')[0]||expeditionShip('hasumi'):s.phase==='start'?expeditionShip('hasumi'):kesselNavFix();
  case 'kesselCapital':return laneRoutePort('hole:Sigma-13');
  case 'kesselPapers':return s.phase==='start'?expeditionShip('marta'):s.eisenmarkInspection?kesselPortal():kesselNavFix();
  case 'kesselWater':return s.forgeConvoy&&s.phase==='approach'?laneRoutePort('Holstein'):expeditionShip('marta');
  case 'kesselRelief':if(s.amberDefense)return s.amberDefense.broken?nearest(expeditionHostiles(),flight.pos)||amberApproach():amberApproach();
   return s.phase==='start'?expeditionShip('otto'):kesselTargets('siege')[0]||kesselTargets('relief')[0]||kesselNavFix();
  case 'kesselYard':if(s.forgeSortie&&['start','survey'].includes(s.phase))return forgeSurveyFix();
   if(s.phase==='start')return expeditionShip('anja');
   if(s.phase==='inbound'||s.phase==='outbound')return kesselChannelFix();
   if(s.phase==='attack'&&s.forgeSortie?.firstSlip)return nearest(expeditionHostiles().filter(e=>!e.kesselHull))||expeditionShip('anja');
   if(s.phase==='attack'&&s.forgeSortie?.engagedHull){
    const engaged=expeditionShip(s.forgeSortie.engagedHull);
    if(engaged?.kesselHull)return engaged;
   }
   if(s.phase==='attack')return kesselTargets('prototype').sort((a,b)=>dist(flight.pos,a.pos)-dist(flight.pos,b.pos))[0]||expeditionShip('otto');
   return kesselNavFix();
  case 'kesselFerry':if(s.tidalFlight)return s.phase==='reveal'?laneRoutePort('Battleship Night Ferry'):s.phase==='trap'?expeditionShip('pursuit'):expeditionShip('otto');return kesselNavFix();
 }
}
function kesselHelmControl(){
 const s=p.mission?.expeditionState;
 if(!s||!step()?.kessel||p.port||p.mission.system!==p.system||mode!=='flight'||transit||warp||flight.sequence||flight.dockingWait)return;
 const r=s.veilDeparture||s.veilFleet||s.eisenmarkApproach||s.eisenmarkInspection||s.forgeConvoy||s.amberDefense||s.forgeSortie||s.tidalFlight,e=obj();
 if(!r||r.waiting||!e||e.dead)return;
 let key,label;
 if(s.forgeSortie){
  if(r.legacyStrike)return;
  if(s.phase==='attack'||s.phase==='outbound'){
   const pod=yardPodReadings().find(q=>q.ready);
   if(pod)return {label:'Tractor all · '+pod.name,action:'kesselhelm:KeyB/'+s.leg+'/'+s.phase+'/'+pod.name};
   const selected=pressRescueTarget();
   if(selected){
    if(selected.tractor||flight.auto===selected.id)return;
    return {label:'Approach '+selected.yardPatient,action:'kesselhelm:F2/'+s.leg+'/'+s.phase+'/'+selected.id};
   }
  }
  if(flight.auto===e.id)return;
  if(s.phase==='survey'&&flight.autoMode!=='formation'&&dist(flight.pos,e.pos)>=1950){key='F2';label='Approach staging light'}
  else if((s.phase==='inbound'&&flight.autoMode!=='formation')||(s.phase==='outbound'&&!r.exitSurveyed)){
   key='F2';label='Approach light '+(s.section+1);
  }else if(s.phase==='attack'&&!r.firstSlip&&e.kesselHull){key='F2';label='Track prototype'}
  else if(s.phase==='open'&&e===forgeEscapeHole()){key='F3';label='Cross to Tidehaven'}
  else return;
 }else if(s.tidalFlight){
  if(s.phase!=='berth'||e!==kesselBerth()||flight.auto===e.id&&flight.autoMode==='dock')return;
  key='F3';label='Land on Night Ferry';
 }else if(s.amberDefense){
  if(s.phase==='berth'&&e===kesselBerth()){key='F3';label='Dock at Amber Rest'}
  else if(!r.broken&&flight.autoMode!=='formation'){key='F2';label='Approach harbour'}
  else if(r.broken&&e.expeditionFoe){key='F2';label='Track '+DisplayNames.text(e.name)}
  else return;
  if(flight.auto===e.id)return;
 }else if(s.eisenmarkApproach){
  if(s.phase==='lane'&&e===eisenmarkInboundRelay())label='Take relay 50';
  else if(s.phase==='berth'&&e===kesselBerth())label='Land on Eisenmark';
  else return;
  if(flight.auto===e.id&&flight.autoMode==='dock')return;
  key='F3';
 }else if(s.forgeConvoy){
  if(s.phase==='lane'&&e===kesselLane()){key='F3';label=s.route?'Take second lane':'Take first lane'}
  else if(s.phase==='approach'&&!juniperArrivalReady(e)){key='F2';label='Approach landing ring'}
  else if(s.phase==='berth'&&e===kesselBerth()){key='F3';label='Land on Juniper Rest'}
  else return;
  if(flight.auto===e.id&&(s.phase!=='berth'||flight.autoMode==='dock')||flight.autoMode==='formation'&&s.phase!=='berth')return;
 }else if(s.eisenmarkInspection){
  if(s.phase==='lane'&&e===kesselLane()){key='F3';label='Take relay 40'}
  else if(s.phase==='inspect'&&!r.hailed&&e===kesselPortal()){key='F2';label='Approach inspection'}
  else if(s.phase==='open'&&e===kesselPortal()){key='F3';label='Cross to Forge Vale'}
  else return;
  if(flight.auto===e.id||flight.autoMode==='formation'&&s.phase!=='open')return;
 }else if(s.veilFleet&&r.engaged&&!r.recalled&&s.phase==='screen'){
  if(flight.auto===e.id)return;
  if(r.rejoin&&e===expeditionShip('hasumi')){key='F4';label='Rejoin Hasumi'}
  else if(r.recallAge==null&&e.veilPicket!=null&&canTrackContact(e)){
   key='F2';label='Track '+DisplayNames.text(e.name);
  }else return;
 }else if(e===kesselPortal()){
  key='F3';label=s.phase==='open'?'Cross to '+(s.veilDeparture?'Veil-13':'Eisenmark'):'Request crossing';
  if(flight.auto===e.id&&flight.autoMode==='dock')return;
  if(s.veilDeparture&&s.phase!=='open'&&flight.autoMode==='formation')return;
 }else if(s.veilDeparture&&!r.formed&&e===expeditionShip('hasumi')){
  key='F4';label='Join Hasumi';
  if(flight.auto===e.id&&flight.autoMode==='formation')return;
 }else if(s.veilFleet&&!r.engaged){
  if(waitingForVeilStrike(r))return;
  key='F2';label='Fly to the clearing';
  if(flight.auto===e.id||flight.autoMode==='formation')return;
 }else return;
 if(target()!==e){key='KeyN';label='Select '+DisplayNames.text(e.name)}
 return {label,action:'kesselhelm:'+key+'/'+s.leg+'/'+s.phase+'/'+e.id};
}
function kesselOrders(){
 const s=expeditionState(),e=kesselObjective();
 if(s.tidalFlight)return tidehavenOrders(s);
 if(s.forgeSortie){const orders=forgeSortieOrders(s);if(orders)return orders}
 if(s.amberDefense){
  if(s.phase==='berth')return ['Dock at Amber Rest (N → F3).','Meet Anja Reiss in the print room.'];
  if(s.amberDefense.broken)return ['Defend the harbour. Stay within 6 km of Otto.',amberLosses(s)+' of 10 down · N → F2 to track, fire to engage.'];
  return ['Fly to Amber Rest with Otto.',flight.autoMode==='formation'?'Stay in formation until Otto breaks away.':'N → F2 to approach the harbour. Stay within 6 km of Otto.'];
 }
 if(s.eisenmarkApproach)return eisenmarkOrders(s);
 if(s.forgeConvoy)return forgeConvoyOrders(s);
 if(s.eisenmarkInspection)return eisenmarkInspectionOrders(s);
 if(s.veilDeparture)return veilDepartureOrders(s);
 if(s.veilFleet)return veilFightOrders(s);
 const orders={start:step().text,lane:'Dock with the marked trade lane.',open:'Take the marked passage.',berth:'Dock at the cleared berth.',
  fleet:'Identify the northern division.',screen:'Cover the Serpents as they break contact.',withdraw:'Break contact and lead the flight toward the derelict gas tender.',wrecks:'Cross the irradiated war graveyard.',inspect:'Hold beside Tin Kettle while Marta gives her manifest.',
  approach:'Fly to the marked transmission.',attack:s.leg==='kesselYard'?'Destroy the experimental battleships.':'Defend Amber Rest against the first patrol.',
  reinforce:'Drive off the second flight.',survey:'Join the strike wing at the survey beacon.',inbound:'Follow the lights into the minefield.',outbound:'Leave the yard through the far channel.'};
 return [s.phase==='reveal'?'Hold outside the carrier’s gun line.':orders[s.phase],s.phase==='attack'&&s.leg==='kesselYard'?kesselTargets('prototype').length+' experimental ships at berth':e?.name||''];
}
function updateKesselFlight(dt){
 const s=expeditionState(),leg=s.leg,phase=s.phase;s.age+=dt;if(s.tidalFlight){updateTidehavenFlight(s,dt);return}if(s.forgeSortie){if(updateForgeApproach(s,dt))return;if(!s.forgeSortie.legacyStrike){updateForgeStrike(s,dt);return}}if(s.amberDefense){updateAmberDefense(s);return}if(s.forgeConvoy){updateForgeConvoy(s);return}if(s.eisenmarkInspection){updateEisenmarkInspection(s);return}if(s.eisenmarkApproach){updateEisenmarkApproach(s,dt);return}if(s.veilDeparture){updateVeilDeparture(s,dt);return}if(s.veilFleet){updateVeilFleet(s,dt);return}speakExpedition();
 const near=(e,r)=>e&&dist(e.pos,flight.pos)<r;
 if(leg==='kesselDepart'&&phase==='start'){
  queueExpedition('apart','change','path');
  if(near(expeditionShip('hasumi'),800)&&s.age>8)kesselPhase('open');
 }else if(leg==='kesselVeil'){
  if(phase==='start'&&s.age>4)kesselPhase('fleet');
  if(phase==='fleet'&&near(kesselObjective(),950)){
   for(const e of expeditionShips().filter(e=>e.expeditionRole.startsWith('line'))){e.kind='enemy';e.expeditionFoe=true;e.blockadeFoe=true}
   kesselPhase('screen','column',p.reliefLeadLost?'fallbackSpot':'spot');
  }
  if(phase==='screen'&&(s.age>96||kesselTargets('picket').length<=2)){
   kesselPhase('withdraw','run');
  }
  if(phase==='withdraw'&&near(kesselObjective(),650)){
   for(const e of expeditionHostiles()){e.kind='traffic';e.expeditionFoe=false;e.blockadeFoe=false}
   kesselPhase('wrecks','silence','grave');
  }
  if(phase==='wrecks'&&near(kesselObjective(),750))kesselPhase('open','border');
 }else if(leg==='kesselCapital'&&phase==='start')kesselPhase('lane');
 else if(leg==='kesselPapers'){
  if(phase==='start'&&near(expeditionShip('marta'),800))kesselPhase('approach','freight','bill');
  if(phase==='approach'&&near(kesselObjective(),360))kesselPhase('inspect','halt','bluff');
  if(phase==='inspect'){
   if(near(kesselObjective(),430)&&near(expeditionShip('marta'),680))s.inspected=(s.inspected||0)+dt;
   if(s.inspected>=18)kesselPhase('lane','release');
  }
 }else if(leg==='kesselWater'&&phase==='start'&&near(expeditionShip('marta'),900))kesselPhase('lane');
 else if(leg==='kesselRelief'){
  if(phase==='start'&&near(expeditionShip('otto'),800))kesselPhase('approach','records','yardHelp');
  if(phase==='approach'&&near(kesselNavFix(),850))kesselPhase('attack');
  if(phase==='attack'&&kesselTargets('siege').length<=2)kesselPhase('reinforce','secondWave');
  if(phase==='reinforce'&&!expeditionHostiles().length)kesselPhase('berth','welcome');
 }else if(leg==='kesselYard'){
  if(chartedForge())for(const role of s.lost)if(role.startsWith('prototype'))releaseForgeSocket(role,dt);
  if(phase==='start'&&near(expeditionShip('anja'),850))kesselPhase('survey','meters');
  if(phase==='survey'&&near(kesselObjective(),400)){s.section=0;kesselPhase('inbound','heat')}
  if((phase==='inbound'||phase==='outbound')&&near(kesselChannelFix(),130)){
   if(s.section+1<yardChannel(phase).length){s.section++;selectExpedition();save()}
   else if(phase==='inbound')kesselPhase('attack','hull','attack');
   else kesselPhase('open','jump');
  }
  if(phase==='attack'){
   const left=kesselTargets('prototype').length;
   if(s.age>18)queueExpedition('exit');
   if(dist(flight.pos,prototypeYardCenter())<1350)s.onTarget=(s.onTarget||0)+dt;
   if(!left||s.onTarget>=210){
    p.kesselShipTotal=loadedPrototypeBerths().length;p.kesselShipsDestroyed=p.kesselShipTotal-left;p.kesselAnjaLost=!expeditionShip('anja');p.kesselRearguard=left>0&&!p.kesselAnjaLost;s.section=0;
    queueExpedition(p.kesselAnjaLost?'noSignal':left?'stay':'allClear');
    kesselPhase('outbound','walk');
    log('Experimental yard · '+p.kesselShipsDestroyed+' of '+p.kesselShipTotal+' prototype hulls destroyed.');
   }
  }
 }else if(leg==='kesselFerry'){
  if(phase==='start'&&near(kesselNavFix(),850))kesselPhase('reveal','ferry');
  const pursuit=expeditionShip('pursuit');
  if(pursuit&&(phase==='berth'||phase==='reveal'&&s.age>=4))updateDefenseBattery(makeKesselCarrier(),pursuit,dt);
  if(phase==='reveal'&&s.age>=8)kesselPhase('berth');
 }
}
function kesselVictim(e){
 const s=expeditionState();if(s.forgeSortie&&e.forgeInterceptor!=null)return e.passSlot===1?expeditionShip('otto'):null;if(s.amberDefense)return amberVictim(e,s);if(s.veilFleet)return veilFoeTarget(e,s);
 if(s.forgeSortie&&!s.forgeSortie.legacyStrike&&!e.expeditionFoe)return s.phase==='attack'&&s.forgeSortie.pilots[e.expeditionRole]?.clear?forgeWingTarget(e):null;
 if(e.kesselHull||e.expeditionRole==='inspector')return null;
 if(!e.expeditionFoe)return expeditionHostiles().filter(q=>dist(e.pos,q.pos)<850).sort((a,b)=>dist(e.pos,a.pos)-dist(e.pos,b.pos))[0];
 if((e.passSlot??0)%3===0)return null;
 return expeditionShips().filter(q=>!q.expeditionFoe&&dist(e.pos,q.pos)<900).sort((a,b)=>dist(e.pos,a.pos)-dist(e.pos,b.pos))[0]||null;
}
function moveKesselShip(e,dt){
 const s=expeditionState();if(s.tidalFlight&&moveTidehavenShip(e,s,dt))return true;if(s.forgeSortie&&(moveForgeStrike(e,s,dt)||moveForgeWing(e,s,dt)||moveForgeGuard(e,s,dt)))return true;if(s.amberDefense)return moveAmberShip(e,s,dt);if(s.veilFleet)return moveVeilBattleShip(e,s,dt);
 if(e.veilSlot!=null&&s.veilDeparture)return moveVeilDeparture(e,s,dt);
 if(e.eisenmarkWatch){
  if(e.retaliating&&dist(e.pos,flight.pos)<2400)updateDefenseBattery(e,flight,dt);
  return true;
 }
 if(e.kesselHull)return true;
 if(e.kesselCapital){
  if(e.expeditionRole==='pursuit'){
   const s=expeditionState();if(s.phase==='berth'||s.age>=4)updateDefenseBattery(e,laneRoutePort('Battleship Night Ferry'),dt);
  }else if(e.expeditionFoe)updateDefenseBattery(e,kesselVictim(e)||flight,dt);
  return true;
 }
 if(e.expeditionRole.startsWith('picket')&&!e.expeditionFoe){
  const cruiser=expeditionShip('line'+(e.passSlot%3));if(cruiser)steerPatrol(e,V.add(cruiser.pos,[120,65,e.passSlot*90]),170,dt);return true;
 }
 if(e.expeditionRole==='anja'&&p.kesselRearguard){steerPatrol(e,prototypeYardCenter(),170,dt);return true}
 const withdraw=!e.expeditionFoe&&((e.expeditionRole==='otto'&&['outbound','open','reveal','berth'].includes(s.phase))||(s.leg==='kesselVeil'&&['withdraw','wrecks','open'].includes(s.phase)));
 if(e.expeditionFoe||!withdraw&&kesselVictim(e))return false;
 // Inside the right windscreen pillar at escort distance, clear of the coupling path.
 const i=e.passSlot??0,offset=e.expeditionRole==='marta'?[43,14,95]:e.expeditionRole==='otto'?[-95,40,100]:
  [(i%2?1:-1)*(95+40*i),35+i*14,-105-i*65];
 followWingSlot(e,dt,offset);return true;
}
function kesselCasualty(e){
 const s=expeditionState(),m=p.mission,role=e.expeditionRole;
 if(s.forgeSortie&&!s.forgeSortie.legacyStrike&&/^rebel[0-4]$/.test(role))releasePressPod(e);
 if(s.veilFleet&&e.veilSlot>=2)notify(e.name+' · strike ship lost');
 if(role==='marta'&&(s.eisenmarkInspection||s.forgeConvoy)&&s.inspectionCheckpoint){
  (s.eisenmarkInspection||s.forgeConvoy).failed=true;transit=null;flight.auto=null;flight.throttle=0;save();mode='dead';deathPage();return true;
 }
 if(!['hasumi','marta','otto'].includes(role)&&!(role==='anja'&&s.phase==='start')){
  (m.kesselLost??=[]).push(role);s.lost.push(role);delete s.ships[role];selectExpedition();save();return true;
 }
 world=world.filter(q=>!q.expeditionRole);bolts=[];transit=null;delete s.transit;
 const pos=s.checkpoint||kesselAnchor();flight.pos=V.add(pos,[-70,45,-90]);flight.vel=[0,0,0];flight.auto=null;flight.cruise=false;flight.charge=0;
 for(const q of ['marta','otto','anja','hasumi']){delete s.ships[q];if(m.expeditionHull)delete m.expeditionHull[q]}
 buildKesselFlight();selectExpedition();notify(e.name+' lost · convoy checkpoint restored');save();return true;
}

const slipFrameMeshes=new Map();
function slipFrameKey(e,compact=false){
 if(e.forgeSocket)return (e.ramOuter?'cylinder-':'rod-')+e.ramLength;
 return (e.forgeBroken?'wreck-':'girder-')+e.size.join('/')+'/'+e.r+(compact?'/far':'');
}
function kesselFrameMesh(e,compact=false){
 const key=slipFrameKey(e,compact);
 if(!slipFrameMeshes.has(key))slipFrameMeshes.set(key,e.forgeSocket?Landmarks.slipCoupling(e.ramLength,e.ramOuter,e.r):Landmarks.slipFrame(e.size,e.r,e.forgeBroken,compact));
 return slipFrameMeshes.get(key);
}
function kesselFrameContact(e,from,axis,limit=Infinity){
 const near=raySphere(from,axis,e.pos,e.r+3);
 if(near===null||near>limit)return null;
 return orientedMeshContact(kesselFrameMesh(e),e.pos,V.basis(e.yaw,e.pitch,e.roll),e.r,from,axis,limit);
}
function rememberKesselCalls(){
 const m=p.mission,calls=(m.expeditionCalls||[]).slice();
 if(kesselFlightTalk[m.kesselOnAir]?.[1]===radio?.line&&AudioDeck.isSpeaking())calls.unshift(m.kesselOnAir);
 for(const key of m.expeditionState?.amberDefense?.calls||[])if(!calls.includes(key))calls.push(key);
 m.kesselRecalled=calls.map(key=>'radio/'+key);m.expeditionCalls=[];delete m.kesselOnAir;
}
function kesselLog(){
 const copy=p.kesselAddress==='copy';
 const address=pressWatchLog()+veilFlightCard(false)+(p.kesselAddress?'<details class="section"><summary>Eisenmark · '+(copy?'Kade’s copy':'The folded address')+'</summary>'+
  '<p>'+(copy?'Kade kept the other copy. Hasumi heard him change the ribbon halfway through the six.':
    'Hasumi folded it so many times I can see daylight through the street name.')+
  ' Three rings meant he was still there. This time they spoke.</p>'+
  '<div class="address-pages">'+eisenmarkSlip(copy,false)+eisenmarkSlip(copy,true)+'</div></details>':'');
 if(!p.kesselPlans)return address;
 return address+'<section class="section"><h2>Amber Rest construction plans</h2><p>'+(
  p.kesselPlans==='Vigil'?'Hasumi received Anja’s signed copy aboard Night Ferry.':'Rook carries a signed copy of the drawings. Von Kessel has the originals.')+'</p>'+
  (Number.isInteger(p.kesselShipsDestroyed)?'<p>Yard report · '+p.kesselShipsDestroyed+' of '+(p.kesselShipTotal||3)+' prototypes destroyed.</p>':'')+'</section>';
}

const kesselVisitRoom={place:'Eisenmark landing market',title:'The families’ desk',art:'eisenmark-letter'};
function kesselVisit(){
 if(p.slot!=='classic'||p.chapter<10||p.system!=='New Berlin'||p.port!=='New Berlin')return null;
 if(!p.kesselLetterRead)return 'letter';
 return p.cargo[warClaim.name]>0&&!p.kesselClaimFiled?'claim':null;
}
function kesselVisitKeys(){
 const greeting=p.kesselReading==='stop'?['saw']:p.vahlSlateRead&&p.kesselReading==='yes'?['slate']: [];
 return kesselVisit()==='claim'?['ticket','carbonCopy','stamp']:[...greeting,'letter','pouch','answer'];
}
function showKesselVisit(){
 if(!kesselVisit())return;
 const keys=kesselVisitKeys(),key=keys[p.kesselVisitLine||0],last=key===keys.at(-1);
 if(key==='slate')return showEmilReply('kesselVisit',true);
 showPortDialogue('kesselVisit',vahlShot(key,true),kesselTalk[key],button(last?'Leave the stall':'Continue','kesselVisit:next','act primary'));
}
function advanceKesselVisit(){
 const visit=kesselVisit();if(!visit||lastPortTab!=='kesselVisit'||mode!=='station')return;
 p.kesselVisitLine=(p.kesselVisitLine||0)+1;
 if(p.kesselVisitLine<kesselVisitKeys().length){showKesselVisit();return}
 if(visit==='claim'){p.kesselClaimFiled=true;log('Eisenmark · the Vahls filed the Ilex’s passenger names at the families’ desk.')}
 else p.kesselLetterRead=true;
 delete p.kesselVisitLine;AudioDeck.stopVoice();stationPage('concourse');save();
}
