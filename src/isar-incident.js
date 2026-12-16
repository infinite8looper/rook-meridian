'use strict';

const isarTrafficCalls = [
  [0,'Isar','Waystation Nine, our passenger is due at the summit. Request the inner berth for transfer.'],
  [6,'Waystation Nine','Berth six is yours. Escort ships, keep the freight corridor clear.'],
  [12,'Elias Rook','That little shuttle under her keel. Is that the admiral?'],
  [17,'Ward','He stays on that bridge until the station takes his line. Protocol. Watch those five returns off her port bow.'],
  [25,'Waystation Nine','Unidentified flight, turn away. You’re crossing a closed approach.'],
  [32,'Vigil leader','That man cannot be allowed into the summit. Clear the channel.'],
  [38,'Isar','Helm, break docking approach. Escorts, weapons free!']
];
const isarControlCalls={
  restore:['Flight control','Wing leader lost. Isar combat checkpoint restored.'],
  bridge:['Ward','The bridge is gone. Rook, take the ships crossing our bow!'],
  relief:['Waystation patrol','Patrol on station. We have your wing on scope, Ward.'],
  corridor:['Waystation Nine','Scope is clear. Recovery flight, you have the corridor. Check both pieces of the hull.'],
  sweep:['Recovery cutter','No sign of escape pods near the bridge. Checking the stern now.'],
  debris:['Recovery cutter','We have debris and an open carrier. Nobody answering. We’ll keep looking.'],
  depot:['Ward','Nothing else we can do here. Take the marked lane from Manhattan to Fort Bush. Our convoy is waiting at the other end.'],
  reset:['Flight control','Wing leader lost. Rendezvous checkpoint restored.'],
  greeting:['Ward','Rook? Good. Kade said you could fly. The freighters are still taking on cargo at the depot. Come up on my wing.'],
  reception:['Elias Rook','That ship ahead has a reception party. Are we supposed to be part of it?'],
  escort:['Ward','Diplomatic visit. The admiral brought his own escort. Give them the right of way.'],
  nextRing:['Ward','Next ring ahead. Stay on the depot branch.'],
};
function isarCall(key){
 const [speaker,line]=isarControlCalls[key];
 // Archive the accepted briefing without giving it priority over later
 // traffic. A busy higher-priority channel can still refuse the call.
 const before=radio;
 say(line,speaker);
 if(radio!==before&&['greeting','reception','escort'].includes(key))recordTransmission(line,speaker);
}
// A fast defense can clear the last contact on the same tick the patrol
// arrives. Keep the receiver independent of the ship and camera timelines.
// Ward now starts a second earlier. Keep the receiver ID in existing saves.
function isarArrivalKey(at){return 'arrival'+(at===17?18:at)}
const isarChannelLines={...isarControlCalls,...Object.fromEntries(
 isarTrafficCalls.map(([at,speaker,line])=>[isarArrivalKey(at),[speaker,line]]))};
const isarCaptionSeconds={bridge:3.7,relief:3.5,corridor:5.6,sweep:5.44,debris:5.6,depot:8};
for(let i=0;i<isarTrafficCalls.length;i++){
 const at=isarTrafficCalls[i][0],next=isarTrafficCalls[i+1]?.[0]??46;
 isarCaptionSeconds[isarArrivalKey(at)]=next-at-.65;
}
function playIsarChannel(state,key){
 if(key)queueFlightOrders(state.channel??={heard:[],calls:[]},key);
 if(state.channel?.calls.length)playFlightOrders(state.channel,isarChannelLines,isarCaptionSeconds);
}
const isarVolleyStart = 42, isarImpact = 46;
const isarScreen = [[-108,28,-56],[105,24,64]];
const isarStrikeSlots = [[-95,70,90],[-52,38,52],[0,55,0],[62,30,50],[114,62,95]];
const isarVector = V.unit([.8,-.12,-.48]);

function isarSite() {
  return V.add(world.find(e=>e.name==='Newark Station').pos,[120,130,-320]);
}

function addIsarContact(role,slot,name,model,scale,r) {
  return add('isarContact',name,isarSite(),{mission:true,isarRole:role,isarSlot:slot,model,scale,r});
}

