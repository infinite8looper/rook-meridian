import test from 'node:test';
import assert from 'node:assert/strict';
import {game,finite} from './helpers/legacy-game.mjs';
import {warrant} from './helpers/flight-fixtures.mjs';

test('keyboard-only flight remains finite across 30/60/144 Hz',()=>{for(const hz of [30,60,144]){const run=game();run(`keys.add('KeyW');for(let i=0;i<${hz*10};i++)updateFlight(1/${hz});`);assert.equal(run(finite),true);assert.ok(run('flight.speed')>50);}});
test('every system can spawn and simulate',()=>{const run=game();assert.equal(run(`systems.every(s=>{p.system=s.name;p.mission=null;spawnLocal();for(let i=0;i<10;i++)updateFlight(1/120);return ${finite}})`),true);});
test('docking begins exactly at current position and camera, completes once',()=>{const run=game();run(`let port=world.find(e=>e.kind==='station');flight.pos=V.add(port.pos,[0,0,-fieldRange(port)+1]);flight.yaw=.2;flight.cam=[1,2,3];let initial=flight.pos.slice(),calls=0;stationTransition('dock',port,()=>{calls++;mode='station'});approachFrame(0);`);assert.ok(run('dist(initial,flight.pos)')<1e-10);assert.equal(run('renderer.cam.eye.join()'),'0,5,-15');run('for(let i=0;i<300;i++)approachFrame(1/60);finishApproach();');assert.equal(run('calls'),1);assert.equal(run('mode'),'station');assert.equal(run(finite),true);});
test('launch and skipped launch do not reposition at handoff',()=>{for(const skip of [true,false]){const run=game();run(`let port=world.find(e=>e.kind==='station');p.port=port.name;mode='station';radio={speaker:port.name,line:'Docking clearance granted.',time:8};let endpoint;stationTransition('launch',port,()=>{endpoint=flight.pos.slice();finishLaunch()});`);run(skip?'finishApproach()':'for(let i=0,n=Math.ceil(flight.sequence.duration*60)+1;i<n;i++)approachFrame(1/60)');assert.equal(run('mode'),'flight');assert.ok(run('dist(endpoint,flight.pos)')<1e-10);assert.equal(run('p.port'),null);assert.equal(run('radio'),null);assert.ok(run('V.dot(flight.direction[2],V.sub(flight.pos,port.pos))')>0);}});
test('autopilot docks without continuing a flight physics step after transition',()=>{const run=game();run(`let port=world.find(e=>e.kind==='station');maneuver('dock',port);for(let i=0;i<120*60&&mode==='flight';i++)updateFlight(1/120)`);assert.equal(run('mode'),'approach');assert.equal(run(finite),true);});
test('world never substitutes portraits for meshes',()=>{const run=game();run(`Art.image=()=>({width:512,height:512});for(const z of [-10000,-1000,-100,0,1000])renderWorld({eye:[0,20,z],basis:V.basis(),fov:1.05});`);});
test('cruise suppresses both primary and secondary weapons',()=>{const run=game();run(`let e=makeEnemy(forwardPoint(100));focusId=e.id;flight.cruise=true;let ammo=p.missiles;firePrimary();secondary()`);assert.equal(run('bolts.length'),0);assert.equal(run('p.missiles===ammo'),true);});
test('pause releases analog motion and fire',()=>{const run=game();run(`Object.assign(stick,{strafe:1,lift:-1,x:.8,y:.7,throttle:1,fire:true,boost:true});releaseInputs()`);assert.equal(run('Object.values(stick).some(v=>typeof v==="number"&&v!==0)'),false);assert.equal(run('stick.fire||stick.boost'),false);});
test('all twelve contract types generate coherent objectives',()=>{const run=game();assert.equal(run(`(()=>{p.port=world[0].name;let kinds=new Set();for(boardSeed=0;boardSeed<100;boardSeed++)for(const job of jobs()){if(!job.title||!job.brief||!job.steps.length||!job.steps.every(s=>s.kind&&s.text))return false;kinds.add(job.kind)}return kinds.size===12})()`),true);});
test('accepting a dockside contract launches through the departure sequence',()=>{const run=game();run(`p.port=world[0].name;mode='station';startMission('job',0,jobs()[0]);`);assert.equal(run('mode'),'approach');assert.equal(run('flight.sequence.kind'),'launch');run('finishApproach()');assert.equal(run('mode'),'flight');assert.equal(run('p.port'),null);assert.ok(run('radio.line.length')>0);});
test('expansion stock is available and old alien weapon identities are preserved',()=>{const run=game();assert.ok(run('dealerStock("ship").some(i=>U.ships[i].expansion)'));assert.ok(run('dealerStock("gun").some(i=>U.guns[i].expansion)'));run(`let alien=makeEnemy(forwardPoint(100),true,0,{enemyName:'Nomad fighter'});`);assert.equal(run('U.guns[alien.gunIndex].kind'),'nomad');});
test('trade lane can be disengaged without teleporting',()=>{const run=game();run(`let lane=world.find(e=>e.kind==='lane');transitStart(lane);updateTransit(1);let before=flight.pos.slice();manualFlight()`);assert.equal(run('transit'),null);assert.ok(run('dist(before,flight.pos)')<1e-10);assert.equal(run(finite),true);});
test('solid bodies do not intersect in generated systems',()=>{const run=game();assert.equal(run(`systems.every(s=>{p.system=s.name;spawnLocal();const solids=world.filter(e=>['planet','station','rock'].includes(e.kind));return solids.every((e,i)=>solids.slice(i+1).every(o=>dist(e.pos,o.pos)>=e.r+o.r))})`),true);});
test('display aliases keep canonical navigation and saves intact',()=>{const run=game();assert.equal(run('DisplayNames.text("New York / Liberty")'),'Meridian / Concord');assert.equal(run('p.system'),'New York');assert.equal(run('systemPath("New York","California").length>1'),true);});
test('port headers and radio use the same Pale Reach names',()=>{
 const run=game();
 assert.equal(run('DisplayNames.text("CALIFORNIA / LIBERTY")'),'SUNWARD / CONCORD');
 assert.equal(run('DisplayNames.text("Willard Research Station")'),'Pale Reach Station');
 assert.equal(run('DisplayNames.text("Willard has the instruments.")'),'Pale Reach has the instruments.');
 assert.equal(run('ClassicStory[2].title'),'The Pale Reach Incident');
});
test('cursor movement alone does not steer; left drag does',()=>{const run=game();run(`mouse.inside=true;mouse.x=.8;let initialYaw=flight.yaw;updateFlight(.1)`);assert.equal(run('flight.yaw'),run('initialYaw'));run('mouse.steer=true;updateFlight(.1)');assert.notEqual(run('flight.yaw'),run('initialYaw'));});
test('survey contract requires all three scans before its return objective',()=>{const run=game();run(`p.mission={source:'job',index:0,step:0,n:0,system:p.system,def:{title:'Test sweep',reward:1000,steps:[{kind:'scan',count:3,text:'Scan three'},{kind:'dock',targetName:world[0].name,text:'Return'}]}};buildStage(false);for(let i=0;i<2;i++){flight.pos=obj().pos.slice();interact(obj())}`);assert.equal(run('p.mission.step'),0);assert.equal(run('p.mission.n'),2);run('flight.pos=obj().pos.slice();interact(obj())');assert.equal(run('p.mission.step'),1);assert.equal(run('obj().kind'),'station');});

test('regional expansion stock and artifact systems are reachable',()=>{const run=game();assert.equal(run('U.ships.length'),59);assert.equal(run('U.guns.filter(g=>!g.npcOnly).length'),292);assert.equal(run('U.artifacts.every(a=>systemByName(a.system)&&systemPath(homeSys,a.system).length>0)'),true);assert.equal(run(`U.ships.every((o,i)=>!o.expansion||systems.some(s=>(s.ports||[]).some(port=>Regions.dealer(s,port).ships.includes(i))))`),true);assert.equal(run(`U.guns.every((o,i)=>!o.expansion||systems.some(s=>(s.ports||[]).some(port=>Regions.dealer(s,port).guns.includes(i)))===!o.missionLoot)`),true);});
test('artifact recovery requires space, archives on arrival and keeps a single recovered item',()=>{
 const run=game();run(`let artifact=world.find(e=>e.artifact);flight.pos=V.add(artifact.pos,[0,40,0]);
 p.cargo.Water=holdSize();searchWreck(artifact)`);assert.equal(run('Object.keys(p.artifacts).length'),0);
 run(`p.cargo.Water=0;searchWreck(artifact);updateSalvageTractor(.05)`);assert.equal(run('Object.keys(p.artifacts).length'),0);
 assert.equal(run('world.filter(e=>e.artifactCase&&e.tractor).length'),1);
 run(`updateSalvageTractor(1.1);searchWreck(artifact);spawnLocal()`);
 assert.equal(run('p.cargo[U.artifacts[0].name]'),1);assert.equal(run('world.some(e=>e.artifact===U.artifacts[0].id)'),false);
});
test('partial wreck recovery retains remaining cargo across system reload',()=>{const run=game();run(`let wreck=world.find(e=>e.kind==='wreck'&&!e.artifact);let wreckKey=wreck.entry;p.cargo.Water=holdSize()-2;searchWreck(wreck)`);assert.equal(run('p.wreckCargo[wreck.entry]'),6);assert.equal(run('!!p.discovered[wreck.entry]'),false);run(`p.cargo={};spawnLocal();wreck=world.find(e=>e.entry===wreckKey);searchWreck(wreck)`);assert.equal(run('p.cargo.Cardamine'),6);assert.equal(run('p.discovered[wreck.entry]'),true);});
test('loose salvage creates a visible tractor effect only when recovered',()=>{const run=game();run(`world=[];let cargo=add('salvage','Water',flight.pos.slice(),{good:'Water',r:3});p.cargo.Water=holdSize();interact(cargo)`);assert.equal(run('flight.tractorTargets?.size||0'),0);run('p.cargo.Water=0;interact(cargo)');assert.equal(run('flight.tractorTargets.size'),1);run('updateSalvageTractor(2)');assert.equal(run('p.cargo.Water'),1);});
test('beam hits the nearest obstruction and cannot shoot through stations',()=>{const run=game();run(`world=[];let station=add('station','Occluder',[0,0,100],{r:20,scale:8.5});let enemy=makeEnemy([0,0,200]);let hp=enemy.health,shield=enemy.shield;let spec=U.guns.find(g=>g.beam);fireBeam([0,0,0],[0,0,1],spec,0)`);assert.equal(run('enemy.health===hp&&enemy.shield===shield'),true);assert.ok(Math.abs(run('beamShots[0].to[2]')-(100-2.22*8.5-3.1))<1e-6);run(`station.dead=true;fireBeam([0,0,0],[0,0,1],spec,0)`);assert.equal(run('enemy.shield<shield'),true);});
test('beam families differ and obey firing energy and cruise restrictions',()=>{const run=game();assert.equal(run('new Set(U.guns.filter(g=>g.beam).map(g=>g.kind)).size'),5);run(`p.gun=U.guns.findIndex(g=>g.beam);p.mounts=[p.gun];world=[];flight.energy=100;firePrimary()`);assert.equal(run('beamShots.length'),1);assert.ok(run('flight.energy')<100);run(`flight.gunTimers=[];flight.cruise=true;firePrimary()`);assert.equal(run('beamShots.length'),1);run(`flight.cruise=false;flight.energy=0;firePrimary()`);assert.equal(run('beamShots.length'),1);});

