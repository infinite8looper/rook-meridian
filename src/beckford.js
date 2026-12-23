'use strict';

// The voice that called abandon ship is now on the other side of the wall.
const wardCalls={
 answer:['Resolute bridge','You heard me on the bridge. This is Ada. I got out too. I still catch myself counting heads.'],
 offer:['Resolute bridge','There’s a tug behind the booms. Her mate can take our patients if we tell her where to put them. Can you work that board?'],
 one:['Resolute bridge','Boat one. My cook keeps asking me to turn the fans off. Even a spoon on a plate hurts his ears.'],
 two:['Resolute bridge','Boat two. The man who held the door for us came out on a canvas cot. We can’t get him up a ladder.'],
 three:['Resolute bridge','Boat three. The twins gave their coats to the little ones. I’ve got them wrapped up together and they’re still shaking.'],
 quiet:['Resolute bridge','Good. He can lie there in the dark. He made me a cake on my first watch. Put my age on it, the devil.'],
 level:['Resolute bridge','Straight across from the lock. Thank you. He wants to know who’s got his boots. I’m wearing them.'],
 warm:['Resolute bridge','I’ll tell them. They used to sit on the hot pipes outside my office and whistle through the grille.'],
 wrong:['Resolute bridge','Wait. Listen to what they need before you put that call through.'],
 go:['Elias Rook','I’ve got a light for every crew I brought in. Tell the mate she can close up as soon as you’re aboard.'],
 stay:['Resolute bridge','I’ll go last. If you hear three taps on the wire, that’s me telling you we made it across.'],
 repeat:['Elias Rook','Three taps. I’ll be listening.']
};