function isarFormation(state) {
  const site=isarSite(), age=state.time;
  const cruiser=V.add(site,V.mul(isarVector,Math.min(age,isarImpact)*3.4));
  for(const e of world){
    if(e.kind!=='isarContact')continue;
    let offset=[0,0,0],axis=isarVector;
    if(e.isarRole==='screen')offset=isarScreen[e.isarSlot];
    if(e.isarRole==='ward')offset=V.sub(wardMeetingEnd(),site);
    if(e.isarRole==='strike'){
      const t=clamp((age-18)/(isarImpact-18),0,1);
      offset=V.add(isarStrikeSlots[e.isarSlot],[0,135+120*(1-t),-310-1050*(1-t)]);
      axis=V.unit(V.mul(offset,-1));
    }
    e.pos=V.add(cruiser,offset);
    e.yaw=Math.atan2(axis[0],axis[2]);e.pitch=Math.asin(axis[1]);
  }
  return cruiser;
}

// The log, HUD and rescue announcement follow the saved phase, including
// during the interval after the cruiser has broken up but before lane entry.
const isarOrders={
  arrival:'Hold position for the diplomatic arrival.',
  combat:'Defend Ward and the Isar escorts.',
  search:'Keep the corridor clear for the recovery cutters.',
  lane:'Join the marked lane to Fort Bush.'
};
function isarBrief(st){
 const s=p.mission.isar;
 switch(s?.phase){
  case 'arrival':return 'The freighters are still loading. Ward is giving the admiral’s cruiser right of way. '+isarHint(s);
  case 'combat':return 'The Vigil hit the Isar before she could dock. '+st.text+' '+isarHint(s);
  case 'search':return 'The attackers are gone. Rescue crews need room to look for survivors. '+isarHint(s);
  case 'lane':return 'The cutters are still searching. Rejoin Ward’s three freighters at Juniper Reach. '+isarHint(s);
  default:return st.text+' '+isarHint(s);
 }
}
function isarHint(state=p.mission.isar){
 switch(state?.phase){
  case 'arrival':return 'Wait for the diplomatic escort to pass.';
  case 'combat':return 'Nearest hostile (R) · Attackers left · '+(5-(state.losses||[]).filter(k=>k.startsWith('strike')).length);
  case 'search':return 'Wait for the cutters’ report · '+Math.max(1,Math.ceil(29-state.time))+' s';
  case 'lane':return transit?'Stay in the lane to Fort Bush.':
   flight.autoMode==='dock'&&flight.auto===objectiveId?'Entering the marked lane to Fort Bush.':'Convoy at Fort Bush · Objective (N) → Dock (F3)';
  default:return 'Select the Isar (N) → Go To (F2) · Close to 720 m.';
 }
}

function buildIsarIncident() {
  const state=p.mission.isar??={phase:'approach',time:0,losses:[],ships:{},relief:false};
  if(state.phase==='approach'||state.phase==='arrival'){
    const cruiser=addIsarContact('cruiser',0,'RNC Isar',35,22,62);
    addIsarContact('ward',0,'Ellis Ward · Gamma Six',6,3,7);
    for(let i=0;i<2;i++)addIsarContact('screen',i,'Isar escort '+(i+1),15,3,7);
    if(state.time>=18)addIncomingIsarWing();
    isarFormation(state);
    return cruiser;
  }
  restoreIsarWreck();
  if(state.phase==='lane'){
    add('traffic','Ellis Ward · Gamma Six',V.add(flight.pos,[-65,10,-70]),{
      mission:true,isarAlly:true,isarKey:'ward',model:6,r:7,scale:3,health:110,maxHealth:110,shield:40,fire:1
    });
    return isarLaneEntry(state.leg);
  }
  buildIsarCombatShips(state);
  if(state.phase==='search')return buildIsarSearch(state);
  return world.find(e=>e.isarFoe&&!e.dead);
}

function addIncomingIsarWing(){
  for(let i=0;i<5;i++)addIsarContact('strike',i,'Unidentified contact '+(i+1),30,3,7);
}

