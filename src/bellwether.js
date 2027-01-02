'use strict';

const bellTalk={
 lane:['Denny Hollis','Follow the old ore lane past the racecourse. We never could keep all the rock clear of the coils. If you see daylight through the next ring, stay on that line.'],
 coat:['Elias Rook','If I get him home, Denny, will you let anybody else win a race this year?'],
 invitation:['Denny Hollis','Come back and find out, Elias. Your glass is still on the board.'],
 lead:['Orla Pike','Stranger on the ore lane, stay between the lamps. The miners who laid that field left the firing circuits live when they quit. We use the gap round the tip.'],
 demand:['Directorate examiner','Mining station, this is the Directorate. You have a passenger called Rowan Quill. Put him in a launch and bring him out to the gunboat.'],
 refuseBoarding:['Orla Pike','We have six people on the outside shift. Take that ship off the pressure doors. You can send a message through the union office like everyone else.'],
 openFire:['Directorate examiner','You have had your opportunity, forewoman. Gunnery, take the doors first.'],
 losses:['Rowan Quill','Before we go inside, could I have a pencil? There are families at Bellwether owed letters in my own hand. I want to get the names right.'],
 mayday:['Orla Pike','Bellwether to all ships. There’s a gunboat coming across our pressure doors. If anyone on that lane has a gun, I’ll buy you a berth for the night.'],
 help:['Elias Rook','Rook to Bellwether. I’ve got the gunboat and the fighters on my scope. Coming across to help.'],
 watchOne:['Orla Pike','Number two lock, keep your receiver open. One of our lights just went out.'],
 watchTwo:['Orla Pike','Two of the watch are down. Get the stretcher crew off the apron and into the inner lock.'],
 watchThree:['Orla Pike','There’s one watch ship left up there. Give them room to turn, Rook.'],
 watchGone:['Orla Pike','Bellwether calling the mine watch. Anybody on that frequency, come back to me.'],
 heavyOne:['Orla Pike','Saw him go. The other three are still on my board.'],
 heavyTwo:['Orla Pike','Two fighters left. I can see them crossing the hoist from here.'],
 heavyThree:['Orla Pike','One fighter still flying. Watch the dark side of the rock.'],
 gunGone:['Orla Pike','The gunboat’s broken up. Shift six, you can get clear of the pressure doors.'],
 dock:['Orla Pike','That’s the last of them. The doors still seal. You can bring your ship inside, stranger. Someone down here wants a look at you.'],
 greet:['Orla Pike','Keep both hands out where the shift can see them. We watched what you did for us up there. That’s why you’re standing on this side of the pressure door.'],
 question:['Rowan Quill','I watched you cross the mine field. Before we go any further, who told you to look for me here?'],
 answer:['Elias Rook','Mara Senet. She’s on Greyhaven. She asked me to bring you back.'],
 challenge:['Rowan Quill','Mara has no idea where I am. Yesterday a very polite pair came by with an introduction. This morning we had a gunboat. Orla, show him the outer lock.'],
 stayed:['Orla Pike','We’ve opened that door for people who didn’t have a boarding pass before. I’d be a good deal happier if you had something better than a name.'],
 stop:['Elias Rook','Wait. The stone Mara shipped to the university. The one somebody switched for river gravel. She has it back.'],
 receipt:['Elias Rook','Haven’s lift receipt ties the package to the apron. Mara can give you the handwriting on the waybill, right down to the bad date.'],
 print:['Elias Rook','Mara pressed a print against it under a lamp. There’s a correction on the third line that wasn’t cut by the same hand.'],
 ask:['Rowan Quill','Where is it? You didn’t come through our mine field with that thing loose in your coat, did you?'],
 safe:['Elias Rook','It’s with Mara. What she can read gives bearings. What she can’t is the reason I’m standing here.'],
 agree:['Rowan Quill','Then I’d better come. On one condition. I take my transport and the people who kept me alive here. There’s an instrument aboard I spent half my twenties building. It can’t be replaced.'],
 sure:['Orla Pike','Your berth at Greyhaven had better have a wide door. That old tub’ll have to breathe in. I’ll put a fighter on either wing.'],
 rendezvous:['Rowan Quill','Rook, I’m in the armored survey transport. You’ll see us on the far side of the ore loader. Come alongside before we start.'],
 phase:['Rowan Quill','The Greyhaven hole comes into alignment every few hours. It’s steady just now. I’ve sent the fix. You lead, and we’ll bring the instruments behind you.'],
 oil:['Orla Pike','That right-hand gauge jumps when the heater cuts in, Doctor. Give it a tap. I meant to show you before we left.'],
 siege:['Rowan Quill','I’ve lost cruise drive. They’ve got a gunboat across our course. The pumps are turning but we’re not going anywhere.'],
 screen:['Orla Pike','There’s your disruptor ship, Rook. I’ll take the fighters off the transport. Give that gunboat something else to think about.'],
 firstInterceptor:['Orla Pike','There goes one. Watch the transport’s belly, Rook. That’s where his partner will come in.'],
 driveReport:['Rowan Quill','Rook, the helm answers again. I can hold a turn if you need to bring them across my bow.'],
 splitGuard:['Orla Pike','Two and Three, stay with the Long Measure. Rook, come around with me. I want that gunboat shooting at us.'],
 fightersLeft:['Orla Pike','The gunboat’s gone. I’ve still got fighters on the transport. Take the one on his stern.'],
 gunLeft:['Orla Pike','That clears the fighters. I can still see the gunboat firing across Quill’s bows.'],
 hullLow:['Orla Pike','Rook, his port side is taking hits. Get between the Long Measure and those guns.'],
 hullCritical:['Orla Pike','Long Measure, shut the aft pressure doors. Your crew can patch the forward section if we keep them off you.'],
 lostTwo:['Orla Pike','Two, come back on channel. Rook, his beacon’s gone. I’ve lost my second.'],
 lostThree:['Orla Pike','Tail guard, report. I saw the flash all the way up here. That was Three.'],
 pumpClear:['Rowan Quill','That did it. The pressure needle’s holding steady. Give me a bearing and I can follow you out.'],
 restart:['Rowan Quill','The cruise pump’s back up. We can make the hole when those fighters are clear. I owe somebody a gauge and a very large drink.'],
 leadAgain:['Orla Pike','Last contact away. Take the lead again, Rook. That window won’t stay open all afternoon.'],
 block:['Rowan Quill','Three new contacts at the hole. They’re coming through from the other side. We’ll never turn the transport fast enough to follow them.'],
 clear:['Orla Pike','The hole is yours. Bring the professor through. I’d like to get my own ship clear before they try it again.'],
 returnToWing:['Rowan Quill','Long Measure to Rook. I’ve lost sight of your ship. Come back alongside so the watch can cover us both.'],
 window:['Rowan Quill','The instruments show a steady passage to Greyhaven. I’m putting the fix on your board, Rook.'],
 closing:['Rowan Quill','Rook, the trace is narrowing. Bring your ship within one kilometre of the hole so I can hold a solution on both drives.'],
 missed:['Rowan Quill','The two traces have split. I can’t bring us through together now. Break off, Rook. We’ve missed the passage.'],
 joined:['Rowan Quill','I have both drives on one trace. Take us through, Rook. I’m right behind you.'],
 aloneLead:['Rowan Quill','The fighter screen is gone. I’ve got pressure again, Rook. Take me the rest of the way. Orla knew this passage better than either of us.'],
 aloneClear:['Rowan Quill','Those three signatures have gone cold. The hole is steady. I can follow you from here.'],
 lostWing:['Rowan Quill','One berth short on that landing card, Mister Tobin. Someone from Bellwether ought to tell the family before the port posts the list.'],
 lostPike:['Elias Rook','Orla Pike didn’t make it. Before we get into all that, Doc, give me a name at the mine. I’m not letting anyone there find out from the traffic board.'],
 countHome:['Orla Pike','Long Measure, I can see your running lights. That’s us through. You can let go of the rail now, Doctor.'],
 takeWing:['Orla Pike','I’ll take his port wing down the lane. Give us a call when you have the landing lights.'],
 firstLetter:['Rowan Quill','Mara used to leave her lamp burning in the upstairs window. From the old approach you could almost convince yourself you could see it.'],
 lastLetter:['Rowan Quill','I wrote to her from Bellwether. A dozen letters, perhaps. They’re still in the map drawer behind my seat. I wonder what I thought I was waiting for.'],
 home:['Rowan Quill','Greyhaven traffic, survey transport on your board. Rook, take the approach lane. No more heroics if we can help it.'],
 watchRelease:['Rowan Quill','Bellwether watch, I have the landing lights. That first core you brought up is in the case beside me. I wanted you to know I kept it.'],
 pad:['Rowan Quill','You go down first. It’s been a long time since I asked permission to land on a planet under my own name. I want to hear them say it.'],
 hello:['Tobin','A professor? That’s a first for this shop. What do you teach when there isn’t a squadron after you?'],
 boast:['Rowan Quill','I spent twenty-three years establishing a chronology of the first settlements. I believe that makes me reasonably qualified to look at a rock.'],
 shrug:['Tobin','I should hope so. Mind the trolley. There’s someone here who’s had a speech ready for you since Tuesday.'],
 anger:['Mara Senet','I buried a borrowed coat because your rooms were ash and nobody would give me a name. You could have found a way to tell me, Rowan. Where were you?'],
 missing:['Rowan Quill','Two of the people who handled your first field print disappeared. I came home and somebody had pulled the lining out of my desk. A man named Krell was waiting by the stairs. He had our names on a list. He told me to run, and where he could hide us.'],
 silence:['Mara Senet','So you vanished and left me to work out what I’d done to you. Come here. At least let me see your face.'],
 forgive:['Rowan Quill','I thought they’d follow a letter straight to your door. I kept writing things in the margins for you when I knew perfectly well I wasn’t going to send them.'],
 marks:['Kade','You can ask him about those margins later. First, show him what got Kez killed and what Van Esch bought us time to save.'],
 ink:['Rowan Quill','There it is. May I hold it? I’ve spent years looking at this through tracing paper.'],
 mine:['Mara Senet','In a moment. I’ve only just got you both back. Put your notebook next to mine so we can see exactly where the marks change.'],
 knock:['Tobin','Put the lamp out. Two men on the apron. Rook, take them behind the counter. I know what a customer looks like in this rain.'],
 inquire:['Directorate examiner','We understand an individual sought by the Directorate may have entered this port. You would save us all some inconvenience by opening your office.'],
 refuse:['Tobin','This is Greyhaven. You can order an engine part, or you can go and find a Crown magistrate. Nobody goes through that door on your say-so.'],
 warn:['Directorate examiner','You have a fine business here, Mister Tobin. We can wait outside.'],
 leave:['Kade','We’ve got the time it takes them to walk round to the back entrance. Doctor, can this Krell of yours keep four people alive for a night?'],
 next:['Rowan Quill','He offered me shelter beyond the Crown border. I kept the coordinates. Mara, bring both notebooks. This time we go together.']
};
const outerOreSites={tip:[28000,220,-18800],mine:[45600,-480,-27400],lamp:[37200,-310,-23900]};
const bellTip=outerOreSites.tip;
let bellPosition=outerOreSites.mine,bellLamp=outerOreSites.lamp;
const bellAmbush=[35800,-120,-35600];
const bellClipSeconds={rendezvous:9.36,firstInterceptor:4.8,driveReport:6.56,countHome:6.4,home:8.24,takeWing:4.56,firstLetter:8.24,lastLetter:9.68,watchRelease:10.08,pad:8.48};
function bellSay(key){const [speaker,line]=bellTalk[key];say(line,speaker,1);
 if(bellClipSeconds[key]&&radio?.line===line)radio.time=bellClipSeconds[key];
}
function rememberBellRecording(){
 const s=p?.mission?.bellFlight,key=s?.onAir;
 if(!key||!radio||radio.line!==bellTalk[key]?.[1])return;
 const voice=VoiceBank.key(radio.line,radio.speaker),time=AudioDeck.recordedTime?.(voice);
 s.recording={key,remaining:Math.max(0,radio.time)};
 if(AudioDeck.isSpeaking()&&Number.isFinite(time))Object.assign(s.recording,{voice,time});
}
function resumeBellRecording(s){
 const rec=s.recording,key=s.onAir;
 if(rec?.key!==key||!Number.isFinite(rec.remaining)){bellSay(key);return}
 const [speaker,line]=bellTalk[key];
 // A finished recording may still have a short caption tail. Restore
 // that time silently without issuing another order or delaying the lane.
 if(rec.voice===VoiceBank.key(line,speaker)&&Number.isFinite(rec.time))say(line,speaker,1,rec);
 else radio={speaker,line,priority:1,time:0};
 radio.time=Math.max(0,rec.remaining);
}
function bellRoom(){const st=step();return st?.bellRoom&&p.system===(st.system||currentDef().system)&&p.port===st.targetName?st.bellRoom:null}
function bellLines(room){
 return room==='mine'?['greet','question','answer','challenge','stayed','stop',p.quillProof==='receipt'?'receipt':'print',...(p.quillLog?['thumbprint']:[]),'ask','safe','agree','sure']:
 ['hello','boast','shrug',...(p.mission.lostWatch?.includes(0)?['lostPike']:p.mission.lostWatch?.length===1?['lostWing']:[]),...(p.mission.lostWatch?.length>1?['losses']:[]),'anger','missing','silence','forgive','marks','ink','mine','knock','inquire','refuse','warn','leave','next'];
}
const bellWindowViews={hoist:'Ore hoist',channel:'Channel light',berth:'Freight berth'};
// Station-scale positions. The berth window stands clear of the canopy post.
const bellWindowEyes={hoist:[.815,.455,1.19],channel:[.555,.445,1.06],berth:[.35,.50,1.45]};
function showBellWindow(view){
 const port=bellPort();if(!port||p.port!==port.name||!Object.hasOwn(bellWindowViews,view))return;
 delete flight.weighhouseCamera;
 showPortWindow('bellWindow-',view,bellWindowViews,'Bellwether Mine · Greenwater','Weighhouse',bellRoom()?'Return to Quill':'Landing deck',bellRoom()?'bell':'concourse',bellVisitPanel('window',view));
 renderBellWindow();
}
function renderBellWindow(){
 const port=bellPort(),view=lastPortTab.slice('bellWindow-'.length);
 if(!port||!Object.hasOwn(bellWindowViews,view))return;
 const rot=V.basis(port.yaw,port.pitch,port.roll);
 const stationPoint=v=>mountToWorld(v,port.pos,rot,port.scale);
 const eye=stationPoint(bellWindowEyes[view]);
 let subject=bellLamp;
 if(view==='hoist'){
  const hoist=bellHoistPose(port,rot,1);
  subject=V.mix(hoist.skip,hoist.trolley,.33);
 }
 if(view==='berth'){
  const q=bellLeg()==='convoy'&&bellShip('quill');
  const crew=world.filter(e=>e.mineWatchSlot!=null&&!e.dead&&!e.docked);
  const arriving=crew.find(e=>e.npcPort?.phase==='approach');
  const vessel=arriving||(q&&!q.docked?q:null)||crew[0];
  subject=vessel?vessel.pos:stationPoint([0,-.01,1.43]);
 }
 let camera=lookAt(eye,subject,1.04,rot[1]);
 camera.backgroundGain=.47;
 if(view==='hoist'){
  const {trolley,skip}=bellHoistPose(port,rot,1);
  // Sources move with the inspection floods and hopper lamp. The third
  // lamp is under the weighhouse canopy, behind the observer.
  camera.workLamps=[
   [...mountToWorld([-.082,-.061,0],trolley,rot,port.scale),1.2],
   [...mountToWorld([-.129,-.032,0],skip,rot,port.scale),.61],
   [...stationPoint([.825,.49,1.10]),.26]
  ];
 }
 if(view==='berth'){
  const prev=flight.weighhouseCamera;
  if(prev)camera=blendCamera(prev.camera,camera,1-Math.exp(-4*Math.max(0,worldClock-prev.at)));
  flight.weighhouseCamera={camera,at:worldClock};
 }
 renderWorld(camera,true);
}
// Durations of the recorded loading-apron takes, in seconds. Muted pilots get
// the same reading time and may advance a line or stop to inspect the apron.
const bellDeckSeconds={greet:6.80,question:7.04,answer:5.04,challenge:10.88,stayed:7.68,
 stop:6.48,receipt:6.72,print:7.04,ask:6.80,safe:5.76,agree:12.40,sure:7.20};
