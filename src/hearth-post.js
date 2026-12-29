'use strict';

// A weather sweep from Hearth has a waiting customer. The one-off flight
// follows the first archive home even after Dispatch closes the paid job.
const hearthPacketName='Night Sort · Mailboat';
const postRadio={
 slot:'Reading received. Night Sort, you have the next inbound slot. Rook, keep the original for my desk.',
 exit:'Rook, I need that exit clear. Give me room to bring her in.',
 queue:'I can see the ship ahead of me. I’ll wait for the lights to come round.',
 kettle:'I’ve put the kettle on for the sorters. Six sacks came loose in the turn. We’ll be picking letters out of the ribs all night.',
 trace:'Still here, Rook. Send the pressure trace to control from your field receiver and they can let me in before you land.',
 laps:'Every lap I make, the boy at the sorting window holds up a new number. We’re taking bets on how high he’ll get before you find that buoy.'
};
const windowLines={
 early:'That mark on the envelope is the minute you called. My brother got to stamp the first bag himself.',
 late:'They made us wait for the reel. He went to sleep on a sack. I saved him the first bag to stamp.',
 missing:'We keep a light in the window. People bring us names and we take them down to the crew office.',
 offer:'My little brother draws the ships he sees from here. This one’s for our granddad. Could you take it over to Foundry?',
 reason:'Granddad used to sort the mail up here. He sends us a postcard every week. Always the same question on the back. Who flew past today?',
 address:'Ask for Haro Lask at the Foundry bar. He’ll turn the tap on and leave it running. That’s how he knows how long to talk.',
 plain:'He drew the whole bar on the back. There’s our old sorting lamp. So that’s where it went.',
 stamp:'Oh, look. He’s put our old lamp in the window. And here’s the traffic over Foundry. My brother will know every ship.',
 counter:'He’s moved the stool up to the glass. Now he draws one ship for us and one for Granddad.'
};
const haroLines={
 intro:'Cold water? Let me run the tap first. The afternoon sun hits the supply pipe above my storeroom.',
 drawing:'This one with the blue nose. I used to take the boy up to the roof to watch her turn. He’s got the dent in the nose just right.',
 why:'I can manage behind the bar. Couldn’t do the stairs to the roof any more. I never told him why I stopped coming.',
 ask:'Let me draw him the view from here. Can you get me a postmark from orbit? All I can see out of this window is the back of a truck full of coal.',
 packed:'There’s room at the top for a row of ships. Take a reading above Foundry and the card will print them in blue.',
 back:'I’ve had three drawings since you were here. All of them have a little black truck in the corner.'
};
function surveyPost(){
 const record=p.mission?.fieldSurvey?.post;
 return record&&(p.hearthPost||record);
}
function hearthPacket(){
 return world.find(q=>q.hearthPacket&&!q.dead&&!q.docked);
}
function postRecord(){
 return surveyPost()||p.hearthPost;
}
function rememberPost(){
 const s=postRecord();
 if(!s||s.lost||s.arrived||p.system!==homeSys)return;
 const ship=hearthPacket();
 if(!ship)return;
 s.ship=combatShipSnapshot(ship);
 s.berth=savedNpcBerth(ship);
}
function postCircuit(port,angle){
 const frame=berthFrame(port);
 return mountToWorld([680+Math.cos(angle)*310,160,730+Math.sin(angle)*310],frame.exit,frame.basis,1);
}
function restorePost(){
 const s=postRecord();
 if(!s||s.lost||s.arrived||p.system!==homeSys||hearthPacket())return;
 const port=laneRoutePort('Manhattan');
 if(!port)return;
 const pos=postCircuit(port,s.angle),axis=V.sub(postCircuit(port,s.angle+.01),pos);
 const ship=add('traffic',hearthPacketName,pos,{
  hearthPacket:true,mission:!s.cleared,vesselClass:'Postal tender',model:7,r:13,scale:4.8,
  faction:'Universal Shipping',cargo:{'Consumer Goods':4},health:170,maxHealth:170,shield:40,
  yaw:Math.atan2(axis[0],axis[2]),pitch:Math.asin(V.unit(axis)[1]),...s.ship
 });
 if(s.cleared)ship.routeDestination=port.id;
 if(s.berth)restoreNpcBerth(ship,port,s.berth);
}
function waitForPost(m){
 if(p.hearthPost||m.def?.kind!=='Recon sweep'||m.def.steps.at(-1)?.targetName!=='Manhattan'||p.system!==homeSys)return;
 m.fieldSurvey.post??={angle:0,laps:0};
 restorePost();
}
function releasePost(s,early){
 if(!s||s.lost||s.cleared)return;
 s.cleared=true;s.early=early;
 const ship=hearthPacket();
 if(ship){
  ship.mission=false;
  ship.routeDestination=laneRoutePort('Manhattan').id;
 }
 // Once granted, the slot survives even a subsequently abandoned job.
 p.hearthPost=s;p.mission.fieldSurvey.post=true;
 if(early){
  log('Night Sort · Sent the pressure reading ahead. Dispatch still needs the archive.');
  say(postRadio.slot,'Lane control',1);
 }
}
function postCommand(action){
 if(mode!=='flight'||p.system!==homeSys||!surveyPost())return;
 const ship=hearthPacket(),s=surveyPost();
 if(!ship)return;
 if(action==='track'){
  focusId=ship.id;setConsolePage('close');notify('Night Sort selected · Hail for the mailboat channel');
 }else if(action==='send'&&step()?.fieldHandoff&&p.mission.fieldSurvey.readings.source&&!s.cleared){
  releasePost(s,true);save();updateFlightConsole();
 }
}
function postControls(){
 const s=surveyPost();
 if(!s||p.system!==homeSys)return '';
 if(s.lost||s.arrived)return '<span>'+(s.lost?'Night Sort · signal lost':'Night Sort · landed')+'</span>';
 return button('Select Night Sort','post:track','receiver-site')+
  (step()?.fieldHandoff&&!s.cleared?button('Send forecast ahead','post:send','receiver-site'):'<span>'+(s.cleared?'Inbound slot confirmed':'Holding for forecast')+'</span>');
}
function postHail(ship){
 if(!ship.hearthPacket)return false;
 const s=postRecord();
 if(!s)return false;
 const line=s.cleared?(ship.trafficHold==='pilot'?
  postRadio.exit:ship.npcPort?.phase==='queue'?
  postRadio.queue:
  postRadio.kettle):
  p.mission?.fieldSurvey?.readings.source?
  postRadio.trace:
  postRadio.laps;
 if(!s.cleared&&!p.mission?.fieldSurvey?.readings.source)s.hailed=true;
 say(line,'Ira Noll · Night Sort',1);save();return true;
}
function flyPost(ship,dt){
 const s=postRecord(),port=laneRoutePort('Manhattan');
 if(!s||!port)return;
 if(!s.cleared){
  const next=s.angle+dt*.16;
  if(next>=Math.PI*2&&Number.isSafeInteger(s.laps))s.laps+=Math.floor(next/(Math.PI*2));
  s.angle=next%(Math.PI*2);
  const aim=postCircuit(port,s.angle+.12);
  steerPatrol(ship,aim,Math.min(65,dist(ship.pos,aim)/.75),dt);
  ship.roll+=(.11-ship.roll)*Math.min(1,dt*2);
  return;
 }
 updateNpcRoute(ship,dt,port);
 if(ship.npcPort?.phase!=='docked')return;
 s.arrived=true;delete s.ship;delete s.berth;
 ship.dead=true;
 log('Night Sort · Landed at Hearth. The sorting window is open at the arrivals bar.');
 if(!radio?.time)notify('Night Sort has landed · sorting window open at Hearth',4500);
 save();
}
function losePost(){
 const s=postRecord();if(!s)return;
 s.lost=true;delete s.ship;delete s.berth;
 log('Night Sort · The mailboat went down outside Hearth.');
}
function sortingWindowNote(){
 const s=p.hearthPost;
 if(!s||!s.filed||p.port!=='Manhattan'||p.system!==homeSys)return '';
 const note=s.lost?'An empty mail sack hangs from the grille. A handwritten strip reads “Night Sort missing. Bring inquiries to the crew office.”':
  !s.arrived?'A boy at the sorting window counts the mailboat’s laps on his fingers. The inbound light turns green.':
  s.early?'The boy shows me the first letter they put through. “That’s the time on your call from the buoy. My sister wrote it down so we’d know who got us in.”':
  'There’s a blue kettle at the sorting window and a line of pilots clear back to the stairs. The boy is stamping envelopes with both hands.';
 const last=s.arrived&&s.hailed?' “Ira says you owe him a number,” he adds. “I know what it was, but I’m not telling.”':'';
 return note+last;
}

