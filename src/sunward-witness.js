'use strict';

const witnessRadio={
  hail:['Milo Rell','Rook, this is Milo Rell on the night lighter. We shared a bench on the Haven boat. You held the water cup for me because I couldn’t stop shaking.'],
  lists:['Milo Rell','I called two people who sat across from us. Both their rooms are empty. Somebody has been following my ship since I left the dock.'],
  meet:['Milo Rell','Meet me on Los Angeles. The old fish market has a place where they used to weigh the catch. I’ll have our half of the passenger ledger.'],
  sighted:['Milo Rell','There they are. Three ships between me and the lane. Rook, can you hear them?'],
  mayday:['Milo Rell','Rook! I’ve lost the stern. I can’t reach the hatch.'],
  retaliation:['Red One','All flights, the independent has opened fire. Break off the jump and engage.'],
  arrest:['Red One','Lighter pilot Milo Rell, secure your engines. Navy flight is taking custody of your vessel. Transmit your clearance now.'],
  plea:['Milo Rell','I’ve sent it twice. Rook, I can see their launch doors open. I’m sitting here with my engines cold.'],
  order:['Red One','All sections, release on the marked lighter.'],
  silence:['Red One','Independent pilot, this channel is closed. Continue to your destination. The operation is classified.'],
  saved:['Milo Rell','Their formation has broken. I can make the port from here. Keep the name from that ledger to yourself.']
};
// Radio slots in seconds, from the first shipped takes. The recast patrol
// leader reads his lines within them.
const witnessSeconds={hail:8.8,lists:7.36,meet:8,sighted:5.2,arrest:7.84,plea:7.04,order:2.72,mayday:4.16,silence:5.6,saved:7.04};
// The replacement plea ends 80 ms earlier. Keep the original radio slot
// for both the clearance deadline and the seek point in existing saves.
function witnessSlotSeconds(key){return key==='plea'?7.27:witnessSeconds[key]+.15}
// A cold cockpit can delay audio decoding past the nominal slot. Allow the
// matching take to finish, without changing a decision deadline or waiting
// indefinitely for a stalled player. The plea already has a two-second gap.
function witnessVoiceInProgress(s){
  if(!s.lastCall||s.lastCall==='plea'||s.age>=s.voiceUntil+1)return false;
  const [speaker,line]=witnessRadio[s.lastCall];
  return AudioDeck.recordedTime?.(VoiceBank.key(line,speaker))!=null;
}
function witnessCall(s,key){
  const [speaker,line]=witnessRadio[key];
  // Red One's take opens with 308 ms below -60 dB. Leave a short
  // lead-in and keep this cue in the save for a mid-order Continue.
  s.cue=key==='order'?.22:0;
  say(line,speaker,2,{voice:VoiceBank.key(line,speaker),time:s.cue});
  s.lastCall=key;s.voiceUntil=s.age+witnessSlotSeconds(key);
}
function witnessAssignment(){
  if(p.system!=='California')return null;
  if(step()?.kind==='witness')return p.mission;
  return p.copperWork?.step===1?p.copperWork:null;
}
function witnessState(){
  const assignment=witnessAssignment();
  return assignment.witness??={surveyed:assignment.willardRevision>=4&&!!p.copperSurvey,age:0,heard:0,ships:{},lost:[],volley:0};
}
function placeWitnessArrival(previous){
  const assignment=witnessAssignment();
  if(previous!=='New York'||!assignment||assignment.witness?.started||!witnessState().surveyed)return;
  flight.pos=witnessPoint(59917,30,-42843);
  const axis=V.unit(V.sub(witnessPoint(58857,-259,-42200),flight.pos));
  flight.yaw=Math.atan2(axis[0],axis[2]);flight.pitch=Math.asin(axis[1]);
  flight.vel=V.mul(axis,54);flight.throttle=54/ship().speed;flight.speed=54;
}
function witnessShip(key){return world.find(e=>e.witnessRole===key&&!e.dead)}
function witnessGate(){
  return world.find(e=>e.kind==='gate'&&e.destination==='New York')||world.find(e=>e.kind==='gate');
}
function witnessFlightPath(){
  const gate=witnessGate(),axis=V.unit(V.mul(gate.pos,-1)),side=V.unit(V.cross([0,1,0],axis));
  return {gate,axis,side,center:V.add(gate.pos,V.mul(axis,gate.r+380))};
}
// Survey coordinates are in metres, translated with the New York gate.
function witnessPoint(x,y,z){return V.add(witnessGate().pos,[x-60762,y,z+43411])}
function witnessPatrolPoint(role,arrival){
  const from=witnessPoint(55083,-231,-39882),to=witnessPoint(58702,-255,-42121);
  const forward=V.unit(V.sub(to,from)),right=V.unit(V.cross([0,1,0],forward));
  const slot=Number(role.slice(-1)),anchor=arrival?to:from;
  return slot?V.add(anchor,V.add(V.mul(right,slot===1?-45:45),V.mul(forward,-14))):anchor;
}
function surveyedWitnessMove(e,dt,s){
  if(!s.started)return;
  if(s.ending==='saved'&&s.link?.filed){
    const civilian=e.witnessRole==='lighter';
    const toward=civilian?laneRoutePort('Los Angeles')?.pos:witnessGate().pos;
    if(toward)steerPatrol(e,toward,civilian?65:115,dt);
    return;
  }
  if(e.witnessRole==='lighter'){
    // Once ordered to shut down, bleed off the final approach velocity
    // with the braking jets. Preserve the actual velocity on Continue.
    if(s.heard>=5){
      const v=V.len(e.vel),brake=Math.min(dt,v/4);
      if(v>0){
        e.pos=V.add(e.pos,V.mul(e.vel,brake*(1-2*brake/v)));
        e.vel=V.mul(e.vel,Math.max(0,1-4*brake/v));
      }
      return;
    }
    const leg=s.freightLeg||0;
    const target=leg===0?witnessPoint(...witnessTurn):leg===1?witnessPoint(58838,-231,-42150):witnessGate().pos;
    const gap=dist(e.pos,target)-(leg===0?30:leg===1?50:850);
    if(gap<=.01){e.vel=[0,0,0];if(leg<2)s.freightLeg=leg+1;return}
    steerPatrol(e,target,Math.min(leg===0?54:10,gap/dt),dt);return;
  }
  const to=witnessPatrolPoint(e.witnessRole,true);
  steerPatrol(e,to,Math.min(300,Math.max(0,dist(e.pos,to)-30)/dt),dt);
  const lighter=witnessShip('lighter');
  if(lighter&&s.heard>=4){const aim=V.unit(V.sub(lighter.pos,e.pos));e.yaw=Math.atan2(aim[0],aim[2]);e.pitch=Math.asin(aim[1])}
}
function witnessFollowFix(){return world.find(e=>e.witnessFix)}
// Rook exits the gate just ahead of Milo. Keep to the right of the
// outbound track, even as the lighter turns back to answer the patrol.
// Rotating an ordinary wing slot through that turn crosses the lighter.
const witnessStart=[59941,50,-42880],witnessTurn=[58810,-254,-42210];
const witnessRelayTrack=V.unit(V.sub(witnessTurn,witnessStart));
const witnessRelaySide=V.unit(V.cross([0,1,0],witnessRelayTrack));
const witnessRelayOffset=V.add(V.mul(witnessRelayTrack,-84),V.mul(witnessRelaySide,14));
// Hold the sight below and to starboard of Milo so his hull clears the
// switch bank on a narrow helm, even as the pilot backs away.
const witnessRelayHeading=V.add(V.add(V.mul(witnessRelayTrack,84),V.mul(witnessRelaySide,-6)),[0,-14,0]);
function resumeWitnessFollow(){
  const s=witnessAssignment()?.witness;if(!s)return;
  const fix=witnessFollowFix();if(s.following&&fix)maneuver('goto',fix);
  if(s.link?.wing&&witnessShip('lighter'))maneuver('formation',witnessShip('lighter'));
  resumeWitnessCall();
}
function resumeWitnessCall(fromMenu=false){
  const s=witnessAssignment()?.witness;
  // Replaying the entire plea would also extend the pilot's deadline.
  // Resume the recorded take without changing the saved mission clock.
  if(s?.lastCall&&s.age<s.voiceUntil){
    const [speaker,line]=witnessRadio[s.lastCall];
    const time=(s.cue||0)+witnessSlotSeconds(s.lastCall)-(s.voiceUntil-s.age);
    if(time>=witnessSeconds[s.lastCall])return;
    // The menu only stopped playback. Leave the existing subtitle clock,
    // transcript and any higher-priority transmission alone when returning.
    if(fromMenu){
      if(radio?.speaker===speaker&&radio.line===line&&!AudioDeck.isSpeaking())AudioDeck.speak(line,speaker,time);
    }else say(line,speaker,2,{voice:VoiceBank.key(line,speaker),time});
  }
}
function witnessActor(role,name,model,offset){
  const s=witnessState();if(s.lost.includes(role))return null;
  const existing=witnessShip(role);if(existing)return existing;
  const {center,side,axis}=witnessFlightPath(),origin=witnessShip('lighter')?.pos||center;
  const pos=s.surveyed?(role==='lighter'?witnessPoint(...witnessStart):witnessPatrolPoint(role,false)):V.add(origin,V.add(V.mul(side,offset[0]),V.add([0,offset[1],0],V.mul(axis,offset[2]))));
  const civilian=role==='lighter',health=civilian?95:175;
  return add('traffic',name,pos,{mission:witnessAssignment()===p.mission,witnessRole:role,model,scale:civilian?4.1:2.8,r:civilian?12:7,
    faction:civilian?'Universal Shipping':'Liberty Navy',vesselClass:civilian?'Civilian lighter':'Naval interception flight',health,maxHealth:health,shield:civilian?24:60,
    yaw:civilian&&s.surveyed?Math.atan2(witnessRelayTrack[0],witnessRelayTrack[2]):Math.atan2(axis[0],axis[2]),
    pitch:civilian&&s.surveyed?Math.asin(witnessRelayTrack[1]):0,fire:0,...s.ships[role]});
}
function buildWitness(){
  const s=witnessState();
  const lighter=witnessActor('lighter','Milo Rell · night lighter',7,[70,18,50]);
  if(s.surveyed&&!witnessFollowFix())add('waypoint','Rell’s follow course',witnessPoint(58857,-259,-42200),{witnessFix:true,mission:witnessAssignment()===p.mission,r:3});
  if(s.surveyed||s.age>=28)for(let i=0;i<3;i++)witnessActor('navy'+i,['Red One','Red Two','Red Three'][i],6,[(i-1)*75,70+i*18,500+i*58]);
  if(s.surveyed&&s.missiles){
    bolts=bolts.filter(b=>!b.witnessVolley);
    if(lighter)for(const b of s.missiles)launchWitnessMissile(b.patrolRole,lighter,b.pos,b.vel,b.age,b.track);
  }
  return lighter||witnessShip('navy0')||witnessGate();
}
function saveWitness(){
  const s=witnessAssignment()?.witness;if(!s)return;
  if(s.surveyed&&witnessFollowFix()){
    s.following=!!getE(flight.auto)?.witnessFix;
    if(s.link)s.link.wing=getE(flight.auto)?.witnessRole==='lighter'&&flight.autoMode==='formation';
    s.missiles=bolts.filter(b=>b.witnessVolley&&b.age<b.ttl).map(b=>({patrolRole:b.patrolRole,pos:b.pos.slice(),vel:b.vel.slice(),age:b.age,track:b.track}));
  }
  for(const e of world)if(e.witnessRole&&!e.dead)s.ships[e.witnessRole]={pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,health:e.health,shield:e.shield};
}
function moveWitness(e,dt){
  const s=witnessState();if(s.surveyed){if(dt>0)surveyedWitnessMove(e,dt,s);return}
  const {center,side,axis}=witnessFlightPath(),civilian=e.witnessRole==='lighter';
  if(civilian){
    if(!s.started)return;
    if(s.age<30){followWingSlot(e,dt,[28,6,93]);return}
    // Rell complies with the order. Let his existing velocity bleed off.
    e.thrust=clamp(1-(s.age-30)/1.2,0,1);
    const damping=Math.exp(-1.3*dt);
    e.pos=V.add(e.pos,V.mul(e.vel,(1-damping)/1.3));e.vel=V.mul(e.vel,damping);
    e.roll*=damping;return;
  }
  const i=Number(e.witnessRole.slice(-1)),lighter=witnessShip('lighter'),at=lighter?.pos||center;
  steerPatrol(e,V.add(at,V.add(V.mul(side,(i-1)*34),V.add(V.mul(axis,82+i*11),[0,13+i*4,0]))),95,dt);
  if(lighter&&s.age>40){const aim=V.unit(V.sub(lighter.pos,e.pos));e.yaw=Math.atan2(aim[0],aim[2]);e.pitch=Math.asin(aim[1])}
}
function witnessLoss(e,playerCredit){
  if(!e.witnessRole||!witnessAssignment())return false;
  // The lighter is already excluded from witnessShip by the time the
  // last radio call finishes. Release only a course tied to this hull.
  if(e.witnessRole==='lighter'&&flight.auto===e.id)manualFlight(false);
  if(e.witnessRole==='lighter'&&playerCredit){
    delete witnessAssignment().witness;
    world=world.filter(q=>!q.witnessRole);bolts=bolts.filter(b=>!b.witnessVolley);
    if(witnessAssignment()===p.mission)buildStage(false);else buildWitness();save();notify('Civilian lighter lost to your fire. Interception checkpoint restored.');return true;
  }
  if(e.witnessRole==='navy0')dropRellTurret(e);
  const s=witnessState();s.lost.push(e.witnessRole);delete s.ships[e.witnessRole];
  if(e.witnessRole==='lighter'){
    s.ending='silence';s.lastPosition=e.pos.slice();s.endAge=0;
    if(s.surveyed)s.breakup={yaw:e.yaw,pitch:e.pitch,roll:e.roll||0,vel:e.vel.slice(),scale:e.scale};
  }
  else if(s.lost.filter(role=>role.startsWith('navy')).length===3&&!s.ending){s.ending='saved';s.endAge=0}
  save();return true;
}
function releaseWitnessShips(s){
  for(const e of world.filter(q=>q.witnessRole&&!q.dead)){
    const role=e.witnessRole;
    if(role==='lighter')e.rellLighter=true;
    delete e.witnessRole;e.mission=false;
    if(!s.surveyed||role==='lighter'){
      e.routeDestination=world.find(port=>port.name==='Los Angeles')?.id;continue;
    }
    e.witnessDeparture=role;
    const gate=witnessGate(),axis=gateTravelAxis(gate,V.sub(gate.pos,e.pos),flight.direction[2]);
    e.departureAxis=axis;e.departureLeg=0;e.departureWait=Number(role.slice(-1))*2;
    e.retaliating=false;e.aggressed=false;
  }
}
function moveDepartingWitness(e,dt){
  if(e.retaliating)return false;
  if(e.departureWait>0){e.departureWait-=dt;return true}
  const gate=witnessGate(),axis=e.departureAxis;
  // Each pilot joins the normal of the gate before crossing its physical plane.
  const point=e.departureLeg?gate.pos:V.add(gate.pos,V.mul(axis,-(gate.r+155)));
  if(steerPatrol(e,point,e.departureLeg?110:155,dt)){
    if(e.departureLeg){effect3D('shield',gate.pos,20);e.dead=true}
    else e.departureLeg=1;
  }
  return true;
}
function challengeDepartingWitness(e){
  if(e.witnessChallenged)return;
  const [speaker,line]=witnessRadio.retaliation;say(line,speaker,2);
  for(const wing of world)if(wing.witnessDeparture&&!wing.dead){wing.retaliating=true;wing.witnessChallenged=true}
}
function saveWitnessDeparture(){
  if(p.system!=='California')return;
  const escorts=world.filter(e=>e.witnessDeparture&&!e.dead);
  if(!escorts.length){delete p.sunwardDeparture;return}
  p.sunwardDeparture=escorts.map(e=>({name:e.name,model:e.model,scale:e.scale,r:e.r,pos:e.pos.slice(),vel:e.vel.slice(),
    yaw:e.yaw,pitch:e.pitch,roll:e.roll,health:e.health,maxHealth:e.maxHealth,shield:e.shield,
    witnessDeparture:e.witnessDeparture,departureAxis:e.departureAxis,departureLeg:e.departureLeg,
    departureWait:e.departureWait,witnessChallenged:e.witnessChallenged,retaliating:e.retaliating,aggressed:e.aggressed}));
}
function restoreWitnessDeparture(){
  if(p.system!=='California')return;
  for(const data of p.sunwardDeparture||[])add('traffic',data.name,data.pos.slice(),{faction:'Liberty Navy',vesselClass:'Naval interception flight',...data});
}
function witnessMissileImpact(e,b){
  if(!b.witnessVolley)return false;
  const s=witnessAssignment()?.witness;
  if(e.witnessRole!=='lighter'||!s?.surveyed)return false;
  s.hits=(s.hits||0)+1;
  if(s.hits>=2)hurt(e,e.health+1,1e8,'explosive',false);
  else hurt(e,Math.min(b.damage,Math.max(0,e.health-1)),b.shieldDamage,'explosive',false);
  return true;
}
function launchWitnessMissile(role,lighter,pos,vel,age=0,track=3){
  launchBolt(pos,vel,{source:witnessShip(role)?.id,victim:lighter.id,who:'navy',track,speed:115,ttl:6,age,
    witnessVolley:true,patrolRole:role,damage:78,shieldDamage:78,weaponKind:'explosive',missileModel:true,missileKind:'missile',col:'#ffbd7d'});
}
function witnessVolley(lighter){
  for(const e of world.filter(q=>q.witnessRole?.startsWith('navy')&&!q.dead)){
    const axis=V.unit(V.sub(lighter.pos,e.pos));
    const origin=witnessState().surveyed?shearMuzzle(e):V.add(e.pos,V.mul(axis,e.r+4));
    launchWitnessMissile(e.witnessRole,lighter,origin,V.mul(V.unit(V.sub(lighter.pos,origin)),115));
  }
}
function updateWitness(dt){
  const s=witnessState(),contact=witnessShip('lighter');
  if(!s.started&&!s.ending){
    if(!contact||(!s.surveyed&&dist(flight.pos,contact.pos)>1600)||transit)return;
    s.started=true;focusId=contact.id;
    if(witnessAssignment()===p.mission)objectiveId=contact.id;
    if(s.surveyed){maneuver('goto',witnessFollowFix());focusId=contact.id}
    else if(flight.auto===contact.id){flight.auto=null;flight.autoMode=null}
    save();
  }
  s.age+=dt;
  if(s.link&&!s.ending)sampleRellSignal(s,contact,dt);
  if(s.ending){
    if(s.endAge===0){
      if(s.surveyed)witnessCall(s,s.ending==='silence'?'mayday':'saved');
      else say(witnessRadio[s.ending][1],witnessRadio[s.ending][0],1);
    }
    s.endAge+=dt;
    if(s.surveyed){
      if(s.age<s.voiceUntil||witnessVoiceInProgress(s))return;
      if(s.lastCall==='mayday'){witnessCall(s,'silence');save();return}
    }else if(s.endAge<9)return;
    p.sunwardWitness=s.ending;
    if(s.link?.filed&&s.ending==='saved'){
      p.rellReceipt={seal:s.link.seal,logged:s.link.logged};
      log('Sunward traffic · Civilian control witnessed the lighter’s clearance. No passenger names transmitted.');
    }else if(s.link?.private)p.rellCopy=s.link.seal;
    if(s.link&&contact&&flight.auto===contact.id)manualFlight();
    log(s.ending==='saved'?'Sunward crossing · Milo Rell survived the interception.':'Sunward crossing · the Navy destroyed Milo Rell’s lighter after he sent his clearance.');
    releaseWitnessShips(s);
    const fix=witnessFollowFix();if(fix){if(flight.auto===fix.id)manualFlight();fix.dead=true}
    if(witnessAssignment()===p.mission)progressStage();
    else{
      p.copperWork.step++;p.copperWork.n=0;focusId=objectiveId;save();
    }
    return;
  }
  if(s.surveyed){
    const patrol=witnessShip('navy0')||witnessShip('navy1')||witnessShip('navy2');
    if(s.contactAge==null&&patrol&&contact&&dist(patrol.pos,contact.pos)<=500)s.contactAge=s.age;
    const lines=['hail','lists','meet','sighted','arrest','plea','order'];
    if(s.age<witnessCallEnd(s)||witnessVoiceInProgress(s))return;
    if(s.heard<lines.length){
      if(s.heard>=3&&s.contactAge==null)return;
      if(lines[s.heard]==='order'&&s.link?.filed){
        s.ending='saved';s.endAge=0;save();return;
      }
      const key=lines[s.heard++];witnessCall(s,key);
      if(key==='arrest')s.cameraCut=s.age+2;
      save();return;
    }
    if(contact&&s.age>=s.volley){witnessVolley(contact);s.volley=s.age+6;save()}
    return;
  }
  const calls=[[0,'hail'],[10,'lists'],[20,'meet'],[30,'arrest'],[40,'plea'],[49,'order']],next=calls[s.heard];
  if(next&&s.age>=next[0]){const [speaker,line]=witnessRadio[next[1]];say(line,speaker,1);s.heard++;save()}
  if(s.age>=28&&!s.shipsLaunched){s.shipsLaunched=true;buildWitness();save()}
  if(s.age>=54&&contact&&s.age>=s.volley){witnessVolley(contact);s.volley=s.age+6;save()}
}

