import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function tidalAmbush(){
 const {run}=game();
 run(`Math.random=seeded('Night Ferry checkout');mountViewer=()=>{};p=newPilot('classic');p.system='Hamburg';p.port=null;p.chapter=9;
  p.mission={source:'story',index:9,system:p.system,step:11,n:0,kesselRevision:2};
  spawnLocal();enterFlight();
  const fly=n=>{for(let j=0;j<n;j++){if(radio)radio.time=0;updateFlight(.04)}};
  const salvo=[],emit=launchBolt;launchBolt=(pos,vel,opts)=>{
   if(opts.tidalGun)salvo.push({...opts,time:simTime,at:pos.slice(),vel:vel.slice()});return emit(pos,vel,opts)
  };
  fly(425);let carrier=laneRoutePort(ferryName),foe=expeditionShip('pursuit');
  const mounts=cedarBatteryMounts(carrier),scan=()=>{focusId=carrier.id;scanTarget()};
  const reload=()=>{save();startPilot('classic');carrier=laneRoutePort(ferryName);foe=expeditionShip('pursuit')};
  const shoot=(m,damage)=>{
   const pose=cedarGunPose(carrier,m),tip=pose.muzzles[0],axis=pose.axis,from=V.add(tip,V.mul(axis,9));
   const b={who:'player',vel:V.mul(axis,-1000),damage,shieldDamage:damage,ttl:1,age:0,weaponKind:'laser'};
   // The physical bore is open. Trace through its recessed back face.
   const hit=projectileImpact(b,from,V.sub(tip,V.mul(axis,4*pose.size)));
   if(hit)resolveProjectileContact(b,hit);return hit?.mount?.key;
  };`);
 return run;
}

test('the surveyed carrier exposes eight independent casings with the original axes and apertures',()=>{
 const run=tidalAmbush();
 assert.deepEqual(Array.from(run('mounts.map(m=>m.key)')),['o101','o201','o301','o302','o401','o402','o403','o404']);
 assert.ok(run(`const rotation=V.basis(carrier.yaw,carrier.pitch,carrier.roll);
  mounts.every(m=>{
   const q=tidalGunPose(carrier,m),native=worldWeaponAxis([m.up[0],m.up[1],-m.up[2]],rotation);
   const before=carrier.fittingHealth[m.key]??npcFittingStrength(m);
   return V.dot(native,q.base[1])>1-1e-12&&npcFittingStrength(m)===720&&m.spec.refire===.5&&
    (m.type===4?Math.abs(dist(...q.muzzles)/q.size-8.7977)<.001:q.muzzles.length===1)&&
    shoot(m,18)===m.key&&carrier.fittingHealth[m.key]===before-18;
  })`));
 run('scan()');
 assert.ok(run(`carrier.scanReport.ship==='Vigil carrier'&&carrier.scanReport.weapons.length===8&&
  carrier.scanReport.weapons.every(m=>m.condition===Math.ceil(100*carrier.fittingHealth[m.key]/720)&&m.rate===2)&&carrier.scanReport.launchers.length===0&&
  !carrier.shield&&Object.keys(carrier.scanReport.cargo).length===0&&schematicMounts(carrier).length===8`));
});

