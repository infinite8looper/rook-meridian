'use strict';

const yardTalk={
 invitation:['Kade','Elias, I found someone who knows where the museum cases went. Get to Slate Landing in Hoshin. Take the stairs below arrivals. I’ll save you a seat.'],
 bowl:['Elias Rook','Cold noodles. Last time you ordered me dinner it was because you needed me to do something in a hurry.'],
 brass:['Kade','I’m sorry they’re cold. Have some of mine. Hasumi asked the governor’s office to return the museum case. They sent his request back with his own family seal stamped on it.'],
 law:['Kade','He could demand a hearing. They’d put his driver under oath first, then the woman who keeps his books. So I found another door. This is Onda. I’ve known him since we were children.'],
 glove:['Onda','Sumi Hara keeps the night gate at Quiet Landing. She issued me this pass twenty years ago. I punched out one morning and never punched back in.'],
 name:['Elias Rook','It says Lieutenant Onda on the flight roster. Nobody put a rank beside your name on that card.'],
 fired:['Onda','I loaded coils for the old fleet. When the new governor made our pilots sign away their right to strike, I took six of them out through that gate. Sumi kept the next watch talking. She still works there.'],
 ask:['Kade','Takase took the museum shipment. Without the Folio, Quill can’t tell anyone what people are dying for. What do the Serpents want from his ship?'],
 answer:['Onda','Takase, if he’s aboard. If he signed the order that emptied my district, I want him to answer for it where our families can hear him.'],
 choice:['Elias Rook','And the people still on shift when your fighters come in?'],
 warn:['Elias Rook','Give the night watch a signal before we fire. Somebody on that scaffolding has a family waiting up too.'],
 warnReply:['Onda','Two long flashes on the yard lamps. My sister used that for a pressure test. Even the apprentices know which side of the doors to stand on.'],
 roll:['Elias Rook','Have Sumi take the watch roll. Count every name across before she takes the bridge.'],
 rollReply:['Onda','She still keeps the roll on paper. A machine puts a time beside your name even if somebody else turns your key. Sumi insists on seeing your face.'],
 offer:['Onda','We have people inside the yard and three fighters outside it. Will you fly the other wing while they take the ship?'],
 returnSeat:['Kade','There’s your bowl. He had them keep the broth on the back burner.'],
 returnRoll:['Onda','Sumi called again. The roll is in her pocket. If somebody misses the bell, she’ll have a name to give me.'],
 returnLamp:['Onda','I got a reply from the scaffold. Two flashes back. My sister must have taught the new hands too.'],
 returnOffer:['Onda','The night office is still open. Can I give them your call sign?'],
 toast:['Kade','Finish the noodles. Once we launch, we’re flying with the Red Serpents in Jade space. I’d like a minute here before we do that.'],
 harbourCount:['Onda','Night shift, count yourselves through. Kaoru, have your number two listen for the beacon. I can’t hear much over the clouds.'],
 harbourFix:['Haruto Nishi','Got it. Four is holding by the old oxygen siding. I make the transport well beyond him, at the end of the pressure line.'],
 harbourOrder:['Onda','Put the transport on our scopes. Four stays put. His ship is the only way home for anyone left on that siding.'],
 harbourCargo:['Kade','The file Hasumi sent us lists a governor’s launch. That’s a freight transport out there. Does he really travel in one of those?'],
 harbourBunks:['Onda','His office takes over the forward cabins. The regular crew stays on the books and draws pay. Nobody sees a passenger list.'],
 harbourCase:['Kade','And the museum cases? How does a yard worker get close enough to read the seals?'],
 harbourPayroll:['Onda','Sumi still signs for everything that crosses the pressure bridge. She knew the case before she knew who owned it.'],
 harbourWorry:['Kade','My father used to say the first name on a delivery slip was the first one the police came looking for.'],
 harbourPencil:['Onda','That’s why she sent the original out with a pilot. The office got a copy with a coffee ring over her name.'],
 veilEdge:['Onda','Coming out of the cloud. I’ve got the Heron against the yard lights. Sumi, we made it.'],
 veilPort:['Kaoru Imai','Contacts lifting off the port side. Their hulls went dark together. Watch the gap between the cabins and the crane.'],
 veilNumbers:['Haruto Nishi','Eight transponders. Two more returns holding dead steady on either side of the ship. Those are gun platforms.'],
 veilKade:['Kade','Directorate fighters in a Jade yard. Somebody wanted that cargo more than they wanted to keep this border quiet.'],
 veilGuns:['Onda','Mark both platforms. Rook, get the watch clear. Break the guns before they cut through the pressure car.'],
 yardClock:['Sumi Hara','The outer bridge is losing pressure. I can hold the inner door for two minutes. After that the car stays on this side.'],
 yardGunReply:['Onda','One gun down. Hold the inner door, Sumi. We have a shot at the second one.'],
 yardSix:['Haruto Nishi','Six escorts struck off the board. The others are turning away. Kaoru, I can see our car against the bridge lights.'],
 yardHomeFlag:['Onda','I see the running lights change. The ship is ours. Get those last two clamps open.'],
 yardCarCall:['Sumi Hara','Pressure is equal. I’ve got hands on the release wheels. Give me a moment to clear the deck.'],
 launch:['Onda','Rook, take point to the Heartwater gate lane. Our contact is still loading cargo. She has the governor’s ship for one more watch.'],
 route:['Kade','The manifest calls it Glass Heron. There are thirty-six bunks in the crew section. That’s a lot of people to ask to change sides in one night.'],
 clerk:['Onda','They used to let me bring one of those manifests home to my boy. He liked the little stamps in all the different inks.'],
 clerkAnswer:['Kade','My father would have stopped you at the door. We weren’t even meant to know which ships he worked on.'],
 clerkBook:['Onda','They stopped letting me bring anything home the week they took the governor’s order. I should have asked why.'],
 sideRoad:['Kade','I can see the registry lights at the gate. Where are the people Sumi sent us?'],
 sideReply:['Onda','Out beyond the traffic lights. First one to spot us will be Kaoru. She worked that yard when I was still on the tram crew.'],
 serpentWatch:['Kaoru Imai','Night shift calling the tram conductor. You passed my window with your work light off. Everything all right?'],
 serpentAnswer:['Onda','All accounted for on my end. Did Sumi get word to the cabins?'],
 serpentRoster:['Kaoru Imai','Two acknowledgments and one knock on a pipe. It’s how we tell our people from somebody reading a list. Three ships here.'],
 serpentHole:['Onda','Take the old freight hole, Rook. Kaoru will keep the tail light on until the last one is through.'],
 serpentKade:['Kade','I see all three. No running lights on the gate side. Last time I saw anyone fly that close was my father’s ferry crew.'],
 serpentFormation:['Onda','That’s who taught half of us. Keep them on your near side.'],
 serpentClear:['Onda','We’re at the mouth. Take us through, Rook. Sumi’s people are still on the clock.'],
 detour:['Onda','Leave the gate to the other traffic. If those clerks put our names in their books, the Heron will be empty before we get there. I have a hole for you.'],
 wing:['Sumi Hara','Quiet Landing night office. All three Serpent pilots checked in on the old company frequency. I have their coats hanging here like they’re still on shift.'],
 numbers:['Elias Rook','Three. I thought I was meeting a squadron.'],
 reply:['Onda','One pilot for each coat. I keep their names off paperwork. They’ve had enough people promising to look after their names.'],
 intel:['Sumi Hara','The Heron is still in her cradle. Both batteries have crews aboard. I count six fighters on escort. My people are in the pressure tunnel underneath her.'],
 approach:['Kade','Stay in the vapor until the gantry lights line up. Once we cross the lip they’ll see every hot engine.'],
 show:['Onda','There she is. See the yellow access bridge under the forward hold? Keep your guns above it. Sumi’s crossing there.'],
 signal:['Sumi Hara','Two long flashes. I see the apprentices heading inside. Whoever remembered that signal, thank you.'],
 count:['Sumi Hara','Night roll is complete. Even found the lad who sleeps behind the radiator. Everybody on my sheet is across.'],
 guns:['Onda','The yard guns first. Port battery covers the pressure bridge, starboard covers the stern. Then clear the escort off our people.'],
 one:['Kade','One battery cold. The other one still has the whole centerline covered.'],
 bridge:['Sumi Hara','That’s both batteries. I’m on the bridge with a pilot, a fitter, and a man who brought his lunch. We’re working through the release circuit.'],
 escorts:['Onda','Take the remaining fighters. Hara gets the ship. Nobody fires into the docking cradle.'],
 free:['Sumi Hara','Bridge secure. Throwing the last shore breaker. I’m moving her out on the yard thrusters. Keep my stern clear.'],
 yardGuardOne:['Onda','One of their lights just went out. Kaoru, don’t follow it down. The other pilot is trying to pull you under the bridge.'],
 yardGuardTwo:['Onda','That’s two. I can see the yard again. Sumi, is the car still running? Give me a lamp if you can’t spare a hand.'],
 yardGuardThree:['Onda','Three down. I see the yellow lamp. Keep the next pair off that end of the bridge.'],
 yardWingOne:['Onda','We lost a Serpent. Sumi, leave that call sign on your roll until somebody searches the cockpit.'],
 yardWingTwo:['Onda','Another seat empty. I know who took those two out on their first shift. I’m meant to get them home.'],
 yardWingThree:['Onda','Three missing. Keep the yard frequency clear. If anybody can reach a hand set, I want to hear it.'],
 yardWingFour:['Onda','That was the last of the yard pilots. Keep their coats in the office, Sumi. I’ll take them to the families myself.'],
 heronHalf:['Sumi Hara','There’s a crack in the cargo deck. We’ve lost half our pressure compartments. I have a man checking the inner doors.'],
 heronLow:['Sumi Hara','Rook, my hull is opening behind the bridge. I can keep the nose pointed at the hole. I can’t take another pass like that.'],
 heronOutbound:['Onda','That was the last clamp. Sumi, take the ship past the end of the siding before you turn. The cranes don’t give you much headroom.'],
 heronManifest:['Onda','The watch change is still on the harbour books. We have until the day clerk notices the governor’s pilot never signed in.'],
 heronMarks:['Sumi Hara','Going past the siding now. My father used to put a chalk mark on the last post for the new helmsmen. It’s still there.'],
 heronGather:['Onda','Serpents, take your places off her quarters. Rook, fly alongside the wheelhouse. She has a long way to turn and one good thruster.'],
 aftContact:['Sumi Hara','Four hot tracks off the bow. They’re dropping their lights. I can see the first one through the glass up here.'],
 aftOrder:['Onda','Break away with me. Sumi, hold where you are. Keep them looking at the fighters until we can get you moving again.'],
 aftCover:['Kade','I have the ship on my side. Rook, the pair underneath are turning back toward her.'],
 aftClear:['Onda','Four gone. Sumi, take her on. Rook, come back alongside where she can see you. I’ll call the crossing from the mouth.'],
 aftPermission:['Onda','There’s the western hole. Our patrol is on the far side. I’m telling them to expect the governor’s paint and our voices.'],
 join:['Kade','Form up on Glass Heron. Sumi has the ship and its cargo. The governor’s escort will know which way we have to go.'],
 search:['Elias Rook','Have you found the governor? Or a small flat case, titanium, museum seal on the lid?'],
 sealed:['Sumi Hara','Three decks of sealed holds. I’d have to leave the bridge to open them. Can it wait until we have a floor under us?'],
 intercept:['Onda','Contacts coming out of the cloud beside the transport. Serpents, turn back with me. Keep their noses off the Heron.'],
 clear:['Sumi Hara','I can see the hole now. Come alongside, Rook. I’d rather take this thing across with a friendly ship in my window.'],
 spireHail:['Miki Ito','Transport with the gold crest, flash your port lamp. The last ship to wear that crest took my brother off this watch.'],
 spireName:['Onda','Miki, it’s Onda. His coat is still on the third peg. I said I would keep it for him.'],
 spireRecognize:['Miki Ito','I hear you, Lieutenant. Both batteries are safe. Tell your transport the porch light is on.'],
 spireEscort:['Onda','Sumi, give her three flashes. My father used to leave that light on all night when the fishing boats were out.'],
 spireCourse:['Kade','I have the light. Sumi, bring us in on the old freight course. Elias, take her port side.'],
 spireCase:['Kade','Onda, why put the crest on a working ship? Anyone who wanted the governor could see it coming for miles.'],
 spireDecoy:['Onda','My first posting was on his launch. His chair had a frayed cushion. On inspection days we carried a polished spare down to the empty launch beside us.'],
 spireSeal:['Kade','Then let’s open the case before we tell Hasumi we found his book. Did you actually see Takase go aboard?'],
 spireAnswer:['Onda','I saw the museum porters bring that case out under guard. I wanted that to mean he was there. That’s what I saw, Kade.'],
 spireLand:['Onda','Rook, you have the receiving doors. Set down when you’re ready. I’ll meet you by the hoist with the key.'],
 identify:['Sumi Hara','Home patrol has us painted. They see the governor’s crest on the hull. Onda, please answer them before they shoot our landing gear off.'],
 standDown:['Onda','Picket, this is Onda on my own set. The ship still has its old paint. The people on its bridge are ours. Send my name ahead.'],
 academy:['Elias Rook','You knew Onda before the Red Serpents? He kept looking at you as if you were going to finish his sentences.'],
 student:['Kade','He studied law on the night bus after his shift. We used to argue about who got to make the rules at a hearing. He thought everybody deserved a chair at the table. He still does.'],
 breach:['Sumi Hara','Rook, the little white lights below the pressure bridge. Masu and Iri are in escape pods. Can you pull them in? My tractor is still on shore power.'],
 bothSafe:['Sumi Hara','Masu and Iri answered roll call from your ship. I can hear Masu telling him how to set his seat back. Those two have shared a bench for eighteen years.'],
 masuSafe:['Sumi Hara','Masu made it. She asked me to keep calling Iri. I stayed on his frequency until the yard went out of range.'],
 iriSafe:['Sumi Hara','Iri is safe. Masu never answered my last call. Iri asked if he could come with me when I speak to her husband.'],
 namesLost:['Sumi Hara','Two of my bridge team didn’t come back. Masu and Iri. Write that in your report too, Lieutenant. I told their partners I would bring them news myself.'],
 home:['Onda','Brass Spire is inside the rock field. Sumi, blink your lights when you see the old receiving mast. They’ll know it’s us.'],
 berths:['Sumi Hara','One light for a working drive, two for a wounded pilot. Three means put the kettle on. I’ve waited years to give them three.'],
 open:['Kade','There’s the titanium case. Elias, hold the inspection light so I can see the seal.'],
 empty:['Elias Rook','Blue velvet. There’s a flat patch where the Folio lay. It even left a crease in the cloth.'],
 absent:['Onda','We searched every compartment. Takase never came aboard. We brought his furniture home.'],
 slip:['Sumi Hara','Wait. See that little triangle? I used to put those under a lid if I opened it during loading. Read the back.'],
 record:['Kade','A weight, an hour, and an outbound berth. Hasumi can read the private berth codes. Somebody left us a way to follow the book.'],
 rememberWarn:['Sumi Hara','One of the people who saw your warning lamp slipped that tag under the lid. She remembered who gave her time to get inside.'],
 rememberRoll:['Sumi Hara','Look at the initials. The apprentice from the night roll. He kept his copy of the weight and wrote it down when he could.'],
 request:['Onda','Let me have the night pass a little longer. I want to go downstairs and cross their names off my old list myself.'],
 choiceEnd:['Elias Rook','Where do you want the inspection slip to go?'],
 lend:['Elias Rook','Take it to Hasumi. He can use the original if anybody asks him to prove the signature.'],
 copy:['Kade','I’ll send him a rubbing of the berth code. There’s no reason to put a worker’s name in the governor’s filing cabinet.'],
 rest:['Onda','My people will follow that berth code. Take paying work while they look. When the scouts return, I’ll meet you here.'],
 bench:['Sumi Hara','Mind the wet paint. I’m putting the night shift back on this board. Everybody gets their own peg for a coat.'],
 homeBoth:['Sumi Hara','Masu’s got her elbow in a sling. She came in this morning to make sure I hung her peg higher than Iri’s. He moved it down again for her good arm.'],
 homeMasu:['Sumi Hara','Masu left Iri’s peg beside hers. She asked me not to give it to anybody this week. I can give her a week.'],
 homeIri:['Sumi Hara','Iri brought Masu’s coat to her husband. He’s coming for supper on Friday. He asked if the boy still takes two sugars in his tea.'],
 homeNeither:['Sumi Hara','I went to see both families. By the time I got to Iri’s, Masu’s husband was there already. He’d brought bread. I was glad of something to do with my hands.'],
 peg:['Elias Rook','The one on the end, with the bent nail. Who put that one up?'],
 bent:['Sumi Hara','My daughter. She was seven and insisted it was straight. Onda hung his coat there for years. Said if it held his coat, it was straight enough.'],
 writing:['Elias Rook','Will you put his name back on it?'],
 notice:['Sumi Hara','You’ve got flour on your sleeve. We baked after the roll. There was enough dough for one more loaf than anybody wanted to take home.'],
 emptyBench:['Sumi Hara','I told them he held the door. There’s still an empty place by the radio for Aki. Her people wanted to wait another watch before they went home.'],
 heldDoor:['Sumi Hara','I told them he held the door. His relief pilot stood up and said he always did that, even when he had both hands full. That got the first laugh.'],
 askedWhy:['Sumi Hara','I told them he asked after his father. A woman near the back gave me an envelope. She worked at the hearings. There’s a photograph in it that his family’s never seen.'],
 loaf:['Elias Rook','Do you want me to take the last loaf? I can put it in my galley.'],
 share:['Sumi Hara','Half of it. Sit down for five minutes and help me eat the other half.'],
 keptPeg:['Elias Rook','There’s something written on the back of the pass. That’s his bench number, isn’t it?'],
 afterPeg:['Sumi Hara','Yes. He put it there so a new hand could find him on the floor. I think I’ll leave the number there. We can still show a new hand where to go.'],
 unsigned:['Sumi Hara','I left the pencil on the shelf. He can write it himself when he’s ready to come back to work.'],
 punchPhoto:['Elias Rook','I pulled a time punch out of the wreck at Quiet Landing. Here, look at the fifth tooth in the scan. Somebody took a file to it.'],
 punchAnswer:['Sumi Hara','That was mine. My little girl was always sick on payday. With that tooth off I could clock in late after the clinic and still get the whole shift. I used it for half the yard.'],
 punchCopy:['Elias Rook','I’ll leave you the picture. If she ever asks where you went when the clinic doors closed, you can show her.'],
 next:['Onda','Rook, the scouts have come back to Brass Spire. I know where Takase took the Folio. Come to the station when you’re ready.']
};