// Personal mail rides in Rook’s log. Signing a job can change the course
// without losing a letter or advancing the correspondence.
const haroSeat='li0102_fix_bartender';
function postcardNote(c){
 if(c.missing)return 'Bess keeps a light on at Hearth for the families of the missing crew.';
 if(!c.taken)return 'Bess has a drawing for her granddad at the Hearth sorting window.';
 if(!c.delivered)return 'Give the drawing to Haro Lask, behind the bar at Foundry.';
 if(!c.reply)return 'Haro has a reply for the boy. Talk to him at the Foundry bar.';
 if(!c.done)return (c.ships?'Postmark printed. ':'Optional · scan Foundry within 700 m of the surface to print the passing ships. ')+
  'Take the reply to Bess at the Hearth arrivals bar.';
 return c.ships?'The boy keeps Haro’s sky beside the sorting window.':'The boy found his old sorting lamp in Haro’s drawing.';
}
function postcardLog(){
 const c=p.hearthPost?.card;
 if(!c)return '';
 return '<details class="section"><summary>Night Sort · '+(c.missing?'Crew office':'Who flew past today?')+'</summary><p>'+
  esc(postcardNote(c))+'</p>'+(c.taken?postcardPrint(c):'')+'</details>';
}
function cancelPostcardCourse(){
 const c=p.hearthPost?.card;
 if(!c?.departureTarget)return;
 if(p.launchTarget===c.departureTarget)delete p.launchTarget;
 delete c.departureTarget;
}
function postcardLeg(){
 const c=p.hearthPost?.card;
 if(p.system!==homeSys||p.mission||!c?.taken||c.done||flight.sequence||transit||warp)return '';
 return !c.reply?'outbound':c.ships?'return':'stamp';
}
function postcardNav(){
 const leg=postcardLeg();
 if(!leg)return '';
 const foundry=button('Select Foundry','postcard:foundry','receiver-open',
  leg==='outbound'?'Take the drawing to Haro at the bar':'Target Foundry for the blue postmark');
 const hearth=button('Select Hearth','postcard:hearth','receiver-open','Target Hearth for the reply');
 return leg==='outbound'?foundry:leg==='stamp'?foundry+hearth:hearth;
}
function stampPostcard(t){
 const c=p.hearthPost?.card;
 if(mode!=='flight'||postcardLeg()!=='stamp'||t.kind!=='planet'||t.name!=='Pittsburgh')return false;
 if(dist(t.pos,flight.pos)>t.r+700){notify('Postmark · approach within 700 m of Foundry’s surface');return true}
 // The postal relay sees public traffic across the system. Keep the
 // bearings and identities of this pass, never references to live ships.
 const ships=world.filter(e=>e.kind==='traffic'&&!e.dead&&!e.docked&&!e.cloaked&&!e.cloak&&!e.mission&&
  (e.regionalSlot!=null||chartContactVisible(e)))
  .sort((a,b)=>dist(a.pos,t.pos)-dist(b.pos,t.pos)).slice(0,6);
 if(!ships.length){notify('Postmark · no public traffic yet. Try again or take the plain card.');return true}
 c.ships=ships.map(e=>{
  const [x,y,z]=V.sub(e.pos,t.pos);
  return {name:DisplayNames.text(e.name),bearing:Math.round(Math.atan2(x,z)*180/Math.PI+360)%360,
   heading:Math.round((e.yaw||0)*180/Math.PI+360)%360,model:e.model};
 });
 sound('scan');log('Night Sort · Printed the Foundry traffic on Haro’s card. Return it to Bess at Hearth.');
 notify('Blue postmark · '+ships.length+' contacts printed. Take the card to the Hearth bar.',4700);
 save();return true;
}
function postcardSilhouette(model){
 // Use the same six cross-sections as the cockpit projector. Read down
 // the starboard edge and back along the port edge of the actual hull.
 const id=Number.isInteger(model)&&model>=0&&model<Models.names.length?model:0;
 const rows=hullWireSections(Models.ship(id));
 const loop=rows.map(r=>r[0]).concat(rows.slice().reverse().map(r=>r[4]));
 const radius=Math.max(.01,...loop.map(([x,,z])=>Math.hypot(x,z)));
 return 'M'+loop.map(([x,,z])=>Math.round(14*x/radius)+' '+Math.round(-14*z/radius)).join('L')+'Z';
}
function postcardPrint(c){
 const signals=Array.isArray(c.ships)?c.ships.slice(0,6).filter(q=>q&&typeof q.name==='string'&&Number.isFinite(q.bearing)):[];
 const strip=signals.map(({bearing,heading,model},i)=>{
  const x=155+(i-(signals.length-1)/2)*51;
  return '<g transform="translate('+x+' 23)" fill="#18486a"><circle r="18" fill="none" stroke="#18486a" stroke-dasharray="2 1"/>'+
   '<path transform="rotate('+(Number.isFinite(heading)?heading:bearing)+')" d="'+postcardSilhouette(model)+'"/>'+
   '<text y="30" text-anchor="middle" font-size="10">'+esc(String(bearing))+'°</text></g>';
 }).join('');
 const boat='<path d="M22 80l16-21 40-8 14 12 103 2 21-12 41 4 26 26-46 18H71Z" fill="none"/>'+
  '<path d="M23 79l19-6 7 3 8-9 28-1-9 19-41 3Z" fill="#347495"/><path d="M86 72h117v22H86Zm25 0v22m31 0V72m30 0v22m66-10 58-1m-49 8 50 6"/>';
 const lamp='<path d="M9 108H296M23 107V64h168v43M30 70h154v30H30zM91 71v30M52 70v30M144 70v30M214 106V64h48v43m-37-1V92h28v14M68 107l-4-17h15l-3 17"/>'+
  '<path d="M119 65v18l-14 10h28l-14-10M106 95q13 20 26 0" fill="#e3ac4e"/><path d="M147 92V81h21l12 11zm-4 0h41m-30 0a4 4 0 1 0 .1 0m20 0a4 4 0 1 0 .1 0"/>';
 return '<figure class="postcard"><svg viewBox="0 0 310 120" role="img" aria-label="'+
  (c.reply?'Haro’s sketch of the sorting lamp and a coal truck':'A child’s drawing of the mailboat with a dented blue nose')+'">'+
  (strip||'<text x="16" y="24" fill="#315368" font-size="13">'+(c.reply?'From Granddad, with love':'Who flew past today?')+'</text>')+
  '<g fill="none" stroke="#345165" stroke-width="2" stroke-linejoin="round">'+(c.reply?lamp:boat)+'</g></svg>'+
  '<figcaption>'+(signals.length?signals.map(q=>esc(q.name)+' · '+esc(String(q.bearing))+'°').join(' / '):
   c.reply?'Foundry · For the sorting window at Hearth':'Hearth · For Haro Lask, Foundry')+'</figcaption></figure>';
}

