import test from 'node:test';
import assert from 'node:assert/strict';
import {game,finite} from './helpers/legacy-game.mjs';
import {legacyPassageGame} from './helpers/flight-fixtures.mjs';

test('the same local fitting reaches exactly the same world point through turns and rolls',()=>{
 const run=game();
 run(`for(const angles of [[0,0,0],[.53,-1.1,2.9],[-3.12,1.57,-2.67]]){
  const axes=V.basis(...angles),position=[1e6,-198.25,771.65];
  for(const scale of [-.7,0,.03,1,124.08])for(const local of [[.55,-.38,-1],[0,1,0],[200,-89,17]]){
   const expected=V.add(position,V.add(V.mul(axes[0],local[0]*scale),
    V.add(V.mul(axes[1],local[1]*scale),V.mul(axes[2],local[2]*scale))));
   const point=mountToWorld(local,position,axes,scale);
   if(!expected.every((v,i)=>Object.is(v,point[i])))throw Error('Mount drift');
  }
 }`);
});

test('legacy jump entry preserves incoming motion and joins the portal passage continuously',()=>{
 for(const kind of ['gate','hole']){const run=legacyPassageGame();run(`let portal=world.find(e=>e.kind==='${kind}'&&e.destination==='Colorado');flight.pos=V.add(portal.pos,[10,5,-90]);flight.vel=[12,-3,72];flight.yaw=.6;flight.pitch=.2;flight.roll=.3;let initial=flight.pos.slice();transitStart(portal);let path=transit;updateTransit(0)`);
 assert.ok(run('dist(initial,flight.pos)')<1e-10);assert.ok(run('dist(flight.vel,[12,-3,72])')<1e-10);assert.equal(run('flight.yaw'),.6);
 assert.ok(run('dist(playerLanePose(path.entry,path.align).pos,playerLanePose(path.passage,0).pos)')<1e-10);assert.ok(run('dist(playerLanePose(path.entry,path.align).vel,playerLanePose(path.passage,0).vel)')<1e-10);
 run('updateTransit(path.align-1e-6);let before=flight.vel.slice();updateTransit(2e-6)');assert.ok(run('dist(before,flight.vel)')<.001);assert.equal(run(finite),true);
 }
});
test('legacy jump passage velocity matches rendered movement and destination release points outward',()=>{
 const run=legacyPassageGame();run(`let portal=world.find(e=>e.kind==='gate'&&e.destination==='Colorado');flight.pos=V.add(portal.pos,[0,0,-90]);transitStart(portal);let path=transit;let error=Math.max(...[path.entry,path.passage].map(part=>{let age=part.duration*.4,e=1e-5;return dist(playerLanePose(part,age).vel,V.mul(V.sub(playerLanePose(part,age+e).pos,playerLanePose(part,age-e).pos),1/(2*e)))}));let destination=portal.destination;updateTransit(path.align+path.duration)`);
 assert.ok(run('error')<1e-5);assert.equal(run('p.system'),run('destination'));assert.equal(run('transit'),null);assert.equal(run('flight.speed'),60);assert.ok(run('V.dot(flight.vel,flight.direction[2])')>59.9);assert.equal(run(finite),true);
});

test('legacy jump tunnel stays opaque and phase-continuous through the system handoff',()=>{
 const run=legacyPassageGame();run(`let portal=world.find(e=>e.kind==='gate'&&e.destination==='Colorado');flight.pos=V.add(portal.pos,[0,0,-90]);transitStart(portal);let duration=transit.align+transit.duration;let entryOpacity=jumpPresentation().opacity;updateTransit(duration-1e-6);let before=jumpPresentation();updateTransit(1e-6);let after=jumpPresentation()`);
 assert.equal(run('entryOpacity'),0);assert.equal(run('before.opacity'),1);assert.equal(run('after.opacity'),1);assert.ok(run('Math.abs(before.phase-after.phase)')<.00001);
 run('updateFlight(.15)');assert.equal(run('jumpPresentation().opacity'),1);run('updateFlight(.425)');assert.ok(Math.abs(run('jumpPresentation().opacity')-.5)<1e-8);run('updateFlight(.425)');assert.equal(run('jumpPresentation()'),null);
});
test('jump presentation clears on a fresh world and never covers trade lanes',()=>{
 const run=game();run(`jumpArrival={age:.2,phase:2,hole:false};spawnLocal();transitStart(world.find(e=>e.kind==='lane'))`);assert.equal(run('jumpPresentation()'),null);assert.equal(run('jumpArrival'),null);
});

