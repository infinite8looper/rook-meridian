import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';
import {furnaceAreaSetup} from './helpers/flight-fixtures.mjs';

test('a volley skips distant hulls but still catches a fast crossing and an expiring shot',()=>{
 const run=game();
 run(`world=[];const runnerShip=makeEnemy([100,0,0]);world=[runnerShip];runnerShip.shield=100;
 vesselStepOrigins=new Map([[runnerShip,[-100,0,0]]]);
 const shot={who:'player'},crossing=t=>projectileImpact(shot,[0,0,-2],[0,0,2],null,t);
 const expected=crossing(1),check=weaponRayContact;let visits=0;
 weaponRayContact=(...args)=>{visits++;return check(...args)};
 volleyBounds=new Map();
 const far=()=>projectileImpact(shot,[0,0,1000],[0,0,1010]);
 far();far();`);
 assert.equal(run('visits'),1);
 assert.ok(run('expected?.entity===runnerShip&&crossing(1)?.fraction===expected.fraction'));
 assert.ok(run('crossing(.5)?.entity===runnerShip&&crossing(.1)===null'));
});

test('the Forge perimeter skips distant contact tests but preserves crossing, near miss and nearest hit',()=>{
 const run=game();
 run(`const girder={kind:'kesselFrame',id:11,r:105,pos:[0,0,0],size:[9,11,192],scale:1,yaw:0,pitch:0,roll:0},
  hazard={kind:'hazard',id:12,r:7,pos:[-60,0,0],scale:2},shot={who:'player'};
 world=[girder,hazard];
 const check=weaponRayContact;let visits=0;
 weaponRayContact=(...args)=>{visits++;return check(...args)};
 const cross=y=>projectileImpact(shot,[-200,y,0],[200,y,0]);
 projectileImpact(shot,[1000,0,0],[900,0,0]);`);
 assert.equal(run('visits'),0);
 assert.ok(run('cross(0)?.entity===hazard&&cross(80)===null'));
 assert.ok(run('projectileImpact(shot,[-67.1,0,0],[-66.9,0,0])?.entity===hazard'));
 run('hazard.dead=true');
 assert.ok(run('cross(0)?.entity===girder'));
});

test('a short segment skips distant scenery while a long crossing still sees the exact surface',()=>{
 const run=game();
 run(`const rocks=world.filter(e=>e.kind==='rock'),rings=world.filter(e=>e.kind==='lane');
 world=[...rings,...rocks];const rock=rocks[0],shot={who:'player'};
 const check=weaponRayContact;let visits=0;
 weaponRayContact=(...args)=>{visits++;return check(...args)};
 projectileImpact(shot,[1e6,1e6,1e6],[1e6,1e6,1e6+10]);`);
 assert.ok(run('rocks.length&&rings.length&&visits===0'));
 run(`world=[rock];const origin=V.add(rock.pos,[0,0,-2500]),end=V.add(rock.pos,[0,0,2500]);
 const hit=projectileImpact(shot,origin,end),exact=check(origin,[0,0,1],rock,5000);`);
 assert.ok(run('hit?.entity===rock&&Math.abs(hit.fraction*5000-exact.distance)<1e-6'));
});

test('cruiser fittings reuse the local mesh and contact tree across poses',()=>{
 const run=game();
 assert.ok(run('[Landmarks.cruiserCradle,Landmarks.cruiserBarrels].every(build=>contactTree(build())===contactTree(build()))'));
});