// The lighter's short-range transmitter sends a copy of its port clearance.
// Stay in range for one clean frame. The reply to Shear supplies the second
// signature. Neither record requires a passenger list on the open channel.
const rellLinkRange=230,rellSampleTime=6;
// Control accepts a relay during Milo's last transmission and the two
// seconds of open channel after it. The instrument uses the same clock.
function witnessCallEnd(s){return (s.voiceUntil||0)+(s.lastCall==='plea'?2:0)}
function rellLinkOpen(s){
  return !!(s?.surveyed&&s.started&&!s.ending&&s.heard<7&&!s.lost.length);
}
function sampleRellSignal(s,contact,dt){
  const l=s.link;
  if(!rellLinkOpen(s)||l.seal||!contact)return;
  if(dist(flight.pos,contact.pos)>rellLinkRange){l.seconds=0;return}
  l.seconds+=dt;
  if(l.seconds>=rellSampleTime){
    l.seal='SR–'+(100+hash('Rell/'+p.hullRegistry)%900);
    l.logged=Math.floor(s.age);save();
  }
}
function rellLinkAction(key){
  if(mode!=='flight'||transit||warp)return;
  const s=witnessAssignment()?.witness,contact=witnessShip('lighter');
  if(!rellLinkOpen(s)||!contact||s.link?.filed||s.link?.private)return;
  if(key==='join'){
    if(witnessCameraActive())leaveFlightBroadcast();
    s.link??={seconds:0};
    maneuver('formation',contact);
  }else{
    if(!s.link?.seal||s.heard!==6)return;
    if(key==='keep')s.link.private=true;
    else if(key==='file'&&dist(flight.pos,contact.pos)<=rellLinkRange)s.link.filed=true;
    else return;
  }
  save();
}
function rellCopyExpired(s){
  return s.heard===6&&!s.link?.seal&&witnessCallEnd(s)-s.age<=rellSampleTime-(s.link?.seconds||0);
}
function witnessOrders(){
 const s=p.mission.witness;
 if(!s?.surveyed)return ['Answer the lighter near the Meridian gate.',s?.started?
   'Monitor the civilian and naval channels.':'Approach Milo Rell within 1.6 km.'];
 if(s.ending==='silence')return ['Milo’s lighter is gone.',s.link?.private?
   'Private permit copy aboard · Listen for the final transmission.':'Listen for the final transmission.'];
 if(s.ending==='saved')return ['Milo’s lighter survived.',s.link?.filed?
   'Permit witnessed · No passenger names sent':'Stay on the channel for Milo’s reply.'];
 const title='Follow Milo Rell past the gate.';
 if(!s.started)return [title,'Listen for the lighter’s hail.'];
 const link=s.link;
 if(s.heard>=7)return ['The patrol has orders to fire.',link?.private?
   'Your copy is private. Traffic cannot recall the patrol.':'The relay window has closed. Monitor the patrol.'];
 if(link?.filed)return [title,'Permit witnessed · No passenger names sent'];
 if(link?.private)return [title,'Private copy kept · Traffic has no record'];
 if(!rellLinkOpen(s))return [title,'Monitor the civilian and naval channels.'];
 if(rellCopyExpired(s))return [title,'Too late to copy clearance. Monitor the patrol.'];
 if(!link)return [title,'Choose Fly alongside Milo to copy his clearance.'];
 const ship=witnessShip('lighter');
 if(!ship||dist(flight.pos,ship.pos)>rellLinkRange)return [title,'Close to '+rellLinkRange+' m · Rejoin Milo’s formation'];
 if(!link.seal)return [title,'Stay within '+rellLinkRange+' m · '+Math.max(1,Math.ceil(rellSampleTime-link.seconds))+' s to copy'];
 if(s.heard===6)return ['Decide what to do with Milo’s permit.','Relay permit or Keep private · '+Math.max(0,Math.ceil(witnessCallEnd(s)-s.age))+' s'];
 return [title,'Permit copied · Wait for Milo to answer the patrol.'];
}