function restoreIsarWreck(){
  if(!p.isarLost||p.system!=='New York'||world.some(e=>e.kind==='isarWreck'))return;
  const center=V.add(isarSite(),V.mul(isarVector,isarImpact*3.4));
  for(let i=0;i<2;i++){
    const wreck=add('isarWreck',i?'Isar stern section':'Isar forward section',center.slice(),{
      half:i,r:29,scale:22,fractureOrigin:center
    });
    placeIsarFragment(wreck,p.isarWreckAge??16);
  }
}

function placeIsarFragment(wreck,age){
  const t=1-Math.pow(1-clamp(age/16,0,1),2);
  const offset=wreck.half?[20,8,-18]:[-16,-9,18];
  wreck.pos=V.add(wreck.fractureOrigin,V.mul(offset,t));
  wreck.yaw=Math.atan2(isarVector[0],isarVector[2])+(wreck.half?.22:-.14)*t;
  wreck.pitch=Math.asin(isarVector[1])+(wreck.half?.15:-.08)*t;
  wreck.roll=(wreck.half?-.42:.34)*t;
}

function isarHalfMesh(half){
  const hull=shipMesh(35),out={p:[],n:[],c:[],e:[]};
  for(let i=0;i<hull.p.length;i+=9){
    const z=hull.p[i+2]+hull.p[i+5]+hull.p[i+8];
    if((z<0)!==Boolean(half))continue;
    for(const key of ['p','n','c'])out[key].push(...hull[key].slice(i,i+9));
    out.e.push(...hull.e.slice(i/3,i/3+3));
  }
  return out;
}

function buildIsarCombatShips(state) {
  const center=V.add(isarSite(),V.mul(isarVector,isarImpact*3.4));
  function fighter(key, name, position, model, enemy){
    if(state.losses.includes(key))return;
    const e=enemy?makeEnemy(position,true,Number(key.slice(-1)),{enemyName:name,model}):
      add('traffic',name,position,{mission:true,model,r:7,scale:3,health:110,maxHealth:110,shield:40,fire:1});
    e.model=model;e.isarKey=key;e.isarFoe=enemy;e.isarAlly=!enemy;
    if(state.ships[key])Object.assign(e,state.ships[key]);
  }
  for(let i=0;i<5;i++){
    fighter('strike'+i,'Vigil interceptor '+(i+1),V.add(center,V.add(isarStrikeSlots[i],[0,135,-310])),30,true);
  }
  fighter('ward','Ellis Ward · Gamma Six',V.add(wardMeetingEnd(),V.mul(isarVector,isarImpact*3.4)),6,false);
  for(let i=0;i<2;i++)fighter('screen'+i,'Isar escort '+(i+1),V.add(center,isarScreen[i]),15,false);
  if(state.relief)addIsarRelief(state,center);
}

function addIsarRelief(state,center) {
  for(let i=0;i<2;i++){
    const key='relief'+i;
    if(state.losses.includes(key))continue;
    const e=add('traffic','Waystation patrol '+(i+1),V.add(center,[360+90*i,160,-330]),{
      mission:true,isarAlly:true,isarKey:key,model:5,scale:3,r:7,health:100,maxHealth:100,shield:40,fire:1
    });
    if(state.ships[key])Object.assign(e,state.ships[key]);
  }
}

function snapshotIsar(state){
  for(const e of world){
    if(!e.isarKey||e.dead)continue;
    state.ships[e.isarKey]={pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,health:e.health,shield:e.shield};
  }
}

function recordIsarLoss(e){
  const state=p.mission?.isar;
  if(!state||state.losses.includes(e.isarKey))return;
  if(e.isarKey==='ward'){
    state.phase='combat';state.time=0;state.losses=[];state.ships={};state.relief=false;
    if(radio?.orderBook&&radio.orderBook===state.channel){AudioDeck.stopVoice();radio=null}
    delete state.channel;
    buildStage(false);isarCall('restore');save();return;
  }
  state.losses.push(e.isarKey);
  if(e.isarFoe){
    const next=world.find(q=>q.isarFoe&&!q.dead);
    if(next){objectiveId=next.id;if(focusId===e.id)focusId=next.id}
  }
  snapshotIsar(state);save();
}

function buildIsarSearch(state){
  for(let i=0;i<2;i++)addIsarContact('rescue',i,'Recovery cutter '+(i+1),31,3.4,8);
  flyIsarSearch(state.time);
  return world.find(e=>e.isarRole==='rescue');
}