// The displayed choices are also the action guard. A stale tap after a
// launch, a change of patron or a second delivery cannot advance the card.
function postcardPage(){
 const s=p.hearthPost,c=s?.card;
 if(!s?.filed||p.system!==homeSys)return;
 const visit=residentVisit(),atHome=p.port==='Manhattan';
 let speaker='Bess Lask',title='Sorting window',line='',caption='',choices=[];
 const choice=(id,label)=>choices.push([id,label]);
 const plot=(name)=>{if(!p.mission)choice('plot','Plot '+DisplayNames.text(name))};
 if(atHome){
  if(visit?.selected)return;
  if(!c){
   caption=sortingWindowNote();
   if(s.arrived||s.lost)choice('meet','Speak to Bess at the window');
  }else if(s.lost)line=windowLines.missing;
  else if(!c.taken){
   line=!c.offered?windowLines[s.early?'early':'late']:c.asked?windowLines.reason:windowLines.offer;
   if(!c.offered){
    if(s.hailed&&Number.isSafeInteger(s.laps))caption='The last number in the window was '+s.laps+'. Ira owes the boy a stamp.';
    choice('ask','What’s he drawing?');
   }else{
    if(!c.asked)choice('why','Why send it to Foundry?');
    choice('take','Carry the drawing to Foundry');
   }
  }else if(!c.delivered){
   line=windowLines.address;plot('Pittsburgh');
  }else if(!c.reply){
   caption=postcardNote(c);plot('Pittsburgh');
  }else if(!c.done){
   caption=c.ships?'The blue postmark is dry. The boy is up on his stool.':'The space for the sky is still blank. You can go back and scan Foundry before handing this over.';
   choice('give',c.ships?'Give Bess the stamped reply':'Give Bess the plain reply');
   if(!c.ships)plot('Pittsburgh');
  }else{
   line=windowLines[c.followed?'counter':c.ships?'stamp':'plain'];
   if(!c.followed)choice('later','What will he draw next?');
  }
 }else if(p.port==='Pittsburgh'&&c?.taken){
  speaker='Haro Lask';title='The cold tap';
  const haro=residentRoom()?.byId.get(haroSeat);
  if(!haro||!visit?.regulars||!quietOccupants().some(q=>q.id===haroSeat)||!quietCanTalk(haro))return;
  if(visit.selected!==haroSeat){
   if(visit.selected||c.done)return;
   if(c.reply){caption=postcardNote(c);plot('Manhattan')}
   else caption='Haro is rinsing glasses behind the counter. The tap is running.';
   choice('talk','Speak to Haro Lask');
  }else if(c.done){
   if(c.drawings)line=haroLines.back;
   else choice('drawings','Does he still send you drawings?');
  }
  else if(!c.delivered)choice('deliver','Give Haro the boy’s drawing');
  else if(!c.reply){
   line=c.wantsStamp?haroLines.ask:c.stairs?haroLines.why:haroLines.drawing;
   if(!c.stairs)choice('stairs','Do you still go up there?');
   else if(!c.wantsStamp)choice('answer','What should I tell him?');
   else choice('reply','Carry Haro’s reply to Hearth');
  }else{
   line=haroLines.packed;
   caption=c.ships?'Take the stamped card to Bess at Hearth.':
    flightHint('Optional postmark · In Controls → Nav, select Foundry and use Scan (O) within 700 m of the surface. Then select Hearth.');
   plot('Manhattan');
  }
 }else return;
 if(choices.some(([id])=>id==='plot')&&canRouteToLocalPort())
  caption+=(caption?' ':'')+'After launch, take the lanes with Controls → Nav → Best path + dock.';
 return {title,speaker,line,caption,choices};
}
function postWindow(){
 const page=postcardPage();
 if(!page)return '';
 const {title,speaker,line,caption,choices}=page,c=p.hearthPost.card;
 const controls=choices.map(([id,label],i)=>button(label,'postcard:'+id,i?'act':'act primary')).join('');
 const replay=line&&prefs.voice?button('Replay','postcard:replay','smallBtn')+button('Stop','postcard:stop','smallBtn'):'';
 const art=c?.offered&&!c.missing&&(!c.done||!c.followed)?postcardPrint(c):'';
 return '<article class="leftcard section post-desk"><div><span class="eyebrow">Night Sort · '+title+'</span>'+
  (line?'<h2>'+speaker+'</h2><p>'+esc(line)+'</p>':'')+(caption?'<p>'+esc(controlText(caption))+'</p>':'')+
  (controls||replay?'<div class="actions">'+controls+replay+'</div>':'')+'</div>'+art+'</article>';
}
function postcardAction(id){
 if(mode==='flight'&&(id==='foundry'||id==='hearth')){
  const leg=postcardLeg();
  if(flight.consolePage!=='Nav'||!leg||id==='foundry'&&leg==='return'||id==='hearth'&&leg==='outbound')return;
  const port=laneRoutePort(id==='foundry'?'Pittsburgh':'Manhattan');
  if(!port||!chartContactVisible(port))return;
  focusId=port.id;setConsolePage('close');
  notify(leg==='outbound'?'Foundry · speak to Haro behind the bar':
   id==='foundry'?'Foundry · scan within 700 m of the surface':'Hearth · dock and take the card to the bar');
  return;
 }
 if(mode!=='station'||lastPortTab!=='bar'||p.recruitment)return;
 const page=postcardPage();
 if(!page)return;
 if(page.line&&prefs.voice){
  if(id==='replay')return AudioDeck.playConversation(page.speaker,[page.line]);
  if(id==='stop')return AudioDeck.stopConversation();
 }
 if(!page.choices.some(([key])=>id===key))return;
 const s=p.hearthPost,c=s.card;
 if(id==='talk'){
  quietBarAction('talkresident',haroSeat);
  ui.querySelector?.('.post-desk')?.scrollIntoView?.({block:'nearest'});
  return;
 }
 if(id==='plot'){
  const port=laneRoutePort(p.port==='Manhattan'?'Pittsburgh':'Manhattan');
  if(!port||!chartContactVisible(port)){notify('This address is outside your current chart.');return}
  cancelMailCourses();routeEnd=null;c.departureTarget=p.launchTarget=port.name;focusId=port.id;
  save();notify('Course plotted · '+DisplayNames.text(port.name)+(canRouteToLocalPort()?' · Controls → Nav → Best path + dock':' · F3 to dock after launch'));return;
 }
 if(id==='meet')s.card={missing:!!s.lost};
 else if(id==='ask')c.offered=true;
 else if(id==='why')c.asked=true;
 else if(id==='take')c.taken=true;
 else if(id==='deliver')c.delivered=true;
 else if(id==='stairs')c.stairs=true;
 else if(id==='answer')c.wantsStamp=true;
 else if(id==='reply')c.reply=true;
 else if(id==='give')c.done=true;
 else if(id==='later')c.followed=true;
 else if(id==='drawings')c.drawings=true;
 if(['take','reply','give'].includes(id)){
  cancelPostcardCourse();
  log('Night Sort · '+postcardNote(c));
 }
 save();stationPage('bar');
 ui.querySelector?.('.post-desk')?.scrollIntoView?.({block:'nearest'});
 const next=postcardPage();
 if(next?.line)AudioDeck.playConversation(next.speaker,[next.line]);
}