test('named campaign carrier materializes and remains a real berth after mission completion and reload',()=>{const run=game();run(`stationPage=()=>{mode='station'};p.slot='classic';p.chapter=9;let def=allStory()[9];p.system=def.steps.at(-1).system;p.port=null;spawnLocal();p.mission={source:'story',index:9,kesselRevision:1,step:def.steps.length-1,n:0,system:p.system};buildStage(false);let carrier=obj();`);assert.equal(run('carrier.name'),'Battleship Night Ferry');assert.equal(run('carrier.carrier'),true);assert.equal(run('carrier.model'),37);assert.equal(run('portOwner(carrier)'), 'The Order');run(`flight.pos=V.add(carrier.pos,[0,0,fieldRange(carrier)-1]);interact(carrier);finishApproach();showKesselRoom();while(p.mission)kesselRoomAction('next');p=JSON.parse(JSON.stringify(p));spawnLocal(true)`);assert.equal(run('p.port'),'Battleship Night Ferry');assert.equal(run(`world.filter(e=>e.name==='Battleship Night Ferry').length`),1);assert.equal(run(`world.find(e=>e.name===p.port).carrier`),true);assert.equal(run('rescueLine("brief")'),'bunk','the briefing waits for the pilot');run('showPresidentialRoom()');assert.equal(run('lastPortTab'),'president');run("for(let i=0;rescueLine('brief')!=='offer';i++){if(i>40)throw Error('The briefing stopped at '+rescueLine('brief'));presidentialAction('next')}presidentialAction('later');launch()");assert.equal(run('flight.sequence.port.name'),'Battleship Night Ferry');run(`p.port='Battleship Night Ferry'`);assert.equal(run(`dealerStock('ship').includes(30)`),true);});
test('missing named campaign destination cannot be satisfied by an unrelated station',()=>{const run=game();run(`p.slot='classic';let berth=allStory()[0].steps.findIndex(s=>s.kind==='dock');allStory()[0].steps[berth].targetName='Missing story berth';p.mission={source:'story',index:0,step:berth,n:0,system:p.system};buildStage(false);stationPage=()=>{};dockAt(world.find(e=>e.kind==='station'))`);assert.equal(run('objectiveId'),null);assert.equal(run('p.chapter'),0);assert.equal(run('p.mission.step===berth'),true);});
test('combat equipment salvage preserves weapon identity and excludes structures',()=>{const run=game();run(`world=[];p.credits=2e6;let e=makeEnemy([0,0,100]);e.gunIndex=U.guns.findIndex(g=>g.kind==='nomad');let pod=dropShipEquipment(e,0)`);assert.equal(run('pod.equipmentIndex===e.gunIndex'),true);assert.equal(run('dropShipEquipment(e,1)'),null);run('e.structure=true');assert.equal(run('dropShipEquipment(e,0)'),null);});
test('a destroyed ship leaves each kind of mounted gun by the pilot’s worth and the gun’s class',()=>{
 const run=game();
 assert.equal(run('weaponDropWorth.join()'),'0,5000,8000,11000,25396,45000,75000,110000,140000,170000,646965');
 // The 220 surveyed counter models by class: guns, then turrets.
 assert.equal(run("[false,true].map(turret=>[1,2,3,4,5,6,7,8,9].map(tier=>U.guns.filter(g=>GunMarkets.requirements(g)&&!!g.turret===turret&&g.tier===tier).length).join()).join(' ')"),'4,8,9,17,21,32,22,20,9 4,3,5,9,12,19,10,13,3');
 assert.equal(run("U.guns.find(g=>g.registry==='Heavy Flashpoint').tier"),8);
 run(`var first=U.guns.find(g=>g.tier===1&&!g.turret&&GunMarkets.requirements(g)),sixth=U.guns.find(g=>g.tier===6&&GunMarkets.requirements(g)),
  choir=U.guns.find(g=>g.kind==='nomad'&&!g.npcOnly),relic=U.guns.find(g=>g.kind==='prototype'),drone=U.guns.find(g=>g.npcOnly);`);
 const chance=(gun,carried,worth)=>run('weaponDropChance('+gun+','+carried+','+worth+')');
 assert.deepEqual([5000,9999,10000,14999,15000,5e6].map(worth=>chance('first',1,worth)),[0,0,.08,.08,.08,.08]);
 assert.deepEqual([9999,10000,14999,15000,5e6].map(worth=>chance('first',2,worth)),[0,.08,.08,.16,.16]);
 assert.equal(chance('first',5,5e6),.16);
 assert.deepEqual([149999,150000].map(worth=>chance('sixth',1,worth)),[0,.08]);
 assert.deepEqual([646965,1293929,1293930].map(worth=>chance('choir',1,worth)),[0,0,.1]);
 assert.deepEqual([1293929,1293930].map(worth=>chance('relic',1,worth)),[0,.25]);
 assert.equal(chance('drone',1,5e6),0);
 // Every living mount of a kind is counted, each kind rolls on its own and structures leave nothing.
 run(`world=[];var e=makeEnemy([0,0,100]);e.model=e.hullIndex=U.ships.findIndex(s=>s.mounts>=3&&!s.turrets);e.gunSlots=3;e.fitClass=0;
  var a=U.guns.indexOf(first),b=U.guns.indexOf(sixth);e.gunLoadout=[a,a,b];var fitted=npcWeaponMounts(e).filter(m=>!m.turret).map(m=>m.index).join();p.credits=0;
  var poor=dropShipEquipment(e,0);p.credits=12000;world=[];var modest=dropShipEquipment(e,.07),pods=world.filter(q=>q.equipmentIndex!=null).map(q=>q.equipmentIndex);
  p.credits=5e6;world=[];var missed=dropShipEquipment(e,.16),rich=dropShipEquipment(e,.079),both=world.filter(q=>q.equipmentIndex!=null).map(q=>q.equipmentIndex);
  world=[];var pair=dropShipEquipment(e,.15),only=world.filter(q=>q.equipmentIndex!=null).map(q=>q.equipmentIndex);e.structure=true;var post=dropShipEquipment(e,0);`);
 assert.equal(run('fitted'),run('[a,a,b].join()'));
 assert.equal(run('poor'),null);
 assert.equal(run('modest.equipmentIndex===a&&pods.join()===String(a)'),true);
 assert.equal(run('missed'),null);
 assert.equal(run('rich.equipmentIndex===a&&both.join()===[a,b].join()'),true);
 assert.equal(run('pair.equipmentIndex===a&&only.join()===String(a)'),true);
 assert.equal(run('post'),null);
});
test('equipment recovery adds a physical copy once and emits a tractor tether',()=>{const run=game();run(`let index=U.guns.findIndex(g=>g.turret),pod=equipmentCanister(index,flight.pos);let beams=beamShots.length;interact(pod);interact(pod);const active=flight.tractorTargets.size;updateSalvageTractor(2)`);assert.equal(run('p.gunStock[index]'),1);assert.equal(run('p.gunOwned.filter(i=>i===index).length'),1);assert.equal(run('active'),1);assert.equal(run('p.cargo[U.guns[index].name]'),undefined);run('p=JSON.parse(JSON.stringify(p))');assert.equal(run('inventoryCounts()[index]'),1);});
test('jettison protects mounted equipment and permits recovery from the paused manifest',()=>{const run=game();run(`p.mounts=[0];p.gunStock={0:1};`);assert.equal(run('jettisonEquipment(0)'),false);run(`addEquipment(0);mode='menu';jettisonEquipment(0);let pod=world.find(e=>e.equipmentIndex===0);mode='flight';interact(pod);updateSalvageTractor(2)`);assert.equal(run('p.gunStock[0]'),2);assert.equal(run('p.mounts[0]'),0);assert.equal(run('pod.dead'),true);run(`p.port='Docked'`);assert.equal(run('jettisonEquipment(0)'),false);});
test('multi-weapon wreck recovery honors quantity and cannot repeat after reload',()=>{const run=game();run(`let index=U.guns.findIndex(g=>g.registry==='DIAMONDBACK'),wreck=add('wreck','Equipment wreck',flight.pos.slice(),{entry:'test/equipment',loot:U.guns[index].name,amount:2,r:10});searchWreck(wreck);searchWreck(wreck);p=JSON.parse(JSON.stringify(p))`);assert.equal(run('p.gunStock[index]'),2);assert.equal(run(`p.discovered['test/equipment']`),true);});
test('all authored wreck rewards resolve to real equipment or commodities',()=>{const run=game();assert.equal(run(`Object.values(wreckRegistry).flat().every(([name,loot,count])=>count>0&&(U.guns.some(g=>g.name===(Registry.guns[loot]||loot))||U.goods.some(g=>g.name===loot)))`),true);});
test('missile readiness rejects rear, distant and occluded targets without spending ammunition',()=>{const run=game();run(`world=[];flight.pos=[0,0,0];flight.direction=V.basis();let e=makeEnemy([0,0,-100]);focusId=e.id;let ammo=p.missiles;secondary()`);assert.equal(run('missileReadiness(e)'),'AIM FORWARD');assert.equal(run('p.missiles'),run('ammo'));run(`e.pos=[0,0,1300];secondary()`);assert.equal(run('missileReadiness(e)'),'OUT OF RANGE');run(`e.pos=[0,0,400];add('rock','Obstruction',[0,0,150],{r:30});secondary()`);assert.equal(run('missileReadiness(e)'),'TARGET OBSCURED');assert.equal(run('p.missiles'),run('ammo'));assert.equal(run('bolts.length'),0);});
test('missiles launch along the hull immediately when ready, using the selected tracking strength',()=>{const run=game();run(`world=[];flight.pos=[0,0,0];flight.direction=V.basis();let e=makeEnemy([100,0,300]);focusId=e.id;p.secondary=8;secondary()`);assert.equal(run('bolts.length'),1);assert.equal(run('bolts[0].track'),run('U.secondaries[8].tracking'));assert.equal(run('bolts[0].vel[0]'),0);assert.equal(run('bolts[0].weaponKind'),'explosive');assert.ok(run('bolts[0].vel[2]')>0);});
test('missile angular tracking is consistent across update rates and distinguishes seeker classes',()=>{for(const hz of [30,60,144]){const run=game();run(`world=[];let e=makeEnemy([1000,0,1000]);let b={who:'player',lock:e.id,pos:[0,0,0],vel:[0,0,250],speed:250,track:.28};for(let i=0;i<${hz};i++)guideMissile(b,1/${hz});`);assert.ok(Math.abs(run('Math.acos(V.dot(V.unit(b.vel),[0,0,1]))')-.28)<1e-8);}const run=game();run(`world=[];let e=makeEnemy([1000,0,1000]),shots=U.secondaries.filter(s=>['missile','homing','torpedo'].includes(s.kind)).map(s=>{let b={who:'player',lock:e.id,pos:[0,0,0],vel:[0,0,250],speed:250,track:s.tracking};guideMissile(b,.2);return {kind:s.kind,angle:Math.acos(V.dot(V.unit(b.vel),[0,0,1]))}})`);assert.ok(run(`shots.find(s=>s.kind==='homing').angle>shots.find(s=>s.kind==='missile').angle&&shots.find(s=>s.kind==='missile').angle>shots.find(s=>s.kind==='torpedo').angle`));});
test('guidance stops after target loss or seeker escape and never switches to the player',()=>{const run=game();run(`world=[];let e=makeEnemy([0,0,100]),b={who:'enemy',victim:e.id,pos:[0,0,0],vel:[0,0,100],speed:100,track:1};e.dead=true;guideMissile(b,.1)`);assert.equal(run('b.track'),0);run(`e.dead=false;e.pos=[0,0,-100];b.track=1;guideMissile(b,.1)`);assert.equal(run('b.track'),0);assert.equal(run('b.vel.join()'),'0,0,100');});
test('seventeen surveyed launchers keep their seeker, motor, fuse, cycle and price records',()=>{
 const run=game();
 // registry, lock range m, seeker half-angle °, turn rad/s, cycle s, muzzle m/s, motor m/s², burn s,
 // flight s, fuse m, blast m, launcher cr, round cr, top speed m/s
 const table=[
  ['Javelin',1000,35,2.90333,2,30.299999,22.038601,2.75,13.75,4,16,500,25,91],
  ['Slingshot',1000,35,2.90333,2,30.299999,22.038601,2.75,13.75,4,16,1830,91.5,91],
  ['Catapult',1000,35,2.90333,2,30.299999,22.038601,2.75,13.75,4,16,7460,373,91],
  ['Lancer',1000,35,2.90333,2,30.299999,22.038601,2.75,13.75,4,16,24790,1239.5,91],
  ['Cannonball',1000,35,2.90333,2,30.299999,22.038601,2.75,13.75,4,16,120480,6024,91],
  ['Stalker',1000,35,4.355,1,33.299999,26.6667,2.5,12.5,4,16,650,32.5,100],
  ['Windstalker',1000,35,4.355,1,33.299999,26.6667,2.5,12.5,4,16,2380,119,100],
  ['Moonstalker',1000,35,4.355,1,33.299999,26.6667,2.5,12.5,4,16,9700,485,100],
  ['Sunstalker',1000,35,4.355,1,33.299999,26.6667,2.5,12.5,4,16,32230,1611.5,100],
  ['Firestalker',1000,35,4.355,1,33.299999,26.6667,2.5,12.5,4,16,156620,7831,100],
  ['Eraser',1000,35,2.90333,1,30.299999,22.038601,2.75,13.75,4,16,500,25,91],
  ['Sweeper',1000,35,2.90333,1,30.299999,22.038601,2.75,13.75,4,16,3710,185.5,91],
  ['Neutralizer',1000,35,2.90333,1,30.299999,22.038601,2.75,13.75,4,16,24790,1239.5,91],
  ['Wasp',2500,90,8.71,1,233.399994,523.085083,.8925,4.4625,12.5,50,1830,91.5,700],
  ['Hornet',3000,120,8.71,1,266.700012,568.888916,.9375,4.6875,12.5,50,54810,2740.5,800],
  ['Starkiller',1500,35,.58067,2,16.700001,4.4444,7.5,37.5,6.25,25,7460,373,50],
  ['Sunslayer',2700,35,.58067,2,20,3.5556,11.25,56.25,6.25,25,144580,7229,60]
 ];
 assert.equal(run('U.secondaries.filter(s=>s.muzzle!==undefined).length'),table.length);
 assert.equal(run('roundLimit'),50);
 for(const [registry,range,cone,turn,cycle,muzzle,motor,burn,life,fuse,blast,price,round,top] of table){
  const reach=muzzle*life+motor*burn*(life-burn/2);assert.ok(reach>=range,registry+' can fly its lock range');
  const row=JSON.parse(run(`(()=>{const s=U.secondaries.find(s=>s.registry==='${registry}'),i=U.secondaries.indexOf(s);
   return JSON.stringify([secondaryLockRange(s),s.seekerFov,s.tracking,secondaryRefire(s),s.muzzle,s.motorAccel,s.motorBurn,s.lifetime,s.fuse,s.blast,s.price,cartridges.get('launcher/'+i).price,secondarySpeed(s)])})()`));
  assert.deepEqual(row,[range,cone,turn,cycle,muzzle,motor,burn,life,fuse,blast,price,Math.round(round),top],registry);
  // A transmitted target fix lets the two long-range seekers exercise their full
  // range beyond the ship's ordinary 2.5 km receiver. Test both launch speeds.
  for(const hz of [30,60,144]){
   run(`world=[];bolts=[];flight.pos=[0,0,0];flight.direction=V.basis();flight.vel=[0,0,0];flight.missileCD=0;flight.cruise=false;flight.charge=0;
    p.secondary=U.secondaries.findIndex(s=>s.registry==='${registry}');p.missiles=2;
    var mark=makeEnemy([0,0,${range-20}]);objectiveId=mark.id;focusId=mark.id;secondary();var shot=bolts.at(-1);shot.track=0;shot.pos=[0,5000,0];
    var launch={speed:shot.speed,ttl:shot.ttl,radius:shot.radius,cone:shot.seekerCos,turn:U.secondaries[p.secondary].tracking,x:shot.vel[0]};
    for(let i=0;i<${Math.ceil(life*hz)+2};i++)updateProjectile(shot,1/${hz});
    flight.vel=[0,0,50];flight.missileCD=0;secondary();var moving=bolts.at(-1).speed`);
   assert.ok(Math.abs(run('launch.speed')-muzzle)<1e-9&&run('launch.x')===0,registry+' leaves the rail at muzzle speed');
   assert.equal(run('launch.ttl'),life);assert.equal(run('launch.radius'),fuse);assert.equal(run('launch.turn'),turn);
   assert.ok(Math.abs(run('launch.cone')-Math.cos(cone*Math.PI/180))<1e-12);
   assert.ok(Math.abs(run('shot.speed')-(muzzle+motor*burn))<1e-6,registry+' burns out at its top speed');
   assert.ok(Math.abs(run('shot.pos[2]')-reach)<1e-6*reach,registry+' reach at '+hz+' Hz: '+run('shot.pos[2]'));
   assert.ok(Math.abs(run('moving')-(muzzle+50))<1e-9,registry+' inherits the carrier velocity');
  }
 }
 // The seeker cone also limits a launch along the hull. Disruptors keep the 60° rail limit.
 run(`world=[];bolts=[];flight.pos=[0,0,0];flight.direction=V.basis();flight.vel=[0,0,0];p.secondary=0;
  var wide=makeEnemy([Math.sin(40*Math.PI/180)*400,0,Math.cos(40*Math.PI/180)*400]),near=makeEnemy([Math.sin(30*Math.PI/180)*400,0,Math.cos(30*Math.PI/180)*400])`);
 assert.equal(run('missileReadiness(wide)'),'AIM FORWARD');assert.equal(run('missileReadiness(near)'),'MISSILE READY');
 run("p.secondary=U.secondaries.findIndex(s=>s.registry==='Wasp')");assert.equal(run('missileReadiness(wide)'),'MISSILE READY');
 run("p.secondary=U.secondaries.findIndex(s=>s.registry==='Sunslayer');wide.pos=[0,0,2600]");
 assert.equal(run('missileReadiness(wide)'),'NO HOSTILE TARGET');
 assert.equal(run('objectiveId=wide.id;missileReadiness(wide)'),'MISSILE READY');
 // The Silver Spire torpedo is not a surveyed model and keeps its own flight.
 assert.deepEqual(JSON.parse(run("(()=>{const s=U.secondaries.find(s=>s.registry==='Keystone');return JSON.stringify([s.muzzle===undefined,secondaryLockRange(s),secondaryRefire(s),secondarySpeed(s),s.tracking])})()")),[true,1150,1.4,165,.21]);
});
test('projectiles hit the nearest surface regardless of entity insertion order',()=>{for(const reverse of [false,true]){const run=game();run(`world=[];let far=makeEnemy([0,0,160]),near=makeEnemy([0,0,80]);far.r=near.r=8;far.shield=near.shield=0;far.health=near.health=100;if(${reverse})world.reverse();let shot={who:'player',pos:[0,0,0],vel:[0,0,1000],age:0,ttl:1,damage:10};updateProjectile(shot,.2)`);assert.equal(run('near.health'),90);assert.equal(run('far.health'),100);assert.ok(run('shot.pos[2]')<80);}});
test('solid scenery shields the player and NPC targets from enemy projectiles',()=>{for(const kind of ['station','planet','rock','wreck']){const run=game();run(`world=[];flight.pos=[0,0,200];let wall=add('${kind}','Cover',[0,0,70],{r:20,scale:8.5});let foe=makeEnemy([0,0,150]);foe.shield=0;foe.health=100;let hull=p.hull,shield=p.shield,shot={who:'enemy',victim:foe.id,pos:[0,0,0],vel:[0,0,1000],age:0,ttl:1,damage:50};updateProjectile(shot,.25)`);assert.equal(run('foe.health'),100);assert.equal(run('p.hull===hull&&p.shield===shield'),true);assert.ok(Math.abs(run('shot.pos[2]')-(kind==='station'?70-2.22*8.5-3.1:kind==='rock'?run('orientedMeshContact(asteroidMesh(wall),wall.pos,asteroidBasis(wall),wall.scale,[0,0,0],[0,0,1]).distance'):50))<1e-6);}});
test('projectile sweeps skip the firing ship but strike intervening traffic',()=>{const run=game();run(`world=[];flight.pos=[0,0,300];let source=makeEnemy([0,0,0]),other=makeEnemy([0,0,80]),victim=makeEnemy([0,0,180]);source.r=other.r=victim.r=8;source.shield=other.shield=victim.shield=0;source.health=other.health=victim.health=100;let shot={who:'enemy',source:source.id,victim:victim.id,pos:[0,0,0],vel:[0,0,1000],age:0,ttl:1,damage:10};updateProjectile(shot,.2)`);assert.equal(run('source.health'),100);assert.equal(run('other.health'),90);assert.equal(run('victim.health'),100);});
test('shots sweep the whole step against a ship that is itself moving, so a fast hull cannot step over them',()=>{
 // A fighter in emergency cruise flies straight down the line of fire. Each
 // flight step closes about 9.7 m; the wing chord on that line is shorter.
 const run=game();
 run(`world=[];bolts=[];flight.pos=[0,0,-200];flight.vel=[0,0,0];
 var e=makeEnemy([0,0,300]);e.shield=0;e.yaw=0;e.pitch=0;e.roll=0;e.fleeing=true;e.cruise=true;e.vel=[0,0,565];
 const tree=contactTree(vesselHullMesh(e)),x=tree.hi[0]*e.scale*.82;
 // Find a line parallel to the nose through the thin outer wing.
 var line=null;
 for(let y=tree.lo[1]*e.scale;y<=tree.hi[1]*e.scale&&!line;y+=.02){
  const front=weaponRayContact([x,y,e.pos[2]+40],[0,0,-1],e,80),back=weaponRayContact([x,y,e.pos[2]-40],[0,0,1],e,80);
  if(front&&back&&80-front.distance-back.distance<3)line={y,lead:40-front.distance,chord:80-front.distance-back.distance};
 }
 var shots=[];
 for(let k=0;k<12;k++){launchBolt([x,line.y,e.pos[2]+30+k*.8],[0,0,-600],{ttl:1,damage:1,shieldDamage:1,weaponKind:'laser'});shots.push({bolt:bolts[bolts.length-1]})}
 var health=e.health,travelled=0;
 for(let i=0;i<24;i++){
  const starts=shots.map(shot=>shot.bolt.pos[2]);
  const before=e.pos.slice();updateFlight(1/120);travelled=Math.max(travelled,dist(before,e.pos));
  for(const [j,shot] of shots.entries())if(shot.local===undefined&&shot.bolt.age>=shot.bolt.ttl){
   const fraction=(shot.bolt.pos[2]-starts[j])/(shot.bolt.vel[2]/120);
   shot.local=shot.bolt.pos[2]-V.mix(before,e.pos,fraction)[2];
  }
 }`);
 assert.ok(run('line.chord')>0&&run('line.chord')<3,'the test line crosses a thin part of the hull');
 assert.ok(run('travelled')>4,'the fighter covers more than four metres in one step');
 assert.equal(run('Math.abs(e.pos[0])<1e-6&&Math.abs(e.pos[1])<1e-6'),true);
 assert.equal(run('shots.filter(shot=>shot.local!==undefined).length'),12);
 // Every shot lands on the leading edge it actually met, in the ship's own frame.
 assert.ok(run('Math.max(...shots.map(shot=>Math.abs(shot.local-line.lead)))')<.05);
 assert.ok(run('health-e.health')>0);
});
test('an unshielded cruiser is struck on its hull, and shots through the empty part of its old sphere pass',()=>{
 const run=game();
 run(`world=[];flight.pos=[0,0,0];
 var c=makeEnemy([0,0,600],true,0,{text:'Destroy the cruiser'});c.yaw=c.pitch=c.roll=0;c.shield=0;c.health=c.maxHealth=500;
 const hull=vesselHullMesh(c),tree=contactTree(hull);
 var half=tree.hi[0]*c.scale,y=(tree.lo[1]+tree.hi[1])*c.scale/2,tail=orientedMeshContact(hull,c.pos,V.basis(),c.scale,[0,y,0],[0,0,1]).distance;
 function fire(x,dt){const before=c.health,shot={who:'player',pos:[x,y,0],vel:[0,0,1000],age:0,ttl:1,damage:10};for(let i=0;i<1/dt;i++)updateProjectile(shot,dt);return {z:shot.pos[2],lost:before-c.health}}
 var centre=fire(0,1/120),sphereOnly=fire(c.r-4,1/120),beside=fire(half+2,1/120),hitch=fire(0,.1),hitchBeside=fire(half+2,.1);
 fireBeam([0,y,0],[0,0,1],{range:900,damage:10,beamLife:.2,beamWidth:.2,color:'#fff'},0);var beamCentre=beamShots[beamShots.length-1].to[2];
 fireBeam([half+2,y,0],[0,0,1],{range:900,damage:10,beamLife:.2,beamWidth:.2,color:'#fff'},0);var beamBeside=beamShots[beamShots.length-1].to[2];`);
 assert.equal(run('c.capital&&isFlightVessel(c)&&!hasTargetableFittings(c)'),true);
 assert.ok(run('c.r')>run('half')+6,'the old sphere is much wider than the hull');
 // The centre shot lands on the stern plating and costs the same hull as before.
 assert.ok(Math.abs(run('centre.z')-run('tail'))<1e-6);assert.ok(run('centre.lost')>0);
 assert.ok(Math.abs(run('hitch.z')-run('tail'))<1e-6);assert.equal(run('hitch.lost'),run('centre.lost'));
 // Lines inside the old radius that miss the hull pass at every step size.
 for(const name of ['sphereOnly','beside','hitchBeside']){assert.equal(run(name+'.lost'),0,name);assert.ok(Math.abs(run(name+'.z')-1000)<1e-6,name)}
 assert.ok(Math.abs(run('beamCentre')-run('tail'))<1e-6);assert.equal(run('beamBeside'),900);
 // The shield, while it lasts, still stops fire on its sphere.
 run(`c.shield=50;var shielded=fire(c.r-4,1/120)`);
 assert.ok(run('shielded.z')<600&&run('c.shield')<50);
});
test('shots strike a ship wreck on its hull and pass through the gaps inside its radius',()=>{
 const run=game();
 run(`world=[];flight.pos=[0,0,0];
 var w=add('wreck','Flintlock',[0,0,200],{model:27,scale:5.1,r:14,roll:.6,yaw:1.1,entry:'test/flintlock'});
 const hull=shipMesh(w.model),basis=V.basis(w.yaw,w.pitch,w.roll);
 const surface=x=>orientedMeshContact(hull,w.pos,basis,w.scale,[x,0,0],[0,0,1],400);
 var solid=surface(0),gap=null;for(let x=1;x<w.r-1&&gap===null;x+=.25)if(!surface(x)&&!surface(x-.2)&&!surface(x+.2))gap=x;
 function fire(x){const shot={who:'player',pos:[x,0,0],vel:[0,0,1000],age:0,ttl:1,damage:5};for(let i=0;i<60;i++)updateProjectile(shot,1/120);return shot.pos[2]}
 var hit=fire(0),through=fire(gap);
 fireBeam([gap,0,0],[0,0,1],{range:500,damage:5,beamLife:.2,beamWidth:.2,color:'#fff'},0);var beam=beamShots[beamShots.length-1].to[2];`);
 assert.ok(run('solid')&&run('gap')!==null&&run('gap')<run('w.r')-1,'the wreck has hull on its centre line and a gap inside its radius');
 assert.ok(Math.abs(run('hit')-run('solid.distance'))<1e-6);
 assert.ok(Math.abs(run('through')-500)<1e-6);assert.equal(run('beam'),500);
});
test('a shielded freighter longer than its shield sphere is still hit on the bow that sticks out of it',()=>{
 const run=game();
 run(`arrive('California');flight.pos=[0,0,-900];
 // Fly the surveyed regional Rhino with the shield radius and scale it actually spawns with.
 var e=world.find(q=>q.regionalSlot!=null&&U.ships[q.model]?.registry==='Rhino');world=[e];
 Object.assign(e,{pos:[0,0,0],yaw:0,pitch:0,roll:0});
 const hull=vesselHullMesh(e),tree=contactTree(hull),z=tree.hi[2]*e.scale-1;
 var bow=null;for(let y=tree.lo[1]*e.scale;y<=tree.hi[1]*e.scale&&bow===null;y+=.05)if(orientedMeshContact(hull,e.pos,V.basis(),e.scale,[-60,y,z],[1,0,0],120))bow=y;
 function fire(y,at){const before=e.shield,shot={who:'enemy',pos:[-60,y,at],vel:[1000,0,0],age:0,ttl:.12,damage:10};for(let i=0;i<20;i++)updateProjectile(shot,1/120);return {x:shot.pos[0],lost:before-e.shield}}
 var nose=fire(bow,z),above=fire(tree.hi[1]*e.scale+3,z),centre=fire(0,0);
 const muzzle=[0,0,18],axis=[0,0,-1],tip=orientedMeshContact(hull,e.pos,V.basis(),e.scale,muzzle,axis,30).distance;
 const beamContact=weaponRayContact(muzzle,axis,e,30).distance;
 function frontShot(dt){const before=e.shield,shot={who:'enemy',pos:muzzle.slice(),vel:[0,0,-1000],age:0,ttl:.06,damage:5};
  while(shot.age<shot.ttl)updateProjectile(shot,dt);return {travel:dist(muzzle,shot.pos),lost:before-e.shield}}
 var coarse=frontShot(.05),fine=frontShot(.001);`);
 assert.ok(run('z')>run('e.r')+2,'the bow lies outside the shield sphere');
 assert.ok(run('bow')!==null&&run('nose.lost')>0,'the bow shot drains the shield');
 assert.ok(run('nose.x')<0);
 assert.ok(run('tip<raySphere(muzzle,axis,e.pos,e.r)&&Math.abs(beamContact-tip)<1e-9'));
 for(const shot of ['coarse','fine'])assert.ok(run('Math.abs('+shot+'.travel-tip)<1e-9&&'+shot+'.lost>0'));
 assert.equal(run('above.lost'),0);assert.ok(Math.abs(run('above.x')-60)<1e-6);
 // A shot at the middle still stops on the shield sphere exactly as before.
 assert.ok(Math.abs(run('centre.x')+run('e.r'))<1e-9);assert.ok(run('centre.lost')>0);
});
test('projectiles do not travel beyond their remaining lifetime',()=>{const run=game();run(`world=[];let distant=makeEnemy([0,0,150]);distant.r=5;distant.shield=0;distant.health=100;let shot={who:'player',pos:[0,0,0],vel:[0,0,1000],age:.95,ttl:1,damage:50};updateProjectile(shot,.2)`);assert.equal(run('distant.health'),100);assert.ok(Math.abs(run('shot.pos[2]')-50)<1e-9);assert.equal(run('shot.age'),1);});
test('player projectile cover ordering agrees with beam cover ordering',()=>{const run=game();run(`world=[];let foe=makeEnemy([0,0,160]);foe.r=8;foe.shield=0;foe.health=100;add('station','Cover',[0,0,70],{r:20,scale:8.5});let shot={who:'player',pos:[0,0,0],vel:[0,0,1000],age:0,ttl:1,damage:50};updateProjectile(shot,.2);fireBeam([0,0,0],[0,0,1],{range:200,damage:50,beamLife:.2,beamWidth:.2,color:'#fff'},0)`);assert.equal(run('foe.health'),100);assert.equal(run('shot.pos[2]'),run('beamShots[0].to[2]'));});
test('gun and turret toggles are independent and persist through system rebuilds',()=>{const run=game();run(`p.ship=7;p.turretMounts=[U.guns.findIndex(g=>g.turret)];keyFlight('Digit'+(ship().mounts+1),{altKey:true})`);assert.equal(run(`weaponEnabled('t0')`),false);assert.equal(run(`weaponEnabled('0')`),true);run(`p=JSON.parse(JSON.stringify(p));spawnLocal();enterFlight()`);assert.equal(run(`weaponEnabled('t0')`),false);assert.equal(run(`weaponEnabled('0')`),true);run(`keyFlight('Digit1',{altKey:true})`);assert.equal(run(`weaponEnabled('0')`),false);});
test('standby bank consumes no energy and arm-all restores firing',()=>{const run=game();run(`world=[];setWeaponBank(false);let energy=flight.energy;firePrimary()`);assert.equal(run('bolts.length+beamShots.length'),0);assert.equal(run('flight.energy===energy'),true);run('setWeaponBank(true);firePrimary()');assert.ok(run('bolts.length+beamShots.length')>0);assert.ok(run('flight.energy<energy'));});
test('weapon HUD exposes actual mounted state and rejects nonexistent slots',()=>{const run=game();run(`p.ship=7;p.turretMounts=[U.guns.findIndex(g=>g.turret)];flight.weaponPanel=true;toggleWeapon('t0');let html=weaponBankHTML(),state=JSON.stringify(p.weaponStandby)`);assert.ok(run(`html.includes('weapon:t0')&&html.includes('Alt+'+(ship().mounts+1))&&html.includes('STANDBY')`));assert.equal(run(`toggleWeapon('t99')`),false);assert.equal(run('JSON.stringify(p.weaponStandby)===state'),true);run(`mode='station'`);assert.equal(run(`toggleWeapon('0')`),false);});
test('refitting a different weapon clears stale slot standby state',()=>{const run=game();run(`p.gunStock={0:1,1:1};p.gunOwned=[0,1];p.weaponStandby={'0':true};refitBank(1,0)`);assert.equal(run(`weaponEnabled('0')`),true);assert.equal(run('p.mounts[0]'),1);});
test('new pilots know their home and adjacent transits, not the entire atlas',()=>{const run=game();assert.equal(run('knownSystems().has(p.system)'),true);assert.equal(run('sys().links.every(n=>knownSystems().has(n))'),true);assert.ok(run('knownSystems().size')<run('systems.length'));assert.equal(run('systemSurveyed(p.system)'),true);assert.equal(run('systemSurveyed(sys().links[0])'),false);run('let distant=systems.find(s=>!knownSystems().has(s.name)).name');assert.equal(run('chartedPath(p.system,distant).length'),0);});
test('survey purchase charges once, records the path and survives pilot reload',()=>{const run=game();run(`p.port=sys().base;mode='station';p.credits=10000;let offered=chartOffers()[0].name,price=chartPrice(offered),before=p.credits;`);assert.equal(run('buyChart(offered)'),true);assert.equal(run('p.credits===before-price'),true);assert.equal(run('buyChart(offered)'),false);run('p=JSON.parse(JSON.stringify(p))');assert.equal(run('systemSurveyed(offered)'),true);assert.ok(run('chartedPath(p.system,offered).length')>0);});
test('survey purchase requires a real offer, station access and sufficient credits',()=>{const run=game();run(`let offered=chartOffers()[0].name;`);assert.equal(run('buyChart(offered)'),false);run(`p.port=sys().base;mode='station';p.credits=0`);assert.equal(run('buyChart(offered)'),false);run('p.credits=10000');assert.equal(run(`buyChart('Imaginary system')`),false);assert.equal(run('p.credits'),10000);});
test('mission routes remain known after abandonment without granting a full survey',()=>{const run=game();run(`let far=systems.find(s=>!knownSystems().has(s.name)).name;let def={title:'Long courier',system:far,employer:'Ageira Technologies',reward:100,steps:[{kind:'dock',system:far,targetName:systemByName(far).base,text:'Deliver'}]};startMission('job',0,def);abandonContract();p=JSON.parse(JSON.stringify(p));`);assert.equal(run('knownSystems().has(far)'),true);assert.equal(run('systemSurveyed(far)'),false);assert.ok(run('chartedPath(p.system,far).length')>1);});
test('visiting a system expands knowledge to its exits and reveals survey detail',()=>{const run=game();run('let destination=sys().links[0];arrive(destination)');assert.equal(run('systemSurveyed(destination)'),true);assert.equal(run('sys().links.every(n=>knownSystems().has(n))'),true);});
test('unmapped wreck signals appear in range and persist on the local chart after reload',()=>{const run=game();run(`let wreck=world.find(e=>e.kind==='wreck'&&!e.artifact);wreck.pos=[5000,0,0];flight.pos=[0,0,0];environment.sensorRange=Infinity;`);assert.equal(run('sensorVisible(wreck)'),false);run(`flight.pos=[4500,0,0];updateDiscoveries();let key=locationKey(wreck);p=JSON.parse(JSON.stringify(p));flight.pos=[0,0,0];environment.sensorRange=200;`);assert.equal(run('!!p.localDiscoveries[key]'),true);assert.equal(run('sensorVisible(wreck)'),false);assert.equal(run('chartContactVisible(wreck)'),true);});
test('public gate knowledge does not reveal a parallel undiscovered jump hole',()=>{const run=game();run(`let pair=Object.entries(PassageDetails).find(([key,p])=>p.physical==='both'),ends=pair[0].split('|');p.system=ends[0];p.visited=[p.system];p.knownSystems=[];p.knownPassages={};p.charted={};p.mission=null;routeEnd=null;spawnLocal();let hole=world.find(e=>e.kind==='hole'&&e.destination===ends[1]);flight.pos=V.add(hole.pos,[5000,0,0]);`);assert.equal(run('knownPassage(...ends)'),true);assert.equal(run('locationKnown(hole)'),false);assert.equal(run('sensorVisible(hole)'),false);run('flight.pos=hole.pos.slice();updateDiscoveries()');assert.equal(run('locationKnown(hole)'),true);});
test('discovering a hole-only route records its destination and enables charted travel',()=>{const run=game();run(`let pair=Object.entries(PassageDetails).find(([key,p])=>p.physical==='hole'),ends=pair[0].split('|');p.system=ends[0];p.visited=[p.system];p.knownSystems=[];p.knownPassages={};p.charted={};routeEnd=null;p.mission=null;spawnLocal();let hole=world.find(e=>e.kind==='hole'&&e.destination===ends[1]);`);assert.equal(run('knownPassage(...ends)'),false);run('rememberLocation(hole)');assert.equal(run('knownPassage(...ends)'),true);assert.equal(run('knownSystems().has(ends[1])'),true);assert.ok(run('chartedPath(...ends).length')>1);});
test('recovered ordinary wrecks remain as empty physical landmarks after reload',()=>{const run=game();run(`let wreck=world.find(e=>e.kind==='wreck'&&!e.artifact),key=wreck.entry;searchWreck(wreck);let count=load();p=JSON.parse(JSON.stringify(p));spawnLocal();wreck=world.find(e=>e.entry===key);searchWreck(wreck)`);assert.equal(run('wreck.salvaged'),true);assert.equal(run('!!wreck.dead'),false);assert.equal(run('load()'),run('count'));});
test('discovery respects local interference and exempts mission waypoints',()=>{const run=game();run(`let wreck=world.find(e=>e.kind==='wreck');flight.pos=[0,0,0];wreck.pos=[700,0,0];environment.sensorRange=500;updateDiscoveries()`);assert.equal(run('!!p.localDiscoveries?.[locationKey(wreck)]'),false);assert.equal(run('sensorVisible(wreck)'),false);run('objectiveId=wreck.id');assert.equal(run('sensorVisible(wreck)'),true);});
test('mines neither seek nor detonate before arming',()=>{const run=game();run(`world=[];flight.pos=[0,0,0];simTime=0;let mine=add('mine','Test mine',[0,0,-18],{life:20,armedAt:1.2,mineSpec:Hardware.mine[1],vel:[0,0,-45]});let shield=p.shield;updateMine(mine,.1)`);assert.ok(run('mine.pos[2]')<-18);assert.equal(run('!!mine.dead'),false);assert.equal(run('p.shield'),run('shield'));});
test('seeker mines track the nearest ship even when it is neutral',()=>{const run=game();run(`world=[];flight.pos=[1000,0,0];simTime=2;let neutral=add('traffic','Neutral',[100,0,0],{r:8,faction:'Zoners'}),hostile=makeEnemy([-200,0,0]),mine=add('mine','Seeker',[0,0,0],{life:20,armedAt:1,mineSpec:{...Hardware.mine[1],radius:1}});updateMine(mine,.5)`);assert.ok(run('mine.pos[0]')>0);assert.equal(run('!!mine.dead'),false);});
test('mine blast harms the player and friendly ships once, recording player-caused aggression',()=>{const run=game();run(`world=[];flight.pos=[0,0,10];p.shield=1000;let friend=makeEnemy([0,0,20]);friend.faction='Liberty Police, Inc.';p.rep[friend.faction]=60;friend.shield=0;friend.health=1000;let mine=add('mine','Blast',[0,0,0],{mineSpec:Hardware.mine[0],owner:'player'}),shield=p.shield;detonateMine(mine);let hp=friend.health,after=p.shield;detonateMine(mine)`);assert.ok(run('after<shield'));assert.ok(run('hp<1000'));assert.equal(run('friend.health'),run('hp'));assert.equal(run('p.shield'),run('after'));assert.equal(run(`p.rep['Liberty Police, Inc.']`),52);});
test('deployed mines can be destroyed by both beams and projectile fire',()=>{for(const beam of [true,false]){const run=game();run(`world=[];flight.pos=[0,0,-200];let mine=add('mine','Mine',[0,0,80],{r:4,mineSpec:Hardware.mine[0],owner:'player'})`);run(beam?`fireBeam([0,0,0],[0,0,1],{range:100,damage:10,beamLife:.2,beamWidth:.2,color:'#fff'},0)`:`updateProjectile({who:'player',pos:[0,0,0],vel:[0,0,1000],age:0,ttl:1,damage:10},.1)`);assert.equal(run('mine.dead'),true);}});
test('expired mines disappear without exploding',()=>{const run=game();run(`world=[];flight.pos=[0,0,0];let mine=add('mine','Expired',[0,0,0],{life:.01,armedAt:0,mineSpec:Hardware.mine[0]}),shield=p.shield;updateMine(mine,.1)`);assert.equal(run('mine.dead'),true);assert.equal(run('p.shield'),run('shield'));});
test('the pilot’s own mine is marked in caution amber while a hostile ship and a hostile mine stay red',()=>{const run=game();run(`world=[];mode='flight';simTime=10;p.hardware.mine='standard';p.mines=1;flight.pos=[0,0,0];flight.vel=[0,0,0];flight.yaw=0;flight.pitch=0;flight.direction=V.basis();useSupply('mine');let own=world.find(e=>e.kind==='mine'),laid=add('mine','Picket mine',[0,0,300],{owner:'npc',life:20}),foe=makeEnemy([0,0,500])`);assert.equal(run('own.owner'),'player');assert.equal(run('contactMarkerColor(own)'),'#ffc481');assert.equal(run('contactMarkerColor(laid)'),'#ff7d72');assert.equal(run('isHostile(foe)&&contactMarkerColor(foe)'),'#ff7d72');});
test('a workshop mine laid by a parked ship spares its owner for the four-second interlock and strikes a pilot who stays',()=>{for(const id of ['standard','seeker','heavy']){const run=game();run(`world=[];bolts=[];mode='flight';simTime=10;p.ship=U.ships.findIndex(s=>s.weaponClass>=6);p.hardware.mine='${id}';p.mines=1;flight.pos=[0,0,0];flight.vel=[0,0,0];flight.yaw=0;flight.pitch=0;flight.direction=V.basis();p.shield=maxShield();let shield=p.shield,hull=p.hull;useSupply('mine');let mine=world.find(e=>e.kind==='mine'),spec=mine.mineSpec,armedRange=0;for(let i=0;i<39;i++){simTime+=.1;updateMine(mine,.1);if(!armedRange&&simTime>=mine.armedAt)armedRange=dist(mine.pos,flight.pos)}let range=dist(mine.pos,flight.pos)`);assert.equal(run('spec.id'),id);assert.equal(run('spec.ownerSafe'),4);assert.ok(run('armedRange<spec.radius||spec.speed>0'),id+' arms inside its own reach of a parked owner');assert.equal(run('!!mine.dead'),false,id+' burst on its parked owner inside the interlock');assert.equal(run('p.shield'),run('shield'));assert.ok(run('range>=armedRange-.01'),id+' closed on its owner inside the interlock');run(`for(let i=0;i<25&&!mine.dead;i++){simTime+=.1;updateMine(mine,.1)}`);assert.equal(run('mine.dead'),true,id+' never struck the pilot who stayed beside it');assert.ok(run('p.shield<shield'));}});
test('a hostile inside the blast radius still sets off a workshop mine during the owner interlock, and the blast spares only the owner',()=>{const run=game();run(`world=[];bolts=[];mode='flight';simTime=10;p.hardware.mine='standard';p.mines=1;flight.pos=[0,0,0];flight.vel=[0,0,0];flight.yaw=0;flight.pitch=0;flight.direction=V.basis();p.shield=maxShield();let shield=p.shield;useSupply('mine');let mine=world.find(e=>e.kind==='mine'),foe=makeEnemy([0,0,-60]);foe.shield=0;let health=foe.health;for(let i=0;i<14&&!mine.dead;i++){simTime+=.1;updateMine(mine,.1)}`);assert.equal(run('mine.dead'),true);assert.ok(run('simTime<mine.safeUntil'));assert.ok(run('foe.health<health'));assert.equal(run('p.shield'),run('shield'));});