test('hardware upgrades require a compatible hull and charge once',()=>{const run=game();run(`mode='station';p.credits=50000;let initial=p.credits;unmountShield(hardwareSpec('shield').id);`);assert.equal(run(`fitHardware('shield','positron-10')`),false);assert.equal(run('p.credits===initial'),true);assert.equal(run(`fitHardware('shield','positron-1')`),true);run("let after=p.credits;unmountShield('positron-1')");assert.equal(run(`fitHardware('shield','positron-1',true)`),true);assert.equal(run('p.credits===after'),true);assert.equal(run(`hardwareSpec('shield').technology`),'positron');});
test('shield technologies change shield damage without changing unshielded hull damage',()=>{const run=game();run(`p.hardware={shield:'graviton-1'};p.shield=90;p.hull=100;takeHit(10,'laser');let resisted=90-p.shield;p.hardware.shield='positron-1';p.shield=90;takeHit(10,'laser');let vulnerable=90-p.shield;`);assert.ok(run('vulnerable>resisted'));run(`p.shield=0;p.hull=100;takeHit(10,'laser');let first=100-p.hull;p.hardware.shield='graviton-1';p.shield=0;p.hull=100;takeHit(10,'laser');`);assert.ok(Math.abs(run('100-p.hull-first'))<1e-9);});
test('a hit lights only the rim of the view, blue on the shield and amber on the hull, and fades within a third of a second',()=>{
 const run=game();
 assert.equal(run('hitFlashWash(1440,900)'),null);
 run(`world=[];p.shield=maxShield();p.hull=maxHull();for(let i=0;i<12;i++)takeHit(2,'laser')`);
 const shield=run('hitFlashWash(1440,900)');
 assert.ok(run('flash')<=.28+1e-9&&run('flashHull')===false);
 assert.equal(shield.stops[0][1],'rgba(73,152,243,0)');
 assert.match(shield.stops.at(-1)[1],/^rgba\(73,152,243,0\.2[0-9]+\)$/);
 assert.ok(shield.stops.every(([,colour])=>+colour.match(/,([\d.]+)\)$/)[1]<=.28));
 // The clear middle covers the aiming area on wide and tall screens alike.
 for(const [w,h] of [[1440,900],[844,390],[390,844]]){const wash=run(`hitFlashWash(${w},${h},.28,false)`);assert.ok(wash.inner>=Math.min(w,h)*.36&&wash.outer>wash.inner&&wash.outer>=Math.hypot(w,h)/2)}
 run(`for(let i=0;i<20;i++)updateFlight(1/60)`);
 assert.equal(run('flash'),0);assert.equal(run('hitFlashWash(1440,900)'),null);
 run(`p.shield=0;p.hull=maxHull();takeHit(3,'laser')`);
 const hull=run('hitFlashWash(1440,900)');
 assert.ok(run('flashHull')===true&&run('p.hull<maxHull()'));
 assert.match(hull.stops.at(-1)[1],/^rgba\(255,138,84,0\.1\d*\)$/);
});
test('enemy shields use the same technology matrix',()=>{const run=game();run(`world=[];let a=makeEnemy([0,0,100]),b=makeEnemy([0,0,200]);a.shield=b.shield=100;a.shieldType='graviton';b.shieldType='positron';hurt(a,10,20,'laser');hurt(b,10,20,'laser');`);assert.equal(run('a.shield'),84);assert.equal(run('b.shield'),76);});
test('jettisoned cargo can be recovered without duplicating units',()=>{const run=game();run(`world=[];p.cargo.Water=2;let water=U.goods.findIndex(g=>g.name==='Water');jettison(water)`);assert.equal(run('p.cargo.Water'),1);assert.equal(run(`world.filter(e=>e.kind==='salvage').length`),1);run('collect();updateSalvageTractor(2)');assert.equal(run('p.cargo.Water'),2);run(`p.port='Newark Station'`);assert.equal(run('jettison(water)'),false);});
test('countermeasure hardware affects guidance only inside its coverage',()=>{const run=game();run(`bolts=[];launchBolt(forwardPoint(100),[0,0,0],{who:'enemy',track:1});launchBolt(forwardPoint(800),[0,0,0],{who:'enemy',track:1});useSupply('cm')`);assert.ok(run('bolts[0].decoy'));assert.equal(run('bolts[1].decoy'),undefined);run(`p.ship=4;p.hardware={countermeasure:'escort'};useSupply('cm')`);assert.ok(run('bolts[1].decoy'));assert.equal(run('bolts[0].track'),1);});
test('hostile docking is denied and broker settlement restores access',()=>{const run=game();run(`let port=world.find(e=>e.kind==='station');let owner=portOwner(port);p.rep[owner]=-60;maneuver('dock',port)`);assert.equal(run('flight.auto'),null);assert.equal(run('dockingAllowed(port)'),false);run(`mode='station';p.credits=130000;p.port='Manhattan'`);assert.equal(run('reconcileFaction(owner)'),false);run(`p.port='Roppongi Station';reconcileFaction(owner)`);assert.equal(run('p.rep[owner]'),60);assert.equal(run('p.credits'),10000);assert.equal(run('dockingAllowed(port)'),true);assert.equal(run('reconcileFaction(owner)'),false);});
test('legacy pilots suspend incompatible hardware without losing ownership',()=>{const run=game();run(`delete p.shipyardFittings;mode='station';p.ship=4;p.credits=100000;p.rank=40;p.rep[portOwner(p.port)]=50;unmountShield(hardwareSpec('shield').id);fitHardware('shield','positron-10');p.ship=0`);assert.equal(run(`hardwareSpec('shield').id`),'balanced');assert.equal(run(`p.hardwareOwned.shield.includes('positron-10')`),true);run('p.ship=4');assert.equal(run(`hardwareSpec('shield').id`),'positron-10');});
test('exactly depleted enemy shield does not leak damage into hull',()=>{const run=game();run(`world=[];let e=makeEnemy([0,0,100]);e.shieldType='balanced';e.shield=20;let hp=e.health;hurt(e,40,20,'laser')`);assert.equal(run('e.shield'),0);assert.equal(run('e.health===hp'),true);});