const yardRooms={
 offer:{place:'Slate Landing Station',title:'The night shift',art:'slate-noodle-counter',button:'Join Kade at the noodle counter'},
 hold:{place:'Brass Spire Station',title:'The museum shipment',art:'brass-spire-hold',button:'Go down to the cargo hold'}
};
function atYardOffer(){return p.slot==='classic'&&p.chapter===7&&!p.mission&&!waitingForHasumi()&&p.system==='New Tokyo'&&p.port==='Shinagawa Station'}
function waitingForOnda(){return p.slot==='classic'&&p.chapter===8&&p.heronSecured&&belowDispatchRank(16)}
function returningToOnda(){return p.slot==='classic'&&p.chapter===8&&p.heronSecured&&!p.mission}
function atOndaMeeting(){return p.system==='Chugoku'&&p.port==='Kyoto Base'}
function plotOndaReturn(){
 p.ondaCourse=true;const path=systemPath(p.system,'Chugoku');learnPassagePath(path);
 p.knownSystems=[...new Set([...(p.knownSystems||[]),...path])];routeEnd=p.system==='Chugoku'?null:'Chugoku';
 const dest=routeTarget()||yardPort();if(dest)focusId=objectiveId=dest.id;notify('Onda is waiting at Brass Spire.');save();
}
function yardRoom(){
 if(atYardOffer())return 'offer';
 const st=step();return st?.yardRoom&&p.system===(st.system||currentDef().system)&&p.port===st.targetName?st.yardRoom:null;
}
const yardVisitRoom={place:'Brass Spire Station',title:'The coat pegs',art:'brass-spire-pegs'};
function yardVisit(){
 if(!p.heronSecured||!atOndaMeeting())return null;
 if(p.yardVisitType)return p.yardVisitType;
 if(!p.yardBenchVisited)return 'bench';
 if(p.ondaAccount&&!p.ondaWakeVisited&&p.yardVisitLine==null)return 'wake';
 return p.artifacts?.['quiet-landing-shore-punch']&&!p.yardPunchSeen?'punch':null;
}
function yardVisitKeys(){
 if(yardVisit()==='wake')return ['notice',p.ondaAccount==='hearing'?'askedWhy':p.reliefLeadLost?'emptyBench':'heldDoor','loaf','share'];
 if(yardVisit()==='punch')return ['punchPhoto','punchAnswer','punchCopy'];
 const saved=p.yardRescued||[],home=saved.length===2?'homeBoth':saved.includes('Masu')?'homeMasu':saved.includes('Iri')?'homeIri':'homeNeither';
 return ['bench',home,'peg','bent',p.ondaFell?'keptPeg':'writing',p.ondaFell?'afterPeg':'unsigned'];
}
function showYardVisit(){
 const visit=yardVisit();if(!visit)return;p.yardVisitType=visit;
 const keys=yardVisitKeys(),i=p.yardVisitLine||0;
 showPortDialogue('yardVisit',visit==='wake'?{...yardVisitRoom,title:'After the roll',art:'arch-empty-chair'}:yardVisitRoom,yardTalk[keys[i]],button(i===keys.length-1?'Return to the port':'Continue','yardVisit:next','act primary'));
}
function advanceYardVisit(){
 const visit=yardVisit();if(!visit||lastPortTab!=='yardVisit'||mode!=='station')return;
 const i=p.yardVisitLine||0;
 if(i+1<yardVisitKeys().length){p.yardVisitLine=i+1;showYardVisit();return}
 p[({bench:'yardBenchVisited',wake:'ondaWakeVisited',punch:'yardPunchSeen'})[visit]]=true;delete p.yardVisitLine;delete p.yardVisitType;
 AudioDeck.stopVoice();stationPage('concourse');save();
}
function yardLines(room){
 if(room==='offer'&&p.yardDeferred)return ['returnSeat',p.yardPromise==='roll'?'returnRoll':'returnLamp','returnOffer','toast'];
 if(room==='offer')return ['bowl','brass','law','glove','name','fired','ask','answer','choice',p.yardPromise||'warn',p.yardPromise==='roll'?'rollReply':'warnReply','offer','toast'];
 return [...(p.mission?.spireRecalled||[]),'academy','student','open','empty','absent','slip','record',p.yardPromise==='roll'?'rememberRoll':'rememberWarn',yardRollCall(),'request','choiceEnd',p.yardSlip||'lend','rest'];
}
const nightGatePass={type:'artifact',id:'onda-pass',name:'Onda’s night gate pass'};
const heronTag={type:'artifact',id:'heron-slip',name:'Glass Heron inspection slip'};
function heronTagFace(back){
 if(back)return ['18.6 kg · 05:48 · outbound A47','Check the signature'];
 return [p.yardPromise==='roll'?'Quiet Landing · initials in blue':'Quiet Landing · countersigned','Read the back'];
}
const gatePassFace=back=>back?['Six pencil marks · the last one apart','Read the clock stamp']:['Quiet Landing · last exit 06:12','Turn the pass over'];
const lastHoldReading=new WeakMap();
// Select the pose by the actual cue, including a deferred visit. A bookmark
// at index one can be Kade's first reply or Onda's answer on a later visit.
function slateCounterFrame(key){
 if(['bowl','brass','law','returnSeat','toast'].includes(key))return 'slate-noodle-counter';
 if(['glove','name','fired'].includes(key))return 'slate-night-pass';
 return 'slate-night-watch';
}
// Use the spoken cue, not the line number. The pilot can bring different
// approach recordings and two different witnesses into the hold.
function spireHoldFrame(key){
 if(key==='empty'||key==='absent')return 'brass-spire-velvet';
 if(['slip','record','rememberRoll','rememberWarn'].includes(key))return 'brass-spire-hold';
 if(['bothSafe','iriSafe','masuSafe','namesLost','request','choiceEnd','lend','copy','rest'].includes(key))return 'brass-spire-tally';
 return 'brass-spire-key';
}
function showYardRoom(fromWindow=false){
 const room=yardRoom();if(!room)return;
 const keys=yardLines(room),i=p.mission?.yardLine??p.yardBookmark??0,key=keys[i];
 const frame=room==='offer'?slateCounterFrame:spireHoldFrame;
 const d={...yardRooms[room],art:frame(key)};
 const next=keys.slice(i+1).find(k=>frame(k)!==d.art);
 if(next)Art.cache('art/'+frame(next)+'.webp');
 // The window leaves the current recording playing. Going straight from
 // arrivals to the gallery, however, must still play the first line.
 const resume=fromWindow&&room==='hold'&&lastHoldReading.get(p.mission)===i;
 if(room==='hold')lastHoldReading.set(p.mission,i);
 const act=(label,id,primary=false)=>button(label,'yard:'+id,primary?'act primary':'act');
 let actions=act(i+1===keys.length?'Return to the port':'Continue','next',true);
 if(key==='choice')actions=act('Warn the scaffold crews','warn',true)+act('Check the night roll','roll');
 if(key==='offer'||key==='returnOffer')actions=act('Fly with the Serpents','sign',true)+act('Finish business here','later');
 if(key==='open')actions=act('Lift the lid','next',true);
 if(key==='absent')actions=act('Check under the lid','next',true);
 if(key==='choiceEnd')actions=act('Send Hasumi the original','lend',true)+act('Send only the berth code','copy');
 if(key==='rememberRoll'||key==='rememberWarn')p.heronSignerKnown=true;
 if(room==='hold'&&(key==='slip'||key==='record')){
  const back=p.mission.inspectionBack??(key==='record'),[label,turn]=heronTagFace(back);
  if(back)p.heronTagRead=true;
  recordObservation('artifact',heronTag.id,heronTag.name,'Sumi Hara · Glass Heron cargo hold');
  showPortDialogue('yard',d,yardTalk[key],act(turn,'tag')+actions,resume?null:0,undefined,
    {entry:heronTag,label,heading:back?Math.PI+.08:.08});
  return;
 }
 if(room==='hold'){
  const windowAction=chartedBrassSpire()?button('Look out over the freight quay','dock:spireWindow-quay','act'):'';
  if(i<p.mission.spireRecalled?.length)
   return showApproachRecording('yard',d,yardTalk[key],i,p.mission.spireRecalled.length,resume?null:0,windowAction);
  actions+=windowAction;
 }
 if(key==='fired'){
  const [label,turn]=gatePassFace(p.yardPassBack);
  recordObservation('artifact',nightGatePass.id,nightGatePass.name,'Onda · Slate Landing noodle counter');
  showPortDialogue('yard',d,yardTalk[key],act(turn,'turn')+actions,0,undefined,
    {entry:nightGatePass,label,heading:p.yardPassBack?Math.PI+.08:.08});
  return;
 }
 showPortDialogue('yard',d,yardTalk[key],actions,resume?null:0);
}
function yardRoomAction(action){
 const room=yardRoom();if(!room||lastPortTab!=='yard'||mode!=='station')return;
 const m=p.mission,keys=yardLines(room),i=m?.yardLine??p.yardBookmark??0,key=keys[i];
 if(room==='hold'&&(key==='slip'||key==='record')){
  if(action==='tag'){
   m.inspectionBack=!(m.inspectionBack??(key==='record'));
   if(m.inspectionBack)p.heronTagRead=true;
   const [label,turn]=heronTagFace(m.inspectionBack);
   turnFieldObject(m.inspectionBack,label,'yard:tag',turn);
   save();return;
  }
  if(action==='next'){delete m.inspectionBack;if(key==='record')releaseDocket()}
 }
 if(key==='fired'&&action==='turn'){
  p.yardPassBack=!p.yardPassBack;
  if(p.yardPassBack)p.ondaMarks=true;
  const [label,turn]=gatePassFace(p.yardPassBack);
  turnFieldObject(p.yardPassBack,label,'yard:turn',turn);
  save();return;
 }
 if(key==='fired'&&action==='next'){delete p.yardPassBack;releaseDocket()}
 if(key==='offer'||key==='returnOffer'){
  if(action==='later'){p.yardDeferred=true;p.yardBookmark=0;log('Slate Landing · Onda will hold the night watch open. Return to the noodle counter when ready.');AudioDeck.stopVoice();stationPage('concourse');save();return}
  if(action==='sign'&&!m)startMission('story',7,{signed:true});return;
 }
 if(key==='choice'){if(!['warn','roll'].includes(action))return;p.yardPromise=action}
 else if(key==='choiceEnd'){if(!['lend','copy'].includes(action))return;p.yardSlip=action}
 else if(action!=='next')return;
 if(i+1<keys.length){if(m)m.yardLine=i+1;else p.yardBookmark=i+1;showYardRoom();return}
 delete m.yardLine;if(room==='offer')delete p.yardDeferred;AudioDeck.stopVoice();
 if(room==='hold'){
  p.yardRescued=(m.yardPatients||[]).filter(worker=>worker.state==='aboard').map(worker=>worker.name);
  p.heronSecured=true;p.rank=Math.max(15,p.rank||1);p.yardWorth=pilotWorth()+(m.legacyReward??currentDef().reward)-(m.balancePaid||0);
  log('Brass Spire · Glass Heron arrived. '+(p.yardSlip==='lend'?'Hasumi has the signed inspection slip.':'The worker kept the signed slip. Hasumi has the berth code.'));
  if(!m.spireSettlement){changeReputation('Blood Dragons',25,'Brought Glass Heron home');changeReputation('Kusari Naval Forces',-30,'Quiet Landing raid')}
 }
 progressStage();stationPage('concourse');save();
}
function heronHoldBrief(){
 const m=p.mission;
 if(lastPortTab!=='yard')return 'Concourse → Go down to the cargo hold. '+(m.yardLine?'Rejoin Kade and Sumi.':'Check the museum case with Kade.');
 const key=yardLines('hold')[m.yardLine||0];
 if(key==='slip'||key==='record')return (m.inspectionBack??(key==='record'))?
  'Note the outbound berth on the inspection slip. Check the signature or continue.':
  'Read the back of the inspection slip for a lead on the Folio.';
 if(key==='choiceEnd')return 'Send Hasumi the signed slip as proof, or send just the berth code to protect the worker’s name.';
 if(key==='lend'||key==='copy'||key==='rest')return 'Finish the debrief. Onda will explain where to meet him after the search.';
 if(['rememberRoll','rememberWarn','bothSafe','masuSafe','iriSafe','namesLost','request'].includes(key))
  return 'Check the night shift’s roll with Sumi before deciding who gets the slip.';
 return 'Open the museum case with Kade and check for the Meridian Folio.';
}
function slateOfferBrief(){
 const key=yardLines('offer')[p.mission?.yardLine??p.yardBookmark??0];
 if(key==='toast')return 'Return to the port after the toast. Launch to join Onda.';
 if(lastPortTab!=='yard')return 'Concourse → Join Kade at the noodle counter below arrivals.';
 if(key==='fired')return p.yardPassBack?'Read the six pencil marks. Turn back to the clock stamp or continue.':'Turn over Onda’s gate pass to inspect the marks, or continue his account.';
 if(key==='choice')return 'Choose how to protect the night shift. Warn the scaffold crews or check the roll.';
 if(key==='offer'||key==='returnOffer')return 'Fly with the Serpents to reach the governor’s transport, or return to this counter later.';
 if(['warn','warnReply','roll','rollReply','returnLamp','returnRoll'].includes(key))return 'Hear how Onda will get the workers clear before deciding whether to fly.';
 return 'Hear why Hasumi needs Onda’s help to reach the museum shipment.';
}
function slateRouteObjective(){
 const e=obj();
 return e&&!e.dead&&e===(routeTarget()||invitedPort())?e:null;
}
function slateHelmControl(){
 if(!p?.yardCourse||p.slot!=='classic'||p.chapter!==7||p.mission||!p.metHasumi||p.port||mode!=='flight'||
    transit||warp||flight.sequence||flight.dockingWait||flight.autoMode==='formation'||routeEnd&&routeEnd!=='New Tokyo')return;
 const e=slateRouteObjective();
 if(!e||flight.auto===e.id&&flight.autoMode==='dock'||e.kind==='lane'&&laneOffline(e))return;
 const select=target()!==e,key=select?'KeyN':'F3';
 const what=e.kind==='lane'?'relay':e.name==='Shinagawa Station'?'Slate Landing':'crossing';
 const label=select?'Select '+what:e.kind==='lane'?'Join lane':e.name==='Shinagawa Station'?'Dock at Slate Landing':'Take crossing';
 return {label,action:'slatehelm:'+key+'/'+p.system+'/'+e.id};
}
function slateHelm(key){
 if(slateHelmControl()?.action==='slatehelm:'+key)keyFlight(key.split('/')[0],{});
}
function plotYardInvitation(){
 const continuing=p.yardCourse&&p.yardRoute?.includes(p.system);
 p.yardCourse=true;const path=systemPath(p.system,'New Tokyo');learnPassagePath(path);
 if(!continuing){p.yardRoute=path;p.yardLaneLegs={};plotHoshinLanes()}
 p.knownSystems=[...new Set([...(p.knownSystems||[]),...path])];routeEnd=p.system==='New Tokyo'?null:'New Tokyo';
 const dest=routeTarget()||laneRoutePort('Shinagawa Station');if(dest)focusId=objectiveId=dest.id;notify('Meet Kade at Slate Landing Station in Hoshin.');save();
}
function sendYardInvitation(){
 if(p.slot!=='classic'||p.mission||radio?.time>0)return;
 const key=p.chapter===7&&p.metHasumi&&!waitingForHasumi()&&!p.yardCalled?'invitation':p.chapter===8&&p.heronSecured&&!waitingForOnda()&&!p.ondaCalled?'next':null;
 if(!key)return;
 if(key==='next'&&p.brassSpireSurvey&&!p.ondaCourse)plotOndaReturn();
 if(key==='invitation'&&p.hoshinSurvey&&!p.yardCourse)plotYardInvitation();
 p[key==='next'?'ondaCalled':'yardCalled']=true;const [who,line]=yardTalk[key];say(line,who,1);log(who+' · '+line);save();
}

