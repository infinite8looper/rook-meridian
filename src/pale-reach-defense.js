'use strict';

const defenseCalls={
 entry:['Strider','Greyfin to all hands. Break formation. Put our cruisers between the gunboats and the station. Rook, you have the smaller ships.'],
 guard:['Lane control','The Undaunted is still alongside us. Her aft batteries have no power. Watch for escape craft below the starboard side.'],
 guns:['Kade','Those gunboats are crossing inside the cruiser batteries. Get on their tails. I’ll keep the fighters off you.'],
 firstGunboat:['Kade','One gunboat down. Watch her wreck, Rook. The others are still firing.'],
 bomberFlight:['Strider','Three contacts on the far scope. Torpedo bombers, coming straight for Greyfin. Rook, get out to them before they release.'],
 bombers:['Strider','New contacts on the far scope. Four bombers inbound, lined up on the big hulls. Rook, get out to them before they release.'],
 torps:['Kade','Torpedoes away. Get the bombers or shoot down what they’ve launched.'],
 safe:['Lane control','Our board is clear. The pressure door on the laboratory deck is holding. I have the first repair team inside.'],
 losses:['Lane control','All hostile tracks clear. I still have people in suits outside. Leave the rescue channel free until we’ve counted them back in.'],
 sign:['Strider','You asked me who signs an order. My name is on the diversion. It stays there when I take this squadron home.'],
 civil:['Strider','Your civilian channel carried the first call that got through to us. Keep it. I know the number now.'],
 gate:['Kade','Strider, thank you. Rook, I’ll get the lab staff out. Then I’m going back to Hearth to find out who ordered those cruisers away from here. Meet me when I call.'],
 kadeLost:['Strider','Kade? Answer me. All escorts, mark her last position. I’m going back for her.'],
 flagshipLost:['Kade','Strider, do you read? Rook, I just lost the bridge signal. Nobody’s answering.'],
 guardDown:['Strider','Undaunted, answer Greyfin. Nothing. Mark her last position for the rescue crews. Watch the gunboat turning back toward the station.'],
 cruiserDown:['Kade','One of Strider’s cruisers just went dark. I see escape pods. Keep the firing lane clear of them.'],
 lastEscort:['Kade','Greyfin is the last cruiser on my board. Rook, stay with her.'],
 transferFull:['Kade','Rook, I’ve sent the remaining three thousand. All three cruisers and the guard ship checked in. That’s every hull on the relief order.'],
 transferEscort:['Kade','Rook, I’ve sent the remaining three thousand.'],
 transferLoss:['Kade','The rescue office kept a thousand for the missing crew. I’ve sent you the two thousand that cleared. I wish I had better news.'],
 firstFire:['Kade','We got no identification. Rook fired before they answered the second hail. I want that on the record too.']
};
const defenseSeconds={entry:8.48,guard:7.84,guns:4.88,firstGunboat:3.84,bomberFlight:8.8,bombers:8.4,torps:3.44,safe:6.96,losses:6.96,sign:6.64,civil:6.24,gate:6.24,kadeLost:7.04,flagshipLost:4.24,guardDown:8.64,cruiserDown:5.76,lastEscort:3.2,transferFull:6.32,transferEscort:2.64,transferLoss:6.16,firstFire:5.44};
const defenseSlots={gunboats:3,fighters:6,bombers:4};
const paleBomberAt=60;
function twinBatteryShip(e){return !!(e.batteries||e.yardBattery||e.evacHeavy||e.escapeBattery||e.gunboat||e.returnCruiser||e.defenseRole==='guard'||e.paleRepairRole==='guard')}
function reliefGunIndex(hostile=false){return U.guns.findIndex(g=>g.turret&&g.tier===6&&g.kind===(hostile?'plasma':'pulse'))}
function defenseState(){return p.mission.defense??={age:0,hull:900,phase:'inbound',heard:0,torpedoes:[],serial:0,lost:[],ships:{},paid:[]}}
function defenseStation(){return laneRoutePort('Willard Research Station')}
// Positions in the original encounter are offsets from Willard (-9921,0,49526).
// Early Copper Reach saves retained the old station while adopting the new moon.
function paleStationPoint(x,y,z){return V.add(defenseStation().pos,[x+9921,y,z-49526])}
function partialPaleChart(){return p.copperSurvey&&!p.borderSurvey}
function nearerOldPalePosition(pos,actual){
 const shift=V.sub(passagePoint(-9921,0,49526),defenseStation().pos);
 return dist(pos,V.add(actual,shift))<dist(pos,actual);
}
function defenseHostiles(){return world.filter(e=>e.defenseFoe&&!e.dead)}
function defenseVessel(role){return world.find(e=>e.defenseRole===role&&!e.dead)}
function defenseCall(key){
 const s=p?.mission?.sunwardFlight;
 if(s?.squadron){s.calls.push(key);return}
 const [speaker,line]=defenseCalls[key];say(line,speaker,1);
}
function defenseShip(role,name,model,offset,options){
 const d=defenseState();if(d.lost.includes(role))return;
 let e=defenseVessel(role);
 if(e){
  if(e.awaitingRelief&&d.phase==='battle'){e.awaitingRelief=false;e.defenseFoe=true;e.kind='enemy'}
  return e;
 }
 const hull=options.health,at=V.add(defenseStation().pos,offset),stored=d.ships[role];
 e=add(options.defenseFoe?'enemy':'traffic',name,at,{mission:true,defenseRole:role,model,scale:3.4,r:8,yaw:1.6,
  shield:48,t0:options.passSlot*1.7,fire:2,slow:0,gunIndex:4,maxHealth:hull,faction:options.defenseFoe?'Rheinland Military':'Liberty Navy',...options,...stored});
 // A saved moving attacker keeps every metre of its old flight. Issue a
 // corrected rendezvous once, even if a second save occurs beyond halfway.
 if(options.defenseFoe&&partialPaleChart()&&stored?.pos&&stored.stationApproach===undefined&&nearerOldPalePosition(e.pos,at))e.stationApproach=at;
 if(options.defenseFoe&&d.phase==='inbound'){e.awaitingRelief=true;e.defenseFoe=false;e.kind='traffic'}
 return e;
}
function buildStationGuard(){
 const surveyed=p.mission.passage?.stationOrders;
 const offset=surveyed?[1454,54,-334]:[-220,65,115];
 const guard=defenseShip('guard','CNS Undaunted · station guard',36,offset,{capital:true,vesselClass:'Station guard battleship',gunIndex:reliefGunIndex(),scale:25,r:55,health:720,shield:0,passSlot:0});
 if(!p.port&&(step()?.kind==='cruiserRun'||step()?.stationDefense)){
  const d=defenseState();ignitePaleGuard(guard,d.ships.guard?.burn,d.flagOnScene?5:0);
 }
 return guard;
}
const paleAttackWings=[[-10153,0,48282],[-9705,-83,49798],[-10121,316,49001]];
const paleGunboats=[[-10942,25,48873],[-10899,0,48802],[-10700,0,48600]];
function surveyedAttackOffset(point,slot=0){
 const offsets=[[0,0,0],[-45,0,14],[45,0,14],[-90,0,26]];
 return V.add([point[0]+9921,point[1],point[2]-49526],offsets[slot]);
}
function positionPaleAttackers(surveyed){
 for(let i=0;i<(surveyed?9:defenseSlots.fighters);i++){
  const offset=surveyed?surveyedAttackOffset(paleAttackWings[Math.floor(i/3)],i%3):[(i%2?-1:1)*(245+35*i),35*i-85,160-i*85];
  defenseShip('fighter'+i,'Directorate wing · '+(i+1),15,offset,{defenseFoe:true,health:94,passSlot:i});
 }
 for(let i=0;i<defenseSlots.gunboats;i++){
  const offset=surveyed?surveyedAttackOffset(paleGunboats[i]):[-390+i*275,130+i*35,300-i*245];
  defenseShip('gunboat'+i,'Directorate gunboat · '+(i+1),35,offset,
   {defenseFoe:true,gunboat:true,capital:true,vesselClass:'Directorate gunboat',gunIndex:reliefGunIndex(true),scale:8,r:22,health:245,shield:0,passSlot:i});
 }
}
// The player's 3 km trigger and Walker’s clock run independently. MarkObj
// writes the currently living label once; a later warning can undo an early kill.
function paleBattleMarks(d){
 if(d.marks)return d.marks;
 // Old saves have the lost roster and warning count but no event ordering.
 // Resume with their surviving heavies and the last recorded warning.
 const battle=d.phase==='battle',loss=d.lost.some(role=>role.startsWith('gunboat')||role.startsWith('bomber'));
 return d.marks={player:battle,gunboats:battle,screen:battle&&d.heard<2,usedLoss:battle&&!!d.flagOnScene&&loss,
  gunboatCall:battle&&!!d.flagOnScene&&d.lost.some(role=>role.startsWith('gunboat'))};
}
function paleBattleMarked(e){
 if(e.dead||e.docked||!e.returnRole&&!e.defenseRole)return false;
 const m=p?.mission;if(!m?.sunwardFlight?.squadron)return false;
 const st=step();
 if(e.returnRole)return (st?.stationDefense||st?.kind==='cruiserRun')&&(e.returnRole==='kade'||e.returnRole==='cruiser0');
 if(!st?.stationDefense)return false;
 const d=m.defense;
 // A fast clearance can leave a later bomber flight inbound while
 // Strider reads the report. Keep the station as the berth objective.
 if(st.kind==='standDown')return !!(d?.rosterCleared&&e.defenseFoe&&e.bombRun);
 if(!e.defenseFoe||d?.phase!=='battle')return false;
 return e.bombRun||!!(e.gunboat?d.marks?.gunboats:d.marks?.screen);
}
function paleBattleFocus(e){
 if(!e)return null;
 if(e.defenseRole)return 'defense/'+e.defenseRole;
 if(e.returnRole)return 'fleet/'+e.returnRole;
 if(e.torpedoSerial)return 'torpedo/'+e.torpedoSerial;
 return locationKey(e);
}
function restorePaleBattleFocus(d){
 if(Object.hasOwn(d,'focus'))focusId=d.focus?world.find(e=>!e.dead&&!e.docked&&paleBattleFocus(e)===d.focus)?.id??null:null;
}
function buildDefense(){
 const d=defenseState(),port=defenseStation();port.reachDamage=clamp(1-d.hull/1200,0,1);
 const {axis,side}=returnPorts(),flightState=sunwardFlight();
 // Old pilots can resume directly at the former three-fighter objective.
 for(let i=0;i<3;i++)if(!flightState.poses['cruiser'+i])flightState.poses['cruiser'+i]={pos:V.add(port.pos,V.add(V.mul(axis,420),V.mul(side,(i-1)*190)))};
 buildSunwardFlight();
 buildStationGuard();
 if(flightState.squadron)paleBattleMarks(d);
 restoreDefenseTorpedoes(d);
 if(step().kind==='standDown'){
  if(d.rosterCleared&&d.bombers)buildDefenseBombers(d,true);
  return port;
 }
 if(d.phase==='inbound'){if(flightState.squadron)positionPaleAttackers(true);return earlyGreyfinMeeting(flightState)?returnShip('cruiser0'):port}
 const surveyed=!!flightState.squadron;
 positionPaleAttackers(surveyed);
 if(d.bombers)buildDefenseBombers(d,surveyed);
 return defenseTarget()||(surveyed&&d.marks.player?null:port);
}
function buildDefenseBombers(d,surveyed){
 for(let i=0;i<paleBomberCount(d,surveyed);i++){
  if(d.withdrawn?.includes('bomber'+i))continue;
  const offset=surveyed?surveyedAttackOffset([-15637,0,51646],i):[-6900-i*95,510+i*55,1060-i*145];
  defenseShip('bomber'+i,'Directorate torpedo bomber · '+(i+1),15,offset,
   {defenseFoe:true,bombRun:true,vesselClass:'Torpedo bomber',scale:3.8,health:95,passSlot:i,torpCooldown:0});
 }
}
function saveDefense(){
 const d=p?.mission?.defense;if(!d||p.system!=='California')return;
 if(p.mission.sunwardFlight?.squadron&&step()?.stationDefense&&!p.port&&world.some(e=>e.defenseRole||e.returnRole))d.focus=paleBattleFocus(target());
 for(const e of world)if(e.defenseRole&&!e.dead)d.ships[e.defenseRole]={...storyCombatCondition(e),...(e.burnEpoch!==undefined?{burn:savedPaleGuardBurn(e)}:{}),...(partialPaleChart()&&e.defenseRole!=='guard'?{stationApproach:e.stationApproach||false}:{}),pos:e.pos.slice(),vel:e.vel.slice(),health:e.health,shield:e.shield,yaw:e.yaw,pitch:e.pitch,roll:e.roll,fire:e.fire,torpCooldown:e.torpCooldown,pass:e.pass};
 rememberDefenseTorpedoes(d);
}
function defenseTarget(){
 if(earlyGreyfinMeeting())return returnShip('cruiser0');
 const all=defenseHostiles(),foes=p.mission?.sunwardFlight?.squadron?all.filter(paleBattleMarked):all,bomber=foes.filter(e=>e.bombRun);
 // The gunboat call clears the screen's tactical marks. The remaining
 // fighters still count toward clearance, so N needs a live contact.
 if(!foes.length&&step()?.kind==='stationDefense'&&p.mission.defense?.marks?.player)return nearest(all);
 return nearest(bomber.length?bomber:foes);
}
function paleBomberCount(d,surveyed){
 // Existing saves retain the fourth aircraft, including a confirmed kill.
 return surveyed&&!d.ships.bomber3&&!d.lost.includes('bomber3')?3:defenseSlots.bombers;
}
function closestReliefTarget(e,ships){
 let best=null,distance=Infinity;
 for(const ship of ships){
  const d=dist(e.pos,ship.pos);
  if(d<distance){best=ship;distance=d}
 }
 return best;
}
function paleAttackGuard(e){
 // Only re_frm and rgunboat1 carry lbl_harmony_attackers.
 return (e.gunboat?e.passSlot===0:e.passSlot<3)&&defenseVessel('guard');
}
function flyPaleAttackPass(e,destination,dt){
 const guard=paleAttackGuard(e),center=(guard||defenseStation()).pos,radius=guard?500:1000;
 const inward=V.sub(center,e.pos),gap=V.len(inward);
 if(gap>radius){
  // StayInRange's pathfinder chooses a point 100 m inward when outside
  // the live target sphere. Keep that short pass when crossing back inside.
  e.pass=V.add(e.pos,V.mul(inward,100/gap));
 }
 flyCombatPass(e,destination,dt,e.passSlot);
}
function defenseVictim(e){
 if(p.mission?.sunwardFlight?.squadron){
  if(e.bombRun)return closestReliefTarget(e,world.filter(q=>q.returnCruiser&&!q.dead))||defenseStation();
  if(e.returnCruiser||e.fleetScreen){
   const foes=defenseHostiles();
   const primary=foes.filter(q=>e.returnCruiser?q.bombRun:!q.gunboat);
   if(primary.length)return closestReliefTarget(e,primary);
   if(e.returnCruiser){
    const gunboats=foes.filter(q=>q.gunboat);
    if(gunboats.length)return closestReliefTarget(e,gunboats);
   }
   return closestReliefTarget(e,foes);
  }
  if(e.defenseFoe){
   const guard=paleAttackGuard(e);if(guard)return guard;
   const friendly=world.filter(q=>!q.dead&&!q.docked&&(q.returnCruiser||q.fleetScreen||q.returnRole==='kade'||q.defenseRole==='guard'));
   return closestReliefTarget(e,[flight,defenseStation(),...friendly]);
  }
 }
 if(e.bombRun||e.gunboat)return [defenseVessel('guard'),returnShip('cruiser1'),returnShip('cruiser2'),returnShip('cruiser0')][e.passSlot%4]||defenseStation();
 if(e.defenseFoe)return e.passSlot%3===0?returnShip('kade'):e.passSlot%3===1?defenseStation():null;
 return closestReliefTarget(e,defenseHostiles());
}
function defenseLoss(e,credit){
 if(!e.defenseRole||!step()?.stationDefense&&!e.awaitingRelief&&!(e.defenseRole==='guard'&&p.mission?.passage?.stationOrders))return false;
 const d=defenseState();if(!d.lost.includes(e.defenseRole)){
  if(d.flagOnScene&&d.phase==='battle'&&(e.gunboat||e.bombRun)&&p.mission?.sunwardFlight?.squadron){
   const marks=paleBattleMarks(d);
   if(!marks.usedLoss){marks.usedLoss=true;marks.screen=marks.gunboats=true}
   if(e.gunboat&&!marks.gunboatCall){marks.gunboatCall=true;defenseCall('firstGunboat')}
  }
  d.lost.push(e.defenseRole);
  if(e.defenseRole==='guard'&&step()?.kind==='stationDefense'&&sunwardFlight().squadron)sunwardFlight().calls.push('guardDown');
 }
 delete d.ships[e.defenseRole];
 if(e.defenseFoe){
  if(p.mission.sunwardFlight?.squadron&&d.flagOnScene&&d.phase==='battle'&&!defenseHostiles().length)d.rosterCleared=true;
  dropStorySalvage(e,'defense',e.defenseRole);
  if(credit&&!d.paid.includes(e.defenseRole)){
   d.paid.push(e.defenseRole);p.kills++;p.credits+=90;
  }
 }
 if(e.id===focusId||e.id===objectiveId){
  if(p.mission?.sunwardFlight?.squadron&&step()?.stationDefense){
   if(e.id===objectiveId)objectiveId=defenseTarget()?.id??null;
   if(e.id===focusId)focusId=objectiveId??defenseTarget()?.id??null;
  }else if(step()?.stationDefense)focusId=objectiveId=defenseTarget()?.id||defenseStation().id;
  else focusId=objectiveId;
 }
 save();return true;
}
function defenseImpact(port,damage,penetrating=false){
 const st=step(),assault=p.mission?.sunwardFlight?.squadron?.stationAssault;
 if(!(st?.kind==='stationDefense'||assault&&(st?.kind==='cruiserRun'||st?.kind==='standDown'))||port!==defenseStation())return;
 const d=defenseState();if(!assault&&d.phase!=='battle'||d.commandLoss)return;
 // The inhabited pressure hull sits behind the asteroid and the outer berth armor.
 const hullDamage=p.mission.sunwardFlight?.squadron&&!penetrating?damage*.12:damage;
 d.hull=Math.max(0,d.hull-hullDamage);port.reachDamage=1-d.hull/1200;
 if(d.hull<=0&&!assault)restartDefense('Station pressure hull breached');
}
function restartDefense(message){
 const old=defenseState(),s=sunwardFlight();
 const participants=new Set(world.filter(e=>e.defenseRole||e.returnRole||e.torpedoSerial).map(e=>e.id));
 world=world.filter(e=>!participants.has(e.id));bolts=bolts.filter(b=>!participants.has(b.source)&&!participants.has(b.victim));
 // A retry restores the squadron present when it reached the station.
 if(old.entryWing)Object.assign(s,JSON.parse(old.entryWing));
 delete p.mission.defense;const d=defenseState();d.paid=old.paid;d.entryWing=old.entryWing;
 if(old.entryPilot){
  d.entryPilot=old.entryPilot;d.entryGuard=old.entryGuard;d.entryHull=old.entryHull;d.hull=d.entryHull;
  if(old.entryAttackers){d.entryAttackers=old.entryAttackers;Object.assign(d,JSON.parse(JSON.stringify(d.entryAttackers)))}
  else if(d.entryGuard)d.ships.guard=JSON.parse(JSON.stringify(d.entryGuard));else d.lost.push('guard');
  restoreShortcutPilot(d.entryPilot);enterFlight();AudioDeck.stopVoice();radio=null;
 }
 buildStage(false);save();notify(message+' · station approach restored.',4000);
}
function restoreDefenseTorpedoes(state,afterRelief=false){
 for(const t of state.torpedoes||[])if(!world.some(e=>!e.dead&&e.torpedoSerial===t.serial))addDefenseTorpedo(t,afterRelief);
}
function rememberDefenseTorpedoes(state){
 for(const t of state.torpedoes||[]){
  const e=world.find(q=>!q.dead&&q.torpedoSerial===t.serial);
  if(e)Object.assign(t,{pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch});
 }
}
function addDefenseTorpedo(t,afterRelief=false){
 const victim=t.victim==='station'?'Pale Reach':t.victim==='guard'?'Undaunted':
  cruiserNames.find((_,i)=>t.victim==='cruiser'+i);
 return add('torpedo',victim?'Torpedo → '+victim:'Incoming heavy torpedo',t.pos.slice(),{mission:!afterRelief,paleRepairTorpedo:afterRelief,torpedoSerial:t.serial,victimRole:t.victim,
  vel:t.vel?.slice()||[0,0,0],yaw:t.yaw||0,pitch:t.pitch||0,r:3.4,scale:1.4,health:1,maxHealth:1});
}
function fireDefenseTorpedo(e,victim){
 const d=defenseState(),axis=V.unit(V.sub(victim.pos,e.pos)),pos=V.add(e.pos,V.mul(axis,e.r+9));
 const t={serial:++d.serial,pos,victim:victim.returnRole||victim.defenseRole||'station'};d.torpedoes.push(t);addDefenseTorpedo(t);
 if(!d.warnedTorp){d.warnedTorp=true;defenseCall('torps')}sound('missile');save();
}
function clearDefenseTorpedo(e){
 e.dead=true;const state=e.paleRepairTorpedo?p.paleRepairs:p.mission?.defense;
 if(state)state.torpedoes=state.torpedoes.filter(t=>t.serial!==e.torpedoSerial);
 if(focusId===e.id)focusId=nearestCombatTarget()?.id??null;
 burst(e.pos,'#ffc878',14,32);
}
function flyDefenseTorpedo(e,dt){
 const victim=e.victimRole==='station'?defenseStation():e.paleRepairTorpedo?world.find(q=>!q.dead&&q.paleRepairRole===e.victimRole):returnShip(e.victimRole)||defenseVessel(e.victimRole);
 if(!victim){clearDefenseTorpedo(e);return}
 const delta=V.sub(victim.pos,e.pos),axis=V.unit(delta),distance=V.len(delta);e.vel=V.mul(axis,107);e.yaw=Math.atan2(axis[0],axis[2]);e.pitch=Math.asin(clamp(axis[1],-1,1));
 if(distance>victim.r+107*dt){e.pos=V.add(e.pos,V.mul(e.vel,dt));return}
 clearDefenseTorpedo(e);effect3D('detonation',e.pos,60);
 if(victim.kind==='station'){
  if(e.paleRepairTorpedo){p.paleRepairs.hull=Math.max(0,p.paleRepairs.hull-185);victim.reachDamage=1-p.paleRepairs.hull/1200}
  else defenseImpact(victim,185,true);
 }else if(e.paleRepairTorpedo&&(victim.returnCruiser||victim.paleRepairRole==='guard'))effect3D('shield',victim.pos,victim.r);
 else hurt(victim,185,185,'explosive',false);
}
// When the screen fell early, the last flight gets one pass at Greyfin.
// Rook can cover the repair column or let the batteries take the pass.
// Give them fifty seconds for the 6 km approach and a failed firing pass,
// then recall them to their own side of the station even if they missed.
function breakBomberPass(e,d,dt){
 if(!d.breakaways?.[e.defenseRole]){
  if(!e.torpCooldown&&d.flagAge<paleBomberAt+50)return false;
  const point=paleStationPoint(-15100,1250+360*e.passSlot,49900+740*e.passSlot);
  (d.breakaways??={})[e.defenseRole]=point;e.pass=null;
 }
 const away=d.breakaways[e.defenseRole];
 flyCombatPass(e,away,dt,e.passSlot);
 if(dist(e.pos,defenseStation().pos)>3500&&V.dot(e.vel,V.sub(e.pos,defenseStation().pos))>0){
  effect3D('jump',e.pos,24);e.dead=true;
  (d.withdrawn??=[]).push(e.defenseRole);delete d.ships[e.defenseRole];
  if(focusId===e.id)focusId=defenseStation().id;
  save();
 }
 return true;
}
function moveDefenseShip(e,dt){
 if(e.torpedoSerial){flyDefenseTorpedo(e,dt);return true}
 if(e.stationApproach){
  const reached=steerPatrol(e,e.stationApproach,300,dt);e.cruise=!reached;
  if(reached)e.stationApproach=false;
  return true;
 }
 const d=defenseState();
 const standingDown=step().kind==='standDown'&&p.mission.sunwardFlight?.squadron;
 if(standingDown&&e.bombRun&&breakBomberPass(e,d,dt))return true;
 if(standingDown&&!e.bombRun){
  if(e.returnRole==='kade'){e.vel=[0,0,0];return true}
  if(e.returnCruiser&&d.rosterCleared&&d.bombers){
   const incoming=defenseVictim(e);
   if(incoming)updateDefenseBattery(e,incoming,dt);
  }
  repairFormation(e,e.returnRole||e.defenseRole,returnShip('cruiser0'),dt,d.repairOrder);return true;
 }
 if(step().kind==='standDown'&&e.returnRole==='kade'&&d.age>=23){returnToRepairDeck(e,dt);return true}
 const fleet=p.mission?.sunwardFlight?.squadron;
 if(fleet&&e.returnRole&&fleet.leg<2&&step().kind==='stationDefense')return moveStriderShip(e,dt);
 const bombarding=e.awaitingRelief&&fleet?.stationAssault;
 if(d.phase!=='battle'&&!bombarding&&!(e.bombRun&&d.rosterCleared)){e.vel=[0,0,0];return true}
 if(!e.capital&&!e.bombRun)return false;
 const victim=bombarding?defenseStation():defenseVictim(e);if(!victim)return true;
 if(e.bombRun){
  e.torpCooldown=Math.max(0,e.torpCooldown-dt);
  const flag=fleet&&returnShip('cruiser0');
  if(flag&&dist(e.pos,flag.pos)>1000){
   // The bomber formation is ordered to Greyfin even if a supporting
   // cruiser is closer on its inbound leg.
   const slot=V.add(flag.pos,[e.passSlot===1?-45:e.passSlot===2?45:0,0,e.passSlot?14:0]);
   steerPatrol(e,slot,180,dt);return true;
  }
  const gap=dist(e.pos,victim.pos);
  if(gap<760&&e.torpCooldown===0){fireDefenseTorpedo(e,victim);e.torpCooldown=22}
  if(gap>900)steerPatrol(e,victim.pos,180,dt);else flyCombatPass(e,victim.pos,dt,e.passSlot);
 }else{
  const gap=dist(victim.pos,e.pos),bearing=Math.atan2(victim.pos[0]-e.pos[0],victim.pos[2]-e.pos[2]);
  e.yaw+=clamp(normAngle(bearing-e.yaw),-dt*.38,dt*.38);
  if(e.gunboat){
   const side=e.passSlot%2?-1:1;
   const guard=fleet&&!bombarding&&paleAttackGuard(e),anchor=fleet?(guard||defenseStation()):victim;
   const outside=fleet&&dist(e.pos,anchor.pos)>(guard?500:1000);
   const flank=outside?anchor.pos:V.add(anchor.pos,[Math.cos(d.age*.095+e.passSlot)*200,62,side*Math.sin(d.age*.095+e.passSlot)*245]);
   steerPatrol(e,flank,64,dt);
  }else if(e.returnCruiser&&gap>440&&(fleet||gap<1400)){steerPatrol(e,victim.pos,fleet&&gap>1400?125:32,dt)}else e.vel=[0,0,0];
  updateDefenseBattery(e,victim,dt);
 }
 return true;
}
function defenseMount(e,i){
 const b=V.basis(e.yaw,e.pitch||0,e.roll||0);
 if(e.rockPlatform)return rockTurretMount(e,i,b);
 if(e.asterFreeport)return {b,anchor:mountToWorld(e.stationSeats[i],e.pos,b,e.scale)};
 if(e.foundryBattery){
  const seat=Landmarks.foundryBattery().seats[i];
  return {anchor:mountToWorld(seat,e.pos,b,e.scale),b:seat[1]>0?b:[b[0],V.mul(b[1],-1),V.mul(b[2],-1)]};
 }
 if(equippedExcavator(e))return drift29BatteryFrame(e,i,b);
 if(isWalkerRig(e)){
  const seat=(e.walkerPlatform?walkerDeckSeats:Landmarks.minerGunSeats)[i];
  return {anchor:mountToWorld(seat,e.pos,b,1),b:seat[1]<0?[b[0],V.mul(b[1],-1),V.mul(b[2],-1)]:b};
 }
 if(e.furnaceWatch)return {b,anchor:mountToWorld(Landmarks.furnaceWatch(e.furnaceWatch).seat,e.pos,b,1)};
 if(e.shelfBattery||e.shelfBerth)return {b,anchor:mountToWorld(Landmarks.gloamingSeats(!!e.shelfBerth)[i],e.pos,b,1)};
 if(e.cityGun!=null)return cityPlatformFrame(e,i);
 if(e.outerBattery!=null||e.plasmaBattery){
  const base=spherePartBasis(e);
  return {b:[V.mul(base[0],-1),base[1],V.mul(base[2],-1)],anchor:mountToWorld([.20759,11.861127,-.017501],e.pos,base,1),yawLimit:Math.PI};
 }
 if(e.lanternMine)return {b,anchor:mountToWorld([i?-51:51,11,-122],e.pos,b,1)};
 if(e.collectorBattery)return {b,anchor:mountToWorld([i?-.18:.18,.50,i?-.12:.10],e.pos,b,e.r*.82)};
 if(e.veilFlagship){
  const seat=Landmarks.veilFlagship(e.name).batterySeats[i];
  const anchor=mountToWorld(seat,e.pos,b,e.scale),size=e.scale*.24;
  return {b,anchor,size,pivot:V.add(anchor,V.mul(b[1],size*Landmarks.flagshipCradle().pivot))};
 }
 if(e.model===37&&!e.krellFlag&&!e.evacHeavy){
  const seat=shipMesh(e.model).batterySeats?.[i];
  if(seat)return {b,anchor:mountToWorld(seat,e.pos,b,e.scale)};
 }
 const socket=e.gunDeck?gunDeckPlan(e).seats[i][0]:e.krellFlag?[i?-.883:.883,.436,2.25]:e.evacHeavy?[i?-.46:.46,.47,i?-.6:.55]:e.yardBattery?[i?-.43:.43,.65,i?-.25:.25]:e.expeditionRole==='flag'?[i?-.91:.91,.42,i?-.88:.64]:[i?-.43:.43,e.gunboat?.31:.24,i?-.65:.62];
 const anchor=mountToWorld(socket,e.pos,b,e.scale);
 return {b,anchor};
}
// Clamp old saved axes as well as live tracking. A target directly over
// the mast supplies no bearing, so hold the previous train if possible.
function flagshipAxis(axis,b,previous=b[2]){
 const min=-Math.PI/12,max=4*Math.PI/9,up=V.dot(axis,b[1]);
 if(up>=Math.sin(min)&&up<=Math.sin(max))return axis;
 const elevation=up<0?min:max;
 let bearing=V.sub(axis,V.mul(b[1],up));
 if(V.len(bearing)<1e-6)bearing=V.sub(previous,V.mul(b[1],V.dot(previous,b[1])));
 const level=V.len(bearing)>1e-6?V.unit(bearing):b[2];
 return V.add(V.mul(level,Math.cos(elevation)),V.mul(b[1],Math.sin(elevation)));
}
function defenseBatteryPose(e,i,barrel=e.batteryTube?.[i]??i,age=simTime-(e.batteryFlash?.[i]??-10)){
 if(e.veilFlagship){
  const {anchor,b,size,pivot}=defenseMount(e,i),axis=flagshipAxis(e.batteries?.[i]||b[2],b);
  const aim=equipmentAimBasis(axis,b),race=[aim[0],b[1],V.cross(aim[0],b[1])];
  const recoil=.13*clamp(1-age/.36,0,1);
  const breech=mountToWorld([0,-.19,-recoil],pivot,aim,size);
  const muzzle=mountToWorld([barrel ? .24 : -.24,.19,1.66],breech,aim,size);
  return {anchor,b:race,axis,size,aim,age,breech,muzzle,pivot};
 }
 if(e.outerBattery!=null||e.cityGun!=null||e.plasmaBattery){
  age=e.sphereGunnery?.slots[i]?.sinceShot??age;
  const {anchor,b,minElevation,yawLimit}=defenseMount(e,i),wall=e.outerBattery!=null||e.plasmaBattery;
  let axis=e.batteries?.[i]||b[2];
  // Continue can restore an older angle below a new mechanical stop.
  if(e.cityGun!=null&&V.dot(axis,b[1])<Math.sin(minElevation))
   axis=trackRockTurret(b[2],axis,b,8,minElevation,yawLimit);
  if(e.shellPlatformIndex>=6)return plasmaTwinPose(e,anchor,b,age);
  const aim=equipmentAimBasis(axis,b),size=(wall?59.173:57.993)/1.65,seatSize=27.84/1.06;
  const pivot=mountToWorld([-.00854,wall?9.127254:9.023407,wall?.061262:.061524],anchor,b,1);
  const breech=mountToWorld([wall?.23282:.918245,.0217,wall?-9.07*Math.max(0,1-age/.17):0],pivot,aim,1);
  return {anchor,b,axis,size,seatSize,aim,age,breech,muzzle:mountToWorld([0,0,1.65],breech,aim,size)};
 }
 const {anchor,b}=defenseMount(e,i),axis=e.batteries?.[i]||b[2],size=e.rockPlatform?3.2:e.asterFreeport?2.5:e.furnaceWatch?8.3:e.walkerPlatform?2.1:e.walkerRig!=null?1.6:e.shelfBerth?5.5:e.shelfBattery?2.5:e.scale*.27;
 let aim=equipmentAimBasis(axis,b);
 if(e.rockPlatform){
  const side=V.cross(b[1],axis);
  if(V.len(side)>1e-8){const right=V.unit(side);aim=[right,V.cross(axis,right),axis]}
 }
 const recoil=Math.max(0,1-age/.36);
 const breech=V.add(anchor,V.mul(axis,-size*.23*recoil));
 const bore=e.evacHeavy||e.plasmaBattery?[0,0,1.65]:[barrel ? .24 : -.24,.19,1.66];
 const muzzles=e.rockPlatform?[mountToWorld([-.24,.19,1.66],breech,aim,size),mountToWorld([.24,.19,1.66],breech,aim,size)]:null;
 const muzzle=muzzles?muzzles[barrel?1:0]:mountToWorld(bore,breech,aim,size);
 return {anchor,b,axis,size,aim,age,breech,muzzle,muzzles};
}
// The platform's yaw joint and its limited barrel elevation move independently.
function trackRockTurret(from,to,b,dt,minElevation=-.349069983,yawLimit=Math.PI){
 const bearing=(v)=>Math.atan2(V.dot(v,b[0]),V.dot(v,b[2])),elevation=(v)=>Math.asin(clamp(V.dot(v,b[1]),-1,1));
 const rate=dt*Math.PI/2,yaw=bearing(from),pitch=elevation(from);
 const targetYaw=Math.hypot(V.dot(to,b[0]),V.dot(to,b[2]))<1e-8?yaw:bearing(to);
 const targetPitch=clamp(elevation(to),minElevation,1.570779920);
 const turn=yawLimit<Math.PI?clamp(targetYaw,-yawLimit,yawLimit)-yaw:normAngle(targetYaw-yaw);
 const az=clamp(normAngle(yaw+clamp(turn,-rate,rate)),-yawLimit,yawLimit);
 const el=pitch+clamp(targetPitch-pitch,-rate,rate);
 const level=V.add(V.mul(b[2],Math.cos(az)),V.mul(b[0],Math.sin(az)));
 return V.add(V.mul(level,Math.cos(el)),V.mul(b[1],Math.sin(el)));
}
function trackBatteryAxis(from,to,basis,dt,rate=0){
 const cosine=clamp(V.dot(from,to),-1,1);
 if(cosine>1-1e-10)return to;
 let tangent=V.sub(to,V.mul(from,cosine));
 // A contact directly astern still gives the gunner a definite turn direction.
 if(V.len(tangent)<1e-6)tangent=V.cross(Math.abs(V.dot(from,basis[1]))<.95?basis[1]:basis[0],from);
 const angle=Math.acos(cosine),step=rate?Math.min(angle,rate*dt):angle*(1-Math.exp(-2.7*dt));
 return V.unit(V.add(V.mul(from,Math.cos(step)),V.mul(V.unit(tangent),Math.sin(step))));
}
function defenseGunCount(e){if(e.gunDeck)return gunDeckPlan(e).seats.length;if(e.rockPlatform)return rockEmplacements[e.rockPlatform].seats.length;return e.stationGuns?.length||(e.foundryBattery?4:e.furnaceWatch||e.picket===1?1:e.walkerPlatform?7:e.walkerRig!=null?10:e.shelfBerth?4:e.cityGun!=null?8:e.outerBattery!=null||e.plasmaBattery?1:2)}
function sphereEmitterMount(e,i){
 const spec=e.plasmaBattery?plasmaPlatformGun(e):e.outerBattery!=null?sphereTowerGuns.wall:sphereTowerGuns.city;
 return {key:'t'+i,label:'Emitter '+(i+1),turret:true,slot:i,spec,index:spec.index};
}
function sphereGunCanTrain(desired,b,yawLimit=Math.PI,tolerance=0,minElevation=-.17454){
 const legal=trackRockTurret(b[2],desired,b,8,minElevation,yawLimit);
 return V.dot(desired,legal)>=Math.cos(tolerance)-1e-8;
}
function batteryRefireTime(e,weapon,victim){if(victim===flight&&e.gunDeck&&gunDeckPlan(e).refire)return gunDeckPlan(e).refire;if(e.foundryBattery)return 1/weapon.rate;if(isWalkerRig(e)||e.stationGuns||e.shelfBattery||e.shelfBerth||e.cityGun!=null)return .5;return Math.max(1/weapon.rate,e.gunboat?2.1:3.1)}
function updateDefenseBattery(e,victim,dt){
 if(e.lensDocks){updateLensBaseGuns(e,victim,dt);return}
 e.fire=Math.max(0,(e.fire??1)-dt);e.batteries??=[];
 e.batteryReload??=[0,0];e.batteryFlash??=[];e.batteryTube??=[0,1];
 const industrial=isWalkerRig(e),base=e.perimeterGun||U.guns[e.gunIndex],defaultWeapon=e.shelfBattery||e.shelfBerth||e.stationGuns?shelfWeapon(e,base):e.cityGun!=null?{...base,range:3000,projectileSpeed:1500}:base;
 const defaultDamage=e.rockPlatform?defaultWeapon.damage:e.foundryBattery?base.damage:e.shelfBerth?26.35:e.shelfBattery?13.18:e.cityGun!=null?15:e.escapeBattery&&!e.blockadeFoe?42:e.gunboat?7:e.gunDeck&&victim===flight?gunDeckPlan(e).damage:10;

 for(let i=0;i<defenseGunCount(e);i++){
  if(choirBatteryDark(e,i)||(e.rockPlatform||e.perimeterWatch||e.gunDeck)&&e.fittingHealth?.['t'+i]===0)continue;
  // Only her first pair reaches for Rook's friends.
  if(e.gunDeck&&victim!==flight&&i>1)continue;
  const weapon=industrial?walkerBattery(e,i,base):defaultWeapon,damage=e.stationGuns?(e.stationGuns[i]===2?15.8:26.35):industrial?weapon.damage:defaultDamage;
  const {b,anchor,pivot=anchor}=defenseMount(e,i),interceptPoint=intercept(victim,weapon.projectileSpeed,pivot)||victim.pos;
  const lead=e.ashenwaldRig?ashenwaldBatteryAim(e,i,victim,anchor,interceptPoint,dt):interceptPoint;
  const desired=V.unit(V.sub(lead,pivot));
  if(e.cityGun!=null&&V.dot(V.unit(V.sub(anchor,e.pos)),desired)<-.05)continue;
  const from=e.batteries[i]||b[2];
  const tracked=e.rockPlatform?trackRockTurret(from,desired,b,dt):trackBatteryAxis(from,desired,b,dt,e.foundryBattery?weapon.turnRate:e.furnaceWatch||e.stationGuns?Math.PI/2:0);
  const axis=e.batteries[i]=e.veilFlagship||e.gunDeck?flagshipAxis(tracked,b,from):tracked;
  e.batteryReload[i]=Math.max(0,(e.batteryReload[i]??0)-dt);
  if(e.fire>0||e.batteryReload[i]>0||dist(anchor,victim.pos)>weapon.range)continue;
  if(!e.rockPlatform&&V.dot(desired,axis)<.96)continue;
  if(!e.rockPlatform&&(e.shelfBerth||e.shelfBattery||e.stationGuns)&&!shelfCanTrain(e,anchor,axis))continue;
  if(industrial&&!walkerClearBore(e,i,axis))continue;
  if(e.veilFlagship||e.gunDeck){
   const next=defenseBatteryPose(e,i,1-(e.batteryTube[i]??i%2),0);
   if(orientedMeshContact(vesselHullMesh(e),e.pos,b,e.scale,next.muzzle,axis,weapon.range))continue;
  }
  if(e.foundryBattery){
   if(V.dot(axis,b[1])<-.22)continue;
   const gun=defenseBatteryPose(e,i),hull=Landmarks.foundryBattery(),basis=V.basis(e.yaw,e.pitch,e.roll);
   if(orientedMeshContact(hull,e.pos,basis,e.scale,gun.muzzle,axis,e.r*2))continue;
  }
  const shot={who:victim===flight||e.foundryBattery||e.defenseFoe||e.blockadeFoe?'enemy':'ally',victim:victim.id,source:e.id,mount:'t'+i,damage,shieldDamage:damage*weapon.shieldDamage/weapon.damage,radius:1.3,ttl:weapon.range/weapon.projectileSpeed,weaponKind:weapon.kind,weaponIndex:e.gunIndex,col:weapon.color};
  if(e.rockPlatform){
   const {muzzles}=defenseBatteryPose(e,i,0,0),directions=muzzles.map(origin=>V.unit(V.sub(lead,origin)));
   if(V.dot(axis,directions[0])<=Math.cos(40*Math.PI/180))continue;
   if(!muzzles.every((origin,j)=>shelfCanTrain(e,origin,directions[j])))continue;
   for(let j=0;j<muzzles.length;j++)launchBolt(muzzles[j],V.mul(directions[j],weapon.projectileSpeed),shot);
   e.batteryFlash[i]=simTime;
  }else{
   e.batteryFlash[i]=simTime;e.batteryTube[i]=1-(e.batteryTube[i]??i%2);
   launchBolt(defenseBatteryPose(e,i).muzzle,V.mul(axis,weapon.projectileSpeed),shot);
  }
  e.batteryReload[i]=batteryRefireTime(e,weapon,victim);
 }
}
function drawDefenseBattery(e,r,t,cut=null){
 if(e.tidalGuns||e.tidalPursuit||e.recoveryCapital&&cedarGunLayout(e)){visitTidalGuns(e,r,cut);return}
 if(e.cedarMissileBattery){visitCedarMissileTurrets(e,r);r.fitting?.(null)}
 if(cedarGunLayout(e)){visitCedarGunTurrets(e,r);return}
 for(let i=0;i<defenseGunCount(e);i++){
  const gun=defenseBatteryPose(e,i),{anchor,breech,size,aim,b}=gun;
  if(e.evacHeavy||e.plasmaBattery||e.outerBattery!=null||e.cityGun!=null){
   if(e.plasmaBattery&&e.fittingHealth?.['t'+i]===0)continue;
   r.mesh(gun.socketMesh?'lair-twin-seat':'choir-socket',gun.socketMesh||Landmarks.choirGunSocket,anchor,gun.seatSize||size,b,7,'#ffffff','art/material-choir.webp',0,cut);
   if((e.outerBattery!=null||e.cityGun!=null||e.plasmaBattery)&&e.fittingHealth?.['t'+i]===0)continue;
   if(e.shellPlatformIndex>=6)r.mesh('lair-twin-carriage',Landmarks.plasmaTwinCarriage,gun.pivot,1,aim,7,'#ffffff','art/material-choir.webp',0,cut);
   r.mesh(gun.emitterMesh?'lair-twin-emitter':'choir-emitter',gun.emitterMesh||Landmarks.choirGunEmitter,gun.breech,size,aim,7,'#ffffff','art/material-choir.webp',0,cut);
   if(!choirBatteryDark(e,i))for(const muzzle of gun.muzzles||[gun.muzzle]){
    if(!cut||V.dot(V.sub(muzzle,cut.origin),cut.axis)>=0)r.glow(muzzle,'#87dae1',gun.muzzles?(gun.age<.12?2.1:.38):size*(gun.age<.12?.46:.10));
   }
   continue;
  }
  if(e.gunDeck&&e.fittingHealth?.['t'+i]===0){r.fitting?.(null);drawDeckGunWreck(r,gun,i);continue}
  if(e.gunDeck)r.fitting?.(deckGunMounts(e,true)[i]);
  if(e.veilFlagship)r.mesh('flagship-cradle',Landmarks.flagshipCradle,anchor,size,b,0,'#ffffff',null,0,cut);
  else r.mesh('cruiser-gun-cradle',Landmarks.cruiserCradle,anchor,size,b,0,'#ffffff',null,0,cut);
  if(e.perimeterWatch&&e.fittingHealth?.['t'+i]===0)continue;
  if(e.rockPlatform){
   if(e.fittingHealth?.['t'+i]===0)continue;
   r.fitting?.(rockGunMounts[i]);
  }
  if(e.rockPlatform||e.furnaceWatch)r.mesh('fragment watch turret',Landmarks.fragmentTurret,breech,size,aim,23,'#ffffff',null,0,cut);
  else r.mesh('cruiser-gun-barrels',Landmarks.cruiserBarrels,breech,size,aim,0,'#ffffff',null,0,cut);
  if(gun.age<.095)for(const muzzle of gun.muzzles||[gun.muzzle]){
   if(!cut||V.dot(V.sub(muzzle,cut.origin),cut.axis)>=0)r.glow?.(muzzle,'#ffdeb2',gun.muzzles?1.35:3);
  }
  if(e.rockPlatform||e.gunDeck)r.fitting?.(null);
 }
}
function holdResearchBerth(port){
 if(!step()?.stationDefense||port!==defenseStation())return false;
 // The fight starts near the station. A ship parked out here would wait forever.
 if(defenseState()?.phase==='inbound'&&dist(flight.pos,port.pos)>(p.mission.sunwardFlight?.squadron?3000:1200)){
  maneuver('goto',port);notify('Berth closed under fire · Flying in to help the station');return true;
 }
 flight.berthQueued=true;flight.auto=null;flight.autoMode=null;flight.cruise=false;flight.charge=0;flight.throttle=0;
 notify(step().kind==='standDown'?'Rescue cutters have priority · clearance request queued':'Berth closed under fire · clearance request queued');return true;
}
function returnToRepairDeck(e,dt){
 const port=defenseStation(),gap=dist(e.pos,port.pos);
 if(gap>port.r+125){steerPatrol(e,port.pos,116,dt);return}
 delete e.returnRole;e.mission=false;e.routeDestination=port.id;
 startNpcPortVisit(e,port);
}
const reliefReportCalls=new Set(['safe','losses','sign','civil','transferFull','transferLoss','transferEscort','gate']);
function holdLateReport(d,s,dt){
 if(!d.rosterCleared)return false;
 const active=world.some(e=>!e.dead&&e.defenseFoe&&e.bombRun);
 if(d.bombers&&!active){
  if(d.heldCalls){s.calls.push(...d.heldCalls);delete d.heldCalls}
  return false;
 }
 // Older saves may already have an unspoken report in the radio queue.
 // Preserve it without moving the bomber warning behind the settlement.
 if(!d.heldCalls&&s.calls.some(key=>reliefReportCalls.has(key))){
  d.heldCalls=s.calls.filter(key=>reliefReportCalls.has(key));
  s.calls=s.calls.filter(key=>!reliefReportCalls.has(key));
 }
 d.flagAge=(d.flagAge||0)+dt;
 if(!d.bombers&&d.flagAge>=paleBomberAt){
  d.bombers=true;buildDefenseBombers(d,true);defenseCall('bomberFlight');save();
 }
 return true;
}
function updateDefense(dt){
 const d=defenseState(),s=sunwardFlight();d.age+=dt;
 if(d.commandLoss){
  playFlightOrders(d.commandLoss,defenseCalls,defenseSeconds);
  if(!d.commandLoss.calls.length)restartDefense(d.commandLoss.name+' lost');
  return;
 }
 const standingDown=step().kind==='standDown';
 const pending=standingDown&&s.squadron&&holdLateReport(d,s,dt);
 const capitalLost=standingDown&&(d.lost.includes('guard')||s.lost.some(x=>x.startsWith('cruiser')));
 const escortLost=standingDown&&s.lost.some(x=>x.startsWith('screen'));
 const casualties=capitalLost||escortLost;
 // Also correct old queues saved between clearance and transmission.
 if(s.squadron&&escortLost&&!capitalLost&&d.reportOrdered&&s.calls.length){
  for(let i=0;i<s.calls.length;i++){
   if(s.calls[i]==='safe')s.calls[i]='losses';
   if(s.calls[i]==='transferFull')s.calls[i]='transferEscort';
  }
 }
 if(s.squadron){
  const lead=returnShip('cruiser0');
  if(s.squadron.stationAssault&&step().kind==='stationDefense'&&lead)updateStriderDispatch(s,lead,dt);
  else{
   if(step().kind==='stationDefense')striderIceCall(s,lead);
   shortcutRadio(s,dt);
  }
 }
 if(standingDown){
  if(pending)return;
  if(s.squadron){
   if(!d.reportOrdered){
    d.reportOrdered=true;s.calls.push(casualties?'losses':'safe',p.striderReply==='duty'?'sign':'civil');
    if(p.mission.advancePaid===3000&&!p.mission.legacyReward)s.calls.push(capitalLost?'transferLoss':casualties?'transferEscort':'transferFull');
    s.calls.push('gate');save();
   }
  }else{
   const lines=[[1,casualties?'losses':'safe'],[12,p.striderReply==='duty'?'sign':'civil'],[23,'gate']];
   if(d.heard<lines.length&&d.age>=lines[d.heard][0]){defenseCall(lines[d.heard++][1]);save()}
  }
  if(s.squadron?!s.air&&!s.calls.length:d.age>=35){
   const port=defenseStation(),kade=returnShip('kade');
   if(s.squadron)releaseRepairShips(d);
   else for(const e of world.filter(q=>(q.defenseRole||q.returnRole)&&!q.dead)){
    delete e.defenseRole;delete e.returnRole;e.mission=false;e.routeDestination=port.id;
    if(e.capital){e.reliefWatch=180;e.vel=[0,0,0]}
    if(e===kade&&dist(e.pos,port.pos)<port.r+240)startNpcPortVisit(e,port);
   }
   p.reliefSurvivors=['cruiser0','cruiser1','cruiser2'].filter(role=>!s.lost.includes(role));
   p.researchRescue=casualties?'casualties':'all hulls';log('Pale Reach relief · '+(casualties?'Rescue cutters are searching for the missing crews.':'The three cruisers and the Undaunted survived.'));
   const queued=flight.berthQueued;flight.berthQueued=false;progressStage();
   if(queued){maneuver('dock',port);save()}
  }
  return;
 }
 const fleet=s.squadron,flag=returnShip('cruiser0');
 const marks=fleet&&paleBattleMarks(d);
 if(fleet&&(!fleet.stationAssault||s.phase==='relief')&&partialPaleChart()&&!fleet.pilotAhead&&dist(flight.pos,defenseStation().pos)<=5000)fleet.pilotAhead=true;
 if(marks&&!marks.player&&dist(flight.pos,defenseStation().pos)<=3000){
  marks.player=marks.gunboats=marks.screen=true;
  if(d.phase==='battle')objectiveId=defenseTarget()?.id??null;
 }
 if(fleet&&!d.flagOnScene&&flag&&(!fleet.stationAssault||s.phase==='relief')&&dist(flag.pos,defenseStation().pos)<=3000){d.flagOnScene=true;d.flagAge=0}
 // Release only the mission waypoint. A pilot may be tracking a different
 // fighter or still flying on the flagship's wing.
 if(d.phase==='battle'&&flag&&objectiveId===flag.id&&!earlyGreyfinMeeting(s))objectiveId=defenseTarget()?.id??null;
 if(d.phase==='inbound'){
  if(!d.flagOnScene&&dist(flight.pos,defenseStation().pos)>(fleet?3000:1200))return;
  d.phase='battle';d.age=0;rememberReturnShips();d.entryWing=JSON.stringify(s);
  if(fleet&&!d.entryPilot){
   saveDefense();d.entryPilot=shortcutCheckpoint();d.entryGuard=d.ships.guard?JSON.parse(JSON.stringify(d.ships.guard)):null;d.entryHull=d.hull;
   if(fleet.stationAssault)d.entryAttackers=paleApproachSnapshot();
  }
  buildDefense();if(!fleet||d.flagOnScene){defenseCall('entry');d.engageCall=true}
  objectiveId=defenseTarget()?.id??(marks&&!marks.player?defenseStation().id:null);
  if(!fleet)focusId=objectiveId;save();
 }else{
  if(fleet&&d.flagOnScene){
   d.flagAge+=dt;
   if(!d.engageCall){d.engageCall=true;defenseCall('entry');save()}
  }
  const battleAge=fleet?(d.flagAge||0):d.age;
  if(d.heard===0&&battleAge>=10){d.heard++;if(!d.lost.includes('guard'))defenseCall('guard')}
  if(d.heard===1&&battleAge>=(fleet?45:21)){d.heard++;if(marks){marks.screen=false;if(obj()?.defenseFoe)objectiveId=defenseTarget()?.id??null}defenseCall('guns')}
  if(!d.rosterCleared&&!d.bombers&&battleAge>=(fleet?paleBomberAt:46)){d.bombers=true;buildDefense();defenseCall(paleBomberCount(d,!!fleet)===3?'bomberFlight':'bombers');objectiveId=defenseTarget()?.id??null;save()}
  // An older save can contain an already emptied bomber roster with a round still in flight.
  if(d.rosterCleared||d.bombers&&!defenseHostiles().length&&(fleet?d.flagOnScene:!d.torpedoes.length)){
   if(fleet)d.repairOrder={members:['cruiser0','cruiser1','cruiser2'].filter(returnShip),arrived:false};
   d.phase='secured';d.age=0;d.heard=0;saveDefense();rememberReturnShips();progressStage();
  }
 }
}
function defenseOrders(){
 const d=defenseState();
 if(d.commandLoss)return [d.commandLoss.name+' lost.','Monitor the relief channel.'];
 if(step().kind==='standDown'){
  if(d.rosterCleared&&!d.bombers)return ['Cover the cruisers at the repair anchorage.','Watch the far scope while the rescue crews check in.'];
  const wave=d.rosterCleared&&d.bombers?defenseHostiles().filter(e=>e.bombRun):[];
  const incoming=wave.filter(e=>!d.breakaways?.[e.defenseRole]).length;
  if(incoming)return [incoming===1?'One bomber still closing on the fleet.':incoming+' bombers closing on the fleet.',
   'Optional · cover the cruisers. Nearest hostile (R) → Track (F2).'];
  if(wave.length)return ['The bombers are withdrawing.','Optional · intercept them or hold near Greyfin.'];
  return ['Hold for the damage report.','Listen to the rescue crews. No key needed.'];
 }
 if(earlyGreyfinMeeting())return returnOrders();
 if(d.phase==='inbound')return ['Answer the Pale Reach distress call.',sunwardFlight().squadron?'Objective (N) → Go To (F2) · Fly within 3 km of the station.':'Objective (N) → Go To (F2) · Fly within 1.2 km of the station.'];
 const foes=defenseHostiles(),bombers=foes.filter(e=>e.bombRun).length,s=p.mission.sunwardFlight;
 const armor=d.hull>0?'Outer armor '+Math.ceil(d.hull/1200*100)+'%':'Outer armor gone · pressure hull intact';
 const condition=s?.squadron?.stationAssault?armor:'Pressure hull '+Math.ceil(d.hull/900*100)+'%';
 if(d.marks?.player&&foes.length&&!foes.some(paleBattleMarked)){
  return ['Clear the remaining '+(foes.length===1?'fighter.':foes.length+' fighters.'),
   'Objective (N) → Track (F2) · '+condition];
 }
 return [bombers?'Intercept the torpedo bombers.':'Protect the station and its defenders.',
 condition+' · '+foes.length+' hostile · '+d.torpedoes.length+' torpedoes in flight'];
}