const beckfordTalk={
  door:[
    ['Van Esch','Nami. You brought a visitor. Give me both your coats. If you put them on the air intake the whole place will smell of wet wool.'],
    ['Kade','Doctor, we need a room for a night. I remembered your supply boat only comes once a month.'],
    ['Elias Rook','Those pipes outside are as big as a lane ring. What were you collecting out here?'],
    ['Van Esch','Fuel. We used to pull it straight out of the dust. The first season they sent schoolchildren to see us. After the pressure accident they took us off the school maps.'],
    ['Van Esch','There are cups for forty people on that shelf. I take one down each morning and wash it. Saves me thinking about who sat where.'],
    ['Meridian Wire','Port authorities have released the images of two suspects in the Haven loss. Patrol and licensed recovery pilots may claim a reward for their apprehension.'],
    ['Kade','They’re showing our faces before anyone’s even taken the statements. Doctor, there’s something you should see.']
  ],
  stone:[
    ['Elias Rook','A man from the Haven lift crew carried this home in his coat. He died on the apron before we could get him to a medic.'],
    ['Van Esch','Hold it against the lamp. See the little dark edge inside? It stays put when the stone turns. I’ve spent thirty years sorting core samples. I have no drawer for this.'],
    ['Kade','Can you destroy it? I watched an officer kill a man for holding it in his hand.'],
    ['Elias Rook','If we throw it away we’ve done the one thing his buyer needed. There’ll be nobody left who can tell what Kez died carrying.'],
    ['Van Esch','Rowan Quill. An archaeologist at Scholar’s Reach. We used to play chess through the supply-boat mail. Six months for a bad opening. If anybody has seen one of these, he has.']
  ],
  ticket:['Van Esch','Keep that torn ticket dry. A crystal won’t tell Quill who ordered a delivery. Two halves of the same bit of paper might.'],
  ladder:['Van Esch','Write down the child’s description of the ladder while you still remember it. Quill keeps the find and its history in the same drawer.'],
  alarm:[
    ['Ship computer','Long range contact. Military transponders approaching the array.'],
    ['Kade','They’ve followed us all the way in. Doctor, pack a bag. There’s room behind my seat.'],
    ['Van Esch','My firing board still works. So does the old survey gate out to Wayfarer. I’m sending the coordinates. Leave by the lower collar.'],
    ['Elias Rook','I’ve got them. Thank you for the room.'],
    ['Van Esch','Bring both coats next time. One of these mornings I’d like to wash three cups.']
  ]
};
function beckfordLines(){
 return [...beckfordTalk.door,...beckfordTalk.stone,p.havenStone?.evidence==='ticket'?beckfordTalk.ticket:beckfordTalk.ladder,...beckfordTalk.alarm];
}
function beckfordBrief(){
 if(!atBeckford()){
  if(p.port)return 'Launch and take Kez’s stone to Beckford Research Station.';
  if(flight.autoMode==='dock'&&flight.auto===objectiveId)return 'Beckford has cleared you. Stay on docking autopilot for Van Esch’s lab.';
  return 'Kade knows a scientist who can examine the stone. Objective (N) → Dock (F3) at Beckford Research Station.';
 }
 const m=p.mission,i=m.labLine||0,bench=m.labBench,lines=beckfordLines();
 if(m.wardOpen){
  const w=p.wardLaunch;
  if(w?.line==='repeat')return 'The tug has your request. Hang up to return to Van Esch.';
  if(w?.sent)return 'The tug has your request. Finish the call or choose Back to the lab.';
  return 'Optional rescue · Match each patient’s needs to a room on the tug. Choose Back to the lab to resume with Van Esch.';
 }
 if(bench?.inspecting)return 'Optional examination · '+beckfordReading(bench,bench.position||0).replace(/\.$/,'')+'. Choose Return to Van Esch to continue.';
 if(i===lines.length-1)return 'Van Esch sent the Wayfarer coordinates. Take the lower collar to launch with Kade.';
 if(i>=lines.length-beckfordTalk.alarm.length)return 'A patrol is closing on Beckford. Continue to hear Van Esch’s escape plan.';
 const main=i<beckfordTalk.door.length?'Continue with Van Esch to show him Kez’s stone.':
  'Continue with Van Esch. You can also choose Examine the stone to use the optical bench.';
 return main+(wardAvailable()&&!p.wardLaunch?.sent?' Optional · '+(p.wardLaunch?'Resume the infirmary call':'Answer the infirmary')+' before you leave.':'');
}
function atBeckford(){return !!step()?.labMeeting&&p.system==='New York'&&p.port==='Beckford Research Station'}
const wardRooms=[
 {key:'warm',name:'Drying room',detail:'Heated coils',boat:2},
 {key:'quiet',name:'Chart room',detail:'Soundproof',boat:0},
 {key:'level',name:'Cargo flat',detail:'Level with lock',boat:1}
];
const wardPatients=['one','two','three'];
function wardMask(){
 const boats=p.mission.escapeFlight?.boats;
 return wardPatients.reduce((bits,_,i)=>boats?.[i]?.aboard?bits|1<<i:bits,0);
}
function wardAvailable(){
 return !!wardMask()&&!p.mission.labBench?.inspecting&&(p.mission.labLine||0)<beckfordLines().length-beckfordTalk.alarm.length;
}
function wardReport(){
 const w=p.wardLaunch;
 if(!w?.patched)return '';
 const list=wardPatients.flatMap((_,i)=>w.patched&(1<<i)?['Boat '+(i+1)+' · '+wardRooms.find(room=>room.boat===i).name]:[]);
 const note=w.answered?'Three taps from behind the booms. Ada got them across.':
  w.sent?'Ada will tap three times when the last patient is aboard.':'I left the switchboard before the tug confirmed the transfer.';
 return '<details class="section"><summary>Beckford · The night launch</summary><p>'+list.join('<br>')+'</p><p>'+note+'</p></details>';
}
function wardCord(boat,room,sag=72){
 const y=boat*100+50,end=room*100+50;
 return 'M0 '+y+' C70 '+(y+sag)+' 130 '+(end+sag)+' 200 '+end;
}
function wardConversation(connected){
 const w=p.wardLaunch,call=w.line;
 const [speaker,line]=wardCalls[call];
 const match=wardPatients.indexOf(call)>=0||call==='wrong';
 const active=match?w.selected:-1,ready=wardRooms.find(room=>room.key===call);
 const count=mask=>wardPatients.filter((_,i)=>mask&(1<<i)).length;
 const progress=count(w.patched)+' / '+count(w.mask);
 // Keep the patient’s need on the panel while Ada asks for a different room.
 const ask=call==='wrong'?['Try again · Noise hurts him.','Try again · No ladders.','Try again · They’re cold.'][active]:
  match?'Boat 0'+(active+1)+' · Choose a room.':ready?'Boat 0'+(ready.boat+1)+' → '+ready.name:
  ({answer:'Match each crew to a room.',offer:'Take the first report.',go:'Room list sent to the tug.',
   stay:'Ada will board last.',repeat:'Request sent · Hang up.'})[call];
 const label=call==='offer'?'Pick up the call':ready?(w.patched===w.mask?'Call the mate':'Next patient'):call==='repeat'?'Hang up':'Continue';
 const keys=(match?button('Let Ada assign the rooms','beckford:assign','act primary'):
  button(label,'beckford:advance','act primary'))+
  button(call==='wrong'?'Hear the patient report':'Listen again','beckford:again','smallBtn')+
  (call==='repeat'?'':button('Back to the lab','beckford:hang','smallBtn'));
 const plugs=wardPatients.map((_,i)=>{
  const bit=1<<i;
  return '<div class="ward-row'+(i===active?' live':w.patched&bit?' linked':'')+'"><b>Boat 0'+(i+1)+'</b><small>'+
    (!(w.mask&bit)?'No signal':w.patched&bit?'Connected':i===active?'Calling':'Standing by')+'</small><i></i></div>';
 }).join('');
 const rooms=wardRooms.map(({name,key,detail,boat})=>{
  const on=w.patched&(1<<boat);
  return '<button class="ward-row'+(on?' linked':'')+'" data-action="beckford:'+key+'"'+
    (!match||on?' disabled':'')+'><i></i><b>'+name+'</b><small>'+(on?'Boat 0'+(boat+1)+' linked':detail)+'</small></button>';
 }).join('');
 // The terminations share the centres of the three rows even at narrow widths.
 const cords=wardRooms.map(({boat},i)=>{
  if(!(w.patched&(1<<boat)))return '';
  const d=wardCord(boat,i);
  return '<g class="ward-cord" data-jack="'+boat+'"><path d="'+d+'"/><path d="'+d+'"/><path d="'+d+'"/></g>';
 }).join('');
 ui.className='hearth-meeting ward-call';
 ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">Beckford · Infirmary</span><h1>The night launch</h1></div><nav>'+button('Flight menu','pause','smallBtn')+'</nav></header>'+
  '<section class="ward-board" aria-label="Infirmary switchboard"><div class="ward-label"><span>Resolute</span>'+
  '<svg class="ward-meter" viewBox="0 0 128 38" aria-hidden="true"><path d="M9 28 Q64 -13 119 28" stroke="#523f2a" stroke-width="5" stroke-dasharray="2 5" fill="none"/>'+
  '<path d="M94 15 Q107 19 119 28" stroke="#bd4523" stroke-width="5" fill="none"/><text x="64" y="25" text-anchor="middle">VU</text>'+
  '<path class="ward-needle" d="M63 48 L64 3 L65 48" fill="#241612"/></svg><span>Harbour tug</span></div>'+
  '<div class="ward-lines"><div>'+plugs+'</div><svg viewBox="0 0 200 300" preserveAspectRatio="none" aria-hidden="true">'+cords+'</svg><div>'+rooms+'</div></div>'+
  '<div class="ward-dial'+(call==='wrong'?' retry':'')+'" role="status"><span>'+ask+'</span><b aria-label="'+progress+' connected">'+progress+'</b></div></section>'+
  '<section class="hearth-dialogue"><span class="eyebrow">'+(speaker==='Resolute bridge'?'Ada · Resolute watch officer':'Elias Rook')+'</span><p role="status">'+esc(line)+'</p>'+
  '<div class="actions">'+keys+'</div></section>';
 const room=wardRooms.findIndex(r=>r.key===connected);
 beckfordVisit.call={key:VoiceBank.key(line,speaker),age:0,level:0,room,
  needle:ui.querySelector('.ward-needle'),reduced:globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  paths:room>=0?ui.querySelectorAll('[data-jack="'+w.selected+'"] path'):[]};
 ensurePadFocus();AudioDeck.speak(line,speaker);save();
}
function wardAction(key){
 const m=p.mission;
 if(!wardAvailable())return;
 if(key==='phone'){
  if(m.wardOpen||p.wardLaunch?.sent)return;
  p.wardLaunch??={mask:wardMask(),patched:0,line:'answer'};
  m.wardOpen=true;
 }else{
  const w=p.wardLaunch;
  if(!m.wardOpen||!w)return;
  if(key==='hang'||(key==='advance'&&w.line==='repeat')){
   delete m.wardOpen;showBeckford();return;
  }
  if(key==='assign'&&!w.sent&&(w.line==='wrong'||w.line===wardPatients[w.selected])){
   w.patched=w.mask;
   // Use the normal dispatch below. Only the rescued boats are eligible.
   w.line=wardRooms.find(room=>room.boat===w.selected).key;
   key='advance';
  }
  if(key==='advance'){
   if(w.line==='answer')w.line='offer';
   else if(w.line==='go')w.line='stay';
   else if(w.line==='stay')w.line='repeat';
   else if(w.line==='offer'||wardRooms.some(room=>room.key===w.line)){
    w.selected=wardPatients.findIndex((_,i)=>(w.mask&~w.patched)&(1<<i));
    if(w.selected<0){
     w.line='go';w.sent=true;
     log('Beckford · The tug behind the booms agreed to take Ada and the patients. Listen for three taps.');
    }else w.line=wardPatients[w.selected];
   }else return;
  }else if(key==='again'){
   if(w.line==='wrong')w.line=wardPatients[w.selected];
  }else{
   const room=wardRooms.find(r=>r.key===key);
   if(!room||w.patched&(1<<room.boat)||!(w.line==='wrong'||w.line===wardPatients[w.selected]))return;
   if(room.boat!==w.selected)w.line='wrong';
   else {w.patched|=1<<room.boat;w.line=room.key;AudioDeck.cue('lamp-switch',-.15)}
  }
 }
 wardConversation(key);
}
function showBeckford(){
 if(!atBeckford())return;
 const survivors=p.mission.escapeFlight?.boats?.filter(boat=>boat.aboard).length;
 if(survivors&&!p.resoluteBoatCrews){
  p.resoluteBoatCrews=survivors;log('Beckford infirmary · handed over '+survivors+' lifeboat crew'+(survivors===1?'':'s')+' from the Resolute.');
  if(p.paleWatch?.receiver)log('To Jori Olt · They teach it on the Resolute too. There’s a whole table of people here who want to thank your sister.');
 }
 clearTimeout(notify.timer);$('#toast').classList.remove('show');
 mode='station';page='station';lastPortTab='beckford';const lines=beckfordLines(),i=p.mission.labLine||0,[speaker,line]=lines[i];
 beginBeckfordView(i,speaker,line);
 if(p.mission.wardOpen&&p.wardLaunch&&wardAvailable()){wardConversation();return}
 beckfordControls(i,lines,speaker,line);
 ensurePadFocus();AudioDeck.speak(line,speaker);save();
}
function beckfordControls(i,lines,speaker,line){
 const bench=p.mission.labBench,exam=i>=beckfordTalk.door.length&&i<lines.length-beckfordTalk.alarm.length;
 const close=exam&&bench?.inspecting;
 const bulletin=i===beckfordTalk.door.length-2||i===beckfordTalk.door.length-1;
 const demonstration=i===beckfordTalk.door.length+1;
 ui.className='hearth-meeting motor-pool-visit beckford-visit'+(close?' hearth-inspecting':'');
 const actions=close?button('Turn left','beckford:left','smallBtn')+button('Turn right','beckford:right','smallBtn')+
   button(bench.light===false?'Light the lamp':'Dim the lamp','beckford:lamp','smallBtn')+button('Return to Van Esch','beckford:bench','act primary'):
   button(i===lines.length-1?'Take the lower collar':'Continue','beckford:next','act primary')+
   (exam?button('Examine the stone','beckford:bench','smallBtn'):'')+
   (demonstration?button('Replay','beckford:replay','smallBtn','Replay Van Esch’s explanation'):'')+
   (wardAvailable()&&!p.wardLaunch?.sent?button(p.wardLaunch?'Resume the infirmary call':'Answer the infirmary','beckford:phone','smallBtn'):'');
 ui.innerHTML='<header class="hearth-top"><div><span class="eyebrow">Beckford Research Station</span><h1>Collection laboratory</h1></div><nav>'+button('Flight menu','pause','smallBtn')+'</nav></header>'+
   (bulletin?'<figure class="beckford-wire"><figcaption>Meridian Wire <b>• Warrant</b></figcaption><img src="'+Art.url('art/beckford-warrant-screen.webp')+'" alt="Arrest bulletin showing Rook and Kade"><div>Elias Rook <span>Nami Kade</span></div></figure>':'')+
   '<section class="hearth-dialogue">'+
   (close?'<strong class="hearth-inspection-readout">Kez Marr’s stone · Optical bench</strong>':'<span class="eyebrow">'+esc(speaker)+'</span><p>'+esc(line)+'</p>')+
   (i===0&&p.resoluteBoatCrews&&p.paleWatch?.receiver&&!p.wardLaunch?.sent?'<aside class="timing-strip">In the next room a sailor from the Resolute taps three times on his cup. I tap three times on the door.</aside>':'')+
   '<div class="actions beckford-controls">'+actions+'</div></section>';
}
function beckfordAction(key){
 if(!atBeckford()||mode!=='station'||lastPortTab!=='beckford')return;
 if(p.mission.wardOpen||key==='phone'){wardAction(key);return}
 const i=p.mission.labLine||0,lines=beckfordLines();
 if(key==='replay'&&i===beckfordTalk.door.length+1&&!p.mission.labBench?.inspecting){
  showBeckford();return;
 }
 if(key!=='next'){
   if(i<beckfordTalk.door.length||i>=lines.length-beckfordTalk.alarm.length)return;
   const bench=p.mission.labBench??={};
   if(key==='bench')bench.inspecting=!bench.inspecting;
   else if(!bench.inspecting)return;
   else if(key==='lamp'){bench.light=bench.light===false;AudioDeck.cue('lamp-switch',-.18)}
   else if(key==='left'||key==='right'){
     bench.target=(bench.target||0)+(key==='left'?-12:12);
   }else return;
   if(key==='bench'||key==='lamp'){beckfordControls(i,lines,...lines[i]);ensurePadFocus()}
   renderBeckfordLab(0);save();return;
 }
 if(p.mission.labBench?.inspecting)return;
 if((p.mission.labLine||0)<beckfordLines().length-1){p.mission.labLine=(p.mission.labLine||0)+1;showBeckford();return}
 if(p.cressetSurvey)p.mission.collectorSurvey=true;
 p.beckfordReferral=true;log('Beckford · Van Esch referred us to Rowan Quill. He opened the old survey route into Wayfarer.');AudioDeck.stopVoice();progressStage();save();launch();
}