function yardApproachLane(){
 if(!p.yardCourse||p.mission||routeEnd&&routeEnd!=='New Tokyo')return null;
 if(p.system==='Kyushu'&&p.yardCoastRoute)return gridRing(p.yardCoastRoute[p.yardLaneLegs?.Kyushu||0]);
 if(p.system==='New Tokyo'&&p.hoshinSurvey){
  const route=p.yardHoshinRoute||(p.yardRoute?.at(-2)==='Kyushu'?hoshinInbound:[]);
  return gridRing(route[p.yardLaneLegs?.[p.system]||0]);
 }
 const route=p.system==='Kyushu'&&p.yardRoute?.includes('New Tokyo')?'Kyushu → gate:New Tokyo':p.system==='New Tokyo'&&p.yardRoute?.at(-2)==='Kyushu'?'gate:Kyushu → Shinagawa Station':null;
 return route?escapeLane(route,p.yardLaneLegs?.[p.system]||0):null;
}
function exitYardApproach(e,arrived){
 if(!e||e!==yardApproachLane())return false;
 // Sharing the entrance does not mean a local course or a formation
 // delivered us to the planned end. Recompute from the actual release.
 const planned=arrived&&yardLaneExit(e);
 if(planned&&arrived!==planned){
  plotHoshinLanes();
  objectiveId=(routeTarget()||invitedPort())?.id;
  save();return false;
 }
 (p.yardLaneLegs??={})[p.system]=(p.yardLaneLegs[p.system]||0)+1;
 // A player-plotted detour may share this relay. Keep the local helm in charge.
 if(flight.localCourse){objectiveId=(routeTarget()||invitedPort())?.id;save();return false}
 const next=routeTarget()||invitedPort();
 if(next){
  if(target()===obj()||target()===e)focusId=next.id;
  objectiveId=next.id;
 }
 save();return true;
}
const yardLayout={
 Kyushu:{'gate:New Tokyo':[41200,620,-21700]},
 'New Tokyo':{'gate:Kyushu':[-36900,490,-28600],'Shinagawa Station':[-5400,370,6100],'gate:Honshu':[32100,430,27000],'hole:Honshu':[43900,800,8500]},
 Honshu:{'hole:New Tokyo':[-34500,720,-20100],'Yukawa Shipyard':[20300,480,18400],'hole:Chugoku':[-7400,650,41200]},
 Chugoku:{'hole:Honshu':[25400,390,-28600],'Kyoto Base':[-6700,780,17800]}
};
const yardScoutFix=[-20600,610,-9700],yardCloudLip=[11900,640,13200],yardRally=[-2600,490,34500];
function yardAssemblyPoint(){
 // Stop alongside the waiting patrol, leaving the three ships room to turn.
 // The fix remains stationary when they form up behind Onda.
 if(p.mission?.expeditionState?.serpentFlight)return V.add(serpentWatchPositions[1],[0,60,240]);
 return p.hoshinSurvey?[62399,0,-2021]:[36500,550,18500];
}
function yardSector(){
 if(p.system==='Kyushu'&&p.azureSurvey)return;
 if(p.system==='New Tokyo'&&p.hoshinSurvey){placeHoshinSurvey();return}
 if(chartedHeartwater()){placeHeartwaterSurvey();return}
 if(chartedBrassSpire()){placeBrassSpire();return}
 for(const [name,pos] of Object.entries(yardLayout[p.system]||{})){const e=laneRoutePort(name);if(e)e.pos=pos.slice()}
 const yard=p.system==='Honshu'&&laneRoutePort('Yukawa Shipyard');if(yard){yard.yardGantry=true;yard.scale=45;yard.r=6.15*yard.scale}
}
function yardLane(){const s=expeditionState();if(s.serpentFlight)return s.serpentFlight.marked&&!s.serpentFlight.pilotOut?gridRing([serpentGateLine,0]):null;return s.leg==='yardOutbound'&&s.phase==='start'?escapeLane('Shinagawa Station → gate:Honshu',s.section):null}
function yardPortal(){const leg=expeditionLeg();return leg==='yardOutbound'?expeditionPortal('hole','Honshu'):leg==='yardConvoy'?expeditionPortal('hole','Chugoku'):null}
function yardShip(role){return expeditionShip(role)}
function yardPort(){return laneRoutePort('Kyoto Base')}
function yardBerth(){if(chartedHeartwater())return heronCradle.slice();return V.add(laneRoutePort('Yukawa Shipyard').pos,[196,8,8])}
function yardOrigin(){
 const s=expeditionState();if(s.origin)return s.origin;
 const e=({yardOutbound:()=>laneRoutePort('Shinagawa Station'),yardRaid:()=>expeditionPortal('hole','New Tokyo'),yardConvoy:()=>laneRoutePort('Yukawa Shipyard'),yardHome:()=>expeditionPortal('hole','Honshu')})[s.leg]();
 return s.origin=dist(flight.pos,e.pos)<2200?flight.pos.slice():V.add(e.pos,[0,100,230]);
}
function yardActor(role,name,model,pos,hull,opts={}){
 const m=p.mission,enemy=!!opts.foe;if(m.yardLost?.includes(role))return;
 const prior=m.yardDeparture?.[role];
 if(role==='heron')opts={cargo:{Gold:22,Diamonds:9,'Consumer Goods':28},...opts};
 return expeditionActor(role,name,model,prior?.pos||pos,hull,enemy,{faction:enemy?'Kusari Naval Forces':'Blood Dragons',health:m.expeditionHull?.[role]??hull,...(['yardRaid','yardHome'].includes(expeditionLeg())&&m.serpentShields?.[role]!=null?{shield:m.serpentShields[role]}:{}),...prior,...opts});
}
function yardFighters(prefix,count,center){
 for(let i=0;i<count;i++)yardActor(prefix+i,'Jade Fleet '+(prefix==='pursuit'?'pursuit ':'yard escort ')+(i+1),i%3===0?12:11,V.add(center,[(i%3-1)*225,70+(i%2)*95,-160-i*53]),prefix==='pursuit'?195:155,{foe:true,passSlot:i,gunIndex:7});
}
function yardCrew(center,withWing){
 yardActor('onda','Lieutenant Onda',12,V.add(center,[90,42,110]),670);
 yardActor('kade','Nami Kade',6,V.add(center,[-80,30,-65]),690);
 const at=expeditionLeg()==='yardOutbound'?yardAssemblyPoint():center;
 if(expeditionState().serpentFlight){
  for(const [i,pos] of serpentWatchPositions.entries())yardActor('serpent'+i,i?'Serpent '+(i+1):'Kaoru Imai · Serpent One',11,pos.slice(),345,{passSlot:i});
  return;
 }
 if(withWing)for(let i=0;i<3;i++)yardActor('serpent'+i,(expeditionState().heartwaterFlight||expeditionState().heronEscort||expeditionState().spireArrival)?['Kaoru Imai · Serpent One','Haruto Nishi · Serpent Two','Serpent Three'][i]:'Serpent '+(i+1),11,V.add(at,[(i-1)*135,60,-150-i*35]),345,{passSlot:i});
}
function buildYardFlight(){
 const s=expeditionState(),leg=s.leg,origin=yardOrigin();
 yardCrew(origin,leg!=='yardOutbound'||['join','open'].includes(s.phase));
 if(leg==='yardRaid'){
  const berth=yardBerth();yardActor('heron','Glass Heron',43,berth,1320,{r:29,scale:9,thrust:0,hullIndex:U.ships.findIndex(h=>h.model===43)});
  if(s.heartwaterFlight)buildHeartwaterGuard(s);
  else if(['watch','assault','board','release'].includes(s.phase)){
   for(let i=0;i<2;i++)yardActor('battery'+i,(i?'Starboard':'Port')+' yard battery',35,V.add(berth,[i?320:-310,95,i?125:-140]),685,
    {foe:true,structure:true,capital:true,blockadeFoe:true,yardBattery:true,scale:12,r:24,gunIndex:reliefGunIndex(true)});
   yardFighters('escort',6,V.add(berth,[0,115,-310]));
  }
 }else if(leg==='yardConvoy'||leg==='yardHome'){
  yardActor('heron','Glass Heron',43,V.add(origin,[40,60,-210]),1320,{r:29,scale:9,hullIndex:U.ships.findIndex(h=>h.model===43)});
  if(s.heronEscort)buildHeronPursuit(s);
  else if(leg==='yardConvoy'&&s.phase==='intercept')yardFighters('pursuit',6,V.add(s.contact,[130,65,300]));
  if(s.spireArrival){
   yardActor('patrol','Miki Ito · Brass Spire watch',12,spirePicket.slice(),570);
   stageSpireWatch(s);
  }
  else if(leg==='yardHome'&&['start','clearance'].includes(s.phase))yardActor('patrol','Brass Spire picket',12,V.add(origin,[320,60,-440]),570);
 }
 spawnYardPods();return yardObjective();
}
function yardObjective(){
 const s=expeditionState(),phase=s.phase;
 if(s.serpentFlight)return serpentObjective(s);
 if(s.spireArrival)return s.spireArrival.permit?yardPort():s.spireArrival.inbound?yardShip('heron'):yardShip('patrol');
 if(s.heronEscort)return heronEscortObjective(s);
 if(s.heartwaterFlight&&phase!=='watch')return heartwaterObjective(s);
 if(phase==='open')return yardPortal();
 switch(s.leg){
 case 'yardOutbound':return phase==='start'?yardLane():phase==='assembly'?expeditionMark('Serpent assembly point',yardAssemblyPoint()):yardShip('onda');
 case 'yardRaid':
  if(phase==='start')return expeditionMark('Night watch listening post',yardScoutFix);
  if(phase==='cover')return expeditionMark('Edge of the shipyard cloud',yardCloudLip);
  if(phase==='watch'){
   if(s.heartwaterFlight)return watchContact(s);
   const roll=p.yardPromise==='roll';
   return world.find(e=>e.yardWatch&&!e.dead)||add('beacon',roll?'Night watch time clock':'Scaffold warning lamps',V.add(yardBerth(),roll?[-104,50,107]:[32,96,-91]),{mission:true,yardWatch:true,r:10,scale:3});
  }
  if(phase==='approach')return expeditionMark('Open gantry approach',V.add(yardBerth(),[-550,80,-480]));
  return expeditionHostiles().find(e=>e.yardBattery)||expeditionHostiles()[0]||yardShip('heron');
 case 'yardConvoy':return phase==='intercept'?expeditionHostiles()[0]||yardShip('heron'):yardShip('heron');
 case 'yardHome':return phase==='clearance'?yardShip('patrol'):phase==='berth'?yardPort():yardShip('heron');
 }
}
function yardOrders(){
 if(expeditionState().spireArrival)return spireOrders(expeditionState());
 if(expeditionState().serpentFlight)return serpentGuide(expeditionState()).orders;
 if(expeditionState().heronEscort)return heronEscortOrders(expeditionState());
 if(expeditionState().heartwaterFlight)return heartwaterOrders(expeditionState());
 const s=expeditionState(),orders={
  yardOutbound:{start:'Take the gate lane with Onda.',assembly:'Leave the gate and rendezvous with the Serpent pilots.',join:'Wait for the wing to check in.',open:'Take the unregistered Heartwater jump hole.'},
  yardRaid:{start:'Meet the yard scout at the listening post.',cover:'Cross the nebula to the gantry sightline.',approach:'Close on the yard through open space.',watch:p.yardPromise==='roll'?'Scan the night watch clock (O within 650 m).':'Signal the scaffold lamps (O within 650 m).',assault:'Destroy both yard batteries and cover the pressure tunnel.',board:'Protect the boarding team and clear the fighter escorts.',release:'Stand by as Glass Heron clears the cradle.'},
  yardConvoy:{start:'Form up on Glass Heron and stay with her.',escort:'Escort the transport to the outer cloud.',intercept:'Drive off the pursuing Jade Fleet fighters.',rejoin:'Return to Glass Heron’s wing.',run:'Stay with Glass Heron to the jump hole.',open:'Take the western jump hole with the transport.'},
  yardHome:{start:'Accompany Glass Heron to the home patrol.',clearance:'Wait for Onda to identify the transport.',inbound:'Escort Glass Heron through the rock field.',berth:'Approach Brass Spire with the transport.'}};
 const patients=(p.mission.yardPatients||[]).filter(worker=>worker.state==='adrift');
 const rescue=patients.length?' · Tractor (B) · '+patients.map(w=>w.name+' '+Math.ceil(w.oxygen)+'s').join(' / '):'';
 const heron=yardShip('heron');return [orders[s.leg][s.phase],heron?'Glass Heron · hull '+Math.ceil(100*heron.health/heron.maxHealth)+'%'+rescue:yardObjective()?.name||'Stay with your wing'];
}
function yardNear(e,range){return e&&dist(flight.pos,e.pos)<range}
function yardEscortFix(){
 const s=expeditionState();
 if(s.leg==='yardHome')return s.phase==='start'||s.phase==='clearance'?V.add(yardOrigin(),[-2300,45,2100]):V.add(yardPort().pos,[150,100,-230]);
 if(s.phase==='escort'||s.phase==='intercept')return heartwaterRally();
 return V.add(yardPortal().pos,[120,55,-175]);
}
function yardCheckpoint(phase){
 const s=expeditionState();s.checkpoint=flight.pos.slice();expeditionPhase(phase);
}
function signalYardWatch(e){
 if(!e.yardWatch||expeditionLeg()!=='yardRaid'||expeditionState().phase!=='watch')return false;
 if(dist(flight.pos,e.pos)>650){notify('Night watch receiver · close to 650 m');return false}
 if(expeditionState().heartwaterFlight)return operateWatch(expeditionState(),e);
 sound('scan');e.dead=true;p.mission.yardWatchConfirmed=true;
 queueExpedition(p.yardPromise==='roll'?'count':'signal','guns');yardCheckpoint('assault');return true;
}
function yardRollCall(){
 const rescued=(p.mission?.yardPatients||[]).filter(worker=>worker.state==='aboard').map(worker=>worker.name);
 return rescued.length===2?'bothSafe':rescued.includes('Masu')?'masuSafe':rescued.includes('Iri')?'iriSafe':'namesLost';
}
const yardDepartureRange=2400;
function yardRescueMargin(heron){
 return yardDepartureRange-dist(heron.pos,yardBerth());
}
function yardRescueTargets(s){
 if(!(s.heartwaterFlight||s.heronEscort)||!p.mission?.yardPatients)return [];
 return world.filter(e=>e.yardTow&&!e.dead&&!e.tractor&&inTractorRange(e)&&tractorRoom(e));
}
function yardPodReadings(){
 return (p.mission?.yardPatients||[]).filter(w=>w.state==='adrift').map(w=>{
  const pod=world.find(e=>!e.dead&&e.yardPatient===w.name),beam=pod?.tractor;
  const tow=!beam?'':beam.haul==null?'locking':'tow '+Math.floor(100*(1-beam.haul))+'%';
  return {name:w.name,air:Math.ceil(w.oxygen),tow,ready:!!pod&&!beam&&inTractorRange(pod),
   meters:pod?Math.ceil(dist(tractorOrigin(),pod.pos)):null};
 });
}
function yardPodOrders(){
 const pods=yardPodReadings();
 const lines=pods.map(w=>w.name+' '+w.air+'s'+(w.tow?' · '+w.tow:''));
 return (pods.some(w=>!w.tow)?'Tractor (B) · ':'')+lines.join(' / ');
}
function openYardPods(){
 if(p.mission.yardPatients)return;
 p.mission.yardPatients=[
  {name:'Masu',pos:V.add(yardBerth(),[85,65,-68]),vel:[1.6,.3,-.9],oxygen:135,state:'adrift'},
  {name:'Iri',pos:V.add(yardBerth(),[165,25,140]),vel:[-.5,.4,1.8],oxygen:155,state:'adrift'}
 ];
 if(expeditionState().heartwaterFlight)queueFlightOrders(expeditionState().heartwaterFlight,'breach','yardGunReply');else queueExpedition('breach');
 spawnYardPods();save();
}
function spawnYardPods(){
 const press=p.system==='Frankfurt'&&p.mission?.expeditionState?.leg==='kesselYard';
 if(!press&&p.system!=='Honshu')return;
 for(const w of p.mission?.yardPatients||[]){
  if(!!press!==(w.pressSlot!=null))continue;
  if(w.state!=='adrift'||world.some(e=>e.yardPatient===w.name&&!e.dead))continue;
  const name=press?pressFlightNames[w.pressSlot]:w.name;
  const pod=add('salvage',name+' · escape pod',w.pos.slice(),{yardPatient:w.name,rescuePod:true,mission:true,r:4,scale:2.6,
    yardTow:press||p.mission.yardRevision>=2,vel:w.vel.slice(),boatSpin:w.spin??0});
  if(pod.yardTow)restoreTractorPull(pod,w.pull);
 }
}
function rememberYardPods(){
 for(const w of p.mission.yardPatients){
  if(w.state!=='adrift')continue;
  const e=world.find(o=>o.yardTow&&o.yardPatient===w.name&&!o.dead);
  if(!e)continue;
  w.pos=e.pos.slice();
  if(e.tractor)w.pull={...e.tractor};else delete w.pull;
 }
}
function updateYardPods(dt,departed){
 let changed=false;
 for(const w of p.mission.yardPatients||[]){
  if(w.state!=='adrift')continue;
  const pod=world.find(e=>!e.dead&&e.yardPatient===w.name);
  w.oxygen-=dt;
  // The beam integrates the part of the frame before first contact and
  // the part spent hauling. Only free pods still need a drift step here.
  if(pod?.tractor?.haul!=null)w.pos=pod.pos.slice();
  else w.pos=V.add(w.pos,V.mul(w.vel,dt));
  w.spin=(w.spin||0)+dt;
  if(pod){pod.pos=w.pos.slice();pod.boatSpin=w.spin}
  // Capture lock and release once, after both air clocks advance. The
  // next autosave may otherwise be the crew member arriving on board.
  if((pod?.tractor?.haul!=null)!==(w.pull?.haul!=null))changed=true;
  if(departed&&pod?.tractor?.haul==null||w.oxygen<=0){
   w.state='lost';delete w.pull;
   if(pod){pod.dead=true;delete pod.tractor;flight.tractorTargets?.delete(pod)}
   notify(w.name+' · transponder signal lost');changed=true;
  }
 }
 if(changed)save();
}
function recoverYardPatient(e,elapsed=0){
 const w=p.mission?.yardPatients?.find(w=>w.name===e.yardPatient);
 if(!w||w.state!=='adrift'||w.oxygen<=elapsed||e.dead||!yardNear(e,fieldRange(e)))return false;
 w.state='aboard';delete w.pull;
 if(!e.yardTow)tractorEffect(e);
 sound('tractor');e.dead=true;
 if(w.pressSlot!=null)log('Forge Vale · '+pressFlightNames[w.pressSlot]+' aboard. I marked the time on Anja’s copy.');
 else{flight.auto=null;log('Quiet Landing · '+w.name+' recovered from the pressure bridge.')}
 notify(w.name+' · safe aboard');save();return true;
}
const yardBoardTime=18,yardBridgeTime=4,yardReleaseShotTime=13;
function heronCameraActive(){
 const s=p?.mission?.expeditionState;
 return !!(s?.leg==='yardRaid'&&s.phase==='release'&&s.age<yardReleaseShotTime&&!s.manualCamera&&p.system==='Honshu'&&yardShip('heron'));
}
function heronCamera(chase){
 const s=expeditionState(),heron=yardShip('heron'),berth=yardBerth();
 // Ride alongside the departing ship. Start level with the ventral
 // couplings and ease above the bow as the last crane slips past.
 const rise=smoothStep(clamp((s.age-2)/9,0,1));
 const eye=V.add(heron.pos,[60+rise*32,-6+rise*31,28-74*rise]);
 const aim=V.add(heron.pos,[-3,-4+rise*5,-2+rise*6]);
 return blendCamera(chase,lookAt(eye,aim,.82),smoothStep(clamp(s.age/1.5,0,1))*smoothStep(clamp((yardReleaseShotTime-s.age)/1.5,0,1)));
}
function leaveYardCradle(){
 const m=p.mission;m.yardDeparture={};
 for(const e of expeditionShips().filter(q=>!q.expeditionFoe))m.yardDeparture[e.expeditionRole]={pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,health:e.health,shield:e.shield};
 finishExpeditionLeg();delete m.yardDeparture;save();
}
function updateYardFlight(dt){
 const s=expeditionState(),phase=s.phase,leg=s.leg;s.age+=dt;speakExpedition();
 if(s.spireArrival){updateSpireArrival(s,dt);return}
 if(s.serpentFlight){updateSerpentFlight(s);return}
 const near=(point,range)=>dist(flight.pos,point)<range,heron=yardShip('heron');
 if(leg==='yardRaid'||leg==='yardConvoy')updateYardPods(dt,leg==='yardConvoy'&&heron&&yardRescueMargin(heron)<0);
 if(s.heronEscort){updateHeronConvoy(s);return}
 if(s.heartwaterFlight){updateHeartwaterRaid(s,dt);return}
 if(leg==='yardOutbound'){
  if(phase==='start')queueExpedition('launch','route');
  if(phase==='assembly'&&near(yardAssemblyPoint(),800)){queueExpedition('wing','numbers','reply');yardCheckpoint('join')}
  if(phase==='join'&&s.age>=10)expeditionPhase('open');
 }else if(leg==='yardRaid'){
  if(phase==='start'&&near(yardScoutFix,800)){queueExpedition('intel','approach');yardCheckpoint('cover')}
  if(phase==='cover'&&near(yardCloudLip,850)){queueExpedition('show');yardCheckpoint('approach')}
  if(phase==='approach'&&yardNear(yardObjective(),850)){yardCheckpoint('watch')}
  if(phase==='assault'){
   const survivors=expeditionHostiles().filter(e=>e.yardBattery);
   if(survivors.length<2)openYardPods();
   if(survivors.length===1)queueExpedition('one');
   if(!survivors.length){queueExpedition('bridge','escorts');yardCheckpoint('board')}
  }
  if(phase==='board'&&s.age>=yardBoardTime&&!expeditionHostiles().length){queueExpedition('free');yardCheckpoint('release')}
  if(phase==='release'&&s.age>=yardReleaseShotTime&&heron&&dist(heron.pos,yardBerth())>365)leaveYardCradle();
 }else if(leg==='yardConvoy'){
  if(phase==='start'){queueExpedition('join');if(yardNear(heron,350))yardCheckpoint('escort')}
  if(phase==='escort'){
   queueExpedition('search','sealed');
   if(dist(heron.pos,heartwaterRally())<650){s.contact=heron.pos.slice();queueExpedition('intercept');yardCheckpoint('intercept')}
  }
  if(phase==='intercept'&&!expeditionHostiles().length){queueExpedition('clear');yardCheckpoint('rejoin')}
  if(phase==='rejoin'&&yardNear(heron,360))yardCheckpoint('run');
  if(phase==='run'&&dist(heron.pos,yardEscortFix())<190&&yardNear(heron,700))yardCheckpoint('open');
 }else if(leg==='yardHome'){
  if(phase==='start'&&dist(heron.pos,yardEscortFix())<230&&yardNear(heron,850)){queueExpedition('identify','standDown');yardCheckpoint('clearance')}
  if(phase==='clearance'&&s.age>12){queueExpedition('home','berths');yardCheckpoint('inbound')}
  if(phase==='inbound'&&dist(heron.pos,yardEscortFix())<350&&yardNear(heron,900))yardCheckpoint('berth');
  if(phase==='berth'&&yardNear(yardPort(),yardPort().r+600))finishExpeditionLeg();
 }
}
function moveYardShip(e,dt){
 const s=expeditionState(),role=e.expeditionRole;
 if(s.serpentFlight&&moveSerpentPilot(e,s,dt))return true;
 if(s.spireArrival&&moveSpireWing(e,s,dt))return true;
 if(s.heronEscort&&moveHeronConvoy(e,s,dt))return true;
 if(s.heartwaterFlight&&moveHeartwaterGuard(e,s,dt))return true;
 if(e.yardBattery){const victim=yardShip('onda');if(victim)updateDefenseBattery(e,dist(e.pos,flight.pos)<dist(e.pos,victim.pos)?flight:victim,dt);return true}
 if(role==='heron'){
  if(s.leg==='yardRaid'){
   if(s.phase!=='release'||s.age<=yardBridgeTime){e.vel=[0,0,0];e.thrust=0}
   else{
    const moving=s.age-yardBridgeTime;
    e.thrust=smoothStep(clamp(moving/1.3,0,1))*(.55+.65*Math.exp(-((moving-1.4)**2)));
    steerPatrol(e,V.add(yardBerth(),[0,50,520]),48*smoothStep(clamp(moving/2,0,1)),Math.min(dt,moving));
   }
   return true;
  }
  const sailing=['escort','run','inbound'].includes(s.phase)||s.leg==='yardHome'&&s.phase==='start';
  if(sailing&&yardNear(e,1900))steerPatrol(e,yardEscortFix(),s.leg==='yardHome'?240:225,dt);else e.vel=[0,0,0];
  return true;
 }
 if(role==='patrol'){if(s.phase==='clearance'){const h=yardShip('heron');steerPatrol(e,V.add(h.pos,[140,50,110]),280,dt)}else e.vel=[0,0,0];return true}
 if(e.expeditionFoe||expeditionVictim(e))return false;
 const slot=role==='onda'?[88,38,105]:role==='kade'?[-70,35,-65]:[(Number(role.slice(-1))-1)*125,75,-190];
 followWingSlot(e,dt,slot);return true;
}
function yardCasualty(e){
 const s=expeditionState(),m=p.mission,role=e.expeditionRole;
 if(s.heartwaterCheckpoint&&['onda','kade','heron'].includes(role)){
  retryExpeditionFlight('heartwaterCheckpoint');notify(e.name+' lost · night watch checkpoint restored');return true;
 }
 if((s.heartwaterFlight||s.heronEscort)&&(role==='yardScout'||role.startsWith('serpent'))){
  const loss=(m.yardWingLosses??=[]);
  if(!loss.includes(role)){
   loss.push(role);
   const call=['yardWingOne','yardWingTwo','yardWingThree','yardWingFour'][loss.length-1];
   if(call)queueFlightOrders(s.heartwaterFlight||s.heronEscort,call);
  }
 }
 if(role==='yardScout'){s.lost.push(role);delete s.ships[role];selectExpedition();save();return true}
 if(s.serpentCheckpoint&&(['onda','kade','serpent1'].includes(role)||role==='serpent0'&&!s.serpentFlight.heard.includes('serpentRoster'))){
  retryExpeditionFlight('serpentCheckpoint');notify(e.name+' lost · night watch restored at Slate Landing');return true;
 }
 if(role.startsWith('serpent')||role==='patrol'){(m.yardLost??=[]).push(role);s.lost.push(role);delete s.ships[role];selectExpedition();save();return true}
 const anchor=s.checkpoint||yardOrigin();world=world.filter(q=>!q.expeditionRole);bolts=[];transit=null;delete s.transit;
 s.ships={};s.age=0;const reset=s.phase==='intercept'?'pursuit':s.phase==='assault'?'battery':null;
 if(reset)s.lost=s.lost.filter(r=>!r.startsWith(reset));
 flight.pos=V.add(anchor,[40,95,-155]);flight.vel=[0,0,0];flight.auto=null;flight.cruise=false;flight.charge=0;
 if(m.expeditionHull)delete m.expeditionHull[role];
 buildYardFlight();
 for(const [i,ally] of expeditionShips().filter(q=>!q.expeditionFoe&&q.expeditionRole!=='heron'&&q.expeditionRole!=='patrol').entries())ally.pos=V.add(flight.pos,[70*i-100,60,95]);
 const heron=yardShip('heron');if(heron&&s.leg!=='yardRaid')heron.pos=V.add(anchor,[-100,45,85]);
 selectExpedition();save();notify(e.name+' lost · regrouped at the last convoy fix');return true;
}

