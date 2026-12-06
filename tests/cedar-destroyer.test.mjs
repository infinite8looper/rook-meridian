import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function retreat(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',port:null,
  mission:{source:'story',index:8,step:2,n:0,system:'Tohoku',archRevision:2}});
  spawnLocal();enterFlight();
  const fly=frames=>{for(let i=0;i<frames;i++){if(radio)radio.time=0;updateFlight(.05)}};
  flight.pos=V.add(laneRoutePort('Ryuku Base').pos,[0,1100,0]);fly(44);
  flight.pos=V.add(archPort().pos,[-14749,0,0]);fly(2);
  for(const scout of archActors('advance'))hurt(scout,2000,2000,'kinetic',false,false,combatAttackerId(expeditionShip('onda')));
  fly(2);let finch=expeditionShip('escortCruiser');const mounts=npcWeaponMounts(finch),layout=cedarGunLayout(finch);
  const pointAt=(m,range=650)=>{
   const pose=cedarGunPose(finch,m);flight.pos=V.add(pose.center,V.mul(V.add(V.mul(pose.base[1],.6),V.mul(pose.base[2],.8)),range));
   flight.vel=[0,0,0];
  };
  const tick=()=>{simTime+=.05;moveArchShip(finch,.05)};
  const reload=()=>{save();startPilot('classic');finch=expeditionShip('escortCruiser')};`);
 return run;
}

test('the authored Crown Finch hull is the same surface in flight, the status display, the notebook and weapon collision',()=>{
 const run=retreat();
 run(`const body=vesselHullMesh(finch),bounds=contactTree(body),dims=V.sub(bounds.hi,bounds.lo);
  const seen=[],visitor={cache:new Map(),fitting(){},glow(){},mesh(key,build){seen.push(typeof build==='function'?build():build)}};
  drawContact(finch,visitor,lookAt(V.add(finch.pos,[150,50,70]),finch.pos),0);const flightUsed=seen.includes(body);
  const collisions=[];visitVesselSolids(finch,m=>collisions.push(m));
  observeContact(finch,'Target lock');const entry=Object.values(p.notebook).find(e=>e.name===finch.name);
  const display=notebookModel(entry,visitor);seen.length=0;display.extra();
  const legacy={type:'capital',model:37,name:finch.name,design:'hull'};
  const old=notebookModel(legacy,visitor);
  const wide=V.basis(finch.yaw,finch.pitch,finch.roll);
  const ray=(y,z)=>orientedMeshContact(body,finch.pos,wide,finch.scale,mountToWorld([1,y/18,z/18],finch.pos,wide,finch.scale),
   V.mul(wide[0],-1),finch.scale*2);
  const keel=ray(-22,17.4),bay=ray(-3,23);`);
 assert.ok(run('flightUsed&&collisions[0]===body&&display.mesh===body&&old.mesh===body&&seen.length===13*3'));
 assert.ok(run('body!==shipMesh(37)&&dims[0]/dims[2]>.15&&dims[0]/dims[2]<.18&&dims[1]/dims[2]>.52&&dims[1]/dims[2]<.55'));
 assert.ok(run('keel&&!bay'));
});

test('all thirteen source cases sit on their corresponding plates and fire one physical round through their own muzzle',()=>{
 const run=retreat();
 run(`finch.shield=0;const checks=[];
  for(const m of mounts){
   pointAt(m);let volley=[];
   for(let i=0;i<75&&!volley.length;i++){const begin=bolts.length;tick();volley=bolts.slice(begin).filter(b=>b.source===finch.id&&b.mount===m.key)}
   const pose=cedarGunPose(finch,m),seat=cedarHullSeat(finch.model,layout.bounds,m,vesselHullMesh(finch));
   const measured=m.origin.map((v,i)=>v*(i===2?-1:1)/18);
   const normal=pose.base[1],from=V.add(pose.center,V.mul(normal,8));
   const contact=weaponRayContact(from,V.mul(normal,-1),finch,18);
   checks.push({key:m.key,error:dist(seat.surface,measured)*18,normal:V.dot(seat.normal,[m.up[0],m.up[1],-m.up[2]]),
    mount:contact?.mount?.key,n:volley.length,muzzle:volley.length?dist(volley[0].pos,pose.muzzle):null});
  }
  pointAt(mounts[0]);focusId=finch.id;keyFlight('KeyO',{});const rows=schematicMounts(finch);`);
 assert.equal(run('mounts.map(m=>m.key).join()'),'k101,k102,k201,k202,k203,k204,k205,k401,k402,k403,k404,k405,k406');
 assert.ok(run('checks.every(c=>c.error<.20&&c.normal>.95&&c.mount===c.key&&c.n===1&&c.muzzle<.00001)'),run('JSON.stringify(checks)'));
 assert.ok(run('mounts.every(m=>npcFittingStrength(m)===23076*.15&&m.spec.damage===263.5*.15)&&rows.length===13&&npcLauncherMounts(finch).length===0'));
 assert.equal(run('finch.scanReport.ship'),'JFS Crown Finch · Naval destroyer');
});

test('the cruiser keeps its own destroyed case and airborne round across a campaign save, and holds fire at landing',()=>{
 const run=retreat();
 run(`const desired=mounts[7];pointAt(desired);let emitted;
  for(let i=0;i<75&&!emitted;i++){tick();emitted=bolts.find(b=>b.source===finch.id&&b.mount===desired.key)}
  updateProjectile(emitted,.08);const position=emitted.pos.slice(),oldState=JSON.stringify(finch.cedarGunStates[desired.key]);
  const loss=mounts[0],pose=cedarGunPose(finch,loss);finch.shield=0;
  const from=V.add(pose.center,V.mul(pose.base[1],8)),hit=weaponRayContact(from,V.mul(pose.base[1],-1),finch,14);
  applyProjectileImpact({who:'player',damage:npcFittingStrength(loss),ttl:1,weaponKind:'laser'},
   {entity:finch,mount:hit.mount,point:V.sub(from,V.mul(pose.base[1],hit.distance))});
  reload();const saved=bolts.find(b=>b.source===finch.id&&b.mount===desired.key&&b.age===emitted.age);
  const same=oldState===JSON.stringify(finch.cedarGunStates[desired.key]);
  expeditionState().silverFlight.battle.landing=true;pointAt(desired);const before=bolts.length;for(let i=0;i<60;i++)tick();`);
 assert.ok(run('saved.gunSpec===finchBowGun&&dist(saved.pos,position)===0&&same&&finch.fittingHealth.k101===0&&cedarBatteryMounts(finch).length===12'));
 assert.ok(run('expeditionShip("capital").fittingHealth?.k101!==0'));
 assert.equal(run('bolts.length-before'),0);
});

test('the inspection plates use the Meridian material atlas and the three nozzle throats sit behind their lips',()=>{
 const {run}=game();
 run(`const body=Landmarks.cedarDestroyer(),mapped=body.uv.filter(Number.isFinite);
  const depths=[[6.4,-40.72],[2.6,-41.08],[-1.25,-40.72]].map(([y,end])=>{
   const hit=x=>meshContact(body,[x/18,y/18,(end-2)/18],[0,0,1],.4);
   return (hit(0).distance-hit(1.83).distance)*18;
  });`);
 assert.equal(run('body.surfaceAtlas'),'art/deck-bay-materials.webp');
 assert.ok(run('mapped.length>300&&mapped.every(n=>n>=0&&n<=1)'));
 assert.ok(run('depths.every(d=>d>1.2&&d<1.7)'),run('depths.join()'));
});
