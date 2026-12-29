'use strict';

// Two voice roles cover the dispatch roster. Save and display
// the name on the actual warrant even when a recording is shared.
const seatVoices=['Early shift driver','Late shift driver'];
function seatVoice(name){
 return seatVoices[+(/^(Sela|Irena|Adri|Lea) /.test(name))];
}
const seatScript={
 refused:'That’s somebody else’s bag. Don’t call again.',
 agreed:'There’s the guard’s signature. I’ll come in. Put that receipt in with my statement.',
 thanks:'I keep seeing the two of us in that capsule mirror. Me on the stretcher, you trying to get the straps loose with your gloves on. I never said thanks.',
 work:'The ship’s still where we left it. I can get the drive going if you let me ride out with you. I’ve had two offers of work since court.',
 memory:'My mum used to drive this run. We’d sit up here and she’d let me punch the tickets. I had to stand on the seat to see out.',
 punch:'She gave me the punch the day I got my licence. It’s in the blue case under the floor. That spring still takes both hands.',
 flight:'I was banned from the platforms once for sleeping in a car. I heard the warrant and thought, here we go again. I’d only just got my pass back.',
 scan:'There. See the blue case? I made the catch myself. Come alongside in formation and I’ll go across.',
 restart:'I’m in. Give me a second. Oh, listen to that. Both pumps, first try.',
 brake:'There’s a knock under the floor. Wait a moment. The catch on my tool locker’s come away.',
 case:'Blue case! Mum’s ticket punch is in there. Can you catch it? I can hold for a minute.',
 saved:'You got it. I can hear the punch rattling in the box. Come back on my wing.',
 lost:'Leave it. I’ll borrow a set at the depot. Come back on my wing.',
 hold:'I’ll stop here. Form up again when you’re ready.',
 clear:'I can see you. Join formation when you’re ready.',
 coupled:'I have your light on my wing.',
 clinic:'They’ve given me a slot. Wait until I’m inside before you ask to dock.',
 home:'The clamps are on. Come down and sign the release.',
 recall:'I’ve lost sight of you. Can you come back?'
};
const seatChart='The last fix is on your chart. Use the recovery course in Nav.';
const seatQuestions={punch:'Do you still have the punch?',flight:'Why did you run when they called you in?'};
function seatCall(key,name=step().ship){
 say(seatScript[key],name,2,null,seatVoice(name));
}
function seatConversation(){
 const s=p.mission?.escortRun;
 if(!s?.story)return '';
 const block='<p><b>'+esc(p.platformHearing.pilot)+'</b> · '+esc(seatScript.memory)+'</p>';
 if(s.reply)return block+'<p><b>Rook</b> · '+esc(seatQuestions[s.reply])+'</p><p>'+esc(seatScript[s.reply])+'</p>';
 if(s.phase!=='locate'||p.mission.step)return '';
 return block+Object.entries(seatQuestions).map(([k,line])=>button(line,'mailcheck:'+k,'act')).join('');
}
function seatAnswer(key){
 const s=p.mission?.escortRun;
 if(mode!=='menu'||page!=='log'||!step()?.relief||s?.phase!=='locate'||!s.story||s.reply)return;
 s.reply=key;
 log(step().ship+' · '+seatScript[key]);save();logPage();
 AudioDeck.playConversation('Elias Rook',[seatQuestions[key],{speaker:seatVoice(step().ship),line:seatScript[key]}]);
}
function seatTravel(s,dt){
 if(s.story||p.port||mode!=='flight'||transit||warp||flight.sequence)return;
 s.elapsed=(s.elapsed||0)+dt;
 if(s.elapsed<18||radio?.time>0&&radio.priority>=2)return;
 s.story=true;seatCall('memory');notify('Second seat · Reply in Pilot log',7000);save();
}

