import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function foundryStrike(){
 const {run}=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();
  p.mission={source:'story',index:0,step:12,n:0,system:p.system,foundryRevision:5};buildStage(false);
  let s=p.mission.assault,r=s.rally;const center=patrolAnchor(step());
  flight.pos=obj().pos.slice();r.heard=3;r.age=36;updateDepotAssault(.01);r.wings.scoutBreak=true;updateDepotAssault(.01);
  flight.pos=V.add(center,[0,0,-800]);updateDepotAssault(.01);
  for(const slot of [0,1])hurt(world.find(e=>e.depotSlot===slot),1e6);
  updateDepotAssault(.01);updateDepotAssault(7.01);
  let carrier=depotRallyShip(3),lead=depotRallyShip(2);const hull=carrier.health;
  function shootTube(damage,beam=false){
   const rack=depotTorpedoRack(carrier),axis=V.mul(rack.basis[1],-1);
   const start=V.sub(rack.pos,V.mul(axis,40)),end=V.add(rack.pos,V.mul(axis,4));
   if(beam){fireBeam(start,axis,{...U.guns.find(g=>g.beam),damage},0);return}
   const shot={who:'player',damage,weaponKind:'laser',ttl:1},hit=projectileImpact(shot,start,end);
   applyProjectileImpact(shot,hit);return hit;
  }
  function reload(){
   save();startPilot('classic');s=p.mission.assault;r=s.rally;carrier=depotRallyShip(3);lead=depotRallyShip(2);
  }`);
 return run;
}

test('Kiln Two exposes its single fitted Starkiller and Lead can finish a disarmed approach with a physical gun hit',()=>{
 const run=foundryStrike();
 run(`flight.pos=V.add(carrier.pos,[0,20,30]);const shieldContact=shootTube(1);carrier.shield=0;scanShip(carrier);
  const fitting=schematicMounts(carrier).find(m=>m.key==='depotTube'),magazine=carrier.scanReport.magazines;
  doAction('trackgun:'+carrier.id+':depotTube');
  const aim=aimSolution(carrier,600,flight.pos,true),ray=shootTube(100);
  reload();`);
 assert.equal(run('shieldContact.entity.depotTube&&!shieldContact.mount'),true);
 assert.match(run('magazine'),/^2 × /);
 assert.equal(run('fitting.name'),run('U.secondaries[depotTorpedoIndex].name'));
 assert.equal(run("dist(aim,fitting.anchor)"),0);
 assert.equal(run('ray.mount.key'),'depotTube');
 assert.equal(run('carrier.health'),run('hull'));
 assert.equal(run('carrier.fittingHealth.depotTube'),1405*.15-100);
 run(`shootTube(carrier.fittingHealth.depotTube+3,true);
  r.runJoined=true;s.runTime=8;updateDepotAssault(.05);reload();
  const deadline=r.gunRunUntil;const realHits=[];
  const coreHit=strikeDepot;strikeDepot=(depot,bolt)=>{realHits.push(bolt);return coreHit(depot,bolt)};
  for(let i=0;i<1500&&r.impactAt==null;i++){
   simTime+=.05;advanceNpcWeapons(lead,.05);updateDepotAssault(.05);for(const bolt of bolts)updateProjectile(bolt,.05);bolts=bolts.filter(b=>b.age<b.ttl);
  }`);
 assert.equal(run('carrier.health'),run('hull')-3);
 assert.equal(run('carrier.torpedoStock'),2);
 assert.ok(run('deadline>0&&r.gunRunUntil===deadline&&r.impactAt!=null'));
 assert.ok(run('realHits.some(b=>b.source===lead.id&&Number.isInteger(b.weaponIndex)&&!b.depotTorpedo)'));
});

test('losing both ships immediately reforms Kiln wing at the pilot’s current bearings while its old torpedo continues',()=>{
 const run=foundryStrike();
 run(`r.runJoined=true;s.runTime=8;
  for(let i=0;i<700&&!bolts.some(b=>b.depotTorpedo);i++)updateDepotAssault(.05);
  const shot=bolts.find(b=>b.depotTorpedo);carrier.shield=0;shootTube(1405*.15);
  damageEscort(lead,1e5,1e5,'laser',true);updateDepotAssault(.05);
  const unchanged=depotRallyShip(3)===carrier&&carrier.torpedoStock===1;
  flight.pos=V.add(center,[1000,100,1000]);flight.yaw=1;flight.pitch=.12;flight.roll=.3;
  const spawn=depotContactOrigins([[180,2000],[185,2200]]);
  damageEscort(carrier,1e5,1e5,'laser',true);
  const first=[2,3].map((slot,i)=>dist(depotRallyShip(slot).pos,spawn[i])),oldPos=shot.pos.slice();
  reload();const restored=bolts.find(b=>b.depotTorpedo);
  const distinct=restored.source==null&&dist(restored.pos,oldPos)===0&&restored.victim===world.find(e=>e.depot&&!e.dead).id;
  const fresh=carrier.health===240&&lead.health===240&&carrier.torpedoStock===2;
  updateDepotAssault(.05);const forming=carrier.slotLeader===lead.id;
  const leadPos=lead.pos.slice();flight.pos=V.add(flight.pos,[0,0,3000]);
  damageEscort(carrier,1e5,1e5,'laser',true);updateDepotAssault(.05);
  const survivor=depotRallyShip(2)===lead&&!depotRallyShip(3)&&dist(lead.pos,leadPos)<25;
  damageEscort(lead,1e5,1e5,'laser',true);const count=world.filter(e=>e.bomber!=null&&!e.dead).length;`);
 assert.ok(run('shot.missileIndex===depotTorpedoIndex&&unchanged&&distinct&&fresh&&forming&&survivor'));
 assert.ok(run('first.every(error=>error<1e-8)'));
 assert.equal(run('count'),2);
 assert.equal(run('r.wings.support.sortie'),2);
});

test('Kiln group replacement stops when the depot’s three-second fuse trigger fires',()=>{
 for(const [elapsed,active] of [[2.99,true],[3,false]]){
  const run=foundryStrike();
  run(`r.impactAt=r.age;r.age+=${elapsed};damageEscort(lead,1e5,1e5,'laser',true);
   damageEscort(carrier,1e5,1e5,'laser',true);reload();updateDepotAssault(.02);`);
  assert.equal(run('!!depotRallyShip(3)&&!!depotRallyShip(2)'),active);
 }
});

test('an unsuccessful saved gun pass restores Kiln Two alone at the end of the attack orbit',()=>{
 const run=foundryStrike();
 run(`carrier.shield=0;shootTube(1405*.15);r.runJoined=true;s.runTime=8;
  lead.health=219;s.bomberHull[0]=219;updateDepotAssault(.05);
  r.age=r.gunRunUntil-.2;reload();updateDepotAssault(.1);const old=depotRallyShip(3);
  updateDepotAssault(.2);const fresh=depotRallyShip(3);`);
 assert.ok(run('old===carrier&&fresh!==old&&fresh.torpedoStock===2&&fresh.fittingHealth?.depotTube!==0'));
 assert.equal(run('depotRallyShip(2).health'),219);
 assert.equal(run('r.runJoined'),false);
});


test('replacement orders bring both Kiln ships into an actual release and direct Slate Lead to the depot',()=>{
 const run=foundryStrike();
 run(`flight.pos=V.add(center,[0,0,-5400]);flight.yaw=.3;flight.pitch=flight.roll=0;
  damageEscort(lead,1e5,1e5,'laser',true);damageEscort(carrier,1e5,1e5,'laser',true);
  carrier=depotRallyShip(3);lead=depotRallyShip(2);
  for(let i=0;i<2400&&!bolts.some(b=>b.depotTorpedo);i++)updateDepotAssault(.1);
  const fish=bolts.find(b=>b.depotTorpedo),slate=depotRallyShip(0);`);
 assert.ok(run('fish?.source===carrier.id&&fish.kilnSortie===1&&carrier.torpedoStock===1'));
 assert.ok(run('r.wings.support.slateOnStation&&dist(slate.pos,center)<=1050'));
});

test('a surveyed save with both old loss records restores its group once, and an older layout keeps its own retry',()=>{
 const run=foundryStrike();
 run(`r.ships.wing2={lost:true};r.ships.wing3={lost:true};s.bomberHull=[0,0];carrier.dead=lead.dead=true;
  delete r.wings.support.sortie;reload();updateDepotAssault(.01);reload();updateDepotAssault(.01);
  const repaired=world.filter(e=>e.bomber!=null&&!e.dead).length===2&&r.wings.support.sortie===1;
  delete r.wings;const legacy=replaceLostKilnWing(s);`);
 assert.equal(run('repaired'),true);
 assert.equal(run('legacy'),false);
});

test('Kiln Two’s first torpedo triggers the depot on its normal oblique approach',()=>{
 const run=foundryStrike();
 run(`r.runJoined=true;s.runTime=8;const fired=[],onStrike=strikeDepot;
  strikeDepot=(depot,bolt)=>{fired.push({depot,bolt});return onStrike(depot,bolt)};
  for(let i=0;i<1300&&r.impactAt==null;i++){
   simTime+=.05;advanceNpcWeapons(lead,.05);updateDepotAssault(.05);
   for(const bolt of bolts)updateProjectile(bolt,.05);bolts=bolts.filter(b=>b.age<b.ttl);
  }`);
 assert.ok(run('r.impactAt!=null&&fired.length===1&&carrier.torpedoStock===1'));
 assert.ok(run('fired[0].depot.depot&&fired[0].bolt.depotTorpedo&&fired[0].bolt.source===carrier.id&&fired[0].bolt.victim===fired[0].depot.id'));
});

test('a nearby canister intercepts a Kiln Two torpedo without triggering the depot objective',()=>{
 const run=foundryStrike();
 run(`r.runJoined=true;s.runTime=8;
  for(let i=0;i<700&&!bolts.some(b=>b.depotTorpedo);i++)updateDepotAssault(.05);
  const round=bolts.find(b=>b.depotTorpedo),axis=V.unit(round.vel);
  const final=V.add(round.pos,V.mul(round.vel,round.ttl)),aligned=projectileImpact(round,round.pos,final);
  if(!aligned?.entity?.depot)throw Error('Expected an unobstructed approach to the depot');
  const can=add('salvage','Water canister',V.sub(aligned.point,V.mul(axis,2)),{good:'Water',r:2,scale:2,amount:1});
  const blocked=projectileImpact(round,round.pos,final);
  for(let i=0;i<200&&round.age<round.ttl;i++)updateProjectile(round,.05);`);
 assert.ok(run('blocked.entity===can&&can.dead&&round.age===round.ttl'));
 assert.ok(run('dist(round.pos,aligned.point)<U.secondaries[round.missileIndex].blast&&r.impactAt==null&&!s.destroyed'));
});