test('radiation damages hull through shields and scales with elapsed time',()=>{for(const hz of [30,60,144]){const run=game();run(`p=newPilot('classic');p.system='Omega-11';spawnLocal();enterFlight();flight.pos=hazardZones[0].pos.slice();p.shield=maxShield();let startHull=p.hull;for(let i=0;i<${hz*4};i++)updateEnvironment(1/${hz})`);assert.ok(Math.abs(run('startHull-p.hull')-5.5)<1e-8);assert.equal(run('p.shield===maxShield()'),true);}});
test('nebula interference hides distant contacts but preserves required objectives',()=>{const run=game();run(`flight.pos=hazardZones[0].pos.slice();updateEnvironment(0);let far=add('enemy','Hidden contact',V.add(flight.pos,[900,0,0]),{r:5}),near=add('enemy','Nearby contact',V.add(flight.pos,[200,0,0]),{r:5});`);assert.equal(run('sensorVisible(far)'),false);assert.equal(run('sensorVisible(near)'),true);run('far.mission=true');assert.equal(run('sensorVisible(far)'),true);assert.ok(run('environment.density')>0);});
test('minefield explosion is single-use and harms nearby hostile ships',()=>{const run=game();run(`p.system='Dublin';spawnLocal();enterFlight();let mine=world.find(e=>e.kind==='hazard');flight.pos=V.add(mine.pos,[200,0,0]);let enemy=makeEnemy(mine.pos.slice());enemy.health=500;enemy.shield=0;explodeHazard(mine);let hp=enemy.health;explodeHazard(mine)`);assert.equal(run('mine.dead'),true);assert.equal(run('enemy.health'),435);assert.equal(run('enemy.health===hp'),true);});
test('lane disruption releases in place, denies coupling, and repairs after thirty seconds',()=>{const run=game();run(`let lane=world.find(e=>e.kind==='lane');flight.pos=lane.pos.slice();transitStart(lane);updateTransit(1);let before=flight.pos.slice();damageLane(lane,180);updateTransit(.1);`);assert.equal(run('transit'),null);assert.ok(run('dist(before,flight.pos)')<1e-8);run('transitStart(lane)');assert.equal(run('transit'),null);run('simTime+=29;updateLaneRepairs()');assert.equal(run('laneOffline(lane)'),true);run('simTime+=1;updateLaneRepairs();transitStart(lane)');assert.equal(run('laneOffline(lane)'),false);assert.equal(run('transit.lane'),true);});
test('lane weapons hit ring brackets while shots through the center remain clear',()=>{const run=game();run(`world=[];let lane=add('lane','Test lane',[0,0,200],{scale:16,r:42,yaw:0});let bracket=laneBrackets(lane)[0];`);assert.equal(run('laneRayHit([0,0,0],[0,0,1],lane)'),null);assert.ok(run('laneRayHit([0,0,0],V.unit(bracket),lane)')>0);assert.equal(run('laneSegmentHit([0,0,0],[0,0,400],lane)'),false);assert.equal(run('laneSegmentHit([0,0,0],V.mul(bracket,2),lane)'),true);});
test('Sable Passage fog follows the rotated ice cloud, thins in navigable pockets and leaves the convoy route clear of ice',()=>{
 const run=game();
 run(`p.system='California';spawnLocal();const cloud=hazardZones.find(z=>z.name==='Sable Passage');
 const deep=environmentAt(cloud.pos),depot=environmentAt(copperSurveyPoint(-32318,61392));
 const nearEdge=V.add(cloud.pos,[cloud.cos*47990,0,cloud.sin*47990]),outside=V.add(cloud.pos,[cloud.cos*48010,0,cloud.sin*48010]);
 const route=passageSurvey.map(point=>passagePoint(...point));route.push(laneRoutePort('Willard Research Station').pos);
 const ice=world.filter(e=>e.ice&&e.fieldRock);
 const clear=ice.length>0&&ice.every(e=>cloud.pockets.every(h=>dist(e.pos,h.pos)>=h.r+e.r)&&route.slice(1).every((to,i)=>segmentGap(route[i],to,e.pos)>=e.r+120));
 delete p.borderSurvey;spawnLocal();const old=hazardZones.find(z=>z.name==='Sable Passage');
 `);
 assert.equal(run('deep.sensorRange'),1750);assert.equal(run('depot.sensorRange'),5000);
 assert.ok(run('depot.density<deep.density&&zoneDepth(cloud,nearEdge)>0&&zoneDepth(cloud,nearEdge)<.001&&zoneDepth(cloud,outside)===0&&clear&&!old.axes'));
});
test('hazard zones have valid systems and leave initial launch position safe',()=>{
 const run=game();
 for(const name of run('Object.keys(EnvironmentZones)')){
  const launch=run(`p.system=${JSON.stringify(name)};spawnLocal();
    (()=>{const air=environmentAt(flight.pos);return {system:!!systemByName(p.system),labels:air.labels,radiation:air.radiation,
      safe:!air.stellarDamage&&world.filter(e=>e.kind==='hazard').every(e=>dist(e.pos,flight.pos)>e.trigger)}})()`);
  assert.ok(launch.system&&launch.safe,name);
  if(name==='Omega-41'){
   assert.deepEqual(Array.from(launch.labels),['Berth shielding · radiation']);
   assert.ok(launch.radiation>0&&launch.radiation<=.0012);
   assert.ok(run('dist(flight.pos,rift41Shelters[0].pos)<800&&dist(flight.pos,rift41Star.lethalCenter)>7000'));
   continue;
  }
  assert.equal(launch.radiation,0,name);
  const berthFields={'Omega-3':['Lampblack Reach · carbon field'],Texas:['North Dallas debris field · debris field']};
  assert.deepEqual(Array.from(launch.labels),berthFields[name]||[],name);
 }
});
test('turret fitting respects hardpoints, class and physical inventory',()=>{const run=game();run(`let ti=U.guns.findIndex(g=>g.turret),high=U.guns.findIndex(g=>g.turret&&g.tier===9);p.gunStock={[ti]:1,[high]:1,0:1};p.gunOwned=[0,ti,high]`);assert.equal(run('refitTurret(ti)'),false);run('p.ship=7');assert.equal(run('refitBank(ti,1)'),false);assert.equal(run('refitTurret(high)'),false);assert.equal(run('refitTurret(ti)'),true);assert.equal(run('refitTurret(ti)'),false);assert.equal(run('mountedGuns().filter(i=>i===ti).length'),1);});
test('turret mode fires aft without permitting forward guns to shoot through the hull',()=>{const run=game();run(`p.ship=7;let ti=U.guns.findIndex(g=>g.turret&&!g.beam);p.turretMounts=[ti];flight.view='turret';flight.turretYaw=Math.PI;renderer.cam=chaseCam(0);mouse.inside=false;world=[];updatePlayerEquipment(.5);firePrimary();`);assert.equal(run('bolts.length'),1);assert.ok(run('V.dot(V.unit(bolts[0].vel),flight.direction[2])')<-.9);run(`bolts=[];flight.view='chase';p.turretMounts=[];flight.gunTimers=[];firePrimary()`);assert.equal(run('bolts.length'),0);assert.equal(run('weaponArcAllows([0,-1,0],true,0)'),false);assert.equal(run('weaponArcAllows([0,-1,0],true,1)'),true);});
test('turrets obey cooldown, energy and cruise and keep mouse orbit separate from steering',()=>{const run=game();run(`p.ship=7;p.turretMounts=[U.guns.findIndex(g=>g.turret)];flight.view='turret';flight.turretYaw=Math.PI;renderer.cam=chaseCam(0);world=[];mouse.inside=false;updatePlayerEquipment(.5);firePrimary();let energy=flight.energy;firePrimary()`);assert.equal(run('bolts.length'),1);assert.equal(run('flight.energy===energy'),true);run('flight.gunTimers=[];flight.energy=0;firePrimary()');assert.equal(run('bolts.length'),1);run('flight.energy=100;flight.cruise=true;firePrimary()');assert.equal(run('bolts.length'),1);run('flight.cruise=false;flight.mouseFlight=true;mouse.inside=true;mouse.x=.5;mouse.y=0;let oldYaw=flight.yaw;updateFlight(.1)');assert.equal(run('flight.yaw===oldYaw'),true);assert.ok(run('flight.turretYaw')>Math.PI);});
test('changing to a turretless hull returns mounted turrets to the locker',()=>{const run=game();run(`p.ship=7;let ti=U.guns.findIndex(g=>g.turret);p.turretMounts=[ti];p.gunOwned.push(ti);p.gunStock={0:1,[ti]:1};p.credits=1000000;selectedShip=0;stationPage=()=>{};purchaseShip()`);assert.equal(run('p.turretMounts.length'),0);assert.equal(run('p.gunStock[ti]'),1);});
test('dealer exposes turret fitting and never sells a mounted turret',()=>{const run=game();run(`p.ship=7;let ti=U.guns.findIndex(g=>g.turret);p.turretMounts=[ti];p.gunOwned.push(ti);p.gunStock={0:1,[ti]:1};counter.stock='hold';counter.selected.gun=ti;let body=counterBody('gun');refreshCounter=()=>{};let credits=p.credits;checkout('sellware')`);assert.equal(run('p.gunStock[ti]'),1);assert.equal(run('p.credits===credits'),true);assert.equal(run(`body.includes('fit:turret')&&!body.includes('fit:primary')`),true);run(`checkout('unfit');checkout('sellware')`);assert.equal(run('p.turretMounts.length'),0);assert.equal(run('p.gunStock[ti]'),0);assert.ok(run('p.credits>credits'));});
test('faction empathy propagates once with bounded independent standings',()=>{const run=game();run(`p.rep={};changeReputation('Liberty Rogues',-8,'Attack')`);assert.equal(run(`p.rep['Liberty Rogues']`),-53);assert.equal(run(`p.rep.Outcasts`),-47.8);assert.ok(run(`p.rep['Liberty Security Force']>0||p.rep['Liberty Police, Inc.']>0`));assert.equal(run(`factionStanding('Zoners')`),0);run(`changeReputation('Liberty Rogues',-1000)`);assert.equal(run(`p.rep['Liberty Rogues']`),-100);assert.equal(run('Object.values(p.rep).every(v=>v>=-100&&v<=100)'),true);});
test('the faction ledger carries the full surveyed sympathy, accord and event tables',()=>{
 // Rows and columns follow this order. Sympathy is in thousandths, accord in standing points.
 const names=['Liberty Navy','Liberty Security Force','Liberty Police, Inc.','Bretonia Armed Forces','Bretonia Police','Kusari Naval Forces','Kusari State Police','Rheinland Military','Rheinland Police','ALG Waste Disposal','Border World Exports','Bretonia Mining and Manufacturing','Gateway Shipping','Cryer Pharmaceuticals','Interspace Commerce','Daumann Heavy Construction','Kishiro Technologies','Kruger Minerals','Deep Space Engineering','Synth Foods','Orbital Spa and Cruise','Republican Shipping','Samura Industries','Universal Shipping','Planetform, Inc.','Ageira Technologies','Blood Dragons','Bundschuh','Corsairs','Farmers Alliance','Gaians','Golden Chrysanthemums','Hogosha','Junkers','Lane Hackers','Liberty Rogues','LWB','Mollys','Outcasts','Red Hessians','The Order','Unioners','Xenos','Gas Miners Guild','Nomads','Independent Miners Guild','Zoners','Bounty Hunters Guild'];
 const sympathy=[
  '0 400 350 0 0 0 0 0 0 50 50 0 50 250 250 0 50 0 275 300 200 50 50 300 50 250 0 0 0 0 0 0 0 -50 -350 -250 0 0 -400 0 0 -25 -450 0 0 0 0 50',
  '400 0 400 0 0 0 0 0 0 50 50 0 50 250 250 0 50 0 250 300 200 50 50 300 50 250 0 0 0 0 0 0 0 -50 -350 -250 0 0 -400 0 0 0 -450 0 0 0 0 50',
  '350 400 0 0 0 0 0 0 0 50 50 0 50 250 250 0 50 0 250 250 250 50 50 250 50 250 0 0 0 0 0 0 0 -100 -350 -250 0 0 -400 0 0 0 -450 0 0 0 0 50',
  '0 0 0 0 350 0 0 0 0 0 250 250 250 50 50 25 50 0 50 0 50 50 50 50 250 0 0 0 -400 0 -100 0 0 -50 0 0 0 -450 -350 0 0 0 0 0 0 0 0 50',
  '0 0 0 350 0 0 0 0 0 0 250 250 200 50 50 0 50 0 50 0 50 50 50 50 250 0 0 0 -400 0 -150 0 0 -50 -100 0 0 -300 -350 0 0 0 0 0 0 0 0 50',
  '0 0 0 0 0 0 350 0 0 50 50 0 50 50 50 0 200 0 100 0 50 0 300 50 0 0 -400 0 0 0 0 -250 0 0 -100 -100 0 0 0 0 0 0 0 175 0 0 0 25',
  '0 0 0 0 0 350 0 0 0 50 50 0 50 50 50 0 200 0 50 0 50 50 350 50 0 0 -350 0 -100 -25 0 -300 0 0 0 0 0 0 -100 0 0 0 0 175 0 0 0 0',
  '0 0 0 0 0 0 0 0 350 250 0 0 50 50 50 250 0 250 0 50 50 250 0 50 0 0 0 -400 0 0 0 0 0 0 0 0 -100 0 0 -350 0 -200 0 0 0 0 0 50',
  '0 0 0 0 0 0 0 350 0 200 0 0 50 50 50 250 0 250 0 100 50 250 0 50 0 0 0 -250 0 0 0 0 0 -50 0 0 -200 0 0 -350 0 -200 0 0 0 0 0 50',
  '50 50 50 0 0 50 50 250 200 0 0 0 0 0 0 50 0 250 0 0 0 250 0 0 0 0 0 0 -200 0 0 0 0 0 0 -100 -100 0 -100 -150 0 -150 -250 0 0 0 0 0',
  '50 50 50 250 250 50 50 0 0 0 0 350 0 0 0 0 0 0 0 0 0 0 0 0 150 0 0 0 -350 0 -200 0 0 0 -200 -150 0 -250 -350 -100 0 0 -100 0 0 -50 0 0',
  '0 0 0 250 250 0 0 0 0 0 350 0 100 0 0 0 0 0 250 0 0 0 0 0 150 0 0 0 -200 0 -200 0 0 0 0 0 0 -350 -350 -50 0 0 0 0 0 -150 0 0',
  '50 50 50 250 200 50 50 50 50 0 0 100 0 0 50 0 0 0 0 0 0 0 0 0 50 0 0 0 -200 0 -50 0 0 0 -200 -150 0 -100 -350 -50 0 0 0 0 0 250 0 0',
  '250 250 250 50 50 50 50 50 50 0 0 0 0 0 50 0 0 0 50 50 50 0 0 100 0 50 0 0 -100 0 0 0 0 0 -100 -150 -50 0 -350 -50 0 -50 -100 0 0 0 0 0',
  '250 250 250 50 50 50 50 50 50 0 0 0 50 50 0 0 0 0 100 50 0 0 0 200 0 250 -250 0 -300 -100 0 -50 0 0 -300 -250 -100 -50 -350 -200 0 -50 -200 0 0 0 0 0',
  '0 0 0 25 0 0 0 250 250 50 0 0 0 0 0 0 0 0 0 0 0 250 0 0 0 0 0 -50 -150 0 0 0 0 0 0 0 0 0 0 -350 0 0 0 0 0 0 0 50',
  '50 50 50 50 50 200 200 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -150 0 -250 -50 0 -50 -50 0 -250 -250 0 0 -250 -50 0 0 -250 350 0 0 0 0',
  '0 0 0 0 0 0 0 250 250 250 0 0 0 0 0 0 0 0 0 0 0 250 0 0 0 0 0 -50 0 0 0 0 0 0 0 0 0 0 0 -350 0 0 0 -300 0 0 0 50',
  '275 250 250 50 50 100 50 0 0 0 0 250 0 50 100 0 0 0 0 100 0 0 0 100 0 250 -300 0 -50 0 0 -50 0 0 -200 -200 0 0 -300 -50 0 0 -200 0 0 0 0 0',
  '300 300 250 0 0 0 0 50 100 0 0 0 0 50 50 0 0 0 100 0 0 100 0 50 0 50 0 0 0 -300 0 -50 -50 0 -50 -100 -300 0 -100 -100 0 0 50 0 0 0 0 0',
  '200 200 250 50 50 50 50 50 50 0 0 0 0 50 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -250 0 0 0 -100 -100 -50 0 -300 -50 0 0 -100 100 0 0 0 0',
  '50 50 50 50 50 0 50 250 250 250 0 0 0 0 0 250 0 250 0 100 0 0 0 0 0 0 0 -50 -350 0 0 0 0 0 0 -200 0 0 -250 -300 0 -350 -300 0 0 0 0 0',
  '50 50 50 50 50 300 350 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -250 0 -250 50 0 -100 50 0 -250 -250 0 0 -250 -50 0 0 -250 250 0 0 0 0',
  '300 300 250 50 50 50 50 50 50 0 0 0 0 100 200 0 0 0 100 50 0 0 0 0 50 150 0 0 -50 -100 0 0 0 0 -300 -250 -50 -50 -150 -50 0 -50 -200 0 0 0 0 0',
  '50 50 50 250 250 0 0 0 0 0 150 150 50 0 0 0 0 0 0 0 0 0 0 50 0 0 0 0 -100 0 -400 0 0 0 0 0 0 0 -350 0 0 0 0 0 0 50 0 0',
  '250 250 250 0 0 0 0 0 0 0 0 0 0 50 250 0 0 0 250 50 0 0 0 150 0 0 0 0 0 0 0 0 0 0 -350 -100 0 0 0 0 0 0 -250 0 0 0 0 0',
  '0 0 0 0 0 -400 -350 0 0 0 0 0 0 0 -250 0 -150 0 -300 0 0 0 -250 0 0 0 0 300 0 -200 50 350 -250 -50 -50 -100 0 200 200 200 0 150 -50 50 0 0 0 -100',
  '0 0 0 0 0 0 0 -400 -250 0 0 0 0 0 0 -50 0 -50 0 0 0 -50 0 0 0 0 300 0 0 0 50 0 -100 0 -50 -50 0 100 0 150 0 200 -50 50 0 0 0 -50',
  '0 0 0 -400 -400 0 -100 0 0 -200 -350 -200 -200 -100 -300 -150 -250 0 -50 0 0 -350 -250 -50 0 0 0 0 0 0 0 0 300 150 0 0 0 -50 -150 -350 0 0 0 -250 0 -300 0 -150',
  '0 0 0 0 0 0 -25 0 0 0 0 0 0 0 -100 0 -50 0 0 -300 0 0 50 -100 0 0 -200 0 0 0 50 -250 250 -50 0 -100 150 0 -50 0 0 50 -50 100 0 0 0 0',
  '0 0 0 -100 -150 0 0 0 0 0 -200 -200 -50 0 0 0 0 0 0 0 -250 0 0 0 -400 0 50 50 0 50 0 0 0 0 0 -50 150 0 0 -50 0 200 -50 0 0 -100 0 -150',
  '0 0 0 0 0 -250 -300 0 0 0 0 0 0 0 -50 0 -50 0 -50 -50 0 0 -100 0 0 0 350 0 0 -250 0 0 -250 50 250 100 0 0 350 0 0 0 -50 100 0 0 0 0',
  '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -50 0 0 -50 0 0 50 0 0 0 -250 -100 300 250 0 -250 0 -200 0 0 50 -100 -50 -50 0 -50 -100 -100 0 0 0 0',
  '-50 -50 -100 -50 -50 0 0 0 -50 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -50 0 150 -50 0 50 -200 0 50 150 50 100 150 100 0 50 -100 0 0 0 0 -50',
  '-350 -350 -350 0 -100 -100 0 0 0 0 -200 0 -200 -100 -300 0 -250 0 -200 -50 -100 0 -250 -300 0 -350 -50 -50 0 0 0 250 0 50 0 350 0 0 350 -50 0 100 -100 0 0 50 50 -150',
  '-250 -250 -250 0 0 -100 0 0 0 -100 -150 0 -150 -150 -250 0 -250 0 -200 -100 -100 -200 -250 -250 0 -100 -100 -50 0 -100 -50 100 0 150 350 0 0 50 350 -100 0 150 -250 0 0 0 0 -150',
  '0 0 0 0 0 0 0 -100 -200 -100 0 0 0 -50 -100 0 0 0 0 -300 -50 0 0 -50 0 0 0 0 0 150 150 0 50 50 0 0 0 0 100 250 0 50 -50 -50 0 0 0 0',
  '0 0 0 -450 -300 0 0 0 0 0 -250 -350 -100 0 -50 0 0 0 0 0 0 0 0 -50 0 0 200 100 -50 0 0 0 -100 100 0 50 0 0 -50 100 0 300 -50 0 0 100 0 -50',
  '-400 -400 -400 -350 -350 0 -100 0 0 -100 -350 -350 -350 -350 -350 0 -250 0 -300 -100 -300 -250 -250 -150 -350 0 200 0 -150 -50 0 350 -50 150 350 350 100 -50 0 100 0 0 -250 -300 0 -250 0 -200',
  '0 0 0 0 0 0 0 -350 -350 -150 -100 -50 -50 -50 -200 -350 -50 -350 -50 -100 -50 -300 -50 -50 0 0 200 150 -350 0 -50 0 -50 100 -50 -100 250 100 100 0 0 100 -100 -100 0 0 0 -250',
  '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0',
  '-25 0 0 0 0 0 0 -200 -200 -150 0 0 0 -50 -50 0 0 0 0 0 0 -350 0 -50 0 0 150 200 0 50 200 0 -50 50 100 150 50 300 0 100 0 0 -200 -100 0 0 100 -100',
  '-450 -450 -450 0 0 0 0 0 0 -250 -100 0 0 -100 -200 0 -250 0 -200 50 -100 -300 -250 -200 0 -250 -50 100 0 -50 -50 -50 -100 -100 -100 -250 -50 -50 -250 -100 0 -200 0 0 0 0 150 -300',
  '0 0 0 0 0 175 175 0 0 0 0 0 0 0 0 0 350 -300 0 0 100 0 250 0 0 0 50 50 -250 100 0 100 -100 0 0 0 -50 0 -300 -100 0 -100 0 0 0 0 100 0',
  '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0',
  '0 0 0 0 0 0 0 0 0 0 -50 -150 250 0 0 0 0 0 0 0 0 0 0 0 50 0 0 0 -300 0 -100 0 0 0 50 0 0 100 -250 0 0 0 0 0 0 0 100 0',
  '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 50 0 0 0 0 0 0 100 150 100 0 100 0 50',
  '50 50 50 50 50 25 0 50 50 0 0 0 0 0 0 50 0 50 0 0 0 0 0 0 0 0 -100 -50 -150 0 -150 0 0 -50 -150 -150 0 -50 -200 -250 0 -100 -300 0 0 0 50 0'];
 const accord=[
  '91 91 91 65 65 65 0 65 0 65 65 65 65 91 91 0 65 0 91 91 91 65 65 91 65 91 0 0 -65 0 0 0 0 0 -65 -65 0 0 -65 0 0 -65 -65 0 -65 0 0 0',
  '91 91 91 65 65 65 0 65 0 65 65 65 65 91 91 0 65 0 91 91 91 65 65 91 65 91 0 0 -65 0 0 0 0 0 -65 -65 0 0 -65 0 0 -65 -65 0 -65 0 0 0',
  '91 91 91 65 65 0 0 0 0 65 65 65 65 91 65 0 65 0 65 91 91 65 65 91 65 91 0 0 -65 0 0 0 0 0 -65 -65 0 0 -65 0 0 -65 -65 0 -65 0 0 0',
  '65 65 65 91 91 65 0 65 0 65 91 91 65 65 65 0 65 0 65 65 65 65 65 65 91 0 0 0 -65 0 -65 0 0 0 -65 -65 0 -65 -65 -65 0 0 -65 0 -65 0 0 0',
  '65 65 65 91 91 0 0 0 0 65 91 91 65 65 65 0 65 0 0 65 65 65 65 65 91 0 0 0 -65 0 -65 0 0 0 -65 -65 0 -65 -65 -65 0 0 -65 0 -65 0 0 0',
  '65 65 0 65 0 91 91 0 0 0 65 65 65 65 0 0 91 0 0 0 65 0 91 65 0 0 -65 0 -65 0 0 -65 0 0 -65 -65 0 0 -65 0 0 0 -65 0 -65 0 0 0',
  '0 0 0 0 0 91 91 0 0 0 65 65 65 65 0 0 65 0 0 0 65 0 91 65 0 0 -65 0 -65 0 0 -65 0 0 -65 -65 0 0 -65 0 0 0 -65 0 -65 0 0 0',
  '65 65 0 65 0 0 0 91 91 91 65 0 65 65 0 65 0 91 65 65 65 91 0 65 0 0 0 -65 -65 0 0 0 0 0 0 -65 -65 0 -65 -65 0 -65 -65 -65 -65 0 0 0',
  '0 0 0 0 0 0 0 91 91 91 65 0 65 65 0 91 0 91 0 65 65 91 0 65 0 0 0 -65 -65 0 0 0 0 0 0 -65 -65 0 -65 -65 0 -65 -65 -65 -65 0 0 0',
  '65 65 65 65 65 0 0 91 91 91 0 0 91 0 0 0 0 91 0 0 0 65 0 65 0 0 0 0 -30 -30 0 0 0 0 -30 -30 0 -30 -30 0 0 -30 -65 -30 -65 65 0 0',
  '65 65 65 91 91 65 65 65 65 0 91 91 0 0 65 0 0 0 0 0 65 0 0 0 91 0 0 0 -30 -30 -30 0 -30 -30 -30 -30 -30 -65 -30 -30 0 -30 -65 0 -65 0 0 0',
  '65 65 65 91 91 65 65 0 0 0 91 91 0 0 0 0 0 0 0 0 0 0 0 65 91 0 0 0 -30 -30 -65 0 0 -30 -30 -30 0 -65 -65 -30 0 -30 -65 0 -65 0 0 0',
  '65 65 65 65 65 65 65 65 65 91 0 0 91 65 65 0 0 65 0 0 65 0 0 0 91 91 0 0 -30 -30 0 0 -30 -30 -30 -30 0 -30 -30 0 0 -30 -65 0 -65 65 0 0',
  '91 91 91 65 65 65 65 65 65 0 0 0 65 91 91 0 0 0 0 0 0 0 0 91 0 91 0 0 -30 -30 0 0 -30 -30 -30 -30 -30 -30 -65 -30 0 -30 -30 0 -65 0 0 0',
  '91 91 65 65 65 0 0 0 0 0 65 0 65 91 91 0 65 0 91 91 91 65 65 91 0 91 0 0 -30 -30 0 0 -30 -30 -65 -30 -30 -30 -65 -30 0 -30 -30 0 -65 0 0 0',
  '0 0 0 0 0 0 0 65 91 0 0 0 0 0 0 91 0 0 0 0 0 91 0 0 0 0 0 -65 -30 -30 0 0 0 -30 -30 -30 -30 -30 -30 -65 0 -30 -65 -30 -65 0 0 0',
  '65 65 65 65 65 91 65 0 0 0 0 0 0 0 65 0 91 0 0 0 0 0 0 0 0 0 0 0 -30 -30 0 0 -30 -30 -30 -30 -30 -30 -30 -30 0 -30 -65 65 -65 0 0 0',
  '0 0 0 0 0 0 0 91 91 91 0 0 65 0 0 0 0 91 0 0 0 65 0 0 0 0 0 -65 -30 -30 0 0 0 -30 -30 -30 -30 -30 -30 -65 0 -30 -65 -65 -65 0 0 0',
  '91 91 65 65 0 0 0 65 0 0 0 0 0 0 91 0 0 0 91 91 65 0 0 91 65 91 0 0 -30 -30 0 0 -30 -30 -30 -30 -30 -30 -65 -30 0 -30 -30 0 -65 0 0 0',
  '91 91 91 65 65 0 0 65 65 0 0 0 0 0 91 0 0 0 91 91 91 65 0 91 65 0 0 0 -30 -65 0 0 -30 -30 -30 -30 -65 -30 -30 -30 0 -30 -30 0 -65 0 65 0',
  '91 91 91 65 65 65 65 65 65 0 65 0 65 0 91 0 0 0 65 91 91 65 0 91 65 91 0 0 -30 -30 -65 0 -30 -30 -30 -30 -30 -30 -30 -30 0 -30 -30 0 -65 0 0 0',
  '65 65 65 65 65 0 0 91 91 65 0 0 0 0 65 91 0 65 0 65 65 91 0 0 65 0 0 0 -30 -30 0 0 -30 -30 -30 -30 -30 -30 -30 -30 0 -65 -65 -30 -65 0 0 0',
  '65 65 65 65 65 91 91 0 0 0 0 0 0 0 65 0 0 0 0 0 0 0 91 0 0 0 -65 0 -30 0 0 -65 0 -30 -30 -30 -30 -30 -30 -30 0 -30 -65 65 -65 0 0 0',
  '91 91 91 65 65 65 65 65 65 65 0 65 0 91 91 0 0 0 91 91 91 0 0 91 65 91 0 0 -30 -30 0 0 -30 -30 -30 -30 -30 -30 -30 -30 0 -30 -30 0 -65 0 0 0',
  '65 65 65 91 91 0 0 0 0 0 91 91 91 0 0 0 0 0 65 65 65 65 0 65 91 0 0 0 -30 -30 -65 0 -30 -30 -30 -30 -30 -30 -65 -30 0 -30 -30 0 -65 0 0 0',
  '91 91 91 0 0 0 0 0 0 0 0 0 91 91 91 0 0 0 91 0 91 0 0 91 0 91 0 0 -30 -30 0 0 0 -30 -65 -30 -30 -30 -30 -30 0 -30 -30 0 -65 0 0 0',
  '0 0 0 0 0 -65 -65 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -65 0 0 0 91 0 0 -65 0 91 -65 0 0 0 0 0 -30 0 0 -30 -65 0 -65 0 0 -65',
  '0 0 0 0 0 0 0 -65 -65 0 0 0 0 0 0 -65 0 -65 0 0 0 0 0 0 0 0 0 91 0 0 0 0 0 0 0 0 65 0 -30 0 0 65 -65 -65 -65 0 0 -65',
  '-65 -65 -65 -65 -65 -65 -65 -65 -65 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 0 0 91 -65 0 0 0 0 0 0 -65 -65 -65 -65 0 -65 -65 -65 -65 -65 0 -65',
  '0 0 0 0 0 0 0 0 0 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -65 -30 -30 0 -30 -30 -30 -65 0 -65 91 0 0 0 0 0 0 0 0 -65 0 0 0 -65 0 -65 0 0 -30',
  '0 0 0 -65 -65 0 0 0 0 0 -30 -65 0 0 0 0 0 0 0 0 -65 0 0 0 -65 0 0 0 0 0 91 0 0 0 0 0 0 0 -30 0 0 0 -65 0 -65 0 0 -65',
  '0 0 0 0 0 -65 -65 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -65 0 0 0 91 0 0 0 0 91 -65 0 0 0 0 0 65 0 0 0 -65 0 -65 0 0 -65',
  '0 0 0 0 0 0 0 0 0 0 -30 0 -30 -30 -30 0 -30 0 -30 -30 -30 -30 0 -30 -30 0 -65 0 0 0 0 -65 91 -65 0 0 0 0 -65 0 0 0 -65 -65 -65 0 0 -30',
  '0 0 0 0 0 0 0 0 0 0 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 0 0 0 0 0 0 -65 91 0 0 0 0 0 0 0 0 -65 0 -65 0 0 -30',
  '-65 -65 -65 -65 -65 -65 -65 0 0 -30 -30 -30 -30 -30 -65 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -65 0 0 0 0 0 0 0 0 91 91 0 0 91 0 0 0 -65 0 -65 0 0 -65',
  '-65 -65 -65 -65 -65 -65 -65 -65 -65 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 0 0 0 0 0 0 0 0 91 91 0 0 65 0 0 65 -65 0 -65 0 0 -65',
  '0 0 0 0 0 0 0 -65 -65 0 -30 0 0 -30 -30 -30 -30 -30 -30 -65 -30 -30 -30 -30 -30 -30 0 65 -65 0 0 0 0 0 0 0 91 0 -30 65 0 0 -65 0 -65 0 0 -65',
  '0 0 0 -65 -65 0 0 0 0 -30 -65 -65 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 0 0 -65 0 0 0 0 0 0 0 0 91 -30 0 0 0 -65 0 -65 0 0 -65',
  '-65 -65 -65 -65 -65 -65 -65 -65 -65 -30 -30 -65 -30 -65 -65 -30 -30 -30 -65 -30 -30 -30 -30 -30 -65 -30 -30 -30 -65 -65 -30 65 -65 0 91 65 -30 -30 91 -65 0 -65 -65 -65 -65 -65 0 -65',
  '0 0 0 -65 -65 0 0 -65 -65 0 -30 -30 0 -30 -30 -65 -30 -65 -30 -30 -30 -30 -30 -30 -30 -30 0 0 -65 0 0 0 0 0 0 0 65 0 -65 91 0 -30 -65 -65 -65 0 0 -65',
  '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 91 0 0 0 -65 0 0 0',
  '-65 -65 -65 0 0 0 0 -65 -65 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -30 -65 -30 -30 -30 -30 -30 65 -65 0 0 0 0 0 0 65 0 0 -65 -30 0 91 -65 -65 -65 0 0 -65',
  '-65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -30 -30 -65 -65 -65 -30 -30 -30 -65 -65 -30 -30 -30 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 0 -65 91 -65 -65 0 0 -65',
  '0 0 0 0 0 0 0 -65 -65 -30 0 0 0 0 0 -30 65 -65 0 0 0 -30 65 0 0 0 0 -65 -65 0 0 0 -65 0 0 0 0 0 -65 -65 0 -65 -65 91 -65 0 0 0',
  '-65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 -65 91 -65 -65 -65',
  '0 0 0 0 0 0 0 0 0 65 0 0 65 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -65 0 0 0 0 0 0 0 0 0 -65 0 0 0 0 0 -65 91 65 0',
  '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 65 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -65 65 91 0',
  '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -65 -65 -65 -30 -65 -65 -30 -30 -65 -65 -65 -65 -65 -65 0 -65 -65 0 -65 0 0 91'];
 // Ship destroyed, contract completed, contract failed, contract abandoned.
 const events=[
  '-3 8.59 -4.5 -6.75',
  '-3 8.4 -4.5 -6.75',
  '-3 8.96 -4.5 -6.75',
  '-3 12.23 -4.5 -6.75',
  '-3 12.51 -4.5 -6.75',
  '-3 11.57 -4.5 -6.75',
  '-3 11.57 -4.5 -6.75',
  '-3 11.57 -4.5 -6.75',
  '-3 11.57 -4.5 -6.75',
  '-3 13.25 -4.5 -6.75',
  '-2.78 14 -4.5 -6.75',
  '-3 13.81 -4.5 -6.75',
  '-3 13.44 -4.5 -6.75',
  '-3 12.32 -4.5 -6.75',
  '-2.8 14 -4.5 -6.75',
  '-3 12.79 -4.5 -6.75',
  '-2.74 14 -4.5 -6.75',
  '-3 12.69 -4.5 -6.75',
  '-3 12.04 -4.5 -6.75',
  '-3 12.51 -4.5 -6.75',
  '-3 13.44 -4.5 -6.75',
  '-2.93 14 -4.5 -6.75',
  '-2.83 14 -4.5 -6.75',
  '-3 11.95 -4.5 -6.75',
  '-3 13.07 -4.5 -6.75',
  '-3 11.01 -4.5 -6.75',
  '-2.56 14 -4.5 -6.75',
  '-2.89 14 -4.5 -6.75',
  '-1.19 14 -4.5 -6.75',
  '-2.73 14 -4.5 -6.75',
  '-2.45 14 -4.5 -6.75',
  '-2.91 14 -4.5 -6.75',
  '-2.69 14 -4.5 -6.75',
  '-3 13.81 -4.5 -6.75',
  '-1.8 14 -4.5 -6.75',
  '-1.8 14 -4.5 -6.75',
  '-2.89 14 -4.5 -6.75',
  '-2.61 14 -4.5 -6.75',
  '-0.6 14 -4.5 -6.75',
  '-1.82 14 -4.5 -6.75',
  '-3 14 -4.5 -6.75',
  '-2.97 14 -4.5 -6.75',
  '-0.84 14 -4.5 -6.75',
  '-3 13.07 -4.5 -6.75',
  '-3 2.8 -4.5 -6.75',
  '-2.87 14 -4.5 -6.75',
  '-3 11.57 -4.5 -6.75',
  '-2.49 14 -4.5 -6.75'];
 const run=game();
 assert.equal(names.length,48);
 assert.equal(run('JSON.stringify(factionLedgerNames)'),JSON.stringify(names));
 assert.equal(run('factionLedgerNames.every(name=>U.factions.includes(name))'),true);
 assert.equal(run('JSON.stringify(U.factions.filter(name=>!factionLedgerNames.includes(name)))'),'["Robots","Monkeys"]');
 let nonzero=0;
 names.forEach((name,i)=>{
  const row=sympathy[i].split(' ').map(Number),links=JSON.parse(run('JSON.stringify(factionRelations('+JSON.stringify(name)+'))'));
  assert.equal(row.length,48);assert.equal(row[i],0);
  names.forEach((other,j)=>{if(row[j])nonzero++;assert.equal(links[other]??0,row[j]/1000,name+' -> '+other)});
  assert.equal(run('JSON.stringify(factionLedgerNames.map(other=>factionAccord('+JSON.stringify(name)+',other)))'),JSON.stringify(accord[i].split(' ').map(Number)),name);
  assert.equal(run('JSON.stringify([0,1,2,3].map(kind=>factionEvent('+JSON.stringify(name)+',kind,null)))'),JSON.stringify(events[i].split(' ').map(Number)),name);
 });
 assert.equal(nonzero,889);
 assert.equal(run("names=>names.every((a,i)=>names.every((b,j)=>factionAccord(a,b)===factionAccord(b,a)))")(names),true);
 // The house records of older saves and unlisted crews keep their own rules.
 assert.equal(run("JSON.stringify(factionRelations('Liberty'))"),'{"Liberty Security Force":0.25,"Liberty Navy":0.25,"Liberty Police, Inc.":0.25,"Ageira Technologies":0.25}');
 assert.equal(run("factionRelations('Liberty Navy').Liberty"),.25);
 assert.equal(run("JSON.stringify(factionRelations('Robots'))"),'{}');
 assert.equal(run("factionEvent('Robots',0,-2)"),-2);
 assert.equal(run("factionAllies('Liberty Rogues').join()"),'Lane Hackers,Outcasts,Unioners');
 assert.equal(run("factionRivals('Zoners').join()"),'Nomads');
 // A ship destroyed moves the owner by its own figure and every sympathiser once.
 run(`p.rep={};world=[];let e=makeEnemy(forwardPoint(100));e.faction='Xenos';e.shield=0;e.health=1;hurt(e,10,10)`);
 assert.equal(run("p.rep.Xenos"),-45.84);
 assert.equal(run("p.rep['Liberty Navy']"),.38);
 assert.equal(run("p.reputationEvents[0].amount"),-.84);
});
test('legacy house reputation only applies to affiliated factions and snapshots before updates',()=>{const run=game();run(`p.rep={Liberty:40};changeReputation('Liberty',4)`);assert.equal(run(`factionStanding('Liberty Police, Inc.')`),41);assert.equal(run(`factionStanding('Zoners')`),0);assert.equal(run(`standing('Outcasts')`),-45);});
test('destroying a faction ship records reputation and loot once',()=>{const run=game();run(`p.rep={};let e=makeEnemy(forwardPoint(100));e.faction='Liberty Rogues';e.shield=0;e.health=1;hurt(e,10,10);let killed=p.kills,credits=p.credits,standingAfter=p.rep['Liberty Rogues'];hurt(e,10,10)`);assert.equal(run(`p.rep['Liberty Rogues']`),-46.8);assert.equal(run('p.kills===killed&&p.credits===credits'),true);});
test('cross-system contract reward belongs to the recorded employer',()=>{const run=game();run(`p.rep={};let def={title:'Courier',reward:100,system:p.system,employer:'Ageira Technologies',steps:[{kind:'scan',text:'Complete'}]};p.mission={source:'job',system:p.system,employer:def.employer,def,step:0,n:0};progressStage()`);assert.equal(run(`p.rep['Ageira Technologies']`),11.01);assert.equal(run('p.contracts'),1);assert.equal(run('p.mission'),null);});
test('abandonment penalizes the employer once and removes mission entities',()=>{const run=game();run(`p.rep={};p.mission={source:'job',employer:'Ageira Technologies'};add('beacon','Contract beacon',[0,0,0],{mission:true})`);assert.equal(run('abandonContract()'),true);assert.equal(run('abandonContract()'),false);assert.equal(run(`p.rep['Ageira Technologies']`),-6.75);assert.equal(run('world.some(e=>e.mission)'),false);});
test('broker payment raises standing to +60 and passes the increase to its partners',()=>{const run=game();run(`p.rep={'Liberty Rogues':-20,Outcasts:-45};p.credits=100000;p.system='Magellan';p.port='Freeport 4';mode='station';reconcileFaction('Liberty Rogues')`);assert.equal(run(`p.rep['Liberty Rogues']`),60);assert.equal(run('p.rep.Outcasts'),-17);assert.equal(run('p.credits'),20000);assert.equal(run(`reconcileFaction('Liberty Rogues')`),false);});
test('each berth settles disputes only for the factions its brokers speak for',()=>{
 // Ledger row numbers of the factions that take payment at each berth.
 const brokers={
  'Aberdeen Border Station':'4 20 24 47',
  'Ainu Depot':'26 31',
  'Akita Border Station':'6 10 16 19 20 22 29 32 43',
  'Alcatraz Depot':'34 35 38',
  'Alster Shipyard':'8 9 19 20 21 23 47',
  'Altona Station':'8 9 19 20 21 23 47',
  'Ames Research Station':'16 19 22 23 34 42 46 47',
  'Aomori Station':'16 22 43 47',
  'Arranmore Base':'37',
  'Atka Research Station':'13 22 28 38 46 47',
  'BPA Newgate':'4 10 11 12 20 23 24 47',
  'Baden-Baden':'8 9 10 12 15 17 19 20 21 47',
  'Baltimore Shipyard':'2 9 10 12 13 16 18 19 20 21 22 23 25 33 47',
  'Barrow Base':'42 46',
  'Battleship Asahi':'6 12 16 22 29',
  'Battleship Asama':'6 22 29 32',
  'Battleship Atchafalaya':'2 9 13 18 19 21 23 47',
  'Battleship Blackwater':'10 11 45 47',
  'Battleship Broadland':'4 10 12 13 21 47',
  'Battleship Fens':'4 10 11 12 18 20 24 47',
  'Battleship Koyukuk':'2 9 10 12 19 23 24 25 47',
  'Battleship Platte':'9 10 12 13 18 19 20 21 22 23 25 33 47',
  'Battleship Red River':'2 9 12 13 16 19 21 22 23 25 47',
  'Battleship Ridings':'4 10 11 12 18 20 24 47',
  'Battleship Suwa':'6 18 22',
  'Battleship Wager':'10 11 37 45 47',
  'Battleship Wetterstein':'8 9 19 20 21 23 47',
  'Bautzen Station':'8 15 17 47',
  'Beaumont Base':'33 35 38',
  'Birmingham Station':'4 10 11 12 20 23 24 45 47',
  'Bonn Station':'8 9 12 17 19 20 21 23 47',
  'Brandenburg Border Station':'8 9 12 15 17 19 20 21 23 47',
  'Briesen Mining Facility':'15 17 21 45',
  'Bruchsal Base':'27 33 39 41',
  'Buffalo Base':'33 35 38',
  'Cadiz Base':'28 39 46',
  'Cali Base':'31 38 46',
  'California Minor':'2 9 10 12 13 19 23 24 25 47',
  'Cambridge':'4 10 12 13 21 45 47',
  'Cambridge Research Station':'4 10 13 21 47',
  'Canterbury Station':'4 10 11 12 16 22 23 24 45 47',
  'Cardiff Mining Facility':'4 10 12 45 46 47',
  'Chugoku Gate Construction Site':'6 18 22',
  'Crete':'28',
  'Curacao':'10 12 20 23 47',
  'Darmstadt Depot':'36 39',
  'Dawson Base':'35 41 46',
  'Denver':'2 10 12 13 16 19 20 21 22 23 24 25 47',
  'Deshima Station':'6 16 19 20 22 23 29 32 47',
  'Detroit Munitions':'2 9 12 13 16 18 19 20 21 23 25 47',
  'Dortmund Station':'8 9 12 17 21 23 47',
  'Douglas Station':'10 11 12 15 21 46 47',
  'Durham Border Station':'4 10 11 12 16 20 22 24 47',
  'Elbich Mining Facility':'15 17 21 47',
  'Essen Station':'8 9 12 15 17 19 21 47',
  'Falkland Base':'45 46',
  'Fort Bush':'2 9 10 12 13 16 18 19 20 21 22 23 25 47',
  'Freeport 1':'10 11 12 15 21 28 39 46 47',
  'Freeport 10':'38 45 46 47',
  'Freeport 2':'9 19 20 21 23 35 41 42 46 47',
  'Freeport 4':'10 12 23 24 34 35 38 45 47',
  'Freeport 5':'28 39 46 47',
  'Freeport 6':'10 12 16 22 38 45 46 47',
  'Freeport 9':'28 39 46 47',
  'Freiburg Station':'8 9 10 12 15 17 19 20 21 47',
  'Freistadt Base':'10 12 15 39 45 47',
  'Freital Base':'39',
  'Fuchu Prison':'6 16 20 22 23 29 32',
  'Fulda Border Station':'8 9 15 16 17 21',
  'Gas Miner Naha':'9 16 21 22 33 38 43 46',
  'Gas Miner Ogashawa':'16 20 22 43 47',
  'Glasgow Outpost':'4 10 11 12 24 47',
  'Graves Station':'10 11',
  'Hamburg':'8 9 19 20 21 23 27 33 39 41 46 47',
  'Harris':'10 12 18 24 45',
  'Helgoland Station':'9 16 21 22 28 33 38 46',
  'Holman Outpost':'10 12 16 18 22 24 45',
  'Holstein':'8 15 21 22',
  'Honshu':'6 9 10 16 19 20 21 22 29 32 43 47',
  'Houston':'2 9 13 18 19 20 21 23 33 35 38 47',
  'Islay Base':'28 30 38',
  'Java Station':'18 45 46 47',
  'Junyo':'6 22 29 32',
  'Kabukicho Depot':'22 29 32',
  'Kagoshima Depot':'10 12 22 29',
  'Kansai Research Station':'6 9 10 16 22 43 47',
  'Kensington Shipping Platform':'4 10 11 12 22 23 24 45 47',
  'Kingston Border Station':'4 10 11 12 20 23 24 47',
  'Konstanz Border Station':'8 9 10 12 15 17 19 21 47',
  'Kreuzberg Depot':'27 33 36 39 41',
  'Kurile':'13 22 46 47',
  'Kyoto Base':'26',
  'Kyushu':'6 10 12 16 22 29',
  'LD-14':'4 10 11 24 47',
  'LPI Huntsville':'2 9 13 18 19 20 21 23 47',
  'LPI Sugarland':'2 9 13 18 19 20 21 23 33 35 38 47',
  'Leeds':'4 10 11 12 16 18 20 22 24 47',
  'Leiden Base':'22 31 32 34 35',
  'Leipzig Station':'8 15 17 47',
  'Leon Base':'28',
  'Liverpool Border Station':'4 10 11 12 20 24 47',
  'Los Angeles':'2 9 10 12 13 19 23 24 25 47',
  'Lubeck Border Station':'8 9 19 20 21 23 47',
  'Luxury Liner Fair Isle':'4 20 24 47',
  'Luxury Liner Laniakea':'16 20 22 28 32 43 47',
  'Mactan Base':'34 35 38',
  'Mainz Storage Facility':'8 9 15 16 17 21 22 27 33 39 41',
  'Malta':'38',
  'Manhattan':'2 9 10 12 13 16 18 19 20 21 22 23 25 33 35 38 47',
  'Mannheim Station':'8 9 17 21',
  'Montezuma Base':'34 35 38',
  'Nago Station':'12 16 22 47',
  'Nansei Research Complex':'6 10 12 16 22 29',
  'Narita Outpost':'6 10 12 16 19 20 21 22 23 29 32',
  'New Berlin':'8 9 12 15 17 19 20 21 23 33 36 39 41 47',
  'New London':'4 10 11 12 13 16 18 20 21 22 23 24 28 30 33 37 38 45 47',
  'New Tokyo':'6 10 12 16 18 19 20 21 22 23 29 32',
  'Newark Station':'2 9 10 12 13 14 16 18 19 20 21 22 23 25 47',
  'Nome Base':'42 46',
  'Norfolk Shipyard':'2 9 10 12 13 16 18 19 20 21 22 23 25 33 47',
  'Oder Shipyard':'8 9 12 15 17 19 21 23 47',
  'Ohashi Border Station':'6 16 20 22 23 29 32',
  'Osaka Storage Facility':'6 9 10 16 20 22 29 32 43 47',
  'Ouray Base':'42',
  'Pacifica Base':'19 35 41 46',
  'Padua Base':'31 32 34 35',
  'Perth Station':'4 20 24 47',
  'Pirna Border Station':'8 15 17 47',
  'Pittsburgh':'2 9 10 13 16 18 19 20 21 23 25 47',
  'Prison Station Mitchell':'',
  'Pueblo Station':'2 9 10 12 13 16 19 20 21 22 23 24 25',
  'Rochester Base':'2 9 33 35 38',
  'Ronneburg Base':'36 39 46',
  'Roppongi Station':'12 14 16 18 19 20 21 23 26 31',
  'Rugen Station':'10 15 21 46 47',
  'Ruiz Base':'38',
  'Ryuku Base':'',
  'San Diego Border Station':'2 9 10 12 13 23 24 25 47',
  'Sapporo Station':'6 18 22',
  'Sheffield Station':'4 10 11 12 20 23 24 25 45 47',
  'Shinagawa Station':'6 10 16 22',
  'Shinjuku Station':'6 22 29 32',
  'Shinkaku Station':'10 16 22 46',
  'Solarius Station':'15 47',
  'Southampton Shipyard':'4 10 11 12 13 16 18 20 21 22 23 24 33 45 47',
  'Sprague':'',
  'Stokes Mining Station':'4 10 11 12 16 18 22 24 47',
  'Stuttgart':'8 9 10 12 15 17 19 20 21 47',
  'Takase\'s Arch':'',
  'Tau-31 Construction Site':'11 18 45 47',
  'Thames Outpost':'4 10 11 24 47',
  'The Ring':'8 9 15 17 19 21 47',
  'Toledo':'',
  'Trafalgar Base':'28 30 33 37 38',
  'Trenton Outpost':'2 9 13 18 19 21 23 25',
  'Tripoli Shipyard':'28',
  'Tsushima Depot':'6 10 16 22',
  'Ulm Border Station':'8 9 10 12 15 17 19 20 21 47',
  'Vierlande Prison':'8 9 19 20 21 23',
  'Vogtland Base':'27 36 39',
  'Waterloo Station':'10 11 12 13 14 18 20 23 24 47',
  'West Point Military Academy':'2 10 12 13 16 18 19 22 23 25 47',
  'Willard Research Station':'2 10 12 13 23 24 25 47',
  'Yanagi Depot':'16 27 28 33 38 43 46',
  'Yokohama Shipyard':'6 10 12 16 18 19 20 22 23 29 32',
  'Yukawa Shipyard':'6 9 10 16 19 20 21 22 43'
 };
 const run=game();
 assert.equal(Object.keys(brokers).length,166);
 assert.equal(Object.values(brokers).reduce((n,row)=>n+(row?row.split(' ').length:0),0),1081);
 assert.equal(run('JSON.stringify(factionBrokerRows)'),JSON.stringify(brokers));
 assert.equal(run('Object.keys(factionBrokerRows).every(name=>systems.some(s=>(s.ports||[]).some(port=>port.name===name)))'),true);
 // Navies, the Vigil and the Choir are never for sale; five surveyed berths have no broker at all.
 assert.equal(run("JSON.stringify(factionLedgerNames.filter(name=>!Object.keys(factionBrokerRows).some(port=>brokerOffers(port).includes(name))))"),
  '["Liberty Navy","Liberty Security Force","Bretonia Armed Forces","Kusari Naval Forces","Rheinland Military","The Order","Nomads"]');
 assert.equal(run("Object.keys(factionBrokerRows).filter(port=>!brokerOffers(port).length).join()"),"Prison Station Mitchell,Ryuku Base,Sprague,Takase's Arch,Toledo");
 assert.equal(run("brokerOffers('Manhattan').join()"),'Liberty Police, Inc.,ALG Waste Disposal,Border World Exports,Gateway Shipping,Cryer Pharmaceuticals,Kishiro Technologies,Deep Space Engineering,Synth Foods,Orbital Spa and Cruise,Republican Shipping,Samura Industries,Universal Shipping,Ageira Technologies,Junkers,Liberty Rogues,Outcasts,Bounty Hunters Guild');
 assert.equal(run("brokerOffers('Order Anchorage').length+brokerOffers(null).length"),0);
 run(`p.rep={Corsairs:-60,'Liberty Rogues':-50};p.credits=120000;p.system='Magellan';p.port='Freeport 4';mode='station'`);
 assert.equal(run("reconcileFaction('Corsairs')"),false);
 assert.equal(run("p.credits===120000&&p.rep.Corsairs===-60"),true);
 assert.match(run('brokerBody()'),/Settled elsewhere: Corsairs/);
 assert.equal(run("reconcileFaction('Liberty Rogues')"),true);
 assert.equal(run("p.rep['Liberty Rogues']"),60);
 run("p.port='Toledo'");
 assert.match(run('brokerBody()'),/Nobody at this berth/);
 assert.equal(run("p.rep.Outcasts=-50,reconcileFaction('Outcasts')"),false);
});
test('neutral and friendly factions cease aggression but scripted opponents remain hostile',()=>{const run=game();run(`world=[];let e=makeEnemy([0,0,250]);e.faction='Liberty Rogues';e.fire=0;p.rep[e.faction]=0;updateFlight(.02)`);assert.equal(run('isHostile(e)'),false);assert.equal(run('bolts.length'),0);run(`p.rep[e.faction]=60;updateFlight(.02)`);assert.equal(run('isFriendly(e)'),true);assert.equal(run('bolts.length'),0);run(`e.mission=true;e.fire=0;updateFlight(.02)`);assert.equal(run('isHostile(e)'),true);assert.ok(run('bolts.length')>0);});
test('friendly ships defend against nearby hostiles without awarding player kill credit',()=>{const run=game();run(`world=[];let ally=makeEnemy([0,0,180]),foe=makeEnemy([0,0,300]);ally.faction='Liberty Police, Inc.';foe.faction='Liberty Rogues';p.rep[ally.faction]=60;p.rep[foe.faction]=-60;ally.yaw=0;ally.fire=0;foe.fire=100;let kills=p.kills,credits=p.credits;updateFlight(.02)`);assert.equal(run('npcOpponent(ally)===foe'),true);assert.equal(run('bolts.some(b=>b.source===ally.id&&b.victim===foe.id)'),true);run(`foe.shield=0;hurt(foe,10000,10000,'laser',false)`);assert.equal(run('p.kills===kills&&p.credits===credits'),true);assert.equal(run(`p.rep['Liberty Rogues']`),-60);});
test('routine civilian flights never fly for an outlaw port, so a new pilot is not fired on beside the launch berth',()=>{
 const run=game();
 // The starting system holds an outlaw base; its turn in the rota used to make "Freight convoy Six" a hostile.
 assert.ok(run("p.system==='New York'&&sys().ports.some(port=>initialHostileFactions.has(port.owner))&&initialHostileFactions.has(sys().ports[2].owner)"));
 assert.equal(run("world.filter(e=>e.kind==='traffic'&&e.personality==='merchant').length>0"),true);
 assert.equal(run("world.filter(e=>e.kind==='traffic'&&!e.mission&&(e.personality==='merchant'||e.patrol)&&isHostile(e)).map(e=>e.name+'/'+e.faction).join()"),'');
 assert.equal(run("civilianOperator(2)===sys().ports[3].owner&&[0,1,3].every(i=>civilianOperator(i)===sys().ports[i].owner)"),true);
 // Twenty seconds of the ordinary flight loop with no input: nothing has fired on the parked pilot.
 run("globalThis.before=p.shield+p.hull;globalThis.shots=0;for(let i=0;i<400;i++){updateFlight(.05);shots+=bolts.filter(b=>b.who!=='player'&&b.victim==null&&dist(b.pos,flight.pos)<60).length}");
 assert.equal(run('before-p.shield-p.hull<=0&&mode'),'flight',run('JSON.stringify([before,p.shield,p.hull,shots])'));
 // No system with a lawful port fields a routine merchant in an outlaw's colours.
 assert.equal(run(`systems.flatMap(s=>{p.system=s.name;p.port=null;spawnLocal();const lawful=(s.ports||[]).some(port=>!initialHostileFactions.has(port.owner));
  return lawful?world.filter(e=>e.kind==='traffic'&&/^(Freight convoy|Civilian flight) /.test(e.name)&&initialHostileFactions.has(e.faction)).map(e=>s.name+':'+e.name+'/'+e.faction):[]}).join()`),'');
});
test('hostile patrols attack and neutral ships retaliate only after player damage',()=>{const run=game();run(`world=[];let e=add('traffic','Patrol',[0,0,200],{faction:'Liberty Police, Inc.',r:8,pace:30,yaw:0});p.rep[e.faction]=-60;prepareNpc(e);e.yaw=Math.atan2(flight.pos[0]-e.pos[0],flight.pos[2]-e.pos[2]);e.fire=0;updateFlight(.02)`);assert.equal(run('isHostile(e)'),true);assert.ok(run('bolts.length')>0);run(`p.rep[e.faction]=0;e.aggressed=false;e.retaliating=false;hurt(e,1,1,'laser',false)`);assert.equal(run('isHostile(e)'),false);run(`hurt(e,1,1,'laser')`);assert.equal(run('isHostile(e)'),true);assert.equal(run('p.rep[e.faction]'),-8);});
test('hostile targeting and missile fallback ignore neutral faction ships',()=>{const run=game();run(`world=[];let neutral=makeEnemy([0,0,100]),hostile=makeEnemy([0,0,400]);neutral.faction='Zoners';hostile.faction='Liberty Rogues';p.rep[hostile.faction]=-60;focusId=neutral.id;let ammo=p.missiles;secondary()`);assert.equal(run('bolts[0].lock===hostile.id'),true);run('findTarget(true)');assert.equal(run('focusId===hostile.id'),true);});
test('settling an initial hostile faction works before a saved reputation entry exists',()=>{const run=game();run(`p.rep={};p.credits=200000;p.system='Magellan';p.port='Freeport 4';mode='station';const quote=reconciliationCost('Liberty Rogues')`);assert.equal(run(`reconcileFaction('Liberty Rogues')`),true);assert.equal(run(`factionStanding('Liberty Rogues')`),60);assert.equal(run('p.credits===200000-quote'),true);});
test('assassination counts only the marked target and pays only after delivery',()=>{const run=game();warrant(run,'assassinate');run(`let guard=world.find(e=>e.contractGuard);guard.shield=0;hurt(guard,10000);`);assert.equal(run('p.mission.step'),0);run(`let leader=world.find(e=>e.contractTarget);leader.shield=0;hurt(leader,10000)`);assert.equal(run('p.mission.step'),1);assert.equal(run('p.contracts'),0);assert.equal(run('world.some(e=>e.contractGuard)'),false);});
test('live custody recovers with a full commercial hold and the pilot is delivered only once',()=>{
 const run=game();warrant(run,'capture');run(`let leader=world.find(e=>e.contractTarget);leader.shield=0;hurt(leader,10000);
 const pod=world.find(e=>e.prisoner);p.cargo.Water=holdSize();const beams=beamShots.length;`);
 assert.equal(run('recoverPrisoner(pod)'),true);assert.equal(run('p.mission.step'),1);
 assert.ok(run('beamShots.length>beams&&p.mission.prisoner&&load()===holdSize()'));
 assert.equal(run('recoverPrisoner(pod)'),false);run('progressStage()');
 assert.ok(run('!p.mission&&load()===holdSize()&&p.contracts===1'));
});
test('save recovery preserves captured target and remaining life support',()=>{const run=game();warrant(run,'capture');run(`let leader=world.find(e=>e.contractTarget);leader.shield=0;hurt(leader,10000);updateContract(20);p=JSON.parse(JSON.stringify(p));buildStage(false)`);assert.equal(run('p.mission.remaining'),55);assert.equal(run('world.filter(e=>e.prisoner).length'),1);assert.equal(run('world.some(e=>e.contractTarget)'),false);run('buildStage(false)');assert.equal(run('world.filter(e=>e.prisoner).length'),1);assert.equal(run('p.mission.remaining'),55);});
test('warrant expiry fails once with no completion reward and cleans the encounter',()=>{const run=game();warrant(run,'assassinate');run(`let credits=p.credits;updateContract(151)`);assert.equal(run('p.mission'),null);assert.equal(run('world.some(e=>e.mission)'),false);assert.equal(run('p.credits===credits'),true);assert.equal(run(`p.rep['Liberty Police, Inc.']`),-4.5);run('updateContract(10)');assert.equal(run(`p.rep['Liberty Police, Inc.']`),-4.5);});
test('abandoning a prisoner delivery preserves commercial cargo',()=>{const run=game();warrant(run,'capture');run(`let leader=world.find(e=>e.contractTarget);leader.shield=0;hurt(leader,10000);recoverPrisoner(world.find(e=>e.prisoner));let aboard=load();abandonContract()`);assert.equal(run('load()===aboard'),true);assert.equal(run('p.mission'),null);});