function rellLinkBody(s,contact){
  if(!contact||!rellLinkOpen(s))return '';
  const l=s.link;
  const deadline=s.heard===6?' <span data-rell-clock></span>':'';
  if(rellCopyExpired(s))return '<b>Rell · Copy window closed</b><small>Monitor the patrol. A permit takes six seconds to copy.</small>';
  if(!l)return (deadline?'<b>Rell · Relay window ·'+deadline+'</b>':'')+button('Fly alongside Milo · Copy clearance','rell:join','smallBtn');
  if(l.private)return '<b>Private copy only · Control has no record</b>';
  if(l.filed)return '<b>Sunward traffic · Clearance witnessed</b><small>Passenger list withheld. Red flight recalled.</small>';
  const gap=dist(flight.pos,contact.pos),near=gap<=rellLinkRange;
  const rejoin=flight.auto!==contact.id||flight.autoMode!=='formation';
  const head='<b>Rell · <span data-gap></span> · '+esc(l.seal||'Clearance link')+deadline+'</b>';
  if(!near){
    const join=rejoin?button('Join formation','rell:join','smallBtn'):'';
    const keep=l.seal&&deadline?button('Keep private','rell:keep','smallBtn'):'';
    return head+'<small>Close to '+rellLinkRange+' m to '+(l.seal?'relay the permit.':'copy the clearance.')+'</small><div>'+join+keep+'</div>';
  }
  if(!l.seal)return head+'<small>Stay within '+rellLinkRange+' m for '+rellSampleTime+' s to copy.</small><progress aria-label="Clearance copied" data-rell-copy max="'+rellSampleTime+'"></progress>';
  if(s.heard<6)return head+'<small>Stay in formation. Relay the permit when Milo answers the patrol.</small>';
  return head+'<small>Relay to stop the patrol. No names sent.</small><div>'+
    button('Relay permit','rell:file','smallBtn')+button('Keep private','rell:keep','smallBtn')+'</div>';
}
function updateRellLink(){
  const panel=$('#rell-link');
  if(!panel)return;
  const s=witnessAssignment()?.witness;
  const contact=rellLinkOpen(s)&&witnessShip('lighter');
  const html=contact?rellLinkBody(s,contact):patrolClockPanel();
  // Keep buttons focused and clickable as the range changes.
  if(panel.linkMarkup!==html){
    panel.linkMarkup=html;panel.hidden=!html;panel.innerHTML=html;
  }
  if(!contact){
    if(html){const bar=panel.querySelector('[data-sync]');if(bar)bar.value=patrolReceiver().clock?.seconds||0}
    return;
  }
  const copy=panel.querySelector('[data-rell-copy]');
  if(copy&&s.link)copy.value=s.link.seconds;
  const clock=panel.querySelector('[data-rell-clock]');
  if(clock){
    const seconds=Math.ceil(Math.max(0,witnessCallEnd(s)-s.age));
    const label=seconds+' s left';
    if(clock.textContent!==label)clock.textContent=label;
  }
  const readout=panel.querySelector('[data-gap]');
  if(readout){
    const label=Math.round(dist(flight.pos,contact.pos))+' m';
    if(readout.textContent!==label)readout.textContent=label;
  }
}

