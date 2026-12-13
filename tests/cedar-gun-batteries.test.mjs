import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function morningBell(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',port:null,
  mission:{source:'story',index:8,step:2,n:0,system:'Tohoku',archRevision:2}});
  spawnLocal();enterFlight();
  const fly=frames=>{for(let i=0;i<frames;i++){if(radio)radio.time=0;updateFlight(.05)}};
  flight.pos=V.add(laneRoutePort('Ryuku Base').pos,[0,1100,0]);fly(44);
  flight.pos=V.add(archPort().pos,[-14749,0,0]);fly(2);
  for(const scout of archActors('advance'))hurt(scout,2000,2000,'kinetic',false,false,combatAttackerId(expeditionShip('onda')));
  fly(2);
  let capital=expeditionShip('capital');const mounts=cedarBatteryMounts(capital);
  const stage=(m,range=650,actor=flight,pitch=.7)=>{
   const pose=cedarGunPose(capital,m),axis=V.add(V.mul(pose.base[1],Math.sin(pitch)),V.mul(pose.base[2],Math.cos(pitch)));
   actor.pos=V.add(pose.center,V.mul(axis,range));actor.vel=[0,0,0];
  };
  const tick=()=>{simTime+=.05;moveArchShip(capital,.05)};
  const untilFire=m=>{for(let i=0;i<75;i++){
   const before=bolts.length;tick();const shots=bolts.slice(before).filter(b=>b.source===capital.id&&b.mount===m.key);
   if(shots.length)return shots;
  }return []};
  const reload=()=>{save();startPilot('classic');capital=expeditionShip('capital')};`);
 return run;
}

test('Morning Bell seats eight main guns, eight twin guns and two flak guns on the hull that receives the hits',()=>{
 const run=morningBell();
 run(`const counts=[cedarMainGun,cedarDefenseGun,cedarFlakGun].map(spec=>mounts.filter(m=>m.spec===spec).length);
  const mesh=vesselHullMesh(capital),basis=V.basis(capital.yaw,capital.pitch,capital.roll);
  const checks=mounts.map(m=>{
   const p=cedarGunPose(capital,m),up=p.base[1],from=V.add(p.foot,V.mul(up,.25));
   const plate=orientedMeshContact(mesh,capital.pos,basis,capital.scale,from,V.mul(up,-1),.5);
   return !!plate&&Math.abs(plate.distance-.25)<.0001&&p.muzzles.length===(m.spec===cedarDefenseGun?2:1);
  });
  const feet=mounts.map(m=>cedarGunPose(capital,m).foot);
  stage(mounts[0]);scanShip(capital);const rows=schematicMounts(capital);`);
 assert.equal(run('counts.join()'),'8,8,2');
 assert.ok(run('checks.every(Boolean)&&feet.every((p,i)=>feet.slice(i+1).every(q=>dist(p,q)>1))'));
 assert.equal(run('rows.length'),20);
 assert.ok(run('mounts.every(m=>npcFittingStrength(m)===23076*.15)&&rows.every(m=>m.integrity===100)'));
});

test('all eighteen independent guns train within their native stops and fire the fitted barrels on a single clock',()=>{
 const run=morningBell();
 // Give every test bearing clear sky. At its regular post the rock
 // obstructs some of the lower arcs (checked separately below).
 run(`capital.cedarPost=capital.pos=V.add(capital.pos,[0,4000,0]);
  const volleys=[];
  for(const m of mounts){
   stage(m,650,flight,m.key==='k309'?1.3:.7);
   const volley=untilFire(m),pose=cedarGunPose(capital,m);
   volleys.push(volley.length===pose.muzzles.length&&volley.every((b,i)=>dist(b.pos,pose.muzzles[i])<.0001&&
    Math.abs(V.len(b.vel)-m.spec.muzzle)<.0001&&b.damage===m.spec.munitionHull*.15&&b.track===0&&
    V.dot(V.unit(b.vel),V.unit(V.sub(flight.pos,b.pos)))>.999999));
  }
  const narrow=mounts.find(m=>m.key==='k308'),seat=cedarGunPose(capital,narrow);
  const offAxis=mountToWorld([.7,.2,.7],seat.center,seat.base,500);
  const zeroPower=capital.weaponBank?.energy;
  const mainCase=mounts[0];stage(mainCase);untilFire(mainCase);const next=bolts.length;
  for(let i=0;i<9;i++)tick();const early=bolts.slice(next).filter(b=>b.mount===mainCase.key).length;
  tick();const onTime=bolts.slice(next).filter(b=>b.mount===mainCase.key).length;
  stage(mainCase,1400);for(let i=0;i<35;i++)tick();
  const outOfRange=capital.cedarGunStates[mainCase.key].target;`);
 assert.ok(run('volleys.every(Boolean)'));
 assert.ok(run('!cedarGunBearing(narrow,seat,offAxis)'));
 assert.equal(run('early'),0);assert.equal(run('onTime'),1);
 assert.ok(run('outOfRange!=="pilot"&&zeroPower===capital.weaponBank?.energy'));
});

test('a flak shell leaves unguided, burns for one second, and retains flight and firing state through reload',()=>{
 const run=morningBell();
 run(`const flak=mounts.find(m=>m.spec===cedarFlakGun);
  stage(flak,1060);const [round]=untilFire(flak),dir=V.unit(round.vel),startPoint=round.pos.slice();
  flight.pos=V.add(flight.pos,[0,900,0]);updateProjectile(round,.6);
  const shotAge=round.age,position=round.pos.slice(),state={...capital.cedarGunStates[flak.key]},clock=capital.cedarGunScan;
  reload();const loaded=bolts.find(b=>b.source===capital.id&&b.mount===flak.key&&b.age===shotAge);
  const unchanged=JSON.stringify(capital.cedarGunStates[flak.key])===JSON.stringify(state)&&capital.cedarGunScan===clock;
  const samePosition=dist(position,loaded.pos);updateProjectile(loaded,.4);const postBurn=V.len(loaded.vel);
  updateProjectile(loaded,.2);const travelled=dist(loaded.pos,startPoint);
  const before=bolts.length;
  expeditionState().silverFlight.battle.landing=true;stage(flak,400);
  for(let i=0;i<70;i++)tick();`);
 assert.ok(run('round.warhead===cedarFlakGun&&round.track===0&&loaded.warhead===cedarFlakGun&&loaded.warhead.fuse===.5&&loaded.warhead.blast===2'));
 assert.ok(run('unchanged&&samePosition===0&&Math.abs(postBurn-249.966705)<.001&&Math.abs(travelled-216.62667)<.01&&V.dot(dir,V.unit(loaded.vel))>.999999'));
 assert.ok(run('bolts.length===before'));
});

test('scanning and destroying the selected capital gun preserves its neighbors and the physical hull',()=>{
 const run=morningBell();
 run(`const mainCase=mounts[0],pose=cedarGunPose(capital,mainCase);
  stage(mainCase);scanShip(capital);doAction('trackgun:'+capital.id+':'+mainCase.key);
  const track=aimSolution(capital,600,flight.pos,true);
  capital.shield=0;const before=capital.health,axis=V.mul(pose.base[1],-1),from=V.add(pose.center,V.mul(axis,-35));
  const hit=weaponRayContact(from,axis,capital,80);
  applyProjectileImpact({who:'player',ttl:1,weaponKind:'laser',damage:npcFittingStrength(mainCase)},
    {entity:capital,mount:hit.mount,point:V.add(from,V.mul(axis,hit.distance))});
  reload();stage(mainCase);scanShip(capital);
  const rows=schematicMounts(capital),intact=rows.filter(m=>m.integrity===100).length;`);
 assert.ok(run('dist(track,V.mix(pose.center,pose.muzzle,.55))<.001&&hit.mount.key===mainCase.key'));
 assert.ok(run('capital.health===before&&capital.fittingHealth[mainCase.key]===0&&cedarBatteryMounts(capital).length===17'));
 assert.equal(run('intact'),19);
});

test('Cedar watch loses the pilot under the rock and picks up the ship as it clears the upper light',()=>{
 const run=morningBell();
 run(`const inShaft=y=>cedarLocalPoint(archPort(),[0,y,archBoreZ]);
 const watches=()=>[...Object.values(capital.cedarGunStates),...capital.cedarRails].filter(st=>st.target==='pilot').length;
 const waitForScan=()=>{for(let i=0;i<24;i++)tick()};
 flight.pos=inShaft(-365);flight.vel=[0,0,0];waitForScan();`);
 assert.equal(run('cedarWatchClear(capital,capital.pos,flight.pos)'),false);
 assert.equal(run('watches()'),0);
 run('flight.pos=inShaft(-105);waitForScan()');
 assert.equal(run('cedarWatchClear(capital,capital.pos,flight.pos)'),true);
 assert.ok(run('watches()')>0);
 run('flight.pos=inShaft(-365);waitForScan()');
 assert.equal(run('watches()'),0);
});
