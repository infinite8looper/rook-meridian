import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function convoy(step,route){
 const {run}=game({startFree:false});
 run(`mountViewer=renderPortVista=()=>{};Math.random=seeded('Tin Kettle');
 p=newPilot('classic');p.chapter=9;p.brassSpireSurvey=p.veilSurvey=p.forgeSurvey=1;
 p.system=${step}===5?'New Berlin':'Frankfurt';p.port=null;
 p.mission={source:'story',index:9,step:${step},n:0,system:p.system,kesselRevision:2};
 spawnLocal();enterFlight();
 const s=expeditionState(),m=expeditionShip('marta');
 s.route=${route};s.phase='lane';
 const entry=kesselLane(),exit=getE(entry.mate),axis=V.unit(V.sub(exit.pos,entry.pos)),right=V.cross([0,1,0],axis);
 const yaw=Math.atan2(axis[0],axis[2]),spot=d=>V.add(entry.pos,V.mul(axis,d));
 // Sampled from the relay 40 approach. Marta leads on the right while
 // the fighter couples from the near face of the ring.
 Object.assign(flight,{pos:spot(-55),vel:V.mul(axis,150),yaw,pitch:0,roll:0,direction:V.basis(yaw)});
 Object.assign(m,{pos:V.add(spot(52),V.add(V.mul(right,68),[0,25,0])),vel:V.mul(axis,-12),yaw,pitch:0,roll:0});
 function board(dt){
  transitStart(entry);updatePlayerLane(dt);moveExpedition(m,dt);
 }
 function ride(dt){
  let gap=Infinity;
  for(let i=0;transit&&i*dt<35;i++){
   const before=flight.pos,prev=m.pos;
   updatePlayerLane(dt);moveExpedition(m,dt);
   gap=Math.min(gap,segmentGap(V.add(before,V.sub(m.pos,prev)),flight.pos,m.pos));
   for(const id of entry.gridRings){
    const ring=getE(id);
    if(segmentGap(prev,m.pos,ring.pos)>75)continue;
    const sweep=fittedShipSweep(prev,m.pos,part=>visitVesselSolids(m,part));
    if(transitPilotContact(ring,sweep))throw Error('Tin Kettle strikes '+ring.name);
   }
  }
  return {gap,released:!transit&&!m.npcLane};
 }`);
 return run;
}

for(const [step,route,hz] of [[5,0,12],[6,0,20],[6,1,60]]){
 test('Tin Kettle clears the fighter and each relay through '+(step===5?'inspection':'freight lane '+(route+1))+' at '+hz+' Hz',()=>{
  const run=convoy(step,route);
  run(`const dt=1/${hz};board(dt)`);
  assert.ok(run('Math.abs(m.npcLane.gridRide.capture.duration+transit.age-transit.gridRide.capture.duration)<1e-6'));
  const result=run('ride(dt)');
  assert.ok(result.released&&result.gap>65,JSON.stringify(result));
 });
}

test('older shared-lane saves keep the current pose and resume on separate tracks exactly once',()=>{
 for(const [age,dt] of [[.33,1/12],[5,1/12],[5,1/60]]){
  const run=convoy(5,0);
  run(`const dt=${dt},old=npcLaneFromEntry(m,entry,exit);
   board(dt);
   Object.assign(old,escortLaneMarker(entry),{age:${age},exitIndex:exit.gridIndex});
   transit.age=old.age+dt;
   s.transit={...escortLaneMarker(entry),motion:transit};
   Object.assign(flight,gridLanePose(transit.gridRide,transit.age));
   Object.assign(m,npcLanePose(old,old.age));
   restoreEscortLane(m,old);
   const pose=npcLanePose(m.npcLane,m.npcLane.age);
   const saved={...m.npcLane,...escortLaneMarker(entry),exitIndex:exit.gridIndex};
   restoreEscortLane(m,JSON.parse(JSON.stringify(saved)))`);
  assert.ok(run('dist(pose.pos,m.pos)<1e-6&&dist(pose.vel,m.vel)<1e-6'));
  assert.ok(run('dist(saved.end,m.npcLane.end)<1e-6&&saved.duration===m.npcLane.duration'));
  const {gap,released}=run('ride(dt)');
  assert.ok(gap>15&&released,JSON.stringify({age,dt,gap,released}));
 }
});