function flyIsarSearch(time){
  const site=isarSite(),station=world.find(e=>e.name==='Newark Station');
  for(const ship of world.filter(e=>e.isarRole==='rescue')){
    const i=ship.isarSlot,a=time*.21+i*Math.PI;
    const sweep=V.add(site,[120+90*Math.cos(a),20+24*i,65*Math.sin(a)]);
    const pos=V.mix(V.add(station.pos,[100,25+18*i,-90]),sweep,clamp(time/9,0,1));
    const travel=V.sub(pos,ship.pos);
    if(V.len(travel)>.0001){ship.yaw=Math.atan2(travel[0],travel[2]);ship.pitch=Math.atan2(travel[1],Math.hypot(travel[0],travel[2]))}
    ship.pos=pos;
  }
}

function updateIsarIncident(dt){
  const state=p.mission.isar;
  playIsarChannel(state);
  if(state.phase==='lane')return;
  if(state.phase==='approach'){
    if(transit||warp||dist(flight.pos,isarSite())>720)return;
    state.phase='arrival';
    flight.auto=null;flight.autoMode=null;flight.cruise=false;flight.charge=0;
    // Formation can bring Rook into range on the very tick Ward
    // identifies the cruiser. Let that recording finish before the camera rolls.
    if(radio?.speaker==='Ward'&&AudioDeck.isSpeaking())state.introduction=7;
    else playIsarChannel(state,'arrival0');
    save();
  }
  if(state.introduction){
    state.introduction-=dt;
    if(state.introduction>0&&radio?.speaker==='Ward'&&AudioDeck.isSpeaking())return;
    delete state.introduction;playIsarChannel(state,'arrival0');save();
  }
  const last=state.time;state.time+=dt;
  if(state.phase==='arrival'){
    if(last<18&&state.time>=18)addIncomingIsarWing();
    for(const [time] of isarTrafficCalls)if(last<time&&state.time>=time)playIsarChannel(state,isarArrivalKey(time));
    const center=isarFormation(state);
    if(state.time<isarImpact)return;
    if(!state.manual)flight.broadcastReturn={age:0,started:simTime,cam:renderer.cam};
    p.isarLost=true;p.isarWreckAge=0;restoreIsarWreck();
    effect3D('detonation',center,120);burst(center,'#ffa45b',64,75);soundAt('explosion',center,{size:120});
    world=world.filter(e=>e.kind!=='isarContact');
    state.phase='combat';state.time=0;buildIsarCombatShips(state);
    focusId=objectiveId=world.find(e=>e.isarFoe).id;
    playIsarChannel(state,'bridge');save();return;
  }
  if(state.phase==='combat'){
    const clear=state.losses.filter(k=>k.startsWith('strike')).length===5;
    if(!state.relief&&(state.time>=12||clear)){
      state.relief=true;addIsarRelief(state,isarSite());playIsarChannel(state,'relief');save();
    }
    snapshotIsar(state);
    if(!clear)return;
    state.phase='search';state.time=0;focusId=objectiveId=buildIsarSearch(state).id;
    playIsarChannel(state,'corridor');save();return;
  }
  flyIsarSearch(state.time);
  if(last<11&&state.time>=11)playIsarChannel(state,'sweep');
  if(last<21&&state.time>=21)playIsarChannel(state,'debris');
  if(state.time>=29){
    log('Isar lost at Waystation Nine · No reply from the wreck. The cutters are staying to search. Ward wants us back with the convoy.');
    state.phase='lane';state.leg=0;
    focusId=objectiveId=isarLaneEntry(0).id;
    playIsarChannel(state,'depot');
    save();
  }
}

function drawIsarSalvo(r){
  const state=p?.mission?.isar;
  if(!state||state.phase!=='arrival'||p.system!==p.mission.system||state.time<isarVolleyStart)return;
  const hull=world.find(e=>e.isarRole==='cruiser');if(!hull)return;
  for(const attacker of world.filter(e=>e.isarRole==='strike')){
    const t=clamp((state.time-isarVolleyStart-attacker.isarSlot*.16)/(isarImpact-isarVolleyStart-attacker.isarSlot*.16),0,1);
    if(t<=0)continue;
    const axis=V.unit(V.sub(hull.pos,attacker.pos)),pos=V.mix(attacker.pos,hull.pos,t);
    r.mesh('flying-missile-torpedo',()=>missileBody('torpedo'),pos,.28,lookAt(pos,hull.pos).basis);
    r.beam(V.sub(pos,V.mul(axis,16)),pos,'#ffab63',.8);r.glow(pos,'#ffeac5',4);
  }
}