test('missiles follow physical countermeasures and lose guidance when the lure expires',()=>{const run=game();run(`world=[];flight.pos=[0,0,0];flight.direction=V.basis();let e=makeEnemy([0,0,200]);launchBolt([0,0,100],[0,0,100],{track:2,lock:e.id,speed:100,ttl:8});let lure=deployCountermeasure(e);guideMissile(bolts[0],.1);`);assert.equal(run('bolts[0].decoy'),run('lure.id'));assert.equal(run('sensorVisible(lure)'),false);run('updateCountermeasure(lure,4.1);guideMissile(bolts[0],.1)');assert.equal(run('bolts[0].track'),0);});
test('NPC countermeasures have finite stock and cooldown and ignore missiles aimed elsewhere',()=>{const run=game();run(`world=[];let e=makeEnemy([0,0,200]),other=makeEnemy([100,0,200]);launchBolt([0,0,150],[0,0,100],{track:2,lock:other.id});updateNpcCountermeasures(e,.1);`);assert.equal(run('e.cmStock'),3);assert.equal(run('world.some(e=>e.kind==="decoy")'),false);run(`bolts=[];for(let i=0;i<4;i++){launchBolt([0,0,150],[0,0,100],{track:2,lock:e.id});updateNpcCountermeasures(e,5)}`);assert.equal(run('e.cmStock'),0);assert.equal(run('world.filter(e=>e.kind==="decoy").length'),3);assert.equal(run('bolts[3].decoy'),undefined);});
test('a basic NPC flare accepts roll 70, rejects 71 and only attempts diversion when ejected',()=>{const run=game();run(`world=[];bolts=[];let e=makeEnemy([0,0,200]);const rand=Math.random;Math.random=()=>.705;launchBolt([0,0,150],[0,0,100],{track:2,lock:e.id});updateNpcCountermeasures(e,.1);let caught=world.find(x=>x.kind==='decoy');Math.random=()=>.715;launchBolt([0,0,150],[0,0,100],{track:2,lock:e.id});e.cmCooldown=0;updateNpcCountermeasures(e,.1);let missed=world.filter(x=>x.kind==='decoy')[1];caught.dead=true;Math.random=()=>0;updateCountermeasure(missed,.1);Math.random=rand`);assert.equal(run('npcLureChance'),.7);assert.equal(run('caught.chance'),.7);assert.equal(run('bolts[0].decoy'),run('caught.id'));assert.equal(run('e.cmStock'),1);assert.ok(run('missed&&missed!==caught'));assert.equal(run('bolts[1].decoy'),undefined);});
test('missile impact consumes its lure without damaging the defended ship',()=>{const run=game();run(`world=[];flight.pos=[0,0,-1000];let e=makeEnemy([0,0,200]);e.yaw=0;let lure=deployCountermeasure(e),health=e.health;launchBolt([0,0,150],[0,0,100],{track:1,lock:e.id,decoy:lure.id,ttl:5,speed:100});updateProjectile(bolts[0],.5);`);assert.equal(run('lure.dead'),true);assert.equal(run('bolts[0].age===bolts[0].ttl'),true);assert.equal(run('e.health'),run('health'));});