// One personal follow-up to the first acquittal. The former prisoner is
// riding in the second seat until the transfer, then flies the original hull.
const reliefOffers={
 line:{port:'Denver',pay:1800,title:'Sign with the line',terms:'The company supplies the starter. The pilot owes them a season on the night mail.'},
 kitchen:{port:'Pueblo Station',pay:950,title:'Take Kit’s offer',terms:'Use one of your nanobots to bridge the starter. The kitchen can pay cash for the pilot’s first delivery.'}
};
const reliefLines={
 ora:{
  saved:'That punch cuts a little star. I know because my first driver used it to put a row of stars down my cuff. Her kid brought it back to show me.',
  lost:'Her punch cut a little star. The machinist is making her kid a new one. I gave him the cuff off my first uniform for a pattern.'
 },
 nessa:{
  line:'The new night driver stops here at four. I leave the kettle on and a clean pillowcase over the bench. It’s a long walk back to the bunkhouse.',
  kitchen:'Did Kit tell you what came down on the first flight? Twelve jars of peaches. I paid for six. Your friend gave me the rest.',
  ask:'Your passenger left a coat on that chair. Been coming back for it every morning, then finding some excuse to leave it here.'
 },
 kit:{
  kitchen:'I asked for six crates of peaches. We had a good laugh about it. I’ll write “crates” in big letters on the next order.'
 }
};
function reliefReply(person){
 const r=p.platformHearing;
 if(!r?.closed||!quietCanTalk(person))return;
 if(person.id==='ora'&&r.tool)return reliefLines.ora[r.tool];
 if(person.id==='nessa'&&r.hull&&!r.outcome&&!p.mission)return reliefLines.nessa.ask;
 return reliefLines[person.id]?.[r.outcome];
}
function reliefCard(person){
 const r=p.platformHearing,line=reliefReply(person);
 const note=line?'<p>'+esc(line)+'</p>':'';
 if(!r?.closed||!r.hull||r.outcome||p.mission||!['nessa',r.issuer].includes(person.id)||!quietCanTalk(person))return note;
 const title='<section class="quiet-offer"><h3>The second seat · '+esc(r.pilot)+'</h3>';
 if(!r.met)return note+title+'<p>The pilot you brought in is waiting on the platform.</p>'+button('Offer the other chair','mailcheck:meet','act')+'</section>';
 return note+title+'<p>“'+esc(seatScript.thanks)+'”</p>'+
  '<p>“'+esc(seatScript.work)+'”</p>'+
  '<p>Scan the empty ship. Hold formation to transfer the pilot, escort the ship in, then dock to collect. Choosing a job launches your ship.</p>'+
  Object.entries(reliefOffers).map(([key,q])=>'<p><b>'+esc(DisplayNames.text(q.port))+' · '+num(q.pay)+' cr</b><br>'+esc(q.terms)+'</p>'+
   button(q.title,'mailcheck:'+key,'act','',key==='kitchen'&&!p.bots)).join('')+'</section>';
}
function reliefSign(key){
 if(mode!=='station'||lastPortTab!=='bar'||residentRoom()!==bellowsRoom||p.mission||flight.portRequest)return;
 const r=p.platformHearing,v=residentVisit();
 if(!r?.closed||!r.hull||r.outcome||!['nessa',r.issuer].includes(v?.selected)||
    !quietOccupants().some(q=>q.id===v.selected)||!quietCanTalk(bellowsRoom.byId.get(v.selected)))return;
 if(key==='meet'){
  r.met=true;save();stationPage('bar');
  AudioDeck.playConversation(seatVoice(r.pilot),[seatScript.thanks,seatScript.work]);
  ui.querySelector?.('[data-action="mailcheck:line"]')?.scrollIntoView?.({block:'center'});
  return;
 }
 if(!r.met||!Object.hasOwn(reliefOffers,key)||key==='kitchen'&&!p.bots)return;
 const q=reliefOffers[key],port=DisplayNames.text(q.port);
 const contract={title:'The second seat · '+r.pilot,kind:'Escort',system:p.system,origin:p.system,issuer:p.port,
  employer:key==='line'?bellowsRoom.byId.get('nessa').faction:verdantRoom.byId.get('kit').faction,
  reward:q.pay,relief:key,steps:[
   {kind:'escortRun',variant:1,issuer:p.port,destination:q.port,ship:r.pilot,relief:key,parked:r.hull,
    text:'Scan the empty ship and transfer '+r.pilot+'. Escort the ship to '+port+'.',radio:seatChart},
   {kind:'dock',targetName:q.port,text:'Dock at '+port+' to sign the release.'}]};
 startMission('job',0,contract);
}
function reliefLog(r){
 if(!r.closed||!r.hull)return '';
 const m=p.mission;
 if(m?.def?.relief){
  const q=reliefOffers[m.def.relief];
  return '<p><b>The second seat · '+esc(DisplayNames.text(q.port))+'</b><br>'+esc(m.step?step().text:boardEscortOrders().join(' · '))+'</p>'+seatConversation();
 }
 if(r.outcome==='lost')return '<p>The recovery ship was lost before it could dock.</p>';
 if(r.outcome==='parted')return '<p>The pilot took over the ship and finished the trip without me. No escort fee.</p>';
 if(r.outcome)return '<p>'+esc(r.pilot)+(r.outcome==='line'?' took the night mail. Visit Nessa at Quiet Reach.':' works for Kit at Verdant Reach. Ask her about the first delivery.')+(r.tool?' Ask Ora Linn at Quiet Reach about the ticket punch.':'')+'</p>';
 return '<p>The second seat · Meet '+esc(r.pilot)+' at Nessa’s tea urn on Quiet Reach.</p>';
}
function reliefScan(e){
 const s=p.mission?.escortRun;
 if(!e.reliefShip||!s||s.phase!=='locate')return false;
 if(warp||transit||dist(flight.pos,e.pos)>450){notify('Scan the empty ship within 450 m');return true}
 s.phase='transfer';s.charge=0;
 seatCall('scan');
 log('The second seat · Starter offline. Hold formation for six seconds to transfer the pilot.');save();return true;
}
function reliefTransfer(h,s,dt,joined){
 if(s.phase==='locate'){seatTravel(s,dt);return true}
 if(s.phase!=='transfer')return false;
 if(!joined||V.len(V.sub(flight.vel,h.vel))>15){
  s.charge=Math.max(0,s.charge-dt*1.5);return true;
 }
 if(h.reliefShip==='kitchen'&&!p.bots)return true;
 if(!s.charge)sound('tractor');
 s.charge+=dt;
 if(s.charge>=6-1e-8){
  s.charge=6;
  if(h.reliefShip==='kitchen')p.bots--;
  s.phase='inbound';h.name=step().ship;
  seatCall('restart');
  log('The second seat · Transfer complete. Escort '+step().ship+' to '+DisplayNames.text(step().destination)+'.');save();
 }
 return true;
}
function reliefOrders(st,s,h){
 const dest=DisplayNames.text(st.destination);
 if(!s||!h||s.phase==='locate')return ['Find '+st.ship+'’s ship','Nav → Plot recovery course · scan within 450 m'];
 if(s.phase==='brake')return ['Tool locker loose','Stay with '+st.ship+' while the drive winds down'];
 if(s.phase==='case')return ['Blue tool case · '+Math.ceil(s.box.left)+' s','Tractor within 1,500 m or hail '+st.ship+' to leave it'];
 if(s.phase==='transfer'&&st.relief==='kitchen'&&!p.bots)return ['Starter offline','Recover a nanobot canister or abandon the job and resupply'];
 if(s.phase==='transfer')return ['Transfer '+st.ship+' · '+Math.min(100,Math.floor(s.charge*100/6))+'%',
  'Hold formation within 210 m · relative speed below 15 m/s'];
 return [st.ship+' → '+dest,(s.away?'Rejoin in '+Math.ceil(35-s.away)+' s':s.phase==='hold'||h.waitingForSlot?'Join formation to resume':s.phase==='approach'?'Wait for the pilot to dock':'Stay in formation · hail to request a hold')+' · hull '+Math.round(100*h.health/h.maxHealth)+'%'];
}

