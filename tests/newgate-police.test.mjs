import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function watch(){
 const {run}=game();
 run(`arrive('Manchester');const posts=()=>world.filter(e=>e.newgatePost&&!e.dead), reload=()=>{save();startPilot('free')};
 const face=(e,m,meters)=>{const g=companyGunPose(e,m);flight.pos=V.add(g.center,V.mul(V.unit(V.add(g.axis,g.base[1])),meters));
 flight.vel=[0,0,0];flight.throttle=flight.speed=0};`);
 return run;
}
test('both police posts occupy the two surveyed seats with the ten distinct, hittable Mk II cases',()=>{
 const run=watch();
 assert.deepEqual(JSON.parse(run('JSON.stringify(posts().map(e=>e.pos))')),[[5268,0,27071],[6032,0,27582]]);
 assert.ok(run(`posts().every(e=>{
  face(e,newgateMounts[8],110);focusId=e.id;keyFlight('KeyO',{});
  return e.yaw===-Math.PI/6&&e.pilotLevel===6&&Math.abs(e.maxHealth-350.79168)<1e-8&&e.shield===0&&
  e.scanReport.ship==='Police weapons platform'&&e.scanReport.faction==='Bretonia Police'&&
  e.scanReport.weapons.length===8&&e.scanReport.weapons.every(m=>m.name===newgateCannon.name&&m.range===1099.9799559)&&
  e.scanReport.launchers.length===2&&e.scanReport.launchers.every(m=>m.name===newgateSeeker.name)&&schematicMounts(e).length===10&&
  newgateMounts.every(m=>{const g=companyGunPose(e,m),n=g.base[1],hit=weaponRayContact(V.add(g.center,V.mul(n,8)),V.mul(n,-1),e,9);
   return hit?.mount?.key===m.key&&hit.mount.spec===m.spec;});
 })`));
});
test('an ordinary signed contract leaves the minefield watch destructible and listed with the solars',()=>{
 const run=watch();assert.ok(run(`mountViewer=()=>{};renderPortVista=()=>{};p.port='BPA Newgate';mode='station';lastPortTab='dispatch';
 for(let i=0;i<30&&!terminalJobs().length;i++)p.dispatchRefresh=i;
 doAction('takeposting:0');finishApproach();const e=posts()[0];face(e,newgateMounts[0],140);
 const seen=p.mission?.source==='job'&&bandContacts('Solars').includes(e)&&guidedBlastObjectHandled(e);
 maneuver('formation',e);seen&&flight.auto!==e.id`));
});
test('zero-interval gun bursts and the faster seeker use the original hardest solar profile independently of D6',()=>{
 const run=watch();
 assert.deepEqual(Array.from(run(`const previous=Math.random;Math.random=()=>.5;
 const cannon=companyTiming(posts()[0],newgateMounts[0]),launcher=companyTiming(posts()[0],newgateMounts[8]);
 Math.random=previous;[cannon.period,cannon.burst,cannon.rest,launcher.period,newgateCannon.munitionHull,newgateSeeker.munitionHull,newgateCannon.hitPoints,newgateSeeker.hitPoints]`)),
 [0,1,2,10,158,306,12312,548]);
 assert.ok(run(`const e=posts()[0],m=newgateMounts[0];face(e,m,350);
 const turns=n=>{for(let i=0;i<n;i++)updateCompanyPlatform(e,.05)},rounds=()=>bolts.filter(b=>b.platformSource===e.name);
 p.rep[e.faction]=-59;turns(210);const neutral=rounds().length===0;
 p.rep[e.faction]=-60;turns(240);neutral&&rounds().some(b=>b.gunSpec===newgateCannon)&&rounds().some(b=>b.warhead===newgateSeeker)`));
});
test('a live police seeker and its emitter restore on Continue, with its proper warhead and motor',()=>{
 const run=watch();
 assert.ok(run(`let e=posts()[0];const m=newgateMounts[8];face(e,m,280);e.aggressed=true;
 const shot=()=>bolts.find(b=>b.platformSource===e.name&&b.mount===m.key);
 for(let i=0;i<350&&!shot();i++)updateCompanyPlatform(e,.05);
 const fired=shot();if(fired)updateLocalWorld(.1,flight.pos);
 const prior=fired&&JSON.stringify([fired.age,fired.vel,fired.pos,fired.speed]);
 reload();e=posts()[0];shot()?.warhead===newgateSeeker&&shot().source===e.id&&JSON.stringify([shot().age,shot().vel,shot().pos,shot().speed])===prior`));
});
test('damage to a single seeker case persists independently of hull destruction and the old field save keeps its chart',()=>{
 const run=watch();
 assert.ok(run(`let e=posts()[1];const m=newgateMounts[9],at=companyGunPose(e,m),n=at.base[1];
 const origin=V.add(at.center,V.mul(n,6)),end=V.sub(at.center,n),round={pos:origin,vel:V.mul(n,-1000),who:'player',damage:82.2,shieldDamage:0,ttl:1,age:0};
 const contact=projectileImpact(round,origin,end);resolveProjectileContact(round,contact);
 const original=e.health;reload();e=posts()[1];e.health===original&&e.fittingHealth[m.key]===0&&npcLauncherMounts(e).length===1`));
 assert.ok(run(`hurt(e,9999,0,'laser',true);reload();posts().length===1&&!p.newgatePolice[e.name].health&&p.newgatePolice[e.name].down`));
 assert.ok(run(`delete p.newgatePostSurvey;save();startPilot('free');const same=posts().length===0&&chartedNewgate();
 arrive('Leeds');arrive('Manchester');same&&posts().length===1`));
});