test('repair stores follow hull capacity and partial purchases cost only delivered units',()=>{const run=game();assert.equal(run('U.ships[0].repairCapacity'),10);assert.equal(run('U.ships[26].repairCapacity'),71);assert.equal(run('U.ships.every(s=>Number.isInteger(s.repairCapacity)&&s.repairCapacity>0)'),true);run(`mountViewer=()=>{};p.port=world[0].name;p.bots=9;p.credits=1000;let worth=pilotWorth();equipAction('supply','bots')`);assert.equal(run('p.bots'),10);assert.equal(run('p.credits'),800);assert.equal(run('pilotWorth()'),run('worth'));run(`equipAction('supply','bots')`);assert.equal(run('p.credits'),800);run(`sellRepairSupply('bots')`);assert.equal(run('p.bots'),9);assert.equal(run('p.credits'),1000);});
test('repair salvage preserves excess and uses no commodity space',()=>{const run=game();run(`world=[];p.bats=9;p.cargo.Water=holdSize();let pod=repairSupplyCanister('bats',3,flight.pos);interact(pod);const pulls=flight.tractorTargets.size;updateSalvageTractor(2)`);assert.equal(run('p.bats'),10);assert.equal(run('pod.amount'),2);assert.equal(run('pod.dead'),false);assert.equal(run('pulls'),1);run('interact(pod)');assert.equal(run('pod.amount'),2);assert.equal(run('flight.tractorTargets.size'),0);run('p.bats=8;interact(pod);interact(pod);updateSalvageTractor(2)');assert.equal(run('p.bats'),10);assert.equal(run('pod.dead'),true);assert.equal(run('flight.tractorTargets.size'),0);assert.equal(run('load()'),run('holdSize()'));});
test('guns, launchers, generators, thrusters, droppers, rounds and canisters take no hold space',()=>{
 const run=game();
 run(`p.rank=40;p.ship=26;p.credits=5e6;p.rep[portOwner(p.port)]=90;p.cargo={Water:7};p.hardware=p.hardware||{};
  const hold=load(),free=holdSize()-load();
  const spareGun=U.guns.findIndex(g=>!g.turret),spareTurret=U.guns.findIndex(g=>g.turret),stocked=inventoryCounts()[spareGun]||0;world=[];
  for(const index of [spareGun,spareGun,spareTurret])interact(equipmentCanister(index,flight.pos));
  p.launcherOwned=[...(p.launcherOwned||[]),8];p.ammo={8:50};p.missiles=50;p.nullRounds=50;
  p.hardwareOwned={shield:['positron-10-heavy'],thruster:['relay'],mine:['klaxon'],countermeasure:['whitecap']};
  p.hardware.mine='klaxon';p.hardware.countermeasure='whitecap';p.mines=50;p.cm=50;p.ordnanceLocker={mine:{mooring:50},countermeasure:{spangle:50}};
  p.bots=68;p.bats=71;interact(repairSupplyCanister('bots',3,flight.pos));updateSalvageTractor(2);`);
 assert.equal(run('inventoryCounts()[spareGun]-stocked'),2);assert.equal(run('p.gunStock[spareTurret]'),1);assert.equal(run('p.bots'),71);
 assert.equal(run('load()'),run('hold'));assert.equal(run('load()'),7);assert.equal(run('holdSize()-load()'),run('free'));
 run('p.cargo.Water=holdSize()');assert.equal(run('load()'),run('holdSize()'));
});
test('downsizing rejects excess repair supplies without charging or discarding them',()=>{const run=game();run(`mountViewer=()=>{};p.ship=26;p.bots=11;p.bats=5;p.credits=1000000;p.port=world[0].name;selectedShip=0;purchaseShip()`);assert.equal(run('p.ship'),26);assert.equal(run('p.credits'),1000000);assert.equal(run('p.bots'),11);run(`sellRepairSupply('bots');purchaseShip()`);assert.equal(run('p.ship'),0);assert.equal(run('p.bots'),10);});
test('destroyed pilot rank selects independent repair rolls with inclusive stack sizes',()=>{
 const run=game(true);
 run(`world=[];const e=makeEnemy([0,0,100]);Object.assign(e,{model:0,faction:'Bounty Hunters Guild',pilotLevel:6});
  function drops(values){let i=0;return dropRepairSupplies(e,()=>values[i++]).map(pod=>[pod.repairSupply,pod.amount])}`);
 const check=(code,expected)=>assert.deepEqual(JSON.parse(run('JSON.stringify('+code+')')),expected);
 check('drops([.119,0,.269,.99999])',[['bots',1],['bats',2]]);
 check('drops([.12,.27])',[]);
 run('e.pilotLevel=19;p.credits=0');
 check('drops([.11999,.9999,.37999,0])',[['bots',10],['bats',6]]);
 run('e.pilotLevel=100;p.credits=999999999');
 check('drops([.12,.379,.59])',[['bats',8]]);
 for(const record of [{pilotLevel:101},{pilotLevel:-1},{pilotLevel:1,structure:true},{pilotLevel:1,structure:false,faction:'Nomads'}]){
  run('Object.assign(e,'+JSON.stringify(record)+')');check('drops([0,0,0,0])',[]);
 }
 run("Object.assign(e,{pilotLevel:0,capital:true,faction:'Liberty Navy'})");
 check('drops([0,0,.36])',[['bots',1]]);
});

