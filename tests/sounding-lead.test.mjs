import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function ambush(){
 const {run}=game();
 run(`Math.random=seeded('Sounding Lead checkout');mountViewer=()=>{};p=newPilot('classic');p.system='Hamburg';p.port=null;p.chapter=9;
  p.mission={source:'story',index:9,system:p.system,step:11,n:0,kesselRevision:2};spawnLocal();enterFlight();
  const fired=[],emit=launchBolt;launchBolt=(pos,vel,o)=>{
   if(o.tidalPursuitGun)fired.push({key:o.mount,t:simTime,kind:o.missileKind,role:o.victimRole,origin:pos.slice()});
   return emit(pos,vel,o);
  };
  const fly=n=>{for(let i=0;i<n&&mode==='flight';i++){if(radio)radio.time=0;updateFlight(.04)}};
  fly(405);let foe=expeditionShip('pursuit'),carrier=laneRoutePort(ferryName);
  const mounts=cedarBatteryMounts(foe),reload=()=>{save();startPilot('classic');foe=expeditionShip('pursuit');carrier=laneRoutePort(ferryName)};
  const strike=(m,damage)=>{
   const pose=tidalGunPose(foe,m),dir=V.mul(pose.base[1],-1),tip=V.sub(pose.muzzle,V.mul(pose.axis,.12*pose.size));
   const from=V.sub(tip,V.mul(dir,1.5)),to=V.add(tip,V.mul(dir,1.5));
   const b={who:'player',age:0,ttl:1,damage,shieldDamage:damage,vel:V.mul(dir,800),weaponKind:'laser'};
   const hit=projectileImpact(b,from,to);if(hit)resolveProjectileContact(b,hit);return hit?.mount?.key;
  };`);
 return run;
}

test('Sounding Lead carries all 21 released mission sockets, including the back-to-back dorsal battery, and 39 physical apertures',()=>{
 const run=ambush();
 assert.equal(run('mounts.length'),21);
 assert.deepEqual(Array.from(run('mounts.filter(m=>m.spec.blast).map(m=>m.key)')),['r402','r403']);
 assert.deepEqual(Array.from(run('[5,6,7,8].map(t=>mounts.filter(m=>m.type===t).length)')),[4,4,6,7]);
 assert.ok(run(`mounts.reduce((n,m)=>n+tidalGunPose(foe,m).muzzles.length,0)===39&&
  mounts.every(m=>m.spec.hitPoints===12312&&m.spec.refire===.5)&&!foe.shield&&
  mounts.find(m=>m.key==='r406').origin[2]<-95&&mounts.find(m=>m.key==='r406').yaw.join('/')==='-135/135'`));
 run('focusId=foe.id;scanTarget()');
 assert.ok(run(`foe.scanReport.ship==='Directorate battleship'&&foe.scanReport.weapons.length===21&&
  !foe.scanReport.launchers.length&&mounts.every(m=>{const hp=foe.fittingHealth?.[m.key]??npcFittingStrength(m);return strike(m,2)===m.key&&Math.abs(foe.fittingHealth[m.key]-(hp-2))<1e-8})`));
});

test('one disabled launcher housing, a worn triple gun and an incoming live round survive a real approach reload',()=>{
 const run=ambush();
 run(`const flak=mounts.find(m=>m.key==='r403');const lost=strike(flak,2100),hp=foe.fittingHealth.r101??npcFittingStrength(mounts[0]),worn=strike(mounts[0],270);
  focusId=foe.id;scanTarget();
  const clock=()=>JSON.stringify([foe.cedarGunScan,foe.cedarGunStates]);
  const rounds=()=>bolts.filter(b=>b.tidalPursuitGun&&b.age<b.ttl).map(b=>[b.mount,b.age,b.pos,b.vel,b.victimRole,!!b.warhead]);
  for(let i=0;i<60&&!rounds().some(r=>r[4]==='ferry');i++)fly(1);
  const before=JSON.stringify(rounds()),oldClock=clock();reload();
  const bound=bolts.filter(b=>b.tidalPursuitGun).every(b=>b.source===foe.id&&(b.victimRole!=='ferry'||b.victim===carrier.id));
  const identical=before===JSON.stringify(rounds()),sameClock=oldClock===clock();
  const start=fired.length;fly(75);`);
 assert.ok(run(`lost==='r403'&&worn==='r101'&&foe.fittingHealth.r403===0&&Math.abs(foe.fittingHealth.r101-(hp-270))<1e-9&&
  identical&&bound&&sameClock&&JSON.parse(before).some(row=>row[4]==='ferry')&&
  fired.slice(start).every(b=>b.key!=='r403')&&fired.some(b=>b.role==='ferry')`));
});

test('each native socket can train and fire its own case beyond the hull, including both five-second flak rounds',()=>{
 const run=ambush();
 run(`Math.random=()=>0;const results=[];
  for(const m of mounts){
   foe.cedarGunStates={};foe.cedarGunScan=0;const pose=tidalGunPose(foe,m);
   const desired=V.unit(V.add(pose.base[1],V.mul(pose.base[2],.35)));
   flight.pos=V.add(pose.center,V.mul(desired,410));flight.vel=[0,0,0];
   const start=bolts.length;for(let i=0;i<120;i++){simTime+=.04;updateCedarGunBattery(foe,true,.04,flight)}
   const shots=bolts.slice(start).filter(b=>b.mount===m.key),q=tidalGunPose(foe,m);
   results.push({key:m.key,count:shots.length,expected:q.muzzles.length,
    exits:shots.every(b=>q.muzzles.some(a=>dist(a,b.pos)<.1)),
    motion:shots.every(b=>m.spec.blast?(b.warhead===soundingFlak&&b.ttl===5&&b.burn===1&&Math.abs(V.len(b.vel)-83.300003)<.01):
     b.ttl===.9&&Math.abs(V.len(b.vel)-1222.199951)<.01)});
  }`);
 const results=JSON.parse(run('JSON.stringify(results)'));
 for(const r of results)assert.ok(r.count>=r.expected&&r.count%r.expected===0&&r.exits&&r.motion,JSON.stringify(r));
});