test('leaving a live warrant search area fails the contract',()=>{const run=game();warrant(run,'capture');run(`arrive(sys().links[0])`);assert.equal(run('p.mission'),null);assert.equal(run('p.contracts'),0);});
test('contraband requires weapon destruction, persists partial progress and produces no sale cargo',()=>{const run=game();run(`world=[];p.mission={source:'job',system:p.system,step:0,n:0,def:{title:'Disposal',system:p.system,reward:100,steps:[{kind:'contraband',count:3,text:'Destroy caches'},{kind:'dock',targetName:'Home',text:'Return'}]}};buildStage(false);let pod=obj();flight.pos=pod.pos.slice();interact(pod)`);assert.equal(run('p.mission.n'),0);assert.equal(run('!!pod.dead'),false);run('damageContraband(pod,100);damageContraband(pod,100)');assert.equal(run('p.mission.n'),1);assert.equal(run('load()'),0);run('p=JSON.parse(JSON.stringify(p));buildStage(false)');assert.equal(run('world.filter(e=>e.contraband).length'),2);run('for(const e of [...world])if(e.contraband)damageContraband(e,100)');assert.equal(run('p.mission.step'),1);assert.equal(run('p.contracts'),0);});
test('contraband is hit by beam and projectile collision paths',()=>{for(const beam of [true,false]){const run=game();run(`world=[];p.mission={source:'job',system:p.system,step:0,n:0,def:{title:'Disposal',system:p.system,reward:100,steps:[{kind:'contraband',count:2,text:'Destroy'},{kind:'dock',text:'Return'}]}};buildStage(false);let pod=obj();flight.pos=[0,0,0];pod.pos=[0,0,50];`);run(beam?`fireBeam([0,0,0],[0,0,1],{range:100,damage:40,color:'#fff',beamLife:.2,beamWidth:.2},0)`:`launchBolt([0,0,0],[0,0,1000],{damage:40,ttl:1});updateFlight(.06)`);assert.equal(run('p.mission.n'),1);}});
test('multi-system chain routes outward and back and requires the exact employer berth',()=>{const run=game();run(`let home=p.system,port=world.find(e=>e.kind==='station').name,away=sys().links[0];p.mission={source:'job',system:away,employer:'Ageira Technologies',step:0,n:0,def:{title:'Interdiction',system:away,reward:2000,steps:[{kind:'scan',system:away,text:'Scan relay'},{kind:'kill',system:away,count:1,text:'Clear'},{kind:'dock',system:home,targetName:port,text:'Return'}]}};buildStage(false)`);assert.equal(run('obj().destination===away'),true);run('arrive(away);flight.pos=obj().pos.slice();interact(obj())');assert.equal(run('p.mission.step'),1);run(`let foe=obj();foe.shield=0;hurt(foe,10000)`);assert.equal(run('p.mission.system===home'),true);assert.equal(run('routeEnd===home'),true);run(`p=JSON.parse(JSON.stringify(p));buildStage(false);stationPage=()=>{};dockAt(world.find(e=>e.kind==='station'))`);assert.equal(run('p.contracts'),0);run(`arrive(home);let wrong=world.find(e=>['planet','station'].includes(e.kind)&&e.name!==port);dockAt(wrong)`);assert.equal(run('p.contracts'),0);run(`dockAt(world.find(e=>e.name===port))`);assert.equal(run('p.contracts'),1);assert.equal(run('p.mission'),null);});