test('scan reports retain actual cargo and equipment until refreshed in range',()=>{
 const run=game();run(`world=[];flight.pos=[0,0,0];let e=makeEnemy([0,0,100]);e.cargo={Water:7};e.gunIndex=3;scanShip(e);let weapon=e.scanReport.weapon;e.cargo.Water=2;e.gunIndex=4;e.shield=1;let oldText=scanReportBody(e)`);
 assert.equal(run('e.scanReport.cargo.Water'),7);assert.equal(run('weapon'),run('U.guns[3].name'));assert.match(run('oldText'),/7 × Water/);assert.equal(run('e.scanReport.shield===1'),false);
 run('scanShip(e)');assert.equal(run('e.scanReport.cargo.Water'),2);assert.equal(run('e.scanReport.weapon'),run('U.guns[4].name'));assert.equal(run('e.scanReport.shield'),1);
});
test('flight and contact controls resolve ordinary manifests at two kilometres while permit checks require a closer approach',()=>{
 const run=game();run(`world=[];flight.pos=[0,0,0];const vessel=makeEnemy([0,0,1900]);
  focusId=vessel.id;vessel.cargo={Water:3};scanTarget();const atRange=vessel.scanReport?.cargo.Water;
  vessel.cargo.Water=6;vessel.pos=[0,0,2000+vessel.r];scanTarget();const atEdge=vessel.scanReport.cargo.Water;
  vessel.cargo.Water=9;vessel.pos[2]+=.1;scanTarget();
  const outside=vessel.scanReport.cargo.Water;vessel.pos[2]=1200;vessel.boardHauler=true;
  const hauler=scanShip(vessel)&&vessel.scanReport.cargo.Water===9;
  vessel.recoveryRole='carrier';p.mission={source:'job',recovery:{identified:false}};scanShip(vessel);
  const unsealed=!p.mission.recovery.identified&&!inInspectionRange(vessel);
  vessel.pos[2]=700+vessel.r;const near=inInspectionRange(vessel);delete vessel.scanReport;
  const ordinary=scanReportBody(vessel);`);
 assert.equal(run('atRange'),3);assert.equal(run('atEdge'),6);assert.equal(run('outside'),6);
 assert.ok(run('hauler&&unsealed&&near'));assert.match(run('ordinary'),/within 2.0 km/);
});
test('remote, docked and transit scans cannot reveal changed manifests',()=>{
 const run=game();run(`world=[];flight.pos=[0,0,0];let e=makeEnemy([0,0,100]);e.cargo={Water:7};scanShip(e);e.cargo.Water=20;e.pos=[0,0,2001+e.r]`);assert.equal(run('scanShip(e)'),false);assert.equal(run('e.scanReport.cargo.Water'),7);
 run('e.pos=[0,0,100];e.docked=true');assert.equal(run('scanShip(e)'),false);run('e.docked=false;transit={lane:true}');assert.equal(run('scanShip(e)'),false);assert.equal(run('e.scanReport.cargo.Water'),7);
});

