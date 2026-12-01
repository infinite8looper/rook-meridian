'use strict';

const escapeRadio={
 depart:['Kade','Take the Juniper lane with me. When the watch finds those two men on the apron they’ll close the whole ring.'],
 arrest:['Shear One','Hearth control to the two outbound fighters. Cut your drives. Patrol has a warrant for the civilian pilot and the officer flying with him.'],
 divert:['Kade','Juniper’s lights just went out. Come round to the academy lane. We can still reach the badlands through there.'],
 ship:['Elias Rook','There’s a battleship lying across the mouth. I can see her guns turning.'],
 circle:['Kade','Keep turning across their bows. I’m getting a second flight off the planet. We can’t take that ship by ourselves.'],
 ward:['Ward','Nami, bring your man to the academy lane. Look above the battleship. That pale belly rolling over is mine.'],
 greyfin:['Strider','Greyfin to the Resolute. You have fired into civilian traffic. Clear that ring. All batteries, you may return fire.'],
 freedom:['Strider','Rook, this is the civilian frequency I gave you at supper. You can use it to tell me when you’re clear.'],
 duty:['Strider','Rook, you asked who signed my orders. The entry in the ship’s book will have my own name under it. Get your ship out.'],
 clear:['Strider','The Resolute is breaking up. The academy ring is live. Ellis, stay with them. I’ll keep the rest of this flight busy.'],
 answer:['Ward','Kade, I’ve got two more pilots with me. Larch Four, Larch Five, take the outside positions. We’re going through the academy.'],
 relay:['Kade','The old Cresset line still has power. Go straight across the academy approach to its entry. I’ll take point on the far side.'],
 pursuing:['Ward','Three more patrol ships crossing the academy. Four and Five, hold them off the coupling ring while Rook and Kade go through.'],
 lost:['Ward','I’m getting one fewer light on the wing board. Keep the channel open in case there’s a pod behind us.'],
 bothLost:['Ward','Four and Five are both off my board. I have their last positions. Strider can send a boat once the patrol pulls back.'],
 survived:['Ward','Both flank ships called in. They’ve broken away toward the yards. That leaves the three of us.'],
 mist:['Kade','We’re below the relay now. Their long range sets won’t get through this dust. Take us past the dead antenna and into the cloud.'],
 warrant:['Ward','Strider called me when your face went up on the watch board. They’ve charged you with the loss of Haven, Rook. My niece saw it on the morning news.'],
 part:['Ward','I have to meet Greyfin at the yards. If I stay in this channel they can follow me to you. Take care of each other.'],
 lab:['Kade','Look for three yellow lights under the rock shelf. Beckford runs its dishes cold. Doctor Van Esch still owes me a cup of coffee.']
};
function wantedByConcord(faction){
 return p.slot==='classic'&&p.chapter===3&&p.havenWarrant&&['Liberty Navy','Liberty Police, Inc.','Liberty Security Force'].includes(faction);
}
const escapeRoutes=['Manhattan → West Point Military Academy','West Point Military Academy → Cresset Relay'];
function escapeState(){return p.mission.escapeFlight??={phase:'launch',age:0,cue:0,leg:0,ships:{},lost:[],paid:[]}}
function escapeShip(role){return world.find(e=>e.escapeRole===role&&!e.dead)}
function escapeLane(route,leg=0){return world.find(e=>e.laneForward&&e.laneRoute===route&&e.laneLeg===leg)}
function escapeShips(){return world.filter(e=>e.escapeRole&&!e.dead)}
function snapshotEscape(){
 const s=p?.mission?.escapeFlight;if(!s||p.system!=='New York'||!escapeShips().length)return;
 for(const e of escapeShips())s.ships[e.escapeRole]={pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,roll:e.roll,
  health:e.health,shield:e.shield,fire:e.fire,pass:e.pass,departureRing:e.departureRing,
  lane:e.npcLane?{...e.npcLane,route:getE(e.npcLane.entry)?.laneRoute,leg:getE(e.npcLane.entry)?.laneLeg}:null};
 if(transit?.lane&&!transit.formation&&['academy','relay'].includes(s.phase)){
  const {e,gate,...motion}=transit;s.transit={route:e.laneRoute,leg:e.laneLeg,motion};
 }else delete s.transit;
}
function escapeActor(role,name,model,pos,health,options={}){
 const s=escapeState();if(s.lost.includes(role))return null;
 const live=escapeShip(role);if(live)return live;
 const e=add(options.blockadeFoe?'enemy':'traffic',name,pos,{mission:true,escapeRole:role,model,r:8,scale:3.1,health,maxHealth:health,shield:50,
  faction:'Liberty Navy',gunIndex:4,fire:2,t0:role.length,vesselClass:'Concord patrol fighter',...options,...s.ships[role]});
 if(e.lane){const entry=escapeLane(e.lane.route,e.lane.leg);if(entry)e.npcLane={...e.lane,entry:entry.id,exit:entry.mate};delete e.lane}
 return e;
}
function resumeEscapeLane(){
 const t=p.mission?.escapeFlight?.transit;if(!t||!step()?.escapeFlight)return;
 const entry=escapeLane(t.route,t.leg);if(!entry||!t.motion?.lane)return;
 transit={...t.motion,e:entry,gate:entry.id};
}
function escapeGeometry(){
 const home=laneRoutePort('Manhattan'),ring=escapeLane(escapeRoutes[0]),axis=V.unit(V.sub(ring.pos,home.pos)),side=V.unit(V.cross(axis,[0,1,0]));
 const at=(out,lateral,up=0)=>V.add(ring.pos,V.add(V.mul(axis,out),V.add(V.mul(side,lateral),[0,up,0])));
 return {at,ring};
}
function escapeObjective(){
 const s=escapeState();
 if(s.phase==='launch')return escapeLane('Manhattan → Fort Bush');
 if(['siege','rescue'].includes(s.phase))return escapeShip('flag')||escapeLane(escapeRoutes[0]);
 if(s.phase==='academy'||s.phase==='relay')return escapeLane(escapeRoutes[s.phase==='academy'?0:1],s.leg)||laneRoutePort('Cresset Relay');
 return laneRoutePort('Beckford Research Station');
}
function buildEscape(){
 const s=escapeState(),{at}=escapeGeometry(),academy=laneRoutePort('West Point Military Academy');
 escapeActor('kade','Nami Kade',6,s.origin||V.add(flight.pos,[60,32,68]),480,{vesselClass:'Security escort'});
 if(!['relay','dust'].includes(s.phase)){
  escapeActor('flag','CNS Resolute',36,at(65,145,105),820,{blockadeFoe:true,capital:true,escapeBattery:true,vesselClass:'Concord battleship',r:70,scale:28,gunIndex:reliefGunIndex(),shield:240});
  if(s.phase!=='launch'){
   for(let i=0;i<(s.reinforced?6:3);i++)escapeActor('interceptor'+i,'Hearth cordon · '+(i+1),i%2?5:6,at(170+i*50,(i%2?-1:1)*(220+i*27),i*13),105,{blockadeFoe:true,passSlot:i});
  }
  if(s.relieved)for(let i=0;i<3;i++){
   if(i&&p.reliefSurvivors&&!p.reliefSurvivors.includes('cruiser'+i))continue;
   escapeActor('cruiser'+i,'CNS '+cruiserNames[i],35,at(1200+i*90,320+i*160,80+i*95),1500,
    {capital:true,escapeBattery:true,vesselClass:'Concord cruiser',gunIndex:reliefGunIndex(),r:40,scale:17,passSlot:i});
  }
 }
 if(s.relieved&&s.phase!=='dust'){
  escapeActor('ward','Ellis Ward',6,s.phase==='relay'?V.add(academy.pos,[65,90,80]):at(810,-210,140),460,{vesselClass:'Ward’s escort fighter'});
  for(let i=0;i<2;i++)escapeActor('flank'+i,'Larch '+(i?'Five':'Four'),5,s.phase==='relay'?V.add(academy.pos,[180*(i?1:-1),80,150]):at(910+i*65,-350+i*90,160),110,{passSlot:i});
 }
 if(s.phase==='relay'&&s.pursued)for(let i=0;i<4;i++)escapeActor('academy'+i,'Academy pursuit · '+(i+1),6,V.add(academy.pos,[(i-1)*120,160+i*22,-340-i*45]),120,{blockadeFoe:true,passSlot:i});
 if(s.phase==='dust'&&!s.wardAway)escapeActor('ward','Ellis Ward',6,V.add(flight.pos,[-65,90,80]),460);
 return escapeObjective();
}
function selectEscapeObjective(){const e=escapeObjective();objectiveId=e?.id;if(!target()||!isHostile(target()))focusId=e?.id}
function escapePhase(phase){
 const s=escapeState();snapshotEscape();s.phase=phase;s.age=0;s.cue=0;s.leg=0;
 buildEscape();selectEscapeObjective();save();
}
function escapeCall(key){const [actor,line]=escapeRadio[key];say(line,actor,1)}
function escapeSequence(cues){
 const s=escapeState(),cue=cues[s.cue];if(!cue||s.age<cue[0]||radio?.priority>=1&&radio.time>0)return;
 escapeCall(cue[1]);s.cue++;save();
}
function cordonClosed(e){
 if(e?.kind!=='lane'||!step()?.escapeFlight||p.system!=='New York')return false;
 if(e.laneRoute==='Manhattan → Fort Bush')return true;
 return e.laneRoute===escapeRoutes[0]&&['launch','siege','rescue'].includes(escapeState().phase);
}
function holdBlockadeLane(e){
 if(!step()?.escapeFlight||p.system!=='New York'||!e)return false;
 const s=escapeState();if(!cordonClosed(e)&&(['dust','relay','academy'].includes(s.phase)||!['gate','hole','lane'].includes(e.kind)))return false;
 flight.auto=null;flight.cruise=false;notify(e.laneRoute==='Manhattan → Fort Bush'?'Juniper lane sealed by the Navy':'Naval blockade · coupling authorization denied');return true;
}
function escapeVictim(e){
 const s=escapeState();if(s.phase==='launch')return null;
 if(e.escapeRole==='flag')return escapeShip('cruiser0')||escapeShip('kade');
 if(e.escapeRole.startsWith('cruiser'))return escapeShip('flag')||escapeShips().find(q=>q.blockadeFoe&&!q.capital);
 if(e.blockadeFoe)return e.passSlot%3===0?null:(s.phase==='relay'?escapeShip('flank'+(e.passSlot%2)):null)||escapeShip('kade');
 if(!['siege','rescue'].includes(s.phase)&&!e.escapeRole.startsWith('flank'))return null;
 return escapeShips().filter(q=>q.blockadeFoe&&!q.capital&&dist(e.pos,q.pos)<850).sort((a,b)=>dist(e.pos,a.pos)-dist(e.pos,b.pos))[0];
}
function moveEscapeShip(e,dt){
 const s=escapeState(),victim=escapeVictim(e);
 if(e.npcLane&&updateNpcLane(e,dt))return true;
 if(e.departureRing){
  const ring=escapeLane(e.departureRing.route,e.departureRing.leg);
  if(ring&&dist(e.pos,ring.pos)>120){steerPatrol(e,ring.pos,390,dt);return true}
  delete e.departureRing;if(ring&&startNpcLane(e,ring))return true;
 }
 if(s.phase==='dust'&&e.escapeRole==='ward'&&s.wardAway){steerPatrol(e,laneRoutePort('Detroit Munitions').pos,300,dt);return true}
 if(e.escapeBattery){
  if(e.escapeRole!=='flag'&&victim&&dist(e.pos,victim.pos)>420)steerPatrol(e,victim.pos,54,dt);
  else e.vel=[0,0,0];
  if(victim)updateDefenseBattery(e,victim,dt);
  return true;
 }
 if(e.blockadeFoe||victim)return false;
 if(transit?.lane&&dist(e.pos,transit.e.pos)<400){startNpcLane(e,transit.e);return true}
 const slot=e.escapeRole==='kade'?[50,17,70]:e.escapeRole==='ward'?[-48,20,-60]:[e.passSlot?95:-95,34,-110];
 followWingSlot(e,dt,slot);return true;
}
function escapeLoss(e,credit){
 if(!e.escapeRole||!step()?.escapeFlight)return false;
 const role=e.escapeRole,s=escapeState();
 if(['kade','ward','cruiser0'].includes(role)){
  world=world.filter(q=>!q.escapeRole);bolts=[];const phase=s.phase;
  s.lost=s.lost.filter(id=>id!=='flag'&&id!=='kade'&&id!=='ward'&&id!=='cruiser0');
  s.ships={};s.age=0;s.cue=0;const anchor=phase==='relay'?laneRoutePort('West Point Military Academy'):phase==='dust'?laneRoutePort('Cresset Relay'):escapeGeometry().ring;
  flight.pos=V.add(anchor.pos,[0,190,200]);s.origin=V.add(flight.pos,[60,15,60]);
  buildEscape();selectEscapeObjective();save();notify(e.name+' lost · escort checkpoint restored.');return true;
 }
 if(!s.lost.includes(role))s.lost.push(role);delete s.ships[role];
 if(e.blockadeFoe&&credit&&!s.paid.includes(role)){
  s.paid.push(role);p.kills++;dropShipEquipment(e);dropRepairSupplies(e);
 }
 if(role==='flag'){log('Hearth blockade · the Resolute went down at the academy ring.');effect3D('detonation',e.pos,165)}
 if(e.id===objectiveId||e.id===focusId)selectEscapeObjective();save();return true;
}
function releaseEscapeGroup(keep){
 for(const e of escapeShips())if(!keep.includes(e.escapeRole)){
  e.mission=false;e.formerEscapeRole=e.escapeRole;delete e.escapeRole;e.reliefWatch=95;e.vel=[0,0,0];
 }
}
function holdBeckfordBerth(port){
 if(!port?.beckford||!step()?.escapeFlight)return false;
 if(escapeState().phase==='dust'){
  if(dist(flight.pos,port.pos)>fieldRange(port))return false;
  flight.berthQueued=true;
 }
 flight.auto=null;flight.throttle=0;notify('Beckford · awaiting Kade’s private identification.');return true;
}
function followEscapeLane(entry){
 if(!step()?.escapeFlight||!entry?.laneForward)return;
 const s=escapeState(),expected=s.phase==='academy'?escapeRoutes[0]:s.phase==='relay'?escapeRoutes[1]:null;
 if(entry.laneRoute!==expected||entry.laneLeg!==s.leg)return;
 for(const e of escapeShips()){
  if(e.escapeRole==='ward'||e.escapeRole==='kade'||s.phase==='academy'&&e.escapeRole.startsWith('flank')){
   e.departureRing={route:expected,leg:s.leg};
  }
 }
}
function exitEscapeLane(entry){
 if(!step()?.escapeFlight||p.system!=='New York')return false;
 const s=escapeState(),stage=s.phase,route=stage==='academy'?escapeRoutes[0]:stage==='relay'?escapeRoutes[1]:null;
 if(!route||!entry.laneForward||entry.laneRoute!==route||entry.laneLeg!==s.leg)return false;
 if(escapeLane(route,++s.leg)){selectEscapeObjective();save();return true}
 if(stage==='academy'){releaseEscapeGroup(['kade','ward','flank0','flank1']);escapePhase('relay');escapeCall('relay')}
 else{releaseEscapeGroup(['kade','ward']);Art.cache('art/beckford-lab.webp');escapePhase('dust');escapeCall('mist')}
 return true;
}
function updateEscapeFlight(dt){
 const s=escapeState();s.age+=dt;
 if(s.phase==='launch'){
  escapeSequence([[0,'depart'],[10,'arrest']]);
  if(s.cue===2&&!p.havenWarrant){p.havenWarrant=true;log('Hearth warrant · naval and police berths are closed to my transponder.');save()}
  if(s.cue===2&&s.age>=26){escapePhase('siege');escapeCall('divert')}
 }else if(s.phase==='siege'){
  escapeSequence([[10,'ship'],[28,'circle']]);
  if(s.age>=27&&!s.reinforced){s.reinforced=true;buildEscape()}
  if(s.age>=55&&s.cue===2){s.relieved=true;escapePhase('rescue');escapeCall('ward')}
 }else if(s.phase==='rescue'){
  escapeSequence([[9,'greyfin'],[22,p.striderReply==='duty'?'duty':'freedom']]);
  if(s.cue===2&&!escapeShip('flag')&&s.age>=35){escapePhase('academy');escapeCall('clear')}
 }else if(s.phase==='academy'){
  escapeSequence([[9,'answer']]);
 }else if(s.phase==='relay'){
  if(s.age>=3&&!s.pursued){s.pursued=true;buildEscape();escapeCall('pursuing')}
 }else if(s.phase==='dust'){
  const flankLoss=s.lost.filter(id=>id.startsWith('flank')).length;
  escapeSequence([[10,flankLoss===2?'bothLost':flankLoss?'lost':'survived'],[22,'warrant'],[36,'part'],[50,'lab']]);
  if(s.cue>=3)s.wardAway=true;
  const lab=laneRoutePort('Beckford Research Station');
  if(s.cue===4&&s.age>=59&&dist(flight.pos,lab.pos)<1450){
   const kade=escapeShip('kade');snapshotEscape();releaseEscapeGroup([]);
   if(kade){kade.reliefWatch=0;kade.routeDestination=lab.id;if(dist(kade.pos,lab.pos)<lab.r+240)startNpcPortVisit(kade,lab)}
   const queued=flight.berthQueued||flight.auto===lab.id&&flight.autoMode==='dock';flight.berthQueued=false;progressStage();if(queued)maneuver('dock',lab);
  }
 }
}
function escapeOrders(){
 const phase=escapeState().phase;
 if(phase==='launch')return ['Depart Hearth with Kade.','Head for the Juniper trade lane.'];
 if(phase==='siege')return ['Survive the naval cordon.','The Resolute is blocking the academy ring.'];
 if(phase==='rescue')return ['Break the blockade with Strider.','Attack the Resolute or draw fighters away from the cruisers.'];
 if(phase==='academy')return ['Escape through the academy lane.','Dock with the marked ring. Ward and Kade will follow.'];
 if(phase==='relay')return ['Take the Cresset trade lane.','Cover the flank ships or run for the old relay.'];
 return ['Lead Kade into the badlands.','Fly to Beckford on the quiet side of the relay.'];
}