test('generated multi-system contracts have reachable stages and valid return ports',()=>{const run=game();assert.equal(run(`systems.every(s=>{p.system=s.name;resetRegion();p.port=s.base;for(boardSeed=0;boardSeed<20;boardSeed++)for(const job of jobs()){for(const stage of job.steps){let ss=systemByName(stage.system);if(!ss||!systemPath(s.name,ss.name).length)return false;if(stage.kind==='dock'&&!ss.ports.some(port=>port.name===stage.targetName))return false}}return true})`),true);});
test('rank counts owned equipment once and retains earned milestones after spending',()=>{const run=game();run(`p.gunStock={0:2};p.mounts=[0,0];let before=pilotWorth();p.mounts=[0];let after=pilotWorth();p.credits=100000;let rank=pilotRank();p.credits=0`);assert.equal(run('before===after'),true);assert.equal(run('pilotRank()===rank'),true);assert.ok(run('rank')>1);run('p=JSON.parse(JSON.stringify(p))');assert.equal(run('pilotRank()===rank'),true);});
test('original shipyards use individual hull ranks independently of weapon class and seller standing',()=>{
 const run=game();
 const ranks=[1,4,13,24,30,1,2,1,6,8,4,10,13,10,20,22,20,4,13,26,4,20,30,10,8,28,32,2,13,4,16];
 assert.deepEqual(Array.from(run("U.ships.slice(0,31).map(ship=>marketRequirements('ship',ship).rank)")),ranks);
 assert.ok(run("Regions.outlets('ship',17).includes('Liverpool Border Station · Manchester')"));
 run(`p.slot='classic';p.chapter=0;beginStoryInterval();p.rank=29;p.system='Omicron Theta';p.port='Freeport 9';
  p.credits=100000;p.rep[portOwner(p.port)]=-35;let eagle=U.ships[4];selectedShip=4;mountViewer=()=>{};`);
 assert.ok(run("dealerStock('ship').includes(4)"));
 assert.match(run("marketRestriction('ship',eagle)"),/rank 30/);
 run('purchaseShip()');assert.equal(run('p.ship'),0);
 run('p.rank=30;purchaseShip()');assert.equal(run('p.ship'),4);
 assert.equal(run("marketRequirementText('ship',eagle)"),'Requires pilot rank 30');
 assert.equal(run("Regions.hullMarketRank(U.ships.find(s=>s.expansion))"),undefined);
});