test('chart crews keep their spawn grades in both patrol seats and freight holds',()=>{
 const run=game(),from=code=>JSON.parse(run('JSON.stringify('+code+')'));
 run(`const levels=(r,fleet)=>[0,1].map(seat=>npcSalvageRank(createSaffronPatroller(r,fleet,seat,0,seat,0,false,[0,0,100])));
  const survey=(system)=>frontierPatrolSurveys.get(system).routes[0];`);
 assert.deepEqual(from("levels(survey('Omicron Gamma'),'hunter')"),[18,17]);
 assert.deepEqual(from("levels(survey('Tau-23'),'hunter')"),[11,10]);
 assert.deepEqual(from("levels(saffronPatrolRoutes[0],'assay')"),[11,10]);
 assert.deepEqual(from("levels(furnaceRoutes[0],'corsair')"),[13,12]);
 assert.deepEqual(from("levels(furnaceRoutes.find(r=>r.fleet==='furnace'),'furnace')"),[12,11]);
 assert.deepEqual(from("walkerPacketRoutes.map(r=>npcSalvageRank(walkerPacket(r,0,[0,0,100],0,true)))"),[12,12]);
 assert.equal(run("npcSalvageRank({shelfLevel:15,gunIndex:0})"),15);
 run(`p.system='Omicron Alpha';p.dawnWorldSurvey=1;p.port=null;
  p.siltPatrol={ships:[0,1,2].map(slot=>({role:'hunter',slot,raidGroup:'silt/0',pos:[0,0,100+slot]}))};
  restoreSiltPatrol(true,false);`);
 assert.deepEqual(from("world.filter(e=>e.siltRole).map(npcSalvageRank)"),[18,17,17]);
 for(let index=0;index<13;index++){
  run("p.mission={source:'story',index:"+index+"}");
  assert.equal(run("npcSalvageRank(add('enemy','Squadron fighter',[0,0,100],{model:5,mission:true,gunIndex:0}))"),index+1);
 }
 run("p.mission={source:'story',index:2};const promoted=returnActor('pilot0','Directorate heavy fighter',15,[0,0,200],150,{returnPilot:true,gunIndex:6})");
 assert.equal(run("npcSalvageRank(promoted)"),3);
 run("p.mission={source:'job',index:10}");
 assert.equal(run("add('enemy','Board target',[0,0,100],{model:5,mission:true,gunIndex:0}).pilotLevel"),undefined);
});
test('all 31 surveyed hulls carry their nanobot and battery limits and both canisters cost 200 credits',()=>{
 const run=game();
 // registry, nanobot limit (the battery limit is the same on every source hull)
 const table=[["Starflier",10],["Startracker",15],["Hawk",26],["Falcon",43],["Eagle",63],["Patriot",12],["Defender",14],["Rhino",12],["Cavalier",15],["Crusader",20],["Clydesdale",15],["Drake",23],["Dragon",26],["Drone",23],["Banshee",33],["Valkyrie",38],["Humpback",33],["Piranha",15],["Barracuda",26],["Hammerhead",49],["Dagger",15],["Stiletto",33],["Sabre",63],["Dromedary",23],["Legionnaire",20],["Centurion",55],["Titan",71],["Bloodhound",14],["Wolfhound",26],["Mule",15],["Anubis",29]];
 assert.equal(table.length,31);
 for(const [registry,limit] of table)assert.equal(run(`U.ships.find(s=>s.registry==='${registry}').repairCapacity`),limit,registry);
 assert.deepEqual(JSON.parse(run('JSON.stringify(repairSupplyPrice)')),{bots:200,bats:200});
 run(`mountViewer=()=>{};p.port=world[0].name;p.ship=26;p.bots=70;p.bats=69;p.credits=1000;equipAction('supply','bots');equipAction('supply','bats')`);
 assert.deepEqual(JSON.parse(run('JSON.stringify([p.bots,p.bats,p.credits])')),[71,71,400]);
 run(`equipAction('supply','bots');sellRepairSupply('bats')`);assert.deepEqual(JSON.parse(run('JSON.stringify([p.bots,p.bats,p.credits])')),[71,70,600]);
});

