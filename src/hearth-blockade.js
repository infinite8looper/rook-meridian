'use strict';

const escapeRadio={
 depart:['Kade','Take the Juniper lane with me. When the watch finds those two men on the apron they’ll close the whole ring.'],
 arrest:['Hearth control','Hearth control to the two outbound fighters. Cut your drives. Patrol has a warrant for the civilian pilot and the officer flying with him.'],
 divert:['Kade','Juniper’s lights just went out. Come round to the academy lane. We can still reach the badlands through there.'],
 ship:['Elias Rook','There’s a battleship lying across the mouth. I can see her guns turning.'],
 circle:['Kade','Keep turning across their bows. I’m getting a second flight off the planet. We can’t take that ship by ourselves.'],
 ward:['Ward','Nami, bring your man to the academy lane. Look above the battleship. That pale belly rolling over is mine.'],
 greyfin:['Strider','Greyfin to the Resolute. You have fired into civilian traffic. Clear that ring. All batteries, you may return fire.'],
 freedom:['Strider','Rook, this is the civilian frequency I gave you at supper. You can use it to tell me when you’re clear.'],
 duty:['Strider','Rook, you asked who signed my orders. The entry in the ship’s book will have my own name under it. Get your ship out.'],
 incoming:['Kade','Another group on the scope, coming down from high orbit. Wait. Listen to the channel they’re using.'],
 codeRed:['Resolute bridge','Code red. We have a breach on deck six. Engineering, answer the bridge.'],
 abandon:['Resolute bridge','All hands to the boats. Leave the launch doors open. There are still people coming up from six.'],
 clear:['Strider','The Resolute is breaking up. The academy ring is live. Ellis, stay with them. I’ll keep the rest of this flight busy.'],
 answer:['Ward','Kade, I’ve got two more pilots with me. Larch Four, Larch Five, take the outside positions. We’re going through the academy.'],
 firstTether:['Kade','Rook, come back inside a kilometre of the academy ring. I can’t cover you that far out.'],
 firstFinal:['Kade','Thirty seconds, Rook. Bring your ship back to the ring while the cruisers can still hold it.'],
 secondTether:['Ward','Rook, turn toward the Cresset coupling. Give me a kilometre and I can put myself between you and the patrol.'],
 secondFinal:['Ward','Thirty seconds before we lose the crossing. Turn back, Rook. I’ll watch the ring for you.'],
 lanePlan:['Ward','The academy has our transponders already. Where do we go when they turn the lights out?'],
 laneDust:['Kade','The old fuel line. I rode it with a survey crew once. Nobody at the academy could see us past the second tower.'],
 laneFlanks:['Ward','Four, take the port quarter. Five, stay where you can see her. I want both of you on this channel.'],
 fourCover:['Larch Four','I can see the coupling lights. Five, I’m going to cross their noses. Keep an eye on my blind side.'],
 fiveCover:['Larch Five','Copy, Four. Your tail light was out when we left the yards. I’ve got you by your wake.'],
 fourClear:['Larch Four','That bought me a gap. I’m clear, Rook. See you back at the yards.'],
 fiveClear:['Larch Five','They’ve flown past me. Give the crews my regards. Five going quiet.'],
 quiet:['Kade','Their search beams have stopped following us. Ellis, can you still hear me through this dust?'],
 contact:['Ward','Twelve returns. Four flights, three abreast. They’re waiting where we come off the beam.'],
 cover:['Ward','Four is drawing them across the approach. Five, keep her in sight. Rook, you have room to get through.'],
 fourDown:['Ward','Four is down. Five, break away. I have her last position.'],
 fiveDown:['Ward','There goes Five. I promised his sister a call when we landed. I’ll make it myself.'],
 rookWarrant:['Elias Rook','I was in the last lifeboat off Haven. My name is on that passenger list. Doesn’t anybody check?'],
 wardReply:['Ward','My niece did. She took the list to her teacher. He made her rub your name off the board before the other children came in.'],
 thanks:['Kade','Ellis, I heard what you told them. I’m still here because those two took the outside slots.'],
 approachCall:['Kade','Doctor, it’s Nami. Two ships coming in under your collectors. Can you give us a dark berth?'],
 clearance:['Van Esch','I heard the news. Bring both ships to the lower collar. I’ve put a lamp in the window for you.'],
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
const hearthSecurityForces=['Liberty Navy','Liberty Police, Inc.','Liberty Security Force'];
function setHearthSecurityStanding(value){
 for(const faction of hearthSecurityForces)p.rep[faction]=value;
}
function wantedByConcord(faction){
 return p.slot==='classic'&&p.chapter===3&&p.havenWarrant&&hearthSecurityForces.includes(faction);
}
const escapeRoutes=['Manhattan → West Point Military Academy','West Point Military Academy → Cresset Relay'];
const cressetRings=[[-34808,29961],[-31990,36911],[-29171,43862],[-26353,50812],[-23535,57762],[-20982,64456],[-17899,71663]];
const beckfordApproach=[
 ['Outer dust fix',-14900,73896,6137.65],['Cold antenna',-14504,75987,4808.59],['Collector approach',-10339,76753,3000]
];
// The orbital survey uses the same rotation as the Juniper and Slate corridors.
const hearthPorts={
 'Newark Station':[-35763,0,-25450],'Trenton Outpost':[-30642,0,-29671],
 'Norfolk Shipyard':[47551,-50,5517],'Baltimore Shipyard':[5752,0,-52385],
 'Detroit Munitions':[-92447,0,-12925],'Buffalo Base':[25390,0,74163],
 'Rochester Base':[-30763,0,-60916],'West Point Military Academy':[-35488,-300,28321],
 'gate:Texas':[68666,0,60396],'hole:Texas':[15425,0,83760],
 'gate:Alaska':[80632,0,12299],'hole:Colorado':[-55281,0,-61828],
 'gate:Magellan':[-16055,0,85125]
};
function placeHearthOrbit(){
 if(!p.hearthSurvey||p.system!=='New York')return;
 for(const [name,coords] of Object.entries(hearthPorts)){
  const e=laneRoutePort(name);if(e)e.pos=slateSurveyPoint(...coords);
 }
 const home=laneRoutePort('Manhattan');
 home.r=home.scale=4000;home.landingRing=slateSurveyPoint(-33267,0,-28810);
 flight.pos=berthFrame(home).exit.slice();
 const fields=[[-44666,0,-60261],[47675,0,-63380],[-7460,0,63000]];
 const rocks=world.filter(e=>e.kind==='rock');
 rocks.forEach((e,i)=>{e.pos=V.add(slateSurveyPoint(...fields[i%fields.length]),e.pos)});
 // Ambient traffic works the port districts outside the Navy's exclusion zone.
 const berths=['Baltimore Shipyard','Detroit Munitions','Norfolk Shipyard','Rochester Base','Buffalo Base'];
 world.filter(e=>e.kind==='traffic'&&e.home).forEach((e,i)=>{
  const berth=laneRoutePort(berths[i%berths.length]);e.pos=V.add(berth.pos,e.home);e.home=e.pos.slice();
 });
}
function placeHearthHorizon(restore,arrival){
 if(p.system!=='New York')return;
 if(!p.hearthHorizon&&(p.mission||restore&&p.loc&&!p.port&&!arrival))return;
 p.hearthHorizon=1;
 placeChartedPlanet(laneRoutePort('Manhattan'),42000,.83,.24);
}
function startHearthSurvey(){
 if(p.hearthSurvey||!step()?.escapeFlight||p.port!=='Manhattan'||p.mission.escapeFlight)return;
 p.cressetSurvey=p.hearthSurvey=p.juniperGrid=p.slateSurvey=p.foundryReturnSurvey=p.copperSurvey=1;
 spawnLocal();
 // Keep discovered hole and wreck fixes registered to their new chart positions.
 for(const e of world.filter(discoveryContact)){
  const known=p.localDiscoveries?.[locationKey(e)];if(known)known.position=e.pos.slice();
 }
 for(const record of waypointRecords().filter(validWaypoint)){
  const body=world.find(e=>['station','planet'].includes(e.kind)&&dist(e.pos,record.pos)<e.r+10);if(!body)continue;
  const axis=V.unit(V.sub(record.pos,body.pos));record.pos=V.add(body.pos,V.mul(V.len(axis)?axis:[0,1,0],body.r+120));
  const mark=world.find(e=>e.waypointKey===record.key);if(mark)mark.pos=record.pos.slice();
 }
}
function hearthLaunchClimb(exit,axis){
 const end=slateSurveyPoint(-33375,0,-28512);
 const forward=V.unit(V.sub(slateSurveyPoint(-28645,5,-29915),end));
 return {from:exit,end,axis,startVelocity:V.mul(axis,35),finishVelocity:V.mul(forward,35),duration:7.2};
}
function escapeState(){return p.mission.escapeFlight??={phase:'launch',age:0,cue:0,leg:0,ships:{},lost:[],paid:[]}}
function escapeShip(role){return role&&world.find(e=>e.escapeRole===role&&!e.dead)}
function escapeLane(route,leg=0){return world.find(e=>e.laneForward&&e.laneRoute===route&&e.laneLeg===leg)}
function escapeShips(){return world.filter(e=>e.escapeRole&&!e.dead)}
function snapshotEscape(){
 const s=p?.mission?.escapeFlight;if(!s||p.system!=='New York'||!escapeShips().length)return;
 if(s.academyRun?.patrolLives)s.academyRun.patrolFocus=target()?.academyWing?target().escapeRole:null;
 if(s.boats){
  s.boatFocus=target()?.boatIndex;
  for(const e of world)if(e.boatIndex!==undefined&&!e.dead){
   const boat=s.boats[e.boatIndex];boat.pos=e.pos.slice();boat.spin=e.boatSpin;
   if(e.tractor&&!transit&&!warp&&!p.port)boat.tractor={...e.tractor};else delete boat.tractor;
  }
 }
 for(const e of escapeShips())s.ships[e.escapeRole]={...storyCombatCondition(e),pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,roll:e.roll,
  health:e.health,shield:e.shield,fire:e.fire,pass:e.pass,departureRing:e.departureRing,
  ...(e.academyWing?{drawingFire:Math.max(0,(e.returnFireUntil||0)-simTime)}:{}),
  lane:e.npcLane?{...e.npcLane,route:getE(e.npcLane.entry)?.laneRoute,leg:getE(e.npcLane.entry)?.laneLeg}:null};
 if(flight.cordonHelm&&mode==='flight'&&!p.port&&!transit&&p.hearthSurvey){
  const leader=getE(flight.auto);
  s.helm={role:leader?.escapeRole,route:leader?.laneRoute,leg:leader?.laneLeg,forward:leader?.laneForward,boat:leader?.boatIndex,fix:leader?.beckfordFix,lab:leader?.beckford,
   mode:flight.autoMode,queued:!!flight.berthQueued,vel:flight.vel.slice(),throttle:flight.throttle,cruise:flight.cruise,charge:flight.charge};
 }
 if(transit?.lane&&['academy','relay'].includes(s.phase)&&(!transit.formation||s.academyRun)){
  const {e,gate,path,formation,follow,...motion}=transit;s.transit={route:e.laneRoute,leg:e.laneLeg,motion,leader:getE(formation)?.escapeRole,follow:getE(follow)?.escapeRole};
 }else delete s.transit;
}
function escapeActor(role,name,model,pos,health,options={}){
 const s=escapeState();if(s.lost.includes(role))return null;
 const live=escapeShip(role);if(live)return live;
 if(s.larchFittings&&Object.hasOwn(larchStations,role)){
  if(['siege','rescue'].includes(s.phase)){
   const form=larchFormation();pos=form.position(larchStations[role]);options={...options,yaw:form.yaw,pitch:form.pitch,roll:form.roll};
  }
  options={...options,...issueLarchFighter(role==='ward')};
 }
 if(s.larchFittings&&role==='cruiser0'&&s.phase==='siege'){
  const {yaw,pitch,roll}=larchFormation();options={...options,yaw,pitch,roll};
 }
 const e=add(options.blockadeFoe?'enemy':'traffic',name,pos,{mission:true,escapeRole:role,model,r:8,scale:3.1,health,maxHealth:health,shield:50,
  faction:'Liberty Navy',gunIndex:4,fire:2,t0:role.length,vesselClass:'Concord patrol fighter',...options,...s.ships[role]});
 if(e.drawingFire){e.returnFireUntil=simTime+e.drawingFire;delete e.drawingFire}
 if(e.lane){const entry=escapeLane(e.lane.route,e.lane.leg);if(entry)e.npcLane={...e.lane,entry:entry.id,exit:entry.mate};delete e.lane}
 return e;
}
function resumeEscapeLane(){
 const s=p.mission?.escapeFlight;if(!s||!step()?.escapeFlight)return;
 flight.cordonHelm=!!p.hearthSurvey;
 const h=s.helm,t=s.transit;
 if(h&&!t){
  const goal=h.fix?world.find(e=>e.beckfordFix):h.lab?laneRoutePort('Beckford Research Station'):h.role?escapeShip(h.role):h.route?world.find(e=>e.laneRoute===h.route&&e.laneLeg===h.leg&&!!e.laneForward===!!h.forward):h.boat!==undefined?world.find(e=>e.boatIndex===h.boat):null;
  if(goal)maneuver(h.mode,goal);
  Object.assign(flight,{berthQueued:h.queued,vel:h.vel.slice(),speed:V.len(h.vel),throttle:h.throttle,cruise:h.cruise,charge:h.charge});
 }
 const patrol=escapeShip(s.academyRun?.patrolFocus);if(patrol)focusId=patrol.id;
 if(!t){
  const boat=s.boatFocus!==undefined&&world.find(e=>e.boatIndex===s.boatFocus&&!e.dead);
  if(boat)focusId=boat.id;
  return;
 }
 const entry=escapeLane(t.route,t.leg);if(!entry||!t.motion?.lane)return;
 const leader=t.leader&&escapeShip(t.leader);
 if(t.leader&&!leader?.npcLane)return;
 transit={...t.motion,e:entry,gate:entry.id,...(leader?{formation:leader.id,path:leader.npcLane,follow:escapeShip(t.follow)?.id}:{})};
}
function escapeGeometry(){
 const home=laneRoutePort('Manhattan'),ring=escapeLane(escapeRoutes[0]),axis=V.unit(V.sub(ring.pos,chartOrigin(home))),side=V.unit(V.cross(axis,[0,1,0]));
 const at=(out,lateral,up=0)=>V.add(ring.pos,V.add(V.mul(axis,out),V.add(V.mul(side,lateral),[0,up,0])));
 return {at,ring};
}
// First positions and the four flight-path controls are from the original launch survey.
const cordonFlights=[
 ['Kite',5,[-29306,30,-30715]],['Red',3,[-35431,-210,-24008]],['Blue',3,[-37255,-38,-25963]],
 ['Gold',3,[-27139,79,-27533],'Kite'],['Gold reserve',5,[-27139,79,-27533],'Gold'],
 ['Red reserve',6,[-35431,-210,-24008],'Red'],['Blue reserve',6,[-37255,-38,-25963],'Blue']
];
const cordonFlyby=[[-29306,30,-30715],[-29977,30,-29425],[-31502,30,-28472],[-32981,30,-27998]];
function buildSurveyedCordon(s){
 const flag=slateSurveyPoint(-33289,57,-26486);
 escapeActor('flag','CNS Resolute',36,flag,820,{capital:true,blockadeFoe:true,escapeBattery:true,vesselClass:'Concord battleship',r:70,scale:28,gunIndex:reliefGunIndex(),shield:240});
 for(const [role,name,xyz] of [['screen2','Steadfast',[-35409,-196,-27838]],['screen3','Northwind',[-28645,5,-29915]]]){
  escapeActor(role,'CNS '+name,35,slateSurveyPoint(...xyz),1500,{capital:true,blockadeFoe:true,escapeBattery:true,vesselClass:'Naval screening cruiser',r:40,scale:17,gunIndex:reliefGunIndex(),shield:200});
 }
 for(const [wing,count,coords,replaces] of cordonFlights){
  if(replaces&&!s.reserves?.includes(wing))continue;
  const origin=slateSurveyPoint(...coords),form=p.mission.cordonFittings&&defenderFormation(coords,cordonRotations[wing.split(' ')[0]]);
  for(let i=0;i<count;i++){
   if(form){
    const role=wing+i;if(s.lost.includes(role)||escapeShip(role))continue;
    const pos=form.position(cordonSeats[i]),gear=issueCordonFighter(cordonGrades[wing][i]);
    // Later individual SetVibe calls override the earlier chasers-wide order.
    if(wing==='Gold'){gear.cordonFit.afterAttack=!!s.larchAllied;gear.cordonFit.afterRegroup=s.lost.includes('flag')}
    escapeActor(role,wing+' '+(i+1),gear.model,pos,gear.health,{...gear,blockadeFoe:true,cordonWing:wing,passSlot:i,
     yaw:form.yaw,pitch:form.pitch,roll:form.roll,wingOffset:V.sub(pos,origin),vesselClass:'Naval heavy fighter'});
    continue;
   }
   const row=Math.ceil(i/2),offset=[(i%2?1:-1)*row*66,row*9,-row*90];
   escapeActor(wing+i,wing+' '+(i+1),6,V.add(origin,offset),[110,135,95][i%3],{blockadeFoe:true,cordonWing:wing,passSlot:i,wingOffset:offset,vesselClass:'Naval heavy fighter'});
  }
 }
}
function moveCordonFlight(e,s,dt){
 if(e.cordonWing==='Kite'){
  // A smooth pass along the four surveyed fixes carries the patrol over the launch.
  const t=clamp(((s.orbitAge||0)-1)/15,0,1);
  if(t<1||!s.pursuit){
   e.flyby??=cordonFlyby.map(xyz=>V.add(slateSurveyPoint(...xyz),e.wingOffset));
   const [a,b,c,d]=e.flyby,ab=V.mix(a,b,t),bc=V.mix(b,c,t),cd=V.mix(c,d,t);
   const point=V.mix(V.mix(ab,bc,t),V.mix(bc,cd,t),t);
   if(!e.cordonFit){steerPatrol(e,point,600,dt);return true}
   // Unfold the five launch slots into two trailing pairs through the
   // bend. Use the actual curve tangent so the wing turns with Kite One.
   const slot=e.passSlot,pair=Math.ceil(slot/2);
   const spread=smoothStep(clamp(t*3,0,1));
   const der=V.sub(V.mix(bc,cd,t),V.mix(ab,bc,t));
   const attitude=V.basis(Math.atan2(der[0],der[2]));
   const lag=pair===2?152:60;
   const echelon=mountToWorld([slot%2?45*pair:-45*pair,2*pair,-lag],V.sub(point,e.wingOffset),attitude,1);
   const aim=pair?V.mix(point,echelon,spread):point;
   steerPatrol(e,aim,600,dt);
   e.roll=-.43*spread*smoothStep(clamp((1-t)*5,0,1));return true;
  }
 }else if(!e.cordonWing.includes('reserve')&&s.orbitAge<(e.cordonWing==='Red'?60:e.cordonWing==='Blue'?90:e.cordonFit?0:30)&&!e.aggressed){
  e.vel=[0,0,0];return true;
 }
 if(cordonCourse(e,s,dt))return true;
 // Only two of the closing flight peel off toward Rook. The others cover their leader.
 if(e.cordonWing==='Kite'&&e.passSlot>=2&&s.phase==='launch'){
  const leader=escapeShip('Kite0');if(leader){depotCourse(e,V.add(leader.pos,e.wingOffset),280,dt);return true}
 }
 return false;
}
function escapeObjective(){
 const s=escapeState();
 if(s.phase==='launch')return escapeLane('Manhattan → Fort Bush');
 if(['siege','rescue'].includes(s.phase))return escapeShip('flag')||escapeLane(escapeRoutes[0]);
 if(s.phase==='academy'||s.phase==='relay')return escapeLane(escapeRoutes[s.phase==='academy'?0:1],s.leg)||laneRoutePort('Cresset Relay');
 if(p.cressetSurvey&&s.phase==='dust'&&(s.approachFix||0)<beckfordApproach.length)return world.find(e=>e.beckfordFix);
 return laneRoutePort('Beckford Research Station');
}
function buildEscape(){
 const s=escapeState(),{at}=escapeGeometry(),academy=laneRoutePort('West Point Military Academy');
 if(p.hearthSurvey&&s.phase==='launch'&&!s.launchPilot){
  s.launchPilot=cordonPilotRecord();flight.cordonHelm=true;
 }
 escapeActor('kade','Nami Kade',6,s.origin||(p.hearthSurvey?slateSurveyPoint(-33342,0,-28549):V.add(flight.pos,[60,32,68])),480,{vesselClass:'Security escort',...(p.mission.commandVariant?{...issueKadeCommand(),faction:'Liberty Security Force'}:{})});
 if(!s.academyRun?.muster&&!['relay','dust'].includes(s.phase)){
  if(p.hearthSurvey)buildSurveyedCordon(s);
  else escapeActor('flag','CNS Resolute',36,at(65,145,105),820,{blockadeFoe:true,capital:true,escapeBattery:true,vesselClass:'Concord battleship',r:70,scale:28,gunIndex:reliefGunIndex(),shield:240});
  if(!p.hearthSurvey&&s.phase!=='launch'){
   for(let i=0;i<(s.reinforced?6:3);i++)escapeActor('interceptor'+i,'Hearth cordon · '+(i+1),i%2?5:6,at(170+i*50,(i%2?-1:1)*(220+i*27),i*13),105,{blockadeFoe:true,passSlot:i});
  }
  if(s.relieved)for(let i=0;i<3;i++){
   if(i&&p.reliefSurvivors&&!p.reliefSurvivors.includes('cruiser'+i))continue;
   escapeActor('cruiser'+i,'CNS '+cruiserNames[i],35,p.hearthSurvey?V.add(slateSurveyPoint(-31415,5778,-33458),[i*195,i*110,-i*145]):at(1200+i*90,320+i*160,80+i*95),1500,
    {capital:true,escapeBattery:true,vesselClass:'Concord cruiser',gunIndex:reliefGunIndex(),r:40,scale:17,passSlot:i});
  }
 }
 if(s.relieved&&(s.phase!=='dust'||s.academyRun&&!s.academyRun.retired)){
  const reliefStart=p.hearthSurvey?slateSurveyPoint(-31415,5778,-33458):null;
  if(reliefStart&&['siege','rescue'].includes(s.phase))for(let i=0;i<3;i++)escapeActor('lambda'+i,'Larch '+(i+1),5,V.add(reliefStart,[-110-i*55,20,100+i*45]),110,{passSlot:i,vesselClass:'Relief escort'});
  escapeActor('ward','Ellis Ward',6,s.phase==='relay'?V.add(academy.pos,[65,90,80]):reliefStart?V.add(reliefStart,[130,40,35]):at(810,-210,140),460,{vesselClass:'Ward’s escort fighter'});
  for(let i=0;i<2;i++)escapeActor('flank'+i,'Larch '+(i?'Five':'Four'),5,s.phase==='relay'?V.add(academy.pos,[180*(i?1:-1),80,150]):reliefStart?V.add(reliefStart,[220+i*50,35,-45]):at(910+i*65,-350+i*90,160),110,{passSlot:i});
 }
 if(s.academyRun?.muster&&(!s.academyRun.retired||s.academyRun.patrolLives))buildAcademyWings(s);
 if(!s.academyRun&&s.phase==='relay'&&s.pursued)for(let i=0;i<4;i++)escapeActor('academy'+i,'Academy pursuit · '+(i+1),6,V.add(academy.pos,[(i-1)*120,160+i*22,-340-i*45]),120,{blockadeFoe:true,passSlot:i});
 if(s.phase==='dust'&&!s.wardAway)escapeActor('ward','Ellis Ward',6,V.add(flight.pos,[-65,90,80]),460);
 if(p.cressetSurvey&&s.phase==='dust')markBeckfordApproach(s);
 if(s.boats&&['rescue','academy'].includes(s.phase))restoreResoluteBoats(s);
 return escapeObjective();
}
function selectEscapeObjective(){const e=escapeObjective(),selected=target();objectiveId=e?.id;if(!selected||selected.boatIndex===undefined&&!isHostile(selected))focusId=e?.id}
function markBeckfordApproach(s){
 const fix=beckfordApproach[s.approachFix||0],old=world.find(e=>e.beckfordFix);
 if(!fix){if(old)world=world.filter(e=>e!==old);return}
 const [name,x,z]=fix,pos=slateSurveyPoint(x,0,z);
 if(old){Object.assign(old,{name,pos});return}
 add('beacon',name,pos,{mission:true,beckfordFix:true,r:8,scale:2});
}
function escapePhase(phase,call){
 const s=escapeState();snapshotEscape();s.phase=phase;s.age=0;s.cue=0;s.leg=0;
 delete s.cordonCall;
 if(phase==='academy'&&p.cressetSurvey)s.academyRun={muster:false,flank:0,exposed:0,reserves:[],safe:[],heard:[],calls:[]};
 buildEscape();selectEscapeObjective();
 if(call)startCordonCall(s,call);
 if(s.academyRun&&['academy','relay'].includes(phase))markAcademyCheckpoint(s);
 save();
}
function escapeCall(key){const [actor,line]=escapeRadio[key];say(line,actor,1)}
// The cue cursor records dispatch, not delivery. Keep just the active take
// until the last syllable, including its playback position on Continue.
function resumeCordonCall(s){
 if(s.cordonCall)playFlightOrders(s.cordonCall,escapeRadio,null,book=>{if(s.cordonCall===book)delete s.cordonCall});
}
function startCordonCall(s,key){
 if(s.academyRun){
  queueFlightOrders(s.academyRun,key);playFlightOrders(s.academyRun,escapeRadio);return;
 }
 if(!p.hearthSurvey){escapeCall(key);return}
 s.cordonCall={calls:[key],heard:[]};resumeCordonCall(s);
}
function escapeSequence(cues){
 const s=escapeState(),cue=cues[s.cue];if(!cue||s.cordonCall||s.age<cue[0]||radio?.priority>=1&&radio.time>0)return;
 startCordonCall(s,cue[1]);s.cue++;save();
}
function cordonClosed(e){
 if(e?.kind!=='lane'||!step()?.escapeFlight||p.system!=='New York')return false;
 if(e.laneRoute==='Manhattan → Fort Bush')return true;
 if(e.laneRoute===escapeRoutes[1]&&escapeState().academyRun)return escapeState().phase==='academy'||escapeState().phase==='relay'&&!escapeState().academyRun.open;
 return e.laneRoute===escapeRoutes[0]&&['launch','siege','rescue'].includes(escapeState().phase);
}
function refuseWrongAcademyRing(e){
 const run=p.mission?.escapeFlight;
 if(e?.laneRoute!==escapeRoutes[1]||run?.phase!=='relay'||!run.academyRun||run.academyRun.open||e===escapeLane(escapeRoutes[1]))return false;
 notify('Approach the academy entry ring for Kade’s clearance');return true;
}
function holdBlockadeLane(e){
 if(!step()?.escapeFlight||p.system!=='New York'||!e)return false;
 const s=escapeState();
 if(s.academyRun&&['gate','hole'].includes(e.kind)){
  flight.auto=null;flight.cruise=false;notify('Stay with the escape flight · Kade is holding a berth at Beckford');return true;
 }
 if(!cordonClosed(e)&&(['dust','relay','academy'].includes(s.phase)||!['gate','hole','lane'].includes(e.kind)))return false;
 if(s.academyRun&&s.phase==='relay'&&e.laneRoute===escapeRoutes[1]){
  if(refuseWrongAcademyRing(e))return true;
  s.academyRun.pendingDock=true;flight.throttle=0;flight.cruise=false;flight.auto=null;notify('Hold at the ring · waiting for Kade to clear the approach');return true;
 }
 flight.auto=null;flight.cruise=false;flight.throttle=0;flight.charge=0;
 notify(e.laneRoute==='Manhattan → Fort Bush'?'Juniper lane sealed by the Navy':'Naval blockade · coupling authorization denied');return true;
}
function escapeVictim(e){
 const s=escapeState();if(s.phase==='launch'&&!(p.hearthSurvey&&s.pursuit))return null;
 if(e.academyWing)return academyPatrolVictim(e,s);
 if(p.hearthSurvey&&e.escapeRole.startsWith('screen'))return escapeShip('kade');
 if(e.cordonFit){const target=cordonTarget(e,s);return target===flight?null:target}
 if(p.hearthSurvey&&e.cordonWing)return e.passSlot<2&&e.cordonWing==='Kite'?null:escapeShip('kade');
 if(e.escapeRole==='flag')return escapeShip('cruiser0')||escapeShip('kade');
 if(e.escapeRole.startsWith('cruiser'))return escapeShip('flag')||escapeShips().find(q=>q.blockadeFoe&&!q.capital);
 if(e.blockadeFoe)return e.passSlot%3===0?null:(s.phase==='relay'?escapeShip('flank'+(e.passSlot%2)):null)||escapeShip('kade');
 if(e.larchFit){
  if(s.phase==='siege'&&!s.larchAllied)return null;
  if(e.larchFit.ward&&s.phase==='rescue'&&escapeShip('flag'))return escapeShip('flag');
 }
 if(!['siege','rescue'].includes(s.phase)&&!e.escapeRole.startsWith('flank'))return null;
 return escapeShips().filter(q=>q.blockadeFoe&&!q.capital&&dist(e.pos,q.pos)<850).sort((a,b)=>dist(e.pos,a.pos)-dist(e.pos,b.pos))[0];
}
function moveEscapeShip(e,dt){
 const s=escapeState(),victim=escapeVictim(e);
 if(p.hearthSurvey&&['launch','siege','rescue'].includes(s.phase)){
  const flag=escapeShip('flag'),lead=escapeShip('cruiser0');
  if(e.cordonWing&&moveCordonFlight(e,s,dt))return true;
  if(e.escapeRole.startsWith('screen')){
   if(s.closing&&dist(e.pos,flight.pos)>600)depotCourse(e,flight.pos,10,dt);
   else e.vel=[0,0,0];
   if(s.pursuit&&victim)updateDefenseBattery(e,victim,dt);return true;
  }
  if(e.escapeRole==='kade'&&s.phase==='launch'){
   if(s.pursuit)depotCourse(e,slateSurveyPoint(-28645,5,-29915),300,dt);
   else e.vel=[0,0,0];
   return true;
  }
  if(e.escapeRole==='kade'&&s.phase==='siege'&&flag){
   if(dist(e.pos,flag.pos)>1950)depotCourse(e,flag.pos,230,dt);
   else if(victim)updateNpcEquipment(e,V.unit(V.sub(victim.pos,e.pos)),dt,victim);
   else e.vel=[0,0,0];
   return true;
  }
  // The initial attack order sends Kade to the lead cruiser, then keeps
  // her within 5 km of it. Forming on the player here makes two F4 leaders
  // chase one another out of the blockade, even after the local foes fall.
  if(s.larchFittings&&s.larchAllied&&e.escapeRole==='kade'&&lead){
   const range=dist(e.pos,lead.pos);
   if(range<=500)s.larchCoverEntered=true;
   if(!s.larchCoverEntered||range>5000){
    depotCourse(e,lead.pos,260,dt);return true;
   }
   if(!victim||dist(victim.pos,lead.pos)>5000){
    e.cruise=false;e.thrust=0;e.vel=[0,0,0];return true;
   }
  }
  if(e.escapeRole.startsWith('cruiser')&&flag){
   const slot=e.passSlot||0,goal=V.add(flag.pos,[slot*150,140+slot*90,270+slot*50]);
   if(dist(e.pos,goal)>30)steerPatrol(e,goal,dist(e.pos,flag.pos)>1500?295:110,dt);
   else e.vel=[0,0,0];
   if(s.phase==='rescue')updateDefenseBattery(e,flag,dt);return true;
  }
  if(lead&&s.phase==='siege'&&(e.escapeRole==='ward'||e.escapeRole.startsWith('flank')||e.escapeRole.startsWith('lambda'))){
   if(e.larchFit){
    const [x,y,z]=larchStations[e.escapeRole],goal=mountToWorld([-x,y,-z],lead.pos,V.basis(lead.yaw,lead.pitch,lead.roll),1);
    steerPatrol(e,goal,330,dt);return true;
   }
   const i=e.passSlot||0;steerPatrol(e,V.add(lead.pos,[e.escapeRole==='ward'?100:e.escapeRole.startsWith('lambda')?-140-i*55:190+i*55,40,45-i*50]),330,dt);return true;
  }
 }
 if(e.cordonFit&&s.phase==='academy'&&cordonCourse(e,s,dt))return true;
 if(e.cordonWing&&e.cordonFit&&!cordonTarget(e,s)){e.vel=[0,0,0];return true}
 if(e.npcLane&&updateNpcLane(e,dt))return true;
 if(e.departureRing){
  const ring=escapeLane(e.departureRing.route,e.departureRing.leg);
  if(ring&&dist(e.pos,ring.pos)>120){steerPatrol(e,ring.pos,390,dt);return true}
  delete e.departureRing;if(ring&&startNpcLane(e,ring))return true;
 }
 if(s.academyRun&&moveAcademyShip(e,s,dt))return true;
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
function protectCordonHull(e,previousHull=e.health){
 if(e.larchFit){
  const floor=larchProtectedFraction(e);if(floor)e.health=Math.max(e.health,Math.min(previousHull,e.maxHealth*floor));
  return;
 }
 const s=p.mission?.escapeFlight;
 if(s?.academyRun){
  if(e.escapeRole==='kade'||e.escapeRole==='ward'||e.escapeRole.startsWith('flank')&&!e.exposedToPursuit)e.health=Math.max(e.health,e.maxHealth*.10);
  return;
 }
 if(!s||!['launch','siege','rescue'].includes(s.phase))return;
 if(e.escapeRole==='kade'||e.escapeRole==='ward'||e.escapeRole==='cruiser0'||e.escapeRole.startsWith('screen')){
  e.health=Math.max(e.health,e.maxHealth*.10);return;
 }
 if(e.escapeRole!=='flag'||s.distress==='finished')return;
 if(s.phase!=='rescue'){e.health=Math.max(e.health,e.maxHealth*.25);return}
 if(e.health<=e.maxHealth*.20){
  e.health=e.maxHealth*.20;
  if(!s.distress){s.distress='hit';save()}
 }
}
function lifeboatReceiver(){
 return !!p.paleWatch?.receiver&&!!step()?.escapeFlight&&['rescue','academy'].includes(p.mission.escapeFlight?.phase);
}
function nearestLifeboat(){
 return nearest(world.filter(e=>e.boatIndex!==undefined&&!e.dead&&!e.tractor&&sensorVisible(e)));
}
function locateLifeboat(){
 if(!lifeboatReceiver()||warp||transit||flight.sequence)return;
 const boat=nearestLifeboat();
 if(!boat){notify('Rescue cradle · No free lifeboat signal in range');return}
 focusId=boat.id;
 playSuitValve(V.dot(flight.direction[0],V.unit(V.sub(boat.pos,flight.pos))));
 notify('Valve signal · '+boat.name+' · '+displayDistance(dist(flight.pos,boat.pos)),4000);
}
function rescueResoluteBoat(e){
 const s=p.mission?.escapeFlight,boat=s?.boats?.[e.boatIndex];
 if(!boat||e.dead||boat.aboard)return;
 boat.aboard=true;delete boat.tractor;e.dead=true;
 if(flight.auto===e.id)flight.auto=null;
 if(focusId===e.id)focusId=objectiveId;
 sound('tractor');
 log('Resolute · recovered the crew of boat '+(e.boatIndex+1)+'.');notify('Survivors aboard');save();
}
function restoreResoluteBoats(s){
 for(const [i,boat] of (s.boats||[]).entries()){
  if(!boat.aboard&&!world.some(e=>e.boatIndex===i&&!e.dead)){
   const e=add('salvage','Resolute · lifeboat '+(i+1),boat.pos.slice(),{boatIndex:i,rescuePod:true,mission:true,r:4,scale:2.6,vel:boat.vel.slice(),boatSpin:boat.spin??simTime});
   restoreTractorPull(e,boat.tractor);
  }
 }
}
function resoluteOrder(order){
 escapeCall(order);radio.orbitPilot=p;radio.orbitOrder=order;radio.orbitVoiced=AudioDeck.isSpeaking();
}
function updateResoluteDistress(s,dt){
 const flag=escapeShip('flag');if(!flag||!s.distress||s.cue<2)return;
 const busy=radio?.priority>=1&&radio.time>0;
 if(s.distress==='hit'){
  if(busy)return;
  s.distress='codeRed';resoluteOrder('codeRed');save();return;
 }
 if(s.distress==='codeRed'||s.distress==='abandon'){
  // A reload opens a fresh channel. Replay the order before advancing the fuse.
  if(radio?.orbitPilot!==p||radio.orbitOrder!==s.distress){if(!busy)resoluteOrder(s.distress);return}
  if(radio.orbitVoiced?AudioDeck.isSpeaking():busy)return;
  if(s.distress==='codeRed'){s.distress='boats';s.fuse=3;save();return}
  s.distress='finished';hurt(flag,flag.health+flag.shield+100,undefined,undefined,false);return;
 }
 if(s.distress==='boats'){
  s.fuse=Math.max(0,s.fuse-dt);if(s.fuse)return;
  s.distress='abandon';s.boats=[[-1,.3,0],[1,.16,-.3],[.3,.6,1]].map(dir=>{
   const axis=V.unit(dir);return {pos:V.add(flag.pos,V.mul(axis,flag.r+8)),vel:V.mul(axis,21)};
  });
  restoreResoluteBoats(s);effect3D('detonation',V.add(flag.pos,[0,25,-44]),28);
  soundAt('alert',flag.pos);resoluteOrder('abandon');save();
 }
}
function cordonCheckpoint(){
 const s=p?.mission?.escapeFlight;
 return p?.hearthSurvey&&step()?.escapeFlight&&s?.launchPilot&&['launch','siege','rescue'].includes(s.phase);
}
function canRetryHearthLaunch(){
 const s=p?.mission?.escapeFlight,point=s?.launchPilot;
 return mode==='dead'&&page==='loss'&&p?.hearthSurvey&&step()?.escapeFlight&&p.system==='New York'&&
  !!s?.academyCheckpoint&&['academy','relay','dust'].includes(s.phase)&&point?.stores?.hull>0&&
  Array.isArray(point.pos)&&point.pos.length===3&&point.pos.every(Number.isFinite);
}
// A hull hit can also collapse the projector, disable the shield or destroy
// a fitted weapon. Restore the copies and their wear from the same moment.
const cordonPilotFields=['gun','mounts','turretMounts','gunStock','gunOwned','gunWear','shieldRecovery','shieldCharge','projectorIntegrity','log'];
function cordonPilotRecord(){
 const point=shortcutCheckpoint();
 point.equipment=JSON.parse(JSON.stringify(Object.fromEntries(cordonPilotFields.map(k=>[k,p[k]]))));
 return point;
}
function restoreCordonFlight(point){
 radio=null;AudioDeck.stopVoice();releaseInputs();warp=null;stack.length=0;
 if(point.equipment){
  const fields=JSON.parse(JSON.stringify(point.equipment));
  for(const key of cordonPilotFields){
   if(Object.hasOwn(fields,key))p[key]=fields[key];else delete p[key];
  }
 }else if(escapeState().phase==='launch'){
  // Legacy launch recordings predate the journal snapshot.
  p.log=p.log.filter(line=>!/^(Hearth warrant ·|Hearth blockade ·|Resolute · recovered|Academy lane ·|Larch (Four|Five) broke contact)/.test(line));
 }
 p.loc=point;spawnLocal(true);restoreShortcutPilot(point);
 flight.cordonHelm=true;enterFlight();selectEscapeObjective();save();
}
// Juniper's approach is just outside the academy patrol radius. A fast
// pilot can be waiting there when Kade diverts. Keep both ends of the
// engagement valid through the turn back, including after Continue.
function cordonClearance(){
 const academy=escapeLane(escapeRoutes[0]),juniper=escapeLane('Manhattan → Fort Bush');
 return Math.max(6600-dist(flight.pos,academy.pos),3600-dist(flight.pos,juniper.pos));
}
function retryCordon(){
 const {launchPilot,paid}=escapeState();
 delete p.mission.escapeFlight;delete p.havenWarrant;
 // Keep the kill and salvage receipts spent across both retries.
 const s=escapeState();s.launchPilot=launchPilot;s.paid=paid;
 restoreCordonFlight(launchPilot);notify('Hearth launch restored');
}
function escapeLoss(e,credit){
 if(!e.escapeRole||!step()?.escapeFlight)return false;
 const role=e.escapeRole,s=escapeState();
 if(['kade','ward','cruiser0'].includes(role)){
  world=world.filter(q=>!q.escapeRole);bolts=[];const phase=s.phase;
  s.lost=s.lost.filter(id=>id!=='flag'&&id!=='kade'&&id!=='ward'&&id!=='cruiser0');
  s.ships={};s.age=0;s.cue=0;delete s.cordonCall;const anchor=phase==='relay'?laneRoutePort('West Point Military Academy'):phase==='dust'?laneRoutePort('Cresset Relay'):escapeGeometry().ring;
  flight.pos=V.add(anchor.pos,[0,190,200]);s.origin=V.add(flight.pos,[60,15,60]);
  buildEscape();selectEscapeObjective();save();notify(e.name+' lost · escort checkpoint restored.');return true;
 }
 if(!s.lost.includes(role))s.lost.push(role);delete s.ships[role];
 if(p.hearthSurvey&&e.cordonWing&&!escapeShips().some(ship=>ship.cordonWing===e.cordonWing)){
  const next=cordonFlights.find(row=>row[3]===e.cordonWing);
  if(next&&!(s.reserves||[]).includes(next[0])){
   (s.reserves??=[]).push(next[0]);buildSurveyedCordon(s);
  }
 }
 if(e.blockadeFoe){
  dropStorySalvage(e,'blockade',role);
  if(credit&&!s.paid.includes(role)){s.paid.push(role);p.kills++}
 }
 if(s.academyRun)academyWingLost(e,s);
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
  if(dist(flight.pos,port.pos)>fieldRange(port)&&!nearBerthEntry(port,flight.pos))return false;
  flight.berthQueued=true;
 }
 flight.auto=null;flight.autoMode=null;flight.throttle=0;flight.cruise=false;flight.charge=0;clearPortRequest();notify('Beckford · awaiting Kade’s private identification.');return true;
}
function restoreBeckfordClearance(){
 // Earlier saves could enter the outer berth before Kade finished identification.
 if(p.port!=='Beckford Research Station'||p.system!=='New York'||!step()?.escapeFlight||p.mission.escapeFlight?.phase!=='dust')return false;
 const lab=laneRoutePort(p.port);
 if(!lab)return false;
 enterFlight();flight.cordonHelm=!!p.hearthSurvey;
 flight.pos=navigationPoint(lab).slice();flight.throttle=0;flight.berthQueued=true;
 selectEscapeObjective();save();return true;
}
function followEscapeLane(entry){
 if(!step()?.escapeFlight||!entry?.laneForward)return;
 const s=escapeState(),expected=s.phase==='academy'?escapeRoutes[0]:s.phase==='relay'?escapeRoutes[1]:null;
 if(entry.laneRoute!==expected||entry.laneLeg!==s.leg)return;
 if(s.academyRun)boardAcademyRoute(s,entry);
 for(const e of escapeShips()){
  if(e.id===transit?.formation)continue;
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
 if(stage==='academy'){
  if(s.boats){
   const aboard=s.boats.filter(b=>b.aboard).length;
   if(aboard)log('Academy lane · '+aboard+' Resolute lifeboat crew'+(aboard===1?'':'s')+' aboard for Beckford.');
   world=world.filter(e=>e.boatIndex===undefined);
  }
  if(s.academyRun){
   musterAcademyPatrol(s.academyRun);world=world.filter(e=>!e.escapeRole||e.academyWing||Object.hasOwn(academySlots,e.escapeRole));
   queueFlightOrders(s.academyRun,'contact','relay');escapePhase('relay');
  }else{releaseEscapeGroup(['kade','ward','flank0','flank1']);escapePhase('relay');escapeCall('relay')}}
 else{
  if(s.academyRun)s.academyRun.farewell=true;
  else releaseEscapeGroup(['kade','ward']);
  Art.cache('art/beckford-lab.webp');escapePhase('dust');if(!s.academyRun)escapeCall('mist');
 }
 return true;
}
function updateEscapeFlight(dt){
 const s=escapeState();s.age+=dt;
 resumeCordonCall(s);
 if(s.boats&&['rescue','academy'].includes(s.phase)){
  for(const e of world)if(e.boatIndex!==undefined&&!e.dead){
   if(e.tractor?.haul==null)e.pos=V.add(e.pos,V.mul(e.vel,dt));
   const boat=s.boats[e.boatIndex];boat.pos=e.pos.slice();boat.spin=e.boatSpin+=dt;
  }
 }
 if(s.academyRun){updateAcademyRun(s,dt);if(mode==='dead')return}
 if(cordonCheckpoint()){
  s.orbitAge=(s.orbitAge||0)+dt;
  const clearance=cordonClearance();
  if(clearance<0){
   flight.leftCordon=true;mode='dead';AudioDeck.stopVoice();deathPage();return;
  }
  if(clearance<1500&&!s.warned){s.warned=true;notify('Return to Kade · leaving the blockade engagement area',4500)}
  if(clearance>1800)s.warned=false;
 }
 if(p.hearthSurvey&&s.phase==='launch'){
  if(s.cue===1&&s.flybyAt==null&&!radio?.time){s.flybyAt=s.age;save()}
  escapeSequence([[0,'depart'],[s.flybyAt==null?Infinity:s.flybyAt+1,'arrest']]);
  const kade=escapeShip('kade'),cruiser=escapeShip('screen3');
  if(s.cue===2&&!s.pursuit&&!radio?.time){
   s.pursuit=true;p.havenWarrant=true;log('Hearth warrant · naval and police berths are closed to my transponder.');save();
  }
  if(s.pursuit&&kade&&cruiser){
   const range=dist(kade.pos,cruiser.pos);
   if(range<=2500&&!s.closing){s.closing=true;save()}
   if(range<=2000){s.relieved=true;s.larchFittings=true;escapePhase('siege','divert')}
  }
 }else if(p.hearthSurvey&&s.phase==='siege'){
  const flag=escapeShip('flag'),lead=escapeShip('cruiser0'),kade=escapeShip('kade');
  if(flag&&kade&&dist(kade.pos,flag.pos)<=3000)s.sawFlag=true;
  if(flag&&lead&&dist(lead.pos,flag.pos)<=4000)s.chase=true;
  if(flag&&lead&&dist(lead.pos,flag.pos)<=2500)s.incoming=true;
  if(s.larchFittings&&!s.larchAllied&&flag&&lead&&dist(lead.pos,flag.pos)<=1500){s.larchAllied=true;save()}
  if(s.sawFlag&&s.cue<2||s.incoming&&s.cue===2)escapeSequence([[0,'ship'],[0,'circle'],[0,'incoming']]);
  if(s.cue===3&&flag&&lead&&dist(lead.pos,flag.pos)<=1500&&!radio?.time)escapePhase('rescue','ward');
 }else if(s.phase==='launch'){
  escapeSequence([[0,'depart'],[10,'arrest']]);
  if(s.cue===2&&!p.havenWarrant){p.havenWarrant=true;log('Hearth warrant · naval and police berths are closed to my transponder.');save()}
  if(s.cue===2&&s.age>=26){escapePhase('siege');escapeCall('divert')}
 }else if(s.phase==='siege'){
  escapeSequence([[10,'ship'],[28,'circle']]);
  if(s.age>=27&&!s.reinforced){s.reinforced=true;buildEscape()}
  if(s.age>=55&&s.cue===2){s.relieved=true;escapePhase('rescue');escapeCall('ward')}
 }else if(s.phase==='rescue'){
  escapeSequence([[9,'greyfin'],[22,p.striderReply==='duty'?'duty':'freedom']]);
  if(p.hearthSurvey)updateResoluteDistress(s,dt);
  if(s.cue===2&&!escapeShip('flag')&&(p.hearthSurvey?!radio?.time:s.age>=35))escapePhase('academy','clear');
 }else if(s.phase==='academy'){
  if(!s.academyRun)escapeSequence([[9,'answer']]);
 }else if(s.phase==='relay'){
  if(!s.academyRun&&s.age>=3&&!s.pursued){s.pursued=true;buildEscape();escapeCall('pursuing')}
 }else if(s.phase==='dust'){
  const flankLoss=s.lost.filter(id=>id.startsWith('flank')).length;
  if(!s.academyRun)escapeSequence([[10,flankLoss===2?'bothLost':flankLoss?'lost':'survived'],[22,'warrant'],[36,'part'],[50,'lab']]);
  if(s.cue>=3||s.academyRun?.heard.includes('part'))s.wardAway=true;
  const lab=laneRoutePort('Beckford Research Station');
  const range=dist(flight.pos,lab.pos);
  if(p.cressetSurvey){
   const previous=s.approachFix||0;let index=previous;
   while(index<beckfordApproach.length&&range<beckfordApproach[index][3])index++;
   if(index!==previous){
    const following=getE(flight.auto)?.beckfordFix&&flight.autoMode==='goto';
    s.approachFix=index;markBeckfordApproach(s);selectEscapeObjective();
    if(following)maneuver('goto',escapeObjective());save();
   }
  }
  if(s.academyRun?.retired&&range<2500)queueFlightOrders(s.academyRun,'approachCall','clearance');
  const cleared=s.academyRun?s.academyRun.heard.includes('clearance'):s.cue===4&&s.age>=59;
  if(cleared&&range<(p.cressetSurvey?2500:1450)){
   const kade=escapeShip('kade');rememberCommandCrossing(kade);snapshotEscape();releaseEscapeGroup([]);
   if(kade){kade.reliefWatch=0;kade.routeDestination=lab.id;if(dist(kade.pos,lab.pos)<lab.r+240)startNpcPortVisit(kade,lab)}
   const queued=flight.berthQueued||flight.auto===lab.id&&flight.autoMode==='dock';flight.berthQueued=false;progressStage();if(queued)maneuver('dock',lab);
  }
 }
}
function towingResoluteCrew(){
 if(flight.tractorTargets?.size)for(const e of flight.tractorTargets){
  if(e.boatIndex!==undefined&&!e.dead&&e.tractor)return true;
 }
 return false;
}
// Keep the ship, waypoint and stage on the command. When the warrant
// diverts the flight, an old Juniper action must not chase the flagship.
function escapeHelmControl(){
 const m=p?.mission,s=m?.escapeFlight;
 if(!s||!step()?.escapeFlight||p.system!==m.system||mode!=='flight'||p.port||warp||transit||flight.sequence||
    flight.localCourse||flight.berthQueued||flight.gateQueued||flight.dockingWait||heldDockOrder())return;
 const {phase,academyRun:run}=s;
 const control=(key,label,e)=>({key,label,id:e.id,action:['escapehelm:'+key,m.step,phase,e.id].join('/')});
 const order=(key,label,e)=>{
  if(!e||e.dead||e.tractor||e.id===flight.auto&&currentManeuver()===key||
     !pilotControlState(key,e,currentManeuver()).available)return;
  return control(key,label,e);
 };
 const kade=escapeShip('kade');
 if(cordonCheckpoint()&&s.warned)return order('wing','Return to Kade',kade);
 if(phase==='launch'){
  if(s.pursuit||flight.auto)return;
  return order('goto','Approach Juniper',escapeObjective());
 }
 if(phase==='siege'&&p.hearthSurvey)return order('wing','Form up with Kade',kade);
 if(phase==='rescue'&&s.distress&&target()?.escapeRole==='flag'&&flight.auto===target().id){
  return order('manual','Release tracking',target());
 }
 if((phase==='rescue'||phase==='academy')&&s.boats?.some(b=>!b.aboard)){
  const e=target();
  if(e?.boatIndex!==undefined&&!e.dead&&!e.tractor&&sensorVisible(e)){
   if(inTractorRange(e))return control('tow','Tractor lifeboat '+(e.boatIndex+1),e);
   return order('goto','Approach lifeboat '+(e.boatIndex+1),e);
  }
  if(phase==='rescue'&&lifeboatReceiver()){
   const boat=nearestLifeboat();
   if(boat)return control('locate','Locate lifeboat',boat);
  }
  // Keep the tractor button from turning into a lane order mid-pull.
  if(phase==='academy'&&towingResoluteCrew())return;
 }
 if(phase==='academy'||phase==='relay'){
  if(run?.pendingDock)return;
  const entry=escapeObjective();
  if(entry?.kind==='lane'&&laneRepairUntil(entry)>simTime)return;
  if(entry?.kind==='lane')return order('dock',phase==='academy'?'Join academy lane':run&&!run.open?'Request Cresset lane':'Join Cresset lane',entry);
 }
 if(phase==='dust'){
  const e=escapeObjective();
  if(e?.beckfordFix)return order('goto','Go to '+e.name,e);
  if(e?.beckford)return order('dock','Dock at Beckford',e);
 }
}
function escapeOrders(){
 const s=escapeState(),phase=s.phase;
 if(cordonCheckpoint()&&s.warned)return ['Return to Kade’s wing.','Blockade limit · '+displayDistance(Math.max(0,cordonClearance()))+' remaining'];
 if((phase==='academy'||phase==='relay')&&!transit){
  const ring=escapeObjective(),wait=ring?.kind==='lane'?laneRepairUntil(ring)-simTime:0;
  const lane=phase==='academy'?'Academy':'Cresset';
  if(wait>0)return [lane+' lane disrupted · '+Math.ceil(wait)+' s to repair',
   s.academyRun?.tether>=30?'Return within 1 km · '+Math.ceil(90-s.academyRun.tether)+' seconds remaining.':'Evade the patrol. Rejoin the marked ring when it reopens.'];
  if(s.academyRun?.pendingDock)return ['Waiting for Kade’s clearance.','Cresset coupling requested · stay near the entry ring.'];
  // A ride records that the escort boarded once. Damage or a manual
  // release can leave Rook outside the lane before the final crossing.
  if(phase==='relay'?s.academyRun?.secondRide:s.academyRun?.firstRide)
   return ['Rejoin the '+lane+' lane.',flight.auto===ring?.id?'Approaching the coupling ring.':'Objective (N) → Dock (F3) at the marked ring.'];
 }
 if(s.academyRun?.tether>=30)return ['Return to the coupling ring.','Stay within 1 km · '+Math.ceil(90-s.academyRun.tether)+' seconds remaining.'];
 if(phase==='relay'&&s.academyRun){
  const a=s.academyRun;
  if(a.secondRide)return ['Escape to Cresset Relay.','Stay on the beam through the dust.'];
  const pilot=a.flank?'Five':'Four';
  const hint=a.flank<2?'Optional · hit patrols near Larch '+pilot+'. Stay within 1.3 km for 5 s.':
   a.safe.length===2?'Larch Four and Five are clear.':!a.safe.length?'Both Larch escorts are down.':
   a.safe.includes(0)?'Larch Four is clear. Five is down.':'Larch Five is clear. Four is down.';
  return [a.open?'Couple to the Cresset lane.':'Cross the academy approach with Kade.',hint];
 }
 if(phase==='launch')return ['Approach Juniper with Kade.',s.pursuit?'Warrant issued · Stay with Kade and listen for a diversion.':'Objective (N) → Go To (F2) · Listen for Kade’s call.'];
 if(phase==='siege')return ['Survive the naval cordon.',p.hearthSurvey&&getE(flight.auto)===escapeShip('kade')&&flight.autoMode==='formation'?
  'On Kade’s wing · Evade the Resolute and watch your shields.':'The Resolute blocks the academy ring · Stay near Kade until help arrives.'];
 if(phase==='academy'&&transit?.lane)return ['Escape through the academy lane.','Stay coupled. Ward and Kade will follow.'];
 const breakingUp=phase==='rescue'&&s.distress&&s.distress!=='finished';
 if(breakingUp&&!s.boats?.length)return ['Break away from the Resolute.',
  getE(flight.auto)?.escapeRole==='flag'?'Free flight (Esc) · turn clear of the battleship.':'Watch your shields. Stay clear of the explosion.'];
 if((phase==='rescue'||phase==='academy')&&s.boats?.length){
  const aboard=s.boats.filter(b=>b.aboard).length,crews=aboard+'/'+s.boats.length+' crews aboard';
  const title=phase==='academy'?'Escape through the academy lane.':breakingUp?'Stay clear of the Resolute · '+crews:'Optional rescue · '+crews;
  if(aboard<s.boats.length){
   if(towingResoluteCrew())return [title,'Reeling in lifeboats · stay within 1.5 km until pickup.'];
   if(lifeboatReceiver())return [title,'Lifeboats · Shift + N or Controls → Nav · tractor within 1.5 km.'];
   if(target()?.boatIndex!==undefined)return [title,'Tractor within 1.5 km · B collects all nearby cargo and crews.'];
   return [title,'Optional lifeboats · B within 1.5 km or Contacts (L) → Loot → Go to contact.'];
  }
  if(breakingUp)return [title,'Stay back through the explosion. Wait for the academy lane.'];
  if(phase==='rescue')return [crews,'Wait for the academy lane to clear.'];
 }
 if(phase==='rescue')return ['Break the blockade with Strider.','Attack the Resolute or draw fighters away from the cruisers.'];
 if(phase==='academy')return ['Escape through the academy lane.',flight.autoMode==='dock'&&flight.auto===escapeObjective()?.id?'Approaching the coupling ring.':'Objective (N) → Dock (F3) with the marked ring.'];
 if(phase==='relay')return ['Take the Cresset trade lane.','Cover the flank ships or run for the old relay.'];
 const fix=p.cressetSurvey&&beckfordApproach[s.approachFix||0];
 if(flight.berthQueued)return ['Hold at Beckford’s intake.','Berth queued · wait for Kade to identify the flight.'];
 if(fix)return ['Lead Kade into the badlands.',fix[0]+' · '+(getE(flight.auto)?.beckfordFix&&flight.autoMode==='goto'?'Following the marked approach.':'Objective (N) → Go To (F2)')];
 const lab=laneRoutePort('Beckford Research Station');
 if(lab&&dist(flight.pos,lab.pos)<(p.cressetSurvey?2500:1450))return ['Wait for Kade to identify the flight.',flight.autoMode==='dock'&&flight.auto===lab.id?'Approaching the intake.':'Request a berth · Objective (N) → Dock (F3)'];
 return ['Take Kez’s stone to Beckford.',flight.autoMode==='dock'&&flight.auto===lab?.id?'Approaching the intake.':'Objective (N) → Dock (F3) at Beckford.'];
}