test('NPC gun banks match hull mount count and scanned weapons match emitted projectiles',()=>{
 const run=game();run(`world=[];let e=makeEnemy([0,0,100]);e.model=0;e.gunIndex=0;localProfile.gunCatalog=[0,1];e.yaw=Math.PI;flight.pos=[0,0,0];scanShip(e);fireNpcGuns(e,[0,0,-1],null)`);
 assert.equal(run('bolts.length'),run('U.ships[0].mounts'));assert.equal(run('JSON.stringify(bolts.map(b=>b.weaponIndex))'),run('JSON.stringify(e.scanReport.weapons.map(m=>m.index))'));assert.equal(run('new Set(bolts.map(b=>b.pos.join())).size'),run('bolts.length'));assert.ok(Math.abs(run('bolts.reduce((n,b)=>n+b.damage,0)')-run('e.scanReport.weapons.reduce((sum,m)=>sum+npcSalvoDamage(e,U.guns[m.index],e.scanReport.weapons.length),0)'))<1e-9);
});
test('NPC beam mounts emit visible beams and respect nearest obstruction without hitting their source',()=>{
 const run=game();run(`world=[];flight.pos=[0,0,0];let e=makeEnemy([0,0,100]);e.structure=true;e.r=8;e.yaw=Math.PI;e.gunIndex=U.guns.findIndex(g=>g.beam);let cover=add('station','Cover',[0,0,50],{r:15,scale:7});let shield=p.shield;fireNpcGuns(e,[0,0,-1],null)`);
 assert.equal(run('beamShots.length'),1);assert.ok(run('beamShots[0].to[2]')>50);assert.equal(run('p.shield'),run('shield'));run('cover.dead=true;advanceNpcWeapons(e,1/U.guns[e.gunIndex].rate);fireNpcGuns(e,[0,0,-1],null)');assert.ok(run('p.shield')<run('shield'));assert.equal(run('bolts.length'),0);
});
test('NPC equipment drops select an actual mounted weapon',()=>{const run=game();run(`world=[];p.credits=1e6;let e=makeEnemy([0,0,100]);e.model=0;localProfile.gunCatalog=[0,1];let mounts=npcWeaponMounts(e);let drops=[0,.02,.05,.079].map(roll=>dropShipEquipment(e,roll).equipmentIndex)`);assert.equal(run('drops.every(index=>mounts.some(m=>m.index===index))'),true);});

test('NPC forward guns obey a forward cone while rear defense uses actual turret mounts',()=>{
 const run=game();run(`world=[];let e=makeEnemy([0,0,100]);e.model=U.ships.findIndex(s=>s.turrets>=3);e.yaw=0;e.pitch=0;e.roll=0;e.gunIndex=0;localProfile.gunCatalog=[0];flight.pos=[0,0,0];let mounts=npcWeaponMounts(e),fired=fireNpcGuns(e,[0,0,-1],null)`);
 assert.equal(run('fired'),run('U.ships[e.model].turrets'));assert.equal(run('bolts.every(b=>String(b.mount).startsWith("t"))'),true);assert.equal(run('beamShots.every(b=>String(b.mount).startsWith("t"))'),true);
 run('bolts=[];beamShots=[];e.model=0');assert.equal(run('fireNpcGuns(e,[0,0,-1],null)'),0);assert.equal(run('fireNpcGuns(e,[0,0,1],null)'),run('U.ships[0].mounts'));
});
test('NPC turrets defend a disrupted retreat but stay silent during cruise charge and cruise',()=>{
 const run=game();run(`world=[];flight.pos=[0,0,0];let e=makeEnemy([0,0,100]);e.model=U.ships.findIndex(s=>s.turrets>=3);e.health=1;e.fleeing=true;e.cruiseDisabled=5;e.yaw=0;e.pitch=0;e.roll=0;e.fire=0;e.retaliating=true;updateNpcEscape(e,.01);defendNpcRetreat(e,.01);let count=bolts.length+beamShots.length`);assert.ok(run('count')>0);assert.equal(run('e.fire'),2.5);
 run('bolts=[];beamShots=[];e.fire=0;e.cruiseCharge=.5;defendNpcRetreat(e,.01)');assert.equal(run('bolts.length+beamShots.length'),0);run('e.cruiseCharge=0;e.cruise=true');assert.equal(run('fireNpcGuns(e,[0,0,-1],null)'),0);
});

test('visible player gun mount tracks aim and recoils back to its attachment',()=>{
 const run=game();run(`flight.pos=[0,0,0];flight.direction=V.basis();aimAt=()=>({hit:[20,0,100]});updatePlayerEquipment(1);let spec=gun(),rest=playerMountPose(0,false,spec);flight.mountFired={'0':simTime};simTime+=.125;let kick=playerMountPose(0,false,spec);simTime+=.2;let settled=playerMountPose(0,false,spec)`);assert.ok(run('rest.axis[0]')>0);assert.ok(run('dist(rest.center,kick.center)')>.2);assert.ok(run('dist(rest.center,settled.center)')<1e-10);assert.ok(run('dist(rest.muzzle,V.add(rest.center,V.mul(rest.axis,.72)))')<1e-10);
});
test('external equipment rendering uses installed weapon identities and is absent inside cockpit',()=>{
 const run=game();run(`let rendered=[];renderer.mesh=(key)=>rendered.push(key);p.mounts=[0,1];flight.view='chase';renderWorld(chaseCam(0));let external=rendered.slice();rendered=[];flight.view='cockpit';renderWorld(chaseCam(0))`);assert.equal(run(`external.includes('mounted-gun-0')&&external.includes('mounted-gun-1')&&external.includes(missileRackFrame().key)`),true);assert.equal(run(`rendered.includes(missileRackFrame().key)`),false);
});
test('player missiles launch from the external rack and retain their projectile model',()=>{
 const run=game();run(`world=[];let e=makeEnemy(forwardPoint(200));focusId=e.id;let start=missileLaunchPosition();secondary()`);assert.ok(run('dist(bolts[0].pos,start)')<1e-10);assert.equal(run('bolts[0].missileModel'),true);assert.equal(run('bolts[0].missileKind'),run('U.secondaries[p.secondary].kind'));
});