test('legacy shield recharge continues under fire until collapse and subsequent hull hits do not restart recovery',()=>{const run=game();run(`delete p.shipyardFittings;world=[];p.hull=100;p.shield=50;takeHit(1);let damaged=p.shield;updateShieldRecovery(1)`);assert.ok(run('p.shield>damaged'));run(`p.shield=1;takeHit(2);updateShieldRecovery(3);takeHit(1)`);assert.equal(run('p.shield'),0);assert.equal(run('p.shieldRecovery'),7);run('updateShieldRecovery(7)');assert.equal(run('p.shield'),0);run('updateShieldRecovery(1)');assert.ok(run('p.shield')>0);});
test('shield batteries refill the missing field, pay per canister and preserve reserves at full capacity',()=>{
 const run=game();run(`p.shield=0;p.shieldRecovery=10;p.bats=3;useSupply('bat');const restored=p.shield;useSupply('bat')`);
 assert.equal(run('p.shieldRecovery'),0);assert.equal(run('p.bats'),1);assert.equal(run('restored'),90);
 run(`p.shield=0;p.shieldCharge=20;p.bats=1;useSupply('bat')`);
 assert.equal(run('p.shield'),65);assert.equal(run('p.bats'),0);assert.equal(run('p.shieldCharge'),undefined);
});
test('nanobots restore 600 original hull points each on a light and an armoured heavy fighter',()=>{
 const run=game();run(`p.ship=0;p.hull=0;p.bots=3;useSupply('bot');const starter=[p.bots,p.hull];
  p.ship=26;p.up.armor=1;p.hull=0;p.bots=2;useSupply('bot');const partial=p.hull;
  p.hull=maxHull()-600*ship().hull/ship().retailHull;p.bots=2;useSupply('bot');`);
 assert.deepEqual([...run('starter')],[1,100]);assert.equal(run('ship().retailHull'),12600);
 assert.ok(Math.abs(run('partial')-2*600*416/12600)<1e-6);
 assert.equal(run('p.bots'),1);assert.equal(run('p.hull'),run('maxHull()'));
});

test('legacy shield recovery survives flight reconstruction and is frame-rate independent',()=>{for(const hz of [30,60,144]){const run=game();run(`delete p.shipyardFittings;p.shield=0;p.shieldRecovery=2;flight=newFlight();for(let i=0;i<${hz*3};i++)updateShieldRecovery(1/${hz})`);assert.ok(Math.abs(run('p.shield-maxShield()*hardwareSpec("shield").regen'))<1e-8);assert.equal(run('p.shieldRecovery'),0);}});

test('disruptor impact cancels cruise and charging and prevents restart until lockout expires',()=>{const run=game();run(`world=[];flight.cruise=true;flight.charge=1;let shot={age:0,ttl:4,damage:1,disrupt:true,weaponKind:'explosive'};applyProjectileImpact(shot,{player:true,point:flight.pos});toggleCruise()`);assert.equal(run('flight.cruise'),false);assert.equal(run('flight.charge'),0);assert.equal(run('p.cruiseDisabled'),5);run(`flight=newFlight();toggleCruise()`);assert.equal(run('flight.charge'),0);run(`for(let i=0;i<601;i++)updateFlight(1/120);toggleCruise()`);assert.equal(run('p.cruiseDisabled'),0);assert.ok(run('flight.charge')>0);});
test('NPC fighters deploy finite fast disruptors against cruising players',()=>{const run=game();run(`world=[];let e=makeEnemy(forwardPoint(200),true);e.fire=0;flight.cruise=true;updateFlight(.01)`);assert.equal(run('bolts.some(b=>b.disrupt&&b.speed===700)'),true);assert.equal(run('e.disruptorStock'),2);run(`bolts=[];e.disruptorStock=0;e.fire=0;flight.cruise=true;updateFlight(.01)`);assert.equal(run('bolts.some(b=>b.disrupt)'),false);assert.equal(run('U.secondaries.filter(s=>s.kind==="disruptor").every(s=>secondarySpeed(s)>565)'),true);});
test('decoy interception prevents disruptors from disabling cruise',()=>{const run=game();run(`world=[];flight.cruise=true;let lure=deployCountermeasure(null);let shot={age:0,ttl:4,damage:1,disrupt:true,weaponKind:'explosive'};applyProjectileImpact(shot,{entity:lure,point:lure.pos})`);assert.equal(run('flight.cruise'),true);assert.equal(run('p.cruiseDisabled||0'),0);});

