import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function drift(system='Tau-23'){
 const {run}=game();run(`arrive('${system}');const posts=()=>world.filter(e=>e.companyPlatform&&!e.dead),reload=()=>{save();startPilot('free')};
 const face=(e,m,range)=>{const g=companyGunPose(e,m);flight.pos=V.add(g.center,V.mul(V.unit(V.add(g.axis,g.base[1])),range));
 flight.vel=[0,0,0];flight.throttle=0;flight.speed=0};`);return run;
}
test('fire opportunities and burst eligibility use their distinct phase boundaries',()=>{
 const {run}=game({startFree:false});
 const tick=(phase,period,dt,launcher=false)=>Array.from(run(`(()=>{
  const state={phase:${phase},period:${period},burst:1,rest:2};
  const eligible=companyFireTick(state,${launcher},${dt});
  return [state.phase,state.fireTick,eligible];
 })()`));
 assert.deepEqual(tick(.75,.25,.25),[1,false,false]); // both phase residues are zero
 assert.deepEqual(tick(.875,.25,.125),[1,true,true]);
 assert.deepEqual(tick(.9375,.25,.125),[-2,true,false]);
 assert.deepEqual(tick(-.125,.25,.25),[.125,false,false]);
 assert.deepEqual(tick(-.5,0,.25),[-.25,true,false]);
 assert.deepEqual(tick(-.25,0,.25),[0,true,true]);
 assert.deepEqual(tick(0,0,.25),[.25,true,true]);
 assert.deepEqual(tick(-.25,1,.25,true),[0,true,true]);
});

test('all seven corporate installations use the original headings, physical cases, armor and scanner records',()=>{
 const run=drift();
 assert.deepEqual(JSON.parse(run('JSON.stringify(posts().map(e=>Math.round(e.yaw*180/Math.PI)))')),[-45,-10,-105,-155,55,0,0]);
 assert.ok(run(`posts().every(e=>{face(e,companyMounts[8],140);focusId=e.id;keyFlight('KeyO',{});
  return Math.abs(e.maxHealth-1052.81072)<1e-8&&!e.shield&&e.scanReport.weapons.length===8&&e.scanReport.launchers.length===2&&
  schematicMounts(e).length===10&&companyMounts.every(m=>{
   const g=companyGunPose(e,m),n=g.base[1],hit=weaponRayContact(V.add(g.center,V.mul(n,8)),V.mul(n,-1),e,9);
   return hit?.mount?.key===m.key&&dist(g.muzzle,mountToWorld(companyBore,g.center,g.basis,1))<1e-8;
  })})`));
});
test('a selected live missile case takes a physical shot, saves its damage and is absent from fire control after destruction',()=>{
 const run=drift();
 assert.ok(run(`let e=posts()[4];const m=companyMounts[9],hit=amount=>{const g=companyGunPose(e,m);
  const n=g.base[1],p=V.add(g.center,V.mul(n,6)),end=V.sub(g.center,n);
  const round={pos:p,vel:V.mul(n,-1000),damage:amount,shieldDamage:amount,who:'player',ttl:1,age:0};
  const contact=projectileImpact(round,p,end);if(contact?.mount?.key!==m.key)return false;
  resolveProjectileContact(round,contact);return true};face(e,m,200);focusId=e.id;keyFlight('KeyO',{});
  e.trackedGun=m.key;const h=e.health;hit(31)&&e.health===h&&e.fittingHealth[m.key]===81.5`));
 assert.ok(run('reload();e=posts()[4];e.trackedGun===m.key&&e.fittingHealth[m.key]===81.5&&e.retaliating'));
 assert.ok(run('hit(81.5)&&e.health===h&&e.fittingHealth[m.key]===0&&!e.trackedGun&&npcLauncherMounts(e).length===1'));
 assert.ok(run('reload();e=posts()[4];npcLauncherMounts(e).length===1&&npcWeaponMounts(e).length===8'));
});
test('a live company guided round preserves its motor, target, owner and physical impact',()=>{
 const run=drift();
 run(`let e=posts()[0];const m=companyMounts[8];face(e,m,230);e.aggressed=true;p.shield=200;
  for(const x of companyMounts)if(x!==m)(e.fittingHealth??={})[x.key]=0;
  const round=()=>bolts.find(b=>b.platformSource===e.name&&b.mount===m.key&&b.age<b.ttl);
  for(let i=0;i<1400&&!round();i++)updateFlight(.025);
  if(round())for(let i=0;i<9;i++)updateFlight(.025);`);
 assert.ok(run('round()?.warhead===companyMissile&&round().speed>companyMissile.muzzle&&round().age<1.875'));
 assert.ok(run(`const saved=[round().age,round().speed,...round().pos,...round().vel];reload();e=posts()[0];
  round().source===e.id&&round().platformPrey==='pilot'&&JSON.stringify(saved)===JSON.stringify([round().age,round().speed,...round().pos,...round().vel])`));
 assert.ok(run(`const old=p.shield,shot=round();for(let i=0;i<280&&shot.age<shot.ttl;i++)updateFlight(.025);
  shot.age>=shot.ttl&&p.shield<old`));
});
test('legacy damaged and defeated company posts keep their absolute hull and retirement after the loadout upgrade',()=>{
 const run=drift();assert.ok(run(`p.verdantBatteries={'Construction guard 1':{health:321,shield:72,aggressed:true},'Beryllium guard 1':{down:true}};
  spawnLocal(true);posts().length===6&&posts()[0].health===321&&posts()[0].shield===0&&posts()[0].aggressed&&posts()[0].maxHealth>1052`));
});

