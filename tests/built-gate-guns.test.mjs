import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function pilot(system='Frankfurt',destination='New Berlin'){
 const {run}=game();run(`p=newPilot('free');arrive(${JSON.stringify(system)});
 const findPort=()=>world.find(e=>e.kind==='gate'&&e.destination===${JSON.stringify(destination)});
 let port=findPort();Math.random=()=>.5;
 function strike(e,m,damage){
  const q=builtGateGunPose(e,m),from=V.add(q.muzzle,V.mul(q.axis,12));
  const shot={who:'player',damage,shieldDamage:0,weaponKind:'laser'},hit=projectileImpact(shot,from,V.sub(from,V.mul(q.axis,34)));
  if(hit?.mount!==m)throw Error('Not exposed: '+m.key);
  resolveProjectileContact(shot,hit);
 }
 function positionAt(e,m,y,pitch,reach){
  const prior=e.gateGunState;e.gateGunState={[m.key]:{yaw:y,pitch}};
  const aim=builtGateGunPose(e,m);e.gateGunState=prior;flight.pos=V.add(aim.muzzle,V.mul(aim.axis,reach));
  flight.vel=[0,0,0];flight.speed=flight.throttle=0;
 }`);
 return run;
}

test('the twelve loadouts equip all 840 original sockets and retain their independent combat crew and faction',()=>{
 const run=pilot();
 const rows=JSON.parse(run(`JSON.stringify(Object.values(builtGateCharts).flat().map(row=>[row[1],row[4],row[6],row[7],
  builtGateGunMounts({builtGate:{loadout:row[4]}},true).map(m=>m.spec.grade).join('')]))`));
 assert.equal(rows.length,84);assert.ok(rows.every(r=>r[4].length===10));
 assert.deepEqual(rows.filter(r=>!r[2]).map(r=>r[0]).sort(),['Iw03_to_li01','Li05_to_Li01']);
 assert.equal(rows.filter(r=>r[3]==='easiest').length,20);
 assert.deepEqual(rows.filter(r=>r[1]==='jumpgate_co_01').map(r=>r[4]),['2221112121']);
 assert.ok(rows.filter(r=>r[1]==='jumpgate_co_02').every(r=>r[4]==='2323232323'));
 assert.ok(run('JSON.stringify(builtGateGunMounts(port).map(m=>m.spec.hitPoints))===JSON.stringify(Array(10).fill(23076))'));
});

test('all ten barrels and shoes occupy their own physical frame, traverse their legal lobes and fire around the hull',()=>{
 const run=pilot();
 run(`const results=[];p.rep[port.faction]=-80;
 for(const [i,m] of builtGateGunMounts(port).entries()){
  port.gateGunState={};const pose=builtGateGunPose(port,m),axis=V.mul(pose.axis,-1);
  const hit=weaponRayContact(V.add(pose.muzzle,V.mul(pose.axis,12)),axis,port,35);
  const skin=orientedMeshContact(Models.builtGateGun('foundations'),port.pos,V.basis(port.yaw,port.pitch,port.roll),1,
   V.add(pose.seat,V.mul(pose.base[1],2)),V.mul(pose.base[1],-1),3);
  positionAt(port,m,0,[4,5,6,7].includes(i)?.85:.3,500);bolts=[];
  for(let j=0;j<320&&!bolts.some(b=>b.mount===m.key);j++)updateBuiltGateGuns(port,.035);
  const b=bolts.find(b=>b.mount===m.key);
  results.push([hit?.mount===m,Math.abs(skin?.distance-2)<1e-5,b?.gunSpec===m.spec,b?.damage,b?.ttl,V.len(b?.vel||[0,0,0])]);
 }
 const m=builtGateGunMounts(port)[2],pose=builtGateGunPose(port,m),direction=x=>worldWeaponAxis([Math.sin(x),.1,Math.cos(x)],pose.base);
 const left=builtGateGunBearing(m,direction(-10.1*Math.PI/180),pose.base),right=builtGateGunBearing(m,direction(169.9*Math.PI/180),pose.base);`);
 for(const entry of JSON.parse(run('JSON.stringify(results)'))){
  assert.deepEqual(entry.slice(0,3),[true,true,true]);assert.equal(entry[3],263.5*.15);assert.equal(entry[4],1.2);assert.ok(Math.abs(entry[5]-1000)<1e-6);
 }
 assert.ok(run('!left&&right'));
});

test('physical shots, scan, return fire and equipment locks survive reload and missing cases stay missing across visits',()=>{
 const run=pilot();run(`const m=builtGateGunMounts(port)[1];positionAt(port,m,0,.3,490);focusId=port.id;scanTarget();
 p.rep[port.faction]=-59;strike(port,m,33);
 for(let j=0;j<150;j++)updateBuiltGateGuns(port,.035);
 const neutral=!isHostile(port)&&!bolts.some(b=>b.builtGateSource)&&p.rep[port.faction]===-59;
 p.rep[port.faction]=-60;port.trackedGun=m.key;let b;
 for(let j=0;j<650&&!b;j++){updateFlight(.015);b=bolts.find(b=>b.builtGateSource===port.builtGate.id)}
 const flightState=JSON.stringify([b.pos,b.vel,b.age,b.ttl]),health=port.fittingHealth[m.key];save();startPilot('free');port=findPort();
 const read=bolts.find(q=>q.builtGateSource===port.builtGate.id),same=JSON.stringify([read.pos,read.vel,read.age,read.ttl])===flightState&&read.source===port.id;
 const tracked=port.trackedGun===m.key&&isHostile(port)&&port.scanned;
 strike(port,m,npcFittingStrength(m));const cleared=!port.trackedGun&&port.scanReport.weapons[1].condition===0;
 const observed=Object.values(p.notebook).find(n=>n.builtGateId===port.builtGate.id);
 arrive('New Berlin');arrive('Frankfurt');port=findPort();`);
 assert.ok(run('neutral&&same&&tracked&&cleared&&health===23076*.15-33'));
 assert.ok(run('port.fittingHealth[m.key]===0&&npcWeaponMounts(port).length===9&&observed.gateGunScan[1]===0'));
});

test('Magellan and Alaska retain their fitted weapons while their unowned solars stay inert after fire',()=>{
 for(const system of ['Magellan','Alaska']){
  const run=pilot(system,'New York');run(`const m=builtGateGunMounts(port)[3];positionAt(port,m,0,.3,500);
   strike(port,m,19);for(let j=0;j<200;j++)updateBuiltGateGuns(port,.05);focusId=port.id;scanTarget();`);
  assert.ok(run('port.scanned&&port.scanReport.weapons.length===10&&port.fittingHealth[m.key]===npcFittingStrength(m)-19&& !port.retaliating&&!isHostile(port)&&!bolts.some(b=>b.builtGateSource)'));
 }
});

test('a nearby blast wears exposed gun cases while the original gate frame and neutral reputation survive',()=>{
 const run=pilot();
 run(`const m=builtGateGunMounts(port)[0],shape=guidedFittingSpheres(port,port.pos).get(m);
 p.rep[port.faction]=0;const prior=port.health;
 areaBlastObjects({shot:{damage:24,who:'player'},radius:12,center:shape.center},[port]);
 const shieldedByDistance=Object.keys(port.fittingHealth);
 save();startPilot('free');port=findPort();`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(shieldedByDistance)')),['t0']);
 assert.ok(run('port.health===prior&&p.rep[port.faction]===0&&port.fittingHealth[m.key]===npcFittingStrength(m)-24'));
});