test('opposing regional traffic passes both ships at full lane speed without striking either ship or a relay',()=>{
 const run=convoy(6,0);
 const result=run(`(()=>{
  const civilian=add('traffic','Civilian flight Three',exit.pos.slice(),{regionalSlot:1,model:2,scale:2.8,r:6,yaw:yaw+Math.PI});
  startNpcLane(civilian,exit,entry);
  const lane=civilian.npcLane,dt=1/12,duration=lane.duration;
  lane.age=1.9;Object.assign(civilian,npcLanePose(lane,lane.age));
  const before=civilian.pos;
  board(dt);updateNpcLane(civilian,dt);
  const first=dist(civilian.pos,before);
  let gap=Infinity,hits=0,crossed=false;
  while(civilian.npcLane&&transit){
   const f0=flight.pos,m0=m.pos,c0=civilian.pos;
   updatePlayerLane(dt);moveExpedition(m,dt);updateNpcLane(civilian,dt);
   const delta=V.sub(civilian.pos,c0);
   gap=Math.min(gap,segmentGap(V.add(f0,delta),flight.pos,civilian.pos));
   if(movingVesselHit(civilian,f0,flight.pos,delta)||movingVesselHit(civilian,m0,m.pos,delta,m))hits++;
   if(V.dot(V.sub(civilian.pos,flight.pos),axis)<0)crossed=true;
   for(const id of entry.gridRings){
    const ring=getE(id);
    if(segmentGap(c0,civilian.pos,ring.pos)>75)continue;
    const sweep=fittedShipSweep(c0,civilian.pos,part=>visitVesselSolids(civilian,part));
    if(transitPilotContact(ring,sweep))throw Error('traffic strikes '+ring.name);
   }
  }
  return {gap,hits,crossed,first,release:!!transit&&lane.age===duration&&dist(civilian.pos,lane.end)<.01};
 })()`);
 assert.ok(result.first>0&&result.first<210&&result.crossed&&result.release,JSON.stringify(result));
 assert.ok(result.gap>11.9&&result.hits===0,JSON.stringify(result));
});

test('the passing rule leaves unrelated traffic, formation leaders and twin bores alone',()=>{
 const run=convoy(6,0);
 run(`const ship3=add('traffic','Civilian flight Three',exit.pos.slice(),{regionalSlot:1,model:2,scale:2.8,r:6});
 const lane3=npcLaneFromEntry(ship3,exit,entry);
 separateLaneTraffic(ship3,exit,lane3);`);
 assert.equal(run('!!lane3.spread'),false);
 run(`board(.05);
  separateLaneTraffic(ship3,{...exit,id:-1},lane3);
  separateLaneTraffic(ship3,{...exit,texasRing:3},lane3);
  separateLaneTraffic({...ship3,mission:true},exit,lane3);
  transit.formation=ship3.id;separateLaneTraffic(ship3,exit,lane3)`);
 assert.equal(run('!!lane3.spread'),false);
});

test('a large freighter clears automatic and hand-flown approaches before the pilot couples',()=>{
 const run=convoy(6,0);
 run(`const startVel=flight.vel,startM=m.pos,velM=m.vel;
 function lateApproach(pilot,freighter,remaining,dt,manual){
  p.ship=U.ships.findIndex(h=>h.name===pilot);
  const model=U.ships.findIndex(h=>h.name===freighter);
  if(p.ship<0||model<0)throw Error('Missing transport hull');
  const npc=add('traffic',freighter,exit.pos.slice(),{model,regionalSlot:1,scale:4.8,r:10,yaw:yaw+Math.PI});
  fitRegionalFighter(npc,U.ships[model],5,1);
  const lane=npc.npcLane=npcLaneFromEntry(npc,exit,entry);
  lane.age=lane.duration-remaining-1;Object.assign(npc,npcLanePose(lane,lane.age));
  transit=null;Object.assign(m,{pos:startM,vel:velM,npcLane:null});
  Object.assign(flight,{pos:spot(-205),vel:startVel,yaw,pitch:0,roll:0,direction:V.basis(yaw),auto:manual?null:entry.id,autoMode:manual?null:'dock'});
  let gap=Infinity,hits=0;
  // One second on final. Keep checking the actual fitted hulls through
  // the transfer of control from the docking approach to the relay.
  for(let i=-Math.round(1/dt);i<Math.round(2/dt);i++){
   const from=flight.pos,previous=npc.pos;
   if(i<0)flight.pos=spot(-55+150*(i+1)*dt);
   else if(i===0)board(dt);
   else updatePlayerLane(dt);
   if(npc.npcLane)updateNpcLane(npc,dt);
   else npc.pos=V.add(npc.pos,V.mul(npc.vel,dt));
   const shift=V.sub(npc.pos,previous);
   gap=Math.min(gap,segmentGap(V.add(from,shift),flight.pos,npc.pos));
   if(movingVesselHit(npc,from,flight.pos,shift))hits++;
  }
  npc.dead=true;
  return {gap,hits,riding:transit?.e===entry};
 }`);
 for(const [pilot,freighter] of [['Sounder','Briar Expedition'],['Glasswing','Tempest Expedition']]){
  for(const manual of [false,true])for(const hz of [12,60])for(const remaining of [.05,.15,.35,.7]){
   const result=run(`lateApproach('${pilot}','${freighter}',${remaining},1/${hz},${manual})`);
   assert.ok(result.riding&&result.hits===0&&result.gap>10,JSON.stringify({pilot,freighter,manual,hz,remaining,...result}));
  }
 }
});