test('damaged ambient opponents flee through charge and cruise while mission targets hold objectives',()=>{const run=game();run(`world=[];flight.pos=[0,0,0];let e=makeEnemy([0,0,300]);e.retaliating=true;e.health=e.maxHealth*.2;for(let i=0;i<720;i++)updateNpcEscape(e,1/120)`);assert.equal(run('e.fleeing'),true);assert.equal(run('e.cruise'),true);assert.ok(run('V.len(e.vel)')>400);run(`let mission=makeEnemy([0,0,300],true);mission.health=1;for(let i=0;i<360;i++)updateNpcEscape(mission,1/120)`);assert.equal(run('!!mission.fleeing'),false);});
test('disruptor impact interrupts fleeing NPC cruise and recharge resumes after lockout',()=>{
 const run=game();run(`world=[];
  const e=makeEnemy([0,0,300]);e.retaliating=true;e.health=e.maxHealth*.2;e.fleeing=true;e.cruise=true;
  applyProjectileImpact({who:'player',damage:1,disrupt:true,ttl:4},{entity:e,point:e.pos});
  for(let i=0;i<480;i++)updateLocalWorld(1/120)`);
 assert.equal(run('e.cruise'),false);assert.equal(run('e.cruiseCharge'),0);assert.ok(run('e.cruiseDisabled')>0);
 run('for(let i=0;i<715;i++)updateLocalWorld(1/120)');
 assert.equal(run('e.cruise'),false);assert.ok(run('e.cruiseCharge')>4.9);
 run('updateLocalWorld(.05)');assert.equal(run('e.cruise'),true);
});
test('escaped ships give no kill credit or loot and flee paths react to solid obstacles',()=>{const run=game();run(`world=[];flight.pos=[0,0,0];let e=makeEnemy([0,0,300]);e.retaliating=true;e.health=1;e.yaw=0;let rock=add('rock','Obstacle',[0,0,400],{r:60});updateNpcEscape(e,.1)`);assert.equal(run('e.cruiseCharge'),0);run(`rock.dead=true;e.pos=[0,0,6100];let kills=p.kills,credits=p.credits;updateNpcEscape(e,.1)`);assert.equal(run('e.dead'),true);assert.equal(run('p.kills'),run('kills'));assert.equal(run('p.credits'),run('credits'));assert.equal(run('world.some(e=>e.kind==="salvage")'),false);});

test('all combat damage sources fail a destroyed escort contract exactly once',()=>{for(const source of ['projectile','beam','mine','hazard']){const run=game();run(`p.mission={source:'job',step:0,n:0,system:p.system,def:{title:'Escort test',steps:[{kind:'escort',text:'Protect convoy'}]}};buildStage(false);let convoy=obj();world=[convoy];convoy.pos=[0,0,200];convoy.health=1;flight.pos=[1000,0,0];let credits=p.credits;`);run(({projectile:`applyProjectileImpact({who:'enemy',damage:10,ttl:2},{entity:convoy,point:convoy.pos})`,beam:`fireBeam([0,0,0],[0,0,1],{range:1000,damage:10,beamLife:.2,beamWidth:1,color:'#fff'},0)`,mine:`detonateMine(add('mine','Test mine',convoy.pos.slice(),{mineSpec:{radius:50,damage:100}}))`,hazard:`explodeHazard(add('hazard','Gas',convoy.pos.slice(),{hazardType:'gas',trigger:40,damage:100}))`})[source]);assert.equal(run('p.mission'),null,source);assert.equal(run('p.credits'),run('credits'),source);run('let rep=JSON.stringify(p.rep);damageEscort(convoy,100)');assert.equal(run('JSON.stringify(p.rep)'),run('rep'),source);}});
test('escort damage and progress survive objective rebuilding and serialized pilot restoration',()=>{const run=game();run(`p.mission={source:'job',step:0,n:0,system:p.system,def:{title:'Escort test',steps:[{kind:'escort',text:'Protect convoy'}]}};buildStage(false);let convoy=obj();convoy.progress=8;damageEscort(convoy,40);p=JSON.parse(JSON.stringify(p));buildStage(false);convoy=obj()`);assert.equal(run('convoy.health'),110);assert.equal(run('convoy.progress'),8);run(`p.mission.step=1;p.mission.def.steps.push({kind:'escort',text:'Next convoy'});buildStage(false);convoy=obj()`);assert.equal(run('convoy.health'),150);assert.equal(run('convoy.progress'),0);});
test('story escort loss restores one fresh checkpoint and discards damaged convoy state',()=>{const run=game();run(`let chapters=allStory(),index=chapters.findIndex(d=>d.steps.some(s=>s.kind==='escort')),stage=chapters[index].steps.findIndex(s=>s.kind==='escort');p.mission={source:'story',index,step:stage,n:0,system:chapters[index].steps[stage].system||chapters[index].system};p.system=p.mission.system;buildStage(false);let lost=obj();lost.progress=9;damageEscort(lost,1000);let fresh=obj();damageEscort(lost,1000)`);assert.equal(run('fresh.kind'),'escort');assert.equal(run('fresh.health'),150);assert.equal(run('fresh.progress'),0);assert.equal(run('obj().id'),run('fresh.id'));assert.equal(run('p.mission.source'),'story');});

test('engine kill preserves cruise momentum while turning and allows weapons',()=>{const run=game();run(`world=[];flight.vel=[0,0,565];flight.cruise=true;keyFlight('KeyZ',{});firePrimary();let shotsFired=bolts.length;keys.add('ArrowRight');for(let i=0;i<120;i++)updateFlight(1/120)`);assert.equal(run('flight.engineKill'),true);assert.equal(run('flight.cruise'),false);assert.ok(Math.abs(run('flight.vel[2]')-565*Math.exp(-1/100))<1e-8);assert.equal(run('flight.vel[0]'),0);assert.ok(run('flight.yaw')>0);assert.ok(run('shotsFired')>0);});
test('throttle and strafe reengage engines instead of adding unlimited drift velocity',()=>{for(const key of ['KeyW','KeyS','KeyA','KeyD','KeyI','KeyK']){const run=game();run(`world=[];flight.engineKill=true;flight.vel=[0,0,565];keys.add('${key}');updateFlight(.1)`);assert.equal(run('flight.engineKill'),false,key);assert.ok(run('V.len(flight.vel)')<565,key);}});
test('reverse and afterburner redirect engine-kill drift without ending it',()=>{for(const key of ['KeyX','Tab']){const run=game();run(`world=[];flight.engineKill=true;flight.vel=[0,0,200];flight.yaw=Math.PI/2;keys.add('${key}');for(let i=0;i<120;i++)updateFlight(1/120)`);assert.equal(run('flight.engineKill'),true,key);assert.ok(Math.abs(run('flight.vel[0]'))>18,key);assert.ok(run('flight.vel[2]')<25,key);run(`keys.clear();let before=flight.vel.slice();for(let i=0;i<120;i++)updateFlight(1/120)`);assert.ok(run('dist(V.mul(before,Math.exp(-1/ship().flightMass)),flight.vel)')<1e-8,key);}});

test('NPC cargo scans identify the full hold before combat yields the surviving portion once',()=>{
 const run=game();run(`world=[];let e=makeEnemy([0,0,100]);e.cargo={Water:7,'Food Rations':2};focusId=e.id;flight.pos=[0,0,0];
  scanTarget();const scanned=npcCargoText(e);pilotWorth=()=>3704;Math.random=()=>.99;e.shield=0;hurt(e,10000);
  const drops=world.filter(o=>o.good);dropNpcCargo(e)`);
 assert.ok(run('e.scanned'));assert.equal(run('scanned'),'7 × Water, 2 × Food Rations');
 assert.equal(run('drops.find(o=>o.good==="Water").amount'),3);assert.equal(run('drops.find(o=>o.good==="Food Rations").amount'),2);
 assert.equal(run('world.filter(o=>o.good).length'),2);
});
test('commodity canisters preserve excess units and cannot be recovered twice',()=>{const run=game();run(`world=[];p.cargo={Water:holdSize()-2};let pod=add('salvage','Water canister',flight.pos,{good:'Water',amount:7});interact(pod);updateSalvageTractor(2)`);assert.equal(run('pod.amount'),5);assert.equal(run('pod.dead'),false);run('interact(pod)');assert.equal(run('pod.amount'),5);assert.equal(run('flight.tractorTargets.size'),0);run('p.cargo={};interact(pod);interact(pod);updateSalvageTractor(2)');assert.equal(run('p.cargo.Water'),5);assert.equal(run('pod.dead'),true);assert.equal(run('flight.tractorTargets.size'),0);});
test('generated NPC cargo excludes artifacts, respects capacity and keeps patrol holds empty',()=>{const run=game();assert.equal(run(`systems.every(s=>{p.system=s.name;spawnLocal();return world.filter(e=>e.kind==='traffic').every(e=>{const cargo=npcCargo(e);return Object.entries(cargo).every(([name,n])=>U.goods.some(g=>g.name===name&&!g.artifact)&&n>0)&&Object.values(cargo).reduce((a,b)=>a+b,0)<=(npcHullSpec(e)?.cargo??20)&&(!e.patrol||!Object.keys(cargo).length)})})`),true);});

test('camera orientation blending preserves bank and remains orthonormal through opposite headings',()=>{const run=game();assert.equal(run(`(()=>{const a={eye:[0,0,0],basis:V.basis(.2,.3,.8),fov:1.2},b={eye:[10,20,30],basis:V.basis(.2+Math.PI,-.3,-.8),fov:1.05};if(JSON.stringify(blendCamera(a,b,0))!==JSON.stringify(a))return false;for(let i=0;i<=100;i++){const c=blendCamera(a,b,i/100),axes=c.basis;if(!axes.flat().every(Number.isFinite)||axes.some(v=>Math.abs(V.len(v)-1)>1e-8)||Math.abs(V.dot(axes[0],axes[1]))>1e-8||V.dot(V.cross(axes[0],axes[1]),axes[2])<.99999)return false}return true})()`),true);});
test('docking begins with the exact banked camera orientation',()=>{const run=game();run(`let port=world.find(e=>e.kind==='station');renderer.cam={eye:[1,2,3],basis:V.basis(.6,.4,.8),fov:1.19};let before=JSON.stringify(renderer.cam);stationTransition('dock',port,()=>{});approachFrame(0)`);assert.equal(run('JSON.stringify(renderer.cam)'),run('before'));});
test('vertical and coincident look-at targets produce valid camera bases',()=>{const run=game();assert.equal(run(`[[0,1,0],[0,-1,0],[0,0,0]].every(at=>{const b=lookAt([0,0,0],at).basis;return b.flat().every(Number.isFinite)&&b.every(v=>Math.abs(V.len(v)-1)<1e-8)&&Math.abs(V.dot(b[0],b[2]))<1e-8})`),true);});

test('beam near-plane clipping retains crossing segments without mutating effect endpoints',()=>{const run=game();run(`let r=Object.create(SpaceRenderer.prototype);r.cam={eye:[0,0,0],basis:V.basis()};let beam={from:[1,0,-5],to:[1,0,10],width:.5,color:'#fff'},clipped=r.clipBeam(beam),reverse=r.clipBeam({...beam,from:beam.to,to:beam.from})`);assert.ok(Math.abs(run('clipped.from[2]')-.21)<1e-8);assert.equal(run('clipped.to[2]'),10);assert.equal(run('beam.from[2]'),-5);assert.ok(Math.abs(run('reverse.to[2]')-.21)<1e-8);assert.equal(run('r.clipBeam({from:[0,0,-10],to:[0,0,-1]})'),null);});
test('Canvas presentation resolves slow visible frames while leaving normally paced frames asynchronous',()=>{
 const run=game();run(`globalThis.performance={now:()=>100};const canvas=Object.create(SpaceRenderer.prototype);let reads=0;
 canvas.ctx={getImageData(){reads++}};for(const wait of [16,250,33,18])canvas.presentCanvasFrame(wait);`);
 assert.equal(run('reads'),0);
 run("canvas.presentCanvasFrame(800);canvas.presentCanvasFrame(700);canvas.presentCanvasFrame(20)");
 assert.equal(run('reads'),2);
 run("canvas.ctx.getImageData=()=>{reads++;throw Object.assign(new Error(),{name:'SecurityError'})};canvas.presentCanvasFrame(20);canvas.presentCanvasFrame(20);");
 assert.equal(run('reads'),3);
});