// Jettison once, after braking clear of any lane. The toolbox is small
// enough for the seat locker. Commercial cargo space is irrelevant.
function looseToolbox(){
 return world.find(e=>e.reliefBox&&!e.dead);
}
function spawnToolbox(s){
 const b=s.box;
 const e=add('salvage','Blue tool case · '+step().ship,b.pos.slice(),{mission:true,reliefBox:true,vel:b.vel.slice(),scale:1.1,r:1.25,caseFinish:4});
 if(!p.port)restoreTractorPull(e,b.tractor);
 return e;
}
function rememberToolbox(s){
 if(s.phase!=='case')return;
 const e=looseToolbox();
 if(!e)return;
 s.box.pos=e.pos.slice();s.box.tractor=e.tractor?{...e.tractor}:null;
}
function endToolbox(taken){
 const s=p.mission?.escortRun,h=escortHauler();
 if(!h||s?.phase!=='case')return;
 const e=looseToolbox();
 if(e){e.dead=true;flight.tractorTargets?.delete(e);delete e.tractor}
 s.tool=taken?'saved':'lost';s.phase='hold';delete s.box;
 focusContractTarget(h);
 if(taken)sound('tractor');
 seatCall(taken?'saved':'lost');
 log('The second seat · '+(taken?'Driver’s punch stowed in the seat locker.':'The blue case drifted out of reach.'));save();
}
function flyToolbox(h,s,dt){
 if(s.phase==='inbound'&&!s.tool&&!h.npcLane&&!transit&&!h.npcPort){
  s.running=(s.running||0)+dt;
  if(s.running>=32&&dist(h.pos,contactFix(escortBerth(step().destination)))>6000&&dist(h.pos,flight.pos)<650){
   s.phase='brake';h.cruise=false;h.cruiseCharge=0;h.routeLane=null;
   seatCall('brake');
  }
 }
 if(s.phase==='brake'){
  const speed=V.len(h.vel),brake=Math.min(speed,83*dt);
  if(speed>0){
   h.pos=V.add(h.pos,V.mul(h.vel,dt*(1-.5*brake/speed)));
   h.vel=V.mul(h.vel,1-brake/speed);
  }
  if(speed>brake)return true;
  const {pos,basis}=toolboxMount(h);
  s.box={pos,vel:V.mul(basis[1],38),left:60,basis};
  s.phase='case';focusContractTarget(spawnToolbox(s));
  seatCall('case');
  log('The second seat · Tractor the blue case within 60 seconds or hail the pilot to leave it.');save();return true;
 }
 if(s.phase!=='case')return false;
 const e=looseToolbox();
 if(!e){endToolbox(false);return true}
 if(e.tractor?.haul==null)e.pos=V.add(e.pos,V.mul(e.vel,dt));
 s.box.left-=dt;
 if(s.box.left<=0)endToolbox(false);
 return true;
}
function reserveStarter(){
 return p.mission?.def?.relief==='kitchen'&&!p.mission.step&&
  (!p.mission.escortRun||['locate','transfer'].includes(p.mission.escortRun.phase));
}
function closeReliefFlight(){
 const s=p.mission?.escortRun;
 if(p.mission?.def?.relief&&s?.charge>=6&&!p.platformHearing.outcome)p.platformHearing.outcome='parted';
}
// The case hangs from the same physical fitting until the latch releases.
// Its initial orientation, drift and tumble all use that fitting's frame.
function toolboxMount(h){
 const socket=fixedSocket(h.model,0,'toolbox'),rot=V.basis(h.yaw,h.pitch,h.roll);
 const basis=socket.basis.map(axis=>mountToWorld(axis,[0,0,0],rot,1));
 const at=mountToWorld(socket.surface,h.pos,rot,h.scale);
 return {pos:V.add(at,V.mul(basis[1],.55)),basis};
}
function drawToolbox(r,pos,basis){
 r.mesh('mail-toolbox',()=>Landmarks.looseCase(4,'#2769a9',false),pos,1.1,basis);
 const lamp=mountToWorld([.47,.56,-.09],pos,basis,1.1);
 r.glow(lamp,'#81dcff',.27+.14*Math.sin(worldClock*6));
}
function drawReliefEquipment(h,r){
 const s=p.mission.escortRun;
 if(!s.box&&!s.tool){
  const {pos,basis}=toolboxMount(h);
  drawToolbox(r,pos,basis);
 }
 if(s.phase!=='transfer'||!s.charge)return;
 // Track the transfer capsule between moving sockets. If the ships
 // separate, the winch returns it to Rook along the same path.
 const from=tractorOrigin(),end=arrestCollarPose(h,{pressure:0}).at;
 const basis=lookAt(from,end).basis;
 const pos=V.mix(from,end,smoothStep(s.charge/6));
 r.beam(from,end,'#86dcff',3,{owner:flight,loot:{name:h.name,pos:end,r:0}});
 drawArrestPod({pos,scale:1,stowed:true},r,basis,worldClock);
}
function drawLooseToolbox(e,r){
 const box=p.mission.escortRun.box,t=60-box.left;
 const basis=V.basis(.54*t,.19*t,-.42*t).map(axis=>mountToWorld(axis,[0,0,0],box.basis,1));
 drawToolbox(r,e.pos,basis);
}
