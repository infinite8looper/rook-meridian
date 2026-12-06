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

test('a launched torpedo survives the loss of the two ships and an intercepted round permits a fresh carrier',()=>{
 const run=foundryStrike();
 run(`r.runJoined=true;s.runTime=8;
  for(let i=0;i<700&&!bolts.some(b=>b.depotTorpedo);i++)updateDepotAssault(.05);
  const shot=bolts.find(b=>b.depotTorpedo);carrier.shield=0;shootTube(1405*.15);
  damageEscort(lead,1e5,1e5,'laser',true);updateDepotAssault(.05);
  const unchanged=depotRallyShip(3)===carrier&&carrier.torpedoStock===1;
  damageEscort(carrier,1e5,1e5,'laser',true);reload();updateDepotAssault(.05);
  const restored=bolts.find(b=>b.depotTorpedo),held=!depotRallyShip(2)&&!depotRallyShip(3);
  restored.age=restored.ttl;updateDepotAssault(.05);const replacement=depotRallyShip(3);`);
 assert.ok(run('shot.missileIndex===depotTorpedoIndex&&unchanged&&held'));
 assert.ok(run('replacement.torpedoStock===2&&!replacement.fittingHealth?.depotTube&&!r.runJoined'));
 assert.equal(run('depotRallyShip(2)'),undefined);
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