test('Canvas shades an ice mesh and an ice card with the GPU ice albedo and blue ambient',()=>{
 const run=game();run(`let fills=[];let r=Object.create(SpaceRenderer.prototype);r.cam={eye:[0,0,0],basis:V.basis()};r.lens=[1,1];r.canvas={width:800,height:600};
 r.ctx={beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){fills.push(this.fillStyle)}};
 // One facet facing the camera with the lamp behind it, and one facing the lamp.
 var facet=normal=>({p:[-1,-1,0,1,-1,0,0,1,0],n:[...normal,...normal,...normal],c:Array(9).fill(.6),e:[0,0,0]});
 var paint=(mode,normal)=>{fills=[];r.drawCanvasMesh({obj:{m:facet(normal)},pos:[0,0,5],scale:[1,1,1],basis:V.basis(),mode});if(fills[0][0]==='#')return rgb(fills[0]).map(channel=>Math.round(channel*255));return fills[0].match(/\\d+/g).map(Number)};
 var lamp=[-.52,.69,-.49],toward=V.unit([lamp[0],lamp[1],lamp[2]]),away=[0,0,-1];
 var rockDark=paint(3,[.52,-.69,-.49]),iceDark=paint(10,[.52,-.69,-.49]),rockLit=paint(3,toward),iceLit=paint(10,toward);`);
 const [rockDark,iceDark,rockLit,iceLit]=['rockDark','iceDark','rockLit','iceLit'].map(name=>JSON.parse(run(`JSON.stringify(${name})`)));
 // Rock stays neutral. Unlit ice is .6 times albedo times ambient per channel.
 assert.deepEqual(rockDark,[58,58,58]);
 assert.deepEqual(iceDark,[1.078*.329,1.174*.373,1.250*.438].map(v=>Math.round(.6*v*255)));
 assert.ok(iceDark[2]/iceDark[0]>1.5&&iceDark[2]>rockDark[2]*1.4,'unlit ice is blue and brighter than rock');
 assert.ok(iceLit[2]>iceLit[1]&&iceLit[1]>iceLit[0]&&iceLit.every((v,i)=>v>=iceDark[i])&&rockLit[0]===rockLit[2]);
 assert.deepEqual(JSON.parse(run('JSON.stringify([canvasIce.albedo,canvasIce.ambient])')),[[1.078,1.174,1.25],[.329,.373,.438]]);
 // The distant card uses the same terms. A rock card stays neutral.
 run(`var made=[];document.createElement=()=>({width:0,height:0,getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(4*w*h)}),putImageData(image){made.push(image.data)}})});
 var card=facet([0,0,-1]),frame=V.basis(),sun=[0,0,1];
 var pixel=ice=>{made=[];shadePrisonIce(card,frame,sun,32,ice);const d=made[0];for(let k=0;k<d.length;k+=4)if(d[k+3])return [d[k],d[k+1],d[k+2]];return null};
 var plainCard=pixel(false),iceCard=pixel(true);`);
 const plainCard=JSON.parse(run('JSON.stringify(plainCard)')),iceCard=JSON.parse(run('JSON.stringify(iceCard)'));
 assert.ok(plainCard&&iceCard,'both cards drew the facet');
 assert.ok(plainCard[0]===plainCard[2]&&iceCard[2]/iceCard[0]>1.5&&iceCard[2]>plainCard[2],JSON.stringify([plainCard,iceCard]));
});
test('Canvas fallback draws the visible portion of beams crossing behind the camera',()=>{const run=game();run(`let strokes=0,points=[];let r=Object.create(SpaceRenderer.prototype);r.cam={eye:[0,0,0],basis:V.basis()};r.lens=[1,.6];r.canvas={width:800,height:600};r.ctx={save(){},restore(){},beginPath(){},stroke(){strokes++},moveTo(x,y){points.push(x,y)},lineTo(x,y){points.push(x,y)}};r.rays=[{from:[0,0,-2],to:[2,0,20],width:.4,color:'#fff'},{from:[0,0,-10],to:[0,0,-2],width:.4,color:'#fff'}];r.drawBeams()`);assert.equal(run('strokes'),1);assert.equal(run('points.every(Number.isFinite)'),true);});

test('launch path ends at the same velocity used by manual flight without stopping',()=>{const run=game();run(`let port=world.find(e=>e.kind==='station');p.port=port.name;mode='station';let endpointVelocity;stationTransition('launch',port,()=>{endpointVelocity=flight.vel.slice();finishLaunch()});let sequence=flight.sequence;approachPose(sequence,.999);let before=flight.vel.slice();finishApproach()`);assert.ok(run('dist(before,endpointVelocity)')<.1);assert.ok(run('dist(endpointVelocity,flight.vel)')<1e-8);assert.equal(run('flight.speed'),35);});
test('launch motion is monotonic and reported velocity matches the path derivative',()=>{const run=game();assert.equal(run(`(()=>{const s={kind:'launch',port:{},start:[0,0,0],end:[0,0,127],duration:3.8,exitSpeed:35,yaw:0,pitch:0,roll:0,endYaw:0,endPitch:0};let previous=-1;for(let i=1;i<100;i++){const q=i/100,epsilon=.00001;approachPose(s,q);const pos=flight.pos.slice(),velocity=flight.vel.slice();if(pos[2]<previous)return false;previous=pos[2];approachPose(s,q+epsilon);const numerical=V.mul(V.sub(flight.pos,pos),1/(s.duration*epsilon));if(dist(numerical,velocity)>.01)return false}return true})()`),true);});


test('flight captions last through a long recording and expire after completion or cancellation',()=>{
 const run=game();run(`let speaking=true;AudioDeck.isSpeaking=()=>speaking;say('Hold formation.','Ward');updateRadio(12)`);
 assert.ok(run('radio.time')>0);run('speaking=false;updateRadio(.3)');assert.equal(run('radio.time'),0);
 run(`speaking=true;say('New transmission.','Kade');updateRadio(20);speaking=false;updateRadio(.3)`);assert.equal(run('radio.time'),0);
 run(`say('A long caption. '.repeat(60),'Ward');updateRadio(9)`);assert.ok(run('radio.time')>0);run('updateRadio(100)');assert.equal(run('radio.time'),0);
});
test('routine traffic chatter waits for active recorded speech even after a caption expires',()=>{
 const run=game();run(`world=world.filter(e=>e.kind==='traffic');world[0].pos=flight.pos.slice();p.mission=null;radio=null;radioTimer=-1;customsTimer=100;let speaking=true;AudioDeck.isSpeaking=()=>speaking;ambient(.1)`);
 assert.equal(run('radio'),null);run('speaking=false;radioTimer=-1;ambient(.1)');assert.ok(run('radio.line.length')>0);
});
test('a hostile armed flight hails in its own faction voice, not with a freighter mayday',()=>{
 const run=game();run(furnaceAreaSetup+`const area=zone('omega5_hole');flight.pos=stand(area);world=world.filter(e=>!isFlightVessel(e));
  const state=p.saffronPatrols={system:p.system,next:0,wait:{}};let group=[];for(let i=0;i<30&&!group.length;i++)group=spawnFurnaceWanderers(area,'defend','hessian',state,[]);
  const lead=group[0];flight.pos=V.add(lead.pos,[0,60,0]);const mayday=Voices.line(sys(),'merchant','hail',-60,0);
  p.mission=null;radio=null;radioTimer=-1;customsTimer=100;AudioDeck.isSpeaking=()=>false;ambient(.1);`);
 assert.ok(run("isHostile(lead)&&lead.personality!=='merchant'&&/^Mayday/.test(mayday)"));
 assert.equal(run("hailVoice(lead)"),'Red Hessians');
 assert.ok(run("radio&&radio.line.length>0&&radio.line!==mayday&&radio.line===Voices.line(sys(),'Red Hessians','hail',-60,Math.floor(simTime/13))"),run('radio&&radio.line'));
 assert.equal(run("const hauler=add('traffic','Freight convoy One',[0,0,0],{faction:'Ageira Technologies'});hauler.personality='merchant';hailVoice(hauler)"),'merchant');
});


test('autopilot charges cruise and respects disruption and obstacle cancellation',()=>{
 const run=game();run(`world=[];let destination=add('beacon','Far waypoint',[0,0,10000],{r:5});flight.pos=[0,0,0];flight.vel=[0,0,0];flight.yaw=flight.pitch=0;maneuver('goto',destination);updateFlight(1/120)`);
 assert.equal(run('flight.charge'),5);assert.equal(run('flight.cruise'),false);
 run('for(let i=0;i<599;i++)updateFlight(1/120)');assert.equal(run('flight.cruise'),false);
 run('updateFlight(1/120);updateFlight(1/120)');assert.equal(run('flight.cruise'),true);
 run('disruptPlayerCruise();for(let i=0;i<480;i++)updateFlight(1/120)');assert.equal(run('flight.cruise'),false);assert.equal(run('flight.charge'),0);assert.ok(run('flight.speed')<run('ship().speed*1.55+1'));
 run('for(let i=0;i<300;i++)updateFlight(1/120)');assert.equal(run('flight.cruise'),false);assert.ok(run('flight.charge')>0);
 run('for(let i=0;i<419;i++)updateFlight(1/120)');assert.equal(run('flight.cruise'),false);
 run('for(let i=0;i<3;i++)updateFlight(1/120)');assert.equal(run('flight.cruise'),true);
 run('autopilotDriveSpeed(170,false)');assert.equal(run('flight.cruise'),false);assert.equal(run('flight.charge'),0);
});
test('formation cruise can match a fast leader and does not bypass disrupted engines',()=>{
 const run=game();run(`flight.autoMode='formation';flight.cruise=true;flight.charge=0`);
 assert.equal(run('autopilotDriveSpeed(565,true)'),565);assert.ok(run('autopilotDriveSpeed(900,true)')<=678);
 run('disruptPlayerCruise()');assert.equal(run('autopilotDriveSpeed(565,true)'),run('ship().speed*1.55'));assert.equal(run('flight.charge'),0);
});

test('close formation does not copy cruise velocity while the player drive is disrupted',()=>{
 const run=game();run(`world=[];let leader=add('traffic','Fast wing',[36,0,54],{r:5,pace:565,yaw:0,pitch:0,vel:[0,0,565]});flight.pos=[0,0,0];flight.vel=[0,0,0];flight.yaw=flight.pitch=0;flight.auto=leader.id;flight.autoMode='formation';disruptPlayerCruise();for(let i=0;i<240;i++){leader.pos=V.add(flight.pos,[36,0,54]);leader.vel=[0,0,565];leader.yaw=leader.pitch=0;updateFlight(1/120)}`);
 assert.equal(run('flight.cruise'),false);assert.equal(run('flight.charge'),0);assert.ok(run('flight.speed')<run('ship().speed*1.55+1'));
});
