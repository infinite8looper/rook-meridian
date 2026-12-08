import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function battle(){
 const {run}=game();
 run(`p=newPilot('free');p.system='Omicron Gamma';spawnLocal();enterFlight();
 const ring=()=>laneRoutePort('Crete');let e=ring();const mounts=builtGateGunMounts(e,true);
 const pilotInLobe=(m,pitch=.35,distance=460)=>{
  const pose=builtGateGunPose(e,m),level=V.add(V.mul(pose.base[0],Math.sin(-.5)),V.mul(pose.base[2],Math.cos(-.5)));
  const axis=V.add(V.mul(level,Math.cos(pitch)),V.mul(pose.base[1],Math.sin(pitch)));
  flight.pos=V.add(pose.pivot,V.mul(axis,distance));flight.vel=[0,0,0];flight.throttle=flight.speed=0;
 };
 const physicalHit=(m,damage)=>{
  const q=builtGateGunPose(e,m),from=V.add(q.muzzle,V.mul(q.axis,10)),to=V.sub(q.muzzle,V.mul(q.axis,2));
  const bolt={who:'player',damage,shieldDamage:0};
  const hit=projectileImpact(bolt,from,to);if(hit?.mount!==m)throw Error('Missing physical case '+m.key);
  resolveProjectileContact(bolt,hit);
 };Math.random=()=>.5;`);
 return run;
}

test('the four source seats have distinct supported cases, limited inner traversal and a clear firing lobe with either door state',()=>{
 const run=battle();run(`const actual=[];
 for(const fraction of [0,1]){
  if(fraction){reservePlanetRing(e,60,0);reservePlanetRing(e,60,1);worldClock+=4}
  p.rep.Corsairs=-60;
  for(const m of mounts){
   e.gateGunState={};pilotInLobe(m);bolts=[];
   const q=builtGateGunPose(e,m);
   physicalHit(m,.1);
   for(let i=0;i<200&&!bolts.some(b=>b.mount===m.key);i++)updateBuiltGateGuns(e,.03);
   const b=bolts.find(b=>b.mount===m.key),z=builtGateGunPose(e,m);
   const yawFits=!!builtGateGunBearing(m,V.add(V.mul(q.base[2],-.98),V.mul(q.base[1],.17)),q.base);
   actual.push([m.key,!!b,b&&dist(b.pos,z.muzzle)<1e-8,b?.gunSpec.munitionHull,b?.gunSpec.hitPoints,b?.ttl,yawFits]);
  }
 }`);
 const rows=JSON.parse(run('JSON.stringify(actual)'));
 for(const [i,r] of rows.entries())assert.deepEqual(r,['t'+(i%4),true,true,263.5,23076,1.2,i%4<2]);
});

test('real scan, case strikes and incoming rounds survive Continue; neutral fire leaves political standing intact',()=>{
 const run=battle();run(`p.rep.Corsairs=-59;const m=mounts[0];pilotInLobe(m);focusId=e.id;scanTarget();e.trackedGun=m.key;
 physicalHit(m,52);for(let i=0;i<120;i++)updateBuiltGateGuns(e,.03);
 const quiet=e.scanned&&bolts.every(b=>!b.builtGateSource)&&p.rep.Corsairs===-59&&!isHostile(e);
 p.rep.Corsairs=-60;const trackedAim=aimSolution(e);delete e.trackedGun;
 const wholeAim=dist(aimSolution(e),e.ringBattery.origin)<1e-8&&dist(trackedAim,e.ringBattery.origin)>100;e.trackedGun=m.key;let b;
 for(let i=0;i<500&&!b;i++){updateFlight(.01);b=bolts.find(q=>q.builtGateSource===e.ringBattery.id)}
 const fields=q=>JSON.stringify([q.pos,q.vel,q.age,q.ttl,q.mount,q.gateGunTarget]);
 const old=fields(b),state=JSON.stringify(e.gateGunState);
 save();startPilot('free');e=ring();const restored=bolts.find(q=>q.builtGateSource===e.ringBattery.id);
 const same=restored&&fields(restored)===old&&restored.source===e.id&&restored.gunSpec===m.spec&&JSON.stringify(e.gateGunState)===state;
 const exact=e.fittingHealth.t0===npcFittingStrength(m)-52&&e.trackedGun==='t0'&&e.scanned;
 physicalHit(m,npcFittingStrength(m));
 const item=p.notebook[JSON.stringify(['planet',[p.system,e.name]])];
 const scanned=item.ringGunScan.join(',')==='0,100,100,100'&&schematicMounts(e).length===4&&!e.trackedGun;
 arrive('Omicron Theta');arrive('Omicron Gamma');e=ring();`);
 assert.ok(run('quiet&&same&&exact&&scanned&&wholeAim'));
 assert.ok(run('e.scanned&&e.scanReport.weapons[0].condition===0&&npcWeaponMounts(e).length===3'));
});

test('scanner and blast ranges use the ring frame; the earlier single berth has no turrets',()=>{
 const run=battle();run(`p.rep.Corsairs=0;
 const m=mounts[3],shape=guidedFittingSpheres(e,e.pos).get(m);
 areaBlastObjects({shot:{damage:15,who:'player'},radius:10,center:shape.center},[e]);
 const physical=e.fittingHealth.t3===npcFittingStrength(m)-15&&Object.keys(e.fittingHealth).length===1;
 flight.pos=V.add(e.pos,[0,-e.r-120,0]);const otherSide=canScanShip(e);
 delete p.planetRingSurvey;spawnLocal(true);e=ring();`);
 assert.ok(run('physical&&!otherSide&&!e.ringBattery&&!armedDockSolar(e)&&!hasShipManifest(e)'));
});
