import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function hail(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:3,system:'Magellan',port:null,wayfarerSurvey:1});
 p.mission={source:'story',index:3,step:4,system:p.system,n:0,departureRevision:2,lanternDeparture:{branch:'after'}};spawnLocal();enterFlight();
 let s=outlawState();flight.pos=outlawShip('kade').pos.slice();updateOutlaw(.1);updateOutlaw(3.01);
 let e=outlawShip('wing1');e.yaw=e.pitch=e.roll=0;e.vel=[0,0,50];flight.yaw=flight.pitch=flight.roll=0;
 const aft=()=>{flight.pos=V.add(e.pos,[0,0,-140]);flight.vel=[0,0,75];e.mineDelay=0;flyWritMine(e,flight,.02)};
 const threat=()=>{e.cmCooldown=0;launchBolt(V.add(e.pos,[0,0,110]),[0,0,-240],{who:'player',lock:e.id,track:1,ttl:5});updateNpcCountermeasures(e,.02)};
 const cold=()=>{save();startPilot('classic');s=outlawState();e=outlawShip('wing1')};
 const strike=(key,damage)=>{const f=npcDispenserFrame(e,key),from=V.add(f.center,V.mul(f.normal,10)),axis=V.mul(f.normal,-1);
 const first=weaponRayContact(from,axis,e,14); if(first?.mount?.key!==key)throw Error('Case hit '+first?.mount?.key+' instead of '+key);
 fireBeam(from,axis,{range:14,damage,shieldDamage:damage,kind:'laser',color:'#fff',beamLife:.1,beamWidth:.1},'test')};`);
 return run;
}

test('physical mine and decoy cases retain separate condition, cargo and live launches across cold saves',()=>{
 const run=hail();
 run(`aft();threat();const mine=world.find(x=>x.mineSpec&&x.ownerId===e.id),flare=world.find(x=>x.flareSpec&&x.ownerEntity===e);
 for(const item of [mine,flare])item.pos=V.add(item.pos,[0,0,-90]);
 const bins=[e.mineStock,e.cmStock],body=e.health;e.shield=0;strike('mine',10);scanShip(e);
 selectTargetFitting(e,targetFittingRows(e).find(m=>m.key==='mine'));const pose=npcDispenserFrame(e,'mine').center;
 const tracked=dist(aimSolution(e,600,flight.pos,true),pose)<1e-8;const partial=e.scanReport.dispensers; cold();
 const wear=e.fittingHealth.mine,sight=e.trackedGun;strike('mine',100);aft();threat();const independent=[e.mineStock,e.cmStock];
 for(const f of world.filter(x=>x.flareSpec&&x.ownerEntity===e))f.pos=V.add(e.pos,[0,0,-100]);
 strike('countermeasure',160);aft();threat();cold();const shapes=[];visitNpcEquipment(e,{mesh:k=>shapes.push(k)});
 flight.pos=V.add(e.pos,[0,0,-140]);scanShip(e);const rows=e.scanReport.dispensers;`);
 assert.ok(run('mine&&flare&&tracked&&bins.join()==="4,19"&&sight==="mine"&&wear===50'));
 assert.ok(run('partial.map(r=>r.condition).join()==="84,100"&&independent.join()==="4,18"&&e.mineStock===4&&e.cmStock===18'));
 assert.ok(run('e.fittingHealth.mine===0&&e.fittingHealth.countermeasure===0&&rows.every(r=>r.condition===0)&&!shapes.some(k=>k.startsWith("dispenser-"))'));
 assert.ok(run('e.health===body&&npcWeaponMounts(e).length===3&&npcLauncherMounts(e).length===1&&e.fittingHealth.shield==null'));
 assert.ok(run('world.some(q=>q.mineSpec&&q.ownerId===e.id)&&world.some(q=>q.flareSpec&&q.ownerEntity===e)'));
});

test('empty magazines leave both shoes installed, cutters have a single dispenser, and protected cases survive without a repair',()=>{
 const run=hail();
 run(`const lead=outlawShip('wing0'),cutter=outlawShip('cutter1');s.ice.sent=true;s.ice.hail=false;lead.shield=0;
 const mine=npcDispenserMounts(lead).find(m=>m.key==='mine');lead.mineStock=lead.cmStock=0;hitNpcFitting(lead,mine,400,null,true);
 const floor=lead.fittingHealth.mine;lead.fittingHealth.mine=.2;hitNpcFitting(lead,mine,400,null,true);const low=lead.fittingHealth.mine;
 s.ice.hail=true;hitNpcFitting(lead,mine,400,null,true);const empty=[];e.mineStock=e.cmStock=0;visitNpcEquipment(e,{mesh:k=>empty.push(k)});`);
 assert.ok(run('floor===.6&&low===.2&&lead.fittingHealth.mine===0&&npcDispenserMounts(cutter).map(m=>m.key).join()==="countermeasure"'));
 assert.ok(run('empty.includes("dispenser-mooring")&&empty.includes("dispenser-spangle")&&npcDispenserMounts({}).length===0'));
});

test('lair equipment follows the briefing, feed attack and return orders without restoring earlier damage',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Beta',port:null,mission:{
  source:'story',index:11,step:1,n:0,system:'Omicron Beta',lairRevision:1,lairChart:1}});
  spawnLocal();enterFlight();const s=lairState(),w=expeditionShip('ward');
  const mount=npcDispenserMounts(w).find(m=>m.key==='countermeasure');
  const strike=()=>{w.shield=0;hitNpcFitting(w,mount,1000,null,true);return w.fittingHealth.countermeasure};
  const inbound=strike();s.plasmaWatch.contactAt=2;s.phase='approach';const briefing=strike();
  s.phase='feeds';const attack=strike();s.plasmaWatch.exitAt=8;const outbound=strike();`);
 assert.deepEqual(Array.from(run('[inbound,briefing,attack,outbound]')),[7.5,7.5,1.5,1.5]);
});

