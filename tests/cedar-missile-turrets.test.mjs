import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function galleryBattle(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',port:null,
  mission:{source:'story',index:8,step:2,n:0,system:'Tohoku',archRevision:2}});
  spawnLocal();enterFlight();
  let state=expeditionState(),runway=state.silverFlight;
  const tick=()=>{if(radio)radio.time=0;updateArchFlight(.1)};
  flight.pos=V.add(laneRoutePort('Ryuku Base').pos,[0,1100,0]);for(let i=0;i<22;i++)tick();
  flight.pos=V.add(archPort().pos,[-14749,0,0]);tick();
  let capital=expeditionShip('capital');runway.battle.sighted=true;
  const mounts=npcLauncherMounts(capital);
  const pose=i=>cedarTurretPose(capital,mounts[i]);
  function broadside(i,range,vessel=flight){
   const seat=pose(i);vessel.pos=V.add(seat.pos,V.mul(seat.base[1],range));vessel.vel=[0,0,0];
  }
  function stepBattery(n){for(let i=0;i<n;i++){simTime+=.05;moveArchShip(capital,.05)}}
  function reload(){save();startPilot('classic');capital=expeditionShip('capital');state=expeditionState();runway=state.silverFlight}
  const launched=()=>bolts.filter(b=>b.source===capital.id&&b.warhead===cedarMissile);
  function untilLaunch(count){for(let i=0;i<65&&launched().length<count;i++)stepBattery(1)}
 `);
 return run;
}

test('the Cedar battleship trains two physical KM rails and honors their own clocks, range and landing orders',()=>{
 const run=galleryBattle();
 assert.equal(run("world.filter(e=>e.cedarMissileBattery).length"),1);
 assert.equal(run("mounts.map(m=>m.key).join(',')"),'km1,km2');
 assert.ok(run('dist(pose(0).pos,pose(1).pos)>10'));
 run('broadside(0,1750);stepBattery(90)');
 assert.equal(run('launched().length'),0);
 run("broadside(0,500);untilLaunch(1)");
 assert.equal(run('launched().map(b=>b.mount).join(",")'),'km1');
 run("const wing=expeditionShip('onda');broadside(1,480,wing);untilLaunch(2)");
 assert.equal(run('launched().map(b=>b.mount).join(",")'),'km1,km2');
 assert.ok(run('launched()[0].victim==null&&launched()[1].victim===wing.id'));
 assert.ok(run('launched().every(b=>Math.abs(V.len(b.vel)-66.699997)<.001&&b.track===2.90333&&b.missileIndex==null&&b.warhead.blast===16)'));
 assert.ok(run('launched().every((b,i)=>dist(b.pos,pose(i).muzzle)<2&&V.dot(V.unit(b.vel),pose(i).axis)>.99)'));
 run('const remaining=capital.cedarRails.map(rail=>rail.reload);const airborne=launched()[0];updateProjectile(airborne,.07);reload()');
 assert.ok(run('launched().length===2&&launched()[0].age===airborne.age&&dist(launched()[0].pos,airborne.pos)===0'));
 assert.ok(run('capital.cedarRails.every((rail,i)=>rail.reload===remaining[i])'));
 run('broadside(0,500);stepBattery(Math.floor(Math.min(...remaining)/.05)-1)');
 assert.equal(run('launched().length'),2);
 run('stepBattery(3)');
 assert.equal(run('launched().length'),3);
 run('runway.battle.landing=true;stepBattery(120)');
 assert.equal(run('launched().length'),3);
});

test('a scanned Cedar missile carriage can be tracked and disarmed without silencing its neighbor',()=>{
 const run=galleryBattle();
 run(`broadside(0,450);scanShip(capital);const rows=schematicMounts(capital).filter(m=>m.spec===cedarMissile);
  doAction('trackgun:'+capital.id+':km1');const tracked=aimSolution(capital,600,flight.pos,true);
  capital.shield=0;const deck=pose(0),from=V.add(deck.pos,V.mul(deck.base[1],40)),incoming=V.mul(deck.base[1],-1);
  const hit=weaponRayContact(from,incoming,capital,60);
  const point=V.add(from,V.mul(incoming,hit.distance));
  applyProjectileImpact({who:'player',ttl:1,weaponKind:'laser',damage:npcFittingStrength(mounts[0])}, {entity:capital,mount:hit.mount,point});
  reload();broadside(0,450);stepBattery(60);const blocked=launched().length;reload();broadside(1,450);stepBattery(60);`);
 assert.ok(run('rows.length===2&&rows.every(m=>m.integrity===100)'));
 assert.ok(run('dist(tracked,deck.pos)<.001'));
 assert.equal(run('hit.mount?.key'),'km1');
 assert.equal(run('capital.fittingHealth.km1'),0);
 assert.equal(run('blocked'),0);
 assert.ok(run('launched().length===1&&launched()[0].mount==="km2"'));
});

test('an airborne capital salvo retains its allied target after a campaign reload and coasts after losing it',()=>{
 const run=galleryBattle();
 run(`broadside(1,2250);let ally=expeditionShip('onda');broadside(0,510,ally);
  stepBattery(60);const pair=launched(),oldId=ally.id;pair.forEach(b=>updateProjectile(b,.06));reload();
  ally=expeditionShip('onda');const relocked=launched().map(b=>b.victim===ally.id&&b.track>0);
  ally.dead=true;const pos=launched()[0].pos.slice();updateProjectile(launched()[0],.04);`);
 assert.ok(run('ally.id!==oldId'));
 assert.equal(run('relocked.join(",")'),'true');
 assert.ok(run('launched()[0].track===0&&dist(launched()[0].pos,pos)>0'));
});

test('the aft flank mounts meet real hull plates and retain the reload phase of an older deck-mounted rail',()=>{
 const run=galleryBattle();
 run(`const seats=mounts.map(m=>cedarHullSeat(capital.model,cedarCapitalBounds,m));
  const mesh=vesselHullMesh(capital);
  const depths=seats.flatMap(s=>[-1,0,1].flatMap(x=>[-1,0,1].map(z=>{
   const point=mountToWorld([x*.625*.055,.04,z*.525*.055],s.surface,s.basis,1);
   return meshContact(mesh,point,V.mul(s.normal,-1),.06)?.distance;
  })));
  capital.cedarRails=[{axis:[0,0,1],reload:2.5},null];reload();
  const oldPose=pose(0);broadside(0,450);stepBattery(1);const newPose=pose(0);
  const headingRetained=V.dot(oldPose.axis,newPose.axis),clock=capital.cedarRails[0].reload;reload();`);
 assert.ok(run('seats[0].surface[0]<0&&seats[1].surface[0]>0&&seats.every(s=>s.surface[2]<-.65)'));
 assert.ok(run('seats[0].normal[0]<-.93&&seats[1].normal[0]>.93'));
 assert.ok(run('depths.every(x=>Math.abs(x-.04)<.0015)'));
 assert.ok(run('headingRetained>.999&&capital.cedarRails[0].flank'));
 assert.ok(run('Math.abs(clock-2.45)<1e-7&&capital.cedarRails[0].reload===clock'));
});
