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
  function flyAbove(height){flight.pos=V.add(capital.pos,[0,height,0]);flight.vel=[0,0,0]}
  function stepBattery(n){for(let i=0;i<n;i++){simTime+=.05;moveArchShip(capital,.05)}}
  function reload(){save();startPilot('classic');capital=expeditionShip('capital');state=expeditionState();runway=state.silverFlight}
  const launched=()=>bolts.filter(b=>b.source===capital.id&&b.warhead);
 `);
 return run;
}

test('the Cedar battleship trains two physical KM rails and honors their own clocks, range and landing orders',()=>{
 const run=galleryBattle();
 assert.equal(run("world.filter(e=>e.cedarMissileBattery).length"),1);
 assert.equal(run("mounts.map(m=>m.key).join(',')"),'km1,km2');
 assert.ok(run('dist(pose(0).pos,pose(1).pos)>10'));
 run('flyAbove(-500);stepBattery(90);flyAbove(1700);stepBattery(90)');
 assert.equal(run('launched().length'),0);
 run('flyAbove(500);stepBattery(30)');
 assert.equal(run('launched().length'),2);
 assert.ok(run('launched().every(b=>Math.abs(V.len(b.vel)-66.699997)<.001&&b.track===2.90333&&b.missileIndex==null&&b.warhead.blast===16)'));
 assert.ok(run('launched().every((b,i)=>dist(b.pos,pose(i).muzzle)<2&&V.dot(V.unit(b.vel),pose(i).axis)>.99)'));
 run('const remaining=capital.cedarRails.map(rail=>rail.reload);const airborne=launched()[0];updateProjectile(airborne,.07);reload()');
 assert.ok(run('launched().length===2&&launched()[0].age===airborne.age&&dist(launched()[0].pos,airborne.pos)===0'));
 assert.ok(run('capital.cedarRails.every((rail,i)=>rail.reload===remaining[i])'));
 run('flyAbove(500);stepBattery(Math.floor(Math.min(...remaining)/.05)-1)');
 assert.equal(run('launched().length'),2);
 run('stepBattery(3)');
 assert.equal(run('launched().length'),4);
 run('runway.battle.landing=true;stepBattery(120)');
 assert.equal(run('launched().length'),4);
});

test('a scanned Cedar missile carriage can be tracked and disarmed without silencing its neighbor',()=>{
 const run=galleryBattle();
 run(`flyAbove(450);scanShip(capital);const rows=schematicMounts(capital);
  doAction('trackgun:'+capital.id+':km1');const tracked=aimSolution(capital,600,flight.pos,true);
  capital.shield=0;const deck=pose(0),from=V.add(deck.pos,V.mul(deck.base[1],40)),incoming=V.mul(deck.base[1],-1);
  const hit=weaponRayContact(from,incoming,capital,60);
  const point=V.add(from,V.mul(incoming,hit.distance));
  applyProjectileImpact({who:'player',ttl:1,weaponKind:'laser',damage:npcFittingStrength(mounts[0])}, {entity:capital,mount:hit.mount,point});
  reload();flyAbove(450);stepBattery(30);`);
 assert.ok(run('rows.length===2&&rows.every(m=>m.integrity===100)'));
 assert.ok(run('dist(tracked,deck.pos)<.001'));
 assert.equal(run('hit.mount?.key'),'km1');
 assert.equal(run('capital.fittingHealth.km1'),0);
 assert.ok(run('launched().length===1&&launched()[0].mount==="km2"'));
});

test('an airborne capital salvo retains its allied target after a campaign reload and coasts after losing it',()=>{
 const run=galleryBattle();
 run(`flyAbove(2200);let ally=expeditionShip('onda');ally.pos=V.add(capital.pos,[0,510,0]);ally.vel=[0,0,0];
  stepBattery(30);const pair=launched(),oldId=ally.id;pair.forEach(b=>updateProjectile(b,.06));reload();
  ally=expeditionShip('onda');const relocked=launched().map(b=>b.victim===ally.id&&b.track>0);
  ally.dead=true;const pos=launched()[0].pos.slice();updateProjectile(launched()[0],.04);`);
 assert.ok(run('ally.id!==oldId'));
 assert.equal(run('relocked.join(",")'),'true,true');
 assert.ok(run('launched()[0].track===0&&dist(launched()[0].pos,pos)>0'));
});