test('forward gun counters charge the listed credit price including the Order quartermaster discounts',()=>{
 const run=game();
 run(`p=newPilot('free');mountViewer=()=>{};mode='station';p.system='Omicron Minor';p.port='Toledo';p.rank=40;
   const id=U.guns.findIndex(g=>g.registry==="Death's Hand Mk I");
   counter.type='gun';counter.stock='dealer';counter.selected.gun=id;
   const baseline=inventoryCounts()[id]||0,includes=dealerStock('gun').includes(id),body=counterBody('gun');
   p.credits=69;checkout('transact');const declined=p.credits===69&&(inventoryCounts()[id]||0)===baseline;
   p.credits=70;checkout('transact');const bought=p.credits===0&&inventoryCounts()[id]===baseline+1;
   counter.stock='hold';counter.selected.gun=id;checkout('sellware');`);
 assert.ok(run("includes&&body.includes('70 cr')&&declined&&bought"));
 assert.equal(run('p.credits'),42);
 assert.ok(run("inventoryCounts()[id]===baseline||(!inventoryCounts()[id]&&!baseline)"));
 const price=name=>run('U.guns.find(g=>g.registry==='+JSON.stringify(name)+').price');
 assert.equal(price('Justice Mk I'),500);assert.equal(price('Justice Mk II'),860);
 assert.equal(price('Stunpulse'),770);assert.equal(price('Reaper Mk II'),140);
 assert.equal(price('Wyrm Type 2'),120480);assert.equal(price('Justice Mk II Turret'),1830);
 assert.equal(price('Reaper Mk I Turret'),70);assert.equal(price('Salamanca Turret'),120480);
});