test('the gate timer and Orillion’s moon order keep different player and NPC case protection through both crossings',()=>{
 for(const waited of [false,true]){
  const {run}=game({startFree:false});
  run(`p=newPilot('classic');Object.assign(p,{chapter:12,rank:20,system:'Omicron Minor',port:null,juniperSurvey:1,juniperFerryChart:1,
   mission:{source:'story',index:12,step:5,n:0,system:'Omicron Minor',sortieChart:1,evacRevision:1}});
   stationFerry(p.system);spawnLocal();enterFlight();const actor=expeditionShip;
   const floor=(role,player=true)=>storyFittingFloor(actor(role),player);
   flight.pos=actor('orrel').pos.slice();updateEvacuationFlight(.02);
   updateEvacuationFlight(14.99);const before=[floor('ward'),floor('kade'),floor('sortie0-0')];
   if(${waited})updateEvacuationFlight(.02);
   const gate=evacGate(),depart=floor('ward');finishExpeditionLeg();arrive(gate.destination);
   const moon=[floor('ward'),floor('orrel'),floor('orrel',false)];
   save();startPilot('classic');const coldMoon=[floor('ward'),floor('orrel'),floor('orrel',false)];
   flight.pos=outerLockFix.slice();expeditionState().crossed=true;updateSphereFlight(.02);
   const city=[floor('ward'),floor('orrel'),floor('orrel',false)];`);
  const retained=waited?.1:0;
  assert.deepEqual(Array.from(run('before')),[0,.1,0]);assert.equal(run('depart'),retained);
  assert.deepEqual(Array.from(run('moon')),[retained,0,.1]);assert.deepEqual(Array.from(run('coldMoon')),[retained,0,.1]);
  assert.equal(run('expeditionLeg()'),'sphereCity');assert.deepEqual(Array.from(run('city')),[retained,retained,.1]);
 }
});