// A pilot can share Tobin's copy without taking the original back from
// the family or the lift crews. Keep who held it at the time of this visit.
function quillLogMemory(){
 if(p.quillLog==='crew')return 'I told Rowan the crews had cleared Kez’s name. He read the last line again. Then he tried to open his own hand, one finger at a time.';
 if(p.quillLog==='family')return 'I told him how Kez’s sister fitted her thumb to the print. Rowan held the copy out to the light. For a moment he did the same.';
 return 'Rowan asked if the hand on the brake was the one Kez wrote with. I hadn’t thought about how long it must have taken him to sign his name.';
}
function bellBrakeViewer(review){
 const note=review?quillLogMemory():'Lift 04 is marked 31 April on both papers. April ends on the 30th. Kez wrote on the other side after the last trip.';
 return modelViewerControls('Haven  ·  Lift 04')+
  '<section class="hearth-dialogue"><span class="eyebrow">Rook’s notebook · Tobin’s copy</span>'+
  '<p>'+esc(note)+'</p><div class="actions">'+button('Turn the log over','bell:turn','act')+
  (review?button('Return to Quill','bell:next','act primary'):
   button('Back to the ticket','bell:ticket','act')+button('Show Quill both papers','bell:both','act primary'))+'</div></section>';
}
function updateBellMeeting(dt){
 if(lastPortTab!=='bell'||bellRoom()!=='mine')return;
 const key=bellLines('mine')[p.mission.bellLine||0];
 if(key==='stop'||key==='thumbprint'){if(p.mission.ticketSide||key==='thumbprint')viewerFrame(dt);return}
 if(key==='receipt')viewerFrame(dt);
 flight.bellLineAge+=dt;
 if(flight.bellLineAge>=bellDeckSeconds[key]+.55&&!AudioDeck.isSpeaking())bellRoomAction('next');
}
function showBellRoom(reframe=false){
 const room=bellRoom();if(!room)return;
 const m=p.mission,i=m.bellLine||0,keys=bellLines(room),key=keys[i],review=key==='thumbprint';
 const [actor,line]=review?['Rowan Quill','']:bellTalk[key];
 mode='station';page='station';lastPortTab='bell';
 const atDoor=['knock','inquire','refuse','warn'].includes(key),art=room==='mine'?'bellwether-mine':atDoor?'tobin-inquiry':'quill-reunion';
 setStoryBackdrop(art);
 if(room==='mine'){
  // Flight control hands the channel to the crew on the apron at touchdown.
  radio=null;delete m.bellCalls;flight.bellLineAge=0;backdrop.classList.add('golden-ground-art');
  const camera=backdrop.querySelector('.story-camera');
  const focus={'Orla Pike':30,'Elias Rook':16,'Rowan Quill':79}[actor];
  camera?.style.setProperty('--subject',focus+'%');
  camera?.style.setProperty('--framing',i===0||i===keys.length-1?1.035:1.11);
 }
 const act=(label,k,primary=false)=>button(label,'bell:'+k,primary?'act primary':'act');
 let buttons=act(i===keys.length-1?'Return to the landing deck':'Continue','next',true);
 const ticket=key==='stop'&&carriesKezTicket()&&m.ticketSide;
 const brake=review||ticket&&p.lastCar?.matched&&m.brakeSide;
 const proof=key==='receipt'&&carriesKezTicket();
 if(!ticket&&!proof&&!brake)releaseDocket();
 if(key==='stop')buttons=act('Describe the field print','print',true)+(carriesKezTicket()?button('Examine the half-ticket','ticket:open','act')+act('Show the lift receipt','receipt'):'');
 if(room==='home'&&key==='next')buttons=act('Hear Kade’s plan','next',true);
 if(room==='mine')buttons+=button('Visit the weighhouse','dock:bellWindow-hoist','act');
 ui.className='hearth-meeting'+(ticket||proof||brake?' golden-inspection':' story-illustration');
 const note=room==='home'&&['lostPike','lostWing','losses','anger','knock','leave'].includes(key)?bellHomeBrief():room==='mine'&&['question','answer','stop','sure'].includes(key)&&!ticket?bellBrief(step()):'';
 ui.innerHTML='<header class="hearth-top hearth-brief"><div><span class="eyebrow">'+(room==='mine'?'Bellwether Mine':'Greyhaven')+'</span><h1>'+(room==='mine'?'The loading apron':atDoor?'A customer at the door':'Tobin’s equipment shop')+'</h1>'+(note?'<p>'+esc(note)+'</p>':'')+'</div><nav>'+button('Flight menu','pause','smallBtn')+'</nav></header>'+
  (proof?modelViewerControls('Haven  ·  Lift 04'):'')+
  (brake?bellBrakeViewer(review):ticket?ticketViewer(true):'<section class="hearth-dialogue"><span class="eyebrow">'+esc(actor)+'</span><p>'+esc(line)+'</p>'+
   (proof?'<small>Lift 04 · Stamped 31 April. April has thirty days.</small>':'')+bellLossCaption(key)+'<div class="actions">'+buttons+'</div></section>');
 if(brake){
  AudioDeck.stopVoice();
  frameFieldObject(lastCarLog,m.brakeSide==='back'?Math.PI+.08:.08,1);
 }else if(ticket)mountKezTicket();
 else{
  if(proof)frameFieldObject(kezTicket,Math.PI+.08,1);
  if(!reframe)AudioDeck.speak(line,actor);
 }
 ensurePadFocus();save();
}
function bellRoomAction(action){
 const room=bellRoom();if(!room||lastPortTab!=='bell')return;
 const m=p.mission,i=m.bellLine||0,lines=bellLines(room);
 const review=lines[i]==='thumbprint',comparing=lines[i]==='stop'&&m.ticketSide&&carriesKezTicket()&&p.lastCar?.matched;
 if((review||comparing&&m.brakeSide)&&action==='turn'){
  if(counter.view?.key!==lastCarLog.id||counter.view.turn)return;
  const back=Math.cos(counter.heading)*Math.cos(counter.tilt)>=0;
  turnFieldObject(back,'Haven  ·  Lift 04','bell:turn','Turn the log over');
  m.brakeSide=back?'back':'front';save();return;
 }
 if(lines[i]==='stop'){
  if(comparing&&action==='compare'&&!m.brakeSide){m.brakeSide='back';showBellRoom(true);return}
  if(comparing&&action==='ticket'&&m.brakeSide){delete m.brakeSide;showBellRoom(true);return}
  if(comparing&&action==='both'&&m.brakeSide){
   p.quillLog=p.lastCar.reply?p.lastCar.sent:'copy';
   delete m.ticketSide;delete m.brakeSide;action='receipt';
  }
  if(m.ticketSide&&carriesKezTicket())return;
  if(action!=='print'&&!(action==='receipt'&&carriesKezTicket()))return;
  p.quillProof=action;
  if(action==='receipt')recordKezTicket();
 }else if(action!=='next')return;
 if(review)delete m.brakeSide;
 if(i<lines.length-1){m.bellLine=i+1;showBellRoom();return}
 delete m.bellLine;AudioDeck.stopVoice();
 if(room==='mine'){p.quillAgreed=true;log('Bellwether · Quill is bringing his instruments and the mine crew’s escort to Greyhaven.')}
 else{p.quillReturned=true;p.mineWatchLost=(m.lostWatch||[]).slice();fileWatchCard();p.rank=Math.max(12,p.rank||1);log('Greyhaven · Krell warned Quill. The Directorate found Tobin’s shop. We have Krell’s coordinates.')}
 progressStage();if(room==='home'&&atKrellOffer())showKrellRoom();else stationPage('concourse');save();
}
function addBellMine(){
 const axis=V.unit(V.sub((world.find(e=>e.inshore)?.pos||bellLamp),bellPosition));
 const concourseNotice=p.quillReturned?'The skips are running again. Follow the yellow rail up to the weighhouse for the hoist, the channel light and the freight berth.':
  'The weighhouse overlooks the ore hoist. From the far window you can see the channel light that guides ships through the spoil heaps.';
 return add('station','Bellwether Mine',bellPosition.slice(),{bellStation:true,concourseNotice,scale:90,r:98,yaw:Math.atan2(axis[0],axis[2]),pitch:Math.asin(axis[1]),health:mineFrameHull(),maxHealth:mineFrameHull(),shield:190});
}
function bellHoistPose(port,rot,side,time=worldClock){
 const phase=time*.21+(side>0?.4:Math.PI),travel=.76+.89*Math.sin(phase);
 const trolley=[side*1.655,.613,travel],skip=[trolley[0],.305-.105*Math.cos(2*phase),travel];
 // The intermediate sleeve shares the stroke equally between the two
 // sliding joints. Centre between the underside of the jack and the yoke.
 const sleeve=V.mix(trolley,skip,.5);sleeve[1]-=.012;
 return {trolley:mountToWorld(trolley,port.pos,rot,port.scale),skip:mountToWorld(skip,port.pos,rot,port.scale),
  sleeve:mountToWorld(sleeve,port.pos,rot,port.scale),deck:[travel,skip[1]]};
}
const bellLifts=[
 ['trolley','bell-trolley',()=>Landmarks.bellTrolley()],
 ['sleeve','bell-sleeve',()=>Landmarks.bellSleeve()],
 ['skip','bell-ore-skip',()=>Landmarks.bellOreSkip()]
];
function visitBellHardware(port,r,rot,includeHoists=true){
 r.mesh('bell-ore-shell',Landmarks.bellOreShell,port.pos,port.scale,rot,3);
 const poses=includeHoists?[-1,1].map(side=>bellHoistPose(port,rot,side)):[];
 const material=includeHoists?{mode:0,bellSkips:poses.flatMap(p=>p.deck)}:0;
 r.mesh('bell-ore-docks',Landmarks.bellOreWorks,port.pos,port.scale,rot,material);
 for(const pose of poses){
  for(const [part,key,build] of bellLifts)r.mesh(key,build,pose[part],port.scale,rot);
 }
}
function bellApronLights(port,r,rot,t){
 const sequence=flight.sequence?.port===port&&flight.sequence.kind;
 const npc=world.find(e=>!e.dead&&e.npcPort?.port===port.id&&['launch','approach'].includes(e.npcPort.phase));
 const movement=sequence||npc?.npcPort.phase;
 const color=movement==='launch'?'#a0e9ff':movement?'#9dffb4':'#edb467';
 for(const side of [-1,1]){
  const pulse=movement ? 0.65 + 0.35*Math.cos(t*5+side*.8) : 0.32;
  const at=mountToWorld([side*.55,.15,1.74],port.pos,rot,port.scale);
  r.glow(at,color,port.scale*.045*pulse);
  const hoist=bellHoistPose(port,rot,side);
  for(const end of [-1,1]){
   const lamp=mountToWorld([end*.082,-.055,0],hoist.trolley,rot,port.scale);
   r.glow(lamp,'#ff9c38',port.scale*(.024+.028*Math.max(0,Math.sin(5*t+side))**6));
  }
  for(let k=0;k<5;k++){
   const lamp=mountToWorld([side*.306,.132,1.1-.126*k],port.pos,rot,port.scale);
   r.glow(lamp,[.20,.091,.029],port.scale*.122);
  }
  for(const offset of [.5,1.5,2.5]){
   const lamp=mountToWorld([side*.09*offset,.19,1.204],port.pos,rot,port.scale);
   r.glow(lamp,[.43,.16,.037],port.scale*.115);
  }
 }
}
function bellHoistContact(port,from,to,dt,pilotBound){
 const rot=V.basis(port.yaw,port.pitch,port.roll),travel=dist(from,to);
 let first=null;
 for(const side of [-1,1]){
  const before=bellHoistPose(port,rot,side,worldClock-dt),now=bellHoistPose(port,rot,side);
  for(const [part,,build] of bellLifts){
   const delta=V.sub(now[part],before[part]),start=V.add(from,delta);
   if(dist(start,now[part])>pilotBound+.4*port.scale+travel+V.len(delta))continue;
   // In the crane's end-of-tick frame the pilot starts ahead by the crane travel.
   const relativeLength=dist(start,to);if(relativeLength<1e-7)continue;
   const hit=fittedPilotSweep(start,to).mesh(build(),now[part],rot,port.scale);
   if(!hit)continue;
   const fraction=hit.distance/relativeLength;
   if(!first||fraction<first.fraction)first={hit,fraction,start,velocity:V.mul(delta,1/dt)};
  }
 }
 return first;
}
// Coordinates on Hollis’s survey are in metres from the Wager, with east along +X.
const bellSpars=[
 {offset:[1618,0,-6121],angles:[-20,45,0]},
 {offset:[4250,0,-8742],angles:[-17,6,8]},
 {offset:[6293,0,-10785],angles:[20,70,0]}
];
function surveyedOreSites(port){
 const at=offset=>V.add(port.pos,offset);
 return {entry:at([1277,0,-5695]),tip:at(bellSpars[1].offset),lamp:at([6293,85,-10785]),mine:at([7062,400,-11595])};
}
function innerOreCourse(){return p.bellSurvey&&p.oreApproach!=='outer'}
function buildBrokenOreLane(port,sites){
 add('waypoint','Old lane channel light',sites.lamp.slice(),{oreAid:true,channelLamp:true,inshore:true,scale:11,r:22});
 add('waypoint','Ore lane survey fix',sites.entry.slice(),{oreEntry:true,r:24});
 for(const [i,spar] of bellSpars.entries()){
  const [pitch,yaw,roll]=spar.angles.map(a=>a*Math.PI/180);
  add('waypoint','Broken ore coil '+(i+1),V.add(port.pos,spar.offset),{sparIndex:i,oreAid:true,scale:31,r:74,pitch,yaw:-yaw,roll:-roll});
 }
 const rand=seeded('Copper drift beside the broken lane'),basis=lookAt(sites.entry,sites.mine).basis;
 for(let i=0;i<62;i++){
  const along=V.mix(sites.entry,sites.mine,rand()),angle=rand()*Math.PI*2,offset=410+rand()*2300,r=19+82*rand()**2;
  const pos=mountToWorld([Math.cos(angle)*offset,Math.sin(angle)*offset,0],along,basis,1);
  if(dist(pos,sites.mine)<1050+r||world.some(e=>dist(pos,e.pos)<r+e.r+70))continue;
  add('rock','Old lane copper seam',pos,{fieldRock:true,wagerTailings:true,r,scale:r,model:i%12,yaw:rand()*6,spin:.003+.013*rand(),ore:1+i%3,good:'Copper'});
 }
}
function bellSector(){
 if(p.system==='Dublin'){
  const port=laneRoutePort('Battleship Wager');
  const sites=p.bellSurvey?surveyedOreSites(port):outerOreSites;
  bellPosition=sites.mine;bellLamp=innerOreCourse()?sites.lamp:outerOreSites.lamp;
  placeBellHole();
  const axis=V.unit(V.sub(bellTip,port.pos)),entrance=V.add(port.pos,V.mul(axis,500));
  if(p.bellSurvey)buildBrokenOreLane(port,sites);
  for(let i=0;i<5;i++){
   const pos=V.mix(entrance,bellTip,i/4);
   add('waypoint','Disused ore lane · ring '+(i+1),pos,{oreAid:true,oreFrame:i,gateAxis:axis,yaw:Math.atan2(axis[0],axis[2]),pitch:Math.asin(axis[1]),r:38,scale:26});
  }
  add('waypoint','Bellwether channel light',outerOreSites.lamp.slice(),{oreAid:true,channelLamp:true,scale:11,r:22});
  add('waypoint','Bellwether ore tip',bellTip.slice(),{oreTip:true,r:52});
  const fieldTip=sites.tip,fieldLamp=sites.lamp;
  const rand=seeded('Bellwether spoil heaps'),bearing=lookAt(fieldLamp,bellPosition).basis;
  for(let i=0;i<35;i++){
   const along=V.mix(fieldTip,bellPosition,rand()),r=18+rand()**2*90;
   const pos=V.add(along,V.add(V.mul(bearing[0],(i%2?1:-1)*(380+rand()*1080)),V.mul(bearing[1],(rand()-.5)*880)));
   add('rock','Bellwether copper spoil',pos,{fieldRock:true,r,scale:r,model:i%12,yaw:rand()*6,spin:rand()*.03,ore:2,good:'Copper'});
  }
  // The old line stays hazardous even when the crew reopens the weighhouse.
  for(let j=0;j<10;j++)for(const side of [-1,1]){
   const chargeId=j*2+(side>0?1:0);if(p.clearedBellCharges?.includes(chargeId))continue;
   const along=V.mix(fieldLamp,bellPosition,j/10),axis=bearing;
   add('rangeMine','Unclaimed mining charge',V.add(along,V.add(V.mul(axis[0],side*(180+47*(j%4))),V.mul(axis[1],(j%3-1)*67))),{r:9,scale:6,bellCharge:true,chargeId});
  }
  const defense=p.chapter===5&&p.mission?.source==='story'&&p.mission.index===5&&p.mission.step>=3;
  if(p.slot==='classic'&&(defense||p.quillReturned))addBellMine();
 }
}
function detonateBellCharge(e){
 if(e.dead)return;e.dead=true;(p.clearedBellCharges??=[]).push(e.chargeId);
 effect3D('detonation',e.pos,40);burst(e.pos,'#ffad61',22,36);soundAt('explosion',e.pos,{size:40});
 const range=dist(flight.pos,e.pos);if(range<115)takeHit(48*(1-range/115),'explosive');save();
}
function hitBellStation(e,damage,shield,kind,credit,point){
 if(!e.bellStation||bellLeg()!=='station'||bellState().phase!=='battle')return false;
 // The outer rock absorbs stray rounds. The pressure lock and its machinery
 // are exposed along the short passage from the mouth to the inner doors.
 if(point){
  const frame=berthFrame(e);
  if(segmentGap(frame.mouth,frame.inside,point)>.58*frame.scale){burst(point,'#b5a58d',3,12);return true}
 }
 hurt(e,damage,shield,kind,credit);return true;
}
function bellLeg(){return step()?.bellFlight}
function bellLandingFlight(){
 return p?.system==='Leeds'&&!p.port&&step()?.bellRoom==='home'&&p.mission.bellFlight?.playerReleased;
}
function bellState(){
 const m=p.mission,leg=bellLeg();
 if(bellLandingFlight())return m.bellFlight;
 if(m.bellFlight?.leg!==leg){
  m.bellFlight={leg,phase:'start',time:0,ships:{},lost:[],heard:[],section:0};
  // The mine route determines the outbound geometry. Both charts bring
  // the same crew home. Leave already active lane saves on their own relay.
  if(leg==='inbound'&&p.greyhavenSurvey&&(m.bellTether||p.bellSurvey&&p.oreApproach==='outer')){
   m.bellTether=true;
   m.bellFlight.surveyInbound=true;
   m.bellFlight.returnEntry=JSON.parse(JSON.stringify(p));
  }
  if(leg==='convoy'&&innerOreCourse()){
   m.bellFlight.surveyConvoy=true;m.bellTether=true;p.bellHoleSurvey=true;placeBellHole();
  }
 }
 return m.bellFlight;
}
function bellShip(role){return world.find(e=>!e.dead&&e.bellRole===role)}
function bellFoes(){return world.filter(e=>!e.dead&&e.bellFoe)}
function bellPort(){return world.find(e=>e.bellStation&&!e.dead)}
function bellHole(){return world.find(e=>e.kind==='hole'&&e.destination==='Leeds')}
// M06's convoy fixes relative to the mine. The Greenwater chart reflects original X.
function bellSurveyPoint(x,y,z){return V.add(bellPosition,[-12062-x,y-400,z+24056])}
function bellRallyPoint(){return bellSurveyPoint(-11830,600,-23367)}
function bellConvoyFix(s){return s.surveyConvoy?bellSurveyPoint(-7568,575,-19470):bellAmbush}
function placeBellHole(){
 const hole=bellHole();if(!hole)return;
 hole.pos=p.bellHoleSurvey?bellSurveyPoint(3756,0,-21246):[26000,240,-43500];
 const record=p.localDiscoveries?.[locationKey(hole)];if(record)record.position=hole.pos.slice();
}
const bellHolePickets=[[3527,100,-21020],[3709,200,-21476],[4036,-150,-21127]];
function bellMark(label,pos){return world.find(e=>e.bellMark===label)||add('waypoint',label,pos.slice(),{mission:true,bellMark:label,r:30})}
function bellLane(){const s=bellState();return s.leg==='station'?world.find(e=>e.oreFrame===s.section):p.greyhavenSurvey?(!s.section?greyhavenEscortRing(true):null):escapeLane('Glasgow Outpost → Leeds',s.section)}
function bellActor(role,name,model,pos,hp,extra={}){
 const s=bellState();if(bellShip(role)||s.lost.includes(role)||s.departed?.includes(role))return;
 const saved=s.ships[role],e=add(extra.bellFoe?'enemy':'traffic',name,pos.slice(),{mission:true,bellRole:role,model,health:hp,maxHealth:hp,shield:extra.bellFoe?42:80,faction:extra.bellFoe?'Rheinland Military':'IMG',gunIndex:extra.bellFoe?5:4,r:8,scale:3,fire:1.3,...extra,...saved});
 if(role==='quill'&&s.leg==='convoy'&&(saved?.dispatch||!saved&&p.port==='Bellwether Mine')){
  const port=bellPort(),b=berthFrame(port),d=saved?.dispatch;
  e.bellDeparture=true;e.docked=d?.phase!=='launch';delete e.dispatch;
  e.npcPort={port:port.id,committed:true,ticket:++portQueueTicket,phase:'launchqueue',age:0,duration:0,axis:b.axis,berthRoute:{frame:b}};
  if(d?.phase==='launch'){
   Object.assign(e.npcPort,{phase:'launch',age:d.age,duration:d.duration,launchDelay:d.delay,velocity:[0,0,0],start:b.inside,end:b.exit,yaw:e.yaw,pitch:e.pitch,roll:e.roll});
   port.shutterCycle={start:worldClock+d.start,from:d.from,until:worldClock+d.until};
  }else{e.pos=b.inside.slice();e.vel=[0,0,0];}
 }
 if(saved?.lane)restoreEscortLane(e,saved.lane);
}
function bellDispatchSave(e){
 const d=e.npcPort;if(!e.bellDeparture||!d)return null;
 if(d.phase!=='launch')return {phase:'launchqueue'};
 const cycle=bellPort().shutterCycle;
 return {phase:d.phase,age:d.age,duration:d.duration,delay:d.launchDelay,from:cycle.from,start:cycle.start-worldClock,until:cycle.until-worldClock};
}
function advanceBellDeparture(e,dt){
 if(!e.bellDeparture||bellLeg()!=='convoy'||bellState().phase!=='start')return false;
 if(e.npcPort)return updateNpcPort(e,dt);
 const port=bellPort();if(!port)return false;
 const frame=berthFrame(port),rally=bellState().surveyConvoy?bellRallyPoint():mountToWorld([95,45,240],frame.exit,frame.basis,1);
 const remaining=dist(e.pos,rally);
 steerPatrol(e,rally,Math.min(60,remaining*1.4),dt);
 return true;
}
function snapshotBell(){
 rememberMineWatch();
 const s=p?.mission?.bellFlight;if(!s||(s.leg!==bellLeg()&&!bellLandingFlight())||p.system!==p.mission.system)return;
 const live=world.filter(e=>e.bellRole&&!e.dead);if(!live.length&&!bellPort()?.bellActive)return;
 if(s.surveyInbound)saveFieldHelm(s,true);
 for(const e of live)s.ships[e.bellRole]={...storyCombatCondition(e),pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,roll:e.roll,health:e.health,shield:e.shield,fire:e.fire,bellDeparture:e.bellDeparture,dispatch:bellDispatchSave(e),pendingLane:e.pendingLane||null,
  lane:e.npcLane?{...e.npcLane,...escortLaneMarker(getE(e.npcLane.entry)),exitIndex:getE(e.npcLane.exit)?.gridIndex}:null};
 if(bellPort()&&s.leg==='station'&&s.phase==='battle')s.station=[bellPort().health,bellPort().shield];
 if(transit?.hole&&s.leg==='convoy'&&s.phase==='hole'&&transit.e===bellHole()){
  // A cleared crossing has left the docking queue. Persist the flight
  // through the hole, rebinding the mouth id in the restored world.
  const {e,gate,...motion}=transit;
  s.transit={motion,drive:pilotDriveRecord(),hole:true};
 }else if(transit?.lane){
  const {e,gate,...motion}=transit;s.transit={motion,...escortLaneMarker(e)};
  if(s.surveyInbound)s.transit.drive=pilotDriveRecord();
 }else delete s.transit;
}
function resumeBellLane(){
 // Early ambush autosaves captured the disabled drive just before its
 // radio orders were queued. Only fill that gap while the ship is present.
 const convoy=p.mission?.bellFlight;
 if(convoy?.leg==='convoy'&&convoy.phase==='ambush'&&bellLeg()==='convoy'&&
    !convoy.pump&&!convoy.heard.includes('siege')&&bellShip('ambush-gun'))
  queueBellCalls(convoy,'siege','screen');
 if(p.mission?.bellFlight?.windowEntry&&bellLeg()==='convoy'){
  // Earlier pilots kept this flag on the mission instead of the dock order.
  if(p.mission.bellFlight.jumpQueued){
   delete p.mission.bellFlight.jumpQueued;flight.gateQueued=true;
  }
  if(flight.gateQueued||p.loc?.queuedDock?.key==='gateQueued')flight.throttle=0;
 }
 // Early standoff saves omitted the held Go To order. Avoid spawning
 // those pilots at the ship's default half throttle during the call.
 if(p.mission?.bellFlight?.standoff&&!p.loc?.manualDrive&&!p.loc?.chartHelm)flight.throttle=0;
 if(convoy?.surveyInbound&&!convoy.transit&&(bellLeg()==='inbound'||bellLandingFlight()))resumeFieldHelm(convoy);
 const saved=p.mission?.bellFlight?.transit;if(!bellLeg()||!saved)return;
 if(bellLeg()==='station'){
  const s=bellState(),frames=world.filter(e=>e.oreFrame!==undefined),axis=V.unit(V.sub(bellTip,frames[0].pos));
  s.section=frames.find(e=>V.dot(V.sub(e.pos,flight.pos),axis)>=0)?.oreFrame??4;
  delete s.transit;flight.auto=null;selectBell();return;
 }
 if(saved.hole){
  const mouth=bellHole();
  if(!mouth||!bellCrossing(mouth)||!saved.motion?.hole)return;
  transit={...saved.motion,e:mouth,gate:mouth.id};
  flight.gateQueued=false;flight.auto=flight.autoMode=null;
  restoreManualDrive(saved.drive);return;
 }
 const e=resolveEscortLane(saved);if(!e)return;
 transit={...saved.motion,e,gate:e.id};
 if(convoy.surveyInbound)markGreyhavenExit();
 if(convoy.surveyInbound&&saved.drive){restoreManualDrive(saved.drive);flight.boost=transit.age>0}
}
function oreApproachPoint(frame){
 const axis=frame.gateAxis,offset=V.sub(flight.pos,frame.pos),along=V.dot(offset,axis);
 const lateral=V.sub(offset,V.mul(axis,along)),side=V.len(lateral);
 if(along>0&&side<frame.scale*3){
  const right=V.basis(frame.yaw,frame.pitch)[0];
  return V.add(frame.pos,V.add(V.mul(right,(V.dot(lateral,right)<0?-1:1)*140),V.mul(axis,90)));
 }
 if(along>=0||along>-180&&side>frame.scale*1.5)return V.sub(frame.pos,V.mul(axis,240));
 return V.add(frame.pos,V.mul(axis,140));
}
function bellPressureMark(){return bellMark('Bellwether pressure doors',navigationPoint(bellPort()))}
function bellApproachFix(e){
 return e?.kind==='waypoint'&&bellLeg()==='station'&&
  (e.oreEntry||e.oreFrame!=null||e.channelLamp||e.bellMark==='Bellwether pressure doors');
}
function bellObjective(){
 const s=bellState();
 if(s.separated&&bellShip('quill'))return bellShip('quill');
 if(s.leg==='station'){
  if(s.phase==='start')return innerOreCourse()?world.find(e=>e.oreEntry):bellLane();
  if(s.phase==='lamp')return world.find(e=>e.channelLamp&&!e.inshore);
  return s.phase==='battle'?bellFoes()[0]||bellPort():bellPressureMark();
 }
 if(s.leg==='inbound'){
  if(s.surveyInbound&&!s.laneOrdered&&!s.section)return bellShip('quill')||bellLane();
  return bellLane()||laneRoutePort('Leeds');
 }
 if(s.phase==='start')return bellShip('quill');
 if(s.phase==='run')return bellMark('Survey transport rendezvous',bellConvoyFix(s));
 if(s.phase==='ambush'||s.phase==='screen'){
  const visible=bellFoes().filter(sensorVisible);
  return visible.find(e=>e.gunboat)||visible[0]||bellShip('quill');
 }
 if(s.phase==='approach')return bellMark('Greyhaven hole approach',V.add(bellHole().pos,V.mul(V.unit(V.sub(bellConvoyFix(s),bellHole().pos)),540)));
 return bellHole();
}
function selectBell(){const e=bellObjective();if(e)focusId=objectiveId=e.id}
function bellRaiders(n,at,heavy=false,basis=V.basis(),attack=bellState().phase){
 const state=bellState(),key=state.leg==='station'?'battle':attack;
 const surveyed=state.leg==='station'&&p.bellSurvey;
 const guardSlots=[[38,0,0],[-38,0,0],[-38,20,15],[38,20,15]];
 const tier=regionalCombatProfile().tier,hull=U.ships[15],guns=localCombatGuns({mission:true},hull);
 const armor=Math.round(hull.hull*(.60+.055*tier)),shield=Math.round(hull.shield*(.45+.05*tier));
 if(heavy)bellActor(key+'-gun','Directorate interdiction gunboat',35,surveyed||state.surveyConvoy?at:mountToWorld([210,35,260],at,basis,1),520+45*tier,{bellFoe:true,gunboat:true,capital:true,blockadeFoe:true,scale:13,r:30,gunIndex:reliefGunIndex()});
 for(let i=0;i<n;i++){
  const pos=state.surveyConvoy&&attack==='screen'?bellSurveyPoint(...bellHolePickets[i]):surveyed?V.add(at,guardSlots[i]):mountToWorld([(i%3-1)*150,i%2?70:-50,120+i*88],at,basis,1);
  bellActor(key+'-'+i,(surveyed?'Directorate heavy fighter ':'Directorate interceptor ')+(i+1),15,pos,armor,{bellFoe:true,bellSlot:i,shield,gunIndex:guns[i%guns.length]});
 }
}
function buildBell(){
 const s=bellState(),m=p.mission,base=s.leg==='inbound'?world.find(e=>e.kind==='hole'&&e.destination==='Dublin')?.pos||flight.pos:bellPosition;
 if(s.leg==='station'){
  if(!bellPort())addBellMine();
  bellPort().bellActive=true;
  const arrived=s.phase==='battle'||s.phase==='challenge';
  if(arrived||p.bellSurvey){
   if(s.station)[bellPort().health,bellPort().shield]=s.station;
   const frame=berthFrame(bellPort());
   const raid=p.bellSurvey?V.add(bellPosition,[-262,100,-57]):mountToWorld([-150,70,370],frame.mouth,frame.basis,1);
   bellRaiders(p.bellSurvey?4:5,raid,true,frame.basis);
   if(p.bellSurvey)for(const foe of bellFoes())foe.cloak=bellRaidCloak(s);
   if(arrived){
    const watch=[[-132,-50,-304],[-87,-50,-290],[-177,-50,-290],[-42,-50,-278]];
    for(let i=0;i<(p.bellSurvey?4:3);i++)bellActor('mine'+i,p.bellSurvey?bellWatchRoster[i].name+' · Mine Watch '+(i+1):'Pike’s mine watch '+(i+1),27,V.add(bellPosition,p.bellSurvey?watch[i]:[i*110-100,45,-140]),160,{gunSlots:2,turretSlots:0,fitClass:2});
   }
  }
 }else{
  const rally=s.surveyConvoy?bellRallyPoint():null;
  bellActor('quill','Quill · Long Measure',41,rally||V.add(base,[180,60,-200]),950,{hullIndex:U.ships.findIndex(ship=>ship.model===41),health:m.quillHull??950,r:16,scale:4.5,...(s.leg==='inbound'?m.convoyStores?.quill:null)});
  for(const [i,name] of bellEscortRoster.map(({name,call},i)=>i?name+' · '+call:name).entries())if(!m.lostWatch?.includes(i))
   bellActor('pike'+i,name,27,V.add(rally||base,[[-130,80,-60],[120,80,-60],[20,-40,-200]][i]),200,{gunSlots:2,turretSlots:0,fitClass:2,...(s.leg==='inbound'?m.convoyStores?.['pike'+i]:null)});
  if(s.surveyConvoy&&['start','run','ambush'].includes(s.phase)){
   const picket=V.add(bellConvoyFix(s),[0,125,0]);
   bellRaiders(5,picket,true,lookAt(picket,bellPosition).basis,'ambush');
   for(const foe of bellFoes())foe.cloak=bellPicketCloak(foe,s);
  }
  if(s.phase==='ambush'){
   bellShip('quill').driveOut=!s.pump;
   if(!s.surveyConvoy)bellRaiders(5,s.contact,true);
  }
  if(s.phase==='screen'){
   const count=s.surveyConvoy?Math.min(3,1+Math.floor(s.time/3)):3;
   bellRaiders(count,V.add(bellHole().pos,[0,50,170]));
  }
 }
 return bellObjective();
}
function queueBellCalls(s,...keys){
 const q=p.mission.bellCalls??=[];
 for(const key of keys)if(!s.heard.includes(key)){s.heard.push(key);q.push(key)}
}
function bellCall(...keys){queueBellCalls(bellState(),...keys)}
function speakBell(dt=0){
 const m=p?.mission,q=m?.bellCalls,s=m?.bellFlight;
 const tracked=p.bellSurvey&&bellLeg()==='station'||s?.surveyConvoy||s?.surveyInbound;
 if(s?.reflection){
  s.reflection.wait-=dt;
  if(s.reflection.wait<=0){queueBellCalls(s,s.reflection.key);delete s.reflection}
 }
 if(tracked&&s?.onAir){
  const key=s.onAir;
  if(!radio||radio.line!==bellTalk[key][1]){
   if(!(radio?.priority>=1&&radio.time>0))resumeBellRecording(s);
   return;
  }
  if(radio.time>0||AudioDeck.isSpeaking())return;
  s.completedCall=key;if(key==='rendezvous')s.rendezvousAnswered=true;delete s.onAir;delete s.recording;
  if(s.surveyInbound&&key==='home'){
   s.laneOrdered=true;s.reflection={key:'firstLetter',wait:12};
   if(bellLeg()==='inbound'&&!s.section)selectBell();
  }else if(s.surveyInbound&&key==='firstLetter')s.reflection={key:'lastLetter',wait:10};
  else if(s.surveyInbound&&key==='pad')s.homeOrders=true;
 }
 if(!q?.length||radio?.priority>=1&&radio.time>0)return;
 while(q.length){let key=q.shift();if(key==='returnToWing'&&!s?.separated)continue;
  // A quick pilot can change the fight while another voice has the channel.
  // Finish that voice, then check who can still obey the next instruction.
  const remaining={heavyOne:3,heavyTwo:2,heavyThree:1}[key];
  if(remaining!=null&&bellFoes().filter(e=>!e.gunboat).length!==remaining)continue;
  if(['siege','screen','splitGuard','gunLeft'].includes(key)&&!bellShip('ambush-gun'))continue;
  if(key==='splitGuard'&&(!bellShip('pike1')||!bellShip('pike2')))continue;
  if(key==='restart'&&!bellFoes().length)key='pumpClear';
  if(key==='fightersLeft'&&(s.phase!=='ambush'||!bellFoes().length))continue;
  if(key==='firstInterceptor'&&!bellFoes().some(e=>!e.gunboat))continue;
  if(bellTalk[key][0]==='Orla Pike'&&m.lostWatch?.includes(0))continue;
  bellSay(key);if(tracked){s.onAir=key;delete s.recording}break}
}
function setBellPhase(phase){snapshotBell();const s=bellState();s.phase=phase;s.time=0;buildBell();selectBell();save()}
function exitBellLane(e){
 if(!bellLeg()||!['station','inbound'].includes(bellLeg())||e!==bellLane())return false;
 const s=bellState();s.section++;
 if(!bellLane()){
  if(s.leg==='inbound'){
   if(s.surveyInbound){s.playerReleased=true;snapshotBell();progressStage();save()}
   else{bellCall('pad');finishBellLeg()}
   return true;
  }
  bellCall('lead');setBellPhase('lamp');return true;
 }
 selectBell();save();return true;
}
function boardBellLane(e){
 if(bellLeg()!=='inbound'||e!==bellLane())return;
 const s=bellState();
 if(s.surveyInbound)s.arrivalRelay=escortLaneMarker(coupledExit(e,V.sub(e.pos,flight.pos)));
 for(const q of world.filter(a=>a.bellRole&&!a.bellFoe&&!a.dead))q.pendingLane=escortLaneMarker(e);
}
function bellCrossing(e){return bellLeg()==='convoy'&&bellState().phase==='hole'&&!bellState().missedWindow&&e===bellHole()}
function holdBell(e){
 if(!bellLeg()||p.system!==p.mission.system)return false;
 if(e.kind==='lane'&&greyhavenReturn(true)?.rejoin&&(e!==bellLane()||greyhavenCoastTarget(e))){
  flight.auto=null;flight.cruise=false;flight.throttle=0;notify(bellOrders()[0]);return true;
 }
 if(bellCrossing(e)&&bellState().windowEntry&&inInteractionRange(e,flight.pos)&&
    (bellState().completedCall!=='joined'||dist(bellShip('quill')?.pos||bellPosition,e.pos)>1000)){
  flight.auto=null;flight.cruise=false;flight.charge=0;flight.throttle=0;
  flight.gateQueued=true;save();notify('Jump queued · waiting for the Long Measure.');return true;
 }
 if(bellCrossing(e)&&dist(flight.pos,e.pos)<300&&dist(bellShip('quill')?.pos||bellPosition,e.pos)>1000){
  flight.auto=null;flight.cruise=false;flight.charge=0;flight.throttle=0;notify('Hold at the hole until the Long Measure joins you.');return true;
 }
 if((['gate','hole'].includes(e.kind)&&!bellCrossing(e))||e.kind==='station'||e.kind==='planet'){flight.auto=null;flight.cruise=false;flight.throttle=0;notify(bellOrders()[0]);return true}return false;
}
function finishBellLeg(arriving){
 const m=p.mission,q=bellShip('quill');if(q)m.quillHull=Math.max(1,q.health);
 if(bellLeg()==='convoy'){
  if(m.bellFlight?.windowEntry||p.bellSurvey&&p.greyhavenSurvey&&p.oreApproach==='outer')m.bellCalls=[];
  m.convoyStores={};
  for(const e of world.filter(e=>e.bellRole&&!e.bellFoe&&!e.dead))m.convoyStores[e.bellRole]={health:e.health,shield:e.shield};
 }
 if(p.bellSurvey&&bellLeg()==='station')releaseMineWatch();
 for(const e of world.filter(e=>e.bellRole&&!e.bellFoe&&!e.dead)){
  e.mission=false;e.pastBell=true;delete e.bellRole;const port=bellLeg()==='station'?bellPort():bellLeg()==='inbound'?laneRoutePort('Leeds'):null;
  if(port){e.routeDestination=port.id;e.routeWait=0}
 }
 progressStage(arriving);save();
}
function bellOpponent(e){
 const nearestAt=(a,b)=>dist(a.pos,e.pos)-dist(b.pos,e.pos);
 if(!e.bellFoe){
  if(e.bellRole==='quill')return null;
  let threats=bellFoes().filter(sensorVisible);
  const s=bellState();
  if(s.surveyConvoy&&s.phase==='ambush'&&s.time>=6){
   const gunboat=bellShip('ambush-gun'),transport=bellShip('quill');
   if(e.bellRole==='pike0'&&gunboat&&sensorVisible(gunboat))return gunboat;
   if(transport&&e.bellRole!=='pike0'){
    if(dist(e.pos,transport.pos)>800)return null;
    threats=threats.filter(q=>dist(q.pos,transport.pos)<=800);
   }
  }
  return threats.filter(q=>dist(q.pos,e.pos)<800).sort(nearestAt)[0];
 }
 if(e.gunboat||e.bellSlot%3===2)return bellShip('quill')||bellPort();
 if(p.bellSurvey&&bellLeg()==='station'&&dist(flight.pos,bellPosition)>2000)return bellPort();
 if(e.bellSlot%3===1)return world.filter(q=>!q.dead&&!q.docked&&q.bellRole&&!q.bellFoe&&q.bellRole!=='quill'&&dist(q.pos,e.pos)<850).sort(nearestAt)[0]||null;
 return null;
}
// Five attackers can break an 1,800 point frame in about 70 seconds, sooner
// than a pilot with loose aim clears them. Ace keeps that margin.
function mineFrameHull(){return prefs.difficulty==='Ace'?1800:2700}
function mineHullFloor(e){
 if(e.bellFoe&&p.mission?.bellFlight?.surveyConvoy&&e.cloak>=.99)return e.maxHealth;
 if(!p.bellSurvey||bellLeg()!=='station'||!e.bellRole&&!e.bellStation)return 0;
 const s=bellState();
 if(s.phase!=='battle')return e.maxHealth;
 if(!s.weaponsFree&&(e.bellStation||e.gunboat))return e.maxHealth*(e.bellStation?.8:.9);
 return 0;
}
function bellRaidCloak(s){return s.phase==='start'?clamp(2-s.time,0,1):0}
function repairBellHull(role,fraction){
 const ship=bellShip(role);
 if(ship)ship.health=Math.min(ship.maxHealth,ship.health+ship.maxHealth*fraction);
}
function checkBellTransportHull(s,q){
 if(q.health<=q.maxHealth*.6)bellCall('hullLow');
 if(q.health<=q.maxHealth*.3&&!s.heard.includes('hullCritical')){
  bellCall('hullCritical');repairBellHull('quill',.45);save();
 }
}
function bellPicketCloak(e,s){
 if(s.phase!=='ambush')return 1;
 const reveal=e.bellSlot>=3?6:1;
 return 1-smoothStep(clamp((s.time-reveal)/.8,0,1));
}
// With cruise disabled the Long Measure can still fly on its main engines.
const bellLimpCourse=[[-6880,400,-18808],[-6830,-400,-18482],[-6450,400,-18150],[-6200,-400,-18370],[-6550,0,-18700]];
function moveBellInbound(e,s,dt){
 const arrival=resolveEscortLane(s.arrivalRelay);
 if(!arrival)return false;
 const role=e.bellRole,atRelay=s.atRelay??=[];
 if(s.coastArrival&&!atRelay.includes(role)&&!e.npcLane&&dist(e.pos,arrival.pos)<850)atRelay.push(role);
 if(e.npcLane){
  const lane=e.npcLane;updateNpcLane(e,dt);
  if(!e.npcLane&&lane.age>=lane.duration){
   if(lane.exit===arrival.id&&!atRelay.includes(role))atRelay.push(role);
   else if(atRelay.includes(role)&&s.homeOrders)(s.reverseExit??=[]).push(role);
  }
  return true;
 }
 if(e.pendingLane){
  const entry=resolveEscortLane(e.pendingLane);
  if(!entry)return false;
  const axis=V.unit(V.sub(arrival.pos,entry.pos));
  const approach=V.sub(greyhavenWingMouth(e,entry,arrival),V.mul(axis,105));
  const gap=dist(e.pos,approach);
  if(gap>28){steerPatrol(e,approach,Math.min(500,gap*3),dt);return true}
  if(startNpcLane(e,entry,arrival))delete e.pendingLane;
  return true;
 }
 const lead=bellShip('pike0')||bellShip('pike1')||bellShip('pike2')||bellShip('quill');
 if(lead&&atRelay.includes(lead.bellRole)&&!s.releaseCalled){
  s.releaseCalled=true;
  if(lead.bellRole!=='quill')bellCall('watchRelease');
  bellCall('pad');
 }
 if(!atRelay.includes(role)||!s.homeOrders){
  if(!atRelay.includes(role))return false;
  // Hold outside the relay bore while the rest of the formation clears it.
  const source=getE(arrival.gridRings?.[0]??arrival.mate);
  if(!source)return false;
  const axis=V.unit(V.sub(arrival.pos,source.pos));
  const slot=greyhavenLaneSlot(e,arrival,axis)||[0,0,0];
  // After a final-span outage the ships coast up from behind the
  // housing. Pass through the opening before fanning out to hold.
  const depth=V.dot(V.sub(e.pos,arrival.pos),axis);
  const hold=depth<60?V.add(V.mul(axis,depth< -120?-85:82),slot):V.add(V.mul(axis,130),V.mul(slot,2.7));
  steerPatrol(e,V.add(arrival.pos,hold),70,dt);return true;
 }
 if(role==='quill'){
  const frame=berthFrame(laneRoutePort('Leeds'));
  const hold=V.add(frame.mouth,V.mul(frame.axis,800));
  steerPatrol(e,hold,50,dt);return true;
 }
 if(!s.reverseExit?.includes(role)){
  if(dist(e.pos,arrival.pos)>125){steerPatrol(e,arrival.pos,240,dt);return true}
  const exit=getE(arrival.gridRings?.[0])||getE(arrival.mate);
  if(exit)startNpcLane(e,arrival,exit);
 }else{
  const hole=laneRoutePort('hole:Dublin');
  if(hole&&steerPatrol(e,hole.pos,500,dt)){
   (s.departed??=[]).push(role);delete s.ships[role];e.dead=true;
   effect3D('shield',hole.pos,20);save();
  }
 }
 return true;
}
function moveBell(e,dt){
 if(advanceBellDeparture(e,dt))return true;
 const inbound=p.mission?.bellFlight;
 if(inbound?.surveyInbound&&moveBellInbound(e,inbound,dt))return true;
 if(bellLeg()==='station'){
  const s=bellState();if(p.bellSurvey&&e.bellFoe)e.cloak=bellRaidCloak(s);
  if(s.phase!=='battle'||s.standoff)return true;
 }
 if(bellState().surveyConvoy&&e.bellRole.startsWith('ambush-')){
  e.cloak=bellPicketCloak(e,bellState());
  if(e.cloak>=.99)return true;
  if(e.bellRole==='ambush-0'){
   const gunboat=bellShip('ambush-gun');
   if(gunboat&&dist(e.pos,gunboat.pos)>800){followWingSlot(e,dt,[90,25,-95],gunboat);return true}
  }
 }
 if(e.npcLane&&updateNpcLane(e,dt))return true;
 if(e.pendingLane){
  const l=resolveEscortLane(e.pendingLane);
  if(l&&dist(e.pos,l.pos)>140){steerPatrol(e,l.pos,520,dt);return true}
  delete e.pendingLane;if(l&&startNpcLane(e,l))return true;
 }
 if(e.gunboat){
  const victim=bellOpponent(e);
  if(victim){
   const aim=victim.bellStation?{id:victim.id,pos:berthFrame(victim).mouth}:victim;
   if(p.bellSurvey&&victim.bellStation){
    const frame=berthFrame(victim),firingPoint=mountToWorld([32,55,265],frame.mouth,frame.basis,1);
    steerPatrol(e,firingPoint,48,dt);
   }else if(dist(aim.pos,e.pos)>460)steerPatrol(e,aim.pos,48,dt);
   if(dist(aim.pos,e.pos)<1100)updateDefenseBattery(e,aim,dt);
  }
  return true;
 }
 if(e.bellFoe||bellOpponent(e))return false;
 if(e.bellRole==='quill'){
  const s=bellState();
  if(s.surveyConvoy&&s.phase==='ambush'&&s.time>=6){
   const i=s.evadeLeg||0,target=bellSurveyPoint(...bellLimpCourse[i]);
   if(dist(e.pos,target)<200)s.evadeLeg=(i+1)%bellLimpCourse.length;
   else steerPatrol(e,target,50,dt);
   return true;
  }
  if(s.phase==='start'&&s.leg==='convoy'||s.phase==='ambush'&&!s.pump){e.vel=V.mul(e.vel,Math.exp(-dt*2));e.pos=V.add(e.pos,V.mul(e.vel,dt));return true}
  followWingSlot(e,dt,s.surveyConvoy?[50,50,-150]:[-100,35,-150]);return true;
 }
 if(e.bellRole.startsWith('mine')){steerPatrol(e,V.add(bellPosition,[50,150,85]),50,dt);return true}
 const escortSlot=e.bellRole==='pike2'?[25,-65,-270]:[e.bellRole==='pike0'?90:-150,45,-30];
 if(bellState().surveyConvoy){
  const transport=bellShip('quill');if(!transport||transport.npcPort||transport.docked)return true;
  followWingSlot(e,dt,escortSlot,transport);
 }else followWingSlot(e,dt,escortSlot);
 return true;
}
const mineHailCalls=['mayday','demand','refuseBoarding','help','openFire'];
const mineRecorderFields=['gun','mounts','turretMounts','gunStock','gunOwned','gunWear','kills','cargo','clearedBellCharges','rep','credits'];
function retryGreyhavenConvoy(){
 const point=p.mission.bellFlight.returnEntry;
 p=restoreStoryCombatPilot(point);p.mission.bellFlight.returnEntry=point;
 p.port=null;p.loc=null;AudioDeck.stopVoice();radio=null;warp=null;stack.length=0;
 spawnLocal();enterFlight();
 const hole=laneRoutePort('hole:Dublin');flight.pos=V.add(hole.pos,[40,200,100]);
 selectBell();save();
}
function retryBellWindow(){
 const point=p.mission.bellFlight.windowEntry;
 p=restoreStoryCombatPilot(point);p.mission.bellFlight.windowEntry=point;
 // This retry begins at the cleared hole. Replay its two orders, even if the
 // checkpoint was written while a transmission from the fight was on air.
 const s=p.mission.bellFlight;delete s.onAir;delete s.completedCall;
 p.mission.bellCalls=p.mission.lostWatch?.includes(0)?['window']:['window','clear'];
 radio=null;AudioDeck.stopVoice();warp=null;stack.length=0;routeEnd=p.route;
 spawnLocal(true);enterFlight();selectBell();save();
}
function updateBellSeparation(s){
 const q=bellShip('quill');
 const limit=s.leg==='inbound'||s.phase==='screen'?4000:5000;
 const watching=s.leg==='inbound'?p.mission.bellTether:
  s.surveyConvoy&&(['start','run','screen'].includes(s.phase)||s.phase==='ambush'&&s.time<6);
 const far=watching&&q&&!transit&&!q.npcLane&&!q.npcPort&&!q.docked&&dist(flight.pos,q.pos)>limit;
 if(!!s.separated===!!far)return;
 const calls=p.mission.bellCalls??=[];
 if(far){
  s.separated=true;
  if(!calls.includes('returnToWing'))calls.push('returnToWing');
  notify('Return to the Long Measure · '+num(dist(flight.pos,q.pos))+' m');
 }else{
  delete s.separated;p.mission.bellCalls=calls.filter(key=>key!=='returnToWing');
 }
 // Objective follows a recall and then returns to the route. Keep a
 // manually selected contact, and leave lane exit markers alone.
 if(!transit){
  const previous=objectiveId,goal=bellObjective();
  if(goal){
   objectiveId=goal.id;
   if(!target()||focusId===previous)focusId=goal.id;
  }
 }
 save();
}
function updateBellWindow(s,dt,from){
 if(s.missedWindow){
  if(s.completedCall==='missed'){s.windowLost=true;save();mode='dead';AudioDeck.stopVoice();deathPage()}
  return;
 }
 if(s.joinedWindow){
  if(flight.gateQueued&&s.completedCall==='joined'&&dist(bellShip('quill')?.pos||bellPosition,bellHole().pos)<=1000){
   flight.gateQueued=false;maneuver('dock',bellHole());
  }
  return;
 }
 if(!s.windowOrdered){
  if(s.completedCall!=='clear'&&!(s.completedCall==='window'&&!bellShip('pike0')))return;
  s.windowOrdered=true;s.windowTime=0;save();
 }
 const hole=bellHole(),range=dist(flight.pos,hole.pos);
 if(segmentGap(from||flight.pos,flight.pos,hole.pos)<=1000){
  s.joinedWindow=true;
  p.mission.bellCalls=p.mission.bellCalls.filter(key=>key!=='closing');
  bellCall('joined');save();return;
 }
 if(s.warnedWindow&&range<=2300)return;
 s.windowTime+=dt;
 if(!s.warnedWindow&&s.windowTime>=20){
  s.warnedWindow=true;s.windowTime=0;bellCall('closing');save();
 }else if(s.warnedWindow&&s.windowTime>=25){
  s.missedWindow=true;bellCall('missed');save();
 }
}
function recordMineApproach(s){
 const point=shortcutCheckpoint();
 point.gear=JSON.parse(JSON.stringify(Object.fromEntries(mineRecorderFields.map(k=>[k,p[k]??null]))));
 point.section=s.section;point.heard=s.heard.slice();point.paid=(p.mission.paidBell||[]).slice();
 s.recorder=point;
}
function retryMineApproach(){
 const m=p.mission,point=m.bellFlight.recorder;
 for(const [key,value] of Object.entries(point.gear)){
  if(value===null)delete p[key];else p[key]=JSON.parse(JSON.stringify(value));
 }
 m.paidBell=point.paid.slice();m.bellCalls=mineHailCalls.slice();
 m.bellFlight={leg:'station',phase:'challenge',section:point.section,time:0,ships:{},lost:[],heard:point.heard.slice(),recorder:point};
 AudioDeck.stopVoice();radio=null;releaseInputs();p.loc=point;spawnLocal(true);enterFlight();restoreShortcutPilot(point);
 selectBell();save();
}
function bellLoss(e,credit){
 if(!e.bellRole&&!e.bellStation||!bellLeg()&&!bellLandingFlight())return false;
 const s=bellState();
 if(e.bellRole==='quill'&&s.surveyInbound){
  s.transportLost=true;save();mode='dead';AudioDeck.stopVoice();deathPage();return true;
 }
 if(e.bellRole==='quill'&&s.windowEntry){
  s.windowLost=true;save();mode='dead';AudioDeck.stopVoice();deathPage();return true;
 }
 if(e.bellStation&&s.recorder){
  s.mineLost=true;save();mode='dead';AudioDeck.stopVoice();deathPage();return true;
 }
 if(e.bellRole==='quill'||e.bellStation){
  const checkpoint=s.leg==='inbound'?(bellLane()?.pos||flight.pos):s.phase==='ambush'?s.contact:['screen','hole'].includes(s.phase)?bellHole().pos:bellPosition;
  world=world.filter(q=>!q.bellRole&&!(q.bellStation&&s.leg==='station'));s.ships={};s.lost=[];s.station=null;s.pump=false;s.time=0;delete s.clearTime;
  if(s.surveyConvoy){
   const repeat=['hullLow','hullCritical','splitGuard','firstInterceptor','driveReport','gunLeft','fightersLeft','restart','pumpClear','leadAgain','aloneLead'];
   s.heard=s.heard.filter(key=>!repeat.includes(key));
   p.mission.bellCalls=(p.mission.bellCalls||[]).filter(key=>!repeat.includes(key));
   if(repeat.includes(s.onAir))delete s.onAir;
   delete s.completedCall;delete s.screenClearAt;delete s.driveReportAt;
  }
  delete s.transit;transit=null;delete p.mission.quillHull;flight.pos=V.add(checkpoint,[0,260,-500]);flight.vel=[0,0,0];flight.speed=0;flight.auto=null;flight.cruise=false;flight.charge=0;bolts=[];
  buildBell();for(const ally of world.filter(q=>q.bellRole&&!q.bellFoe&&s.leg!=='station')){
   const side=ally.bellRole==='quill'?0:ally.bellRole==='pike0'?-110:110;ally.pos=V.add(checkpoint,[side,120,ally.bellRole==='pike2'?-420:-280]);ally.vel=[0,0,0];
  }
  selectBell();save();notify('Convoy checkpoint restored · '+e.name+' was lost');return true;
 }
 const role=e.bellRole;s.lost.push(role);delete s.ships[role];
 if(p.bellSurvey&&s.leg==='station'&&s.phase==='battle'){
  if(e.gunboat)bellCall('gunGone');
  else if(e.bellFoe){
   const remaining=bellFoes().filter(q=>!q.gunboat).length;
   if(remaining>0)bellCall(['heavyThree','heavyTwo','heavyOne'][remaining-1]);
  }else{
   const lost=s.lost.filter(r=>r.startsWith('mine')).length;
   if(role.startsWith('mine'))bellCall(['watchOne','watchTwo','watchThree','watchGone'][lost-1]);
  }
 }
 if(s.surveyConvoy&&s.phase==='ambush'&&e.bellFoe){
  if(!e.gunboat){
   bellCall('firstInterceptor');
   if(bellShip('ambush-gun')&&bellFoes().every(q=>q.gunboat))bellCall('gunLeft');
  }
  // The original flight consists of a gunboat and three interceptors.
  // Additional reinforcements have their own slots in the expanded wing.
  if(!s.heard.includes('driveReport')&&s.driveReportAt==null&&
     ['ambush-gun','ambush-0','ambush-1','ambush-2'].filter(id=>s.lost.includes(id)).length>=3)s.driveReportAt=s.time+2;
 }
 if(role.startsWith('pike')){
  (p.mission.lostWatch??=[]).push(Number(role.slice(-1)));
  if(s.surveyConvoy&&['ambush','approach','screen'].includes(s.phase)){
   if(role==='pike1')bellCall('lostTwo');
   if(role==='pike2')bellCall('lostThree');
  }
 }
 const key=s.leg+'/'+role,paid=p.mission.paidBell??=[];
 if(e.bellFoe){
  dropStorySalvage(e,'bell',key);
  if(credit&&!paid.includes(key)){paid.push(key);p.kills++}
 }
 if(focusId===e.id||objectiveId===e.id)selectBell();save();return true;
}
function updateBell(dt,from){
 const s=bellState();if(s.mineLost||s.windowLost||s.transportLost)return;s.time+=dt;if(s.leg!=='station')updateBellSeparation(s);speakBell(dt);
 if(s.leg==='station'){
  if(p.bellSurvey&&(innerOreCourse()||['approach','challenge','battle'].includes(s.phase)||segmentGap(from||flight.pos,flight.pos,bellPosition)<=6000)){
   updateSurveyedMine(s,from);return;
  }
  if(s.phase==='start'){
   bellCall('lane');if(s.time>10)bellCall('coat','invitation');
   const frame=bellLane();
   const crossing=frame&&from?gateCrossingFraction(from,flight.pos,frame):null;
   if(crossing!==null){
    const radius=dist(V.mix(from,flight.pos,crossing),frame.pos);
    if(radius<frame.scale*1.89){
     const flyingCourse=flight.auto===frame.id;
     exitBellLane(frame);
     if(flyingCourse){flight.auto=bellObjective().id;flight.autoMode='goto';}
    }else if(radius<320)notify('Missed ore ring '+(s.section+1)+' · circle back and cross through the opening.');
   }
  }
  if(s.phase==='lamp'&&dist(flight.pos,bellLamp)<420)setBellPhase('approach');
  if(!p.bellSurvey&&s.phase==='approach'&&dist(flight.pos,bellPosition)<2850){bellCall('demand','refuseBoarding');setBellPhase('challenge')}
  else if(s.phase==='challenge'&&s.time>=18){bellCall('openFire','mayday','help');setBellPhase('battle')}
  else if(s.phase==='battle'&&!bellFoes().length){bellCall('dock');finishBellLeg()}
 }else if(s.leg==='convoy'){
  const q=bellShip('quill');if(!q)return;
  if(s.surveyConvoy&&['ambush','approach','screen'].includes(s.phase))checkBellTransportHull(s,q);
  if(s.phase==='start'){
   if(!s.surveyConvoy||s.time>=9)bellCall('rendezvous');
   const ready=s.surveyConvoy?s.rendezvousAnswered||s.completedCall==='rendezvous':s.time>3;
   if(ready&&!q.npcPort&&!q.docked&&dist(flight.pos,q.pos)<(s.surveyConvoy?500:350)){
    if(s.surveyConvoy)bellCall('oil','phase');else bellCall('phase','oil');
    setBellPhase('run');
   }
  }else if(s.phase==='run'&&(s.surveyConvoy?segmentGap(from||flight.pos,flight.pos,bellConvoyFix(s))<=1500:
   dist(flight.pos,bellAmbush)<950&&dist(q.pos,bellAmbush)<1250)){
   // setBellPhase writes the checkpoint. The call belongs to that same save.
   s.contact=q.pos.slice();bellCall('siege','screen');setBellPhase('ambush');
   effect3D('shield',q.pos,27);q.driveOut=true;
  }else if(s.phase==='ambush'){
   if(s.driveReportAt!=null&&s.time>=s.driveReportAt){
    bellCall('driveReport');delete s.driveReportAt;
   }
   if(s.surveyConvoy&&s.time>=6&&!s.heard.includes('splitGuard')&&bellShip('ambush-gun'))bellCall('splitGuard');
   if(objectiveId===q.id&&bellFoes().some(sensorVisible)){
    const previous=objectiveId;objectiveId=bellObjective().id;if(focusId===previous)focusId=objectiveId;
   }
   if(!s.pump&&!bellShip('ambush-gun')){
    s.pump=true;q.driveOut=false;
    if(s.surveyConvoy&&bellFoes().length)bellCall('restart','fightersLeft');
    else bellCall(s.surveyConvoy?'pumpClear':'restart');
    save();
   }
   if(!bellFoes().length){
    const order=bellShip('pike0')?'leadAgain':'aloneLead';
    if(s.driveReportAt!=null)return;
    bellCall(order);
    if(s.surveyConvoy){
     if(s.completedCall!==order)return;
     repairBellHull('quill',.85);repairBellHull('pike0',.75);
     s.heard=s.heard.filter(key=>key!=='hullLow'&&key!=='hullCritical');
    }
    setBellPhase('approach');
   }
  }else if(s.phase==='approach'&&(s.surveyConvoy?segmentGap(from||flight.pos,flight.pos,bellHole().pos)<=3200:
   dist(flight.pos,bellHole().pos)<1600&&dist(q.pos,bellHole().pos)<1850)){
   bellCall('block');setBellPhase('screen');
  }else if(s.phase==='screen'){
   if(s.surveyConvoy){
    if(s.time-dt<6&&Math.floor(s.time/3)>Math.floor((s.time-dt)/3)){
     const waiting=bellFoes().length===0;buildBell();if(waiting)selectBell();
    }
    if(s.time<6||bellFoes().length)return;
    s.screenClearAt??=s.time;if(s.time-s.screenClearAt<2)return;
   }else if(bellFoes().length)return;
   if(s.surveyConvoy){
    repairBellHull('quill',.4);
    for(const role of ['pike0','pike1','pike2'])repairBellHull(role,.3);
    bellCall('window');if(bellShip('pike0'))bellCall('clear');
    setBellPhase('hole');s.windowEntry=JSON.parse(JSON.stringify(p));save();
   }else{bellCall(bellShip('pike0')?'clear':'aloneClear');setBellPhase('hole')}
  }else if(s.phase==='hole'&&s.windowEntry)updateBellWindow(s,dt,from);
 }else if(s.leg==='inbound'){
  if(s.rejoin?.coast&&finishGreyhavenCoast(true))return;
  if(s.surveyInbound&&!p.mission.lostWatch?.includes(0))bellCall('countHome','home','takeWing');
  else bellCall('home');
 }
}
function updateSurveyedMine(s,from){
 const port=bellPort();
 if(['start','approach','lamp'].includes(s.phase)){
  bellCall('lane');if(s.time>10&&s.phase==='start')bellCall('coat','invitation');
  // The mine listens independently of the old lane order, including a direct approach.
  if(segmentGap(from||flight.pos,flight.pos,port.pos)<=6000){
   const closing=flight.auto===objectiveId;
   // The dock watch takes the frequency as soon as the pilot enters range.
   // Let the sentence on air finish and clear any unsent departure chatter.
   p.mission.bellCalls=[];
   setBellPhase('challenge');
   if(closing){flight.auto=bellObjective().id;flight.autoMode='goto'}
   bellCall(...mineHailCalls);recordMineApproach(s);save();
  }else if(s.phase==='start'){
   const fix=bellObjective();
   if(segmentGap(from||flight.pos,flight.pos,fix.pos)<=150){
    const following=flight.auto===fix.id;
    setBellPhase('approach');bellCall('lead');save();
    if(following){flight.auto=bellObjective().id;flight.autoMode='goto'}
   }
  }
 }else if(s.phase==='challenge'||s.phase==='battle'){
  // speakBell removes a line from the queue when it actually starts playing.
  // The current call is saved and replays after a fresh browser session.
  // The refusal gives Rook the initiative. Older saves already in
  // combat have no standoff marker and must not suspend a live fight.
  if(s.phase==='challenge'&&s.completedCall==='refuseBoarding'){
   s.standoff=true;setBellPhase('battle');
  }
  if(s.completedCall==='openFire'&&!s.weaponsFree){
   delete s.standoff;s.weaponsFree=true;save();
  }
  if(s.phase==='battle'&&s.weaponsFree&&!bellFoes().length){
   s.clearTime??=s.time;
   if(s.time-s.clearTime>=2){
    p.mission.bellCalls=p.mission.bellCalls.filter(key=>key==='gunGone'||key.startsWith('watch'));
    bellCall('dock');finishBellLeg();
   }
  }
 }
}
function bellHomeBrief(){
 if(!p.port){
  const guide=greyhavenEscortGuide();
  return guide?guide.title+' '+guide.hint+(guide.control?' Objective (N) → Dock (F3)':''):'Dock at Greyhaven’s landing ring. Senet is waiting at Tobin’s shop.';
 }
 if(!bellRoom())return 'Launch and dock at Greyhaven. Senet is waiting at Tobin’s shop.';
 if(lastPortTab!=='bell')return 'Quill is on Greyhaven. Concourse → Go to the equipment shop to meet Senet.';
 const key=bellLines('home')[p.mission.bellLine||0];
 if(['lostPike','lostWing','losses'].includes(key)){
  const names=bellEscortRoster.filter((e,i)=>p.mission.lostWatch.includes(i)).map(e=>e.name);
  return 'Lost on the crossing · '+names.join(', ')+'. The families at Bellwether need to hear it from the crew.';
 }
 if(['anger','missing','silence','forgive'].includes(key))return 'Senet thought Quill had died. Hear why he never sent word.';
 if(['marks','ink','mine'].includes(key))return 'The panels are here. Senet and Quill can finally compare their notes.';
 if(['knock','inquire','refuse','warn'].includes(key))return 'Stay behind the counter with the scientists. Let Tobin answer the door.';
 if(key==='leave'||key==='next')return 'The examiners are watching the exits. Hear Kade’s plan to get both scientists out.';
 return 'Quill is back. Senet has the panels from Wick Sound.';
}
function bellBrief(st){
 if(st.bellRoom==='home')return bellHomeBrief();
 const m=p.mission;
 if(st.bellFlight){
  if(!p.port){
   const guide=greyhavenEscortGuide();
   return guide?[guide.title,guide.hint].join(' '):bellOrders().join(' ');
  }
  if(st.bellFlight==='convoy'&&p.port==='Bellwether Mine')return 'Quill needs his instruments to read Senet’s panels. Launch and meet his transport, the Long Measure, at the ore loader.';
  return;
 }
 if(st.bellRoom!=='mine')return;
 if(!p.port)return bellLandingOrders().join(' ');
 if(!bellRoom())return 'Launch and dock at Bellwether Mine to find Quill.';
 if(lastPortTab?.startsWith('bellWindow-'))return 'Choose Return to Quill to continue on the loading apron.';
 if(lastPortTab!=='bell')return 'Concourse → Meet the mine crew. Ask for Rowan Quill.';
 const key=bellLines('mine')[m.bellLine||0];
 if(key==='stop'){
  if(m.ticketSide&&m.brakeSide)return 'Compare the dates on both papers. Show Quill both papers or go back to the ticket.';
  if(m.ticketSide)return 'Turn the ticket over. '+(p.lastCar?.matched?'Compare the brake log or put the ticket away.':'Put the ticket away to choose what to show Quill.');
  return 'Quill needs proof you know Senet. Describe her field print'+(carriesKezTicket()?' or show the lift receipt.':'.');
 }
 if(key==='thumbprint')return 'Read the brake log, then choose Return to Quill.';
 if(key==='sure')return 'Quill will fly his own transport. Return to the landing deck and Launch to escort him to Greyhaven.';
 if(['receipt','print','ask','safe','agree'].includes(key))return 'Senet has the panels at Tobin’s shop. Find out what Quill needs to come to Greyhaven.';
 if(key==='challenge'||key==='stayed')return 'Quill thinks Rook is another examiner. He needs more than Senet’s name.';
 return 'Senet sent Rook to bring Quill home. Hollis supplied the route to Bellwether.';
}
function bellLandingOrders(){
 const docking=flight.autoMode==='dock'&&getE(flight.auto)?.bellStation;
 return ['Meet Quill on the loading apron.',docking?'Docking at Bellwether Mine.':
  navigator.maxTouchPoints>0?'Orders → '+(bellMineControl(step())?.label||'Dock at Bellwether'):'Objective (N) → Dock (F3) at Bellwether Mine'];
}
function bellMineControl(st){
 if(mode!=='flight'||transit||warp||flight.sequence||flight.dockingWait||p.system!==p.mission?.system)return;
 const dock=st?.bellRoom==='mine';
 if(!dock&&(st?.bellFlight!=='station'||!['start','lamp','approach'].includes(bellState().phase)))return;
 const e=obj();
 if(!e||e.dead||(dock?!e.bellStation:!bellApproachFix(e))||flight.auto===e.id&&flight.autoMode===(dock?'dock':'goto'))return;
 const select=target()!==e,key=select?'KeyN':dock?'F3':'F2';
 return {label:select?'Select '+DisplayNames.text(e.name):dock?'Dock at Bellwether':'Go to '+DisplayNames.text(e.name),action:'minehelm:'+key+'/'+e.id};
}
function bellMineHelm(key){
 if(bellMineControl(step())?.action==='minehelm:'+key)keyFlight(key.split('/')[0],{});
}
// Use the same assignments as the raiders. Orders can offer a new lock,
// but changing formation or losing a pilot must never pull the trigger or
// take a manual selection away from the player.
function bellDefenseGuide(s){
 if(s.separated||s.standoff||s.clearTime!=null)return;
 const mine=s.leg==='station'&&s.phase==='battle';
 if(!mine&&!(s.leg==='convoy'&&['ambush','screen'].includes(s.phase)))return;
 const asset=mine?bellPort():bellShip('quill');
 if(!asset)return;
 const foes=bellFoes().filter(e=>sensorVisible(e)&&isHostile(e));
 if(!foes.length)return;
 const hull=(mine?'Mine':'Long Measure')+' '+convoyHull(asset)+'%';
 const gunboat=foes.find(e=>e.gunboat);
 const count=foes.length;
 const title=mine?'Defend the pressure doors · '+count+' hostile'+(count===1?'':'s'):
  gunboat?'Destroy the gunboat disabling Quill’s drive.':
  s.phase==='ambush'&&count>1?'Clear the remaining interceptors · '+count:
  'Protect Quill · '+count+' interceptor'+(count===1?'':'s')+' on scope';
 // After the disruptor, cover the most damaged ship under attack. Keep
 // the current lock on ties, otherwise take the nearer of two attackers.
 let mark,cover,best=Infinity;
 for(const foe of foes){
  if(gunboat&&foe!==gunboat)continue;
  const victim=bellOpponent(foe);
  const risk=victim?convoyHull(victim):101;
  if(risk>best)continue;
  if(risk===best){
   if(mark===target())continue;
   if(foe!==target()&&dist(mark.pos,flight.pos)<=dist(foe.pos,flight.pos))continue;
  }
  mark=foe;cover=victim;best=risk;
 }
 const name=mark.gunboat?'gunboat':(mine?'fighter ':'interceptor ')+(mark.bellSlot+1);
 const wing=cover&&cover!==asset?cover.name.split(' · ')[0]:null;
 const gap=dist(flight.pos,mark.pos),range=displayDistance(gap);
 const hint=wing?'Cover '+wing+' · '+best+'% hull · '+name+' at '+range:
  hull+' · '+name+' · '+range+(gap>gun().range?' · Close in':'');
 const shortHint=(wing?'Cover '+wing+' '+best+'%':hull)+' · '+range.replace(' ','\u00a0');
 const guide={title,hint,shortHint};
 if(mark!==target()&&mode==='flight'&&!transit&&!warp&&!flight.sequence&&!flight.dockingWait){
  guide.control={label:'Target '+name,action:'convoyhelm:cover/'+s.leg+'/'+s.phase+'/'+mark.id};
 }
 return guide;
}
function bellConvoyGuide(){
 const leg=bellLeg();
 if(!leg||p.port||p.system!==p.mission.system)return;
 const s=bellState(),defense=bellDefenseGuide(s);
 if(defense||leg==='station')return defense;
 const q=bellShip('quill'),e=obj();
 const order=(title,hint,key,label)=>{
  const guide={title,hint};
  if(!key||!e||transit||warp||flight.sequence||flight.dockingWait||mode!=='flight')return guide;
  const select=target()!==e;
  guide.control={label:select?'Select '+DisplayNames.text(e.name):label,
   action:'convoyhelm:'+(select?'KeyN':key)+'/'+leg+'/'+s.phase+'/'+e.id};
  return guide;
 };
 if(transit?.hole)return order('Crossing to Greyhaven.','Stay with the Long Measure.');
 const flying=e&&flight.auto===e.id&&flight.autoMode;
 const approach=(title,hint,label)=>flying==='goto'?order(title,'Autopilot · '+e.name):order(title,hint,'F2',label);
 if(s.separated&&q){
  const range=displayDistance(dist(q.pos,flight.pos));
  return approach('Return to the Long Measure · '+range,'Objective (N) → Go To (F2)','Rejoin Quill');
 }
 if(leg!=='convoy'||!q)return;
 if(s.phase==='start'){
  const ready=s.surveyConvoy?s.rendezvousAnswered||s.completedCall==='rendezvous':s.time>3;
  const radius=s.surveyConvoy?500:350;
  if(q.npcPort||q.docked)return order('Meet Quill at the ore loader.','Wait for the Long Measure to clear the bay.');
  if(dist(flight.pos,q.pos)<radius&&!ready)return order('Hold alongside Quill.','Listen for the Long Measure on the convoy channel.');
  return approach('Meet Quill · within '+radius+' m','Objective (N) → Go To (F2)','Go to Quill');
 }
 if(s.phase==='run'||s.phase==='approach'){
  const lead=s.phase==='run';
  return approach(lead?'Lead Quill to the survey fix.':'Lead Quill to the Greyhaven hole.','Objective (N) → Go To (F2)',lead?'Go to survey fix':'Go to approach');
 }
 if(s.phase==='screen'&&s.surveyConvoy&&!bellFoes().length)return s.time<6?
  order('Guard the Long Measure.','The next contact is coming through the hole.'):
  order('Hold by the passage.','Wait for the convoy to regroup.');
 if(s.phase!=='hole')return;
 if(s.missedWindow)return order('Greyhaven passage lost.','Listen to the Long Measure on the convoy channel.');
 if(flight.gateQueued)return order('Jump queued · hold for Quill.','The Long Measure is lining up both drives.');
 if(flying==='dock')return order('Approaching the Greyhaven hole.','Docking autopilot engaged.');
 let title='Take the Greyhaven jump hole.';
 if(s.windowEntry&&!s.joinedWindow){
  if(!s.windowOrdered)title='Queue the jump for Quill’s signal.';
  else{
   const range=dist(flight.pos,bellHole().pos);
   const left=s.warnedWindow?25-s.windowTime:45-s.windowTime;
   title='Close to 1 km · '+(range<=2300?displayDistance(range):Math.max(0,Math.ceil(left))+' s');
  }
 }
 return order(title,'Objective (N) → Dock (F3)','F3','Dock at jump hole');
}
function bellConvoyHelm(key){
 if(bellConvoyGuide()?.control?.action!=='convoyhelm:'+key)return;
 const [code,,,id]=key.split('/');
 if(code==='cover'){
  const contact=getE(+id);
  if(contact){focusId=contact.id;notify(contact.name,1200)}
 }else keyFlight(code,{});
}
function bellOrders(guide=bellConvoyGuide()){
 if(guide)return [guide.title,guide.hint];
 const s=bellState(),q=bellShip('quill');
 if(s.standoff)return ['Cover the pressure doors.','Hold for the examiner’s order or engage first.'];
 if(s.leg==='station'&&s.clearTime!=null)return ['Hold for Bellwether docking clearance.','The pressure lock is cycling.'];
 if(s.leg==='station'){
  if(s.phase==='battle')return ['Defend the mine’s pressure doors.',bellFoes().length+' hostile contacts · station hull '+Math.ceil((bellPort()?.health||0)/18)+'%'];
  if(s.phase==='challenge'){
   const title=s.onAir==='refuseBoarding'?'Listen to Pike’s reply.':s.onAir==='demand'||!p.bellSurvey?'Listen to the gunboat’s demand.':'Listen for Bellwether’s distress call.';
   return [title,'Stay near the pressure doors. Docking is on hold.'];
  }
  const goal=bellObjective(),guided=goal&&flight.auto===goal.id&&flight.autoMode==='goto';
  const title=s.phase==='lamp'?'Follow the channel light past the mines.':s.phase==='approach'?'Approach Bellwether’s pressure doors.':
   innerOreCourse()?'Follow Hollis’s survey fix to Quill.':'Fly the unpowered ore lane · ring '+(s.section+1)+' of 5.';
  return [title,guided?'Autopilot · '+goal.name:
   navigator.maxTouchPoints>0?'Orders → '+(bellMineControl(step())?.label||'Go To'):'Objective (N) → Go To (F2)'];
 }
 if(s.surveyConvoy&&s.phase==='ambush'&&!bellFoes().length)return ['Regroup with the Long Measure.','Listen for the convoy’s departure order.'];
 if(s.surveyConvoy&&s.phase==='ambush'&&!s.pump&&!bellFoes().some(sensorVisible))return ['Stay with the Long Measure.','Quill’s drive is down. Watch for contacts.'];
 if(s.surveyInbound&&!s.laneOrdered)return ['Hold formation with the Long Measure.','Listen for Quill’s approach clearance.'];
 if(s.leg==='inbound')return greyhavenRecoveryOrders(true)||['Join the Greyhaven approach lane.','Bring the Long Measure home.'];
 return [({start:'Meet Quill at the ore loader.',run:'Lead Quill to the survey fix.',ambush:s.pump?'Clear the remaining interceptors.':'Destroy the gunboat disabling Quill’s drive.',approach:'Escort Quill to the Greyhaven hole.',screen:'Guard the Long Measure at the hole.',hole:'Take the Greyhaven jump hole.'})[s.phase],'Long Measure hull '+Math.ceil(100*(q?.health||0)/950)+'%'];
}
