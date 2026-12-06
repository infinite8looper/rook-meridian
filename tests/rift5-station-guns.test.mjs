import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function flightRange(){
 const {run}=game();
 run(`arrive('Omega-5');Math.random=()=>.5;p.rep.Corsairs=p.rep['Red Hessians']=0;
 const base=name=>laneRoutePort(name+' Base');
 const placePilot=(q,metres)=>{const dir=V.unit(V.add(q.axis,V.mul(q.base[1],.26)));
  Object.assign(flight,{pos:V.add(q.muzzle,V.mul(dir,metres)),vel:[0,0,0],speed:0,throttle:0})};
 const reopen=()=>{save();startPilot('free')};
 `);
 return run;
}
test('all thirteen ports of fire are individually scannable, have a physical bore and train on a clear intruder',()=>{
 const run=flightRange();
 for(const [name,count] of [['Ronneburg',4],['Cadiz',9]]){
  const data=JSON.parse(run(`(()=>{const e=base('${name}');e.aggressed=true;const results=[];
   for(const m of npcWeaponMounts(e)){
    bolts=[];delete e.riftGunState;e.iceGunScan=0;const q=rift5StationGunPose(e,m);
    const h=weaponRayContact(V.add(q.muzzle,V.mul(q.axis,5)),V.mul(q.axis,-1),e,8);
    placePilot(q,430);focusId=e.id;keyFlight('KeyO',{});
    for(let i=0;i<248;i++)updateRift5StationGuns(e,.025);
    const first=bolts.find(b=>b.mount===m.key),s=e.riftGunState[m.key],end=rift5StationGunPose(e,m);
    results.push([h?.mount?.key,e.scanReport.weapons[m.slot].name,first?.ttl,Math.abs(V.len(first?.vel||[0,0,0])-1000)<1e-8,first?.damage,s.pitch>0,
     dist(first?.pos||e.pos,end.muzzle)<.001,schematicMounts(e).length]);}
   return JSON.stringify(results)})()`));
  assert.equal(data.length,count);
  data.forEach((row,i)=>assert.deepEqual(row,['t'+i,'Quarry turret Mk III',1.2,true,39.525,true,true,count]));
 }
});
test('a live burst, aim, target, damaged casing and the original incoming shot survive reopening the pilot',()=>{
 const run=flightRange();
 run(`let e=base('Ronneburg'),m=npcWeaponMounts(e)[0],q=rift5StationGunPose(e,m);placePilot(q,450);
  focusId=e.id;keyFlight('KeyO',{});e.trackedGun=m.key;
  const start=V.add(q.muzzle,V.mul(q.axis,6)),end=V.sub(q.muzzle,V.mul(q.axis,2));
  const hit={who:'player',vel:V.mul(q.axis,-1000),pos:start,age:0,ttl:1,damage:31,shieldDamage:0};
  const contact=projectileImpact(hit,start,end);if(contact?.mount!==m)throw Error('Round missed the housing');
  resolveProjectileContact(hit,contact);
  const findShot=()=>bolts.find(b=>b.iceGunSource===e.name&&b.mount===m.key&&b.age<b.ttl);
  for(let i=0;i<450&&!findShot();i++)updateFlight(.02);
  const snap=()=>JSON.stringify([findShot()?.pos,findShot()?.vel,findShot()?.age,e.riftGunState,e.iceGunScan,e.iceFireRange,e.fittingHealth,e.trackedGun]);
  var before=snap();`);
 assert.ok(run("!!findShot()&&e.fittingHealth.t0===npcFittingStrength(m)-31&&isHostile(e)"));
 assert.ok(run("reopen();e=base('Ronneburg');snap()===before&&findShot().source===e.id&&findShot().damageOwner===e.damageId"));
 assert.ok(run("flight.throttle=0;const shieldBefore=p.shield,shot=findShot();for(let i=0;i<90&&shot.age<shot.ttl;i++)updateFlight(.01);p.shield<shieldBefore&&shot.age>=shot.ttl"));
});
test('an exposed case can be lost to splash; missing case, live neighbors and old pilots have distinct save behavior',()=>{
 const run=flightRange();
 run(`let e=base('Cadiz'),m=npcWeaponMounts(e)[7],q=rift5StationGunPose(e,m);
  const spheres=guidedFittingSpheres(e,e.pos),s=spheres.get(m);
  areaBlastObjects({shot:{who:'player',damage:npcFittingStrength(m),shieldDamage:0},center:s.center,radius:2,hull:23076,shieldDamage:0},[e]);`);
 assert.ok(run("e.fittingHealth.t7===0&&npcWeaponMounts(e).length===8&&isHostile(e)"));
 assert.ok(run("reopen();e=base('Cadiz');e.fittingHealth.t7===0&&npcWeaponMounts(e).every(m=>m.key!=='t7')"));
 assert.ok(run("arrive('Omega-41');arrive('Omega-5');e=base('Cadiz');e.fittingHealth.t7===0&&!bolts.some(b=>b.iceGunSource)"));
 assert.ok(run("save();p.rift5Ports[e.name]={visitors:[]};localStorage.setItem(slotKey('free'),JSON.stringify(p));startPilot('free');npcWeaponMounts(base('Cadiz')).length===9"));
});
test('scan and firing distance measure from the barrel and each yaw/elevation joint enforces its source limits',()=>{
 const run=flightRange();
 assert.ok(run(`const c=base('Cadiz'),r=base('Ronneburg'),cm=npcWeaponMounts(c)[0],rm=npcWeaponMounts(r)[0];
  const cw=rift5StationGunPose(c,cm),rw=rift5StationGunPose(r,rm);
  const angled=(b,y,p)=>worldWeaponAxis([Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)],b);
  rift5GunBearing('cadiz',angled(cw.base,1.2217,.1),cw.base)!=null&&!rift5GunBearing('cadiz',angled(cw.base,1.222,.1),cw.base)&&
  rift5GunBearing('ronneburg',angled(rw.base,-2.9,.1),rw.base)!=null&&!rift5GunBearing('ronneburg',angled(rw.base,0,-.1),rw.base)`));
 run(`r.aggressed=true;r.iceFireRange=1000;Math.random=()=>.5;
  const countAt=d=>{const pos=rift5StationGunPose(r,rm);flight.pos=V.add(pos.muzzle,V.mul(pos.axis,d));
   r.iceGunScan=1;r.riftGunState={t0:{yaw:0,pitch:0,reload:0,phase:0,burst:1,rest:2}};
   bolts=[];updateRift5StationGuns(r,.002);return bolts.filter(b=>b.mount==='t0').length};`);
 assert.ok(run("countAt(1000.02)===0&&countAt(999.98)===1"));
});
test('a neutral pilot can dock while an actual ridge blocks the low gun even after the station turns hostile',()=>{
 const run=flightRange();
 run(`const e=base('Cadiz'),m=npcWeaponMounts(e)[5];world=world.filter(x=>!isFlightVessel(x));
  e.riftGunState={t5:{yaw:-1.12,pitch:.06,reload:0,phase:0,burst:1,rest:2}};
  const q=rift5StationGunPose(e,m);flight.pos=V.add(q.muzzle,V.mul(q.axis,400));
  const visible=rift5GunClear(e,m,q.muzzle,flight.pos);
  for(let i=0;i<90;i++)updateRift5StationGuns(e,.05);`);
 assert.ok(run("!visible&&dockingAllowed(e)&&!bolts.some(b=>b.iceGunSource)"));
 assert.ok(run("angerAsterStation(e);for(let i=0;i<100;i++)updateRift5StationGuns(e,.05);!dockingAllowed(e)&&!bolts.some(b=>b.iceGunSource===e.name&&b.mount===m.key)"));
});
test('a Hessian gun independently fires at a regional Corsair and rebinds both ships on reload',()=>{
 const run=flightRange();
 run(`let e=base('Ronneburg');const m=npcWeaponMounts(e)[1],q=rift5StationGunPose(e,m);
  const prey=()=>world.find(x=>x.regionalSlot===0);prey().faction='Corsairs';
  prey().pos=V.add(q.muzzle,V.mul(V.unit(V.add(q.axis,V.mul(q.base[1],.3))),370));prey().vel=[0,0,0];
  flight.pos=V.add(e.pos,[6000,9000,3000]);
  const round=()=>bolts.find(b=>b.iceGunSource===e.name&&b.mount===m.key);
  for(let i=0;i<360&&!round();i++)updateRift5StationGuns(e,.025);
  const sourceKey=round()?.damageOwner,preyKey=round()?.iceGunTarget;`);
 assert.ok(run("round()?.victim===prey().id&&round().who==='ally'&&preyKey==='regional/Omega-5/0'"));
 assert.ok(run("reopen();e=base('Ronneburg');round().source===e.id&&round().victim===prey().id&&round().damageOwner===sourceKey"));
});