function witnessCameraActive(){
  const s=p&&witnessAssignment()?.witness;
  return s?.started&&!s.manualCamera&&(s.surveyed||s.age>=28)&&
    !!(witnessShip('lighter')||s.lastPosition);
}
function witnessCamera(chase){
  const s=witnessState(),position=witnessShip('lighter')?.pos||s.lastPosition,{side,axis}=witnessFlightPath();
  if(s.surveyed)return sunwardShot(s,position,chase);
  const shotAge=s.age-28;
  const sweep=clamp(shotAge/32,0,1);
  const eye=V.add(position,V.add(V.mul(axis,-45+7*sweep),V.add(V.mul(side,28+6*sweep),[0,12+sweep*3,0])));
  const shot=lookAt(eye,V.add(position,V.mul(axis,22)),.90);
  const enter=smoothStep(clamp(shotAge/2.4,0,1)),leave=s.ending?smoothStep(clamp((9-s.endAge)/2.4,0,1)):1;
  return blendCamera(chase,shot,enter*leave);
}

function dropRellTurret(leader){
 if(p.rellTurret)return;
 p.rellTurret={pos:mountToWorld([50,0,0],leader.pos,V.basis(leader.yaw,leader.pitch,leader.roll),1)};
 restoreRellTurret();
}
function restoreRellTurret(){
 const record=p.rellTurret;
 if(!record||record.recovered||p.system!=='California'||world.some(e=>e.rellTurret&&!e.dead))return;
 const index=U.guns.findIndex(g=>g.name==='Rell’s Rebuttal');
 equipmentCanister(index,record.pos).rellTurret=true;
}