for(const [system,type] of [['Tau-23','company'],['Tau-23','ore'],['Magellan','ice']]){
 test(type+' platform takes exposed-case splash independently of the hull and records it after reload',()=>{
  const run=drift(system);
  run(`const type='${type}',post=()=>world.find(e=>type==='company'?e.companyPlatform:e.rockPlatform===type);
   const e=post(),[local,rad]=platformBlastExtents[type],origin=mountToWorld(local,e.pos,V.basis(e.yaw,e.pitch,e.roll),1);
   const [m,sphere]=[...guidedFittingSpheres(e,e.pos)].sort((a,b)=>dist(b[1].center,origin)-dist(a[1].center,origin))[0];
   const fix=V.add(sphere.center,V.mul(V.unit(V.sub(sphere.center,origin)),95));
   const event={center:fix,radius:100,hull:300,shot:{who:'player',damage:45,shieldDamage:22.5}};
   const hull=e.health,capacity=npcFittingStrength(m);`);
  assert.ok(run('areaBlastStrength(fix,origin,rad,100)===0&&areaBlastStrength(fix,sphere.center,sphere.radius,100)===1/3'));
  assert.ok(run('p.mission={};areaBlastObjects(event,[e]);!e.fittingHealth'));
  assert.ok(run('p.mission=null;areaBlastObjects(event,[e]);e.health===hull&&e.fittingHealth[m.key]===capacity-15&&isHostile(e)'));
  assert.ok(run('reload();post().health===hull&&post().fittingHealth[m.key]===capacity-15'));
  assert.ok(run('event.center=origin;areaBlastObjects(event,[post()]);post().health===hull-45'));
 });
}
test('pilot seeker timers and gun bursts retain their independent phases, range gates and hardware cooldowns',()=>{
 const run=drift();run(`let e=posts()[0];const m=companyMounts[8];
  const random=Math.random;Math.random=()=>.5;try{
   e.platformTurrets=Object.fromEntries(companyMounts.map(m=>[m.key,companyTiming(e,m)]));
   e.platformGunRange=800;e.aggressed=true;for(const part of companyMounts)if(part!==m)(e.fittingHealth??={})[part.key]=0;
  }finally{Math.random=random}
  const advance=n=>{for(let i=0;i<n;i++)updateCompanyPlatform(e,.05)},count=()=>bolts.filter(b=>b.platformSource===e.name).length;`);
 assert.ok(run('e.platformTurrets[m.key].period===15&&companyTiming({...e,pilotLevel:10},m).period>=15'));
 assert.ok(run('face(e,m,1050);advance(200);count()===0'));
 assert.ok(run('face(e,m,550);advance(13);count()===1&&e.platformTurrets[m.key].phase<0'));
 assert.ok(run('advance(85);const phase=e.platformTurrets[m.key].phase;reload();e=posts()[0];e.platformTurrets[m.key].phase===phase&&count()===1'));
 assert.ok(run('advance(190);count()===1;'));
 assert.ok(run('advance(30);count()===2'));
 assert.ok(run(`const st={period:.2,phase:.15,burst:1,rest:2};companyFireTick(st,false,.1)&&
  !companyFireTick(st,false,.76)&&st.phase===-2&&!companyFireTick(st,false,.3)`));
});

test('the 1000 m active-target launch boundary is measured from the visible bore',()=>{
 const run=drift();run(`const e=posts()[5],m=companyMounts[9];e.platformGunRange=700;e.aggressed=true;
  e.platformTurrets={[m.key]:{...companyTiming(e,m),phase:2,yaw:0,pitch:.52}};
  for(const part of companyMounts)if(part!==m)(e.fittingHealth??={})[part.key]=0;
  const pose=companyGunPose(e,m),place=range=>{flight.pos=V.add(pose.muzzle,V.mul(pose.axis,range));flight.vel=[0,0,0]};
  const shots=()=>bolts.filter(b=>b.platformSource===e.name).length;`);
 assert.ok(run('place(1000.01);updateCompanyPlatform(e,0);!shots()'));
 assert.ok(run('place(999.99);updateCompanyPlatform(e,0);shots()===1'));
});