test('weapon articulation keeps base fixed while yoke and recoiling barrel move independently',()=>{
 const run=game();run(`let draws=[];renderer.mesh=(key,build,pos,scale,basis)=>draws.push({key,pos:pos.slice(),basis:basis.map(v=>v.slice())});let anchor=[1,2,3],axis=V.unit([1,.6,1]),center=V.sub(anchor,V.mul(axis,.2));renderArticulatedWeapon(0,anchor,axis,center,V.basis(.2,.1,.4));`);
 assert.equal(run('draws.length'),3);assert.equal(run('JSON.stringify(draws[0].pos)'),run('JSON.stringify(anchor)'));assert.equal(run('JSON.stringify(draws[1].pos)'),run('JSON.stringify(anchor)'));assert.equal(run('JSON.stringify(draws[2].pos)'),run('JSON.stringify(center)'));assert.ok(run('dist(draws[0].basis[2],draws[2].basis[2])')>.1);assert.ok(Math.abs(run('V.dot(draws[1].basis[2],V.basis(.2,.1,.4)[1])'))<1e-10);
});
test('weapon aim basis remains orthonormal at vertical aim and respects banked hull orientation',()=>{
 const run=game();assert.equal(run(`[false,true].every(ventral=>{const b=V.basis(.4,.2,.7);return [b[1],V.mul(b[1],-1),b[2]].every(axis=>{const q=equipmentAimBasis(axis,b,ventral);return q.flat().every(Number.isFinite)&&q.every(v=>Math.abs(V.len(v)-1)<1e-8)&&Math.abs(V.dot(q[0],q[2]))<1e-8&&Math.abs(V.dot(q[1],q[2]))<1e-8})})`),true);
});

test('mounted aim converges smoothly and consistently at 30 60 and 144 Hz',()=>{
 const results=[];for(const hz of [30,60,144]){const run=game();run(`let state={yaw:0,pitch:0},desired=V.unit([1,.3,1]);let first=dampMountAim(state,desired,1/${hz},false,0);for(let i=0;i<${hz};i++)state=dampMountAim(state,desired,1/${hz},false,0)`);assert.ok(run('first.yaw')>0&&run('first.yaw')<Math.PI/4);results.push(JSON.parse(run('JSON.stringify(state.axis)')));}
 for(const axis of results)assert.ok(Math.hypot(...axis.map((v,i)=>v-results[0][i]))<1e-10);
});
test('mounted guns stay within their cone and dorsal ventral turret limits while crossing rear headings',()=>{
 const run=game();assert.equal(run(`[false,true].every(turret=>[0,1].every(slot=>{let state={yaw:3.13,pitch:0};for(const axis of [[0,0,-1],[0,-1,0],[0,1,0],[-.01,0,-1]])for(let i=0;i<60;i++){state=dampMountAim(state,V.unit(axis),1/60,turret,slot);if(!state.axis.every(Number.isFinite)||(!turret&&state.axis[2]<.5-1e-8)||(turret&&state.axis[1]*(slot%2?-1:1)<-.06000001))return false;}return true}))`),true);
 const delta=run(`dampMountAim({yaw:Math.PI-.01,pitch:0},V.unit([-.01,0,-1]),.01,true,0).yaw`);assert.ok(Math.abs(Math.abs(delta)-Math.PI)<.02);
});
test('projectiles leave the visible moving barrel rather than snapping to the desired aim',()=>{
 const run=game();run(`world=[];flight.pos=[0,0,0];flight.direction=V.basis();aimAt=()=>({hit:[50,0,100]});updatePlayerEquipment(.01);let pose=playerMountPose(0,false,gun());firePrimary()`);assert.equal(run('bolts.length'),1);assert.ok(run('dist(bolts[0].pos,pose.muzzle)')<1e-10);assert.ok(run('dist(V.unit(bolts[0].vel),pose.axis)')<1e-10);assert.ok(run('pose.axis[0]')<.2);
});