test('retail turret families preserve saved gun indices and their original counter clearances',()=>{
 const run=game();
 assert.equal(run("U.guns[213].name"),'Registry Light');
 assert.equal(run("U.guns[281].registry"),'Justice Mk II Turret');
 assert.equal(run("U.guns.filter(g=>g.workshop).length"),78);
 assert.equal(run("new Set(U.guns.filter(g=>g.workshop).map(g=>g.name)).size"),78);
 assert.ok(run("U.guns.filter(g=>g.workshop).every(g=>g.turret&&g.turnRate===Math.PI/2&&Regions.outlets('gun',U.guns.indexOf(g)).length)"));
 run(`let idx=U.guns.findIndex(g=>g.registry==='Justice Mk II Turret'),cupola=U.guns[idx];
  p.system='New York';p.port='Manhattan';mode='station';p.ship=7;p.credits=10000;p.rank=2;
  mountViewer=()=>{};const simOwner=portOwner(p.port);p.rep[simOwner]=-21;
  counter.type='gun';counter.stock='dealer';counter.selected.gun=idx;let wallet=p.credits;
  checkout('transact');`);
 assert.ok(run("wallet===p.credits&&!inventoryCounts()[idx]&&dealerStock('gun').includes(idx)"));
 run("p.rep[simOwner]=-20;checkout('transact');counter.stock='hold';counter.selected.gun=idx;checkout('fit','turret')");
 assert.ok(run("inventoryCounts()[idx]===1&&p.turretMounts.includes(idx)&&!(p.mounts||[p.gun]).includes(idx)&&p.credits===wallet-cupola.price"));
 assert.ok(run("Items.weapon(cupola).p.length>0&&Items.weapon(cupola).p.every(Number.isFinite)"));
 const earlier=run("GunMarkets.stock('Hamburg','Battleship Night Ferry').includes(U.guns.findIndex(g=>g.registry==='Adv. Starbeam Turret'))");
 const later=run("GunMarkets.stock('Omicron Minor','Battleship Night Ferry').includes(U.guns.findIndex(g=>g.registry==='Adv. Starbeam Turret'))");
 assert.equal(earlier,true);assert.equal(later,false);
});
test('retail launcher sales and ammunition follow separate rank, port and standing clearances',()=>{
 const run=game();run(`const stock=(sys,port)=>Regions.dealer(sys,port).secondaries.map(i=>U.secondaries[i].registry);
 let seeker=U.secondaries.findIndex(s=>s.registry==='Firestalker'),emp=U.secondaries.findIndex(s=>s.registry==='Neutralizer');
 p.slot='classic';p.chapter=0;beginStoryInterval();p.rank=30;p.system='Omicron Gamma';p.port='Crete';p.credits=120000;
 p.rep[portOwner(p.port)]=74;mode='station';p.secondary=seeker;p.missiles=0;let wallet=p.credits;
 mountViewer=()=>{};refreshStation=()=>{};equipAction('supply','missiles')`);
 assert.deepEqual(Array.from(run("stock('New York','Manhattan')")),['Javelin','Stalker','Eraser']);
 assert.ok(run("stock('Frankfurt','Bruchsal Base').includes('Sunslayer')&&!stock('Omicron Gamma','Crete').includes('Sunslayer')"));
 assert.deepEqual(Array.from(run(`stock('Tohoku',"Takase's Arch")`)),[]);
 assert.ok(run("stock('Tohoku','Ryuku Base').includes('Keystone')&&U.secondaries[12].registry==='Keystone'"));
 assert.ok(run('p.missiles===0&&p.credits===wallet'));
 assert.match(run("marketRestriction('launcher',U.secondaries[seeker])"),/standing 75/);
 run("p.rep[portOwner(p.port)]=75;equipAction('supply','missiles')");assert.equal(run('p.missiles'),4);
 run("p.secondary=emp;p.missiles=0;p.rep[portOwner(p.port)]=-10;equipAction('supply','missiles')");assert.equal(run('p.missiles'),4);
 assert.match(run("marketRestriction('launcher',U.secondaries[emp])"),/standing 0/);
 run(`p.port="Takase's Arch";p.system='Tohoku';equipAction('supply','missiles')`);assert.equal(run('p.missiles'),4);
});
test('a display model turns under one finger and zooms under a two-finger pinch',()=>{
 const run=game();
 run(`const box={setPointerCapture(){}},press=(type,pointerId,clientX,clientY)=>box['onpointer'+type]({pointerId,clientX,clientY,target:{},preventDefault(){}});
 bindViewerPointers(box);Object.assign(counter,{heading:0,tilt:0,zoom:1,spin:true});
 press('down',1,100,200);press('move',1,160,220);var turned={...counter};
 press('down',2,260,220);press('move',2,320,220);press('move',1,130,220);var spread={...counter};
 press('move',2,200,220);press('move',1,150,220);var closed={...counter};
 press('up',2,200,220);press('move',1,170,220);var after={...counter};
 press('up',1,170,220);press('move',1,400,400);var released={...counter};
 for(let i=0;i<40;i++){press('down',1,100,200);press('down',2,110,200);press('move',2,900,200);press('cancel',1,0,0);press('cancel',2,0,0)}`);
 assert.ok(run("!turned.spin&&Math.abs(turned.heading-.66)<1e-9&&Math.abs(turned.tilt-.18)<1e-9"),'one finger turns the model');
 assert.ok(run("spread.zoom>turned.zoom*1.5&&spread.heading===turned.heading&&spread.tilt===turned.tilt"),'spreading zooms in without turning');
 assert.ok(run("closed.zoom<spread.zoom*.5&&closed.zoom>=.65"),'closing zooms out to the near limit');
 assert.ok(run("after.zoom===closed.zoom&&Math.abs(after.heading-(closed.heading+.22))<1e-9"),'the remaining finger resumes turning from where it is');
 assert.ok(run("released.heading===after.heading&&counter.zoom===1.85"),'a lifted finger stops turning and zoom stays within limits');
});
test('an EMP rocket hits the shield from its rack, then leaves exposed armor largely intact',()=>{
 const run=game();run(`world=[];flight.pos=[0,0,0];flight.direction=V.basis();p.secondary=U.secondaries.findIndex(s=>s.registry==='Eraser');
 const targetShip=makeEnemy([0,0,150]);focusId=targetShip.id;targetShip.health=targetShip.maxHealth=500;targetShip.shield=100;targetShip.shieldType='graviton';
 const shoot=()=>{flight.missileCD=0;secondary();const shot=bolts.at(-1);for(let i=0;i<300&&shot.age<shot.ttl;i++)updateProjectile(shot,1/60);return shot};
 const shot=shoot(),shieldAfter=targetShip.shield,hullAfter=targetShip.health;
 const shieldBand=guidedBlastStrength(shot.pos,targetShip.pos,targetShip.r,p.secondary);
 targetShip.shield=0;const bare=shoot(),hullBand=guidedBlastStrength(bare.pos,targetShip.pos,guidedBlastHullRadius(targetShip),p.secondary);`);
 assert.equal(run('shot.missileKind'),'emp');assert.equal(run('flight.missileCD'),1);
 assert.ok(run('shieldBand>0&&hullAfter===500&&Math.abs(shieldAfter-Math.max(0,100-shot.shieldDamage*shieldBand))<.001'));
 assert.ok(run('hullBand>0&&Math.abs(targetShip.health-(500-bare.damage*hullBand))<.001&&eventsFX.some(f=>f.type==="emp")'));
 assert.equal(run("secondaryLockRange(U.secondaries.find(s=>s.registry==='Hornet'))"),3000);
});