test('the mission exchange respects each firing arc, advances paired rounds and restores cases, banks and flying shells',()=>{
 const run=tidalAmbush();
 assert.deepEqual(Array.from(run('[...new Set(salvo.map(b=>b.mount))].sort()')),['o101','o301','o401','o403']);
 assert.ok(run(`salvo.every(b=>b.who==='ally'&&b.source===carrier.id&&b.victim===foe.id&&b.time>12&&
  Math.abs(V.len(b.vel)-1222.199951)<.001)&&salvo.filter(b=>b.mount==='o403').every((b,i,bank)=>{
   const pair=bank[i%2?i-1:i+1];return pair&&pair.time===b.time&&Math.abs(dist(pair.at,b.at)-7.209)<.01;
  })`));
 run(`scan();doAction('trackgun:'+carrier.id+':o403');const lock=carrier.trackedGun;
  const lost=shoot(mounts.find(m=>m.key==='o403'),1000);
  const prior=carrier.fittingHealth.o101??720,worn=shoot(mounts[0],245);
  const snap=()=>bolts.filter(b=>b.tidalGun).map(b=>[b.mount,b.age,b.pos,b.vel]);
  for(let i=0;i<25&&!snap().length;i++)fly(1);
  const rounds=JSON.stringify(snap()),state=JSON.stringify(carrier.cedarGunStates),scanAt=carrier.cedarGunScan;
  reload();`);
 assert.ok(run(`lock==='o403'&&lost==='o403'&&worn==='o101'&&carrier.fittingHealth.o403===0&&carrier.fittingHealth.o101===prior-245&&
  !carrier.trackedGun&&!carrier.dead&&rounds!=='[]'&&JSON.stringify(snap())===rounds&&JSON.stringify(carrier.cedarGunStates)===state&&
  carrier.cedarGunScan===scanAt&&bolts.filter(b=>b.tidalGun).every(b=>b.source===carrier.id&&b.victim===foe.id&&!!b.gunSpec)`));
 run(`const prev=salvo.length;fly(65);scan();`);
 assert.ok(run(`salvo.length>prev&&salvo.slice(prev).every(b=>b.mount!=='o403')&&
  carrier.scanReport.weapons.find(m=>m.key==='o403').condition===0&&cedarBatteryMounts(carrier).length===7`));
});

test('the protected boarding carrier remains available while Otto flies below the physical guns',()=>{
 const run=tidalAmbush();
 run(`resolveProjectileContact({who:'player',damage:1e6,shieldDamage:1e6,weaponKind:'laser'},{entity:carrier,point:carrier.pos});
  for(let i=0;i<1900&&!expeditionState().tidalFlight.landed;i++)fly(1);
  const docked=expeditionShip('otto').docked;flight.pos=berthFrame(carrier).exit.slice();flight.vel=[0,0,0];
  maneuver('dock',carrier);const kind=flight.sequence?.kind;finishApproach();`);
 assert.ok(run(`docked&&!carrier.dead&&kind==='dock'&&p.port===ferryName&&kesselRoom()==='deck'`));
});

test('all eight drives can fire through their own apertures and reject a target below the socket plane',()=>{
 const run=tidalAmbush();
 assert.ok(run(`mounts.every(m=>{
  carrier.cedarGunStates={};carrier.cedarGunScan=0;
  const q=tidalGunPose(carrier,m);
  const ray=V.unit(V.add(q.base[1],q.base[2]));
  foe.pos=V.add(q.center,V.mul(ray,500));foe.vel=[0,0,0];
  const index=salvo.length;
  for(let i=0;i<120;i++){simTime+=.05;updateCedarGunBattery(carrier,true,.05,foe)}
  const fired=salvo.slice(index).filter(b=>b.mount===m.key);
  const opposed=V.add(q.center,V.mul(q.base[1],-500));
  if(!fired.length||cedarGunBearing(m,q,opposed))return false;
  const final=tidalGunPose(carrier,m);
  return fired.every(b=>final.muzzles.some(tip=>dist(tip,b.at)<.15)&&
   V.dot(V.unit(b.vel),V.unit(V.sub(foe.pos,b.at)))>1-1e-9);
 })`));
});

test('the surveyed gun cases expose their journal channel and the bore behind each socket',()=>{
 const {run}=game({startFree:false});
 const samples=JSON.parse(run(`JSON.stringify(tidalGunModels.map((spec,i)=>{
  const stand=Landmarks.tidalGun(i+1,'stand',spec),barrel=Landmarks.tidalGun(i+1,'barrel',spec),bounds=contactTree(barrel);
  const muzzle=spec.muzzles[0],from=V.add(muzzle,[0,0,5]),depth=meshContact(barrel,from,[0,0,-1],20)?.distance;
  const central=meshContact(stand,[0,spec.pivot[1]*.72,-20],[0,0,1],40);
  return [bounds.hi[0]-bounds.lo[0],depth,muzzle[2]+5-depth,!!central];
 }))`));
 for(const [i,[width,depth,bore,central]] of samples.entries()){
  const expected=[[4.35,25.7],[3.85,22],[2.38,13.2],[11.18,10]][i];
  assert.ok(Math.abs(width-expected[0])<.10&&Math.abs(bore-expected[1])<.05&&depth>5);
  assert.equal(central,i===3);
 }
});