function wardMeetingPosition(){
  return V.add(isarSite(),[-140,-38,-175]);
}

function wardMeetingEnd(){
  return V.add(wardMeetingPosition(),V.mul(V.unit([.55,.1,1]),7*32));
}

function buildWardMeeting(){
  const ship=add('traffic','Ellis Ward · Gamma Six',wardMeetingPosition(),{
    mission:true,isarGuide:true,model:6,r:7,scale:3,yaw:1.1
  });
  p.mission.meeting??={elapsed:0,met:false};
  flyWardMeeting(ship,p.mission.meeting.elapsed);
  return ship;
}

function flyWardMeeting(ship,time){
  const axis=V.unit([.55,.1,1]);
  ship.vel=V.mul(axis,time>0?7:0);
  ship.yaw=Math.atan2(axis[0],axis[2]);ship.pitch=Math.asin(axis[1]);
  ship.pos=V.add(wardMeetingPosition(),V.mul(axis,7*time));
}

function updateWardMeeting(dt){
  const state=p.mission.meeting,ward=world.find(e=>e.isarGuide&&!e.dead);
  if(!ward){
    delete p.mission.meeting;buildStage(false);
    isarCall('reset');save();return;
  }
  if(!state.met){
    if(dist(ward.pos,flight.pos)>240)return;
    state.met=true;isarCall('greeting');save();
  }
  const last=state.elapsed;state.elapsed+=dt;flyWardMeeting(ward,state.elapsed);
  if(last<12&&state.elapsed>=12)isarCall('reception');
  if(last<19&&state.elapsed>=19)isarCall('escort');
  if(state.elapsed>=32){delete p.mission.meeting;progressStage()}
}

function isarBroadcast(){
  const state=p?.mission?.isar;
  return !!state&&!state.manual&&state.phase==='arrival'&&p.mission.system===p.system;
}

function leaveIsarBroadcast(){
  if(!isarBroadcast())return;
  p.mission.isar.manual=true;
  flight.broadcastReturn={age:0,started:simTime,cam:renderer.cam};
  save();updateHUD();
}

function isarExteriorCamera(chase){
  const state=p.mission.isar;
  const hull=world.find(e=>e.isarRole==='cruiser');
  if(!hull)return chase;
  const age=state.time,at=hull.pos;
  const wide=lookAt(V.add(at,[-142,54,-164+age*.8]),at,.96);
  const bow=lookAt(V.add(at,[90,24,83]),V.add(at,[0,3,-10]),.98);
  const wing=world.find(e=>e.isarRole==='strike');
  let shot=wide;
  if(age>=12)shot=blendCamera(wide,bow,smoothStep(clamp((age-12)/2,0,1)));
  if(wing&&age>=25){
    const reverse=lookAt(V.add(wing.pos,[100,52,-125]),V.mix(wing.pos,at,.26),1.08);
    shot=blendCamera(bow,reverse,smoothStep(clamp((age-25)/2,0,1)));
    if(age>=38)shot=blendCamera(reverse,lookAt(V.add(at,[-135,45,145]),V.add(at,[0,20,-35]),1.05),smoothStep(clamp((age-38)/2,0,1)));
  }
  return blendCamera(chase,shot,smoothStep(clamp(age/1.3,0,1)));
}

function isarLaneEntry(leg) {
  const route='Manhattan → Fort Bush';
  return world.find(e=>e.laneRoute===route&&e.laneLeg===leg&&e.name.startsWith(route));
}

function finishIsarLane(entry) {
  const state=p?.mission?.isar;
  if(state?.phase!=='lane'||entry!==isarLaneEntry(state.leg))return false;
  const next=isarLaneEntry(state.leg+1);
  if(next){
    state.leg++;focusId=objectiveId=next.id;
    isarCall('nextRing');save();
  }else{
    delete p.mission.isar;
    progressStage();
  }
  return true;
}