test('market clearance checks rank and seller standing separately',()=>{const run=game();run(`let high=U.guns.find(g=>g.tier===10);p.credits=6500;p.rank=1;`);assert.match(run(`marketRestriction('gun',high)`),/Pilot rank/);run('p.rank=40');assert.match(run(`marketRestriction('gun',high)`),/standing 25/);run('p.rep[portOwner(p.port)]=25');assert.equal(run(`marketRestriction('gun',high)`),'');});
test('gun purchase mutation cannot bypass reputation restriction',()=>{const run=game();run(`mode='station';p.rank=40;p.credits=1000000;p.rep[portOwner(p.port)]=-35;counter.type='gun';counter.stock='dealer';counter.selected.gun=dealerStock('gun').find(i=>marketRequirements('gun',U.guns[i]).standing>-35);if(counter.selected.gun==null)throw Error('Missing restricted stock');let before=p.credits,owned=JSON.stringify(inventoryCounts());checkout('transact')`);assert.equal(run('p.credits===before'),true);assert.equal(run('JSON.stringify(inventoryCounts())===owned'),true);});
test('owned hardware and guns remain refittable after standing falls',()=>{const run=game();run(`mode='station';p.ship=4;p.rank=40;p.credits=1000000;p.rep[portOwner(p.port)]=50;unmountShield(hardwareSpec('shield').id);fitHardware('shield','positron-10');unmountShield('positron-10');p.rep[portOwner(p.port)]=-100;let before=p.credits;`);assert.equal(run(`fitHardware('shield','positron-10',true)`),true);assert.equal(run('p.credits===before'),true);assert.equal(run('refitBank(0,0)'),true);});
test('contract acceptance enforces rank and employer standing before departure',()=>{const run=game();run(`let job={title:'Restricted',rankRequired:40,employer:'Ageira Technologies',system:p.system,reward:1,steps:[{kind:'scan',text:'Scan'}]};let previousMode=mode;startMission('job',0,job)`);assert.equal(run('p.mission'),null);assert.equal(run('mode===previousMode'),true);run(`p.rank=40;p.rep['Ageira Technologies']=-1;startMission('job',0,job)`);assert.equal(run('p.mission'),null);run(`p.rep['Ageira Technologies']=0;startMission('job',0,job)`);assert.equal(run('p.mission.def.title'),'Restricted');});
test('every refreshed board includes a rank-one assignment',()=>{const run=game();assert.equal(run(`(()=>{p.port=sys().base;for(boardSeed=0;boardSeed<100;boardSeed++)if(!jobs().some(job=>job.rankRequired===1))return false;return true})()`),true);});
test('the launch soundtrack can play during projector ignition before the flight radio is active',()=>{
 const run=game();run(`mountViewer=()=>{};p=newPilot('free');spawnLocal();stationPage('concourse');launch();
 let scored;AudioDeck.tick=(dt,hints)=>{scored=hints};tickSoundtrack(1/60);`);
 assert.equal(run("mode==='approach'&&scored.mode==='cinematic'&&!scored.clearedBerth"),true);
});