function visitYardHardware(e,r,rot){
 if(e.shipyardHub){
  r.mesh('quiet-night-office',Landmarks.quietLandingHub,e.pos,e.scale,rot);
  e={...e,pos:yardWorksCenter(e,rot)};
 }
 r.mesh('quiet-landing-gantry',Landmarks.quietLandingYard,e.pos,e.scale,rot,9);
 const s=p.mission?.expeditionState,active=s?.leg==='yardRaid'&&p.system==='Honshu';
 const retracted=p.heronSecured?1:active&&s.phase==='release'?smoothStep(clamp(s.age/yardBridgeTime,0,1)):s?.leg==='yardConvoy'?1:0;
 // As the crew boards, operators roll the loaded blocks inboard along the rails.
 const boardTravel=yardBoardTime-3;
 const seconds=active&&s.phase==='board'?clamp(s.age-3,0,boardTravel):active&&s.phase==='release'?boardTravel+s.age:0;
 const stowed=p.heronSecured||s?.leg==='yardConvoy';
 const travel=.82*(stowed?1:smoothStep(clamp(seconds/(boardTravel+yardBridgeTime),0,1)));
 const wheelAxes=V.basis(0,0,travel/.027).map(v=>mountToWorld(v,[0,0,0],rot,1));
 for(const z of [-2.6,0,2.6]){
  const trolley=mountToWorld([4.66-travel,0,z],e.pos,rot,e.scale);
  r.mesh('yard-travelling-hoist',Landmarks.yardHoist,trolley,e.scale,rot);
  for(const x of [-.156,.156])for(const side of [-1,1]){
   const hub=mountToWorld([x,2.1305,side*.19],trolley,rot,e.scale);
   r.mesh('yard-hoist-wheel',Landmarks.yardHoistWheel,hub,e.scale,wheelAxes);
  }
 }
 // The 45 m modules telescope just short of the Glasswing's port skin.
 // The outer pair of magnets lets go last, before the engines engage.
 const berthScale=e.scale/45;
 r.mesh('yard-cradle-bed',Landmarks.yardCradleBed,mountToWorld([3.9,0,0],e.pos,rot,e.scale),berthScale,rot);
 for(const z of [-7.57,15.11])for(const x of [190.87,201.13]){
  const drop=active&&s.phase!=='release'?0:active?smoothStep(clamp((s.age-(x>196?1.7:1.1))/2.1,0,1)):1;
  const pad=mountToWorld([x,3.86-6.25*drop,z],e.pos,rot,berthScale);
  r.mesh('yard-cradle-ram',Landmarks.yardCradleRam,pad,berthScale,rot);
 }
 for(let i=0;i<4;i++){
  const overlap=i*.864*(1-retracted);
  r.mesh('yard-pressure-bridge',Landmarks.yardGangway,mountToWorld([1.07+overlap,.13,.28],e.pos,rot,e.scale),e.scale,rot);
 }
 if(active&&['watch','assault','board','release'].includes(s.phase)){
  const q=s.phase==='release'?1-retracted:s.phase==='board'?smoothStep(clamp(s.age/13,0,1)):0;
  const cart=mountToWorld([1.1+q*2.81,.24,.28],e.pos,rot,e.scale),axes=[V.mul(rot[2],-1),rot[1],rot[0]];
  drawTransferCart(r,cart,axes,2.8,q*2.81*e.scale);
  r.mesh('yard-transfer-cabin',Landmarks.yardTransferCabin,cart,2.8,axes);
  return mountToWorld([0,2.32,-.35],cart,axes,2.8);
 }
}
function drawYardGantry(e,r,rot,t){
 const carLamp=visitYardHardware(e,r,rot);
 if(e.shipyardHub)e={...e,pos:yardWorksCenter(e,rot)};
 if(!r.cam||dist(e.pos,r.cam.eye)<1800){
  const light=(x,y,z,color,size)=>r.glow(mountToWorld([x,y,z],e.pos,rot,e.scale),color,size);
  for(const z of [-2.6,0,2.6]){
   const pulse=.5+.5*Math.cos(t*2.9+z);
   light(4.025,-.244,z,'#ff9728',2.5);
   for(const j of [0,3,6])light(1.14+j*.54,2.604,z,'#ff3c23',1.4+3.3*pulse**6);
   for(const x of [.50,1.88,3.26])light(x,-.606,z+.115,'#40c8ce',2.4);
  }
  for(const z of [-2.6,0])for(let i=0;i<4;i++)light(.965,1.845,z+.15+(2*i+1)*2.3/8,'#ffb361',2.94);
  for(let i=0;i<6;i++)light(.741,.512,-2.8+1.12*i+.343,'#ffbb6b',2.4);
 }
 if(carLamp){
  r.glow(carLamp,'#ffae54',1.3);
  const s=p.mission.expeditionState;
  drawWatchHardware(r,e,rot,s);
  if(!s.heartwaterFlight&&p.yardPromise==='warn'&&s.phase==='assault'&&s.age<12&&s.age%6<4)for(const z of [-2.6,0,2.6])r.glow(mountToWorld([4.66,1.12,z],e.pos,rot,e.scale),'#ffdc97',5.7);
 }
 for(let i=0;i<4;i++)r.glow(mountToWorld([-.4,.58,-2.7+i*1.8],e.pos,rot,e.scale),'#9ddcd4',1.6+.2*Math.sin(t+i));
}