test('rapid-fire recoil pulses preserve barrel position at the next shot and settle after firing',()=>{
 const run=game();run(`markMountFired(flight,'0');simTime+=.125;let before=mountRecoil(flight,'0');markMountFired(flight,'0');let after=mountRecoil(flight,'0');simTime+=.02;let combined=mountRecoil(flight,'0');simTime+=.3`);assert.equal(run('before'),run('after'));assert.ok(run('combined')>run('before'));assert.equal(run(`mountRecoil(flight,'0')`),0);
});

test('NPC turret tracking advances between volleys and its muzzle matches emitted fire',()=>{
 const run=game();run(`world=[];let e=makeEnemy([0,0,100]);e.model=7;e.yaw=0;e.pitch=0;e.roll=0;let mounts=npcWeaponMounts(e),turret=mounts.find(m=>m.turret);updateNpcEquipment(e,[0,0,-1],.01);let initial=npcMountPose(e,turret,mounts);updateNpcEquipment(e,[0,0,-1],.2);let later=npcMountPose(e,turret,mounts);fireNpcGuns(e,[0,0,-1],null,true);let shot=bolts.find(b=>b.mount===turret.key),beam=beamShots.find(b=>b.mount===turret.key)`);
 assert.ok(run('V.dot(initial.axis,[0,0,-1])')<run('V.dot(later.axis,[0,0,-1])'));assert.ok(run('dist(shot?shot.pos:beam.from,later.muzzle)')<1e-10);assert.ok(run('shot?dist(V.unit(shot.vel),later.axis):dist(V.unit(V.sub(beam.to,beam.from)),later.axis)')<1e-8);
});
test('idle NPC mounts return smoothly to rest and rotate with a banking hull',()=>{
 const run=game();run(`let e=makeEnemy([0,0,100]);e.model=7;e.yaw=0;e.pitch=0;e.roll=0;updateNpcEquipment(e,[1,0,0],.3);let mounts=npcWeaponMounts(e),m=mounts[0],before=e.mountAim[m.key].yaw;updateNpcEquipment(e,null,.01);let after=e.mountAim[m.key].yaw;e.roll=.8;let pose=npcMountPose(e,m,mounts),local=localWeaponAxis(pose.axis,npcSocket(e,m,V.basis(e.yaw,e.pitch,e.roll)).basis)`);assert.ok(run('after')>0&&run('after')<run('before'));assert.ok(run('dist(local,e.mountAim[m.key].axis)')<1e-10);
});

test('external missile rack empties its fired rail and feeds a replacement during cooldown',()=>{
 const run=game();run(`world=[];let e=makeEnemy(forwardPoint(200));focusId=e.id;p.missiles=8;let ready=missileRackRounds(),start=missileLaunchPosition();secondary();let immediate=missileRackRounds();simTime+=1.2;let halfway=missileRackRounds().find(r=>r.slot===0);simTime+=.8;let loaded=missileRackRounds().find(r=>r.slot===0)`);
 assert.equal(run('ready.length'),4);assert.equal(run('immediate.length'),3);assert.equal(run('immediate.some(r=>r.slot===0)'),false);assert.ok(Math.abs(run('halfway.feed')-.5)<1e-8);assert.equal(run('loaded.feed'),1);assert.ok(run('dist(start,bolts[0].pos)')<1e-10);assert.equal(run('p.missiles'),7);
});
test('missile racks respect remaining ammunition and single-rail torpedo launchers',()=>{
 const run=game();run(`world=[];let e=makeEnemy(forwardPoint(200));focusId=e.id;p.missiles=1;secondary()`);assert.equal(run('missileRackRounds().length'),0);
 run(`p.secondary=U.secondaries.findIndex(s=>s.kind==='torpedo');p.missiles=5;flight.missileCD=0;secondary()`);assert.equal(run('missileRackCapacity()'),1);assert.equal(run('missileRackRounds().length'),0);run('simTime+=2');assert.equal(run('missileRackRounds().length'),1);
});
