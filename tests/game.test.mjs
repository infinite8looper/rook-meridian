import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';

// Parse the shipped scripts once. Every pilot still gets its own browser globals and storage.
const html=fs.readFileSync('index.html','utf8');
const gameScripts=Array.from(html.matchAll(/<script src="([^"]+)"/g),([,path])=>{
 let code=fs.readFileSync(path,'utf8');
 if(path.endsWith('/input.js'))code=code.slice(0,code.indexOf('try{renderer=new SpaceRenderer'));
 return new vm.Script(code,{filename:path});
});

function game(withSaving=false,preferences=null){
 const nodes=new Map(),noop=()=>{},pen=new Proxy({},{get:()=>noop,set:()=>true});
 function node(){return {style:{setProperty:noop},classList:{add:noop,remove:noop,contains:()=>false},innerHTML:'',textContent:'',clientWidth:1280,clientHeight:800,width:1280,height:800,isConnected:true,addEventListener:noop,setAttribute:noop,appendChild:noop,querySelector:()=>node(),querySelectorAll:()=>[],getContext:()=>pen,remove:noop};}
 const document={baseURI:'http://localhost/',querySelector:s=>{if(!nodes.has(s))nodes.set(s,node());return nodes.get(s)},querySelectorAll:()=>[],getElementById:s=>document.querySelector('#'+s),documentElement:node(),body:node(),createElement:()=>node(),addEventListener:noop,hidden:false};
 const context=vm.createContext({console,URL,document,localStorage:{getItem:key=>key==='sirius.prefs.3'&&preferences?JSON.stringify(preferences):null,setItem:noop},navigator:{getGamepads:()=>[]},Image:class{complete=false},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,devicePixelRatio:1});
 for(const script of gameScripts)script.runInContext(context);
 const run=code=>vm.runInContext(code,context);
 run(`AudioDeck={setSystem(){},speak(){},cue(){},stopVoice(){},setVolume(){},setMusic(){},setVoice(){},setVoiceFallback(){},isSpeaking(){return false}};
 showHUD=()=>{};updateHUD=()=>{};notify=()=>{};${withSaving?"":"save=()=>{};"}
 p=newPilot('free');spawnLocal();enterFlight();
 renderer={cam:{eye:[0,5,-15],basis:V.basis(),fov:1.05},lens:[1,.6],canvas:{},project(q){return {x:.5+q[0]/2000,y:.5-q[1]/2000,z:q[2]+15}},cache:new Map(),begin(c){this.cam=c},mesh(){},beam(){},glow(){},card(){throw Error('World billboard used')},finish(){}};`);
 return run;
}
const finite='flight.pos.every(Number.isFinite)&&flight.vel.every(Number.isFinite)&&Number.isFinite(flight.speed)';
test('keyboard-only flight remains finite across 30/60/144 Hz',()=>{for(const hz of [30,60,144]){const run=game();run(`keys.add('KeyW');for(let i=0;i<${hz*10};i++)updateFlight(1/${hz});`);assert.equal(run(finite),true);assert.ok(run('flight.speed')>50);}});
test('every system can spawn and simulate',()=>{const run=game();assert.equal(run(`systems.every(s=>{p.system=s.name;p.mission=null;spawnLocal();for(let i=0;i<10;i++)updateFlight(1/120);return ${finite}})`),true);});
test('docking begins exactly at current position and camera, completes once',()=>{const run=game();run(`let port=world.find(e=>e.kind==='station');flight.pos=V.add(port.pos,[0,0,-fieldRange(port)+1]);flight.yaw=.2;flight.cam=[1,2,3];let initial=flight.pos.slice(),calls=0;stationTransition('dock',port,()=>{calls++;mode='station'});approachFrame(0);`);assert.ok(run('dist(initial,flight.pos)')<1e-10);assert.equal(run('renderer.cam.eye.join()'),'0,5,-15');run('for(let i=0;i<300;i++)approachFrame(1/60);finishApproach();');assert.equal(run('calls'),1);assert.equal(run('mode'),'station');assert.equal(run(finite),true);});
test('launch and skipped launch do not reposition at handoff',()=>{for(const skip of [true,false]){const run=game();run(`let port=world.find(e=>e.kind==='station');p.port=port.name;mode='station';radio={speaker:port.name,line:'Docking clearance granted.',time:8};let endpoint;stationTransition('launch',port,()=>{endpoint=flight.pos.slice();finishLaunch()});`);run(skip?'finishApproach()':'for(let i=0;i<240;i++)approachFrame(1/60)');assert.equal(run('mode'),'flight');assert.ok(run('dist(endpoint,flight.pos)')<1e-10);assert.equal(run('p.port'),null);assert.equal(run('radio'),null);assert.ok(run('V.dot(flight.direction[2],V.sub(flight.pos,port.pos))')>0);}});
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
test('artifact recovery requires space, persists, and produces a tractor beam',()=>{const run=game();run(`let artifact=world.find(e=>e.artifact);p.cargo.Water=holdSize();searchWreck(artifact)`);assert.equal(run('Object.keys(p.artifacts).length'),0);run(`p.cargo.Water=0;searchWreck(artifact)`);assert.equal(run('Object.keys(p.artifacts).length'),1);assert.equal(run('beamShots.filter(b=>b.tractor).length'),1);run(`searchWreck(artifact);spawnLocal()`);assert.equal(run('p.cargo[U.artifacts[0].name]'),1);assert.equal(run('world.some(e=>e.artifact===U.artifacts[0].id)'),false);});
test('partial wreck recovery retains remaining cargo across system reload',()=>{const run=game();run(`let wreck=world.find(e=>e.kind==='wreck'&&!e.artifact);let wreckKey=wreck.entry;p.cargo.Water=holdSize()-2;searchWreck(wreck)`);assert.equal(run('p.wreckCargo[wreck.entry]'),6);assert.equal(run('!!p.discovered[wreck.entry]'),false);run(`p.cargo={};spawnLocal();wreck=world.find(e=>e.entry===wreckKey);searchWreck(wreck)`);assert.equal(run('p.cargo.Cardamine'),6);assert.equal(run('p.discovered[wreck.entry]'),true);});
test('loose salvage creates a visible tractor effect only when recovered',()=>{const run=game();run(`world=[];let cargo=add('salvage','Water',flight.pos.slice(),{good:'Water',r:3});p.cargo.Water=holdSize();interact(cargo)`);assert.equal(run('beamShots.length'),0);run('p.cargo.Water=0;interact(cargo)');assert.equal(run('beamShots[0].tractor'),true);assert.equal(run('p.cargo.Water'),1);});
test('beam hits the nearest obstruction and cannot shoot through stations',()=>{const run=game();run(`world=[];let station=add('station','Occluder',[0,0,100],{r:20,scale:8.5});let enemy=makeEnemy([0,0,200]);let hp=enemy.health,shield=enemy.shield;let spec=U.guns.find(g=>g.beam);fireBeam([0,0,0],[0,0,1],spec,0)`);assert.equal(run('enemy.health===hp&&enemy.shield===shield'),true);assert.ok(Math.abs(run('beamShots[0].to[2]')-(100-2.22*8.5-3.1))<1e-6);run(`station.dead=true;fireBeam([0,0,0],[0,0,1],spec,0)`);assert.equal(run('enemy.shield<shield'),true);});
test('beam families differ and obey firing energy and cruise restrictions',()=>{const run=game();assert.equal(run('new Set(U.guns.filter(g=>g.beam).map(g=>g.kind)).size'),5);run(`p.gun=U.guns.findIndex(g=>g.beam);p.mounts=[p.gun];world=[];flight.energy=100;firePrimary()`);assert.equal(run('beamShots.length'),1);assert.ok(run('flight.energy')<100);run(`flight.gunTimers=[];flight.cruise=true;firePrimary()`);assert.equal(run('beamShots.length'),1);run(`flight.cruise=false;flight.energy=0;firePrimary()`);assert.equal(run('beamShots.length'),1);});

test('hardware upgrades require a compatible hull and charge once',()=>{const run=game();run(`mode='station';p.credits=50000;let initial=p.credits;`);assert.equal(run(`fitHardware('shield','positron-10')`),false);assert.equal(run('p.credits===initial'),true);assert.equal(run(`fitHardware('shield','positron-1')`),true);run('let after=p.credits');assert.equal(run(`fitHardware('shield','positron-1')`),true);assert.equal(run('p.credits===after'),true);assert.equal(run(`hardwareSpec('shield').technology`),'positron');});
test('shield technologies change shield damage without changing unshielded hull damage',()=>{const run=game();run(`p.hardware={shield:'graviton-1'};p.shield=90;p.hull=100;takeHit(10,'laser');let resisted=90-p.shield;p.hardware.shield='positron-1';p.shield=90;takeHit(10,'laser');let vulnerable=90-p.shield;`);assert.ok(run('vulnerable>resisted'));run(`p.shield=0;p.hull=100;takeHit(10,'laser');let first=100-p.hull;p.hardware.shield='graviton-1';p.shield=0;p.hull=100;takeHit(10,'laser');`);assert.ok(Math.abs(run('100-p.hull-first'))<1e-9);});
test('enemy shields use the same technology matrix',()=>{const run=game();run(`world=[];let a=makeEnemy([0,0,100]),b=makeEnemy([0,0,200]);a.shield=b.shield=100;a.shieldType='graviton';b.shieldType='positron';hurt(a,10,20,'laser');hurt(b,10,20,'laser');`);assert.equal(run('a.shield'),84);assert.equal(run('b.shield'),76);});
test('jettisoned cargo can be recovered without duplicating units',()=>{const run=game();run(`world=[];p.cargo.Water=2;let water=U.goods.findIndex(g=>g.name==='Water');jettison(water)`);assert.equal(run('p.cargo.Water'),1);assert.equal(run(`world.filter(e=>e.kind==='salvage').length`),1);run('collect()');assert.equal(run('p.cargo.Water'),2);run(`p.port='Newark Station'`);assert.equal(run('jettison(water)'),false);});
test('countermeasure hardware affects guidance only inside its coverage',()=>{const run=game();run(`bolts=[];launchBolt(forwardPoint(100),[0,0,0],{who:'enemy',track:1});launchBolt(forwardPoint(800),[0,0,0],{who:'enemy',track:1});useSupply('cm')`);assert.ok(run('bolts[0].decoy'));assert.equal(run('bolts[1].decoy'),undefined);run(`p.ship=4;p.hardware={countermeasure:'escort'};useSupply('cm')`);assert.ok(run('bolts[1].decoy'));assert.equal(run('bolts[0].track'),1);});
test('hostile docking is denied and broker settlement restores access',()=>{const run=game();run(`let port=world.find(e=>e.kind==='station');let owner=portOwner(port);p.rep[owner]=-60;maneuver('dock',port)`);assert.equal(run('flight.auto'),null);assert.equal(run('dockingAllowed(port)'),false);run(`mode='station';p.credits=10000;reconcileFaction(owner)`);assert.equal(run('p.rep[owner]'),0);assert.equal(run('p.credits'),5800);assert.equal(run('dockingAllowed(port)'),true);assert.equal(run('reconcileFaction(owner)'),false);});
test('legacy pilots suspend incompatible hardware without losing ownership',()=>{const run=game();run(`delete p.shipyardFittings;mode='station';p.ship=4;p.credits=100000;p.rank=40;p.rep[portOwner(p.port)]=50;fitHardware('shield','positron-10');p.ship=0`);assert.equal(run(`hardwareSpec('shield').id`),'balanced');assert.equal(run(`p.hardwareOwned.shield.includes('positron-10')`),true);run('p.ship=4');assert.equal(run(`hardwareSpec('shield').id`),'positron-10');});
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
test('hazard zones have valid systems and leave initial launch position safe',()=>{const run=game();assert.equal(run(`Object.keys(EnvironmentZones).every(name=>{p.system=name;spawnLocal();return systemByName(name)&&!environmentAt(flight.pos).labels.length&&world.filter(e=>e.kind==='hazard').every(e=>dist(e.pos,flight.pos)>e.trigger)})`),true);});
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
test('broker settlement affects rivals and preserves neutral direct result',()=>{const run=game();run(`p.rep={'Liberty Rogues':-20};p.credits=10000;p.port='Manhattan';mode='station';reconcileFaction('Liberty Rogues')`);assert.equal(run(`p.rep['Liberty Rogues']`),0);assert.equal(run('p.rep.Outcasts'),-38);assert.equal(run('p.credits'),7600);assert.equal(run(`reconcileFaction('Liberty Rogues')`),false);});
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
 run(`p.rep={Corsairs:-60,'Liberty Rogues':-50};p.credits=20000;p.port='Manhattan';mode='station'`);
 assert.equal(run("reconcileFaction('Corsairs')"),false);
 assert.equal(run("p.credits===20000&&p.rep.Corsairs===-60"),true);
 assert.match(run('brokerBody()'),/Settled elsewhere: Corsairs/);
 assert.equal(run("reconcileFaction('Liberty Rogues')"),true);
 assert.equal(run("p.rep['Liberty Rogues']"),0);
 run("p.port='Toledo'");
 assert.match(run('brokerBody()'),/Nobody at this berth/);
 assert.equal(run("p.rep.Outcasts=-50,reconcileFaction('Outcasts')"),false);
});
test('neutral and friendly factions cease aggression but scripted opponents remain hostile',()=>{const run=game();run(`world=[];let e=makeEnemy([0,0,250]);e.faction='Liberty Rogues';e.fire=0;p.rep[e.faction]=0;updateFlight(.02)`);assert.equal(run('isHostile(e)'),false);assert.equal(run('bolts.length'),0);run(`p.rep[e.faction]=60;updateFlight(.02)`);assert.equal(run('isFriendly(e)'),true);assert.equal(run('bolts.length'),0);run(`e.mission=true;e.fire=0;updateFlight(.02)`);assert.equal(run('isHostile(e)'),true);assert.ok(run('bolts.length')>0);});
test('friendly ships defend against nearby hostiles without awarding player kill credit',()=>{const run=game();run(`world=[];let ally=makeEnemy([0,0,180]),foe=makeEnemy([0,0,300]);ally.faction='Liberty Police, Inc.';foe.faction='Liberty Rogues';p.rep[ally.faction]=60;p.rep[foe.faction]=-60;ally.yaw=0;ally.fire=0;foe.fire=100;let kills=p.kills,credits=p.credits;updateFlight(.02)`);assert.equal(run('npcOpponent(ally)===foe'),true);assert.equal(run('bolts.some(b=>b.source===ally.id&&b.victim===foe.id)'),true);run(`foe.shield=0;hurt(foe,10000,10000,'laser',false)`);assert.equal(run('p.kills===kills&&p.credits===credits'),true);assert.equal(run(`p.rep['Liberty Rogues']`),-60);});
test('hostile patrols attack and neutral ships retaliate only after player damage',()=>{const run=game();run(`world=[];let e=add('traffic','Patrol',[0,0,200],{faction:'Liberty Police, Inc.',r:8,pace:30,yaw:0});p.rep[e.faction]=-60;prepareNpc(e);e.yaw=Math.atan2(flight.pos[0]-e.pos[0],flight.pos[2]-e.pos[2]);e.fire=0;updateFlight(.02)`);assert.equal(run('isHostile(e)'),true);assert.ok(run('bolts.length')>0);run(`p.rep[e.faction]=0;e.aggressed=false;e.retaliating=false;hurt(e,1,1,'laser',false)`);assert.equal(run('isHostile(e)'),false);run(`hurt(e,1,1,'laser')`);assert.equal(run('isHostile(e)'),true);assert.equal(run('p.rep[e.faction]'),-8);});
test('hostile targeting and missile fallback ignore neutral faction ships',()=>{const run=game();run(`world=[];let neutral=makeEnemy([0,0,100]),hostile=makeEnemy([0,0,400]);neutral.faction='Zoners';hostile.faction='Liberty Rogues';p.rep[hostile.faction]=-60;focusId=neutral.id;let ammo=p.missiles;secondary()`);assert.equal(run('bolts[0].lock===hostile.id'),true);run('findTarget(true)');assert.equal(run('focusId===hostile.id'),true);});
test('settling an initial hostile faction works before a saved reputation entry exists',()=>{const run=game();run(`p.rep={};p.credits=10000;p.port='Manhattan';mode='station'`);assert.equal(run(`reconcileFaction('Liberty Rogues')`),true);assert.equal(run(`factionStanding('Liberty Rogues')`),0);assert.equal(run('p.credits'),6475);});
function warrant(run,kind){run(`world=[];p.mission={source:'job',system:p.system,employer:'Liberty Police, Inc.',step:0,n:0,def:{title:'Warrant',system:p.system,reward:2500,targetFaction:'Liberty Rogues',steps:[{kind:'${kind}',timeLimit:150,text:'Warrant target'},{kind:'dock',targetName:'Return port',text:'Return for payment'}]}};buildStage(false);`)}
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
test('an EMP rocket hits the shield from its rack, then leaves exposed armor largely intact',()=>{
 const run=game();run(`world=[];flight.pos=[0,0,0];flight.direction=V.basis();p.secondary=U.secondaries.findIndex(s=>s.registry==='Eraser');
 const targetShip=makeEnemy([0,0,150]);focusId=targetShip.id;targetShip.health=targetShip.maxHealth=500;targetShip.shield=100;targetShip.shieldType='graviton';
 const shoot=()=>{flight.missileCD=0;secondary();const shot=bolts.at(-1);for(let i=0;i<300&&shot.age<shot.ttl;i++)updateProjectile(shot,1/60);return shot};
 const shot=shoot(),shieldAfter=targetShip.shield,hullAfter=targetShip.health;targetShip.shield=0;shoot();`);
 assert.equal(run('shot.missileKind'),'emp');assert.equal(run('flight.missileCD'),1);
 assert.ok(run('hullAfter===500&&Math.abs(shieldAfter-(100-shot.shieldDamage))<.001'));
 assert.ok(run('Math.abs(targetShip.health-(500-shot.damage))<.001&&eventsFX.some(f=>f.type==="emp")'));
 assert.equal(run("secondaryLockRange(U.secondaries.find(s=>s.registry==='Hornet'))"),3000);
});

test('market clearance checks rank and seller standing separately',()=>{const run=game();run(`let high=U.guns.find(g=>g.tier===10);p.credits=6500;p.rank=1;`);assert.match(run(`marketRestriction('gun',high)`),/Pilot rank/);run('p.rank=40');assert.match(run(`marketRestriction('gun',high)`),/standing 25/);run('p.rep[portOwner(p.port)]=25');assert.equal(run(`marketRestriction('gun',high)`),'');});
test('gun purchase mutation cannot bypass reputation restriction',()=>{const run=game();run(`mode='station';p.rank=40;p.credits=1000000;p.rep[portOwner(p.port)]=-35;counter.type='gun';counter.stock='dealer';counter.selected.gun=dealerStock('gun').find(i=>marketRequirements('gun',U.guns[i]).standing>-35);if(counter.selected.gun==null)throw Error('Missing restricted stock');let before=p.credits,owned=JSON.stringify(inventoryCounts());checkout('transact')`);assert.equal(run('p.credits===before'),true);assert.equal(run('JSON.stringify(inventoryCounts())===owned'),true);});
test('owned hardware and guns remain refittable after standing falls',()=>{const run=game();run(`mode='station';p.ship=4;p.rank=40;p.credits=1000000;p.rep[portOwner(p.port)]=50;fitHardware('shield','positron-10');p.hardware.shield='balanced';p.rep[portOwner(p.port)]=-100;let before=p.credits;`);assert.equal(run(`fitHardware('shield','positron-10')`),true);assert.equal(run('p.credits===before'),true);assert.equal(run('refitBank(0,0)'),true);});
test('contract acceptance enforces rank and employer standing before departure',()=>{const run=game();run(`let job={title:'Restricted',rankRequired:40,employer:'Ageira Technologies',system:p.system,reward:1,steps:[{kind:'scan',text:'Scan'}]};let previousMode=mode;startMission('job',0,job)`);assert.equal(run('p.mission'),null);assert.equal(run('mode===previousMode'),true);run(`p.rank=40;p.rep['Ageira Technologies']=-1;startMission('job',0,job)`);assert.equal(run('p.mission'),null);run(`p.rep['Ageira Technologies']=0;startMission('job',0,job)`);assert.equal(run('p.mission.def.title'),'Restricted');});
test('every refreshed board includes a rank-one assignment',()=>{const run=game();assert.equal(run(`(()=>{p.port=sys().base;for(boardSeed=0;boardSeed<100;boardSeed++)if(!jobs().some(job=>job.rankRequired===1))return false;return true})()`),true);});
test('the launch soundtrack can play during projector ignition before the flight radio is active',()=>{
 const run=game();run(`mountViewer=()=>{};p=newPilot('free');spawnLocal();stationPage('concourse');launch();
 let scored;AudioDeck.tick=(dt,hints)=>{scored=hints};tickSoundtrack(1/60);`);
 assert.equal(run("mode==='approach'&&scored.mode==='cinematic'&&!scored.clearedBerth"),true);
});

for(const campaign of ['classic','register'])test(campaign+' campaign completes every objective through runtime handlers',()=>{const run=game();
 // This walkthrough fast-forwards world and dialogue handlers without flying or
 // servicing the pilot. Separate flight tests exercise incoming fire and death.
 run(`mountViewer=()=>{};takeHit=()=>{};p=newPilot('${campaign}');let completedSteps=0,expectedRewards=0;stationPage=tab=>{mode='station';lastPortTab=tab;if(tab==='market'&&p.evacBookmark==='counter')showEvacuationRoom()};
for(let chapter=0;chapter<allStory().length;chapter++){
 if(p.slot==='classic'&&currentStoryWork()?.target!=null){p.credits+=Math.max(0,p.storyWork.target-pilotWorth());pilotRank()}
 const definition=allStory()[chapter];expectedRewards+=definition.reward;p.system=p.slot==='classic'&&chapter===1?'New York':p.slot==='classic'&&chapter===10?rescueOriginSystem():definition.system;p.port=null;p.loc=null;spawnLocal();enterFlight();if(p.slot==='classic'&&chapter===1)p.port='Manhattan';if(p.slot==='classic'&&chapter===4)p.port='Cambridge';if(p.slot==='classic'&&chapter===5)p.port='Battleship Wager';if(p.slot==='classic'&&chapter===6){p.port='Leeds';startMission('story',chapter);krellRoomAction('next');krellRoomAction('next');krellRoomAction('sign')}else if(p.slot==='classic'&&chapter===7){p.port='Shinagawa Station';showYardRoom();while(!p.mission){const key=yardLines('offer')[p.yardBookmark||0];yardRoomAction(({choice:'warn',offer:'sign'})[key]||'next')}}else{if(p.slot==='classic'&&chapter===12){p.port='Toledo';showEvacuationRoom();while(!p.mission)evacuationAction(evacuationLine('offer')==='hull'?'sign':'next')}else if(p.slot==='classic'&&chapter===11){p.port=ferryName;showLairRoom();while(!p.mission)lairAction(lairLine('offer')==='offer'?'sign':'next')}else if(p.slot==='classic'&&chapter===10){p.port=ferryName;showPresidentialRoom();while(!p.mission)presidentialAction(rescueLine('brief')==='offer'?'sign':'next')}else if(p.slot==='classic'&&chapter===9){p.port='Kyoto Base';showKesselRoom();while(!p.mission)kesselRoomAction(kesselCurrent('map')==='offer'?'sign':'next')}else if(p.slot==='classic'&&chapter===8){p.system='Chugoku';spawnLocal();p.port='Kyoto Base';showArchRoom();while(!p.mission){const key=archLines('map')[p.archBookmark||0];archRoomAction(key==='offer'?'sign':'next')}}else startMission('story',chapter)}if(p.slot==='classic'&&chapter===2){arrive('New York');dockAt(laneRoutePort('Manhattan'))}if(p.slot==='classic'&&chapter===3)dockAt(laneRoutePort('Manhattan'));
 let guard=0;
 while(p.mission||mode==='cine'||mode==='approach'){
  if(++guard>300)throw Error('Stalled '+chapter+' / '+step()?.kind+' in '+mode+' at hull '+p.hull);
  if(mode==='cine'){if(p.mission?.transferDeck)completedSteps++;advanceScene(true);continue}if(mode==='approach'){finishApproach();continue}
  if(mode==='station'&&flight.portRequest?.kind==='launch'){updatePortDeparture(.5);continue;}
  if(mode==='station'){if(evacuationRoom()&&p.mission?.index===12){
   const before=p.mission.step;showEvacuationRoom();while(p.mission?.step===before)evacuationAction(({terms:'keep',confirm:'secure'})[evacuationLine(evacuationRoom())]||'next');
   completedSteps++;continue;
  }if(lairRoom()&&p.mission?.index===11){
   const before=p.mission.step;showLairRoom();while(p.mission?.step===before)lairAction(({choose:'tape',sound:'sound'})[lairLine(lairRoom())]||'next');
   completedSteps++;continue;
  }if(presidentialRoom()&&p.mission?.index===10){
   const before=p.mission.step;showPresidentialRoom();while(p.mission?.step===before)presidentialAction(({choose:'ticket',alarm:'shutter'})[rescueLine(presidentialRoom())]||'next');
   completedSteps++;continue;
  }if(kesselRoom()&&p.mission?.index===9){
   const before=p.mission.step;showKesselRoom();while(p.mission?.step===before)kesselRoomAction(kesselCurrent(kesselRoom())==='read'?'yes':'next');
   completedSteps++;continue;
  }if(archRoom()&&p.mission?.index===8){
   const before=p.mission.step;showArchRoom();for(let i=0;i<35&&p.mission?.step===before;i++){const key=archLines(archRoom())[p.mission.archLine||0];const action=({choose:'handle',cedarMark:'photograph',cedarDesk:'galleryDoor',cedarRestraint:'release'})[key]||(key==='shut'&&p.mission.cedarVisit?'backLift':'next');archRoomAction(action)}
   if(!p.mission||p.mission.step!==before)completedSteps++;continue;
  }if(yardRoom()&&p.mission?.index===7){
   const before=p.mission.step;showYardRoom();
   for(let i=0;i<20&&p.mission?.step===before;i++){const key=yardLines(yardRoom())[p.mission.yardLine||0];yardRoomAction(key==='choiceEnd'?'lend':'next')}
   if(!p.mission||p.mission.step!==before)completedSteps++;continue;
  }if(krellRoom()&&p.mission?.index===6){
   const before=p.mission.step;showKrellRoom();
   for(let i=0;i<16&&p.mission?.step===before;i++){
    const key=krellLines(krellRoom())[p.mission.krellLine||0];krellRoomAction(({key:'call',word:'ink',choice:'names'})[key]||'next')
   }
   if(!p.mission||p.mission.step!==before)completedSteps++;continue;
  }if(bellRoom()){
   const before=p.mission.step;showBellRoom();
   while(bellRoom()){const key=bellLines(bellRoom())[p.mission.bellLine||0];bellRoomAction(key==='stop'?'print':'next')}
   if(!p.mission||p.mission.step!==before)completedSteps++;continue;
  }if(wagerRoom()){
   const before=p.mission.step;showWagerRoom();
   while(wagerRoom()){const key=wagerLines(wagerRoom())[p.mission.wagerLine||0];wagerRoomAction(key==='door'?'watch':key==='offer'?'sign':'next')}
   if(!p.mission||p.mission.step!==before)completedSteps++;continue;
  }if(expeditionRoom()){
   const before=p.mission.step;showExpeditionRoom();
   for(let i=0;i<60&&expeditionRoom();i++){
    const key=expeditionLines(expeditionRoom())[p.mission.quillLine||0];if(key==='panelCut')expeditionRoomAction('light');expeditionRoomAction(p.mission.wickVisit?(wickActions[key]?.[1]||'next'):p.mission.goldenVisit?.briefing?'depart':({shopRack:'receipt',offer:'join',empty:'paper',beacon:'shelf',fieldFootsteps:'walk',stone:p.mission.goldenVisit?'show':'next',panelCut:'trace',trenchLeave:'ramp',rackCall:'stow',rackRelease:'board'})[key]||'next');
   }
   if(!p.mission||p.mission.step!==before)completedSteps++;continue;
  }if(outlawRoom()){
   const before=p.mission.step;showOutlawRoom();
   for(let i=0;i<16&&outlawRoom();i++)outlawRoomAction(outlawRoom()==='tobin'&&p.mission.refugeLine===3?'tell':'next');
   if(p.mission?.greyhavenArrival?.counter)finishGreyhavenShop();
   if(!p.mission||p.mission.step!==before)completedSteps++;continue;
  }if(atBeckford()){
   showBeckford();const before=p.mission.step;
   for(let i=0;i<beckfordLines().length&&atBeckford();i++)beckfordAction('next');
   if(p.mission.step!==before)completedSteps++;continue;
  }if(atDeparturePad()){
   departureAction('open');let s=p.mission.departure,before=p.mission.step;
   for(let i=0;i<50&&atDeparturePad();i++){
    const last=s.line===departureDialogue(s).length-1;
    departureAction(s.room==='offer'?'join':!last?'next':s.room==='ledger'?'review':s.room==='officer'?'leave':s.room==='witness'&&!s.question?'buyer':'next');
   }
   if(p.mission.step!==before)completedSteps++;continue;
  }if(atCaptainTable()){
   captainAction('open');const before=p.mission.step;
   for(let i=0;i<12&&p.mission.step===before;i++)captainAction(p.mission.captainLine===5?'duty':'next');
   if(p.mission.step!==before)completedSteps++;continue;
  }if(atWillardMeeting()){
   warningAction('open');const atStep=p.mission.step,room=step().willardMeeting==='moon'?'moon':p.mission.warningRoom||'apron';
   for(let i=0,n=warningDialogue(room).length;i<n&&p.mission.step===atStep;i++)warningAction(p.mission.canteenPhase==='offer'?'accept':'next');
   if(p.mission.step!==atStep)completedSteps++;
   continue;
  }if(ashbyAtHearth()){
   ashbyAction('open');const a=p.mission.ashby,room=a.room,lines=ashbyDialogue(room);
   while(a.line<lines.length-1)ashbyAction('next');
   ashbyAction(({bar:'accept',pad:'faces',after:'follow',witness:'leave'})[room]);
   if(!ashbyAtHearth())completedSteps++;
   continue;
  }if(wardOnPad()&&!p.wardReply)answerWard('crew');launch(lastPortTab==='borderBrief');continue}
  if(!obj()&&(step()?.sphere&&(expeditionState().outerFlight||expeditionState().innerFlight)||expeditionLeg()==='rescueDeparture'&&expeditionState().vigilDeparture||
   ['yards','field','ice'].includes(expeditionLeg())&&(expeditionState().departure||expeditionState().glassContact||expeditionState().escapeCollar))){
   for(let t=0;t<900&&!obj();t++)updateFlight(.1);
  }
  const stage=step(),objective=obj();if(!stage)throw Error('Missing stage '+chapter);
  if(p.system!==p.mission.system){arrive(p.mission.system);continue}
  // Clear unrelated hostile traffic before fast-forwarding an authored encounter.
  for(const contact of world.filter(e=>!e.mission&&isHostile(e)))hurt(contact,1e5,1e5,'laser',false);
  if(!objective)throw Error('Missing objective '+chapter+' / '+stage.kind);
  const before=p.mission.step;
  if(stage.kind==='meet'){flight.pos=objective.pos.slice();for(let i=0;i<330&&step()?.kind==='meet';i++)updateLocalWorld(.1)}else if(stage.kind==='incident'){
   flight.pos=V.add(isarSite(),[-85,40,-200]);
   for(let i=0;i<1200&&step()?.kind==='incident';i++){
    if(p.mission.isar.phase==='lane'){
      const entry=obj();flight.pos=entry.pos.slice();interact(entry);while(transit)updateTransit(.1);continue;
    }
    if(p.mission.isar.phase==='combat'){
      const hostile=world.find(e=>e.isarFoe&&!e.dead);if(hostile)hurt(hostile,1e6);
    }
    updateLocalWorld(.1);
   }
   if(step()?.kind==='incident')throw Error('Isar operation stalled');
  }else if(stage.kind==='assault'){
   const center=patrolAnchor(stage);flight.pos=world.find(e=>e.searchFix).pos.slice();
   for(let i=0;i<650&&p.mission.assault.approach==='signal';i++)updateLocalWorld(.1);
   flight.pos=V.add(center,[0,300,-250]);
   for(let i=0;i<14400&&step()?.kind==='assault';i++){
    for(const e of world.filter(e=>Number.isInteger(e.depotSlot)&&!e.dead))hurt(e,10000);
    updateLocalWorld(1/60);
   }
   if(step()?.kind==='assault')throw Error('Torpedo run stalled');
  }else if(['sweep','relief','search','statement'].includes(stage.kind)){
    for(let i=0;i<500&&step().kind===stage.kind;i++){flight.pos=V.add(obj().pos,[35,25,-50]);updateLocalWorld(.1)}
  }else if(stage.kind==='rescue'){
   if(objective.rescue){flight.pos=V.add(objective.pos,[0,0,-450]);updateLocalWorld(.01)}
   else {objective.shield=0;hurt(objective,100000)}
  }else if(stage.kind==='hunt'){
   flight.pos=obj().pos.slice();for(let i=0;i<160&&p.mission.hunt.phase==='signal';i++)updateHunt(.1);
   let tagged=huntShip('freight0');for(let i=0;i<4000&&p.mission.hunt.phase==='trail';i++){moveHuntTraffic(tagged,.1);flight.pos=tagged.pos.slice();updateHunt(.1)}
   for(const e of world.filter(q=>q.huntRole?.startsWith('guard')))hurt(e,1e5);
   for(let i=0;i<300&&p.mission.hunt.phase==='screen';i++)updateHunt(.1);
   const ashby=huntShip('ashby');disruptNpcCruise(ashby);flyAshby(ashby,.1);hurt(ashby,1e5);
  }else if(stage.kind==='kill'){objective.shield=0;hurt(objective,100000)}
  else if(stage.kind==='crossing'){flight.pos=V.add(objective.pos,[0,0,-99]);flight.vel=[0,0,0];interact(objective);for(let i=0;i<1500&&step()?.kind==='crossing';i++){if(transit)updateTransit(.1);updateAshbyGate(.1);if(outboundAshby()?.outbound.leg<2&&!transit)break}}
  else if(stage.kind==='custody'){
   if(homeboundState()&&custodyState().phase==='inbound'){
    for(let i=0;i<360&&!homeboundState().spoken.includes('why');i++){updateRadio(1);updateCustodyEscort(1)}
   }
   if(surveyedCustody()){
    const ride=index=>{
     const entry=custodyLane(index,0),axis=V.unit(V.sub(getE(entry.mate).pos,entry.pos));
     flight.pos=V.sub(entry.pos,V.mul(axis,60));homeboundWing().pos=V.add(flight.pos,[45,0,0]);transitStart(entry);
     for(let i=0;i<1200&&(transit||index===0&&custodyState().phase!=='ambush');i++)updateFlight(.1);
    };
    ride(0);for(const q of world.filter(e=>e.custodyRole&&!e.custodyAlly))hurt(q,1e5);
    for(let i=0;i<100&&custodyState().phase==='ambush';i++)updateFlight(1);
    ride(1);
    for(let i=0;i<280&&step()?.kind==='custody';i++){updateRadio(1);updateCustodyEscort(1)}
   }else{
    flight.pos=V.add(custodyFort().pos,[0,160,0]);
   for(let i=0;i<20&&step().kind==='custody';i++)updateCustodyEscort(1);
   for(const foe of world.filter(e=>e.custodyRole&&!e.custodyAlly))hurt(foe,1e5);
   for(let i=0;i<32;i++)updateCustodyEscort(1);
   flight.pos=V.add(receivingShip().pos,[0,240,0]);
   for(let i=0;i<70&&step().kind==='custody';i++)updateCustodyEscort(1);
   }
  }
  else if(stage.kind==='witness'){
   flight.pos=V.add(witnessShip('lighter').pos,[-65,26,0]);
   for(let i=0;i<1200&&step()?.kind==='witness';i++)updateLocalWorld(.1);
  }
  else if(stage.bondedManifest){
   flight.pos=watchAxes().post;updateCustoms(26);updateCustoms(24);
   for(const spec of watchConvoy()){const contact=watchShip(spec.role);moveWatchCivilian(contact,65);flight.pos=contact.pos.slice();scanShip(contact)}
   updateCustoms(8);updateCustoms(8);const survey=watchShip('survey');survey.shield=0;
   hitSurveyDrive(survey,surveyDriveHull,V.basis(survey.yaw,survey.pitch)[2],false,true);
   for(let i=0;i<65;i++)updateCustoms(1);
   flight.pos=V.add(watchPort().pos,[0,100,100]);updateCustoms(.1);
   for(let i=0;i<70&&step().bondedManifest;i++){
    for(const enemy of world.filter(q=>q.watchRaider&&!q.dead))hurt(enemy,1e5);
    updateCustoms(1);
   }
  }
  else if(stage.kind==='scan'||stage.kind==='salvage'){flight.pos=objective.pos.slice();interact(objective)}
  else if(stage.kind==='dock'){if(stage.refugeRoom==='lantern'&&p.mission.outlaw?.ice){
   const guide=world.find(e=>e.lanternGuide==='kade');guide.pos=V.add(objective.pos,[0,0,2200]);
   for(let i=0;i<90&&!p.mission.outlaw.ice.berthOpen;i++){updateRadio(1);updateLanternClearance(1)}
  }flight.pos=objective.landingRing?navigationPoint(objective):V.add(objective.pos,[0,0,fieldRange(objective)-1]);interact(objective);for(let tick=0;tick<120*20&&mode==='flight'&&flight.dockingWait;tick++)updateFlight(1/120);if(mode==='approach')finishApproach()}
  else if(stage.bellFlight){
   for(let i=0;i<100&&step()===stage;i++){
    const s=bellState(),goal=bellObjective();updateRadio(1);
    if(goal?.oreFrame!==undefined){flight.pos=V.add(goal.pos,V.mul(goal.gateAxis,10));updateBell(1,V.sub(goal.pos,V.mul(goal.gateAxis,10)));continue}
    if(goal?.kind==='lane'){exitBellLane(goal);continue}
    if(bellCrossing(goal)){flight.pos=V.add(goal.pos,[0,45,0]);interact(goal);while(transit)updateTransit(.2);continue}
    if(goal)flight.pos=V.add(goal.pos,[0,70,0]);
    const transport=bellShip('quill');if(transport)transport.pos=V.add(flight.pos,[65,0,0]);
    if(['ambush','screen','battle'].includes(s.phase))for(const foe of bellFoes()){moveBell(foe,0);if(sensorVisible(foe))hurt(foe,1e5)}
    updateBell(1);
   }
   if(step()===stage)throw Error('Mine stalled '+stage.bellFlight+' / '+bellState().phase);
  }
  else if(stage.kind==='wagerRace'){
   flight.pos=wagerGrid();
   for(let tick=0;tick<150&&wagerState().phase==='grid';tick++){updateRadio(1);updateWagerRace(1)}
   updateWagerRace(34);if(page==='wagerStart')acceptWagerStart();
   for(let i=0;i<wagerGateCount;i++){
    const gate=wagerGate(i);wagerState().previous=V.sub(gate.pos,V.mul(gate.gateAxis,3));
    flight.pos=V.add(gate.pos,V.mul(gate.gateAxis,3));updateWagerRace(.04);
   }
   if(wagerState().payout){
    for(let tick=0;tick<180&&!wagerState().payout.clear;tick++){updateRadio(.5);updateWagerRace(.5)}
    dockAt(laneRoutePort('Battleship Wager'));
   }else updateWagerRace(14);
  }
  else if(stage.kind==='race'){flight.pos=objective.pos.slice();flight.vel=[0,0,0];flight.throttle=0;updateFlight(.01)}
  else if(stage.convoy&&(stage.kind==='escort'||stage.kind==='escape')){
    for(const foe of world.filter(e=>e.pursuer!==undefined&&!e.dead))hurt(foe,1e5);
    flight.pos=V.add(objective.pos,[0,30,-35]);maneuver('formation',objective);
    for(let tick=0;tick<6000&&p.mission?.step===before;tick++)updateFlight(1/60);
   }
  else if(stage.sphere){
   for(let i=0;i<800&&step()===stage;i++){
    const s=expeditionState();if(s.outerFlight)for(const e of expeditionShips())moveOuterActor(e,s,1);
    const goal=sphereObjective(),from=flight.pos.slice();if(!goal){updateSphereFlight(1);updateRadio(1);continue}flight.pos=goal.spherePart==='outerSphereGenerator'?V.add(goal.pos,[0,240,0]):goal.spherePart==='sphereGenerator'?V.add(goal.pos,[0,0,-210]):goal.pos.slice();
    if(expeditionState().phase==='cross')sweepSphereFlight(from);
    if(goal.spherePart&&goal.expeditionFoe)hurt(goal,1e5);
    updateSphereFlight(1);updateRadio(1);
   }
   if(step()===stage)throw Error('Sphere stalled '+expeditionLeg()+'/'+expeditionState().phase);
  }
  else if(stage.evac){
   for(let i=0;i<700&&step()===stage;i++){
    const s=expeditionState();if(s.ridgeFlight)for(const q of expeditionShips())moveRidgeShip(q,s,.5);if(s.gateSortie)for(const q of expeditionShips())moveSortieShip(q,s,.5);const goal=evacuationObjective();if(!goal)throw Error('Missing evacuation objective '+s.phase);
    flight.pos=goal.pos.slice();if(expeditionCrossing(goal)){interact(goal);while(transit)updateTransit(.2);continue}
    if(goal===evacBerth()){dockAt(goal);continue}
    if(goal.expeditionFoe&&s.phase!=='reinforcement')hurt(goal,1e5);
    const lighter=expeditionShip('lighter');if(lighter)moveEvacuationShip(lighter,1);
    updateEvacuationFlight(1);updateRadio(1);
   }
   if(step()===stage)throw Error('Evacuation stalled '+expeditionLeg()+'/'+expeditionState().phase);
  }
  else if(stage.lair){
   for(let i=0;i<320&&step()===stage;i++){
    const s=lairState(),goal=lairObjective();
    if(s.colonyRescue)for(const e of colonyFoes())moveColonyRescue(e,s,.5);
    if(!goal)throw Error('Lost lair objective '+s.leg+'/'+s.phase);
    flight.pos=goal.pos.slice();
    if(expeditionCrossing(goal)){interact(goal);while(transit)updateTransit(.2);continue}
    if(goal===cellBerth()){dockAt(goal);continue}
    if(s.colonyRescue&&goal.expeditionFoe&&isHostile(goal))hurt(goal,1e5);
    if(s.colonyRescue&&s.phase==='homeward')flight.pos=laneRoutePort('Toledo').landingRing.slice();
    if(goal.lairCell){interact(goal);continue}
    if(s.phase==='feeds')for(const e of lairFoes('feed').slice())hurt(e,1e5);
    if(s.phase==='relief')for(const e of expeditionHostiles().slice())hurt(e,1e5);
    updateLairFlight(1);updateRadio(1);
   }
   if(step()===stage)throw Error('Lair stalled '+expeditionLeg()+'/'+lairState().phase);
  }
  else if(stage.president){
   const flightLimit=['rescueFence','rescueEscape'].includes(stage.expedition)?600:320;
   for(let i=0;i<flightLimit&&step()?.expedition===stage.expedition;i++){
    const s=expeditionState(),goal=rescueObjective();
    if(!goal&&s.vigilDeparture&&s.phase==='start'){updateRescueFlight(1);updateRadio(1);continue}
    if(!goal)throw Error('No rescue objective '+s.leg+'/'+s.phase);
    flight.pos=goal.pos.slice();if(!s.prisonArrival&&!s.prisonEscape)for(const role of ['kade','ward'])expeditionShip(role).pos=flight.pos.slice();
    if(expeditionCrossing(goal)){interact(goal);while(transit)updateTransit(.2);continue}
    if(goal===rescueBerth()&&(!s.prisonArrival||s.phase==='berth')){dockAt(goal);continue}
    if(['scramble','ambush','prototypes','codes','blockade'].includes(s.phase))for(const q of expeditionHostiles().slice())if(!q.capital)hurt(q,1e5);
    if(s.phase==='codes'){flight.pos=rescueGateOffset([120,75,80]);expeditionShip('kade').pos=flight.pos.slice()}
    if(s.phase==='arrival'&&!s.prisonArrival)expeditionShip('kade').pos=prisonPosition().slice();
    if(s.phase==='blockade')for(const boat of expeditionShips().filter(e=>e.rescueBoat!==undefined)){boat.pos=rescueGateOffset([0,0,0]);moveRescueShip(boat,1)}
    if(s.prisonArrival||s.prisonEscape)for(const e of expeditionShips())moveRescueShip(e,1);
    if((s.phase==='fence'||s.vigilArray?.gateWatch)&&s.vigilArray&&chartedFrostline())for(const e of expeditionShips())if(e.rescueCapital||e.arrayEscort)moveRescueShip(e,1);
    updateRescueFlight(1);updateRadio(1);
   }
   if(step()?.expedition===stage.expedition)throw Error('Rescue stalled '+expeditionLeg()+'/'+expeditionState().phase);
  }
  else if(stage.kessel){
   for(let i=0;i<600&&step()===stage;i++){
    const s=expeditionState(),goal=kesselObjective();if(!goal)throw Error('Missing extraction objective '+s.leg+'/'+s.phase);
    flight.pos=goal.pos.slice();
    if(s.forgeSortie||s.tidalFlight){
     // The orders advance when the actual pilots reach their lights and docking slots.
     for(let quarter=0;quarter<4;quarter++)for(const escort of expeditionShips().filter(e=>!e.expeditionFoe))moveKesselShip(escort,.25);
    }else for(const role of ['marta','hasumi','otto']){const escort=expeditionShip(role);if(escort)escort.pos=flight.pos.slice()}
    if(s.veilDeparture){const scout=expeditionShip('serpent0');if(scout)moveKesselShip(scout,1)}
    if(kesselLane()){exitExpeditionLane(kesselLane());continue}
    if(expeditionCrossing(goal)){
     interact(goal);if(transit){while(transit)updateTransit(.2);continue}
    }
    if(goal===kesselBerth()&&(!s.tidalFlight||s.tidalFlight.landed)){dockAt(goal);continue}
    if(['screen','attack','reinforce'].includes(s.phase))for(const foe of expeditionHostiles().slice())if(!foe.kesselCapital)hurt(foe,1e5);
    updateKesselFlight(1);updateRadio(1);
   }
   if(step()===stage)throw Error('Extraction stalled '+expeditionLeg()+'/'+expeditionState().phase);
  }
  else if(stage.arch){
   for(let i=0;i<300&&step()===stage;i++){
    const s=expeditionState(),goal=archObjective();if(!goal)throw Error('Missing Arch objective '+s.phase);flight.pos=goal.pos.slice();
    if(s.archDeparture){
     const hole=archPortal();if(s.archDeparture.marked){flight.pos=V.add(hole.pos,[0,100,0]);expeditionShip('onda').pos=V.add(hole.pos,[100,0,0])}
     if(archDepartureReady()){interact(hole);while(transit)updateTransit(.2);continue}
     updateArchFlight(1);updateRadio(1);continue;
    }
    if(expeditionCrossing(goal)){interact(goal);while(transit)updateTransit(.2);continue}
    if(goal===archBerth()){dockAt(goal);continue}
    if(s.cedarEscort&&['regroup','open'].includes(s.phase))for(const e of expeditionShips().filter(e=>e.cedarPilot))e.pos=V.add(archPortal().pos,[20,10,50]);
    if(s.silverFlight?.battle&&s.phase==='ridge')moveArchShip(expeditionShip('onda'),1);
    if(s.phase==='patrol')for(const fighter of archActors('advance'))hurt(fighter,1e5);
    if(['siege','contact','rescue'].includes(s.phase))for(const e of expeditionHostiles().slice())if(s.phase!=='siege'||e.archFeed!==undefined)hurt(e,1e5);
    updateArchFlight(1);updateRadio(1);
   }
   if(step()===stage)throw Error('Arch stalled '+expeditionLeg()+'/'+expeditionState().phase);
  }
  else if(stage.yard){
   for(let i=0;i<900&&step()===stage;i++){
    const s=expeditionState(),goal=yardObjective();if(!goal)throw Error('Missing yard objective '+s.leg+'/'+s.phase);
    flight.pos=V.add(goal.pos,[0,65,0]);
    if(s.serpentFlight){
     const r=s.serpentFlight,onda=yardShip('onda'),hole=yardPortal(),entry=yardLane();
     if(entry){boardExpeditionLane(entry);exitExpeditionLane(entry);for(const e of expeditionShips())delete e.pendingLane}
     if(r.coupled&&!r.ondaOut)onda.pos=gridRing([serpentGateLine,7]).pos.slice();
     if(r.diverted&&!r.met)onda.pos=V.add(hole.pos,[0,0,8999]);
     if(r.holeMarked){flight.pos=hole.pos.slice();for(const e of expeditionShips())e.pos=V.add(hole.pos,[0,100,0])}
     if(serpentWingAtHole()){interact(hole);while(transit)updateTransit(.2);continue}
     updateYardFlight(1);updateRadio(1);continue;
    }
    if(s.spireArrival){
     const r=s.spireArrival;
     if(r.inbound)flight.pos=V.add(yardPort().pos,[0,0,1540]);
     if(r.permit&&r.heard.includes('spireLand')){dockAt(yardPort());continue}
     updateYardFlight(1);updateRadio(1);continue;
    }
    if(s.heronEscort){
     const r=s.heronEscort,heron=yardShip('heron'),hole=yardPortal();
     if(!r.siding)heron.pos=heronSidingExit.slice();
     else if(!r.contacts)yardShip('onda').pos=V.add(hole.pos,[0,0,17999]);
     else if(s.phase==='intercept')for(const e of expeditionHostiles())hurt(e,1e5);
     else if(r.fought)for(const e of expeditionShips())e.pos=V.add(hole.pos,[0,90,0]);
     if(s.phase==='open'){flight.pos=hole.pos.slice();interact(hole);while(transit)updateTransit(.2);continue}
     updateYardFlight(1);updateRadio(1);continue;
    }
    if(s.heartwaterFlight){
     const r=s.heartwaterFlight,heron=yardShip('heron');
     if(r.marked)yardShip('onda').pos=V.add(heron.pos,[0,90,-1700]);
     if(goal.yardWatch)signalYardWatch(goal);
     if(r.weapons){
      const guards=expeditionHostiles().filter(q=>q.yardScreen);
      if(guards.length>2)hurt(guards[0],1e5);
      const gun=expeditionHostiles().find(q=>q.yardBattery);if(gun)hurt(gun,1e5);
     }
     moveYardShip(heron,1);updateYardFlight(1);updateRadio(1);continue;
    }
    if(yardLane()){exitExpeditionLane(yardLane());continue}
    if(goal.yardWatch){focusId=goal.id;scanTarget();continue}
    if(expeditionCrossing(goal)){interact(goal);while(transit)updateTransit(.2);continue}
    if(['board','assault','intercept'].includes(s.phase))for(const e of expeditionHostiles())hurt(e,1e5);
    const heron=yardShip('heron');if(heron)moveYardShip(heron,1);
    updateYardFlight(1);updateRadio(1);
   }
   if(step()===stage)throw Error('Yard stalled '+expeditionLeg()+'/'+expeditionState().phase);
  }
  else if(stage.krell){
   // Each simulated relay advances the transports too. Cedar control waits
   // for Sunday Best's actual exit and the following pump-watch exchange.
   for(let i=0;i<(stage.expedition==='fleetRun'?750:stage.expedition==='iceRun'?480:180)&&step()===stage;i++){
    const s=expeditionState(),goal=krellObjective();if(!goal)throw Error('No objective in '+s.leg+'/'+s.phase);
    if(s.fieldDeparture){
     flight.pos=V.add(goal.pos,[0,50,0]);
     if(s.phase==='fleet'&&s.fieldDeparture.battle)for(const foe of expeditionHostiles().slice())hurt(foe,1e5);
     for(const craft of expeditionShips().filter(e=>!e.expeditionFoe))moveKrellShip(craft,1);
     if(s.phase==='open'&&s.fieldDeparture.jumpCleared){
      for(const role of ['quill','senet'])expeditionShip(role).pos=V.add(flight.pos,[0,50,0]);
      interact(goal);while(transit)updateTransit(.2);continue;
     }
     updateKrellFlight(1);updateRadio(1);continue;
    }
    if(s.hollowFlight||s.verdantApproach){
     const port=krellPort(),quill=expeditionShip('quill'),arrival=s.hollowFlight||s.verdantApproach;
     if(arrival.marked)flight.pos=berthFrame(port).exit.slice();
     if(arrival.landing&&quill){if(!quill.npcPort)quill.pos=berthFrame(port).exit.slice();moveKrellShip(quill,1)}
     updateKrellFlight(1);updateRadio(1);continue;
    }
    if(s.azureFlight){
     const r=s.azureFlight,wing=expeditionShip('kade');
     if(r.course&&!r.outer)wing.pos=V.add(expeditionPortal('hole','Tau-23').pos,[0,0,15001]);
     else if(r.outer&&!r.tides)flight.pos=vesperFix.slice();
     else if(r.tides&&s.route<2){const entry=azureEntry(s);boardExpeditionLane(entry);exitKrellLane(entry)}
     else if(r.tides)flight.pos=azureRing.slice();
     updateKrellFlight(1);updateRadio(1);continue;
    }
    if(krellLane()){
     const ring=krellLane();
     if(s.cedarFlight){
      boardExpeditionLane(ring);flight.pos=getE(ring.mate).pos.slice();
      for(const e of expeditionShips().filter(e=>e.pendingLane)){delete e.pendingLane;e.pos=V.add(flight.pos,[0,45,0])}
     }
     exitKrellLane(ring);continue;
    }
    if(s.examinerFlight&&['start','challenge'].includes(s.phase))for(const craft of expeditionShips())moveKrellShip(craft,1);
    flight.pos=V.add(goal.pos,[0,70,0]);
    for(const role of ['quill','senet']){
     const ship=expeditionShip(role);if(ship)ship.pos=s.phase==='rearguard'?s.exitFix.slice():V.add(flight.pos,[75,0,0]);
    }
    if(expeditionCrossing(goal)){interact(goal);while(transit)updateTransit(.2);continue}
    if(['agents','pit','blockade','fleet','rearguard'].includes(s.phase)){
     const foes=expeditionHostiles().filter(e=>s.phase!=='rearguard'||e.expeditionRole.startsWith('rearGun'));
     if(foes.length>(s.phase==='agents'?1:s.phase==='pit'?2:0))hurt(foes[0],1e5);
     if(s.withdraw)for(const foe of expeditionHostiles())moveKrellShip(foe,1);
    }
    updateKrellFlight(1);updateRadio(1);
   }
   if(step()===stage)throw Error('Krell stalled '+expeditionLeg()+'/'+expeditionState().phase);
  }
  else if(stage.expedition){
   // The Cambridge return includes the full radio exchange plus a 45 km escort to the hole.
   const flightSeconds=stage.expedition==='defectors'?600:260;
   for(let i=0;i<flightSeconds&&step()===stage;i++){
    const s=expeditionState(),goal=expeditionObjective();updateRadio(1);
    if(expeditionEntrance()){const entry=expeditionEntrance();boardExpeditionLane(entry);exitExpeditionLane(entry);continue}
    if(goal)flight.pos=V.add(goal.pos,[0,75,0]);
    if(expeditionShip('senet'))expeditionShip('senet').pos=V.add(flight.pos,[70,0,0]);
    if(expeditionCrossing(goal)){interact(goal);while(transit)updateTransit(.2);continue}
    if(['fight','battle'].includes(s.phase)||s.leg==='breakout')for(const e of expeditionHostiles())hurt(e,1e5);
    if(['guide','intercept','attack'].includes(s.phase))for(const q of expeditionShips().filter(e=>e.expeditionRole.startsWith('defector')))moveExpedition(q,1);
    updateExpedition(1);
   }
   if(step()===stage)throw Error('Expedition stalled '+JSON.stringify(expeditionState()));
  }
  else if(stage.wayfarer){
   for(let i=0;i<430&&step()===stage;i++){
    const s=outlawState();
    if(s.raid){
     if(s.engaged)for(const e of raidFoes())hurt(e,1e5);
     if(s.open){const gate=outlawObjective();flight.pos=navigationPoint(gate);interact(gate);while(transit)updateTransit(.1)}
     else for(let t=0;t<10&&step()===stage;t++)updateFlight(.1);
     continue;
    }
    if(s.ice){
     const u=s.ice,kade=outlawShip('kade'),gate=laneRoutePort('gate:New York');
     if(!u.muster)flight.pos=kade.pos.slice();
     else if(!u.sent)flight.pos=V.add(gate.pos,[1050,0,0]);
     else if(!u.hail)flight.pos=outlawShip('wing0').pos.slice();
     else if(u.joined)for(const foe of outlawGroup().filter(e=>e.outlawFoe))hurt(foe,1e5);
     if(u.hail){kade.pos=V.add(flight.pos,[50,0,-100]);outlawShip('cutter0').pos=V.add(flight.pos,[360,0,0])}
     updateRadio(1);updateOutlaw(1);continue;
    }
    if(s.collector){
     const kade=outlawShip('kade');if(kade&&!flight.auto&&!s.collector.cleared)maneuver('formation',kade);
     for(let t=0;t<10&&step()===stage;t++)updateFlight(.1);
     if(s.collector.cleared){const gate=outlawObjective();flight.pos=navigationPoint(gate);interact(gate);while(transit)updateTransit(.2)}
     continue;
    }
    updateRadio(1);
    if(s.leg==='hunters'&&!s.engaged)flight.pos=outlawFix();
    if(s.engaged&&s.cue>=3)for(const e of outlawGroup().filter(q=>q.outlawFoe))hurt(e,1e5);
    updateOutlaw(1);
    if(s.open){const gate=outlawObjective();flight.pos=V.add(gate.pos,[0,40,0]);interact(gate);while(transit)updateTransit(.2)}
   }
  }
  else if(stage.escapeFlight){
   for(let i=0;i<560&&step()===stage;i++){
    const s=escapeState();
    if(s.academyRun){
     if(['academy','relay'].includes(s.phase)&&!transit){
      const ring=escapeObjective();flight.pos=ring.pos.slice();if(!laneOffline(ring))transitStart(ring);
     }else if(s.phase==='dust')flight.pos=V.add(laneRoutePort('Beckford Research Station').pos,[0,300,0]);
     for(let t=0;t<10&&step()===stage;t++)updateFlight(.1);
     continue;
    }
    updateRadio(1);
    if(p.hearthSurvey)for(const e of escapeShips())if(!e.cordonWing)moveEscapeShip(e,1);
    updateEscapeFlight(1);const phase=escapeState().phase;
    if(phase==='rescue'&&escapeShip('flag'))hurt(escapeShip('flag'),1e6);
    if(!escapeState().academyRun&&['academy','relay'].includes(phase))exitEscapeLane(escapeObjective());
    if(phase==='dust')flight.pos=V.add(laneRoutePort('Beckford Research Station').pos,[0,300,0]);
   }
  }
  else if(stage.stationDefense){
   flight.pos=V.add(defenseStation().pos,[180,0,0]);
   for(let i=0;i<200&&step()===stage;i++){
    for(const e of defenseHostiles())hurt(e,1e5);
    updateDefense(1);
   }
  }
  else if(stage.kind==='returnPatrol'){
   flight.pos=returnPorts().fix;
   for(let i=0;i<260&&step()===stage;i++){
    if(sunwardFlight().shortcut&&sunwardFlight().phase==='report'){
     const moon=returnPorts().moon;flight.pos=V.add(moon.pos,[0,sunwardFlight().inner?4800:7900,0]);returnShip('kade').pos=flight.pos.slice();
    }
    if(sunwardFlight().phase==='combat')for(const e of returnFighters())hurt(e,1e5);
    updateRadio(1);updateSunwardFlight(1);
   }
  }else if(stage.kind==='cruiserRun'){
   for(let i=0;i<450&&step()===stage;i++){
    const lead=returnShip('cruiser0');flight.pos=V.add(lead.pos,[0,80,0]);
    for(const e of world.filter(q=>q.returnRole&&!q.dead))moveReturnActor(e,1);updateSunwardFlight(1);
   }
  }
  else if(stage.barrera){
   const entry=borderEntry();flight.pos=V.sub(entry.pos,[0,0,50]);transitStart(entry);updatePlayerLane(transit.duration);
   for(let i=0;i<90&&passageState().phase==='clearance';i++){updateRadio(1);updatePassage(1)}
   if(passageState().phase!=='meet')throw Error('Missing border-control clearance');
   for(let i=0;i<1500&&step()?.barrera;i++){
    const lead=passageShip('lead');flight.pos=V.add(lead.pos,[0,24,0]);
    for(const foe of world.filter(e=>e.passageFoe&&!e.dead))hurt(foe,1e5);
    for(const e of world.filter(e=>e.passageRole&&!e.dead))movePassageShip(e,.4);
    updateRadio(.4);updatePassage(.4);
   }
   if(step()?.barrera)throw Error('Convoy stalled '+passageState().phase);
  }
  else if(stage.kind==='escort'){for(const e of [...world])if(e.kind==='enemy'&&e.mission){e.shield=0;hurt(e,100000)}for(let tick=0;tick<1500&&p.mission?.step===before;tick++){flight.pos=objective.pos.slice();flight.vel=[0,0,0];flight.throttle=0;updateFlight(.1)}}
  else throw Error('Unhandled stage '+stage.kind);
  if(!p.mission||p.mission.step!==before)completedSteps++;
 }
 if(p.chapter!==chapter+1)throw Error('Wrong chapter increment '+chapter);
}
`);assert.equal(run('p.chapter'),13);assert.equal(run('p.mission'),null);assert.equal(run('completedSteps'),run('allStory().reduce((n,c)=>n+c.steps.length,0)'));assert.ok(run('p.credits>=expectedRewards'));});
test('named campaign carrier materializes and remains a real berth after mission completion and reload',()=>{const run=game();run(`stationPage=()=>{mode='station'};p.slot='classic';p.chapter=9;let def=allStory()[9];p.system=def.steps.at(-1).system;p.port=null;spawnLocal();p.mission={source:'story',index:9,kesselRevision:1,step:def.steps.length-1,n:0,system:p.system};buildStage(false);let carrier=obj();`);assert.equal(run('carrier.name'),'Battleship Night Ferry');assert.equal(run('carrier.carrier'),true);assert.equal(run('carrier.model'),37);assert.equal(run('portOwner(carrier)'), 'The Order');run(`flight.pos=V.add(carrier.pos,[0,0,fieldRange(carrier)-1]);interact(carrier);finishApproach();showKesselRoom();while(p.mission)kesselRoomAction('next');p=JSON.parse(JSON.stringify(p));spawnLocal(true)`);assert.equal(run('p.port'),'Battleship Night Ferry');assert.equal(run(`world.filter(e=>e.name==='Battleship Night Ferry').length`),1);assert.equal(run(`world.find(e=>e.name===p.port).carrier`),true);run('launch()');assert.equal(run('flight.sequence.port.name'),'Battleship Night Ferry');run(`p.port='Battleship Night Ferry'`);assert.equal(run(`dealerStock('ship').includes(30)`),true);});
test('missing named campaign destination cannot be satisfied by an unrelated station',()=>{const run=game();run(`p.slot='classic';let berth=allStory()[0].steps.findIndex(s=>s.kind==='dock');allStory()[0].steps[berth].targetName='Missing story berth';p.mission={source:'story',index:0,step:berth,n:0,system:p.system};buildStage(false);stationPage=()=>{};dockAt(world.find(e=>e.kind==='station'))`);assert.equal(run('objectiveId'),null);assert.equal(run('p.chapter'),0);assert.equal(run('p.mission.step===berth'),true);});
test('combat equipment salvage preserves weapon identity and excludes structures',()=>{const run=game();run(`world=[];p.credits=2e6;let e=makeEnemy([0,0,100]);e.gunIndex=U.guns.findIndex(g=>g.kind==='nomad');let pod=dropShipEquipment(e,0)`);assert.equal(run('pod.equipmentIndex===e.gunIndex'),true);assert.equal(run('dropShipEquipment(e,1)'),null);run('e.structure=true');assert.equal(run('dropShipEquipment(e,0)'),null);});
test('a destroyed ship leaves each kind of mounted gun by the pilot’s worth and the gun’s class',()=>{
 const run=game();
 assert.equal(run('weaponDropWorth.join()'),'0,5000,8000,11000,25396,52183,105206,211397,378331,646965,646965');
 // The 220 surveyed counter models by class: guns, then turrets.
 assert.equal(run("[false,true].map(turret=>[1,2,3,4,5,6,7,8,9].map(tier=>U.guns.filter(g=>GunMarkets.requirements(g)&&!!g.turret===turret&&g.tier===tier).length).join()).join(' ')"),'4,8,9,17,21,32,22,20,9 4,3,5,9,12,19,10,13,3');
 assert.equal(run("U.guns.find(g=>g.registry==='Heavy Flashpoint').tier"),8);
 run(`var first=U.guns.find(g=>g.tier===1&&!g.turret&&GunMarkets.requirements(g)),sixth=U.guns.find(g=>g.tier===6&&GunMarkets.requirements(g)),
  choir=U.guns.find(g=>g.kind==='nomad'&&!g.npcOnly),relic=U.guns.find(g=>g.kind==='prototype'),drone=U.guns.find(g=>g.npcOnly);`);
 const chance=(gun,carried,worth)=>run('weaponDropChance('+gun+','+carried+','+worth+')');
 assert.deepEqual([5000,9999,10000,14999,15000,5e6].map(worth=>chance('first',1,worth)),[0,0,.08,.08,.08,.08]);
 assert.deepEqual([9999,10000,14999,15000,5e6].map(worth=>chance('first',2,worth)),[0,.08,.08,.16,.16]);
 assert.equal(chance('first',5,5e6),.16);
 assert.deepEqual([210411,210412].map(worth=>chance('sixth',1,worth)),[0,.08]);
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
test('equipment recovery adds a physical copy once and emits a tractor tether',()=>{const run=game();run(`let index=U.guns.findIndex(g=>g.turret),pod=equipmentCanister(index,flight.pos);let beams=beamShots.length;interact(pod);interact(pod)`);assert.equal(run('p.gunStock[index]'),1);assert.equal(run('p.gunOwned.filter(i=>i===index).length'),1);assert.equal(run('beamShots.length'),1);assert.equal(run('p.cargo[U.guns[index].name]'),undefined);run('p=JSON.parse(JSON.stringify(p))');assert.equal(run('inventoryCounts()[index]'),1);});
test('jettison protects mounted equipment and permits recovery from the paused manifest',()=>{const run=game();run(`p.mounts=[0];p.gunStock={0:1};`);assert.equal(run('jettisonEquipment(0)'),false);run(`addEquipment(0);mode='menu';jettisonEquipment(0);let pod=world.find(e=>e.equipmentIndex===0);mode='flight';interact(pod)`);assert.equal(run('p.gunStock[0]'),2);assert.equal(run('p.mounts[0]'),0);assert.equal(run('pod.dead'),true);run(`p.port='Docked'`);assert.equal(run('jettisonEquipment(0)'),false);});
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
  // Launch from a ship moving at 50 m/s, then fly the round out at three frame rates.
  for(const hz of [30,60,144]){
   run(`world=[];bolts=[];flight.pos=[0,0,0];flight.direction=V.basis();flight.vel=[0,0,0];flight.missileCD=0;flight.cruise=false;flight.charge=0;
    p.secondary=U.secondaries.findIndex(s=>s.registry==='${registry}');p.missiles=2;
    var mark=makeEnemy([0,0,${range-20}]);focusId=mark.id;secondary();var shot=bolts.at(-1);shot.track=0;shot.pos=[0,5000,0];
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
 run("p.secondary=U.secondaries.findIndex(s=>s.registry==='Sunslayer');wide.pos=[0,0,2600]");assert.equal(run('missileReadiness(wide)'),'MISSILE READY');
 // The Silver Spire torpedo is not a surveyed model and keeps its own flight.
 assert.deepEqual(JSON.parse(run("(()=>{const s=U.secondaries.find(s=>s.registry==='Keystone');return JSON.stringify([s.muzzle===undefined,secondaryLockRange(s),secondaryRefire(s),secondarySpeed(s),s.tracking])})()")),[true,1150,1.4,165,.21]);
});
test('projectiles hit the nearest surface regardless of entity insertion order',()=>{for(const reverse of [false,true]){const run=game();run(`world=[];let far=makeEnemy([0,0,160]),near=makeEnemy([0,0,80]);far.r=near.r=8;far.shield=near.shield=0;far.health=near.health=100;if(${reverse})world.reverse();let shot={who:'player',pos:[0,0,0],vel:[0,0,1000],age:0,ttl:1,damage:10};updateProjectile(shot,.2)`);assert.equal(run('near.health'),90);assert.equal(run('far.health'),100);assert.ok(run('shot.pos[2]')<80);}});
test('solid scenery shields the player and NPC targets from enemy projectiles',()=>{for(const kind of ['station','planet','rock','wreck']){const run=game();run(`world=[];flight.pos=[0,0,200];let wall=add('${kind}','Cover',[0,0,70],{r:20,scale:8.5});let foe=makeEnemy([0,0,150]);foe.shield=0;foe.health=100;let hull=p.hull,shield=p.shield,shot={who:'enemy',victim:foe.id,pos:[0,0,0],vel:[0,0,1000],age:0,ttl:1,damage:50};updateProjectile(shot,.25)`);assert.equal(run('foe.health'),100);assert.equal(run('p.hull===hull&&p.shield===shield'),true);assert.ok(Math.abs(run('shot.pos[2]')-(kind==='station'?70-2.22*8.5-3.1:kind==='rock'?run('orientedMeshContact(asteroidMesh(wall),wall.pos,asteroidBasis(wall),wall.scale,[0,0,0],[0,0,1]).distance'):50))<1e-6);}});
test('projectile sweeps skip the firing ship but strike intervening traffic',()=>{const run=game();run(`world=[];flight.pos=[0,0,300];let source=makeEnemy([0,0,0]),other=makeEnemy([0,0,80]),victim=makeEnemy([0,0,180]);source.r=other.r=victim.r=8;source.shield=other.shield=victim.shield=0;source.health=other.health=victim.health=100;let shot={who:'enemy',source:source.id,victim:victim.id,pos:[0,0,0],vel:[0,0,1000],age:0,ttl:1,damage:10};updateProjectile(shot,.2)`);assert.equal(run('source.health'),100);assert.equal(run('other.health'),90);assert.equal(run('victim.health'),100);});
test('projectiles do not travel beyond their remaining lifetime',()=>{const run=game();run(`world=[];let distant=makeEnemy([0,0,150]);distant.r=5;distant.shield=0;distant.health=100;let shot={who:'player',pos:[0,0,0],vel:[0,0,1000],age:.95,ttl:1,damage:50};updateProjectile(shot,.2)`);assert.equal(run('distant.health'),100);assert.ok(Math.abs(run('shot.pos[2]')-50)<1e-9);assert.equal(run('shot.age'),1);});
test('player projectile cover ordering agrees with beam cover ordering',()=>{const run=game();run(`world=[];let foe=makeEnemy([0,0,160]);foe.r=8;foe.shield=0;foe.health=100;add('station','Cover',[0,0,70],{r:20,scale:8.5});let shot={who:'player',pos:[0,0,0],vel:[0,0,1000],age:0,ttl:1,damage:50};updateProjectile(shot,.2);fireBeam([0,0,0],[0,0,1],{range:200,damage:50,beamLife:.2,beamWidth:.2,color:'#fff'},0)`);assert.equal(run('foe.health'),100);assert.equal(run('shot.pos[2]'),run('beamShots[0].to[2]'));});
test('gun and turret toggles are independent and persist through system rebuilds',()=>{const run=game();run(`p.ship=7;p.turretMounts=[U.guns.findIndex(g=>g.turret)];keyFlight('Digit1',{shiftKey:true})`);assert.equal(run(`weaponEnabled('t0')`),false);assert.equal(run(`weaponEnabled('0')`),true);run(`p=JSON.parse(JSON.stringify(p));spawnLocal();enterFlight()`);assert.equal(run(`weaponEnabled('t0')`),false);assert.equal(run(`weaponEnabled('0')`),true);run(`keyFlight('Digit1',{shiftKey:false})`);assert.equal(run(`weaponEnabled('0')`),false);});
test('standby bank consumes no energy and arm-all restores firing',()=>{const run=game();run(`world=[];setWeaponBank(false);let energy=flight.energy;firePrimary()`);assert.equal(run('bolts.length+beamShots.length'),0);assert.equal(run('flight.energy===energy'),true);run('setWeaponBank(true);firePrimary()');assert.ok(run('bolts.length+beamShots.length')>0);assert.ok(run('flight.energy<energy'));});
test('weapon HUD exposes actual mounted state and rejects nonexistent slots',()=>{const run=game();run(`p.ship=7;p.turretMounts=[U.guns.findIndex(g=>g.turret)];flight.weaponPanel=true;toggleWeapon('t0');let html=weaponBankHTML(),state=JSON.stringify(p.weaponStandby)`);assert.ok(run(`html.includes('weapon:t0')&&html.includes('Shift+1')&&html.includes('STANDBY')`));assert.equal(run(`toggleWeapon('t99')`),false);assert.equal(run('JSON.stringify(p.weaponStandby)===state'),true);run(`mode='station'`);assert.equal(run(`toggleWeapon('0')`),false);});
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


test('missiles follow physical countermeasures and lose guidance when the lure expires',()=>{const run=game();run(`world=[];flight.pos=[0,0,0];flight.direction=V.basis();let e=makeEnemy([0,0,200]);launchBolt([0,0,100],[0,0,100],{track:2,lock:e.id,speed:100,ttl:8});let lure=deployCountermeasure(e);guideMissile(bolts[0],.1);`);assert.equal(run('bolts[0].decoy'),run('lure.id'));assert.equal(run('sensorVisible(lure)'),false);run('updateCountermeasure(lure,4.1);guideMissile(bolts[0],.1)');assert.equal(run('bolts[0].track'),0);});
test('NPC countermeasures have finite stock and cooldown and ignore missiles aimed elsewhere',()=>{const run=game();run(`world=[];let e=makeEnemy([0,0,200]),other=makeEnemy([100,0,200]);launchBolt([0,0,150],[0,0,100],{track:2,lock:other.id});updateNpcCountermeasures(e,.1);`);assert.equal(run('e.cmStock'),3);assert.equal(run('world.some(e=>e.kind==="decoy")'),false);run(`bolts=[];for(let i=0;i<4;i++){launchBolt([0,0,150],[0,0,100],{track:2,lock:e.id});updateNpcCountermeasures(e,5)}`);assert.equal(run('e.cmStock'),0);assert.equal(run('world.filter(e=>e.kind==="decoy").length'),3);assert.equal(run('bolts[3].decoy'),undefined);});
test('missile impact consumes its lure without damaging the defended ship',()=>{const run=game();run(`world=[];flight.pos=[0,0,-1000];let e=makeEnemy([0,0,200]);e.yaw=0;let lure=deployCountermeasure(e),health=e.health;launchBolt([0,0,150],[0,0,100],{track:1,lock:e.id,decoy:lure.id,ttl:5,speed:100});updateProjectile(bolts[0],.5);`);assert.equal(run('lure.dead'),true);assert.equal(run('bolts[0].age===bolts[0].ttl'),true);assert.equal(run('e.health'),run('health'));});

test('repair stores follow hull capacity and partial purchases cost only delivered units',()=>{const run=game();assert.equal(run('U.ships[0].repairCapacity'),10);assert.equal(run('U.ships[26].repairCapacity'),71);assert.equal(run('U.ships.every(s=>Number.isInteger(s.repairCapacity)&&s.repairCapacity>0)'),true);run(`mountViewer=()=>{};p.port=world[0].name;p.bots=9;p.credits=1000;let worth=pilotWorth();equipAction('supply','bots')`);assert.equal(run('p.bots'),10);assert.equal(run('p.credits'),800);assert.equal(run('pilotWorth()'),run('worth'));run(`equipAction('supply','bots')`);assert.equal(run('p.credits'),800);run(`sellRepairSupply('bots')`);assert.equal(run('p.bots'),9);assert.equal(run('p.credits'),1000);});
test('repair salvage preserves excess and uses no commodity space',()=>{const run=game();run(`world=[];p.bats=9;p.cargo.Water=holdSize();let pod=repairSupplyCanister('bats',3,flight.pos);interact(pod)`);assert.equal(run('p.bats'),10);assert.equal(run('pod.amount'),2);assert.equal(run('pod.dead'),false);assert.equal(run('beamShots.length'),1);run('interact(pod)');assert.equal(run('pod.amount'),2);assert.equal(run('beamShots.length'),1);run('p.bats=8;interact(pod);interact(pod)');assert.equal(run('p.bats'),10);assert.equal(run('pod.dead'),true);assert.equal(run('beamShots.length'),2);assert.equal(run('load()'),run('holdSize()'));});
test('guns, launchers, generators, thrusters, droppers, rounds and canisters take no hold space',()=>{
 const run=game();
 run(`p.rank=40;p.ship=26;p.credits=5e6;p.rep[portOwner(p.port)]=90;p.cargo={Water:7};p.hardware=p.hardware||{};
  const hold=load(),free=holdSize()-load();
  const spareGun=U.guns.findIndex(g=>!g.turret),spareTurret=U.guns.findIndex(g=>g.turret),stocked=inventoryCounts()[spareGun]||0;world=[];
  for(const index of [spareGun,spareGun,spareTurret])interact(equipmentCanister(index,flight.pos));
  p.launcherOwned=[...(p.launcherOwned||[]),8];p.ammo={8:50};p.missiles=50;p.nullRounds=50;
  p.hardwareOwned={shield:['positron-10-heavy'],thruster:['relay'],mine:['klaxon'],countermeasure:['whitecap']};
  p.hardware.mine='klaxon';p.hardware.countermeasure='whitecap';p.mines=50;p.cm=50;p.ordnanceLocker={mine:{mooring:50},countermeasure:{spangle:50}};
  p.bots=68;p.bats=71;interact(repairSupplyCanister('bots',3,flight.pos));`);
 assert.equal(run('inventoryCounts()[spareGun]-stocked'),2);assert.equal(run('p.gunStock[spareTurret]'),1);assert.equal(run('p.bots'),71);
 assert.equal(run('load()'),run('hold'));assert.equal(run('load()'),7);assert.equal(run('holdSize()-load()'),run('free'));
 run('p.cargo.Water=holdSize()');assert.equal(run('load()'),run('holdSize()'));
});
test('downsizing rejects excess repair supplies without charging or discarding them',()=>{const run=game();run(`mountViewer=()=>{};p.ship=26;p.bots=11;p.bats=5;p.credits=1000000;p.port=world[0].name;selectedShip=0;purchaseShip()`);assert.equal(run('p.ship'),26);assert.equal(run('p.credits'),1000000);assert.equal(run('p.bots'),11);run(`sellRepairSupply('bots');purchaseShip()`);assert.equal(run('p.ship'),0);assert.equal(run('p.bots'),10);});
test('combat repair drops exclude structures and retain their supply type',()=>{const run=game();run(`world=[];let e=makeEnemy([0,0,100]);let bots=dropRepairSupplies(e,.05),bats=dropRepairSupplies(e,.2);e.structure=true;let none=dropRepairSupplies(e,0)`);assert.equal(run('bots.repairSupply'),'bots');assert.equal(run('bats.repairSupply'),'bats');assert.equal(run('none'),null);});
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
test('shield battery bypasses collapse recovery without wasting stock at full capacity',()=>{const run=game();run(`p.shield=0;p.shieldRecovery=10;p.bats=2;useSupply('bat')`);assert.equal(run('p.shieldRecovery'),0);assert.equal(run('p.bats'),1);assert.ok(run('p.shield')>0);run(`p.shield=maxShield();useSupply('bat')`);assert.equal(run('p.bats'),1);});
test('legacy shield recovery survives flight reconstruction and is frame-rate independent',()=>{for(const hz of [30,60,144]){const run=game();run(`delete p.shipyardFittings;p.shield=0;p.shieldRecovery=2;flight=newFlight();for(let i=0;i<${hz*3};i++)updateShieldRecovery(1/${hz})`);assert.ok(Math.abs(run('p.shield-maxShield()*hardwareSpec("shield").regen'))<1e-8);assert.equal(run('p.shieldRecovery'),0);}});

test('disruptor impact cancels cruise and charging and prevents restart until lockout expires',()=>{const run=game();run(`world=[];flight.cruise=true;flight.charge=1;let shot={age:0,ttl:4,damage:1,disrupt:true,weaponKind:'explosive'};applyProjectileImpact(shot,{player:true,point:flight.pos});toggleCruise()`);assert.equal(run('flight.cruise'),false);assert.equal(run('flight.charge'),0);assert.equal(run('p.cruiseDisabled'),5);run(`flight=newFlight();toggleCruise()`);assert.equal(run('flight.charge'),0);run(`for(let i=0;i<601;i++)updateFlight(1/120);toggleCruise()`);assert.equal(run('p.cruiseDisabled'),0);assert.ok(run('flight.charge')>0);});
test('NPC fighters deploy finite fast disruptors against cruising players',()=>{const run=game();run(`world=[];let e=makeEnemy(forwardPoint(200),true);e.fire=0;flight.cruise=true;updateFlight(.01)`);assert.equal(run('bolts.some(b=>b.disrupt&&b.speed===700)'),true);assert.equal(run('e.disruptorStock'),2);run(`bolts=[];e.disruptorStock=0;e.fire=0;flight.cruise=true;updateFlight(.01)`);assert.equal(run('bolts.some(b=>b.disrupt)'),false);assert.equal(run('U.secondaries.filter(s=>s.kind==="disruptor").every(s=>secondarySpeed(s)>565)'),true);});
test('decoy interception prevents disruptors from disabling cruise',()=>{const run=game();run(`world=[];flight.cruise=true;let lure=deployCountermeasure(null);let shot={age:0,ttl:4,damage:1,disrupt:true,weaponKind:'explosive'};applyProjectileImpact(shot,{entity:lure,point:lure.pos})`);assert.equal(run('flight.cruise'),true);assert.equal(run('p.cruiseDisabled||0'),0);});

test('damaged ambient opponents flee through charge and cruise while mission targets hold objectives',()=>{const run=game();run(`world=[];flight.pos=[0,0,0];let e=makeEnemy([0,0,300]);e.retaliating=true;e.health=e.maxHealth*.2;for(let i=0;i<360;i++)updateNpcEscape(e,1/120)`);assert.equal(run('e.fleeing'),true);assert.equal(run('e.cruise'),true);assert.ok(run('V.len(e.vel)')>400);run(`let mission=makeEnemy([0,0,300],true);mission.health=1;for(let i=0;i<360;i++)updateNpcEscape(mission,1/120)`);assert.equal(run('!!mission.fleeing'),false);});
test('disruptor impact interrupts fleeing NPC cruise and recharge resumes after lockout',()=>{const run=game();run(`world=[];let e=makeEnemy([0,0,300]);e.retaliating=true;e.health=e.maxHealth*.2;e.fleeing=true;e.cruise=true;applyProjectileImpact({who:'player',damage:1,disrupt:true,ttl:4},{entity:e,point:e.pos});for(let i=0;i<480;i++)updateNpcEscape(e,1/120)`);assert.equal(run('e.cruise'),false);assert.equal(run('e.cruiseCharge'),0);assert.ok(run('e.cruiseDisabled')>0);run('for(let i=0;i<360;i++)updateNpcEscape(e,1/120)');assert.equal(run('e.cruise'),true);});
test('escaped ships give no kill credit or loot and flee paths react to solid obstacles',()=>{const run=game();run(`world=[];flight.pos=[0,0,0];let e=makeEnemy([0,0,300]);e.retaliating=true;e.health=1;e.yaw=0;let rock=add('rock','Obstacle',[0,0,400],{r:60});updateNpcEscape(e,.1)`);assert.equal(run('e.cruiseCharge'),0);run(`rock.dead=true;e.pos=[0,0,6100];let kills=p.kills,credits=p.credits;updateNpcEscape(e,.1)`);assert.equal(run('e.dead'),true);assert.equal(run('p.kills'),run('kills'));assert.equal(run('p.credits'),run('credits'));assert.equal(run('world.some(e=>e.kind==="salvage")'),false);});

test('all combat damage sources fail a destroyed escort contract exactly once',()=>{for(const source of ['projectile','beam','mine','hazard']){const run=game();run(`p.mission={source:'job',step:0,n:0,system:p.system,def:{title:'Escort test',steps:[{kind:'escort',text:'Protect convoy'}]}};buildStage(false);let convoy=obj();world=[convoy];convoy.pos=[0,0,200];convoy.health=1;flight.pos=[1000,0,0];let credits=p.credits;`);run(({projectile:`applyProjectileImpact({who:'enemy',damage:10,ttl:2},{entity:convoy,point:convoy.pos})`,beam:`fireBeam([0,0,0],[0,0,1],{range:1000,damage:10,beamLife:.2,beamWidth:1,color:'#fff'},0)`,mine:`detonateMine(add('mine','Test mine',convoy.pos.slice(),{mineSpec:{radius:50,damage:100}}))`,hazard:`explodeHazard(add('hazard','Gas',convoy.pos.slice(),{hazardType:'gas',trigger:40,damage:100}))`})[source]);assert.equal(run('p.mission'),null,source);assert.equal(run('p.credits'),run('credits'),source);run('let rep=JSON.stringify(p.rep);damageEscort(convoy,100)');assert.equal(run('JSON.stringify(p.rep)'),run('rep'),source);}});
test('escort damage and progress survive objective rebuilding and serialized pilot restoration',()=>{const run=game();run(`p.mission={source:'job',step:0,n:0,system:p.system,def:{title:'Escort test',steps:[{kind:'escort',text:'Protect convoy'}]}};buildStage(false);let convoy=obj();convoy.progress=8;damageEscort(convoy,40);p=JSON.parse(JSON.stringify(p));buildStage(false);convoy=obj()`);assert.equal(run('convoy.health'),110);assert.equal(run('convoy.progress'),8);run(`p.mission.step=1;p.mission.def.steps.push({kind:'escort',text:'Next convoy'});buildStage(false);convoy=obj()`);assert.equal(run('convoy.health'),150);assert.equal(run('convoy.progress'),0);});
test('story escort loss restores one fresh checkpoint and discards damaged convoy state',()=>{const run=game();run(`let chapters=allStory(),index=chapters.findIndex(d=>d.steps.some(s=>s.kind==='escort')),stage=chapters[index].steps.findIndex(s=>s.kind==='escort');p.mission={source:'story',index,step:stage,n:0,system:chapters[index].steps[stage].system||chapters[index].system};p.system=p.mission.system;buildStage(false);let lost=obj();lost.progress=9;damageEscort(lost,1000);let fresh=obj();damageEscort(lost,1000)`);assert.equal(run('fresh.kind'),'escort');assert.equal(run('fresh.health'),150);assert.equal(run('fresh.progress'),0);assert.equal(run('obj().id'),run('fresh.id'));assert.equal(run('p.mission.source'),'story');});

test('engine kill preserves cruise momentum while turning and allows weapons',()=>{const run=game();run(`world=[];flight.vel=[0,0,565];flight.cruise=true;keyFlight('KeyZ',{});firePrimary();let shotsFired=bolts.length;keys.add('ArrowRight');for(let i=0;i<120;i++)updateFlight(1/120)`);assert.equal(run('flight.engineKill'),true);assert.equal(run('flight.cruise'),false);assert.ok(Math.abs(run('flight.vel[2]')-565)<1e-8);assert.equal(run('flight.vel[0]'),0);assert.ok(run('flight.yaw')>0);assert.ok(run('shotsFired')>0);});
test('throttle and strafe reengage engines instead of adding unlimited drift velocity',()=>{for(const key of ['KeyW','KeyS','KeyA','KeyD','KeyI','KeyK']){const run=game();run(`world=[];flight.engineKill=true;flight.vel=[0,0,565];keys.add('${key}');updateFlight(.1)`);assert.equal(run('flight.engineKill'),false,key);assert.ok(run('V.len(flight.vel)')<565,key);}});
test('reverse and afterburner redirect engine-kill drift without ending it',()=>{for(const key of ['KeyX','Tab']){const run=game();run(`world=[];flight.engineKill=true;flight.vel=[0,0,200];flight.yaw=Math.PI/2;keys.add('${key}');for(let i=0;i<120;i++)updateFlight(1/120)`);assert.equal(run('flight.engineKill'),true,key);assert.ok(Math.abs(run('flight.vel[0]'))>20,key);assert.ok(run('flight.vel[2]')<25,key);run(`keys.clear();let before=flight.vel.slice();for(let i=0;i<120;i++)updateFlight(1/120)`);assert.ok(run('dist(before,flight.vel)')<1e-8,key);}});

test('NPC cargo scans and destruction use the same manifest without duplicate drops',()=>{const run=game();run(`world=[];let e=makeEnemy([0,0,100]);e.cargo={Water:7,Food:2};focusId=e.id;flight.pos=[0,0,0];scanTarget();let scanned=npcCargoText(e);e.shield=0;hurt(e,10000);let drops=world.filter(o=>o.good);dropNpcCargo(e)`);assert.equal(run('e.scanned'),true);assert.equal(run('scanned'),'7 × Water, 2 × Food');assert.equal(run('drops.find(o=>o.good==="Water").amount'),7);assert.equal(run('drops.find(o=>o.good==="Food").amount'),2);assert.equal(run('world.filter(o=>o.good).length'),2);});
test('commodity canisters preserve excess units and cannot be recovered twice',()=>{const run=game();run(`world=[];p.cargo={Water:holdSize()-2};let pod=add('salvage','Water canister',flight.pos,{good:'Water',amount:7});interact(pod)`);assert.equal(run('pod.amount'),5);assert.equal(run('pod.dead'),false);run('interact(pod)');assert.equal(run('pod.amount'),5);assert.equal(run('beamShots.length'),1);run('p.cargo={};interact(pod);interact(pod)');assert.equal(run('p.cargo.Water'),5);assert.equal(run('pod.dead'),true);assert.equal(run('beamShots.length'),2);});
test('generated NPC cargo excludes artifacts, respects capacity and keeps patrol holds empty',()=>{const run=game();assert.equal(run(`systems.every(s=>{p.system=s.name;spawnLocal();return world.filter(e=>e.kind==='traffic').every(e=>{const cargo=npcCargo(e);return Object.entries(cargo).every(([name,n])=>U.goods.some(g=>g.name===name&&!g.artifact)&&n>0)&&Object.values(cargo).reduce((a,b)=>a+b,0)<=(U.ships[e.model]?.cargo||20)&&(!e.patrol||!Object.keys(cargo).length)})})`),true);});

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


test('autopilot charges cruise and respects disruption and obstacle cancellation',()=>{
 const run=game();run(`world=[];let destination=add('beacon','Far waypoint',[0,0,10000],{r:5});flight.pos=[0,0,0];flight.vel=[0,0,0];flight.yaw=flight.pitch=0;maneuver('goto',destination);updateFlight(1/120)`);
 assert.ok(run('flight.charge')>0);assert.equal(run('flight.cruise'),false);
 run('for(let i=0;i<240;i++)updateFlight(1/120)');assert.equal(run('flight.cruise'),true);
 run('disruptPlayerCruise();for(let i=0;i<480;i++)updateFlight(1/120)');assert.equal(run('flight.cruise'),false);assert.equal(run('flight.charge'),0);assert.ok(run('flight.speed')<run('ship().speed*1.55+1'));
 run('for(let i=0;i<300;i++)updateFlight(1/120)');assert.equal(run('flight.cruise'),false);assert.ok(run('flight.charge')>0);
 run('for(let i=0;i<120;i++)updateFlight(1/120)');assert.equal(run('flight.cruise'),true);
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

test('launch camera hands off continuously in chase, cockpit, and turret views',()=>{
 for(const view of ['chase','cockpit','turret']){const run=game();run(`let port=world.find(e=>e.kind==='station');p.port=port.name;mode='station';flight.view='${view}';flight.turretYaw=1.4;flight.turretPitch=.25;flight.fov=1.19;stationTransition('launch',port,finishLaunch);approachFrame(3.8);let exitCamera=renderer.cam,nextCamera=chaseCam(0)`);
 assert.equal(run('mode'),'flight');assert.ok(run('dist(exitCamera.eye,nextCamera.eye)')<1e-8,view);assert.ok(run('exitCamera.basis.every((v,i)=>dist(v,nextCamera.basis[i])<1e-8)'),view);assert.equal(run('exitCamera.fov'),run('nextCamera.fov'));
 }
});

test('Canvas meshes respond continuously to small bank changes and nonuniform scale',()=>{
 const run=game();run(`let paths=[],current=[];let r=Object.create(SpaceRenderer.prototype);r.cam={eye:[0,0,0],basis:V.basis()};r.lens=[1,1];r.canvas={width:800,height:600};r.ctx={beginPath(){current=[]},moveTo(...p){current.push(p)},lineTo(...p){current.push(p)},closePath(){},fill(){paths.push(current)}};let mesh={p:[-1,-1,0,1,-1,0,0,1,0],n:[0,0,-1,0,0,-1,0,0,-1],c:Array(9).fill(.7),e:[0,0,0]};let object={obj:{m:mesh},pos:[0,0,5],scale:[1,1,1],basis:V.basis(),mode:0};r.drawCanvasMesh(object);let initial=JSON.stringify(paths);paths=[];object.basis=V.basis(0,0,.001);r.drawCanvasMesh(object);let banked=JSON.stringify(paths);paths=[];object.basis=V.basis();object.scale=[2,1,1];r.drawCanvasMesh(object);`);
 assert.notEqual(run('initial'),run('banked'));assert.equal(run('paths[0][0][0]'),240);assert.equal(run('paths[0][1][0]'),560);
});
test('Canvas draws both faces and the bore of the planetary landing ring from either side',()=>{
 const run=game();run(`let paths=[],current=[];let r=Object.create(SpaceRenderer.prototype);r.lens=[1,.625];r.canvas={width:1440,height:900};
 r.ctx={beginPath(){current=[]},moveTo(...p){current.push(p)},lineTo(...p){current.push(p)},closePath(){},fill(){paths.push(current)}};
 const ring=Landmarks.landingRing(),object={obj:{m:ring,radius:44},pos:[0,0,0],scale:[1,1,1],basis:V.basis(),mode:9,color:'#ffffff'};
 const covered=q=>{const c=r.cam.basis.map(axis=>V.dot(V.sub(q,r.cam.eye),axis)),x=720+720*c[0]/c[2],y=450-720*c[1]/c[2];
  return paths.some(path=>{let sign=0;return path.every((a,i)=>{const b=path[(i+1)%path.length],side=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);if(Math.abs(side)<1e-9)return true;if(!sign)sign=Math.sign(side);return Math.sign(side)===sign})})};
 const view=eye=>{paths=[];r.cam=lookAt(eye,[0,0,0]);r.drawCanvasMesh(object)};
 let annulus=[],bore=[];
 for(const side of [-1,1]){
  view([0,0,250*side]);let seen=0;
  for(let k=0;k<48;k++){const a=(k+.5)*2*Math.PI/48;if(covered([Math.cos(a)*32,Math.sin(a)*32,6*side]))seen++}
  annulus.push(seen);
  // Look through the opening at the far wall of the bore, between two clamps.
  const a=3.5*2*Math.PI/48,u=[Math.cos(a),Math.sin(a),0];view(V.add(V.mul(u,-150),[0,0,200*side]));bore.push(covered(V.mul(u,30)));
 }`);
 assert.equal(run('annulus.join()'),'48,48');assert.equal(run('bore.join()'),'true,true');
});
// Shared by the winding tests below. The Canvas painter fills far to near, so
// the last polygon over a pixel is the plate a pilot actually sees there.
const canvasPlateProbe=`let paths=[],current=[];let r=Object.create(SpaceRenderer.prototype);r.lens=[1,.625];r.canvas={width:1440,height:900};
 r.ctx={beginPath(){current=[]},moveTo(...p){current.push(p)},lineTo(...p){current.push(p)},closePath(){},fill(){paths.push(current)}};
 const screen=q=>{const c=r.cam.basis.map(axis=>V.dot(V.sub(q,r.cam.eye),axis));return [720+720*c[0]/c[2],450-720*c[1]/c[2]]};
 const holds=(path,[x,y])=>{let sign=0;return path.every((a,i)=>{const b=path[(i+1)%path.length],side=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);if(Math.abs(side)<1e-9)return true;if(!sign)sign=Math.sign(side);return Math.sign(side)===sign})};
 const top=q=>{const at=screen(q);return paths.findLast(path=>holds(path,at))};
 const shows=(q,plate)=>{const path=top(q),corners=plate.map(screen);return !!path&&path.every(v=>corners.some(c=>Math.hypot(c[0]-v[0],c[1]-v[1])<1e-6))};
 const view=(object,eye,target=[0,0,0])=>{paths=[];r.cam=lookAt(eye,target);r.drawCanvasMesh(object)};`;
test('Canvas draws the carrier hangar skin, lip, deck and end wall on the side a pilot sees',()=>{
 const run=game();run(canvasPlateProbe+`
 const hangar={obj:{m:Landmarks.carrierHangar(),radius:45},pos:[0,0,0],scale:[1,1,1],basis:V.basis(),mode:9,color:'#ffffff'};
 const hull=(w,h,z)=>[[-w+3,-h,z],[w-3,-h,z],[w,-h+2,z],[w,h-2,z],[w-3,h,z],[-w+3,h,z],[-w,h-2,z],[-w,-h+2,z]];
 const rim=hull(18,8,0),outer=hull(20,10,-1),endWall=hull(17,8,-34),inboard=hull(19,9,-35),keel=(a,b)=>[a[0],a[1],b[1],b[0]];
 let seen=[];
 view(hangar,[30,-120,10],[0,0,-17]);seen.push(shows([0,-9.5,-18],keel(outer,inboard)));
 view(hangar,[0,30,150],[0,0,-17]);seen.push(shows([0,-9,-.5],keel(rim,outer)),shows([0,-8,-10],keel(endWall,rim)),shows([2,0,-34],endWall));
 view(hangar,[0,20,-200],[0,0,-17]);seen.push(shows([0,0,-35],inboard));`);
 assert.equal(run('seen.join()'),'true,true,true,true,true');
});
test('Canvas draws the lower pole plate of a Frostline mine from beneath',()=>{
 const run=game();run(canvasPlateProbe+`
 let seen=[];
 for(const [detailed,pole] of [[false,-.85],[true,-.88]]){
  const mine={obj:{m:Landmarks.frostlineMine(detailed),radius:1.8},pos:[0,0,0],scale:[1,1,1],basis:V.basis(),mode:17,color:'#ffffff'};
  view(mine,[.4,-5,.3]);seen.push(!!top([0,pole*.86,0]));
  view(mine,[.4,5,.3]);seen.push(!!top([0,-pole*.86,0]));
 }`);
 assert.equal(run('seen.join()'),'true,true,true,true');
});
test('Canvas draws the research berth lining through its open mouth and its sheath from outside',()=>{
 const run=game();run(canvasPlateProbe+`
 const lab={obj:{m:Landmarks.researchLab(false),radius:1.8},pos:[0,0,0],scale:[1,1,1],basis:V.basis(),mode:0,color:'#ffffff'};
 const mouth=[[-.36,-.19,1.16],[-.36,.22,1.16],[.36,.22,1.16],[.36,-.19,1.16]],endWall=mouth.map(([x,y])=>[x*.88,y*.91,.48]);
 const room=mouth.map(([x,y,z])=>[x*.985,y*.985,z]),end=endWall.map(([x,y])=>[x*.985,y*.985,.485]);
 const wall=i=>[room[i],room[(i+1)%4],end[(i+1)%4],end[i]],between=(a,b,t)=>V.add(V.mul(a,1-t),V.mul(b,t));
 let seen=[];
 // Look across the bay at each wall in turn, between its ribs and lamps.
 for(const [i,eye] of [[0,[1.2,0,4]],[1,[0,-.8,4]],[2,[-1.2,0,4]],[3,[0,.8,4]]]){
  const plate=wall(i);view(lab,eye,[0,0,.8]);seen.push(shows(between(between(plate[0],plate[3],.43),between(plate[1],plate[2],.43),i%2?.25:.5),plate));
 }
 view(lab,[0,0,4],[0,0,.8]);seen.push(shows([.055,.02,.485],end));
 // The notebook turns this mesh without its rock: the sheath still closes it from behind.
 view(lab,[0,0,-4],[0,0,.8]);seen.push(shows([0,0,.48],endWall));view(lab,[-4,0,.8],[0,0,.8]);seen.push(shows([-.34,0,.82],[mouth[0],mouth[1],endWall[1],endWall[0]]));`);
 assert.equal(run('seen.join()'),'true,true,true,true,true,true,true');
});
test('Canvas mesh triangles crossing the near plane clip to finite polygons',()=>{
 const run=game();run(`let vertices=[],fills=0;let r=Object.create(SpaceRenderer.prototype);r.cam={eye:[0,0,0],basis:V.basis()};r.lens=[1,1];r.canvas={width:800,height:600};r.ctx={beginPath(){},moveTo(...p){vertices.push(p)},lineTo(...p){vertices.push(p)},closePath(){},fill(){fills++}};let mesh={p:[-.1,-.1,.5,.1,-.1,.5,0,.1,-.3],n:[0,0,-1,0,0,-1,0,0,-1],c:Array(9).fill(.7),e:[0,0,0]};r.drawCanvasMesh({obj:{m:mesh},pos:[0,0,0],scale:[1,1,1],basis:V.basis(),mode:0});`);
 assert.equal(run('fills'),1);assert.equal(run('vertices.length'),4);assert.equal(run('vertices.flat().every(Number.isFinite)'),true);
});

test('civilian routes charge cruise, brake at destinations, and choose a different next stop',()=>{
 const run=game();run(`world=[];let a=add('station','A',[0,0,3000],{r:50}),b=add('station','B',[1000,0,0],{r:50}),trader=add('traffic','Route trader',[0,0,0],{r:6,model:0,yaw:0,pitch:0,vel:[0,0,0]});trader.routeDestination=a.id;for(let i=0;i<240;i++)updateNpcRoute(trader,1/120)`);
 assert.equal(run('trader.cruise'),true);assert.ok(run('trader.pos[2]')>100);
 run('for(let i=0;i<120*50&&!trader.routeWait;i++)updateNpcRoute(trader,1/120)');assert.ok(run('trader.routeWait')>0);assert.equal(run('trader.cruise'),false);assert.ok(run('dist(trader.pos,a.pos)')>run('a.r'));
 run('for(let i=0;i<120*15&&trader.npcPort;i++)updateNpcRoute(trader,1/120);updateNpcRoute(trader,.01)');assert.equal(run('trader.routeDestination'),run('b.id'));
});
test('routed traffic obeys cruise disruption and avoids a solid obstruction',()=>{
 const run=game();run(`world=[];let a=add('station','A',[0,0,4000],{r:50}),b=add('station','B',[1000,0,0],{r:50}),trader=add('traffic','Route trader',[0,0,0],{r:6,model:0,yaw:0,pitch:0,vel:[0,0,565]});trader.routeDestination=a.id;trader.cruise=true;disruptNpcCruise(trader);for(let i=0;i<480;i++){updateNpcEscape(trader,1/120);updateNpcRoute(trader,1/120)}`);
 assert.equal(run('trader.cruise'),false);assert.equal(run('trader.cruiseCharge'),0);assert.ok(run('V.len(trader.vel)')<run('U.ships[trader.model].speed+1'));
 run(`trader.pos=[0,0,0];trader.vel=[0,0,0];trader.yaw=0;trader.cruiseDisabled=0;let rock=add('rock','Blocker',[0,0,150],{r:60});for(let i=0;i<480;i++)updateNpcRoute(trader,1/120)`);assert.ok(run('dist(trader.pos,rock.pos)')>run('rock.r+trader.r'));assert.ok(run('Math.abs(trader.pos[0])')>20);
});
test('scripted traffic is not reassigned to ambient destination routes',()=>{
 const run=game();run(`let scripted={kind:'traffic',mission:true,pos:[0,0,0]}`);assert.equal(run('updateNpcRoute(scripted,1)'),false);assert.equal(run('scripted.routeDestination'),undefined);
});

test('hailing peaceful routed traffic reports its actual destination',()=>{
 const run=game();run(`world=[];let port=add('station','Destination port',[0,0,1000],{r:50}),trader=add('traffic','Merchant',[0,0,20],{faction:'Zoners',r:6});trader.routeDestination=port.id;focusId=trader.id;hail()`);assert.equal(run('radio.line'),'En route to Destination port.');run('trader.routeWait=3;hail()');assert.equal(run('radio.line'),'Holding near Destination port.');
});


test('traffic chooses useful online lanes and excludes broken or already used pairs',()=>{
 const run=game();run(`world=[];let port=add('station','Destination',[0,0,5000],{r:50}),other=add('station','Origin',[0,0,-500],{r:50}),entry=add('lane','Entry',[0,0,100],{r:42}),exit=add('lane','Exit',[0,0,4500],{r:42});entry.mate=exit.id;exit.mate=entry.id;let trader=add('traffic','Trader',[0,0,0],{r:6,model:0,yaw:0,pitch:0,vel:[0,0,0]});trader.routeDestination=port.id;`);
 assert.equal(run('npcRouteLane(trader,port).id'),run('entry.id'));run('damageLane(entry,999)');assert.equal(run('npcRouteLane(trader,port)'),null);
 run('entry.disabledUntil=0;trader.routeLaneUsed=[entry.id,exit.id]');assert.equal(run('npcRouteLane(trader,port)'),null);
});
test('NPC lane transit starts in place, ends continuously and retains destination/cargo',()=>{
 const run=game();run(`world=[];let entry=add('lane','Entry',[0,0,0],{r:42}),exit=add('lane','Exit',[0,0,1200],{r:42});entry.mate=exit.id;exit.mate=entry.id;let trader=add('traffic','Trader',[10,0,-10],{r:6,model:0,yaw:.4,pitch:0,vel:[0,0,60],cargo:{'Food':3}});trader.routeDestination=123;let initial=trader.pos.slice();startNpcLane(trader,entry);updateNpcLane(trader,0);`);
 assert.ok(run('dist(initial,trader.pos)')<1e-9);assert.equal(run('trader.yaw'),.4);
 run('let travel=trader.npcLane;updateNpcLane(trader,travel.duration-.0001);let before=trader.pos.slice();updateNpcLane(trader,.0001)');assert.equal(run('trader.npcLane'),null);assert.ok(run('dist(before,trader.pos)')<.02);assert.equal(run('V.len(trader.vel)'),90);assert.equal(run('trader.routeDestination'),123);assert.equal(run('trader.cargo.Food'),3);
});
test('disrupting either lane end releases traveling NPCs at their current position',()=>{
 const run=game();run(`world=[];let entry=add('lane','Entry',[0,0,0],{r:42}),exit=add('lane','Exit',[0,0,2000],{r:42});entry.mate=exit.id;exit.mate=entry.id;let trader=add('traffic','Trader',[0,0,0],{r:6,model:0,yaw:0,vel:[0,0,30]});startNpcLane(trader,entry);updateNpcLane(trader,.8);let before=trader.pos.slice();damageLane(exit,999);updateNpcLane(trader,.1);`);
 assert.equal(run('trader.npcLane'),null);assert.ok(run('dist(before,trader.pos)')<1e-9);assert.equal(run('V.len(trader.vel)'),90);assert.equal(run('trader.dead'),undefined);
});
test('NPC lane movement continues while the player is in transit',()=>{
 const run=game();run(`let entry=world.find(e=>e.kind==='lane'),trader=world.find(e=>e.kind==='traffic');startNpcLane(trader,entry);transitStart(entry);let before=trader.pos.slice();updateFlight(.1)`);assert.ok(run('dist(before,trader.pos)')>0);
});

const formationLaneFixture=`world=[];let entry=add('lane','Entry',[0,0,0],{r:42}),exit=add('lane','Exit',[0,0,1800],{r:42});entry.mate=exit.id;exit.mate=entry.id;let leader=add('traffic','Wing leader',[0,0,0],{r:6,model:0,faction:'Zoners',yaw:0,pitch:0,vel:[0,0,40]});flight.pos=[-36,0,-54];flight.vel=[0,0,40];flight.yaw=flight.pitch=flight.roll=0;flight.auto=leader.id;flight.autoMode='formation';`;
test('nearby formation couples without teleporting and resumes following at lane exit',()=>{
 const run=game();run(formationLaneFixture+`let before=flight.pos.slice();startNpcLane(leader,entry);updateTransit(0)`);
 assert.equal(run('transit.formation'),run('leader.id'));assert.ok(run('dist(before,flight.pos)')<1e-9);
 run('for(let i=0;i<600&&transit;i++)updateFlight(1/120)');assert.equal(run('transit'),null);assert.equal(run('leader.npcLane'),null);assert.equal(run('flight.auto'),run('leader.id'));assert.equal(run('flight.autoMode'),'formation');assert.ok(run('dist(V.sub(flight.pos,leader.pos),[-36,0,-54])')<1e-6);assert.ok(run('dist(flight.vel,leader.vel)')<1e-6);
});
test('formation lane disruption releases player and leader at their current positions',()=>{
 const run=game();run(formationLaneFixture+`startNpcLane(leader,entry);for(let i=0;i<80;i++)updateFlight(1/120);let playerBefore=flight.pos.slice(),leaderBefore=leader.pos.slice();damageLane(exit,999);updateFlight(1/120)`);
 assert.equal(run('transit'),null);assert.equal(run('leader.npcLane'),null);assert.ok(run('dist(playerBefore,flight.pos)')<1e-9);assert.ok(run('dist(leaderBefore,leader.pos)')<1e-9);assert.equal(run('flight.auto'),null);
});
test('manual lane disengagement leaves the leader traveling and cannot recouple remotely',()=>{
 const run=game();run(formationLaneFixture+`startNpcLane(leader,entry);updateFlight(.1);let before=flight.pos.slice();manualFlight()`);
 assert.equal(run('transit'),null);assert.ok(run('leader.npcLane'));assert.equal(run('flight.auto'),null);assert.ok(run('dist(before,flight.pos)')<1e-9);
 run(`flight.auto=leader.id;flight.autoMode='formation';flight.pos=[0,0,-1000]`);assert.equal(run('joinFormationLane(leader,entry)'),false);
});
test('loss of a lane formation leader releases control without nonfinite motion',()=>{
 const run=game();run(formationLaneFixture+`startNpcLane(leader,entry);updateFlight(.1);leader.dead=true;updateFlight(.01)`);assert.equal(run('transit'),null);assert.equal(run('flight.auto'),null);assert.equal(run('flight.pos.every(Number.isFinite)&&flight.vel.every(Number.isFinite)'),true);
});


const multiLaneFixture=`world=[];let port=add('station','Destination',[0,0,10000],{r:50}),a=add('lane','A',[0,0,100],{r:42}),b=add('lane','B',[3000,0,0],{r:42}),c=add('lane','C',[3000,0,100],{r:42}),d=add('lane','D',[0,0,9900],{r:42});a.mate=b.id;b.mate=a.id;c.mate=d.id;d.mate=c.id;let trader=add('traffic','Trader',[0,0,0],{r:6,model:0,yaw:0,vel:[0,0,0]});`;
test('NPC route planning finds a beneficial multi-pair path instead of a greedy direct entry',()=>{
 const run=game();run(multiLaneFixture);assert.equal(run('npcLanePlan(trader,port).entries.join()'),run('[a.id,c.id].join()'));assert.equal(run('npcRouteLane(trader,port).id'),run('a.id'));
 run('world.reverse()');assert.equal(run('npcLanePlan(trader,port).entries.join()'),run('[a.id,c.id].join()'));
});
test('multi-pair routes replan around disabled lanes and exclude completed pairs',()=>{
 const run=game();run(multiLaneFixture+'damageLane(a,999)');assert.equal(run('npcLanePlan(trader,port).entries.join()'),run('[c.id].join()'));
 run('a.disabledUntil=0;trader.pos=b.pos.slice();trader.routeLaneUsed=[a.id,b.id]');assert.equal(run('npcLanePlan(trader,port).entries.join()'),run('[c.id].join()'));
 run('damageLane(c,999)');assert.equal(run('npcLanePlan(trader,port).entries.length'),0);
});
test('lane route planning rejects detours and unnecessary coupling overhead',()=>{
 const run=game();run(multiLaneFixture+'port.pos=[0,0,200]');assert.equal(run('npcLanePlan(trader,port).entries.length'),0);assert.equal(run('npcLanePlan(trader,port).cost'),200);
});
test('ambient traffic traverses two selected lane pairs and reaches the final destination',()=>{
 const run=game();run(multiLaneFixture+`port.pos=[0,0,11000];add('station','Origin',[-1000,0,-1000],{r:50});trader.routeDestination=port.id;let entries=[];for(let i=0;i<120*90&&!trader.routeWait;i++){const prior=trader.npcLane;if(!updateNpcLane(trader,1/120))updateNpcRoute(trader,1/120);if(!prior&&trader.npcLane)entries.push(trader.npcLane.entry)}`);
 assert.equal(run('entries.join()'),run('[a.id,c.id].join()'));assert.ok(run('trader.routeWait')>0);assert.ok(run('dist(trader.pos,port.pos)')<200);
});

test('starter system instantiates all eight authored lane connections with reciprocal mates',()=>{
 const run=game();assert.equal(run(`new Set(world.filter(e=>e.kind==='lane').map(e=>e.laneRoute)).size`),8);assert.equal(run(`world.filter(e=>e.kind==='lane').every(e=>(e.throughRelay?e.gridRings.includes(e.id):getE(e.mate)?.mate===e.id)&&dist(e.pos,getE(e.mate).pos)>100)`),true);
});
test('authored lane corridors clear solid ports and the surrounding asteroid field',()=>{
 const run=game();assert.equal(run(`world.filter(e=>e.kind==='lane').every(entry=>{const exit=getE(entry.mate),axis=V.unit(V.sub(exit.pos,entry.pos)),length=dist(entry.pos,exit.pos);return world.filter(e=>['station','planet','rock'].includes(e.kind)).every(body=>{const hit=raySphere(entry.pos,axis,body.pos,body.r+50);return hit===null||hit>=length})})`),true);
});
test('authored lane network and clearances reproduce across fresh system spawns',()=>{
 const run=game();run(`let signature=()=>JSON.stringify(world.filter(e=>e.kind==='lane').map(e=>[e.name,e.pos,e.laneRoute]));let first=signature();spawnLocal()`);assert.equal(run('signature()'),run('first'));
});
test('starter-system network provides a multi-pair route from the capital to the California gate',()=>{
 const run=game();run(`let capital=world.find(e=>e.name==='Manhattan'),gate=world.find(e=>e.kind==='gate'&&e.destination==='California');let plan=npcLanePlan({pos:capital.pos,routeLaneUsed:[]},gate)`);assert.ok(run('plan.entries.length')>=2);assert.ok(run('plan.cost')<run('dist(capital.pos,gate.pos)'));
});


const localCourseFixture=multiLaneFixture+`port.pos=[0,0,11000];world=world.filter(e=>e!==trader);flight.pos=[0,0,0];flight.vel=[0,0,0];flight.yaw=flight.pitch=flight.roll=0;flight.throttle=0;spawnClock=1e9;`;
test('player best path traverses multiple lanes then stops near the final destination',()=>{
 const run=game();run(localCourseFixture+`plotLocalCourse(port);let course=flight.localCourse;for(let i=0;i<120*180&&flight.localCourse;i++)updateFlight(1/120)`);
 assert.equal(run('flight.localCourse'),null);assert.equal(run('transit'),null);assert.equal(run('flight.auto'),null);assert.ok(run('course.used.length')>=4);assert.ok(run('dist(flight.pos,berthFrame(port).exit)')<25);assert.equal(run('p.port'),null);
});
test('manual cancellation and disruption clear a local best path without moving the player',()=>{
 for(const disrupt of [true,false]){const run=game();run(localCourseFixture+`plotLocalCourse(port);updateFlight(.1);let before=flight.pos.slice();`);run(disrupt?'damageLane(a,999);updateFlight(.01)':'manualFlight()');assert.equal(run('flight.localCourse'),null);assert.equal(run('transit'),null);assert.ok(run('dist(before,flight.pos)')<1e-9);}
});
test('local best path replans if its next lane breaks before coupling',()=>{
 const run=game();run(localCourseFixture+`flight.pos=[0,0,-500];plotLocalCourse(port);let first=flight.localCourse.nextLane;damageLane(getE(first),999);updateFlight(.01)`);assert.notEqual(run('flight.localCourse.nextLane'),run('first'));assert.equal(run('flight.localCourse.destination'),run('port.id'));
});
test('choosing a different manual maneuver replaces a plotted local course',()=>{
 const run=game();run(localCourseFixture+`flight.pos=[0,0,-500];plotLocalCourse(port);maneuver('goto',port)`);assert.equal(run('flight.localCourse'),null);assert.equal(run('flight.auto'),run('port.id'));
});


test('player waypoints persist per system and restore with stable coordinates',()=>{
 const run=game();run(`let mark=createWaypoint([123,45,-678]),name=mark.name;spawnLocal();let restored=world.find(e=>e.kind==='waypoint')`);assert.equal(run('restored.name'),run('name'));assert.equal(run('restored.pos.join()'),'123,45,-678');assert.equal(run('sensorVisible(restored)'),true);
 run(`p.system='Colorado';spawnLocal()`);assert.equal(run(`world.some(e=>e.kind==='waypoint')`),false);run(`p.system='New York';spawnLocal()`);assert.equal(run(`world.filter(e=>e.kind==='waypoint').length`),1);
});
test('map waypoint coordinates invert pan and zoom and preserve flight altitude',()=>{
 const run=game();run(`chart.zoom=2;chart.offset=[80,-30];flight.pos[1]=77;let point=chartWaypointPosition(580,270,1000,600)`);assert.equal(run('point.join()'),'0,77,0');run('point=chartWaypointPosition(580+948,270-522,1000,600)');assert.equal(run('point.join()'),'3700,77,3700');
});
test('waypoint limits and invalid save records cannot create nonfinite contacts',()=>{
 const run=game();assert.equal(run('createWaypoint([NaN,0,0])'),null);assert.equal(run('createWaypoint([1e100,0,0])'),null);run('for(let i=0;i<8;i++)createWaypoint([i*100,0,0])');assert.equal(run('createWaypoint([900,0,0])'),null);assert.equal(run(`world.filter(e=>e.kind==='waypoint').length`),8);
 run(`p.waypoints[p.system]=[{key:10,pos:[0,0,Infinity]},{key:11,pos:[5,6,7]}];spawnLocal()`);assert.equal(run(`world.filter(e=>e.kind==='waypoint').length`),1);assert.equal(run(`world.find(e=>e.kind==='waypoint').pos.join()`),'5,6,7');
});
test('removing a waypoint cancels its active course and removes its saved marker',()=>{
 const run=game();run(`let mark=createWaypoint([0,0,8000]);plotLocalCourse(mark);removeWaypoint(mark.id)`);assert.equal(run('flight.localCourse'),null);assert.equal(run('getE(mark.id)'),undefined);assert.equal(run('waypointRecords().length'),0);
});

test('player waypoints remain charted beyond sensors and accept safe keys after malformed saves',()=>{
 const run=game();run(`p.waypoints={[p.system]:[{key:Number.MAX_SAFE_INTEGER,pos:[0,0,0]}]};let distantMark=createWaypoint([49000,0,49000])`);
 assert.equal(run('Number.isSafeInteger(distantMark.waypointKey)'),true);assert.equal(run('chartContactVisible(distantMark)'),true);assert.equal(run('plotLocalCourse(distantMark)'),true);
});

test('a plotted player waypoint completes a multi-lane journey without docking',()=>{
 const run=game();run(localCourseFixture+`let mark=createWaypoint([0,0,11400]);plotLocalCourse(mark);let course=flight.localCourse;for(let i=0;i<120*180&&flight.localCourse;i++)updateFlight(1/120)`);
 assert.equal(run('flight.localCourse'),null);assert.equal(run('transit'),null);assert.ok(run('course.used.length')>=4);assert.ok(run('dist(flight.pos,mark.pos)')<85);assert.equal(run('p.port'),null);assert.equal(run('waypointRecords().length'),1);
});

test('uncoupled traffic keeps navigating while the player travels in a lane',()=>{
 const run=game();run(`let lane=world.find(e=>e.kind==='lane'),trader=world.find(e=>e.kind==='traffic');trader.pos=[900,600,900];trader.vel=[0,0,30];let before=trader.pos.slice();transitStart(lane);for(let i=0;i<60;i++)updateFlight(1/120)`);
 assert.ok(run('transit'));assert.ok(run('dist(before,trader.pos)')>1);assert.ok(run('trader.routeDestination'));
});
test('projectiles and physical countermeasures expire during player transit',()=>{
 const run=game();run(`let lane=world.find(e=>e.kind==='lane');transitStart(lane);launchBolt([20000,20000,20000],[0,0,100],{ttl:.2});let shot=bolts[0],lure=deployCountermeasure(null);lure.life=.2;for(let i=0;i<60;i++)updateFlight(1/120)`);
 assert.ok(run('transit'));assert.ok(run('shot.age>=shot.ttl'));assert.equal(run('world.includes(lure)'),false);assert.equal(run('bolts.includes(shot)'),false);
});
test('lane-targeted projectile interrupts player coupling during the same simulation step',()=>{
 const run=game();run(`let lane=world.find(e=>e.kind==='lane');flight.pos=lane.pos.slice();transitStart(lane);let bracket=laneBrackets(lane)[0],axis=V.basis(lane.yaw,lane.pitch)[2];launchBolt(V.sub(bracket,V.mul(axis,5)),V.mul(axis,1000),{who:'enemy',victim:lane.id,damage:200,ttl:2});updateFlight(.01)`);
 assert.equal(run('laneOffline(lane)'),true);assert.equal(run('transit'),null);assert.equal(run('flight.cruise'),false);
});
test('shield recovery and weapon cooldowns continue during lane coupling',()=>{
 const run=game();run(`let lane=world.find(e=>e.kind==='lane');p.shield=maxShield()/2;let before=p.shield;flight.missileCD=2;flight.fireCD=2;flight.energy=50;transitStart(lane);for(let i=0;i<60;i++)updateFlight(1/120)`);
 assert.ok(run('p.shield')>run('before'));assert.ok(run('flight.missileCD')<1.6);assert.ok(run('flight.fireCD')<1.6);assert.ok(run('flight.energy')>50);
});

test('player lane coupling preserves position velocity and bank at time zero',()=>{
 const run=game();run(`let lane=world.find(e=>e.kind==='lane');flight.pos=V.add(lane.pos,[12,8,-20]);flight.vel=[14,-3,75];flight.yaw=.6;flight.pitch=.2;flight.roll=.4;let before=flight.pos.slice();transitStart(lane);updateTransit(0)`);
 assert.ok(run('dist(before,flight.pos)')<1e-9);assert.ok(run('dist(flight.vel,[14,-3,75])')<1e-9);assert.equal(run('flight.roll'),.4);assert.equal(run('flight.yaw'),.6);
});
test('lane pose velocity matches measured displacement and releases continuously at sixty',()=>{
 const run=game();run(`let lane=world.find(e=>e.kind==='lane');flight.pos=lane.pos.slice();flight.vel=[10,0,70];transitStart(lane);let path=transit;let errors=[.1,.5,.9].map(q=>{const age=path.duration*q,epsilon=1e-5;return dist(playerLanePose(path,age).vel,V.mul(V.sub(playerLanePose(path,age+epsilon).pos,playerLanePose(path,age-epsilon).pos),1/(2*epsilon))) });updateTransit(path.duration-1e-6);let nearEnd=flight.vel.slice();updateTransit(1e-6)`);
 assert.ok(run('Math.max(...errors)')<1e-5);assert.equal(run('transit'),null);assert.ok(run('dist(nearEnd,flight.vel)')<.01);assert.ok(Math.abs(run('flight.speed')-60)<1e-8);assert.ok(run('dist(flight.pos,path.end)')<1e-9);
});
test('lane motion is frame-rate independent and longer corridors take longer',()=>{
 const positions=[];for(const hz of [30,60,144]){const run=game();run(`let lane=world.find(e=>e.kind==='lane');flight.pos=lane.pos.slice();flight.vel=[0,0,60];transitStart(lane);for(let i=0;i<${hz};i++)updateTransit(1/${hz})`);positions.push(JSON.parse(run('JSON.stringify(flight.pos)')));}
 for(const pos of positions)assert.ok(Math.hypot(...pos.map((v,i)=>v-positions[0][i]))<1e-8);
 const run=game();run(`let lane=world.find(e=>e.kind==='lane');flight.pos=lane.pos.slice();transitStart(lane);let shortDuration=transit.duration;transit=null;getE(lane.mate).pos=V.add(lane.pos,V.mul(V.sub(getE(lane.mate).pos,lane.pos),2));transitStart(lane)`);assert.ok(run('transit.duration')>run('shortDuration'));
});


test('deep-space flight crosses the former boundary without teleporting or reversing',()=>{
 const run=game();run(`world=[];spawnClock=1e9;flight.pos=[0,0,15999];flight.vel=[0,0,100];flight.engineKill=true;flight.yaw=0;updateFlight(.1)`);
 assert.ok(Math.abs(run('flight.pos[2]')-16009)<1e-8);assert.equal(run('flight.yaw'),0);assert.equal(run('flight.vel[2]'),100);
});
test('best path reaches a player waypoint beyond the former flight boundary',()=>{
 const run=game();run(`world=[];spawnClock=1e9;flight.pos=[0,0,15000];flight.vel=[0,0,0];flight.yaw=0;flight.throttle=0;let deepMark=createWaypoint([0,0,18000]);plotLocalCourse(deepMark);for(let i=0;i<120*45&&flight.localCourse;i++)updateFlight(1/120)`);
 assert.equal(run('flight.localCourse'),null);assert.ok(run('dist(flight.pos,deepMark.pos)')<85);assert.ok(run('flight.pos[2]')>17900);
});
test('ship-centered chart inverts to the current location even in deep space',()=>{
 const run=game();run(`flight.pos=[23000,250,-31000];chart.zoom=2.4;chart.offset=chartShipOffset(1000,600);let position=chartWaypointPosition(500,300,1000,600)`);
 assert.ok(run('dist(position,flight.pos)')<1e-8);
});


test('local course guides enumerate lane entries exits and destination in travel order',()=>{
 const run=game();run(localCourseFixture+`flight.pos=[0,0,-500];plotLocalCourse(port);let guides=localCourseGuides()`);
 assert.equal(run('guides.map(g=>g.entity.id).join()'),run('[a.id,b.id,c.id,d.id,port.id].join()'));assert.equal(run('guides.map(g=>g.number).join()'),'1,2,3,4,5');
});
test('course guides advance to the exit on coupling and keep numbers after release',()=>{
 const run=game();run(localCourseFixture+`plotLocalCourse(port);transitStart(a)`);assert.equal(run('localCourseGuides()[0].entity.id'),run('b.id'));assert.equal(run('localCourseGuides()[0].number'),2);
 run('updateTransit(transit.duration)');assert.equal(run('localCourseGuides()[0].entity.id'),run('c.id'));assert.equal(run('localCourseGuides()[0].number'),3);run('manualFlight()');assert.equal(run('localCourseGuides().length'),0);
});
test('course guides discard a missing final destination and contain no stale replan nodes',()=>{
 const run=game();run(localCourseFixture+`flight.pos=[0,0,-500];plotLocalCourse(port);damageLane(a,999);updateFlight(.01)`);assert.equal(run('localCourseGuides().some(g=>g.entity.id===a.id||g.entity.id===b.id)'),false);run('port.dead=true');assert.equal(run('localCourseGuides().length'),0);
});


test('late planet artwork fades from fallback to full texture without restarting on reuse',()=>{
 const run=game();run(`let path='art/planet-ice.webp';Art.images.set(path,{complete:false,naturalWidth:0});let absent=Art.opacity(path,1000);Art.images.set(path,{complete:true,naturalWidth:512});let first=Art.opacity(path,1000),middle=Art.opacity(path,1225),last=Art.opacity(path,1450),again=Art.opacity(path,2000)`);
 assert.equal(run('absent'),0);assert.equal(run('first'),0);assert.equal(run('middle'),.5);assert.equal(run('last'),1);assert.equal(run('again'),1);
});
test('entering a system preloads its spherical surfaces and cloud maps for both renderers',()=>{
 const run=game();run("Art.images.clear();p.system='Unknown Gamma';p.port=null;spawnLocal();");
 assert.equal(run(`world.filter(e=>e.kind==='planet').every(body=>{
  const path=planetSurfacePath(body,p.system),material=orbitalMaterials[path];
  return Art.images.has(path)&&Art.images.has(material[0])&&Art.images.has(material[2]);
 })&&!Art.images.has('art/disc-terran.webp')&&Art.images.size<24`),true);
});


test('returning from the map preserves a plotted course autopilot and camera',()=>{
 const run=game();run(localCourseFixture+`flight.pos=[0,0,-500];plotLocalCourse(port);flight.cam=[1,2,3];let beforeAuto=flight.auto,beforeCourse=flight.localCourse;openPage('map');back()`);
 assert.equal(run('mode'),'flight');assert.equal(run('flight.auto'),run('beforeAuto'));assert.equal(run('flight.localCourse===beforeCourse'),true);assert.equal(run('flight.cam.join()'),'1,2,3');
 run('for(let i=0;i<120*180&&flight.localCourse;i++)updateFlight(1/120)');assert.equal(run('flight.localCourse'),null);assert.ok(run('dist(flight.pos,berthFrame(port).exit)')<25);
});
test('nested pause and map preserve formation and release held input on resume',()=>{
 const run=game();run(`let leader=world.find(e=>e.kind==='traffic');maneuver('formation',leader);openPage('pause');openPage('map');back();keys.add('KeyJ');mouse.fire=true;back()`);
 assert.equal(run('mode'),'flight');assert.equal(run('flight.auto'),run('leader.id'));assert.equal(run('flight.autoMode'),'formation');assert.equal(run('keys.size'),0);assert.equal(run('mouse.fire'),false);
});
test('returning from menus during lane travel preserves transit and its route',()=>{
 const run=game();run(localCourseFixture+`plotLocalCourse(port);let savedTransit=transit,savedCourse=flight.localCourse;openPage('pause');back()`);
 assert.equal(run('transit===savedTransit'),true);assert.equal(run('flight.localCourse===savedCourse'),true);assert.equal(run('transit.age'),0);
});
test('explicit fresh flight entry clears stale course metadata',()=>{
 const run=game();run(localCourseFixture+`flight.pos=[0,0,-500];plotLocalCourse(port);enterFlight()`);assert.equal(run('flight.auto'),null);assert.equal(run('flight.autoMode'),null);assert.equal(run('flight.localCourse'),null);
});

test('locking a contact from a menu changes focus without canceling the route',()=>{
 const run=game();run(localCourseFixture+`flight.pos=[0,0,-500];plotLocalCourse(port);let savedAuto=flight.auto,savedCourse=flight.localCourse;AudioDeck.unlock=()=>{};openPage('contacts');doAction('lock:'+c.id)`);
 assert.equal(run('mode'),'flight');assert.equal(run('focusId'),run('c.id'));assert.equal(run('flight.auto'),run('savedAuto'));assert.equal(run('flight.localCourse===savedCourse'),true);
});


test('selected tractor collects only the chosen canister with one visible tether',()=>{
 const run=game();run(`world=[];let first=add('salvage','Water',forwardPoint(40),{good:'Water',r:3}),chosen=add('salvage','Food',forwardPoint(60),{good:'Food Rations',r:3});focusId=chosen.id;keyFlight('KeyB',{shiftKey:true})`);
 assert.equal(run('chosen.dead'),true);assert.equal(run('!!first.dead'),false);assert.equal(run('p.cargo["Food Rations"]'),1);assert.equal(run('beamShots.filter(b=>b.tractor).length'),1);
 run(`keyFlight('KeyB',{shiftKey:false})`);assert.equal(run('first.dead'),true);assert.equal(run('p.cargo.Water'),1);
});
test('selected tractor refuses distant or incompatible targets without changing navigation',()=>{
 const run=game();run(`let originalAuto=world.find(e=>e.kind==='station');maneuver('goto',originalAuto);let cargo=add('salvage','Distant cargo',forwardPoint(900),{good:'Water',r:3});focusId=cargo.id;collect(true)`);
 assert.equal(run('flight.auto'),run('originalAuto.id'));assert.equal(run('!!cargo.dead'),false);assert.equal(run('beamShots.length'),0);run('focusId=originalAuto.id;collect(true)');assert.equal(run('mode'),'flight');
});
test('selected tractor preserves excess cargo and rejects collection during transit',()=>{
 const run=game();run(`p.cargo.Water=holdSize()-1;let cargo=add('salvage','Water',flight.pos.slice(),{good:'Water',amount:4,r:3});focusId=cargo.id;collect(true)`);assert.equal(run('cargo.amount'),3);assert.equal(run('beamShots.length'),1);run(`transitStart(world.find(e=>e.kind==='lane'));p.cargo={};collect(true);collect()`);assert.equal(run('cargo.amount'),3);assert.equal(run('beamShots.length'),1);
});

test('perishable cargo decays at a flat independent rate rather than a percentage',()=>{
 const run=game();run(`p.cargo={'Luxury Food':20,'Alien Organisms':2,MOX:4,Water:3};updatePerishables(100)`);
 assert.equal(run('p.cargo["Luxury Food"]'),19);assert.equal(run('p.cargo["Alien Organisms"]'),1);assert.equal(run('p.cargo.MOX'),4);assert.equal(run('p.cargo.Water'),3);run('updatePerishables(150)');assert.equal(run('p.cargo.MOX'),3);assert.equal(run('p.cargo["Alien Organisms"]'),0);assert.equal(run('p.cargoAge["Luxury Food"]'),50);
});
test('cargo freshness persists across saves and pauses while docked or in menus',()=>{
 const run=game();run(`p.cargo={'Luxury Food':3};updatePerishables(60);p=JSON.parse(JSON.stringify(p));mode='menu';updatePerishables(100);mode='station';p.port='Manhattan';updatePerishables(100)`);assert.equal(run('p.cargo["Luxury Food"]'),3);assert.equal(run('p.cargoAge["Luxury Food"]'),60);run(`p.port=null;mode='flight';updatePerishables(40)`);assert.equal(run('p.cargo["Luxury Food"]'),2);
});
test('jettison and recovery preserve freshness and loose canisters also decay',()=>{
 const run=game();run(`world=[];p.cargo={'Luxury Food':2};updatePerishables(70);jettison(U.goods.findIndex(g=>g.name==='Luxury Food'));let pod=world[0];updatePerishables(20);focusId=pod.id;collect(true)`);assert.equal(run('p.cargo["Luxury Food"]'),2);assert.equal(run('p.cargoAge["Luxury Food"]'),90);run(`jettison(U.goods.findIndex(g=>g.name==='Luxury Food'));let loose=world[world.length-1];updatePerishables(10)`);assert.equal(run('loose.dead'),true);assert.equal(run('p.cargo["Luxury Food"]'),0);
});
test('perishables continue decaying in a trade lane and never become negative',()=>{
 const run=game();run(`p.cargo={MOX:1};p.cargoAge={MOX:249.99};transitStart(world.find(e=>e.kind==='lane'));updateFlight(.02)`);assert.equal(run('p.cargo.MOX'),0);run('updatePerishables(10000)');assert.equal(run('p.cargo.MOX'),0);
});
test('selling the last perishable resets freshness for a later purchase',()=>{
 const run=game();run(`p.port=sys().base;mode='station';p.cargo={'Luxury Food':2};p.cargoAge={'Luxury Food':75};counter.type='goods';counter.selected.goods=U.goods.findIndex(g=>g.name==='Luxury Food');counter.stock='hold';counter.qty=2;refreshCounter=()=>{};checkout('transact')`);assert.equal(run('p.cargo["Luxury Food"]'),0);assert.equal(run('p.cargoAge["Luxury Food"]'),undefined);
});


const namedSaveFixture=`let disk=new Map();localStorage.getItem=key=>disk.get(key)||null;localStorage.setItem=(key,value)=>disk.set(key,value);localStorage.removeItem=key=>disk.delete(key);save=()=>localStorage.setItem(slotKey(p.slot),JSON.stringify(p));p.port=sys().base;mode='station';mountViewer=()=>{};`;
test('named saves are independent snapshots and loading retains the replaced pilot',()=>{
 const run=game();run(namedSaveFixture+`p.credits=1234;p.cargo={Water:3};createNamedPilotSave('Before refit');let id=namedPilotSaves()[0].id;p.credits=5678;p.cargo.Water=8;loadNamedPilotSave(id)`);
 assert.equal(run('p.credits'),1234);assert.equal(run('p.cargo.Water'),3);assert.equal(run('mode'),'station');assert.equal(run('recoveryPilotSave().pilot.credits'),5678);assert.equal(run('namedPilotSaves().length'),1);
 run(`loadNamedPilotSave('recovery')`);assert.equal(run('p.credits'),5678);assert.equal(run('recoveryPilotSave().pilot.credits'),1234);
});
test('named saves require docking enforce capacity and preserve other records on deletion',()=>{
 const run=game();run(namedSaveFixture+`p.port=null;mode='flight'`);assert.equal(run(`createNamedPilotSave('Unsafe')`),false);run(`p.port=sys().base;mode='station';for(let i=0;i<20;i++)createNamedPilotSave('Save '+i)`);assert.equal(run(`createNamedPilotSave('Overflow')`),false);assert.equal(run('new Set(namedPilotSaves().map(row=>row.id)).size'),20);run('deleteNamedPilotSave(namedPilotSaves()[0].id)');assert.equal(run('namedPilotSaves().length'),19);
});
test('invalid or unreadable named saves cannot replace an active pilot',()=>{
 const run=game();run(namedSaveFixture+`localStorage.setItem(namedSavesKey,JSON.stringify([{id:'bad',name:'bad',pilot:{slot:'free'}}]));let current=p`);assert.equal(run('namedPilotSaves().length'),0);assert.equal(run(`loadNamedPilotSave('bad')`),false);assert.equal(run('p===current'),true);run(`localStorage.setItem=()=>{throw Error('quota')}`);assert.equal(run(`createNamedPilotSave('Quota')`),false);
});
test('failure to store a recovery checkpoint leaves the active slot untouched',()=>{
 const run=game();run(namedSaveFixture+`p.credits=1234;createNamedPilotSave('Old');let id=namedPilotSaves()[0].id;p.credits=5678;save();const write=localStorage.setItem;localStorage.setItem=(key,value)=>{if(key===recoverySaveKey)throw Error('quota');write(key,value)}`);
 assert.equal(run('loadNamedPilotSave(id)'),false);assert.equal(run('readStore(slotKey(p.slot),null).credits'),5678);assert.equal(run('p.credits'),5678);
});


const npcPortFixture=`world=[];let port=add('station','Dock',[0,0,0],{r:50}),other=add('station','Elsewhere',[0,0,4000],{r:50}),trader=add('traffic','Merchant',[0,0,-150],{r:6,model:0,yaw:0,pitch:0,roll:.2,vel:[0,0,30],cargo:{Water:7}});trader.routeDestination=port.id;startNpcPortVisit(trader,port);`;
test('merchant docks inside a port then relaunches continuously with a new manifest',()=>{
 const run=game();run(npcPortFixture+`let initial=trader.pos.slice();updateNpcPort(trader,0)`);assert.ok(run('dist(initial,trader.pos)')<1e-9);assert.equal(run('trader.vel[2]'),30);
 run('updateNpcPort(trader,trader.npcPort.duration)');assert.equal(run('trader.docked'),true);assert.equal(run('sensorVisible(trader)'),false);assert.equal(run('getE(trader.id)'),undefined);
 run('updateNpcPort(trader,6)');assert.equal(run('trader.npcPort.phase'),'launch');assert.equal(run('trader.docked'),false);assert.equal(run('trader.routeLeg'),1);assert.equal(run('trader.cargo.Water===7'),false);
 run('updateNpcPort(trader,3)');assert.equal(run('trader.npcPort'),null);assert.ok(Math.abs(run('V.len(trader.vel)')-35)<1e-8);assert.equal(run('trader.routePrevious'),run('port.id'));assert.ok(run('dist(trader.pos,port.pos)')>run('port.r'));
});
test('docked merchants cannot be targeted damaged or attract mines',()=>{
 const run=game();run(npcPortFixture+`updateNpcPort(trader,trader.npcPort.duration);trader.health=100;trader.maxHealth=100;hurt(trader,999)`);assert.equal(run('trader.health'),100);assert.equal(run('mineTargets().includes(trader)'),false);assert.equal(run('isHostile(trader)'),false);
});
test('attacks abort visible NPC approaches while patrols retain exterior holding patterns',()=>{
 const run=game();run(npcPortFixture+`trader.retaliating=true;updateNpcPort(trader,.1)`);assert.equal(run('trader.npcPort'),null);assert.equal(run('trader.docked'),false);run('trader.patrol=true');assert.equal(run('startNpcPortVisit(trader,port)'),false);
});
test('formation releases before the leader begins its independent docking approach',()=>{
 const run=game();run(npcPortFixture+`trader.npcPort=null;flight.auto=trader.id;flight.autoMode='formation';flight.throttle=1;startNpcPortVisit(trader,port)`);assert.equal(run('flight.auto'),null);assert.equal(run('flight.throttle'),0);
});


test('NPC arrival queue admits one approach at a time in request order',()=>{
 const run=game();run(npcPortFixture+`let second=add('traffic','Second',[0,0,160],{r:6,model:0,vel:[0,0,-20]}),third=add('traffic','Third',[160,0,0],{r:6,model:0,vel:[-20,0,0]});startNpcPortVisit(second,port);startNpcPortVisit(third,port);updateNpcPort(second,.2)`);
 assert.equal(run('second.npcPort.phase'),'queue');assert.ok(run('dist(second.pos,port.pos)')>run('port.r'));run('updateNpcPort(trader,trader.npcPort.duration);updateNpcPort(third,.1)');assert.equal(run('third.npcPort.phase'),'queue');run('updateNpcPort(second,.1)');assert.equal(run('second.npcPort.phase'),'approach');
});
test('departing merchants remain hidden until an occupied corridor clears',()=>{
 const run=game();run(npcPortFixture+`updateNpcPort(trader,trader.npcPort.duration);let otherShip=add('traffic','Arrival',[0,0,150],{r:6,model:0,vel:[0,0,0]});startNpcPortVisit(otherShip,port);updateNpcPort(trader,6)`);
 assert.equal(run('trader.npcPort.phase'),'launchqueue');assert.equal(run('trader.docked'),true);run('updateNpcPort(otherShip,otherShip.npcPort.duration);updateNpcPort(trader,.1)');assert.equal(run('trader.npcPort.phase'),'launch');assert.equal(run('trader.docked'),false);
});
test('player docking waits for civilian clearance then starts automatically',()=>{
 const run=game();run(npcPortFixture+`flight.pos=[0,0,130];flight.vel=[0,0,0];flight.throttle=0;maneuver('dock',port)`);
 assert.equal(run('mode'),'flight');assert.equal(run('flight.dockingWait'),run('port.id'));run(`for(let i=0;i<120*12&&mode==='flight';i++)updateFlight(1/120)`);assert.equal(run('mode'),'approach');assert.equal(run('flight.dockingWait'),null);
});
test('a pilot already cleared to wait can capture the berth after drifting away from its entry fix',()=>{
 const run=game();run(npcPortFixture+`flight.pos=[0,0,130];maneuver('dock',port);
 flight.pos=V.add(navigationPoint(port),[60,0,0]);flight.vel=[30,0,0];flight.speed=30;
 updateFlight(.05);var holding=mode==='flight'&&flight.speed<30&&flight.portRequest.port===port.id;
 updateNpcPort(trader,trader.npcPort.duration);updateFlight(.05);`);
 assert.equal(run('holding'),true);assert.equal(run('flight.sequence?.kind'),'dock');
});
test('destroyed or aborted queue members cannot reserve the corridor indefinitely',()=>{
 const run=game();run(npcPortFixture+`let next=add('traffic','Next',[0,0,150],{r:6,model:0,vel:[0,0,0]});startNpcPortVisit(next,port);trader.dead=true;updateNpcPort(next,.1)`);assert.equal(run('next.npcPort.phase'),'approach');run('next.retaliating=true;updateNpcPort(next,.1)');assert.equal(run('portCorridorBusy(port)'),false);
});


test('drive HUD exposes cruise countdown during autopilot and disruption time',()=>{
 const run=game();run(`flight.auto=world[0].id;flight.autoMode='goto';flight.charge=1.23`);assert.match(run('flightDriveStatus()'),/GO TO.*CRUISE CHARGING 1.2s/);run('p.cruiseDisabled=3.1');assert.match(run('flightDriveStatus()'),/CRUISE OFFLINE 4s/);
});
test('drive HUD distinguishes low thruster reserve from cruise and lane travel',()=>{
 const run=game();run('flight.thruster=8;flight.boost=true');assert.match(run('flightDriveStatus()'),/AFTERBURNER.*LOW THRUST/);run('flight.cruise=true');assert.equal(run('flightDriveStatus()'),'CRUISE');run(`transitStart(world.find(e=>e.kind==='lane'))`);assert.equal(run('flightDriveStatus()'),'TRADE LANE');
});

test('jump entry preserves incoming motion and joins the portal passage continuously',()=>{
 for(const kind of ['gate','hole']){const run=game();run(`let portal=world.find(e=>e.kind==='gate');portal.kind='${kind}';flight.pos=V.add(portal.pos,[10,5,-90]);flight.vel=[12,-3,72];flight.yaw=.6;flight.pitch=.2;flight.roll=.3;let initial=flight.pos.slice();transitStart(portal);let path=transit;updateTransit(0)`);
 assert.ok(run('dist(initial,flight.pos)')<1e-10);assert.ok(run('dist(flight.vel,[12,-3,72])')<1e-10);assert.equal(run('flight.yaw'),.6);
 assert.ok(run('dist(playerLanePose(path.entry,path.align).pos,playerLanePose(path.passage,0).pos)')<1e-10);assert.ok(run('dist(playerLanePose(path.entry,path.align).vel,playerLanePose(path.passage,0).vel)')<1e-10);
 run('updateTransit(path.align-1e-6);let before=flight.vel.slice();updateTransit(2e-6)');assert.ok(run('dist(before,flight.vel)')<.001);assert.equal(run(finite),true);
 }
});
test('jump passage velocity matches rendered movement and destination release points outward',()=>{
 const run=game();run(`let portal=world.find(e=>e.kind==='gate');flight.pos=V.add(portal.pos,[0,0,-90]);transitStart(portal);let path=transit;let error=Math.max(...[path.entry,path.passage].map(part=>{let age=part.duration*.4,e=1e-5;return dist(playerLanePose(part,age).vel,V.mul(V.sub(playerLanePose(part,age+e).pos,playerLanePose(part,age-e).pos),1/(2*e)))}));let destination=portal.destination;updateTransit(path.align+path.duration)`);
 assert.ok(run('error')<1e-5);assert.equal(run('p.system'),run('destination'));assert.equal(run('transit'),null);assert.equal(run('flight.speed'),60);assert.ok(run('V.dot(flight.vel,flight.direction[2])')>59.9);assert.equal(run(finite),true);
});

test('jump tunnel stays opaque and phase-continuous through the system handoff',()=>{
 const run=game();run(`let portal=world.find(e=>e.kind==='gate');flight.pos=V.add(portal.pos,[0,0,-90]);transitStart(portal);let duration=transit.align+transit.duration;let entryOpacity=jumpPresentation().opacity;updateTransit(duration-1e-6);let before=jumpPresentation();updateTransit(1e-6);let after=jumpPresentation()`);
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
test('remote, docked and transit scans cannot reveal changed manifests',()=>{
 const run=game();run(`world=[];flight.pos=[0,0,0];let e=makeEnemy([0,0,100]);e.cargo={Water:7};scanShip(e);e.cargo.Water=20;e.pos=[0,0,2000]`);assert.equal(run('scanShip(e)'),false);assert.equal(run('e.scanReport.cargo.Water'),7);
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
 const run=game();run(`let rendered=[];renderer.mesh=(key)=>rendered.push(key);p.mounts=[0,1];flight.view='chase';renderWorld(chaseCam(0));let external=rendered.slice();rendered=[];flight.view='cockpit';renderWorld(chaseCam(0))`);assert.equal(run(`external.includes('mounted-gun-0')&&external.includes('mounted-gun-1')&&external.includes('mounted-launcher-'+p.secondary)`),true);assert.equal(run(`rendered.includes('mounted-launcher-'+p.secondary)`),false);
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

test('the Foundry payment and conversation survive reload and change the next briefing',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');spawnLocal();startMission('story',0);advanceScene(true);
 p.mission.step=allStory()[0].steps.findIndex(s=>s.landingBrief);buildStage(false);let port=obj(),before=p.credits;dockAt(port);
 let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');`);
 assert.equal(run('p.credits-before'),1500);
 assert.equal(run('wardOnPad()'),true);
 run("launch()");assert.equal(run('mode'),'station');
 run("answerWard('crew');answerWard('warn');stored=JSON.stringify(p);startPilot('classic');launch();finishApproach()");
 assert.ok(run('wardLogEntry().includes(wardReplies.crew.answer)'));assert.equal(run('p.wardReply'),'crew');assert.equal(run('mode'),'flight');
 assert.equal(run('step().kind'),'sweep');
 run("while(step().kind==='sweep'){flight.pos=obj().pos.slice();updateLocalWorld(.1)}");
 assert.equal(run('step().kind'),'rescue');
 run("let rescue=obj();flight.pos=V.add(rescue.pos,[0,0,-500]);updateLocalWorld(.01);damageEscort(rescue,37);let enemy=obj();hurt(enemy,9999);stored=JSON.stringify(p);startPilot('classic')");
 assert.equal(run('world.find(e=>e.rescue).health'),143);
 assert.equal(run('world.filter(e=>e.rescueAttacker&&!e.dead).length'),1);
 run("hurt(obj(),9999)");assert.equal(run('world.filter(e=>e.rescueAttacker&&!e.dead).length'),3);
 run("damageEscort(world.find(e=>e.rescue),9999)");assert.equal(run('p.mission.n'),0);
 assert.equal(run('world.find(e=>e.rescue).health'),180);assert.equal(run('p.credits>=before+1500'),true);
 run("startMission('story',1)");assert.ok(run("ashbyDialogue('bar').some(([speaker,line])=>speaker==='Ward'&&line===wardReplies.crew.callback)"));
});

test('a pilot saved on the old final landing keeps that destination and balance',()=>{
 const run=game();
 run(`p=newPilot('classic');p.mission={source:'story',index:0,step:5,n:0,system:p.system};
 let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic')`);
 assert.equal(run('step().kind'),'dock');assert.equal(run('p.mission.step'),run('currentDef().steps.length-1'));
 assert.equal(run('p.mission.advancePaid'),undefined);
});

test('formation carries the Alder to the ambush with the same hull and identity',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();p.mission={source:'story',index:0,step:2,system:p.system,n:0};buildStage(false);
 let alder=obj();damageEscort(alder,45);flight.pos=V.add(alder.pos,[-60,0,0]);maneuver('formation',alder);
 for(let i=0;i<7200&&step().kind==='escort';i++)updateFlight(1/60)`);
 assert.equal(run('step().kind'),'kill');assert.equal(run('world.includes(alder)'),true);
 assert.ok(run('alder.health>0&&alder.health<=105&&p.mission.convoy.checkpoint[0]===alder.health'));assert.ok(run('dist(alder.pos,obj().pos)')<500);
});

test('Foundry requires both batteries, a surviving torpedo run, an impact and fighter clearance',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();const stage=allStory()[0].steps.findIndex(s=>s.kind==='assault');
 p.mission={source:'story',index:0,step:stage,n:1,system:p.system,foundryRevision:1};buildStage(false);
 const center=patrolAnchor(step());flight.pos=V.add(center,[0,280,-160]);updateLocalWorld(.01);
 let depot=world.find(e=>e.depot);hurt(depot,1e6);
 const remaining=world.filter(e=>e.depotSlot<2&&!e.dead).length;
 hurt(obj(),1e6);updateLocalWorld(.01);
 let lead=world.find(e=>e.bomber===0);damageEscort(lead,500);buildStage(false);
 depot=world.find(e=>e.depot);
 `);
 assert.equal(run('remaining'),1);
 assert.ok(run('!depot.dead&&world.filter(e=>e.bomber!==undefined&&!e.dead).length===1'));
 run(`for(let i=0;i<4000&&!bolts.some(b=>b.depotTorpedo);i++)updateDepotAssault(.01);
 let fish=bolts.find(b=>b.depotTorpedo);let range=dist(fish.pos,depot.pos);
 for(let i=0;i<1000&&fish.age<fish.ttl;i++)updateProjectile(fish,.01);`);
 assert.ok(run('range>100'));assert.ok(run('p.mission.assault.destroyed'));
 run('buildStage(false);updateLocalWorld(.01)');
 assert.equal(run('step().kind'),'assault');
 assert.equal(run('world.some(e=>e.depot)'),false);
 run('for(const e of world.filter(e=>Number.isInteger(e.depotSlot)))hurt(e,1e6);updateLocalWorld(.01)');
 assert.equal(run('step().kind'),'dock');assert.equal(run('p.chapter'),0);
});

test('the Foundry wings fly from their own sectors, recover a lost bearing and preserve a launched torpedo',()=>{
 const run=game(true);
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:allStory()[0].steps.findIndex(s=>s.kind==='assault'),n:0,system:p.system,foundryRevision:3};
 buildStage(false);const center=patrolAnchor(step()),mark=obj().pos.slice();
 const firstKiln=depotRallyShip(2).pos.slice();
 flight.pos=mark.slice();
 for(let i=0;i<340;i++)updateDepotAssault(.1);
 const scout=world.find(e=>e.scout);hurt(scout,1e5);
 damageEscort(depotRallyShip(2),200);damageEscort(depotRallyShip(3),32);
 const before=depotRallyShip(3).pos.slice();
 save();let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');`);
 assert.ok(run('dist(center,mark)>9000&&dist(firstKiln,before)>1000'));
 assert.ok(run('depotRallyShip(3).health===108&&dist(depotRallyShip(3).pos,before)===0&&!depotRallyShip(2)'));
 assert.equal(run('world.filter(e=>e.scout&&!e.dead).length'),1);
 run(`hurt(world.find(e=>e.scout&&!e.dead),1e5);updateDepotAssault(.1);
 const bearing=obj();flight.pos=V.add(center,[0,200,-400]);updateDepotAssault(.1);
 let core=world.find(e=>e.depot);hurt(core,1e5);hurt(world.find(e=>e.depotSlot===1),1e5);updateDepotAssault(.05);`);
 assert.ok(run('bearing.searchFix&&dist(bearing.pos,center)===0&&!core.dead&&p.mission.assault.rally.relief&&!p.mission.assault.inbound'));
 run(`hurt(world.find(e=>e.depotSlot===0),1e5);updateDepotAssault(.05);
 const bomber=depotRallyShip(3),startRun=bomber.pos.slice();
 for(let i=0;i<2500&&!bolts.some(b=>b.depotTorpedo);i++)updateDepotAssault(.1);
 const fish=bolts.find(b=>b.depotTorpedo),gunner=fish.source,firstPosition=fish.pos.slice();
 save();stored=JSON.stringify(p);startPilot('classic');core=world.find(e=>e.depot);
 let shot=bolts.find(b=>b.depotTorpedo);`);
 assert.ok(run('gunner===bomber.id&&dist(startRun,bomber.pos)>1000&&shot.source===depotRallyShip(3).id&&shot.victim===core.id&&shot.missileKind==="torpedo"'));
 assert.ok(run('dist(firstPosition,shot.pos)===0&&depotCameraActive()'));
 run(`leaveFlightBroadcast();for(let i=0;i<1000&&shot.age<shot.ttl;i++)updateProjectile(shot,.01);
 for(const e of world.filter(e=>Number.isInteger(e.depotSlot)&&!e.dead))hurt(e,1e5);
 const wreck=world.find(e=>e.siteKey===depotWreckKey),axis=[];
 visitStrikeCore(wreck,(_key,_mesh,pos)=>axis.push(pos));updateDepotAssault(2);
 const after=[];visitStrikeCore(wreck,(_key,_mesh,pos)=>after.push(pos));
 for(let i=0;i<1000&&step().kind==='assault';i++)updateDepotAssault(.1);
 save();stored=JSON.stringify(p);startPilot('classic');`);
 assert.ok(run('dist(axis[0],after[0])>2&&step().homeward&&!depotCameraActive()'));
 assert.ok(run('!patrolActor("kiln0")&&patrolActor("kiln1").health===108&&world.filter(q=>q.siteKey===depotWreckKey).length===1'));
});

test('depot gun crews slew their turrets and fire from the rendered fittings',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();const stage=allStory()[0].steps.findIndex(s=>s.kind==='assault');
 p.mission={source:'story',index:0,step:stage,n:0,system:p.system,foundryRevision:3};
 buildStage(false);const center=patrolAnchor(step());const s=p.mission.assault;s.approach='base';s.engaged=true;buildStage(false);
 const core=world.find(e=>e.depot),west=world.find(e=>e.depotSlot===0);
 flight.pos=V.add(west.pos,[-120,45,-155]);west.fire=0;
 for(let i=0;i<180&&!bolts.some(b=>b.source===west.id);i++)updateDefenseBattery(west,flight,.05);
 const shot=bolts.find(b=>b.source===west.id);const pose=defenseBatteryPose(west,+shot.mount.slice(1));rememberDepotRally();
 const hit=weaponRayContact(V.add(center,[0,0,-250]),[0,0,1],core,500);
 const miss=weaponRayContact(V.add(center,[52,42,-250]),[0,0,1],core,500);`);
 assert.ok(run('west.yardBattery&&shot.who==="enemy"&&dist(shot.pos,pose.muzzle)<1e-8&&hit&&!miss'));
 assert.ok(run('s.rally.ships.foe0.batteries.length===2&&s.rally.ships.foe0.batteryReload.some(t=>t>0)'));
});

test('losing both Foundry bombers restarts their approach without duplicating guns or scouts',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();p.mission={source:'story',index:0,step:allStory()[0].steps.findIndex(s=>s.kind==='assault'),n:0,system:p.system,foundryRevision:3};
 buildStage(false);flight.pos=obj().pos.slice();
 for(let i=0;i<500;i++)updateDepotAssault(.1);
 flight.pos=patrolAnchor(step());updateDepotAssault(.1);
 for(const e of world.filter(e=>e.depotSlot<2))hurt(e,1e5);
 updateDepotAssault(.1);
 damageEscort(depotRallyShip(2),1e5);damageEscort(depotRallyShip(3),1e5);updateDepotAssault(.1);`);
 assert.ok(run('world.filter(e=>e.depot&&!e.dead).length===1&&world.filter(e=>e.depotFlight!==undefined&&!e.dead).length===4'));
 assert.ok(run('p.mission.assault.inbound&&!p.mission.assault.rally.runJoined&&dist(depotRallyShip(2).pos,flight.pos)>15000'));
 assert.ok(run('world.filter(e=>e.depotSlot>=2&&!e.dead).length===4&&p.mission.assault.down.length===2'));
});

test('previously saved depot search remembers a lost scout and reaches the depot if both scouts are destroyed',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:allStory()[0].steps.findIndex(s=>s.kind==='assault'),system:p.system,n:0,assault:{down:[],approach:'signal',scoutTravel:0,wingLost:false,engaged:false,inbound:false,destroyed:false,bomberHull:[140,140],runTime:0,nextVolley:[0,0]}};
 buildStage(false);let fix=obj();let center=patrolAnchor(step());flight.pos=fix.pos.slice();
 updateDepotAssault(.1);let first=obj();hurt(first,10000);
 let checkpoint=JSON.stringify(p);p=JSON.parse(checkpoint);spawnLocal(true);
 const scouts=world.filter(e=>e.scout&&!e.dead);
 hurt(scouts[0],10000);
 let course=obj();flight.pos=center.slice();
 for(let i=0;i<500&&p.mission.assault.approach==='trail';i++)updateDepotAssault(.01);
 `);
 assert.equal(run('scouts.length'),1);
 assert.equal(run('course.searchFix'),true);
 assert.equal(run('p.mission.assault.approach'),'base');
 assert.equal(run('world.filter(e=>e.depotSlot>=2&&!e.dead).length'),0);
 assert.equal(run('world.some(e=>e.searchWing&&!e.dead)'),true);
 assert.equal(run('world.filter(e=>e.depotSlot<2&&!e.dead).length'),2);
});

test('Isar incident resumes in flight, retains combat losses and leaves a wreck after the cutters report',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();p.mission={source:'story',index:0,step:1,n:0,system:p.system,foundryRevision:1};
 buildStage(false);flight.pos=V.add(isarSite(),[0,0,-980]);updateLocalWorld(.1);
 let approachOnly=p.mission.isar.phase==='approach';flight.pos=V.add(isarSite(),[100,0,-150]);
 for(let i=0;i<435;i++)updateIsarIncident(.1);
 let before=obj().pos.slice();p=JSON.parse(JSON.stringify(p));buildStage(false);let after=obj().pos.slice();
 let trails=0;drawIsarSalvo({mesh:()=>{},glow:()=>{},beam:()=>trails++});
 for(let i=0;i<40;i++)updateIsarIncident(.1);
 const fighters=world.filter(e=>e.isarFoe&&!e.dead);hurt(fighters[1],1e6);
 fighters[2].pos=V.add(fighters[2].pos,[70,0,50]);fighters[2].health=19;updateIsarIncident(.1);
 const lastPos=fighters[2].pos.slice();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 `);
 assert.equal(run('approachOnly'),true);assert.ok(run('dist(before,after)<.001'));
 assert.equal(run('trails'),5);assert.equal(run('fighters.length'),5);
 assert.equal(run('world.filter(e=>e.isarFoe&&!e.dead).length'),4);
 assert.equal(run("dist(lastPos,world.find(e=>e.isarKey==='strike2').pos)"),0);
 assert.equal(run("world.find(e=>e.isarKey==='strike2').health"),19);
 run("for(const e of world.filter(e=>e.isarFoe))hurt(e,1e6);updateIsarIncident(.1)");
 assert.equal(run('step().kind'),'incident');assert.equal(run('p.mission.isar.phase'),'search');
 assert.equal(run("world.filter(e=>e.isarRole==='rescue').length"),2);
 run("for(let i=0;i<300&&step().kind==='incident';i++)updateIsarIncident(.1);spawnLocal(true)");
 assert.equal(run('p.mission.isar.phase'),'lane');
 run("let entry=obj();flight.pos=entry.pos.slice();interact(entry);manualFlight()");
 assert.equal(run('p.mission.isar.leg'),0);
 run("while(step().kind==='incident'){entry=obj();flight.pos=entry.pos.slice();interact(entry);while(transit)updateTransit(.1)}");
 assert.equal(run('step().kind'),'escort');assert.equal(run("world.filter(e=>e.kind==='isarWreck').length"),2);
});

test('the relay jams both directions, the pursuit can survive and the whole convoy reaches Foundry',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:2,n:0,system:p.system,foundryRevision:2};buildStage(false);
 let leader=obj(),cargo=leader.freighters.slice(),[entry,relay]=leader.rings;
 flight.pos=V.add(leader.pos,[40,10,-35]);maneuver('formation',cargo[1]);advanceFoundryConvoy(leader,.02);
 const ride=transit.path;
 while(step().kind==='escort'){updateFormationLane(.05);advanceFoundryConvoy(leader,.05)}`);
 assert.ok(run('!transit&&[entry,relay,getE(entry.mate),getE(relay.mate)].every(laneOffline)'));
 assert.ok(run('dist(leader.pos,getE(entry.mate).pos)<100&&dist(cargo[1].pos,flight.pos)<70'));
 run(`transitStart(relay);let denied=!transit;
 damageEscort(cargo[2],32);for(const e of world.filter(e=>e.mission&&e.kind==='enemy'))hurt(e,1e4);
 let wing=world.filter(e=>e.pursuer!==undefined&&!e.dead);hurt(wing[0],1e4);`);
 assert.ok(run("denied&&step().kind==='escape'&&!laneOffline(relay)&&wing.length===3&&cargo.every(e=>world.includes(e))"));
 run(`flight.pos=V.add(relay.pos,[0,90,-70]);
 for(let i=0;i<2000&&p.mission.convoy.phase!=='arrive';i++)advanceFoundryConvoy(leader,.05);
 let atEnd=dist(leader.pos,getE(relay.mate).pos);advanceFoundryConvoy(leader,30)`);
 assert.ok(run("atEnd<.01&&p.mission.convoy.phase==='arrive'&&step().kind==='escape'"));
 run(`flight.pos=V.add(leader.pos,[0,30,-40]);advanceFoundryConvoy(leader,.1);
 for(let i=0;i<220&&step().kind==='escape';i++)advanceFoundryConvoy(leader,.1)`);
 assert.ok(run("step().landingBrief==='alder'&&cargo.every(s=>s.kind==='traffic'&&s.routeDestination)&&cargo[2].health===118&&wing.slice(1).every(s=>s.fleeing&&!s.dead)"));
});

test('a convoy save restores coupling, hulls and the pursuit, and a lost freighter retries the escape',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();p.mission={source:'story',index:0,step:4,n:0,system:p.system,foundryRevision:2};
 buildStage(false);let lead=obj(),escort=world.find(e=>e.pursuer===2);escort.health=29;escort.pos=V.add(escort.pos,[22,43,51]);
 const savedEnemy=escort.pos.slice();hurt(world.find(e=>e.pursuer===1),1e4);damageEscort(lead.freighters[1],24);
 flight.pos=V.add(lead.pos,[0,10,-15]);maneuver('formation',lead);
 while(p.mission.convoy.phase==='evade')advanceFoundryConvoy(lead,.1);
 flight.pos=V.add(lead.pos,[-10,20,-25]);advanceFoundryConvoy(lead,.01);
 for(let i=0;i<20;i++){updateFormationLane(.05);advanceFoundryConvoy(lead,.05)}
 saveFoundryFlight();p.loc={pos:flight.pos.slice(),yaw:flight.yaw,pitch:flight.pitch};
 let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');lead=obj();`);
 assert.ok(run('transit?.formation===lead.id&&lead.freighters[1].health===126'));
 assert.ok(run('world.filter(e=>e.pursuer!==undefined).length===2&&world.some(e=>e.pursuer===2&&e.health===29&&dist(e.pos,savedEnemy)<.01)'));
 run(`manualFlight();saveFoundryFlight();stored=JSON.stringify(p);startPilot('classic');
 let separate=!transit;damageEscort(obj().freighters[1],1e5)`);
 assert.ok(run("separate&&!transit&&p.mission.convoy.phase==='evade'&&obj().freighters.every(e=>e.health===150)&&world.filter(e=>e.pursuer!==undefined).length===3"));
});

test('Iona answers Rook on the pad and Ward remembers her gift on the next assignment',()=>{
 const run=game();
 run(`mountViewer=()=>{};p=newPilot('classic');p.port='Pittsburgh';mode='station';
 p.mission={source:'story',index:0,landingBrief:'alder'};answerWard('iona');answerWard('crew');`);
 assert.ok(run("p.wardReply==='iona'&&wardLogEntry().includes('<b>Iona</b>')&&wardLogEntry().includes(wardReplies.iona.answer)"));
 run("startMission('story',1)");
 assert.ok(run("ashbyDialogue('bar').some(([speaker,line])=>speaker==='Ward'&&line===wardReplies.iona.callback)"));
});

test('both Hearth recruitment conversations survive reload and lead to a docked ship handover',()=>{
 for(const concern of ['lonner','ship']){
  const run=game();
  run(`mountViewer=()=>{};readStore=()=>null;startPilot('classic');`);
  assert.ok(run("mode==='station'&&lastPortTab==='bar'&&!p.mission&&p.port==='Manhattan'"));
  run("stationPage('outfit');hearthAction('accept');launch()");
  assert.ok(run("mode==='station'&&!p.mission&&p.recruitment.outfit===0"));
  run(`stationPage('bar');hearthAction('next');let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
  while(p.recruitment.bar<hearthMeetings.bar.length)hearthAction('next');
  hearthAction('${concern}');stationPage('outfit');hearthAction('next');stored=JSON.stringify(p);startPilot('classic');`);
  assert.ok(run(`lastPortTab==='outfit'&&p.recruitment.outfit===1&&p.hearthConcern==='${concern}'`));
  run("while(p.recruitment.outfit<=hearthMeetings.outfit.length)hearthAction('next');stationPage('bar');stationPage('outfit');hearthAction('accept')");
  assert.ok(run("mode==='station'&&!p.recruitment&&p.mission.index===0&&step().kind==='meet'"));
  run("stored=JSON.stringify(p);startPilot('classic');launch();finishApproach()");
  assert.ok(run("mode==='flight'&&p.port===null&&step().kind==='meet'&&obj().name.includes('Ward')&&radio.speaker==='Ward'"));
  run("startMission('story',1)");
  assert.ok(run(`ashbyDialogue('bar').some(([speaker,line])=>speaker==='Kade'&&line===hearthConcerns['${concern}'].callback)`));
 }
});

test('the patrol diverts together, keeps Linden with Cinder, and waits for the survivor’s recorder',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 const clearAmbientRaiders=()=>{world=world.filter(e=>e.mission||!isHostile(e))};
 clearAmbientRaiders();const stages=allStory()[0].steps;
 p.mission={source:'story',index:0,step:stages.findIndex(x=>x.kind==='sweep'),n:0,system:p.system,foundryRevision:3};
 buildStage(false);let ward=obj(),start=ward.pos.slice();flight.pos=V.add(start,[0,1300,0]);updatePatrol(step(),50);
 let waited=!p.mission.patrol.met;flight.pos=start.slice();updatePatrol(step(),.1);
 for(let i=0;i<460&&step().kind==='sweep';i++){flight.pos=ward.pos.slice();updateLocalWorld(.1)}
 let craft=obj(),guard=patrolActor('linden'),wingman=patrolActor('lindenTwo');
 flight.pos=V.add(craft.pos,[0,30,-190]);updateLocalWorld(.01);hurt(wingman,9999,9999,undefined,false);
 damageEscort(craft,32);while(step().prison)hurt(obj(),9999);
 flight.pos=V.add(craft.pos,[0,0,-1500]);updatePatrol(step(),50);
 let waitedForReport=!p.mission.patrol.reportTime;
 flight.pos=V.add(craft.pos,[0,30,-100]);
 for(let i=0;i<250;i++)updateLocalWorld(.1);
 let savedHull=craft.health,tender=patrolActor('tender'),positions=[tender.pos.slice(),guard.pos.slice(),ward.pos.slice()];
 savePatrol();p=JSON.parse(JSON.stringify(p));spawnLocal(true);clearAmbientRaiders();
 `);
 assert.ok(run('waited&&waitedForReport&&dist(positions[2],start)>700'));
 assert.ok(run("step().kind==='relief'&&patrolActor('cinder').health===savedHull&&savedHull>0&&savedHull<=148&&!patrolActor('lindenTwo')"));
 assert.ok(run("dist(patrolActor('tender').pos,positions[0])<.001&&dist(patrolActor('linden').pos,positions[1])<.001"));
 run(`craft=patrolActor('cinder');ward=patrolActor('ward');flight.pos=V.add(craft.pos,[0,20,-80]);
 while(step().kind==='relief')updateLocalWorld(.1);
 const fix=obj();flight.pos=V.add(fix.pos,[0,6100,0]);
 for(let i=0;i<480;i++)updateLocalWorld(.1);let neededFix=step().kind==='search';
 flight.pos=fix.pos.slice();for(let i=0;i<80&&step().kind==='search';i++)updateLocalWorld(.1);
 let kestrel=obj();flight.pos=V.add(kestrel.pos,[0,30,-150]);updateLocalWorld(.01);
 while(step().kind==='rescue')hurt(obj(),9999);
 let sameKestrel=kestrel===obj();for(let i=0;i<410&&step().kind==='statement';i++)updateLocalWorld(.1);`);
 assert.ok(run("neededFix&&sameKestrel&&step().kind==='assault'&&kestrel.kind==='traffic'"));
 assert.ok(run("dist(patrolActor('linden').pos,craft.pos)<180&&p.mission.patrol.serviced&&craft.health===180"));
});

test('Cinder transmits before contact, the wing preserves its diversion and a second section can join a live fight',()=>{
 const run=game(true);
 run(`p=newPilot('classic');spawnLocal();enterFlight();const stages=allStory()[0].steps;
 p.mission={source:'story',index:0,step:stages.findIndex(s=>s.kind==='sweep'),n:0,system:p.system,foundryRevision:3};
 buildStage(false);let ward=patrolActor('ward');flight.pos=ward.pos.slice();maneuver('formation',ward);
 p.mission.patrol.met=true;p.mission.patrol.sweepTime=44.95;updatePatrol(step(),.1);
 let craft=obj(),start=craft.pos.slice(),m=p.mission;
 const firstPair=world.filter(e=>e.rescueAttacker);
 const calls=[];say=(line,speaker)=>calls.push(line);
 flight.pos=V.add(start,[0,60,-9000]);for(let i=0;i<210;i++)updateRescueCraft(craft,dist(flight.pos,start),.1);
 save();let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 m=p.mission;craft=world.find(e=>e.rescue);ward=patrolActor('ward');`);
 assert.ok(run('m.patrol.outerSweep&&m.intercept.fireReport&&m.intercept.lamp&&!m.rescueEngaged&&flight.auto===ward.id'));
 assert.ok(run('firstPair.length===2&&firstPair.every(e=>dist(e.pos,start)>3500)&&dist(start,patrolPoint([1730,640,690]))>12400'));
 assert.ok(run('calls.includes(patrolRadio.beacon[1])&&calls.includes(step().distress)&&craft.scale===13'));
 run(`flight.pos=V.add(start,[100,45,-1350]);const mergePoint=flight.pos.slice();
 updateRescueCraft(craft,1400,.1);const first=world.find(e=>e.rescueAttacker);
 first.fittingHealth={'0':3};for(let i=0;i<253;i++)updateRescueCraft(craft,1400,.1);
 const wave=world.filter(e=>e.rescueAttacker&&!e.dead);save();stored=JSON.stringify(p);startPilot('classic');`);
 assert.ok(run('!flight.auto&&p.mission.n===0&&p.mission.intercept.reserve&&wave.length===5&&world.filter(e=>e.rescueAttacker).length===5'));
 assert.equal(run("world.find(e=>e.rescueSlot===0).fittingHealth['0']"),3);
 run(`flight.pos=V.add(start,[0,0,-250]);damageEscort(world.find(e=>e.rescue),1e5);`);
 assert.ok(run('p.mission.rescueEngaged&&!p.mission.intercept.reserve&&p.mission.intercept.checkpoint&&dist(flight.pos,mergePoint)===0&&world.filter(e=>e.rescueAttacker&&!e.dead).length===2'));
});

test('Kestrel crosses the search course with pursuers and resumes the same turn after reloading',()=>{
 const run=game(true);
 run(`p=newPilot('classic');spawnLocal();enterFlight();const stages=allStory()[0].steps;
 p.mission={source:'story',index:0,step:stages.findIndex(s=>s.kind==='search'),n:0,system:p.system,foundryRevision:3,patrol:{outerSweep:true,ships:{},searchTime:30}};
 buildStage(false);const fix=obj();flight.pos=V.add(fix.pos,[0,0,-4400]);maneuver('goto',fix);updatePatrol(step(),.1);
 const heardWithRange=step().kind==='search'&&!p.mission.patrol.swept&&p.mission.patrol.heard;
 for(let i=0;i<72&&step().kind==='search';i++)updatePatrol(step(),.1);
 let scout=obj(),start=scout.pos.slice();const heldCourse=flight.auto===scout.id&&flyingPatrolCourse(scout);
 for(let i=0;i<90;i++)updateRescueCraft(scout,3000,.1);
 damageEscort(scout,20,28,'laser');save();const point=scout.pos.slice(),stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');scout=world.find(e=>e.rescue);`);
 assert.ok(run('heardWithRange&&heldCourse&&dist(start,scout.pos)>500&&dist(scout.pos,point)===0&&scout.health===90&&scout.shield===8'));
 assert.ok(run('world.filter(e=>e.rescueAttacker&&!e.dead).length===5&&world.filter(e=>e.name.startsWith("Broken towers ·")&&e.supplyArm).length===2'));
 run('updateRescueCraft(scout,1000,.1);const merge=p.mission.intercept.merged;damageEscort(scout,20,16,"laser")');
 assert.ok(run('p.mission.rescueEngaged&&merge>9&&scout.health===80&&scout.shield===0&&dist(scout.pos,point)<10'));
});

test('the guard breaks off a pursuit at Cinder and loading tower trusses leave open space between members',()=>{
 const run=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();const stages=allStory()[0].steps;
 const offset=patrolPoint(cinderDistressOffset);
 p.mission={source:'story',index:0,step:stages.findIndex(s=>s.kind==='search'),system:p.system,n:0,patrol:{outerSweep:true,ships:{},transport:{pos:offset,health:120}}};buildStage(false);
 const guard=patrolActor('linden'),cinder=patrolActor('cinder');guard.retaliating=true;
 const assigned=returnToPrisonGuard(guard);for(let i=0;i<600;i++)movePatrolActor(guard,.1);
 const tower=world.find(e=>e.supplyArm&&e.name.includes('lifting head')),basis=V.basis(tower.yaw,tower.pitch,tower.roll);
 const ray=(x,y)=>weaponRayContact(mountToWorld([x,y,-4],tower.pos,basis,tower.scale),basis[2],tower,300);`);
 assert.ok(run('assigned&&dist(guard.pos,cinder.pos)<175'));
 assert.ok(run('ray(-2.15,-.39)&&!ray(0,1.4)'));
});

test('prior convoy saves keep active rescue targets and the pad gains the new outbound sweep',()=>{
 for(const [oldStep,landing,kind,name] of [[6,true,'sweep',undefined],[6,false,'rescue','Prison transport Cinder 19'],[7,false,'rescue','Kestrel Four'],[8,false,'assault',undefined],[9,false,'dock','Pittsburgh']]){
  const run=game();
  run(`mountViewer=()=>{};p=newPilot('classic');p.port=${landing?"'Pittsburgh'":"null"};
  p.mission={source:'story',index:0,step:${oldStep},n:0,system:p.system,foundryRevision:2,advancePaid:1500};
  if(${landing})p.mission.landingBrief='alder';
  let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic')`);
  assert.equal(run('step().kind'),kind);assert.equal(run('step().targetName'),name);assert.equal(run('p.mission.advancePaid'),1500);
 }
});

test('raider losses and damage reload by ship, and a lost command fighter retries the rescue checkpoint',()=>{
 const run=game();run(`p=newPilot('classic');spawnLocal();enterFlight();const prison=allStory()[0].steps.findIndex(s=>s.prison);
 p.mission={source:'story',index:0,step:prison,n:0,system:p.system,foundryRevision:3};
 buildStage(false);flight.pos=V.add(obj().pos,[0,20,-400]);updateLocalWorld(.01);
 let raiders=world.filter(e=>e.rescueAttacker);hurt(raiders[1],9999,9999,undefined,false);
 raiders[0].health=83;raiders[0].shield=23;raiders[0].pass=V.add(raiders[0].pos,[230,120,80]);
 const lastPos=raiders[0].pos.slice();savePatrol();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 const active=world.filter(e=>e.rescueAttacker);const survivor=active[0];
 let center=world.find(e=>e.rescue),w=patrolActor('ward');
 launchBolt(w.pos,[0,0,1],{source:w.id,victim:center.id});hurt(w,9999,9999,undefined,false);`);
 assert.ok(run("active.length===1&&survivor.rescueSlot===0&&survivor.health===83&&survivor.shield===23&&dist(survivor.pos,lastPos)<.001&&!!survivor.pass"));
 assert.ok(run("step().prison&&p.mission.n===0&&obj().rescue&&!p.mission.rescueContacts&&!bolts.some(b=>b.source===w.id)&&patrolActor('ward').health===120"));
});

test('Cinder has a narrow hittable stern, and hull repair needs the tender to reach the plating',()=>{
 const run=game();run(`p=newPilot('classic');spawnLocal();enterFlight();const stages=allStory()[0].steps,prison=stages.find(s=>s.prison),pos=patrolAnchor(prison);
 p.mission={source:'story',index:0,step:stages.findIndex(s=>s.kind==='relief'),n:0,system:p.system,foundryRevision:3,patrol:{ships:{},reportTime:20,sweepTime:45,repairCalled:true,transport:{health:118,pos}}};
 buildStage(false);let c=patrolActor('cinder'),t=patrolActor('tender');
 let side=entityRayHit(V.add(pos,[20,30,0]),[0,-1,0],c),stern=entityRayHit(V.add(pos,[0,30,-28]),[0,-1,0],c);
 let before=c.health;movePatrolActor(t,.1);let distant=c.health;
 for(let i=0;i<2000&&!p.mission.patrol.repairTime;i++)movePatrolActor(t,.05);
 let seam=prisonBreachPoint(c,V.basis(c.yaw,c.pitch)),nose=V.add(t.pos,V.mul(V.basis(t.yaw,t.pitch)[2],t.scale*2.1));
 for(let i=0;i<380;i++)movePatrolActor(t,.05);`);
 assert.equal(run('side'),null);assert.ok(run('stern>0&&before===distant&&dist(seam,nose)<2.7&&c.health>150&&p.mission.patrol.serviced'));
});

test('Ward leads the return, diverts to his own berth and pays the remaining balance once across reloads',()=>{
 const run=game();
 run(`p=newPilot('classic');p.port=null;spawnLocal();enterFlight();
 const stages=allStory()[0].steps;
 p.mission={source:'story',index:0,step:stages.findIndex(s=>s.homeward),system:p.system,n:0,advancePaid:1500,foundryRevision:3};
 buildStage(false);let ward=patrolActor('ward'),port=obj(),funds=p.credits,initial=dist(ward.pos,port.pos);
 movePatrolActor(ward,.5);maneuver('formation',ward);
 for(let i=0;i<380;i++)tickReturnFlight(.1);`);
 assert.ok(run("dist(ward.pos,port.pos)<initial&&p.mission.patrol.wardDiverted&&flight.auto===port.id&&p.credits===funds"));
 run(`for(let i=0;i<100;i++)tickReturnFlight(.1);const privateChannel=p.mission.patrol.homeHeard;
 for(let i=0;i<10000&&!p.mission.patrol.wardArrived;i++)movePatrolActor(ward,.1);
 let reachedPort=ward.npcPort?.port===world.find(e=>e.name==='Newark Station').id;
 let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic')`);
 assert.ok(run("reachedPort&&!patrolActor('ward')&&p.mission.patrol.homeHeard===privateChannel&&p.credits===funds+3000"));
 run(`for(let i=0;i<500;i++)tickReturnFlight(.1);dockAt(obj());`);
 assert.ok(run("cinema.frames.length===ClassicStory[0].outro.length&&p.chapter===1&&p.credits===funds+3000&&homewardLogEntry().includes('sister')"));
});

test('an early landing carries the unheard return calls into the debrief and settles old patrol accounts',()=>{
 const run=game();run(`p=newPilot('classic');spawnLocal();enterFlight();
 const stages=allStory()[0].steps;
 p.mission={source:'story',index:0,step:stages.findIndex(s=>s.homeward),system:p.system,n:0};
 buildStage(false);let funds=p.credits;tickReturnFlight(8);dockAt(obj());`);
 assert.ok(run("p.chapter===1&&p.credits===funds+ClassicStory[0].reward&&cinema.frames[0].speaker==='Elias Rook'"));
 assert.ok(run("cinema.frames.length===homewardCalls.length-1+ClassicStory[0].outro.length&&p.homewardRecorded"));
});

test('Foundry pays first and leaves the job board open until Rook earns the independent dispatch',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');p.port='Pittsburgh';spawnLocal();
 p.mission={source:'story',index:0,step:ClassicStory[0].steps.length-1,n:0,system:p.system,foundryRevision:3};
 buildStage(false);dockAt(obj());advanceScene(true);stationPage('dispatch');
 const initial=pilotWorth(),locked=ui.innerHTML.includes('3,500 cr in net worth')&&ui.innerHTML.includes('Local contracts');
 const unable=startMission('story',1)===false;let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 p.port='Manhattan';stationPage('bar');const hidden=!ui.innerHTML.includes('Meet Kade and Ward');
 p.credits+=3499;save();const lastCredit=progressionSummary();p.credits++;
 const job=jobs()[0];p.mission={source:'job',index:0,def:job,step:0,n:0,system:p.system};
 sendAshbyInvitation();const quiet=belowDispatchRank(3)&&!p.ashbyInvited&&startMission('story',1)===false&&p.mission.source==='job';
 p.mission=null;stationPage('bar');const offered=ui.innerHTML.includes('Meet Kade and Ward')&&radio.speaker==='Kade';
 p.credits-=3400;save();stored=JSON.stringify(p);startPilot('classic');stationPage('bar');
 const notices=p.log.filter(line=>line.includes('Kade and Ward are waiting')).length;
 p.port='Pittsburgh';startMission('story',1);const route=p.ashbyCourse&&!p.mission&&obj().name==='Manhattan';
 save();stored=JSON.stringify(p);startPilot('classic');const nav=p.ashbyCourse&&!p.mission&&invitedPort().name==='Manhattan';
 p.port='Manhattan';stationPage('bar');startMission('story',1);`);
 assert.ok(run('locked&&unable&&hidden&&quiet&&offered'));assert.equal(run('p.storyWork.target'),run('initial+3500'));
 assert.match(run('lastCredit'),/1 cr in net worth/);assert.ok(run('pilotRank()===3&&notices===1&&route&&nav&&!p.ashbyCourse&&ashbyAtHearth()'));
});
test('the pardon releases the wealth table and independent pilots keep earned frontier ranks after spending',()=>{
 const run=game(true);
 run("p=newPilot('classic');p.chapter=13;p.credits=0;const holdings=pilotWorth();beginStoryInterval();");
 assert.ok(run("!p.storyWork&&p.rank===18&&pilotRank()===18"));
 run("p.credits=177493-holdings-1");
 assert.match(run("progressionSummary()"),/1 cr in net worth to rank 19/);
 run("p.credits++;pilotRank();p.credits=0");
 assert.equal(run("pilotRank()"),19);
 run("p=newPilot('free');p.credits=0;const otherAssets=pilotWorth();p.credits=2409599-otherAssets-1");
 assert.equal(run("pilotRank()"),37);
 run("p.credits++;pilotRank()");
 assert.equal(run("p.rank"),38);
 run("p.credits=rankThresholds[39]-otherAssets;pilotRank()");
 assert.equal(run("p.rank"),40);
 assert.match(run('progressionSummary()'),/maximum rank/);
});
test('classic chapter earnings use each paid-off pilot’s worth and direct handoffs keep their ranks',()=>{
 const run=game(true);
 for(const [chapter,gain,rank] of [[1,3500,2],[2,5200,4],[3,7000,6],[4,10000,8],[5,16000,10],[6,0,12],[7,36000,13],[8,30000,15],[9,0,17],[10,0,17],[11,0,17],[12,0,17]]){
  run(`p=newPilot('classic');p.chapter=${chapter};p.credits=400000;beginStoryInterval();`);
  assert.equal(run('pilotRank()'),rank);
  if(!gain){assert.equal(run('currentStoryWork().target'),null);continue}
  run(`p.credits+=${gain}-1`);assert.equal(run('belowDispatchRank('+String(rank+1)+')'),true);
  run('p.credits++;save();p.credits=0');assert.equal(run('pilotRank()'),rank+1);
 }
});

test('both Lonner leads survive a saved conversation and change Kade’s prisoner handoff',()=>{
 for(const question of ['faces','windows']){
  const run=game();
  run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=1;p.port='Manhattan';spawnLocal();stationPage('bar');
   const invited=ui.innerHTML.includes('Meet Kade and Ward');startMission('story',1);ashbyAction('next');ashbyAction('later');
   let independent=!p.mission&&p.ashbyBookmark===1;startMission('story',1);
   const resumed=p.mission.ashby.line===1;
   const finishRoom=()=>{const s=p.mission.ashby;while(s.line<ashbyDialogue(s.room).length-1)ashbyAction('next')};
   finishRoom();ashbyAction('accept');launch();
   finishRoom();ashbyAction('${question}');ashbyAction('next');
   let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');ashbyAction('open');`);
  assert.ok(run("invited&&resumed&&independent&&mode==='station'&&p.ashbyClearance"));
  assert.ok(run(`p.mission.ashby.room==='after'&&ui.innerHTML.includes(ashbyQuestions['${question}'].reply)`));
  run(`finishRoom();ashbyAction('follow');finishRoom();ashbyAction('leave');
   let atPad=p.port==='Manhattan'&&step().kind==='crossing';
   const st=currentDef().steps;p.mission.step=st.findIndex(s=>s.livePod);p.system='Colorado';p.port=null;spawnLocal();enterFlight();
   const pod=obj();p.cargo.Water=holdSize();flight.pos=pod.pos.slice();interact(pod);
   const carried=p.cargo.Water===holdSize()&&load()===holdSize()&&p.mission.prisoner;
   flight.pos=obj().pos.slice();for(let i=0;i<140;i++)updateAshbyGate(1);
   progressStage();arrive('New York');flight.pos=custodyFort().pos.slice();
   for(let i=0;i<20;i++)updateCustodyEscort(1);
   for(const e of world.filter(q=>q.custodyRole&&!q.custodyAlly))hurt(e,1e5);
   for(let i=0;i<26;i++)updateCustodyEscort(1);
   flight.pos=V.add(receivingShip().pos,[0,200,0]);
   for(let i=0;i<70&&step().kind==='custody';i++)updateCustodyEscort(1);
   const targetShip=obj(),rightHull=targetShip.carrier&&targetShip.model===36;dockAt(targetShip);const finalLine=cinema.frames.at(-1).line;advanceScene(true);`);
  assert.ok(run(`atPad&&carried&&rightHull&&p.chapter===2&&p.concordClearance&&finalLine===ashbyHandoff['${question}'][1]`));
 }
});

test('Concord customs accepts job permits, earlier crossings and the regional codes after handoff',()=>{
 const run=game();run(`p=newPilot('classic');p.chapter=1;spawnLocal();
 const red=world.find(e=>e.kind==='gate'&&e.destination==='Colorado');
 const other=world.find(e=>e.kind==='gate'&&e.destination==='California');
 const denied=!!concordGateRestriction(red);transitStart(red);const stopped=!transit;
 p.ashbyClearance=true;const one=!concordGateRestriction(red)&&!!concordGateRestriction(other);
 p.mission={source:'job',index:0,step:0,system:'California',def:{steps:[{kind:'scan',system:'California'}]}};
 const temporary=!concordGateRestriction(other);p.mission=null;p.visited.push('California');
 const prior=!concordGateRestriction(other);p.visited=['New York'];p.concordClearance=true;`);
 assert.ok(run('denied&&stopped&&one&&temporary&&prior&&!concordGateRestriction(other)'));
});

test('a Meridian flight permit offers local work and holds every outbound passage until the customs key arrives',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=1;beginStoryInterval();p.port='Pittsburgh';spawnLocal();
 const outbound=world.filter(e=>['gate','hole'].includes(e.kind));
 const blocked=outbound.every(e=>!!concordGateRestriction(e));let types=new Set(),valid=true;
 for(boardSeed=0;boardSeed<40;boardSeed++){
  const board=jobs();valid&&=board.length===3&&new Set(board.map(j=>j.kind)).size===3&&board.every(j=>j.system===homeSys&&j.steps.every(st=>!st.system||st.system===homeSys));
  board.forEach(j=>types.add(j.kind));
 }
 p.ashbyClearance=true;p.mission={source:'story',index:1,step:1,n:0,system:homeSys,ashbyRevision:2};const cleared=outbound.filter(e=>!concordGateRestriction(e));
 const hole=outbound.find(e=>e.kind==='hole'&&e.destination==='Colorado');transitStart(hole);
 const stopped=!transit;p.system='Colorado';p.mission.system=p.system;p.mission.step=2;
 const gateBack={kind:'gate',destination:homeSys},holeBack={kind:'hole',destination:homeSys};
 const onWatch=!!concordGateRestriction(gateBack);p.mission.step=ClassicStory[1].steps.findIndex(s=>s.custodyCrossing);
 const returning=!concordGateRestriction(gateBack)&&!!concordGateRestriction(holeBack);
 p.concordClearance=true;`);
 assert.ok(run('blocked&&valid&&types.size===6&&cleared.length===1&&cleared[0].kind==="gate"&&cleared[0].destination==="Colorado"&&stopped&&onWatch&&returning'));
 assert.equal(run('concordGateRestriction(hole)'),'');
});

test('older Ashby saves retain the scan, fight, pod or delivery they had reached',()=>{
 for(const [old,kind] of ['scan','hunt','salvage','dock'].entries()){
  const run=game();run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=1;p.system='Colorado';
   p.mission={source:'story',index:1,system:'Colorado',step:${old},n:0};const stored=JSON.stringify(p);
   readStore=()=>JSON.parse(stored);startPilot('classic')`);
  assert.ok(run(`step().kind==='${kind}'&&p.ashbyClearance&&p.mission.ashbyRevision===2`));
  if(kind==='dock')assert.ok(run("p.mission.prisoner&&p.mission.system==='New York'&&obj().kind==='gate'"));
 }
});

test('a stopped formation pilot keeps heading at the slot and turns within the ship rate at low frame rates',()=>{
 const run=game();run(`flight.pos=[0,0,0];flight.vel=[0,0,0];flight.yaw=0;flight.direction=V.basis();
 const companion=add('traffic','Companion',[-65,0,-74.9]);followWingSlot(companion,1/30);const stable=Math.abs(companion.yaw)<.0001;
 companion.pos=[-65,0,300];followWingSlot(companion,1/30);`);
 assert.ok(run("stable&&Math.abs(companion.yaw)<=2.4/30+.000001&&companion.pos.every(Number.isFinite)"));
});

test('the Silverton tag leads to a physical transfer, surviving pickets retain damage, and Ashby ejects where hit',()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';
 p.mission={source:'story',index:1,step:ClassicStory[1].steps.findIndex(s=>s.kind==='hunt'),n:0,system:p.system,ashbyRevision:1};
 spawnLocal();enterFlight();const fieldCount=world.filter(e=>e.name.startsWith('Silverton outcrop')).length;
 flight.pos=trackerFix();for(let i=0;i<160&&p.mission.hunt.phase==='signal';i++)updateHunt(.1);
 let tagged=huntShip('freight0');for(let i=0;i<120;i++)moveHuntTraffic(tagged,.1);
 let lastFix=tagged.pos.slice();snapshotHunt();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 tagged=huntShip('freight0');let restored=dist(tagged.pos,lastFix)<.0001;
 flight.pos=trackerFix();for(let i=0;i<400;i++){moveHuntTraffic(tagged,.1);updateHunt(.1)}
 let waited=p.mission.hunt.phase==='trail'&&dist(tagged.pos,huntShip('freight1').pos)<70;
 flight.pos=tagged.pos.slice();updateHunt(.1);
 let guard=huntShip('guard0');guard.shield=0;hurt(guard,27,27,'laser',false);let remaining=guard.health;
 hurt(huntShip('guard1'),1e5,1e5,'laser',false);snapshotHunt();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 let counts=huntShip('guard0').health===remaining&&!huntShip('guard1');
 hurt(huntShip('guard2'),1e5,1e5,'laser',false);for(let i=0;i<300&&p.mission.hunt.phase==='screen';i++)updateHunt(.1);
 let ashby=huntShip('ashby');flyAshby(ashby,1);disruptNpcCruise(ashby);flyAshby(ashby,.1);let caught=p.mission.hunt.phase==='duel';
 const position=ashby.pos.slice();hurt(ashby,1e5,1e5,'laser',false);`);
 assert.ok(run("fieldCount>=35&&restored&&waited&&counts&&caught&&step().livePod&&obj().rescuePod&&dist(position,obj().pos)<.00001"));
 run("p=JSON.parse(JSON.stringify(p));spawnLocal(true)");
 assert.ok(run('dist(position,obj().pos)<.00001&&obj().rescuePod'));
});

test('losing the tagged ship retries the search and a missed pursuit can be reacquired from the last fix',()=>{
 const run=game();run(`p=newPilot('classic');p.system='Colorado';p.chapter=1;const index=ClassicStory[1].steps.findIndex(s=>s.kind==='hunt');
 p.mission={source:'story',index:1,step:index,n:0,system:p.system,ashbyRevision:1};spawnLocal();enterFlight();flight.pos=trackerFix();updateHunt(16);
 const funds=p.credits;hurt(huntShip('freight0'),1e5);let reset=p.mission.hunt.phase==='signal'&&obj().huntFix&&p.credits===funds;
 p.mission.hunt.phase='chase';p.mission.hunt.chaseTime=15;p.mission.hunt.leg=3;p.mission.hunt.launch=huntDrop();buildStage(false);
 let ashby=huntShip('ashby');ashby.pos=huntCourse()[3].slice();flight.pos=V.add(ashby.pos,[12000,0,0]);
 for(let i=0;i<170&&p.mission.hunt.phase==='chase';i++)flyAshby(ashby,.1);
 let lost=p.mission.hunt.phase==='reacquire'&&dist(ashby.pos,huntDrop())<1&&flight.auto===null;
 flight.pos=ashby.pos.slice();updateHunt(.1);`);
 assert.ok(run("reset&&lost&&p.mission.hunt.phase==='chase'&&obj().huntRole==='ashby'"));
});

test('outer lane inspections retain real cargo, a licensed identity, and a damaged drive through reload',()=>{
 const run=game();run(`p=newPilot('classic');p.system='Colorado';p.chapter=1;p.ashbyClearance=true;
 p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:1};spawnLocal();enterFlight();
 const post=obj();flight.pos=post.pos.slice();updateCustoms(.1);const freighter=watchShip('alloy');moveWatchCivilian(freighter,20);
 flight.pos=freighter.pos.slice();scanShip(freighter);scanShip(freighter);updateCustoms(11);
 const courier=watchShip('courier');moveWatchCivilian(courier,20);flight.pos=courier.pos.slice();scanShip(courier);updateCustoms(13);
 let survey=watchShip('survey');moveWatchCivilian(survey,20);flight.pos=survey.pos.slice();scanShip(survey);
 const manifests=freighter.scanReport.cargo['Super Alloy']===48&&!Object.keys(courier.scanReport.cargo).length&&survey.scanReport.cargo.Artifacts===20;
 updateCustoms(8);updateCustoms(8);moveWatchCivilian(survey,.1);
 const tail=V.basis(survey.yaw,survey.pitch)[2],credits=p.credits,kills=p.kills;
 const noseHit=hitSurveyDrive(survey,10,V.mul(tail,-1),false,true);
 hitSurveyDrive(survey,10,tail,false,true);const oldPos=survey.pos.slice();snapshotCustoms();
 p=JSON.parse(JSON.stringify(p));spawnLocal(true);survey=obj();const restored=dist(survey.pos,oldPos)<.01&&p.mission.customs.drive===surveyDriveHull-10;
 hitSurveyDrive(survey,surveyDriveHull-10,V.basis(survey.yaw,survey.pitch)[2],false,true);
 updateCustoms(9);updateCustoms(7);snapshotCustoms();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 const alive=obj().driveOut&&!obj().dead&&p.mission.customs.line===2;
 for(let i=0;i<20;i++)updateCustoms(1);`);
 assert.ok(run("post.watchPost&&manifests&&!noseHit&&restored&&alive&&p.credits===credits&&p.kills===kills"));
 assert.ok(run("p.mission.customs.scans.length===3&&p.mission.customs.phase==='relief'&&obj()===watchLane()&&p.log.some(t=>t.includes('Merrit Fenn'))"));
});

test('a civilian loss retries the disable order and actual raider rounds threaten the station',()=>{
 const run=game();run(`p=newPilot('classic');p.system='Colorado';p.chapter=1;p.ashbyClearance=true;
 p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:1};spawnLocal();enterFlight();
 flight.pos=watchAxes().post;updateCustoms(.1);updateCustoms(24);let suspect=watchShip('survey');moveWatchCivilian(suspect,20);
 flight.pos=suspect.pos.slice();scanShip(suspect);updateCustoms(16);const funds=p.credits;
 hurt(suspect,1e4);let replacement=watchShip('survey');const retried=replacement.id!==suspect.id&&p.credits===funds&&p.mission.customs.phase==='disable';
 hitSurveyDrive(replacement,0,[1,0,0],true,true);
 for(let i=0;i<37;i++)updateCustoms(1);flight.pos=watchPort().pos.slice();updateCustoms(.1);
 const port=watchPort(),raider=watchShip('raider0');
 const salvo={who:'enemy',source:raider.id,damage:55,ttl:2};applyProjectileImpact(salvo,{entity:port,point:port.pos});
 const initial=p.mission.customs.hull;hurt(raider,1e5);snapshotCustoms();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 const restored=p.mission.customs.hull===initial&&!watchShip('raider0')&&watchShip('raider1');
 hitWatchPort(watchPort(),360,{stationStriker:true});const retry=p.mission.customs.hull===360&&watchShip('raider0')&&p.mission.customs.wave===0;
 for(const foe of world.filter(q=>q.watchRaider&&!q.dead))hurt(foe,1e5);updateCustoms(28);
 const wave2=world.filter(q=>q.watchRaider&&!q.dead);for(const foe of wave2)hurt(foe,1e5);
 updateCustoms(.1);const report=p.mission.customs.phase==='report';updateCustoms(9);updateCustoms(7);updateCustoms(11);`);
 assert.ok(run("retried&&initial===305&&restored&&retry&&wave2.length===2&&report&&step().kind==='hunt'&&obj().huntFix"));
});

test('a customs disruptor may lock the detained drive only during the disable order',()=>{
 const run=game();run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';p.ashbyClearance=true;
 p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:1};spawnLocal();enterFlight();
 const gate=world.find(e=>e.kind==='gate'&&e.destination==='New York');chart.level='local';
 const mapped=chartOverviewZoom()*Math.max(Math.abs(gate.pos[0]),Math.abs(gate.pos[2]))<3500;
 flight.pos=watchAxes().post;updateCustoms(.1);updateCustoms(24);const craft=watchShip('survey');
 const coupling=craft.pos.slice();moveWatchCivilian(craft,1);const moved=dist(coupling,craft.pos)>100;
 flight.pos=craft.pos.slice();const unavailable=!canScanShip(craft);moveWatchCivilian(craft,20);
 flight.yaw=craft.yaw;flight.pitch=craft.pitch;flight.direction=V.basis(flight.yaw,flight.pitch);
 flight.pos=V.sub(craft.pos,V.mul(flight.direction[2],90));focusId=craft.id;scanShip(craft);
 p.secondary=U.secondaries.findIndex(spec=>spec.kind==='disruptor');const early=!canLockMissile(craft);
 updateCustoms(16);const lock=missileReadiness(craft);p.secondary=0;const lethal=!canLockMissile(craft);
 p.secondary=U.secondaries.findIndex(spec=>spec.kind==='disruptor');secondary();
 const missile=bolts.find(b=>b.disrupt);for(let i=0;i<100&&missile.age<missile.ttl;i++)updateProjectile(missile,1/120);
 const testimony=radio.line;say('Docking request registered.','Port control');
 `);
 assert.ok(run("mapped&&moved&&unavailable&&early&&lethal&&lock==='MISSILE READY'&&craft.driveOut&&p.mission.customs.phase==='statement'&&!canLockMissile(craft)"));
 assert.ok(run("radio.line===testimony&&radio.speaker==='Gray fighter'"));
});

test('the custody camera joins both player views continuously and can be dismissed during testimony',()=>{
 for(const view of ['cockpit','chase']){
  const run=game();run(`p=newPilot('classic');p.system='Colorado';p.chapter=1;p.ashbyClearance=true;
   p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:1};spawnLocal();enterFlight();flight.view='${view}';
   flight.pos=watchAxes().post;updateCustoms(.1);updateCustoms(24);
   const craft=watchShip('survey');moveWatchCivilian(craft,20);flight.yaw=craft.yaw;flight.pitch=craft.pitch;flight.direction=V.basis(flight.yaw,flight.pitch);
   flight.pos=V.sub(craft.pos,V.mul(flight.direction[2],90));scanShip(craft);updateCustoms(16);
   renderer.cam=chaseCam(0);const before=renderer.cam;
   hitSurveyDrive(craft,100,flight.direction[2],false,true);const entry=flightCamera(0);
   const joined=dist(entry.eye,before.eye)<.001;let previous=entry,largest=0;
   for(let i=1;i<=16*60;i++){
     p.mission.customs.time=i/60;const cam=flightCamera(1/60);
     largest=Math.max(largest,dist(cam.eye,previous.eye));previous=cam;
   }
   const returned=dist(previous.eye,chaseCam(0).eye)<.001;
   p.mission.customs.time=6;renderer.cam=flightCamera(0);const close=dist(renderer.cam.eye,craft.pos)<35;
   const visible=flightBroadcastName();AudioDeck.unlock=()=>{};doAction('resumeflightview');const starting=flightCamera(0);
   const continuous=dist(starting.eye,renderer.cam.eye)<.0001;
   for(let i=0;i<80;i++)flightCamera(1/60);
   const resumed=!flight.broadcastReturn&&p.mission.customs.manualCamera;
   `);
  assert.ok(run("joined&&returned&&largest<3&&visible&&close&&continuous&&resumed&&!flightBroadcastName()&&p.mission.customs.phase==='statement'"));
 }
});

test('the receiving deck restores the cart and receipt and settles the prisoner bounty once',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=1;p.system='New York';p.ashbyQuestion='windows';
 p.mission={source:'story',index:1,step:ClassicStory[1].steps.length-1,system:p.system,n:0,prisoner:true,ashbyRevision:2,wardRelieved:true};
 p.cargo.Water=holdSize();spawnLocal();enterFlight();const funds=p.credits,held=load();dockAt(receivingShip());
 let stored;readStore=()=>JSON.parse(stored);
 function reload(){save();stored=JSON.stringify(p);startPilot('classic')}
 advanceScene();cinema.deckAge=8;reload();`);
 assert.ok(run("mode==='cine'&&cinema.index===1&&cinema.deckAge===8&&load()===held&&p.credits===funds"));
 run('advanceScene();reload()');
 assert.ok(run("cinema.frames[cinema.index].shot==='receipt'&&!p.mission.prisoner&&load()===held&&p.credits===funds&&!p.concordClearance"));
 run('advanceScene();reload()');
 assert.ok(run("cinema.frames[cinema.index].signsCustody&&p.concordClearance&&p.credits===funds+6600"));
 run('advanceScene(true);reload()');
 assert.ok(run("mode==='station'&&!p.mission&&p.chapter===2&&p.concordClearance&&load()===held&&p.credits===funds+6600"));
});

test('Slate Reach carries unfinished dispatch calls onto the deck and preserves signed and legacy receipts',()=>{
 for(const reports of [[],['dispatch'],['dispatch','leave']]){
  const run=game(true);
  const result=run(`(()=>{
   mountViewer=()=>{};p=newPilot('classic');p.chapter=1;p.system='New York';p.port=null;
   p.mission={source:'story',index:1,step:ClassicStory[1].steps.length-1,system:p.system,n:0,ashbyRevision:9,
     advancePaid:1000,prisoner:true,slateDispatch:true,transport:{reports:${JSON.stringify(reports)}}};
   const initial=p.credits;spawnLocal();enterFlight();dockAt(receivingShip());
   const dialogue=()=>cinema.frames.map(f=>f.line),lines=dialogue();
   const pending=p.mission.transferDeck.pendingCalls.slice();
   while(!cinema.frames[cinema.index].signsCustody)advanceScene();
   const paid=p.credits-initial;let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
   const resumed=cinema.frames[cinema.index].signsCustody&&dialogue().join()===lines.join();
   const answers=['guard','bonus','earned','witness','interview','posting','orders','goodbye'].every(key=>lines.includes(slateHandoffTalk[key][1]));
   advanceScene(true);
   const done=p.chapter===2&&p.concordClearance&&p.credits-initial===paid;
   const old=JSON.parse(stored);old.mission.transferDeck={index:4,age:2,deckAge:19};stored=JSON.stringify(old);
   startPilot('classic');const legacy=cinema.frames[4].line===ClassicStory[1].outro[4].line&&cinema.deckAge===19;
   return {pending,paid,resumed,answers,done,legacy};
  })()`);
  assert.deepEqual(Array.from(result.pending),['credit','dispatch','leave'].filter(k=>!reports.includes(k)));
  assert.equal(result.paid,5600);assert.ok(result.resumed&&result.answers&&result.done&&result.legacy);
 }
});

test('Ward answers the convoy and resumes his return lane after a pilot save',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=1;p.system='New York';p.port=null;
 p.mission={source:'story',index:1,step:ClassicStory[1].steps.length-1,system:p.system,n:0,
   ashbyRevision:9,prisoner:true,slateDispatch:true,transport:{channel:['dispatch','leave'],reports:[]}};
 spawnLocal();enterFlight();var s=p.mission.transport,w=homeboundWing(),ring=escortLaneExit(1);
 w.pos=V.add(ring.pos,V.mul(V.unit(V.sub(ring.pos,getE(ring.mate).pos)),15));
 playJuniperChannel(s);var waiting=!!w.caseWing;radio.time=0;playJuniperChannel(s);playJuniperChannel(s);
 var leaving=!w.caseWing&&w.slateConvoy&&w.routeLane===ring.id&&getE(w.routeDestination).name==='Pittsburgh';
 updateNpcRoute(w,.05);updateNpcLane(w,3);var age=w.npcLane.age,point=w.pos.slice();
 save();var stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 var restored=world.find(e=>e.slateConvoy);`);
 assert.ok(run('waiting&&leaving&&restored.npcLane.age===age&&dist(restored.pos,point)<.001&&!homeboundWing()'));
 assert.ok(run('getE(restored.npcLane.exit)===custodyLane(1,0)&&getE(restored.routeDestination).name==="Pittsburgh"'));
});

test('Foundry has a continuous seven-ring return and its surveyed landing ring after the opening convoy',()=>{
 const run=game(true);
 run(`p=newPilot('classic');spawnLocal();
 const old=laneRoutePort('Pittsburgh').pos.slice(),route='Fort Bush → Pittsburgh',entries=()=>world.filter(e=>e.laneRoute===route&&e.laneForward);
 const ambush=entries().length===2&&!entries()[0].gridRings;
 p.chapter=1;p.rank=3;p.port='Manhattan';startMission('story',1);
 const planet=laneRoutePort('Pittsburgh'),entry=entries()[0],rings=entry.gridRings.map(getE),b=berthFrame(planet);
 const exact=dist(b.mouth,slateSurveyPoint(50655,0,-77595))<.01&&dist(planet.pos,old)>50000&&planet.r===1500;
 const intervals=rings.slice(1).map((e,i)=>dist(e.pos,rings[i].pos));
 const reverse=coupledExit(rings[6],V.unit(V.sub(rings[0].pos,rings[6].pos)))===entry;
 const a=escortLaneExit(1),atJuniper=custodyLane(1,0);
 const pilot={pos:a.pos.slice(),name:'Ellis Ward',routeLaneUsed:[a.id,atJuniper.id]};
 pilot.pos=atJuniper.pos.slice();const onward=npcRouteLane(pilot,planet)===entry;
 p=newPilot('free');spawnLocal();const independent=entries()[0]?.gridRings?.length===7;`);
 assert.ok(run('ambush&&exact&&reverse&&onward&&independent&&intervals.length===6&&intervals.every(d=>Math.abs(7500-d)<2)'));
});

test('leaving the carrier clearance sphere fails the handoff and reloads the lane-exit checkpoint',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=1;p.system='New York';p.port=null;
 p.mission={source:'story',index:1,step:ClassicStory[1].steps.findIndex(st=>st.kind==='custody'),system:p.system,n:0,ashbyRevision:9,prisoner:true};
 startHomebound();spawnLocal();enterFlight();var s=custodyState();s.phase='outbound';s.leg=0;
 flight.pos=escortLaneExit(1).pos.slice();var exit=flight.pos.slice(),funds=p.credits;
 completeCustodyLane(custodyLane(1,0),s,1);s.channel=[];s.reports=['identify','custody','berth'];
 updateCustodyEscort(.05);flight.pos=V.add(receivingShip().pos,[0,3001,0]);updateSlateHandoff();
 var before=mode==='flight';s.reports.push('credit');flight.pos[1]-=2;updateSlateHandoff();var within=mode==='flight';
 flight.pos[1]+=2;updateSlateHandoff();var failed=page==='slateDiversion';save();
 var copy=JSON.stringify(p);readStore=()=>JSON.parse(copy);startPilot('classic');var persisted=page==='slateDiversion';
 retrySlateApproach();`);
 assert.ok(run("before&&within&&failed&&persisted&&mode==='flight'&&custodyState().phase==='identify'&&dist(flight.pos,exit)<.01"));
 assert.ok(run("p.credits===funds&&p.mission.prisoner&&!p.mission.slateDiverted&&!p.concordClearance&&!!p.mission.slateCheckpoint"));
});

test('Glass Heron waits for the boarding bridge to withdraw before leaving the cradle',()=>{
 const run=game();
 const result=run(`(()=>{
  p=newPilot('classic');Object.assign(p,{chapter:7,system:'Honshu',mission:{source:'story',index:7,system:'Honshu',step:2,n:0,yardRevision:1}});
  spawnLocal();yardCheckpoint('release');
  const heron=yardShip('heron'),yard=laneRoutePort('Yukawa Shipyard'),s=expeditionState(),fixed=new Map();
  const start=heron.pos.slice(),basis=V.basis(yard.yaw,yard.pitch,yard.roll),hits=[];
  let early=0;
  for(let i=1;i<=130;i++){
   const before=heron.pos.slice();s.age=i/10;moveYardShip(heron,.1);
   if(s.age<=yardBridgeTime)early=Math.max(early,dist(heron.pos,start));
   if(dist(heron.pos,before)<1e-9)continue;
   drawYardGantry(yard,{glow(){},mesh(key,make,pos,size,axes){
    if(!fixed.has(key))fixed.set(key,make());
    const hit=sweepHullMesh(shipMesh(heron.model),before,heron.pos,V.basis(heron.yaw,heron.pitch,heron.roll),heron.scale,fixed.get(key),pos,axes,size);
    if(hit)hits.push(key);
   }},basis,s.age);
  }
  return {early,hits,travel:dist(heron.pos,start)};
 })()`);
 assert.equal(result.early,0);assert.deepEqual(Array.from(result.hits),[]);assert.ok(result.travel>365);
});

test('all three shipyard hoists roll inboard and hold their rail position until release',()=>{
 const run=game();run(`p.system='Honshu';spawnLocal();const yard=laneRoutePort('Yukawa Shipyard');
  const rot=V.basis(.7,-.18,.3);p.mission={expeditionState:{leg:'yardRaid'}};
  function hardware(phase,age){
   Object.assign(p.mission.expeditionState,{phase,age});const blocks=[],wheels=[];
   visitYardHardware(yard,{mesh(key,build,pos,scale,basis){
    if(key==='yard-travelling-hoist')blocks.push(pos);if(key==='yard-hoist-wheel')wheels.push({pos,basis});
   }},rot);return {blocks,wheels};
  }
  const start=hardware('board',0),moving=hardware('board',9),end=hardware('board',yardBoardTime);
  const wait=hardware('board',yardBoardTime+15),release=hardware('release',0),parked=hardware('release',yardBridgeTime);
  const travel=V.dot(V.sub(start.blocks[1],moving.blocks[1]),rot[0]);
  const angle=travel/(.027*yard.scale);
  const railError=Math.max(...moving.wheels.map(w=>Math.abs(V.dot(V.sub(w.pos,yardWorksCenter(yard,rot)),rot[1])/yard.scale-.027-2.1035)));`);
 assert.equal(run('moving.blocks.length'),3);assert.equal(run('moving.wheels.length'),12);
 assert.ok(run('railError<1e-8&&Math.abs(V.dot(moving.wheels[0].basis[0],rot[1])-Math.sin(angle))<1e-8'));
 assert.ok(run('dist(end.blocks[0],wait.blocks[0])<1e-7&&dist(wait.blocks[0],release.blocks[0])<1e-7'));
 assert.ok(run('Math.abs(dist(start.blocks[0],parked.blocks[0])-.82*yard.scale)<1e-7'));
});

test('the boarding car rolls along the rotated shipyard gangway with all four wheels on deck',()=>{
 const run=game();
 const check=run(`(()=>{
  p=newPilot('classic');Object.assign(p,{chapter:7,system:'Honshu',mission:{source:'story',index:7,system:'Honshu',step:2,n:0,yardRevision:1}});
  spawnLocal();yardCheckpoint('board');
  const port=laneRoutePort('Yukawa Shipyard'),basis=V.basis(.8,.24,-.26),s=expeditionState();
  function car(age){
   s.age=age;const wheels=[];let cabin;
   drawYardGantry(port,{glow(){},mesh(key,build,pos,scale,axes){
    if(key==='custody-wheel')wheels.push({pos,scale,axes});if(key==='yard-transfer-cabin')cabin={pos,axes};
   }},basis,age);
   return {wheels,cabin};
  }
  const a=car(0),mid=car(6.5),b=car(13),wheel=mid.wheels[0];
  const contactError=Math.max(...mid.wheels.map(w=>Math.abs(V.dot(V.sub(w.pos,port.pos),basis[1])-.23*w.scale-.24*port.scale)));
  return [mid.wheels.length,contactError,V.dot(mid.cabin.axes[2],basis[0]),V.dot(V.sub(b.cabin.pos,a.cabin.pos),basis[0]),dist(a.wheels[0].axes[1],wheel.axes[1])];
 })()`);
 assert.equal(check[0],4);assert.ok(check[1]<1e-8&&check[2]>.9999);
 assert.ok(Math.abs(check[3]-126.45)<1e-8&&check[4]>.1);
});

test('bay three lines up with the parked ship and the transfer crew plant their boots and grip the moving trolley',()=>{
 const run=game();run(`const battleship=receivingShip(),frame=berthFrame(battleship);
 const roomAxes=[V.mul(frame.basis[0],-1),frame.basis[1],V.mul(frame.axis,-1)];
 const roomPoint=point=>mountToWorld(V.sub(point,Landmarks.custodyMouth),frame.mouth,roomAxes,1);`);
 assert.ok(run('dist(roomPoint(Landmarks.custodyPad),frame.inside)<1e-7'));
 const motion=run(`(()=>{
   let footSlip=0,minGround=1,endpointLift=0,gripError=0;
   for(const offset of [0,.24,.46])for(let n=0;n<=1300;n++){
    const walk=n*.01;
    for(const side of [-1,1]){
     const phase=offset+(side<0?.65:0),foot=custodyFoot(walk,phase);
     const previous=custodyFoot(Math.max(0,walk-.01),phase);
     if(n>0&&foot.lift===0&&previous.lift===0)footSlip=Math.max(footSlip,Math.abs(.01+foot.reach-previous.reach));
     if(n===0||n===1300)endpointLift=Math.max(endpointLift,foot.lift);
     minGround=Math.min(minGround,foot.lift);
    }
    const shoulder=1.32+.015*Math.cos((walk+offset)*Math.PI*4/1.3);
    const [upper,lower]=deckJointAngles(shoulder-1.12,.52,.295,-1);
    const elbow=mountToWorld([0,-.295,0],[0,shoulder,walk-1.88],V.basis(0,upper),1);
    const hand=mountToWorld([0,-.295,0],elbow,V.basis(0,lower),1);
    gripError=Math.max(gripError,dist(hand,[0,1.12,walk-1.36]));
   }
   return {footSlip,minGround,endpointLift,gripError};
 })()`);
 assert.ok(motion.footSlip<1e-7&&motion.minGround>=0&&motion.endpointLift<1e-7&&motion.gripError<1e-7,JSON.stringify(motion));
});

test('the receiving medic keeps a hand on the turning pressure wheel and the dial follows the valve',()=>{
 const run=game();const sample=run(`(()=>{
   cinema={deckAge:0}; let parts={},maxGripError=0,angles=[];
   renderer.mesh=(key,make,pos,scale,basis)=>{parts[key]={pos,basis}};
   for(const time of [12.2,12.4,13,13.4,14,14.7,15.1,13.4]){
     cinema.deckAge=time;renderCustodyDeck();
     const arm=parts['custody-forearm-medic1'],wheel=parts['custody-valve'],dial=parts['custody-needle'];
     const palm=mountToWorld([0,-.295,0],arm.pos,arm.basis,1),rim=mountToWorld([.065,0,0],wheel.pos,wheel.basis,1);
     maxGripError=Math.max(maxGripError,dist(palm,rim));
     angles.push(Math.atan2(dial.basis[0][1],dial.basis[0][0]));
   }
   return {maxGripError,angles};
 })()`);
 assert.ok(sample.maxGripError<.001,JSON.stringify(sample));
 assert.equal(sample.angles[3],sample.angles.at(-1));
 assert.ok(sample.angles[6]-sample.angles[0]>2.4);
 for(let i=1;i<7;i++)assert.ok(sample.angles[i]>=sample.angles[i-1]);
});

test('the photographed deck materials stay inside their atlas and leave unpainted fittings intact',()=>{
 const run=game();const result=run(`(()=>{
   const meshes=[Landmarks.custodyBerth(),Landmarks.custodyCart(),Landmarks.rescuePod(),
     Landmarks.deckUniform('medic'),Landmarks.deckHead('medic'),Landmarks.deckLimb('sleeve',true,-1)];
   return meshes.map(m=>{
     let mapped=0,unmapped=0;
     for(let i=0;i<m.p.length/3;i+=3){
       const coordinates=Array.from({length:6},(_,j)=>m.uv[i*2+j]);
       if(coordinates.every(v=>v===undefined))unmapped++;
       else if(coordinates.every(v=>Number.isFinite(v)&&v>=0&&v<=1))mapped++;
       else throw Error('Partial triangle or invalid material coordinate');
     }
     return mapped>0&&unmapped>0;
   });
 })()`);
 assert.ok(result.every(Boolean));
});

test('intersecting deck panels occlude locally in either draw order and clip at the camera',()=>{
 const run=game();const report=run(`(()=>{
   const r=Object.create(DeckRaster.prototype);
   Object.assign(r,{width:48,height:48,sx:24,sy:24,frame:{data:new Uint8ClampedArray(48*48*4)},depth:new Float32Array(48*48),vertices:Array.from({length:3},()=>new Float64Array(6))});
   const vertex=(x,y,z)=>[(x-24)*z/24,(24-y)*z/24,z,0,0,1];
   const flat=[vertex(4,4,4),vertex(44,4,4),vertex(24,44,4)];
   const sloped=[vertex(4,4,2),vertex(44,4,7),vertex(24,44,4)];
   const draw=(vs,color)=>r.triangle(...vs,color,0,null);
   const pixel=(x,y)=>Array.from(r.frame.data.slice((48*y+x)*4,(48*y+x)*4+3)).join(',');
   const samples=[];
   for(const reversed of [false,true]){
    r.depth.fill(0);r.frame.data.fill(0);
    if(reversed)draw(sloped,[1,0,0]);
    draw(flat,[0,0,1]);if(!reversed)draw(sloped,[1,0,0]);
    samples.push([pixel(12,12),pixel(36,11)]);
   }
   r.depth.fill(0);r.frame.data.fill(0);
   const p=[-.25,-.18,.45,.25,-.18,.45,0,.1,-.2],n=[0,0,-1,0,0,-1,0,0,-1];
   r.mesh({obj:{m:{p,n,c:Array(9).fill(1),e:[0,0,0]}},pos:[0,0,0],basis:V.basis(),scale:[1,1,1],mode:0},{eye:[0,0,0],basis:V.basis()});
   return {samples,clipped:r.depth.some(d=>d>0)&&r.depth.every(d=>d>=0&&d<6.667)};
 })()`);
 for(const sample of report.samples)assert.deepEqual(Array.from(sample),['255,0,0','0,0,255']);
 assert.ok(report.clipped);
});

test('the Juniper rescue attempt remembers destroyed ships, damaged ships and the second patrol section',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=1;p.system='New York';
 p.mission={source:'story',index:1,step:ClassicStory[1].steps.findIndex(st=>st.kind==='custody'),system:p.system,n:0,prisoner:true,ashbyRevision:2};
 spawnLocal();enterFlight();flight.pos=custodyFort().pos.slice();
 for(let i=0;i<45;i++)updateCustodyEscort(1);
 hurt(custodyShip('pursuer1'),1e5);const shipTwo=custodyShip('pursuer2');shipTwo.health=31;shipTwo.pos[1]+=52;
 const at=shipTwo.pos.slice();save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');`);
 assert.ok(run("p.mission.transport.phase==='ambush'&&!custodyShip('pursuer1')&&custodyShip('pursuer2').health===31&&dist(at,custodyShip('pursuer2').pos)===0"));
 assert.ok(run("world.filter(e=>e.custodyAlly).length===4&&world.filter(e=>e.custodyRole&&!e.custodyAlly).length===3"));
});

test('station news withholds the official identification until the broadcast and files the pilot’s clipping',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=2;p.system='New York';p.port='Manhattan';p.ashbyQuestion='windows';
 stationPage('news');const before=ui.innerHTML;portNewsAction('clipnews','lonner');const withheld=!p.newsClips;
 p.lonnerBulletin=true;portNewsAction('readnews','lonner');const article=ui.innerHTML;portNewsAction('clipnews','lonner');portNewsAction('clipnews','lonner');
 p.log=[];const filed=clippingArchive();p=newPilot('free');stationPage('news');`);
 assert.ok(run("withheld&&before.includes('Slate Reach')&&!before.includes('Silas Lonner')"));
 assert.ok(run("article.includes('Three ships')&&filed.includes('identification')&&filed.match(/<summary>/g).length===1&&!ui.innerHTML.includes('Haven survivor')"));
});

test('Lonner recalls the pilot’s question, the bartender redirects the flight, and the broadcast waits for the moon',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=2;p.rank=5;p.ashbyQuestion='windows';p.system='New York';p.port='Manhattan';spawnLocal();
 startMission('story',2);const stayed=p.port==='Manhattan'&&!p.lonnerBulletin;
 for(let i=0;i<5;i++)warningAction('next');const remembered=ui.innerHTML.includes('empty sky');
 const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');warningAction('open');
 const resumed=ui.innerHTML.includes('empty sky');while((p.mission.warningRoom||'apron')==='apron')warningAction('next');
 const atCounter=lastPortTab==='bar'&&ui.innerHTML.includes('Ask the bartender');warningAction('open');
 for(let i=0;i<warningDialogue('bar').length;i++)warningAction('next');const crossing=step().kind==='witness';
 p.mission.step++;p.system='California';p.port='California Minor';spawnLocal();openWarningRoom();
 const quiet=!p.lonnerBulletin;for(let i=0;i<3;i++)warningAction('next');warningAction('later');
 const free=!p.mission&&p.willardBookmark.line===3;startMission('story',2);const voiced=ui.innerHTML.includes('Willard')||ui.innerHTML.includes('Pale Reach');
 for(let i=0;i<24&&atWillardMeeting();i++)warningAction(p.mission.canteenPhase==='offer'?'accept':'next');`);
 assert.ok(run("stayed&&remembered&&resumed&&atCounter&&crossing&&quiet&&free&&voiced&&p.lonnerBulletin&&step().kind==='escort'&&p.port==='California Minor'"));
});

test('the canteen offer can be declined, offered again, accepted and paid in two installments',()=>{
 for(const guardLost of [false,true]){
  const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:2,system:'California',port:'California Minor',copperSurvey:1});
  p.mission={source:'story',index:2,step:2,system:p.system,n:0,willardRevision:5};spawnLocal();stationPage('bar');warningAction('open');
  const untilOffer=()=>{for(let i=0;i<20&&p.mission.canteenPhase!=='offer';i++)warningAction('next')};
  untilOffer();const offer=ui.innerHTML.includes('3,000 credits')&&ui.innerHTML.includes('High risk')&&ui.innerHTML.includes('warning:decline');
  warningAction('next');const unsigned=p.mission.canteenPhase==='offer'&&!p.lonnerBulletin;
  warningAction('decline');const response=ui.innerHTML.includes('flight plan here');warningAction('next');save();
  let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');stationPage('bar');
  const available=!p.mission&&ui.innerHTML.includes('Return to Kade');startMission('story',2);
  const reoffer=ui.innerHTML.includes('Alder checked in');untilOffer();warningAction('accept');warningAction('later');
  const signed=p.mission.canteenPhase==='accepted'&&!p.lonnerBulletin;save();stored=JSON.stringify(p);startPilot('classic');warningAction('open');
  for(let i=0;i<20&&atWillardMeeting();i++)warningAction('next');
  const briefed=step().barrera&&p.lonnerBulletin;
  p.mission.step=ClassicStory[2].steps.findIndex(st=>st.convoyStop);const initial=p.credits;
  progressStage();const delivered=p.credits-initial===3000;save();stored=JSON.stringify(p);startPilot('classic');
  const restored=p.credits-initial===3000&&p.mission.advancePaid===3000;
  p.mission.step=ClassicStory[2].steps.length-1;p.mission.defense={lost:${guardLost?"['guard']":"[]"}};
  progressStage();const paid=p.credits-initial===${guardLost?5000:6000};`);
  for(const check of ['offer','unsigned','response','available','reoffer','signed','briefed','delivered','restored','paid'])assert.ok(run(check),check);
 }
});
test('the Copper road has four surveyed corridors, two saved radio distances and a separate canteen meeting',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:2,rank:5,system:'New York',port:'Manhattan'});
 spawnLocal();startMission('story',2);var size=(route)=>world.find(e=>e.laneRoute===route&&e.laneForward).gridRings.length;
 const west=copperRoads.slice(0,2).map(v=>size(v[0]+' → '+v[1]));
 p.mission.step=2;arrive('California');const east=copperRoads.slice(2).map(v=>size(v[0]+' → '+v[1]));
 var moon=laneRoutePort('California Minor'),gate=laneRoutePort('gate:New York');
 const ring=dist(berthFrame(moon).mouth,copperSurveyPoint(3619,37853))<.01;
 const s=p.mission;radio=null;flight.pos=V.add(moon.pos,[26001,0,0]);copperComms(s);const silent=!radio;
 flight.pos[0]-=2;copperComms(s);const first=radio.copper==='outer';radio.time=0;copperComms(s);
 flight.pos=V.add(moon.pos,[3999,0,0]);copperComms(s);const final=radio.copper==='inner';radio.time=0;copperComms(s);
 dockAt(moon);const room=lastPortTab==='concourse'&&ui.innerHTML.includes('terraformers’ canteen')&&!p.lonnerBulletin;
 stationPage('bar');const contact=ui.innerHTML.includes('Meet Kade');warningAction('open');
 const before=!p.lonnerBulletin;for(let i=0;i<24&&!p.lonnerBulletin;i++)warningAction(p.mission.canteenPhase==='offer'?'accept':'next');`);
 assert.deepEqual(Array.from(run('west')),[8,7]);assert.deepEqual(Array.from(run('east')),[6,9]);
 assert.ok(run("ring&&silent&&first&&final&&room&&contact&&before&&dist(gate.pos,moon.pos)>100000&&p.lonnerBulletin"));
});

test('the bartender leaves the docket open and Kade answers a pilot who took a board job',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:2,rank:5,system:'New York',port:'Manhattan'});
 spawnLocal();startMission('story',2);while(p.mission.warningRoom!=='bar')warningAction('next');warningAction('open');
 while(p.mission.warningLine<warningRooms.bar.length-1)warningAction('next');warningAction('work');
 const parked=!p.mission&&p.copperWork.step===1&&lastPortTab==='dispatch'&&ui.innerHTML.includes('Resume the trip');
 const job={title:'Dockside delivery',brief:'Deliver parcels',steps:[{kind:'dock',system:p.system,targetName:'Fort Bush'}],reward:300,system:p.system};
 startMission('job',0,job);finishApproach();var kept=p.mission.source==='job'&&p.copperWork.copperOnContract;
 let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 const comm=p.copperWork;radio=null;
 for(let i=0;i<10;i++){copperComms(comm);if(radio)radio.time=0}
 const busy=comm.copperComms.heard.join('/')==='move/docket/hold';const funds=p.credits;
 progressStage();const resumed=p.mission.source==='story'&&step().kind==='witness'&&routeEnd==='California'&&!p.copperWork;
 `);
 assert.ok(run('parked&&kept&&busy&&resumed&&p.credits===funds+300&&p.chapter===2'));
});

test('Kade’s summons marks the return across systems while keeping independent contracts available',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:2,rank:5,system:'Colorado',port:null});
 spawnLocal();enterFlight();radio=null;contactFromKade();const summoned=p.willardInvited&&!p.mission&&obj()?.destination==='New York';
 save();var stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 const restored=!p.mission&&obj()?.destination==='New York';
 const job={source:'job',def:{steps:[{kind:'dock',count:1}],reward:350,title:'Tail escort'},step:0,n:0,system:p.system};
 p.mission=JSON.parse(JSON.stringify(job));routeEnd=null;abandonContract();const afterAbandon=routeEnd==='New York'&&obj()?.destination==='New York';
 p.mission=JSON.parse(JSON.stringify(job));routeEnd=null;failContract('Left the patrol');const afterFail=routeEnd==='New York';
 p.mission=JSON.parse(JSON.stringify(job));routeEnd=null;progressStage();const afterPay=routeEnd==='New York'&&obj()?.destination==='New York';
 arrive('New York');const marker=obj()===laneRoutePort('Manhattan');
 dockAt(receivingShip());startMission('story',2);const independent=!p.mission&&p.willardCourse;
 launch();if(mode==='approach')finishApproach();dockAt(laneRoutePort('Manhattan'));
 `);
 assert.ok(run('summoned&&restored&&afterAbandon&&afterFail&&afterPay&&marker&&independent&&atWillardMeeting()&&!p.willardCourse'));
 assert.ok(run("ui.innerHTML.includes(warningRooms.apron[0][1])"));
});

test('the Sunward patrol leader drops one recoverable turret that survives a save, fits and fires',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=2;p.system='California';p.port=null;
 p.mission={source:'story',index:2,step:1,n:0,system:p.system,willardRevision:4,witness:{age:30,heard:3,ships:{},lost:[],volley:0}};
 spawnLocal();enterFlight();const leader=witnessShip('navy0');leader.shield=0;
 hurt(leader,leader.maxHealth*.01,0,'laser');const intact=!leader.dead&&!p.rellTurret;
 hurt(leader,leader.maxHealth*.02,0,'laser');const crate=()=>world.find(e=>e.rellTurret&&!e.dead);
 var at=crate().pos.slice(),index=crate().equipmentIndex,gunSpec=U.guns[index];
 const dropped=leader.dead&&Math.abs(dist(at,leader.pos)-50)<.001;
 save();var stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 p.system='New York';spawnLocal();const absentAway=!crate();p.system='California';spawnLocal();restoreRellTurret();
 const restored=absentAway&&dist(crate().pos,at)<.001&&world.filter(e=>e.rellTurret&&!e.dead).length===1;
 flight.pos=V.add(crate().pos,[0,0,10]);interact(crate());
 const collected=p.rellTurret.recovered&&inventoryCounts()[index]===1;
 save();stored=JSON.stringify(p);startPilot('classic');restoreRellTurret();
 const stillRecovered=!crate()&&p.notebook[JSON.stringify(['gun',index])].source==='Tractor recovery';
 p.ship=7;p.turretMounts=[];
 const fits=refitTurret(index)&&!refitBank(index);const inBank=weaponMounts().some(m=>m.key==='t0'&&m.index===index);
 flight.view='turret';flight.turretYaw=Math.PI;renderer.cam=chaseCam(0);mouse.inside=false;
 world=[];bolts=[];flight.mountAim={};updatePlayerEquipment(.5);
 const partialTurn=Math.abs(flight.mountAim.t0.yaw);
 for(let i=0;i<90;i++)updatePlayerEquipment(1/30);
 firePrimary();
 const shots=()=>bolts.filter(b=>b.who==='player'&&b.damage===37.4&&Math.abs(V.len(b.vel)-700)<.001).length;
 const first=shots();simTime+=.119;firePrimary();const cooling=shots();simTime+=.002;firePrimary();
 const shot=first===1&&cooling===1&&shots()===2;
 p.turretMounts=[];const jettisoned=jettisonEquipment(index)&&!inventoryCounts()[index];
 const loose=world.find(e=>!e.dead&&e.equipmentIndex===index);interact(loose);restoreRellTurret();
 const recaptured=inventoryCounts()[index]===1&&!crate();
 `);
 for(const check of ['intact','dropped','restored','collected','stillRecovered','fits','inBank','partialTurn>0&&partialTurn<=Math.PI/4+.00001','shot','jettisoned','recaptured','gunSpec.tier===3&&gunSpec.range===700&&gunSpec.rate===1/.12'])assert.ok(run(check),check);
});

test('Sunward patrol challenge depends on ship separation and survivors fly back through the gate',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:2,copperSurvey:1,system:'California',port:null});
 p.mission={source:'story',index:2,step:1,n:0,system:p.system,willardRevision:4};
 spawnLocal();enterFlight();const gate=witnessGate(),lead=witnessShip('navy0'),lighter=witnessShip('lighter'),s=witnessState();
 const deployment=dist(lead.pos,witnessPatrolPoint('navy0',false))<.01&&dist(lighter.pos,witnessPoint(59941,50,-42880))<.01&&
   dist(lead.pos,lighter.pos)>5000&&Math.abs(dist(lead.pos,witnessShip('navy1').pos)-Math.hypot(45,14))<.01;
 updateWitness(.1);const follows=getE(flight.auto)?.witnessFix;
 for(let i=0;i<1000;i++)updateWitness(.1);
 const waited=s.contactAge==null&&s.heard===3&&!bolts.some(b=>b.witnessVolley);
 save();let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 const resumed=getE(flight.auto)?.witnessFix;let challengeDistance=null,hitCount=0,restoredVolley=false;
 for(let i=0;i<1000&&step().kind==='witness';i++){
   const state=witnessState();updateLocalWorld(.1);
   if(challengeDistance==null&&state.contactAge!=null)challengeDistance=dist(witnessShip('navy0').pos,witnessShip('lighter').pos);
   hitCount=Math.max(hitCount,state.hits||0);
   const missile=bolts.find(b=>b.witnessVolley&&b.age>.1);
   if(missile&&!restoredVolley&&!state.ending){
     const at=missile.pos.slice(),age=missile.age;save();stored=JSON.stringify(p);startPilot('classic');
     restoredVolley=bolts.some(b=>b.witnessVolley&&b.age===age&&dist(b.pos,at)<.001&&getE(b.victim)===witnessShip('lighter'));
   }
 }
 const departing=()=>world.filter(e=>e.witnessDeparture&&!e.dead);
 const resolved=p.sunwardWitness==='silence'&&departing().length===3&&hitCount===2;
 save();stored=JSON.stringify(p);startPilot('classic');const restored=departing().length===3;
 const escorts=departing().slice(),exit=witnessGate();for(let i=0;i<500&&departing().length;i++)updateLocalWorld(.1);
 const crossed=escorts.every(e=>e.dead&&dist(e.pos,exit.pos)<.01);
 save();stored=JSON.stringify(p);startPilot('classic');const gone=!departing().length&&!p.sunwardDeparture;
 `);
 for(const condition of ['deployment','follows','waited','resumed','restoredVolley','challengeDistance>450&&challengeDistance<=500','resolved','restored','crossed','gone'])assert.ok(run(condition),condition);
});

test('Rell interrupts a crossing on a signed board job and leaves the job docket intact',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:2,copperSurvey:1,system:'New York',port:null});
 p.copperWork={source:'story',index:2,step:1,n:0,system:'California',willardRevision:4,copperOnContract:true};
 p.mission={source:'job',index:0,n:0,step:0,system:'California',def:{title:'Freight clearance',system:'California',reward:300,
 steps:[{kind:'dock',system:'California',targetName:'Los Angeles'}]}};
 spawnLocal();enterFlight();const gate=laneRoutePort('gate:California');arrive('California',{e:gate,previous:'New York',axis:[0,0,1]});
 const placement=dist(flight.pos,witnessPoint(59917,30,-42843))<.01;
 const job=()=>p.mission?.def?.title==='Freight clearance'&&p.mission.step===0;
 const active=job()&&obj()?.name==='Los Angeles'&&witnessShip('navy2');
 for(let i=0;i<250;i++)updateLocalWorld(.1);save();let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 const stayed=job()&&obj()?.name==='Los Angeles'&&!!witnessShip('navy0');
 renderer.cam=flightCamera(0);leaveFlightBroadcast();const manual=!flight.auto&&!witnessCameraActive();
 save();stored=JSON.stringify(p);startPilot('classic');const manualRestored=!flight.auto&&!witnessCameraActive();
 for(let i=0;i<1200&&p.copperWork.step===1;i++)updateLocalWorld(.1);
 const unbroken=job()&&obj()?.name==='Los Angeles'&&p.copperWork.step===2&&p.sunwardWitness==='silence';
 const navy=world.filter(e=>e.witnessDeparture&&!e.dead);hurt(navy[1],1,1,'laser');
 const retaliated=navy.length===3&&navy.every(e=>e.retaliating)&&radio.line===witnessRadio.retaliation[1];
 const lead=navy.find(e=>e.witnessDeparture==='navy0');hurt(lead,1e4,1e4,'laser');const recovered=lead.dead&&!!p.rellTurret;
 progressStage();const onward=step()?.willardMeeting==='moon'&&!p.copperWork;
 `);
 for(const condition of ['placement','active','stayed','manual','manualRestored','unbroken','retaliated','recovered','onward'])assert.ok(run(condition),condition);
});

test('Sunward interception restores surviving ships and resolves through tracking missiles',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=2;p.system='California';p.port=null;
 p.mission={source:'story',index:2,step:1,n:0,system:p.system,willardRevision:1};spawnLocal();enterFlight();
 flight.pos=V.add(witnessShip('lighter').pos,[-65,50,0]);
 const lighter=witnessShip('lighter'),first=lighter.pos.slice();const freightModel=U.ships[lighter.model].role;
 for(let i=0;i<360;i++)updateLocalWorld(.1);const moved=dist(first,lighter.pos)>20;
 hurt(witnessShip('navy2'),1e4);const before=witnessShip('lighter').pos.slice();save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 const restored=!witnessShip('navy2')&&dist(before,witnessShip('lighter').pos)<.001;
 let tracked=false;for(let i=0;i<800&&step().kind==='witness';i++){updateLocalWorld(.1);tracked||=bolts.some(b=>b.witnessVolley&&b.track)}
 `);assert.ok(run("freightModel==='Freighter'&&moved&&restored&&tracked&&p.sunwardWitness==='silence'&&step().targetName==='California Minor'"));
});

test('Kade’s next private invitation follows independent net worth and never interrupts a live contract',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=2;p.port='Battleship Platte';spawnLocal();stationPage('dispatch');
 const waiting=ui.innerHTML.includes('pilot rank 5');startMission('story',2);const remained=!p.mission;
 p.credits=rankThresholds[4];p.mission={source:'job',def:jobs()[0],system:p.system,step:0,n:0};radio=null;contactFromKade();const quiet=!p.willardInvited;
 p.mission=null;enterFlight();contactFromKade();const first=p.log.length;radio=null;contactFromKade();`);
 assert.ok(run("waiting&&remained&&quiet&&p.willardInvited&&p.log.length===first&&pilotRank()>=5"));
});

test('the survivor can escape if all three interceptors fall and Kade hears that account',()=>{
 const run=game();run(`p=newPilot('classic');p.chapter=2;p.system='California';
 p.mission={source:'story',index:2,step:1,n:0,system:p.system,willardRevision:1};spawnLocal();enterFlight();flight.pos=witnessShip('lighter').pos.slice();
 for(let i=0;i<310;i++)updateWitness(.1);
 for(const role of ['navy0','navy1','navy2'])hurt(witnessShip(role),1e4);
 for(let i=0;i<100&&step().kind==='witness';i++)updateWitness(.1);
 const escaped=world.find(e=>e.name.includes('Milo Rell')&&!e.dead);
 `);assert.ok(run("p.sunwardWitness==='saved'&&escaped.routeDestination&&step().willardMeeting==='moon'&&warningDialogue('moon').some(line=>line[1]===witnessReport.saved[1])"));
});

test('earlier third-chapter saves keep their convoy, scan, combat or berth progress',()=>{
 for(let i=0;i<4;i++){const run=game();run(`p=newPilot('classic');p.chapter=2;p.system='California';p.mission={source:'story',index:2,step:${i},n:0,system:p.system};
 const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic')`);
 assert.ok(run("p.mission.step==="+([3,5,8,9][i])+"&&p.mission.willardRevision===3&&p.lonnerBulletin"))}
});

test('the civilian view blends in, tracks the last known position and yields to manual flight',()=>{
 const run=game();run(`p=newPilot('classic');p.chapter=2;p.system='California';
 p.mission={source:'story',index:2,step:1,n:0,system:p.system,willardRevision:1};spawnLocal();enterFlight();
 const s=witnessState(),lighter=witnessShip('lighter');flight.pos=V.add(lighter.pos,[0,20,-100]);s.started=true;s.age=28;
 const chase=chaseCam(0),entry=flightCamera(0),joined=dist(chase.eye,entry.eye)<.001;
 s.age=46;const close=dist(flightCamera(0).eye,lighter.pos)<70;renderer.cam=flightCamera(0);leaveFlightBroadcast();
 const restored=dist(renderer.cam.eye,flightCamera(0).eye)<.001;
 s.manualCamera=false;hurt(lighter,1e5,1e5,'explosive',false);const holds=witnessCameraActive();s.endAge=9;
 const exits=dist(chaseCam(0).eye,flightCamera(0).eye)<.001;`);
 assert.ok(run('joined&&close&&restored&&holds&&exits'));
});

test('border clearance requires the assigned lane, expires on flight time and resumes at the launch pad',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:2,system:'California',port:'California Minor',copperSurvey:1,borderSurvey:1});
 p.mission={source:'story',index:2,step:3,system:p.system,n:0,willardRevision:6};spawnLocal();stationPage('concourse');launch();
 const charted=lastPortTab==='borderBrief'&&ui.innerHTML.includes('borderlaunch');
 enterFlight();const first=borderEntry(),rings=first.gridRings.map(getE);
 const surveyed=rings.length===10&&rings.every((e,i)=>dist(e.pos,copperSurveyPoint(...borderRings[i]))<.01);
 flight.pos=laneRoutePort('San Diego Border Station').pos.slice();updatePassage(29.9);
 const held=passageState().phase==='border'&&!passageShip('lead')&&borderLaneHold(rings[1]);
 updatePassage(.11);const reminder=passageState().calls.includes('remind');
 updatePassage(30);updatePassage(60);const repeated=passageState().hurryCount===2;
 save();const backup=JSON.stringify(p);readStore=()=>JSON.parse(backup);startPilot('classic');
 const restored=passageState().age>119&&passageState().age<121;
 updatePassage(171);const reset=mode==='station'&&p.port==='California Minor'&&passageState().age===0&&p.mission.step===3;
 launch();const retry=lastPortTab==='borderBrief';
 `);
 for(const check of ['charted','surveyed','held','reminder','repeated','restored','reset','retry'])assert.equal(run(check),true,check);
});
test('border control releases two convoy transponders and starts a fresh rendezvous clock',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:2,system:'California',copperSurvey:1,borderSurvey:1});
 p.mission={source:'story',index:2,step:3,system:p.system,n:0,willardRevision:6};spawnLocal();enterFlight();
 const first=borderEntry();flight.pos=V.sub(first.pos,[0,0,40]);transitStart(first);const ride=transit;
 const boarded=passageState().boarded&&ride.lane;manualFlight();const locked=transit===ride;
 passageState().age=288;updatePlayerLane(ride.duration);
 const crossing=passageState().phase==='clearance'&&!passageShip('lead');
 for(let i=0;i<85;i++){updateRadio(1);updatePassage(1);if(passageState().phase==='meet')break}
 const lead=passageShip('lead'),identified=!!lead&&!!passageShip('wing')&&!passageState().age;
 flight.pos=V.add(lead.pos,[2501,0,0]);updatePassage(30.1);const warned=passageState().calls.includes('find');
 save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);
 updatePassage(260);const missed=p.port==='California Minor'&&passageState().phase==='border'&&!passageShip('lead');
 startPilot('classic');flight.pos=V.add(passageShip('lead').pos,[2499,0,0]);updatePassage(.1);
 const met=passageState().phase==='travel';
 `);
 for(const check of ['boarded','locked','crossing','identified','warned','missed','met'])assert.equal(run(check),true,check);
});
test('the Copper Reach lane carries the pilot through each surveyed aperture in both directions',()=>{
 const run=game();run(`p.system='California';spawnLocal();const first=borderEntry(),rings=first.gridRings.map(getE);
 function offsets(reverse){
  const path=reverse?rings.slice().reverse():rings,entry=path[0],exit=path.at(-1),axis=V.unit(V.sub(exit.pos,entry.pos));
  const ride=gridLaneRide(entry,V.sub(entry.pos,V.mul(axis,50)),[0,0,0],V.add(exit.pos,V.mul(axis,95)),axis,60);
  return path.slice(1).map(r=>{let lo=0,hi=ride.duration;for(let i=0;i<38;i++){const mid=(lo+hi)/2;
   if(V.dot(V.sub(gridLanePose(ride,mid).pos,r.pos),axis)<0)lo=mid;else hi=mid}
   return dist(r.pos,gridLanePose(ride,hi).pos)});
 }`);
 assert.ok(run('Math.max(...offsets(false),...offsets(true))<.01'));
});
test('surveyed convoy triggers at physical buoys, takes one mine hit and retains the three relief ships across reload',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1});
 p.mission={source:'story',index:2,step:3,system:p.system,n:0,willardRevision:6};
 spawnLocal();enterFlight();passageState().phase='meet';buildStage(false);
 let lead=passageShip('lead');flight.pos=lead.pos.slice();updatePassage(.1);
 const s=passageState(),near=(point,meters)=>V.add(point,[meters,0,0]);
 s.calls=[];flight.pos=near(passageMark(1).pos,701);updatePassage(.1);const entranceHeld=!s.entrance;
 flight.pos=near(passageMark(1).pos,699);updatePassage(.1);const checkpoint=!!s.checkpoint&&s.entrance;
 lead.pos=passageMark(1).pos.slice();s.arrived=true;updatePassage(.1);
 lead.pos=near(passageMark(2).pos,601);updatePassage(.1);const firstHeld=!s.firstBuoy;
 lead.pos=near(passageMark(2).pos,599);updatePassage(.1);s.arrived=true;updatePassage(.1);
 lead.pos=near(passageMark(3).pos,301);updatePassage(.1);const secondHeld=!s.secondBuoy;
 lead.pos=near(passageMark(3).pos,299);updatePassage(.1);s.arrived=true;updatePassage(.1);
 const trigger=passagePoint(-33317,-150,61122);lead.pos=near(trigger,1901);updatePassage(.1);
 const quiet=s.phase==='travel';lead.pos=near(trigger,1899);flight.pos=near(lead.pos,150);updatePassage(.1);
 const deployed=passageRaiderFixes.every(([x,z],i)=>dist(passageShip('raider'+i).pos,copperSurveyPoint(x,z))<.01);
 for(let i=0;i<210&&!s.relief;i++){updateRadio(1);updatePassage(1)}
 const damage=lead.health,responded=s.mineGone&&s.relief&&!!passageShip('linden2')&&damage<lead.maxHealth;
 save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 lead=passageShip('lead');updatePassage(.1);const oneHit=lead.health===damage;
 const waypoint=passageState().restartPose.pos.slice(),ammo=passageState().restartStores.missiles,credit=p.credits;
 p.missiles=0;p.hull=12;flight.pos=near(lead.pos,1800);updatePassage(.1);const limit=passageState().outside&&passageOrders()[0].includes('escort radius');
 hurt(lead,1e5,1e5,'explosive',false);const retry=passageState().phase==='fight'&&!passageState().mineGone&&dist(flight.pos,waypoint)<.01&&p.missiles===ammo&&p.credits===credit;
 readStore=()=>JSON.parse(stored);startPilot('classic');
 for(const e of world.filter(q=>q.passageFoe&&!q.dead))hurt(e,1e5,1e5,'laser',false);
 updatePassage(.1);const clear=passageState().phase==='travel'&&passageState().mark===5;
 save();const after=JSON.stringify(p);readStore=()=>JSON.parse(after);startPilot('classic');
 const escorts=[0,1,2].every(i=>!!passageShip('linden'+i))&&world.filter(q=>q.passageFoe&&!q.dead).length===0;
 `);
 for(const key of ['entranceHeld','checkpoint','firstHeld','secondHeld','quiet','deployed','responded','oneHit','limit','retry','clear','escorts'])assert.ok(run(key),key);
});
test('Pale Reach patrol challenges at 3.5 km and clearance waits for identification and the pilot’s 1.5 km crossing',()=>{
 for(const damaged of [false,true]){
  const run=game(true);
  run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1});
  p.mission={source:'story',index:2,step:3,system:p.system,n:0,willardRevision:6};
  spawnLocal();enterFlight();Object.assign(passageState(),{phase:'travel',mark:6,convoyOrders:true,entrance:true,relief:true});buildStage(false);
  let lab=defenseStation(),lead=passageShip('lead'),s=passageState();
  const near=(pos,n)=>V.add(pos,[-n,0,0]);
  const patrol=passageShip('station0'),anchor=patrol.pos.slice();
  const stationed=dist(anchor,passagePoint(-10599,0,49370))<.01&&!!passageShip('station2')&&dist(defenseVessel('guard').pos,passagePoint(-8467,54,49192))<.01;
  flight.pos=near(lab.pos,1501);lead.pos=near(lab.pos,3501);updatePassage(.1);
  const waiting=!s.approachCall&&queuePassageBerth(lab)&&!flight.berthQueued;
  lead.pos=near(lab.pos,3499);updatePassage(.1);movePassageShip(patrol,1);
  const challenged=s.approachCall&&dist(patrol.pos,anchor)>5&&passageTarget()===lab;
  maneuver('dock',lab);const queued=flight.auto===lead.id&&flight.berthQueued;
  let heardCalls=[];function tick(){updateRadio(.1);updatePassage(.1);if(s.stationAir&&heardCalls.at(-1)!==s.stationAir)heardCalls.push(s.stationAir)}
  for(let i=0;i<350&&s.stationAir!=='challenge';i++)tick();
  save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);radio=null;startPilot('classic');
  s=passageState();lead=passageShip('lead');lab=defenseStation();
  const resumed=flight.berthQueued&&flight.auto===lead.id&&s.calls[0]==='challenge';
  for(let i=0;i<350;i++)tick();
  const outer=s.phase==='travel'&&heardCalls.includes('identify')&&heardCalls.includes('hold');
  flight.pos=near(lab.pos,1499);p.hull=maxHull()*${damaged ? .8 : 1};tick();
  const inner=s.phase==='hold';for(let i=0;i<500&&step().barrera;i++)tick();
  const landedOrder=step().convoyStop&&heardCalls.includes('farewell')&&heardCalls.includes('open')&&heardCalls.includes('${damaged?'repair':'outfit'}');
  const guard=defenseVessel('guard'),guardCount=world.filter(q=>q.defenseRole==='guard'&&!q.dead).length;
  const permitted=checkDocking(lab)&&!checkDocking(laneRoutePort('California Minor'))&&!checkDocking(borderEntry());
  const released=p.passageArrival==='both'&&guardCount===1&&!!world.find(q=>q.name.startsWith('Nami Kade')&&q.npcPort?.port===lab.id);
  const berthed=world.filter(e=>e.paleArrivalRole&&e.npcPort).map(e=>[e.paleArrivalRole,e.npcPort.phase]);
  save();const dispatch=JSON.stringify(p);readStore=()=>JSON.parse(dispatch);radio=null;startPilot('classic');lab=defenseStation();
  const restored=world.filter(e=>e.paleArrivalRole&&e.npcPort).map(e=>[e.paleArrivalRole,e.npcPort.phase]);
  const queueRestored=JSON.stringify(berthed)===JSON.stringify(restored)&&berthed.length===3&&flight.auto===lab.id&&flight.autoMode==='dock';
  hurt(defenseVessel('guard'),1e5,1e5,'laser',false);buildStage(false);const casualty=!defenseVessel('guard')&&p.mission.defense.lost.includes('guard');
  `);
  for(const key of ['stationed','waiting','challenged','queued','resumed','outer','inner','landedOrder','permitted','released','queueRestored','casualty'])assert.ok(run(key),key);
 }
});
test('Sable Passage haulers hold for the escort, expose real manifests and resume a damaged ambush',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=2;p.system='California';p.port=null;p.mission={source:'story',index:2,step:3,n:0,system:p.system,willardRevision:2};
 spawnLocal();enterFlight();const border=laneRoutePort('San Diego Border Station'),station=laneRoutePort('Willard Research Station');
 flight.pos=border.pos.slice();updatePassage(.1);p.wardReply='iona';flight.pos=passageShip('lead').pos.slice();updatePassage(.1);const lamps=passageState().calls.includes('bulbs');
 scanShip(passageShip('wing'));const scan=p.passageScanned&&passageShip('wing').scanReport.cargo.Artifacts;
 const mark=passageMark(0);flight.pos=mark.pos.slice();interact(mark);const current=step();
 flight.pos=border.pos.slice();const start=passageShip('lead').pos.slice();movePassageShip(passageShip('lead'),20);
 const held=dist(start,passageShip('lead').pos)<.01;
 for(let i=0;i<550&&passageState().phase==='travel';i++){let lead=passageShip('lead');flight.pos=lead.pos.slice();movePassageShip(lead,.25);movePassageShip(passageShip('wing'),.25);updatePassage(.25)}
 const fought=passageState().phase==='fight';hurt(passageShip('raider0'),1e5);hurt(passageShip('wing'),1e5,1e5,'explosive',false);
 passageShip('lead').health=307;save();const saved=JSON.stringify(p);readStore=()=>JSON.parse(saved);startPilot('classic');
 const resumed=passageState().phase==='fight'&&passageShip('lead').health===307&&!passageShip('wing')&&!passageShip('raider0');
 hurt(passageShip('lead'),1e5,1e5,'explosive',false);
 const retry=passageState().phase==='fight'&&!!passageShip('wing')&&!!passageShip('raider0')&&!!passageShip('lead');
 `);
 assert.equal(run('scan'),9);assert.ok(run('lamps&&held&&fought&&retry&&resumed&&current.barrera&&!mark.dead'));
});
test('freight receipt requires a scan for physical evidence and remembers the surviving captain',()=>{
 const run=game();run(`p.chapter=2;p.system='California';p.port='Willard Research Station';mode='station';stationPage=()=>{};p.passageArrival='leader';
 passageDeskAction('read');const blocked=!p.passageReply;passageDeskAction('listen');const pilot=passageDeskLines[passageDeskKey()][0];
 passageDeskAction('continue');const response=passageDeskKey();p=JSON.parse(JSON.stringify(p));
 const locked=passageDeskBody();passageDeskAction('read');`);
 assert.ok(run("blocked&&pilot==='Elias Rook'&&response==='accountLoss'&&p.passageStatement==='listen'&&locked.includes('washers')"));
});

test('the first Pale Reach relaunch intercepts any course at 6.5 km and sends Kade to the moon after the 8 km and 5 km calls',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,port:'Willard Research Station',copperSurvey:1,borderSurvey:1,passageStatement:'listen'});
 p.mission={source:'story',index:2,step:5,system:p.system,n:0,willardRevision:6,passage:{stationOrders:true}};
 spawnLocal();finishLaunch();let s=sunwardFlight(),lab=defenseStation(),moon=returnPorts().moon;
 const birth=dist(returnShip('kade').pos,passagePoint(-9463,0,50189))<.01&&s.air==='departure';
 const point=(body,n)=>V.add(body.pos,[0,n,0]);flight.pos=point(lab,6499);
 const tick=()=>{updateRadio(.1);updateSunwardFlight(.1)};
 for(let i=0;i<800;i++)tick();const held=s.routeGiven&&s.phase==='crossing'&&p.heardFreightReceipt;
 flight.pos=point(lab,6501);tick();const detected=s.phase==='hails'&&!returnFighters().length;
 for(let i=0;i<39;i++)tick();const unseen=!returnFighters().length;for(let i=0;i<3;i++)tick();
 const neutral=returnFighters().length===3&&returnFighters().every(e=>!isHostile(e))&&Math.abs(dist(s.patrolAnchor,s.hailOrigin)-400)<.01;
 for(let i=0;i<160&&s.air!=='hail';i++)tick();
 const actor=returnFighters()[1];actor.scanned=true;leaveFlightBroadcast();save();const cached=JSON.stringify(p);readStore=()=>JSON.parse(cached);radio=null;startPilot('classic');
 s=sunwardFlight();lab=defenseStation();moon=returnPorts().moon;
 const recalled=s.calls[0]==='hail'&&returnFighters()[1].scanned&&!returnCameraActive();let silent;
 for(let i=0;i<400&&s.phase==='hails';i++){tick();if(s.air==='repeat'&&silent===undefined)silent=s.age-s.silence}
 const hostile=returnFighters().every(e=>e.kind==='enemy')&&silent>=2&&!p.mission.firstShot;
 const original=p.missiles;p.missiles=0;hurt(returnShip('kade'),1e6,1e6,'kinetic',false);const retry=s.phase==='hails'&&!returnFighters().length&&p.missiles===original&&dist(flight.pos,s.interceptPilot.pos)<.01;
 for(let i=0;i<300&&!s.patrolAnchor;i++)tick();hurt(returnFighters()[0],2,2,'laser',true);
 const early=p.mission.firstShot&&s.phase==='combat';
 for(const e of returnFighters())hurt(e,1e5,1e5,'kinetic',false);tick();
 flight.pos=point(moon,8001);for(let i=0;i<80;i++)tick();const outer=!s.inner;
 flight.pos=point(moon,7999);returnShip('kade').pos=point(moon,5001);for(let i=0;i<500;i++)tick();
 const away=s.inner&&!s.landing&&step().kind==='returnPatrol';returnShip('kade').pos=point(moon,4999);tick();
 const dockingCall=s.air==='land';for(let i=0;i<80&&step().kind==='returnPatrol';i++)tick();
 const onward=step().captainMeeting&&world.some(e=>e.name==='Nami Kade'&&e.npcPort?.port===moon.id);
  maneuver('dock',moon);save();const home=JSON.stringify(p);readStore=()=>JSON.parse(home);startPilot('classic');
  const restoredBerth=flight.auto===returnPorts().moon.id&&world.some(e=>e.returnToCanteen&&e.npcPort?.port===returnPorts().moon.id);`);
 for(const key of ['birth','held','detected','unseen','neutral','recalled','hostile','retry','early','outer','away','dockingCall','onward','restoredBerth'])assert.ok(run(key),key);
});
test('Copper Reach challenges the same three physical ships twice and restores their poses before combat',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=2;p.system='California';p.mission={source:'story',index:2,step:5,n:0,system:p.system,willardRevision:3};
 spawnLocal();enterFlight();flight.pos=returnPorts().fix;for(let i=0;i<52;i++)updateSunwardFlight(1);
 const ids=returnFighters().map(e=>e.id);const neutral=returnFighters().every(e=>!isHostile(e));
 for(let i=0;i<19;i++){for(const e of returnFighters())moveReturnActor(e,1);updateSunwardFlight(1)}
 const hailsHeard=sunwardFlight().line;const camera=returnCameraActive();leaveFlightBroadcast();
 const before=returnFighters()[0].pos.slice();save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 const held=sunwardFlight().line===hailsHeard&&dist(returnFighters()[0].pos,before)<.01&&!returnCameraActive();
 const contacts=returnFighters().map(e=>e.id);for(let i=0;i<7;i++)updateSunwardFlight(1);
 const armed=returnFighters().every(e=>contacts.includes(e.id)&&isHostile(e)&&e.kind==='enemy');`);
 assert.ok(run('ids.length===3&&neutral&&camera&&held&&armed&&hailsHeard===3'));
});

test('opening fire during the hails changes Kade’s testimony at the canteen',()=>{
 const run=game();run(`p=newPilot('classic');p.chapter=2;p.system='California';p.mission={source:'story',index:2,step:5,n:0,system:p.system,willardRevision:3};
 spawnLocal();enterFlight();sunwardFlight().hailOrigin=returnPorts().fix;setReturnPhase('hails');hurt(returnFighters()[0],5);
 const early=p.mission.firstShot&&sunwardFlight().phase==='combat';
 p.mission.step=6;p.port='California Minor';p.mission.captainLine=4;showCaptainTable();const testimony=ui.innerHTML;
 captainAction('next');captainAction('next');const blocked=p.mission.captainLine===5;captainAction('freedom');showCaptainTable();captainAction('next');
 const response=ui.innerHTML;`);assert.ok(run("early&&blocked&&testimony.includes('Rook fired')&&p.striderReply==='freedom'&&response.includes('Civilian frequency')"));
});

test('the captain’s offer survives a reload and returning to the concourse preserves the response',()=>{
 for(const reply of ['duty','freedom']){
  const run=game(true);
  run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=2;p.system='California';p.port='California Minor';
  p.mission={source:'story',index:2,step:ClassicStory[2].steps.findIndex(st=>st.captainMeeting),n:0,system:p.system,willardRevision:6};
  spawnLocal();stationPage('bar');captainAction('open');const greeting=p.mission.captainLine===-1&&storyBackdrop==='strider-rook';
  while(captainSequence()[p.mission.captainLine]!=='offer')captainAction('next');
  var snap=JSON.stringify(p);readStore=()=>JSON.parse(snap);startPilot('classic');
  var offered=lastPortTab==='captain'&&storyBackdrop==='strider-canteen';captainAction('${reply}');
  stationPage('concourse');snap=JSON.stringify(p);startPilot('classic');const left=lastPortTab==='concourse';
  captainAction('open');const returned=captainSequence()[p.mission.captainLine]===p.striderReply&&storyBackdrop==='strider-rook';
  captainAction('next');captainAction('next');const rising=storyBackdrop==='strider-exit';captainAction('next');`);
  assert.equal(run("greeting&&offered&&left&&returned&&rising&&storyBackdrop==='strider-chart'"),true);
  run("captainAction('next')");assert.equal(run("step().kind==='cruiserRun'&&!p.mission.captainSeated"),true);
 }
});

test('heavy torpedoes can be intercepted, survive save/load, hit their assigned hull and end the battle only after impact',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=2;p.system='California';p.mission={source:'story',index:2,step:8,n:0,system:p.system,willardRevision:3};
 spawnLocal();enterFlight();flight.pos=V.add(defenseStation().pos,[300,0,0]);updateDefense(.1);defenseState().age=48;updateDefense(.1);
 const guard=defenseVessel('guard');const bomber=defenseVessel('bomber0');
 bomber.pos=V.add(guard.pos,[0,0,410]);fireDefenseTorpedo(bomber,guard);fireDefenseTorpedo(bomber,guard);
 const intercepted=world.find(e=>e.torpedoSerial);applyProjectileImpact({who:'player',age:0,ttl:2,damage:20}, {entity:intercepted,point:intercepted.pos});
 const one=defenseState().torpedoes.length===1;
 save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 const torpedo=world.find(e=>e.torpedoSerial&&!e.dead),tracked=torpedo.victimRole==='guard'&&isHostile(torpedo);
 for(const e of defenseHostiles())hurt(e,1e6);updateDefense(1);const live=step().kind==='stationDefense';
 const h=defenseVessel('guard').health;for(let i=0;i<20&&!torpedo.dead;i++)flyDefenseTorpedo(torpedo,.5);
 const hit=defenseVessel('guard').health<h;updateDefense(.1);
 `);assert.ok(run("one&&tracked&&live&&hit&&step().kind==='standDown'"));
});

test('relief checkpoints restore the squadron, preserve earned bounties and reduce pay if a protected ship is lost',()=>{
 const run=game();run(`p=newPilot('classic');p.chapter=2;p.system='California';p.mission={source:'story',index:2,step:8,n:0,system:p.system,willardRevision:3};
 spawnLocal();enterFlight();flight.pos=V.add(defenseStation().pos,[230,0,0]);updateDefense(.1);
 hurt(defenseVessel('fighter0'),1e5);const earned=p.credits;defenseImpact(defenseStation(),1e5);updateDefense(.1);
 hurt(defenseVessel('fighter0'),1e5);const once=earned===p.credits;
 hurt(defenseVessel('guard'),1e5,1e5,'explosive',false);for(const e of defenseHostiles())hurt(e,1e5);
 defenseState().age=50;updateDefense(.1);for(const e of defenseHostiles())hurt(e,1e5);updateDefense(.1);
 const base=p.credits;for(let i=0;i<36&&p.mission;i++)updateDefense(1);
 `);assert.ok(run("once&&p.researchRescue==='casualties'&&p.chapter===3&&p.credits-base===6100&&mode==='flight'"));
});

test('a delayed draw cannot bring a dismissed broadcast camera into a later battle',()=>{
 const run=game();run(`flight.pos=[11000,700,15000];flight.cam=null;flight.broadcastReturn={age:.02,started:simTime,cam:lookAt([0,1,-8],[0,0,5])};
 simTime+=4;const pose=flightCamera(0);`);assert.ok(run('!flight.broadcastReturn&&dist(pose.eye,flight.pos)<30'));
});

test('squadron transponders and cargo scans identify friendly cruisers and their two fitted batteries',()=>{
 const run=game();run(`p=newPilot('classic');p.chapter=2;p.system='California';p.rep['Liberty Navy']=-60;p.mission={source:'story',index:2,step:8,n:0,system:p.system,willardRevision:3};spawnLocal();enterFlight();
 flight.pos=V.add(defenseStation().pos,[210,0,0]);updateDefense(.1);const greyfin=returnShip('cruiser0'),boat=defenseVessel('gunboat0');
 const scanAt=e=>{flight.pos=V.add(e.pos,[0,62,0]);scanShip(e);return e.scanReport};
 const blue=scanAt(greyfin),red=scanAt(boat);focusId=greyfin.id;const hud=sensorReadout();
 `);assert.ok(run("isFriendly(greyfin)&&!isHostile(greyfin)&&hud.includes('Concord cruiser')&&blue.weapons.length===2&&blue.weapons.every(m=>m.name==='Stormguard Turret 6')&&red.weapons.length===2&&red.weapons.every(m=>m.name==='Kiln Turret 6')"));
});

test('Pale Reach grants rank six and the rank-seven invitation leaves independent jobs available',()=>{
 const run=game();run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=3;p.system='California';p.port='Willard Research Station';spawnLocal();
 stationPage('dispatch');const locked=pilotRank()===6&&ui.innerHTML.includes('pilot rank 7');
 startMission('story',3);const stayed=!p.mission&&!p.departureInvited;
 p.credits=rankThresholds[6];pilotRank();enterFlight();radio=null;
 updateDepartureInvitation(6.9);const quiet=!p.departureInvited;
 updateDepartureInvitation(.11);const heard=p.departureInvited&&!p.departureCourse&&radio.speaker==='Kade';
 updateRadio(20);updateDepartureInvitation(.1);const independent=!p.mission&&p.departureCourse&&routeEnd==='New York'&&obj()?.destination==='New York';
 p.port='Willard Research Station';stationPage('dispatch');
 const job=jobs()[0];p.rep[job.employer]=50;startMission('job',0,job);`);
 assert.ok(run("locked&&stayed&&quiet&&heard&&independent&&p.mission.source==='job'"));
 assert.equal(run("p.log.filter(s=>s.includes('Private dispatch · Kade asked')).length"),1);
});

test('Kade waits for free airtime and restores the Hearth course after a mid-call save',()=>{
 const run=game(true);run(`const slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)??null;
 p=newPilot('classic');Object.assign(p,{chapter:3,rank:7,system:'New York',port:null});spawnLocal();enterFlight();
 let speaking=false;AudioDeck.isSpeaking=()=>speaking;AudioDeck.speak=()=>{speaking=true};
 radio={speaker:'Port control',time:2};updateDepartureInvitation(7);const queued=!p.departureInvited;
 updateRadio(2);updateDepartureInvitation(.1);const talking=radio.speaker==='Kade'&&!p.departureCourse;
 save();radio=null;speaking=false;startPilot('classic');updateDepartureInvitation(.1);
 const replay=radio.speaker==='Kade'&&speaking&&!p.departureCourse;
 updateRadio(25);updateDepartureInvitation(.1);const held=!p.departureCourse;
 speaking=false;updateDepartureInvitation(.1);const plotted=p.departureCourse&&obj()?.name==='Manhattan';
 save();startPilot('classic');updateDepartureInvitation(10);`);
 assert.ok(run("queued&&talking&&replay&&held&&plotted&&obj()?.name==='Manhattan'&&!p.mission"));
 assert.equal(run("p.log.filter(s=>s.includes('Private dispatch · Kade asked')).length"),1);
});

test('Kez’s evidence survives deferral, visiting the equipment counter, and reloading the apron',()=>{
 for(const q of ['buyer','ledger']){
  const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=3;p.rank=7;p.system='New York';p.port='Manhattan';p.striderReply='duty';p.sunwardWitness='saved';spawnLocal();startMission('story',3);
   const state=()=>p.mission.departure;while(state().line<departureDialogue(state()).length-1)departureAction('next');
   const remembered=departureDialogue(state()).some(row=>row[1]===departureTalk.captainDuty[1]);
   departureAction('review');const terms=ui.innerHTML.includes('7,000 credits')&&ui.innerHTML.includes('Trace the Greyfin');
   departureAction('later');while(p.mission)departureAction('next');
   stationPage('outfit');startMission('story',3);const returned=state().room==='reoffer';
   departureAction('next');departureAction('review');departureAction('join');departureAction('join');
   while(state().room==='accepted')departureAction('next');
   while(state().line<departureDialogue(state()).length-1)departureAction('next');departureAction('${q}');
   const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');departureAction('open');
   const kept=state().question==='${q}'&&departureDialogue(state()).at(-1)[1]===departureTalk.milo[1];
   while(state().room==='witness')departureAction('next');
   while(state().line<departureDialogue(state()).length-1)departureAction('next');
   departureAction('leave');departureAction('leave');cargoPage();`);
  assert.ok(run("terms&&returned&&remembered&&kept&&p.mission.step===1&&ui.innerHTML.includes('Haven stone')"));
  assert.equal(run('p.havenStone.evidence'),q==='buyer'?'ticket':'ladder');
 }
});

test('the Hearth plan can be declined repeatedly while the pilot takes independent work',()=>{
 const run=game(true);run(`mountViewer=()=>{};const slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)??null;
 p=newPilot('classic');Object.assign(p,{chapter:3,rank:7,port:'Manhattan',system:'New York',departureBookmark:{room:'ledger',line:5}});
 spawnLocal();startMission('story',3);const cash=p.credits,room=()=>p.mission?.departure?.room;
 const previousSave=room()==='reoffer';departureAction('next');departureAction('review');startPilot('classic');
 const restored=room()==='offer'&&lastPortTab==='departure'&&ui.innerHTML.includes('Proposed fee');
 for(let i=0;i<2;i++){
  departureAction('later');departureAction('next');departureAction('next');
  if(p.mission||!p.departureBookmark)throw Error('Contract slot still occupied');
  const job=jobs()[0];p.rep[job.employer]=50;startMission('job',0,job);const active=p.mission;
  if(active?.source!=='job'||startMission('story',3)!==false||p.mission!==active)throw Error('Independent contract replaced');
  abandonContract();enterFlight();dockAt(laneRoutePort('Manhattan'));if(room()!=='reoffer')throw Error('Missing arrival reoffer');
  departureAction('next');departureAction('review');
 }
 departureAction('join');departureAction('join');startPilot('classic');
 const signed=room()==='accepted'&&p.log.filter(line=>line.includes('Signed · Kade')).length===1&&p.credits===cash;
 stationPage('concourse');startPilot('classic');const ashore=lastPortTab==='concourse';departureAction('open');
 departureAction('next');departureAction('next');`);
 assert.ok(run("previousSave&&restored&&signed&&ashore&&room()==='witness'&&p.mission.step===0"));
});

function blockadePilot(run,phase){
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=3;p.rank=7;p.havenStone={witness:'Kez Marr',evidence:'ticket'};p.system='New York';p.port=null;
 p.mission={index:3,source:'story',step:1,n:0,system:p.system,departureRevision:1};spawnLocal();enterFlight();const s=escapeState();
 s.relieved=${!['siege','launch'].includes(phase)};escapePhase('${phase}');`);
}

test('the Hearth escape climbs through the surveyed ring with both cruiser screens and no solid inside the planet',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=3;p.port='Manhattan';p.mission={index:3,source:'story',step:1,n:0,system:p.system,departureRevision:2};
 spawnLocal();const earlierRadius=laneRoutePort('Manhattan').r;launch();
 const home=laneRoutePort('Manhattan'),seq=flight.sequence,berth=berthFrame(home),radii=[],climb=seq.orbitClimb;
 for(let i=0;i<=22;i++){approachPose(seq,i/22);radii.push(dist(flight.pos,home.pos))}
 approachPose(seq,3.8/seq.duration);const ringClear=dist(flight.pos,climb.from);
 finishApproach();const launchPos=flight.pos.slice(),kade=escapeShip('kade'),screen=escapeShip('screen3');
 const inside=world.filter(e=>e!==home&&!e.dead&&dist(home.pos,e.pos)<home.r+e.r).map(e=>e.name);
 const flightCount=escapeShips().filter(e=>e.cordonWing).length;
 save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');`);
 assert.equal(run('earlierRadius'),42000);assert.equal(run('home.r'),42000);
 assert.equal(run('Math.round(dist(home.orbitalChart.origin,berth.mouth))'),4229);assert.ok(run('Math.min(...radii)>home.r+1500'));
 assert.ok(run('ringClear<.001&&dist(launchPos,slateSurveyPoint(-33375,0,-28512))<.001'));
 assert.deepEqual(Array.from(run('inside')),[]);assert.equal(run('flightCount'),11);
 assert.equal(run('Math.round(dist(kade.pos,screen.pos))'),4892);
 assert.ok(run("dist(flight.pos,launchPos)<.001&&escapeShip('screen2')&&escapeShip('flag')&&p.foundryReturnSurvey"));
});

test('the patrol flyby waits for Kade, leaves the helm live and remembers a dismissed camera',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=3;p.port='Manhattan';
 p.mission={source:'story',index:3,step:1,n:0,system:p.system,departureRevision:2};
 spawnLocal();launch();finishApproach();const s=escapeState();updateEscapeFlight(.1);
 updateEscapeFlight(4);const silent=!cordonCameraActive();updateRadio(20);updateEscapeFlight(.1);
 const intro=cordonCameraActive()&&s.cue===1;updateEscapeFlight(1.1);
 const origin=flight.pos.slice();keys.add('KeyW');for(let i=0;i<40;i++)updateFlight(.05);keys.delete('KeyW');
 const shot=flightCamera(.05),lead=escapeShip('Kite0'),planet=laneRoutePort('Manhattan');
 const airborne=dist(shot.eye,planet.pos)>planet.r&&dist(shot.eye,lead.pos)<300&&dist(origin,flight.pos)>10;
 leaveFlightBroadcast();save();const saved=JSON.stringify(p);readStore=()=>JSON.parse(saved);startPilot('classic');`);
 assert.ok(run("silent&&intro&&airborne&&!cordonCameraActive()&&escapeState().manualCamera"));
});

test('Kade closes the lane at two kilometres and relief orders follow the ships through the cordon',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=3;p.port='Manhattan';p.mission={source:'story',index:3,step:1,n:0,system:p.system,departureRevision:2};
 spawnLocal();launch();finishApproach();
 let s=escapeState(),kade=escapeShip('kade'),screen=escapeShip('screen3'),flag=escapeShip('flag');
 const call=()=>{updateRadio(20);updateEscapeFlight(.1)};
 flight.pos=screen.pos.slice();for(let i=0;i<55;i++)call();
 const held=s.phase==='launch'&&s.pursuit&&!s.closing;
 hurt(screen,1e5);hurt(flag,1e5);kade.pos=V.add(screen.pos,[2400,0,0]);call();
 const first=s.phase==='launch'&&s.closing;kade.pos=V.add(screen.pos,[1990,0,0]);call();
 let lead=escapeShip('cruiser0');const initial=dist(flag.pos,lead.pos);
 kade.pos=V.add(flag.pos,[2980,0,0]);call();call();
 lead.pos=V.add(flag.pos,[3950,0,0]);call();const score=s.chase&&!s.incoming;
 lead.pos=V.add(flag.pos,[2400,0,0]);call();const report=radio.line;
 save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');s=escapeState();flag=escapeShip('flag');lead=escapeShip('cruiser0');
 lead.pos=V.add(flag.pos,[1450,0,0]);call();const rescue=s.phase;
 s.age=30;call();call();hurt(flag,1e6);const limit=flag.health/flag.maxHealth;
 call();const mayday=radio.line;call();updateEscapeFlight(3.1);const order=radio.line;
 const boats=world.filter(e=>e.boatIndex!==undefined);flight.pos=boats[0].pos.slice();interact(boats[0]);
 save();const secondSave=JSON.stringify(p);readStore=()=>JSON.parse(secondSave);startPilot('classic');s=escapeState();call();
 const replay=radio.line;call();call();`);
 assert.ok(run('held&&first&&score'));assert.equal(run('Math.round(initial)'),9211);
 assert.equal(run('report'),run('escapeRadio.incoming[1]'));assert.equal(run('rescue'),'rescue');
 assert.equal(run('limit'),.2);assert.equal(run('mayday'),run('escapeRadio.codeRed[1]'));assert.equal(run('order'),run('escapeRadio.abandon[1]'));
 assert.ok(run("boats.length===3&&s.boats[0].aboard&&world.filter(e=>e.boatIndex!==undefined&&!e.dead).length===2"));
 assert.equal(run('replay'),run('escapeRadio.abandon[1]'));assert.ok(run("!escapeShip('flag')&&s.phase==='academy'"));
});

test('the Resolute counts three seconds from the recorded emergency and launches boats during incidental warnings',()=>{
 const run=game(true);blockadePilot(run,'rescue');run(`p.hearthSurvey=1;let speaking=false;
 AudioDeck.isSpeaking=()=>speaking;AudioDeck.speak=()=>{speaking=true};
 s.cue=2;s.distress='hit';radio=null;updateResoluteDistress(s,.1);
 const started=radio.orbitVoiced&&radio.orbitOrder==='codeRed';updateResoluteDistress(s,5);
 const waiting=s.distress==='codeRed';speaking=false;updateResoluteDistress(s,.05);
 const armed=s.distress==='boats'&&s.fuse===3&&radio.time>0;
 radio={priority:0,time:8,line:'Incoming missile. Deploy countermeasures.'};speaking=true;
 updateResoluteDistress(s,2.95);const held=!s.boats;updateResoluteDistress(s,.06);
 const order=radio.orbitOrder,launchCount=s.boats.length;speaking=false;updateResoluteDistress(s,.05);`);
 assert.ok(run("started&&waiting&&armed&&held&&order==='abandon'&&launchCount===3&&!escapeShip('flag')"));
});

test('a lost wing brings reserves, and leaving the orbital engagement supports a clean retry',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=3;p.port='Manhattan';p.mission={source:'story',index:3,step:1,n:0,system:p.system,departureRevision:2};
 spawnLocal();const home=laneRoutePort('Manhattan');createWaypoint(home.pos.slice());launch();finishApproach();
 const entry=escapeState().launchPilot.pos.slice();const safe=dist(home.pos,waypointRecords()[0].pos)>4000;
 const far=createWaypoint(laneRoutePort('gate:Texas').pos);const targetMark=far.pos.slice();
 for(let i=0;i<5;i++)hurt(escapeShip('Kite'+i),1e5);
 const replacements=escapeShips().filter(q=>q.cordonWing==='Gold').length;
 for(let i=0;i<3;i++)hurt(escapeShip('Gold'+i),1e5);
 const reserve=escapeShips().filter(q=>q.cordonWing==='Gold reserve').length;
 const kills=p.kills;const wing=escapeShip('kade');maneuver('formation',wing);
 flight.vel=[63,-5,7];flight.throttle=.78;save();const snapshot=JSON.stringify(p);readStore=()=>JSON.parse(snapshot);startPilot('classic');
 const held=flight.auto===escapeShip('kade').id&&flight.throttle===.78&&flight.vel[0]===63;
 flight.pos=V.add(escapeLane(escapeRoutes[0]).pos,[7000,0,0]);updateEscapeFlight(.1);const lost=mode==='dead'&&flight.leftCordon;
 respawn();const again=escapeShip('Kite0');hurt(again,1e5);`);
 assert.ok(run('safe&&lost&&held'));assert.equal(run('replacements'),3);assert.equal(run('reserve'),5);
 assert.ok(run("!p.havenWarrant&&mode==='flight'&&dist(flight.pos,entry)<.001&&p.kills===kills&&escapeState().phase==='launch'"));
 assert.ok(run('waypointRecords().some(w=>dist(w.pos,targetMark)<.001)'));
});

test('Resolute blocks coupling until the ship is destroyed and the same damaged fleet reloads',()=>{
 const run=game(true);blockadePilot(run,'siege');run(`const ring=escapeGeometry().ring;flight.pos=ring.pos.slice();transitStart(ring);
 const locked=!transit;hurt(escapeShip('interceptor0'),1e5);const flagship=escapeShip('flag');flagship.health=340;save();
 const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
 const restored=escapeShip('flag').health===340&&!escapeShip('interceptor0');escapeState().relieved=true;escapePhase('rescue');
 for(let i=0;i<1000&&escapeShip('flag');i++) {
  for(const e of escapeShips().filter(q=>q.escapeBattery))moveEscapeShip(e,.1);
  for(const bolt of bolts)updateProjectile(bolt,.1);bolts=bolts.filter(b=>b.age<b.ttl);
 }
 const sunk=!escapeShip('flag');escapeState().age=45;escapeState().cue=2;updateEscapeFlight(.1);`);
 assert.ok(run("locked&&restored&&sunk&&escapeState().phase==='academy'"));
});

test('reloading during the academy lane preserves player transit and the pursuing wing',()=>{
 const run=game(true);blockadePilot(run,'academy');run(`const entry=escapeObjective();flight.pos=entry.pos.slice();transitStart(entry);
 for(let i=0;i<90;i++)updateFlight(1/60);save();const age=transit.age,pos=flight.pos.slice(),json=JSON.stringify(p);
 readStore=()=>JSON.parse(json);startPilot('classic');const resumes=transit&&transit.e.laneRoute===escapeRoutes[0]&&transit.age===age&&dist(pos,flight.pos)<.001;
 for(let i=0;i<5000&&escapeState().phase==='academy';i++)updateFlight(1/60);
 const newRing=escapeObjective();`);assert.ok(run("resumes&&escapeState().phase==='relay'&&newRing.laneRoute===escapeRoutes[1]"));
});

function academyPilot(run){
 run(`p=newPilot('classic');p.chapter=3;p.port='Manhattan';
 p.mission={index:3,source:'story',step:1,n:0,system:p.system,departureRevision:2};
 spawnLocal();launch();finishApproach();escapeState().relieved=true;escapeState().lost.push('flag');escapePhase('academy');
 let s=escapeState(),a=s.academyRun,entry=escapeObjective();flight.pos=entry.pos.slice();`);
}

test('academy flights muster at twenty kilometres and each reserve launches once on the second loss',()=>{
 const run=game(true);academyPilot(run);
 run(`const origin=slateSurveyPoint(-33270,0,-33039);flight.pos=V.add(origin,[19999,0,0]);updateEscapeFlight(.1);
 const held=!a.muster;flight.pos=V.add(origin,[20001,0,0]);updateEscapeFlight(.1);
 const twelve=escapeShips().filter(e=>e.academyWing).length;
 const red=escapeShip('academy-Red-0-0'),distance=dist(red.pos,slateSurveyPoint(-37274,-19,28871));
 hurt(red,1000);const first=a.reserves.length;hurt(escapeShip('academy-Red-0-1'),1000);
 save();let data=JSON.stringify(p);readStore=()=>JSON.parse(data);startPilot('classic');s=escapeState();a=s.academyRun;
 hurt(escapeShip('academy-Red-0-2'),1000);`);
 assert.ok(run('held&&twelve===12&&distance<.001&&first===0&&a.reserves.length===1&&escapeShips().filter(e=>e.academyReserve).length===3'));
 assert.ok(run("!escapeShip('screen3')&&!escapeShip('flag')&&!escapeShip('academy-Red-0-0')"));
});

test('the escape can save both covering pilots and restore the interchange on a missed tether',()=>{
 const run=game(true);academyPilot(run);
 run(`boardAcademyRoute(s,entry);flight.pos=getE(entry.mate).pos.slice();exitEscapeLane(entry);
 let gate=escapeObjective(),kade=escapeShip('kade');const locked=laneOffline(gate);
 kade.pos=slateSurveyPoint(-34904,0,29594);updateEscapeFlight(.1);
 const open=!laneOffline(gate);
 for(const wing of ['Red','Blue']){
  for(let n=0;n<2;n++)hurt(escapeShip('academy-'+wing+'-0-'+n),1000);
  updateEscapeFlight(.1);
 }
 const saved=a.safe.join(',')==='0,1'&&!s.lost.includes('flank0')&&a.calls.includes('fiveClear');
 flight.pos=V.add(gate.pos,[1500,0,0]);updateEscapeFlight(30);const warned=escapeOrders()[0];updateEscapeFlight(60);
 const failed=mode==='dead'&&flight.leftAcademy;respawn();s=escapeState();a=s.academyRun;
 const restored=s.phase==='relay'&&a.safe.length===0&&s.paid.includes('academy-Red-0-0')&&!!escapeShip('academy-Red-0-0');
 flight.pos=V.add(escapeObjective().pos,[11001,0,0]);updateEscapeFlight(.1);`);
 assert.ok(run("locked&&open&&saved&&warned.includes('coupling ring')&&failed&&restored&&mode==='dead'"));
});

test('a coupled formation reloads on its leader and finishes both corridors under F4',()=>{
 const run=game(true);academyPilot(run);
 run(`const kade=escapeShip('kade');s.age=8;kade.pos=entry.pos.slice();flight.pos=V.add(entry.pos,[10,0,10]);maneuver('formation',kade);
 moveEscapeShip(kade,.02);const joined=transit?.formation===kade.id&&a.firstRide;
 for(let i=0;i<30;i++)updateFlight(.05);const age=transit.age;save();
 const data=JSON.stringify(p);readStore=()=>JSON.parse(data);startPilot('classic');s=escapeState();a=s.academyRun;
 const leader=escapeShip('kade'),continued=transit?.formation===leader.id&&transit.path===leader.npcLane&&age===transit.age;
 for(let i=0;i<6500&&mode==='flight'&&!a.retired;i++){updateFlight(.05);if(p.shield<maxShield()*.3)useSupply('bat');if(p.hull<maxHull()*.65)useSupply('bot')}
 `);
 assert.ok(run("joined&&continued&&a.secondRide&&s.phase==='dust'&&a.flank===2&&a.retired"));
});

test('academy transmissions repeat an interrupted recording after reload before advancing the queue',()=>{
 const run=game(true);academyPilot(run);
 run(`queueFlightOrders(a,'contact','cover');radio=null;playFlightOrders(a,escapeRadio);save();const data=JSON.stringify(p);
 readStore=()=>JSON.parse(data);startPilot('classic');a=escapeState().academyRun;radio=null;playFlightOrders(a,escapeRadio);
 const restarted=radio.flightOrder==='contact'&&a.heard.length===0;radio.time=0;playFlightOrders(a,escapeRadio);
 const coverage=radio.flightOrder==='cover'&&a.heard.join(',')==='contact';radio.time=0;playFlightOrders(a,escapeRadio);`);
 assert.ok(run("restarted&&coverage&&a.calls.length===0&&a.heard.join(',')==='contact,cover'"));
});

test('Cresset survivors and personal evidence reach Beckford without exposing a premature news warrant',()=>{
 const run=game();blockadePilot(run,'relay');run(`const hidden=!availablePortReports().some(r=>r.id==='hearth-warrant');p.havenWarrant=true;
 const port=laneRoutePort('Manhattan'),blocked=!dockingAllowed(port);const report=availablePortReports().find(r=>r.id==='hearth-warrant');
 hurt(escapeShip('flank0'),10000);exitEscapeLane(escapeObjective());const lab=laneRoutePort('Beckford Research Station');
 flight.pos=V.add(lab.pos,[0,4000,0]);maneuver('dock',lab);const approach=flight.auto===lab.id;flight.pos=navigationPoint(lab).slice();const queued=dist(flight.pos,lab.pos)>fieldRange(lab)&&!checkDocking(lab)&&flight.berthQueued;escapeState().age=60;escapeState().cue=4;updateEscapeFlight(.1);
 if(mode==='approach')finishApproach();else dockAt(lab);
 const mentions=beckfordLines().some(row=>row[1]===beckfordTalk.ticket[1]);`);
 assert.ok(run("hidden&&blocked&&reportNote(report).includes('Kez Marr')&&approach&&queued&&atBeckford()&&mentions"));
});

test('a pilot berthed early at Beckford restores at the intake with unfinished dialogue and crew intact',()=>{
 const run=game(true);blockadePilot(run,'dust');run(`escapeState().cue=2;escapeState().age=35;
 escapeState().boats=[{aboard:true}];p.port='Beckford Research Station';
 const stuck=JSON.stringify(p);readStore=()=>JSON.parse(stuck);startPilot('classic');
 const lab=laneRoutePort('Beckford Research Station'),waiting=mode==='flight'&&flight.berthQueued&&nearBerthEntry(lab,flight.pos)&&escapeState().cue===2;
 radio=null;updateEscapeFlight(2);const departure=escapeState().cue===3&&p.mission.step===1;
 radio=null;updateEscapeFlight(23);if(mode==='approach')finishApproach();else dockAt(lab);`);
 assert.ok(run("waiting&&departure&&atBeckford()&&p.resoluteBoatCrews===1"));
});

test('the Cresset run follows seven surveyed rings and restores an active approach through the dust',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=3;p.port='Manhattan';
 p.mission={source:'story',index:3,step:1,n:0,system:p.system,departureRevision:2};
 spawnLocal();launch();finishApproach();const lane=escapeLane(escapeRoutes[1]),rings=lane.gridRings.map(getE);
 const length=rings.slice(1).reduce((total,e,i)=>total+dist(e.pos,rings[i].pos),0);
 const axis=V.unit(V.sub(rings.at(-1).pos,lane.pos));
 const ride=gridLaneRide(lane,lane.pos,[0,0,0],V.add(rings.at(-1).pos,V.mul(axis,95)),axis,60);
 const accurate=rings.slice(1).every((e,i)=>dist(V.add(ride.legs[i].start,V.mul(ride.legs[i].dir,ride.legs[i].length)),e.pos)<.001);
 escapePhase('dust');let lab=laneRoutePort('Beckford Research Station'),s=escapeState();
 const clear=environmentAt(lab.pos),fog=environmentAt(rings.at(-1).pos),first=escapeObjective();
 const berth=berthFrame(lab),shutters=berthSurface(lab,berth.exit,V.mul(berth.axis,-1),150);
 const core=Landmarks.collectionStation(),pieces=[-1,0,1,2].map(i=>Landmarks.collectionStation(i));
 const hardware=shutters&&hasFixedBerth(lab)&&hasShutters(lab)&&dist(berth.exit,navigationPoint(lab))<.001&&
   core.p.length===pieces.reduce((n,m)=>n+m.p.length,0)&&pieces.every(m=>m.p.length>300);
 flight.pos=first.pos.slice();maneuver('goto',first);updateEscapeFlight(.1);save();
 const data=JSON.stringify(p);readStore=()=>JSON.parse(data);startPilot('classic');s=escapeState();
 const retained=s.approachFix===1&&getE(flight.auto)===escapeObjective()&&escapeObjective().name==='Cold antenna';
 flight.pos=escapeObjective().pos.slice();updateEscapeFlight(.1);flight.pos=escapeObjective().pos.slice();updateEscapeFlight(.1);
 lab=laneRoutePort('Beckford Research Station');const berthed=s.approachFix===3&&escapeObjective()===lab;
 const labSite=lab.pos.slice();p.beckfordDestroyed=true;p.beckfordWreckAge=4;spawnLocal(true);
 const wreck=world.find(e=>e.collectorFragment&&e.part<0),persisted=dist(labSite,wreck.pos)<4&&!laneRoutePort('Beckford Research Station');`);
 assert.equal(run('rings.length'),7);assert.equal(run('Math.round(length)'),45003);
 assert.ok(run('accurate&&retained&&berthed&&persisted&&hardware'));
 assert.ok(run('clear.sensorRange===5000&&fog.sensorRange===1000&&clear.cressetDust<fog.cressetDust'));
});

test('old Chapter Four saves keep their patrol kills or their existing escape progress',()=>{
 for(const stage of [0,1,2]){
  const run=game();run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=3;p.system='New York';p.mission={source:'story',index:3,step:${stage},n:${stage===0?2:0},system:p.system};
   const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');`);
  assert.equal(run('p.mission.step'),stage+1);assert.equal(run('p.havenStone.evidence'),'stone');
  if(stage===0)assert.ok(run("escapeState().phase==='siege'&&!escapeShip('interceptor0')&&!escapeShip('interceptor1')&&escapeShip('interceptor2')"));
 }
});

function surveyedCollectorFlight(){
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=3;p.port=null;p.cressetSurvey=true;p.hearthSurvey=true;
 p.mission={source:'story',index:3,step:3,n:0,system:p.system,collectorSurvey:true,departureRevision:2};spawnLocal();enterFlight();
 flight.pos=slateSurveyPoint(-10157,150,77236);
 const s=outlawState(),u=s.collector,lab=laneRoutePort('Beckford Research Station'),lead=outlawShip('cruiser0'),gate=surveyGate('Magellan');`);
 return run;
}

test('Beckford’s collector station takes two physical hits from the lead cruiser before the final broadcast and breakup',()=>{
 const run=surveyedCollectorFlight();
 assert.equal(run("outlawGroup().filter(e=>e.outlawFoe).length"),21);
 assert.equal(run("Math.round(dist(lead.pos,lab.pos))"),4749);
 run(`collectorImpact(lab,{source:outlawShip('cruiser1').id},lab.pos);collectorImpact(lab,{who:'player'},lab.pos);
 const ignored=u.hits===0;u.attack=true;collectorImpact(lab,{source:lead.id},lab.pos);
 s.age=160;updateCollectorAssault(s,.1);const intact=!p.beckfordDestroyed&&u.hits===1;
 collectorImpact(lab,{source:lead.id},lab.pos);s.age+=7;updateCollectorAssault(s,.1);
 const shot=collectorCameraShot(s),hp=p.shield;takeHit(40);const held=hp===p.shield;
 snapshotOutlaws();const saved=JSON.stringify(p);readStore=()=>JSON.parse(saved);startPilot('classic');
 const restored=outlawState();restored.age+=7.99;updateCollectorAssault(restored,.1);
 const before=!p.beckfordDestroyed&&collectorCameraShot(restored)==='final';
 restored.age+=.01;updateCollectorAssault(restored,.1);updateCollectorAssault(restored,.1);
 const pieces=world.filter(e=>e.collectorFragment).length;`);
 assert.ok(run("ignored&&intact&&shot==='final'&&held&&before&&p.beckfordDestroyed&&pieces===4"));
});

test('Beckford gate requests wait for Kade to fly through and manual flight cancels a queued crossing',()=>{
 const run=surveyedCollectorFlight();
 run(`s.open=true;p.beckfordDestroyed=true;u.atGate=true;u.gaveUp=true;u.heard.push('firstThrough');
 const kade=outlawShip('kade');flight.pos=gate.pos.slice();
 maneuver('dock',gate);const waiting=u.waiting&&!transit;manualFlight();const cancelled=!u.waiting;
 updateCollectorAssault(s,.1);const blocked=!outlawCrossing(gate);
 kade.pos=V.add(gate.pos,[5,3,-40]);moveCollectorShip(kade,s,.05);updateCollectorAssault(s,.1);
 const ready=s.departed&&outlawCrossing(gate)&&!transit;`);
 assert.ok(run('waiting&&cancelled&&blocked&&ready'));
});

test('leaving the Beckford inspection wing beyond six kilometres restores the sortie at its departure checkpoint',()=>{
 const run=surveyedCollectorFlight();
 run(`const origin=flight.pos.slice();updateCollectorAssault(s,.1);
 flight.pos=V.add(outlawShip('kade').pos,[6100,0,0]);updateCollectorAssault(s,.1);
 const lost=mode==='dead'&&flight.collectorLost;retryCollectorSiege();
 const fresh=outlawState().collector;`);
 assert.ok(run("lost&&!flight.collectorLost&&mode==='flight'&&dist(flight.pos,origin)<1&&fresh.hits===0&&outlawGroup().length===22"));
});

test('Wayfarer’s system survey places both ports and independent gate and hole exits at their flight coordinates',()=>{
 const run=game();run(`p.system='Magellan';spawnLocal();const inlet=laneRoutePort('gate:New York'),shop=laneRoutePort('Freeport 4'),anchor=laneRoutePort('Mactan Base');
 const survey=dist(inlet.pos,shop.pos),separation=dist(laneRoutePort('gate:Manchester').pos,laneRoutePort('hole:Manchester').pos);
 const fog=environmentAt(anchor.pos),clear=environmentAt(shop.pos),east=environmentAt([58768,0,-4105]);
 const chunks=world.filter(e=>e.name.startsWith('Lantern ice shelf'));
 placeJumpArrival({e:{portalIndex:inlet.portalIndex},previous:'New York',axis:[0,0,1]});
 const aligned=Math.abs(V.dot(V.unit(flight.vel),V.basis(inlet.yaw,inlet.pitch)[2]))>.999;
 delete p.wayfarerSurvey;spawnLocal();const old=laneRoutePort('gate:New York');`);
 assert.equal(run('Math.round(survey)'),20218);
 assert.ok(run("separation>20000&&aligned&&fog.sensorRange===2000&&fog.barrier===1&&clear.density===0&&east.density===0&&east.crystals===1&&chunks.length===7"));
 assert.ok(run("old.pos[0]===-25600&&!world.some(e=>e.surveyedPath)"));
});

test('Wayfarer’s eleven trade rings carry ships through every surveyed aperture in either direction',()=>{
 const run=game();run(`p.system='Magellan';spawnLocal();
 const entries=world.filter(e=>e.laneForward&&e.surveyedPath),gaps=[];
 for(const head of entries){
  const rings=head.gridRings.map(getE);
  for(const path of [rings,rings.slice().reverse()]){
   const entry=path[0],exit=path.at(-1),axis=V.unit(V.sub(exit.pos,entry.pos));
   const ride=gridLaneRide(entry,V.sub(entry.pos,V.mul(axis,55)),[0,0,0],V.add(exit.pos,V.mul(axis,95)),axis,60);
   for(const ring of path.slice(1)){let lo=0,hi=ride.duration;
    for(let i=0;i<35;i++){const mid=(lo+hi)/2;if(V.dot(V.sub(gridLanePose(ride,mid).pos,ring.pos),axis)<0)lo=mid;else hi=mid}
    gaps.push(dist(gridLanePose(ride,hi).pos,ring.pos));
   }
  }
 }`);
 assert.equal(run("entries.map(e=>e.gridRings.length).sort().join(',')"),'5,6');
 assert.ok(run("gaps.length===18&&Math.max(...gaps)<.01"));
});

test('opening the pause menu replays an interrupted flight order when the pilot returns',()=>{
 const run=surveyedCollectorFlight();run(`let speaking=true,plays=0;
 AudioDeck.isSpeaking=()=>speaking;AudioDeck.speak=()=>{plays++;speaking=true};AudioDeck.stopVoice=()=>{speaking=false};
 radio=null;queueFlightOrders(u,'identify','seize');playFlightOrders(u,wayfarerTalk);
 openPage('pause');back();playFlightOrders(u,wayfarerTalk);
 const repeated=plays===2&&u.heard.length===0&&radio.flightOrder==='identify';
 speaking=false;playFlightOrders(u,wayfarerTalk);`);
 assert.ok(run("repeated&&u.heard.join(',')==='identify'&&radio.flightOrder==='seize'"));
});

test('Lantern Anchor has a solid ice core, an accessible collar and a moving shutter',()=>{
 const run=game();run(`p.system='Magellan';spawnLocal();enterFlight();const port=laneRoutePort('Mactan Base'),b=berthFrame(port);
 const behind=V.sub(port.pos,V.mul(b.axis,290)),surface=berthSurface(port,behind,b.axis,290);
 const from=V.add(b.mouth,V.mul(b.axis,100)),toward=V.mul(b.axis,-1),closed=berthSurface(port,from,toward,118);
 releaseInputs();reserveShutters(port,20);worldClock+=4;
 const open=berthSurface(port,from,toward,118);
 mountViewer=()=>{};p.rep[portOwner(port)]=50;flight.pos=b.exit.slice();focusId=port.id;maneuver('dock',port);const approach=flight.sequence?.port===port;
 if(approach)finishApproach();observeContact(port,'Landing clearance');
 const entry=Object.values(p.notebook).find(e=>e.name==='Mactan Base'),meshes=[];
 const viewer=notebookModel(entry,{mesh(key,build){if(build().p.length)meshes.push(key)}});viewer.extra();`);
 for(const check of ["surface&&surface.distance<245","closed","!open","approach","p.port==='Mactan Base'","meshes.includes('lantern-ice-core')&&meshes.includes('lantern-ore-lift')&&meshes.includes('berth-gallery')"])assert.ok(run(check),check);
});

function wayfarerWarrantPilot(){
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{system:'Magellan',chapter:3,wayfarerSurvey:1});
 p.mission={source:'story',index:3,step:4,system:p.system,n:0,departureRevision:2};
 spawnLocal();enterFlight();const gate=laneRoutePort('gate:New York');flight.pos=V.add(gate.pos,[199,0,0]);
 const s=outlawState(),u=s.ice;updateOutlaw(.1);updateOutlaw(3.01);`);
 return run;
}
test('four surveyed warrant pairs leave their fixes after one kilometre and issue the demand within two kilometres',()=>{
 const run=wayfarerWarrantPilot();run(`const lead=outlawShip('wing0'),mair=outlawShip('cutter0');
 const count=outlawGroup().length,spacing=dist(lead.pos,outlawShip('wing1').pos);
 flight.pos=V.add(gate.pos,[999,0,0]);updateOutlaw(.1);const held=!u.sent&&!u.hail;
 flight.pos[0]+=2;updateOutlaw(.1);const sent=u.sent&&!u.hail;
 flight.pos=V.add(lead.pos,[2001,0,0]);updateOutlaw(.1);const outside=!u.hail;
 flight.pos[0]-=2;updateOutlaw(.1);const hailed=u.hail&&!u.battle&&!isHostile(lead);
 for(let i=0;i<100&&!u.battle;i++){updateRadio(1);updateOutlaw(1)}
 const hostile=isHostile(lead);mair.pos=V.add(flight.pos,[4001,0,0]);outlawShip('kade').pos=flight.pos.slice();
 for(let i=0;i<20;i++){updateRadio(1);updateOutlaw(1)}
 const far=!u.aidContact;mair.pos[0]-=2;updateOutlaw(.1);`);
 assert.equal(run('count'),13);assert.ok(run('Math.abs(spacing-Math.hypot(45,14))<.02'));
 assert.ok(run('held&&sent&&outside&&hailed&&hostile&&far&&u.aidContact'));
});

test('a Wayfarer pilot can fire early, lose the wing beyond six kilometres and restore the gate checkpoint',()=>{
 const run=wayfarerWarrantPilot();run(`const origin=u.checkpoint.pos.slice();hurt(outlawShip('wing1'),1,1,'laser',true);
 const early=u.firstShot&&u.battle;flight.pos=V.add(outlawShip('kade').pos,[6100,0,0]);updateOutlaw(9.9);
 const grace=mode==='flight';updateOutlaw(.2);const lost=mode==='dead';respawn();
 const restored=outlawState().ice;`);
 assert.ok(run("early&&grace&&lost&&mode==='flight'&&!restored.battle&&dist(origin,flight.pos)<1"));
});

test('Lantern counts all four incoming cutters and remembers a missing pilot through the repair room and relaunch',()=>{
 const run=wayfarerWarrantPilot();run(`u.hail=u.sent=u.battle=s.engaged=u.joined=true;
 const last=outlawShip('cutter3');hurt(last,1e5,1e5,'laser',false);
 for(const foe of outlawGroup().filter(e=>e.outlawFoe))hurt(foe,1e5);
 for(let i=0;i<80&&outlawStage()==='hunters';i++){updateRadio(1);updateOutlaw(1)}
 const guides=world.filter(e=>e.lanternGuide),port=laneRoutePort('Mactan Base');
 const kept=guides.length===4&&!guides.some(e=>e.lanternGuide==='cutter3')&&p.lanternMissing.includes('cutter3');
 p.port=port.name;const mentions=roomDialogue('lantern').includes('lost');
 p.lanternMissing=[];const full=roomDialogue('lantern').includes('daughterFour');`);
 assert.ok(run("p.lanternFour&&kept&&mentions&&full"));
});

test('rebuilding the Wayfarer scene preserves the active course and formation target across changing entity IDs',()=>{
 const run=wayfarerWarrantPilot();run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 const kade=outlawShip('kade');maneuver('formation',kade);save();startPilot('classic');
 const wing=getE(flight.auto)===outlawShip('kade')&&flight.autoMode==='formation'&&flight.auto!==kade.id;
 let state=outlawState();state.ice.hail=state.ice.sent=state.ice.battle=state.engaged=state.ice.joined=true;
 for(const foe of outlawGroup().filter(e=>e.outlawFoe))hurt(foe,1e5);
 for(let i=0;i<90&&outlawStage()==='hunters';i++){updateRadio(1);updateOutlaw(1)}
 const port=laneRoutePort('Mactan Base');maneuver('dock',port);save();startPilot('classic');
 const course=flight.autoMode==='dock'&&getE(flight.auto)===laneRoutePort('Mactan Base')&&flight.auto!==port.id;`);
 assert.ok(run('wing'));assert.ok(run('course'));
});

test('Lantern holds an early docking request through reload and keeps two cutters outside the collar',()=>{
 const run=wayfarerWarrantPilot();run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 u.hail=u.sent=u.battle=s.engaged=u.joined=true;
 for(const foe of outlawGroup().filter(e=>e.outlawFoe))hurt(foe,1e5);
 for(let i=0;i<90&&outlawStage()==='hunters';i++){updateRadio(1);updateOutlaw(1)}
 const port=laneRoutePort('Mactan Base'),b=berthFrame(port),guide=role=>world.find(e=>e.lanternGuide===role);
 flight.pos=b.exit.slice();guide('kade').pos=V.add(port.pos,[3001,0,0]);maneuver('dock',port);
 const queued=u.waiting&&!flight.sequence;save();startPilot('classic');
 const home=p.mission.outlaw.ice,restored=home.waiting&&dist(guide('kade').pos,port.pos)>3000;
 updateLanternClearance(.1);const dark=!home.calls.includes('mineLight');
 guide('kade').pos=V.add(port.pos,[2999,0,0]);for(let i=0;i<80&&!home.berthOpen;i++){updateRadio(1);updateLanternClearance(1)}
 const released=home.berthOpen&&!home.waiting&&flight.sequence?.port.name===port.name;
 for(const role of ['cutter0','cutter2']){const e=guide(role);e.pos=b.exit.slice();guideSurveyedLantern(e,port,.1)}
 const guarding=!guide('cutter0').npcPort&&!guide('cutter2').npcPort;
 guide('cutter3').pos=b.exit.slice();guideSurveyedLantern(guide('cutter3'),laneRoutePort('Mactan Base'),.1);`);
 for(const check of ['queued','restored','dark','released','guarding',"guide('cutter3').npcPort?.port===laneRoutePort('Mactan Base').id"])assert.ok(run(check),check);
});

test('a cutter bound for the Lantern berth steers around a pilot holding on its approach line',()=>{
 const run=wayfarerWarrantPilot();run(`const e=outlawShip('cutter1'),goal=V.add(flight.pos,[0,0,350]);
 e.pos=V.add(flight.pos,[0,0,-240]);let minimum=1000;
 for(let i=0;i<180;i++){steerLanternApproach(e,goal,250,.05);minimum=Math.min(minimum,dist(flight.pos,e.pos))}
 const reached=dist(goal,e.pos)<1;`);
 assert.ok(run('reached&&minimum>trafficClearance(flight)+vesselReach(e)'));
});

test('Lantern flashes once per survivor, accepts a cockpit signal inside the cloud and keeps the lookout in the notebook',()=>{
 const run=wayfarerWarrantPilot();run(`u.hail=u.sent=u.battle=s.engaged=u.joined=true;
 hurt(outlawShip('cutter3'),1e5,1e5,'laser',false);for(const foe of outlawGroup().filter(e=>e.outlawFoe))hurt(foe,1e5);
 for(let i=0;i<80&&outlawStage()==='hunters';i++){updateRadio(1);updateOutlaw(1)}
 const port=laneRoutePort('Mactan Base'),guide=world.find(e=>e.lanternGuide==='kade');
 guide.pos=V.add(port.pos,[2990,0,0]);updateLanternClearance(.1);
 let pulses=0,previous=0;for(let i=0;i<625;i++){u.homeAge=u.signalAt+i/100;const lit=lanternWatchLamp(0,u);if(lit&&!previous)pulses++;previous=lit}
 flight.pos=V.add(port.pos,[2001,0,0]);pressCockpitLamp('signal');const outside=!p.lanternAcknowledged&&cockpitLamps()[3];
 simTime+=1;flight.pos[0]-=2;keyFlight('BracketRight',{});const acknowledged=p.lanternAcknowledged===5;
 const first=u.replyAt;u.homeAge+=1;const reply=lanternWatchLamp(0,u);simTime+=1;pressCockpitLamp('signal');
 const once=u.replyAt===first,entry=Object.values(p.notebook).find(e=>e.name===port.name);
 const book=notebookNote(entry),surface=hullSignalSockets({p:[-2,1,5,-1,0,9,4,3,-1]});`);
 for(const check of ['pulses===5','outside','acknowledged','reply===1','once',"book.includes('5 flashes')","surface[0].pos.join() === '-2,1,5' && surface[1].pos.join() === '4,3,-1'"])assert.ok(run(check),check);
});

test('Lantern records the order of landing and relaunches Kade if the pilot stays outside',()=>{
 for(const branch of ['before','after','outside']){
  const run=wayfarerWarrantPilot();
  run(`u.hail=u.sent=u.battle=s.engaged=u.joined=true;
   for(const foe of outlawGroup().filter(e=>e.outlawFoe))hurt(foe,1e5);
   for(let i=0;i<90&&outlawStage()==='hunters';i++){updateRadio(1);updateOutlaw(1)}
   const port=raidPort(),kade=world.find(e=>e.lanternGuide==='kade');
   u.berthOpen=true;kade.docked=true;updateLanternClearance(.1);
   const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
   if('${branch}'==='outside'){
    updateLanternClearance(65.9);save();startPilot('classic');
    if(step()?.refugeRoom!=='lantern')throw Error('Berth offer expired early');
    updateLanternClearance(.11);
   }else{updateLanternClearance('${branch}'==='before'?.9:1.1);dockAt(port)}
  `);
  assert.equal(run('p.mission.lanternDeparture.branch'),branch);
  if(branch==='outside')assert.ok(run("outlawState().raid&&mode==='flight'&&!p.port"));
 }
});

function lanternRaidPilot(){
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{system:'Magellan',chapter:3,wayfarerSurvey:1,port:null,lanternBatteries:{1:{health:312,shield:17}}});
 p.mission={source:'story',index:3,step:6,system:p.system,n:0,departureRevision:2,lanternDeparture:{branch:'after'}};
 spawnLocal();enterFlight();const port=raidPort(),b=berthFrame(port);flight.pos=V.add(b.exit,[500,0,0]);
 const s=outlawState(),u=s.raid;`);return run;
}

test('Lantern dispatch uses its physical berth, two pairs of attackers and six timed interceptors',()=>{
 const run=lanternRaidPilot();run(`updateOutlaw(6.99);const empty=!raidShips().some(e=>e.outlawRole==='kade');
 updateOutlaw(.02);const kade=raidShips().find(e=>e.outlawRole==='kade'),queued=kade.docked&&kade.npcPort.phase==='launchqueue';
 for(let i=0;i<1600&&!u.incoming;i++){worldClock+=.05;flyLanternRaid(kade,s,.05);updateRadio(.05);updateOutlaw(.05)}
 const lead=outlawShip('wing0'),spacing=dist(lead.pos,outlawShip('wing1').pos),start=lead.pos.slice();
 s.age=u.incomingAt+9.9;flyLanternRaid(lead,s,.1);const held=dist(start,lead.pos)===0;
 s.age+=.2;flyLanternRaid(lead,s,.1);const moving=dist(start,lead.pos)>0;
 lead.pos=V.add(port.pos,[2999,0,0]);updateOutlaw(.01);const times=[u.launched];
 for(let j=1;j<6;j++){s.age=u.alarmAt+15*j-.1;updateOutlaw(.05);times.push(u.launched);updateOutlaw(.1);times.push(u.launched)}
 for(const foe of raidFoes())hurt(foe,1e6,1e6,'laser',false);
 for(let i=0;i<160&&!s.open;i++){updateRadio(1);updateOutlaw(1)}
 const dead=s.lost.filter(r=>r.startsWith('wing')).length;`);
 for(const expr of ['empty&&queued','held&&moving','Math.abs(spacing-Math.hypot(45,14))<.01',
 "times.join() === '1,1,2,2,3,3,4,4,5,5,6'","dead===4&&s.open&&u.heard.includes('fieldClear')",
 "outlawCrossing(surveyGate('Leeds'))&&!outlawCrossing(surveyGate('Manchester'))"])assert.ok(run(expr),expr);
});

test('only the raid leader can ignite the Lantern gallery and a failed sortie restores the mine checkpoint',()=>{
 const run=lanternRaidPilot();run(`u.incoming=u.launchKade=true;u.incomingAt=0;buildLanternRaid(s);
 const lead=outlawShip('wing0'),other=outlawShip('wing1'),kade=raidShips().find(e=>e.outlawRole==='kade');
 kade.docked=false;kade.npcPort=null;armLanternRaid(s);
 for(let i=0;i<5;i++)lanternGalleryHit(port,{source:other.id});
 const untouched=u.hits===0;
 for(let i=0;i<4;i++)lanternGalleryHit(port,{source:lead.id});
 const unlit=!p.lanternGalleryBurned;lanternGalleryHit(port,{lanternRaidLeader:true});
 const fire=p.lanternGalleryBurned&&u.hits===5&&u.calls.includes('mineHit');
 const battery=world.find(e=>e.iceBattery===1);hurt(battery,1e5,1e5,'laser',false);
 const wreck=p.lanternBatteries[1].down;flight.pos=V.add(kade.pos,[6100,0,0]);updateOutlaw(9.9);
 const grace=mode==='flight';updateOutlaw(.2);const lost=mode==='dead';respawn();`);
 for(const expr of ['untouched&&unlit&&fire','wreck&&grace&&lost',"mode==='flight'&&!p.lanternGalleryBurned&&!outlawState().raid.hits",
 "world.find(e=>e.iceBattery===1).health===312","p.mission.lanternDeparture.branch==='after'"])assert.ok(run(expr),expr);
});

test('Greyhaven has forty-five physical relays, an industrial planet, six clear pockets and both later escort entrances',()=>{
 const run=game();run(`p=newPilot('free');p.system='Leeds';spawnLocal();enterFlight();
 const planet=laneRoutePort('Leeds'),b=berthFrame(planet),west=hazardZones.find(z=>z.name.startsWith('West Greyhaven')),
 east=hazardZones.find(z=>z.name.startsWith('East Greyhaven')),two=greyhavenEscortRing(false),six=greyhavenEscortRing(true);
 const saved=escortLaneMarker(two),dock=berthFrame(planet);
 const inventory=greyhavenPorts.every(([name,x,z])=>{const e=laneRoutePort(name);return e&&dist(chartOrigin(e),[x,0,z])===0});
 const ranges=greyhavenLanes.map(l=>world.filter(e=>e.laneRoute===l.from+' → '+l.to).length).join();
 const visible=[west,east].every(z=>passageVisibility(z,z.pockets[0].pos)===9000);
 spawnLocal();const rebound=resolveEscortLane(saved);`);
 for(const expr of ["inventory&&ranges==='7,8,7,14,9'","planet.texture==='greyhaven'&&planet.r===48000",
 "dist(dock.mouth,[13215,0,35862])<.01","west.pockets.length+east.pockets.length===6&&west.visibility===1250&&east.visibility===2000&&visible",
 "dist(two.pos,[8261,0,55178])===0&&dist(six.pos,[-41998,0,33653])===0","rebound!==two&&dist(two.pos,rebound.pos)===0"])assert.ok(run(expr),expr);
});

test('Kade finds both cloaked examiners and waits for the warrant and the survivor’s five-second escape',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 function depart(){
  p=newPilot('classic');Object.assign(p,{chapter:6,greyhavenSurvey:1,system:'Leeds',port:null});
  p.mission={source:'story',index:6,step:1,n:0,system:'Leeds',krellRevision:3};flight=newFlight();radio=null;spawnLocal();enterFlight();
  flight.pos=berthFrame(laneRoutePort('Leeds')).exit.slice();
 }
 function tick(){for(const craft of expeditionShips())moveKrellShip(craft,.1);updateKrellFlight(.1);updateRadio(.1)}
 function until(check,max=1200){for(let n=0;n<max&&!check();n++)tick();if(!check())throw Error('Stalled '+expeditionState().phase+' / '+expeditionState().examinerFlight.calls)}
 for(const first of ['agent0','agent1']){
  depart();const s=expeditionState(),wing=expeditionShip('agent0'),lead=expeditionShip('kade'),initial=lead.pos.slice();
  if(sensorVisible(wing)||isHostile(wing)||dist(wing.pos,[14297,100,31190])>.01)throw Error('Intercept revealed on launch');
  const travel=dist(initial,wing.pos);for(let n=0;n<150;n++)tick();
  if(Math.abs(dist(lead.pos,initial)-345)>1||travel<4000||getE(flight.auto)!==lead)throw Error('Greyhaven departure speed or formation');
  save();startPilot('classic');if(getE(flight.auto)!==expeditionShip('kade'))throw Error('Lost Kade’s formation');
  until(()=>expeditionState().phase==='challenge');
  const agent=expeditionShip(first);if(dist(expeditionShip('kade').pos,expeditionShip('agent0').pos)>350)throw Error('Early reveal');
  until(()=>radio?.flightOrder==='warrant');hurt(agent,1e5);
  if(agent.dead||isHostile(agent)||!sensorVisible(agent)||krellLane()||!examinerCameraActive())throw Error('The challenge is still on air');
  if(first==='agent1'){leaveFlightBroadcast();if(examinerCameraActive()||!flight.broadcastReturn)throw Error('Camera release')}
  save();startPilot('classic');until(()=>expeditionState().phase==='agents');
  if(examinerCameraActive()||flight.autoMode==='formation'||!isHostile(expeditionShip(first)))throw Error('Combat clearance');
  hurt(expeditionShip(first),1e5);let survivor=expeditionHostiles()[0];
  hurt(survivor,1e5);if(survivor.dead||isHostile(survivor))throw Error('Missed the immediate withdrawal');
  if(first==='agent1'){
   until(()=>radio?.flightOrder==='wake');hurt(expeditionShip('quill'),1e5);
   if(expeditionHostiles().length!==2||expeditionState().withdraw||expeditionState().examinerFlight.heard.includes('run'))throw Error('Bad convoy recovery');
   hurt(expeditionShip(first),1e5);
  }
  for(let n=0;n<24;n++)tick();save();startPilot('classic');survivor=expeditionHostiles()[0];
  if(!survivor||sensorVisible(survivor)||isHostile(survivor))throw Error('Retreat was lost on reload');
  for(let n=0;n<23;n++)tick();if(!expeditionHostiles().length)throw Error('Left before five seconds');
  until(()=>!expeditionHostiles().length,8);if(krellLane())throw Error('Clearance preceded Kade');
  until(()=>expeditionState().phase==='firstLane');
  const heard=expeditionState().examinerFlight.heard.join(',');
  if(heard!=='launch,roof,trace,stokes,signal,agents,refuse,warrant,run,wake,laneClear'||!krellLane()||p.kills!==1)throw Error(heard);
 }`);
});

test('Cobalt watch tracks four inbound fighters through the reverse relay, a mid-ride reload and the two-loss withdrawal',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:6,system:'Leeds',greyhavenSurvey:1,port:null});
 p.mission={source:'story',index:6,n:0,system:'Leeds',step:1,krellRevision:3,expeditionState:{leg:'greyRun',phase:'firstLane',age:0,section:0,route:0,ships:{},lost:['agent0','agent1'],heard:[],examinerFlight:{calls:[],heard:[],launched:true}}};
 flight=newFlight();spawnLocal();enterFlight();let st=expeditionState(),entry=krellLane(),station=laneRoutePort('Stokes Mining Station');
 flight.pos=V.add(entry.pos,[0,0,55]);transitStart(entry);
 const tick=()=>{if(transit)updateTransit(.05);for(const e of expeditionShips())moveExpedition(e,.05);updateKrellFlight(.05);updateRadio(.05)};
 function until(check,n=3200){for(let i=0;i<n&&!check();i++)tick();if(!check())throw Error('Cobalt flight stalled '+expeditionState().phase+' '+JSON.stringify(expeditionState().exchangeFlight))}
 let last=dist(flight.pos,station.pos);while(!st.exchangeFlight.spawned&&transit){last=dist(flight.pos,station.pos);tick()}
 if(!transit||last<=10000||dist(flight.pos,station.pos)>10000||expeditionHostiles().length!==4)throw Error('Cobalt approach at '+last);
 const exact=[37779,-275,-29685];if(dist(expeditionShip('exchange0').pos,exact)>.01)throw Error('Wrong entrance');
 until(()=>expeditionShip('exchange0').npcLane);const inbound=expeditionShip('exchange0').npcLane;
 if(getE(inbound.entry).gridIndex!==1||getE(inbound.exit).gridIndex!==0)throw Error('Wrong relay direction');
 save();startPilot('classic');st=expeditionState();station=laneRoutePort('Stokes Mining Station');
 if(!expeditionShip('exchange0').npcLane||!st.exchangeFlight.spawned)throw Error('Lost inbound fighter');
 until(()=>st.phase==='pit'&&Object.values(st.exchangeFlight.passage).filter(v=>v==='clear').length===4);
 until(()=>st.exchangeFlight.engaged);hurt(expeditionShip('exchange2'),1e5);
 until(()=>st.exchangeFlight.heard.includes('cobaltCrew'));const transport=expeditionShip('quill');transport.health=.1*transport.maxHealth;
  hurt(expeditionShip('exchange0'),1e5);if(Math.abs(transport.health-.85*transport.maxHealth)>.01)throw Error('Missing convoy repairs');
 for(const e of expeditionHostiles()){hurt(e,1e5);if(e.dead||isHostile(e))throw Error('Fleeing fighter still vulnerable')}
 for(let i=0;i<67;i++)tick();save();startPilot('classic');st=expeditionState();
 if(expeditionHostiles().length!==2||expeditionHostiles().some(e=>!e.krellLeaving)||krellLane())throw Error('Bad withdrawal reload');
 until(()=>!expeditionHostiles().length,45);until(()=>st.phase==='secondLane');
 if(st.exchangeFlight.heard.at(-1)!=='gate'||st.exchangeFlight.losses!==2||p.kills!==2||krellLane().gridIndex!==0)throw Error('Gate clearance');
 `);
});

test('the Drift blockade separates the gate watch and gallery flights and brings Tobin down the final relay',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 function beginGate(){
  p=newPilot('classic');Object.assign(p,{chapter:6,system:'Leeds',greyhavenSurvey:1,port:null,tobinPromise:'call'});
  p.mission={source:'story',index:6,n:0,system:'Leeds',step:1,krellRevision:3,expeditionState:{leg:'greyRun',phase:'secondLane',age:0,section:0,route:0,ships:{},lost:[],heard:[],examinerFlight:{calls:[],heard:[],launched:true}}};
  flight=newFlight();radio=null;spawnLocal();enterFlight();const entry=krellLane();flight.pos=V.add(entry.pos,[0,30,55]);save();
  const s=expeditionState();s.driftCheckpoint=JSON.parse(JSON.stringify(p));transitStart(entry);
 }
 function tick(){if(transit)updateTransit(.1);for(const e of expeditionShips())moveExpedition(e,.1);updateKrellFlight(.1);updateRadio(.1)}
 function until(f,n=2100){for(let i=0;i<n&&!f();i++)tick();if(!f())throw Error('Gate stalled '+JSON.stringify(expeditionState().driftBlockade))}
 for(const early of [true,false]){
  beginGate();let s=expeditionState(),b=s.driftBlockade;
  if(expeditionHostiles().length!==7||dist(expeditionShip('cruiser').pos,[40628,500,-68662])>.01||!laneRoutePort('Glasgow Outpost').driftBreach)throw Error('Wrong gate watch');
  const gallery=expeditionShip('gateWing3'),port=laneRoutePort('Glasgow Outpost');
  const basis=V.basis(port.yaw,port.pitch,port.roll);markDriftBreach(port,mountToWorld([0,-.8,.27],port.pos,basis,port.scale));
  if(dist(b.leaks.at(-1),[0,-.8,.27])>.001)throw Error('Damage shifted away from the hull');
  if(expeditionVictim(gallery)!==port)throw Error('Missed outpost assault');
  gallery.health=.8*gallery.maxHealth;moveExpedition(gallery,.1);
  if(expeditionVictim(gallery)===port||expeditionVictim(expeditionShip('gateWing4'))!==port)throw Error('Gallery wing switched together');
  until(()=>!transit);if(s.phase!=='blockade'||b.engaging)throw Error('Wrong battle start');
  if(early)flight.pos=V.add(expeditionShip('gateWing0').pos,[0,65,0]);
  until(()=>b.engaging);
  if(early?b.heard.includes('gateReply'):!b.heard.includes('gateReply')||b.delay<5)throw Error('Gate challenge timing');
  hurt(expeditionShip('gateWing0'),1e5);hurt(expeditionShip('gateWing1'),1e5);
  if(!b.diverted||expeditionVictim(expeditionShip('gateWing4'))===port)throw Error('Remaining gallery fighters held position');
  until(()=>expeditionShip('tobin')?.npcLane);let tobin=expeditionShip('tobin');
  if(getE(tobin.npcLane.entry).gridIndex!==5||getE(tobin.npcLane.exit).gridIndex!==6)throw Error('Relief used wrong relay');
  save();startPilot('classic');s=expeditionState();b=s.driftBlockade;tobin=expeditionShip('tobin');
  if(!tobin.npcLane||!b.calledOff.includes('gateWing3'))throw Error('Lost relief flight');
  if(early){hurt(expeditionShip('quill'),1e5);if(expeditionState().phase!=='secondLane'||expeditionState().driftBlockade)throw Error('No Cobalt checkpoint');continue}
  until(()=>b.arrivals.length===4);
  hurt(expeditionShip('cruiser'),1e5);until(()=>b.heard.includes('gateFighters'));
  for(const foe of expeditionHostiles())hurt(foe,1e5);
  until(()=>b.cleared);if(expeditionCrossing(krellPortal()))throw Error('Early gate release');
  until(()=>s.phase==='open');if(!b.heard.includes('helpCall')||!b.heard.includes('gateSheet')||!expeditionCrossing(krellPortal())||holdExpedition(laneRoutePort('Glasgow Outpost')))throw Error('Missing gate or outpost clearance');
  let gate=krellPortal();flight.pos=gate.pos.slice();expeditionShip('quill').pos=V.add(gate.pos,[1900,0,0]);
  transitStart(gate);if(!b.waiting||transit)throw Error('Missing convoy hold');
  manualFlight();if(b.waiting)throw Error('Gate request survived manual cancellation');
  transitStart(gate);save();startPilot('classic');s=expeditionState();b=s.driftBlockade;gate=krellPortal();
  for(const role of ['quill','senet'])expeditionShip(role).pos=V.add(gate.pos,[200,50,-130]);
  updateKrellFlight(.05);if(b.waiting||transit?.e!==gate)throw Error('Convoy clearance did not release on reload');
 }`);
});

test('the Greyhaven departure is reachable with two scientists in an older flight slot and above the new globe',()=>{
 const run=game(true);run(`for(const previous of [true,false]){
  p=newPilot('classic');Object.assign(p,{chapter:6,greyhavenSurvey:1,system:'Leeds',port:null});
  if(previous)delete p.greyhavenHorizon;
  const index=ClassicStory[6].steps.findIndex(st=>st.expedition==='greyRun');
  p.mission={source:'story',index:6,step:index,n:0,system:'Leeds',krellRevision:2};
  if(previous){
   const buried=[16519,110,36885];
   p.mission.expeditionState={leg:'greyRun',phase:'start',age:7,section:0,route:0,origin:buried,ships:{quill:{pos:buried.slice(),health:711}},lost:[],heard:[]};
  }
  spawnLocal(true);enterFlight();const home=laneRoutePort('Leeds'),fix=krellObjective(),frame=berthFrame(home);
  if(home.r!==(previous?3000:48000)||dist(frame.mouth,[13215,0,35862])>.001)throw Error('Changed orbit');
  const above=pos=>dist(pos,home.pos)-home.r;
  if(above(fix.pos)<250||expeditionShips().some(e=>above(e.pos)<e.r))throw Error('Buried departure');
  if(previous&&expeditionShip('quill').health!==711)throw Error('Lost transport damage');
  flight.pos=frame.exit.slice();maneuver('goto',fix);
  for(let n=0;n<650&&expeditionState().phase==='start';n++)updateFlight(.05);
  if(expeditionState().phase!=='challenge')throw Error('Missed examiner rendezvous');
 }`);
});

test('Greyhaven reports the warrant two kilometres from the inlet, clears the ring at five kilometres and pays once at the counter',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{system:'Leeds',chapter:3,port:null,greyhavenSurvey:1});
 p.mission={source:'story',index:3,step:7,system:'Leeds',departureRevision:2,n:0,greyhavenArrival:{calls:[],heard:[]}};
 const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 spawnLocal();enterFlight();const planet=laneRoutePort('Leeds'),a=greyhavenApproach(),before=p.credits;
 flight.pos=[34882,0,50064];updateGreyhavenArrival();const silent=!a.calls.length;
 flight.pos[0]+=2;updateGreyhavenArrival();const first=a.calls.includes('outlawNews');
 flight.pos=V.add(chartOrigin(planet),[5001,0,0]);updateGreyhavenArrival();const waiting=!a.clearance;
 flight.pos[0]-=2;updateGreyhavenArrival();const cleared=a.clearance&&p.rep['Rheinland Military']===-90&&p.rep['Lane Hackers']===0;
 dockAt(planet);const unpaid=p.credits===before;stationPage('outfit');const paid=p.credits===before+25000;
 for(let i=0;i<3;i++)outlawRoomAction('next');outlawRoomAction('quiet');save();startPilot('classic');
 const remembered=p.tobinReply==='quiet'&&lastPortTab==='refuge';
 while(outlawRoom())outlawRoomAction('next');save();startPilot('classic');
 const browsing=p.mission.greyhavenArrival.counter&&p.chapter===3&&lastPortTab==='outfit'&&p.credits===before+25000;
 stationPage('concourse');const settled=p.chapter===4&&!p.mission&&p.rep['Lane Hackers']===30;`);
 for(const expr of ['silent&&first&&waiting&&cleared','unpaid&&paid&&remembered&&browsing&&settled'])assert.ok(run(expr),expr);
});

test('the university summons plots public gates after the transmission and respects a previously discovered shortcut',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{system:'Edinburgh',chapter:4,rank:9,tobinGift:true,kadeCheckedIn:true,port:null,knownPassages:{},storyWork:{chapter:4,earned:true}});
 spawnLocal();enterFlight();radio=null;contactFromWayfarer();
 const announced=p.quillDispatch&&p.quillPlotPending&&!p.quillCourse;
 radio.time=0;contactFromWayfarer();const line=chartedPath(p.system,'Cambridge').join('/');
 const unknown=!knownPassage('Leeds','Cambridge');
 const unchanged=p.quillPath.slice();p.system='Leeds';const next=chartedPath('Leeds','Cambridge').join('/');
 p.knownPassages[passageKey('Leeds','Cambridge')]=true;plotQuillInvitation();`);
 for(const expr of ['announced&&unknown',"line==='Edinburgh/Leeds/New London/Cambridge'","next==='Leeds/New London/Cambridge'","p.quillPath.join('/')==='Leeds/Cambridge'"])assert.ok(run(expr),expr);
});

test('Kade holds the third chair through refusal and reload, and asks again before Voss joins the interview',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{system:'Cambridge',chapter:4,rank:9,tobinGift:true,kadeCheckedIn:true,port:'Cambridge',storyWork:{chapter:4,earned:true}});
 const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 spawnLocal();stationPage('bar');const cue=()=>expeditionLines('pub')[p.mission.quillLine||0];
 while(cue()!=='offer')expeditionRoomAction('next');const funds=p.credits;
 const offered=ui.innerHTML.includes('Unpaid')&&backdrop.style.backgroundImage.includes('university-table');
 expeditionRoomAction('later');expeditionRoomAction('next');save();startPilot('classic');
 const restored=lastPortTab==='expedition'&&cue()==='later';expeditionRoomAction('next');const free=!p.mission&&canMeetVoss();
 stationPage('bar');const reoffer=cue()==='backAtTable';expeditionRoomAction('next');expeditionRoomAction('join');
 const joined=cue()==='acceptInterview'&&p.rep['Bretonia Police']===100;
 while(cue()!=='late')expeditionRoomAction('next');const present=backdrop.style.backgroundImage.includes('voss-docket');
 while(expeditionRoom()==='pub')expeditionRoomAction(cue()==='empty'?'paper':'next');
 `);for(const expr of ['offered&&restored&&free','reoffer&&joined&&present',"p.credits===funds&&expeditionLeg()==='yards'"])assert.ok(run(expr),expr);
});

test('the Beckford hull breaks apart in flight, preserves its log through reload and opens only the survey gate',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=3;p.port=null;
 p.mission={index:3,source:'story',step:3,n:0,system:'New York',departureRevision:2};spawnLocal();enterFlight();
 const blocked=holdOutlawRoute(surveyGate('Magellan'));const patrol=outlawShip('patrol1');hurt(patrol,10000);
 const hull=outlawShip('kade');hull.health=347;snapshotOutlaws();spawnLocal(true);
 const intact=outlawShip('kade').health===347&&!outlawShip('patrol1');outlawState().cue=8;outlawState().age=105;radio=null;updateOutlaw(.1);
 updateLocalWorld(.5);const core=world.find(e=>e.kind==='wreck'&&e.collectorFragment);
 flight.pos=core.pos.slice();focusId=core.id;collect(true);const beams=beamShots.length;collect(true);
 const once=beamShots.length===beams&&beams>0;save();spawnLocal(true);const parts=world.filter(e=>e.collectorFragment);
 outlawState().open=true;outlawState().cue=12;
 const gate=surveyGate('Magellan'),wrong=world.find(e=>e.kind==='gate'&&e.destination==='California');
 p.tobinReply='tell';`);
 assert.ok(run("intact&&blocked&&p.beckfordDestroyed&&once&&p.beckfordLedger&&!world.some(e=>e.beckford)&&parts.length===4&&parts.find(e=>e.kind==='wreck').salvaged"));
 assert.ok(run("outlawCrossing(gate)&&holdOutlawRoute(wrong)&&roomDialogue('tobin').includes('ledger')"));
});

test('Lantern shelter, a single mentor payment, changed standings and rank-nine dispatch survive the equipment handoff',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=3;p.system='Leeds';p.port='Leeds';mountViewer=()=>{};
 p.mission={source:'story',index:3,step:7,n:0,system:'Leeds',departureRevision:2};spawnLocal();stationPage('outfit');
 const before=p.credits,boat=p.ship;
 for(let i=0;i<4;i++)outlawRoomAction('next');
 const held=p.mission.refugeLine===3;outlawRoomAction('quiet');save();
 const saved=JSON.stringify(p);readStore=()=>JSON.parse(saved);startPilot('classic');stationPage('outfit');
 const remembered=p.mission.refugeLine===4&&p.tobinReply==='quiet';
 while(outlawRoom())outlawRoomAction('next');outlawRoomAction('next');const title=dispatchBody();
 const completed=p.chapter===4&&!p.mission&&p.port==='Leeds'&&p.ship===boat&&p.credits===before+25000;
 const blocked=startMission('story',4)===false&&!p.mission&&title.includes('pilot rank 9');
 radio=null;contactFromWayfarer();const callback=radio.line===wayfarerTalk.call[1]&&p.kadeCheckedIn;
 p.credits+=10000;radio=null;contactFromWayfarer();`);
 assert.ok(run('held&&remembered&&completed&&blocked&&callback&&p.quillDispatch'));
 assert.equal(run("factionStanding('Lane Hackers')"),30);
 assert.equal(run("factionStanding('Liberty Navy')"),-90);
});

test('the Cambridge survey places every port and all fifty relays, including the reverse-numbered lane to Rift-3',()=>{
 const run=game();run(`p=newPilot('free');p.system='Cambridge';spawnLocal();
 const flagship=laneRoutePort('Battleship Broadland'),capital=flagship.carrier&&hasFixedBerth(flagship)&&hasShutters(flagship);
 const correct=scholarsReachPorts.every(([name,x,z])=>{const e=laneRoutePort(name);return e&&dist(e.pos,[x,0,z])===0});
 const count=world.filter(e=>e.kind==='lane'&&e.gridIndex!=null).length,planet=laneRoutePort('Cambridge');
 const routes=expeditionLanes.yards.map(name=>gridRing([name,0])),tubes=routes.map(e=>e.gridRings.length);
 const start=routes[0],finish=getE(routes[1].mate),ring=berthFrame(planet).mouth;
 const inside=environmentAt(laneRoutePort('gate:Omega-3').pos),south=environmentAt([36860,0,46980]);
 const ice=world.filter(e=>e.ice&&e.fieldRock);
 delete p.scholarsReachSurvey;spawnLocal();const older=!world.some(e=>e.surveyedPath);
 `);
 for(const expr of ['correct&&count===50&&older&&capital','inside.sensorRange===1600&&south.sensorRange===1400&&inside.crystals===1&&ice.length>30',"tubes.join()==='8,7'",'dist(start.pos,[-7354,0,36374])===0&&dist(finish.pos,[77096,0,-16835])===0','dist(ring,[-9073,0,36967])<.01'])assert.ok(run(expr),expr);
});

test('Kade clears the research lane, waits for the battleship reply and breaks formation two seconds after the border lane',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:4,system:'Cambridge',port:null,vossQuestion:'pilot',
 mission:{source:'story',index:4,step:1,n:0,system:'Cambridge',quillRevision:1,universityOffer:true}});
 spawnLocal();enterFlight();const dep=expeditionState().departure,kade=expeditionShip('kade'),first=gridRing([expeditionLanes.yards[0],0]),second=gridRing([expeditionLanes.yards[1],0]),gate=expeditionPortal('gate','Omega-3');
 const held=!expeditionObjective()&&holdExpedition(first)&&dist(kade.pos,[-8048,10,36765])<.01;
 const advance=()=>{for(let t=0;t<100;t++){updateRadio(.5);updateExpedition(.5)}};
 advance();const firstOpen=expeditionObjective()===first&&holdExpedition(second);
 boardExpeditionLane(first);advance();exitExpeditionLane(first);const checkpoint=!expeditionObjective()&&holdExpedition(second);
 advance();const secondOpen=expeditionObjective()===second;
 boardExpeditionLane(second);advance();exitExpeditionLane(second);updateExpedition(1.99);
 const closed=!expeditionCrossing(gate)&&holdExpedition(gate);updateExpedition(.02);
 const open=expeditionCrossing(gate)&&expeditionObjective()===gate;advance();
 kade.pendingLane=null;kade.pos=gate.pos.slice();moveExpedition(kade,.01);
 `);
 for(const expr of ['held&&firstOpen&&checkpoint&&secondOpen&&closed&&open','dep.crossed&&kade.docked',
  "dep.heard.join()==='launch,radioPilot,border,borderReply,researchHail,researchReply,watchReport,secondLane,embargo,riftClear'"])assert.ok(run(expr),expr);
});

test('Glass Anchor calls inward freight to berth at three kilometres and Kade sends the dig fix after the last transmission',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:4,system:'Omega-3',port:null,
 mission:{source:'story',index:4,step:2,n:0,system:'Omega-3',quillRevision:1,universityOffer:true}});
 spawnLocal();enterFlight();const station=laneRoutePort('Freeport 1'),state=expeditionState(),contact=state.glassContact;
 updateExpedition(1.99);const waiting=!expeditionObjective();updateExpedition(.02);
 const lane=expeditionEntrance();boardExpeditionLane(lane);flight.pos=V.add(station.pos,[3001,0,0]);updateExpedition(.1);
 const quiet=!contact.hailed;flight.pos[0]-=2;updateExpedition(.1);const hailed=contact.hailed;
 exitExpeditionLane(lane);const withheld=state.phase==='clearance'&&!expeditionObjective();
 for(let i=0;i<500&&state.phase!=='approach';i++){updateRadio(.3);updateExpedition(.3)}
 const plotted=state.phase==='approach'&&expeditionObjective()===laneRoutePort('Sprague');
 `);
 for(const expr of ['waiting&&quiet&&hailed&&withheld&&plotted',
  "contact.heard.join()==='glass,glassHail,glassHold,glassCargo,glassAnswer,glassAck,glassCoordinates'"])assert.ok(run(expr),expr);
});

test('the Rift survey keeps the planet calls separate from the collar ambush and restores the held formation',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:4,system:'Omega-3',port:null,
 mission:{source:'story',index:4,step:2,n:0,system:'Omega-3',quillRevision:1,universityOffer:true}});
 spawnLocal();enterFlight();const port=laneRoutePort('Sprague'),s=expeditionState(),c=s.glassContact;
 const lane=expeditionEntrance;updateExpedition(2);const entry=lane();
 const inbound=entry.gridRings.map(getE),metres=dist(inbound[0].pos,inbound.at(-1).pos);
 const cloud=hazardZones.find(z=>z.name==='Wick Sound ice cloud');
 const corridor=world.filter(e=>e.ice).every(e=>dist(e.pos,wickSite())>3000+e.r);
 s.phase='approach';c.calls=[];c.heard=['glass'];radio=null;
 const cross=r=>{flight.pos=V.add(port.pos,[r,0,0]);updateExpedition(.1)};
 cross(19001);const silent=!c.calls.length;cross(19000);const pair=c.calls.join();
 cross(14000);cross(10000);cross(5000);const all=c.calls.join();
 const ring=port.landingRing;flight.pos=V.add(ring,[0,0,3001]);updateExpedition(.1);const outside=s.phase==='approach';
 flight.pos[2]-=2;updateExpedition(.1);const wing=expeditionHostiles(),poses=wing.map(e=>e.pos.join()).join('|');
 updateExpedition(1.99);wing.forEach(e=>moveExpedition(e,.1));
 const hidden=wing.every(e=>!sensorVisible(e)&&!isHostile(e)&&e.cloak===1);
 hurt(wing[0],9999);const intact=wing[0].health===145;snapshotExpedition();spawnLocal(true);
 const restored=expeditionHostiles().map(e=>e.pos.join()).join('|')===poses;
 updateExpedition(1);expeditionHostiles().forEach(e=>moveExpedition(e,.1));const phasing=expeditionHostiles().every(e=>e.cloak>0&&e.cloak<1&&!isHostile(e));
 const camera=digCameraActive();renderer.canvas.clientWidth=390;renderer.canvas.clientHeight=844;
 const shot=digCamera(chaseCam(0)),frustum=Math.tan(shot.fov/2)*390/844;
 const visible=expeditionHostiles().every(e=>{const v=V.sub(e.pos,shot.eye);return Math.abs(V.dot(v,shot.basis[0]))+e.r<=V.dot(v,shot.basis[2])*frustum});
 leaveFlightBroadcast();const skipped=!digCameraActive()&&s.phase==='reveal';
 for(let i=0;i<1000&&s.phase==='reveal';i++){updateRadio(.2);updateExpedition(.2);expeditionHostiles().forEach(e=>moveExpedition(e,.2))}
 const live=expeditionHostiles().every(isHostile)&&s.phase==='fight';`);
 for(const expr of ["inbound.length===4&&Math.abs(metres-22500)<2","cloud.visibility===1400&&corridor&&silent&&outside",
 "pair==='fieldPaper,fieldName'&&all==='fieldPaper,fieldName,fieldCarrier,fieldSilence,fieldDock'",
 "wing.length===4&&hidden&&intact&&restored&&phasing&&camera&&visible&&skipped&&live","c.heard.slice(-2).join()==='reveal,fieldBreak'"])assert.ok(run(expr),expr);
});

test('losing the dig fight restores the flight recorder at Glass Anchor, including supplies and the paid kill ledger',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:4,system:'Omega-3',port:null,
 mission:{source:'story',index:4,step:2,n:0,system:'Omega-3',quillRevision:1,universityOffer:true}});
 spawnLocal();enterFlight();const s=expeditionState();s.phase='clearance';s.glassContact={open:true,hailed:true,heard:['glassCoordinates'],calls:[]};
 flight.pos=V.add(laneRoutePort('Freeport 1').pos,[125,30,-340]);const where=flight.pos.join(),ammo=p.missiles;
 updateExpedition(.1);const point=s.digCheckpoint;s.digWing=true;expeditionPhase('fight');
 hurt(expeditionShip('fighter0'),1e5);p.missiles=1;p.bots=0;flight.pos=[0,0,0];mode='dead';respawn();
 const reset=expeditionState();`);
 assert.ok(run("point&&mode==='flight'&&flight.pos.join()===where&&reset.phase==='approach'&&p.missiles===ammo&&p.bots===5"));
 assert.ok(run("!reset.digWing&&reset.digCheckpoint===point&&!point.mission.expeditionState.digCheckpoint&&!p.mission.expeditionPaid?.length&&!expeditionHostiles().length"));
});

test('a surveyed landing collar intercepts a grazing shot outside the planet and follows its broken quarters',()=>{
 const run=game();run(`p=newPilot('free');p.system='Omega-3';spawnLocal();const planet=laneRoutePort('Sprague'),b=berthFrame(planet);
 const v=[38,0,65],origin=mountToWorld(v,b.mouth,b.basis,1),toward=V.mul(b.axis,-1),impact=berthSurface(planet,origin,toward,90);
 const clear=berthSurface(planet,V.add(b.mouth,V.mul(b.axis,65)),toward,90);
 p.digRingLost=true;p.digFractureAge=15;const piece=world.find(e=>e.digQuarter===0);positionDigCollar(piece);
 const basis=V.basis(piece.yaw,piece.pitch,piece.roll),ray=mountToWorld(v,piece.pos,basis,1),hit=entityRayHit(ray,V.mul(basis[2],-1),piece);`);
 assert.ok(run('impact&&impact.distance<90&&!clear&&!berthFrame(planet).mesh&&hit>0&&hit<90'));
});

test('Quill expedition restores the pilot and escort halfway through the first trade lane',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{rank:9,chapter:4,system:'Cambridge',port:null,mission:{source:'story',index:4,step:1,n:0,system:'Cambridge',quillRevision:1}});
 spawnLocal();enterFlight();const entry=expeditionEntrance();flight.pos=entry.pos.slice();transitStart(entry);
 const escort=expeditionShip('kade');escort.pos=entry.pos.slice();escort.health=410;moveExpedition(escort,.1);updateTransit(.8);save();
 const oldEntry=entry.id,oldPosition=flight.pos.slice();startPilot('classic');`);
 assert.equal(run("transit?.age"),.8);
 assert.equal(run("dist(flight.pos,oldPosition)"),0);
 assert.equal(run("transit.e===expeditionEntrance()&&oldEntry!==transit.e.id"),true);
 assert.equal(run("expeditionShip('kade').health"),410);
 assert.equal(run("getE(expeditionShip('kade').npcLane.entry)===expeditionEntrance()"),true);
 assert.equal(run("holdExpedition(expeditionPortal('gate','Omega-3'))"),true);
 run("updateTransit(transit.duration);");assert.equal(run('expeditionState().route+expeditionState().section'),1);
});

test('Golden Anchor wreckage persists when the expedition leaves the system',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{system:'Omega-3',chapter:4,port:null,mission:{source:'story',index:4,step:4,n:0,system:'Omega-3',quillRevision:1}});spawnLocal();enterFlight();
 const first=world.filter(e=>e.digQuarter!==undefined);updateExpedition(3);updateLocalWorld(5);const broken=first.map(e=>e.pos.join()).join('|');p.mission=null;spawnLocal();`);
 assert.equal(run('first.length'),4);assert.equal(run('p.digRingLost'),true);
 assert.equal(run("new Set(first.map(e=>e.pos.join())).size"),4);
 assert.equal(run("world.filter(e=>e.digQuarter!==undefined).map(e=>e.pos.join()).join('|')"),run('broken'));
});

test('Tobin’s hull registration clears the warrant when the first replacement is actually bought',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:4,tobinGift:true,system:'Leeds',port:'Leeds',credits:0,rank:10});spawnLocal();stationPage=()=>{};
 p.rep['Bounty Hunters Guild']=-65;selectedShip=1;purchaseShip();`);
 assert.equal(run("p.rep['Bounty Hunters Guild']"),-65);
 run("p.credits=1e6;purchaseShip()");assert.equal(run('p.ship'),1);assert.equal(run("p.rep['Bounty Hunters Guild']"),0);
 run("p.rep['Bounty Hunters Guild']=-20;selectedShip=0;purchaseShip()");assert.equal(run('p.ship'),0);assert.equal(run("p.rep['Bounty Hunters Guild']"),-20);
});

test('Senet’s Greyhaven investigation opens at rank eleven and preserves the independent job slot',()=>{
 const run=game();run("p=newPilot('classic');Object.assign(p,{chapter:5,rank:10,senetSheltered:true,system:'Leeds',port:'Leeds'});spawnLocal();");
 assert.equal(run("startMission('story',5)"),false);assert.equal(run("p.mission"),null);
 run("p.rank=11");assert.equal(run("waitingForHollis()"),false);
});

test('Hollis holds the other berth through refusal, independent flight and a repeat visit',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{chapter:5,rank:11,system:'Dublin',port:'Battleship Wager',senetSheltered:true,hollisCalled:true,storyWork:{chapter:5,earned:true}});
 const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 const cue=()=>wagerLines('offer')[p.mission.wagerLine||0],accepted=()=>p.log.filter(row=>row.startsWith('Accepted · ')).length;
 spawnLocal();stationPage('bar');
 while(cue()!=='offer')wagerRoomAction(cue()==='door'?'watch':'next');
 `);
 assert.ok(run("ui.innerHTML.includes('Unknown')&&ui.innerHTML.includes('bring him back to Greyhaven')&&!accepted()"));
 run("wagerRoomAction('later');startPilot('classic')");
 assert.ok(run("lastPortTab==='wager'&&cue()==='decline'&&!accepted()"));
 run("wagerRoomAction('next');wagerRoomAction('next');startPilot('classic')");
 assert.ok(run("!p.mission&&dispatchBody().includes('Your place on the grid is open')"));
 run("launch();finishApproach();");
 assert.ok(run("!p.mission&&p.wagerCourse&&invitedPort().name==='Battleship Wager'&&!p.wagerDispatch"));
 run("dockAt(invitedPort());stationPage('bar')");
 assert.equal(run("cue()"),'returnTender');
 run("while(cue()!=='offer')wagerRoomAction('next');wagerRoomAction('later');wagerRoomAction('next');wagerRoomAction('next');p.hollisBookmark=7;stationPage('bar');");
 assert.equal(run("cue()"),'returnTender');
 run("while(cue()!=='offer')wagerRoomAction('next');wagerRoomAction('sign');startPilot('classic');");
 assert.ok(run("cue()==='sign'&&accepted()===1&&p.hollisQuestion==='watch'&&p.hollisBookmark==null"));
 run("wagerRoomAction('next');wagerRoomAction('next');");
 assert.ok(run("step().kind==='wagerRace'&&accepted()===1"));
});

test('Voll’s two wing ships fire three spaced pairs and a saved volley continues from its current rail',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{system:'Cambridge',port:null,chapter:4,mission:{source:'story',index:4,step:7,n:0,system:'Cambridge',quillRevision:1}});
 spawnLocal();enterFlight();let s=expeditionState();s.phase='attack';s.defectorFix=expeditionAnchor();buildStage(false);
 let flag=expeditionShip('flag');for(const [i,role] of ['defector0','defector1'].entries())expeditionShip(role).pos=V.add(flag.pos,[i?80:-80,60,-380]);
 s.age=5;expeditionSalvo(s);const cam=chaseCam(0);let startView=vollCamera(cam);s.age=7.1;expeditionSalvo(s);advanceExpeditionSalvo(s,.3);
 const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);save();startPilot('classic');s=expeditionState();`);
 assert.equal(run("dist(cam.eye,startView.eye)"),0);
 assert.equal(run("Object.keys(s.salvo).length"),1);assert.equal(run("s.salvo.defector0.t"),.3);
 run("leaveFlightBroadcast();for(let i=0;i<100;i++){s.age+=.1;expeditionSalvo(s);advanceExpeditionSalvo(s,.1)}");
 assert.equal(run("vollCameraActive()"),false);assert.equal(run("Object.keys(s.salvo).length"),6);
 assert.equal(run("Object.values(s.salvo).every(q=>q.hit)&&!expeditionShip('flag')"),true);
});

test('the founders’ race uses a single start and finish ring and keeps its firing marks and rival spline through reload',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:5,rank:11,system:'Dublin',port:'Battleship Wager',
 mission:{source:'story',index:5,step:1,n:0,wagerRevision:2,wagerTrack:'founders',system:'Dublin'}});
 const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 spawnLocal();stationPage('concourse');const start=wagerGate(0);
 const length=()=>Array.from({length:wagerGateCount},(_,i)=>dist(i?wagerPoint(i-1):wagerGrid(),wagerPoint(i))).reduce((a,b)=>a+b,0);
 const original=length(),shared=start===wagerGate(21);wagerRoomAction('long');const expanded=length(),other=start!==wagerGate(0)&&wagerGate(0)!==wagerGate(21);
 wagerRoomAction('founders');launch();finishApproach();
 let race=wagerState();const physical=world.filter(e=>e.wagerSurveyGate!=null).length,guns=world.filter(e=>e.foundersBattery);
 race.phase='lap';race.passed=15;race.rivalPassed=15;race.rivalArc=0;wagerRival().pos=wagerGate(14).pos.slice();
 updateFoundersBatteries(race,wagerRival());const quiet=!race.rangeLive;
 race.passed=16;updateFoundersBatteries(race,wagerRival());const hot=guns.every(isHostile)&&world.filter(e=>e.wagerPlatform!=null&&!e.foundersBattery).every(isFriendly);
 flyWagerRival(wagerRival(),race,.15);save();const saved=race.rivalPos.slice(),arc=race.rivalArc;
 flyWagerRival(wagerRival(),race,.25);const next=race.rivalPos.slice();startPilot('classic');race=wagerState();
 const loaded=dist(wagerRival().pos,saved)<1e-6&&race.rivalArc===arc&&race.rangeLive;
 flyWagerRival(wagerRival(),race,.25);const smooth=dist(wagerRival().pos,next)<1e-6;
 race.rangeLive=false;race.rangeChecks={};race.passed=15;race.rivalPassed=16;
 updateFoundersBatteries(race,wagerRival());race.passed=16;updateFoundersBatteries(race,wagerRival());const overtaken=!race.rangeLive;
 race.phase='won';const safe=world.filter(e=>e.wagerPlatform!=null).every(isFriendly);`);
 for(const expr of ["original>20525&&original<20527&&expanded>36820&&expanded<36840","physical===21&&guns.length===7&&shared&&other","quiet&&hot&&loaded&&smooth&&overtaken&&safe"])assert.ok(run(expr),expr);
});

function loadWagerHeat(){
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{system:'Dublin',chapter:5,port:'Battleship Wager',
 mission:{source:'story',index:5,step:1,n:0,wagerRevision:3,wagerTrack:'founders',system:'Dublin'}});
 const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 spawnLocal();stationPage('concourse');launch();finishApproach();let s=wagerState();
 const cross=(gate,dt)=>{s.previous=V.sub(gate.pos,V.mul(gate.gateAxis,5));flight.pos=V.add(gate.pos,V.mul(gate.gateAxis,5));updateWagerRace(dt)};`);
 return run;
}
test('Hollis gives Rook a chart of the physical ore lane that survives reload and can mark each fix',()=>{
 const run=loadWagerHeat();run(`p.mission.wagerRevision=4;s.phase='won';s.finish=73;dockAt(laneRoutePort('Battleship Wager'));
 const opening=lastPortTab==='wager'&&wagerLines('winner').length===16;
 const cue=()=>wagerLines('winner')[p.mission.wagerLine];
 while(cue()!=='fix')wagerRoomAction('next');
 updateHollisPayout(200);const waiting=cue()==='fix'&&!p.notebook[hollisChartKey]&&ui.innerHTML.includes('Copy the route');
 startPilot('classic');wagerRoomAction('next');const fixes=p.notebook[hollisChartKey].oreChart;
 const match=fixes.every((pos,i)=>dist(pos,hollisChartFixes()[i])<.001);startPilot('classic');
 const restored=cue()==='gap';while(wagerRoom())wagerRoomAction('next');
 notebookGroup='station';notebookChoice=hollisChartKey;openPage('notebook');const catalog=ui.innerHTML.includes('Mark Channel light')&&ui.innerHTML.includes('Denny drew');
 AudioDeck.unlock=()=>{};doAction('hollispin:2');doAction('hollispin:2');const pinned=waypointRecords().length===1&&dist(getE(focusId).pos,bellLamp)<.001;
 p.mission.wagerRevision=3;`);
 assert.ok(run("opening&&waiting&&match&&restored&&catalog&&pinned&&wagerLines('winner').length===5"));
});
test('Wager formation can be flown manually, recalled and disqualified across a save',()=>{
 const run=loadWagerHeat();
 assert.ok(run("dist(flight.pos,wagerGrid())>5000&&dist(flight.pos,wagerRival().pos)<400&&getE(flight.auto)?.wagerGrid&&wagerDepartureCameraActive()"));
 run("leaveFlightBroadcast();save();startPilot('classic');s=wagerState()");
 assert.ok(run("!flight.auto&&!wagerDepartureCameraActive()&&!checkDocking(laneRoutePort('Battleship Wager'))"));
 run("cross(wagerGate(0),.1);flight.pos=wagerGrid();wagerRival().pos=hollisGrid();updateWagerRace(2);updateWagerRace(3.1)");
 assert.ok(run("s.falseStarts===1&&s.phase==='countdown'&&s.passed===0"));
 run("save();startPilot('classic');s=wagerState();cross(wagerGate(0),.1)");
 assert.ok(run("s.phase==='retry'&&s.attempt===3&&s.failure==='recalled'&&wagerObjective().wagerShip&&checkDocking(wagerObjective())"));
});
test('Wager no-show and gate clocks use flight time and survive reload',()=>{
 const run=loadWagerHeat();
 run("leaveFlightBroadcast();updateWagerRace(45);");
 assert.ok(run("s.gridAway===45&&radio.line===wagerTalk.distant[1]"));
 run("save();startPilot('classic');s=wagerState();updateWagerRace(20);");
 assert.ok(run("s.failure==='absent'&&s.phase==='retry'&&s.attempt===3"));
 run("dockAt(laneRoutePort('Battleship Wager'));launch();finishApproach();s=wagerState();startWagerLap(s);"+
  "s.time=29.89;cross(wagerGate(0),.2);const onTime=s.phase==='lap'&&s.passed===1&&Math.abs(s.gateStart-29.99)<.001;save();startPilot('classic');s=wagerState();");
 assert.ok(run("onTime&&Math.abs(s.gateStart-29.99)<.001"));
 run("s.time=s.gateStart+29.95;cross(wagerGate(1),.2)");
 assert.ok(run("s.failure==='expired'&&s.attempt===2&&s.passed===1"));
});
test('Hollis and Rook fly back from the first loss, restore guidance by leg and get one rematch signal',()=>{
 const run=loadWagerHeat();
 run(`startWagerLap(s);wagerLose();const turn=wagerObjective().pos.slice(),h=wagerRival(),before=h.pos.slice();
 updateWagerRace(2.1);save();startPilot('classic');s=wagerState();`);
 assert.ok(run("dist(before,wagerRival().pos)>10&&getE(flight.auto)?.wagerTurn&&wagerRematchCameraActive()"));
 run("flight.pos=turn;updateWagerRace(.1);save();startPilot('classic');s=wagerState()");
 assert.ok(run("getE(flight.auto)?.wagerGrid&&!world.some(e=>e.wagerTurn)&&!checkDocking(laneRoutePort('Battleship Wager'))"));
 run("leaveFlightBroadcast();save();startPilot('classic');s=wagerState()");
 assert.ok(run("!flight.auto&&!wagerRematchCameraActive()&&s.regrid.manual"));
 run(`flight.pos=wagerGrid();wagerRival().pos=hollisGrid();for(let i=0;i<1600&&s.phase==='retry';i++){updateRadio(.1);updateWagerRace(.1)}
 const linedUp=s.phase==='countdown'&&!s.regrid&&!wagerGridCameraActive();
 updateWagerRace(3.1);cross(wagerGate(0),.1);`);
 assert.ok(run("linedUp&&s.attempt===3&&s.failure==='rematchEarly'&&wagerObjective().wagerShip"));
});
test('Hollis calls a pair of range pilots from the firing mark and recalls surviving ships when the heat ends',()=>{
 const run=loadWagerHeat();run(`startWagerLap(s);s.passed=19;s.rivalPassed=19;s.rangeChecks={16:true,18:true};
 s.passed=20;updateFoundersBatteries(s,wagerRival());const wing=()=>world.filter(e=>e.wagerWing);
 const fix=wagerSurveyPosition([-8632,300,-12570]),rightEntry=dist(wing()[0].pos,fix)<.001;
 const e=wing()[0];e.health-=12;const hull=e.health;flyWagerWing(e,.5);const moved=dist(e.pos,fix)>100;
 hurt(wing()[1],1e5,1e5,'laser',false);world=world.filter(e=>!e.dead);save();startPilot('classic');s=wagerState();`);
 assert.ok(run("rightEntry&&moved&&wing().length===1&&isHostile(wing()[0])&&wing()[0].health===hull"));
 run("wagerLose();const pilot=wing()[0],port=laneRoutePort('Battleship Wager'),before=dist(pilot.pos,port.pos);flyWagerWing(pilot,1)");
 assert.ok(run("isFriendly(pilot)&&dist(pilot.pos,port.pos)<before"));
 run("stageWagerGrid();startWagerLap(s);s.rivalPassed=11;updateFoundersBatteries(s,wagerRival());const gunsOnly=s.rangeLive&&wing().length===1;"+
  "s.passed=13;updateFoundersBatteries(s,wagerRival());");
 assert.ok(run("gunsOnly&&wing().filter(isHostile).length===2&&wing().filter(isFriendly).length===1"));
});
test('losing the rematch closes the entry and restores the signed flight deck and launch stores after reload',()=>{
 const run=loadWagerHeat();
 run(`const initial=s.entry.stores,crew=s.entry.wrecks.slice();s.attempt=2;startWagerLap(s);p.bots=0;p.cm=0;p.wagerRangeWrecks=['founders-1'];
 wagerLose();const closing=s.closed.calls.slice();for(let i=0;i<1200&&mode!=='dead';i++){updateRadio(.1);updateWagerRace(.1)}
 const failed=s.closed.failed&&s.closed.heard.join()===closing.join();startPilot('classic');const retry=mode==='dead'&&ui.innerHTML.includes('Wager flight deck');respawn();`);
 assert.ok(run("failed&&retry&&p.port==='Battleship Wager'&&mode==='station'&&p.bots===initial.bots&&p.cm===initial.cm&&p.wagerRangeWrecks.join()===crew.join()"));
 run("launch();finishApproach();s=wagerState()");
 assert.ok(run("s.phase==='grid'&&s.attempt===1&&getE(flight.auto)?.wagerGrid&&s.gallery&&!s.closed"));
});

test('a missed Wager return restores the winning crossing, with the crew, position and earned time intact',()=>{
 const run=loadWagerHeat();
 run(`startWagerLap(s);s.passed=21;s.rivalPassed=20;s.rangeLive=true;s.time=71;s.gateStart=68;callWagerWing(s,20);
 cross(wagerGate(21),.1);const elapsed=s.finish,location=flight.pos.slice(),winHull=p.hull;
 const hostileCalls=s.payout.calls.includes('rangeOff')&&s.payout.calls.includes('finishWhistle');
 const port=laneRoutePort('Battleship Wager');maneuver('dock',port);const held=flight.berthQueued&&flight.autoMode==='goto';
 manualFlight();const released=!flight.berthQueued;
 for(let i=0;i<1200&&mode!=='dead';i++){updateRadio(.25);updateWagerRace(.25)}
 const closed=mode==='dead'&&s.payout.failed&&s.payout.heard.includes('deckOpen')&&s.payout.heard.includes('berthReminder');
 startPilot('classic');const savedLoss=mode==='dead'&&ui.innerHTML.includes('finish line');
 p.hull=1;respawn();s=wagerState();`);
 assert.ok(run('hostileCalls&&held&&released&&closed&&savedLoss'));
 assert.ok(run("mode==='flight'&&s.phase==='won'&&s.finish===elapsed&&s.passed===22&&dist(flight.pos,location)<.001&&p.hull===winHull&&!s.payout.failed&&!s.payout.checkpoint.race.payout"));
});

test('Wager scoring requires a forward crossing inside the octagonal frame in gate order',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',port:null,mission:{source:'story',index:5,wagerRevision:1,step:1,n:0,system:'Dublin'}});spawnLocal();enterFlight();
 const s=wagerState(),gate=wagerGate(0),b=V.basis(gate.yaw,gate.pitch),line=(n,side)=>V.add(gate.pos,V.add(V.mul(gate.gateAxis,n),V.mul(b[0],side)));
 s.phase='lap';s.previous=line(10,0);flight.pos=line(-10,0);updateWagerRace(.1);`);
 assert.equal(run('s.passed'),0);
 run('s.previous=line(-250,120);flight.pos=line(250,120);updateWagerRace(.1)');assert.equal(run('s.passed'),0);
 run('s.previous=line(-250,0);flight.pos=line(250,0);updateWagerRace(.1)');assert.equal(run('s.passed'),1);
 run('s.previous=line(-250,0);updateWagerRace(.1)');assert.equal(run('s.passed'),1);
 assert.equal(run('world.filter(e=>e.wagerGate!==undefined).length'),22);
});

test('Wager race awards the rival a real finish, offers a rematch and preserves destroyed range platforms',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',port:null,mission:{source:'story',index:5,step:1,n:0,wagerRevision:1,system:'Dublin'}});spawnLocal();enterFlight();
 const turret=world.find(e=>e.wagerPlatform!==undefined);hurt(turret,5000);let s=wagerState();s.phase='lap';s.rivalPassed=21;wagerRival().pos=V.add(wagerGate(21).pos,V.mul(V.basis(wagerGate(21).yaw,wagerGate(21).pitch)[0],31));updateWagerRace(.2);`);
 assert.equal(run("s.phase==='retry'&&s.attempt===2&&!p.hollisTime"),true);
 run("flight.pos=wagerGrid();updateWagerRace(2);updateWagerRace(11);wagerWeaponDischarge()");
 assert.equal(run("s.phase==='retry'&&s.attempt===3"),true);
 run("mountViewer=()=>{};dockAt(laneRoutePort('Battleship Wager'));spawnLocal();");
 assert.equal(run("wagerState().attempt"),1);assert.equal(run("world.some(e=>e.wagerPlatform===turret.wagerPlatform)"),false);
});

test('older wager pilots keep their gate count, defeated mine attackers and survey hull when loading',()=>{
 for(const old of [0,1,2]){
  const run=game(true);run(`const old=newPilot('classic');Object.assign(old,{chapter:5,system:'Dublin',port:null,mission:{source:'story',index:5,step:${old},n:2,system:'Dublin',escortState:{health:60}}});
   localStorage.getItem=k=>k===slotKey('classic')?JSON.stringify(old):null;startPilot('classic');`);
  assert.equal(run('p.mission.step'),[1,3,5][old]);
  if(old===0){assert.equal(run('wagerState().passed'),8);assert.ok(run('dist(flight.pos,wagerGate(8).pos)')<500)}
  if(old===1){assert.equal(run('bellFoes().length'),4);assert.equal(run('bellState().phase'),'battle')}
  if(old===2){assert.equal(run("bellShip('quill').health"),380);assert.equal(run('p.quillAgreed'),true)}
 }
});

test('Bellwether station damage and cleared mining charges survive reload and a destroyed station restarts its defense',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',port:null,mission:{source:'story',index:5,step:3,n:0,wagerRevision:1,system:'Dublin'}});
 spawnLocal();enterFlight();setBellPhase('battle');
 const hauler=world.find(e=>e.kind==='traffic'&&!e.mission);if(queueNpcBerth(hauler,bellPort()))throw Error('Civilian admitted during the defense');
 hitBellStation(bellPort(),350,350,'explosive',false);
 const previous=bellPort().health,charge=world.find(e=>e.bellCharge);detonateBellCharge(charge);
 p=JSON.parse(JSON.stringify(p));spawnLocal(true);`);
 assert.ok(run('previous<1800&&previous>0&&bellPort().health===previous'));
 assert.equal(run('world.some(e=>e.bellCharge&&e.chargeId===charge.chargeId)'),false);
 run("hurt(bellShip('battle-0'),1e5);const kills=p.kills;hitBellStation(bellPort(),1e5,1e5,'explosive',false)");
 assert.equal(run('bellFoes().length'),6);assert.equal(run('bellPort().health'),1800);
 run("hurt(bellShip('battle-0'),1e5)");assert.equal(run('p.kills'),run('kills'));
});

test('the Directorate battery traverses onto the closed freight lock and damages the defended station',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',mission:{source:'story',index:5,step:3,n:0,wagerRevision:1,system:'Dublin'}});
  spawnLocal();enterFlight();setBellPhase('battle');const mine=bellPort(),frame=berthFrame(mine),gunboat=bellFoes().find(e=>e.gunboat);
  world=[mine,gunboat];const initial=mine.shield+mine.health,apply=applyProjectileImpact;let shutterHits=0;
  applyProjectileImpact=(bolt,hit)=>{
   if(hit.entity===mine&&bolt.source===gunboat.id){
    const off=V.sub(hit.point,frame.mouth),depth=V.dot(off,frame.axis);
    if(depth<0&&depth>-8&&Math.abs(V.dot(off,frame.basis[0]))<30&&Math.abs(V.dot(off,frame.basis[1]))<12)shutterHits++;
   }
   apply(bolt,hit);
  };
  for(let i=0;i<720&&shutterHits<2;i++)updateFlight(1/60);`);
 assert.ok(run("shutterHits>=2&&mine.shield+mine.health<initial&&shutterOpening(mine)===0"));
});

test('the Bellwether meeting opens on landing, waits for evidence and resumes the same line after a reload',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,havenStone:{evidence:'ticket'},mission:{source:'story',index:5,step:4,n:0,wagerRevision:4,system:'Dublin'}});
  const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);mountViewer=()=>{};
  spawnLocal();enterFlight();dockAt(bellPort());`);
 assert.equal(run("lastPortTab==='bell'&&bellRoom()==='mine'"),true);
 run("for(let i=0;i<6;i++)updateBellMeeting(15);save();startPilot('classic');updateBellMeeting(60)");
 assert.ok(run("lastPortTab==='bell'&&bellLines('mine')[p.mission.bellLine]==='stop'"));
 run("bellRoomAction('receipt');for(let i=0;i<6;i++)updateBellMeeting(15)");
 assert.ok(run("p.quillProof==='receipt'&&p.quillAgreed&&lastPortTab==='concourse'&&bellLeg()==='convoy'"));
});
test('the surveyed convoy waits for Quill’s call and 500 metre rendezvous, then reveals the gunboat at the ambush fix',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,mission:{source:'story',index:5,step:5,n:0,wagerRevision:4,system:'Dublin'}});
  const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
  spawnLocal();enterFlight();let q=bellShip('quill'),s=bellState();radio=null;
  flight.pos=V.add(q.pos,[450,0,0]);updateBell(8.9);`);
 assert.ok(run("s.surveyConvoy&&!s.heard.includes('rendezvous')&&bellFoes().length===6&&bellFoes().every(e=>!sensorVisible(e)&&!isHostile(e))"));
 run("updateBell(.11);updateBell(.02);updateRadio(3);updateBell(3);save();startPilot('classic');q=bellShip('quill');s=bellState();updateBell(.02)");
 assert.ok(run("s.phase==='start'&&radio.line===bellTalk.rendezvous[1]&&dist(q.pos,bellRallyPoint())<1"));
 run("flight.pos=V.add(q.pos,[502,0,0]);updateRadio(12);updateBell(12)");
 assert.equal(run("s.phase"),'start');
 run("flight.pos=V.add(q.pos,[498,0,0]);updateBell(.02);moveBell(bellShip('pike1'),.1);const fix=bellConvoyFix(s)");
 assert.ok(run("s.phase==='run'&&s.heard.indexOf('oil')<s.heard.indexOf('phase')&&bellShip('pike1').slotLeader===q.id&&dist(obj().pos,fix)<1"));
 run("flight.pos=V.add(fix,[1510,0,0]);updateBell(.1);const outside=s.phase;flight.pos=V.add(fix,[1490,0,0]);updateBell(.1);const hidden=bellFoes().every(e=>!sensorVisible(e));updateBell(2);for(const e of bellFoes())moveBell(e,.01)");
 assert.ok(run("outside==='run'&&s.phase==='ambush'&&hidden&&bellFoes().filter(sensorVisible).length===4&&dist(bellShip('ambush-gun').pos,V.add(fix,[0,125,0]))<2"));
 run("updateBell(5);for(const e of bellFoes())moveBell(e,.01);const before=q.pos.slice();moveBell(q,1)");
 assert.ok(run("bellFoes().filter(sensorVisible).length===6&&q.driveOut&&Math.abs(dist(q.pos,before)-50)<.01"));
});

test('Quill’s ambush keeps the cover wing on the transport and calls the surviving enemy force',()=>{
 for(const gunFirst of [true,false]){
  const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,mission:{source:'story',index:5,step:5,n:0,wagerRevision:4,system:'Dublin'}});
   spawnLocal();enterFlight();setBellPhase('ambush');updateBell(7);
   const s=bellState(),transport=bellShip('quill'),pike=bellShip('pike0'),cover=bellShip('pike1');
   const gunboat=bellShip('ambush-gun'),guard=bellShip('ambush-0'),fighters=bellFoes().filter(e=>!e.gunboat);
   for(const e of bellFoes())moveBell(e,.01);
   transport.pos=[5000,0,0];pike.pos=cover.pos=[5000,0,40];gunboat.pos=[6400,0,0];
   for(const e of fighters)e.pos=[6450,0,50];const assigned=bellOpponent(pike)===gunboat&&!bellOpponent(cover);
   guard.pos=[5600,0,300];moveBell(guard,.1);const guarding=guard.slotLeader===gunboat.id;
   fighters[1].pos=[5200,0,0];const covering=bellOpponent(cover)===fighters[1];
   cover.pos=[5900,0,0];moveBell(cover,.1);const returned=cover.slotLeader===transport.id;`);
  assert.ok(run('assigned&&guarding&&covering&&returned'));
  if(gunFirst){
   run("hurt(gunboat,1e6);updateBell(.1);const before=transport.pos.slice();moveBell(transport,.1)");
   assert.ok(run("s.heard.includes('fightersLeft')&&s.pump&&!transport.driveOut&&dist(before,transport.pos)>4.9"));
   run("for(const e of fighters)hurt(e,1e6);updateBell(.1)");
  }else{
   run("for(const e of fighters)hurt(e,1e6);updateBell(.1)");
   assert.ok(run("s.phase==='ambush'&&s.heard.includes('gunLeft')&&!s.pump&&transport.driveOut"));
   run("hurt(gunboat,1e6);updateBell(.1)");
   assert.ok(run("s.heard.includes('pumpClear')&&!s.heard.includes('fightersLeft')"));
  }
  assert.equal(run('s.phase'),'ambush');
  run("for(let i=0;i<120&&s.phase==='ambush';i++){updateRadio(1);updateBell(1)}");
  assert.equal(run('s.phase'),'approach');
 }
});

test('the first interception and delayed helm report use the original ambush wing and survive a reload',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,mission:{source:'story',index:5,step:5,n:0,wagerRevision:4,system:'Dublin'}});
 const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
 spawnLocal();enterFlight();setBellPhase('run');flight.pos=bellConvoyFix(bellState());updateBell(.01);updateBell(7);for(const e of bellFoes())moveBell(e,.01);
 let s=bellState();for(const role of ['ambush-4','ambush-3','ambush-0'])hurt(bellShip(role),1e6);
 const early=s.driveReportAt;hurt(bellShip('ambush-1'),1e6);hurt(bellShip('ambush-2'),1e6);updateBell(1.75);
 save();startPilot('classic');s=bellState();updateBell(.24);
 const waiting=!s.heard.includes('driveReport');updateBell(.02);`);
 assert.ok(run("!early&&waiting&&s.heard.filter(k=>k==='driveReport').length===1&&s.heard.filter(k=>k==='firstInterceptor').length===1"));
 run("hurt(bellShip('quill'),1e6);updateBell(.1)");
 assert.ok(run("!s.heard.includes('driveReport')&&!s.heard.includes('firstInterceptor')&&s.driveReportAt==null"));
});

test('Greyhaven assigns the lane after Quill speaks and preserves both reflection delays across save and landing approach',()=>{
 for(const pikeAlive of [true,false]){
  const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Leeds',greyhavenSurvey:1,mission:{source:'story',index:5,step:6,n:0,wagerRevision:4,bellTether:true,system:'Leeds',lostWatch:${pikeAlive?'[]':'[0]'}}});
  const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
  spawnLocal();enterFlight();let s=bellState();flight.pos=V.add(bellShip('quill').pos,[100,0,0]);radio=null;
  const firstMarker=obj()===bellShip('quill'),calls=[],originalSay=bellSay;
  bellSay=k=>{calls.push(k);originalSay(k)};
  function tick(dt){updateRadio(dt);if(bellLeg())updateBell(dt);else speakBell(dt)}
  for(let i=0;i<60&&!s.laneOrdered;i++)tick(.5);
  const ordered=obj()===bellLane(),firstWait=s.reflection.wait;
  tick(4);save();startPilot('classic');s=bellState();tick(7.99);
  const waiting=!s.heard.includes('firstLetter');tick(.02);
  for(let i=0;i<90&&s.completedCall!=='firstLetter';i++)tick(.25);
  const secondWait=s.reflection.wait;exitBellLane(bellLane());tick(9.99);
  const silent=!s.heard.includes('lastLetter');tick(.02);
  for(let i=0;i<60&&!calls.includes('lastLetter');i++)tick(.5);`);
  assert.ok(run("firstMarker&&ordered&&firstWait===12&&waiting&&secondWait===10&&silent&&calls.includes('lastLetter')"));
  assert.equal(run("calls.filter(k=>['countHome','home','takeWing'].includes(k)).join()"),pikeAlive?'countHome,home,takeWing':'home');
 }
});

test('Greyhaven keeps the escort’s lane exit independent of the pilot, pays on landing and remembers the departing ships',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:5,system:'Leeds',greyhavenSurvey:1,mission:{source:'story',index:5,step:6,n:0,wagerRevision:4,bellTether:true,system:'Leeds',lostWatch:[1]}});
 const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
 spawnLocal();enterFlight();let s=bellState(),entry=bellLane();s.laneOrdered=true;
 boardBellLane(entry);for(const e of [bellShip('quill'),bellShip('pike0'),bellShip('pike2')]){
  e.pos=V.add(entry.pos,[0,10,0]);moveBell(e,.1);moveBell(e,.1);
 }
 exitBellLane(entry);save();startPilot('classic');s=p.mission.bellFlight;
 const arrival=resolveEscortLane(s.arrivalRelay);
 const playerClear=step().bellRoom==='home'&&obj().name==='Leeds'&&!s.releaseCalled&&!bellShip('pike1');
 const leader=bellShip('pike0'),riding=leader.npcLane.exit===arrival.id;
 moveBell(leader,leader.npcLane.duration);moveBell(leader,.1);
 const channel=p.mission.bellCalls.slice();moveBell(bellShip('quill'),300);moveBell(bellShip('pike2'),300);
 for(let i=0;i<100&&!s.homeOrders;i++){updateRadio(.5);speakBell(.5)}
 for(const role of ['pike0','pike2']){
  const e=bellShip(role);for(let i=0;i<400&&!e.npcLane;i++)moveBell(e,.1);
  if(getE(e.npcLane.exit)!==getE(arrival.gridRings[0]))throw Error('Escort entered the wrong outbound relay');
  moveBell(e,e.npcLane.duration);moveBell(e,300);
 }
 save();startPilot('classic');const returned=!bellShip('pike0')&&!bellShip('pike2')&&!!bellShip('quill');
 const port=laneRoutePort('Leeds'),credits=p.credits;dockAt(port);save();startPilot('classic');dockAt(laneRoutePort('Leeds'));
 const delivered=p.credits-credits,home=bellRoom()==='home';showBellRoom();
 for(let i=0;i<40&&bellRoom();i++)bellRoomAction('next');`);
 assert.ok(run("playerClear&&riding&&channel.includes('watchRelease')&&channel.indexOf('pad')>channel.indexOf('watchRelease')&&returned"));
 assert.ok(run("delivered===7000&&p.credits===credits+7000&&home&&p.quillReturned&&p.mineWatchLost.join()==='1'"));
});

test('losing Quill after lane release restores the Greyhaven entry roster and loadout on retry',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:5,system:'Leeds',greyhavenSurvey:1,credits:3250,mission:{source:'story',index:5,step:6,n:0,wagerRevision:4,bellTether:true,system:'Leeds',lostWatch:[2]}});
 const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
 spawnLocal();enterFlight();boardBellLane(bellLane());exitBellLane(bellLane());
 p.credits+=200;hurt(bellShip('quill'),1e6);startPilot('classic');
 const failed=mode==='dead'&&p.mission.bellFlight.transportLost;respawn();`);
 assert.ok(run("failed&&mode==='flight'&&p.credits===3250&&p.mission.step===6&&bellShip('quill')&&!bellShip('pike2')&&dist(flight.pos,laneRoutePort('hole:Dublin').pos)<230"));
});

test('Quill’s repairs use surviving hulls, rearm after the departure call and persist across a reload',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,mission:{source:'story',index:5,step:5,n:0,wagerRevision:4,system:'Dublin'}});
  const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
  spawnLocal();enterFlight();setBellPhase('ambush');updateBell(7);
  let q=bellShip('quill'),s=bellState();q.health=280;updateBell(.02);const patched=q.health;
  q.health=265;updateBell(.02);save();startPilot('classic');q=bellShip('quill');s=bellState();updateBell(.02);
  const held=q.health;bellShip('pike0').health=22;
  for(const e of bellFoes()){moveBell(e,.01);hurt(e,1e6)}updateBell(.01);
  const waiting=s.phase==='ambush'&&q.health===265;
  for(let i=0;i<140&&s.phase==='ambush';i++){updateRadio(1);updateBell(1)}
  const regroup=[q.health,bellShip('pike0').health];q.health=250;updateBell(.02);const secondPatch=q.health;
  setBellPhase('screen');hurt(bellShip('pike2'),1e6);updateBell(6.1);buildBell();
  for(const e of bellFoes())hurt(e,1e6);
  q.health=305;bellShip('pike1').health=35;updateBell(.1);updateBell(2.01);
  const clear=[q.health,bellShip('pike0').health,bellShip('pike1').health];
  save();startPilot('classic');retryBellWindow();`);
 assert.ok(run('patched===707.5&&held===265&&waiting'));
 assert.equal(run('regroup.join()'),'950,172');assert.equal(run('secondPatch'),677.5);
 assert.equal(run('clear.join()'),'685,200,95');
 assert.ok(run("bellShip('quill').health===685&&!bellShip('pike2')&&p.mission.lostWatch.includes(2)&&bellState().heard.includes('lostThree')"));
});

test('the three hole interceptors arrive three seconds apart, including after a reload between arrivals',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,mission:{source:'story',index:5,step:5,n:0,wagerRevision:4,system:'Dublin'}});
  const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
  spawnLocal();enterFlight();setBellPhase('ambush');updateBell(7);
  for(const e of bellFoes()){moveBell(e,.01);hurt(e,1e5)}updateBell(.05);
  for(let i=0;i<120&&bellState().phase==='ambush';i++){updateRadio(1);updateBell(1)}
  const hole=bellHole(),origin=hole.pos.slice();flight.pos=V.add(origin,[3250,0,0]);updateBell(.05);
  const outside=bellState().phase;flight.pos=V.add(origin,[3150,0,0]);updateBell(.05);
  const first=bellShip('screen-0').pos.slice();hurt(bellShip('screen-0'),1e5);updateBell(1.25);save();startPilot('classic');
  let s=bellState();const between=s.phase==='screen'&&!bellFoes().length;updateBell(1.76);
  const second=bellShip('screen-1').pos.slice();hurt(bellShip('screen-1'),1e5);updateBell(3.01);
  const third=bellShip('screen-2').pos.slice();hurt(bellShip('screen-2'),1e5);updateBell(.05);updateBell(2.01);
  const open=bellCrossing(bellHole()),track=dist(origin,bellSurveyPoint(3756,0,-21246));
  const wing=bellShip('pike1');wing.health=96;wing.shield=12;bellShip('quill').health=770;
  finishBellLeg();p.system='Leeds';p.mission.system='Leeds';spawnLocal();`);
 assert.ok(run("outside==='approach'&&between&&open&&track<.001"));
 assert.ok(run("[first,second,third].every((pos,i)=>dist(pos,V.add(origin,[[229,100,226],[47,200,-230],[-280,-150,119]][i]))<.001)"));
 assert.ok(run("bellShip('pike1').health===96&&bellShip('pike1').shield===12&&bellShip('quill').health===770"));
});

test('Quill’s passage warnings follow the hole radii, survive reload and offer the cleared-screen retry',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,mission:{source:'story',index:5,step:5,n:0,wagerRevision:4,system:'Dublin'}});
  const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
  spawnLocal();enterFlight();hurt(bellShip('pike1'),1e5);const setRange=n=>flight.pos=V.add(bellHole().pos,[n,0,0]);
  setBellPhase('ambush');updateBell(7);for(const e of bellFoes()){moveBell(e,.01);hurt(e,1e5)}updateBell(.1);
  setRange(2400);setBellPhase('screen');for(const delay of [.02,3,3]){updateBell(delay);for(const e of bellFoes())hurt(e,1e5)}
  updateBell(.01);updateBell(2.01);let s=bellState();const entryKills=p.kills,entryHull=p.hull;
  const tick=n=>{for(let i=0;i<Math.round(n*10);i++){updateRadio(.1);updateBell(.1)}};
  for(let i=0;i<600&&!s.windowOrdered;i++)tick(.1);
  tick(19.5);const early=!!s.warnedWindow;tick(.6);
  setRange(2000);tick(40);save();startPilot('classic');s=bellState();`);
 assert.ok(run("s.warnedWindow&&!early&&s.heard.includes('closing')&&!s.missedWindow&&s.windowTime<1"));
 run("setRange(2400);tick(23);setRange(999);tick(.1);setRange(3500);tick(42)");
 assert.ok(run("s.joinedWindow&&!s.missedWindow&&bellCrossing(bellHole())"));
 run(`retryBellWindow();s=bellState();setRange(2800);tick(80);
  const denied=s.missedWindow&&holdBell(bellHole());startPilot('classic');`);
 assert.ok(run("denied&&mode==='dead'&&p.mission.bellFlight.windowLost"));
 run("respawn();s=bellState()");
 assert.ok(run("mode==='flight'&&s.phase==='hole'&&!s.missedWindow&&!s.warnedWindow&&p.kills===entryKills&&p.hull===entryHull&&!bellShip('pike1')&&!bellFoes().length"));
});
test('convoy separation uses the outbound and picket radii and releases the pilot to attack the gunboat',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,mission:{source:'story',index:5,step:5,n:0,wagerRevision:4,system:'Dublin'}});
  spawnLocal();enterFlight();const s=bellState(),offset=n=>flight.pos=V.add(bellShip('quill').pos,[n,0,0]);
  setBellPhase('run');offset(4999);updateBellSeparation(s);const together=!s.separated;
  offset(5001);updateBellSeparation(s);const outside=s.separated&&bellOrders()[0].includes('Long Measure');
  offset(4980);updateBellSeparation(s);const returned=!s.separated&&!p.mission.bellCalls.includes('returnToWing');
  setBellPhase('ambush');s.time=7;offset(5500);updateBellSeparation(s);const free=!s.separated;
  setBellPhase('screen');offset(4001);updateBellSeparation(s);`);
 assert.ok(run("together&&outside&&returned&&free&&s.separated"));
});

test('Quill needs the gunboat cleared and his transport at the hole, and lost pilots are remembered at home',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',port:null,mission:{source:'story',index:5,step:5,n:0,wagerRevision:1,system:'Dublin'}});
 spawnLocal();enterFlight();const s=bellState();s.contact=bellAmbush.slice();setBellPhase('ambush');
 hurt(bellShip('pike0'),1e5,1e5,'explosive',false);p=JSON.parse(JSON.stringify(p));spawnLocal(true);`);
 assert.equal(run("bellShip('pike0')"),undefined);assert.ok(run("bellShip('quill').driveOut"));
 run("hurt(bellShip('ambush-gun'),1e5);updateBell(.1)");assert.equal(run("bellShip('quill').driveOut"),false);
 assert.equal(run("holdBell(bellHole())"),true);
 run(`for(const foe of bellFoes())hurt(foe,1e5);updateBell(.1);setBellPhase('hole');flight.pos=V.add(bellHole().pos,[0,0,50]);`);
 assert.ok(run('holdBell(bellHole())'));
 run("bellShip('quill').pos=V.add(bellHole().pos,[250,70,60]);");
 assert.equal(run('holdBell(bellHole())'),false);assert.ok(run("bellLines('home').includes('lostPike')"));
});

test('Greyhaven convoy recovery uses the active lane and restores the surviving escort',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Leeds',port:null,mission:{source:'story',index:5,step:6,n:0,wagerRevision:1,system:'Leeds',lostWatch:[1]}});
 spawnLocal();enterFlight();const entrance=bellLane().pos;hurt(bellShip('quill'),1e5,1e5,'explosive',false);`);
 assert.ok(run("dist(bellShip('quill').pos,entrance)<500&&dist(flight.pos,entrance)<600"));
 assert.ok(run("bellShip('pike0')&&!bellShip('pike1')"));
});

test('Wager shipyard hulls expose model hardpoints, local dealers and separate beam emitters',()=>{
 const run=game();run(`const racer=U.ships.find(s=>s.name==='Mainspring'),sounder=U.ships.find(s=>s.name==='Sounder'),saw=U.guns.find(g=>g.name==='Parting Saw');
 const query=(system,port,stock,item)=>Regions.dealer(system,port)[stock].includes((stock==='ships'?U.ships:U.guns).indexOf(item));
 world=[];const rock=add('rock','Sample',[0,0,120],{hp:50,r:9,ore:1});fireBeam([0,0,0],[0,0,1],saw,0,[0,1,0]);const beams=[];renderBeams({beam(...seg){beams.push(seg)},glow(){}});`);
 assert.ok(run("query('Dublin','Battleship Wager','ships',racer)&&query('Leeds','Leeds','ships',sounder)&&query('Dublin','Bellwether Mine','guns',saw)"));
 assert.equal(run("query('New York','Manhattan','ships',racer)||query('New York','Manhattan','guns',saw)"),false);
 for(const ship of ['racer','sounder'])assert.ok(run(`Models.ship(${ship}.model).exhaust.length===2&&Models.ship(${ship}.model).hardpoints.length===${ship}.mounts`));
 assert.equal(run('beams.length'),4);assert.ok(run('beams[0][0][1]<0&&beams[2][0][1]>0'));
 assert.ok(run('dist(beams[1][1],beams[3][1])<1e-8&&rock.hp===50-saw.damage'));
});

test('ore rings reject reverse crossings and flybys, and their actual rims stop ships and shots',()=>{
 const run=game();const result=run(`(()=>{
  p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',mission:{source:'story',index:5,step:3,n:0,wagerRevision:1,system:'Dublin'}});
  spawnLocal();enterFlight();const gate=bellLane(),b=V.basis(gate.yaw,gate.pitch),local=(x,z)=>mountToWorld([x,0,z],gate.pos,b,1);
  world=[gate];flight.direction=b;const pass=(x,start,end)=>{flight.pos=local(x,end);updateBell(.1,local(x,start))};
  pass(0,45,-45);pass(51,-45,45);pass(0,-95,-5);
  const before=bellState().section,ray=x=>projectileImpact({who:'player'},local(x,-75),local(x,75));
  const rim=ray(54),open=ray(0);const cast=x=>{const pos=local(x,75),f={...flight,pos,direction:b};return transitPilotContact(gate,fittedPilotSweep(local(x,-75),pos,f))};
  const graze=cast(54),clear=cast(0);pass(0,-80,80);
  return [before,bellState().section,rim?.entity===gate,!!graze,open,clear];
 })()`);assert.deepEqual(Array.from(result),[0,1,true,true,null,null]);
});

test('Go To recovers the approach side and threads all five unpowered ore frames',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',mission:{source:'story',index:5,step:3,n:0,wagerRevision:1,system:'Dublin'}});
  spawnLocal();enterFlight();const first=bellLane();flight.pos=V.add(first.pos,V.mul(first.gateAxis,400));
  world=world.filter(e=>e.oreAid||e.bellStation||e.wagerShip);spawnClock=1e6;maneuver('goto',first);
  for(let i=0;i<1800&&bellState().phase==='start';i++)updateFlight(1/30);`);
 assert.ok(run("bellState().phase==='lamp'&&bellState().section===5&&getE(flight.auto)?.channelLamp&&flight.lastHit<0"));
});

test('the Bellwether weighhouse tracks a real ore skip with moving collision geometry',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',port:'Bellwether Mine',mission:{source:'story',index:5,step:4,n:0,wagerRevision:1,system:'Dublin',bellLine:4}});
  spawnLocal();const mine=bellPort(),rot=V.basis(mine.yaw,mine.pitch,mine.roll);worldClock=0;stationPage('bellWindow-hoist');
  const pose=bellHoistPose(mine,rot,1),goal=V.mix(pose.skip,pose.trolley,.33);
  const matches=V.dot(renderer.cam.basis[2],V.unit(V.sub(goal,renderer.cam.eye)))>.99999;
  const sample=mountToWorld([24,-6,0],pose.skip,rot,1),inward=V.mul(rot[0],-1);
  const ray=()=>berthSurface(mine,sample,inward,30);const solid=ray();worldClock+=12;const away=ray();
  stationPage('bell');`);
 assert.ok(run("matches&&solid&&solid.distance<24&&!away&&p.mission.bellLine===4&&lastPortTab==='bell'"));
});

test('a travelling ore skip pushes a stationary fitted hull and clears a ship beneath it',()=>{
 for(const height of [-.05,-.72]){
  const run=game();const result=run(`(()=>{
   p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',mission:{source:'story',index:5,step:4,n:0,wagerRevision:1,system:'Dublin'}});
   spawnLocal();enterFlight();const mine=bellPort(),rot=V.basis(mine.yaw,mine.pitch,mine.roll);world=[mine];
   const center=bellHoistPose(mine,rot,1,2.3).skip,start=mountToWorld([0,${height},0],center,rot,mine.scale);
   flight.pos=start.slice();flight.vel=[0,0,0];flight.direction=rot;worldClock=0;
   for(let i=0;i<180&&V.len(flight.vel)<.01;i++){worldClock+=1/60;sweepFlightSolids(flight.pos,flight.pos,1/60);}
   return [dist(start,flight.pos),V.len(flight.vel)];
  })()`);
  if(height>-.1)assert.ok(result[0]>.05&&result[1]>1);else assert.deepEqual(Array.from(result),[0,0]);
 }
});

test('Quill keeps his launch reservation, position and shutter travel across a docked save',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',port:'Bellwether Mine',quillAgreed:true,mission:{source:'story',index:5,step:5,n:0,wagerRevision:1,system:'Dublin'}});
  mountViewer=()=>{};spawnLocal();mode='station';stationPage('bellWindow-berth');
  let mine=bellPort(),q=bellShip('quill');const b=berthFrame(mine),start=q.pos.slice();
  updatePortDeparture(.05);updatePortDeparture(shutterTravelTime*.45);
  const opening=shutterOpening(mine),age=q.npcPort.age,position=q.pos.slice();
  const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);save();startPilot('classic');
  mine=bellPort();q=bellShip('quill');const restored=shutterOpening(mine);
  if(dist(position,q.pos)>1e-7||Math.abs(age-q.npcPort.age)>1e-7)throw Error('Freight launch restarted');
  launch();const waiting=!!flight.portRequest&&!flight.sequence;
  for(let i=0;i<250&&mode==='station';i++)updatePortDeparture(.05);
  if(!flight.sequence)throw Error('Pilot never received clearance');
  for(let i=0;i<250&&mode==='approach';i++)approachFrame(.05);
  q=bellShip('quill');`);
 assert.ok(run("opening>.1&&opening<.9&&Math.abs(opening-restored)<1e-7&&dist(start,b.inside)<1e-7&&waiting"));
 assert.ok(run("mode==='flight'&&bellLeg()==='convoy'&&q.health===950&&!q.npcPort&&dist(q.pos,flight.pos)>100&&world.filter(e=>e.bellRole==='quill').length===1"));
});

test('the Bellwether ore frames lead the pilot through open space before the Directorate demands Quill',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',port:null,mission:{source:'story',index:5,wagerRevision:1,step:3,n:0,system:'Dublin'}});spawnLocal();enterFlight();const s=bellState();
 const frames=world.filter(e=>e.oreFrame!==undefined);for(const f of frames){flight.pos=V.add(f.pos,V.mul(f.gateAxis,50));updateBell(.1,V.sub(f.pos,V.mul(f.gateAxis,50)))};`);
 assert.equal(run("frames.length===5&&frames.every(e=>!e.mate&&e.kind==='waypoint')&&!transit"),true);
 assert.equal(run('s.phase'),'lamp');
 run("flight.pos=bellLamp.slice();updateBell(.1);flight.pos=V.add(bellPosition,[0,0,2500]);updateBell(1)");
 assert.equal(run("s.phase==='challenge'&&bellFoes().length===6&&bellFoes().every(e=>!isHostile(e))"),true);
 run("const gunboat=bellFoes().find(e=>e.gunboat);hurt(gunboat,30,30,'plasma',true)");
 assert.equal(run("s.phase==='battle'&&isHostile(gunboat)&&gunboat.shield<42"),true);
});

test('Hollis plots both approaches to the same mine and a pilot can skip the broken coils',()=>{
 for(const route of ['survey','outer']){
  const run=loadWagerHeat();
  run(`p.mission.wagerRevision=4;s.phase='won';dockAt(laneRoutePort('Battleship Wager'));
   while(wagerLines('winner')[p.mission.wagerLine]!=='fix')wagerRoomAction('next');`);
  if(route==='outer')run("wagerRoomAction('chartRoute')");
  run(`while(wagerRoom())wagerRoomAction('next');startPilot('classic');launch();finishApproach();
   const wager=laneRoutePort('Battleship Wager'),mine=bellPort(),fix=world.find(e=>e.oreEntry);
   const spars=world.filter(e=>e.sparIndex!==undefined);
   const miles=dist(wager.pos,mine.pos),fixDistance=dist(wager.pos,fix.pos);
   const loggedFixes=p.notebook[hollisChartKey].oreChart,goal=bellObjective();`);
  assert.equal(run('p.oreApproach'),route);
  assert.ok(run('miles>13575&&miles<13590&&fixDistance>5830&&fixDistance<5840&&spars.length===3'));
  assert.ok(run("new Set(spars.map(e=>e.yaw)).size===3&&spars.every(e=>navigationFrameMesh(e)===Landmarks.brokenOreCoil())"));
  assert.ok(run(`spars.every(e=>{
   const basis=V.basis(e.yaw,e.pitch,e.roll);
   const ray=a=>transitFrameContact(e,mountToWorld([Math.sin(a)*1.87,Math.cos(a)*1.87,-3],e.pos,basis,e.scale),basis[2],e.scale*6);
   return !!ray(Math.PI)&&!ray(7*Math.PI/16);
  })`));
  assert.ok(run('dist(loggedFixes[3],mine.pos)<.001&&dist(loggedFixes[0],goal.pos)<.001&&bellFoes().every(e=>!sensorVisible(e)&&!isHostile(e))'));
  run("updateBell(2.1);for(const e of bellFoes())moveBell(e,0)");
  assert.ok(run("bellFoes().length===5&&bellFoes().every(e=>sensorVisible(e)&&!isHostile(e))"));
  if(route==='survey'){
   run("flight.pos=V.add(mine.pos,[0,0,6020]);updateBell(.1);const outside=bellState().phase;flight.pos=V.add(mine.pos,[0,0,5999]);updateBell(.1)");
   assert.ok(run("outside==='start'&&bellState().phase==='challenge'&&world.filter(e=>e.bellRole?.startsWith('mine')).length===4"));
  }else assert.ok(run("goal.oreFrame===0&&world.filter(e=>e.oreFrame!==undefined).length===5"));
 }
});
test('the ore survey fix hands Go To to the mine and combat waits for the recorded response across reload',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',port:null,bellSurvey:true,oreApproach:'survey',mission:{source:'story',index:5,step:3,wagerRevision:4,n:0,system:'Dublin'}});
  const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
  spawnLocal();enterFlight();const fix=bellObjective(),mine=bellPort();
  maneuver('goto',fix);flight.pos=V.add(fix.pos,[154,0,0]);updateBell(.1);
  const outside=bellState().phase;flight.pos=V.add(fix.pos,[-154,0,0]);updateBell(.1,V.add(fix.pos,[154,0,0]));
  const handover=bellState().phase==='approach'&&flight.auto===bellObjective().id;
  flight.pos=V.add(mine.pos,[0,0,5999]);updateBell(.1);
  const gunboat=bellShip('battle-gun');hurt(gunboat,1e5);const held=bellState().phase==='challenge'&&!gunboat.dead;
  // Allow a long real recording to finish while the simulated radio clock advances.
  let talking=false;AudioDeck.isSpeaking=()=>talking;
  const tick=()=>{updateRadio(1);updateBell(1)};
  for(let i=0;i<100&&bellState().onAir!=='refuseBoarding';i++)tick();
  talking=true;for(let i=0;i<50;i++)tick();
  const waiting=bellState().phase==='challenge'&&bellState().onAir==='refuseBoarding';save();radio=null;startPilot('classic');tick();
  const resumed=radio.line===bellTalk.refuseBoarding[1];talking=false;
  for(let i=0;i<30&&bellState().phase!=='battle';i++)tick();
  hurt(bellShip('battle-gun'),1e5);const guard=bellShip('battle-gun'),guarded=guard.health===guard.maxHealth*.9;
  for(let i=0;i<100&&!bellState().weaponsFree;i++)tick();
  hurt(bellShip('battle-gun'),1e5);const released=bellShip('battle-gun')===undefined;
  const recorder=bellState().recorder;p.bots=0;p.mounts=[null];hurt(bellPort(),1e5);const lost=mode==='dead'&&page==='loss';
  startPilot('classic');const persisted=mode==='dead'&&ui.innerHTML.includes('Retry from the mine');AudioDeck.unlock=()=>{};doAction('respawn');
  const retry=mode==='flight'&&bellState().phase==='challenge'&&dist(flight.pos,recorder.pos)<.01&&p.bots===recorder.stores.bots&&bellFoes().length===5&&p.kills===recorder.gear.kills;

 `);
 assert.ok(run("outside==='start'&&handover&&held&&waiting&&resumed&&guarded&&released&&lost&&persisted&&retry"));
});

test('the surviving mine watch regroups, holds for twenty seconds and takes separate berths across reloads',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',port:null,bellSurvey:true,mission:{source:'story',index:5,step:3,wagerRevision:4,n:0,system:'Dublin'}});
  const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
  spawnLocal();enterFlight();flight.pos=V.add(bellPosition,[0,0,5900]);updateBell(.1);
  bellState().weaponsFree=true;setBellPhase('battle');hurt(bellShip('mine1'),1e5);
  for(const e of bellFoes())hurt(e,1e5);updateBell(.1);updateBell(2.1);
  const w=()=>p.mission.mineWatch,crew=()=>world.filter(e=>e.mineWatchSlot!=null&&!e.dead&&!e.docked);
  const started=w().phase==='orders'&&crew().length===3&&crew().every(isFriendly)&&isFriendly(bellPort());
  const tick=()=>{worldClock+=.05;updateMineWatch(.05)};
  for(let i=0;i<58;i++)tick();const order=w().phase==='orders';
  for(let i=0;i<1800&&w().phase!=='hold';i++)tick();
  const slots=crew().map(e=>Math.round(dist(e.pos,bellPosition))),assembled=w().phase==='hold'&&slots.every(n=>n>=990&&n<1040);
  for(let i=0;i<118;i++)tick();const before=w().age;save();startPilot('classic');
  const wait=w().phase==='hold'&&w().age===before;
  for(let i=0;i<270;i++)tick();const held=w().phase==='hold'&&crew().every(e=>!e.npcPort);
  for(let i=0;i<450&&crew().every(e=>e.npcPort?.phase!=='approach');i++)tick();
  const list=()=>crew().map(e=>[e.mineWatchSlot,e.npcPort?.phase,e.npcPort?.age,e.pos.slice()]).sort((a,b)=>a[0]-b[0]);
  const approach=list();save();startPilot('classic');
  const resumed=JSON.stringify(approach)===JSON.stringify(list());
  let occupied=0;
  for(let i=0;i<9000&&w().phase!=='landed';i++){tick();occupied=Math.max(occupied,crew().filter(e=>e.npcPort?.phase==='approach').length)}
  const landed=w().phase==='landed'&&w().members.every(m=>m.landed)&&!crew().length;
  save();startPilot('classic');const absent=crew().length===0;
  mountViewer=()=>{};notebookGroup='station';notebookChoice=hollisChartKey;openPage('notebook');
  const names=ui.innerHTML.includes('Bea North · Lost at Bellwether')&&ui.innerHTML.includes('Tavi Moss · Back aboard');`);
 for(const check of ['started','order','assembled','wait','held','resumed','occupied===1','landed','absent','names'])assert.ok(run(check),check);
});

test('Krell keeps a deferred berth open and remembers the three homecoming visits across saves',()=>{
 const run=game(true);
 run(`mountViewer=()=>{};const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{system:'Leeds',port:'Leeds',chapter:6,rank:12});spawnLocal();stationPage('concourse');
 showKrellRoom();krellRoomAction('next');krellRoomAction('next');krellRoomAction('later');stationPage('outfit')`);
 assert.equal(run('lastPortTab'),'outfit');assert.equal(run('p.mission'),null);
 run("startPilot('classic');stationPage('krell')");assert.match(run('ui.innerHTML'),/freight lift/);
 run("krellRoomAction('later');stationPage('krell');krellRoomAction('sign');krellRoomAction('next');krellRoomAction('call')");
 assert.equal(run('p.tobinPromise'),'call');
 run(`p.chapter=7;p.metHasumi=true;p.krellQuestion='debt';p.krellWire='ink';p.mission=null;stationPage('bar');showKrellRoom(true);krellRoomAction('next');save();startPilot('classic');showKrellRoom(true)`);
 assert.match(run('ui.innerHTML'),/brought a cup/);
 run("krellRoomAction('next');krellRoomAction('next')");assert.equal(run('krellVisit()'),null);
 run(`function visit(system,port){p.system=system;p.port=port;spawnLocal();stationPage('bar');if(!ui.innerHTML.includes('dock:krellVisit'))throw Error('Visit missing from bar');showKrellRoom(true)}
 visit('Tau-23','Cali Base')`);assert.match(run('ui.innerHTML'),/kept the tug pilots fed/);
 run("for(let i=0;i<3;i++)krellRoomAction('next');visit('Tau-29','Shinkaku Station');krellRoomAction('next')");assert.match(run('ui.innerHTML'),/handwriting/);
 run("krellRoomAction('next');krellRoomAction('next');visit('Tau-23','Cali Base')");assert.match(run('ui.innerHTML'),/kitchen window/);
 run("krellRoomAction('next');krellRoomAction('next');save();startPilot('classic')");assert.equal(run('krellVisit()'),null);
});
test('existing Chapter Seven saves retain kill credit, escort hull and agreed pay',()=>{
 for(const old of [0,1,2]){
  const run=game(true);run(`let oldPilot=newPilot('classic');Object.assign(oldPilot,{chapter:6,system:'Tau-23',port:null,mission:{source:'story',index:6,system:'Tau-23',step:${old},n:2,escortState:{health:51}}});
  let saved=JSON.stringify(oldPilot);localStorage.getItem=()=>saved;localStorage.setItem=(k,v)=>saved=v;startPilot('classic');`);
  assert.equal(run('p.mission.step'),[5,6,7][old]);assert.equal(run('p.mission.legacyReward'),12000);
  if(old===0){assert.equal(run('p.system'),'Tau-29');assert.equal(run("expeditionHostiles().filter(q=>q.expeditionRole.startsWith('outerWing')).length"),4)}
  if(old===1)assert.equal(run("expeditionShip('quill').health"),323);
  run("save();startPilot('classic')");assert.equal(run('p.mission.step'),[5,6,7][old]);
 }
});
test('Shear torpedoes deal damage once after reload and a lost tug stays lost after a convoy retry',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:6,system:'Tau-29',port:null,mission:{source:'story',index:6,system:'Tau-29',step:5,n:0,krellRevision:1}});
 spawnLocal();enterFlight();krellPhase('fleet',krellFleetFix);let state=expeditionState();state.age=6;shearBroadside(state,.2);save();startPilot('classic');state=expeditionState();`);
 assert.equal(run('Object.keys(state.salvo).length'),5);
 run("shearBroadside(state,20);let health=expeditionShip('sundial').health;shearBroadside(state,20)");
 assert.ok(run('health')<1550);assert.equal(run("expeditionShip('sundial').health===health"),true);
 run("p.system='Leeds';p.mission.system=p.system;p.mission.step=1;spawnLocal();krellPhase('blockade',krellPortal().pos);updateKrellFlight(9);hurt(expeditionShip('tug1'),9999);hurt(expeditionShip('quill'),9999);save();startPilot('classic')");
 assert.equal(run("!!expeditionShip('tug1')"),false);assert.equal(run("expeditionShip('quill').health"),950);assert.equal(run('expeditionState().phase'),'blockade');
});
test('Hasumi dispatch opens after independent earnings and survives spending them',()=>{
 const run=game();run("p=newPilot('classic');Object.assign(p,{chapter:7,rank:13,metHasumi:true});p.hasumiWorth=pilotWorth();startMission('story',7)");
 assert.equal(run('waitingForHasumi()'),true);assert.equal(run('p.mission'),null);run('p.credits+=14000');
 assert.equal(run('waitingForHasumi()'),false);run('p.credits=0');assert.equal(run('pilotRank()'),14);
});
test('the night watch can be rescued by tractor and each pod survives reload independently',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:7,system:'Honshu',port:null,yardPromise:'roll',mission:{source:'story',index:7,step:2,n:0,system:'Honshu',yardRevision:1}});
 spawnLocal();enterFlight();expeditionPhase('watch');let receiver=yardObjective();flight.pos=V.add(receiver.pos,[900,0,0]);`);
 assert.equal(run('signalYardWatch(receiver)'),false);
 run(`flight.pos=receiver.pos.slice();focusId=receiver.id;scanTarget();hurt(yardShip('battery0'),9999);updateYardFlight(.2);
 let pod=world.find(e=>e.yardPatient==='Masu');flight.pos=pod.pos.slice();focusId=pod.id;collect(true);collect(true);
 let remaining=p.mission.yardPatients[1];updateYardPods(3,false);let before=remaining.pos.slice(),air=remaining.oxygen;save();startPilot('classic');`);
 assert.equal(run('p.mission.step'),2);assert.equal(run("yardRollCall()"),'masuSafe');
 assert.equal(run("world.filter(e=>e.yardPatient&&!e.dead).length"),1);
 assert.equal(run("dist(world.find(e=>e.yardPatient==='Iri').pos,before)"),0);
 run("updateYardPods(air+1,false);save();startPilot('classic')");
 assert.equal(run("world.filter(e=>e.yardPatient&&!e.dead).length"),0);assert.equal(run("yardRollCall()"),'masuSafe');
 assert.ok(run("yardLines('hold').includes('rememberRoll')&&yardLines('hold').includes('masuSafe')"));
});
test('original shipyard saves keep battery credit, escort credit and convoy damage',()=>{
 for(const old of [0,1,2]){
  const run=game(true);run(`let oldPilot=newPilot('classic');Object.assign(oldPilot,{chapter:7,system:'Honshu',port:null,mission:{source:'story',index:7,step:${old},system:'Honshu',n:1,escortState:{health:75}}});
  let saved=JSON.stringify(oldPilot);localStorage.getItem=()=>saved;localStorage.setItem=(k,v)=>saved=v;startPilot('classic');save();startPilot('classic');`);
  assert.equal(run('expeditionState().phase'),['assault','board','escort'][old]);
  if(old===0)assert.equal(run('expeditionHostiles().filter(e=>e.yardBattery).length'),1);
  if(old===1)assert.equal(run('expeditionHostiles().length'),5);
  if(old===2)assert.equal(run("yardShip('heron').health"),660);
 }
});
test('Sumi remembers the workers after the mission and recognizes an archived punch on a later visit',()=>{
 const run=game(true);run(`mountViewer=()=>{};const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{system:'Chugoku',port:'Kyoto Base',chapter:8,rank:15,heronSecured:true,yardRescued:['Iri'],mission:{source:'job',index:0,step:0,system:'Chugoku',def:{title:'Freight',steps:[{kind:'dock'}]}}});
 spawnLocal();stationPage('yardVisit');advanceYardVisit();save();startPilot('classic');stationPage('yardVisit');`);
 assert.match(run('ui.innerHTML'),/Iri brought/);run("for(let i=0;i<5;i++)advanceYardVisit()");
 assert.equal(run('yardVisit()'),null);assert.equal(run('p.mission.def.title'),'Freight');
 run("p.artifacts={'quiet-landing-shore-punch':{system:'Honshu'}};stationPage('yardVisit');advanceYardVisit()");
 assert.match(run('ui.innerHTML'),/the clinic/);run('advanceYardVisit();advanceYardVisit()');assert.equal(run('yardVisit()'),null);
});
test('Onda requires independent earnings and a physical return to Brass Spire',()=>{
 const run=game();run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:8,rank:15,heronSecured:true,system:'Honshu',port:'Yukawa Shipyard'});p.yardWorth=pilotWorth();spawnLocal();startMission('story',8)`);
 assert.equal(run('waitingForOnda()'),true);run("p.credits+=18000;startMission('story',8)");
 assert.equal(run('p.rank'),16);assert.equal(run('p.mission'),null);assert.equal(run('routeEnd'),'Chugoku');
 run("arrive('Chugoku');dockAt(yardPort());startMission('story',8);while(!p.mission){const key=archLines('map')[p.archBookmark||0];archRoomAction(key==='offer'?'sign':'next')}");
 assert.equal(run('p.mission.index'),8);assert.equal(run('p.ondaCourse'),undefined);
});
test('shipyard retries retain rescued workers and lost wingmates and blend the release camera',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:7,system:'Honshu',port:null,mission:{source:'story',index:7,system:'Honshu',step:2,n:0,yardRevision:1}});
 spawnLocal();enterFlight();yardCheckpoint('assault');openYardPods();const worker=world.find(e=>e.yardPatient==='Iri');flight.pos=worker.pos.slice();interact(worker);
 hurt(yardShip('serpent1'),9999);hurt(yardShip('heron'),9999);save();startPilot('classic');`);
 assert.equal(run("yardRollCall()"),'iriSafe');assert.equal(run("!!yardShip('serpent1')"),false);assert.equal(run("yardShip('heron').health"),1320);
 run(`yardCheckpoint('release');const originCamera=chaseCam(0);let initialShot=heronCamera(originCamera);expeditionState().age=4;let fullShot=heronCamera(originCamera);renderer.cam=fullShot;leaveFlightBroadcast();`);
 assert.equal(run('dist(originCamera.eye,initialShot.eye)'),0);assert.ok(run('dist(fullShot.eye,originCamera.eye)')>50);
 assert.equal(run('heronCameraActive()'),false);assert.ok(run('!!flight.broadcastReturn'));
});
test('older Arch charts retain solid rock and an open vertical service bore',()=>{
 const run=game();run("delete p.retreatSurvey;p.system='Tohoku';spawnLocal();const port=archPort(),bottom=V.add(port.pos,[0,-720,archBoreZ]),up=[0,1,0]");
 assert.equal(run('entityRayHit(bottom,up,port)'),null);
 assert.ok(Math.abs(run('entityRayHit(V.add(bottom,[100,0,0]),up,port)')-110)<.001);
 assert.ok(Math.abs(run("entityRayHit(V.add(port.pos,[0,-390,archBoreZ]),[1,0,0],port)")-78)<.001);
 run('flight.pos=V.add(port.pos,[74,-390,archBoreZ]);flight.vel=[22,0,0];collideArchRock(port)');
 assert.ok(run('flight.pos[0]-port.pos[0]')<74);assert.ok(run('flight.vel[0]')<0);
 run('flight.pos=V.add(port.pos,[0,-390,archBoreZ]);const before=flight.pos.slice();collideArchRock(port)');
 assert.equal(run('dist(before,flight.pos)'),0);
});
test('gallery clearance requires the four individual feeds and retains damage, wing losses and credits across reload',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',port:null,mission:{source:'story',index:8,system:'Tohoku',step:2,n:0,archRevision:1}});spawnLocal();enterFlight();archPhase('siege');
 let west=expeditionShip('feed0'),east=expeditionShip('feed1');if(archActors('gunboat').length!==2||archActors('guard').length!==9||!expeditionShip('cruiser'))throw Error('Missing gallery defenses');hurt(west,9999);hurt(east,140);let health=east.health;hurt(expeditionShip('first1'),9999);
 p.rep['Kusari Naval Forces']=-90;save();startPilot('classic');`);
 assert.equal(run("expeditionShip('feed1').health"),run('health'));assert.equal(run("!!expeditionShip('feed0')"),false);
 assert.equal(run('checkDocking(archPort())'),false);assert.equal(run("!!expeditionShip('first1')"),false);
 run("hurt(expeditionShip('onda'),9999);let afterRetry=p.kills;for(const e of archActors('feed'))hurt(e,9999);updateArchFlight(.1)");
 assert.equal(run('p.kills-afterRetry'),3);assert.equal(run('expeditionState().phase'),'berth');
 assert.equal(run('p.mission.galleryOpen'),true);assert.equal(run('checkDocking(archPort())'),true);
});
test('former Arch contract saves retain patrol kills, generator kills and unlocked boarding',()=>{
 for(const old of [0,1,2]){
  const run=game(true);run(`let pilot=newPilot('classic');Object.assign(pilot,{chapter:8,system:'Tohoku',port:null,mission:{source:'story',index:8,step:${old},n:2,system:'Tohoku'}});
  let storage=JSON.stringify(pilot);localStorage.getItem=()=>storage;localStorage.setItem=(k,v)=>storage=v;startPilot('classic');save();startPilot('classic')`);
  assert.equal(run('expeditionState().phase'),['patrol','siege','berth'][old]);
  if(old===0)assert.equal(run("archActors('advance').length"),6);
  else assert.equal(run("archActors('feed').length"),old===1?2:0);
  assert.equal(run('p.mission.legacyReward'),15000);assert.equal(run('currentDef().reward'),0);
 }
});
test('returning with the Folio preserves the conversation about the Isar and Sumi remembers Onda',()=>{
 const run=game();run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:8,heronSecured:true,ondaFell:true,archFolio:true,system:'Chugoku',port:null,
 mission:{source:'story',index:8,system:'Chugoku',step:5,archRevision:1,n:0}});spawnLocal();enterFlight();archPhase('berth');p.mission.expeditionCalls=['isar','witness','back'];dockAt(yardPort());showArchRoom()`);
 assert.equal(run('archRoom()'),'home');assert.match(run('ui.innerHTML'),/ordered the attack/);
 run("archRoomAction('next')");assert.match(run('ui.innerHTML'),/those windows/);
 assert.equal(run("yardVisitKeys().includes('afterPeg')"),true);
});
test('Silver Spire sells the relief wing hull and strike torpedo, with matching exterior hardpoints',()=>{
 const run=game();run("p.system='Tohoku';p.port='Ryuku Base';spawnLocal();let hull=U.ships.find(s=>s.name==='Lintel'),launcher=U.secondaries.find(s=>s.name==='Keystone');");
 assert.equal(run("dealerStock('ship').includes(U.ships.indexOf(hull))"),true);assert.equal(run("dealerStock('launcher').includes(U.secondaries.indexOf(launcher))"),true);
 assert.equal(run('Models.ship(hull.model).hardpoints.length'),run('hull.mounts'));assert.equal(run('launcher.kind'),'torpedo');
});
test('a shaft course reload restores its current waypoint and preserves manual flight when disengaged',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',port:null,mission:{source:'story',index:8,system:'Tohoku',step:2,archRevision:1,n:0}});
 spawnLocal();enterFlight();archPhase('siege');steerArchApproach();flight.pos=archRouteFix(0).pos.slice();updateArchFlight(.1);save();startPilot('classic');`);
 assert.equal(run('expeditionState().boreLeg'),1);assert.equal(run('getE(flight.auto)?.name'),'Service bore entrance');
 run('manualFlight();save();startPilot("classic")');assert.equal(run('!!flight.auto'),false);
});
test('the night shift remembers which account Rook gave, including after an interrupted punch visit',()=>{
 const run=game();run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:8,system:'Chugoku',port:'Kyoto Base',heronSecured:true,yardBenchVisited:true,artifacts:{'quiet-landing-shore-punch':{}}});
 stationPage('yardVisit');advanceYardVisit();p.ondaAccount='hearing';p.ondaFell=true;stationPage('yardVisit')`);
 assert.equal(run('yardVisit()'),'punch');run('advanceYardVisit();advanceYardVisit()');assert.equal(run('yardVisit()'),'wake');
 run("stationPage('yardVisit');advanceYardVisit()");assert.match(run('ui.innerHTML'),/photograph/);run('advanceYardVisit();advanceYardVisit();advanceYardVisit()');assert.equal(run('yardVisit()'),null);
});
test('the Keystone reaches a stationary target at the displayed lock range',()=>{
 const run=game();run(`world=[];p.secondary=U.secondaries.findIndex(s=>s.name==='Keystone');p.missiles=2;flight.pos=[0,0,0];flight.yaw=flight.pitch=0;flight.direction=V.basis(0,0);
 const targetShip=makeEnemy([0,0,launcherLockRange]);targetShip.shield=0;targetShip.health=targetShip.maxHealth=500;focusId=targetShip.id;
 if(missileReadiness(targetShip)!=='MISSILE READY')throw Error('No lock');secondary();const torpedo=bolts.at(-1);for(let i=0;i<600&&torpedo.age<torpedo.ttl;i++)updateProjectile(torpedo,1/60);`);
 assert.equal(run('p.missiles'),1);assert.equal(run('targetShip.health'),252);
});

test('the Arch dispatch preserves the physical rendezvous when the pilot docks off course',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:8,system:'Honshu',port:'Yukawa Shipyard',
 mission:{source:'story',index:8,system:'Chugoku',step:1,n:0,archRevision:1}});spawnLocal()`);
 assert.doesNotMatch(run('dispatchBody()'),/Charter to mission system/);
 run("AudioDeck.unlock=()=>{};doAction('transfer')");assert.equal(run('p.system'),'Honshu');
 run("p.mission={source:'story',index:10,system:'Alaska',step:0,n:0}");
 assert.match(run('dispatchBody()'),/Charter to mission system/);
});

test('Directorate freight inspection requires Marta, and both ships must reach the departure gate',()=>{
 const run=game();
 run(`p.slot='classic';p.chapter=9;p.system='New Berlin';
 p.mission={source:'story',index:9,step:5,n:0,system:p.system,kesselRevision:1};
 spawnLocal();kesselPhase('inspect');let inspection=kesselObjective(),marta=expeditionShip('marta');
 flight.pos=inspection.pos.slice();marta.pos=V.add(flight.pos,[2000,0,0]);updateKesselFlight(20)`);
 assert.equal(run('expeditionState().phase'),'inspect');
 assert.equal(run("npcWeaponMounts(marta).filter(m=>m.turret).map(m=>U.guns[m.index].name).join(',')"),'Pilot Light,Pilot Light');
 run('marta.pos=flight.pos.slice();updateKesselFlight(19)');
 assert.equal(run('expeditionState().phase'),'lane');
 run("kesselPhase('open');let portal=kesselPortal();flight.pos=portal.pos.slice()");
 assert.equal(run('holdExpedition(portal)'),true);
 run('marta.pos=flight.pos.slice()');assert.equal(run('holdExpedition(portal)'),false);
 assert.equal(run("holdExpedition(laneRoutePort('New Berlin'))"),true);
});

test('yard mines, surviving battleships, and Anja’s rearguard survive a flight save',()=>{
 const run=game();
 run(`p.slot='classic';p.chapter=9;p.system='Frankfurt';p.mission={source:'story',index:9,step:10,n:0,system:p.system,kesselRevision:1};
 spawnLocal();kesselPhase('attack');let mine=world.find(e=>e.kesselMine);flight.pos=kesselYard.slice();explodeHazard(mine);
 hurt(expeditionShip('prototype0'),1e6);expeditionShip('prototype1').health=1720;expeditionState().onTarget=209;updateKesselFlight(2);
 snapshotExpedition();p=JSON.parse(JSON.stringify(p));spawnLocal(true)`);
 assert.equal(run('p.kesselShipsDestroyed'),1);assert.equal(run('p.kesselRearguard'),true);
 assert.equal(run('expeditionState().phase'),'outbound');
 assert.equal(run('world.filter(e=>e.kesselMine&&!e.dead).length'),111);
 assert.equal(run('world.some(e=>e.kesselMine===mine.kesselMine)'),false);
 assert.equal(run("kesselTargets('prototype').length"),2);
 assert.equal(run("expeditionShip('prototype1').health"),1720);
 assert.equal(run("kesselRoomLines('deck').includes('remaining')"),true);
});

test('Eisenmark keeps interrupted calls, remembers consent and files a recovered passenger list',()=>{
 const run=game();run("mountViewer=()=>{}");
 run(`p.slot='classic';p.chapter=9;p.system='New Berlin';p.port='New Berlin';mode='station';
 p.mission={source:'story',index:9,step:4,n:0,system:p.system,kesselRevision:1,kesselOnAir:'border',expeditionCalls:['house']};
 AudioDeck.isSpeaking=()=>true;radio={line:kesselFlightTalk.border[1]};rememberKesselCalls()`);
 assert.equal(run("kesselLines('scales').slice(0,3).join(',')"),'radio/border,radio/house,scale');
 run("p.mission.kesselLine='read';lastPortTab='kessel';kesselRoomAction('stop');");
 assert.equal(run('p.kesselReading'),'stop');assert.equal(run('p.mission.kesselLine'),'stop');
 run("p.mission=null;p.chapter=10;p.artifacts={'veil-war-counterfoil':true};showKesselVisit()");
 assert.equal(run('kesselVisitKeys()[0]'),'saw');
 run("while(kesselVisit()==='letter')advanceKesselVisit()");
 assert.equal(run('kesselVisit()'),null);run('p.cargo[warClaim.name]=1;showKesselVisit()');
 assert.equal(run('kesselVisit()'),'claim');
 run("while(kesselVisit()==='claim')advanceKesselVisit()");
 assert.equal(run('p.kesselClaimFiled&&p.kesselLetterRead'),true);assert.equal(run('kesselVisit()'),null);
});

test('drive exhaust follows each live nozzle, opens the Lintel cuffs under power and leaves a dead drive dark',()=>{
 const run=game();run(`const pos=[4,5,6],basis=V.basis(.47,-.28,.1),index=44,model=Models.ship(index),calls=[];
 const render={cam:{eye:[8,10,-40]},project:()=>({x:.5,y:.5,z:45}),gl:{},jets:[],cache:new Map(),glow(){},
 mesh(k,build,at,scale,orient){if(!this.cache.has(k))this.cache.set(k,{m:build()});if(k==='engine-petal-cuff')calls.push({at,scale})}};
 const exhaust=power=>{calls.length=0;render.jets=[];drawShip(index,pos,2.25,basis,null,power,render);return render.jets};
 const idle=exhaust(.3).map(j=>j.length),nozzle=calls[0].at.slice(),power=exhaust(2.8);`);
 assert.equal(run('power.length'),2);assert.equal(run('calls.length'),2);
 assert.ok(run('power.every((j,i)=>j.length>idle[i]*2&&V.dot(j.axis,basis[2])<-.9999)'));
 assert.ok(run('dist(nozzle,calls[0].at)>.09'));
 assert.ok(run('power.every((j,i)=>{const a=model.exhaust[i];return dist(j.origin,mountToWorld([a.x,a.y,a.z],pos,basis,2.25))<1e-8})'));
 run("render.jets=[];drawShip(44,pos,2.25,basis,null,1,render,true)");assert.equal(run('render.jets.length'),1);
 assert.equal(run('exhaust(0).length'),0);assert.equal(run('model.hardpoints.length'),4);
 assert.ok(run('model.exhaust.every(s=>s.cuff>0&&s.fuel.length===3)'));
});

test('the Veil scout leaves only on Hasumi’s approach and carries battle damage across the hole',()=>{
 const run=game();run(`p=newPilot('classic');p.chapter=9;p.system='Chugoku';p.port=null;
 p.mission={source:'story',index:9,kesselRevision:2,step:1,n:0,system:p.system};spawnLocal();enterFlight();
 const st=expeditionState(),r=st.veilDeparture,hole=kesselPortal(),lead=expeditionShip('hasumi'),scout=expeditionShip('serpent0');
 p.rep['Kruger Minerals']=-65;p.rep['Hogosha']=30;updateKesselFlight(.1);
 flight.pos=hole.pos.slice();lead.pos=V.add(hole.pos,[2050,0,0]);r.formed=true;
 updateKesselFlight(.1);holdExpedition(hole);`);
 assert.equal(run('expeditionShips().length'),7);assert.equal(run('r.breakaway'),undefined);assert.equal(run('r.waiting'),true);
 assert.equal(run("p.rep['Kruger Minerals']===0&&p.rep['Hogosha']===30"),true);
 run("manualFlight();lead.pos=V.add(hole.pos,[1990,0,0]);updateKesselFlight(.1)");
 assert.equal(run('r.waiting'),undefined);assert.ok(run('r.breakaway>=0'));assert.equal(run('expeditionCrossing(hole)'),false);
 run("for(const ship of expeditionShips())hurt(ship,99999,99999,'beam',false);scout.shield=27;scout.pos=veilSounding.slice();moveVeilDeparture(scout,st,.1);scout.pos=hole.pos.slice();moveVeilDeparture(scout,st,.1)");
 assert.equal(run('lead.health'),258);assert.equal(run('expeditionShip("serpent2").health'),387);
 assert.equal(run('r.scoutAcross.health'),255);assert.equal(run('r.scoutAcross.shield'),27);
 run("let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');buildKesselFlight()");
 assert.equal(run("!!expeditionShip('serpent0')"),false);
 run("const saved=expeditionState();rememberVeilWing(saved);saved.veilDeparture.heard.push('veilClear');updateKesselFlight(.01)");
 assert.equal(run('expeditionCrossing(kesselPortal())'),true);assert.equal(run('Object.keys(p.mission.veilCrossing).length'),7);
 run("p.mission.step++;p.system=p.mission.system='Sigma-13';spawnLocal();buildKesselFlight()");
 assert.equal(run("expeditionShip('serpent0').shield"),27);assert.equal(run("expeditionShip('serpent0').health"),255);
});

test('the Veil departure warning and missed slot resume at the saved launch with its original inventory',()=>{
 const run=game();run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=9;p.system='Chugoku';p.port=null;p.reliefLeadLost=true;
 p.mission={source:'story',index:9,kesselRevision:2,step:1,n:0,system:p.system};spawnLocal();enterFlight();updateKesselFlight(.1);
 const st=expeditionState(),r=st.veilDeparture,credits=p.credits;r.formed=true;r.breakaway=59;updateKesselFlight(.5);`);
 assert.equal(run("r.calls.includes('veilReminder')"),false);
 run("updateKesselFlight(.5)");assert.equal(run("r.calls.includes('veilReminder')"),true);
 run("r.breakaway=124;updateKesselFlight(.5)");assert.equal(run("r.calls.includes('veilMissed')"),false);
 run("updateKesselFlight(.5)");assert.equal(run("r.calls.includes('veilMissed')"),true);assert.equal(run("!!r.failed"),false);
 run("r.calls=[];r.heard.push('veilMissed');p.credits+=200;updateKesselFlight(.1);let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic')");
 assert.equal(run("page"),'loss');run("respawn()");assert.equal(run('p.credits'),run('credits'));
 assert.equal(run("expeditionState().veilDeparture.breakaway"),undefined);assert.match(run("expeditionShip('serpent0').name"),/Kaoru/);
});

test('Hasumi waits through a declined offer, independent port visits and a second decision',()=>{
 const run=game();run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:9,rank:17,system:'Chugoku',port:'Kyoto Base',ondaAccount:'hearing',ondaWakeVisited:true,folioCustody:'Kade'});
 p.rep['Rheinland Military']=-80;p.rep['Rheinland Police']=-65;p.rep['Kruger Minerals']=-40;spawnLocal();stationPage('bar');
 const wallet=p.credits,act=kesselRoomAction;const readTo=cue=>{for(let i=0;kesselCurrent('map')!==cue&&i<18;i++)act('next');return kesselCurrent('map')};
 let stored;readStore=()=>JSON.parse(stored);const reload=()=>{stored=JSON.stringify(p);startPilot('classic')};`);
 assert.equal(run("readTo('photo')"),'photo');assert.equal(run("readTo('offer')"),'offer');
 run("act('later');act('next');reload()");assert.equal(run("kesselCurrent('map')"),'number');
 assert.equal(run('lastPortTab'),'kessel');assert.equal(run("p.rep['Rheinland Police']"),-65);
 run("act('next');act('next');stationPage('market');reload()");
 assert.equal(run('lastPortTab'),'concourse');assert.equal(run('!!p.mission'),false);
 run("stationPage('bar')");assert.equal(run("kesselCurrent('map')"),'copiesReady');
 run("readTo('choiceAgain')");assert.match(run('ui.innerHTML'),/data-action="kessel:sign"/);assert.match(run('ui.innerHTML'),/data-action="kessel:later"/);
 run("act('later');readTo('keepBoth');act('next');stationPage('bar');readTo('pencil');reload()");
 assert.equal(run("kesselCurrent('map')"),'pencil');
 run("readTo('choiceAgain');act('sign');reload()");
 assert.equal(run("kesselCurrent('map')"),'passport');assert.equal(run('p.mission.kesselRevision'),2);
 assert.equal(run("p.rep['Rheinland Military']===0&&p.rep['Rheinland Police']===0&&p.rep['Kruger Minerals']===-40"),true);
 assert.equal(run('wallet===p.credits'),true);assert.equal(run('p.folioCustody'),'Kade');
 run("act('next');reload()");assert.equal(run("kesselCurrent('map')"),'address');
 run("readTo('collar');act('next')");assert.equal(run('expeditionLeg()'),'kesselDepart');assert.equal(run('!!p.kesselAtTable'),false);
});

test('the first border offer accepts old bookmarks and preserves a signed legacy briefing',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:9,system:'Chugoku',port:'Kyoto Base',kesselBookmark:'offer'});spawnLocal();stationPage('bar');kesselRoomAction('sign');`);
 assert.equal(run("kesselCurrent('map')"),'passport');assert.equal(run("p.log.filter(s=>s.startsWith('Accepted')).length"),1);
 run("delete p.brassSpireSurvey;p.mission.kesselRevision=1;kesselRoomAction('next')");
 assert.equal(run("kesselCurrent('map')"),'folio');
});

test('older extraction assignments retain their commission, rendezvous and combat progress',()=>{
 const run=game();run("mountViewer=()=>{}");
 for(const [before,after] of [[0,8],[1,10],[2,10],[3,12]]){
  run(`p=newPilot('classic');p.chapter=9;p.system='Frankfurt';p.port=null;p.mission={source:'story',index:9,system:p.system,step:${before},n:2};migrateKesselContract()`);
  assert.equal(run('p.mission.step'),after);assert.equal(run('p.mission.legacyReward'),17000);
  if(before===2)assert.equal(run("expeditionState().lost.join(',')"),'yardGuard0,yardGuard1');
  if(before===3){
   assert.equal(run('step().system'),'Frankfurt');
   run("p.port='Battleship Night Ferry';mode='station';let previousCredits=p.credits;showKesselRoom();while(p.mission)kesselRoomAction('next')");
   assert.equal(run('p.credits-previousCredits'),17000);
  }
 }
});

test('Night Ferry fires across the gun line and prices only its own fighter at the carrier rate',()=>{
 const run=game();run("mountViewer=()=>{}");
 run(`p.slot='classic';p.chapter=9;p.system='Hamburg';p.mission={source:'story',index:9,step:11,n:0,system:p.system,kesselRevision:1};
 spawnLocal();kesselPhase('reveal');let carrier=makeKesselCarrier(),pursuit=expeditionShip('pursuit');
 for(let i=0;i<480;i++){updateKesselFlight(1/60);moveKesselShip(pursuit,1/60)}`);
 assert.equal(run('bolts.some(b=>b.source===carrier.id&&b.victim===pursuit.id)'),true);
 assert.equal(run('bolts.some(b=>b.source===pursuit.id&&b.victim===carrier.id)'),true);
 run("p.port=carrier.name;mode='station';p.rank=22;p.credits=1e6;selectedShip=U.ships.findIndex(h=>h.registry==='Anubis')");
 assert.equal(run('hullListPrice(selectedShip)'),1100);run('purchaseShip()');
 assert.equal(run('p.ship===selectedShip&&p.discountedHull===selectedShip'),true);
 run("p.port='New Berlin'");assert.equal(run('hullAllowance()'),682);assert.ok(run('hullListPrice(p.ship)')>1100);
 assert.equal(run("dealerStock('ship').some(i=>U.ships[i].name==='Bale')"),true);
});


test('carrier reveal clips crossing faces and blends both ends of the broadcast into normal flight',()=>{
 const run=game();
 run(`let clip=SpaceRenderer.prototype.clipFace,tri=[[0,0,-1],[4,0,1],[0,4,1]],zs=tri.map(v=>v[2]);`);
 assert.equal(run('clip(tri,zs,2).length'),0);assert.equal(run('clip(tri,zs,-2).length'),3);
 assert.equal(run('clip(tri,zs,0).filter(v=>v[2]===0).length'),2);
 run(`p.slot='classic';p.chapter=9;p.system='Hamburg';p.mission={source:'story',index:9,step:11,n:0,system:p.system,kesselRevision:1};
 spawnLocal();kesselPhase('reveal');let state=expeditionState(),chase=chaseCam(0);`);
 assert.equal(run('dist(kesselCamera(chase).eye,chase.eye)'),0);
 run('state.age=4');assert.ok(run('dist(kesselCamera(chase).eye,kesselFerry)')<400);
 run('state.age=8');assert.equal(run('dist(kesselCamera(chase).eye,chase.eye)'),0);
});

test('the presidential rescue retains old commissions, cleared defenders, docked prisoners and escort damage',()=>{
 for(const [old,n,berth,next] of [[0,0,null,5],[1,2,null,5],[2,0,null,6],[2,0,'Prison Station Mitchell',7],[3,0,null,8]]){
  const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'Alaska',port:${JSON.stringify(berth)},mission:{source:'story',index:10,step:${old},n:${n},system:'Alaska',escortState:{health:75}}});
   const serialized=JSON.stringify(p);mountViewer=()=>{};localStorage.getItem=()=>serialized;startPilot('classic')`);
  assert.equal(run('p.mission.step'),next);assert.equal(run('p.mission.legacyReward'),19300);
  if(old===1){run("arrive('New York')");assert.equal(run("expeditionShips().filter(e=>e.expeditionRole.startsWith('prototype')).length"),1);assert.equal(run("!!expeditionShip('dish')"),false)}
  if(old===3){assert.equal(run("expeditionShip('kade').health"),450);assert.ok(run('p.iversAboard'))}
 }
});
test('both escorts must reach the inner fold and emerge at its other physical mouth',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',mission:{source:'story',index:10,step:4,n:0,system:'New York',rescueRevision:1}});
 spawnLocal();enterFlight();rescuePhase('open');let mouth=rescuePortal();flight.pos=mouth.pos.slice();expeditionShip('kade').pos=flight.pos.slice();expeditionShip('ward').pos=rescueSites.buffalo.slice();`);
 assert.ok(run('holdExpedition(mouth)'));run("expeditionShip('ward').pos=flight.pos.slice();interact(mouth);while(transit)updateTransit(.2)");
 assert.equal(run('expeditionLeg()'),'rescueFence');assert.ok(run("dist(flight.pos,rescueMouth('shortOut').pos)<210&&dist(flight.pos,rescueMouth('shortIn').pos)>30000"));
});
test('a rescue save retains the exposed gate, spent mines, code progress and surviving station defenses',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',mission:{source:'story',index:10,step:5,n:0,system:'New York',rescueRevision:1}});
 spawnLocal();enterFlight();rescuePhase('scramble','scramble');hurt(expeditionShip('battery1'),1e5);hurt(expeditionShip('dish'),1e5);
 const mine=world.find(e=>e.fenceMine),mineId=mine.fenceMine;explodeHazard(mine);rescuePhase('codes');flight.pos=rescueGateOffset([110,60,70]);
 expeditionShip('kade').pos=rescueSites.muster.slice();updateRescueFlight(50);`);
 assert.equal(run("expeditionState().phase"),'codes');
 run("expeditionShip('kade').pos=flight.pos.slice();updateRescueFlight(14);save();startPilot('classic')");
 assert.equal(run("expeditionState().codeTime"),14);assert.ok(run("!expeditionShip('battery1')&&!!expeditionShip('battery2')&&!expeditionShip('dish')&&!world.some(e=>e.fenceMine===mineId)"));
 run("updateRescueFlight(34)");assert.equal(run("expeditionState().phase"),'open');
});
test('Strider’s sacrifice and the moved carrier survive reload and return visits',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:10,system:'Alaska',campaignPorts:[{name:ferryName,system:'Hamburg',carrier:true,type:'station'}],mission:{source:'story',index:10,step:8,n:0,system:'Alaska',rescueRevision:1,ferryOrigin:'Hamburg'}});
 spawnLocal();enterFlight();const s=expeditionState();s.ramFrom=rescueGateOffset([300,25,-1000]);s.impact=rescueGateOffset([0,60,-425]);rescuePhase('sacrifice');s.age=5;
 moveRescueShip(expeditionShip('strider'),2);save();startPilot('classic');`);
 assert.ok(run("rescueCameraActive()&&rescueCamera(chaseCam(.1)).eye.every(Number.isFinite)"));
 run("updateRescueFlight(7);save();startPilot('classic');updateRescueFlight(4)");
 assert.ok(run("p.striderFell&&!expeditionShip('strider')&&!expeditionShip('block0')&&expeditionState().phase==='open'"));
 run("p.mission.step=9;p.mission.system='New York';arrive('New York');rescuePhase('reveal');save();startPilot('classic')");
 assert.ok(run("laneRoutePort(ferryName)?.carrier&&p.campaignPorts.filter(q=>q.name===ferryName).length===1"));
 run("arrive('Hamburg')");assert.equal(run("!!laneRoutePort(ferryName)"),false);
});
test('the gate prototypes fly the dealer hull and fire its externally mounted Choir beam',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',mission:{source:'story',index:10,step:5,n:0,system:'New York',rescueRevision:1}});
 spawnLocal();enterFlight();rescuePhase('prototypes');const proto=expeditionShip('prototype0'),hull=U.ships[proto.hullIndex],emitter=U.guns[proto.gunIndex];
 const shop=Regions.dealer(sys(),'Buffalo Base');`);
 assert.equal(run('hull.name'),'Morrowglass');assert.equal(run('Models.ship(proto.model).hardpoints.length'),4);
 assert.equal(run('emitter.name'),'Afterimage');assert.ok(run("emitter.beam&&emitter.kind==='nomad'&&shop.guns.includes(proto.gunIndex)&&shop.ships.includes(proto.hullIndex)"));
 run("proto.yaw=0;world=[proto];fireNpcGuns(proto,[0,0,1],null)");
 assert.ok(run("beamShots.some(beam=>beam.source===proto.id&&beam.color===emitter.color)"));
});

const enterLair=`p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Beta',port:null,mission:{source:'story',index:11,step:1,n:0,system:'Omicron Beta',lairRevision:1}});spawnLocal();enterFlight();`;
test('Night Ferry remembers the repair-counter story, a dealer visit and the accepted flight briefing',()=>{
 const run=game(true);run(`mountViewer=()=>{};const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:11,rank:19,system:'New York',port:ferryName});stationFerry(p.system);spawnLocal();stationPage('bar');
 const until=key=>{for(let i=0;i<30&&lairLine('offer')!==key;i++)lairAction('next');return lairLine('offer')};
 const reopen=()=>{startPilot('classic');stationPage('bar')};`);
 assert.equal(run("until('messSignature')"),'messSignature');assert.equal(run('storyBackdrop'),'night-ferry-mess');
 run('reopen()');assert.equal(run("lairLine('offer')"),'messSignature');
 run("until('offer');lairAction('later')");assert.equal(run('lastPortTab'),'outfit');assert.ok(run("!p.mission&&p.port===ferryName"));
 run("reopen()");assert.equal(run("lairLine('offer')"),'messRefit');
 run("until('offer');lairAction('sign');until('messSize');reopen()");assert.equal(run("lairLine('offer')"),'messSize');assert.equal(run('p.mission.step'),0);
 run("until('aboard');lairAction('next');startPilot('classic')");assert.ok(run("p.system==='Omicron Beta'&&p.port===ferryName&&p.mission.step===1&&!p.lairDeferred"));
 run("p.mission=null;p.lairBookmark='source'");assert.equal(run("lairLine('offer')"),'messTerms');
});
test('the closed vent intercepts from both sides and the open shaft admits a ship',()=>{
 const run=game();run(enterLair+`cellPhase('feeds');const down=[0,-1,0],up=[0,1,0];`);
 assert.equal(run('lairSurface(lairOffset([0,300,0]),down,100).distance'),86);
 assert.equal(run('lairSurface(lairOffset([0,184,0]),up,100).distance'),30);
 run("cellPhase('core')");assert.equal(run('lairSurface(lairOffset([0,300,0]),down,350)'),null);
 run('const from=lairOffset([900,-30,0]),to=lairOffset([0,-30,0]);flight.pos=to;flight.vel=[-600,0,0];sweepLairHull(from,to)');
 assert.ok(run('flight.pos[0]>lairCenter[0]+450 && flight.vel.every(Number.isFinite)'));
});
test('charted recovery flight holds the original carrier and wing fixes, cloaks and hands off at the three bearings',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);`+
 enterLair.replace('lairRevision:1','lairRevision:1,lairChart:1')+`
 const tick=dt=>{updateLairFlight(dt);updateRadio(dt)};
 const carrier=laneRoutePort(ferryName),kade=expeditionShip('kade'),ward=expeditionShip('ward'),pos=kade.pos.slice();
 flight.pos=V.add(cellDrop(),[0,110,190]);radio=null;tick(4.99);moveLairShip(kade,1);`);
 assert.equal(run('dist(pos,kade.pos)'),0);assert.equal(run('lairState().plasmaWatch.calls.length'),0);
 assert.ok(run('dist(carrier.pos,cellDrop())<.01&&carrier.pos[1]-lairCenter[1]===9663&&dist(cellPortal().pos,lairCenter)>12000'));
 run('tick(.02);tick(13);moveLairShip(kade,.1)');assert.equal(run('dist(pos,kade.pos)'),0);
 run('tick(1.1);moveLairShip(kade,.5)');assert.ok(run('dist(pos,kade.pos)>1&&carrierDropCameraActive()'));
 run(`for(let i=0;i<100&&lairState().plasmaWatch.foldAt==null;i++)tick(.5);
 tick(2);const fraction=ferryCloakPlane(carrier).fraction,remaining=lairState().timeLeft;save();startPilot('classic')`);
 assert.ok(run('fraction>0&&fraction<1&&Math.abs(ferryCloakPlane(laneRoutePort(ferryName)).fraction-fraction)<1e-6&&remaining===lairState().timeLeft'));
 run('tick(4);flight.pos=lairOffset([0,8501,0]);tick(.1)');assert.ok(run("p.mission.ferryClear&&!laneRoutePort(ferryName)&&!lairState().plasmaWatch.calls.includes('dropEcho')"));
 run("flight.pos=lairOffset([0,8499,0]);tick(.1);flight.pos=lairOffset([0,5999,0]);tick(.1)");
 assert.ok(run("['dropEcho','shadow'].every(k=>lairState().plasmaWatch.calls.includes(k))"));
 run("flight.cruise=true;flight.pos=lairOffset([0,2701,0]);tick(.1)");assert.equal(run('lairState().plasmaWatch.contactAt'),undefined);
 run("flight.pos=lairOffset([0,2699,0]);tick(.1);for(let i=0;i<200&&lairState().phase==='approach';i++)tick(.5)");
 assert.ok(run("!flight.cruise&&lairState().phase==='feeds'&&lairFoes('feed').length===3&&lairState().timeLeft<550"));
});
test('the plasma shell wakes by proximity, calls reserves by sector and restores surviving hardware',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);`+
  enterLair.replace('lairRevision:1','lairRevision:1,lairChart:1')+`
  const guards=()=>expeditionShips().filter(e=>e.plasmaGuard),battery=()=>expeditionShip('shellPlatform6');
  const s=lairState(),r=s.plasmaWatch,first=guards()[0],health=first.health;hurt(first,1e5);
  const field=hazardZones[0];`);
 assert.deepEqual([...run("['U','D','S'].map(key=>guards().filter(e=>e.plasmaGuard===key).length)")],[9,9,12]);
 assert.equal(run("expeditionShips().filter(e=>e.plasmaBattery).length"),12);
 assert.ok(run("first.health===health&&!sensorVisible(first)&&!isHostile(battery())"));
 assert.ok(run("field.r===50000&&passageVisibility(field,lairCenter)===7000&&passageVisibility(field,cellDrop())===3000"));
 run("r.foldAt=0;cellPhase('approach');r.clock=28;r.contactAt=26;r.heard.push('pulse','dropTop');flight.pos=lairOffset([0,4000,0]);updatePlasmaApproach(s,.1)");
 assert.ok(run("s.phase==='approach'&&r.revealAt==null&&!isHostile(battery())"));
 run("flight.pos=lairOffset([0,2600,0]);updatePlasmaApproach(s,1.1);r.clock+=3;guards().forEach(e=>movePlasmaDefense(e,s,.05));");
 assert.ok(run("s.phase==='feeds'&&lairSealActive()&&lairSealActive(true)&&isHostile(battery())&&isHostile(first)&&first.cloak===0"));
 run("const role=first.expeditionRole;hurt(first,1e5);hurt(guards().find(e=>e.plasmaGuard==='U'),1e5);const reinforcement=expeditionShip('shell-U-reserve0-0');");
 assert.ok(run("r.reserves.U===1&&!r.reserves.D&&!r.reserves.S&&reinforcement.plasmaGunboat&&guards().filter(e=>e.plasmaReserve).length===5"));
 run("reinforcement.health-=99;battery().batteryReload=[.25,1.2];battery().batteries=[[1,0,0],[0,0,1]];save();startPilot('classic')");
 assert.ok(run("!expeditionShip(role)&&guards().filter(e=>e.plasmaReserve).length===5&&expeditionShip('shell-U-reserve0-0').health===1551&&battery().batteryReload[1]===1.2&&battery().batteries[0][0]===1"));
 run("lairFoes('feed').forEach(e=>hurt(e,1e5));updateLairFlight(.05);updateLairFlight(5.1)");
 assert.ok(run("lairState().phase==='climb'&&!lairSealActive()&&lairSealActive(true)"));
 run("updateLairFlight(10)");assert.equal(run("lairSealActive(true)"),false);
});
test('the pilot log can play recorded and buffered radio calls after loading an older pilot',()=>{
 const run=game(true);run(`p=newPilot('classic');delete p.transmissions;let played;AudioDeck.unlock=()=>{};AudioDeck.speak=(line,speaker)=>{played=[speaker,line]};
 const [speaker,line]=lairTalk.coreSignal;say(line,speaker,2);say(line,speaker,2);
 const runbook={calls:['coreCount','coreLight'],heard:[]};fileShellCalls(runbook,k=>k==='coreCount');
 openPage('log');const link=ui.innerHTML.includes('Radio recordings');doAction('recorder');const screen=ui.innerHTML;
 doAction('playcomm:1');`);
 assert.ok(run("link&&page==='recorder'&&p.transmissions.length===2&&runbook.calls[0]==='coreLight'&&runbook.filed[0]==='coreCount'&&runbook.heard.length===0"));
 assert.ok(run("screen.includes('Two clicks')&&played[1]===lairTalk.coreCount[1]"));
});
test('surveyed airlocks separate the radiation chamber from its guards and preserve interior saves and retries',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);`+
  enterLair.replace('lairRevision:1','lairRevision:1,lairChart:1')+`
  const tick=(t)=>{for(let i=0;i<Math.ceil(t*10);i++)updateLairFlight(.1)};
  let s=lairState(),r=s.plasmaWatch;Object.assign(r,{clock:150,foldAt:40,contactAt:105,revealAt:115,shieldsDown:131});
  p.mission.ferryClear=true;s.lost.push('feed0','feed1','feed2');cellPhase('lip');flight.pos=lairObjective().pos.slice();
  tick(1.5);save();startPilot('classic');const clock=lairState().plasmaWatch.lock.age;tick(4.2);s=lairState();r=s.plasmaWatch;`);
 assert.ok(run("clock>1&&inLairCore()&&s.phase==='passage'&&!!s.coreCheckpoint&&!expeditionShips().length&&!world.some(e=>e.cellPortal||e.lairCell)&&dist(flight.pos,[20,31,1286])<1"));
 assert.ok(run("Math.abs(environmentAt([0,0,0]).sensorRange-1500)<.01&&environmentAt([0,0,0]).radiation>0&&coreSurface([0,0,0],[1,0,0],500)&&!coreSurface([0,0,1000],[0,0,-1],1500)"));
 run("flight.pos=[0,0,-249];tick(.1)");assert.equal(run("s.phase"),'passage');
 run("flight.pos=[0,0,-251];tick(.1);const cell=lairObjective();interact(cell);save();startPilot('classic')");
 assert.ok(run("inLairCore()&&!p.cellCustody&&world.filter(e=>e.lairCell).length===1&&dist(lairObjective().pos,coreCell)===0"));
 run("mode='dead';respawn();s=lairState();r=s.plasmaWatch;");assert.ok(run("mode==='flight'&&s.phase==='passage'&&dist(flight.pos,[20,31,1286])<1&&!world.some(e=>e.lairCell)"));
 run("flight.pos=V.add(coreCell,[0,0,50]);tick(.1);interact(lairObjective());save();startPilot('classic');s=lairState();r=s.plasmaWatch");
 assert.ok(run("inLairCore()&&s.phase==='coreExit'&&p.cellCustody==='Rook'&&!world.some(e=>e.lairCell&&!e.dead)&&lairObjective().name==='Lower airlock'"));
 run("flight.pos=V.add(coreOutlet,[0,0,90]);tick(3.4);save();startPilot('classic');tick(2.5);");
 assert.ok(run("!inLairCore()&&lairState().phase==='keel'&&cellPortal()&&!!expeditionShip('kade')&&flight.pos[1]<lairCenter[1]-350&&p.mission.cellTaken&&lairState().timeLeft<594"));
 assert.equal(run("expeditionShips().filter(e=>e.plasmaReturn).length"),30);
 run("tick(16);s=lairState();r=s.plasmaWatch;flight.pos=V.add(cellPortal().pos,[0,0,-7950]);tick(.1)");
 assert.ok(run("s.phase==='open'&&r.interceptors===2&&expeditionShips().filter(e=>e.plasmaGuard==='J').length===10"));
 run("flight.pos=V.add(cellPortal().pos,[0,0,-4950]);tick(.1);save();startPilot('classic');s=lairState();r=s.plasmaWatch");
 assert.ok(run("r.interceptors===4&&expeditionShips().filter(e=>e.plasmaGuard==='J').length===20&&expeditionShips().filter(e=>e.plasmaGunboat&&e.plasmaGuard==='J').length===4"));
 run("flight.pos=plasmaPoint(-970,0,10819);tick(.1);const left=s.timeLeft;tick(2)");assert.ok(run("r.dockOrder&&r.apertureHeld&&s.timeLeft===left"));
});
test('Juniper recovery tracks the five surveyed formations, timed decloaks, von Kessel’s guns and the landing ring',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:11,juniperSurvey:1,system:'Omicron Minor',port:null,cellCustody:'Rook',
 mission:{source:'story',index:11,step:2,n:0,system:'Omicron Minor',lairRevision:1,lairChart:1,colonyWing:1}});
 spawnLocal();enterFlight();let s=lairState(),r=s.colonyRescue;const wing=g=>colonyFoes().filter(e=>e.colonyWatch===g);
 const tick=dt=>{updateLairFlight(dt);for(const e of colonyFoes())moveColonyRescue(e,lairState(),.01);updateRadio(dt)};
 flight.pos=cellPortal().pos.slice();`);
 assert.ok(run("colonyFoes().length===25&&colonyFoes().filter(e=>e.capital).length===5&&!colonyFoes().some(isHostile)&&dist(cellPortal().pos,laneRoutePort('Toledo').pos)>16000"));
 assert.ok(run("regionArt()==='plasma'&&environmentAt(flight.pos).sensorRange===1500&&environmentAt(laneRoutePort('Toledo').pos).sensorRange===19500"));
 run("updateJuniperRocks();const rock=world.find(e=>e.juniperCell),stoneKey=rock.spireStone;p.spireMined={[stoneKey]:true};flight.pos=laneRoutePort('Toledo').pos.slice();updateJuniperRocks();");
 assert.ok(run("!world.some(e=>e.juniperCell)&&juniperStoneExcluded(juniperPass.center,100)"));
 run("flight.pos=cellPortal().pos.slice();updateJuniperRocks();");
 assert.ok(run("world.some(e=>e.juniperCell)&&!world.some(e=>e.spireStone===stoneKey||e.juniperCell&&juniperStoneExcluded(e.pos,e.r))"));
 run("tick(1.1);tick(3);const q=wing(0)[1];hurt(q,1e5);tick(25);");
 assert.ok(run("wing(0).length===4&&!expeditionShip('otto')&&!wing(1).some(isHostile)"));
 run("tick(1);tick(3);for(const e of wing(0).filter(e=>!e.capital))hurt(e,1e5);tick(.1)");
 assert.ok(run("s.phase==='relief'&&expeditionShip('otto')&&r.revealed[2]!=null&&r.revealed[4]==null&&wing(1).every(isHostile)"));
 run("const heavy=wing(0)[0],key=heavy.expeditionRole,hp=heavy.health,shot={source:expeditionShip('otto').id};applyKesselHit(heavy,shot);applyKesselHit(heavy,shot);save();startPilot('classic');s=lairState();r=s.colonyRescue;");
 assert.ok(run("r.strikes[key]===2&&expeditionShip(key).health===hp"));
 run("applyKesselHit(expeditionShip(key),{source:expeditionShip('otto').id});tick(2.1);const fighter=wing(1).find(e=>!e.capital);applyKesselHit(fighter,{source:expeditionShip('otto').id});");
 assert.ok(run("!expeditionShip(key)&&fighter.dead&&r.strikes[fighter.expeditionRole]===1"));
 run("tick(33);tick(3);for(const e of colonyFoes().slice())hurt(e,1e5);tick(.1);");
 assert.ok(run("s.phase==='homeward'&&lairObjective().name==='Toledo'&&Object.keys(r.revealed).length===5"));
 run("flight.pos=laneRoutePort('Toledo').landingRing.slice();tick(.1)");
 assert.ok(run("r.landing&&s.phase==='berth'&&dist(cellBerth().landingRing,juniperFix(1500,0,-2191))<.01"));
 run(`const planet=cellBerth(),b=berthFrame(planet),kade=expeditionShip('kade');
 kade.pos=V.add(navigationPoint(planet),V.mul(b.axis,420));kade.vel=[0,0,0];
 for(let i=0;i<2400&&!kade.docked;i++)moveColonyRescue(kade,s,.05);
 const before=p.credits;mountViewer=()=>{};dockAt(planet);`);
 assert.ok(run("kade.docked&&kade.npcPort.holdDocked&&p.credits===before+10000&&p.cellCustody==='Juniper receiving'&&lairRoom()==='pad'"));
});
test('the folding passage timer, carrier and feed target survive reload and reset together on expiry',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);`+enterLair);
 run("cellPhase('approach');updateLairFlight(.5);const pos=lairState().carrierPos.slice();save();startPilot('classic')");
 assert.equal(run('lairState().timeLeft'),599.5);assert.equal(run('dist(pos,world.find(e=>e.cellCarrier).pos)'),0);
 run("cellPhase('feeds');const first=lairObjective();flight.pos=lairFeedPosition(1);const stable=lairObjective()===first;hurt(first,1e5);const next=lairObjective();");
 assert.ok(run('stable&&next!==first&&!!next.lairFeed'));
 run("p.cellCustody='Rook';p.mission.cellTaken=true;lairState().timeLeft=.25;updateLairFlight(.5)");
 assert.ok(run("lairState().timeLeft===600&&lairState().phase==='start'&&!p.cellCustody&&!p.mission.cellTaken&&world.filter(e=>e.cellCarrier&&!e.dead).length===1"));
});
test('prototype cell contracts preserve generators, escape progress, cargo and the original commission',()=>{
 for(const [stage,count,phase] of [[0,2,'feeds'],[1,0,'core'],[2,2,'open'],[3,2,'relief']]){
  const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Beta',port:null,mission:{source:'story',index:11,step:${stage},n:${count},system:'Omicron Beta'}});const saved=JSON.stringify(p);localStorage.getItem=()=>saved;startPilot('classic')`);
  assert.equal(run('lairState().phase'),phase);assert.equal(run('p.mission.legacyReward'),21400);
  if(stage===0)assert.equal(run("lairFoes('feed').length"),1);
  if(stage===2)assert.equal(run('dist(flight.pos,V.mix(lairOffset([0,414,0]),cellHole,.5))'),0);
  if(stage>=2)assert.equal(run('p.cellCustody'),'Rook');
  if(stage===3)assert.ok(run("p.system==='Omicron Minor'&&lairFoes('pursuer').length===3"));
 }
});
test('a large mesh remains visible when its origin passes behind the camera',()=>{
 const run=game();run(`const r=Object.create(SpaceRenderer.prototype);r.cache=new Map();r.faces=[];r.lens=[1,1];r.cam={eye:[0,0,0],basis:V.basis()};
 const shape={p:[-40,0,45,40,0,45,0,20,45]};r.mesh('wall',shape,[0,0,-10]);r.mesh('wall',shape,[0,0,-100]);`);
 assert.equal(run('r.faces.length'),1);assert.equal(run('r.faces[0].pos[2]'),-10);
});

test('Juniper’s requisition preserves the evidence, dealer reoffer and clearance across reloads',()=>{
 for(const reading of ['print','tape']){
  const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
   p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Minor',port:'Toledo',lairReading:'${reading}',folioAwake:true,juniperSurvey:1});
   mountViewer=()=>{};spawnLocal();stationPage('evac');
   const advance=key=>{for(let i=0;i<30&&evacuationLine('offer')!==key;i++)evacuationAction('next')};
   evacuationAction('next');`);
  assert.equal(run("evacuationLine('offer')"),reading==='print'?'benchPhoto':'benchTape');
  run("advance('counter');save();startPilot('classic');stationPage('market')");
  assert.ok(run("lastPortTab==='evac'&&evacuationLine('offer')==='counter'&&storyBackdrop==='juniper-requisition'"));
  run("advance('hull');evacuationAction('later');");
  assert.ok(run("lastPortTab==='ships'&&!p.mission&&U.ships[counter.selected.ship].registry==='Anubis'&&dealerStock('ship').some(i=>U.ships[i].registry==='Anubis'&&hullListPrice(i)===1100)"));
  run("startPilot('classic');launch();");
  assert.ok(run("mode==='station'&&evacuationLine('offer')==='secondLook'"));
  run("advance('hull');evacuationAction('sign');advance('docket');evacuationAction('next');startPilot('classic');stationPage('evac')");
  assert.ok(run("evacuationLine('offer')==='padWind'&&storyBackdrop==='juniper-runway'&&['The Order','Liberty Navy','Liberty Security Force'].every(f=>factionStanding(f)===60)"));
  run("advance('launch');evacuationAction('next');");
  assert.ok(run("p.mission.step===1&&!p.evacDeferred&&expeditionLeg()==='juniperDefense'"));
 }
});
const startEvacuationLeg=idx=>`p=newPilot('classic');Object.assign(p,{chapter:12,rank:20,system:'Omicron Minor',port:null,folioAwake:true,cellCustody:'Rook',mission:{source:'story',index:12,step:${idx},n:0,system:'Omicron Minor',evacRevision:1}});stationFerry(p.system);spawnLocal();enterFlight();`;
test('Juniper survey lighter joins the relief pair, takes the stern bay and restores its approach',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
  p=newPilot('classic');Object.assign(p,{chapter:12,rank:20,system:'Omicron Minor',port:null,juniperSurvey:1,juniperFerryChart:1,
   mission:{source:'story',index:12,step:3,n:0,system:'Omicron Minor',liftChart:1,evacRevision:1}});
  stationFerry(p.system);spawnLocal();enterFlight();let s=expeditionState(),r=s.liftRun,lighter=expeditionShip('lighter'),ferry=laneRoutePort(ferryName);
  const refresh=()=>{startPilot('classic');s=expeditionState();r=s.liftRun;lighter=expeditionShip('lighter');ferry=laneRoutePort(ferryName)};
  const advance=dt=>{worldClock+=dt;moveLiftShip(lighter,s,dt);updateEvacuationFlight(dt);updateRadio(dt)};
  flight.pos=V.add(lighter.pos,[301,0,0]);updateEvacuationFlight(.1);`);
 assert.ok(run("lighter.model===Models.shipIndex('Armored Transport')&&expeditionShip('escort6-0').model===Models.shipIndex('Anubis')&&!sensorVisible(expeditionShip('raid1-1'))&&s.phase==='start'&&expeditionHostiles().length===10&&expeditionShips().filter(e=>e.liftWing!=null).length===14&&holdEvacuation(ferry)"));
 run("flight.pos=V.add(lighter.pos,[299,0,0]);updateEvacuationFlight(.1);const slate=expeditionShip('escort6-0'),kade=expeditionShip('kade');kade.pos=V.add(slate.pos,[1499,0,0]);lighter.health=400;updateEvacuationFlight(.1);");
 assert.ok(run("s.phase==='run'&&r.relief&&lighter.health===.75*lighter.maxHealth&&r.calls.includes('pikaCount')&&dist(ferry.pos,juniperFix(25289,0,-20155))<.1"));
 run("let t=0,middle=false,bay=false;for(;t<600&&!s.lightDocked;t+=.2){flight.pos=V.add(lighter.pos,[50,55,-95]);advance(.2);if(!middle&&t>16||!bay&&lighter.npcPort?.phase==='approach'){if(t>16&&!middle)middle=true;else bay=true;const pos=lighter.pos.slice(),open=shutterOpening(ferry),speed=lighter.cruise;save();worldClock+=30;refresh();if(!lighter||dist(pos,lighter.pos)>.01||Math.abs(open-shutterOpening(ferry))>.001||!!lighter.cruise!==!!speed)throw Error('Lost transport or shutter state')}}");
 assert.ok(run("s.phase==='berth'&&s.lightDocked&&middle&&bay&&r.arrival"),run("JSON.stringify({t,phase:s.phase,arr:r.arrival,pos:lighter?.pos,at:ferry.pos,frame:navigationPoint(ferry),visit:lighter?.npcPort?.phase,bay})"));
 run("respawn();s=expeditionState();r=s.liftRun;");assert.ok(run("s.phase==='run'&&r.arrival&&!s.lightDocked&&!s.liftCheckpoint.mission.expeditionState.liftCheckpoint"));
});
test('the gate sortie carries four pairs to a masked capital and grants passage with fighters still alive',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
  p=newPilot('classic');Object.assign(p,{chapter:12,rank:20,system:'Omicron Minor',port:null,juniperSurvey:1,juniperFerryChart:1,
  mission:{source:'story',index:12,step:5,n:0,system:'Omicron Minor',sortieChart:1,evacRevision:1}});stationFerry(p.system);spawnLocal();enterFlight();
  let s=expeditionState(),r=s.gateSortie,gate=evacGate();const leader=expeditionShip('orrel'),at=d=>{flight.pos=V.add(gate.pos,[0,0,d])};
  flight.pos=V.add(leader.pos,[321,0,0]);updateEvacuationFlight(.1);`);
 assert.ok(run("s.phase==='start'&&expeditionShips().length===12&&gate.choirGate"));
 run("flight.pos=V.add(leader.pos,[319,0,0]);updateEvacuationFlight(.1);updateEvacuationFlight(15);const after15=r.calls.concat(r.heard);updateEvacuationFlight(10);at(6501);updateEvacuationFlight(.1);");
 assert.ok(run("s.phase==='approach'&&after15.includes('gateBearing')&&!after15.includes('gateStake')&&r.calls.includes('gateStake')&&!expeditionShip('gateCapital')"));
 run("at(6499);updateEvacuationFlight(.1);let cap=expeditionShip('gateCapital');hurt(cap,1e5);");
 assert.ok(run("!sensorVisible(cap)&&cap.health===cap.maxHealth&&expeditionHostiles().length===1&&!expeditionCrossing(gate)"));
 run("at(2499);updateEvacuationFlight(.1);updateEvacuationFlight(2.2);moveSortieShip(cap,s,.1);hurt(cap,1250,1250);const hp=cap.health;save();startPilot('classic');s=expeditionState();r=s.gateSortie;gate=evacGate();cap=expeditionShip('gateCapital');");
 assert.ok(run("r.marked&&sortieObjective(s)===cap&&s.phase==='guard'&&cap.health===hp&&expeditionHostiles().length===7"));
 run("hurt(cap,1e5);updateEvacuationFlight(.05);");
 assert.ok(run("expeditionCrossing(gate)&&s.phase==='open'&&expeditionHostiles().length===6"));
 run("const b=V.basis(gate.yaw,gate.pitch,gate.roll),surface=mountToWorld([0,1.40,0],gate.pos,b,gate.scale),ray=k=>V.sub(k,V.mul(b[2],500));");
 assert.ok(run("!transitFrameContact(gate,ray(gate.pos),b[2],1000)&&!!transitFrameContact(gate,ray(surface),b[2],1000)"));
 run("observeContact(gate,'Pilot scan');respawn();");assert.ok(run("expeditionState().phase==='start'&&!expeditionShip('gateCapital')"));
});
test('nine separate armored transport turrets sit on the hull and track an attacking fighter',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{system:'Omicron Minor',port:null,chapter:12,juniperSurvey:1,juniperFerryChart:1,
  mission:{source:'story',index:12,step:3,system:'Omicron Minor',n:0,liftChart:1,evacRevision:1}});stationFerry(p.system);spawnLocal();enterFlight();
  const lighter=expeditionShip('lighter'),mounts=npcWeaponMounts(lighter),b=V.basis(lighter.yaw,lighter.pitch,lighter.roll);
  const seats=mounts.map(m=>npcSocket(lighter,m,b).anchor);const targetShip=expeditionShip('raid2-1');targetShip.pos=V.add(lighter.pos,[20,220,190]);
  const dir=V.unit(V.sub(targetShip.pos,lighter.pos));for(let i=0;i<80;i++){advanceNpcWeapons(lighter,.05);updateNpcEquipment(lighter,dir,.05,targetShip);fireNpcGuns(lighter,dir,targetShip,true,targetShip.pos,.05)}`);
 assert.ok(run("mounts.length===9&&mounts.every(m=>m.turret&&U.guns[m.index].tier===3)&&seats.every((a,i)=>seats.every((b,j)=>i===j||dist(a,b)>.3))"));
 assert.ok(run("Object.keys(lighter.mountAim).length===9&&bolts.some(b=>b.source===lighter.id&&b.mount.startsWith('t'))"));
});
test('Juniper orbital wings replace their own losses until the recall and restore the flagship attack',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
  p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Minor',port:null,juniperSurvey:1,
   mission:{source:'story',index:12,step:1,n:0,system:'Omicron Minor',orbitChart:1,evacRevision:1}});
  spawnLocal();enterFlight();const advance=n=>{for(let i=0;i<n;i++){const s=expeditionState();for(const e of expeditionShips())moveRidgeShip(e,s,.5);updateEvacuationFlight(.5);updateRadio(.5)}};
  let s=expeditionState(),r=s.ridgeFlight;const patrol=g=>expeditionShips().filter(q=>q.ridgePatrol===g);
  const h=surveyFormation(ridgeAttacks[0],ridgeHeading,juniperFix);const first=patrol(0)[0];
  if(dist(first.pos,h.position([-25,0,0]))>.001)throw Error('Incorrect launch formation');
  advance(8);for(const e of patrol(0))hurt(e,1e5);advance(1);`);
 assert.ok(run("expeditionHostiles().length===12&&r.waves.join(',')==='1,0,0,0'&&patrol(0).every(e=>e.cloak>.98)"));
 run("advance(4);const hurtShip=patrol(1)[0];hurt(hurtShip,50);const hp=hurtShip.health;save();startPilot('classic');s=expeditionState();r=s.ridgeFlight;");
 assert.ok(run("patrol(1)[0].health===hp&&r.waves[0]===1&&!!s.ridgeCheckpoint"));
 run("advance(135);const cap=expeditionShip('flagship'),ward=expeditionShip('ward');ward.pos=V.add(cap.pos,[0,100,100]);advance(2);hurt(cap,1e5,1e5,'kinetic',false);");
 assert.ok(run("r.heavyAt>=r.leadAt+15&&r.underGuns&&cap.health===cap.maxHealth*.9"));
 run("hurt(cap,cap.maxHealth*.5,1e5);advance(1);const before=cap.health;hurt(cap,1e5,1e5,'kinetic',false);");
 assert.ok(run("cap.health===before&&[...r.calls,...r.heard].includes('wound')"));
 run("hurt(cap,1e5);advance(1);const second=expeditionShip('secondHeavy');save();startPilot('classic');s=expeditionState();r=s.ridgeFlight;advance(78);");
 assert.ok(run("s.phase==='reinforcement'&&!!expeditionShip('secondHeavy')"));
 run("advance(3);const waves=r.waves.slice();for(const e of patrol(0))hurt(e,1e5);advance(5);flight.pos=laneRoutePort('Toledo').landingRing.slice();advance(1)");
 assert.ok(run("s.phase==='berth'&&waves.join()===r.waves.join()&&r.calls.concat(r.heard).includes('ridgeFirst')"));
 run("respawn();");assert.ok(run("expeditionState().phase==='start'&&expeditionState().ridgeFlight.waves.every(n=>!n)"));
});
test('the Choir ship keeps its hull material and gun clipping plane from first light to full reveal',()=>{
 const run=game();run(`const q={kind:'enemy',expeditionRole:'flagship',evacHeavy:true,model:39,pos:[21,7,40],vel:[0,0,0],scale:44,yaw:.72,pitch:.2,roll:-.12,health:3900,maxHealth:3900,cloak:.55};
  const b=V.basis(q.yaw,q.pitch,q.roll),calls=[],rr={mesh:(...args)=>calls.push(args),beam(){},glow(){}};
  drawChoirLaunchVessel(q,rr,b,5);const half=calls.splice(0);q.cloak=0;drawChoirLaunchVessel(q,rr,b,5);const solid=calls.splice(0);
  const small={...q,gunboat:true};drawChoirLaunchVessel(small,rr,b,5);const patrol=calls.splice(0);
  q.health=1900;q.gunIndex=6;q.fire=0;q.batteryReload=[0,0];q.batteries=[b[2],b[2]];
  updateDefenseBattery(q,{pos:V.add(q.pos,V.mul(b[2],480)),vel:[0,0,0]},1);`);
 assert.ok(run("half.length===5&&solid.length===5&&half[0][1]===solid[0][1]&&half.every((a,i)=>a[5]===solid[i][5]&&a[7]===solid[i][7])"));
 assert.ok(run("half.slice(1).every(a=>a[9].axis===b[2]&&a[9].cut===half[0][9])&&solid.every(a=>a[9]==null)"));
 assert.ok(run("patrol[0][1]===vesselHullMesh(small)&&patrol[0][1]!==solid[0][1]&&q.batteryReload[0]===0&&q.batteryReload[1]>0"));
});
test('Night Ferry gun bearings sit on the hull and a fighter fits below its engines',()=>{
 const run=game();
 run(`const ferry={kind:'station',name:ferryName,carrier:true,model:37,pos:[92,-24,108],scale:43,yaw:.7,pitch:-.18,roll:.23};
  const mesh=shipMesh(ferry.model),basis=V.basis(ferry.yaw,ferry.pitch,ferry.roll),berth=berthFrame(ferry);
  const bearingGap=i=>{
   const {anchor}=defenseMount(ferry,i),start=V.add(anchor,V.mul(basis[1],3));
   return orientedMeshContact(mesh,ferry.pos,basis,ferry.scale,start,V.mul(basis[1],-1),5)?.distance;
  };
  const corridor=V.sub(berth.inside,berth.exit),lane=V.unit(corridor);
  const clear=(x,y)=>!orientedMeshContact(mesh,ferry.pos,basis,ferry.scale,
   mountToWorld([x,y,0],berth.exit,berth.basis,1),lane,V.len(corridor));`);
 for(const i of [0,1])assert.ok(Math.abs(run('bearingGap('+i+')')-3)<.001);
 for(const [x,y] of [[0,0],[-4,0],[4,0],[0,2],[0,-2]])assert.ok(run(`clear(${x},${y})`));
});
test('a single cloak plane cuts a rotated turret and a reversed hangar in ship coordinates',()=>{
 const run=game();
 const distances=run(`const r=Object.create(SpaceRenderer.prototype);Object.assign(r,{cache:new Map(),faces:[],lens:[1,1],cam:{eye:[0,0,-40],basis:V.basis()}});
 const origin=[1,2,8],axis=V.unit([.36,-.21,1]),cut={origin,axis,scale:43};
 const mesh={p:[-2,-1,-2,1,1,3,0,3,-1]},results=[];
 for(const b of [V.basis(Math.PI,0,0),V.basis(1.2,-.4,.26)]){
  const pos=[1.7,2.1,8.3],scale=4;r.mesh('fixture',mesh,pos,scale,b,0,'#ffffff',null,0,cut);const face=r.faces.at(-1);
  for(let k=0;k<mesh.p.length;k+=3){
   const point=mesh.p.slice(k,k+3),world=mountToWorld(point,pos,b,scale);
   results.push([V.dot(point,face.revealAxis)-face.revealZ,V.dot(V.sub(world,origin),axis)/cut.scale]);
  }
 }results`);
 for(const [local,world] of distances)assert.ok(Math.abs(local-world)<1e-9);
 assert.ok(distances.some(([d])=>d>0)&&distances.some(([d])=>d<0));
});
test('the Choir launch ship uses its shell and mounted guns for physical contact',()=>{
 const run=game();run(startEvacuationLeg(1)+`evacPhase('capital');const e=expeditionShip('flagship');e.yaw=.62;e.pitch=.2;e.roll=-.12;
 const basis=V.basis(e.yaw,e.pitch,e.roll),cast=(x,z)=>{const start=mountToWorld([x,4,z],e.pos,basis,e.scale);return entityRayHit(start,V.mul(basis[1],-1),e)};`);
 assert.ok(run('cast(0,0)>0'));assert.equal(run('cast(0,2.95)'),null);assert.ok(run('cast(1.45,1.18)>0'));
 run(`const from=mountToWorld([0,3.2,0],e.pos,basis,e.scale);
  flight.pos=e.pos.slice();flight.direction=basis;const moving=movingVesselHit(e,from,flight.pos,[0,0,0]);`);
 assert.ok(run('moving?.time>0&&moving.time<1&&isFlightVessel(e)'));
 run(`const victim={pos:mountToWorld([2,2,3],e.pos,basis,e.scale),id:-18};e.fire=0;updateDefenseBattery(e,victim,1.2);const fired=defenseBatteryPose(e,0);`);
 assert.ok(run('dist(fired.breech,fired.anchor)>1&&V.dot(fired.axis,V.unit(V.sub(victim.pos,fired.anchor)))>.98'));
 run('simTime+=.4');assert.ok(run('dist(defenseBatteryPose(e,0).breech,fired.anchor)<.001'));
});
test('the second capital ship can remain alive while the pilot breaks off and fits the core',()=>{
 const run=game();run(startEvacuationLeg(1)+`evacPhase('reinforcement');updateEvacuationFlight(11);const port=evacBerth();`);
 assert.ok(run("!!expeditionShip('secondHeavy')&&port.name==='Toledo'"));
 run(`mountViewer=()=>{};p.lairReading='tape';dockAt(port);showEvacuationRoom();for(let i=0;i<48&&evacuationLine('pad')!=='confirm';i++)evacuationAction('next');evacuationAction('next');`);
 assert.equal(run("evacuationLine('pad')"),'confirm');assert.equal(run('!!p.folioMounted'),false);
 run("evacuationAction('secure')");assert.ok(run("p.cellCustody==='Rook'&&p.folioMounted&&evacuationLine('pad')==='fasten'"));
});
test('an evacuation retry restores the scientists and they must physically dock before the pilot',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);`+startEvacuationLeg(3)+`const start=expeditionShip('lighter').pos.slice();flight.pos=V.add(start,[0,40,0]);updateEvacuationFlight(.1);moveEvacuationShip(expeditionShip('lighter'),15);hurt(expeditionShip('lighter'),1e6);`);
 assert.ok(run("dist(start,expeditionShip('lighter').pos)<1&&expeditionState().phase==='run'&&!evacBerth()"));
 run(`const ferry=laneRoutePort(ferryName),axis=V.basis(ferry.yaw,0)[2],entry=V.sub(V.add(ferry.pos,[0,10,0]),V.mul(axis,ferry.r+225));const lighter=expeditionShip('lighter');lighter.pos=entry;moveEvacuationShip(lighter,.1);save();startPilot('classic');`);
 assert.ok(run("expeditionState().finalApproach&&!expeditionState().lightDocked&&dist(expeditionShip('lighter').pos,entry)<1&&!evacBerth()"));
 run(`for(let j=0;j<100&&!expeditionState().lightDocked;j++)moveEvacuationShip(expeditionShip('lighter'),1);updateEvacuationFlight(.1);save();startPilot('classic');`);
 assert.ok(run("evacBerth().name===ferryName&&!expeditionShip('lighter')"));
});
test('prototype finale saves preserve the escorted distance, hull damage and remaining shield generators',()=>{
 for(const [old,next] of [[0,1],[1,3],[2,6],[3,7],[4,7]]){
  const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,mission:{source:'story',index:12,step:${old},n:${old===2?2:0},system:'Omicron Major',escortState:{health:75,progress:8}}});const snap=JSON.stringify(p);localStorage.getItem=()=>snap;startPilot('classic');`);
  assert.equal(run('p.mission.step'),next);assert.equal(run('p.mission.legacyReward'),30000);
  if(old===1)assert.ok(run("expeditionShip('lighter').health===475&&dist(flight.pos,evacuationFerry)>24000&&dist(flight.pos,evacuationFerry)<36000"));
  if(old===2)assert.equal(run("world.filter(e=>e.spherePart==='sphereGenerator'&&!e.dead).length"),2);
  if(old===4)assert.equal(run("expeditionState().phase"),"commit");
 }
});

const spherePilot=idx=>`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,cellCustody:'Rook',mission:{source:'story',index:12,step:${idx},n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1}});spawnLocal();enterFlight();`;
test('the gate escort reaches the ochre moon before four squadrons break over the closed airlock',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,mission:{source:'story',index:12,step:6,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,sphereWing:{orrel:{health:912},kade:{health:812},ward:{health:720},otto:{health:740},'sortie2-1':{health:210,missileStock:1}}}});
 const saved=new Map();localStorage.setItem=(k,v)=>saved.set(k,v);localStorage.getItem=k=>saved.get(k)||null;spawnLocal();enterFlight();updateSphereFlight(.1);
 const outerShot=(x,z)=>projectileImpact({who:'player'},[x,600,z],[x,-600,z])?.entity.spherePart;`);
 assert.equal(run('outerSphereActive()&&!sphereObjective()&&!world.some(e=>e.spherePart==="sphereCity")'),true);
 assert.equal(run("expeditionShip('sortie2-1').health===210&&!expeditionShip('sortie2-0')&&expeditionShip('sortie2-1').missileStock===1"),true);
 assert.equal(run('outerShot(0,0)'),'outerDome');assert.equal(run('outerShot(760,550)'),'sphereShell');
 run('flight.pos=[0,-600,0];sweepSphereFlight([0,600,0])');assert.ok(run('flight.pos[1]>55'));
 run("flight.pos=[0,19000,0];updateSphereFlight(.1)");assert.ok(run('dist(flight.pos,outerGateFix)<300&&!!expeditionState().outerCheckpoint'));
 run("expeditionShip('ward').pos=V.add(outerMoonFix,[0,0,2001]);updateSphereFlight(.1)");
 assert.equal(run('expeditionHostiles().filter(e=>e.outerGuard!=null).length'),0);
 run("expeditionShip('ward').pos=V.add(outerMoonFix,[0,0,1999]);updateSphereFlight(.1)");
 assert.equal(run('expeditionHostiles().filter(e=>e.outerGuard!=null).length'),12);
 run("expeditionShip('kade').pos=[0,3499,0];updateSphereFlight(.1);expeditionState().outerFlight.heard.push('outerAssign');updateSphereFlight(.1);save();startPilot('classic')");
 assert.equal(run("expeditionState().phase==='feeds'&&sphereObjective().feedIndex!=null&&!pilotControlState('goto',sphereObjective(),'manual').available"),true);
 run("const ward=expeditionShip('ward');ward.health=110;hurt(expeditionShip('feed2'),1e5);updateSphereFlight(.1);hurt(expeditionShip('feed0'),1e5);updateSphereFlight(.1)");
 assert.equal(run('ward.health>=ward.maxHealth*.75'),true);
 run("hurt(expeditionShip('feed1'),1e5);hurt(expeditionShip('feed3'),1e5);updateSphereFlight(.1);updateSphereFlight(4.9)");
 assert.equal(run('outerShot(0,0)'),'outerDome');run('updateSphereFlight(.11)');assert.equal(run('outerShot(0,0)'),undefined);
 run("flight.pos=[42,310,34];flight.pitch=.4;const lock=world.find(e=>e.spherePart==='outerAirlock');focusId=lock.id;pilotCommand('dock');updateFlight(3.4);save();const pos=flight.pos.slice();startPilot('classic');");
 assert.ok(run("expeditionState().outerFlight.lock.age>=3.4&&dist(pos,flight.pos)<.01&&flight.pitch< -1.45"));
 run("for(let i=0;i<100&&expeditionLeg()==='sphereBarrier';i++)updateFlight(.05)");
 assert.ok(run("expeditionLeg()==='sphereCity'&&p.mission.sphereWing['sortie2-1']&&!p.mission.sphereWing['sortie2-0']"));
});

test('the entrance shield blocks the pilot and shots until all four live generators go down',()=>{
 const run=game(true);run(`const saved=new Map();localStorage.getItem=k=>saved.get(k)||null;localStorage.setItem=(k,v)=>saved.set(k,v);`+spherePilot(6)+`
 const shot=(x,z)=>projectileImpact({who:'player'},[x,0,-700],[x,0,z])?.entity.spherePart;
 flight.pos=[0,0,510];sweepSphereFlight([0,0,-650]);`);
 assert.equal(run('shot(0,600)'),'sphereSeal');assert.equal(run('shot(700,600)'),'sphereShell');assert.ok(run('flight.pos[2]<120'));
 run("flight.pos=sphereObjective().pos.slice();updateSphereFlight(.1);for(const i of [2,0,3])hurt(expeditionShip('feed'+i),1e5);updateSphereFlight(.1);save();startPilot('classic')");
 assert.equal(run("!!expeditionShip('feed1')&&!expeditionShip('feed2')&&shot(0,600)==='sphereSeal'"),true);
 run("hurt(expeditionShip('feed1'),1e5);updateSphereFlight(.1)");
 assert.equal(run('shot(0,600)'),undefined);assert.equal(run('shot(700,600)'),'sphereShell');
 run("flight.pos=[0,0,-500];sweepSphereFlight([0,0,510]);updateSphereFlight(.01)");assert.equal(run('p.mission.step'),6);
 run("flight.pos=[0,0,510];sweepSphereFlight([0,0,-500]);updateSphereFlight(.01)");assert.equal(run('p.mission.step'),7);
});
test('inner mantle fragments retain their fractured surfaces outside the three charted clearings',()=>{
 const run=game(true);
 run(spherePilot(7).replace('sphereRevision:1','sphereRevision:1,insideWall:true,sphereWing:{}')+`
 const rocks=()=>world.filter(e=>e.mantleCell),at=[-25000,0,4300];
 flight.pos=at;updateEnvironment(0);
 const first=rocks()[0],second=rocks()[1],surface=asteroidMesh(first),signature=second.geologySeed;
 const origin=V.add(first.pos,[0,0,-100]);
 const sliver=entityRayHit(origin,[0,0,1],first);
 const drift=flight.mantleDrift[0],before=drift.pos.slice();updateInnerDebris(.1);`);
 assert.ok(run("rocks().length>800&&new Set(rocks().map(e=>e.geologySeed)).size===rocks().length&&[5,15,30,45].every(r=>rocks().some(e=>e.r===r))"));
 assert.ok(run("surface.p.length>2000&&sliver!=null&&asteroidTemplate(first)===Landmarks.mantleFragment(first.model)"));
 assert.ok(run("flight.mantleDrift.length===10&&dist(before,drift.pos)>0&&flight.mantleDrift.every(q=>V.len(q.vel)<=10&&Math.abs(q.spin)<=2)"));
 run("p.spireMined={[first.spireStone]:true};flight.pos=innerCity.slice();updateInnerDebris(.1)");
 assert.ok(run("rocks().length===0&&!flight.mantleDrift"));
 run("flight.pos=innerSun.pos.slice();updateInnerDebris(.1)");
 assert.equal(run("rocks().length"),0);
 run("flight.pos=innerInlet.slice();updateInnerDebris(.1)");
 assert.ok(run("rocks().length>0&&rocks().every(e=>!innerDebrisExcluded(e.pos,e.r))&&!flight.mantleDrift"));
 run("flight.pos=at;updateInnerDebris(.1)");
 assert.ok(run("!rocks().some(e=>e.spireStone===first.spireStone)&&rocks().some(e=>e.geologySeed===signature)"));
});
test('the surveyed inner city has five independent supplies and three eight-gun platforms per district',()=>{
 const run=game(true);
 run(`const saved=new Map();localStorage.setItem=(k,v)=>saved.set(k,v);localStorage.getItem=k=>saved.get(k)||null;`+spherePilot(7).replace('sphereRevision:1','sphereRevision:1,insideWall:true,sphereWing:{kade:{health:710},ward:{health:601},"sortie2-0":{health:90}}')+`
 const supply=i=>expeditionShip('crystal'+i),r=expeditionState().innerFlight;
 const tick=dt=>{updateSphereFlight(dt);updateRadio(dt)};
 updateSphereFlight(1);const emplacement=expeditionShip('cityGun0');`);
 assert.ok(run("!!expeditionState().innerCheckpoint&&expeditionShips().filter(q=>q.innerCrystal!=null).length===5&&expeditionShips().filter(q=>q.cityGun!=null).length===15"));
 assert.ok(run("dist(flight.pos,innerCity)>19000&&dist(innerInlet,flight.pos)<600&&expeditionShip('sortie2-0').health===90&&!expeditionShip('sortie2-1')"));
 assert.equal(run('defenseGunCount(emplacement)'),8);
 assert.equal(run('new Set(Array.from({length:8},(_,i)=>defenseBatteryPose(emplacement,i).anchor.join(","))).size'),8);
 assert.equal(run("environmentAt(innerSun.pos).stellarDamage"),10000);
 run('for(let i=0;i<100&&!r.bearing;i++)tick(1)');
 assert.ok(run("r.bearing&&innerObjective(expeditionState()).spherePart==='sphereCity'"));
 run("flight.pos=V.add(innerCity,[0,8500,0]);tick(.1);tick(59.8)");
 assert.ok(run('r.near!=null&&!r.city&&!r.marked'));
 run('tick(.3);flight.pos=V.add(innerCity,[0,7700,0]);tick(.1)');
 assert.ok(run('r.marked&&r.city&&expeditionHostiles().filter(q=>q.innerRaid!=null).length<=8'));
 run("hurt(supply(4),1e6);tick(.1);save();startPilot('classic');");
 assert.ok(run("expeditionState().innerFlight.first&&!supply(4)&&supply(1)&&world.some(q=>q.spherePart==='cityField')"));
 run("hurt(supply(1),1e6);tick(.1)");
 assert.ok(run("expeditionState().phase==='commit'&&!world.some(e=>e.spherePart==='cityField')&&expeditionHostiles().filter(q=>q.innerCrystal!=null).length===3"));
 run("for(let i=0;i<500&&expeditionLeg()==='sphereCity';i++)tick(1)");
 assert.ok(run("p.port==='Manhattan'&&evacuationRoom()==='home'&&p.cellCustody==='Hypergate'"));
});
test('any two city crystals disable the field and the installed core must reach the lock',()=>{
 const run=game(true);run(`const saved=new Map();localStorage.getItem=k=>saved.get(k)||null;localStorage.setItem=(k,v)=>saved.set(k,v);`+spherePilot(7)+`flight.pos=sphereObjective().pos.slice();updateSphereFlight(.1);hurt(expeditionShip('feed3'),1e5);updateSphereFlight(.1);save();startPilot('classic');`);
 assert.ok(run("!!world.find(e=>e.spherePart==='cityField')&&!expeditionShip('feed3')&&!!expeditionShip('feed0')"));
 run("hurt(expeditionShip('feed1'),1e5);updateSphereFlight(.1)");assert.ok(run("expeditionState().phase==='commit'&&!world.some(e=>e.spherePart==='cityField')&&p.folioMounted"));
 run("flight.pos=sphereLock.slice();updateSphereFlight(.1);save();startPilot('classic')");assert.ok(run("expeditionState().phase==='stream'&&!p.folioMounted&&p.cellCustody==='Hypergate'"));
});
test('the pardon changes the post-campaign markets on bar entry and pays the new contract once on leaving',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);mountViewer=()=>{};
 p=newPilot('classic');p.chapter=12;p.system='Omicron Minor';p.port='Toledo';spawnLocal();startMission('story',12,{signed:true});
 if(p.mission?.evacRevision!==2)throw Error('Final flight contract was not signed');
 Object.assign(p,{system:'New York',port:'Manhattan',havenWarrant:true});Object.assign(p.mission,{step:8,system:p.system,evacLine:'bulletin'});
 p.rep['The Order']=83;p.rep['Liberty Navy']=-90;p.rep['Gateway Shipping']=-60;
 const before=p.credits,aboard=p.ship;spawnLocal();showEvacuationRoom();evacuationAction('next');`);
 assert.ok(run("evacuationLine('home')==='pardon'&&!p.pardonGranted&&p.credits===before&&p.rep['Liberty Navy']===-90"));
 run("evacuationAction('next');save();startPilot('classic');showEvacuationRoom()");
 assert.ok(run("evacuationLine('home')==='toast'&&p.solitaryStar&&!p.havenWarrant&&p.rep['The Order']===83&&p.credits===before"));
 assert.ok(run("hearthPardonStandings.every(([value,names])=>names.every(name=>U.factions.includes(name)&&p.rep[name]===value))"));
 assert.ok(run("p.rep['Liberty Navy']===91&&p.rep['Gateway Shipping']===0&&p.rep['Blood Dragons']===65&&p.rep['Red Hessians']===-65"));
 run("for(let i=0;i<30&&p.mission;i++)evacuationAction(evacuationLine('home')==='terms'?'later':'next');evacuationAction('next');save();startPilot('classic');");
 assert.ok(run("p.credits===before+20000&&p.ship===aboard&&!p.mission&&p.chapter===13&&p.port==='Manhattan'&&p.rep['Liberty Police, Inc.']===65"));
});
test('the private offer resumes at the selected reply and the reunion pays once before free flight',()=>{
 for(const choice of ['keep','later']){
  const run=game(true);run(`const saved=new Map();localStorage.getItem=k=>saved.get(k)||null;localStorage.setItem=(k,v)=>saved.set(k,v);mountViewer=()=>{};`+spherePilot(7)+`p.system='New York';p.port='Manhattan';p.mission.step=8;spawnLocal();showEvacuationRoom();const before=p.credits;
  while(evacuationLine('home')!=='terms')evacuationAction('next');evacuationAction('next');`);
  assert.equal(run("evacuationLine('home')"),'terms');
  run(`evacuationAction('${choice}');save();startPilot('classic');showEvacuationRoom();`);assert.equal(run("evacuationLine('home')"),choice);
  run("for(let i=0;i<15&&p.mission;i++)evacuationAction('next');evacuationAction('next');save();startPilot('classic');");
  assert.ok(run("p.pardonGranted&&p.solitaryStar&&p.chapter===13&&p.port==='Manhattan'&&!p.mission&&p.credits-before===30000"));
  assert.equal(run('p.orderContact'),choice==='keep');
 }
});

test('every charted planet has reproducible individual geography and weather in flight and the notebook',()=>{
 const run=game(true);
 const records=run(`systems.flatMap(system=>{
  p.system=system.name;p.mission=null;spawnLocal();
  return world.filter(e=>e.kind==='planet').map(body=>{
   observeContact(body,'Visual identification');
   const entry=Object.values(p.notebook).find(e=>e.type==='planet'&&e.name===body.name&&e.system===p.system);
   const path=planetSurfacePath(body,p.system);
   if(!entry||notebookModel(entry,{sphere:sphereMesh()}).texture!==path)throw Error('Notebook geography differs for '+body.name);
   return [worldMaps.get(path),worldMaps.get(orbitalMaterials[path][2])];
  });
 })`);
 assert.ok(records.length>40);
 const painter=vm.runInNewContext(fs.readFileSync('src/world-atlas.js','utf8')+';worldAtlasPainter',{Math});
 function digest({identity,kind,weather}){
  const atlas=painter(identity,kind,weather,48,24);
  for(let y=0;y<24;y++)atlas.row(y);
  return createHash('sha256').update(atlas.pixels).digest('hex');
 }
 for(const kind of ['terran','ice','desert','volcanic','gas']){
  for(let i=0;i<20;i++)records.push([false,true].map(weather=>({identity:'Sample '+i,kind,weather})));
 }
 for(const layer of [0,1]){
  const active=records.filter(([surface,weather])=>{
   assert.equal(!!weather,surface.kind!=='crater');
   return layer===0||weather;
  });
  const hashes=active.map(pair=>digest(pair[layer]));
  assert.equal(new Set(hashes).size,active.length);
  assert.equal(digest(records[0][layer]),hashes[0]);
 }
});
test('a returning campaign pilot can cross the optional hole, dock at both surveyed worlds and go home',()=>{
 const run=game(true);
 run(`const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);mountViewer=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:13,pardonGranted:true,solitaryStar:true,port:null,system:'New York',mission:null});
 spawnLocal();enterFlight();
 function flyLeg(to){
  const door=world.find(e=>e.destination===to);flight.pos=door.pos.slice();transitStart(door);
  if(!transit)throw Error('Crossing refused '+p.system+' → '+to);
  updateTransit(transit.align+transit.duration+.01);if(p.system!==to)throw Error('Wrong arrival');
 }
 const route=systemPath(p.system,'Unknown Gamma');for(const to of route.slice(1))flyLeg(to);
 const homeHole=world.find(e=>e.destination==='Omicron Gamma'),first=laneRoutePort('Primus'),second=laneRoutePort('Gammu');
 const entryRanges=[first,second].map(e=>dist(homeHole.pos,berthFrame(e).mouth));
 const groundClear=[first,second].map(e=>dist(e.pos,berthFrame(e).mouth)-e.r);
 const large=first.r===42000&&second.r===56000;
 const measured=dist(first.pos,second.pos),clear=dist(first.pos,berthFrame(first).mouth)>first.r&&dist(second.pos,berthFrame(second).mouth)>second.r;
 for(const name of ['Primus','Gammu']){
  const body=laneRoutePort(name);dockAt(body);save();startPilot('classic');
  if(p.port!==name||!p.pardonGranted)throw Error('Lost planetary berth after reload');
  launch();if(flight.sequence)approachFrame(flight.sequence.duration+.01);
 }
 for(const to of route.slice(0,-1).reverse())flyLeg(to);`);
 assert.ok(run("route.includes('Omicron Gamma')&&dist(homeHole.pos,[3882,0,19991])===0&&measured>100000&&large&&clear&&entryRanges.every(d=>d>15000&&d<17000)&&groundClear.every(d=>d>350&&d<400)"));
 assert.ok(run("p.system==='New York'&&!p.mission&&['Primus','Gammu'].every(n=>Object.values(p.notebook).some(e=>e.name===n&&e.landed))"));
});
test('docking on a large world requires its ring and an old in-flight save retains its local layout',()=>{
 const run=game(true);
 run(`p.system='Unknown Gamma';p.port=null;p.loc={pos:[600,0,350]};spawnLocal(true);
 const preserved=!p.twinWorldSurvey&&dist(flight.pos,p.loc.pos)===0&&!laneRoutePort('Primus').landingRing;
 p.port='Primus';spawnLocal(true);const body=laneRoutePort('Primus'),frame=berthFrame(body);
 const opposite=V.sub(body.pos,V.mul(frame.axis,body.r+80));`);
 assert.ok(run("preserved&&p.twinWorldSurvey&&!inInteractionRange(body,opposite)&&inInteractionRange(body,frame.exit)"));
});
test('the two outer horizons retain their docking fixes, open routes and off-world contract sites',()=>{
 const run=game(true);
 for(const [system,port] of [['Omicron Gamma','Crete'],['Unknown Alpha','Survey 01']]){
  run(`p.system=${JSON.stringify(system)};p.port=null;p.loc={pos:[30,60,90]};delete p.outerHorizonSurvey;spawnLocal(true)`);
  const ring=run(`berthFrame(laneRoutePort(${JSON.stringify(port)})).mouth`);
  assert.equal(run(`laneRoutePort(${JSON.stringify(port)}).r`),1140);
  run(`p.port=${JSON.stringify(port)};spawnLocal(true)`);
  assert.ok(run(`(()=>{
   const body=laneRoutePort(p.port),ring=${JSON.stringify(ring)};
   if(body.r!==42000||dist(berthFrame(body).mouth,ring)>1e-7||Math.abs(dist(ring,body.pos)-body.r-80)>1e-7)return false;
   const ports=world.filter(e=>['planet','station','gate','hole','wreck','rock','lane'].includes(e.kind)&&e!==body);
   if(ports.some(e=>dist(e.pos,body.pos)<=body.r+e.r))return false;
   for(let seed=0;seed<12;seed++){
    const survey=fieldSurveyLayout({def:{fieldSeed:seed,steps:[{targetName:p.port}]}});
    const sites=[...Object.values(survey.sites),...contractFlightSites(p.port,seed,3)];
    if(sites.some(pos=>dist(pos,body.pos)<body.r+1300))return false;
   }
   return true;
  })()`));
 }
});
test('Hearth keeps its physical ring, traffic chart and docking duration as its horizon grows',()=>{
 const run=game(true);run(`p=newPilot('classic');delete p.hearthHorizon;p.loc={pos:[200,240,60]};spawnLocal(true);
 const oldHome=laneRoutePort('Manhattan'),frame=berthFrame(oldHome),earlier=oldHome.r;
 const earlierRings=world.filter(e=>e.kind==='lane').map(e=>e.pos.slice());
 const craft={pos:V.add(frame.mouth,[25,50,75]),vel:[-12,-15,0]},arrival=dockingRoute(oldHome,craft);
 p.port='Manhattan';spawnLocal(true);const home=laneRoutePort('Manhattan'),now=berthFrame(home),route=dockingRoute(home,craft);
 const lanes=world.filter(e=>e.kind==='lane'),solids=world.filter(e=>e!==home&&['station','planet','gate','hole','wreck','rock','lane'].includes(e.kind));`);
 assert.ok(run("earlier===1140&&home.r===42000&&dist(frame.exit,now.exit)<.001&&dist(frame.mouth,now.mouth)<.001&&V.dot(frame.axis,now.axis)>.999999"));
 assert.ok(run("lanes.length===earlierRings.length&&lanes.every((e,i)=>dist(e.pos,earlierRings[i])<.001)&&solids.every(e=>dist(e.pos,home.pos)>home.r+e.r)"));
 assert.ok(run("Math.abs(route.duration-arrival.duration)<1e-8&&dist(dockingRoutePose(route,route.duration/2).pos,dockingRoutePose(arrival,arrival.duration/2).pos)<.001"));
});
test('frontier globes preserve the old approach and keep static traffic, lanes and generated jobs above ground',()=>{
 const run=game(true);
 run(`for(const [system,[radius]] of Object.entries(frontierHorizons)){
   p=newPilot('free');p.system=system;p.loc={pos:[125,10,35]};delete p.frontierHorizons;
   spawnLocal(true);
   const old=world.find(e=>e.kind==='planet'),frame=berthFrame(old);
   if(old.r!==1140)throw Error('Moved older pilot at '+system);
   p.port=old.name;spawnLocal(true);const body=laneRoutePort(p.port),ring=berthFrame(body);
   if(body.r!==radius||dist(frame.exit,ring.exit)>1e-6||V.dot(frame.axis,ring.axis)<.999999)throw Error('Shifted approach '+system);
   for(const e of world.filter(e=>e!==body)){
    if(dist(e.pos,body.pos)<=body.r+e.r)throw Error('Buried '+e.name);
    const mate=getE(e.mate);
    if(mate&&segmentGap(e.pos,mate.pos,body.pos)<=body.r+60)throw Error('Buried lane '+e.name);
   }
   for(let seed=0;seed<16;seed++){
    const layout=fieldSurveyLayout({def:{fieldSeed:seed,steps:[{targetName:body.name}]}});
    const sites=[...Object.values(layout.sites),...contractFlightSites(body.name,seed,3)];
    if(sites.some(pos=>dist(pos,body.pos)<=body.r+1300))throw Error('Buried job at '+system+' seed '+seed);
   }
  }`);
});

test('a merchant cruises around the far hemisphere and requests a slot only at the ring',()=>{
 const run=game(true);run(`const body=laneRoutePort('Manhattan'),b=berthFrame(body),merchant=world.find(e=>e.kind==='traffic');
 world=[body,laneRoutePort('Newark Station'),merchant];const axis=V.unit(V.sub(b.mouth,body.pos));
 merchant.pos=V.sub(body.pos,V.mul(axis,body.r+300));merchant.vel=[0,0,0];merchant.routeWait=0;
 let slotRange=Infinity,clearance=Infinity,tookCruise=false;
 for(let i=0;i<3500&&!merchant.docked;i++){
  updateNpcRoute(merchant,.1,body);tookCruise||=merchant.cruise;
  clearance=Math.min(clearance,dist(merchant.pos,body.pos)-body.r);
  if(merchant.npcPort&&slotRange===Infinity)slotRange=dist(merchant.pos,b.exit);
 }`);
 assert.ok(run("merchant.docked&&tookCruise&&clearance>25&&slotRange<22&&dist(merchant.pos,b.inside)<.001"));
});
test('the cabin projector starts online, survives shield hits and needs service after penetrating damage',()=>{
 const run=game(true,{sphereProjector:false});
 run(`mountViewer=()=>{};updateFlightConsole=()=>{};const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
 consoleCommand('Backslash');takeHit(1,'laser');`);
 assert.ok(run("projectorOnline()&&projectorIntegrity()===1&&flight.projectorCheckUntil>simTime&&flight.projectorHitAt===simTime"));
 run(`prefs.difficulty='Ace';p.shield=0;takeHit(maxHull()*.60,'laser');save();const savedSlot=p.slot;startPilot(savedSlot)`);
 assert.ok(run("p.hull>0&&!projectorOnline()"));
 run("p.hull=maxHull();p.credits=1000;const quote=supplies().repair[1];equipAction('supply','repair')");
 assert.ok(run("quote>0&&projectorIntegrity()===1&&p.credits===1000-quote&&supplies().repair[1]===0"));
 assert.ok(run("projectorGraticule().every(arc=>arc.every(point=>Math.abs(V.len(point)-projectorRadius)<1e-9))"));
});
test('the winding and a contact on the same bearing share a curved surface as the pilot turns and leans',()=>{
 const run=game();run(`flight.direction=V.basis();const w=1200,h=750,optics=aft=>cockpitOptics(w,h,{aft});
 const aligned=(aft,bank,lean)=>{
  renderer.cam.basis=V.basis(aft?Math.PI:0,.09,.06);flight.controlBank=bank;flight.consoleLean=lean;
  const opt=optics(aft),local=shellPoint(aft?Math.PI-.12:.12,.21),xyz=renderer.cam.basis.map(axis=>V.dot(local,axis));
  const expected=opt.field(local),contact=opt.contact({x:.5+.5*xyz[0]/(renderer.lens[0]*xyz[2]),y:.5-.5*xyz[1]/(renderer.lens[1]*xyz[2]),z:7000});
  return Math.hypot(expected[0]-contact[0],expected[1]-contact[1])<1e-7;
 };`);
 assert.ok(run('aligned(false,0,0)&&aligned(false,.6,.9)&&aligned(true,-.5,0)'));
 run("renderer.cam.basis=V.basis();flight.consoleLean=0;flight.controlBank=0;const angle=shellPoint(.42,.32),rest=optics(false).field(angle);flight.consoleLean=1;const shifted=optics(false).field(angle)");
 assert.ok(run('Math.hypot(rest[0]-shifted[0],rest[1]-shifted[1])>2&&optics(false).field([0,0,-.28])===null'));
 assert.ok(run(`projectorGraticule().some(arc=>arc.some((p,i)=>{
  if(i<4||i+4>=arc.length)return false;
  const [a,b,c]=[arc[i-4],p,arc[i+4]].map(optics(false).field);
  if(!a||!b||!c||[a,b,c].some(q=>q[0]<0||q[0]>w||q[1]<0||q[1]>h))return false;
  return Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/Math.hypot(c[0]-a[0],c[1]-a[1])>2;
 }))`));
});
test('the port emitter wakes once on launch, reaches the pilot first and the aft quarters last',()=>{
 const run=game();
 run(`const port=world.find(e=>e.kind==='station');p.port=port.name;mode='station';simTime=7;
 stationTransition('launch',port,()=>enterFlight(true));const powerAt=flight.projectorLaunchAt;
 const frontView=()=>{renderer.cam.basis=flight.direction;return cockpitOptics(1200,750,{aft:false})};
 const q=frontView().field(V.mul(projectorEmitter,projectorRadius)),head=frontView().emitterAngle(2*q[0]/1200-1,1-2*q[1]/750);
 renderer.cam.basis=[V.mul(flight.direction[0],-1),flight.direction[1],V.mul(flight.direction[2],-1)];
 const aft=cockpitOptics(1200,750,{aft:true}).emitterAngle(0,0);`);
 assert.equal(run('powerAt'),7);assert.equal(run('projectorIgnition().front'),0);
 assert.ok(run('head<.002&&aft>2.5&&projectorGraticule(true).length>=100'));
 run('simTime+=.95;const early=projectorIgnition();finishApproach();checkProjector()');
 assert.ok(run('early.front>head&&early.front<aft&&flight.projectorLaunchAt===powerAt&&projectorIgnition().front===early.front'));
 run('simTime+=1.7;flight.view="chase";flight.view="cockpit"');
 assert.equal(run('projectorIgnition()'),null);
 run('stationTransition("dock",port,()=>{});');assert.equal(run('flight.projectorLaunchAt'),7);
});
test('the projector derives its wire sections from each hull’s own vertices',()=>{
 const run=game();run(`const hull=Models.ship(0),sections=hullWireSections(hull);
 const points=new Set();
 for(let i=0;i<hull.p.length;i+=3)points.add(hull.p.slice(i,i+3).join(','));
 const unique=new Set(sections.flat().map(p=>p.join(',')));`);
 assert.ok(run("sections.length>=3&&sections.every(r=>r.length===8)&&unique.size>9&&[...unique].every(v=>points.has(v))"));
 assert.ok(run("hullWireSections(hull)===sections&&hullWireSections(Models.ship(1))!==sections"));
});
test('looking aft in the cockpit turns around the pilot seat and keeps each hull’s own rear glass',()=>{
 const run=game();run(`flight.pos=[15,108,90];flight.yaw=.42;flight.pitch=.23;flight.roll=-.31;
 flight.view='cockpit';const front=chaseCam(0);flight.rearLook=true;const aft=chaseCam(0);
 const frames=new Map();
 for(const [i,hull] of U.ships.entries()){
  const fit=cockpitFit(hull),path='art/cockpit-aft-'+fit.frame+'.webp';
  if(frames.has(fit.frame))continue;
  p.ship=i;Art.images.set(path,{complete:true,naturalWidth:1672});frames.set(fit.frame,pilotPlateFrame(1280,800).im===Art.image(path));
 }
 flight.view='chase';flight.cam=null;const exterior=chaseCam(0);`);
 assert.ok(run("dist(front.eye,aft.eye)<1e-8&&V.dot(front.basis[2],aft.basis[2])<-.9999&&V.dot(front.basis[1],aft.basis[1])>.9999"));
 assert.ok(run("frames.size===4&&[...frames.values()].every(Boolean)&&dist(exterior.eye,aft.eye)>10"));
});
test('both gate faces align to the bore and keep the arrival tunnel continuous',()=>{
 for(const side of [-1,1]){
  const run=game();run(`const gate=world.find(e=>e.kind==='gate'&&e.destination==='California');
  const b=V.basis(gate.yaw,gate.pitch,gate.roll);
  flight.pos=mountToWorld([1.3,.7,${side}*3.4],gate.pos,b,gate.scale);transitStart(gate);
  const duration=transit.duration;updateTransit(transit.align);`);
  assert.ok(run('dist(flight.pos,transit.pre)<1e-7&&V.dot(flight.direction[2],transit.axis)>.9999'));
  assert.ok(run('Math.abs(V.dot(V.sub(flight.pos,gate.pos),b[0]))<1e-7'));
  assert.ok(run('gateFieldState(gate,worldClock).charge>.999'));
  run('updateTransit(duration*.77)');assert.ok(run('jumpPresentation().opacity>.99'));
  run('updateTransit(duration*.23+.001)');assert.equal(run('p.system'),'California');
  assert.equal(run('jumpPresentation().phase'),run('duration'));
  run('updateFlight(.5)');assert.ok(run('jumpPresentation().opacity>0&&jumpPresentation().opacity<1'));
 }
});
test('gate metal stops a swept hull and projectiles while its energized opening remains flyable',()=>{
 const run=game();run(`world=[];const gate=add('gate','Bench gate',[0,0,100],{scale:25,yaw:0,r:55});
 const sweep=x=>{flight.pos=[x,0,145];flight.direction=V.basis();flight.vel=[0,0,150];sweepFlightSolids([x,0,50],flight.pos);return flight.pos[2]};`);
 assert.equal(run('sweep(0)'),145);assert.ok(run('sweep(52)<100'));
 assert.equal(run("projectileImpact({who:'player'},[0,0,0],[0,0,180])"),null);
 assert.equal(run("projectileImpact({who:'player'},[52,0,0],[52,0,180]).entity===gate"),true);
});

test('maneuver controls follow the selected contact, coupling, cancellation and cruise disruption',()=>{
 const run=game();
 run("let leader=world.find(e=>e.kind==='traffic'&&!isHostile(e)),lane=world.find(e=>e.kind==='lane');focusId=leader.id;pilotCommand('wing')");
 assert.equal(run('currentManeuver()'),'wing');
 run("keyFlight('F4',{})");assert.equal(run('currentManeuver()'),'manual');
 assert.equal(run("pilotControlState('dock',leader,'manual').available"),false);
 run("focusId=lane.id;flight.pos=V.add(lane.pos,[0,0,-350]);keyFlight('F3',{})");
 assert.equal(run('currentManeuver()'),'dock');run("pilotCommand('dock')");
 assert.equal(run('currentManeuver()'),'manual');
 run("flight.pos=lane.pos.slice();keyFlight('F3',{});");
 assert.equal(run('currentManeuver()'),'dock');
 assert.equal(run("pilotControlState('cruise',lane,'dock').available"),false);
 run('damageLane(lane,180);updateTransit(.02)');assert.equal(run('currentManeuver()'),'manual');
 run("pilotCommand('cruise');");assert.ok(run("pilotControlState('cruise',null,'manual').selected"));
 run("disruptPlayerCruise();keyFlight('Space',{})");assert.equal(run("pilotControlState('cruise',null,'manual').available"),false);
 assert.equal(run("pilotControlState('mouse',null,'manual').selected"),true);
 run("p.cruiseDisabled=0;focusId=leader.id;pilotCommand('goto');leader.dead=true");
 assert.equal(run('currentManeuver()'),'manual');assert.equal(run("pilotControlState('wing',target(),'manual').available"),false);
});

test('oblique jumps from either face cross on the signed normal with matching chase and hull axes',()=>{
 for(const side of [-1,1]){
  const run=game();run(`const gate=world.find(e=>e.kind==='gate');gate.yaw=.93;gate.pitch=.34;gate.roll=-.47;
  const b=V.basis(gate.yaw,gate.pitch,gate.roll),sign=${side};
  flight.pos=mountToWorld([1.95,.64,sign*.35],gate.pos,b,gate.scale);
  flight.vel=V.mul(b[2],-sign*145);flight.yaw=2.4;flight.roll=.47;
  transitStart(gate);const path=transit,axis=V.mul(b[2],-sign);
  let crossed=false,early=false,worst=0,skew=0;
  for(let i=0;transit&&transit.age<path.align+path.duration-.02;i++){
   updateTransit(.01);const rel=V.sub(flight.pos,gate.pos),z=V.dot(rel,axis);
   if(z>=0){crossed=true;early||=transit.age<path.align;worst=Math.max(worst,V.len(V.sub(rel,V.mul(axis,z))));
    skew=Math.max(skew,dist(axis,flight.direction[2]),dist(axis,chaseCam(.01).basis[2]),dist(axis,V.unit(flight.vel)))}
  }`);
  assert.equal(run('crossed&&!early'),true);assert.ok(run('worst')<1e-8);assert.ok(run('skew')<1e-10);
 }
});
test('in-plane gate entry honors forward or reverse momentum and uses the nose at rest',()=>{
 const run=game();run(`const gate=world.find(e=>e.kind==='gate');gate.yaw=1.12;gate.pitch=.26;const b=V.basis(gate.yaw,gate.pitch);
 flight.pos=mountToWorld([1,0,0],gate.pos,b,gate.scale);flight.direction=b;`);
 for(const speed of [-24,0,10]){
  run(`transit=null;flight.vel=V.mul(b[2],${speed});transitStart(gate)`);
  assert.ok(run('V.dot(b[2],transit.axis)')*(speed<0?-1:1)>1-1e-10);
 }
});
test('every catalog hull has a stable cockpit fit and all projected display corners land on their bezels',()=>{
 const run=game();run(`const fits=U.ships.map(cockpitFit);let error=0,depth=1;
 for(const fit of fits)for(const quad of Object.values(deckCorners(fit))){
  const w=480,h=222,m=deckProjection(quad,w,h),corners=[[0,0],[w,0],[w,h],[0,h]];
  corners.forEach(([x,y],i)=>{
   const z=m[3]*x+m[7]*y+1;depth=Math.min(depth,z);
   error=Math.max(error,Math.hypot((m[0]*x+m[4]*y+m[12])/z-quad[i][0],(m[1]*x+m[5]*y+m[13])/z-quad[i][1]));
  });
 }`);
 assert.equal(run('new Set(fits.map(f=>JSON.stringify(f))).size'),run('U.ships.length'));
 assert.equal(run('fits.every((f,i)=>f===cockpitFit(U.ships[i]))'),true);
 assert.equal(run('new Set(fits.map(f=>f.frame)).size'),4);
 assert.ok(run('error')<1e-10);assert.ok(run('depth')>.4);
});

test('civilian and player dock through the same fixed aperture from either side of a station or planet',()=>{
 for(const kind of ['station','planet']){
  const run=game();run(`const port=world.find(e=>e.kind==='${kind}'&&hasFixedBerth(e)),b=berthFrame(port);
   const signs=[[0,0,1],[.7,.6,-.2],[0,0,-1],[.95,-.02,.28]];
   let strike=null,alignment=1,crossings=0,maxEntryError=0,maxVelocityError=0,maxSide=0;
   for(const [i,offset] of signs.entries()){
    const dir=V.unit(mountToWorld(offset,[0,0,0],b.basis,1));
    flight.pos=V.add(port.pos,V.mul(dir,port.r+83));flight.vel=V.mul(dir,-38);
    const craft={pos:flight.pos.slice(),vel:flight.vel.slice(),yaw:.6,pitch:-.18,roll:.19};
    const route=dockingRoute(port,craft),trader=add('traffic','Visiting freighter',craft.pos.slice(),{...craft,model:7,scale:4.8});
    startNpcPortVisit(trader,port);
    maxEntryError=Math.max(maxEntryError,dist(route.final.end,trader.npcPort.end),dist(route.final.end,b.inside));
    const origin=dockingRoutePose(route,0);maxEntryError=Math.max(maxEntryError,dist(origin.pos,craft.pos),dist(origin.vel,craft.vel));
    let prev=origin.pos;
    // Check the aperture at flight-frame intervals even after a long orbital arc.
    const times=new Set(Array.from({length:240},(_,j)=>route.duration*(j+1)/240));
    for(let remain=.05;remain<Math.min(2,route.duration);remain+=.05)times.add(route.duration-remain);
    if(route.transfer){
     const endOfArc=route.transfer.duration+route.brake+route.hold+route.arcTime;
     for(let age=endOfArc;age<route.duration;age+=.05)times.add(age);
    }
    let j=0;
    for(const age of [...times].sort((a,b)=>a-b)){
     j++;const pose=dockingRoutePose(route,age),delta=V.sub(pose.pos,prev),at=V.sub(pose.pos,b.mouth);
     if(V.len(delta)>1e-5&&berthSurface(port,prev,V.unit(delta),V.len(delta)))strike=[i,j,age];
     if(age>(route.transfer?.duration||0)+route.brake+route.hold+route.arcTime&&V.dot(at,b.axis)<9&&V.dot(at,b.axis)>-12){
      const heading=dockingAttitude(route,age,craft.yaw,craft.pitch,craft.roll).basis[2];alignment=Math.min(alignment,-V.dot(heading,b.axis));
      maxSide=Math.max(maxSide,V.len(V.sub(at,V.mul(b.axis,V.dot(at,b.axis)))));crossings++;
     }
     if(j%19===0){const eps=.00001,derivative=V.mul(V.sub(dockingRoutePose(route,age+eps).pos,dockingRoutePose(route,age-eps).pos),.5/eps);maxVelocityError=Math.max(maxVelocityError,dist(derivative,pose.vel));}
     prev=pose.pos;
    }
    trader.dead=true;
   }`);
  assert.equal(run('strike'),null);assert.ok(run('crossings')>3);
  assert.ok(run('alignment')>1-1e-9);assert.ok(run('maxSide')<1e-7);assert.ok(run('maxEntryError')<1e-8);assert.ok(run('maxVelocityError')<1e-4);
 }
});
test('the planetary ring catches swept wings but the center remains clear and opens toward the planet',()=>{
 const run=game();run(`const port=world.find(e=>e.kind==='planet'),b=berthFrame(port),ray=V.mul(b.axis,-1);
  const cast=x=>berthSurface(port,mountToWorld([x,0,24],b.mouth,b.basis,1),ray,45);
  const from=mountToWorld([31,0,24],b.mouth,b.basis,1);flight.pos=V.add(from,V.mul(ray,48));flight.vel=V.mul(ray,160);flight.direction=lookAt(from,flight.pos).basis;sweepFlightSolids(from,flight.pos);`);
 assert.equal(run('cast(0)'),null);assert.ok(run('cast(32).distance')<31);assert.ok(run('dist(from,flight.pos)')<24);
});

test('full hull sweep catches a thin strut between probes and permits flight past its edge',()=>{
 const run=game();run(`const face=(a,b,c)=>({p:[...a,...b,...c]});
 const wing=face([-6,-2,0],[6,-2,0],[0,3,0]),strut=face([0,-.25,0],[.15,.2,0],[-.12,.22,0]);
 const b=V.basis(.43,-.27,.19),from=[230,16,-81],to=mountToWorld([0,0,25],from,b,1);
 const sweep=x=>sweepHullMesh(wing,from,to,b,1,strut,mountToWorld([x,.65,10],from,b,1),b,1);
 const contact=sweep(2.2),outside=sweep(8);
 const flatA=[[0,0,0],[1,0,0],[0,1,0]],flatB=[[2,0,0],[3,0,0],[2,1,0]];
 const plane=sweptTriangleContact(flatA,flatB,[2,0,0]),miss=sweptTriangleContact(flatA,flatB,[0,2,0]);
 const globe=(x,y)=>sweepHullSphere(wing,from,to,b,1,mountToWorld([x,y,15],from,b,1),3);`);
 assert.ok(Math.abs(run('contact.distance')-10)<1e-7);assert.ok(run('V.dot(contact.normal,b[2])')<-.99);assert.equal(run('outside'),null);
 assert.ok(Math.abs(run('plane.time')-.5)<1e-8);assert.equal(run('miss'),null);
 assert.ok(Math.abs(run('globe(2,.55).distance')-12)<1e-7);
 assert.ok(Math.abs(run('globe(0,4).distance')-(15-Math.sqrt(8)))<1e-7);
 assert.ok(Math.abs(run('globe(0,-3).distance')-(15-Math.sqrt(8)))<1e-7);
 assert.equal(run('globe(12,0)'),null);
});

test('Go To plans a tangent before a large planet enters the old center range and avoids transit hardware',()=>{
 const run=game();run(`world=[];const navFix=add('beacon','Far fix',[0,0,5000],{r:1}),planet=add('planet','Large world',[0,0,1750],{r:1120,scale:1120});
 flight.pos=[0,0,0];flight.speed=500;const turn=autopilotObstacle(navFix,flight);
 const tangent=V.unit(V.sub(turn,flight.pos)),closest=V.len(V.sub(planet.pos,V.mul(tangent,V.dot(planet.pos,tangent))));
 planet.dead=true;const gate=add('gate','Crossing',[0,0,300],{r:80,scale:30,yaw:0,pitch:0,roll:0});
 flight.speed=90;const aperture=autopilotObstacle(navFix,flight);
 const blocked=Array.from({length:31},(_,i)=>i+42).find(x=>{flight.pos=[x,0,0];navFix.pos=[x,0,700];return transitFrameContact(gate,flight.pos,[0,0,1],700)});
 flight.pos=[blocked,0,0];navFix.pos=[blocked,0,700];const avoid=autopilotObstacle(navFix,flight);`);
 assert.ok(run('turn!==null&&closest>=planet.r'));assert.equal(run('aperture'),null);assert.ok(run('Number.isFinite(blocked)&&!!avoid'));
 run(`gate.dead=true;planet.dead=false;navFix.pos=[0,0,5000];flight.pos=[0,0,0];flight.vel=[0,0,500];flight.speed=500;flight.yaw=0;flight.pitch=0;flight.throttle=1;
  maneuver('goto',navFix);let clearance=Infinity;
  for(let i=0;i<1800&&flight.auto;i++){updateFlight(1/30);clearance=Math.min(clearance,dist(flight.pos,planet.pos)-planet.r);}`);
 assert.equal(run('flight.auto'),null);assert.ok(run('clearance')>10);assert.ok(run('dist(flight.pos,navFix.pos)')<80);
});

test('rocks sharing a geological template keep individual fractures and bedding after a return flight',()=>{
 const run=game(true);
 run(`p.system='New York';spawnLocal();const field=world.filter(e=>e.kind==='rock'),twins=field.filter(e=>e.model===field[0].model).slice(0,2);
 const [a,b]=twins,[ma,mb]=twins.map(asteroidMesh),v=asteroidVariant(a),base=asteroidTemplate(a),seed=a.geologySeed;`);
 assert.ok(run('twins.length===2&&a.geologySeed!==b.geologySeed&&asteroidTemplate(b)===base'));
 assert.ok(run('ma.p.some((x,i)=>Math.abs(x-mb.p[i])>.16)&&ma.c.some((x,i)=>Math.abs(x-mb.c[i])>.06)'));
 assert.ok(run(`Array.from({length:32},(_,j)=>j*39).every(i=>dist(cleavedRockPoint(base.p.slice(i,i+3),v),ma.p.slice(i,i+3))<1e-6&&Math.abs(V.len(ma.n.slice(i,i+3))-1)<1e-6)`));
 run("p=JSON.parse(JSON.stringify(p));p.system='California';spawnLocal();p.system='New York';spawnLocal(true);const after=world.find(e=>e.geologySeed===seed),recovered=asteroidMesh(after)");
 assert.ok(run('after!==a&&ma.p.every((x,i)=>x===recovered.p[i])&&ma.c.every((x,i)=>x===recovered.c[i])'));
});
test('asteroid shots and moving hulls follow the same rotating rock surface as the renderer',()=>{
 const run=game();run(`world=[];const rock=add('rock','Ice outcrop',[0,0,50],{model:4,ice:true,scale:20,r:30,yaw:.6,spin:.12});
 const ray=[0,0,1],from=[0,0,0],depth=()=>entityRayHit(from,ray,rock);
 const initialDepth=depth(),outerGap=entityRayHit([29,0,0],ray,rock);
 worldClock+=5;const later=depth(),reference=orientedMeshContact(asteroidMesh(rock),rock.pos,asteroidBasis(rock),20,from,ray).distance;
 flight.direction=V.basis();flight.vel=[0,0,200];flight.pos=[0,0,85];sweepFlightSolids(from,flight.pos);`);
 assert.equal(run('outerGap'),null);assert.ok(Math.abs(run('later-reference'))<1e-8);assert.ok(Math.abs(run('later-initialDepth'))>.01);
 assert.ok(run('flight.pos[2]>0&&flight.pos[2]<later'));assert.ok(run('asteroidMesh(rock)!==Models.rock(15,true)&&asteroidMesh(rock)===asteroidMesh(rock)'));
});

test('a moving fitted freighter strikes an idle pilot and clears the same pilot overhead',()=>{
 for(const height of [0,22]){
  const run=game();run(`world=[];flight.engineKill=true;flight.throttle=0;flight.pos=[0,0,0];p.shield=maxShield();
   const ferry=add('traffic','Ferry',[-35,${height},0],{model:7,scale:4.6,r:13,pace:95,yaw:Math.PI/2,vel:[95,0,0]});
   for(let i=0;i<100;i++)updateFlight(1/120);`);
  assert.equal(run('p.shield<maxShield()'),height===0);
  assert.equal(run('flight.pos[0]>40&&flight.vel[0]>40'),height===0);
 }
});

test('pilots can fly repeated loops in either direction without a camera flip at the poles',()=>{
 const run=game();run(`world=[add('waypoint','Far buoy',[0,0,20000])];spawnClock=1e7;`);
 for(const view of ['cockpit','chase'])for(const sign of [-1,1]){
  const result=run(`(()=>{flight=newFlight();flight.view='${view}';keys.clear();keys.add(${sign}===1?'ArrowUp':'ArrowDown');
   let previous=flight.direction,camera=chaseCam(1/120),arc=0,minDot=1,high=0,low=0;
   for(let i=0;i<3000&&arc<4*Math.PI;i++){updateFlight(1/120);const next=flight.direction,now=chaseCam(1/120);
    arc+=Math.atan2(V.len(V.cross(previous[2],next[2])),V.dot(previous[2],next[2]));
    minDot=Math.min(minDot,...now.basis.map((axis,k)=>V.dot(axis,camera.basis[k])));
    high=Math.max(high,next[2][1]);low=Math.min(low,next[2][1]);previous=next;camera=now;
   }return {arc,minDot,high,low,forward:previous[2][2]};})()`);
  assert.ok(result.arc>=4*Math.PI&&result.minDot>.995&&result.high>.999&&result.low<-.999&&result.forward>.999);
 }
});

test('Go To takes the short arc across either pole and keeps the cockpit upright relative to its own deck',()=>{
 for(const sign of [-1,1]){
  const run=game(),result=run(`(()=>{
   const sign=${sign};world=[];const origin=flight.pos.slice();
   flight.vel=[0,0,0];flight.pitch=sign*Math.PI*85/180;flight.yaw=0;flight.roll=flight.controlBank=0;
   flight.direction=V.basis(0,flight.pitch);const right=flight.direction[0];
   const goal=add('waypoint','Polar fix',V.add(origin,V.mul(V.basis(Math.PI,flight.pitch)[2],3000)),{r:0});
   flight.auto=goal.id;flight.autoMode='goto';let length=0,minimumRight=1;
   for(let i=0;i<120;i++){
    const before=flight.direction;updateFlight(1/120);
    length+=Math.atan2(V.len(V.cross(before[2],flight.direction[2])),V.dot(before[2],flight.direction[2]));
    minimumRight=Math.min(minimumRight,V.dot(right,flight.direction[0]));
   }
   return [length,minimumRight,V.dot(flight.direction[2],V.unit(V.sub(goal.pos,flight.pos))),flight.direction[2][2]];
  })()`);
  assert.ok(result[0]>.12&&result[0]<.20&&result[1]>.999&&result[2]>.999&&result[3]<0);
 }
});

test('an inverted pilot reloads with the same orientation and can yaw at the zenith',()=>{
 const run=game(true);run(`flight.yaw=.37;flight.pitch=Math.PI/2;flight.roll=Math.PI;flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll);
  const right=flight.direction[0],nose=flight.direction[2];steerPilot(flight,.15,0,-.1,1/60);
  const before=flight.direction;let stored;localStorage.setItem=(k,v)=>{if(k===slotKey('free'))stored=v};save();
  localStorage.getItem=k=>k===slotKey('free')?stored:null;startPilot('free');`);
 assert.ok(run('V.dot(before[2],right)>.14&&V.dot(before[2],nose)>.98'));
 assert.ok(run('before.every((axis,k)=>V.dot(axis,flight.direction[k])>.999999)'));
});

test('the Leeds gate releases outside the Waterloo lane hardware with steering and throttle available',()=>{
 const run=game();run(`p.system='Leeds';spawnLocal();enterFlight();const gate=world.find(e=>e.destination==='New London');
  flight.pos=V.sub(gate.pos,[0,0,65]);flight.mouseFlight=true;keys.add('KeyW');
  transitStart(gate);updateTransit(transit.align+transit.duration+.01);
  const release=flight.pos.slice(),axis=flight.direction[2];mouse.inside=false;
  for(let i=0;i<240;i++)updateFlight(1/120);`);
 assert.ok(run("p.system==='New London'&&!transit&&flight.mouseFlight&&keys.has('KeyW')"));
 assert.ok(run('flight.speed>70&&V.dot(V.sub(flight.pos,release),axis)>125&&flight.lastHit<0'));
});

test('system gate and jump hole release corridors clear nearby planets, stations, rocks and lane hardware',()=>{
 const run=game();
 assert.deepEqual(JSON.parse(run(`JSON.stringify((()=>{
  let count=0;const blocked=[];
  for(const system of systems){p.system=system.name;spawnLocal();
   for(const gate of world.filter(e=>e.kind==='gate'||e.kind==='hole')){
    const inward=V.unit(V.mul(gate.pos,-1)),axis=gate.kind==='gate'?gateTravelAxis(gate,inward,inward):inward;
    const from=portalReleasePosition(gate,axis),to=V.add(from,V.mul(axis,180));count++;
    for(const e of world)if(e!==gate&&['gate','lane','station','rock','planet'].includes(e.kind)){
     const radius=hasFixedBerth(e)?berthBodyRadius(e):e.kind==='rock'?e.scale*1.4:e.r;
     if(segmentGap(from,to,e.pos)<radius+10)blocked.push(system.name+' / '+e.name);
    }
   }
  }
  return {surveyed:count>200,blocked};
 })())`)),{surveyed:true,blocked:[]});
});

test('Go To approaches the station berth and planetary ring from the far side',()=>{
 for(const kind of ['station','planet']){
  const run=game();run(`const port=world.find(e=>e.kind==='${kind}'),frame=berthFrame(port);
   world=[port];spawnClock=1e6;flight.pos=V.sub(port.pos,V.mul(frame.axis,frame.body+1700));
   const deadline=120+Math.PI*port.r/565;
   maneuver('goto',port);for(let seconds=0;seconds<deadline&&flight.auto;seconds+=.05)updateFlight(.05);
   const gap=dist(flight.pos,frame.exit);maneuver('dock',port);`);
  assert.ok(run("gap<25&&flight.lastHit<0&&mode==='approach'&&flight.sequence.port===port"));
 }
});

test('courier trials retain their long turning legs and timer across reload and retry',()=>{
 const run=game(true);run(`p.mission={source:'job',system:p.system,step:0,n:0,def:{title:'Courier circuit',
  system:p.system,steps:[{kind:'race',count:8,system:p.system},{kind:'dock',targetName:world[0].name,system:p.system}]}};
  buildStage(false);const c=p.mission.courierCourse,layout=JSON.stringify(c.gates);
  const gaps=c.gates.slice(1).map((e,i)=>dist(e.pos,c.gates[i].pos));
  const g=world.find(e=>e.courierGate),axis=V.basis(g.yaw,g.pitch)[2];const before=V.sub(g.pos,V.mul(axis,60)),after=V.add(g.pos,V.mul(axis,60));
  flight.pos=after.slice();updateLocalWorld(.1,before);updateLocalWorld(2);
  const remaining=c.remaining;flight.pos=[500,700,900];buildStage(false);`);
 assert.ok(run('gaps.length===7&&Math.min(...gaps)>=830&&Math.max(...gaps)>1300&&dist(c.gates[0].pos,c.gates[7].pos)>4000'));
 assert.ok(run('p.mission.n===1&&ringTime===remaining&&remaining<c.limit'));
 assert.ok(run('!passedCourierGate(g,after,before)&&!passedCourierGate(g,V.add(before,[0,150,0]),V.add(after,[0,150,0]))'));
 run(`let stored;localStorage.setItem=(k,v)=>{if(k===slotKey('free'))stored=v};save();localStorage.getItem=k=>k===slotKey('free')?stored:null;
  startPilot('free');`);
 assert.ok(run('p.mission.n===1&&JSON.stringify(p.mission.courierCourse.gates)===layout&&Math.abs(ringTime-remaining)<.001'));
 run('ringTime=.1;updateLocalWorld(.2);updateLocalWorld(10)');
 assert.ok(run('p.mission.n===0&&JSON.stringify(p.mission.courierCourse.gates)===layout&&ringTime===c.limit'));
});

test('Go To yields to crossing traffic then reaches the selected waypoint',()=>{
 const run=game();run(`world=[];flight.pos=[0,0,-190];flight.vel=[0,0,90];flight.speed=90;
  const ferry=add('traffic','Slate ferry',[-85,0,0],{model:7,scale:4.6,r:13,pace:43,yaw:Math.PI/2,vel:[43,0,0]});
  const fix=add('waypoint','Watch buoy',[0,0,420],{r:1});maneuver('goto',fix);
  let held=0,gap=Infinity,named=false;for(let i=0;i<1800&&flight.auto;i++){
   updateFlight(1/120);gap=Math.min(gap,dist(ferry.pos,flight.pos));
   if(flight.trafficHold===ferry.id){held++;named ||= flightDriveStatus().includes(ferry.name);}
  }`);
 assert.ok(run('held>100&&named&&gap>40&&flight.lastHit<0'));
 assert.ok(run('!flight.auto&&!flight.trafficHold&&dist(flight.pos,fix.pos)<85'));
});

test('Go To passes an oncoming routed freighter and returns to its original heading',()=>{
 const run=game();run(`world=[];flight.pos=[0,0,-240];flight.vel=[0,0,85];flight.speed=85;
  const south=add('station','South landing',[0,0,-1100],{r:40});add('station','Outward',[1300,0,900],{r:35});
  const ferry=add('traffic','Southbound',[0,0,160],{model:7,r:13,scale:4.6,yaw:Math.PI,vel:[0,0,-80],routeDestination:south.id});
  const fix=add('waypoint','North buoy',[0,0,520],{r:1});maneuver('goto',fix);
  let gap=Infinity,detour=0;for(let i=0;i<2000&&flight.auto;i++){
   updateFlight(1/120);gap=Math.min(gap,dist(ferry.pos,flight.pos));detour=Math.max(detour,Math.abs(flight.pos[0]));
  }`);
 assert.ok(run('flight.lastHit<0&&gap>30&&detour>20&&!flight.auto&&dist(fix.pos,flight.pos)<85'));
});

test('two mobile ships share a swept impact even when they cross in one step',()=>{
 const run=game();run(`world=[];flight.pos=[1000,0,0];
  const left=add('traffic','Eastbound',[18,0,0],{model:0,yaw:Math.PI/2,scale:2,vel:[90,0,0]});
  const right=add('traffic','Westbound',[-18,0,0],{model:0,yaw:-Math.PI/2,scale:2,vel:[-90,0,0]});
  resolveMovingTraffic([[right,[18,0,0]],[left,[-18,0,0]]],null,.4);`);
 assert.ok(run('left.pos[0]<right.pos[0]&&left.vel[0]<90&&right.vel[0]>-90'));
 assert.ok(run('V.len(V.add(left.vel,right.vel))<1e-7'));
});

test('pilots starting embedded can separate without being caught by interior faces',()=>{
 const run=game();run(`world=[];flight.pos=[1000,0,0];
  const a=add('traffic','Returning escort',[-.2,0,0],{model:5,scale:3,r:7});
  const b=add('traffic','Wing pilot',[.2,0,0],{model:5,scale:3,r:7});
  a.trafficContact={id:b.id,normal:[-1,0,0]};b.trafficContact={id:a.id,normal:[1,0,0]};
  let previous=0,opening=true;for(let i=0;i<48;i++){
   updateLocalWorld(1/60);const gap=dist(a.pos,b.pos);opening &&= gap>=previous-.0001;previous=gap;
  }`);
 assert.ok(run('opening&&previous>20'));
});

test('routed freighters resolve a crossing with one yielding and both continuing',()=>{
 const run=game();run(`world=[];flight.pos=[0,1500,0];
  const east=add('station','East pier',[900,0,0],{r:35}),north=add('station','North pier',[0,0,900],{r:35});
  const a=add('traffic','Alder',[-150,0,0],{model:7,r:13,scale:4.6,yaw:Math.PI/2,vel:[75,0,0],routeDestination:east.id});
  const b=add('traffic','Birch',[0,0,-150],{model:7,r:13,scale:4.6,yaw:0,vel:[0,0,75],routeDestination:north.id});
  let gap=Infinity,holds=0,both=false;for(let i=0;i<540;i++){
   updateLocalWorld(1/60);if(b.trafficHold===a.id)holds++;both ||= !!(a.trafficHold&&b.trafficHold);
   gap=Math.min(gap,dist(a.pos,b.pos));
  }`);
 assert.ok(run('holds>10&&!both&&gap>30'));
 assert.ok(run('a.pos[0]>100&&b.pos[2]>100'));
});

test('contact warmup yields between meshes and abandons a previous flight',()=>{
 const run=game();run(`const idle=[];globalThis.requestIdleCallback=fn=>idle.push(fn);
  p.system='Honshu';spawnLocal();const stale=idle.shift();spawnLocal();
  const ready={didTimeout:false,timeRemaining:()=>10},busy={didTimeout:false,timeRemaining:()=>0};
  stale(ready);const afterStale=idle.length;
  idle.shift()(busy);const before=meshContactTrees.has(Landmarks.yardHoist());
  let turns=0;while(idle.length&&turns++<40)idle.shift()(ready);`);
 assert.equal(run('afterStale'),1);assert.equal(run('before'),false);
 assert.ok(run('turns>3&&turns<40&&idle.length===0&&meshContactTrees.has(Landmarks.yardHoist())&&meshContactTrees.has(shipMesh(ship().model))'));
});

test('the Waylark launcher catches a crane cable on a pass where its hull clears',()=>{
 const run=game();run(`p.system='Honshu';spawnLocal();enterFlight();
  const yard=laneRoutePort('Yukawa Shipyard');world=[yard];flight.direction=V.basis(0,1.55,0);
  const rot=V.basis(yard.yaw,yard.pitch,yard.roll),cable=mountToWorld([4.7604,1.57,2.506],yardWorksCenter(yard,rot),rot,yard.scale);
  const from=V.add(cable,[1,-3.5,-10.37]),end=V.add(from,[0,0,10]);flight.pos=from;flight.speed=90;
  const avoid=autopilotObstacle({pos:end},flight),sight=berthSurface(yard,from,[0,0,1],10);flight.pos=end;
  const contact=(part,anchor,axes,size)=>berthBodyContact(yard,(fixed,pos,basis,scale)=>
   sweepHullMesh(part,V.sub(anchor,[0,0,10]),anchor,axes,size,fixed,pos,basis,scale));
  const hull=contact(shipMesh(ship().model),end,flight.direction,pilotHullScale);
  const launcher=contact(Items.launcherRack(U.secondaries[p.secondary]),missileRackPosition(),missileRackFrame().basis,.36);
  const fitted=berthBodyContact(yard,fittedPilotSweep(from,end).mesh);
  flight.vel=[0,0,120];const shield=p.shield;sweepFlightSolids(from,end);
  const stop=dist(from,flight.pos),damaged=p.shield<shield;
  const sparks=debris.filter(q=>q.streak),nearCable=sparks.every(q=>Math.hypot(q.pos[0]-cable[0],q.pos[2]-cable[2])<1.7);
  flight.pos=V.add(end,[6,0,0]);const clear=flight.pos.slice();sweepFlightSolids(V.add(from,[6,0,0]),clear);`);
 assert.equal(run('hull'),null);assert.equal(run('sight'),null);assert.ok(run('!!avoid'));assert.ok(run('launcher.distance>8&&launcher.distance<10'));
 assert.ok(run("fitted.fitting==='Launcher'&&stop<=fitted.distance&&stop>fitted.distance-.6&&damaged"));
 assert.ok(run('dist(clear,flight.pos)<.0001&&sparks.length>0&&nearCable'));
 run(`flight.direction=V.basis();const gunStart=V.add(cable,[2.68,-.35,-9.5]);flight.pos=V.add(gunStart,[0,0,10]);
  const graze=()=>berthBodyContact(yard,fittedPilotSweep(gunStart,flight.pos).mesh);
  flight.mountAim={0:{axis:[0,0,1]}};const barrel=graze();
  flight.mountAim[0].axis=V.unit([.7,0,.714]);const slewed=graze();`);
 assert.equal(run('barrel.fitting'),'Gun 1');assert.equal(run('slewed'),null);
});

test('weapon fire and a fitted ship distinguish Amber Rest slip crossbars from open bays',()=>{
 const run=game();run(`world=[];const frame=add('kesselFrame','Fitting slip 1',[0,0,0],{size:[12,18,205],r:105});
  const down=[0,-1,0],ray=z=>entityRayHit([0,30,z],down,frame);
  const metal=ray(0),opening=ray(5.22);const pass=(z,roll=0)=>{
   const start=[.1,30,z],end=[.1,-30,z];flight.pos=end;flight.direction=V.basis(0,0,roll);flight.vel=V.mul(down,110);
   sweepFlightSolids(start,end);return dist(start,flight.pos);
  };const stopped=pass(0),level=pass(5.22),through=pass(5.22,.4);
  const far=add('kesselFrame','Far crossbar',[0,-15,0],{size:[12,18,205],r:105});
  world=[far,frame];const reversed=pass(0);`);
 assert.ok(run('metal>20&&metal<23&&opening===null'));assert.ok(run('stopped<metal&&level<60&&Math.abs(through-60)<.0001'));
 assert.ok(run('Math.abs(reversed-stopped)<.0001'));
});

test('Quiet Landing cranes, boarding car and retracting bridge share flight and weapon collision surfaces',()=>{
 const run=game();run(`p.system='Honshu';spawnLocal();enterFlight();const yard=laneRoutePort('Yukawa Shipyard');world=[yard];
  const rot=V.basis(yard.yaw,yard.pitch,yard.roll),local=(x,y,z)=>mountToWorld([x,y,z],yardWorksCenter(yard,rot),rot,yard.scale),down=V.mul(rot[1],-1);
  const depth=(x,z)=>entityRayHit(local(x,3.2,z),down,yard);
  const crane=depth(4.66,2.6),gap=depth(3,1.25),bridge=depth(2.505,.28);
  p.mission={expeditionState:{leg:'yardRaid',phase:'board',age:6.5}};const cabin=depth(2.505,.28);
  p.mission=null;p.heronSecured=true;const retracted=depth(2.505,.28);
  const cross=x=>{const start=local(x,3.2,x===3?1.25:2.6),end=V.add(start,V.mul(down,220));
   flight.pos=start;flight.speed=90;const avoid=autopilotObstacle({pos:end},flight);
   flight.direction=rot;flight.vel=V.mul(down,200);flight.pos=end;sweepFlightSolids(start,flight.pos);
   return {avoid:!!avoid,travel:dist(start,flight.pos)};};
  const metal=cross(4.66),clear=cross(3);`);
 assert.ok(run('crane>0&&gap===null&&cabin<bridge&&bridge>0&&retracted===null'));
 assert.ok(run('metal.avoid&&metal.travel<crane&&!clear.avoid&&Math.abs(clear.travel-220)<.001'));
 run(`const mark=add('waypoint','Opposite side of crane',local(4.65,-4,2.6),{r:1});
  flight=newFlight();flight.pos=local(4.65,3.8,2.6);flight.pitch=-1.49;flight.direction=V.basis(0,flight.pitch);
  let impacts=0;const resolve=resolveHullImpact;resolveHullImpact=(...args)=>{impacts++;resolve(...args)};
  maneuver('goto',mark);for(let i=0;i<1800&&flight.auto;i++)updateFlight(1/30);`);
 assert.ok(run('!flight.auto&&impacts===0&&dist(flight.pos,mark.pos)<80'));
});

test('Go To clears the visitor side of the cranes on its way to the outer siding',()=>{
 const run=game();
 run(`p.system='Honshu';p.ship=U.ships.findIndex(h=>h.weaponClass===5&&h.mounts>=3);spawnLocal();enterFlight();
  const yard=laneRoutePort('Yukawa Shipyard'),center=yardWorksCenter(yard,V.basis(yard.yaw,yard.pitch,yard.roll));
  world=[yard];flight.pos=V.add(center,[-29,-4,53]);flight.yaw=.65;flight.pitch=.4;
  flight.direction=V.basis(flight.yaw,flight.pitch);flight.throttle=0;
  const mark=add('waypoint','Outer siding',V.add(center,[1300,40,-1400]),{r:6});
  maneuver('goto',mark);for(let i=0;i<800&&flight.auto;i++)updateFlight(.05);`);
 assert.ok(run('!flight.auto&&dist(flight.pos,mark.pos)<80'));
});

test('a freighter starting between the cranes clears the gantry before its visitor approach',()=>{
 const run=game();run(`p.system='Honshu';p.ship=U.ships.findIndex(s=>s.name==='Bale');spawnLocal();
  const yard=laneRoutePort('Yukawa Shipyard'),rot=V.basis(yard.yaw,yard.pitch,yard.roll);
  for(const point of [[1.837,1.098,.581],[2.931,.857,-1.286]]){
   const craft={pos:mountToWorld(point,yardWorksCenter(yard,rot),rot,yard.scale),vel:[0,0,0],yaw:0,pitch:0,roll:0};
   const route=dockingRoute(yard,craft);if(!route?.escape)throw Error('Missing escape from '+point);
   const legEnd=route.brake+route.hold+route.escape.duration;
   if(dist(dockingRoutePose(route,legEnd).pos,route.escape.end)>.001)throw Error('Discontinuous escape');
   let prev=craft.pos;
   for(let i=1;i<=80;i++){
    const t=route.duration*i/80,next=dockingRoutePose(route,t).pos,att=dockingAttitude(route,t,0,0,0);
    const hit=berthBodyContact(yard,(mesh,pos,basis,size)=>sweepHullMesh(shipMesh(ship().model),prev,next,att.basis,pilotHullScale,mesh,pos,basis,size));
    if(hit)throw Error('Hit gantry from '+point+' at '+t);prev=next;
   }
   if(dist(prev,route.frame.inside)>.001)throw Error('Missed visitor berth');
  }`);
});

test('campaign berths clear the equipped Bale, open their pressure shutters and retain deck roll on departure',()=>{
 for(const [name,scale,r,flag] of [['Battleship Night Ferry',43,88,'carrier'],['Battleship Wager',32,104,'wagerShip'],['Bellwether Mine',90,98,'bellStation'],['Willard Research Station',43,46,'special'],['Prison Station Mitchell',37,118,'prisonWard'],['Battleship Platte',74,162,'carrier'],['Yukawa Shipyard',45,277,'yardGantry']]){
  const model=['Battleship Platte','Battleship Wager'].includes(name)?36:37;
  const portData={scale,r,model,yaw:.62,pitch:.15,roll:-.28,carrier:flag==='wagerShip'||flag==='carrier',[flag]:true};
  const run=game();const result=run(`(()=>{
   p.ship=U.ships.findIndex(h=>h.model===45);
   const port=add('station',${JSON.stringify(name)},[400,64,-32],${JSON.stringify(portData)});
   const b=berthFrame(port),inward=V.mul(b.axis,-1),origin=mountToWorld([0,0,18],b.mouth,b.basis,1);
   const ray=()=>berthSurface(port,origin,inward,200)?.distance;
   const closed=ray(),saved=renderer.mesh,models=new Map(),parts=[];
   // Record the same hardware geometry and orientations used by the flight renderer.
   renderer.mesh=(key,make,pos,scale,basis)=>{if(!models.has(key))models.set(key,typeof make==='function'?make():make);parts.push([models.get(key),pos,scale,basis]);};
   const contacts=[];
   for(const off of [[0,0,1],[0,0,-1],[.7,.7,-.2]]){
    const outward=V.unit(mountToWorld(off,[0,0,0],b.basis,1)),at=V.add(port.pos,V.mul(outward,b.body+65));
    const craft={pos:at,vel:V.mul(outward,-26),yaw:.22,pitch:.12,roll:.25};
    const route=dockingRoute(port,craft),start=worldClock;reserveShutters(port,route.duration);
    let prev=at;
    for(let i=1;i<=72;i++){
     const t=i*route.duration/72;worldClock=start+t;
     const next=dockingRoutePose(route,t).pos,att=dockingAttitude(route,t,craft.yaw,craft.pitch,craft.roll);
     const delta=V.sub(next,prev);parts.length=0;
     parts.push([shipMesh(ship().model),next,pilotHullScale,att.basis]);
     renderPlayerEquipment({...flight,pos:next,direction:att.basis});
     for(const [mesh,point,scale,basis] of parts){
      const against=(obstacle,base,orientation,size)=>sweepHullMesh(mesh,V.sub(point,delta),point,basis,scale,obstacle,base,orientation,size);
      if(berthBodyContact(port,against)||(b.mesh&&against(b.mesh(),b.mouth,b.basis,b.scale))||shutterContact(port,b,against)){
       contacts.push({off,i});break;
      }
     }
     prev=next;
    }
    worldClock+=4;
   }
   renderer.mesh=saved;reserveShutters(port,8);worldClock+=shutterTravelTime/2;const half=shutterOpening(port);worldClock+=shutterTravelTime/2;
   const open=ray();worldClock+=10;const closedAgain=ray();stationTransition('launch',port,()=>{});
   const seq=flight.sequence;approachPose(seq,.1/seq.duration);const held=dist(flight.pos,b.inside);
   approachPose(seq,1);return {contacts,closed,open,closedAgain,half,held,align:V.dot(flight.direction[1],b.basis[1]),exit:dist(flight.pos,b.exit),equipment:models.size};
  })()`);
  assert.deepEqual(Array.from(result.contacts),[]);assert.ok(result.open>result.closed+4);
  assert.ok(Math.abs(result.closedAgain-result.closed)<1e-7);assert.ok(Math.abs(result.half-.5)<1e-7);
  assert.ok(result.held<1e-8&&result.exit<1e-8&&result.align>.9999&&result.equipment>=4);
 }
});

test('the Wager observation windows face the live starting grid and scoring rings while the pilot stays docked',()=>{
 const run=game();run(`p.system='Dublin';spawnLocal();const w=laneRoutePort('Battleship Wager');
  p.port=w.name;mode='station';const start=worldClock;const viewpoints=[];
  for(const [key,target] of [['grid',wagerGrid()],['turn',wagerGate(0).pos],['finish',wagerGate(21).pos]]){
   stationPage('wagerWindow-'+key);renderWagerWindow(.5);const camera=renderer.cam;
   if(V.dot(camera.basis[2],V.unit(V.sub(target,camera.eye)))<.99999)throw Error('Missed '+key);
   viewpoints.push(camera.eye);
  }`);
 assert.ok(run("mode==='station'&&p.port===w.name&&worldClock-start===1.5&&dist(viewpoints[1],viewpoints[2])>15"));
 run(`p.slot='classic';p.chapter=5;
  p.mission={source:'story',index:5,step:ClassicStory[5].steps.findIndex(s=>s.wagerRoom),wagerLine:4,system:p.system};
  stationPage('wager');stationPage('wagerWindow-finish');stationPage('wager');`);
 assert.ok(run("lastPortTab==='wager'&&p.mission.wagerLine===4&&ui.innerHTML.includes('Had a pair through that door')"));
});

test('Kade lands ahead of the pilot at the silent prison and resumes the same approach after reload',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'Alaska',mission:{source:'story',index:10,step:6,n:0,system:'Alaska',rescueRevision:1}});
  spawnLocal();enterFlight();var prison=laneRoutePort('Prison Station Mitchell'),lock=berthFrame(prison);
  var kade=expeditionShip('kade'),ward=expeditionShip('ward');
  flight.pos=V.add(lock.exit,[10,4,0]);ward.pos=V.add(lock.exit,[40,15,0]);
  kade.pos=V.add(lock.exit,[45,34,-20]);kade.vel=[0,0,0];rescuePhase('arrival');updateRescueFlight(5.1);
  moveRescueShip(kade,1.9);var kadeBefore=kade.pos.slice(),pitchBefore=kade.pitch,ageBefore=kade.npcPort.age;
  var stored;localStorage.setItem=(key,value)=>{if(key===slotKey('classic'))stored=value};save();
  localStorage.getItem=key=>key===slotKey('classic')?stored:null;startPilot('classic');
  prison=laneRoutePort('Prison Station Mitchell');lock=berthFrame(prison);kade=expeditionShip('kade');ward=expeditionShip('ward');`);
 assert.ok(run('dist(kadeBefore,kade.pos)<.001&&Math.abs(kade.pitch-pitchBefore)<.001&&kade.npcPort.age===ageBefore'));
 assert.equal(run("expeditionState().phase"),'landing');
 run("radio=null;focusId=prison.id;hail();maneuver('dock',prison)");assert.equal(run("flight.dockingWait===prison.id&&mode==='flight'&&radio===null"),true);
 run("kade.aggressed=true;moveRescueShip(kade,kade.npcPort.duration);updateRescueFlight(.1);");
 assert.equal(run("kade.docked&&dist(kade.pos,lock.inside)<.001&&expeditionState().phase==='berth'"),true);
 run("interact(prison);");assert.equal(run("mode==='approach'&&flight.sequence.port===prison"),true);
 run("mountViewer=()=>{};finishApproach()");assert.equal(run("p.port==='Prison Station Mitchell'&&presidentialRoom()==='ward'"),true);
});

test('a fresh pilot starts in the cockpit and an F5 choice is kept on the next flight',()=>{
 const run=game();assert.equal(run('flight.view'),'cockpit');
 const legacy=game(false,{cockpit:false,volume:.27});assert.equal(legacy('flight.view'),'cockpit');assert.equal(legacy('prefs.volume'),.27);
 assert.equal(game(false,{pilotView:'chase'})('flight.view'),'chase');
 run('keyFlight("F5",{});flight=newFlight()');assert.equal(run('flight.view'),'chase');
 run('keyFlight("F5",{});flight=newFlight()');assert.equal(run('flight.view'),'cockpit');
});

test('a quick trigger tap fires once between flight frames and cancellation discards it',()=>{
 const run=game();run(`mouse.inside=true;mouse.x=.5;mouse.y=0;
  readFlightButtons(1);readFlightButtons(3);readFlightButtons(1);const before=flight.yaw;
  updateFlight(1/30);const fired=flight.mountFired[0];`);
 assert.ok(run('mouse.steer&&!mouse.fire&&fired===simTime&&flight.yaw!==before'));
 run('flight.gunTimers=[];updateFlight(1/30)');assert.equal(run('flight.mountFired[0]'),run('fired'));
 run('readFlightButtons(3);resetFlightPointer();updateFlight(1/30)');assert.equal(run('flight.mountFired[0]'),run('fired'));
 run('readFlightButtons(2);resetFlightPointer(true);updateFlight(1/30)');assert.ok(run('!mouse.fire&&flight.mountFired[0]===simTime'));
});

test('a pilot departure waits on the pad for earlier traffic and leaves ahead of later requests',()=>{
 const run=game();run(npcPortFixture+`mode='station';p.port=port.name;const earlier=add('traffic','First waiting',[0,0,155],{model:0}),later=add('traffic','Last waiting',[160,0,0],{model:0});
 startNpcPortVisit(earlier,port);stationTransition('launch',port,finishLaunch);startNpcPortVisit(later,port);`);
 assert.equal(run('flight.portRequest.kind'),'launch');assert.equal(run('flight.sequence??null'),null);
 run('updatePortDeparture(trader.npcPort.duration);updatePortDeparture(.01)');
 assert.equal(run('earlier.npcPort.phase'),'approach');assert.equal(run('later.npcPort.phase'),'queue');
 run('updatePortDeparture(earlier.npcPort.duration+.01)');
 assert.equal(run('flight.sequence.kind'),'launch');assert.equal(run('later.npcPort.phase'),'queue');
});

test('patrol and contract equipment follow the regional market and survive player upgrades at fixed strength',()=>{
 const run=game();
 function encounter(system,upgraded,mission){
  return JSON.parse(run(`(()=>{p=newPilot('free');p.system=${JSON.stringify(system)};spawnLocal();enterFlight();
   if(${upgraded}){p.ship=U.ships.length-1;p.gun=U.guns.length-1;p.up.armor=5;p.up.shield=5}
   if(${mission})p.mission={source:'job',def:{targetFaction:'Test raiders'}};
   entityId=9000;Math.random=seeded('regional patrol');const e=makeEnemy([0,0,400],${mission});
   const guns=npcWeaponMounts(e).map(m=>U.guns[m.index].tier);
   return JSON.stringify({tier:npcCombatTier(e),model:e.model,hull:e.health,shield:e.shield,guns,cap:U.ships[e.model].weaponClass});
  })()`));
 }
 for(const mission of [false,true]){
  const inner=encounter('New York',false,mission),frontier=encounter('Omicron Alpha',false,mission);
  assert.deepEqual(inner,encounter('New York',true,mission));
  assert.deepEqual(frontier,encounter('Omicron Alpha',true,mission));
  assert.ok(frontier.tier>inner.tier&&frontier.hull>inner.hull);
  for(const fleet of [inner,frontier])assert.ok(fleet.guns.every(tier=>tier<=fleet.cap&&tier<=fleet.tier));
 }
});

test('a live raider fires its fitted bolts at rated speed and can break shields and damage the pilot',()=>{
 const run=game();run(`p.system='Dublin';spawnLocal();enterFlight();world=[];bolts=[];
  Math.random=seeded('patrol-check');flight.pos=[0,0,0];flight.vel=[0,0,0];flight.throttle=0;
  spawnClock=1e6;let en=makeEnemy([0,0,450]);en.retaliating=true;
  const initial=p.hull;let fired=false,collapsed=false;
  for(let tick=0;tick<1200&&p.hull===initial;tick++){
   updateFlight(1/40);collapsed||=p.shield===0;
   for(const b of bolts){if(b.who==='enemy'&&b.weaponIndex!==undefined){
    const spec=U.guns[b.weaponIndex];if(Math.abs(V.len(b.vel)-spec.projectileSpeed)>1e-6||Math.abs(b.ttl*spec.projectileSpeed-spec.range)>1e-6)throw Error('Incorrect bolt flight');fired=true;
   }}
  }`);assert.equal(run('fired&&collapsed&&p.hull<initial'),true);
});

test('hostile shots sweep a moving pilot, stop at their range, and apply shield and hull yields separately',()=>{
 const run=game();
 run(`world=[];flight.pos=[20,0,0];flight.direction=V.basis();p.shield=80;
  const from=[0,0,-30],to=[0,0,30],start=[-20,0,0];
  const shot={who:'enemy',damage:10,shieldDamage:30,ttl:1,weaponKind:'laser'};
  let crossing=projectileImpact(shot,from,to,start);
  let missed=projectileImpact(shot,from,to),expired=projectileImpact(shot,from,V.mix(from,to,.2),start,.2);
  const initial=p.hull;applyProjectileImpact(shot,crossing);let shieldLoss=80-p.shield;
  p.shield=0;let bare=projectileImpact(shot,from,to,start);applyProjectileImpact(shot,bare);`);
 assert.equal(run('!!crossing?.player&&!!bare?.player&&!missed&&!expired'),true);
 assert.ok(run('p.hull<initial&&shieldLoss>initial-p.hull'));
});

test('a capital battery attacking the pilot fires hostile rounds that can destroy the ship',()=>{
 const run=game();run(`world=[];bolts=[];flight.pos=[0,0,0];flight.direction=V.basis();
  const cruiser=add('enemy','Blockade cruiser',[0,0,220],{capital:true,model:35,scale:9,gunIndex:0,fire:0,yaw:Math.PI});
  p.shield=0;p.hull=1;updateDefenseBattery(cruiser,flight,3);
  const rounds=bolts.slice();for(const b of rounds)updateProjectile(b,b.ttl);`);
 assert.equal(run("rounds.length===2&&rounds.every(b=>b.who==='enemy'&&Math.abs(V.len(b.vel)-U.guns[0].projectileSpeed)<1e-6)"),true);
 assert.equal(run("mode==='dead'&&p.hull===0"),true);
 run('respawn()');assert.equal(run("mode==='flight'&&p.hull===maxHull()&&p.shield===maxShield()"),true);
});

test('pressure-lock impacts damage Bellwether while its surrounding rock absorbs stray rounds',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',mission:{source:'story',index:5,step:3,n:0,wagerRevision:1,system:'Dublin'}});spawnLocal();enterFlight();setBellPhase('battle');
  const mine=bellPort(),b=berthFrame(mine),initial=mine.health;
  const shot={who:'enemy',damage:55,shieldDamage:55,ttl:1};
  mine.shield=0;applyProjectileImpact(shot,{entity:mine,point:mine.pos});const rock=mine.health;
  applyProjectileImpact(shot,{entity:mine,point:b.inside});`);
 assert.equal(run('rock===initial&&mine.health===initial-55'),true);
});

test('every purchasable turret seats on its rendered hull and has a clear outward bearing',()=>{
 const run=game();
 assert.ok(run(`U.ships.every(hull=>Array.from({length:hull.turrets},(_,slot)=>{
  const mesh=shipMesh(hull.model),seat=turretSocket(hull.model,slot);
  const start=V.add(seat.surface,V.mul(seat.normal,.01));
  const contact=meshContact(mesh,start,V.mul(seat.normal,-1),.025);
  return contact&&Math.abs(contact.distance-.01)<.002&&!turretHullMask(hull.model,slot,pilotHullScale,seat.normal);
 }).every(Boolean))`));
});

test('cargo blocks individual turrets on the Broadback and the guns clear when the ship turns',()=>{
 const run=game();run(`p.ship=7;world=[];bolts=[];p.mounts=[];const ti=U.guns.findIndex(g=>g.turret&&!g.beam);
 p.turretMounts=Array(5).fill(ti);flight.view='turret';flight.direction=V.basis(.5,.3,.4);
 let axis=flight.direction[2];aimAt=(frame,spec,anchor)=>({hit:V.add(anchor,V.mul(axis,700))});
 updatePlayerEquipment(1);const panel=weaponMountStatus('t0'),energy=flight.energy;
 firePrimary('t0');const masked=bolts.length===0&&flight.energy===energy&&!flight.mountFired?.t0;
 firePrimary('t1');const first=bolts.length;axis=V.mul(flight.direction[2],-1);
 updatePlayerEquipment(1);firePrimary('t0');`);
 assert.equal(run("panel==='HULL MASK'&&masked&&first===1&&bolts.length===2&&weaponMountStatus('t0')==='ARMED'"),true);
 run(`const npc=makeEnemy([40,50,10]);Object.assign(npc,{model:7,yaw:.5,pitch:.3,roll:.4,scale:pilotHullScale,turretIndex:ti});bolts=[];beamShots=[];
 axis=flight.direction[2];updateNpcEquipment(npc,axis,1);fireNpcGuns(npc,axis,null,true);`);
 assert.equal(run("bolts.some(b=>b.mount==='t1')&&!bolts.some(b=>b.mount==='t0')"),true);
});

test('individual hardpoint triggers fire a standby gun without changing its bank and respect cooldown and transit',()=>{
 const run=game();run(`p.ship=7;p.mounts=[0,0];p.turretMounts=[];world=[];bolts=[];
 setWeaponBank(false);aimAt=(frame,spec,anchor)=>({hit:V.add(anchor,V.mul(flight.direction[2],500))});
 const energy=flight.energy;keyFlight('Numpad2',{});keyFlight('Numpad2',{});firePrimary();
 const shot=bolts.length===1&&flight.mountFired['1']===simTime&&!('0' in flight.mountFired)&&flight.energy===energy-U.guns[0].energy;
 simTime+=2;keys.add('Backquote');keyFlight('Digit1',{});const second=bolts.length===2;
 keys.clear();transit={};simTime+=2;keyFlight('Numpad1',{});transit=null;
 keyFlight('Digit1',{});`);
 assert.equal(run("shot&&second&&bolts.length===2&&weaponEnabled('0')&&!weaponEnabled('1')"),true);
});

test('a keel turret lowers its barrel past nearby cargo while traversing across it',()=>{
 const run=game();run(`const yaw=-5*Math.PI/6,slot=3,model=7,socket=turretSocket(model,slot);
 const initial={yaw,pitch:0,axis:[Math.sin(yaw),0,Math.cos(yaw)]};
 const clips=state=>turretHullMask(model,slot,pilotHullScale,worldWeaponAxis(state.axis,socket.basis),.76);
 const raised=clearTurretBarrel(initial,model,slot,pilotHullScale);`);
 assert.ok(run('clips(initial)&&!clips(raised)&&raised.pitch<0&&raised.yaw===yaw'));
});

test('NPC mixed hardpoints keep independent refire rates at 30, 60 and 144 Hz',()=>{
 for(const hz of [30,60,144]){
  const run=game();run(`world=[];flight.pos=[0,0,500];const e=makeEnemy([0,0,0]);
   localProfile.gunCatalog=[2];Object.assign(e,{model:0,gunIndex:0,gunSlots:2,turretSlots:0,yaw:0,pitch:0});
   const dt=1/${hz},axis=[0,0,1];for(let i=0;i<=${hz};i++){
    if(i)advanceNpcWeapons(e,dt);fireNpcGuns(e,axis,null,false,flight.pos,dt);
   }
   const fast=bolts.filter(b=>b.weaponIndex===0),slow=bolts.filter(b=>b.weaponIndex===2);`);
  assert.equal(run('fast.length'),9);assert.equal(run('slow.length'),3);
  assert.ok(run('e.weaponBank.energy>0&&e.weaponBank.energy<100'));
 }
});

test('a raider opens fire with its long-range secondary barrel and acquires its primary inside range',()=>{
 const run=game();run(`world=[];bolts=[];const e=makeEnemy([0,0,0]),axis=[0,0,1];
  const short=U.guns.findIndex(g=>g.name==='Parting Saw');localProfile.gunCatalog=[0];
  Object.assign(e,{model:0,yaw:0,pitch:0,fire:0,gunIndex:short,gunSlots:2,turretSlots:0});
  Math.random=()=>.8;flight.pos=[0,0,700];fireCombatSalvo(e,flight.pos,null,.025);
  const longOnly=bolts.length===1&&bolts[0].mount==='1'&&!e.mountFired['0'];
  flight.pos=[0,0,500];advanceNpcWeapons(e,.025);fireCombatSalvo(e,flight.pos,null,.025);`);
 assert.equal(run("longOnly&&e.mountFired['0']===simTime&&e.weaponBank.ready['1']>e.weaponBank.time"),true);
});

test('an empty NPC capacitor holds fire and a cooling mount consumes no energy or recoil',()=>{
 const run=game();run(`world=[];const e=makeEnemy([0,0,0]),axis=[0,0,1];flight.pos=[0,0,200];
  Object.assign(e,{model:0,yaw:0,pitch:0,gunIndex:0,gunSlots:1,turretSlots:0});fireNpcGuns(e,axis,null);
  const bank=e.weaponBank,energy=bank.energy;fireNpcGuns(e,axis,null);const cooling=energy===bank.energy&&bolts.length===1;
  advanceNpcWeapons(e,1);bank.energy=0;fireNpcGuns(e,axis,null);const dry=bolts.length===1&&e.mountShots['0'].length===1;
  advanceNpcWeapons(e,U.guns[0].energy/bank.recharge);fireNpcGuns(e,axis,null);
  scanShip(e);const recorded=e.scanReport.capacitor;advanceNpcWeapons(e,12);`);
 assert.ok(run("dry&&cooling&&bolts.length===2&&recorded===0&&e.scanReport.capacitor===0&&e.weaponBank.energy===100"));
 run('scanShip(e)');assert.ok(run("e.scanReport.capacitor===100&&scanReportBody(e).includes('8.33/s')"));
});

test('twin batteries slew independently through an aft bearing and fire from the recoiling active tube',()=>{
 const run=game();run(`world=[];const e=add('enemy','Gunboat',[0,0,0],{model:35,capital:true,gunboat:true,scale:12,gunIndex:0,yaw:0,fire:0});
  const victim={pos:[0,0,-450]},aim=i=>V.unit(V.sub(victim.pos,defenseMount(e,i).anchor));
  e.batteries=[aim(0),V.mul(aim(1),-1)];updateDefenseBattery(e,victim,.01);
  const p0=defenseBatteryPose(e,0),p1=defenseBatteryPose(e,1),first=bolts[0];
  const independent=bolts.length===1&&first.mount==='t0'&&dist(first.pos,p0.muzzle)<1e-8&&p1.age>1&&dist(p1.breech,p1.anchor)<1e-8;
  for(let i=0;i<120&&bolts.length<2;i++){simTime+=1/60;updateDefenseBattery(e,victim,1/60)}
  const second=bolts[1],barrel=e.batteryTube[0];
  for(let i=0;i<180&&e.batteryTube[0]===barrel;i++){simTime+=1/60;updateDefenseBattery(e,victim,1/60)}`);
 assert.ok(run("independent&&second?.mount==='t1'&&e.batteryTube[0]!==barrel"));
});

test('a banked fighter loses an exposed gun to a bolt and a beam after its shield collapses',()=>{
 const run=game();run(`world=[];flight.pos=[0,0,0];
  const e=makeEnemy([0,0,130]),heading=V.basis(.6,.35,.41);
  Object.assign(e,{model:0,gunSlots:1,turretSlots:0,gunIndex:0,yaw:.6,pitch:.35,roll:.41,shield:50,health:200,maxHealth:200});
  const mount=npcWeaponMounts(e)[0],pose=npcMountPose(e,mount,[mount]);
  const axis=V.mul(pose.axis,-1),from=V.add(pose.muzzle,V.mul(pose.axis,45)),to=V.add(from,V.mul(axis,100));
  const shot={who:'player',damage:4,shieldDamage:4,ttl:1,pos:from,vel:axis};
  const shieldHit=projectileImpact(shot,from,to);applyProjectileImpact(shot,shieldHit);
  const shieldIntact=e.shield===46&&!e.fittingHealth;
  e.shield=0;const bare=projectileImpact(shot,from,to);applyProjectileImpact(shot,bare);
  scanShip(e);const oldScan=e.scanReport;
  const remaining=fittingStrength(mount.index)-4;
  const beam={...U.guns[0],damage:remaining+3,range:100,beamLife:.2,beamWidth:.2};
  fireBeam(from,axis,beam,0);
  const visible=[];visitNpcEquipment(e,{fitting(m){visible.push(m.key)},mesh(){}});
  const fired=fireNpcGuns(e,heading[2],null),drop=dropShipEquipment(e,0);
  scanShip(e);`);
 assert.equal(run('shieldIntact'),true);
 assert.equal(run('bare.mount?.key'),'0');
 assert.equal(run('oldScan.weapons[0].condition'),run('Math.ceil(100*remaining/fittingStrength(mount.index))'));
 assert.equal(run('e.health'),197);
 assert.equal(run('e.scanReport.weapons[0].condition'),0);
 assert.equal(run('visible.length+fired'),0);
 assert.equal(run('drop'),null);
 assert.equal(run("scanReportBody(e).includes('DESTROYED')"),true);
});

test('plating protects a dorsal turret from below and a short sweep stops before its socket',()=>{
 const run=game();run(`world=[];const e=makeEnemy([90,40,100]);
  const hull=U.ships.findIndex(s=>s.turrets>0);
  Object.assign(e,{model:hull,hullIndex:hull,gunIndex:0,shield:0,yaw:.2,pitch:-.5,roll:.8});
  const mounts=npcWeaponMounts(e),turret=mounts.find(m=>m.turret);
  const pose=npcMountPose(e,turret,mounts),up=pose.socketBasis[1],down=V.mul(up,-1);
  const above=V.add(pose.anchor,V.mul(up,30)),below=V.add(pose.anchor,V.mul(down,30));
  const top=weaponRayContact(above,down,e,50),bottom=weaponRayContact(below,up,e,50);
  const short=weaponRayContact(above,down,e,12),miss=weaponRayContact(V.add(above,[60,0,0]),down,e,50);
  const health=e.health,condition=fittingStrength(turret.index);
  applyProjectileImpact({who:'player',damage:condition,shieldDamage:condition,ttl:1,vel:down},
   projectileImpact({who:'player'},above,below));
  const after=weaponRayContact(above,down,e,50);`);
 assert.equal(run('top.mount.key'),'t0');
 assert.equal(run('!!bottom&&!bottom.mount'),true);
 assert.equal(run('short===null&&miss===null'),true);
 assert.equal(run('e.health===health&&e.fittingHealth.t0===0'),true);
 assert.equal(run('after.distance>top.distance&&!after.mount'),true);
});

test('scanner hardpoint tracking leads the selected fitting for bolts and sights it directly for beams',()=>{
 const run=game();run(`world=[];const e=makeEnemy([0,0,150]);
  Object.assign(e,{model:0,hullIndex:0,gunSlots:2,turretSlots:0,vel:[40,0,0],yaw:.3,roll:.4});
  flight.pos=[0,0,0];scanShip(e);const action='trackgun:'+e.id+':1',control=scanReportBody(e).includes(action);
  AudioDeck.unlock=()=>{};doAction(action);const locked=focusId===e.id&&mode==='flight'&&e.trackedGun==='1';
  const instant=aimSolution(e,600,flight.pos,true),lead=aimSolution(e,600,flight.pos,false);
  e.shield=0;hitNpcFitting(e,npcWeaponMounts(e)[1],1000,instant,true);
  doAction(action);const lost=e.trackedGun==null;
  doAction('trackgun:'+e.id+':0');doAction('lock:'+e.id);`);
 assert.equal(run('control&&locked&&lost'),true);
 assert.ok(run('dist(instant,e.pos)')>1);
 assert.ok(run('lead[0]-instant[0]')>8);
 assert.equal(run('e.trackedGun'),undefined);
});

test('player bolts carry on past the convergence point and expire at the rated muzzle range',()=>{
 const run=game();run(`world=[];p.mounts=[0];flight.pos=[0,0,0];flight.direction=V.basis();
  const pose=playerMountPose(0,false,U.guns[0]),origin=pose.muzzle,axis=pose.axis;
  const focus=makeEnemy(V.add(origin,V.mul(axis,46)));focusId=focus.id;
  const frame=fireFrame();mouse.inside=true;const dot=frame.project(focus.pos);mouse.x=dot.x*2-1;mouse.y=dot.y*2-1;
  const solution=aimAt(frame,U.guns[0],origin);firePrimary('0');const b=bolts[0];
  focus.dead=true;const cover=add('enemy','Beyond sight',V.add(origin,V.mul(axis,65)),{r:4,scale:1,shield:100,health:100,maxHealth:100,structure:true});
  updateProjectile(b,.2);`);
 assert.ok(run('dist(solution.hit,origin)')<60);
 assert.ok(Math.abs(run('dist(origin,b.endpoint)-U.guns[0].range'))<1e-6);
 assert.ok(run('b.age===b.ttl&&cover.shield<100&&dist(b.pos,origin)>dist(solution.hit,origin)'));
});

test('instant weapons sight moving hulls and the survey drive remains selectable beyond projectile lead range',()=>{
 const run=game();run(`world=[];const e=makeEnemy([0,0,200]);e.vel=[60,0,0];
  const beam=aimSolution(e,600,[0,0,0],true),lead=aimSolution(e,600,[0,0,0],false);
  p.mission={customs:{phase:'disable'}};e.watchRole='survey';e.pos=[0,0,4000];e.yaw=0;e.pitch=0;
  const outside=aimSolution(e,600,[0,0,0],false),drive=aimSolution(e,600,[0,0,0],true);`);
 assert.deepEqual([...run('beam')],[0,0,200]);
 assert.ok(run('lead[0]>10'));
 assert.equal(run('outside'),null);
 assert.equal(run('drive[2]'),run('e.pos[2]-e.scale*1.5'));
});

test('enemy fire strips one exposed pilot gun while shields protect fitted equipment and hull takes overflow',()=>{
 const run=game(true);run(`const disk=new Map();localStorage.getItem=k=>disk.get(k)||null;localStorage.setItem=(k,v)=>disk.set(k,v);world=[];p.mounts=[0,0];p.gunStock={0:2};p.shield=50;p.hull=100;
  flight.direction=V.basis(.35,-.2,.25);const mount=weaponMounts()[0],pose=playerMountPose(0,false,U.guns[0]);
  const axis=V.mul(pose.axis,-1),from=V.add(pose.muzzle,V.mul(pose.axis,40)),to=V.add(from,V.mul(axis,80));
  const shot={who:'enemy',pos:from,vel:axis,ttl:1,damage:8,shieldDamage:8};
  const shieldHit=projectileImpact(shot,from,to);applyProjectileImpact(shot,shieldHit);
  const protectedGun=!p.gunWear&&!shieldHit.mount;
  p.shield=0;const first=projectileImpact(shot,from,to);applyProjectileImpact(shot,first);
  const wear=gunSocketWear(mount);const fullHull=p.hull;save();
  const saved=readStore(slotKey(p.slot),null);p=JSON.parse(JSON.stringify(saved));
  flight.weaponPanel=true;const shown=weaponBankHTML();
  shot.damage=30;const second=projectileImpact(shot,from,to);applyProjectileImpact(shot,second);
  const survivors=[];visitPlayerEquipment(flight,{fitting(name){survivors.push(name)},mesh(){}});
  firePrimary('0');const emptyFire=bolts.length;firePrimary('1');`);
 assert.equal(run('protectedGun'),true);assert.equal(run('first.mount.key'),'0');
 assert.ok(run('wear>0&&fullHull===100&&shown.includes("% integrity")'));
 assert.equal(run('p.gunStock[0]'),1);assert.deepEqual([...run('p.mounts')],[null,0]);
 assert.ok(run('!survivors.includes("Gun 1")&&survivors.includes("Gun 2")'));
 assert.equal(run('emptyFire'),0);assert.equal(run('bolts.length'),1);
 assert.ok(Math.abs(run('p.hull-(100-(38*.78-fittingStrength(0)))'))<1e-6);
});

test('damaged duplicate guns follow refits, locker sales, jettison and repair transactions',()=>{
 const run=game(true);run(`const disk=new Map();localStorage.getItem=k=>disk.get(k)||null;localStorage.setItem=(k,v)=>disk.set(k,v);world=[];p.mounts=[0,0];p.gunOwned=[0,1];p.gunStock={0:3,1:1};p.ship=7;
  p.gunWear={0:[4,7,2]};const initial=pilotWorth();refitBank(1,0);
  const retained=gunSocketWear(weaponMounts()[1]),quote=spareGunPrice(0,1);
  jettisonEquipment(0);const can=world.find(e=>e.equipmentIndex===0),dropped=can.weaponWear;recoverEquipment(can);
  refitBank(0,0);const fitted=weaponMounts().map(gunSocketWear);
  p.port=sys().base;const cost=gunRepairCost(0,2),funds=p.credits,rows=gunRepairRows();
  p.credits=cost-1;const declined=repairGun(0,0);p.credits=funds;
  const paid=repairGun(0,0),again=repairGun(0,0);const after=readStore(slotKey(p.slot),null);
  counter.type='gun';counter.stock='hold';counter.selected.gun=0;refreshCounter=()=>{};
  const sale=spareGunPrice(0,2),before=p.credits;checkout('sellware','');
  const wrench=stationTabs().includes('Open repair service');p.hull=maxHull();repairGun(0,1);const cleared=!stationTabs().includes('Open repair service');
 `);
 assert.equal(run('retained'),7);assert.equal(run('dropped'),4);
 assert.deepEqual([...run('fitted')],[2,7]);assert.ok(run('rows.includes("Gun 1")&&rows.includes("Locker 1")'));
 assert.ok(run('!declined&&paid&&!again&&after.credits===funds-cost&&after.gunWear[0][0]===0'));
 assert.ok(run('wrench&&cleared&&p.gunStock[0]===2&&p.credits===before+sale-gunRepairCost(0,7)&&sale===quote'));
});

test('a lost final gun stays absent on reload and a replacement fills its socket',()=>{
 const run=game();run(`p.gunStock=undefined;p.mounts=undefined;p.shield=0;
  damagePilotGun(weaponMounts()[0],100,flight.pos);const backup=JSON.stringify(p);
  localStorage.getItem=k=>k===slotKey('free')?backup:null;startPilot('free');
  const empty=weaponMounts().length===0&&validPilotRecord(p)&&p.gunOwned.length===0;
  const stock=inventoryCounts()[0];firePrimary('0');const dry=bolts.length;
  addEquipment(0);refitBank(0,nextGunSocket(p.mounts));p.gunWear={0:[3]};addEquipment(0);
  refitBank(0,0);const exchanged=gunSocketWear(weaponMounts()[0])===0&&gunWear(0,1)===3;
  firePrimary('0');`);
 assert.ok(run('empty&&exchanged'));assert.equal(run('dry'),0);assert.equal(run('stock'),0);
 assert.equal(run('bolts.length'),1);
});

test('turret loss preserves numbered sockets and damaged spares on a hull exchange',()=>{
 const run=game();run(`world=[];p.ship=U.ships.findIndex(s=>s.turrets>=2);
  const ti=U.guns.findIndex(g=>g.turret&&g.tier===1);p.gunOwned=[0,ti];p.gunStock={0:1,[ti]:3};
  p.turretMounts=[ti,ti];p.gunWear={[ti]:[2,5,8]};
  damagePilotGun(weaponMounts().find(m=>m.key==='t0'),100,flight.pos);
  const gap=weaponMounts().find(m=>m.key==='t1');const safe=gunSocketWear(gap)===5;
  const fitted=refitTurret(ti)&&gunSocketWear(weaponMounts().find(m=>m.key==='t0'))===8;
  p.credits=1e8;selectedShip=0;stationPage=()=>{};marketRestriction=()=>null;purchaseShip();
  const locker=gunRepairRows();
 `);
 assert.ok(run('safe&&fitted&&p.ship===0'));assert.equal(run('p.turretMounts.length'),0);
 assert.ok(run('locker.includes("Locker 1")&&locker.includes("Locker 2")'));
 assert.deepEqual([...run('p.gunWear[ti]')],[8,5]);
});

test('physical cockpit controls follow maneuver locks, throttle takeover and acknowledged warnings',()=>{
 const run=game();run(`world=[];const port=add('station','Berth',[0,0,1000],{r:22});focusId=port.id;
  pressCockpitLamp('nav');const selected=flight.auto===port.id&&cockpitLamps()[0];
  pressCockpitLamp('nav');const manual=!flight.auto&&!cockpitLamps()[0];
  pressCockpitLamp('drive');const charging=flight.charge>0&&cockpitLamps()[1];
  setCockpitThrottle(68);const hand=flight.throttle===.68&&!flight.charge&&!flight.engineKill;
  flight.sequence={kind:'dock'};setCockpitThrottle(12);const locked=flight.throttle===.68;flight.sequence=null;
  p.shield=0;pressCockpitLamp('caution');const acknowledged=flight.cautionAcknowledged&&cockpitLamps()[2];
  p.shield=maxShield();flight.energy=100;const recovered=!cockpitLamps()[2]&&!flight.cautionAcknowledged;`);
 assert.ok(run('selected&&manual&&charging&&hand&&locked&&acknowledged&&recovered'));
});

test('motion helm calibrates to the screen axis and recenters on rotation or stale input',()=>{
 const run=game();run(`let t=4000;Date.now=()=>t;globalThis.screen={orientation:{angle:0}};
  const sample=(x,y,z)=>readHelmMotion({accelerationIncludingGravity:{x,y,z}});
  motionHelm.mode='waiting';sample(0,0,9.81);t+=150;sample(-3,2,9.2);
  const portrait=tiltActive()&&motionHelm.yaw>.2&&motionHelm.pitch>.2;
  screen.orientation.angle=90;t+=20;sample(0,0,9.81);const rotated=motionHelm.yaw===0&&motionHelm.pitch===0;
  t+=150;sample(0,3,9.3);const landscape=motionHelm.yaw>.2&&Math.abs(motionHelm.pitch)<.001;
  t+=550;const stale=!tiltActive();t+=550;sample(0,3,9.3);const neutral=motionHelm.yaw===0;
  t+=15;sample(null,null,null);const ignored=motionHelm.last===t-15;`);
 assert.ok(run('portrait&&rotated&&landscape&&stale&&neutral&&ignored'));
});

test('motion access denial leaves touch steering available',async()=>{
 const run=game();
 await run(`globalThis.DeviceMotionEvent={requestPermission:async()=>'denied'};toggleMotionHelm()`);
 assert.equal(run('motionHelm.mode'),'off');assert.equal(run('tiltActive()'),false);
});

test('a windshield tap waits for the fitted gun to slew and fires once at the tapped bearing',()=>{
 const run=game();run(`world=[];flight.pos=[0,0,0];flight.direction=V.basis();flight.throttle=0;
  mouse.x=-.4;mouse.y=0;touchShot={x:.25,y:-.12,expires:simTime+.55};
  updateFlight(1/120);const slewing=bolts.length===0&&!!touchShot;
  for(let i=0;i<64;i++){simTime+=1/120;updateFlight(1/120)}
  const bolt=bolts[0];`);
 assert.ok(run('slewing&&!touchShot&&bolts.length===1&&bolt.vel[0]>0&&bolt.vel[1]>0'));
});

test('separate fingers can hold boost and lift while a keyboard thruster stays active',()=>{
 const run=game();
 run("flight.consolePage='Helm';keys.add('KeyD');beginConsoleHold(2,'Tab');beginConsoleHold(3,'KeyI');updateFlight(1/60)");
 assert.ok(run("flight.boost&&pilotHeld('KeyI')&&pilotHeld('KeyD')"));
 run('consoleHolds.delete(2);updateFlight(1/60)');
 assert.ok(run("!flight.boost&&pilotHeld('KeyI')&&pilotHeld('KeyD')"));
 run('releaseInputs()');
 assert.ok(run("!pilotHeld('KeyI')&&!pilotHeld('KeyD')&&!consoleHolds.size"));
});

test('a tapped individual console trigger fires once with its socket on standby',()=>{
 const run=game();run(`world=[];flight.pos=[0,0,0];flight.direction=V.basis();flight.throttle=0;
 flight.consolePage='Mounts';toggleWeapon('0');beginConsoleHold(12,'mount/0');consoleHolds.delete(12);
 for(let i=0;i<90;i++){simTime+=1/120;updateFlight(1/120)}`);
 assert.ok(run("!weaponEnabled('0')&&!consoleShots.size&&bolts.length===1"));
});

test('the instrument view places the forward gun line inside the upper windshield',()=>{
 const run=game();run(`flight.view='cockpit';flight.yaw=.8;flight.pitch=.25;flight.roll=.3;
 flight.consoleLean=1;const cam=chaseCam(1/60),nose=V.basis(flight.yaw,flight.pitch,flight.roll)[2],
 y=.5-.5*V.dot(nose,cam.basis[1])/(V.dot(nose,cam.basis[2])*Math.tan(cam.fov/2));`);
 assert.ok(run('y>.15&&y<.23&&Math.abs(V.dot(cam.basis[1],cam.basis[2]))<1e-10'));
});

test('field survey readings, coordinates and the sealed recorder survive a pilot round trip',()=>{
 const run=game();
 run(`const home=world.find(e=>e.kind==='station');p.port=home.name;
 let contract;for(boardSeed=0;!contract&&boardSeed<150;boardSeed++)contract=jobs().find(j=>j.kind==='Survey');
 startMission('job',0,contract);finishApproach();const original=JSON.stringify(p.mission.fieldSurvey.sites);
 const sample=key=>{const e=world.find(q=>q.surveySite===key);focusId=e.id;flight.pos=e.pos.slice();scanTarget();updateFieldSurvey(5)};
 const selectRelay=key=>{const e=world.find(q=>q.surveySite===key);focusId=e.id;flight.pos=e.pos.slice();return e};
 const reference=obj();scanTarget();`);
 assert.ok(run('dist(reference.pos,home.pos)>10000&&!flight.surveySample'));
 run(`flight.pos=reference.pos.slice();scanTarget();updateFieldSurvey(3);flight.pos[1]+=600;updateFieldSurvey(.1)`);
 assert.ok(run("step().phase==='reference'&&!flight.surveySample&&!p.mission.fieldSurvey.readings.standard"));
 run(`sample('standard');sample('east');const east=p.mission.fieldSurvey.readings.east;
 p=JSON.parse(JSON.stringify(p));flight.yaw+=1;flight.pos=[-22000,10000,-600];buildStage(false);`);
 assert.ok(run("JSON.stringify(p.mission.fieldSurvey.sites)===original&&obj().surveySite==='west'&&p.mission.fieldSurvey.readings.east===east"));
 run(`sample('east');sample('west');const faulty=p.mission.fieldSurvey.faulty,healthy=faulty==='east'?'west':'east';
 interact(selectRelay(healthy));`);
 assert.ok(run("step().phase==='isolate'&&world.every(e=>!e.surveyRecorder)"));
 run(`interact(selectRelay(faulty));const cartridge=obj(),g=U.goods[0].name;p.cargo={[g]:holdSize()};
 flight.pos=cartridge.pos.slice();collect(true);`);
 assert.ok(run("step().phase==='recover'&&!cartridge.dead&&!p.mission.fieldSurvey.recorder"));
 run(`p.cargo[g]--;collect(true);p=JSON.parse(JSON.stringify(p));buildStage(false)`);
 assert.ok(run("step().kind==='dock'&&p.mission.fieldSurvey.recorder&&load()===holdSize()&&obj().name===home.name"));
 run(`const before=p.credits;mountViewer=()=>{};dockAt(obj())`);
 assert.ok(run("surveyDeskReady()&&p.credits===before&&load()===holdSize()"));
 run("surveyHandoff('ask');p=JSON.parse(JSON.stringify(p));surveyHandoff('deliver');surveyHandoff('deliver')");
 assert.ok(run("!p.mission&&load()===holdSize()-1&&p.credits===before+contract.reward&&p.lastFieldReport.port===home.name"));
});

test('three independent rounded bearings produce a searchable fix and a local weather contact',()=>{
 const run=game();
 run(`const home=world.find(e=>e.kind==='station');p.port=home.name;p.rank=4;p.credits=90000;
 let contract;for(boardSeed=0;!contract&&boardSeed<150;boardSeed++)contract=jobs().find(j=>j.kind==='Recon sweep');
 startMission('job',0,contract);finishApproach();
 const read=e=>{focusId=e.id;flight.pos=e.pos.slice();scanTarget();updateFieldSurvey(5)};
 const geometry=p.mission.fieldSurvey.sites;
 read(world.find(e=>e.surveySite==='deep'));read(world.find(e=>e.surveySite==='north'));`);
 assert.ok(run("step().phase==='bearings'&&obj().surveySite==='rim'&&!p.mission.fieldSurvey.fix"));
 run(`read(obj());const s=p.mission.fieldSurvey,fix=obj();
 const error=dist(fix.pos,geometry.source);const source=geometry.source;delete geometry.source;
 const independent=surveyFix(s);geometry.source=source;`);
 assert.ok(run("error>0&&error<50&&dist(fix.pos,independent)<.001&&fix.surveyFix&&world.every(e=>e.surveySite!=='source')"));
 run('flight.pos=V.add(fix.pos,[0,0,-1150]);updateFieldSurvey(.1)');
 assert.ok(run("obj()===fix&&fix.surveySite==='source'&&dist(fix.pos,source)<.001"));
 run(`buildStage(false);read(obj())`);
 assert.ok(run("step().kind==='dock'&&p.mission.fieldSurvey.readings.source.includes('checksum')"));
});

test('dispatch survey arrays stay clear of fixed bodies and separate the flight legs in every system',()=>{
 const run=game();
 const coverage=run(`(()=>{let issuers=0,minClear=Infinity,minLeg=Infinity;
  for(const region of systems){
   p.system=region.name;spawnLocal();
   const ports=world.filter(e=>e.kind==='station'||e.kind==='planet');
   const bodies=world.filter(e=>['station','planet','gate','lane','rock'].includes(e.kind));
   for(const port of ports)for(const kind of ['Survey','Recon sweep']){
    const def={kind,fieldSeed:[region.name,port.name,kind].join('/'),steps:[{targetName:port.name}]};
    const sites=Object.values(fieldSurveyLayout({def}).sites);issuers++;
    for(let i=0;i<sites.length;i++){
     minLeg=Math.min(minLeg,dist(port.pos,sites[i]));
     for(const other of sites.slice(i+1))minLeg=Math.min(minLeg,dist(other,sites[i]));
     for(const body of bodies)minClear=Math.min(minClear,dist(body.pos,sites[i])-(hasFixedBerth(body)?berthBodyRadius(body):Math.max(body.r,body.scale*2)));
    }
   }
  }
  return {issuers,minClear,minLeg};
 })()`);
 assert.ok(coverage.issuers>100&&coverage.minClear>1000&&coverage.minLeg>3000,JSON.stringify(coverage));
});

test('the listening post intercepts a shot at its panel and leaves the space above its wing open',()=>{
 const run=game();run(`world=[];flight.pos=[0,0,-120];const e=add('beacon','North listening post',[0,0,0],{surveySite:'north',scale:6,r:14,mission:true});
 const hit=weaponRayContact([7,4,0],[0,-1,0],e,10),clear=weaponRayContact([7,3,-12],[0,0,1],e,24);
 flight.direction=V.basis();flight.throttle=0;flight.speed=110;flight.vel=[0,0,110];
 const start=[0,0,-50],end=[0,0,50],destination=add('waypoint','Beyond the post',[0,0,190]);
 flight.pos=start;const detour=autopilotObstacle(destination,flight);flight.pos=end;sweepFlightSolids(start,end,.2);
 const stopped=flight.pos[2]<0;
 const cartridge=add('salvage','Sealed timing recorder',[29,0,0],{surveyRecorder:true,scale:6,mission:true});
 p.mission={source:'job',employer:'Ageira Technologies',fieldSurvey:{},system:p.system,step:0,def:{steps:[{kind:'fieldSurvey',phase:'recover'}]}};
 const bolt=projectileImpact({who:'player'},[29,0,-15],[29,0,15]);applyProjectileImpact({who:'player',damage:40,ttl:1,vel:[0,0,500]},bolt);`);
 assert.ok(run('hit?.distance>0&&!clear&&stopped&&detour&&bolt.entity===cartridge&&!p.mission&&!p.contracts'));
});

function acceptBounty(run,legs){
 run(`const home=world.find(e=>e.kind==='station');p.port=home.name;mode='station';
 let contract;for(boardSeed=0;!contract&&boardSeed<300;boardSeed++)contract=jobs().find(j=>j.kind==='Bounty'&&j.steps.length===${legs});
 const preview=bountyLayout(contract);startMission('job',0,contract);finishApproach();
 const wing=()=>world.filter(e=>e.bountyLeg===step()?.leg&&e.kind==='enemy'&&!e.dead);
 const reach=()=>{flight.pos=V.add(obj().pos,[0,0,-2100]);updateBounty(.05)};`);
}

test('bounty dispatch charts fixed sectors and real lane travel before it paints targets',()=>{
 const run=game();acceptBounty(run,2);
 assert.ok(run('JSON.stringify(preview)===JSON.stringify(p.mission.bounty.sites)&&dist(home.pos,obj().pos)>11000'));
 assert.ok(run("obj().bountyFix&&wing().length===0&&plotLocalCourse(obj())&&flight.localCourse.itinerary.length>0"));
 run('flight.pos=obj().pos.slice();transit={};updateBounty(.1)');
 assert.ok(run('!p.mission.bounty.active'));run('transit=null;reach();updateBounty(.1)');
 assert.ok(run("p.mission.bounty.active&&wing().length===1&&obj().bountySlot===0&&!flight.localCourse&&!flight.cruise"));
 run("hurt(makeEnemy(forwardPoint(200)),1e6,1e6,'laser');hurt(obj(),1e6,1e6,'laser')");
 assert.ok(run('p.mission.step===1&&!p.mission.bounty.active&&wing().length===0&&dist(obj().pos,preview[0])>8000'));
 run("reach();const pair=wing();hurt(pair[0],1e6,1e6,'laser');const last=pair[1];last.health=12;last.shield=0;last.cmStock=0;last.fittingHealth={g0:0,g1:.45};last.weaponBank={time:3,ready:{g0:6},energy:32};const pose=last.pos.slice();snapshotBounty();p=Registry.pilot(JSON.parse(JSON.stringify(p)));spawnLocal(true);buildStage(false)");
 assert.ok(run("wing().length===1&&obj().bountySlot===1&&obj().model===last.model&&obj().health===12&&obj().shield===0&&obj().cmStock===0&&obj().fittingHealth.g0===0&&obj().weaponBank.energy===32&&dist(obj().pos,pose)<.001"));
 run("hurt(obj(),1e6,1e6,'laser');const relief=wing();if(relief.length!==2||!p.mission.bounty.relief||dist(relief[0].pos,flight.pos)<1800)throw Error('Missing inbound relief flight');hurt(relief[0],1e6,1e6,'laser');buildStage(false);const credits=p.credits,contracts=p.contracts;const lastShip=obj();hurt(lastShip,1e6,1e6,'laser');const paid=p.credits;hurt(lastShip,1e6,1e6,'laser')");
 assert.ok(run("!p.mission&&!p.port&&p.contracts===contracts+1&&paid===credits+contract.reward+85+p.chapter*12&&p.credits===paid&&radio.line===bountyRadio.clear"));
});

test('bounty abandonment warns, permits a return to the sector and recalls an abandoned fight',()=>{
 const run=game();acceptBounty(run,1);
 run('reach();const fix=preview[0];flight.pos=V.add(fix,[8500,0,0]);updateBounty(25)');
 assert.ok(run('p.mission.bounty.away===25&&radio.line===bountyRadio.recall'));
 run('flight.pos=fix.slice();updateBounty(1);const timer=p.mission.bounty.away;flight.pos=V.add(fix,[8500,0,0]);updateBounty(34)');
 assert.ok(run('timer===0&&p.mission'));run('updateBounty(1)');
 assert.ok(run('!p.mission&&!p.contracts&&!world.some(e=>e.mission)'));
});

test('a bounty can detour before contact and is recalled if the pilot jumps out of an active fight',()=>{
 const run=game();acceptBounty(run,1);
 run('const region=p.system,away=sys().links[0];arrive(away);arrive(region);');
 assert.ok(run("!p.mission.bounty.active&&obj().bountyFix&&dist(obj().pos,preview[0])<.01"));
 run('reach();arrive(away)');assert.ok(run('!p.mission&&!p.contracts&&!world.some(e=>e.bountyLeg!==undefined)'));
});

test('bounty sector fixes are reachable and clear of local bodies at every issuing port',()=>{
 const run=game();
 assert.ok(run(`(()=>{for(const system of systems){
  p.system=system.name;spawnLocal();
  for(const port of world.filter(e=>['planet','station'].includes(e.kind))){
   const def={issuer:port.name,bountySeed:system.name+port.name,steps:bountySteps(3)};
   const sites=bountyLayout(def),bodies=world.filter(e=>['planet','station','gate','lane','rock'].includes(e.kind));
   if(sites.length!==2||dist(port.pos,sites[0])<9000||dist(...sites)<8400)return false;
   for(const site of sites)if(!site.every(Number.isFinite)||bodies.some(e=>dist(site,e.pos)-(e.kind==='planet'?e.r:hasFixedBerth(e)?berthBodyRadius(e):Math.max(e.r,e.scale*2))<1800))return false;
  }
 }return true})()`));
});

test('center cockpit instruments follow the fitted hull and keep radio and console inputs separate',()=>{
 const run=game();
 run(`flight.view='cockpit';radio=null;let opened=[];openPage=name=>opened.push(name);setConsolePage=name=>opened.push(name);
 const touch=id=>operateDeckInstrument(id);
 for(const [role,[action]] of Object.entries(deckRoleActions)){
  ui.deck={fit:{role}};touch('role');if(opened.pop()!==action)throw Error(role);
 }
 ui.deck={fit:{role:'survey'}};touch('radar');touch('hull');
 p.mission={fieldSurvey:{}};touch('role');radio={time:2};touch('hull');
 radio=null;flight.consolePage='Mounts';touch('radar');flight.consolePage=null;flight.view='chase';touch('role');`);
 assert.equal(run("opened.join(',')"),'contacts,Ship,Receiver');
});

function takeRecovery(run,variant){
 run(`const home=world.find(e=>e.kind==='station');p.port=home.name;mode='station';let offer;
 for(boardSeed=0;!offer&&boardSeed<800;boardSeed++)offer=jobs().find(j=>j.kind==='Salvage'&&j.steps[0].variant===${variant});
 startMission('job',0,offer);finishApproach();
 const state=()=>p.mission?.recovery,actor=r=>world.find(e=>e.recoveryRole===r&&!e.dead),cases=()=>world.filter(e=>e.recoveryCase!==undefined&&!e.dead);
 const approach=()=>{flight.pos=V.add(obj().pos,[0,0,-300]);focusId=obj().id;scanTarget();flight.pos=V.add(obj().pos,[0,0,-1800]);updateRecovery(.1)};
 const pull=e=>{focusId=e.id;flight.pos=V.add(e.pos,[0,0,-42]);collect(true)};
 const kill=e=>hurt(e,1e6,1e6,'laser');`);
}
test('freight recovery reads a specific wreck, identifies the carrier, and releases a sealed load on surrender',()=>{
 const run=game();takeRecovery(run,0);
 assert.ok(run("obj().recoveryLog&&dist(home.pos,obj().pos)>9000&&plotLocalCourse(obj())&&cases().length===0"));
 run('const wreck=obj();scanTarget();searchWreck(wreck)');
 assert.ok(run("state().phase==='log'&&!p.cargo.undefined&&!p.discovered.undefined"));
 run("approach();const carrier=actor('carrier'),escort=actor('escort');flight.pos=V.add(carrier.pos,[0,0,-300]);focusId=carrier.id;hail();scanShip(carrier);hail()");
 assert.ok(run("state().identified&&state().phase==='intercept'&&carrier.scanReport.cargo['Flight recorder']===step().units"));
 run("kill(escort);hail();const n=step().units;const position=cases()[0].pos.slice();updateRecovery(2);const moved=dist(cases()[0].pos,position);p.cargo.Water=holdSize();pull(cases()[0]);");
 assert.ok(run("carrier.fleeing&&!isHostile(carrier)&&Object.keys(npcCargo(carrier)).length===0&&moved>5&&cases().length===n&&recoveryLoad()===0"));
 run("p.cargo.Water=0;pull(cases()[0]);const saved=JSON.stringify(state().sites),offset=cases()[0].pos.slice();p=Registry.pilot(JSON.parse(JSON.stringify(p)));spawnLocal(true);buildStage(false);");
 assert.ok(run('recoveryLoad()===1&&load()===1&&cases().length===n-1&&dist(offset,cases()[0].pos)<.01&&JSON.stringify(state().sites)===saved&&!actor("carrier")&&!actor("escort")'));
 run("for(const e of cases())pull(e);const contracts=p.contracts,credits=p.credits;stationPage=tab=>{mode='station';lastPortTab=tab};const wrong=world.find(e=>e.kind==='planet'&&e.name!==home.name);dockAt(wrong)");
 assert.ok(run("p.mission&&step().kind==='dock'&&load()===n&&p.credits===credits"));
 run("AudioDeck.unlock=()=>{};dockAt(world.find(e=>e.name===home.name));doAction('recoveryhandoff:call')");
 assert.ok(run("atFreightDesk()&&lastPortTab==='dispatch'&&state().heardReply&&radio.speaker==='Merrit Fenn'&&p.credits===credits"));
 run("doAction('recoveryhandoff:deliver');doAction('recoveryhandoff:deliver')");
 assert.ok(run('!p.mission&&recoveryLoad()===0&&load()===0&&p.credits===credits+offer.reward&&p.contracts===contracts+1'));
});
test('carrier destruction releases freight immediately while its surviving escort retains damage',()=>{
 const run=game();takeRecovery(run,2);
 run("approach();actor('escort').health=18;actor('escort').fittingHealth={g0:0};kill(actor('carrier'));const pos=cases()[0].pos.slice();buildStage(false)");
 assert.ok(run("state().phase==='pickup'&&cases().length===step().units&&dist(cases()[0].pos,pos)<.01&&actor('escort').health===18&&actor('escort').fittingHealth.g0===0"));
 run("const e=cases()[0],axis=[0,0,1];fireBeam(V.sub(e.pos,[0,0,20]),axis,{damage:40,range:50,kind:'laser',beamLife:.2,beamWidth:.2,color:'#fff'},0)");
 assert.ok(run("!p.mission&&!p.contracts&&!world.some(e=>e.recoveryCase!==undefined)"));
});
test('unrecovered cold cases keep their cooling deadline after reload and release hold space on failure',()=>{
 const run=game();takeRecovery(run,1);
 run("approach();kill(actor('carrier'));pull(cases()[0]);updateRecovery(159);p=Registry.pilot(JSON.parse(JSON.stringify(p)));spawnLocal(true);buildStage(false);updateRecovery(20)");
 assert.ok(run('state().age===179&&recoveryLoad()===1'));run('updateRecovery(1)');
 assert.ok(run("!p.mission&&load()===0&&!p.contracts"));
});

test('a board escort must muster and protect both freighters until the receiving berth is clear',()=>{
 const run=game(true);
 run(`const home=world.find(e=>e.kind==='station'&&hasFixedBerth(e)),st=boardEscortStep(home,2);
  p.mission={source:'job',system:p.system,step:0,n:0,def:{title:'Convoy watch',reward:2700,steps:[st]}};
  var hudDuringLaunch=boardEscortOrders();buildStage(false);
  const lead=escortHauler(),tail=escortTender(),destination=escortBerth(st.destination),before=p.credits;
  let pos=lead.pos.slice();moveBoardEscort(lead,20);`);
 assert.match(run('hudDuringLaunch[1]'),/Launch/);
 assert.equal(run('dist(pos,lead.pos)'),0);
 assert.ok(run('dist(home.pos,destination.pos)')>8000);
 run(`const s=p.mission.escortRun;flight.pos=V.add(lead.pos,[60,10,0]);maneuver('formation',lead);moveBoardEscort(lead,.05);
  const entry=world.find(e=>e.kind==='lane'&&getE(e.mate));lead.pos=entry.pos.slice();flight.pos=V.add(lead.pos,[30,0,0]);
  startNpcLane(lead,entry);lead.npcLane.age=lead.npcLane.duration*.47;moveBoardEscort(lead,.05);`);
 assert.equal(run("s.phase==='ambush'&&laneOffline(entry)&&!transit&&world.filter(e=>e.escortRaider!==undefined).length===2"),true);
 run(`const threat=world.find(e=>e.escortRaider===1);damageEscort(tail,80);hurt(threat,10000);
  rememberBoardEscort();const snapshot=JSON.stringify(p.mission);p.mission=JSON.parse(snapshot);buildStage(false);`);
 assert.equal(run("escortTender().health"),280);
 assert.equal(run("world.filter(e=>e.escortRaider!==undefined&&!e.dead).length"),1);
 run(`for(const e of world.filter(q=>q.escortRaider!==undefined))hurt(e,10000);moveBoardEscort(escortHauler(),.05);`);
 assert.equal(run("p.mission.escortRun.phase"),'regroup');
 run(`const h=escortHauler(),t=escortTender();p.mission.escortRun.phase='approach';
  flight.pos=h.pos.slice();h.npcPort={phase:'docked'};h.docked=true;moveBoardEscort(h,.05)`);
 assert.equal(run('p.contracts'),0);
 run('t.docked=true;moveBoardEscort(h,.05)');
 assert.equal(run('p.contracts===1&&p.credits>=before+2700&&!p.mission'),true);
});

test('losing the second transport or abandoning cover cancels the whole escort',()=>{
 for(const loss of ['tender','desertion']){
  const run=game();
  run(`const origin=world.find(e=>e.kind==='station'),st=boardEscortStep(origin,2);
   p.mission={source:'job',system:p.system,step:0,n:0,def:{title:'Convoy watch',reward:2700,steps:[st]}};
   buildStage(false);p.mission.escortRun.phase='inbound';`);
  if(loss==='tender')run('damageEscort(escortTender(),10000)');
  else run('flight.pos=V.add(escortHauler().pos,[3900,0,0]);monitorBoardEscort(20);monitorBoardEscort(16)');
  assert.equal(run('!p.mission&&p.contracts===0&&!world.some(e=>e.boardHauler||e.boardTender)'),true);
 }
});

test('convoy formation waits for coupling, accepts a hold and preserves the freight scan',()=>{
 const run=game(true);
 run(`const origin=world.find(e=>e.kind==='station'),st=boardEscortStep(origin,2);
  p.mission={source:'job',system:p.system,step:0,n:0,def:{title:'Convoy watch',reward:2700,steps:[st]}};
  buildStage(false);const h=escortHauler(),entry=world.find(e=>e.kind==='lane'&&getE(e.mate)),port=escortBerth(st.destination);
  h.pos=entry.pos.slice();h.routeLane=entry.id;flight.pos=V.add(entry.pos,[400,0,0]);maneuver('formation',h);
  updateNpcRoute(h,.05,port);`);
 assert.equal(run('h.waitingForSlot&&!h.npcLane&&!transit'),true);
 run(`flight.pos=V.add(entry.pos,[50,0,0]);updateNpcRoute(h,.05,port)`);
 assert.equal(run('!!h.npcLane&&transit.formation===h.id'),true);
 run(`transit=null;h.npcLane=null;p.mission.escortRun.phase='inbound';focusId=h.id;
  flight.pos=h.pos.slice();flight.auto=h.id;flight.autoMode='formation';scanTarget();hail();`);
 assert.equal(run("p.mission.escortRun.phase==='hold'&&!flight.auto&&h.scanReport.cargo['Spinning frames']===10"),true);
 run('rememberBoardEscort();const data=JSON.stringify(p);p=JSON.parse(data);spawnLocal(true)');
 assert.equal(run("p.mission.escortRun.phase==='hold'&&escortHauler().scanReport.cargo['Spinning frames']===10"),true);
 run("const restored=escortHauler();flight.pos=V.add(restored.pos,[70,0,0]);maneuver('formation',restored);moveBoardEscort(restored,.05)");
 assert.equal(run("p.mission.escortRun.phase==='inbound'"),true);
});

test('short-port escorts need a remote seal check before they can enter the receiving berth',()=>{
 const run=game(true);
 run(`p.system='Colorado';spawnLocal();const home=escortOrigin('Pueblo Station'),st=boardEscortStep(home,0);
  p.mission={source:'job',system:p.system,step:0,n:0,def:{title:'Precious freight',reward:2700,steps:[st]}};
  buildStage(false);const h=escortHauler(),buoy=world.find(e=>e.escortCheckpoint),s=p.mission.escortRun;
  flight.pos=h.pos.slice();focusId=h.id;scanTarget();`);
 assert.equal(run('st.inspection&&dist(home.pos,buoy.pos)>8000&&!s.inspected'),true);
 run(`s.phase='inbound';h.pos=V.add(buoy.pos,[50,0,0]);flight.pos=V.add(h.pos,[40,0,0]);moveBoardEscort(h,.05);
  interact(buoy);moveBoardEscort(h,30)`);
 assert.equal(run("s.phase==='inspection'&&!buoy.dead&&focusId===h.id"),true);
 run('scanTarget();rememberBoardEscort();const record=JSON.stringify(p);p=JSON.parse(record);spawnLocal(true)');
 assert.equal(run("p.mission.escortRun.inspected&&p.mission.escortRun.phase==='regroup'&&!world.some(e=>e.escortCheckpoint)"),true);
 assert.equal(run("world.filter(e=>e.kind==='lane').every(e=>escortRing(escortLaneKey(e))===e)"),true);
});

test('the three original titles in each contract family still rotate alongside named consignments',()=>{
 const run=game();
 const counts=run(`(()=>{p.port=world[0].name;const offers=new Map();
  for(boardSeed=0;boardSeed<700;boardSeed++)for(const job of jobs()){
   if(job.steps[0].criticalId)continue;
   if(!offers.has(job.kind))offers.set(job.kind,new Set());
   offers.get(job.kind).add(job.title);
  }
  return [...offers.values()].map(titles=>titles.size);
 })()`);
 assert.equal(counts.length,12);assert.ok(counts.every(count=>count===3));
});

function acceptCourier(run,variant){
 run(`mountViewer=()=>{};AudioDeck.unlock=()=>{};const home=world.find(e=>e.kind==='station');p.port=home.name;mode='station';let offer;
  for(boardSeed=0;!offer&&boardSeed<800;boardSeed++)offer=jobs().find(j=>j.kind==='Courier'&&j.steps[0].variant===${variant});
  startMission('job',0,offer);finishApproach();
  const state=()=>p.mission?.courier,packet=()=>world.find(e=>e.courierPacket&&!e.dead);
  const near=e=>{flight.pos=V.add(e.pos,[0,0,-45]);focusId=e.id};
  const cross=()=>{updateCourier(1);near(packet());collect(true);arrive(offer.system);enterFlight();};`);
}

test('a bonded weighbill ejects once, retains its damage and needs the correct receiving register',()=>{
 const run=game(true);acceptCourier(run,0);
 run(`const lighter=obj(),stowed=packet().pos.slice();near(packet());collect(true);const heldInRack=packet().stowed&&!load();near(lighter);hail();const launchPos=packet().pos.slice();near(packet());collect(true);const clamped=!!packet()&&!load();updateCourier(2);
  const moved=dist(launchPos,packet().pos);damageCourierPacket(packet(),11);near(lighter);hail();
  const held=JSON.stringify(p);p=JSON.parse(held);spawnLocal(true);enterFlight();`);
 assert.ok(run('heldInRack&&clamped&&dist(launchPos,stowed)===0&&moved>10&&world.filter(e=>e.courierPacket).length===1&&packet().health===25'));
 run(`p.cargo={grain:holdSize()};near(packet());collect(true);`);assert.ok(run('!!packet()&&!courierLoad()'));
 run(`p.cargo={};cross();const old=JSON.stringify(p);p=JSON.parse(old);spawnLocal(true);enterFlight();
  let port=escortOrigin(offer.steps[2].targetName);dockAt(port);doAction('courierdesk:sign');`);
 assert.ok(run('courierLoad()===1&&load()===1&&p.mission.step===1&&!p.contracts'));
 run(`launch();finishApproach();near(obj());scanTarget();const code=state().counterfoil,credits=p.credits;
  dockAt(world.find(e=>e.kind==='planet'&&e.name!==port.name));doAction('courierdesk:call');doAction('courierdesk:'+code);`);
 assert.ok(run('p.mission&&!state().called&&load()===1&&p.credits===credits'));
 run(`launch();finishApproach();dockAt(escortOrigin(offer.steps[2].targetName));doAction('courierdesk:'+code);doAction('courierdesk:call');doAction('courierdesk:wrong');`);
 assert.ok(run('state().called&&p.credits===credits&&courierDeskReady()'));
 run("doAction('courierdesk:'+code);doAction('courierdesk:'+code)");
 assert.ok(run('!p.mission&&p.contracts===1&&load()===0&&p.credits===credits+offer.reward'));
});

test('medical formation requires four continuous seconds and the sailing deadline includes a skipped landing',()=>{
 const run=game(true);acceptCourier(run,1);
 run(`near(obj());hail();cross();const tender=()=>world.find(e=>e.courierRole==='medical');
 near(tender());updateCourier(.1);maneuver('formation',tender());updateCourier(2);
 flight.pos=V.add(tender().pos,[400,0,0]);updateCourier(.2);`);
 assert.equal(run('state().lock'),0);
 run(`near(tender());maneuver('formation',tender());updateCourier(2);save();
 const data=JSON.stringify(p);p=JSON.parse(data);spawnLocal(true);enterFlight();resumeCourierFormation();updateCourier(1.99);`);
 assert.equal(run('p.mission.step'),1);
 run('updateCourier(.02);const first=state().remaining;updateCourier(10);save();');
 assert.ok(run('step().courierReceipt&&first>30&&state().remaining===first-10&&load()===1'));
 run(`const port=escortOrigin(step().targetName);near(port);stationTransition('dock',port,()=>dockAt(port));state().remaining=.25;finishApproach();`);
 assert.ok(run('!p.mission&&!p.contracts&&load()===0'));
});

test('the diplomatic signature requires the heard countersign, proximity and the accredited launch',()=>{
 for(const legit of [false,true]){
  const run=game(true);acceptCourier(run,2);
  run(`near(obj());hail();cross();let i=${legit?'state().accredited':'1-state().accredited'};
   let witness=world.find(e=>e.courierRole==='witness'+i);near(witness);doAction('courierseal');`);
  assert.ok(run('p.mission.step===1&&!state().verified'));
  run('hail();const reply=radio.line;flight.pos=V.add(witness.pos,[550,0,0]);doAction("courierseal");');
  assert.equal(run('p.mission.step'),1);
  run('near(witness);doAction("courierseal")');
  if(legit)assert.ok(run("state().verified&&step().courierReceipt&&reply.toLowerCase().includes(courierCover(state()).split(' · ')[1].toLowerCase())"));
  else assert.ok(run('!p.mission&&!p.contracts&&!load()'));
 }
});

test('destroying a courier case fails the job and an older accepted dock-only courier still pays on landing',()=>{
 const run=game();acceptCourier(run,0);
 run(`near(obj());hail();updateCourier(5);const item=packet(),axis=state().ejectAxis;fireBeam(V.add(item.pos,V.mul(axis,12)),V.mul(axis,-1),{range:24,damage:120,shieldDamage:0,color:'#fff',beamWidth:1,beamLife:.2},'nose');`);
 assert.ok(run('!p.mission&&!load()&&!p.contracts'));
 run(`const old={kind:'dock',system:p.system,targetName:home.name,text:'Deliver a sealed packet.'};p.mission={source:'job',system:p.system,step:0,n:0,def:{kind:'Courier',title:'Priority courier',reward:1800,steps:[old]}};
 const money=p.credits;buildStage(false);dockAt(escortOrigin(home.name))`);
 assert.ok(run('!p.mission&&p.contracts===1&&p.credits===money+1800'));
});

function acceptStrike(run,variant){
 run(`mountViewer=()=>{};AudioDeck.unlock=()=>{};const home=world.find(e=>e.kind==='station');p.port=home.name;mode='station';p.credits=70000;
 let offer;for(boardSeed=0;!offer&&boardSeed<900;boardSeed++)offer=jobs().find(j=>j.kind==='Installation strike'&&j.steps[0].variant===${variant});
 startMission('job',0,offer);finishApproach();
 const state=()=>p.mission?.strike,near=e=>{flight.pos=V.add(e.pos,[0,0,-100]);focusId=e.id};
 const atSite=()=>{near(obj());scanTarget();near(obj());updateStrike(.05)};
 const destroy=role=>{const e=strikeActor(role);hurt(e,10000,10000,'laser')};
 const restore=()=>{save();p=JSON.parse(JSON.stringify(p));spawnLocal(true);enterFlight()};`);
}

test('strike route requires a bearing, both batteries and safe passage of the occupied shift launch',()=>{
 const run=game(true);acceptStrike(run,0);
 run('const credit=p.credits;scanTarget();');assert.ok(run("state().phase==='bearing'&&!strikeActor('west')&&dist(obj().pos,flight.pos)>5000"));
 run("atSite();const hp=strikeActor('east').health;hurt(strikeActor('east'),19,80,'laser');damageEscort(strikeActor('support'),22);const after=strikeActor('east').health;destroy('west');restore()");
 assert.ok(run("state().screen&&after<hp&&strikeActor('east').health===after&&!strikeActor('west')&&strikeActor('support').health===223&&world.filter(e=>e.strikeRole==='lead').length===1"));
 run("destroy('east');destroy('lead');destroy('wing');near(strikeActor('support'));hail();updateStrike(34);");
 assert.ok(run("!!p.mission&&strikeActor('support').pos[2]>state().sites[1][2]+2000"));
 run("near(strikeActor('support'));for(let i=0;i<121;i++){near(strikeActor('support'));updateStrike(.1)}");
 assert.ok(run("!p.mission&&p.contracts===1&&p.credits>=credit+offer.reward&&world.some(e=>e.kind==='traffic'&&e.name==='Keel shift launch'&&!e.mission)"));
});

test('an armored depot requires the demolition flight and retains a launched torpedo across reload',()=>{
 const run=game(true);acceptStrike(run,1);
 run("atSite();const core=strikeActor('core');strikeImpact(core,9999);destroy('west');destroy('east');destroy('lead');destroy('wing');");
 assert.ok(run("!core.dead&&!state().destroyed&&!!p.mission"));
 run("near(strikeActor('core'));scanTarget();for(let i=0;i<1200&&!bolts.some(b=>b.strikeTorpedo);i++)updateStrike(.05);const shot=bolts.find(b=>b.strikeTorpedo);updateProjectile(shot,.15);const before=shot.pos.slice();restore();");
 assert.ok(run("bolts.filter(b=>b.strikeTorpedo).length===1&&dist(bolts.find(b=>b.strikeTorpedo).pos,before)<.001"));
 run("const inbound=bolts.find(b=>b.strikeTorpedo);for(let i=0;i<200&&!state().destroyed;i++)updateProjectile(inbound,.05);");
 assert.ok(run("state().destroyed&&p.mission&&!strikeActor('core')&&strikeCameraActive()"));
 run(`const remnant=world.find(e=>e.strikeResult);
 const fragments=()=>{const pieces=[];visitStrikeCore(remnant,(key,mesh,pos,basis)=>pieces.push({mesh,pos,basis}));return pieces};
 const initial=fragments();updateStrike(2);const later=fragments();
 const damaged=weaponRayContact(V.add(later[0].pos,[0,140,0]),[0,-1,0],remnant,300);
 const opening=weaponRayContact(V.add(remnant.pos,[0,140,0]),[0,-1,0],remnant,300);`);
 assert.ok(run('dist(initial[0].pos,later[0].pos)>5&&dist(later[1].pos,later[0].pos)>dist(initial[1].pos,initial[0].pos)&&!!damaged&&!opening'));
 run('leaveFlightBroadcast()');assert.ok(run('!strikeCameraActive()&&state().manualCamera'));
 run('updateStrike(6.1);restore()');assert.ok(run('!p.mission&&p.contracts===1&&p.strikeSites.length===1&&world.filter(e=>e.strikeResult&&e.variant===3).length===1'));
 run("const wreck=world.find(e=>e.strikeResult);near(wreck);scanTarget()");
 assert.ok(run("chartContactVisible(wreck)&&plotLocalCourse(wreck)&&dist(navigationPoint(wreck),wreck.pos)>strikeRadius(wreck)"));
});

test('the archive releases a single destructible recorder and only the commissioning port pays for it',()=>{
 const run=game(true);acceptStrike(run,2);
 run("atSite();near(strikeActor('core'));scanTarget();");assert.ok(run("!state().released&&!strikeActor('book')"));
 run("destroy('west');destroy('east');near(strikeActor('core'));scanTarget();scanTarget();strikeImpact(strikeActor('book'),13);restore()");
 assert.ok(run("world.filter(e=>e.strikeEvidence).length===1&&strikeActor('book').health===29"));
 run("near(strikeActor('book'));p.cargo={grain:holdSize()};collect(true);");
 assert.ok(run("!state().book&&!!strikeActor('book')"));
 run("p.cargo={};collect(true);destroy('lead');destroy('wing');updateStrike(.05);restore();const fee=p.credits;const other=world.find(e=>e.kind==='planet'&&e.name!==home.name);dockAt(other)");
 assert.ok(run("step().kind==='dock'&&state().book&&load()===1&&!p.contracts&&p.credits===fee"));
 run("launch();finishApproach();dockAt(escortOrigin(home.name))");assert.ok(run('strikeReceiptReady()&&load()===1&&p.credits===fee'));run("doAction('strikereceipt');doAction('strikereceipt')");assert.ok(run('!load()&&!p.mission&&p.contracts===1&&p.credits===fee+offer.reward'));
});

test('occupied infrastructure, a lost relief ship, and withdrawing from an active strike have consequences',()=>{
 for(const [variant,action] of [[0,"strikeImpact(strikeActor('core'),999)"],[1,"damageEscort(strikeActor('support'),999)"],[2,"arrive(sys().links[0])"]]){
  const run=game();acceptStrike(run,variant);run('atSite();'+action);
  assert.ok(run("!p.mission&&!p.contracts&&!load()&&p.log.some(s=>s.includes('Contract failed'))"));
 }
});

test('forward weapons and launcher feet meet the rendered skin of every registered hull',()=>{
 const run=game();assert.ok(run(`U.ships.every(hull=>{
  const points=[];
  for(let i=0;i<=hull.mounts;i++){
   const rack=i===hull.mounts,s=fixedSocket(hull.model,rack?0:i,rack);
   const seat=meshContact(shipMesh(hull.model),V.add(s.surface,V.mul(s.normal,.1)),V.mul(s.normal,-1),.102);
   if(!seat||Math.abs(seat.distance-.1)>.002||points.some(other=>dist(s.surface,other)<.12))return false;
   points.push(s.surface);
  }
  return true;
 })`));
});

test('notebook records encountered objects and scanned fittings and retains sold cargo in a pilot backup',()=>{
 const run=game(true);run(`const disk=new Map();localStorage.setItem=(k,v)=>disk.set(k,v);localStorage.getItem=k=>disk.get(k)??null;
  const remote=world.find(e=>e.kind==='planet');flight.pos=V.add(remote.pos,[remote.r+70,0,0]);
  worldClock+=3;updateDiscoveries();const merchant=add('traffic','Test freighter',V.add(flight.pos,[40,0,0]),{model:7,cargo:{Water:4}});
  prepareNpc(merchant);scanShip(merchant);p.cargo.Water=2;save();delete p.cargo.Water;save();startPilot('free');notebookReconcile();
  const entries=Object.values(p.notebook),has=(type,name)=>entries.some(e=>e.type===type&&e.name===name);`);
 assert.ok(run("has('planet',remote.name)&&has('goods','Water')&&has('ship',U.ships[7].name)&&entries.some(e=>e.type==='gun'&&e.source==='Ship scan')"));
 assert.ok(run("entries.every(e=>e.system===p.system)&&!entries.some(e=>e.type==='artifact')&&!(p.cargo.Water>0)"));
});

test('board timing grid, rival, aperture, deadlines, receipt and splits survive a race weekend',()=>{
 for(const variant of [0,1,2]){
  const run=game(true);run(`const disk=new Map();localStorage.setItem=(k,v)=>disk.set(k,v);localStorage.getItem=k=>disk.get(k)??null;
   const issuer=world.find(hasFixedBerth),variant=${variant};const def={title:boardTrials[variant].name,reward:4100,steps:trialSteps(variant,issuer.name,p.system)};
   p.mission={source:'job',system:p.system,step:0,n:0,def};buildStage(false);let s=p.mission.trial;
   const grid=()=>{flight.pos=s.grid.slice();flight.speed=0;updateBoardTrial(.1);updateBoardTrial(3)};
   grid();const initial=world.find(e=>e.trialRival)?.pos.slice();updateBoardTrial(1);const competitor=world.find(e=>e.trialRival);
   const first=trialMark(s),off=V.basis(first.yaw,first.pitch)[0],axis=first.gateAxis;
   const outside=V.add(first.pos,V.mul(off,first.r*1.2));flight.pos=V.add(outside,axis);updateBoardTrial(.05,V.sub(outside,axis));
   const missed=s.missed===0&&!s.passed;updateBoardTrial(trialDeadline(s)+1);const lost=s.phase==='grid'&&s.attempt===2;
   grid();function cross(){const gate=trialMark(s),d=gate.gateAxis,from=V.sub(gate.pos,d);flight.pos=V.add(gate.pos,d);updateBoardTrial(.1,from)}
   cross();flight.vel=[3,7,10];flight.throttle=.8;const time=s.elapsed,shape=JSON.stringify(s.gates);save();startPilot('free');s=p.mission.trial;
   const resumed=s.passed===1&&s.elapsed===time&&JSON.stringify(s.gates)===shape&&flight.vel[2]===10;
   while(s.phase==='lap')cross();
   const got=s.splits.slice(),duration=s.finish,original=p.credits;mode='station';p.port='Wrong port';fileTrialReceipt();const refused=!!p.mission;
   p.port=issuer.name;stationPage=()=>{};fileTrialReceipt();fileTrialReceipt();
  `);
  assert.ok(run("missed&&lost&&resumed&&refused&&!p.mission&&p.contracts===1&&p.credits===original+4100&&Object.values(p.trialRecords)[0]===duration"));
  assert.equal(run('got.length'),[4,2,3][variant]);if(!variant)assert.ok(run('dist(initial,competitor.pos)>1'));
 }
});

test('station gallery cars coast between fixed platforms on the same rail used in hull contact',()=>{
 const run=game();run(`const station={name:'Test ring',kind:'station',model:2,pos:[15,5,-18],scale:30,yaw:.6,pitch:.2,roll:-.1};
  const start=32-hash(station.name)%27,first=galleryCarPose(station,start+1),second=galleryCarPose(station,start+17);
  worldClock=start+11;const car=galleryCarPose(station,worldClock),parts=[];
  berthBodyContact(station,(mesh,pos,basis,scale)=>{parts.push({mesh,pos,basis,scale});return null});
  const actual=parts.find(part=>part.mesh===Models.galleryCar());`);
 assert.ok(run("dist(first.pos,second.pos)>20&&dist(car.pos,actual.pos)===0&&car.scale===actual.scale&&dist(galleryCarPose(station,start+20).pos,second.pos)<1e-8"));
 assert.ok(run("!galleryCarPose({...station,model:1},3)&&!galleryCarPose({...station,carrier:true},3)"));
});

test('recovered contract cargo, orbital hardware and optional artifacts get interactive notebook meshes',()=>{
 const run=game();assert.ok(run(`(()=>{
   const objects=[{kind:'salvage',name:'Clinic roster · seal 211',courierPacket:true,variant:1},{kind:'installation',name:'Pump',strikeCore:true,variant:0},
    {kind:'station',name:'Ore Works',bellStation:true},{kind:'enemy',name:'Gunboat',gunboat:true}];
   for(const e of objects)observeContact(e,'Survey log');
   const relic=U.artifacts[0];p.artifacts={[relic.id]:{system:p.system}};recordPilotInventory();
   const preview={...renderer,sphere:sphereMesh(),mesh(){},field(){},glow(){}};
   return Object.values(p.notebook).every(entry=>{const view=notebookModel(entry,preview);view.extra?.();return !!view.mesh.p.length&&view.size>0})&&
    Object.values(p.notebook).filter(e=>e.type==='artifact').length===1;
 })()`));
});

function openBoardWarrant(run,variant){
 run(`p.rank=8;p.port=world.find(e=>e.kind==='station'&&hasFixedBerth(e)).name;
 const issuer=p.port,origin=p.system;let offer;for(boardSeed=0;!offer&&boardSeed<500;boardSeed++)offer=jobs().find(j=>j.kind==='Assassination'&&j.steps[0].variant===${variant});
 startMission('job',0,offer);finishApproach();arrive(offer.system);const lead=obj(),s=p.mission.warrant;
 const fromLead=dist(flight.pos,lead.pos);focusId=lead.id;
 function readLead(){if(step().variant===0)hail();else scanTarget()}
 readLead();if(s.phase!=='lead')throw Error('remote witness accepted');flight.pos=V.add(lead.pos,[0,50,0]);readLead();
 const sector=obj();flight.pos=V.add(sector.pos,[0,0,-1950]);updateWarrant(.1);
 const commander=world.find(e=>e.warrantSlot===s.marked),other=world.find(e=>e.warrantRole==='wing'&&e!==commander);
 function scanAt(e){flight.pos=V.add(e.pos,[0,45,0]);focusId=e.id;scanTarget()}
 `);
}
test('new board warrants require local evidence and a positive drive match',()=>{
 for(const variant of [0,1,2]){
  const run=game();openBoardWarrant(run,variant);
  assert.ok(run('fromLead')>6500);assert.ok(run('dist(lead.pos,sector.pos)')>8000);
  run('scanAt(other)');assert.equal(run('s.phase'),'inspect');
  assert.ok(run('other.scanReport.driveSerial!==step().serial&&!isHostile(other)'));
  run('scanAt(commander);rememberWarrant();');assert.equal(run('s.phase'),'engage');assert.ok(run('isHostile(commander)&&warrantDossier().includes(step().serial)'));
  run('hurt(other,10000);hurt(commander,10000)');
  if(variant===2){
   assert.equal(run('s.phase'),'drum');assert.ok(run("world.some(e=>e.warrantRole==='wing'&&!e.dead)"));
   run('const drum=obj();flight.pos=drum.pos.slice();p.cargo.Water=holdSize();collect(true)');
   assert.equal(run('drum.dead===true'),false);run('delete p.cargo.Water;collect(true)');
   assert.ok(run("step().warrantReceipt&&s.aboard&&load()===1&&p.contracts===0"));
   run("mountViewer=()=>{};arrive(origin);dockAt(world.find(e=>e.name===issuer));fileWarrantDrum();fileWarrantDrum()");
  }
  assert.equal(run('p.contracts'),1);assert.equal(run('p.mission'),null);
 }
});
test('warrant registration, escort losses and a disrupted physical escape survive reload',()=>{
 const run=game();openBoardWarrant(run,1);run(`scanAt(other);scanAt(commander);hurt(other,10000);
 commander.shield=0;commander.health=commander.maxHealth*.4;updateWarrant(.1);const gap=dist(commander.pos,s.exit);
 for(let i=0;i<40;i++)moveWarrantShip(commander,.05);
 const before=dist(commander.pos,s.exit);disruptNpcCruise(commander);const health=commander.health;
 rememberWarrant();p=JSON.parse(JSON.stringify(p));buildStage(false);let restored=obj();`);
 assert.ok(run('before<gap'));assert.ok(run('restored.warrantSlot===p.mission.warrant.marked&&restored.health===health&&restored.cruiseDisabled===5'));
 assert.equal(run("world.filter(e=>e.warrantRole==='wing'&&!e.dead).length"),2);
 run("flight.pos=V.add(restored.pos,[4200,4000,3000]);for(let i=0;p.mission&&i<5000;i++)moveWarrantShip(restored,.05)");
 assert.equal(run('p.mission'),null);assert.equal(run('p.contracts'),0);
});
test('unconfirmed fire cancels a warrant and destroyed evidence cannot be filed',()=>{
 const early=game();openBoardWarrant(early,0);early('hurt(other,1)');assert.equal(early('p.mission'),null);
 const run=game();openBoardWarrant(run,2);run('scanAt(commander);hurt(commander,10000);damageWarrantDrum(obj(),100)');assert.equal(run('p.mission'),null);assert.equal(run('p.contracts'),0);
});
test('older warrants retain the positions, damage and losses of their marked wing',()=>{
 for(const kind of ['assassinate','capture']){
  const run=game();warrant(run,kind);run(`let lead=obj();lead.pos=[17,92,484];lead.shield=0;hurt(lead,6);const hull=lead.health;
   hurt(world.find(e=>e.contractGuard),10000);rememberWarrant();p=JSON.parse(JSON.stringify(p));buildStage(false);`);
  assert.equal(run('world.filter(e=>e.contractGuard).length'),1);assert.equal(run('obj().health'),run('hull'));assert.equal(run("obj().pos.join()"),'17,92,484');
 }
});
test('eliminating the pickup tender strands a fleeing commander across save and reload',()=>{
 const run=game();openBoardWarrant(run,1);run(`scanAt(commander);updateWarrant(.1);const pickup=warrantActor('pickup');
 if(!commander.fleeing||!isHostile(pickup))throw Error('pickup not activated');
 hurt(pickup,10000);rememberWarrant();p=JSON.parse(JSON.stringify(p));buildStage(false);updateWarrant(180);`);
 assert.equal(run('p.mission.warrant.noPickup'),true);assert.equal(run('p.mission.warrant.phase'),'engage');
 assert.ok(run("!warrantActor('pickup')&&!obj().fleeing&&p.contracts===0"));
 run('hurt(obj(),10000)');assert.equal(run('p.contracts'),1);
});
test('the cargo scanner sweeps a glowing contour along the fitted ship and fades',()=>{
 const run=game();run(`const craft=makeEnemy([80,0,120]);flight.pos=[0,4,0];const r={cam:{eye:flight.pos},lines:[],beam(a,b){this.lines.push([a,b])}};
 scanShip(craft);drawHullScan(craft,r,V.basis(),simTime+.4);const first=r.lines.slice();r.lines=[];drawHullScan(craft,r,V.basis(),simTime+.95);const second=r.lines.slice();r.lines=[];drawHullScan(craft,r,V.basis(),simTime+2);`);
 assert.ok(run('first.length>0&&second.length>0&&first[0][0][2]>second[0][0][2]'));
 assert.equal(run('r.lines.length'),0);
});
test('a surviving escort can tow the original evidence, lose it under fire, or deliver it to the tender',()=>{
 for(const intercept of [false,true]){
  const run=game();openBoardWarrant(run,2);run(`scanAt(commander);hurt(commander,10000);
  const drum=obj(),hauler=world.find(e=>e.warrantSlot===s.haulSlot),pickup=warrantActor('pickup');
  hauler.pos=V.add(drum.pos,[0,0,80]);const start=drum.pos.slice();
  for(let i=0;i<200;i++)moveWarrantShip(hauler,.05);const gap=dist(drum.pos,start);
  rememberWarrant();p=JSON.parse(JSON.stringify(p));buildStage(false);
  const recovered=obj(),tow=world.find(e=>e.warrantSlot===p.mission.warrant.haulSlot);`);
  assert.ok(run('gap>50&&p.mission.warrant.tow===7&&dist(tow.pos,recovered.pos)<120'));
  if(intercept){
   run('hurt(tow,10000);flight.pos=recovered.pos.slice();collect(true)');
   assert.ok(run('step().warrantReceipt&&p.mission.warrant.aboard&&load()===1'));
  }else{
   run("tow.pos=V.add(warrantActor('pickup').pos,[0,0,85]);moveWarrantShip(tow,.05)");
   assert.equal(run('p.mission'),null);
  }
 }
});

function openDisposal(run,variant){
 run(`p.rank=8;p.port=world.find(e=>e.kind==='station'&&hasFixedBerth(e)).name;
 const issuer=p.port,origin=p.system;let offer;for(boardSeed=0;!offer&&boardSeed<500;boardSeed++)offer=jobs().find(j=>j.kind==='Contraband destruction'&&j.steps[0].variant===${variant});
 startMission('job',0,offer);finishApproach();if(offer.system!==p.system)arrive(offer.system);
 const s=p.mission.disposal,initial=obj(),contracts=p.contracts;
 flight.pos=s.sites[0].slice();updateDisposal(.1);updateDisposal(20);
 flight.pos=s.sites[1].slice();updateDisposal(80);
 if(s.trace!==20||s.phase!=='hold')throw Error('Trace advanced outside relay coverage');
 buildStage(false);flight.pos=s.sites[0].slice();updateDisposal(44);
 const picket=disposalShip('picket0');if(picket.dead||s.phase!=='intercept')throw Error('Missing lookout');
 flight.pos=s.sites[1].slice();updateDisposal(.1);const carrier=disposalShip('carrier');
 function shootHull(e){hurt(e,1e6,1e6,'laser')}
 function inspect(e){focusId=e.id;flight.pos=V.add(e.pos,[0,20,0]);scanTarget()}
 function shootCase(e){const axis=V.basis(e.yaw,e.pitch,e.roll)[e.variant===1?1:2],start=V.sub(e.pos,V.mul(axis,12));fireBeam(start,axis,{range:24,damage:100,beamLife:.3,beamWidth:.1,color:'#fff'},0)}
 `);
}
test('relay sweep unlocks a second site, then ship and physical freight must be destroyed separately',()=>{
 const run=game();openDisposal(run,0);
 assert.equal(run('offer.system'),run('origin'));assert.ok(run('dist(...s.sites)')>8000);
 run("inspect(carrier)");assert.equal(run('carrier.scanReport.cargo[disposalFreight[0]]'),1);
 run('shootHull(carrier);const cache=obj(),pay=p.credits;flight.pos=cache.pos.slice();collect(true)');
 assert.equal(run('p.contracts'),run('contracts'));assert.equal(run('cache.dead'),undefined);
 run('updateDisposal(.75);damageDisposalCase(cache,9,true);rememberDisposal();const old=cache.pos.slice();buildStage(false);const loose=obj()');
 assert.ok(run('loose.health===23&&dist(loose.pos,old)<.001&&!disposalShip("carrier")'));
 run('shootCase(loose)');assert.ok(run('p.contracts===contracts+1&&p.credits===pay+offer.reward&&mode==="flight"'));
 assert.ok(run('world.some(e=>e.name==="Relay lookout"&&!e.dead&&isHostile(e)&&!e.mission)'));
});
test('clinic seals govern recovery and destroying a verified carton fails the order',()=>{
 for(const breakSeal of [false,true]){
  const run=game();openDisposal(run,1);run(`shootHull(carrier);
  const real=disposalLoose().find(e=>s.cases[e.disposalCase].protected),fake=disposalLoose().find(e=>e!==real);
  const inventory=p.cargo.Pharmaceuticals||0;flight.pos=real.pos.slice();interact(real);if(real.dead)throw Error('Unscanned carton recovered');
  inspect(real);damageDisposalCase(real,50,false);if(real.dead)throw Error('Escort fire lost the clinic carton');`);
  if(breakSeal){run('shootCase(real)');assert.ok(run('!p.mission&&p.contracts===contracts'));continue}
  run('interact(real);buildStage(false);const carton=obj();inspect(carton);const b={age:0,ttl:1,who:"player",damage:50,vel:[0,0,100],col:"#fff"};const hit=projectileImpact(b,V.sub(carton.pos,[0,0,9]),V.add(carton.pos,[0,0,9]));applyProjectileImpact(b,hit)');
  assert.ok(run('p.cargo.Pharmaceuticals===inventory+1&&!p.mission&&p.contracts===contracts+1'));
 }
});
test('archive tractor preserves position through rebuild and follows the ship holding the archive',()=>{
 for(const interrupt of [null,'carrier','runner']){
  const run=game();openDisposal(run,2);
  run(`let r=disposalShip('runner');for(let i=0;i<800&&s.handover<4;i++)moveDisposalShip(r,.05);const at=disposalLoadPoint();buildStage(false);r=disposalShip('runner')`);
  assert.ok(run('s.handover>=4&&dist(at,disposalLoadPoint())<.001'));
  if(interrupt){run(`shootHull(disposalShip("${interrupt}"));`);assert.ok(run('dist(obj().pos,at)<7'))}
  else{run("for(let i=0;i<200&&s.owner==='carrier';i++)moveDisposalShip(r,.05);shootHull(disposalShip('carrier'));");assert.ok(run('s.owner==="runner"&&s.phase==="carrier"&&obj()===r'));run('shootHull(r)')}
  run('const archive=obj();shootCase(archive)');assert.ok(run('!p.mission&&p.contracts===contracts+1'));
 }
});

function openArrest(run,variant){
 run(`p.rank=8;p.port=world.find(e=>e.kind==='station'&&hasFixedBerth(e)).name;
 const issuer=p.port,origin=p.system;let offer;for(boardSeed=0;!offer&&boardSeed<500;boardSeed++)offer=jobs().find(j=>j.kind==='Prisoner recovery'&&j.steps[0].variant===${variant});
 startMission('job',0,offer);finishApproach();arrive(offer.system);
 const s=p.mission.arrest,st=step(),lead=obj(),initial=dist(lead.pos,flight.pos);
 function approach(e,offset=40){focusId=e.id;flight.pos=V.add(e.pos,[0,0,-offset])}
 function read(){if(st.variant===1)hail();else scanTarget()}
 read();if(s.phase!=='lead')throw Error('Read distant lead');approach(lead);read();
 const fix=obj();approach(fix,1900);updateArrest(.1);
 let subject=arrestShip('subject');const pay=offer.reward;
 function rebuild(){p=JSON.parse(JSON.stringify(p));buildStage(false);subject=arrestShip('subject')}
 function retrieve(){const pod=world.find(e=>e.arrestPod&&!e.stowed&&!e.dead);approach(pod);collect(true)}
 `);
}
test('live warrant keeps surrender, physical capsule, escorts and signed return across saves',()=>{
 const run=game(true);openArrest(run,0);assert.ok(run('initial>8000&&dist(lead.pos,fix.pos)>8000'));
 run(`approach(subject);subject.shield=0;hurt(subject,subject.health*.35);updateArrest(.1);hail();const pod=obj();if(!s.vacated||!pod.arrestPod)throw Error('Missing surrender');
 const wing=arrestShip('wing0');wing.health=32;const old=pod.pos.slice();updateArrest(1);damageArrestPod(pod,7);save();const at=pod.pos.slice(),seconds=s.pod.oxygen;
 rebuild();const after=obj();if(dist(after.pos,at)>1e-8||after.health!==48||dist(old,after.pos)<2)throw Error('Pod pose lost');
 p.cargo.Water=holdSize();retrieve();
 `);assert.ok(run('arrestShip("wing0").health===32&&arrestShip("subject").freightTruce&&step().arrestReceipt&&load()===holdSize()'));
 run(`mountViewer=()=>{};arrive(origin);const other=world.find(e=>e.name!==issuer&&hasFixedBerth(e));dockAt(other);signArrestReceipt();if(!p.mission)throw Error('Wrong desk accepted');enterFlight();buildStage(false);dockAt(obj());const credits=p.credits;signArrestReceipt();signArrestReceipt()`);
 assert.ok(run('p.port===issuer&&!p.mission&&load()===holdSize()&&p.credits===credits+pay&&p.contracts===1'));
});
test('prison transport requires an in-range pressure transfer or an emergency pickup from its wreck',()=>{
 for(const route of ['collar','wreck','friendly fire']){
  const run=game();openArrest(run,1);
  run(`let attached=world.find(e=>e.stowed&&e.arrestPod);approach(attached);collect(true);if(p.mission.prisoner)throw Error('Collected through clamp');
  approach(subject);hail();updateArrest(5);approach(subject,400);updateArrest(12);if(s.pressure!==5)throw Error('Remote collar');
  rebuild();if(p.mission.arrest.pressure!==5||!p.mission.arrest.contact)throw Error('Pressure reset');`);
  if(route==='friendly fire'){run('hurt(subject,1e6,1e6,"laser",true)');assert.ok(run('!p.mission&&p.contracts===0'));continue}
  if(route==='wreck'){run('hurt(subject,1e6,1e6,"laser",false)');assert.equal(run('p.mission.arrest.pod.oxygen'),42)}
  else{run('approach(subject);updateArrest(7)');assert.ok(run('p.mission.arrest.vacated&&arrestShip("subject")'))}
  run('retrieve();arrive(origin);flight.pos=V.add(obj().pos,[0,0,6200]);updateArrest(.1);const wing=arrestShip("retrieval0");hurt(wing,1e6,1e6,"laser");rebuild()');
  assert.ok(run('step().arrestReceipt&&p.mission.prisoner&&!arrestShip("retrieval0")&&arrestShip("retrieval1")'));
 }
});
test('payroll courier can escape through its passage, be disrupted, or eject a vulnerable capsule',()=>{
 for(const result of ['escape','projectile','oxygen']){
  const run=game();openArrest(run,2);
  assert.equal(run('contractCourseTarget().name'),run('s.exit'));run('updateFlightConsole=()=>{};consoleCommand("intercept")');assert.equal(run('getE(flight.localCourse.destination).name'),run('s.exit'));run('consoleCommand("intercept")');assert.equal(run('flight.localCourse'),null);
  run('s.flightTime=20;for(let i=0;i<130;i++)moveArrestShip(subject,.05);if(!subject.cruise)throw Error("No flee");disruptNpcCruise(subject);moveArrestShip(subject,.5);rebuild()');
  assert.ok(run('!subject.cruise&&subject.cruiseDisabled>4&&p.mission.arrest.flightTime===20'));
  if(result==='escape'){run('const escapeGate=world.find(e=>e.name===s.exit),state=p.mission.arrest,axis=state.exitAxis;subject.pos=V.sub(escapeGate.pos,V.mul(axis,Math.max(200,escapeGate.scale*4)));for(let t=0;p.mission&&t<400;t++)moveArrestShip(subject,.05)')}
  else{run('hurt(subject,1e6,1e6,"laser");const pod=obj();');if(result==='oxygen')run('updateArrest(96)');else run('const b={damage:100,who:"player",age:0,ttl:1,vel:[0,0,100]};const hit=projectileImpact(b,V.sub(pod.pos,[0,0,5]),V.add(pod.pos,[0,0,5]));applyProjectileImpact(b,hit)')}
  assert.ok(run('!p.mission&&p.contracts===0'));
 }
});

function openBorder(run,variant){
 run(`p.rank=8;p.port=world.find(e=>e.kind==='station'&&hasFixedBerth(e)).name;
 const issuer=p.port,origin=p.system;let offer;for(boardSeed=0;!offer&&boardSeed<500;boardSeed++)offer=jobs().find(j=>j.kind==='Border interdiction'&&j.steps[0].variant===${variant});
 startMission('job',0,offer);finishApproach();arrive(offer.system);
 const post=obj(),st=step(),s=p.mission.border,first=dist(post.pos,flight.pos);
 function approach(e,offset=70){focusId=e.id;flight.pos=V.add(e.pos,[0,0,-offset])}
 function scan(e){approach(e);scanTarget()}
 function reload(){save();p=JSON.parse(JSON.stringify(p));buildStage(false)}
 scanTarget();if(s.phase!=='post')throw Error('Remote bulletin');
 scan(post);const fix=obj();approach(fix,1900);updateBorder(.1);let hauler=borderSuspect(s),civil=world.find(e=>e.borderSlot!==undefined&&e!==hauler);
 scan(civil);hail();if(s.phase!=='inspect'||!civil.scanReport.borderPermit)throw Error('Cleared manifest');
 function verify(){scan(hauler);if(st.variant!==2)hail()}
 `);
}
test('board customs compares real cargo and permits, protects civilians and signs a physical seizure',()=>{
 const run=game(true);openBorder(run,0);
 assert.ok(run('first>8000&&dist(...s.sites.slice(0,2))>8000&&(civil.permit!==st.permit||!npcCargo(civil)[st.goods])'));
 run(`const units=npcCargo(hauler)[st.goods];verify();let c=obj();if(!c.borderSample||npcCargo(hauler)[st.goods]!==units-1)throw Error('Clamps still loaded');
 approach(c);p.cargo.Water=holdSize();collect(true);if(s.aboard)throw Error('Full hold');
 damageBorderHardware(c,9);updateBorder(1);const pos=c.pos.slice();reload();c=obj();if(c.health!==31||dist(c.pos,pos)>1e-6)throw Error('Sample reset');
 p.cargo.Water=0;approach(c);collect(true);const survivor=borderActor('traffic0');buildStage(false);if(survivor!==borderActor('traffic0'))throw Error('Patrol reset on receipt');
 arrive(origin);mountViewer=()=>{};dockAt(obj());const credits=p.credits;fileBorderInspection();fileBorderInspection()`);
 assert.ok(run('!p.mission&&p.credits===credits+offer.reward&&load()===0&&p.contracts===1'));
 const fail=game();openBorder(fail,0);fail('hurt(civil,9,9,"laser",true)');assert.ok(fail('!p.mission&&p.contracts===0&&world.includes(civil)&&civil.retaliating'));
});
test('border technician identifies the transmitter by serial and the licensed distress channel survives',()=>{
 for(const wrong of [true,false]){
  const run=game();openBorder(run,1);run(`verify();const fixes=obj();approach(fixes,1900);updateBorder(.1);
  const wrongNode=world.find(e=>e.borderRelay===1-s.rogue),badNode=world.find(e=>e.borderRelay===s.rogue);
  function shot(e){const from=V.add(e.pos,[0,12,0]);fireBeam(from,[0,-1,0],{range:24,damage:100,color:'#fff',beamWidth:.1,beamLife:.3},0)}
  scan(wrongNode);if(s.authorized)throw Error('Wrong authorization');`);
  if(wrong){run('shot(wrongNode)');assert.ok(run('!p.mission&&p.contracts===0'));continue}
  run('scan(badNode);damageBorderHardware(badNode,12);reload();const unit=obj();if(unit.health!==58||unit.serial!==s.channel)throw Error("Serial lost");shot(unit);reload()');
  assert.ok(run('step().borderReceipt&&world.filter(e=>e.borderRelay!==undefined&&!e.dead).length===1&&world.some(e=>e.borderRelay===1-s.rogue&&!e.dead)'));
 }
});
test('foreign pursuit follows a moving courier and needs both ends of the recorded exchange',()=>{
 for(const result of ['lost','seen','hail','invoice']){
  const run=game();openBorder(run,2);run('verify();');
  if(result==='hail'){run('hail()');assert.ok(run('!p.mission'));continue}
  if(result!=='invoice'){run(`approach(hauler,${result==='lost'?2200:200});updateBorder(12)`);assert.ok(run('!p.mission'));continue}
  run(`trailBorder();if(flight.autoMode!=='trail'||flight.auto!==hauler.id)throw Error('Trail control');
   for(let i=0;i<5000&&s.phase==='shadow';i++){moveBorderShip(hauler,.1);flight.pos=borderTrailPoint(hauler);updateBorder(.1)}
   if(s.phase!=='listen')throw Error('Rendezvous missed');updateBorder(4);reload();resumeBorderTrail();
   if(flight.auto!==borderSuspect(p.mission.border).id||flight.autoMode!=='trail')throw Error('Saved tail lost');
   const state=p.mission.border,buyer=borderActor('buyer');scan(buyer);if(state.result)throw Error('Incomplete exchange');
   flight.pos=borderTrailPoint(borderSuspect(state));updateBorder(6);if(obj()!==buyer||state.phase!=='copy')throw Error('Missing invoice');
   moveBorderShip(buyer,1);scan(buyer);reload();`);
  assert.ok(run('step().borderReceipt&&p.mission.border.receiver==="Moth tender"&&borderActor("buyer")'));
 }
});

test('outbound inspection respects both manifest fields and a moving suspect can clear the frontier',()=>{
 const run=game();openBorder(run,0);
 run(`const mast=world.find(e=>e.borderPylon===0);approach(mast);interact(mast);scanTarget();if(mast.dead||s.phase!=='inspect')throw Error('Mast lost');
 const twins=world.filter(e=>e.borderSlot!==undefined&&e!==hauler);
 if(!twins.some(e=>e.permit===st.permit)||!twins.some(e=>npcCargo(e)[st.goods]))throw Error('Missing partial matches');
 for(const e of twins){scan(e);hail();if(s.phase!=='inspect')throw Error('Wrong ship flagged')}
 const firstPos=hauler.pos.slice();for(let i=0;i<2400&&p.mission;i++)moveBorderShip(hauler,.1);
 if(dist(firstPos,hauler.pos)<4200)throw Error('Target did not cross the line')`);
 assert.ok(run('!p.mission&&p.contracts===0'));
});

test('target status shares contact geometry and mount positions with flight, and a destroyed gun loses its lock',()=>{
 const run=game();
 run(`AudioDeck.unlock=()=>{};renderer.sphere=sphereMesh();const hull=makeEnemy(forwardPoint(90),false,0,{model:7});focusId=hull.id;
 const cold=schematicMounts(hull);scanShip(hull);const fitted=schematicMounts(hull),mark=fitted[0];
 if(cold.length||!mark||dist(mark.anchor,npcMountPose(hull,mark,fitted).anchor)>1e-8)throw Error('Unverified fitting position');
 const views=['Plan','Profile','Oblique'].map(view=>statusGeometry(hull,view));
 if(views.some(v=>!v.faces.length||v.minX>=v.maxX||v.minY>=v.maxY))throw Error('Missing projection');
 const before=views[0].project(mark.anchor);hull.yaw+=1.2;hull.roll=.76;hull.pos=V.add(hull.pos,[900,310,450]);
 const after=statusGeometry(hull,'Plan').project(schematicMounts(hull)[0].anchor);if(dist(before,after)>1e-7)throw Error('Ship-relative marker drift');
 doAction('trackgun:'+hull.id+':'+mark.key);if(hull.trackedGun!==mark.key)throw Error('No lock');
 hull.shield=0;hitNpcFitting(hull,mark,fittingStrength(mark.index)+2,hull.pos,true);
 if(hull.trackedGun!=null||schematicMounts(hull).find(m=>m.key===mark.key).integrity!==0)throw Error('Lost fitting still active');
 doAction('trackgun:'+hull.id+':'+mark.key)`);
 assert.ok(run('hull.trackedGun==null'));
});
test('contact bands respect sensor visibility and schematics distinguish physical structures from navigation signals',()=>{
 const run=game();run(`renderer.sphere=sphereMesh();const port=world.find(e=>e.kind==='station'),cargo=add('salvage','Sample',forwardPoint(50),{scale:2,r:3});
 const ghost=add('salvage','Collected',forwardPoint(60),{scale:2,r:3,dead:true}),rock=world.find(e=>e.kind==='rock');rock.pos=forwardPoint(100);
 const marker=add('waypoint','Course',forwardPoint(200),{mission:true,r:5});focusId=port.id;objectiveId=marker.id;
 const leader=world.find(q=>q.kind==='traffic'),wing=world.find(q=>q.kind==='traffic'&&q!==leader);flight.auto=leader.id;flight.autoMode='formation';wing.pos=V.add(leader.pos,[0,4,0]);followWingSlot(wing,.1,[-60,4,-80],leader);
 if(!bandContacts('Formation').includes(leader)||!bandContacts('Formation').includes(wing))throw Error('Formation member missing');
 flight.auto=null;flight.autoMode=null;if(bandContacts('Formation').includes(wing))throw Error('Departed formation');
 for(const band of contactBands)if(bandContacts(band).includes(ghost))throw Error('Dead contact shown');
 if(!bandContacts('Solars').includes(port)||bandContacts('Ships').includes(port)||!bandContacts('Loot').includes(cargo)||!bandContacts('Important').includes(marker)||!bandContacts('All').includes(rock))throw Error('Wrong band');
 for(const e of [port,rock,cargo,world.find(e=>e.kind==='gate'),world.find(e=>e.kind==='planet')])if(!statusGeometry(e,'Oblique').faces.length)throw Error(e.kind);
 if(statusGeometry(marker,'Plan').faces.length)throw Error('Navigation fix given a hull')`);
});

test('Ward and Rook fly together during the skippable Hearth exterior',()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=1;p.port='Manhattan';p.ashbyClearance=true;
 p.mission={source:'story',index:1,step:ClassicStory[1].steps.findIndex(s=>s.kind==='crossing'),system:p.system,n:0,ashbyRevision:3};
 spawnLocal();launch();finishApproach();const origin=flight.pos.slice();
 const wing=()=>world.find(e=>e.caseWing&&!e.dead);
 for(let i=0;i<360;i++)updateFlight(.05);`);
 assert.equal(run('departureCameraActive()'),true);
 assert.ok(run("dist(flight.pos,origin)>1000&&dist(flight.pos,wing().pos)<110&&p.mission.outbound.calls.debt"));
 assert.ok(run("world.some(e=>e.gateWatch&&e.model===36&&e.name==='CV Vigilant'&&e.scale===34)"));
 run('const last=flight.pos.slice();leaveFlightBroadcast()');
 assert.ok(run('!departureCameraActive()&&!flight.auto&&dist(last,flight.pos)===0'));
});

test('Juniper relays keep the right travel direction after disruption and hold the gate for both lanes',()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=1;p.port=null;p.ashbyClearance=true;
 p.mission={source:'story',index:1,step:ClassicStory[1].steps.findIndex(s=>s.kind==='crossing'),system:p.system,n:0,ashbyRevision:3};
 spawnLocal();enterFlight();const gate=laneRoutePort('gate:Colorado'),s=p.mission.outbound;
 const [one,two]=[ashbyLaneRing(0),ashbyLaneRing(1)],last=ashbyLaneRing(0,true);
 flight.pos=gate.pos.slice();transitStart(gate);`);
 assert.ok(run("!transit&&!p.mission.gateCleared&&s.leg===0"));
 assert.ok(run("one.gridRings.length===6&&two.gridRings.length===5&&Math.abs(dist(one.pos,last.pos)-37500)<2&&Math.abs(dist(two.pos,ashbyLaneRing(1,true).pos)-30000)<2"));
 run(`flight.pos=one.pos.slice();transitStart(one);updateTransit(7);updateAshbyGate(.05);
 const rel=getE(one.gridRings[2]);damageLane(rel,200);updateTransit(.05);updateAshbyGate(.05);`);
 assert.ok(run('!transit&&laneOffline(last)&&s.leg===0&&ashbyDepartureTarget().throughRelay'));
 run(`simTime+=31;const rejoin=ashbyDepartureTarget();flight.pos=rejoin.pos.slice();transitStart(rejoin);
 updateAshbyGate(.05);updateTransit(transit.duration+1);`);
 assert.ok(run('!transit&&s.leg===1&&ashbyDepartureTarget()===two'));
 run('flight.pos=two.pos.slice();transitStart(two);updateAshbyGate(.05);updateTransit(transit.duration+1);flight.pos=gate.pos.slice();updateAshbyGate(8)');
 assert.ok(run('s.leg===2&&s.request&&!p.mission.gateCleared'));
 run('updateAshbyGate(8)');assert.ok(run('p.mission.gateCleared'));
});

test('the Red Mesa patrol holds off the ring and intercepts a three-ship convoy arriving from Verdant Reach',()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';p.ashbyClearance=true;
 p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:4};spawnLocal();enterFlight();
 const gate=laneRoutePort('gate:New York'),outer=watchLane(),inner=getE(outer.mate),post=watchAxes().post;
 const s=p.mission.customs,ward=world.find(e=>e.caseWing);
 flight.pos=gate.pos.slice();updateCustoms(1);updateCustoms(48);const warned=s.calls.nag;updateCustoms(60);
 const retried=s.time===0&&!s.calls.nag&&s.phase==='post';flight.pos=post.slice();updateCustoms(26);updateCustoms(18);
 const convoy=watchConvoy().map(spec=>watchShip(spec.role)),pickup=getE(outer.gridRings[4]);
 const fromStation=convoy.every(e=>dist(e.pos,pickup.pos)<1700&&dist(e.pos,outer.pos)>30000);
 const reports=convoy.map(e=>npcCargo(e));damageLane(pickup,300);const live=!laneOffline(outer);
 for(let i=0;i<480;i++){for(const e of convoy)moveWatchCivilian(e,.1);moveInspectionWing(ward,.1);updateCustoms(.1)}
 const atExit=convoy.every(e=>e.watchArrival==null&&dist(e.pos,outer.pos)<1000);
 const declared=s.phase==='inspect'&&s.release>18&&bandContacts('Watch').length===3;
 const vessel=convoy[0];flight.pos=vessel.pos.slice();focusId=vessel.id;scanShip(vessel);
 const held=target()===vessel&&vessel.scanReport.cargo['Super Alloy']===48;
 for(let i=0;i<550&&s.phase==='inspect';i++){for(const e of convoy)moveWatchCivilian(e,.1);moveInspectionWing(ward,.1);updateCustoms(.1)}`);
 assert.ok(run("outer.gridRings.length===10&&Math.abs(dist(outer.pos,inner.pos)-67500)<2&&Math.abs(dist(gate.pos,post)-4033)<2&&Math.abs(dist(outer.pos,post)-1316)<2"));
 assert.ok(run('warned&&retried&&fromStation&&live&&atExit&&declared&&held'));
 assert.ok(run("reports[1]['Construction Machinery']===32&&reports[2].Artifacts===20&&s.wardScan&&s.phase==='order'&&!s.scans.includes('survey')"));
 assert.ok(run('dist(ward.pos,watchShip("survey").pos)<700'));
});

test('Fenn runs at the refusal, can surrender at half hull and keeps his record across a reload',()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';p.ashbyClearance=true;
 p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:4};spawnLocal();enterFlight();
 const s=p.mission.customs;flight.pos=watchAxes().post;updateCustoms(26);updateCustoms(18);
 let fenn=watchShip('survey');moveWatchCivilian(fenn,80);flight.pos=fenn.pos.slice();focusId=fenn.id;scanShip(fenn);
 updateCustoms(9);const start=fenn.pos.slice();
 for(let i=0;i<71;i++){moveWatchCivilian(fenn,.1);updateCustoms(.1)}
 const ran=dist(start,fenn.pos)>640&&s.phase==='disable'&&s.breakaway;
 snapshotCustoms();p.loc={pos:flight.pos.slice()};const record=JSON.stringify(p);p=JSON.parse(record);spawnLocal(true);fenn=watchShip('survey');
 const resumed=p.mission.customs.breakaway&&Math.abs(p.mission.customs.runTime-7.1)<.01;
 hurt(fenn,fenn.maxHealth*.52+fenn.shield,undefined,'pulse');const alive=!fenn.dead&&fenn.driveOut&&p.mission.customs.phase==='statement';
 for(let i=0;i<59;i++)updateCustoms(1);`);
 assert.deepEqual(Array.from(run('[ran,resumed,alive,p.fennTestimony,p.mission.customs.phase]')),[true,true,true,true,'relief']);
});

test('losing a transport restores one intact convoy and a new inspection window',()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';p.ashbyClearance=true;
 p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:4};spawnLocal();enterFlight();
 const s=p.mission.customs;flight.pos=watchAxes().post;updateCustoms(26);updateCustoms(18);
 for(const spec of watchConvoy())moveWatchCivilian(watchShip(spec.role),60);updateCustoms(.1);
 const old=watchShip('survey');flight.pos=old.pos.slice();scanShip(old);hurt(watchShip('tools'),1e5);`);
 assert.ok(run("s.phase==='inspect'&&s.scans.length===0&&s.release==null&&world.filter(e=>e.watchRole&&!e.dead).length===3&&!p.mission.bondedReport"));
 assert.ok(run("watchShip('survey')!==old&&watchShip('survey').watchArrival===0&&dist(flight.pos,watchAxes().post)<1"));
});

test('the Verdant emergency run resumes toward the works after a relay disruption',()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';p.ashbyClearance=p.reachWorks=true;
 p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:5};spawnLocal();enterFlight();
 const s=p.mission.customs,first=watchLane(),last=getE(first.mate);setWatchPhase('relief');
 flight.pos=first.pos.slice();transitStart(first);updateTransit(12);updateCustoms(.05);
 const counts=[world.filter(e=>e.watchRaider&&!e.dead).length,world.filter(e=>e.huntFreight).length,world.filter(e=>e.huntFoe).length];
 damageLane(getE(first.gridRings[6]),200);updateTransit(.05);updateCustoms(.05);`);
 assert.deepEqual(Array.from(run('counts')),[6,2,4]);
 assert.ok(run("!transit&&s.rejoin&&reliefEntry()!==first&&s.phase==='relief'"));
 run('simTime+=31;const ring=reliefEntry();flight.pos=ring.pos.slice();transitStart(ring);updateCustoms(.05)');
 assert.ok(run('transit&&V.dot(transit.axis,V.unit(V.sub(last.pos,ring.pos)))>.99'));
});

test('pressure-section hits, defense retry and the live tug signal survive the Verdant handoff',()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';p.ashbyClearance=p.reachWorks=true;
 p.mission={source:'story',index:1,step:2,n:0,system:p.system,ashbyRevision:5};spawnLocal();enterFlight();
 let s=p.mission.customs,port=watchPort();setWatchPhase('relief');
 flight.pos=V.add(port.pos,[9500,0,0]);updateCustoms(.1);
 const prepared=s.prepared&&!s.engaged,wing=()=>world.filter(e=>e.watchRaider&&!e.dead);
 flight.pos=V.add(port.pos,[8000,0,0]);updateCustoms(.1);
 const striker=wing().find(e=>e.stationStriker),start=s.hull;
 hitWatchPort(port,30,striker,false,port.pos);const plating=start-s.hull,before=s.hull;
 hitWatchPort(port,30,striker,false,reachLeakPoint(port,1));const pressure=before-s.hull;
 flight.pos=V.add(port.pos,[2400,0,0]);updateCustoms(.1);hurt(striker,1e5);const paid=p.kills;
 wing()[0].health=27;snapshotCustoms();snapshotHunt();const damaged=wing()[0].watchRole;
 p.loc={pos:flight.pos.slice()};p=JSON.parse(JSON.stringify(p));spawnLocal(true);s=p.mission.customs;port=watchPort();
 const restored=wing().length===5&&watchShip(damaged).health===27;
 hitWatchPort(port,1e5,wing().find(e=>e.stationStriker),true,reachLeakPoint(port,0));
 const retry=wing().length===6&&s.hull===300;hurt(watchShip(striker.watchRole),1e5);
 const once=paid===p.kills;for(const e of wing())hurt(e,1e5);
 const tagged=huntShip('freight0'),ids=world.filter(e=>e.huntRole&&!e.dead).map(e=>e.id);updateCustoms(.1);
 for(let i=0;i<65&&p.mission.customs;i++)updateCustoms(1);`);
 assert.ok(run('prepared&&pressure>plating*5&&restored&&retry&&once'));
 assert.ok(run("step().kind==='hunt'&&p.mission.reachDamage>0&&obj()===tagged&&ids.length===6&&ids.every(id=>getE(id))"));
 run('flight.pos=tagged.pos.slice();updateHunt(16)');
 assert.ok(run("p.mission.hunt.waited&&p.mission.hunt.phase==='trail'&&obj()===tagged"));
});

test('Brasswater dispatch converges on the live escort, clears all four pickets and keeps the transfer manifests through reload',()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';p.ashbyClearance=p.reachWorks=true;
 p.mission={source:'story',index:1,step:3,n:0,system:p.system,ashbyRevision:6};spawnLocal();enterFlight();
 let s=p.mission.hunt;const ships=()=>world.filter(e=>e.huntRole&&!e.dead);
 for(const e of ships()){e.pos=reachConvoyBerth(e.huntRole);e.vel=[0,0,0]}
 const post=huntShip('guard2').pos.slice();flight.pos=V.add(post,[2050,0,0]);updateHunt(1);
 const outside=!s.navy&&s.phase==='trail'&&!isHostile(huntShip('guard2'));
 flight.pos=V.add(post,[1999,0,0]);updateHunt(.05);
 const engaged=s.phase==='screen'&&s.navy&&fieldGuards().every(isHostile)&&ships().filter(e=>e.huntNavy).length===4;
 const lead=huntShip('navy0'),from=lead.pos.slice();moveHuntTraffic(lead,1);const inbound=dist(from,lead.pos)>120&&dist(from,post)>1400;
 updateHunt(15);const sample=huntShip('freight0');flight.pos=sample.pos.slice();scanShip(sample);
 const cargo=sample.scanReport.cargo.Artifacts===10&&npcCargo(huntShip('freight1')).Artifacts===2;
 hurt(huntShip('guard0'),1e5);hurt(huntShip('guard2'),1e5);hurt(huntShip('guard1'),1e5);
 const last=huntShip('guard3');last.health=23;updateHunt(100);
 const waiting=s.phase==='screen'&&!huntShip('ashby')&&s.down.length===3;
 snapshotHunt();p=JSON.parse(JSON.stringify(p));spawnLocal(true);s=p.mission.hunt;
 const restored=huntShip('freight0').scanReport?.cargo.Artifacts===10&&fieldGuards().length===1&&huntShip('guard3').health===23&&s.down.length===3&&s.handedOver===12&&npcCargo(huntShip('freight1')).Artifacts===12;
 hurt(huntShip('guard3'),1e5);updateHunt(.05);
 const escaped=s.phase==='chase'&&obj()===huntShip('ashby')&&dist(obj().pos,huntDrop())<.001;
 const subject=huntShip('ashby'),officer=huntShip('navy0'),gap=dist(officer.pos,subject.pos);moveHuntTraffic(officer,1);
 const follows=dist(officer.pos,subject.pos)<gap;
 `);
 assert.deepEqual(Array.from(run('[outside,engaged,inbound,cargo,waiting,restored,escaped,follows]')),Array(8).fill(true));
});

test('a border hold finishes the case already between the ships and preserves its cargo on both scans',()=>{
 const run=game();
 run(`p=newPilot('classic');p.system='Colorado';p.chapter=1;p.mission={source:'story',index:1,step:3,n:0,system:'Colorado',ashbyRevision:6};spawnLocal();enterFlight();
 const s=p.mission.hunt,a=huntShip('freight0'),b=huntShip('freight1');
 for(const e of world.filter(e=>e.huntRole))e.pos=reachConvoyBerth(e.huntRole);
 flight.pos=huntShip('guard2').pos.slice();updateHunt(.1);
 updateFieldCargo(s,9);s.cargoHold=true;updateFieldCargo(s,2.5);
 const inMotion=!s.cargoSealed&&s.handedOver===1&&npcCargo(a).Artifacts===11;
 updateFieldCargo(s,1);updateFieldCargo(s,12);const stopped=s.cargoSealed&&s.hoistTime===12&&s.handedOver===2;
 const meshes=[];drawFieldCargo({mesh:(key,build,pos,scale)=>meshes.push([key,build().p.length,scale]),beam(){},glow(){}},a);
 flight.pos=b.pos.slice();scanShip(b);`);
 assert.ok(run("inMotion&&stopped&&b.scanReport.cargo.Artifacts===2&&npcCargo(a).Artifacts===10&&meshes.length===5&&meshes.every(m=>m[1]>0&&m[2]>0)"));
});

test('Brasswater restores the selected hull, flight controls and unfinished radio exchange',()=>{
 const run=game();run(`p=newPilot('classic');p.system='Colorado';p.chapter=1;p.mission={source:'story',index:1,step:3,system:'Colorado',n:0,ashbyRevision:6};
 spawnLocal();enterFlight();let s=p.mission.hunt;
 maneuver('formation',huntShip('freight0'));flight.speed=217;flight.vel=[63,1,207];flight.cruise=true;flight.energy=39;
 focusId=huntShip('freight1').id;radio=null;fieldTransmission(s,'locate');fieldTransmission(s,'answer');snapshotHunt();
 const first=radio.line;radio=null;p=JSON.parse(JSON.stringify(p));spawnLocal(true);enterFlight();resumeFieldFlight();s=p.mission.hunt;
 const resumed=getE(flight.auto)===huntShip('freight0')&&flight.autoMode==='formation'&&target()===huntShip('freight1')&&flight.speed===217&&flight.vel[2]===207&&flight.cruise&&flight.energy===39;
 const uninterrupted=radio.line===first&&s.channel.length===1;updateRadio(25);playFieldChannel(s);fieldTransmission(s,'answer');
 const paint=Models.cabinStripe(shipMesh(28)),pair=paint.p.some((x,i)=>i%3===0&&x>.1)&&paint.p.some((x,i)=>i%3===0&&x<-.1);`);
 assert.ok(run("resumed&&uninterrupted&&radio.fieldKey==='answer'&&s.channel.length===0&&pair&&paint.p.every(Number.isFinite)"));
});

test('Ashby holds at the surveyed intercept and the live pod survives reload with its remaining air',()=>{
 const run=game(true);
 run(`const slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k);
 p=newPilot('classic');p.chapter=1;p.system='Colorado';p.redMesaSurvey=1;p.brasswaterSurvey=1;
 p.mission={source:'story',index:1,step:3,n:0,system:'Colorado',ashbyRevision:7,
 hunt:{phase:'chase',time:0,chaseTime:0,leg:0,navy:true,ships:{},down:['guard0','guard1','guard2','guard3']}};
 spawnLocal();enterFlight();let s=p.mission.hunt,ash=huntShip('ashby');const exit=recoverySite();
 const hole=world.find(e=>e.kind==='hole'&&e.destination==='New York');
 const first=dist(huntDrop(),exit),second=dist(exit,hole.pos),count=world.filter(e=>e.pursuitReserve).length;
 flight.pos=huntDrop();for(let i=0;i<140;i++)flyAshby(ash,1);
 const held=s.phase==='chase'&&dist(ash.pos,exit)<1;
 flight.pos=V.add(exit,[600,0,0]);flyAshby(ash,.05);
 ash.shield=0;hurt(ash,ash.maxHealth*.501);const warned=radio.fieldKey==='half'&&!ash.dead;
 hurt(ash,ash.maxHealth*.151);const ejected=step().livePod&&Math.abs(dist(ash.pos,obj().pos)-50)<.01;
 maneuver('goto',obj());updatePodRecovery(60);save();startPilot('classic');s=p.mission.hunt;
 const podCourse=flight.auto===obj().id&&target()===obj();
 flight.pos=V.add(obj().pos,[0,0,-620]);focusId=objectiveId;p.cargo.Water=holdSize();collect(true);
 const full=step().livePod&&!p.mission.prisoner&&s.recoveryTime===60&&s.fieldCalls.minute&&sensorReadout().includes('AIR 2:00');
 updatePodRecovery(60);const warning=s.fieldCalls.reserve&&holdRecoveryDeparture(hole);updatePodRecovery(60);
 const lost=mode==='menu'&&page==='podLoss'&&s.recoveryTime===180&&!p.mission.prisoner;
 startPilot('classic');const persisted=page==='podLoss'&&!world.some(e=>e.rescuePod&&!e.dead);
 retryAshbyRecovery();ash=huntShip('ashby');s=p.mission.hunt;const retry=s.phase==='duel'&&ash&&!p.cargo.Water&&mode==='flight';
 ash.shield=0;hurt(ash,ash.maxHealth);flight.pos=obj().pos.slice();focusId=objectiveId;p.cargo.Water=holdSize();collect(true);
 const recovered=load()===holdSize()&&p.mission.prisoner&&step().custodyCrossing&&p.mission.slateReleased&&!p.mission.recoveryCheckpoint;
 `);
 assert.ok(Math.abs(run('first')-25608.874)<.01);assert.ok(Math.abs(run('second')-5410.882)<.01);assert.equal(run('count'),4);
 for(const check of ['held','warned','ejected','podCourse','full','warning','lost','persisted','retry','recovered'])assert.ok(run(check),check);
});

test('a saved Ward disruptor follows the same physical lure after the encounter is rebuilt',()=>{
 const run=game();
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';p.redMesaSurvey=1;
 p.mission={source:'story',index:1,step:3,n:0,system:p.system,ashbyRevision:7,hunt:{phase:'chase',time:0,chaseTime:10.99,wardFireAt:11,fieldCalls:{charge:true},leg:0,ships:{},down:['guard0','guard1','guard2','guard3']}};
 spawnLocal();enterFlight();let s=p.mission.hunt,ash=huntShip('ashby'),ward=world.find(e=>e.caseWing);
 ward.pos=V.add(ash.pos,[0,0,-110]);const rail=wardMissileRail(ward),loaded=[];drawWardRail({mesh:k=>loaded.push(k)},ward);flyAshby(ash,.05);const first=bolts.find(b=>b.ashbyDisruptor);
 const empty=[];drawWardRail({mesh:k=>empty.push(k)},ward);const leftRail=dist(first.pos,rail.pos)<.001&&loaded.length===2&&empty.length===1;
 const flare=getE(first.decoy);snapshotHunt();saveAshbyWing();p=JSON.parse(JSON.stringify(p));spawnLocal(true);enterFlight();resumeFieldFlight();
 const second=bolts.find(b=>b.ashbyDisruptor),lure=getE(second.decoy);
 const restored=dist(second.pos,first.pos)===0&&second.age===first.age&&dist(flare.pos,lure.pos)===0&&lure.ownerEntity===huntShip('ashby');
 second.ttl=second.age+.001;updateProjectile(second,.01);const missed=p.mission.hunt.calledMiss&&p.mission.hunt.fieldCalls.missed;`);
 assert.ok(run('leftRail&&restored&&missed'));
});

test('the return fix and two gate approach orders follow the recovering pilot across a save',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=1;p.system='Colorado';p.port=null;p.redMesaSurvey=1;p.ashbyClearance=true;
 p.mission={source:'story',index:1,step:ClassicStory[1].steps.findIndex(s=>s.custodyCrossing),
  system:p.system,n:0,ashbyRevision:8,prisoner:true,slateReleased:true};
 startHomebound();spawnLocal();enterFlight();let h=homeboundState();
 let gate=laneRoutePort('gate:New York');flight.pos=V.add(gate.pos,[16000,0,0]);radio=null;
 updateCustodyCrossing(1);const silent=!h.onAir;updateCustodyCrossing(1);
 const opening=h.onAir==='relieve'&&!h.checkIn&&obj()===homeboundWing();
 for(let i=0;i<24;i++){updateRadio(20);updateCustodyCrossing(20)}
 const held=h.marked&&!h.checkIn&&!h.docking&&obj()===gate&&!h.spoken.includes('challenge');
 flight.pos=V.add(gate.pos,[15000,0,0]);updateCustodyCrossing(.1);
 const called=h.checkIn&&radio.homeward==='check'&&!h.docking;
 maneuver('dock',gate);flight.speed=132;flight.vel=[32,0,128];rememberHomebound();
 p=JSON.parse(JSON.stringify(p));spawnLocal(true);enterFlight();resumeHomebound();
 h=homeboundState();gate=laneRoutePort('gate:New York');
 const resumed=getE(flight.auto)===gate&&flight.speed===132&&flight.vel[2]===128&&radio.homeward==='check';
 flight.pos=V.add(gate.pos,[2000,0,0]);updateCustodyCrossing(.1);
 const docking=h.docking&&obj()===gate&&homeboundOrders()[0].includes('Dock')&&!concordGateRestriction(gate);`);
 for(const check of ['silent','opening','held','called','resumed','docking'])assert.ok(run(check),check);
});

test('Juniper custody retains the five-ring junction, the ten-ring naval lane and the player’s direction after an interruption',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=1;p.system='New York';p.port=null;
 p.mission={source:'story',index:1,step:ClassicStory[1].steps.findIndex(st=>st.kind==='custody'),ashbyRevision:9,system:p.system,n:0,prisoner:true};
 startHomebound();homeboundState().laneMarked=true;spawnLocal();enterFlight();
 let s=custodyState(),first=custodyLane(0,0),last=custodyLane(1,0),end=escortLaneExit(0),base=receivingShip();
 const layout=[first.gridRings.length,last.gridRings.length,dist(first.pos,end.pos),dist(last.pos,escortLaneExit(1).pos),dist(escortLaneExit(1).pos,base.pos)];
 flight.pos=custodyFort().pos.slice();
 for(let i=0;i<200;i++){updateRadio(1);updateCustodyEscort(1)}
 const noSkip=s.phase==='inbound'&&!world.some(e=>e.custodyRole);
 const relay=getE(first.gridRings[2]);flight.pos=relay.pos.slice();s.boarded=true;trackCustodyLane(s,0);
 const rejoined=escortLaneGoal(s,0)===relay&&coupledExit(relay,V.sub(first.pos,end.pos))===end;
 flight.pos=first.pos.slice();const wrong=exitCustodyLane(end);
 flight.pos=end.pos.slice();const released=exitCustodyLane(relay);s.wardExit=0;updateCustodyEscort(.1);
 const approach=s.phase==='contact'&&world.filter(e=>e.custodyRole).length===4&&!isHostile(custodyShip('pursuer0'));
 updateCustodyEscort(4.95);const waiting=!custodyShip('wing0');updateCustodyEscort(.1);
 const challenge=s.phase==='ambush'&&isHostile(custodyShip('pursuer0'))&&!!custodyShip('wing0')&&!custodyShip('wing1');
 for(let i=0;i<150&&s.scrambleAt==null;i++){updateRadio(.5);updateCustodyEscort(.5)}
 const clearance=radio.juniper==='launch'&&s.patrolCount===1;
 updateRadio(1);updateCustodyEscort(1);const five=s.patrolCount===5&&world.filter(e=>e.custodyAlly&&!e.dead).length===5;
 hurt(custodyShip('pursuer2'),1e5);const other=custodyShip('pursuer0');other.health=43;save();p=JSON.parse(JSON.stringify(p));spawnLocal(true);enterFlight();
 const restored=!custodyShip('pursuer2')&&custodyShip('pursuer0').health===43&&world.filter(e=>e.custodyAlly).length===5;
 delete p.slateSurvey;spawnLocal();const legacy=!custodyLane(1,0).gridRings&&dist(receivingShip().pos,base.pos)>10000;`);
 const [first,last,length,naval,gap]=run('layout');
 assert.equal(first,5);assert.equal(last,10);
 assert.ok(Math.abs(length-30000)<20&&Math.abs(naval-67500)<20&&gap>2750&&gap<2850);
 for(const flag of ['noSkip','rejoined','!wrong','released','approach','waiting','challenge','clearance','five','restored','legacy'])assert.ok(run(flag),flag);
});

test('Greyfin waits for the private call and restores the distress checkpoint with its screen',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,port:'California Minor'});
 p.mission={source:'story',index:2,n:0,willardRevision:6,system:p.system,step:ClassicStory[2].steps.findIndex(st=>st.kind==='cruiserRun')};
 spawnLocal();finishLaunch();var s=sunwardFlight(),flag=returnShip('cruiser0');
 const tick=t=>{for(let i=0;i<t;i++){updateRadio(1);updateSunwardFlight(1)}};
 flight.pos=V.add(flag.pos,[0,10001,0]);tick(80);`);
 assert.equal(run('!!s.squadron.ward'),false);
 assert.equal(run('world.filter(e=>e.fleetScreen&&isFriendly(e)).length'),3);
 run(`flight.pos=V.add(flag.pos,[0,9999,0]);tick(70);flight.pos=V.add(flag.pos,[0,1001,0]);tick(2)`);
 assert.equal(run('s.phase'),'assembly');
 run(`flight.pos=V.add(flag.pos,[0,999,0]);tick(1)`);
 assert.equal(run('s.air'),'privateChannel');
 run(`hurt(returnShip('screen0'),1e5);maneuver('formation',flag);tick(65);
 var checkpoint=s.squadron.diversionPilot.pos.slice(),at=returnShip('screen1').pos.slice(),shieldAt=returnShip('screen1').shield;
 const stores=s.squadron.diversionPilot.stores.missiles;p.missiles=0;flight.pos=[0,0,0];
 hurt(returnShip('screen1'),1e5);hurt(flag,1e5);s=sunwardFlight();flag=returnShip('cruiser0');`);
 assert.equal(run("s.phase==='relief'&&dist(flight.pos,checkpoint)<.01&&p.missiles===stores"),true);
 assert.equal(run("!returnShip('screen0')&&dist(returnShip('screen1').pos,at)<.01&&returnShip('screen1').shield===shieldAt"),true);
 run(`maneuver('formation',flag);save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');`);
 assert.equal(run("flight.autoMode==='formation'&&flight.auto===returnShip('cruiser0').id"),true);
});

test('Pale Reach launches the bomber wing sixty seconds after the flagship arrives',()=>{
 const run=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,port:'California Minor'});
 p.mission={source:'story',index:2,n:0,willardRevision:6,system:p.system,step:ClassicStory[2].steps.findIndex(st=>st.kind==='cruiserRun')};
 spawnLocal();finishLaunch();var s=sunwardFlight(),port=defenseStation();s.phase='relief';s.calls=[];s.air=null;s.wait=0;
 flight.pos=V.add(port.pos,[0,2999,0]);updateSunwardFlight(.1);updateDefense(.1);
 var d=defenseState(),flag=returnShip('cruiser0');updateDefense(90);`);
 assert.equal(run("step().kind==='stationDefense'&&d.phase==='battle'&&defenseHostiles().length===12&&!d.bombers"),true);
 run(`flag.pos=V.add(port.pos,[0,2900,0]);updateDefense(59.9);`);
 assert.equal(run('!!d.bombers'),false);
 run(`updateDefense(.2);const bomber=defenseVessel('bomber0');`);
 assert.equal(run("defenseHostiles().filter(e=>e.bombRun).length===4&&dist(bomber.pos,passagePoint(-15637,0,51646))<.01"),true);
 run(`const oldHull=d.hull;defenseImpact(port,100);defenseImpact(port,100,true);`);
 assert.equal(run('oldHull-d.hull'),112);
});

test('Kade credits the spoken relief balance once, including across a saved transmission',()=>{
 for(const [lost,amount] of [[false,3000],[true,2000]]){
  const run=game(true);
  run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1});
  p.mission={source:'story',index:2,n:0,willardRevision:6,system:p.system,advancePaid:3000,step:ClassicStory[2].steps.findIndex(st=>st.kind==='standDown')};
  spawnLocal();enterFlight();beginStriderFlight();var s=sunwardFlight(),d=defenseState();s.calls=[];d.phase='secured';if(${lost})d.lost.push('guard');
  buildStage(false);const initial=p.credits;
  for(let i=0;i<90&&!p.mission.balancePaid;i++){updateRadio(1);updateDefense(1)}
  const announced=s.air,atTransfer=p.credits;save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic');
  for(let i=0;i<100&&p.mission;i++){updateRadio(1);updateDefense(1)}`);
  assert.equal(run('announced'),lost?'transferLoss':'transferFull');
  assert.equal(run('atTransfer-initial'),amount);
  assert.equal(run('p.credits-atTransfer'),0);
  assert.equal(run('p.chapter'),3);
  assert.equal(run("['Liberty Navy','Liberty Security Force','Liberty Police, Inc.'].map(factionStanding).join(',')"),'91,95,75');
  assert.equal(run('p.storyWork.target-pilotWorth()'),7000);
  assert.equal(run("p.paleRepairs.ships.some(e=>e.paleRepairRole==='guard')"),!lost);
  run(`mountViewer=()=>{};var repairCraft=role=>world.find(e=>e.paleRepairRole===role),station=defenseStation();
  var kade=repairCraft('kade'),flag=repairCraft('cruiser0'),fix=passagePoint(-10125,0,48685);
  p.port=station.name;mode='station';var before=dist(flag.pos,fix);
  for(let i=0;i<1800&&!kade.docked;i++)updatePortDeparture(.5);
  save();var after=JSON.stringify(p);readStore=()=>JSON.parse(after);startPilot('classic');`);
  assert.equal(run("repairCraft('kade').docked&&repairCraft('kade').npcPort.phase==='docked'"),true);
  assert.equal(run("dist(repairCraft('cruiser0').pos,fix)<before||before<.1"),true);
  run(`for(let i=0;i<1000;i++)updatePortDeparture(1)`);
  assert.equal(run("repairCraft('kade').docked&&dist(repairCraft('cruiser0').pos,fix)<.1"),true);
 }
});

test('Golden Anchor keeps the inspected cut and loaded rack through reload, including with a full hold',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');p.chapter=4;p.riftSurvey=1;p.cargo.Food=holdSize();
 const index=ClassicStory[4].steps.findIndex(s=>s.quillRoom==='dig'),st=ClassicStory[4].steps[index];
 p.system=st.system;p.port=st.targetName;p.mission={source:'story',index:4,step:index,system:p.system,n:0,quillRevision:1,universityOffer:true};
 mountViewer=()=>{};spawnLocal();showExpeditionRoom();
 const advance=()=>expeditionRoomAction(({beacon:'shelf',fieldFootsteps:'walk',stone:'show',trenchLeave:'ramp'})[goldenCue()]||'next');
 for(let i=0;i<40&&goldenCue()!=='panelCut';i++)advance();
 expeditionRoomAction('trace');const locked=goldenCue()==='panelCut';
 expeditionRoomAction('light');startPilot('classic');const lamp=p.mission.goldenVisit.rakingLight;
 expeditionRoomAction('trace');
 for(let i=0;i<30&&goldenCue()!=='rackCall';i++)advance();
 expeditionRoomAction('next');const waiting=goldenCue()==='rackCall'&&!p.senetPanels;
 const capacity=load();expeditionRoomAction('stow');startPilot('classic');expeditionRoomAction('stow');
 const secured=p.senetPanels==='aboard'&&load()===capacity&&goldenCue()==='rackSeat';
 const notes=Object.values(p.notebook).filter(e=>e.id==='golden-anchor-panels');
 for(let i=0;i<8&&goldenCue()!=='rackRelease';i++)advance();expeditionRoomAction('board');startPilot('classic');const brief=p.mission.goldenVisit.briefing&&ui.innerHTML.includes('Survival');expeditionRoomAction('depart');`);
 for(const expr of ['locked','lamp','waiting','secured','brief','notes.length===1','p.senetPrint&&!p.mission.goldenVisit&&mode==="approach"'])assert.ok(run(expr),expr);
});

test('a legacy excavation save retains its dialogue cursor',()=>{
 const run=game();run(`p=newPilot('classic');p.chapter=4;p.riftSurvey=1;
 const i=ClassicStory[4].steps.findIndex(s=>s.quillRoom==='dig'),st=ClassicStory[4].steps[i];
 p.system=st.system;p.port=st.targetName;p.mission={source:'story',index:4,step:i,system:p.system,n:0,universityOffer:true,quillLine:9};
 spawnLocal();showExpeditionRoom();`);
 assert.ok(run("!p.mission.goldenVisit&&expeditionLines('dig')[p.mission.quillLine]==='plate'"));
});

test('Golden Anchor evacuation restores the live fuse, assigned pursuit and replacement fighters',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');p.chapter=4;p.senetPanels='aboard';p.port='Sprague';p.system='Omega-3';
 const i=ClassicStory[4].steps.findIndex(st=>st.expedition==='ice');
 p.mission={source:'story',index:4,step:i,n:0,system:p.system,quillRevision:1,escapeCollar:true};
 spawnLocal();launch();finishApproach();const before=collarCameraActive()&&expeditionHostiles().length===0;
 updateExpedition(1.99);const intact=!p.digRingLost;updateExpedition(.02);
 const targets=expeditionHostiles().map(e=>e.collarPursuit);
 const fleet=targets.length===8&&targets.filter(t=>t==='pilot').length===4&&targets.filter(t=>t==='senet').length===2;
 const cam=flightCamera(.1);const visible=cam.eye.every(Number.isFinite);
 save();startPilot('classic');const restored=p.digRingLost&&collarCameraActive()&&expeditionHostiles().length===8;
 for(const role of ['senet','kade'])hurt(expeditionShip(role),100000,100000,'laser',false);
 const safe=['senet','kade'].every(role=>expeditionShip(role).health===expeditionShip(role).maxHealth*.1);
 for(const foe of expeditionHostiles())hurt(foe,100000,100000,'laser',false);
 updateExpedition(.1);const reserves=expeditionHostiles().length===5&&expeditionState().escapeCollar.wave===1;
 save();startPilot('classic');const same=expeditionHostiles().every(e=>e.expeditionRole.startsWith('reserve1-'));
 leaveFlightBroadcast();const released=!collarCameraActive();retryDigApproach();
 const reset=collarCameraActive()&&!p.digRingLost&&p.senetPanels==='aboard'&&expeditionHostiles().length===0;
 updateExpedition(12);const helm=!collarCameraActive()&&expeditionHostiles().length===8;`);
 for(const expr of ['before','intact','fleet','visible','restored','safe','reserves','same','released','reset','helm'])assert.ok(run(expr),expr);
});

test('Wick Sound returns the field print and perimeter contacts to the launch deck after reload',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');p.chapter=4;p.system='Omega-3';p.port='Wick Sound Survey Station';p.senetPanels='aboard';
 const i=ClassicStory[4].steps.findIndex(s=>s.quillRoom==='darkroom');
 p.mission={source:'story',index:4,step:i,n:0,system:p.system,quillRevision:1,escapeCollar:true};
 spawnLocal();showExpeditionRoom();const bench=!!p.mission.wickVisit&&ui.innerHTML.includes('wick-print');
 wickSceneAction('next');const requiresPrint=p.mission.quillLine===0;
 for(const action of ['print','next','next','next','window'])wickSceneAction(action);
 startPilot('classic');const glass=p.mission.quillLine===5&&lastPortTab==='expedition';
 wickSceneAction('next');wickSceneAction('next');wickSceneAction('receive');startPilot('classic');
 const alarm=p.mission.wickVisit.alarm&&world.filter(e=>e.wickPicket!=null).length===7;
 const contacts=world.filter(e=>e.wickPicket!=null).map(e=>[e.wickPicket,e.pos.slice()]);
 wickSceneAction('next');wickSceneAction('deck');startPilot('classic');
 const sameTracks=contacts.every(([i,pos])=>dist(world.find(e=>e.wickPicket===i).pos,pos)<.001);
 const deck=lastPortTab==='wickDeck'&&p.mission.wickPrint&&expeditionHostiles().length===7;
 launch();finishApproach();const sortie=mode==='flight'&&expeditionHostiles().length===7;
 p.mission={escapeCollar:true,quillLine:3};const legacy=!beginWickVisit()&&!p.mission.wickVisit;`);
 for(const key of ['bench','requiresPrint','glass','alarm','sameTracks','deck','sortie','legacy'])assert.ok(run(key),key);
});

test('surveyed Rift stellar atmosphere warns before its lethal boundary and diverts autopilot',()=>{
 const run=game();
 run(`p.system='Omega-3';p.riftSurvey=true;spawnLocal();world=[];
 delete p.riftStellarSurvey;p.loc={pos:[100,0,0]};spawnLocal(true);const migrated=dist(flight.pos,riftSun.pos)>8000;
 spawnLocal(true);const exact=dist(flight.pos,p.loc.pos)===0;world=[];
 const edge=environmentAt([7800,0,0]),outside=environmentAt([8001,0,0]);
 flight.pos=[8400,0,0];flight.speed=120;const dest={pos:[-15000,0,0]};
 const detour=autopilotObstacle(dest,flight);const miss=segmentGap(flight.pos,detour,riftSun.pos);
 flight.pos=[6999,0,0];updateEnvironment(.2);const lethal=mode==='dead';
 p.riftSurvey=false;setupEnvironment();const old=environmentAt([4000,0,0]);`);
 assert.ok(run("edge.labels.some(s=>s.includes('stellar atmosphere'))&&!edge.stellarDamage&&!outside.labels.some(s=>s.includes('stellar'))"));
 assert.ok(run('migrated&&exact&&miss>=riftSun.atmosphere&&lethal&&!old.stellarDamage'));
});

test('Wick Sound assault keeps its ten-second fuse, sealed berth, attackers and launch retry across saves',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');p.chapter=4;p.system='Omega-3';p.port='Wick Sound Survey Station';p.senetPanels='aboard';
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.expedition==='breakout'),n:0,system:p.system,quillRevision:1,wickPrint:true};
 spawnLocal();launch();finishApproach();
 const checkpoint=!!expeditionState().wickCheckpoint&&wickBreakupCameraActive();
 const shut=!checkDocking(laneRoutePort('Wick Sound Survey Station'));
 updateExpedition(2);const vents=expeditionState().wickAssault.cue===2&&!p.wickDestroyed;
 save();startPilot('classic');updateExpedition(2.83);const restored=expeditionState().wickAssault.cue===4;
 updateExpedition(.02);const doors=expeditionState().wickAssault.cue===6;
 leaveFlightBroadcast();const helm=!wickBreakupCameraActive();
 const assigned=()=>expeditionHostiles().filter(e=>!wickAssaultTarget(e)).length;
 prefs.difficulty='Pilot';const two=assigned()===2;prefs.difficulty='Ace';const three=assigned()===3;
 hurt(expeditionShip('fighter0'),1e6);const replaced=assigned()===3;
 hurt(expeditionShip('senet'),1e6);const survived=expeditionShip('senet').health===80;
 updateExpedition(5.14);const lastFlash=!p.wickDestroyed&&expeditionState().wickAssault.cue===17;
 updateExpedition(.02);const fractured=p.wickDestroyed&&world.filter(e=>e.wickPart!=null).length===3;
 save();startPilot('classic');const gone=world.filter(e=>e.wickPart!=null).length===3&&expeditionHostiles().length===6;
 respawn();const fresh=!p.wickDestroyed&&expeditionState().wickAssault.cue===0&&expeditionHostiles().length===7&&p.senetPanels==='aboard';`);
 for(const k of ['checkpoint','shut','vents','restored','doors','helm','two','three','replaced','survived','lastFlash','fractured','gone','fresh'])assert.ok(run(k),k);
});

test('Wick clearances use the 2.5 km mouth, surveyed return relay and two-second cloak hold',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=4;p.system='Omega-3';p.port=null;
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.expedition==='breakout'),n:0,system:p.system,quillRevision:1,wickPrint:true};
 spawnLocal();const s=expeditionState();s.phase='hole';s.wickAssault={cue:17,calls:[],heard:['back'],formation:true};p.wickDestroyed=true;p.mission.wickPassage=true;
 const h=expeditionPortal('hole','Cambridge');flight.pos=V.add(h.pos,[2501,0,0]);updateExpedition(.1);const closed=!expeditionCrossing(h);
 flight.pos=V.add(h.pos,[2499,0,0]);updateExpedition(.1);const open=expeditionCrossing(h)&&s.wickAssault.clearanceRange===2499;
 finishExpeditionLeg();arrive('Cambridge',{e:h,previous:'Omega-3',axis:[0,0,1]});
 const r=expeditionState().wickReturn,ring=wickReturnRing();
 const arrival=dist(flight.pos,[67162,78,-49450])<.001&&dist(ring.pos,[77096,0,-16835])<.001&&r.calls.includes('wickFirst')&&!expeditionCrossing(expeditionPortal('hole','Omega-3'));
 r.calls=[];updateExpedition(2.9);const quiet=!r.calls.length;updateExpedition(.11);const radioStarted=r.calls.includes('wickAcross');
 r.calls=[];r.heard.push('wickLead','wickOrigin');flight.pos=V.add(ring.pos,[0,0,22001]);updateExpedition(.1);
 const outside=!expeditionShip('defector0');flight.pos=V.add(ring.pos,[0,0,21999]);updateExpedition(.1);
 const lead=expeditionShip('defector0'),hidden=lead.cloak===1&&!sensorVisible(lead)&&!isFriendly(lead)&&Math.abs(dist(flight.pos,lead.pos)-500)<.01;
 updateExpedition(1.99);const held=expeditionState().phase==='decloak';updateExpedition(.02);moveExpedition(lead,.1);
 updateExpedition(.55);moveExpedition(lead,.55);
 const revealing=lead.cloak>0&&lead.cloak<1&&vollHailCameraActive()&&flightCamera(.1).eye.every(Number.isFinite);
 const rays=[];drawPhasingShip(lead,{cache:new Map(),mesh:(...a)=>rays.push(a),glow(){}},V.basis());
 const mesh=rays[0][1],cut=rays[0][9],bounds=contactTree(mesh);
 const clipped=bounds.lo[2]<cut&&cut<bounds.hi[2];
 r.heard.push('defect');hurt(lead,1e6,1e6,'laser',false);const friendly=isFriendly(lead)&&lead.health===lead.maxHealth*.1;leaveFlightBroadcast();const skipped=!vollHailCameraActive();`);
 for(const k of ['closed','open','arrival','quiet','radioStarted','outside','hidden','held','revealing','clipped','friendly','skipped'])assert.ok(run(k),k);
});

test('Margravine’s twelve-kilometre checkpoint restores the approach, five escorts and four allies',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');p.chapter=4;p.system='Cambridge';p.port=null;p.senetPanels='aboard';
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.expedition==='defectors'),n:0,system:p.system,quillRevision:1,wickPassage:true};
 spawnLocal();enterFlight();const s=expeditionState();s.margravineSurvey=true;expeditionPhase('guide');
 const flag=expeditionShip('flag'),screen=expeditionHostiles().filter(e=>e.margravineGuard);
 const fixed=dist(flag.pos,margravineFix)===0&&screen.length===5&&dist(screen[0].pos,margravineScreen)===0;
 flight.pos=V.add(flag.pos,[12001,0,0]);updateExpedition(.01);const outside=!s.margravineCheckpoint;
 flight.pos=V.add(flag.pos,[11999,0,0]);updateExpedition(.01);const captured=!!s.margravineCheckpoint;
 hurt(expeditionShip('fighter0'),1e6);p.senetPanels=null;save();startPilot('classic');const resumed=expeditionHostiles().length===5;
 takeHit(1e6,'laser',1e6);const lost=mode==='dead';respawn();
 const reset=mode==='flight'&&p.senetPanels==='aboard'&&expeditionState().margravineRetry&&expeditionHostiles().length===6;
 const staged=dist(flight.pos,[67434,74,-45322])===0&&dist(expeditionShip('kade').pos,[64523,-140,-49422])===0&&dist(expeditionShip('senet').pos,[64316,-136,-49240])===0;
 const simple=!JSON.stringify(expeditionState().margravineCheckpoint).includes('margravineCheckpoint');`);
 for(const k of ['fixed','outside','captured','resumed','lost','reset','staged','simple'])assert.ok(run(k),k);
});

test('Margravine challenge follows range, radio and Voll’s hull before the second wing takes over',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');p.chapter=4;p.system='Cambridge';p.port=null;
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.expedition==='defectors'),n:0,system:p.system,quillRevision:1,wickPassage:true};
 spawnLocal();enterFlight();let s=expeditionState();s.margravineSurvey=true;expeditionPhase('guide');
 flight.pos=V.add(margravineFix,[9501,0,0]);updateExpedition(5);const outside=s.phase==='guide'&&s.margravineRun.calls.includes('margravinePlan');
 flight.pos=V.add(margravineFix,[9499,0,0]);updateExpedition(.01);const crossing=s.phase==='intercept'&&s.margravineRun.contactRange===9499;
 let run=s.margravineRun;run.heard=['margravinePlan','margravineVeil','margravineContact','ambush'];run.calls=[];radio=null;updateExpedition(.01);
 const lead=expeditionShip('defector0');s.age=run.runAt+8.9;lead.pos=V.add(margravineFix,[1201,0,0]);moveExpedition(lead,0);const hiddenLater=!margravineChaseActive()&&!lead.cloak;
 s.age=run.runAt+10.2;moveExpedition(lead,0);updateExpedition(.01);const hidden=lead.cloak===1&&margravineChaseActive()&&run.nearAt==null;
 lead.pos=V.add(margravineFix,[1199,0,0]);updateExpedition(.01);const close=run.nearAt===s.age;
 updateExpedition(1.9);const stillHidden=!run.revealed;updateExpedition(.11);const shown=run.revealed&&dist(flight.pos,[60693,25,-57100])===0;
 run.heard.push('margravineDemand','margravineEngage','margravineAlarm');run.calls=[];s.age=run.runAt+30;updateExpedition(.01);
 const attack=s.phase==='attack';const flag=expeditionShip('flag');hurt(flag,1e7,1e7,'explosive',false);
 const held=!flag.dead&&flag.health===1;s.salvo={test:{hit:true}};run.heard.push('margravineMayday');updateExpedition(.1);
 const fuse=run.fuseAt!=null&&expeditionHostiles().length===1;updateExpedition(6);save();startPilot('classic');s=expeditionState();run=s.margravineRun;
 const restored=run.fuseAt!=null&&expeditionHostiles().length===1&&s.age-run.fuseAt>=6;
 const pieces=[];visitMargravineSections(expeditionShip('flag'),8,(key,build,pos)=>pieces.push({key,points:build().p.length,pos}));
 const hullParts=pieces.length===5&&new Set(pieces.map(x=>x.points)).size>=4&&pieces.every(x=>x.points>0)&&dist(pieces[1].pos,pieces[0].pos)>20;
 s.age=run.fuseAt+20.98;updateExpedition(.01);const waiting=!!expeditionShip('flag');updateExpedition(.02);
 const relief=expeditionHostiles();const second=s.phase==='battle'&&relief.length===5&&relief.every(e=>e.margravineRelief)&&Math.abs(dist(run.secondWing,flight.pos)-2000)<.01;
 const attackers=relief.filter(e=>!expeditionVictim(e)).length;const kade=expeditionShip('kade');
 flight.pos=V.add(kade.pos,[3001,0,0]);updateExpedition(.01);const warning=run.calls.includes('margravineRange');
 hurt(relief[0],1e6,1e6,'laser',false);save();startPilot('classic');
 const preserved=expeditionHostiles().length===4&&!expeditionShip('flag');`);
 for(const name of ['outside','crossing','hiddenLater','hidden','close','stillHidden','shown','attack','held','fuse','restored','hullParts','waiting','second','warning','preserved'])assert.ok(run(name),name);
 assert.equal(run('attackers'),2);
});

test('Greyhaven releases two friendly pilots and clears the inbound lane or direct orbit at the surveyed distances',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');p.chapter=4;p.system='Leeds';p.port=null;p.greyhavenSurvey=true;p.senetPanels='aboard';
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.expedition==='homeward'),n:0,system:p.system,quillRevision:1,wickPassage:true};
 spawnLocal();enterFlight();let home=expeditionState();
 home.homeFlight.heard.push('homeThanks','homeFarewell','surrender','homeLane','homeAsk','homeTobin');
 flight.pos=V.add(greyhavenHomeApproach,[3001,0,0]);updateExpedition(.01);
 const waiting=!home.homeFlight.calls.includes('homeBoard')&&!expeditionEntrance();
 const released=world.filter(e=>e.greyhavenSurrender!=null);
 const peaceful=released.length===2&&released.every(e=>isFriendly(e)&&!isHostile(e));
 const pilotFix=released[0].pos.slice();moveGreyhavenWing(released[0],.2);save();startPilot('classic');home=expeditionState();
 const resumed=world.filter(e=>e.greyhavenSurrender!=null);const separate=resumed.length===2&&!expeditionShip('defector0')&&dist(resumed[0].pos,pilotFix)>0;
 flight.pos=V.add(greyhavenHomeApproach,[2999,0,0]);updateExpedition(.01);const clearance=home.homeFlight.calls.includes('homeBoard');
 home.homeFlight.heard.push('homeBoard');updateExpedition(.01);const gate=expeditionEntrance()?.gridIndex===2;
 const landing=laneRoutePort('Leeds').landingRing;flight.pos=V.add(landing,[4001,0,0]);updateExpedition(.01);const outer=home.phase==='start';
 flight.pos=V.add(landing,[3999,0,0]);updateExpedition(.01);const inner=home.phase==='orbit'&&home.homeFlight.calls.includes('homeMeet');
 home.homeFlight.heard.push('homeMeet');updateExpedition(.01);const destination=step().quillRoom==='shop'&&p.senetPanels==='aboard';`);
 for(const name of ['waiting','peaceful','separate','clearance','gate','outer','inner','destination'])assert.ok(run(name),name);
});

test('Tobin keeps the excavation rack aboard until signed and resumes the workshop conversation after reload',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');p.chapter=4;p.system=p.port='Leeds';p.senetPanels='aboard';p.greyhavenSurvey=true;
 p.mission={source:'story',index:4,step:ClassicStory[4].steps.findIndex(s=>s.quillRoom==='shop'),n:0,system:p.system,quillRevision:1,wickPassage:true,quillLine:2};
 mountViewer=()=>{counter.view=null};showExpeditionRoom();const legacy=!p.mission.shopVisit&&expeditionLines('shop').length===5;
 delete p.mission.quillLine;showExpeditionRoom();const count=expeditionLines('shop').length;
 for(let i=0;i<tobinHomeLines.indexOf('shopRack');i++)expeditionRoomAction('next');
 updateTobinHome(200);expeditionRoomAction('next');const held=tobinHomeLines[p.mission.quillLine]==='shopRack'&&p.senetPanels==='aboard';
 save();startPilot('classic');const restored=lastPortTab==='expedition'&&tobinHomeLines[p.mission.quillLine]==='shopRack';
 expeditionRoomAction('receipt');const signed=p.senetPanels==='delivered';save();startPilot('classic');
 const onward=tobinHomeLines[p.mission.quillLine]==='notes';
 while(p.mission?.shopVisit)expeditionRoomAction('next');
 const home=p.senetSheltered&&p.chapter===5&&p.rank>=10&&p.rep['Bounty Hunters Guild']===-70&&p.rep['Bretonia Police']===0&&p.rep['Liberty Navy']===-90;`);
 assert.equal(run('count'),21);
 for(const name of ['legacy','held','restored','signed','onward','home'])assert.ok(run(name),name);
});

test('Hollis dispatch keeps the launch clearance for twelve seconds and plots the known route after Kade signs off',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:5,rank:11,senetSheltered:true,system:'Leeds',port:'Leeds',knownPassages:{},visited:['Leeds']});spawnLocal();finishLaunch();
 const port=laneRoutePort('Leeds');updateWagerCall(11.9);const waiting=!p.hollisCalled&&!checkDocking(port)&&!p.wagerCourse;
 save();startPilot('classic');updateWagerCall(.11);const calling=p.hollisCalled&&radio?.flightOrder==='summons'&&!p.wagerCourse;
 radio.time=0;updateWagerCall(.01);const plotted=p.wagerCourse&&checkDocking(laneRoutePort('Leeds'))&&routeEnd==='Dublin'&&getE(objectiveId)===routeTarget();
 const itinerary=p.wagerPath.join('/'),secret=knownPassage('Leeds','Dublin');save();startPilot('classic');const restored=p.wagerCourse&&!p.wagerDispatch&&routeTarget()===getE(objectiveId);`);
 for(const key of ['waiting','calling','plotted','restored'])assert.ok(run(key),key);
 assert.equal(run('itinerary'),'Leeds/New London/Dublin');assert.equal(run('secret'),false);
});

test('a pilot who qualifies in space gets the Wager course with the call, including a previously discovered shortcut',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:5,rank:11,senetSheltered:true,system:'Leeds',port:null,knownPassages:{[passageKey('Leeds','Dublin')]:true}});
 spawnLocal();enterFlight();p.storyWork={chapter:5,target:pilotWorth()};pilotRank();updateWagerCall(.01);
 const immediate=p.hollisCalled&&p.wagerCourse&&!holdWagerCall(laneRoutePort('Leeds'))&&radio.flightOrder==='summons';
 const itinerary=p.wagerPath.join('/');radio.time=0;updateWagerCall(.01);
 const finished=!p.wagerDispatch;delete p.wagerCourse;prepareWagerCall(false);const migrated=p.wagerCourse&&!p.wagerDispatch;`);
 for(const key of ['immediate','finished','migrated'])assert.ok(run(key),key);
 assert.equal(run('itinerary'),'Leeds/Dublin');
});

test('Greenwater directions from Edinburgh use the fourteen-ring inbound lane and resume the ride',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:5,rank:11,senetSheltered:true,greyhavenSurvey:true,system:'Edinburgh',port:null,knownPassages:{}});
 spawnLocal();enterFlight();plotWagerCourse();arrive('Leeds');const entry=wagerApproachLane();
 const source=entry.gridRings.length===14&&dist(entry.pos,[-86963,0,31867])<.01;
 flight.pos=entry.pos.slice();transitStart(entry);updateTransit(.9);const at=flight.pos.slice(),age=transit.age;
 save();startPilot('classic');const restored=transit.e===wagerApproachLane()&&transit.age===age&&dist(flight.pos,at)<.01;
 updateTransit(transit.duration+1);const next=wagerApproachLane().laneRoute==='Leeds → gate:New London'&&!p.wagerRide;`);
 for(const key of ['source','restored','next'])assert.ok(run(key),key);
});

test('the Wager renders the same cleaved ore mesh used for collisions and arms its platforms only on the closing turns',()=>{
 const run=game();run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',port:null});
 p.mission={source:'story',index:5,system:'Dublin',step:ClassicStory[5].steps.findIndex(st=>st.kind==='wagerRace'),n:0};spawnLocal();enterFlight();
 const rock=world.find(e=>e.wagerTailings),platform=world.find(e=>e.wagerPlatform!=null),race=wagerState(),sector=asteroidMesh(rock);
 const meshes=[];drawContact(rock,{mesh:(key,make)=>meshes.push(make())},{eye:V.add(rock.pos,[0,0,200])},1);
 const solid=meshes[0]===sector&&sector.p.length>Models.rock(rock.model+11).p.length;
 const ray=orientedMeshContact(sector,rock.pos,asteroidBasis(rock),rock.scale,V.add(rock.pos,[0,0,-250]),[0,0,1]);
 const struck=ray?.distance>0;
 race.phase='lap';race.passed=15;flight.pos=V.add(platform.pos,[0,0,80]);const quiet=isFriendly(platform)&&!isHostile(platform);
 fireWagerPlatform(platform,2);const held=bolts.length===0;race.passed++;const alarm=isHostile(platform)&&!isFriendly(platform);
 fireWagerPlatform(platform,2);const fired=bolts.some(b=>b.source===platform.id);
 race.phase='won';const cease=isFriendly(platform)&&!isHostile(platform);`);
 for(const key of ['solid','struck','quiet','held','alarm','fired','cease'])assert.ok(run(key),key);
});

test('Drift-31 keeps its working coils, unfinished frames and planetary landing approach distinct',()=>{
 const run=game();
 run("p.system='Tau-31';spawnLocal();const planet=laneRoutePort('Harris'),home=laneRoutePort('gate:Leeds');");
 assert.equal(run("planet.r===35000&&dist(berthFrame(planet).mouth,[-33884,0,-170])<.01"),true);
 assert.equal(run("dist(home.pos,[-33077,0,35201])"),0);
 assert.equal(run("cedarLanes.map(l=>escapeLane(l.from+' → '+l.to).gridRings.length).join()"),'7,5,4');
 assert.equal(run("world.filter(e=>e.constructionFrame&&!e.mate&&e.kind==='waypoint').length"),9);
 assert.equal(run("world.filter(e=>e.channelLamp).length"),11);
 assert.ok(run("world.filter(e=>e.constructionFrame).every(e=>dist(navigationPoint(e),e.pos)>e.r+80)"));
 assert.equal(run("world.filter(e=>e.ice).length>40&&environmentAt([17000,0,7000]).crystals>0&&!environmentAt([0,0,0]).crystals"),true);
 assert.equal(run("dist(gridRing([krellLanes.iceRun[1],0]).pos,[16236,0,10733])"),0);
 run("delete p.cedarSurvey;spawnLocal(true)");
 assert.equal(run("dist(laneRoutePort('Holman Outpost').pos,[-3500,500,-3400])"),0);
 assert.equal(run("world.some(e=>e.constructionFrame)"),false);
});

test('Cedar waits for its calls, conceals both flanks and remembers the convoy at the unfinished lane',()=>{
 const run=game(true);
 run(`const storage=new Map();localStorage.getItem=k=>storage.get(k)||null;localStorage.setItem=(k,v)=>storage.set(k,v);
 p=newPilot('classic');Object.assign(p,{system:'Tau-31',chapter:6,port:null,mission:{source:'story',step:2,index:6,n:0,system:'Tau-31',krellRevision:3}});
 spawnLocal();enterFlight();let s=expeditionState(),r=s.cedarFlight;
 const hidden=expeditionHostiles().length===8&&expeditionHostiles().every(e=>!sensorVisible(e)&&!isHostile(e));
 const hp=expeditionShip('wall').health;hurt(expeditionShip('wall'),10000);const immune=expeditionShip('wall').health===hp;
 const held=krellLane()===null;
 r.heard.push('cedarLane');updateCedarFlight(s,0);const first=krellLane()===gridRing([krellLanes.iceRun[0],0]);
 krellPhase('approach');r.pumpWatch=r.outbound=true;flight.pos=V.add(cedarFlagFix,[4501,0,0]);updateCedarFlight(s,1);
 const outside=r.hailAge==null;flight.pos=V.add(cedarFlagFix,[4499,0,0]);updateCedarFlight(s,.5);
 flight.pos=V.add(cedarFlagFix,[2900,0,0]);updateCedarFlight(s,2);const waited=!r.revealed;
 save();startPilot('classic');s=expeditionState();r=s.cedarFlight;flight.pos=V.add(cedarFlagFix,[3001,0,0]);updateCedarFlight(s,1);
 const rangeHeld=!r.revealed;flight.pos=V.add(cedarFlagFix,[2999,0,0]);updateCedarFlight(s,.05);
 const revealed=s.phase==='divert'&&r.revealed&&krellObjective().constructionFrame==='A8';
 const t=expeditionShip('tug0');moveCedarShip(t,s,.1);const diversion=cedarVictim(t)===expeditionShip('wall');
 flight.pos=krellObjective().pos.slice();updateCedarFlight(s,.05);const checkpoint=!!s.cedarCheckpoint&&expeditionShip('rearGun0').health===410;
 const neutral=!isHostile(expeditionShip('rearGun0'));r.heard.push('cedarFrames');updateCedarFlight(s,.05);
 let ring=krellLane();flight.pos=ring.pos.slice();const queued=holdCedarRing(ring)&&r.waiting;
 manualFlight();const cancelled=!r.waiting;holdCedarRing(ring);
 for(const role of cedarLeadRoles){const e=expeditionShip(role);e.pos=V.add(ring.pos,[0,0,-1200])}
 updateCedarFlight(s,.05);const resumed=transit?.e===ring&&!t.pendingLane;
 flight.pos=gridRing([ring.laneRoute,2]).pos.slice();const atBreak=cedarLaneBreak(transit);interruptKrellLane(ring);
 const firing=isHostile(expeditionShip('rearGun0'));hurt(expeditionShip('rearGun0'),.1,.1,'laser',false);
 const alliedHits=r.gunHits||0;for(let i=0;i<30;i++)hurt(expeditionShip('rearGun0'),.1,.1,'laser');
 r.heard.push('cedarRefuse');for(const key of ['rearGun0','rearGun1'])hurt(expeditionShip(key),10000);
 updateCedarFlight(s,0);const cleared=s.phase==='rally';
 flight.pos=V.add(cedarRallyPoint(),[2599,0,0]);updateCedarFlight(s,.05);const credited=r.calls.includes('proud')&&!r.calls.includes('cedarScold');
 hurt(expeditionShip('quill'),10000);const recovery=expeditionState().phase==='divert'&&expeditionState().cedarFlight.inspected&&!expeditionState().cedarFlight.debrief;
 `);
 for(const name of ['hidden','immune','held','first','outside','waited','rangeHeld','revealed','diversion','checkpoint','neutral','queued','cancelled','resumed','atBreak','firing','cleared','credited','recovery'])assert.ok(run(name),name);
 assert.equal(run('alliedHits'),0);
});

test('Drift-29 charts distinct commercial lanes, mining channels and recoverable minerals',()=>{
 const run=game();
 run("p.system='Tau-29';spawnLocal();const gate=laneRoutePort('gate:Tau-31'),hole=laneRoutePort('hole:Tau-31');");
 assert.ok(run("dist(gate.pos,hole.pos)>14000&&dist(laneRoutePort('Shinkaku Station').pos,[-20505,0,2897])===0"));
 assert.equal(run("hollowLanes.map(l=>escapeLane(l.from+' → '+l.to).gridRings.length).join()"),'5,4,5');
 assert.ok(run("world.filter(e=>e.channelLamp).length===10&&world.some(e=>e.channelLamp&&e.pos[1]===143)"));
 assert.ok(run("['Water','Oxygen','Hydrocarbons'].every(g=>world.some(e=>e.fieldRock&&e.good===g&&e.ore>0))"));
 assert.ok(run("hazardZones.filter(z=>z.kind==='gas').length===3&&world.filter(e=>e.kind==='hazard').every(e=>hazardZones.some(z=>z.kind==='gas'&&dist(z.pos,e.pos)<z.r))"));
 assert.ok(run("!world.some(e=>e.fieldRock&&e.good==='Hydrocarbons'&&insideHollowClearing(e.pos,e.r,hollowClearings.eastLights))"));
 run(`const relay=laneRoutePort('Shinkaku Station'),rot=V.basis(relay.yaw,relay.pitch,relay.roll);
 const visible=[],solid=[],frames=[];
 visitHollowRelay(relay,{mesh:(key,make,pos,size,axes)=>visible.push(make())},rot);
 berthBodyContact(relay,(mesh)=>{solid.push(mesh);return null});
 for(const t of [0,5])visitHollowRelay(relay,{mesh:(key,make,pos,size,axes)=>{if(key==='juniper-wire-dish')frames.push(axes)}},rot,t);
 const hullRay=berthSurface(relay,mountToWorld([51,-7,-160],relay.pos,rot,1),rot[2],210);
 observeContact(relay,'Landing clearance');const entry=Object.values(p.notebook).find(e=>e.hollowRelay);
 const parts=[];const viewer=notebookModel(entry,{mesh:(key,make)=>parts.push(make())});viewer.extra();`);
 assert.ok(run("visible.every(m=>solid.includes(m)&&parts.includes(m))&&dist(frames[0][1],frames[1][1])>.15"));
 assert.ok(run("hullRay.distance>60&&hullRay.distance<110"));
 run("delete p.hollowSurvey;spawnLocal(true)");
 assert.ok(run("!world.some(e=>e.channelLamp)&&dist(laneRoutePort('Shinkaku Station').pos,[-20505,0,2897])>1000"));
});

test('Juniper Hollow queues the pilot behind Quill, resumes the approach and lets the pilot cancel',()=>{
 const run=game(true);
 run(`const storage=new Map();localStorage.getItem=k=>storage.get(k)||null;localStorage.setItem=(k,v)=>storage.set(k,v);
 p=newPilot('classic');Object.assign(p,{system:'Tau-29',chapter:6,port:null,mission:{source:'story',step:3,index:6,n:0,system:'Tau-29',krellRevision:3}});
 spawnLocal();enterFlight();let s=expeditionState(),r=s.hollowFlight,port=krellPort(),q=expeditionShip('quill');
 const closed=holdHollowBerth(port)&&!r.waiting&&krellObjective()===expeditionShip('kade');
 r.heard.push('hollowHeading');flight.pos=V.add(port.pos,[2150,0,0]);updateHollowApproach(s);
 const marked=r.marked&&!r.hailed&&krellObjective()===port;
 maneuver('dock',port);save();startPilot('classic');s=expeditionState();r=s.hollowFlight;port=krellPort();q=expeditionShip('quill');
 const approach=flight.auto===port.id&&flight.autoMode==='dock';flight.pos=V.add(port.pos,[1999,0,0]);updateHollowApproach(s);
 const stationHailed=r.hailed&&r.calls.includes('hollowFirst')&&!r.landing;
 flight.pos=berthFrame(port).exit.slice();holdHollowBerth(port);const queued=r.waiting;manualFlight();
 const cancelled=!r.waiting;holdHollowBerth(port);r.heard.push('hollowFirst');updateHollowApproach(s);
 const firstBerthHeld=!!s.hollowCheckpoint&&!r.landing&&!q.npcPort;
 r.heard.push('hollowClear');updateHollowApproach(s);
 q.pos=berthFrame(port).exit.slice();moveQuillToBerth(q,r,.05);moveQuillToBerth(q,r,.75);
 const at=q.pos.slice(),age=q.npcPort.age;save();startPilot('classic');s=expeditionState();r=s.hollowFlight;port=krellPort();q=expeditionShip('quill');
 const restored=q.npcPort.port===port.id&&q.npcPort.age===age&&dist(at,q.pos)<.001&&r.waiting&&!!s.hollowCheckpoint;
 moveQuillToBerth(q,r,120);updateNpcPort(q,120);const berth=r.docked&&q.docked&&q.npcPort.phase==='docked'&&p.mission.step===3;
 manualFlight();updateHollowApproach(s);const released=p.mission.step===4&&mode==='flight'&&!flight.sequence&&!s.hollowCheckpoint;
 `);
 for(const key of ['closed','marked','approach','stationHailed','queued','cancelled','firstBerthHeld','restored','berth','released'])assert.ok(run(key),key);
});

test('the methane departure keeps Tobin at the gate and holds each fleet reveal for its radio and range',()=>{
 const run=game(true);
 run(`const storage=new Map();localStorage.getItem=k=>storage.get(k)||null;localStorage.setItem=(k,v)=>storage.set(k,v);
 p=newPilot('classic');Object.assign(p,{system:'Tau-29',chapter:6,port:null,krellWire:'ink',mission:{source:'story',step:5,index:6,n:0,system:'Tau-29',krellRevision:3}});
 spawnLocal();enterFlight();let s=expeditionState(),r=s.fieldDeparture;
 const hidden=expeditionHostiles().length===12&&expeditionHostiles().every(e=>!sensorVisible(e)&&!isHostile(e));
 const picket=expeditionShip('patrolGun0'),hp=picket.health;hurt(picket,10000);const safe=picket.health===hp;
 updateFieldDeparture(s);const signed=r.calls.includes('fieldReading')&&!r.calls.includes('fieldPhoto')&&krellObjective()===expeditionShip('kade');
 r.heard.push('fieldReading');flight.pos=V.add(hollowFleetFix(),[17001,0,0]);updateFieldDeparture(s);
 const marked=r.course&&dist(krellObjective().pos,hollowFleetFix())===0&&!r.tobinAway;
 r.heard.push('farewellCrew');updateFieldDeparture(s);const far=r.tobinAway&&!r.outer;
 flight.pos=V.add(hollowFleetFix(),[16999,0,0]);updateFieldDeparture(s);const outer=r.outer&&!r.near;
 const tug=expeditionShip('tobin'),gate=expeditionPortal('gate','Tau-31');for(let i=0;i<1000&&!tug.dead;i++)moveFieldTobin(tug,s,.1);
 const atGate=tug.dead&&dist(tug.pos,gate.pos)<40&&dist(tug.pos,expeditionPortal('hole','Tau-31').pos)>14000;
 flight.pos=V.add(hollowFleetFix(),[2999,0,0]);updateFieldDeparture(s);const near=r.near&&!r.sighted;
 flight.pos=V.add(hollowFleetFix(),[499,0,0]);updateFieldDeparture(s);const waiting=!r.sighted;
 r.heard.push('fieldShadow');flight.pos=V.add(hollowFleetFix(),[501,0,0]);updateFieldDeparture(s);const rangeHeld=!r.sighted;
 flight.pos=V.add(hollowFleetFix(),[499,0,0]);updateFieldDeparture(s);const revealed=r.sighted&&s.phase==='fleet';
 const groups=[];for(const t of [1,3,5,10,15]){
  s.age=t;for(const foe of expeditionHostiles())moveFieldShip(foe,s,.1);groups.push(expeditionHostiles().filter(sensorVisible).length);
 }
 const hull=expeditionShip('sundial'),before=hull.cloak;save();startPilot('classic');s=expeditionState();r=s.fieldDeparture;
 const reload=expeditionShip('sundial').cloak===before&&expeditionHostiles().length===12&&!expeditionShip('tobin')&&!r.battle;
 const mesh=Landmarks.sundial(),outline=sundialCloakBand(mesh,0);const band=outline.some(Boolean)&&sundialCloakBand(mesh,0)===outline;
 `);
 for(const key of ['hidden','safe','signed','marked','far','outer','atGate','near','waiting','rangeHeld','revealed','reload','band'])assert.ok(run(key),key);
 assert.equal(run('groups.join()'),'1,3,7,8,12');
});

test('Shear torpedoes use their mounted rails and recover a mid-salvo save before the transports escape',()=>{
 const run=game(true);
 run(`const storage=new Map();localStorage.getItem=k=>storage.get(k)||null;localStorage.setItem=(k,v)=>storage.set(k,v);
 p=newPilot('classic');Object.assign(p,{system:'Tau-29',chapter:6,port:null,mission:{source:'story',step:5,index:6,n:0,system:'Tau-29',krellRevision:3}});
 spawnLocal();enterFlight();let s=expeditionState(),r=s.fieldDeparture;r.course=r.tobinAway=r.sighted=true;krellPhase('fleet',hollowFleetFix());s.age=18;
 const empty=!expeditionShip('shear0');r.heard.push('fleetLatch');fieldFight(s,.05);
 const wing=expeditionShips().filter(e=>e.shearRail).length===4;let lead=expeditionShip('shear0'),flag=expeditionShip('sundial');
 for(let i=0;i<500;i++)for(const e of expeditionShips().filter(e=>e.shearRail))moveFieldShip(e,s,.05);
 const meshes=[];visitNpcEquipment(lead,{mesh:key=>meshes.push(key)});const loaded=meshes.includes('rack-missile-torpedo');
 const rail=shearRack(lead),hull=flag.health; r.heard.push('shearPicket');fieldFight(s,.1);
 const launched=dist(rail.pos,s.salvo.shear0.from)<.001&&s.salvo.shear0.t>0&&!s.salvo.shear0.hit;
 const body=missileBody('torpedo'),jet=[],scale=s.salvo.shear0.bodyScale;
 drawRocketPlume({beam:(a,b)=>jet.push([a,b]),glow:()=>{}},rail.pos,rail.basis[2],body,scale,'torpedo',1);
 const attached=scale===.52&&dist(jet[0][0],V.add(rail.pos,V.mul(rail.basis[2],contactTree(body).lo[2]*scale)))<.0001&&
  jet.slice(1).every(([a],i)=>dist(a,jet[i][1])<.0001);
 meshes.length=0;visitNpcEquipment(lead,{mesh:key=>meshes.push(key)});const bare=meshes.includes('shear-torpedo-rail')&&!meshes.includes('rack-missile-torpedo');
 const elapsed=s.salvo.shear0.t;save();startPilot('classic');s=expeditionState();r=s.fieldDeparture;flag=expeditionShip('sundial');
 const restore=s.salvo.shear0.t===elapsed&&expeditionShip('shear0').shearRail;
 const shot=s.salvo.shear0,chase=lookAt([0,0,0],[0,0,1]);shot.t=shot.duration-.001;
 const beforeImpact=sundialCamera(s,chase);shot.t=shot.duration;shot.hit=true;r.hitAt=s.age;s.age+=.001;
 const afterImpact=sundialCamera(s,chase),continuous=dist(beforeImpact.eye,afterImpact.eye)<1&&V.dot(beforeImpact.basis[2],afterImpact.basis[2])>.999;
 shot.hit=false;shot.t=elapsed;delete r.hitAt;
 s.age+=10;fieldFight(s,10);const struck=s.salvo.shear0.hit&&flag.health<hull&&!r.battle;
 r.heard.push('shearBreach','shearBreak');fieldFight(s,.05);const free=r.battle&&r.running&&!!s.fieldCheckpoint&&isHostile(flag);
 hurt(expeditionShip('shear2'),1e5);fieldFight(s,.05);const reserve=r.reserve&&expeditionShip('shear4')&&!expeditionShip('shear2');
 const q=expeditionShip('quill');q.pos=V.add([-22187,1000,-21364],[-95,0,60]);moveFieldShip(q,s,.1);
 const bend=r.pastFleet.quill;hurt(q,1e5);s=expeditionState();r=s.fieldDeparture;const retry=r.battle&&!r.reserve&&!!expeditionShip('shear2')&&!r.pastFleet?.quill;
 r.victory=true;krellPhase('open');const hole=krellPortal();flight.pos=hole.pos.slice();
 const hold=holdFieldPassage(s,hole)&&r.waiting&&!expeditionCrossing(hole);manualFlight();const cancelled=!r.waiting;
 fieldFight(s,.05);const last=r.holeHail&&r.calls.includes('fieldJump')&&!r.jumpCleared;r.heard.push('fieldJump');fieldFight(s,.05);const open=expeditionCrossing(hole)&&!s.fieldCheckpoint&&!transit;
 `);
 for(const key of ['empty','wing','loaded','launched','attached','bare','restore','continuous','struck','free','reserve','bend','retry','hold','cancelled','last','open'])assert.ok(run(key),key);
});

test('Verdant Gate brings only surviving ships through the aperture, with their hull and shields, and clears the physical colony',()=>{
 const run=game(true);
 run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{system:'Tau-29',chapter:6,port:null,mission:{source:'story',step:5,index:6,n:0,system:'Tau-29',krellRevision:3}});
 spawnLocal();enterFlight();let s=expeditionState();s.fieldDeparture.shear=true;s.fieldDeparture.reserve=true;buildFieldShear(s);
 const hurtBoat=expeditionShip('shear2');hurtBoat.health=287;hurtBoat.shield=31;krellCasualty(expeditionShip('shear1'));
 const q=expeditionShip('quill');q.health=685;q.shield=17;finishExpeditionLeg();
 p.system=p.mission.system='Tau-23';spawnLocal(false,{e:{kind:'hole'},previous:'Tau-29',axis:[0,0,1]});enterFlight();
 s=expeditionState();const r=s.verdantApproach,port=krellPort(),survivors=expeditionShips().filter(e=>e.expeditionRole.startsWith('shear'));
 const roster=survivors.length===4&&!!expeditionShip('shear4')&&!expeditionShip('shear1')&&expeditionShip('shear2').health===287&&expeditionShip('shear2').shield===31&&expeditionShip('quill').health===685&&expeditionShip('quill').shield===17;
 const lookouts=world.filter(e=>e.verdantBattery&&e.faction==='Outcasts'),guards=lookouts.length===3&&lookouts.every(e=>isFriendly(e)&&!isHostile(e)&&hasStrikeGeometry(e));
 const map=world.filter(e=>e.constructionFrame).length===3&&world.filter(e=>e.channelLamp).length===8&&world.filter(e=>e.verdantBattery).length===10&&dist(flight.pos,port.pos)>14500;
 const veins=['Niobium','Beryllium'].every(g=>world.some(e=>e.verdantStone&&e.good===g))&&hazardZones.filter(z=>z.kind==='minefield').length===3&&environmentAt(port.pos).radiation===0;
 const chips=Models.rock(11,false,false,true),stone=chips!==Models.rock(11)&&chips===asteroidMesh({model:0,verdantStone:true})&&chips.p.length>Models.rock(11).p.length*3;
 const b=berthFrame(port),rot=V.basis(port.yaw,port.pitch,port.roll);
 const bearing=V.unit(V.sub(port.pos,flight.pos));flight.pos=V.sub(port.pos,V.mul(bearing,4502));updateVerdantApproach(s);
 const quiet=!r.hailed;flight.pos=V.sub(port.pos,V.mul(bearing,4498));updateVerdantApproach(s);
 const watchHail=r.hailed&&!r.cleared&&r.calls.includes('hail');
 const outside=holdVerdantBerth(port)===false;flight.pos=b.exit.slice();const wait=holdVerdantBerth(port)&&r.waiting;manualFlight();
 const cancel=!r.waiting;
 const mouthClear=!berthBodyContact(port,(mesh,pos,basis,size)=>orientedMeshContact(mesh,pos,basis,size,b.exit,V.mul(b.axis,-1),dist(b.exit,b.inside)-.1));
 const outcrop=berthBodyContact(port,(mesh,pos,basis,size)=>orientedMeshContact(mesh,pos,basis,size,mountToWorld([58,0,-300],port.pos,rot,1),rot[2],600));
 const contact=mouthClear&&!!outcrop;
 r.heard.push('verdantBearing');updateVerdantApproach(s);const checkpoint=!!s.verdantCheckpoint;
 hurt(expeditionShip('quill'),1e5);const reset=p.mission.step===6&&expeditionShip('quill').health===685&&!expeditionState().verdantApproach.landing;
 updateVerdantApproach(expeditionState());p.hull=0;respawn();const pilotRestored=p.hull>0&&p.mission.step===6&&expeditionShip('quill').health===685;
 `);
 for(const k of ['roster','guards','map','veins','stone','quiet','watchHail','outside','wait','cancel','contact','checkpoint','reset','pilotRestored'])assert.ok(run(k),k);
});

test('the outbound guide waits for the scientists’ call and physically turns home at the Azure Coast hole',()=>{
 const run=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'Tau-23',port:null,chapter:6,mission:{source:'story',step:9,index:6,n:0,system:'Tau-23',krellRevision:3}});
 spawnLocal();enterFlight();const s=expeditionState(),r=s.coastGuide,hole=krellPortal(),guide=expeditionShip('shear0'),port=laneRoutePort('Cali Base');
 const roster=expeditionShips().length===2&&!expeditionShip('quill')&&krellObjective()===guide;
 r.heard.push('coastLead');flight.pos=V.add(hole.pos,[0,0,7005]);updateCoastDeparture(s);const quiet=r.course&&!r.called;
 flight.pos=V.add(hole.pos,[0,0,6999]);updateCoastDeparture(s);const received=r.calls.includes('callBack')&&!r.farewell;
 r.heard.push('coastAnswer');flight.pos=V.add(hole.pos,[0,0,1001]);updateCoastDeparture(s);const noFarewell=!r.farewell;
 flight.pos=V.add(hole.pos,[0,0,999]);updateCoastDeparture(s);const addressed=r.farewell&&!r.turning&&r.calls.includes('coastTurn');
 r.heard.push('coastTurn');updateCoastDeparture(s);guide.pos=hole.pos.slice();const originalGap=dist(guide.pos,port.pos);moveCoastGuide(guide,s,.25);
 const returns=r.turning&&dist(guide.pos,port.pos)<originalGap&&!expeditionCrossing(hole);
 flight.pos=hole.pos.slice();const pending=holdExpedition(hole)&&r.waiting;manualFlight();const cancelled=!r.waiting;
 r.heard.push('coastClear');updateCoastDeparture(s);const clearance=expeditionCrossing(hole);
 `);
 for(const k of ['roster','quiet','received','noFarewell','addressed','returns','pending','cancelled','clearance'])assert.ok(run(k),k);
});


test('the Azure Coast ferry flight listens to Kade’s position, passes Vesper and clears the orbital ring',()=>{
 const run=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'Kyushu',port:null,chapter:6,mission:{source:'story',step:10,index:6,n:0,system:'Kyushu',krellRevision:3}});
 spawnLocal(false,{e:{kind:'hole'},previous:'Tau-23',axis:[0,0,1]});enterFlight();
 const s=expeditionState(),r=s.azureFlight,coast=krellPort(),kade=expeditionShip('kade'),hole=expeditionPortal('hole','Tau-23'),giant=laneRoutePort('Vesper');
 const map=azureLanes.every((lane,i)=>world.filter(e=>e.laneRoute===lane.from+' → '+lane.to).length===[12,9,7][i])&&dist(hole.pos,azureRing)>100000;
 const gate=expeditionPortal('gate','New Tokyo'),lastRelay=gridRing(['Kyushu → gate:New Tokyo',6]);
 const gateApproach=dist(gate.pos,lastRelay.pos)<4000&&dist(gate.pos,azurePoint(83793,0,-40759))<1;
 const clear=azureLanes.every(lane=>lane.rings.every(([x,z])=>dist([x,0,z],coast.pos)>coast.r&&dist([x,0,z],giant.pos)>giant.r));
 const globe=coast.r===45000&&dist(coast.pos,azureRing)>coast.r&&!dockingAllowed(giant)&&giant.texture==='amethyst';
 flight.pos=V.add(giant.pos,[0,giant.r+1200,0]);interact(giant);
 const surveyed=mode==='flight'&&p.notebook[JSON.stringify(['planet',['Kyushu','Vesper']])].gasGiant;
 r.heard.push('azureArrival');kade.pos=V.add(hole.pos,[14999,0,0]);updateAzureFlight(s);
 const waiting=r.course&&!r.outer&&azureEntry(s).gridIndex===6;
 kade.pos=V.add(hole.pos,[15001,0,0]);flight.pos=V.add(vesperFix,[0,15001,0]);updateAzureFlight(s);
 const wake=r.outer&&!r.tides&&r.calls.includes('azureWake');
 flight.pos=V.add(vesperFix,[0,14999,0]);updateAzureFlight(s);
 const tides=r.tides&&!r.harbour&&r.calls.includes('coast');
 const outerEntry=azureEntry(s);transit={lane:true,e:outerEntry};const aboard=krellOrders()[0].includes('Ride the factory');transit=null;
 exitKrellLane(outerEntry);const transfer=s.route===1&&azureEntry(s).gridIndex===0&&azureEntry(s).laneRoute===azureRelayCourses[1];exitKrellLane(azureEntry(s));
 flight.pos=V.add(chartOrigin(coast),[0,5001,0]);updateAzureFlight(s);const outside=!r.harbour;
 flight.pos=V.add(chartOrigin(coast),[0,4999,0]);updateAzureFlight(s);const harbourHail=r.harbour&&r.calls.includes('azureHorizon')&&r.calls.includes('azureClear');
 flight.pos=berthFrame(coast).exit.slice();const hold=holdAzureBerth(s,coast)&&r.waiting;manualFlight();const cancelled=!r.waiting;
 r.heard.push('azureClear');updateAzureFlight(s);const approved=p.mission.step===11&&mode==='flight';
 `);
 for(const k of ['map','gateApproach','clear','globe','surveyed','waiting','wake','tides','aboard','transfer','outside','harbourHail','hold','cancelled','approved'])assert.ok(run(k),k);
});

test('Hoshin’s surveyed factory network and freight concourse remain usable from either Azure passage',()=>{
 const run=game(true);
 run(`const saves=new Map();localStorage.getItem=key=>saves.get(key)||null;localStorage.setItem=(key,value)=>saves.set(key,value);
 p=newPilot('classic');Object.assign(p,{system:'New Tokyo',chapter:7,rank:14,port:null,metHasumi:true,yardCourse:true,yardRoute:['Kyushu','New Tokyo'],yardLaneLegs:{}});
 const inlet={e:{kind:'gate'},previous:'Kyushu',axis:[1,0,0]};spawnLocal(false,inlet);enterFlight();
 const port=laneRoutePort('Shinagawa Station'),planet=laneRoutePort('New Tokyo'),bays=berthFrame(port),basis=V.basis(port.yaw,port.pitch,port.roll);
 const grid=hoshinLanes.length===9&&world.filter(e=>e.gridIndex!=null).length===69&&world.filter(e=>e.uninhabited).length===3;
 const scaled=planet.r===57000&&dist(planet.pos,planet.landingRing)>planet.r&&world.filter(e=>e.uninhabited).every(e=>!dockingAllowed(e));
 const traffic=hazardZones.some(z=>z.kind==='stellar atmosphere')&&hazardZones.filter(z=>z.kind==='asteroids').length===2&&world.some(e=>e.name==='Winter Drift fragment');
 const axes=hoshinInbound.map((_,i)=>{p.yardLaneLegs['New Tokyo']=i;return escortLaneMarker(yardApproachLane())});
 const connections=axes.map(a=>a.index).join(',')==='0,8,0'&&axes[2].route==='New Tokyo → Shinagawa Station';
 plotYardInvitation();const preserved=p.yardLaneLegs['New Tokyo']===2;
 const crossing=yardApproachLane();transit={e:crossing,gate:crossing.id,lane:true,age:7,duration:27};save();startPilot('classic');
 const resumed=transit?.e===yardApproachLane()&&transit.e.laneRoute===crossing.laneRoute&&transit.age===7;transit=null;
 const clear=!berthBodyContact(port,(mesh,pos,rot,size)=>orientedMeshContact(mesh,pos,rot,size,bays.exit,V.mul(bays.axis,-1),dist(bays.exit,bays.inside)-.1));
 const trolley=t=>{let car;visitSlateLanding(port,{mesh:(key,build,pos)=>{if(key==='slate-freight-trolley')car=pos}},basis,t);return car};
 const carriage=dist(trolley(0),trolley(12))>40;
 flight.pos=port.pos.slice();plotHoshinLanes({previous:'Kyushu',e:{kind:'hole'}});const local=!yardApproachLane()&&invitedPort().name===port.name;
 `);
 for(const k of ['grid','scaled','traffic','connections','preserved','resumed','clear','carriage','local'])assert.ok(run(k),k);
});

test('Onda remembers each night-watch request on a deferred or repeated offer',()=>{
 for(const [promise,reply] of [['warn','returnLamp'],['roll','returnRoll']]){
  const run=game(true);
  run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{system:'New Tokyo',chapter:7,rank:14,credits:85000,metHasumi:true,port:'Shinagawa Station',yardPromise:'${promise}'});
  spawnLocal();stationPage('bar');p.yardBookmark=yardLines('offer').indexOf('offer');showYardRoom();yardRoomAction('later');
  const deferred=p.yardDeferred&&!p.mission&&p.yardBookmark===0;
  stationPage('bar');showYardRoom();yardRoomAction('next');const branch=yardLines('offer')[p.yardBookmark]==='${reply}';yardRoomAction('next');yardRoomAction('later');
  stationPage('bar');showYardRoom();yardRoomAction('next');yardRoomAction('next');yardRoomAction('sign');
  const signed=p.mission.yardRevision&&yardLines('offer')[p.mission.yardLine]==='toast'&&factionStanding('Blood Dragons')===60;
  yardRoomAction('next');const closed=p.mission.step===1&&!p.yardDeferred;`);
  for(const k of ['deferred','branch','signed','closed'])assert.ok(run(k),promise+' '+k);
 }
});


test('Onda’s relay exit, 9 km challenge and 800 m clearance govern the Serpent rendezvous',()=>{
 const run=game(true);
 run(`const saves=new Map();localStorage.getItem=key=>saves.get(key)||null;localStorage.setItem=(key,value)=>saves.set(key,value);
 p=newPilot('classic');Object.assign(p,{system:'New Tokyo',port:null,chapter:7,mission:{source:'story',step:1,index:7,n:0,system:'New Tokyo',yardRevision:2}});
 spawnLocal();enterFlight();const s=expeditionState(),r=s.serpentFlight,onda=yardShip('onda'),wing=yardShip('serpent1'),lead=yardShip('serpent0'),hole=yardPortal();
 const initial=dist(lead.pos,serpentWatchPositions[0])===0&&yardObjective()===onda&&yardLane()===null;
 const watch=lead.pos.slice();moveYardShip(lead,.2);const holdStation=dist(watch,lead.pos)===0;
 updateSerpentFlight(s);r.heard.push('launch');updateSerpentFlight(s);const entry=yardLane();boardExpeditionLane(entry);
 const separated=!!onda.pendingLane&&!lead.pendingLane&&r.coupled&&!!s.serpentCheckpoint;
 exitExpeditionLane(entry);onda.pos=gridRing([serpentGateLine,7]).pos.slice();updateSerpentFlight(s);const gateHold=!r.ondaOut;
 delete onda.pendingLane;updateSerpentFlight(s);const gateRelease=r.ondaOut&&r.calls.includes('detour')&&!r.diverted;
 r.heard.push('detour');onda.pos=V.add(hole.pos,[9001,0,0]);updateSerpentFlight(s);const distant=r.diverted&&!r.met;
 onda.pos=V.add(hole.pos,[8999,0,0]);updateSerpentFlight(s);moveYardShip(lead,.2);const joined=r.met&&r.calls.includes('serpentWatch')&&dist(lead.pos,watch)>0;
 r.heard.push('serpentHole');onda.pos=V.add(hole.pos,[801,0,0]);updateSerpentFlight(s);const channel=r.holeMarked&&!r.atHole;
 onda.pos=V.add(hole.pos,[799,0,0]);updateSerpentFlight(s);const near=r.atHole&&r.calls.includes('serpentClear');
 r.heard.push('serpentClear');updateSerpentFlight(s);flight.pos=hole.pos.slice();
 const wait=r.cleared&&!expeditionCrossing(hole)&&holdSerpentHole(s,hole)&&r.waiting;manualFlight();const cancel=!r.waiting;
 for(const role of ['kade','serpent1'])yardShip(role).pos=onda.pos.slice();const open=expeditionCrossing(hole);
 wing.health=247;wing.shield=27;yardCasualty(yardShip('serpent2'));finishExpeditionLeg();
 p.system=p.mission.system='Honshu';spawnLocal(false,{e:{kind:'hole'},previous:'New Tokyo',axis:[0,0,1]});enterFlight();
 const transfer=yardShip('serpent1').health===247&&yardShip('serpent1').shield===27&&!yardShip('serpent2');
 `);
 for(const k of ['initial','holdStation','separated','gateHold','gateRelease','distant','joined','channel','near','wait','cancel','open','transfer'])assert.ok(run(k),k);
});

test('the Heartwater approach follows Onda’s range, the physical scout and the original nine relay lines',()=>{
 const run=game(true);run(`
 p=newPilot('classic');Object.assign(p,{chapter:7,system:'Honshu',mission:{source:'story',index:7,step:2,system:'Honshu',yardRevision:2}});
 spawnLocal();enterFlight();const s=expeditionState(),r=s.heartwaterFlight,heron=yardShip('heron'),onda=yardShip('onda');
 const yard=laneRoutePort('Yukawa Shipyard'),basis=V.basis(yard.yaw,yard.pitch,yard.roll),b=berthFrame(yard);
 const physical=dist(V.add(yardWorksCenter(yard,basis),[196,8,8]),heron.pos)<.001&&dist(yardShip('yardScout').pos,yardScoutStation)<.001;
 const grid=heartwaterLanes.every(line=>line.rings.every(([x,z],i)=>dist(gridRing([line.from+' → '+line.to,i]).pos,[x,0,z])<.001));
 const worldScale=laneRoutePort('Honshu').r===49000&&dist(heronCradle,expeditionPortal('hole','New Tokyo').pos)>24000;
 const approachClear=!berthBodyContact(yard,(mesh,pos,rot,size)=>orientedMeshContact(mesh,pos,rot,size,b.exit,V.mul(b.axis,-1),dist(b.exit,b.inside)-.1));
 const screen=expeditionHostiles().filter(e=>e.yardScreen),first=screen[0],h=first.health,sh=first.shield;
 const hidden=screen.length===8&&screen.every(e=>e.cloak===1&&!sensorVisible(e)&&!isHostile(e)&&e.faction==='Rheinland Military');
 hurt(first,1000);const immune=h===first.health&&sh===first.shield;
 updateYardFlight(.1);r.heard.push('harbourOrder');flight.pos=heron.pos.slice();onda.pos=V.add(heron.pos,[8001,0,0]);
 updateYardFlight(.1);const playerAlone=r.marked&&!r.revealed;
 onda.pos=V.add(heron.pos,[7999,0,0]);updateYardFlight(.1);moveYardShip(first,1);
 const unveiled=r.revealed&&!r.weapons&&sensorVisible(first)&&!isHostile(first);
 onda.pos=V.add(heron.pos,[3001,0,0]);updateYardFlight(.1);const outside=!r.close;
 onda.pos=V.add(heron.pos,[2999,0,0]);updateYardFlight(.1);const inside=r.close;
 r.heard.push('veilGuns');updateYardFlight(.1);const armed=isHostile(first)&&expeditionHostiles().filter(e=>e.heartwaterPlatform).length===2&&yardObjective().yardWatch;
 `);for(const k of ['physical','grid','worldScale','approachClear','hidden','immune','playerAlone','unveiled','outside','inside','armed'])assert.ok(run(k),k);
});

test('the shipyard pressure clocks, six-guard withdrawal, boarding car and armed checkpoint survive either combat order',()=>{
 for(const guardsFirst of [false,true]){
  const run=game(true);run(`
  mountViewer=()=>{};const records=new Map();localStorage.getItem=k=>records.get(k)||null;localStorage.setItem=(k,v)=>records.set(k,v);
  p=newPilot('classic');Object.assign(p,{chapter:7,system:'Honshu',yardPromise:'roll',mission:{source:'story',index:7,step:2,n:0,system:'Honshu',yardRevision:2}});
  spawnLocal();enterFlight();let s=expeditionState(),r=s.heartwaterFlight;
  yardShip('onda').pos=V.add(heronCradle,[900,30,60]);r.heard.push('harbourOrder','veilGuns');updateYardFlight(.1);
  const clockOne=r.remaining>129&&r.remaining<=130;
  updateYardFlight(131);s=expeditionState();r=s.heartwaterFlight;
  const retried=r.weapons&&r.remaining===130&&!r.first&&!p.mission.yardWatchConfirmed&&expeditionHostiles().length===10;
  const clock=yardObjective();flight.pos=V.add(clock.pos,[0,0,140]);signalYardWatch(clock);
  function fightGuards(){for(let i=0;i<6;i++)hurt(yardShip('escort'+i),5000)}
  if(${guardsFirst})fightGuards();
  hurt(yardShip('battery1'),5000);updateYardFlight(2);const interrupted=r.first&&r.remaining==null;
  r.heard.push('one');updateYardFlight(.2);const secondClock=r.secondClock&&r.remaining>129;
  const reserve=r.remaining;save();startPilot('classic');s=expeditionState();r=s.heartwaterFlight;
  const resumed=r.remaining===reserve&&!yardShip('battery1')&&yardShip('battery0')&&p.mission.yardPatients.length===2;
  hurt(yardShip('battery0'),5000);updateYardFlight(.1);const board=s.phase==='board'&&r.remaining==null;
  if(!${guardsFirst})fightGuards();const guards=expeditionHostiles().filter(e=>e.yardScreen);
  const survivors=r.six&&guards.length===2&&guards.every(e=>!isHostile(e))&&p.kills===8;
  const departing=guards[0],pos=departing.pos.slice(),hp=departing.health;
  hurt(departing,5000);moveYardShip(departing,1);const escaped=departing.health===hp&&dist(pos,departing.pos)>0&&p.kills===8;
  r.heard.push('yardCarCall','free');updateYardFlight(yardBoardTime+.1);const release=s.phase==='release';
  `);for(const k of ['clockOne','retried','interrupted','secondClock','resumed','board','survivors','escaped','release'])assert.ok(run(k),k+' guardsFirst='+guardsFirst);
 }
});

test('Glass Heron clears the last siding, holds for four pursuers and crosses the hole with Kade and Onda',()=>{
 const run=game(true);run(`
 mountViewer=()=>{};const records=new Map();localStorage.getItem=k=>records.get(k)||null;localStorage.setItem=(k,v)=>records.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:7,system:'Honshu',mission:{source:'story',index:7,step:3,n:0,system:'Honshu',yardRevision:2}});
 spawnLocal();enterFlight();let s=expeditionState(),r=s.heronEscort,h=yardShip('heron'),onda=yardShip('onda'),hole=yardPortal();
 updateYardFlight(.1);const sailing=h.pos.slice();moveYardShip(h,.25);const leaves=dist(sailing,h.pos)>0&&r.calls.includes('heronGather');
 h.pos=V.add(heronSidingExit,[501,0,0]);updateYardFlight(.05);const outside=!r.siding;
 h.pos=V.add(heronSidingExit,[499,0,0]);onda.pos=V.add(hole.pos,[18001,0,0]);flight.pos=V.add(hole.pos,[8100,120,0]);updateYardFlight(.05);
 const turned=r.siding&&!r.contacts&&heronEscortObjective(s)===h;
 h.health=610;checkHeronDamage(s);checkHeronDamage(s);const hullCall=r.calls.filter(k=>k==='heronHalf').length===1;
 onda.pos=V.add(hole.pos,[17999,0,0]);updateYardFlight(.05);let guards=expeditionHostiles();
 const four=s.phase==='intercept'&&guards.length===4&&guards.every((e,i)=>e.heronPursuer&&e.faction==='Rheinland Military'&&Math.abs(dist(e.pos,flight.pos)-(2500-25*i))<.001);
 const anchor=h.pos.slice();h.vel=[0,0,0];moveYardShip(h,.5);const stopped=dist(h.pos,anchor)===0;
 guards[0].cloak=0;hurt(guards[0],5000);save();startPilot('classic');s=expeditionState();r=s.heronEscort;h=yardShip('heron');onda=yardShip('onda');hole=yardPortal();
 const resumed=expeditionHostiles().length===3&&h.health===610&&s.heartwaterCheckpoint.mission.expeditionState.lost.length===0;
 for(const fighter of expeditionHostiles()){fighter.cloak=0;hurt(fighter,5000)}
 onda.pos=V.add(hole.pos,[801,0,0]);updateYardFlight(.1);const rejoin=r.fought&&!r.atHole&&s.phase==='run';
 onda.pos=V.add(hole.pos,[799,0,0]);updateYardFlight(.1);r.heard.push('aftPermission');updateYardFlight(.1);
 flight.pos=hole.pos.slice();const waiting=r.cleared&&!expeditionCrossing(hole)&&holdHeronHole(s,hole)&&r.waiting;manualFlight();const canceled=!r.waiting;
 for(const role of ['onda','kade','heron'])yardShip(role).pos=V.add(hole.pos,[0,100,0]);const grouped=expeditionCrossing(hole);
 h.shield=17;finishExpeditionLeg();p.system='Chugoku';spawnLocal();enterFlight();
 const intact=yardShip('heron').health===610&&yardShip('heron').shield===17;
 `);for(const k of ['leaves','outside','turned','hullCall','four','stopped','resumed','rejoin','waiting','canceled','grouped','intact'])assert.ok(run(k),k);
});

test('Brass Spire has four charted holes, six batteries and a navigable receiving cut in the basalt',()=>{
 const run=game();const result=run(`(()=>{p.system='Chugoku';spawnLocal();enterFlight();
  const port=yardPort(),berth=berthFrame(port);
  const chart=spirePorts.every(([name,x,z])=>dist(laneRoutePort(name).pos,[x,0,z])<.001);
  const field=hazardZones[0],outside=expeditionPortal('hole','Honshu').pos;
  const cloud=environmentAt(outside),pocket=environmentAt(port.pos);
  flight.pos=outside.slice();updateSpireRocks();const stone=world.find(e=>e.spireStone),pos=stone.pos.slice(),id=stone.spireStone;
  flight.pos=V.add(outside,[9000,0,0]);updateSpireRocks();const unloaded=!world.some(e=>e.spireStone===id);
  flight.pos=outside.slice();updateSpireRocks();const returnRock=world.find(e=>e.spireStone===id);
  const repeats=!!returnRock&&dist(returnRock.pos,pos)===0;
  const axis=V.mul(berth.axis,-1),rock=Landmarks.spireRock(),basis=V.basis(port.yaw,port.pitch,port.roll);
  const interior=orientedMeshContact(rock,port.pos,basis,1,berth.mouth,axis);
  const wall=orientedMeshContact(rock,port.pos,basis,1,mountToWorld([75,0,-250],port.pos,basis,1),basis[2]);
  const noPlanet=!world.some(e=>e.kind==='planet'||e.kind==='lane');
  const six=world.filter(e=>e.spireBattery).length===6;
  const zones=field.r===100000&&cloud.sensorRange===1300&&pocket.sensorRange===10000&&!pocket.stellarDamage;
  observeContact(port,'Landing clearance');const entry=Object.values(p.notebook).find(e=>e.brassSpire);
  let rockRendered=false;const view=notebookModel(entry,{mesh:key=>{if(key==='brass-spire-rock')rockRendered=true}});view.extra();
  const fitted=p.ship;p.ship=U.ships.findIndex(h=>h.name==='Bale');
  const gateClear=!berthBodyContact(port,(mesh,at,b,size)=>sweepHullMesh(shipMesh(ship().model),berth.mouth,berth.inside,berth.basis,pilotHullScale,mesh,at,b,size));p.ship=fitted;
  const hardware=interior&&interior.distance>65&&wall&&wall.distance<155&&gateClear;
  p.brassSpireSurvey=0;spawnLocal();const legacy=!yardPort().brassSpire&&dist(yardPort().pos,[-6700,780,17800])<.001;
 return {chart,six,noPlanet,zones,unloaded,repeats,hardware,rockRendered,legacy};})()`);for(const [name,value] of Object.entries(result))assert.ok(value,name);
});

test('the Brass Spire watch releases the convoy on Kade’s fifth call and settles the account on landing',()=>{
 const run=game(true);const result=run(`(()=>{mountViewer=()=>{};const records=new Map();localStorage.getItem=k=>records.get(k)||null;localStorage.setItem=(k,v)=>records.set(k,v);
  p=newPilot('classic');Object.assign(p,{chapter:7,system:'Chugoku',mission:{source:'story',index:7,step:4,n:0,system:'Chugoku',yardRevision:2,
   yardPatients:[{name:'Masu',state:'aboard'},{name:'Iri',state:'lost'}],expeditionHull:{heron:615},serpentShields:{heron:67}}});
  spawnLocal(false,{e:{kind:'hole',portalIndex:0},previous:'Honshu',axis:[0,0,1]});enterFlight();
  let s=expeditionState(),r=s.spireArrival,ship=yardShip('heron'),watch=yardShip('patrol'),port=yardPort();
  const picket=dist(watch.pos,spirePicket)<.01&&world.filter(e=>e.spireBattery).every(e=>!isHostile(e));
  const start=ship.pos.slice();updateYardFlight(.05);moveYardShip(ship,.1);
  const stationary=!r.inbound&&dist(ship.pos,start)===0&&r.calls.join()===spireArrivalCalls.join();
  let i=0;while(!r.inbound&&i++<1200){updateYardFlight(.1);updateRadio(.1)}
  const ordered=r.heard.includes('spireCourse')&&!r.heard.includes('spireCase');moveYardShip(ship,.2);
  const moved=dist(start,ship.pos)>0;ship.pos=spireMooring.slice();moveYardShip(ship,.1);
  flight.pos=V.add(port.pos,[0,0,2001]);updateYardFlight(.2);const specific=!r.permit&&r.moored&&ship.health===615&&ship.shield===67;
  save();startPilot('classic');s=expeditionState();r=s.spireArrival;port=yardPort();ship=yardShip('heron');
  const reload=r.inbound&&!r.permit&&r.moored&&dist(ship.pos,spireMooring)<.01;
  flight.pos=V.add(port.pos,[0,0,1999]);updateYardFlight(.1);const cash=p.credits;
  const permitted=s.phase==='berth'&&yardObjective()===port&&dockingAllowed(port)&&!p.port&&!p.mission.spireSettlement;
  dockAt(port);const land=p.credits===cash+10000&&p.mission.spireSettlement&&p.mission.spireRecalled.includes('spireLand');
  save();startPilot('classic');dockAt(yardPort());paySpireArrival(p.mission);
  const packet=world.find(e=>e.spireFreighter);const boarded=packet&&packet.health===615&&packet.shield===67;
  for(let i=0;i<1700&&p.spireFreighter.link!==1;i++)updatePortDeparture(.1);
  const quay=p.spireFreighter.phase==='unloading'&&p.spireFreighter.link===1&&packet.thrust===0;
  const atQuay=packet.pos.slice();save();startPilot('classic');
  const persisted=dist(world.find(e=>e.spireFreighter).pos,atQuay)<.01&&p.spireFreighter.link===1;
  const cameraBefore=renderer.cam;stationPage('spireWindow-quay');const gallery=lastPortTab==='spireWindow-quay'&&renderer.cam!==cameraBefore;
  const once=p.credits===cash+10000&&p.rep['Blood Dragons']===65&&p.rep['Kusari State Police']===-80&&spireCommercialFactions.every(f=>p.rep[f]===-65);
  stationPage('yard');for(let j=0;j<40&&p.mission;j++){const key=yardLines('hold')[p.mission.yardLine||0];yardRoomAction(key==='choiceEnd'?'lend':'next')}
  const settled=p.chapter===8&&p.heronSecured&&p.yardRescued.join()==='Masu'&&p.credits===cash+11600&&p.rep['Blood Dragons']===65;
 return {picket,stationary,ordered,moved,specific,reload,permitted,land,boarded,quay,persisted,gallery,once,settled};})()`);for(const [name,value] of Object.entries(result))assert.ok(value,name);
});

test('Onda keeps the second offer at the bar across a reload and waits for independent earnings',()=>{
 const run=game(true);run(`mountViewer=()=>{};const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:8,rank:15,system:'Chugoku',port:'Kyoto Base',heronSecured:true,yardSlip:'copy'});beginStoryInterval();spawnLocal();stationPage('concourse');`);
 assert.equal(run('p.storyWork.target-pilotWorth()'),30000);
 run('p.credits+=29999;startMission("story",8)');assert.equal(run('archRoom()'),null);
 run("p.credits++;stationPage('arch');while(archLines('map')[p.archBookmark||0]!=='offer')archRoomAction('next');archRoomAction('later');save();startPilot('classic');stationPage('arch')");
 assert.equal(run('p.mission'),null);assert.equal(run('p.rank'),16);assert.match(run('ui.innerHTML'),/Sumi needed the table back/);
 run("archRoomAction('next');archRoomAction('next');archRoomAction('sign')");
 assert.equal(run("archLines('map')[p.mission.archLine]"),'ask');assert.equal(run('p.mission.archRevision'),2);
 run("while(archRoom())archRoomAction('next')");assert.equal(run('p.archDeferred'),undefined);assert.equal(run('expeditionLeg()'),'archDeparture');
});

test('Silent Arch departure records the flight orders at their own ranges and restores the pilot’s hold',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:8,system:'Chugoku',port:null,mission:{source:'story',index:8,system:'Chugoku',step:1,n:0,archRevision:2}});
 spawnLocal();enterFlight();AudioDeck.setVoice(false);let s=expeditionState(),r=s.archDeparture,onda=expeditionShip('onda'),hole=archPortal();
 const advance=()=>{if(radio)radio.time=0;updateArchDeparture(s)},range=n=>{flight.pos=V.add(hole.pos,[-n,0,0])};
 range(14001);advance();advance();`);
 assert.equal(run('r.marked&&!r.called'),true);assert.equal(run("!!expeditionShip('kade')"),false);
 run('range(13999);advance();range(3001);for(let i=0;i<9;i++)advance()');
 assert.equal(run('r.heard.join(",")'),'archPassage,archWhere,archPatrolChannel,archAnswerBack,archReason,archIsarNews,archPower,archFollow');assert.equal(run('!!r.near'),false);
 run('range(2999);advance();advance();advance();range(1001);advance()');
 assert.equal(run("r.heard.at(-1)"),'archQuietApproach');assert.equal(run('!!r.aperture'),false);
 run("range(999);advance();advance();advance();range(42);holdArchDeparture(hole);manualFlight()");
 assert.equal(run('!!r.waiting'),false);
 run("holdArchDeparture(hole);save();startPilot('classic');s=expeditionState();r=s.archDeparture;onda=expeditionShip('onda');hole=archPortal()");
 assert.equal(run('r.waiting'),true);assert.equal(run('r.heard.length'),10);assert.equal(run('archDepartureReady()'),false);
 run("hurt(onda,2000,2000,'pulse',false);onda.pos=V.add(hole.pos,[45,0,0]);updateArchDeparture(s);while(transit)updateTransit(.1)");
 assert.equal(run('p.system'),'Tohoku');assert.equal(run("expeditionShip('onda').health"),666);assert.equal(run("expeditionShip('onda').shield"),0);
});

test('Silent Arch has two charted passages, a working ore lift, radiation shelf and a 1.2 km fog limit',()=>{
 const run=game();run(`p=newPilot('free');p.system='Tohoku';p.port='Ryuku Base';spawnLocal();
 const port=laneRoutePort('Ryuku Base'),hole=expeditionPortal('hole','Chugoku'),east=expeditionPortal('hole','Hokkaido');
 const lift=t=>{let y;visitSilverSpire(port,{mesh:(key,fn,at)=>{if(key==='silver-ore-lift')y=at[1]}},V.basis(),t);return y};
 const intake=berthFrame(port),farField=V.add(silverFields[1].pos,[100,0,300]);`);
 assert.equal(run('world.filter(e=>e.kind==="planet"||e.kind==="lane").length'),0);assert.equal(run('world.filter(e=>e.archCrag).length'),9);
 assert.equal(run('hole.pos.join(",")'),'-59029,0,16706');assert.equal(run('east.pos.join(",")'),'-48041,1000,34322');
 assert.equal(run('world.filter(e=>e.silverSupply&&e.routeDestination===port.id).length'),2);
 assert.equal(run('world.filter(e=>e.spireBattery).length'),3);assert.equal(run('environmentAt(silverFields[0].pos).sensorRange'),1200);
 assert.equal(run('environmentAt(port.pos).density'),0);assert.ok(run('silverViewFog(port.pos,environmentAt(port.pos)).density')>0);assert.equal(run('environmentAt([-38282,1099,19725]).radiation'),20);
 assert.equal(run('environmentAt([-38282,1101,19725]).radiation'),0);assert.equal(run('environmentAt([8999,0,0]).stellarDamage'),10000);
 assert.ok(run('lift(10)-lift(0)')>15);assert.equal(run('hasFixedBerth(port)&&hasShutters(port)'),true);
 run("stationPage('silverWindow-lift');const t=worldClock;updatePortDeparture(.2);stationPage('silverWindow-cut')");assert.equal(run('lastPortTab'),'silverWindow-cut');assert.ok(run('worldClock-t')>.19);
 run('flight.pos=farField;updateSilverRocks();const stone=world.find(e=>e.silverCell);p.spireMined={[stone.spireStone]:true};flight.pos=port.pos;updateSilverRocks();flight.pos=farField;updateSilverRocks()');
 assert.equal(run('world.some(e=>e.spireStone===stone.spireStone)'),false);
 run("delete p.silentArchSurvey;p.port=null;p.loc={pos:[123,45,678]};spawnLocal(true)");
 assert.equal(run('flight.pos.join(",")'),'123,45,678');assert.equal(run('laneRoutePort("Ryuku Base").pos.join(",")'),'-8800,650,-9600');
});

test('each Silver Spire patrol waits for its own 2.5 km crossing, reveals at 1 km and withdraws at the lift',()=>{
 const run=game(true);run(`const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{system:'Tohoku',chapter:8,port:null,mission:{source:'story',index:8,step:2,n:0,system:'Tohoku',archRevision:2}});
 spawnLocal();enterFlight();let s=expeditionState(),r=s.silverFlight;
 const at=(pos,d)=>{flight.pos=V.add(pos,[0,d,0])};
 const tick=()=>{if(radio)radio.time=0;updateArchFlight(.1)};
 for(let i=0;i<4;i++){
  at(silverPatrolSites[i],2501);updateSilverPatrols(s,.1);if(r.patrols[i])throw Error('Early intercept');
  at(silverPatrolSites[i],2499);updateSilverPatrols(s,.1);
  const lead=expeditionShip('picket'+i+'-0');if(!lead||archActors('picket'+i+'-').length!==4||isHostile(lead)||sensorVisible(lead))throw Error('Hidden wing '+i);
  at(lead.pos,1001);updateSilverPatrols(s,.1);if(r.patrols[i].engaged)throw Error('Early reveal');
  at(lead.pos,999);updateSilverPatrols(s,.1);if(!isHostile(lead)||!sensorVisible(lead))throw Error('Missing reveal');
 }
 const damaged=expeditionShip('picket1-0');hurt(damaged,95,95,'pulse',false);const hp=damaged.health;save();startPilot('classic');s=expeditionState();r=s.silverFlight;
 const port=laneRoutePort('Ryuku Base');at(port.pos,9100);for(let i=0;i<15;i++)tick();`);
 assert.equal(run('r.marked&&!r.half'),true);assert.equal(run('expeditionShip("picket1-0").health'),run('hp'));
 assert.equal(run('expeditionShips().filter(e=>e.silverWing!=null).length'),7);
 run('at(port.pos,8999);tick();at(port.pos,4999);tick();at(port.pos,1501);tick()');
 assert.equal(run('r.half&&r.near&&!r.inside'),true);
 run('at(port.pos,1499);tick();const sampled=r.liftHeight;for(let i=0;i<12;i++)tick();save();startPilot("classic");s=expeditionState();r=s.silverFlight');
 assert.equal(run('r.joined&&r.inside'),true);assert.equal(run('archObjective()===archPort()'),true);assert.ok(run('r.liftHeight')>=run('sampled'));
 run('updateSilverPatrols(s,6);for(let i=0;i<6;i++)tick()');
 assert.equal(run('archActors("picket").length'),0);assert.equal(run('r.heard.length'),13);
 run('at(archPort().pos,14751);tick()');assert.equal(run('s.phase'),'approach');
 run('at(archPort().pos,14749);tick()');assert.equal(run('s.phase'),'patrol');assert.equal(run('archActors("advance").length'),7);
 assert.ok(Math.abs(run('dist(flight.pos,r.ambushAt)')-2500)<.001);
});

function silverInterceptTest(){
 const run=game(true);
 run(`const memory=new Map();localStorage.getItem=k=>memory.get(k)||null;localStorage.setItem=(k,v)=>memory.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',port:null,mission:{source:'story',index:8,step:2,n:0,system:'Tohoku',archRevision:2}});
 spawnLocal();enterFlight();let s=expeditionState(),r=s.silverFlight;
 const tick=(dt=.1)=>{if(radio)radio.time=0;updateArchFlight(dt)};
 const lift=laneRoutePort('Ryuku Base');flight.pos=V.add(lift.pos,[0,1100,0]);for(let i=0;i<22;i++)tick();
 const joinIntercept=()=>{flight.pos=V.add(archPort().pos,[-14749,0,0]);tick();expeditionShip('onda').pos=r.battle.hold.slice()};
 joinIntercept();
 const hit=(role,n=1,power=1)=>{for(let i=0;i<n;i++)hurt(expeditionShip(role),power,power,'pulse',false)};
 const restored=()=>{s=expeditionState();r=s.silverFlight};`);
 return run;
}
test('Onda recalls an absent pilot, cancels on rejoining, and restores the ore lift after the last call',()=>{
 const run=silverInterceptTest();
 assert.equal(run("archActors('advance').filter(e=>!archVictim(e)).length"),3);
 run("const away=d=>{flight.pos=V.add(expeditionShip('onda').pos,[0,d,0])};away(3001);tick();away(2499);tick();away(3001);tick();tick(29)");
 assert.equal(run('r.battle.warning'),1);assert.equal(run("r.calls.filter(k=>k==='silverRecall').length+r.heard.filter(k=>k==='silverRecall').length"),1);
 run('tick(1);save();startPilot("classic");restored();tick(29)');
 assert.equal(run('r.battle.warning'),2);run("tick(1);if(s.phase!=='patrol')throw Error('Aborted before radio');for(let i=0;i<10;i++){tick();restored()}");
 assert.equal(run('s.phase'),'approach');assert.equal(run('r.battle.losses'),0);assert.ok(run('dist(flight.pos,lift.pos)')<1500);
 run("joinIntercept();away(3001);tick();flight.pos=V.add(archPort().pos,[-8499,0,0]);tick();flight.pos=V.add(archPort().pos,[-7499,0,0]);tick()");
 assert.equal(run('r.battle.warning'),3);
});
test('real wing casualties call four reserves, carry weapon hits through saves, and end scripted losses at five',()=>{
 const run=silverInterceptTest();
 run("hit('first1');hit('relief1',4);save();startPilot('classic');restored();hit('relief1');");
 assert.equal(run('r.battle.losses'),2);assert.equal(run("archActors('reserve').length"),0);
 run("for(const e of archActors('advance'))hurt(e,9999,9999,'pulse',false);tick()");
 assert.equal(run('s.phase'),'ridge');assert.equal(run("archActors('reserve').length"),4);
 assert.equal(run("getE(flight.auto)===expeditionShip('onda')"),true);
 run("hit('lift0',5);hit('lift1',5);tick();hit('lift2',5);hit('lift3',8);tick();save();startPilot('classic');restored();");
 assert.equal(run('r.battle.losses'),5);assert.equal(run("archActors('reserve').length"),4);assert.equal(run("!!expeditionShip('lift3')"),true);
 run("for(let i=0;i<22;i++)tick()");
 assert.equal(run("r.heard.filter(k=>silverLossCalls.flat().includes(k)).join(',')"),run("silverLossCalls.flat().join(',')"));
 run("const fort=archPort();expeditionShip('onda').pos=V.add(fort.pos,[-11749,0,0]);flight.pos=V.add(fort.pos,[-6251,0,0]);tick();");
 assert.equal(run('r.battle.sighted'),true);assert.equal(run('s.phase'),'ridge');run("flight.pos=V.add(fort.pos,[-6249,0,0]);tick();");
 assert.equal(run('s.phase'),'siege');run("hit('first0',1,9999);for(let i=0;i<6;i++)tick();hit('first0',1,9999)");
 assert.equal(run("!!expeditionShip('first0')"),false);
});
test('delivering the Folio at Brass Spire pays once and updates the 23 named factions',()=>{
 const run=game(true);run(`const memory=new Map();localStorage.getItem=k=>memory.get(k)||null;localStorage.setItem=(k,v)=>memory.set(k,v);mountViewer=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:8,system:'Chugoku',port:'Kyoto Base',ondaFell:true,archFolio:true,mission:{source:'story',index:8,step:6,n:0,system:'Chugoku',archRevision:2}});
 spawnLocal();stationPage('arch');const initial=p.credits;
 for(let i=0;i<30&&archRoom()==='home';i++){const key=archLines('home')[p.mission.archLine||0];archRoomAction(key==='choose'?'hearing':'next')}
 save();startPilot('classic');`);
 assert.equal(run('p.chapter'),9);assert.equal(run('p.credits-initial'),10000);assert.equal(run('p.folioCustody'),'Kade');
 assert.equal(run("p.rep['Kusari Naval Forces']"),-80);assert.equal(run("p.rep['Blood Dragons']"),65);assert.equal(run('spireCommercialFactions.filter(f=>p.rep[f]===-65).length'),17);
});

test('the governor’s roof, open service bore, receiving lock and watch windows share the surveyed rock',()=>{
 const run=game();
 run(`p=newPilot('free');p.system='Tohoku';p.port="Takase's Arch";spawnLocal();
 const retreat=archPort(),lock=berthFrame(retreat),basis=V.basis(retreat.yaw,retreat.pitch,retreat.roll);
 const at=point=>cedarLocalPoint(retreat,point,basis);const shaft=[0,-650,archBoreZ],base=at(shaft),up=basis[1];
 stationPage('cedarWindow-terrace');const patio=renderer.cam.eye.slice();stationPage('cedarWindow-roof');const turret=renderer.cam.eye.slice();`);
 assert.equal(run('lock.mouth.join(",")'),'-38037,2849,20609');
 assert.equal(run("inInteractionRange(retreat,retreat.pos)"),false);assert.equal(run('inInteractionRange(retreat,lock.exit)'),true);
 assert.ok(run('dist(patio,turret)')>80);assert.equal(run('hasShutters(retreat)&&hasFixedBerth(retreat)'),true);
 assert.equal(run('berthSurface(retreat,base,up,500*cedarRockScale)'),null);
 assert.ok(run('berthSurface(retreat,at([200,-650,archBoreZ]),up,600*cedarRockScale)?.distance')>25);
 run(`enterFlight();p.ship=U.ships.findIndex(h=>h.name==='Bale');flight.pos=lock.exit.slice();flight.vel=[0,0,0];flight.direction=lookAt(lock.exit,lock.inside).basis;
 reserveShutters(retreat,30);worldClock+=2;const route=dockingRoute(retreat,flight);let previous=flight.pos.slice(),obstruction=null;
 for(let i=1;i<=80&&!obstruction;i++){let next=dockingRoutePose(route,route.duration*i/80).pos;
 if(dist(previous,next)>.001)obstruction=berthPilotContact(retreat,previous,next,dist(previous,next),fittedPilotSweep(previous,next));previous=next}`);
 assert.equal(run('obstruction'),null);assert.ok(run('dist(previous,lock.inside)')<.01);assert.ok(run('route.duration')<12);
 run("delete p.retreatSurvey;spawnLocal(true)");assert.equal(run('hasFixedBerth(archPort())'),false);
});
test('the governor’s defenders hold their posts and replenish each reserve flight separately until landing',()=>{
 const run=silverInterceptTest();
 assert.equal(run("expeditionShips().filter(e=>e.cedarDefense).length"),11);assert.equal(run("archActors('feed').length"),4);
 assert.equal(run("expeditionShip('feed1').pos.join(',')"),'-37885,2782,20240');
 run("const watch=expeditionShip('galleryGuard0'),before=watch.pos.slice();moveArchShip(watch,10);");
 assert.equal(run('dist(watch.pos,before)'),0);
 run("for(const e of archActors('advance'))hurt(e,9999,9999,'pulse',false);tick();expeditionShip('onda').pos=V.add(archPort().pos,[-11000,0,0]);flight.pos=V.add(archPort().pos,[-6240,0,0]);tick();");
 assert.equal(run("archActors('galleryWing').length"),0);
 run("for(let i=0;i<12;i++)tick();let b=r.battle;const first=b.screens[0];");
 assert.ok(Math.abs(run('dist(flight.pos,first.pos)')-2600)<.001);
 assert.equal(run("archActors('galleryWing0/').filter(e=>e.model===12).length"),3);assert.equal(run("archActors('galleryWing1/').length"),0);
 run("for(let i=0;i<3;i++)hurt(expeditionShip('galleryGuard'+i),9999,9999,'pulse',false);tick();");
 assert.equal(run("archActors('galleryWing1/').length"),0);
 run("hurt(expeditionShip('galleryGuard3'),9999,9999,'pulse',false);tick();for(const e of archActors('galleryWing0/'))hurt(e,9999,9999,'pulse',false);tick();save();startPilot('classic');restored();b=r.battle;");
 assert.equal(run('b.screens[0].wave'),2);assert.equal(run('b.screens[1].wave'),1);assert.equal(run("archActors('galleryWing1/').filter(e=>e.model===12).length"),1);
 assert.equal(run("archActors('galleryGuard').length"),0);assert.equal(run("archActors('galleryWing').length"),8);
 run("for(const e of archActors('feed'))hurt(e,9999,9999,'pulse',false);tick();tick(25);");
 assert.equal(run('s.phase'),'berth');assert.equal(run("r.calls.includes('retreatWait')"),true);
 run("maneuver('dock',archPort());const wing=archActors('galleryWing0/');for(const e of wing)hurt(e,9999,9999,'pulse',false);tick();");
 assert.equal(run('b.landing'),true);assert.equal(run("archActors('galleryWing0/').length"),0);assert.equal(run("isHostile(expeditionShip('capital'))"),false);
});

test('Onda’s valve, the museum door and the escape deck retain both choices through a pilot reload',()=>{
 for(const choice of ['photograph','remember']){
  const run=game(true);
  run(`const memory=new Map();localStorage.getItem=k=>memory.get(k)||null;localStorage.setItem=(k,v)=>memory.set(k,v);
  p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',port:"Takase's Arch",mission:{source:'story',index:8,step:3,n:0,system:'Tohoku',archRevision:2,cedarVisit:{location:'corridor'}}});
  spawnLocal();stationPage('arch');
  const cue=()=>archLines('chamber')[p.mission.archLine||0],to=key=>{for(let i=0;i<30&&cue()!==key;i++)archRoomAction('next');if(cue()!==key)throw Error('Did not reach '+key)};
  to('cedarMark');archRoomAction('next');save();startPilot('classic');`);
  assert.equal(run('cue()'),'cedarMark');assert.match(run('ui.innerHTML'),/Photograph the service tag/);
  run(`archRoomAction('${choice}');archRoomAction('next');archRoomAction('galleryDoor');save();startPilot('classic');`);
  assert.equal(run('p.mission.cedarVisit.location'),'museum');assert.equal(run('cue()'),'glass');
  run("to('take');archRoomAction('next');to('shut');archRoomAction('next')");
  assert.equal(run('cue()'),'shut');assert.equal(run('p.folioCustody'),'Rook');
  run("archRoomAction('backLift');to('cedarRestraint');save();startPilot('classic');");
  assert.equal(run('p.mission.cedarVisit.location'),'deck');assert.match(run('ui.innerHTML'),/Latch the Folio and launch/);
  assert.equal(run('archLines("home").includes("cedarPrint")'),choice==='photograph');
  assert.match(run('notebookNote(archPort())'),choice==='photograph'?/photograph/:/remember/);
  run("archRoomAction('release');finishApproach();");
  assert.equal(run('mode'),'flight');assert.equal(run('p.ondaFell'),true);assert.equal(run('expeditionLeg()'),'archEscape');
 }
});

test('the western rescue waits for the right transmission, real rendezvous and every surviving ship',()=>{
 const run=game(true);
 run(`const mem=new Map();localStorage.getItem=k=>mem.get(k)||null;localStorage.setItem=(k,v)=>mem.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',ondaFell:true,archFolio:true,folioCustody:'Rook',mission:{source:'story',index:8,step:4,n:0,system:'Tohoku',archRevision:2,cedarVisit:{location:'deck'}}});
 spawnLocal();enterFlight();const refresh=()=>{s=expeditionState();r=s.cedarEscort;hole=archPortal()};
 let s,r,hole;refresh();flight.pos=cedarRoofFlight.slice();flight.direction=V.basis(.67,-.1,.3);
 const tick=()=>{if(radio)radio.time=0;updateArchFlight(.1)};
 const hear=key=>{for(let i=0;i<60&&!r.heard.includes(key);i++)tick();if(!r.heard.includes(key))throw Error('Missing '+key)};
 tick();hear('slipAway');flight.pos=V.add(hole.pos,[17001,0,0]);tick();`);
 assert.equal(run('expeditionShips().length'),4);assert.equal(run('s.phase'),'west');
 run('flight.pos=V.add(hole.pos,[16999,0,0]);tick();');
 assert.equal(run("archActors('directorate').length"),6);assert.equal(run("archActors('directorate').filter(e=>e.gunboat).length"),2);
 assert.ok(Math.abs(run('dist(flight.pos,r.meeting.kade)')-8300)<.01);
 assert.ok(run('r.meeting.groups.every(at=>Math.abs(dist(flight.pos,at)-8400)<.01)'));
 run("const k=expeditionShip('kade');flight.pos=k.pos.slice();tick();");
 assert.equal(run('s.phase'),'contact');
 run("flight.pos=V.add(k.pos,[2501,0,0]);hear('cedarMyLight');tick()");
 assert.equal(run('s.phase'),'rendezvous');
 run("flight.pos=V.add(k.pos,[2499,0,0]);tick();hurt(k,1e5,1e5,'laser',false);");
 assert.equal(run('s.phase'),'rescue');assert.equal(run('k.health'),run('k.maxHealth*.9'));
 run("hurt(expeditionShip('cedarWing2'),1e5,1e5,'laser',false);for(const e of archActors('directorate'))hurt(e,1e5,1e5,'laser',false);tick();const still=expeditionShip('kadeWing2');still.shield=7;still.health=102;save();startPilot('classic');refresh();");
 assert.equal(run('s.phase'),'regroup');assert.equal(run("!!expeditionShip('cedarWing2')"),false);
 run("hear('ranks');flight.pos=hole.pos.slice();const hasumi=expeditionShip('hasumi');hasumi.pos=V.add([-59027,0,16706],[1001,0,0]);tick();");
 assert.equal(run("r.calls.includes('cedarCrossNow')"),false);
 run("for(const e of expeditionShips().filter(e=>e.cedarPilot))e.pos=hole.pos.slice();expeditionShip('kadeWing2').pos=V.add(hole.pos,[1300,0,0]);hear('cedarCrossNow');tick();maneuver('dock',hole);");
 assert.equal(run('s.phase'),'open');assert.equal(run('!!transit'),false);assert.equal(run('r.waiting'),true);
 run("manualFlight();tick();");assert.equal(run('!!r.waiting'),false);
 run("maneuver('dock',hole);expeditionShip('kadeWing2').pos=V.add(hole.pos,[350,0,0]);tick();while(transit)updateTransit(.1);refresh();");
 assert.equal(run('s.leg'),'archReturn');assert.equal(run("expeditionShips().filter(e=>e.cedarPilot).length"),6);assert.equal(run("!!expeditionShip('cedarWing2')"),false);
 assert.equal(run("expeditionShip('kadeWing2').health"),102);assert.equal(run("expeditionShip('kadeWing2').shield"),7);
 run("flight.pos=V.add(yardPort().pos,[2501,0,0]);hear('isar');tick();");assert.equal(run('r.tracks'),undefined);
 run("flight.pos=V.add(yardPort().pos,[2499,0,0]);tick();");
 assert.equal(run('r.tracks.join()'),'0,0');
 run("const chiefs=[expeditionShip('hasumi'),expeditionShip('kade')];for(let i=0;i<4;i++)for(const [wing,chief] of chiefs.entries()){chief.pos=cedarPatrolTracks[wing][r.tracks[wing]].slice();moveArchShip(chief,.1)}");
 assert.equal(run('r.tracks.join()'),'0,0');assert.equal(run('Math.round(V.len(chiefs[0].vel))'),40);
 run("hear('cedarRequest');tick();");assert.equal(run('!!archBerth()'),false);
 run("hear('received');tick();");assert.equal(run('archBerth()===yardPort()'),true);
});
test('destruction during the Folio escape restores the cleared gallery launch and inventory',()=>{
 const run=game(true);run(`const mem=new Map();localStorage.getItem=k=>mem.get(k)||null;localStorage.setItem=(k,v)=>mem.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',ondaFell:true,cedarTagPhoto:true,cedarTagChoice:'photograph',archFolio:true,folioCustody:'Rook',bots:4,mission:{source:'story',index:8,step:4,n:0,system:'Tohoku',archRevision:2,cedarVisit:{location:'deck'}}});
 spawnLocal();enterFlight();flight.pos=berthFrame(archPort()).exit.slice();updateArchFlight(.1);
 p.bots=1;p.hull=4;hurt(expeditionShip('cedarWing2'),1e5,1e5,'laser',false);respawn();`);
 assert.equal(run('p.bots'),4);assert.equal(run('p.folioCustody'),'Rook');assert.equal(run('p.cedarTagPhoto'),true);
 assert.equal(run("!!expeditionShip('cedarWing2')"),true);assert.equal(run('expeditionShips().length'),4);
 assert.equal(run('dist(flight.pos,berthFrame(archPort()).exit)'),0);
});

test('Veil pilots use eight distinct passage mouths and thirteen lane relays between two stars',()=>{
 const run=game();run("p.system='Sigma-13';spawnLocal();enterFlight()");
 assert.ok(run("chartedVeil()&&world.every(e=>e.kind!=='planet')&&world.filter(e=>e.kind==='station').length===3"));
 assert.equal(run("world.filter(e=>e.destination).length"),8);
 assert.ok(run("veilPorts.every(([name,x,z,yaw,y=0])=>dist(laneRoutePort(name).pos,[x,y,z])===0&&Math.abs(laneRoutePort(name).yaw-yaw*Math.PI/180)<1e-8)"));
 assert.equal(run("world.filter(e=>e.kind==='lane').length"),13);
 assert.ok(run("veilLanes.every(l=>l.rings.every(([x,z],i)=>world.some(e=>e.laneRoute===l.from+' → '+l.to&&e.gridIndex===i&&dist(e.pos,[x,0,z])===0)))"));
 assert.ok(run("!environmentAt(flight.pos).stellarDamage&&veilSuns.every(s=>environmentAt(s.lethalCenter).stellarDamage===10000&&!environmentAt(V.add(s.lethalCenter,[s.lethalRadius+1,0,0])).stellarDamage)"));
 assert.equal(run('environmentAt(veilBattle).sensorRange'),8000);
 assert.equal(run('environmentAt([-35000,0,-25000]).sensorRange'),1600);
 assert.equal(run('environmentAt(veilGrave).radiation'),.2);
 run("delete p.veilSurvey;p.loc={pos:[40,50,60]};spawnLocal(true)");
 assert.ok(run("!chartedVeil()&&world.some(e=>e.kind==='planet')&&flight.pos.join(',')==='40,50,60'"));
 run("p.loc=null;p.port='Yanagi Depot';spawnLocal(true)");assert.ok(run("chartedVeil()"));
 run("delete p.veilSurvey;p.port=sys().planet;spawnLocal(true)");assert.ok(run("!chartedVeil()&&world.some(e=>e.name===p.port)"));
});

test('the Veil gas yards rotate real intakes and offer six paired prototypes amid eleven fighters',()=>{
 const run=game(true);run("p.system='Sigma-13';spawnLocal();enterFlight();const pump=world.find(e=>e.veilPart==='pump'),parts=[];");
 assert.equal(run("world.filter(e=>e.veilPart==='pump').length"),11);
 assert.equal(run("world.filter(e=>e.kind==='kesselWreck').length"),28);
 assert.equal(run("world.filter(e=>e.veilFighter).length"),11);
 assert.equal(run("world.filter(e=>e.veilFighter&&!e.salvaged).length"),6);
 run("for(const t of [0,1])visitVeilSolid(pump,(k,m,at,b,s)=>parts.push({k,m,at,b,s}),t);observeContact(pump,'Survey');");
 assert.ok(run('parts[0].m===parts[2].m&&parts[1].m===parts[3].m&&V.dot(parts[1].b[0],parts[3].b[0])<.8'));
 assert.ok(run("Object.values(p.notebook).some(n=>n.veilPart==='pump')"));
 assert.ok(run("strikeContact(pump,(m,at,b,size)=>orientedMeshContact(m,at,b,size,mountToWorld([12,0,-60],pump.pos,V.basis(pump.yaw),1),V.basis(pump.yaw)[2],80))"));
 run("const f=world.find(e=>e.entry==='Sigma-13/Old Imperial wreck'),gunSlot=U.guns.findIndex(g=>g.name===f.loot),mines=p.mines;flight.pos=V.add(f.pos,[0,20,0]);focusId=f.id;collect(true);");
 assert.ok(run("p.discovered[f.entry]&&inventoryCounts()[gunSlot]===2&&p.mines===mines&&roundsAboard(cartridges.get('mine/mooring'))===20"));
 run("save();p=JSON.parse(JSON.stringify(p));spawnLocal(true);const again=world.find(e=>e.entry===f.entry);searchWreck(again);");
 assert.ok(run("again.salvaged&&inventoryCounts()[gunSlot]===2&&p.mines===mines&&roundsAboard(cartridges.get('mine/mooring'))===20"));
 run("const lighter=world.find(e=>e.name==='Lost freight lighter');searchWreck(lighter)");
 assert.ok(run("p.wreckCargo[lighter.entry]===50-holdSize()&&!lighter.salvaged"));
});

test('Veil oxygen clusters are local to the three pockets and burned condensate stays clear after reload',()=>{
 const run=game();run("p.system='Sigma-13';spawnLocal();enterFlight();flight.pos=[9309,0,17064];updateVeilOxygen();const gas=nearest(world.filter(e=>e.oxygenKey));");
 assert.ok(run("gas&&dist(gas.pos,flight.pos)<300"));
 run("const start=p.shield;flight.pos=V.add(gas.pos,[0,0,gas.trigger/2]);updateEnvironment(.05)");
 assert.ok(run("p.veilBurned[gas.oxygenKey]&&gas.dead&&p.shield<start"));
 run("p.loc={pos:flight.pos.slice()};p=JSON.parse(JSON.stringify(p));spawnLocal(true)");
 assert.ok(run("!world.some(e=>e.oxygenKey===gas.oxygenKey)&&world.some(e=>e.oxygenKey)"));
 run("flight.pos=veilClearing.slice();updateVeilOxygen()");assert.ok(run("world.every(e=>!e.oxygenKey)"));
});

test('a fitted ship and its shots can pass through an open cruiser frame and hit its ribs',()=>{
 const run=game();run(`p.system='Sigma-13';spawnLocal();enterFlight();const frame=world.find(e=>e.veilPart==='cruiser spine');
 world=[frame];frame.pos=[0,0,0];frame.yaw=frame.pitch=frame.roll=0;flight.direction=V.basis();flight.yaw=flight.pitch=flight.roll=0;
 const arc=x=>weaponRayContact([x,0,-65],[0,0,1],frame,130);
 const pass=x=>{flight.pos=[x,0,65];flight.vel=[0,0,130];sweepFlightSolids([x,0,-65],flight.pos,.05);return flight.pos[2]};`);
 assert.equal(run('arc(0)'),null);assert.ok(run('arc(15)'));
 assert.equal(run('pass(0)'),65);assert.ok(run('pass(15)<0'));
});

function freshVeilFleet(run){
 run(`p=newPilot('classic');p.chapter=9;p.system='Sigma-13';
 p.mission={source:'story',index:9,kesselRevision:2,step:2,n:0,system:p.system,veilCrossing:{serpent0:{health:310,shield:23}}};
 spawnLocal();enterFlight();const s=expeditionState(),v=s.veilFleet,lead=expeditionShip('hasumi'),scout=expeditionShip('serpent0'),hole=kesselPortal();
 flight.pos=V.add(laneRoutePort('hole:Chugoku').pos,[0,0,130]);updateKesselFlight(.05);`);
}

test('the Veil division waits on station, releases its cruisers after each escort loss and calls both reserve formations separately',()=>{
 const run=game();freshVeilFleet(run);
 assert.equal(run("expeditionShips().filter(e=>e.veilPicket!=null).length"),14);
 assert.equal(run("expeditionShips().filter(e=>e.veilFlagship).length"),2);assert.equal(run("scout.health"),310);
 run("flight.pos=V.add(veilBattle,[4499,0,0]);updateKesselFlight(.1)");
 assert.ok(run("v.sighted&&!v.engaged&&v.calls.includes('veilStrike')"));
 run("lead.pos=flight.pos.slice();v.heard.push('veilStrike');updateKesselFlight(.05);for(let i=0;i<110;i++)updateKesselFlight(1)");
 assert.ok(run("v.engaged&&!v.recalled&&!v.reserves.some(Boolean)"));
 run("const cruiser=expeditionShip('line3'),at=cruiser.pos.slice();hurt(expeditionShip('picket0'),1e5);updateKesselFlight(.05);moveVeilBattleShip(cruiser,s,1)");
 assert.ok(run("v.screenLosses===1&&dist(cruiser.pos,at)<.001"));
 run("hurt(expeditionShip('picket1'),1e5);updateKesselFlight(.05);hurt(expeditionShip('line0'),1e6);updateKesselFlight(.05);");
 assert.ok(run("v.reserves[0]&&!v.reserves[1]&&expeditionShips().filter(e=>e.veilPicket===0).length===7&&!v.recalled"));
 run("hurt(expeditionShip('line1'),1e6);updateKesselFlight(.05);");
 assert.ok(run("v.reserves.every(Boolean)&&expeditionShips().filter(e=>e.veilPicket===1).length===7"));
 run("for(let i=0;i<7;i++)updateKesselFlight(1);scout.health=300;snapshotExpedition();p=JSON.parse(JSON.stringify(p));spawnLocal(true)");
 assert.ok(run("expeditionState().veilFleet.recalled&&expeditionShip('serpent0').health===300&&!expeditionShip('line1')"));
 assert.equal(run("expeditionShips().filter(e=>typeof e.veilPicket==='number').length"),14);
});

test('all eight screen losses or all four cruisers can open a retreat without destroying a flagship',()=>{
 for(const cruisers of [false,true]){
  const run=game();freshVeilFleet(run);run("v.engaged=true;s.phase='screen';flight.pos=lead.pos.slice();");
  run(cruisers?"for(let i=2;i<6;i++)hurt(expeditionShip('line'+i),1e6)":"for(let i=0;i<8;i++)hurt(expeditionShip('picket'+i),1e5)");
  run("updateKesselFlight(5.99)");assert.equal(run("!!v.recalled"),false);
  run("updateKesselFlight(.02)");assert.ok(run("v.recalled&&expeditionShip('line0')&&expeditionShip('line1')"));
  assert.equal(run('v.reserves[0]'),!cruisers);assert.equal(run('v.reserves[1]'),cruisers);
 }
});

test('the Veil breakaway keeps its 6 km formation limit, two border distances and solo departure window',()=>{
 const run=game(true);freshVeilFleet(run);
 run("v.engaged=true;flight.pos=V.add(lead.pos,[6001,0,0]);updateKesselFlight(.1)");
 assert.equal(run("mode"),'dead');assert.equal(run("v.failed"),'separated');assert.ok(run("s.veilBattleCheckpoint"));
 run("respawn();const s2=expeditionState(),r=s2.veilFleet,far=kesselPortal();r.recalled=true;r.engaged=true;s2.phase='withdraw';flight.pos=V.add(far.pos,[6501,0,0]);r.heard.push('grave');updateKesselFlight(.05);");
 assert.equal(run("!!r.repaired"),false);
 run("flight.pos=V.add(far.pos,[6499,0,0]);updateKesselFlight(.05);");assert.ok(run("r.repaired"));
 run("flight.pos=V.add(far.pos,[1699,0,0]);updateKesselFlight(.05);");assert.ok(run("r.atHole&&!r.turnHome"));
 run("r.heard.push('border');updateKesselFlight(.05);");assert.ok(run("expeditionCrossing(far)&&r.turnHome"));
 run("r.windowAge=59.5;updateKesselFlight(.5);r.windowAge=124.5;updateKesselFlight(.5)");
 assert.ok(run("r.calls.includes('veilLastWindow')&&r.calls.includes('veilClosed')"));
 run("r.heard.push('veilClosed');updateKesselFlight(.05)");assert.equal(run("r.failed"),'closed');
});

test('the two Veil battleships have individual plating and carry their flight hull into the notebook',()=>{
 const run=game(true);freshVeilFleet(run);
 run("const flags=expeditionShips().filter(e=>e.veilFlagship),[first,second]=flags.map(vesselHullMesh);flags.forEach(e=>observeContact(e,'Survey'));");
 assert.ok(run("first!==second&&first.c.some((v,i)=>v!==second.c[i])"));
 assert.ok(run("flags.every(e=>{const book=Object.values(p.notebook).find(n=>n.name===e.name);const view=notebookModel(book,{});return view.mesh===vesselHullMesh(e)&&view.mode===18})"));
 assert.ok(run("first.e.filter(v=>v>.55).length>500&&Math.abs((contactTree(first).hi[2]-contactTree(first).lo[2])*flags[0].scale-490)<20"));
 run("snapshotExpedition();p=JSON.parse(JSON.stringify(p));spawnLocal(true)");
 assert.ok(run("expeditionShips().filter(e=>e.veilFlagship).every(e=>vesselHullMesh(e)===(e.name===flags[0].name?first:second))"));
});

test('every dock has a repeatable interior fitted to its physical setting',()=>{
 const run=game();
 const result=JSON.parse(run(`JSON.stringify((()=>{
  const interiors=new Set(),names=new Set(),frames=new Set();
  let worlds=0,ships=0;
  for(const system of systems){
   p.system=system.name;p.mission=null;p.port=null;spawnLocal();
   for(const port of world.filter(e=>['station','planet'].includes(e.kind)&&!e.gasGiant&&!e.uninhabited)){
    const record=(system.ports||[]).find(e=>e.name===port.name);
    const plan=portVistaPlan(system,port,record),camera=portApronCamera(port,plan);
    if(JSON.stringify(plan)!==JSON.stringify(portVistaPlan(system,port,record)))throw Error(port.name+' changed between visits');
    if(!SIRIUS_ART[plan.plate]||plan.horizon&&!SIRIUS_ART[plan.horizon])throw Error(port.name+' has missing artwork');
    if(!camera.eye.concat(camera.basis.flat()).every(Number.isFinite))throw Error(port.name+' has no valid view');
    if(port.kind==='planet'){
     worlds++;if(!plan.horizon||plan.structure!=='surface')throw Error(port.name+' has no surface');
    }else{
     const dock=berthFrame(port);
     if(plan.horizon||camera.interiorPort!==port||dist(camera.eye,dock.inside)>1e-6||V.dot(camera.basis[2],dock.axis)<.70)throw Error(port.name+' is viewed from outside');
     if(plan.structure!=='asteroid'&&plan.frame==='rock')throw Error(port.name+' has an unsupported rock face');
     if(port.name.startsWith('Battleship ')){
      ships++;if(plan.structure!=='ship'||!['race','naval'].includes(plan.frame)||!port.carrier||!hasFixedBerth(port)||![36,37].includes(port.model))throw Error(port.name+' is missing its ship hull or receiving lock');
     }
    }
    names.add(system.name+'/'+port.name);frames.add(plan.frame);
    interiors.add(JSON.stringify([plan.plate,plan.frameScale,plan.frameX,plan.pan,plan.face,plan.berthNumber]));
   }
  }
  return {locations:names.size,unique:interiors.size,worlds,ships,frames:[...frames]};
 })())`));
 assert.equal(result.unique,result.locations);assert.ok(result.locations>=190&&result.worlds>25&&result.ships>=12);
 assert.ok(['naval','race','rock','lab','trade','surface'].every(frame=>result.frames.includes(frame)));
});

test('a hangar aperture omits its host while independent contacts and the flight exterior remain visible',()=>{
 const run=game();
 const views=JSON.parse(run(`JSON.stringify((()=>{
  p.system='Dublin';p.port='Battleship Wager';spawnLocal();mode='station';
  const port=laneRoutePort(p.port),cam=portApronCamera(port,portVistaPlan(sys(),port));
  let seen=[];const original=drawContact;drawContact=e=>seen.push(e.id);
  renderWorld(cam,true);const inside=seen.includes(port.id),contacts=seen.length;
  seen=[];renderWorld(lookAt(berthFrame(port).exit,port.pos),true);drawContact=original;
  return {inside,contacts,exterior:seen.includes(port.id)};
 })())`));
 assert.equal(views.inside,false);assert.ok(views.contacts>1);assert.equal(views.exterior,true);
});

test('landing gear touches each hull and fitted ship footprints fit the photographed floors',()=>{
 const run=game();
 assert.equal(run(`(()=>{
  const aspects=[390/844,16/10,21/9],ports=Object.keys(hangarDecks);
  for(const [i,s] of U.ships.entries()){
   p.ship=i;const hull=shipMesh(s.model),sockets=parkedGearSockets(hull);
   if(sockets.length!==3)throw Error(s.name+' lacks three landing supports');
   for(const socket of sockets){
    const local=V.mul(socket,1/pilotHullScale);
    if(!meshContact(hull,V.sub(local,[0,.035,0]),[0,1,0],.036))throw Error(s.name+' has a detached strut');
   }
   for(const [j,aspect] of aspects.entries()){
    const plan={...portVistaPlan(sys(),world[0]),frame:ports[(i+j)%ports.length],mirror:!!(i%2)};
    const layout=parkedLayout({plan},aspect);
    if(!layout)throw Error(s.name+' cannot fit '+plan.frame+' at '+aspect);
    const {cam,pad,floor,envelope}=layout,ly=Math.tan(cam.fov/2);
    for(const x of [envelope.lo[0],envelope.hi[0]])for(const z of [envelope.lo[2],envelope.hi[2]]){
     const screen=SpaceRenderer.prototype.project.call({cam,lens:[ly*aspect,ly]},V.add(floor,[x,0,z]));
     if(screen.x<pad.left||screen.x>pad.right||screen.y<pad.back||screen.y>pad.front)throw Error(s.name+' crosses a fixed prop');
    }
   }
  }
  return true;
 })()`),true);
});

test('Eisenmark has eight surveyed lines, a separate landing ring and a safe entry outside the primary',()=>{
 const run=game();run("p.system='New Berlin';spawnLocal();const capital=laneRoutePort('New Berlin'),ring=eisenmarkInboundRelay()");
 assert.equal(run("world.filter(e=>e.kind==='lane').length"),66);
 assert.equal(run("new Set(world.filter(e=>e.kind==='lane').map(e=>e.laneRoute)).size"),8);
 assert.equal(run("ring.pos.join()"),'31815,0,22613');
 assert.equal(run("berthFrame(capital).mouth.join()"),'51956,0,9796');
 assert.ok(run("capital.r===58000&&laneRoutePort('Kiln Moon').uninhabited&&environmentAt([0,0,0]).stellarDamage>0&&!environmentAt(flight.pos).stellarDamage"));
 run("delete p.eisenmarkSurvey;p.loc={pos:[200,50,-800]};p.port=null;spawnLocal(true)");
 assert.ok(run("!chartedEisenmark()&&flight.pos.join()==='200,50,-800'"));
});

test('Eisenmark gives a solo inbound pilot a timed receiving window and a repeatable patrol checkpoint',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=9;p.system='New Berlin';
 p.mission={source:'story',index:9,kesselRevision:2,step:3,n:0,system:p.system};
 spawnLocal();enterFlight();const hole=laneRoutePort('hole:Sigma-13'),relay=eisenmarkInboundRelay();
 flight.pos=V.add(hole.pos,[0,0,130]);updateKesselFlight(4.9);`);
 assert.ok(run("!expeditionShips().length&&expeditionState().phase==='start'"));
 run("updateKesselFlight(.2);const watch=expeditionShips().filter(e=>e.eisenmarkWatch);");
 assert.ok(run("watch.length===9&&watch.filter(e=>e.gunboat).length===6&&watch.every(e=>!isHostile(e)&&!isFriendly(e))"));
 assert.ok(run("kesselObjective()===relay&&coupledExit(relay,[0,0,1]).gridIndex===0"));
 run("boardExpeditionLane(relay)");assert.ok(run("watch.every(e=>!e.pendingLane&&!e.npcLane)"));
 run("updateKesselFlight(40);const elapsed=expeditionState().eisenmarkApproach.elapsed;save();spawnLocal(true);enterFlight()");
 assert.ok(run("expeditionState().eisenmarkApproach.elapsed===elapsed&&expeditionState().heard.includes('house')&&expeditionShips().length===9"));
 run("updateKesselFlight(140);const failed=mode==='dead'&&expeditionState().eisenmarkApproach.failed;respawn();");
 assert.ok(run("failed&&mode==='flight'&&!expeditionState().eisenmarkApproach.failed&&dist(flight.pos,hole.pos)<300"));
 run("flight.pos=V.add(relay.pos,[8200,0,0]);updateKesselFlight(9);const worldPort=laneRoutePort('New Berlin');");
 assert.ok(run("kesselBerth()===worldPort&&kesselObjective()===worldPort&&dockingAllowed(worldPort)"));
 run("mountViewer=()=>{};dockAt(worldPort)");assert.ok(run("p.port==='New Berlin'&&step().kesselRoom==='scales'"));
});

test('quarantine buoys enclose both Eisenmark wrecks and their equipment survives a return visit',()=>{
 const run=game();
 run(`p.system='New Berlin';spawnLocal();
 const wreck=world.find(e=>e.name==='Breaker squadron wreck'),union=world.find(e=>e.name==='Union tender Seven');
 const count=name=>inventoryCounts()[U.guns.findIndex(g=>g.name===name)]||0;
 const guns=count(wreck.loot),turrets=count(wreck.additionalGun),unionGuns=count(union.loot);
 const radioactive=[wreck,union].every(w=>environmentAt(w.pos).radiation>0);
 searchWreck(wreck);searchWreck(union);spawnLocal();searchWreck(world.find(e=>e.name===wreck.name));`);
 assert.equal(run("world.filter(e=>e.quarantineLight).length"),64);
 assert.ok(run("radioactive&&count(wreck.loot)===guns+2&&count(wreck.additionalGun)===turrets+1&&count(union.loot)===unionGuns+2"));
});

test('the outbound gate inspection holds the convoy until Marta answers the upper battleship and the examiner clears both ships',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=9;p.system='New Berlin';
 p.mission={source:'story',index:9,kesselRevision:2,step:5,n:0,system:p.system};
 spawnLocal();enterFlight();const s=expeditionState(),papers=s.eisenmarkInspection,gate=kesselPortal(),marta=expeditionShip('marta'),flag=expeditionShip('inspector');
 flight.pos=V.add(berthFrame(laneRoutePort('New Berlin')).exit,[0,35,50]);updateKesselFlight(1.1);
 const opening=expeditionShips().filter(e=>e.eisenmarkWatch);for(let i=0;i<50;i++){updateRadio(1);updateKesselFlight(1)}
 const lane=kesselLane();boardExpeditionLane(lane);exitExpeditionLane(lane);flight.pos=V.add(gate.pos,[0,0,6999]);updateKesselFlight(1);
 for(let i=0;i<18;i++){updateRadio(1);updateKesselFlight(1)}
 const waited=s.phase==='inspect'&&papers.heard.includes('halt')&&!papers.heard.includes('bluff')&&holdExpedition(gate);
 marta.pos=V.add(flight.pos,[35,0,0]);for(let i=0;i<45;i++){updateRadio(1);updateKesselFlight(1)}`);
 assert.ok(run("opening.length===23&&opening.filter(e=>e.vesselClass==='Directorate cruiser').length===14&&opening.every(e=>!e.pendingLane)"));
 assert.ok(run("flag.pos[1]-gate.pos[1]===700&&expeditionShip('lowerFlag').pos[1]-gate.pos[1]===-700"));
 assert.ok(run("waited&&papers.heard.join()==='freight,bill,papersCourse,halt,bluff,papersClear,papersAside'&&expeditionCrossing(gate)"));
 run("hurt(flag,1);const challenge=opening.every(isHostile);save();spawnLocal(true);enterFlight();const remembered=expeditionShips().filter(e=>e.eisenmarkWatch).every(isHostile);kesselCasualty(expeditionShip('marta'));const lost=mode==='dead';respawn()");
 assert.ok(run("challenge&&remembered&&lost&&mode==='flight'&&expeditionShip('marta')&&!expeditionState().eisenmarkInspection.challenged"));
});

test('Forge Vale water convoy uses both surveyed freight lines, the final free flight and Marta’s landing call',()=>{
 const run=game();run(`p.slot='classic';p.chapter=9;p.system='Frankfurt';p.port=null;
 p.mission={source:'story',index:9,kesselRevision:2,step:ClassicStory[9].steps.findIndex(s=>s.expedition==='kesselWater'),n:0,system:p.system};
 spawnLocal();enterFlight();let s=expeditionState(),water=s.forgeConvoy,shore=laneRoutePort('Holstein'),ring=berthFrame(shore).mouth;`);
 assert.equal(run("world.filter(e=>e.eisenmarkWatch&&!isHostile(e)).length"),33);
 assert.equal(run("shore.r===52000&&shore.texture==='ocean'&&world.filter(e=>e.kind==='planet'&&e.uninhabited).length===2"),true);
 assert.equal(run("forgeLanes.map(l=>l.rings.length).join('/')"),'7/9/10');
 assert.equal(run("forgeEscapeHole().controlled&&forgeEscapeHole()!==laneRoutePort('hole:Hamburg')"),true);
 run("s.age=2;updateKesselFlight(.05)");assert.equal(run('kesselLane().laneRoute'),'gate:New Berlin → Mannheim Station');
 run("flight.pos=laneRoutePort('Mannheim Station').pos.slice();updateKesselFlight(.05);exitKesselLane()");
 assert.equal(run('kesselLane().laneRoute'),'Mannheim Station → Mainz Storage Facility');
 run("flight.pos=laneRoutePort('Mainz Storage Facility').pos.slice();updateKesselFlight(.05);exitKesselLane()");
 assert.equal(run('s.phase'),'approach');assert.equal(run("kesselBerth()===null&&dist(flight.pos,ring)>5000"),true);
 run("flight.pos=ring.slice();expeditionShip('marta').pos=V.add(ring,[6000,0,0]);for(let i=0;i<9;i++){if(radio)radio.time=0;updateKesselFlight(.05)}");
 assert.equal(run("water.heard.join('/')"),'waterArrival/lockup/waterStores/newPort');assert.equal(run('kesselBerth()'),null);
 run("expeditionShip('marta').pos=V.add(ring,[0,20,110]);for(let i=0;i<4;i++){if(radio)radio.time=0;updateKesselFlight(.05)}");
 assert.equal(run("kesselBerth()===shore&&water.heard.at(-1)==='wetFarewell'"),true);
});
test('the charted prototype slips and mine lights retain their geography on a return visit',()=>{
 const run=game();run("p.system='Frankfurt';spawnLocal();let dots=world.filter(e=>e.forgeBuoy);");
 assert.equal(run("dots.length===22&&world.filter(e=>e.kind==='kesselFrame').length===63"),true);
 assert.equal(run("yardChannel('inbound').every((a,i,list)=>!i||dist(a,list[i-1])<700)"),true);
 assert.equal(run("new Set(prototypeBerths().map(s=>s.hull.join(','))).size"),9);
 assert.equal(run("loadedPrototypeBerths().map(([i])=>i+1).join('/')"),'3/4/5/6/7/9');
 assert.equal(run("forgeTracks.length"),15);
 assert.equal(run("forgeBuoys.inbound.concat(forgeBuoys.outbound).every(insideForgePassage)&&world.filter(e=>e.forgeMine!=null).every(e=>!insideForgePassage(e.pos))"),true);
 assert.equal(run("world.filter(e=>e.forgeMine!=null).length>100"),true);
 assert.equal(run("laneRoutePort('Bruchsal Base').amberRest&&portVistaPlan(sys(),laneRoutePort('Bruchsal Base')).structure==='asteroid'"),true);
 run("let testMine=world.find(e=>e.forgeMine!=null).forgeMine;explodeHazard(world.find(e=>e.forgeMine===testMine));spawnLocal();");
 assert.equal(run("world.some(e=>e.forgeMine===testMine)"),false);
 run("delete p.forgeSurvey;p.loc={pos:[1000,0,3100]};p.port=null;spawnLocal(true)");
 assert.equal(run("!chartedForge()&&prototypeBerths().length===3&&dist(flight.pos,p.loc.pos)===0"),true);
});
test('each working Forge Vale service head reaches the live hull and retracts physically after a loss',()=>{
 const run=game();run(`p.slot='classic';p.chapter=9;p.system='Frankfurt';p.port=null;
 p.mission={source:'story',index:9,kesselRevision:2,step:ClassicStory[9].steps.findIndex(k=>k.expedition==='kesselYard'),n:0,system:p.system};
 spawnLocal();enterFlight();kesselPhase('attack');let heads=world.filter(e=>e.forgeSocket&&!e.ramOuter);`);
 assert.equal(run('heads.length'),12);
 assert.equal(run(`heads.every(head=>{
  const hull=expeditionShip(head.forgeSocket),axis=V.basis(head.yaw,head.pitch,0)[2],tip=V.add(head.pos,V.mul(axis,head.ramLength/2));
  const hit=orientedMeshContact(shipMesh(hull.model),hull.pos,V.basis(hull.yaw,hull.pitch,hull.roll),hull.scale,V.sub(tip,axis),axis,2);
  return hit&&Math.abs(hit.distance-1)<.02;
 })`),true);
 run("let head=heads[0],mate=expeditionShip(head.forgeSocket);hurt(mate,1e6);updateKesselFlight(.5)");
 assert.equal(run("head.ramExtension>0&&head.ramExtension<1&&dist(head.pos,head.full)>.5"),true);
 run('updateKesselFlight(3)');assert.equal(run('dist(head.pos,head.park)<.01'),true);
});
test('the Amber Rest sortie deploys on Otto’s approach, releases reserves after two losses and admits Rook after ten',()=>{
 const run=game(true);run(`p.slot='classic';p.chapter=9;p.system='Frankfurt';p.port=null;
 p.mission={source:'story',index:9,kesselRevision:2,step:ClassicStory[9].steps.findIndex(k=>k.expedition==='kesselRelief'),n:0,system:p.system};
 spawnLocal();enterFlight();let s=expeditionState(),r=s.amberDefense,base=laneRoutePort('Bruchsal Base'),otto=expeditionShip('otto');
 function at(x){return V.add(base.pos,[x,0,0])}function tick(){if(radio)radio.time=0;updateKesselFlight(.05)}
 function kill(role){hurt(expeditionShip(role),1e6,1e6,'laser',false)}
 flight.pos=at(2400);otto.pos=at(6500);maneuver('formation',otto);tick();save();p=Registry.pilot(JSON.parse(JSON.stringify(p)));spawnLocal(true);enterFlight();resumeExpeditionLane();s=expeditionState();r=s.amberDefense;otto=expeditionShip('otto');base=laneRoutePort('Bruchsal Base');`);
 assert.equal(run("flight.autoMode==='formation'&&getE(flight.auto)===otto"),true);
 assert.equal(run('r.engaged||expeditionHostiles().length'),0);
 run('otto.pos=at(5500);tick()');
 assert.equal(run("expeditionHostiles().length===5&&expeditionShips().filter(q=>q.amberWing==='press').length===5&&r.broken"),true);
 assert.equal(run("kesselBerth()"),null);
 run("kill('assault0');tick()");assert.equal(run('!!r.reinforced'),false);
 run("kill('assault1');tick()");assert.equal(run("expeditionHostiles().length"),8);
 run("kill('press0');kill('press1');tick();save();p=Registry.pilot(JSON.parse(JSON.stringify(p)));spawnLocal(true);enterFlight();resumeExpeditionLane();s=expeditionState();r=s.amberDefense;base=laneRoutePort('Bruchsal Base');tick()");
 assert.equal(run("expeditionHostiles().length===8&&expeditionShips().filter(q=>q.amberWing==='press').length===3&&[...r.heard,...r.calls].includes('pressTwoLost')"),true);
 run("for(const e of expeditionHostiles().slice(0,7))kill(e.expeditionRole);tick()");
 assert.equal(run("kesselBerth()===null&&[...r.calls,...r.heard].includes('pressSeven')"),true);
 run("kill(expeditionHostiles()[0].expeditionRole);tick()");
 assert.equal(run("kesselBerth()===base&&r.calls.includes('welcome')"),true);
 run("let local=expeditionShip('press2');local.pos=berthFrame(base).exit;moveKesselShip(local,.05);for(let i=0;i<1200&&!local.docked;i++)moveKesselShip(local,.05);");
 assert.equal(run("local.docked&&r.landed.includes('press2')"),true);
});
test('leaving Otto without cover restores a playable shore checkpoint and preserves pre-survey sorties',()=>{
 const run=game(true);run(`p.slot='classic';p.chapter=9;p.system='Frankfurt';p.port=null;
 p.mission={source:'story',index:9,kesselRevision:2,step:ClassicStory[9].steps.findIndex(k=>k.expedition==='kesselRelief'),n:0,system:p.system};
 spawnLocal();enterFlight();let base=laneRoutePort('Bruchsal Base');flight.pos=berthFrame(laneRoutePort('Holstein')).exit;updateKesselFlight(.05);
 expeditionShip('otto').pos=V.add(base.pos,[4700,0,0]);flight.pos=V.add(base.pos,[12000,0,0]);updateKesselFlight(.05);`);
 assert.equal(run("mode==='dead'&&expeditionState().amberDefense.failed"),true);
 run('respawn()');assert.equal(run("mode==='flight'&&!expeditionState().amberDefense.failed&&!expeditionHostiles().length"),true);
 run("delete p.forgeSurvey;delete p.mission.expeditionState;spawnLocal(true);enterFlight()");
 assert.equal(run('!!expeditionState().amberDefense'),false);
});
test('the Forge strike wing uses its seven individual entry clearances and retains a saved lamp heading',()=>{
 const run=game(true);run(`p.slot='classic';p.chapter=9;p.system='Frankfurt';p.port=null;
 p.mission={source:'story',index:9,kesselRevision:2,step:ClassicStory[9].steps.findIndex(k=>k.expedition==='kesselYard'),n:0,system:p.system};spawnLocal();enterFlight();
 let s=expeditionState(),r=s.forgeSortie,otto=expeditionShip('otto');flight.pos=berthFrame(laneRoutePort('Bruchsal Base')).exit;updateKesselFlight(.05);
 let waiting=expeditionShip('rebel4').pos.slice();`);
 assert.equal(run("expeditionShips().length===7&&getE(flight.auto)===otto&&r.launched"),true);
 run("let origin=flight.pos.slice();for(let i=0;i<100;i++)updateFlight(.15);let normal=flightCamera(.05);");assert.equal(run("forgeDepartureBroadcast(s)&&normal.eye.every(Number.isFinite)&&dist(origin,flight.pos)>1000&&dist(flight.pos,otto.pos)<550"),true);
 run("leaveFlightBroadcast()");assert.equal(run("!forgeDepartureBroadcast(s)&&getE(flight.auto)===otto"),true);
 run("otto.pos=forgeRally.slice();flight.pos=forgeRally.slice();updateKesselFlight(.1);r.clock=r.stagedAt+16;for(const e of expeditionShips())moveForgeWing(e,s,1)");
 assert.equal(run("s.phase==='inbound'&&dist(expeditionShip('rebel4').pos,waiting)<.01&&V.len(expeditionShip('rebel3').vel)>100"),true);
 run("flight.pos=forgeBuoys.inbound[0].slice();updateKesselFlight(.1);maneuver('goto',kesselChannelFix());save();p=Registry.pilot(JSON.parse(JSON.stringify(p)));spawnLocal(true);enterFlight();resumeExpeditionLane();s=expeditionState();");
 assert.equal(run("getE(flight.auto).forgeBuoy==='inbound'&&getE(flight.auto).forgeMark===1"),true);
 assert.equal(run("environmentAt(V.add(forgeMineCenter,[0,4400,0])).radiation>1&&forgeBuoys.inbound.every(pt=>environmentAt(pt).radiation===0)"),true);
});
test('the shipyard sends separate three-ship reserves for each of the four observed combat losses',()=>{
 const run=game(true);run(`p.slot='classic';p.chapter=9;p.system='Frankfurt';p.port=null;
 p.mission={source:'story',index:9,kesselRevision:2,step:ClassicStory[9].steps.findIndex(k=>k.expedition==='kesselYard'),n:0,system:p.system};spawnLocal();enterFlight();kesselPhase('attack');
 let s=expeditionState(),r=s.forgeSortie;
 function strike(role){hurt(expeditionShip(role),1e6,1e6,'laser',false);updateKesselFlight(.05)}
 function count(){return expeditionShips().filter(e=>e.forgeInterceptor!=null).length}`);
 assert.equal(run("forgeYardWatch.length===10&&expeditionShips().filter(q=>q.forgeWatch).length===10"),true);
 run("strike('forgeWatch3');strike('forgeWatch6')");assert.equal(run("count()"),0);
 for(const [role,count] of [['forgeWatch0',3],['forgeWatch4',6],['forgeWatch7',9],['prototype2',12]]){
  run("strike('"+role+"')");assert.equal(run('count()'),count);
 }
 run("save();p=Registry.pilot(JSON.parse(JSON.stringify(p)));spawnLocal(true);enterFlight();s=expeditionState();buildForgeGuard(s);buildForgeGuard(s)");
 assert.equal(run("count()===12&&s.forgeSortie.reserves.every(Boolean)&&!expeditionShip('forgeWatch7')"),true);
});
test('all six Forge Vale berths lead to their matching impact and the wreckage survives a return',()=>{
 const expected={3:[5,9,6,7,4],4:[9,7,5,3,6],5:[3,7,4,9,6],6:[7,9,3,5,4],7:[6,5,4,9,3],9:[4,3,6,7,5]};
 for(const [first,order] of Object.entries(expected)){
  const run=game(true);run(`p.slot='classic';p.chapter=9;p.system='Frankfurt';p.port=null;
   p.mission={source:'story',index:9,kesselRevision:2,step:ClassicStory[9].steps.findIndex(k=>k.expedition==='kesselYard'),n:0,system:p.system};
   spawnLocal();enterFlight();kesselPhase('attack');let s=expeditionState(),r=s.forgeSortie;
   r.battleAt=1;r.clock=61;flight.pos=forgeBuoys.inbound.at(-1).slice();
   let hull=expeditionShip('prototype'+(${first}-1));hull.shield=0;hurt(hull,hull.health*.91,0,'laser');
   function tick(){updateForgeStrike(s,.05)}
   for(const [slot,delay,cue] of pressLossOrders){r.heard.push(cue);tick()}
   r.heard.push('pressSilent','pressAnswer','stay');r.clock+=8;tick();`);
  assert.equal(run("s.phase"),'outbound');
  assert.equal(run("r.impactSlip"),order[0]);
  run("let anja=expeditionShip('anja');moveForgeStrike(anja,s,.05)");
  assert.equal(run("r.impactAt"),undefined);
  run("anja.pos=forgeSlips[r.impactSlip-1].hull.slice();moveForgeStrike(anja,s,.05)");
  assert.equal(run("r.calls.includes('pressGoodbye')&&!r.impactAt"),true);
  run("r.heard.push('pressGoodbye');moveForgeStrike(anja,s,.05);");
  assert.equal(run("p.kesselAnjaLost&&!expeditionShip('anja')"),true);
  for(const [delay,gone] of [[1.9,0],[2,1],[4,3],[6,5],[8,5]]){
   run('r.clock=r.impactAt+'+delay+';tick()');
   assert.deepEqual(JSON.parse(run("JSON.stringify(s.lost.filter(q=>q.startsWith('prototype')).map(q=>Number(q.slice(9))+1))")),[Number(first),...order.slice(0,gone)]);
   if(delay===4)run("save();p=Registry.pilot(JSON.parse(JSON.stringify(p)));spawnLocal(true);enterFlight();s=expeditionState();r=s.forgeSortie");
  }
  assert.equal(run("p.kesselShipsDestroyed===6&&new Set(p.forgeRuinedSlips).size===6"),true);
  run("spawnLocal(true)");
  assert.equal(run("world.every(e=>!p.forgeRuinedSlips.includes(e.forgeSlip)||e.forgeBroken)&&!world.some(e=>e.slipMember==='cross'&&!e.dead&&p.forgeRuinedSlips.includes(e.forgeSlip))"),true);
 }
});
test('Tidehaven has two distinct Forge crossings, 41 surveyed lane rings and a navigable orbital ring',()=>{
 const run=game();run("p=newPilot('free');p.system='Hamburg';spawnLocal();let coast=laneRoutePort('Hamburg'),rings=world.filter(q=>q.kind==='lane'),hole=tidehavenSecret()");
 assert.equal(run("tidehavenLanes.length===5&&tidehavenLanes.every(row=>world.some(q=>q.laneRoute===row.from+' → '+row.to))"),true);
 assert.equal(run("tidehavenLanes.reduce((n,lane)=>n+lane.rings.length,0)"),41);
 assert.equal(run("tidehavenPorts.every(([name,x,z])=>{const e=laneRoutePort(name);return e&&dist(chartOrigin(e),[x,0,z])<.01})"),true);
 assert.equal(run("dist(hole.pos,laneRoutePort('hole:Frankfurt').pos)>34000&&dist(berthFrame(coast).mouth,[44130,0,-30345])<.01&&coast.r>=50000"),true);
 assert.equal(run("hazardZones.filter(q=>q.kind==='dust').length===4&&environmentAt([0,0,0]).stellarDamage===10000"),true);
 run("p.port=null;delete p.tidehavenSurvey;p.loc={pos:[70,130,660]};spawnLocal(true)");
 assert.equal(run("!chartedTidehaven()&&dist(flight.pos,p.loc.pos)<.01"),true);
});
test('two distinct capital ships emerge at the Tidehaven crossing and clearance survives a radio reload',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=9;p.system='Hamburg';p.port=null;
 p.mission={source:'story',index:9,step:11,kesselRevision:2,system:p.system};spawnLocal();enterFlight();
 let s=expeditionState(),r=s.tidalFlight;const stepClock=dt=>{if(radio)radio.time=0;updateKesselFlight(dt)};
 stepClock(3.95)`);
 assert.equal(run("!expeditionShip('pursuit')&&!laneRoutePort('Battleship Night Ferry')&&dist(flight.pos,expeditionShip('otto').pos)<200"),true);
 run("stepClock(.05);let hostile=expeditionShip('pursuit');moveKesselShip(hostile,.05)");
 assert.equal(run("s.phase==='trap'&&hostile.cloak>.99&&!sensorVisible(hostile)&&r.calls.includes('tidalTrap')"),true);
 run("stepClock(5.9);moveKesselShip(hostile,.05);stepClock(.11);let port=laneRoutePort('Battleship Night Ferry');");
 assert.equal(run("s.phase==='reveal'&&dist(hostile.pos,tidehavenPursuit)<.01&&dist(port.pos,tidehavenCarrier)<.01&&port!==kesselBerth()"),true);
 run("for(let i=0;i<3;i++)stepClock(.05);save();p=Registry.pilot(JSON.parse(JSON.stringify(p)));spawnLocal(true);enterFlight();s=expeditionState();r=s.tidalFlight;for(let i=0;i<15;i++)stepClock(.1)");
 assert.equal(run("s.phase==='berth'&&r.heard.join('/')==='tidalTrap/tidalHail/tidalBerth'&&world.filter(e=>e.name==='Battleship Night Ferry').length===1"),true);
 run("port=kesselBerth();let otto=expeditionShip('otto');flight.pos=berthFrame(port).mouth;holdExpedition(port)");
 assert.equal(run("r.waiting&&!r.landed"),true);
 run("for(let i=0;i<1400&&!r.landed;i++)moveKesselShip(otto,.035);stepClock(.05)");
 assert.equal(run("r.landed&&otto.docked&&!r.waiting"),true);
});
test('losing Otto restores the Tidehaven crossing with the two cloaked ships still concealed',()=>{
 const run=game(true);run(`p=newPilot('classic');p.chapter=9;p.system='Hamburg';p.port=null;p.mission={source:'story',index:9,step:11,kesselRevision:2,system:p.system};spawnLocal();enterFlight();updateKesselFlight(.1);flight.pos=V.add(expeditionShip('otto').pos,[6010,0,0]);updateKesselFlight(.1)`);
 assert.equal(run("mode==='dead'&&expeditionState().tidalFlight.failed"),true);
 run("respawn()");assert.equal(run("mode==='flight'&&!expeditionState().tidalFlight.failed&&!expeditionShip('pursuit')&&!laneRoutePort('Battleship Night Ferry')&&dist(flight.pos,expeditionShip('otto').pos)<200"),true);
});
test('the carrier transfers its passengers to the next mission, pays once and retains the signed plans on reload',()=>{
 const run=game(true);run(`mountViewer=()=>{};let slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)||null;p=newPilot('classic');p.chapter=9;p.system='Hamburg';p.port='Battleship Night Ferry';p.credits=2750;
 p.campaignPorts=[{system:'Hamburg',name:p.port,type:'station',carrier:true,owner:'The Order'}];p.kesselAnjaLost=true;p.kesselShipsDestroyed=6;p.kesselShipTotal=6;
 p.mission={source:'story',index:9,step:12,kesselRevision:2,system:p.system,tidalBoarded:true};spawnLocal();stationPage('concourse');showKesselRoom();
 while(p.mission.kesselLine!=='copies')kesselRoomAction('next');kesselRoomAction('next');save();startPilot('classic');showKesselRoom();`);
 assert.equal(run("p.port===ferryName&&p.system==='Hamburg'&&p.credits===2750&&p.kesselPlans==='Vigil'"),true);
 run("while(p.mission)kesselRoomAction('next');save();startPilot('classic')");
 assert.equal(run("p.credits===12750&&p.ferryCrossed&&p.system==='Texas'&&p.port===ferryName&&p.chapter===10&&presidentialRoom()==='brief'&&p.rep.Nomads===-90"),true);
 assert.equal(run("p.campaignPorts.filter(e=>e.name===ferryName).length===1&&dist(laneRoutePort(ferryName).pos,[-18220,100,-72225])<.01"),true);
 run("startPilot('classic');showKesselRoom();kesselRoomAction('next')");assert.equal(run('p.credits'),12750);
});
test('a pre-strike save with an empty slip retains its guard ships and can finish the original withdrawal',()=>{
 const run=game(true);run(`p.slot='classic';p.chapter=9;p.system='Frankfurt';p.port=null;
 p.mission={source:'story',index:9,step:10,kesselRevision:2,system:p.system};spawnLocal();enterFlight();kesselPhase('attack');
 let s=expeditionState(),r=s.forgeSortie;s.phase='outbound';s.section=10;s.lost.push('prototype2');p.mission.kesselLost=['prototype2'];
 delete r.strikeRevision;r.launched=true;r.stagedAt=20;r.clock=200;p.kesselShipsDestroyed=1;p.kesselRearguard=true;
 spawnLocal(true);enterFlight();s=expeditionState();r=s.forgeSortie;flight.pos=kesselChannelFix().pos.slice();updateKesselFlight(.05)`);
 assert.equal(run("r.legacyStrike&&s.phase==='open'&&p.kesselRearguard&&p.kesselShipsDestroyed===1&&expeditionShip('forgeWatch2')&&!expeditionShip('prototype2')"),true);
});
test('Night Ferry dispatch uses the reciprocal charted hole and the smuggler port in the same orbital survey',()=>{
 const run=game(true);run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=10;p.ferryCrossed=true;p.system='Texas';p.port=ferryName;
 p.campaignPorts=[{system:p.system,type:'station',name:ferryName,carrier:true,owner:'The Order'}];spawnLocal();stationPage('concourse');startMission('story',10,{signed:true});
 let outbound=rescueMouth('departure'),range=dist(outbound.pos,laneRoutePort(ferryName).pos);`);
 assert.equal(run("p.vigilSurvey===1&&outbound===laneRoutePort('hole:New York')&&range>15700&&range<15740&&world.filter(e=>e.kind==='hole'&&e.destination==='New York').length===1"),true);
 run(`p.system='New York';p.port=null;p.mission.step=2;p.mission.system=p.system;spawnLocal();let inbound=rescueMouth('entry');placeJumpArrival({e:outbound,previous:'Texas',axis:[0,0,1]})`);
 assert.equal(run("outbound.portalIndex===inbound.portalIndex&&inbound===laneRoutePort('hole:Texas')&&dist(flight.pos,inbound.pos)<1000&&dist(inbound.pos,slateSurveyPoint(...hearthPorts['hole:Texas']))<.01"),true);
 assert.equal(run("dist(laneRoutePort('Buffalo Base').pos,slateSurveyPoint(...hearthPorts['Buffalo Base']))<.01"),true);
});
test('the Vigil flight keeps the wing, ten radio orders and a held jump request through reloads',()=>{
 const run=game(true);run(`let slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)||null;mountViewer=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:10,system:'Texas',port:ferryName,ferryCrossed:true,campaignPorts:[{name:ferryName,system:'Texas',type:'station',carrier:true,owner:'The Order'}]});
 spawnLocal();stationPage('concourse');startMission('story',10,{signed:true});presidentialAction('next');launch();finishApproach();
 let s=expeditionState(),r=s.vigilDeparture,hole=rescuePortal();function tick(n){for(let i=0;i<n;i++){updateRadio(.1);updateRescueFlight(.1)}}
 tick(99);`);
 assert.equal(run("r.heard.length===0&&r.calls.length===0&&rescueObjective()===null"),true);
 assert.equal(run("p.rep['Liberty Navy']===-90&&p.rep['Liberty Rogues']===60&&p.rep['The Order']===60&&p.rep['Corrupt Rheinland Military']===-90"),true);
 run(`tick(85);maneuver('dock',hole);save();startPilot('classic');s=expeditionState();r=s.vigilDeparture;hole=rescuePortal();`);
 assert.equal(run("rescueObjective()===hole&&flight.autoMode==='dock'&&getE(flight.auto)===hole"),true);
 run("tick(1000)");
 assert.deepEqual(Array.from(run("r.heard")),['wake','hole','carbon','steam','cap','peak','parcel','bearing']);
 run(`flight.pos=V.add(hole.pos,[76,0,0]);maneuver('dock',hole);save();startPilot('classic');s=expeditionState();r=s.vigilDeparture;hole=rescuePortal();tick(200)`);
 assert.equal(run("r.waiting&&!transit&&s.phase==='open'&&r.heard.join(',').endsWith('bearing,lip,three')"),true);
 run(`const k=expeditionShip('kade'),w=expeditionShip('ward');hurt(k,10000,10000,'laser',false);k.pos=V.add(hole.pos,[0,20,-60]);w.pos=V.add(hole.pos,[40,0,-85]);tick(1)`);
 assert.equal(run("!!transit&&k.health===k.maxHealth*.9&&!r.waiting"),true);
 run("while(transit)updateFlight(.05)");
 assert.equal(run("p.system==='New York'&&expeditionLeg()==='rescueAmbush'&&dist(flight.pos,slateSurveyPoint(15325,50,83760))<.01&&expeditionShip('kade').health===810"),true);
});
test('the Badlands picket and repair watch keep their separate loadouts, spent stores and mine after reloading',()=>{
 const run=game(true);run(`mountViewer=()=>{};let slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)||null;
 p=newPilot('classic');Object.assign(p,{system:'New York',port:null,chapter:10,vigilSurvey:1,hearthSurvey:1});
 p.mission={source:'story',index:10,step:2,system:p.system,ferryOrigin:'Texas',rescueRevision:1};spawnLocal();enterFlight();
 let s=expeditionState(),foe=expeditionShip('watch0'),guard=expeditionShip('selvedge1'),base=laneRoutePort('Buffalo Base'),hole=rescueMouth('entry');`);
 assert.equal(run("expeditionHostiles().length===5&&expeditionShips().filter(e=>e.watchSlot!=null).length===4&&base.badlandsQuay&&dist(guard.pos,base.pos)<400"),true);
 assert.equal(run("U.ships[foe.hullIndex].registry==='Patriot'&&npcWeaponMounts(foe).length===3&&npcWeaponMounts(foe).every(m=>U.guns[m.index].registry==='Vengeance Mk III')"),true);
 assert.equal(run("U.ships[guard.hullIndex].registry==='Defender'&&npcWeaponMounts(guard).length===5&&guard.torpedoStock===2&&guard.mineStock===20"),true);
 run(`let gear=[];visitNpcEquipment(guard,{mesh:k=>gear.push(k),glow(){}});s.vigilAmbush.clock=10;foe.pos=V.add(hole.pos,[20,0,70]);foe.yaw=foe.pitch=0;flight.pos=V.sub(foe.pos,[0,0,105]);
 moveBadlandsPilot(foe,s,.05);let dropped=world.find(e=>e.badlandsMine);foe.missileStock=3;foe.cmStock=17;foe.fittingHealth={'1':0};save();startPilot('classic');
 s=expeditionState();foe=expeditionShip('watch0');guard=expeditionShip('selvedge1');`);
 assert.equal(run("gear.includes('selvedge-torpedo-rail')&&gear.includes('badlands-missile-rail')&&U.secondaries[foe.launcherIndex].registry==='Slingshot'"),true);
 assert.equal(run("foe.mineStock===4&&foe.cmStock===17&&foe.missileStock===3&&npcWeaponMounts(foe).length===2&&dist(world.find(e=>e.badlandsMine).pos,dropped.pos)<.01"),true);
 run("let floor=expeditionShip('selvedge0');hurt(floor,10000,10000,'laser',false);hurt(guard,10000,10000,'laser',false);save();startPilot('classic')");
 assert.equal(run("!expeditionShip('selvedge1')&&expeditionShip('selvedge0').health===.9*expeditionShip('selvedge0').maxHealth&&expeditionHostiles().length===5"),true);
});
test('the repair quay uses an open lower tunnel and the moving crane is pickable on its rendered surface',()=>{
 const run=game();run(`p.system='New York';spawnLocal();worldClock=0;const base=laneRoutePort('Buffalo Base'),b=berthFrame(base),parts=[];visitBadlandsQuay(base,{mesh:(...a)=>parts.push(a)},V.basis(base.yaw,base.pitch,base.roll),0);
 const opening=berthBodyContact(base,(m,at,axes,scale)=>orientedMeshContact(m,at,axes,scale,b.exit,V.mul(b.axis,-1),dist(b.mouth,b.exit)+15));
 let jib=parts.find(a=>a[0]==='badlands-crane'),first=jib[4][2].slice(),second;
 const ray=mountToWorld([-34,-13.6,-10],jib[2],jib[4],1),hit=berthSurface(base,ray,jib[4][2],20);
 visitBadlandsQuay(base,{mesh:(k,build,pos,scale,basis)=>{if(k==='badlands-crane')second=basis[2]}},V.basis(base.yaw,base.pitch,base.roll),9);`);
 assert.equal(run("base.badlandsQuay&&hasShutters(base)&&!opening&&hit?.distance>5&&hit.distance<12&&dist(first,second)>.05&&portVistaPlan(sys(),base).structure==='asteroid'"),true);
});
test('both surveying modes keep the two Badlands mouths distinct and cross them in both directions',()=>{
 for(const slot of ['free','classic']){
  const run=game(true);run(`p=newPilot('${slot}');p.system='New York';p.port=null;if(p.slot==='classic'){p.chapter=13;p.vigilSurvey=1}spawnLocal();enterFlight();
  rescueSector();const inner=rescueMouth('shortIn'),outer=rescueMouth('shortOut'),mouths=world.filter(e=>e.chartedFold);
  const relativeHeight=outer.pos[1]-inner.pos[1],opening=normAngle(inner.yaw-outer.yaw);
  function cross(from,to){let src=rescueMouth(from);flight.pos=V.add(src.pos,[60,0,0]);maneuver('dock',src);if(!transit)return false;
   while(transit)updateTransit(.1);const other=rescueMouth(to);return dist(flight.pos,other.pos)<350&&V.dot(V.unit(flight.vel),V.basis(other.yaw)[2])>.99}
  `);
  assert.equal(run("mouths.length===2&&relativeHeight===-5000&&Math.abs(Math.abs(opening)-50*Math.PI/180)<1e-5&&dist(inner.pos,outer.pos)>50000"),true);
  assert.equal(run("cross('shortIn','shortOut')&&cross('shortOut','shortIn')"),true);
 }
});
test('the Badlands receiver scrambles six masked light fighters and needs both objectives in either order',()=>{
 for(const receiverFirst of [true,false]){
  const run=game(true);run(`mountViewer=()=>{};const slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)||null;
  p=newPilot('classic');Object.assign(p,{system:'New York',port:null,chapter:10,vigilSurvey:1,hearthSurvey:1});
  p.mission={source:'story',index:10,step:5,system:p.system,ferryOrigin:'Texas',foldCrossed:true,rescueRevision:1};spawnLocal();enterFlight();
  let s=expeditionState(),r=s.vigilArray;flight.pos=rescueMouth('shortOut').pos.slice();
  function tick(n){for(let i=0;i<n;i++){updateRadio(.1);updateRescueFlight(.1)}}
  function resume(){save();startPilot('classic');s=expeditionState();r=s.vigilArray}
  function drop(e){hurt(e,100000,100000,'laser')}
  tick(79);`);
  assert.equal(run("s.phase==='start'&&!expeditionShip('dish')&&dist(expeditionShip('ward').pos,slateSurveyPoint(67801,-4726,36364))<.01"),true);
  run("tick(3);let dish=expeditionShip('dish');drop(dish);");
  assert.equal(run("s.phase==='reception'&&dish.health===780&&!isHostile(dish)&&!!expeditionShip('strider')&&!expeditionShip('selvedge0')"),true);
  run("tick(30);resume();tick(230);flight.pos=V.add(arrayFix(),[6501,0,0]);tick(2);");
  assert.equal(run("s.phase==='dish'&&expeditionShips().filter(e=>e.arrayEscort).length===7&&dist(expeditionShip('battery1').pos,slateSurveyPoint(62120,-4000,29900))<.01"),true);
  run("flight.pos=V.add(arrayFix(),[6499,0,0]);tick(2);");
  assert.equal(run("s.phase==='challenge'&&isHostile(expeditionShip('dish'))&&expeditionShips().filter(e=>e.arrayAce&&e.cloak===1&&!isHostile(e)).length===6"),true);
  run("resume();tick(490);let ace=expeditionShip('screen0');");
  assert.equal(run("s.phase==='scramble'&&ace.cloak===0&&npcWeaponMounts(ace).every(m=>U.guns[m.index].name==='Ghost Current')&&r.heard.includes('unmask')"),true);
  run(receiverFirst?"drop(expeditionShip('dish'))":"for(const q of expeditionShips().filter(e=>e.arrayAce))drop(q)");
  run("tick(30);resume();");
  assert.equal(run("s.phase==='scramble'&&!!expeditionShip('dish')!==!!expeditionShip('screen0')"),true);
  run("for(const q of expeditionShips().filter(e=>e.arrayAce||e.rescueDish))drop(q);tick(18)");
  assert.equal(run("s.phase==='confirmation'&&!r.calls.includes('blind')&&!!expeditionShip('battery0')&&!!expeditionShip('battery1')"),true);
  run("tick(450);resume();tick(420)");
  assert.equal(run("s.phase==='muster'&&r.heard.includes('blind')&&r.heard.includes('crossingBlank')&&rescueObjective().name==='CNS Greyfin'&&!expeditionShip('dish')&&!expeditionShip('screen0')"),true);
 }
});
test('Strider takes all four escorts below the repair rock before turning toward Cresset Relay',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,vigilSurvey:1,hearthSurvey:1});
 p.mission={source:'story',index:10,step:4,system:p.system,ferryOrigin:'Texas',rescueRevision:1};spawnLocal();enterFlight();
 let s=expeditionState(),r=s.vigilFold,port=laneRoutePort('Buffalo Base'),lead=expeditionShip('striderFighter'),shortest=Infinity;
 const watch=expeditionShips().filter(e=>e.watchSlot!=null||e===lead);
 for(let i=0;i<1150;i++){
  updateRadio(.05);updateRescueFlight(.05);for(const e of watch)moveBadlandsFold(e,s,.05);
  if(r.splitAt!=null)for(const e of watch)shortest=Math.min(shortest,dist(e.pos,port.pos));
 }`);
 assert.equal(run("r.clearedQuay&&shortest>port.r+20&&dist(lead.pos,port.pos)>10000&&watch.every(e=>dist(e.pos,lead.pos)<150)"),true);
});
test('the receiver notebook, weapon ray and pilot sweep use the operating gas collector and its moving dish',()=>{
 const run=game(true);run(`p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,vigilSurvey:1});
 p.mission={source:'story',index:10,step:5,system:p.system,foldCrossed:true,rescueRevision:1};
 spawnLocal();enterFlight();let s=expeditionState();s.vigilArray.deployed=8;buildBadlandsArray(s);
 const receiver=expeditionShip('dish'),platform=expeditionShip('battery0'),models=[];
 const spy={glow(){},mesh(key,make,pos,scale,basis){models.push({key,make,pos,scale,basis})}};visitArrayHardware(receiver,spy,0);visitArrayHardware(receiver,spy,12);
 observeContact(receiver,'Scanner');const entry=Object.values(p.notebook).find(e=>e.arrayInstallation);notebookModel(entry,spy).extra();
 receiver.shield=0;const nose=V.add(receiver.pos,[0,0,-80]),hit=weaponRayContact(nose,[0,0,1],receiver,130);
 const gap=weaponRayContact(V.add(receiver.pos,[0,54,-80]),[0,0,1],receiver,130);
 const gunMeshes=[];arraySurface(platform,(m,pos,b,size)=>{gunMeshes.push(m);return null});
 let swept=arraySurface(receiver,fittedPilotSweep(nose,receiver.pos).mesh);`);
 assert.equal(run("!!entry&&models.filter(m=>m.key==='working-gas-collector').length===3&&dist(models[1].basis[2],models[3].basis[2])>.5&&!!hit&&!gap&&!!swept&&gunMeshes.length===5"),true);
});
test('the Frostline minefield has an open approach lane, a cleared gate basin and repeatable spent mines',()=>{
 const run=game(true);run(`p=newPilot('free');p.system='New York';spawnLocal();enterFlight();const gate=laneRoutePort('gate:Alaska');
 const outside=slateSurveyPoint(67800,0,22000),belt=hazardZones.find(e=>e.frostline),entry=frostlineLanePoint(8200);
 flight.pos=outside.slice();updateFrostlineMines();
 const field=world.filter(e=>e.frostlineCell),mine=field.reduce((a,b)=>dist(a.pos,flight.pos)<dist(b.pos,flight.pos)?a:b),key=mine.fenceMine,second=field.find(e=>e!==mine);
 flight.pos=mine.pos.slice();const before=p.shield;explodeHazard(mine);const damaged=p.shield<before;
 flight.pos=gate.pos.slice();updateFrostlineMines();const gateEmpty=!world.some(e=>e.frostlineCell);
 flight.pos=outside.slice();updateFrostlineMines();`);
 assert.equal(run("dist(gate.pos,slateSurveyPoint(80632,0,12299))<.001&&dist(frostlineMinefieldPoint(entry),[71890+8200*Math.sin(frostlineLaneAngle),0,15440+8200*Math.cos(frostlineLaneAngle)])<.001"),true);
 assert.equal(run("zoneDepth(belt,entry)===0&&zoneDepth(belt,gate.pos)===0&&zoneDepth(belt,outside)===1&&gateEmpty&&field.length>100"),true);
 assert.equal(run("damaged&&!world.some(e=>e.fenceMine===key)&&dist(world.find(e=>e.fenceMine===second.fenceMine).pos,second.pos)<.001"),true);
 run("p=Registry.pilot(JSON.parse(JSON.stringify(p)));spawnLocal(true);flight.pos=outside;updateFrostlineMines()");
 assert.equal(run("!world.some(e=>e.fenceMine===key)&&world.some(e=>e.fenceMine===second.fenceMine)"),true);
});
test('Strider waits for Kade, takes the cruiser through its surveyed turn and releases the watch ten seconds later',()=>{
 const run=game(true);run(`mountViewer=()=>{};const slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)||null;
 p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,hearthSurvey:1,zone21Survey:1,vigilSurvey:1});
 p.mission={source:'story',index:10,step:5,system:p.system,rescueRevision:1,foldCrossed:true};spawnLocal();enterFlight();
 let s=expeditionState(),r=s.vigilArray;Object.assign(r,{clock:160,deployed:8,watchArrived:10,departed:159});
 s.lost=['dish',...Array.from({length:6},(_,i)=>'screen'+i)];rescuePhase('muster');
 let cap=expeditionShip('strider'),kade=expeditionShip('kade');flight.pos=V.add(cap.pos,[500,0,0]);kade.pos=V.add(cap.pos,[3500,0,0]);
 function ticks(n){for(let i=0;i<n;i++){updateRadio(.1);updateRescueFlight(.1)}}
 ticks(1200);let runin=r.heard.join(',');kade.pos=V.add(cap.pos,[2400,0,0]);ticks(1);
 let watch=expeditionShip('selvedge0'),where=watch.pos.slice(),whereCap=cap.pos.slice();
 function drive(n){for(let i=0;i<n;i++){updateRadio(.1);updateRescueFlight(.1);for(const e of expeditionShips())if(e.rescueCapital||e.arrayEscort)moveRescueShip(e,.1)}}
 drive(85);`);
 assert.equal(run("s.phase==='fence'&&runin.endsWith('oldPaint,rebel,permit,gauge,fence,lampTest')&&dist(watch.pos,where)<.01&&dist(cap.pos,whereCap)>600"),true);
 run("save();startPilot('classic');s=expeditionState();r=s.vigilArray;cap=expeditionShip('strider');watch=expeditionShip('selvedge0');drive(900)");
 assert.equal(run("s.phase==='fence'&&r.cruiserTurn&&r.watchTurn&&r.inRange&&Math.abs(dist(cap.pos,rescueGate().pos)-2400)<1&&Math.abs(dist(watch.pos,rescueGate().pos)-2000)<1"),true);
 run("flight.pos=slateSurveyPoint(73500,0,14830);ticks(1)");assert.equal(run("s.phase==='prototypes'"),true);
 run(`const stocks=s.frostlineCheckpoint.missiles,clock=s.frostlineCheckpoint.mission.expeditionState.vigilArray.clock;
  p.missiles=0;p.hull=0;mode='dead';respawn();s=expeditionState();r=s.vigilArray;`);
 assert.equal(run("s.phase==='fence'&&mode==='flight'&&p.hull>0&&p.missiles===stocks&&r.convoyAt===clock&&!r.cruiserTurn&&dist(flight.pos,slateSurveyPoint(60436,-384,19823))<.01&&dist(expeditionShip('ward').pos,slateSurveyPoint(60495,-350,21069))<.01"),true);
 run("save();startPilot('classic');mode='dead';respawn();s=expeditionState()");
 assert.equal(run("s.phase==='fence'&&!s.frostlineCheckpoint.mission.expeditionState.frostlineCheckpoint&&dist(flight.pos,slateSurveyPoint(60436,-384,19823))<.01"),true);
});

test('the surveyed gate fields two sentries, six trials fighters and two reserve flights while Kade opens it',()=>{
 const run=game(true);run(`mountViewer=()=>{};const slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)||null;
 p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,hearthSurvey:1,zone21Survey:1,vigilSurvey:1});
 p.mission={source:'story',index:10,step:5,system:p.system,rescueRevision:1,foldCrossed:true};spawnLocal();enterFlight();
 let s=expeditionState(),r=s.vigilArray;Object.assign(r,{clock:200,deployed:8,watchArrived:10,departed:99,convoyAt:200,gateWatch:true});
 s.lost=['dish',...Array.from({length:6},(_,i)=>'screen'+i)];rescuePhase('fence');
 const guards=()=>expeditionShips().filter(e=>e.gateOriginal),reserve=()=>expeditionShips().filter(e=>e.expeditionRole.startsWith('gatewing'));
 const test=expeditionShip('prototype0'),sentry=expeditionShip('gateWatch0'),post=expeditionShip('gatePlatform1');
 function tick(n){for(let i=0;i<n;i++){updateRadio(.1);updateRescueFlight(.1)}}
 function reload(){save();startPilot('classic');s=expeditionState();r=s.vigilArray}
 hurt(test,10000);const intact=test.health===test.maxHealth&&test.shield>0;`);
 assert.equal(run("guards().length===8&&intact&&guards().every(e=>!isHostile(e))&&dist(sentry.pos,slateSurveyPoint(79750,100,13012))<.01&&dist(test.pos,slateSurveyPoint(78051,319,13230))<.01&&dist(post.pos,slateSurveyPoint(79435,0,13600))<.01"),true);
 assert.equal(run("npcWeaponMounts(test).filter(m=>U.guns[m.index].name==='Ghost Current').length===4&&npcWeaponMounts(test).some(m=>m.turret&&U.guns[m.index].name==='Registry Light')&&test.mineStock===20&&!test.missileStock&&sentry.missileStock===5"),true);
 run("flight.pos=V.add(sentry.pos,[8800,0,0]);tick(2);const challenged=guards().every(isHostile);tick(150);reload();tick(400)");
 assert.equal(run("challenged&&r.heard.includes('fenceGuns')&&r.breakAt-r.challengeEnded>=10&&!r.inRange"),true);
 run("const wing=guards();wing.slice(0,7).forEach(e=>hurt(e,1e5));tick(1);const pending=s.phase==='prototypes'&&!reserve().length;hurt(guards()[0],1e5);tick(1);expeditionShip('strider').pos=V.add(rescueGate().pos,[11000,0,0]);tick(1);const start=r.hackAt;");
 assert.equal(run("pending&&s.phase==='codes'&&start>0&&reserve().length===4&&!expeditionCrossing(rescueGate())&&isHostile(expeditionShip('gatePlatform1'))"),true);
 run("reserve().forEach(e=>hurt(e,1e5));tick(1);tick(210);reload();tick(279)");
 assert.equal(run("s.phase==='codes'&&reserve().length===4&&reserve().every(e=>e.passSlot>=4)&&r.clock-start<50.1"),true);
 run("tick(130);reload();for(let i=0;i<1100;i++){tick(1);for(const e of expeditionShips().filter(q=>!q.expeditionFoe))moveRescueShip(e,.1)}");
 assert.equal(run("Math.abs(dist(expeditionShip('strider').pos,rescueGate().pos)-1300)<1&&Math.abs(dist(expeditionShip('kade').pos,rescueGate().pos)-1000)<1&&Math.abs(dist(expeditionShip('selvedge0').pos,rescueGate().pos)-800)<1&&!holdExpedition(rescueGate())"),true);
 assert.equal(run("s.phase==='open'&&expeditionCrossing(rescueGate())&&r.heard.slice(-5).join(',')==='fenceWire,codes,fenceDigits,fenceCover,accepted'"),true);
});

test('the Frostline gate platforms retain their position and battle damage in free flight',()=>{
 const run=game(true);run(`p=newPilot('free');p.system='New York';p.port=null;spawnLocal();enterFlight();
 const posts=()=>world.filter(e=>e.frostlinePlatform!=null&&!e.dead),one=posts()[0],two=posts()[1];p.rep[one.faction]=0;
 const position=one.pos.slice(),health=two.health;hurt(two,210,200);hurt(one,1e5);spawnLocal(true);`);
 assert.equal(run("posts().length===1&&posts()[0].frostlinePlatform===1&&posts()[0].health===two.health&&two.health<health&&dist(position,slateSurveyPoint(79077,0,12058))<.01&&p.frostlinePlatforms[0].down"),true);
});

test('Frostline prison flight and free exploration use the same six open cradles, thirty-two lights and two fog clearings',()=>{
 const run=game(true);run(`p=newPilot('free');p.system='Alaska';p.port=null;spawnLocal();enterFlight();
 const yard=laneRoutePort('Juneau Shipyard'),prison=laneRoutePort('Prison Station Mitchell'),gate=rescueGate(),zone=hazardZones.find(e=>e.pockets);
 const frames=world.filter(e=>e.veilPart==='Prison yard cradle'),lights=world.filter(e=>e.prisonBeacon);
 const frame=frames[0],basis=V.basis(frame.yaw),at=v=>mountToWorld(v,frame.pos,basis,1);
 const opening=orientedMeshContact(veilSolidMesh(frame.veilPart),frame.pos,basis,1,at([0,0,-225]),basis[2],450);
 const rail=orientedMeshContact(veilSolidMesh(frame.veilPart),frame.pos,basis,1,at([63,-31,-225]),basis[2],450);`);
 assert.equal(run("dist(gate.pos,[65000,0,35000])<.01&&dist(prison.pos,gate.pos)>20270&&dist(prison.pos,gate.pos)<20271&&dist(yard.pos,[61952,0,31583])<.01&&lights.length===32&&frames.length===6&&rail&&!opening&&zone.color==='#143c3c'&&passageVisibility(zone,prison.pos)===10000&&passageVisibility(zone,yard.pos)===8000&&passageVisibility(zone,[65180,0,23032])===1500"),true);
 run("p=newPilot('classic');Object.assign(p,{chapter:10,system:'Alaska',port:null,loc:{pos:[0,0,0],yaw:0,pitch:0,roll:0}});p.mission={source:'story',index:10,step:6,system:'Alaska',rescueRevision:1};spawnLocal(true)");
 assert.equal(run("!chartedPrison()&&dist(rescueGate().pos,rescueSites.alaskaGate)<.01&&!world.some(e=>e.prisonBeacon)"),true);
});

test('Frostline ice grows from repeatable cells and leaves the four-sided beacon route navigable',()=>{
 const run=game(true);run(`p=newPilot('free');p.system='Alaska';p.port=null;spawnLocal();enterFlight();
 const ice=()=>world.filter(e=>e.prisonIceCell),mid=[65180,0,23032];flight.pos=mid;updatePrisonIce();
 updatePrisonDrift(0);const shards=flight.prisonDrift,old=shards.map(q=>q.pos.slice());
 const offsets=shards.every(q=>dist(q.pos,mid)>=90&&dist(q.pos,mid)<=200&&V.len(q.vel)<=15&&Math.abs(q.spin)<=3);
 updatePrisonDrift(.1);const drifting=shards.some((q,i)=>Math.abs(dist(q.pos,old[i])-V.len(q.vel)*.1)<.0001);
 flight.pos=frostlinePrisonFix;updatePrisonDrift(0);const clear=!flight.prisonDrift;flight.pos=mid;
 const safe=ice().every(e=>prisonIceClear(e.pos,e.r)),core=ice().every(e=>dist(mid,e.pos)>500+e.r);
 flight.pos=[53000,1600,24100];updatePrisonIce();const first=ice()[0],key=first.spireStone,at=first.pos.slice();
 const shape=asteroidMesh(first);(p.spireMined??={})[key]=true;spawnLocal(true);flight.pos=at.slice();updatePrisonIce();`);
 assert.equal(run("shards.length===20&&offsets&&drifting&&clear&&safe&&core&&shape.p.length>300&&ice().length>100&&ice().every(e=>e.spireStone!==key)&&new Set(ice().map(e=>e.geologySeed)).size===ice().length"),true);
});

test('Frostline crossing carries the surviving wing, spent ammunition and hull repairs into the prison approach',()=>{
 const run=game(true);run(`mountViewer=()=>{};const slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)||null;
 p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,hearthSurvey:1,zone21Survey:1,vigilSurvey:1});
 p.mission={source:'story',index:10,step:5,system:p.system,rescueRevision:1,foldCrossed:true};spawnLocal();enterFlight();
 let s=expeditionState();Object.assign(s.vigilArray,{clock:270,deployed:8,watchArrived:10,convoyAt:200,gateWatch:true});
 rescuePhase('open');Object.assign(expeditionShip('kade'),{health:160,shield:27});
 Object.assign(expeditionShip('selvedge2'),{health:194,shield:0,torpedoStock:0,missileStock:1,mineStock:3,cmStock:2,cmCooldown:1.7,rackFeed:.8});
 expeditionShip('selvedge3').dead=true;finishExpeditionLeg();
 p.system=p.mission.system='Alaska';spawnLocal(true);s=expeditionState();
 const watch=()=>expeditionShip('selvedge2'),kade=()=>expeditionShip('kade');
 function reload(){save();startPilot('classic');s=expeditionState()}`);
 assert.equal(run("s.prisonArrival.clock===0&&kade().health===160&&kade().shield===27&&V.basis(kade().yaw)[2][2]<-.999&&!expeditionShip('selvedge3')&&watch().health===194&&watch().shield===0&&watch().torpedoStock===0&&watch().missileStock===1&&watch().mineStock===3&&watch().cmStock===2&&watch().cmCooldown===1.7&&watch().rackFeed===.8"),true);
 run("updatePrisonApproach(s,1.1);reload();updatePrisonApproach(s,2)");
 assert.equal(run("s.prisonArrival.transferred&&!expeditionShip('cruiserEscort0')&&!!expeditionShip('cruiserEscort2')&&kade().health===790&&kade().shield===27&&watch().torpedoStock===0&&!expeditionShip('selvedge3')"),true);
});

test('leaving the Frostline ward saves a separate flight recorder and sends all three formations toward the gate',()=>{
 const run=game(true);run(`mountViewer=()=>{};const slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)||null;
 p=newPilot('classic');Object.assign(p,{chapter:10,system:'Alaska',port:'Prison Station Mitchell',prisonSurvey:1,iversAboard:true,wardRecorder:'Kade'});
 const wing=Object.fromEntries(['strider','tender','kade','ward','cruiserEscort0','cruiserEscort1','cruiserEscort2','selvedge0','selvedge1','selvedge2','selvedge3'].map(id=>[id,{}]));
 p.mission={source:'story',index:10,step:8,system:p.system,rescueRevision:1,prisonWing:wing};
 spawnLocal();const port=laneRoutePort(p.port);flight.pos=berthFrame(port).exit;finishLaunch();let s=expeditionState(),r=s.prisonEscape;
 const original=flight.pos.slice(),stores=p.missiles,cap=()=>expeditionShip('strider'),first=cap().pos.slice();`);
 assert.equal(run("p.iversAboard&&s.prisonCheckpoint&&s.prisonCheckpoint.port===null&&dist(s.prisonCheckpoint.loc.pos,[65165,0,15065])<.01&&dist(flight.pos,original)<.01&&expeditionShips().filter(e=>e.prisonPursuit).length===16&&expeditionShips().filter(e=>e.prisonBlockship).length===2&&expeditionShips().filter(e=>e.prisonWatch&&isHostile(e)).length===3"),true);
 run(`function ticks(n){for(let i=0;i<n;i++){updateRadio(.1);updateRescueFlight(.1);for(const e of expeditionShips())if(!e.expeditionFoe)moveRescueShip(e,.1)}}
 ticks(29);`);assert.equal(run('dist(cap().pos,first)<.01'),true);
 run("ticks(160);maneuver('formation',cap());flight.pos=V.add(cap().pos,[40,0,-80]);save();const at=cap().pos.slice();startPilot('classic');s=expeditionState();r=s.prisonEscape;");
 assert.equal(run("dist(cap().pos,first)>2000&&dist(cap().pos,at)<.01&&getE(flight.auto)===cap()&&s.prisonCheckpoint.missiles===stores"),true);
 run("for(let i=0;i<1350&&s.phase==='run';i++)ticks(1);");
 assert.equal(run("s.phase==='blockade'&&r.heard.slice(0,7).join(',')==='wardOutbound,wakeLights,wardGunboat,wardContact,blue,insideScreen,holdWakes'&&r.secondPair&&expeditionShips().filter(e=>e.prisonContact!=null&&!e.cloak).length===5&&!!expeditionShip('prisonGunboat')"),true);
 run("p.striderFell=true;p.missiles=0;mode='dead';respawn();s=expeditionState();r=s.prisonEscape;");
 assert.equal(run("mode==='flight'&&p.iversAboard&&p.wardRecorder==='Kade'&&!p.striderFell&&dist(flight.pos,[65165,0,15065])<.01&&p.missiles===stores&&!s.prisonCheckpoint.mission.expeditionState.prisonCheckpoint&&r.clock===0&&dist(cap().pos,first)<.01&&!expeditionShip('prisonGunboat')"),true);
 run("save();startPilot('classic');mode='dead';respawn();");assert.equal(run("dist(flight.pos,[65165,0,15065])<.01&&!!expeditionState().prisonCheckpoint"),true);
});

test('the Frostline blockade preserves a damaged cruiser, replacement patrol and evacuation boats through the sacrifice',()=>{
 const run=game(true);run(`mountViewer=()=>{};const slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)||null;
 p=newPilot('classic');Object.assign(p,{chapter:10,system:'Alaska',port:null,prisonSurvey:1,iversAboard:true});
 const wing=Object.fromEntries(['strider','tender','kade','ward','selvedge0','cruiserEscort0'].map(id=>[id,{}]));
 p.mission={source:'story',index:10,step:8,system:p.system,rescueRevision:1,prisonWing:wing};spawnLocal();enterFlight();
 let s=expeditionState(),r=s.prisonEscape;Object.assign(r,{clock:60,warnedAt:20,uncloakedAt:30,contacts:[66000,500,28500],secondPair:true,heard:['holdWakes']});
 rescuePhase('run');expeditionShip('strider').pos=[64800,50,27900];flight.pos=[64400,80,27900];updateRescueFlight(.05);
 const count=()=>expeditionShips().filter(e=>e.prisonContact!=null);
 for(const e of count())hurt(e,1e5);updateRescueFlight(.05);
 let tender=expeditionShip('tender');tender.shield=0;for(let i=0;i<3;i++)hurt(tender,20,20,'projectile',false);
 const hitClock=r.fireAt;save();startPilot('classic');s=expeditionState();r=s.prisonEscape;tender=expeditionShip('tender');`);
 assert.equal(run("s.phase==='blockade'&&r.pursuitWaves===1&&count().length===5&&r.tenderHits===3&&r.fireAt===hitClock&&r.calls.includes('downriverHit')"),true);
 run(`hurt(tender,tender.maxHealth*.45,null,'projectile',false);updateRescueFlight(.1);const helpAt=r.clock;
 hurt(tender,1e6,null,'projectile',false);updateRescueFlight(.1);`);
 assert.equal(run("r.finalAt-r.blockedAt<1&&expeditionShip('tender').health===1&&r.calls.includes('downriverHelp')&&r.calls.includes('downriverLast')&&expeditionShips().filter(e=>e.rescueBoat!=null).length===3"),true);
 run(`hurt(expeditionShip('boat1'),1e5);save();startPilot('classic');s=expeditionState();r=s.prisonEscape;
 const seen=[];let closeDistance=null;for(let i=0;i<4000&&s.phase!=='open';i++){
  updateRadio(.1);updateRescueFlight(.1);
  for(const e of expeditionShips())if(!e.expeditionFoe||e.expeditionRole==='block0')moveRescueShip(e,.1);
  const a=expeditionShip('strider'),b=expeditionShip('block1');
  if(r.closeAt!=null&&closeDistance==null)closeDistance=dist(a.pos,b.pos);
  if(!seen.includes(s.phase))seen.push(s.phase);
 }`);
 assert.equal(run("s.phase==='open'&&p.striderFell&&p.mission.rescueTenderLost&&closeDistance<=1000&&closeDistance>900&&r.fuseAt-r.closeAt>=1&&r.clock-r.fuseAt>=21"),true);
 assert.equal(run("['tender','strider','block0','block1','boat1'].every(role=>s.lost.includes(role)&&!expeditionShip(role))&&s.evacuated.length===2&&r.heard.includes('boatsTwo')&&r.heard.includes('gatePassage')&&r.heard.indexOf('goodbye')<r.heard.indexOf('gap')"),true);
});

test('the Meridian recovery saves the surviving escort at the gate and pays the president’s landing once',()=>{
 const run=game(true);run(`mountViewer=()=>{};const slots=new Map();localStorage.setItem=(k,v)=>slots.set(k,v);localStorage.getItem=k=>slots.get(k)||null;
 p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,zone21Survey:1,prisonSurvey:1,hearthSurvey:1,vigilSurvey:1,iversAboard:true,striderFell:true,wardRecorder:'Kade',downriverBoats:{escaped:[0,2],lost:[1]}});
 const wing={kade:{health:770},ward:{health:710},cruiserEscort0:{health:137},selvedge0:{missileStock:1}};
 p.mission={source:'story',index:10,step:9,system:p.system,rescueRevision:1,prisonWing:wing,ferryOrigin:'Texas'};
 spawnLocal();enterFlight();flight.pos=V.add(rescueGate().pos,[0,225,150]);updateRescueFlight(.05);
 let s=expeditionState(),r=s.prisonReturn;const entry=flight.pos.slice(),bank=p.credits;
 const tick=(dt=.2)=>{updateRadio(dt);updateRescueFlight(dt);};
 const mouth=slateSurveyPoint(...recoveryMouthFix);
 p.missiles=0;mode='dead';respawn();s=expeditionState();r=s.prisonReturn;`);
 assert.equal(run("!!s.homeCheckpoint&&dist(flight.pos,entry)<.01&&p.downriverBoats.lost[0]===1&&expeditionShip('cruiserEscort0').health===137&&!expeditionShip('cruiserEscort1')&&expeditionShip('selvedge0').missileStock===1&&expeditionShips().filter(e=>e.recoveryCapital).length===4&&expeditionShips().filter(e=>e.recoveryPursuit).length===6"),true);
 run("for(let i=0;i<120;i++)tick();flight.pos=V.add(mouth,[5001,0,0]);tick();");
 assert.equal(run("s.phase==='pursuit'&&!laneRoutePort(ferryName)"),true);
 run("flight.pos=V.add(mouth,[4999,0,0]);flight.cruise=true;flight.charge=1;tick();");
 assert.equal(run("s.phase==='challenge'&&!flight.cruise&&flight.throttle===0&&r.mouthAt!=null&&!!expeditionShip('mouthScreen3')"),true);
 run("while(r.clock-r.mouthAt<29.6)tick();save();startPilot('classic');s=expeditionState();r=s.prisonReturn;");
 assert.equal(run("r.revealAt==null&&!laneRoutePort(ferryName)&&!!expeditionShip('mouthChoir3')"),true);
 run("tick(.6);const port=laneRoutePort(ferryName);");
 assert.equal(run("s.phase==='reveal'&&dist(port.pos,slateSurveyPoint(64810,235,18400))<.01&&rescueCameraActive()"),true);
 run(`const victim=expeditionShip('recoveryCruiser0'),wrong={source:expeditionShip('kade').id,pos:victim.pos},right={source:port.id,pos:victim.pos};carrierHullStrike(victim,right);
 tick(2.2);carrierHullStrike(victim,wrong);const waiting=!r.breaches;carrierHullStrike(victim,right);
 save();startPilot('classic');s=expeditionState();r=s.prisonReturn;tick(3.1);for(let i=0;i<500&&s.phase!=='berth';i++)tick();`);
 assert.equal(run("waiting&&!expeditionShip('recoveryCruiser0')&&!!expeditionShip('recoveryCruiser1')&&s.phase==='berth'&&r.heard.includes('carrierBerth')"),true);
 run("const carrier=laneRoutePort(ferryName);flight.pos=berthFrame(carrier).exit;dockAt(carrier);save();startPilot('classic');");
 assert.equal(run("presidentialRoom()==='report'&&rescueLines('report').length===18&&p.credits===bank+10000&&p.mission.balancePaid===10000&&p.wardRecorder==='Kade'"),true);
 run("showPresidentialRoom();for(let i=0;i<18;i++)presidentialAction('next');");
 assert.equal(run("!p.mission&&p.credits===bank+10000&&!p.iversAboard&&p.wardRecorder==='Vigil'&&p.rank>=17"),true);
});

test('retail afterburners follow the berth, fit any hull and retain their purchased burn time',()=>{
 const run=game();
 run(`mode='station';p.port='Manhattan';p.credits=10000;p.rank=6;hardwareSection='thruster'`);
 assert.equal(run("hardwareSpec('thruster').id"),'yard');
 assert.equal(run("hardwareBody().includes('Towline thruster')"),false);
 assert.equal(run("fitHardware('thruster','tug')"),false);
 run("p.port='Kyoto Base'");
 assert.equal(run("fitHardware('thruster','relay')"),true);
 assert.equal(run('p.credits'),4000);
 run(`p=JSON.parse(JSON.stringify(p));p.port='Manhattan';fitHardware('thruster','yard')`);
 assert.equal(run("fitHardware('thruster','relay')"),true);
 assert.equal(run('p.credits'),4000);
 run(`launch(true);if(mode==='approach')finishApproach();world=[];ambient=()=>{};stick.boost=true;
 for(let i=0;i<120;i++)updateFlight(1/30);const longReserve=flight.thruster;
 stick.boost=false;for(let i=0;i<60;i++)updateFlight(1/60);const charged=flight.thruster;
 flight.thruster=.1;stick.boost=true;for(let i=0;i<10;i++)updateFlight(.1);`);
 assert.ok(Math.abs(run('longReserve')-90)<1e-6);
 assert.ok(Math.abs(run('charged')-100)<1e-6);
 assert.equal(run('flight.boost'),false);
 run('stick.boost=false;updateFlight(.1);stick.boost=true;updateFlight(.1)');
 assert.equal(run('flight.boost'),true);
 run("delete p.hardware;delete p.hardwareOwned");
 assert.equal(run("hardwareSpec('thruster').id"),'standard');
});

test('the Vigil quartermaster sells a subsidized thruster with the original rank and force',()=>{
 const run=game();
 run("mode='station';p=newPilot('classic');p.port='Battleship Night Ferry';p.credits=1000;p.rank=15");
 assert.equal(run("fitHardware('thruster','vigil')"),false);
 run("p.rank=16");
 assert.equal(run("fitHardware('thruster','vigil')"),true);
 assert.equal(run('p.credits'),900);
 assert.equal(run("hardwareSpec('thruster').drain"),5);
 assert.equal(run("Hardware.thruster.filter(s=>s.jacket).every(s=>s.speed===1&&s.tier===1)"),true);
});

test('eighty surveyed generators keep their capacity, recharge, rebuild, cutoff, power draw, field type and price',()=>{
 const run=game();
 // id, source capacity, source recharge per second, price. Flight shields are 0.15 of the source capacity.
 const table=[["vigil-heavy",3143.56,69.9,100],["graviton-1-light",600,13.3,1000],["graviton-1-heavy",654,14.5,1080],["graviton-1-freight",765.18,17,1270],["graviton-2-light",821,18.2,1720],["graviton-2-heavy",894.89,19.9,1860],["graviton-2-freight",1047.021,23.3,2190],["graviton-3-light",1124,25,3660],["graviton-3-heavy",1225.16,27.2,3950],["graviton-3-freight",1433.437,31.9,4650],["graviton-4-light",1539,34.2,7420],["graviton-4-heavy",1677.51,37.3,8010],["graviton-4-freight",1962.687,43.6,9420],["graviton-5-light",2107,46.8,14920],["graviton-5-heavy",2296.63,51,16110],["graviton-5-freight",2687.057,59.7,18940],["graviton-6-light",2884,64.1,28590],["graviton-6-heavy",3143.56,69.9,30880],["graviton-6-freight",3677.965,81.7,36310],["graviton-7-light",3948,87.7,49580],["graviton-7-heavy",4303.32,95.6,53550],["graviton-7-freight",5034.884,111.9,62970],["graviton-8-heavy",5890.36,130.9,118380],["molecular-1-light",450,10,1000],["molecular-1-heavy",490,10.9,1080],["molecular-1-freight",570,12.7,1270],["molecular-2-light",620,13.8,1720],["molecular-2-heavy",670,14.9,1860],["molecular-2-freight",790,17.6,2190],["molecular-3-light",840,18.7,3660],["molecular-3-heavy",920,20.4,3950],["molecular-3-freight",1080,24,4650],["molecular-4-light",1150,25.6,7420],["molecular-4-heavy",1260,28,8010],["molecular-4-freight",1470,32.7,9420],["molecular-5-light",1580,35.1,14920],["molecular-5-heavy",1720,38.2,16110],["molecular-5-freight",2020,44.9,18940],["molecular-6-light",2160,48,28590],["molecular-6-heavy",2360,52.4,30880],["molecular-6-freight",2760,61.3,36310],["molecular-7-light",2960,65.8,49580],["molecular-7-heavy",3230,71.8,53550],["molecular-7-freight",3780,84,62970],["molecular-8-light",4050,90,109610],["molecular-8-heavy",4420,98.2,118380],["molecular-8-freight",5170,114.9,139200],["molecular-9-light",5550,123.3,240960],["molecular-9-heavy",6050,134.4,260240],["molecular-9-freight",7080,157.3,306020],["positron-1-light",450,10,1000],["positron-1-heavy",490,10.9,1080],["positron-1-freight",570,12.7,1270],["positron-2-light",620,13.8,1720],["positron-2-heavy",670,14.9,1860],["positron-2-freight",790,17.6,2190],["positron-3-light",840,18.7,3660],["positron-3-heavy",920,20.4,3950],["positron-3-freight",1080,24,4650],["positron-4-light",1150,25.6,7420],["positron-4-heavy",1260,28,8010],["positron-4-freight",1470,32.7,9420],["positron-5-light",1580,35.1,14920],["positron-5-heavy",1720,38.2,16110],["positron-5-freight",2020,44.9,18940],["positron-6-light",2160,48,28590],["positron-6-heavy",2360,52.4,30880],["positron-6-freight",2760,61.3,36310],["positron-7-light",2960,65.8,49580],["positron-7-heavy",3230,71.8,53550],["positron-7-freight",3780,84,62970],["positron-8-light",4050,90,109610],["positron-8-heavy",4420,98.2,118380],["positron-8-freight",5170,114.9,139200],["positron-9-light",5550,123.3,240960],["positron-9-heavy",6050,134.4,260240],["positron-9-freight",7080,157.3,306020],["positron-10-light",7600,168.9,289150],["positron-10-heavy",8280,184,312280],["positron-10-freight",9690,215.3,367220]];
 assert.equal(table.length,80);assert.equal(run('ShieldMarkets.models.size'),80);
 for(const [id,capacity,recharge,price] of table){
  const m=JSON.parse(run(`JSON.stringify(ShieldMarkets.models.get('${id}'))`));
  assert.ok(Math.abs(m.shieldPoints-capacity*.15)<1e-3,id+' capacity');
  assert.ok(Math.abs(m.regen*m.shieldPoints-recharge*.15)<1e-6,id+' recharge');
  assert.deepEqual([m.price,m.rebuild,m.threshold],[price,12,.15],id);
  assert.equal(m.technology,id==='vigil-heavy'?'graviton':id.split('-')[0],id);
 }
 // Laser, photon and pulse; plasma and particle; tachyon and neutron against graviton, molecular and positron fields.
 const matrix={laser:[.8,1,1.2],photon:[.8,1,1.2],pulse:[.8,1,1.2],plasma:[1.2,.8,1],particle:[1.2,.8,1],tachyon:[1,1.2,.8],neutron:[1,1.2,.8]};
 for(const [kind,row] of Object.entries(matrix))assert.deepEqual(JSON.parse(run(`JSON.stringify(['graviton','molecular','positron'].map(t=>shieldFactor(t,'${kind}')))`)),row,kind);
 // registry, issued generator, reactor capacity. A rebuilding generator draws 10 units a second and an intact one draws nothing.
 const hulls=[["Starflier","graviton-1-light",1000],["Startracker","graviton-2-light",1800],["Hawk","graviton-4-light",3400],["Falcon","graviton-6-heavy",6400],["Eagle","graviton-7-heavy",10400],["Patriot","graviton-1-light",1300],["Defender","graviton-2-heavy",1500],["Rhino","graviton-1-freight",1300],["Cavalier","graviton-3-light",2100],["Crusader","graviton-3-heavy",2500],["Clydesdale","graviton-3-freight",1800],["Drake","graviton-4-light",2900],["Dragon","graviton-4-heavy",3400],["Drone","graviton-4-freight",2700],["Banshee","graviton-5-light",4700],["Valkyrie","graviton-6-heavy",5400],["Humpback","graviton-5-freight",4700],["Piranha","graviton-2-light",1800],["Barracuda","graviton-4-heavy",3400],["Hammerhead","graviton-7-heavy",7400],["Dagger","graviton-2-light",1800],["Stiletto","graviton-5-heavy",4700],["Sabre","graviton-7-heavy",10400],["Dromedary","graviton-4-freight",2900],["Legionnaire","graviton-3-light",2500],["Centurion","graviton-7-heavy",8900],["Titan","graviton-8-heavy",11900],["Bloodhound","graviton-2-light",1500],["Wolfhound","graviton-4-heavy",3400],["Mule","graviton-2-freight",1800],["Anubis","vigil-heavy",4000]];
 assert.equal(hulls.length,31);
 for(const [registry,kit,reactor] of hulls){
  run(`p.ship=U.ships.findIndex(s=>s.registry==='${registry}');p.shipyardFittings=true;delete p.hardware.shield;
   var issued=hardwareSpec('shield'),full=maxShield();p.shield=0;p.shieldCharge=0;p.shieldRecovery=12;flight.energy=100;updateShieldRecovery(1);
   var rebuilding=100-flight.energy,held=p.shield;p.shield=full;delete p.shieldCharge;p.shieldRecovery=0;flight.energy=100;updateShieldRecovery(1)`);
  assert.equal(run('issued.id'),kit,registry);assert.equal(run('ShieldMarkets.reactor(ship())'),reactor,registry);
  assert.ok(Math.abs(run('rebuilding')-1000/reactor)<1e-9,registry+' rebuild draw');assert.equal(run('held'),0);assert.equal(run('flight.energy'),100);
 }
});
test('retail shield dealers enforce three distinct casings and preserve hull-package fittings',()=>{
 const run=game();run(`mode='station';p.port='Manhattan';p.rank=40;p.credits=10000`);
 assert.equal(run("hardwareSpec('shield').id"),'graviton-1-light');
 assert.equal(run('maxShield()'),90);
 assert.equal(run("fitHardware('shield','graviton-2-heavy')"),false);
 assert.equal(run("fitHardware('shield','molecular-2-light')"),false);
 assert.equal(run("fitHardware('shield','graviton-2-light')"),true);
 assert.equal(run('p.credits'),8280);
 run("p.port='Ryuku Base';fitHardware('shield','graviton-1-light');p=JSON.parse(JSON.stringify(p))");
 assert.equal(run("fitHardware('shield','graviton-2-light')"),true);
 assert.equal(run('p.credits'),8280);
 run('p.ship=7');assert.equal(run("hardwareSpec('shield').id"),'graviton-1-freight');
 run('p.ship=26');assert.equal(run("hardwareSpec('shield').id"),'graviton-8-heavy');
 assert.equal(run("localHardwareOffer('shield',hardwareSpec('shield'))"),false);
 assert.equal(run("p.hardwareOwned.shield.length"),1);
 assert.equal(run("U.ships.slice(0,31).every(h=>hardwareFits(ShieldMarkets.kit(h),h))"),true);
 assert.equal(run('ShieldMarkets.models.size'),80);
});

test('a retail generator draws power while offline and restores protection at the timer and charge thresholds',()=>{
 for(const hz of [30,60,144]){
  const run=game();run(`p.shield=maxShield()*.14;shieldCollapsed(maxShield());const stored=p.shieldCharge;
   p.hull=100;takeHit(5);const exposedHull=p.hull;
   flight.energy=100;for(let i=0;i<${hz*6};i++)updateShieldRecovery(1/${hz});
   const half=p.shieldCharge;const left=p.shieldRecovery;
   p=JSON.parse(JSON.stringify(p));flight=newFlight();for(let i=0;i<${hz*6+1};i++)updateShieldRecovery(1/${hz});`);
  assert.ok(run('exposedHull')<100);
  assert.ok(Math.abs(run('left')-6)<1e-7);
  assert.ok(Math.abs(run('half-stored')-11.97)<1e-7);
  assert.ok(Math.abs(run('p.shield-stored')-(12+1/hz)*1.995)<1e-7);
  assert.equal(run('p.shieldCharge'),undefined);
 }
 const run=game();run(`p.shield=0;shieldCollapsed(90);flight.energy=0;updateShieldRecovery(15)`);
 assert.equal(run('p.shield'),0);
 run('flight.energy=100;updateShieldRecovery(1);p.bats=1;useSupply("bat")');
 assert.equal(run('p.bats'),0);assert.equal(run('p.shieldRecovery'),0);
 assert.equal(run('p.shieldCharge'),undefined);
 assert.ok(Math.abs(run('p.shield')-(1.995+90*.65))<1e-7);
});

test('ordnance counters keep cartridges with their own feeds across purchases, refits and saves',()=>{
 const run=game();run(`mode='station';p.port='Manhattan';p.rank=10;p.credits=6500;
 const mineCount=p.mines;fitHardware('mine','scentline');const unloaded=p.mines;
 buyOrdnance('mine','scentline');fitHardware('mine','mooring');buyOrdnance('mine','scentline');
 p=JSON.parse(JSON.stringify(p));fitHardware('mine','scentline');`);
 assert.equal(run('unloaded'),0);assert.equal(run('p.mines'),6);
 assert.equal(run('p.credits'),6500-860-500-6*43);
 run(`fitHardware('mine','standard');p.port='Ryuku Base';let money=p.credits`);
 assert.equal(run('p.mines'),run('mineCount'));
 assert.equal(run("buyOrdnance('mine','scentline')"),false);
 assert.equal(run("fitHardware('mine','scentline')"),true);
 assert.equal(run('p.mines'),6);assert.equal(run('p.credits'),run('money'));
 assert.equal(run("fitHardware('mine','serration')"),false);
});

test('ten surveyed mines keep their yield, seeker, drag, fuse, lifetime, interlock, cycle and price',()=>{
 const run=game();
 // id, dropper cr, round cr, hull yield, top speed m/s. Every source mine has no energy yield, a 16 m
 // blast, a 4 m fuse, a 400 m seeker, 200 m/s² acceleration, 0.4 drag, a 10 s life, a 4 s owner
 // interlock, a 1 s dropper cycle and a 20 m/s ejection.
 const table=[['mooring',500,25,326,60],['heelhook',1830,91.5,498,60],['mudpike',7460,373,808,60],['gavel',24790,1239.5,1394,60],['klaxon',120480,6024,3260,60],
  ['scentline',860,43,408,80],['wirefin',3710,185.5,632,80],['auger',14300,715,1054,80],['shears',54810,2740.5,2120,80],['serration',144580,7229,3912,80]];
 assert.equal(run('Hardware.mine.filter(m=>m.cartridge).length'),table.length);
 for(const [id,price,round,yieldPoints,speed] of table){
  const m=JSON.parse(run(`JSON.stringify(Hardware.mine.find(m=>m.id==='${id}'))`));
  assert.deepEqual([m.price,m.roundPrice,m.speed,m.radius,m.trigger,m.seek,m.accel,m.drag,m.lifetime,m.ownerSafe,m.refire],[price,round,speed,16,4,400,200,.4,10,4,1],id);
  // Hull yield on the flight scale of 0.15. A warhead without an energy yield takes half of that from a shield.
  assert.ok(Math.abs(m.damage-yieldPoints*.15)<1e-9&&Math.abs(m.shieldDamage-yieldPoints*.075)<1e-9,id);
  assert.equal(run(`cartridges.get('mine/${id}').price`),Math.round(round));
  run(`p.hardware.mine='${id}';p.rank=40;p.ship=26;p.mines=1;world=[];simTime=0;flight.vel=[0,0,0];flight.mineReady=0;useSupply('mine');var laid=world.find(e=>e.kind==='mine')`);
  assert.equal(run('laid.mineSpec.id'),id);assert.ok(Math.abs(run('V.len(laid.vel)')-20)<1e-9,id+' ejection');
  assert.deepEqual(JSON.parse(run('JSON.stringify([laid.life,laid.safeUntil,flight.mineReady])')),[10,4,1],id);
 }
});
test('three surveyed flares keep their diversion chance, reach, burn, drag, cycle and price',()=>{
 const run=game();
 // id, dispenser cr, round cr, diversion %. Every source flare reaches 1,000 m, burns 3 s, has 0.5 drag,
 // leaves at 10 m/s and cycles in 0.25 s.
 const table=[['spangle',500,25,70],['picket-flare',1500,30,80],['whitecap',2500,40,90]];
 assert.equal(run('Hardware.countermeasure.filter(m=>m.cartridge).length'),table.length);
 for(const [id,price,round,chance] of table){
  const m=JSON.parse(run(`JSON.stringify(Hardware.countermeasure.find(m=>m.id==='${id}'))`));
  assert.deepEqual([m.price,m.roundPrice,m.chance,m.radius,m.lifetime,m.drag,m.refire],[price,round,chance/100,1000,3,.5,.25],id);
  assert.equal(run(`cartridges.get('countermeasure/${id}').price`),round);
  for(const hz of [30,144]){
   run(`p.hardware.countermeasure='${id}';p.rank=40;p.ship=26;p.cm=1;world=[];bolts=[];simTime=0;flight.vel=[0,0,0];flight.countermeasureReady=0;useSupply('cm');
    var flare=world.find(e=>e.kind==='decoy'),from=flare.pos.slice(),speed=V.len(flare.vel),cycle=flight.countermeasureReady,cover=flare.coverage,burn=flare.life;
    for(let i=0;i<${hz};i++)updateCountermeasure(flare,1/${hz})`);
   assert.ok(Math.abs(run('speed')-10)<1e-9,id+' ejection');assert.deepEqual(JSON.parse(run('JSON.stringify([cycle,cover,burn])')),[.25,1000,3]);
   assert.ok(Math.abs(run('V.len(flare.vel)')-10*Math.exp(-.5))<1e-9&&Math.abs(run('dist(from,flare.pos)')-20*(1-Math.exp(-.5)))<1e-9,id+' drag at '+hz+' Hz');
   run(`for(let i=0;i<${2*hz+2};i++)updateCountermeasure(flare,1/${hz})`);assert.equal(run('flare.dead'),true);
  }
 }
 assert.equal(run('roundLimit'),50);
});
test('a retail dropper ejects from the fitted tube, cycles once per second and follows the nearest ship',()=>{
 const run=game();run(`p.hardware.mine='scentline';p.mines=3;world=[];simTime=0;
 const rack=ordnanceRack('mine'),ally=add('traffic','Recovery tug',V.add(rack.outlet,[0,0,-38]),{model:0,scale:2,r:7,shield:1000,health:1000,gunIndex:0,faction:'Zoners'});
 useSupply('mine');useSupply('mine');const mine=world.find(e=>e.kind==='mine'),startGap=dist(rack.outlet,mine.pos),before=p.shield;
 let peak=0;for(let i=0;i<90&&!mine.dead;i++){simTime+=1/60;updateMine(mine,1/60);peak=Math.max(peak,V.len(mine.vel))}
 const hit=mine.dead&&ally.shield<1000;
 simTime=1.1;const next=ordnanceRack('mine');useSupply('mine');`);
 assert.equal(run('startGap'),0);assert.equal(run('hit'),true);
 assert.ok(run('peak')>20&&run('peak')<=80.001);
 assert.equal(run('p.shield'),run('before'));assert.equal(run('p.mines'),1);
 assert.ok(run('dist(next.outlet,rack.outlet)')>.1);
});

test('each retail flare attempts diversion once per incoming missile and enforces its ejection interval',()=>{
 const run=game();run(`p.hardware.countermeasure='spangle';p.cm=6;world=[];bolts=[];simTime=0;
 launchBolt(V.add(flight.pos,[0,0,100]),[0,0,10],{who:'enemy',track:1});
 let rolls=0;Math.random=()=>{rolls++;return .8};
 useSupply('cm');const decoy=world[0];let after=rolls;
 for(let i=0;i<10;i++)updateCountermeasure(decoy,.01);
 const first=bolts[0].decoy===undefined&&rolls===after;
 useSupply('cm');const stock=p.cm;simTime=.26;Math.random=()=>.69;useSupply('cm');`);
 assert.equal(run('first'),true);assert.equal(run('stock'),5);assert.equal(run('p.cm'),4);
 assert.equal(run('bolts[0].decoy===world[1].id'),true);
});

test('Hollow Dawn restores the 23 burial flights, their hazardous passage and four source manifests',()=>{
 const run=game();run(`p.system='Omicron Alpha';spawnLocal();
 const wrecks=world.filter(e=>e.burialSerial&&!e.hunterWreck),hole=laneRoutePort('hole:Unknown Alpha');
 const cloud=environmentAt(hole.pos),hollow=environmentAt([26742,0,-19038]);
 const loaded=wrecks.filter(e=>e.burialWeapon);
 const hull=dawnWreckHull(wrecks[0]),other=dawnWreckHull(wrecks[1]);`);
 assert.equal(run('wrecks.length'),23);assert.equal(run('loaded.length'),4);
 assert.deepEqual([...run('loaded.map(e=>e.burialSerial)')],[16,17,18,23]);
 assert.ok(run('dist(hole.pos,[0,0,0])')>28000);assert.equal(run('cloud.sensorRange'),1400);
 assert.equal(run('hollow.sensorRange'),4000);assert.ok(run('cloud.radiation>0'));
 assert.ok(run('hull.p===other.p&&hull.c[0]!==other.c[0]&&hull.e.every(v=>v===0)'));
 run("p=JSON.parse(JSON.stringify(p));delete p.dawnBurialChart;p.loc={pos:[0,0,0]};p.port=null;spawnLocal(true)");
 assert.equal(run('world.some(e=>e.burialSerial)'),false);
});

test('gunfire and beams open the sealed cradles once and each recovered lot survives a reload',()=>{
 const run=game();run(`p.system='Omicron Alpha';p.discovered={'Omicron Alpha/Outcast wreck':true};spawnLocal();enterFlight();
 let wreck=world.find(e=>e.burialSerial===16),axis=[0,0,1],from=V.add(wreck.pos,[0,0,-80]);
 const shot={who:'player',age:0,ttl:1,damage:18,col:'#fff',vel:[0,0,700]};
 const hit=projectileImpact(shot,from,V.add(wreck.pos,[0,0,65]));applyProjectileImpact(shot,hit);
 openDawnStores(wreck,wreck.pos);const pods=world.filter(e=>e.burialSlot!==undefined);
 const recoveredGun=dawnManifest(wreck)[0];collectDawnStore(pods[0]);collectDawnStore(pods[0]);
 p=JSON.parse(JSON.stringify(p));spawnLocal(true);wreck=world.find(e=>e.kind==='wreck'&&e.burialSerial===16);
 const remaining=world.filter(e=>e.burialSlot!==undefined);remaining.forEach(collectDawnStore);
 const dry=world.find(e=>e.burialSerial===1);openDawnStores(dry,dry.pos);
 const second=world.find(e=>e.burialSerial===17);fireBeam(V.add(second.pos,[0,0,-80]),axis,{range:160,damage:10,beamLife:.2,beamWidth:.2,color:'#fff'},0);
 world.filter(e=>e.burialSerial===17&&e.burialSlot!==undefined).forEach(collectDawnStore);`);
 assert.equal(run('pods.length'),4);assert.equal(run('remaining.length'),3);
 assert.equal(run('recoveredGun.count'),1);assert.equal(run('inventoryCounts()[recoveredGun.index]'),1);
 assert.equal(run('p.dawnStores[16].claimed'),15);assert.equal(run('p.dawnStores[17].claimed'),15);
 assert.equal(run('p.dawnStores[1]'),undefined);
 assert.equal(run('p.hardwareSpares.serration'),1);assert.equal(run('p.nullRounds'),20);
 assert.equal(run('p.ordnanceLocker.mine.serration'),10);
});

test('the Hollow Crown trial holds survive partial tractors, separate graveyards and the old expedition save',()=>{
 const run=game();run(`p.system='Omicron Gamma';p.discovered={'Omicron Gamma/Lost expedition':true};spawnLocal();
 const first=world.find(e=>e.burialSerial===1),hunter=world.find(e=>e.hunterWreck);
 const counts=world.filter(e=>e.burialSerial).length,total=world.filter(e=>e.burialSerial&&!e.hunterWreck).flatMap(dawnManifest).filter(l=>l.kind==='freight').reduce((n,l)=>n+l.count,0);
 const hunterLoads=dawnManifest(hunter),fog=environmentAt(first.pos),fix=laneRoutePort('hole:Unknown Gamma').pos;
 openDawnStores(first,first.pos);p.cargo={'Water':holdSize()-3};
 let box=world.find(e=>e.lotKind==='freight');collectDawnStore(box);collectDawnStore(box);
 const partial=p.cargo.Artifacts;p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 box=world.find(e=>e.lotKind==='freight');const label=box.name;p.cargo.Water=0;collectDawnStore(box);
 world.filter(e=>e.burialSlot===0).forEach(collectDawnStore);spawnLocal(true);
 p.system='Omicron Alpha';spawnLocal();const dawnHunter=world.find(e=>e.hunterWreck);`);
 assert.equal(run('counts'),17);assert.equal(run('total'),320);
 assert.equal(run('hunterLoads[0].count'),1);assert.ok(run('U.guns[hunterLoads[1].index].turret'));
 assert.equal(run('partial'),3);assert.equal(run('label'),'Artifacts × 17');
 assert.equal(run('p.cargo.Artifacts'),20);assert.equal(run('p.crownStores[1].claimed'),3);
 assert.equal(run('p.dawnStores'),undefined);assert.equal(run('dawnManifest(dawnHunter)[0].count'),2);
 assert.equal(run('dawnHunter.burialWeapon'),'PROMETHEUS');assert.equal(run('fog.sensorRange'),2000);
 assert.ok(run('fog.radiation')>2);assert.ok(run('V.len(fix)')>50000);
});

test('frontier crossings bring one four-ship wing with three working emitters and keep attrition on reload',()=>{
 const run=game();run(`p.system='Omicron Gamma';spawnLocal();enterFlight();
 const gate=laneRoutePort('hole:Unknown Gamma');flight.pos=gate.pos.slice();Math.random=()=>.1;
 updateFrontierPatrol(24);const quiet=world.every(e=>e.frontierSlot==null);updateFrontierPatrol(1);
 const wing=world.filter(e=>e.frontierSlot!=null),leader=wing[0],guns=npcWeaponMounts(leader);
 const axis=V.basis(leader.yaw)[2];fireNpcGuns(leader,axis,null,false,V.add(leader.pos,V.mul(axis,300)),.016);
 const volleys=bolts.filter(b=>b.source===leader.id);flight.pos=V.add(leader.pos,[0,0,-50]);scanShip(leader);
 leader.health-=54;wing[2].dead=true;saveFrontierPatrol();p=JSON.parse(JSON.stringify(p));
 spawnLocal(true);const survivors=world.filter(e=>e.frontierSlot!=null);updateFrontierPatrol(42);`);
 assert.equal(run('quiet'),true);assert.equal(run('wing.length'),4);assert.equal(run('guns.length'),3);
 assert.equal(run('leader.shield'),0);assert.equal(run('volleys.length'),3);
 assert.equal(run('leader.scanReport.ship'),'Choir interceptor');assert.equal(run('leader.scanReport.weapon'),'Choir strike emitter');
 assert.equal(run('leader.scanReport.cargo["Choir Harmonic Bore"]'),1);
 assert.ok(run('volleys.every(b=>Math.abs(V.len(b.vel)-750)<.01&&b.ttl===.8)'));
 assert.equal(run('survivors.length'),3);assert.equal(run('survivors[0].health'),run('leader.health'));
 assert.equal(run('survivors.every(e=>e.frontierSlot!==2)'),true);
});

test('alien weapon recovery rolls independently by net worth and the two prizes persist until tractored',()=>{
 const run=game();run(`p.system='Omicron Alpha';spawnLocal();enterFlight();flight.pos=[27325,0,-7711];
 Math.random=()=>.1;updateFrontierPatrol(25);const actor=world.find(e=>e.frontierSlot===0);
 const funds=p.credits,baseline=pilotWorth();p.credits+=646965-baseline;
 const ineligible=releaseFrontierWeapons(actor,()=>0);
 p.credits+=323483;let chances=[.049,.051];releaseFrontierWeapons(actor,()=>chances.shift());
 const first=world.filter(e=>e.frontierPrize);p.credits+=646965;
 chances=[.099,.099];releaseFrontierWeapons(actor,()=>chances.shift());
 saveFrontierPatrol();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 const prizes=world.filter(e=>e.frontierPrize);
 p.cargo.Water=holdSize();const cargo=prizes[0];flight.pos=V.add(cargo.pos,[0,0,-12]);focusId=cargo.id;collect(true);
 saveFrontierPatrol();spawnLocal(true);
 const smuggled=U.guns.filter(g=>g.registry==='Nomad Energy Blaster'||g.registry==='Nomad Energy Cannon');`);
 assert.equal(run('ineligible'),null);assert.equal(run('first.length'),1);
 assert.equal(run('U.guns[first[0].equipmentIndex].registry'),'Nomad Energy Blaster');
 assert.equal(run('prizes.length'),3);assert.equal(run('world.filter(e=>e.frontierPrize).length'),2);
 assert.equal(run('smuggled.every(g=>g.energy===0&&g.missionLoot&&g.yards.length===0)'),true);
 assert.equal(run('inventoryCounts()[cargo.equipmentIndex]'),1);
 assert.ok(run('p.cargo.Water===holdSize()&&load()===holdSize()'));
});

test('the four frontier encounter volumes meet the actual jump exits without embedding the pilot',()=>{
 const run=game();run(`const visits=[];
 for(const [system,far] of [['Omicron Gamma','Unknown Gamma'],['Omicron Alpha','Unknown Alpha']]){
  p=newPilot('free');p.system=system;spawnLocal();enterFlight();
  for(const destination of [far,system]){
   const aperture=laneRoutePort('hole:'+destination);flight.pos=V.add(aperture.pos,[0,0,-40]);
   focusId=aperture.id;interact(aperture);for(let t=0;t<100&&transit;t++)updateTransit(.05);
   if(p.system!==destination)throw Error(system+' could not enter '+destination);
   const area=frontierArea(),clear=world.filter(e=>e.kind==='planet').every(e=>dist(e.pos,flight.pos)>e.r+pilotModelRadius());
   visits.push([p.system,!!area&&dist(flight.pos,area.center)<area.radius,clear]);
  }
 }`);
 for(const [name,patrol,clear] of run('visits')){assert.equal(patrol,true,name);assert.equal(clear,true,name)}
});

test('the ammunition desk trades unfitted rounds by unit and counts the active magazine only once',()=>{
 const run=game();run(`mode='station';p.port='Manhattan';p.credits=80000;
 const id='mine/heelhook',weapon=cartridges.get(id),initial=p.credits,worth=pilotWorth();
 const bought=tradeRounds(id,7),paid=initial-p.credits,worthAfter=pilotWorth();
 const fraction=tradeRounds(id,.5),negative=tradeRounds(id,-1),tooMany=tradeRounds(id,44);
 p.slot='classic';p.chapter=0;beginStoryInterval();p.rank=1;p.credits=0;
 const locked=tradeRounds(id,1),sold=tradeRounds(id,5,true),excess=tradeRounds(id,3,true);
 const i=p.secondary,loaded=roundsAboard(cartridges.get('launcher/'+i));(p.ammo??={})[i]=9999;
 const before=pilotWorth();p.ammo[i]=0;const after=pilotWorth();`);
 assert.equal(run('bought'),true);assert.equal(run('paid'),7*92);assert.equal(run('worthAfter'),run('worth'));
 assert.ok(run('!fraction&&!negative&&!tooMany&&!locked&&!excess&&sold'));
 assert.equal(run('p.credits'),460);assert.equal(run('roundsAboard(weapon)'),2);
 assert.equal(run('before'),run('after'));
 assert.ok(run("p.notebook[JSON.stringify(['cartridge',id])].name===weapon.name&&!p.hardwareOwned?.mine?.includes('heelhook')"));
 run(`mode='flight';p.port=null;const forged=tradeRounds(id,1,true);`);assert.equal(run('forged'),false);
});

test('service bay and wreck recovery respect each ammunition bin and preserve uncollected rounds',()=>{
 const run=game();run(`mode='station';p.port='Manhattan';p.credits=100000;p.missiles=49;refreshStation=()=>{};
 const wallet=p.credits,unit=U.secondaries[p.secondary].ammoPrice;equipAction('supply','missiles');equipAction('supply','missiles');
 const loaded=p.missiles,charge=wallet-p.credits;p.port=null;p.system='Omicron Alpha';spawnLocal();enterFlight();
 p.nullRounds=48;const m=cartridges.get('mine/serration');writeRounds(m,49);
 let wreck=world.find(e=>e.burialSerial===16);openDawnStores(wreck,wreck.pos);
 world.filter(e=>e.burialSerial===16&&['mines','warheads'].includes(e.lotKind)).forEach(collectDawnStore);
 const left={...p.dawnStores[16].roundsLeft},afterMines=roundsAboard(m),afterHeads=p.nullRounds;
 p=JSON.parse(JSON.stringify(p));spawnLocal(true);const recover=world.filter(e=>e.burialSerial===16&&['mines','warheads'].includes(e.lotKind));
 const labels=recover.map(e=>e.name);writeRounds(m,43);p.nullRounds=41;recover.forEach(collectDawnStore);
 recordPilotInventory();const entry=p.notebook[JSON.stringify(['cartridge','null-letter'])];`);
 assert.equal(run('loaded'),50);assert.equal(run('charge'),run('unit'));
 assert.deepEqual({...run('left')},{2:4,3:8});assert.equal(run('afterMines'),50);assert.equal(run('afterHeads'),50);
 assert.deepEqual(Array.from(run('labels')),['Serration mines × 4','Null Letter warheads × 8']);
 assert.equal(run('roundsAboard(m)'),47);assert.equal(run('p.nullRounds'),49);
 assert.ok(run('validNotebookEntry(entry)&&notebookModel(entry,renderer).mesh.p.length>0&&recover.every(e=>e.dead)'));
});

test('the Veil leaves full-bin ammunition in the wreck without awarding its prototype twice',()=>{
 const run=game();run(`p.system='Sigma-13';spawnLocal();enterFlight();
 const f=world.find(e=>e.entry==='Sigma-13/Old Imperial wreck'),index=U.guns.findIndex(g=>g.name===f.loot);
 const mine=cartridges.get('mine/mooring');writeRounds(mine,49);
 recoverVeilFighter(f);const first=roundsAboard(mine),waiting=p.veilMagazines[f.entry][mine.id];
 p=JSON.parse(JSON.stringify(p));spawnLocal(true);const here=world.find(e=>e.entry===f.entry);
 writeRounds(mine,2);recoverVeilFighter(here);recoverVeilFighter(here);`);
 assert.equal(run('first'),50);assert.equal(run('waiting'),19);assert.equal(run('roundsAboard(mine)'),21);
 assert.ok(run('here.salvaged&&p.discovered[f.entry]&&inventoryCounts()[index]===2&&!p.veilMagazines[f.entry]'));
});

test('the two outer survey charts preserve historical holds, old finds and separate saved records',()=>{
 const run=game();run(`p.system='Omicron Theta';p.port=null;
 const old='Omicron Theta/Abandoned prototype',oldKey=locationKey({entry:old});p.discovered={[old]:true};
 p.localDiscoveries={[oldKey]:{system:p.system,kind:'wreck',name:'Abandoned prototype',position:[0,0,0]}};
 recordObservation('wreck',[p.system,'Abandoned prototype'],'Abandoned prototype','Old survey');
 spawnLocal();enterFlight();const gannet=world.find(e=>e.name==='Gannet Survey'),ledger=world.find(e=>e.name==='Red Ledger');
 const historicFix=p.localDiscoveries[locationKey(ledger)],note=p.notebook[JSON.stringify(['wreck',[p.system,ledger.name]])];
 const remainingGun=dawnManifest(ledger)[0].count;openDawnStores(gannet,gannet.pos);const pod=world.find(e=>e.outerWreck&&e.lotKind==='freight');
 p.cargo.Water=holdSize()-4;collectDawnStore(pod);const cases=graveState(gannet).remaining;
 p.system='Tau-37';spawnLocal();const pearl=world.find(e=>e.name==='Pearl Diver'),winter=world.find(e=>e.name==='Long Winter');
 const independent=!graveState(pearl);openDawnStores(pearl,pearl.pos);
 const headings=[pearl.pitch,pearl.yaw,pearl.roll].map(n=>Math.round(n*180/Math.PI));
 const wload=dawnManifest(winter).map(l=>l.count),pfix=pearl.pos.slice();
 p.system='Omicron Theta';spawnLocal(true);const again=world.find(e=>e.name===gannet.name);
 const freight=world.find(e=>e.outerWreck&&e.lotKind==='freight');`);
 assert.equal(run('remainingGun'),1);assert.equal(run('cases'),16);assert.equal(run('independent'),true);
 assert.ok(run("note.outerWreck&&historicFix.name===ledger.name&&historicFix.position.join()===ledger.pos.join()&&!p.localDiscoveries[oldKey]"));
 assert.deepEqual(Array.from(run('wload')),[2,2]);assert.deepEqual(Array.from(run('pfix')),[363,74,-26430]);
 assert.deepEqual(Array.from(run('headings')),[40,30,20]);assert.equal(run('freight.name'),'Artifacts × 16');
});

test('survey mining fields stream persistent native cells and leave each wreck clear',()=>{
 const run=game();run(`const results=[];for(const system of ['Omicron Theta','Tau-37']){
  p=newPilot('free');p.system=system;spawnLocal();enterFlight();
  for(const w of world.filter(e=>e.outerWreck&&e.kind==='wreck')){
   flight.pos=V.add(w.pos,[0,0,-50]);updateEnvironment(0);
   const n=world.filter(e=>e.outerRockCell),sample=n[0],coords=sample.pos.join(),key=sample.spireStone;
   const distinct=new Set(n.map(e=>e.geologySeed)).size,open=n.every(e=>dist(w.pos,e.pos)>w.r+e.r+60);
   (p.spireMined??={})[key]=true;
   const neighbors=n.slice(1,8).map(e=>e.spireStone+' '+e.pos.join()).sort().join('|');
   flight.pos=[-95000,50000,-95000];updateEnvironment(0);const left=world.some(e=>e.outerRockCell);
   flight.pos=V.add(w.pos,[0,0,-50]);updateEnvironment(0);
   results.push(n.length>100&&distinct===n.length&&open&&!left&&environment.sensorRange<1900&&environment.cloudScatter&&
    !world.some(e=>e.spireStone===key)&&neighbors===world.filter(e=>e.outerRockCell).slice(0,7).map(e=>e.spireStone+' '+e.pos.join()).sort().join('|'));
  }
 }`);
 assert.deepEqual(Array.from(run('results')),[true,true,true,true]);
});

test('the colony sleeper has a navigable drive bell, breached flank and intact pressure hull',()=>{
 const run=game();run(`p.system='Omicron Alpha';p.port=null;spawnLocal();enterFlight();
 const wreck=world.find(e=>e.alborada),axes=V.basis(wreck.yaw,wreck.pitch,wreck.roll);
 const at=(x,y,z)=>mountToWorld([x,y,z],wreck.pos,axes,1);
 const cast=(from,to)=>weaponRayContact(from,V.unit(V.sub(to,from)),wreck,dist(from,to));
 const aft=at(0,0,-645),deck=at(0,0,0),outside=at(200,0,0);
 const nose=cast(aft,at(0,0,560)),port=cast(deck,at(-210,0,0));
 const travel=(a,b)=>{flight.pos=b.slice();sweepFlightSolids(a,b);return dist(flight.pos,b)};
 const drive=travel(aft,deck),breach=travel(deck,outside),wall=travel(deck,at(-210,0,0));
 focusId=wreck.id;flight.pos=aft;scanTarget();const distant=p.alboradaRegister;
 flight.pos=deck;const funds=p.credits;scanTarget();const member=Object.values(p.notebook).find(e=>e.alborada);
 const note=notebookNote(member);p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 const restored=world.find(e=>e.alborada),settlement=laneRoutePort('Malta');`);
 assert.ok(run('nose.distance>1100&&nose.distance<1145'));
 assert.ok(run('port.distance>45&&port.distance<110'));
 assert.equal(run('drive'),0);assert.equal(run('breach'),0);assert.ok(run('wall>100'));
 assert.equal(run('distant'),undefined);assert.match(run('note'),/Two columns/);
 assert.ok(run('p.alboradaRegister&&p.credits===funds&&restored.entry===wreck.entry'));
 assert.equal(run('settlement.r'),51000);
});

test('colony debris follows its seeded metal field and legacy pilots retain their current horizon',()=>{
 const run=game();run(`p.system='Omicron Alpha';p.port=null;p.loc={pos:[400,50,-1300]};
 spawnLocal(true);const legacy=laneRoutePort('Malta').r,missing=!world.some(e=>e.alborada);
 spawnLocal(false);enterFlight();const plates=world.filter(e=>e.colonyPlate);
 const piece=plates[0],neighbors=plates.slice(1,7).map(e=>e.spireStone+' '+e.pos.join());
 const haze=environmentAt(alboradaSite);
 (p.spireMined??={})[piece.spireStone]=true;flight.pos=piece.pos.slice();updateAlboradaDrift(.01);
 const drifting=flight.alboradaDrift.length;
 flight.pos=alboradaSite.slice();updateAlboradaDrift(.01);
 p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 const saved=world.filter(e=>e.colonyPlate);`);
 assert.ok(run('legacy<3000&&missing&&p.copperHorizon===1'));
 assert.ok(run('plates.length>100&&new Set(plates.map(e=>e.model)).size>=24&&plates.every(e=>e.good==="Scrap Metal")'));
 assert.ok(run('haze.cloudScatter&&haze.density>0&&haze.sensorRange===Infinity&&!haze.labels.length'));
 assert.equal(run('drifting'),10);assert.ok(run('!flight.alboradaDrift'));
 assert.ok(run('!saved.some(e=>e.spireStone===piece.spireStone)&&neighbors.every((s,i)=>s===saved[i].spireStone+" "+saved[i].pos.join())'));
});

test('Hollow Dawn has five clear horizons, a working landing ring and four charted jump passages',()=>{
 const run=game();run(`p.system='Omicron Alpha';p.port=null;spawnLocal();enterFlight();
 const worlds=world.filter(e=>e.kind==='planet'),home=laneRoutePort('Malta'),ring=berthFrame(home);
 const clearances=[];
 for(let i=0;i<worlds.length;i++)for(const b of worlds.slice(i+1))clearances.push(dist(worlds[i].pos,b.pos)-worlds[i].r-b.r);
 const portals=world.filter(e=>e.kind==='hole'),wrecks=world.filter(e=>e.kind==='wreck');
 const approach=world.filter(e=>!e.dead&&e.kind!=='planet').every(e=>dist(e.pos,dawnSun.pos)>dawnSun.lethalRadius+e.r);
 const arrivalClear=dist(flight.pos,dawnSun.pos)>dawnSun.atmosphere;
 const coronal=environmentAt([5999,0,0]),outer=environmentAt([6100,0,0]);
 const openings=[ring.mouth,...portals.map(e=>e.pos),...wrecks.map(e=>e.pos)];
 const contact=worlds.filter(e=>e.uninhabited).map(e=>{
  flight.pos=V.add(e.pos,[0,0,-e.r-900]);flight.notebookCheck=0;updateEnvironment(0);updateNotebookSightings();
  const record=p.notebook[JSON.stringify(['planet',[p.system,e.name]])],surface=planetSurfacePath(e,p.system);
  return [e.name,!!record&&notebookModel(record,{sphere:sphereMesh()}).texture===surface,
   Math.round(dist(navigationPoint(e),e.pos)-e.r),!hasFixedBerth(e),notebookNote(record)];
 });`);
 assert.equal(run('worlds.length'),5);assert.ok(run('clearances.every(d=>d>2500)'),JSON.stringify(run('clearances')));
 assert.deepEqual(Array.from(run('ring.mouth')).map(Math.round),[-13794,0,10658]);
 assert.ok(run('arrivalClear&&approach&&coronal.stellarDamage===10000&&!outer.stellarDamage'));
 assert.ok(run('worlds.every(e=>dist(e.pos,dawnSun.pos)-e.r>dawnSun.atmosphere+2500)'));
 assert.equal(run('portals.length'),4);assert.ok(run('openings.every(pt=>worlds.every(w=>dist(w.pos,pt)-w.r>180))'));
 for(const [name,registered,clearance,remote,note] of run('contact')){
  assert.ok(registered,name);assert.equal(clearance,1100,name);assert.ok(remote,name);assert.ok(note.length>85,name);
 }
});

test('a pilot in the older Alborada chart finishes the saved flight before adopting the new world fixes',()=>{
 const run=game();run(`p.system='Omicron Alpha';p.port=null;p.dawnBurialChart=1;p.copperHorizon=1;
 p.loc={pos:[-7511,20,26090]};spawnLocal(true);
 const before=world.filter(e=>e.kind==='planet').length,oldRing=berthFrame(laneRoutePort('Malta')).mouth;
 const position=flight.pos.slice(),jump=laneRoutePort('hole:Omicron Theta');rememberLocation(jump);
 p.port='Alborada Anchorage';spawnLocal(true);
 const next=world.filter(e=>e.kind==='planet').length,after=laneRoutePort('hole:Omicron Theta');
 const saved=p.localDiscoveries[locationKey(after)];`);
 assert.equal(run('before'),1);assert.equal(run('next'),5);
 assert.deepEqual(Array.from(run('position')),[-7511,20,26090]);
 assert.deepEqual(Array.from(run('saved.position')),[29920,0,10442]);
});

test('pilot and merchant plot a tangent when the Hollow Dawn primary lies across their course',()=>{
 const run=game();run(`p.system='Omicron Alpha';spawnLocal();enterFlight();const goal=add('waypoint','Starward chart fix',[11000,0,0],{r:1});
 flight.pos=[-11000,0,0];flight.yaw=Math.PI/2;flight.direction=V.basis(flight.yaw);flight.throttle=0;
 spawnClock=1e8;maneuver('goto',goal);const bearing=V.unit(V.sub(goal.pos,flight.pos));
 const tangent=autopilotObstacle(goal,flight,goal.pos);
 const merchant={pos:flight.pos.slice(),r:8},course=npcSceneryDetour(merchant,goal,bearing,22000);
 const entry=raySphere(merchant.pos,course,dawnSun.pos,dawnSun.lethalRadius);
 let closest=V.len(flight.pos);for(let t=0;t<5500&&flight.auto&&mode==='flight';t++){
  updateFlight(.05);closest=Math.min(closest,V.len(flight.pos));
 }`);
 assert.ok(run('!!tangent&&merchant.orbitalDetour&&entry===null'));
 assert.ok(run('closest>=dawnSun.lethalRadius&&mode==="flight"&&!flight.auto&&dist(flight.pos,goal.pos)<125'),
  JSON.stringify(run('[closest,mode,flight.auto,dist(flight.pos,goal.pos)]')));
});

test('distant software hulls reuse the projected mesh and repaint changed poses, light and fog',()=>{
 const run=game();run(`const r=Object.create(SpaceRenderer.prototype),canvas=document.createElement('canvas');
 canvas.width=240;canvas.height=160;r.canvas=canvas;r.cam={eye:[0,0,0],basis:V.basis()};r.lens=[1,.66];
 let copies=0;r.ctx={drawImage(){copies++}};r.fog={density:0};
 const mesh=Landmarks.alborada(),owner={},geometry={m:mesh,radius:550};
 const o={obj:geometry,owner,pos:[0,0,3000],scale:[1,1,1],basis:V.basis(.89,.2,.09),mode:21,color:'#ffffff'};
 const captured=()=>{r.drawCanvasMesh(o);return r.canvasMeshViews.get(owner).get(geometry)};
 const a=captured();o.pos=[.2,0,3000];const b=captured();
 o.basis=V.basis(.1,.7,.9);const c=captured();r.stellar={pos:[400,0,3000]};const d=captured();
 r.fog={density:.0003,color:'#244366'};const e=captured();`);
 assert.ok(run('copies===5&&a===b&&a!==c&&c!==d&&d!==e'));
});

test('the board assigns all sixty-one retail freight seals to their respective contract types',()=>{
 const run=game();run(`p.rank=8;p.port=world.find(e=>e.kind==='station'&&hasFixedBerth(e)).name;
 const seals=new Set(),labels=new Set(criticalFreight.slice(1).map(([name])=>name));
 for(boardSeed=0;boardSeed<8000&&seals.size<61;boardSeed++){
  for(const offer of jobs()){
   const st=offer.steps[0];if(!st.criticalId)continue;
   if((st.criticalId>=32)!==(offer.kind==='Salvage'))throw Error('Misassigned seal '+st.criticalId);
   if(offer.title!==criticalFreight[st.criticalId][0]||!offer.brief.includes(criticalFreight[st.criticalId][1]))throw Error('Missing dispatch statement');
   seals.add(st.criticalId);
  }
 }`);
 assert.equal(run('labels.size'),61);assert.equal(run('seals.size'),61);
});

test('a bonded archive survives reload and the receiving desk pays once without displacing commercial freight',()=>{
 const run=game(true);run(`const disk=new Map();localStorage.setItem=(k,v)=>disk.set(k,v);localStorage.getItem=k=>disk.get(k)??null;`);takeRecovery(run,3);run(`const st=step(),id=st.criticalId,name=recoveryItem(st),initial=p.credits;
 p.cargo.Water=holdSize();approach();const carrier=actor('carrier');flight.pos=carrier.pos.slice();focusId=carrier.id;scanTarget();
 const scanned=carrier.scanReport.cargo[name];carrier.shield=0;hail();const box=cases()[0];const model=freightCaseMesh(box),hull=box.health;
 if(box.criticalId!==id||model!==Landmarks.criticalCase(id))throw Error('Wrong crate');
 flight.pos=V.add(box.pos,[0,0,-480]);focusId=box.id;scanTarget();pull(box);save();startPilot('free');const manifest=recoveryCargoBody(),entry=Object.values(p.notebook).find(e=>e.criticalId===id);
 const remembered=entry&&entry.source==='Seal inspection'&&validNotebookEntry(entry)&&notebookNote(entry).includes(criticalFreight[id][1]);
 if(!remembered||!step()||p.credits!==initial||state().phase!=='return')throw Error(JSON.stringify({remembered,entry,phase:state()?.phase,step:step()?.kind,credits:p.credits,initial,id,slot:p.slot}));
 mountViewer=()=>{};AudioDeck.unlock=()=>{};dockAt(world.find(e=>e.name===home.name));const desk=freightDeskBody();doAction('recoveryhandoff:deliver');doAction('recoveryhandoff:deliver');`);
 assert.equal(run('hull'),250);assert.equal(run('scanned'),1);
 assert.ok(run('model.p.length>5000&&manifest.includes(name)&&manifest.includes("Bonded locker")&&desk.includes(name)'));
 assert.ok(run('!p.mission&&p.contracts===1&&p.credits===initial+offer.reward&&load()===holdSize()&&p.cargo.Water===holdSize()'));
});

test('the disposal carrier and its ejected blue case retain the same physical seal and damage',()=>{
 const run=game();openDisposal(run,3);run(`const id=step().criticalId,name=disposalItem(step());inspect(carrier);
 const scanned=carrier.scanReport.cargo[name];shootHull(carrier);const funds=p.credits;
 let box=obj();inspect(box);shootCase(box);const left=box.health;rememberDisposal();p=Registry.pilot(JSON.parse(JSON.stringify(p)));buildStage(false);box=obj();
 const restored=box.name===name&&box.criticalId===id&&box.health===left&&freightCaseMesh(box)===Landmarks.criticalCase(id);
 flight.pos=box.pos.slice();focusId=box.id;collect(true);const blocked=!box.dead&&p.credits===funds;
 shootCase(box);shootCase(box);const entry=Object.values(p.notebook).find(e=>e.criticalId===id);`);
 assert.equal(run('scanned'),1);assert.equal(run('left'),150);
 for(const check of ['restored','blocked','!!entry','entry.name===name','!p.mission','p.credits===funds+offer.reward','p.contracts===contracts+1'])assert.ok(run(check),check);
});

test('Silt Sound is a thin navigable dust sheet with stable distant shapes and ten barren moving contacts',()=>{
 const run=game();run(`p.system='Omicron Alpha';spawnLocal();enterFlight();flight.pos=siltSound.pos.slice();
 const zone=hazardZones.find(z=>z.silt),clearance=Math.min(...world.filter(e=>e.kind==='planet').map(e=>dist(e.pos,flight.pos)-e.r));
 updateEnvironment(.1);const first=flight.siltSilhouettes,rocks=world.filter(e=>e.siltStone&&!e.dead),rock=rocks[0],before=rock.pos.slice();
 const near=environmentAt(flight.pos),outside=environmentAt(siltFix(0,1050,0)),vertical=dustColumn(near,[0,1,0]),
 across=dustColumn(near,V.unit(V.sub(siltFix(8000,0,0),siltSound.pos))),reach=Math.max(...rocks.map(e=>dist(e.pos,flight.pos)));
 const surfaces=new Set(rocks.map(e=>e.geologySeed));updateEnvironment(1);
 const moved=dist(before,rock.pos),same=first===flight.siltSilhouettes;
 const pilot=flight.pos.slice(),axis=[0,0,1],start=V.sub(rock.pos,[0,0,12]);
 const crates=world.filter(e=>e.kind==='salvage').length;
 fireBeam(start,axis,{range:24,damage:100,beamLife:.2,beamWidth:.2,color:'#fff'},0);
 const broken=rock.dead&&world.filter(e=>e.kind==='salvage').length===crates;
 flight.pos=V.add(pilot,[401,0,0]);updateEnvironment(.1);const overlap=first.some(e=>flight.siltSilhouettes.includes(e));
 flight.pos=siltFix(0,3700,0);updateEnvironment(.1);`);
 assert.ok(run('zone&&clearance>5500&&near.labels.includes("Silt Sound · dust field")&&!outside.labels.includes("Silt Sound · dust field")'));
 assert.ok(run('Math.abs(vertical-1000)<1e-6&&Math.abs(across-8000)<1e-6'));
 assert.ok(run('reach<=500&&rocks.length===10&&surfaces.size===10&&moved>0&&moved<=15&&same&&overlap&&broken'));
 assert.ok(run('!flight.siltDrift&&!world.some(e=>e.siltStone)&&zoneDepth(zone,siltFix(0,0,6001))===0&&zoneDepth(zone,siltFix(7990,0,0))>0'));
});

test('Castaway scouts and Guild hunters meet in Silt Sound with their own fittings and saved ammunition',()=>{
 const run=game();run(`p.system='Omicron Alpha';spawnLocal();enterFlight();flight.pos=siltSound.pos.slice();
 p.rep={'Outcasts':12,'Bounty Hunters Guild':5};Math.random=()=>.21;
 updateSiltPatrol(19);const quiet=!world.some(e=>e.siltRole);updateSiltPatrol(1);
 const scout=world.find(e=>e.siltRole==='scout');const hunterRoll=[.59,.38,.21];
 Math.random=()=>hunterRoll.shift()??.21;updateSiltPatrol(20);
 const hunters=world.filter(e=>e.siltRole==='hunter'),hunter=hunters[0],scoutMounts=npcWeaponMounts(scout),hunterMounts=npcWeaponMounts(hunter);
 if(hunters.length!==2||scoutMounts.some(m=>!U.guns[m.index])||hunterMounts.some(m=>!U.guns[m.index]))throw Error('Missing retail fittings');
 const friendly=!isHostile(scout)&&!isHostile(hunter),opposed=npcOpponent(scout)?.siltRole==='hunter';
 scout.pos=V.add(flight.pos,[100,0,0]);scout.yaw=0;scout.pitch=0;scout.roll=0;
 hunter.pos=V.add(scout.pos,[0,0,-95]);hunters[1].pos=V.add(scout.pos,[0,0,900]);scout.mineDelay=0;
 layPatrolMine(scout,1,siltFleets[scout.siltRole].mine);const mine=world.find(e=>e.siltMine),deployed=mine?.siltMine==='gavel'&&mine.ownerId===scout.id;
 scout.health-=37;scout.shield=58;hunter.dead=true;scout.missileStock=14;scout.cmStock=6;
 saveSiltPatrol();p=Registry.pilot(JSON.parse(JSON.stringify(p)));spawnLocal(true);
 const restored=world.find(e=>e.siltRole==='scout'),remaining=world.filter(e=>e.siltRole==='hunter');
 const savedMine=world.find(e=>e.siltMine);flight.pos=V.add(restored.pos,[0,0,-75]);scanShip(restored);const bins=restored.scanReport.magazines;
 flight.cruise=true;restored.fire=0;restored.yaw=0;restored.pitch=0;restored.roll=0;
 flight.pos=V.add(restored.pos,[0,0,-2400]);fireCombatSalvo(restored,flight.pos,null,.016);
 const afterAft=restored.disruptorStock;flight.pos=V.add(restored.pos,[0,0,2400]);fireCombatSalvo(restored,flight.pos,null,.016);
 const shot=bolts.find(b=>b.source===restored.id&&b.disrupt);`);
 assert.ok(run('quiet&&friendly&&opposed&&deployed'));
 assert.ok(run('U.ships[scout.hullIndex].registry==="Sabre"&&U.ships[hunter.hullIndex].registry==="Hammerhead"&&U.secondaries[scout.launcherIndex].registry==="Catapult"'));
 assert.ok(run('scoutMounts.length===6&&hunterMounts.length===7&&U.guns[scoutMounts[0].index].registry==="Wyrm Type 2"&&U.guns[hunterMounts[0].index].registry==="Reaver Mk II"'));
 assert.ok(run('remaining.length===1&&restored.mineStock===19&&restored.missileStock===14&&restored.cmStock===6&&restored.shield===58&&restored.health===scout.health&&savedMine.ownerId===restored.id'));
 assert.ok(run('afterAft===5&&restored.disruptorStock===4&&shot.missileModel&&shot.missileIndex===restored.disruptorIndex&&shot.motor===568.888916&&shot.burn===.9375&&shot.ttl===4.6875&&Math.abs(shot.speed-V.len(V.add(restored.vel||[0,0,0],V.mul(V.unit(V.sub(shot.vel,restored.vel||[0,0,0])),266.700012))))<1e-6&&secondarySpeed(U.secondaries[restored.disruptorIndex])===800'));
 assert.ok(run('bins.includes("6 × Spangle")&&bins.includes("14 ×")&&bins.includes("19 × Gavel")&&bins.includes("5 × Red Needle")'));
});

test('the ten Rift-11 wrecks retain their own stores, empty hulls and the legacy prototype credit',()=>{
 const run=game(true);run(`p=newPilot('free');p.system='Omega-11';p.port='Solarius Station';
 p.discovered={'Omega-11/Derelict prospecting vessel':true};spawnLocal();enterFlight();
 const hulls=world.filter(e=>e.outerWreck&&e.kind==='wreck');
 const layouts=hulls.map(w=>dawnManifest(w).map(l=>[l.index===undefined?l.name:U.guns[l.index].registry,l.count]));
 const empty=hulls.filter(w=>!w.burialWeapon);
 const hunter=hulls[0],company=hulls[4];openDawnStores(company,company.pos);
 const boxes=world.filter(e=>e.outerWreck&&e.kind==='salvage');
 collectDawnStore(boxes.find(e=>e.lotKind==='freight'));save();
 const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('free');
 const restored=world.filter(e=>e.kind==='salvage'&&e.outerWreck);
 const positions=hulls.every((e,i)=>dist(e.pos,furnacePoint(furnaceWrecks[i].pos))===0);
 const hunterRack=world.find(e=>e.name==='Glass Dividend');openDawnStores(hunterRack,hunterRack.pos);
 const partial=world.find(e=>e.kind==='salvage'&&e.burialSerial===1&&e.lotKind==='freight');
 p.cargo.Water=holdSize()-load()-3;collectDawnStore(partial);save();
 let again=JSON.stringify(p);readStore=()=>JSON.parse(again);startPilot('free');`);
 assert.equal(run('hulls.length'),10);assert.equal(run('empty.length'),6);assert.ok(run('positions'));
 assert.equal(run('JSON.stringify(layouts.filter(row=>row.length))'),JSON.stringify([
  [['GOLDEN BLADE',1],['Gunslinger Mk I Turret',1],['Diamonds',20],['Null Letter warheads',10]],
  [['Flashpoint',2],['Diamonds',1]],[['Salamanca 1',2],['Angelito Mk I Turret',1],['Diamonds',20]],
  [['Natterturn',2],['Natter Turret',1],['Diamonds',20]]
 ]));
 assert.ok(run("p.cargo.Diamonds===4&&restored.length===1&&restored[0].burialGun!==undefined&&world.some(e=>e.kind==='salvage'&&e.name==='Diamonds × 17')"));
 const old=game();old(`p=newPilot('free');p.system='Omega-11';p.port=null;p.loc={pos:[850,120,-900]};spawnLocal(true)`);
 assert.ok(old("!chartedFurnace()&&world.some(e=>e.name==='Derelict prospecting vessel')"));
});

test('Rift-11 keeps its six passages, planetary shadow, shelter and both diamond recovery saves',()=>{
 const run=game(true);run(`p=newPilot('free');p.system='Omega-11';p.port='Solarius Station';spawnLocal();enterFlight();
 const contacts=furnacePorts.every(([name,x,z])=>{const e=laneRoutePort(name);return e&&dist(e.pos,furnacePoint([x,0,z]))<1e-7});
 const station=laneRoutePort('Solarius Station'),shadow=environmentAt(furnaceShadow.pos),outer=environmentAt(furnacePoint([25300,0,-2000]));
 const hot=environmentAt(furnaceSun.lethalCenter),safeStart=dist(flight.pos,furnaceSun.lethalCenter)>furnaceSun.lethalRadius;
 const sites=hazardZones.filter(z=>z.surveyField).map(z=>z.site);
 const excluded=sites.every(s=>s.clear.every(gap=>furnaceClearing(s,gap.pos,0)));
 const noRings=!world.some(e=>e.kind==='lane'),ways=world.filter(e=>e.kind==='hole'||e.kind==='gate').length;
 const crateIndex=U.goods.findIndex(g=>g.name==='Diamonds');
 let sample;
 for(let j=0;j<30&&!sample;j++){
  flight.pos=furnacePoint([16800,0,120*j]);updateOuterWreckFields();updateFurnaceDrift(.1);
  sample=world.find(e=>!e.dead&&e.furnaceFragment&&e.ore);
 }
 if(!sample)throw Error('No drifting diamond in sampled belt');
 const bedrock=world.filter(e=>!e.dead&&e.outerRockCell);
 const seenStone=bedrock.length>0&&bedrock.every(e=>e.ore===0)&&sites.length===5;
 const key=sample.spireStone,pos=sample.pos.slice();
 applyProjectileImpact({who:'player',damage:90,ttl:1,vel:[0,0,100]}, {entity:sample,point:pos});
 save();let stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('free');
 const pending=world.filter(e=>e.furnaceVein===key);
 p.cargo.Water=holdSize()-load();const full=recoverCommodity(pending[0]);p.cargo.Water--;
 flight.pos=V.add(pending[0].pos,[0,0,-15]);focusId=pending[0].id;collect(true);
 stored=JSON.stringify(p);startPilot('free');`);
 assert.ok(run('contacts&&ways===6&&noRings&&safeStart&&seenStone&&excluded'));
 assert.ok(run('shadow.radiation===.00012&&outer.radiation>shadow.radiation&&hot.stellarDamage===10000'));
 assert.ok(run('pending.length===1&&dist(pending[0].pos,pos)===0&&full===false&&p.cargo.Diamonds===1&&p.spireMined[key]&&!p.furnaceDiamonds[key]&&!world.some(e=>e.furnaceVein===key)'));
});

test('the Finch convoy keeps both escorts, its partial specimen hold and the hunter’s fixed rack',()=>{
 const run=game();run(`p.system='Omicron Beta';p.port=null;spawnLocal();enterFlight();
 const hulls=world.filter(e=>e.kind==='wreck'&&e.outerWreck),[finch,lark,petrel,hunter]=hulls;
 const models=hulls.map(w=>U.ships.find(h=>h.model===w.model).registry),manifests=hulls.map(w=>dawnManifest(w).map(l=>l.count));
 const fitted=w=>{const parts=[];drawWreckFittings(w,{cam:{eye:w.pos},mesh:(k)=>parts.push(k)},V.basis(w.yaw,w.pitch,w.roll));return parts};
 const loaded=fitted(finch),cold=fitted(petrel);openDawnStores(petrel,petrel.pos);const neverOpened=!graveState(petrel);
 openDawnStores(finch,finch.pos);p.cargo.Water=holdSize()-3;collectDawnStore(world.find(e=>e.burialSerial===1&&e.lotKind==='freight'));
 openDawnStores(hunter,hunter.pos);const empty=fitted(finch),rail=fitted(hunter);spawnLocal(true);
 const left=world.find(e=>e.burialSerial===1&&e.lotKind==='freight');observeContact(petrel,'Pilot scan');
 const pilotNote=notebookNote(Object.values(p.notebook).find(e=>e.name===petrel.name));`);
 assert.deepEqual(Array.from(run('models')),['Drone','Eagle','Eagle','Hammerhead']);
 assert.equal(run('JSON.stringify(manifests)'),'[[2,4,20],[2],[],[2,1,10]]');
 assert.ok(run('dist(finch.pos,lark.pos)<150&&dist(lark.pos,petrel.pos)<200&&dist(finch.pos,hunter.pos)>11000'));
 assert.ok(run("neverOpened&&cold.length===0&&loaded.length>=12&&empty.length===0&&rail.join()==='null-letter-wreck-rail'"));
 assert.ok(run("p.cargo['Alien Organisms']===3&&left.name==='Alien Organisms × 17'&&pilotNote.includes('crew chief')"));
});

test('Gloaming Shelf shelters the berth, clears both folds, and distinguishes cultures from barren rocks',()=>{
 const run=game();run(`p.system='Omicron Beta';p.port=null;p.loc={pos:[10,35,60]};spawnLocal(true);
 const deferred=!chartedOuterWrecks();spawnLocal(false,{e:{kind:'hole',portalIndex:0},previous:'Omicron Alpha',axis:[0,0,1]});enterFlight();
 const north=laneRoutePort('hole:Omicron Alpha'),south=laneRoutePort('hole:Sigma-19'),berth=laneRoutePort('Ruiz Base');
 const body=world.find(e=>e.kind==='planet'),finch=world.find(e=>e.name==='Mallow Finch');
 const fixes=[north.pos,south.pos,berth.pos].map(v=>v.join());flight.pos=finch.pos.slice();updateEnvironment(0);
 const solids=world.filter(e=>e.outerRockCell),pieces=world.filter(e=>e.finchDrifter),cloud=environment;
 const gaps=solids.every(e=>!insideFinchClearing(e.pos,e.r)&&dist(e.pos,finch.pos)>e.r+finch.r+60);
 const seed=pieces[0].pos.slice();updateFinchDrift(.5);const speed=dist(pieces[0].pos,seed)*2;
 const dockFog=environmentAt(berth.pos),planetFog=environmentAt(body.orbitalChart.origin);
 flight.pos=north.pos.slice();updateEnvironment(0);const clean=!world.some(e=>e.finchDrifter||e.outerRockCell&&dist(north.pos,e.pos)<440+e.r);`);
 assert.ok(run("deferred&&body.texture==='crater'&&body.r===59000&&dist(finch.pos,body.pos)>body.r+2000"));
 assert.deepEqual(Array.from(run('fixes')),['617,0,-13978','2380,0,13642','1742,0,851']);
 assert.ok(run("gaps&&clean&&solids.length>100&&solids.every(e=>e.ore===0)&&pieces.length>=5&&pieces.every(e=>e.ore===1&&e.good==='Alien Organisms')&&speed>0&&speed<=10"));
 assert.ok(run("cloud.sensorRange===1500&&cloud.radiation===.6&&dockFog.radiation<.02&&dockFog.sensorRange>6500&&planetFog.sensorRange>6500"));
});

test('the shelf cloud volume wraps through atlas gutters and stays anchored as the pilot turns',()=>{
 const run=game();run(`const v=shelfVolume(),n=gloamingSide,where=[-204.5,10.2,606.7],sample=shelfDensity(...where);
 const periodic=[0,1,2].map(i=>shelfDensity(...where.map((q,k)=>q+(i===k?gloamingTile:0))));
 let gutter=true;for(let z=0;z<n;z++)for(let y=-1;y<=n;y++)for(const x of [-1,0,31,32]){
  const u=z%8*34+x+1,row=Math.floor(z/8)*34+y+1;
  if(v.atlas[row*v.width+u]!==v.values[(z*32+((y+32)%32))*32+(x+32)%32])gutter=false;
 }
 const daylight=shelfWeather(.1,1),fog=shelfScatter(daylight,where,[0,0,1]),reverse=shelfScatter(daylight,where,[0,0,-1]);
 const limits=[Math.min(...v.values),Math.max(...v.values)];`);
 assert.ok(run('gutter&&periodic.every(x=>Math.abs(x-sample)<1e-9)&&limits[0]===0&&limits[1]>180'));
 assert.ok(run('daylight.power>0&&daylight.power<.24&&fog.every(Number.isFinite)&&dist(fog,reverse)>.001'));
});

test('Glass Hollow’s guns use the visible stone seats and cannot shoot through their own rock',()=>{
 const run=game();run(`p.system='Omicron Beta';p.port=null;spawnLocal();enterFlight();
 const base=world.find(e=>e.shelfBerth),posts=world.filter(e=>e.shelfBattery),post=posts[0];
 const simulate=(e,at)=>{bolts=[];flight.pos=V.add(e.pos,at);flight.vel=[0,0,0];e.batteries=null;e.batteryReload=null;e.fire=0;
  for(let i=0;i<40;i++){simTime+=.05;updateDefenseBattery(e,flight,.05)}return bolts.slice()};
 const above=simulate(base,[0,800,0]),below=simulate(base,[0,-800,0]),far=simulate(post,[0,1400,0]),near=simulate(post,[0,600,100]);
 const seats=[base,post].every(e=>Landmarks.gloamingSeats(!!e.shelfBerth).every(([x,y,z])=>{
  const hit=meshContact(Landmarks.gloamingShell(!!e.shelfBerth),[x,y,z],[0,-1,0],20);return hit&&hit.distance>=1.39&&hit.distance<=4.01}));
 const ranges=[base,post].map(e=>{flight.pos=V.add(e.pos,[0,60,-210]);scanShip(e);return e.scanReport.weapons.map(w=>w.range)});
 const originalThreat=isHostile(base);p.rep.Outcasts=45;const permit=dockingAllowed(base)&&!isHostile(base);hurt(post,90,90,'kinetic');
 const damaged=post.health;spawnLocal(true);const resumed=world.find(e=>e.shelfBattery&&e.name===post.name);
 const restored=resumed.health===damaged;hurt(resumed,10000,10000,'kinetic');spawnLocal(true);
 const remaining=world.filter(e=>e.shelfBattery).map(e=>e.name);
 const notes=Object.values(p.notebook).filter(e=>e.shelfBerth||e.shelfBattery);
 const models=notes.map(e=>notebookModel(e,{mesh(){}}));for(const m of models)m.extra();
 const plan=portVistaPlan(sys(),base),frame=berthFrame(base);
 const landing=berthBodyContact(base,(mesh,pos,axes,scale)=>orientedMeshContact(mesh,pos,axes,scale,V.add(base.pos,[0,0,-310]),[0,0,1],600));
 const gallery=berthBodyContact(base,(mesh,pos,axes,scale)=>orientedMeshContact(mesh,pos,axes,scale,V.add(base.pos,[68,0,-310]),[0,0,1],600));`);
 assert.ok(run('seats&&originalThreat&&permit&&restored'));
 assert.equal(run("new Set(above.map(b=>b.mount)).size"),4);assert.equal(run("new Set(near.map(b=>b.mount)).size"),2);
 assert.equal(run('below.length+far.length'),0);
 assert.equal(run('JSON.stringify(ranges)'),'[[1200,1200,1200,1200],[1100,1100]]');
 assert.equal(run('remaining.join()'),'South fold watch');assert.ok(run('models.length===2&&models.every(m=>m.fieldOnly)'));
 assert.ok(run("plan.structure==='asteroid'&&plan.role==='mine'&&dist(base.pos,frame.mouth)===196&&landing.distance>gallery.distance+12"));
});

test('a pilot alongside the former Hollow Dusk berth adopts the larger excavation on a fresh visit',()=>{
 const run=game();run(`p.system='Omicron Beta';p.port=null;p.outerWreckSurveys={[p.system]:true};p.loc={pos:[1742,0,729]};
 spawnLocal(true);const before=laneRoutePort('Ruiz Base');
 const preserved=!before.shelfBerth&&before.r===89&&flight.pos.join()===p.loc.pos.join()&&!world.some(e=>e.shelfBattery);
 p.port='Ruiz Base';spawnLocal(true);const upgraded=laneRoutePort(p.port);
 const center=V.add(upgraded.pos,[0,0,-310]),axis=[0,0,1];
 const contact=berthBodyContact(upgraded,(mesh,pos,basis,size)=>orientedMeshContact(mesh,pos,basis,size,center,axis,500));
 const lifts=[];visitShelfWorks(upgraded,{mesh:(key,build,pos)=>{if(key==='shelf ore lift')lifts.push(pos.slice())}},V.basis(),0);
 visitShelfWorks(upgraded,{mesh:(key,build,pos)=>{if(key==='shelf ore lift')lifts.push(pos.slice())}},V.basis(),4);`);
 assert.ok(run('preserved&&p.shelfWorksChart===1&&upgraded.shelfBerth&&contact.distance>143&&contact.distance<155'));
 assert.ok(run('lifts.length===4&&lifts[0][1]!==lifts[2][1]&&Math.abs(lifts[0][1]+lifts[1][1]-28)<.001'));
});

test('Hollow Dusk selects native formation sizes, areas, ship grades and manifests',()=>{
 const run=game();run(`p.system='Omicron Beta';p.port=null;spawnLocal();enterFlight();
 const hub=world.find(e=>e.shelfBerth),native=shelfZones.map(a=>a.id);
 const cuts=shelfPaths.map(route=>route.segments.length);
 const bearings=shelfPaths.every(route=>route.segments.every(([a,b])=>inShelfArea(route,V.mix(a,b,.5))));
 const kits=[['guard',17],['guard',14],['miner',15],['miner',14]].map(([role,level],i)=>{
  const e=buildShelfPilot(role,level,i,shelfAreas[3],[2000,800+i*40,7000]);const mounts=npcWeaponMounts(e);return [U.ships[e.hullIndex].registry,mounts.length,e.missileStock,e.mineStock,e.disruptorStock]});
 const rolls=[shelfEncounterSize('scout',()=>0),shelfEncounterSize('scout',()=>.99),shelfEncounterSize('guard',()=>0),shelfEncounterSize('guard',()=>.99),shelfEncounterSize('miner',()=>0),shelfEncounterSize('miner',()=>.99),shelfEncounterSize('trader')];
 const manifests=Array.from({length:80},(_,slot)=>shelfFreight(slot,70,false)),goods=new Set(manifests.flatMap(m=>Object.keys(m)));
 const fixed=world.filter(e=>e.kind==='traffic'&&!e.shelfRole&&!e.structure).length;
 const clock={next:20,wait:{}};p.shelfTraffic=clock;flight.pos=[-9500,2000,-6400];updateEnvironment(0);
 Math.random=()=>.35;updateShelfTraffic(19.99);const early=clock.next;updateShelfTraffic(.02);
 const sounders=world.filter(e=>e.shelfRole==='scout'&&e.shelfLevel===16);
 const savedSlots=sounders.map(e=>e.shelfSlot);updateShelfTraffic(1);
 const unchanged=savedSlots.join()===world.filter(e=>e.shelfRole==='scout'&&e.shelfLevel===16).map(e=>e.shelfSlot).join();`);
 assert.equal(run('native.length'),9);assert.equal(run('cuts.join()'),'1,1,5,4');assert.ok(run('bearings&&fixed===0'));
 assert.equal(run('JSON.stringify(kits)'),'[["Sabre",6,20,20,5],["Stiletto",6,8,20,5],["Eagle",6,20,20,5],["Falcon",5,20,20,5]]');
 assert.equal(run('rolls.join()'),'1,2,2,3,3,4,1');
 assert.ok(run('goods.size===14&&[...goods].every(n=>U.goods.some(g=>g.name===n))&&manifests.every(m=>Object.values(m)[0]<=70)'));
 assert.ok(run('early===20&&sounders.length===1&&unchanged'));
});

test('a shelf packet keeps its approach through a save and loads station exports for its outbound fold',()=>{
 const run=game();run(`p.system='Omicron Beta';p.port=null;p.rep.Outcasts=35;spawnLocal();enterFlight();
 const port=world.find(e=>e.shelfBerth),berth=berthFrame(port);flight.pos=V.add(port.pos,[0,100,-500]);
 p.shelfTraffic={next:4,wait:{berth:8}};
 let packet=buildShelfPilot('trader',16,3,shelfAreas[0],V.add(berth.exit,V.mul(berth.axis,600)));packet.shelfOutbound=false;packet.shelfHome=packet.pos.slice();
 const original=JSON.stringify(packet.cargo);
 for(let i=0;i<1000&&!packet.npcPort;i++)sailShelfPilot(packet,.1);
 const approach=packet.npcPort?.phase==='approach';updateNpcPort(packet,.5);const pos=packet.pos.join(),age=packet.npcPort.age;saveShelfTraffic();
 p=JSON.parse(JSON.stringify(p));spawnLocal(true);packet=world.find(e=>e.shelfSlot===3);const fresh=world.find(e=>e.shelfBerth);
 const restored=packet.pos.join()===pos&&packet.npcPort.age===age&&packet.npcPort.port===fresh.id&&packet.npcPort.berthRoute.frame.mesh;
 for(let i=0;i<2000&&packet.npcPort;i++)updateNpcPort(packet,.05);
 sailShelfPilot(packet,.1);const exports=Object.keys(packet.cargo),departed=packet.shelfOutbound;
 const escort=buildShelfPilot('miner',15,4,shelfAreas[2],V.add(packet.pos,[50,0,0]));
 flight.pos=V.add(escort.pos,[0,0,-70]);scanShip(escort);const report=escort.scanReport.magazines;
 escort.vel=[0,0,0];escort.yaw=escort.pitch=escort.roll=0;packet.pos=V.add(escort.pos,[0,0,-90]);
 escort.mineDelay=0;layPatrolMine(escort,.1,escort.shelfMineType);const mine=world.find(e=>e.shelfMine);saveShelfTraffic();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 const minerAgain=world.find(e=>e.shelfSlot===4),again=world.find(e=>e.shelfMine);`);
 assert.ok(run('approach&&restored&&departed&&exports.length===1&&["Alien Organisms","Cardamine"].includes(exports[0])'));
 assert.ok(run("report.includes('20 ×')&&mine.ownerId===escort.id&&minerAgain.mineStock===19&&minerAgain.scanned&&again.ownerId===minerAgain.id&&again.shelfMine==='mooring'"));
});

test('the Saffron Bank keeps both native gate lanes, five lost ships and the outer settlement',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;p.loc={pos:[31,162,-790]};spawnLocal(true);
 const legacy=!chartedWalker()&&world.some(e=>e.kind==='planet');p.loc=null;spawnLocal();enterFlight();
 const wrecks=world.filter(e=>e.walkerWreck),layouts=wrecks.map(w=>dawnManifest(w).map(l=>[l.name,l.count]));
 const globe=world.find(e=>e.kind==='planet'),bank=environmentAt([4000,0,-12000]),shelter=environmentAt(walkerCloud.pockets[0].pos);
 const both=walkerLanes.every(l=>l.rings.every(([x,z])=>world.some(e=>e.kind==='lane'&&dist(e.pos,[x,0,z])<.01)));
 const silver=wrecks[0],raider=wrecks[1],train=wrecks[4];
 const mounts=w=>{let n=0;drawWreckFittings(w,{cam:{eye:w.pos},mesh:k=>{if(k.startsWith('mounted-gun')||k==='train utility turret gun')n++}},V.basis());return n};
 const before=[silver,raider,train].map(mounts);openDawnStores(silver,silver.pos);openDawnStores(raider,raider.pos);const after=[silver,raider,train].map(mounts);`);
 assert.ok(run('legacy&&both&&wrecks.length===5&&[...new Set(wrecks.map(e=>e.entry))].length===5'));
 assert.ok(run('dist(globe.landingRing,walkerCloud.pos)>80000&&globe.r===34000'));
 assert.equal(run('world.filter(e=>e.kind==="lane").length'),9);
 assert.ok(run('bank.shelfWeather.walker&&bank.sensorRange<=1700&&shelter.sensorRange===4000&&shelfVolume(true)!==shelfVolume(false)'));
 assert.equal(run('JSON.stringify(layouts)'),JSON.stringify([[['Lucent Turret',6],['Silver',5]],[['Lucero Mk I',2]],[['Lucero Mk I',2]],[['Lucero Mk I',2]],[['Engine Components',5],['Engine Components',5],['Engine Components',5],['Engine Components',4]]]));
 assert.equal(run('before.join()'),'9,2,6');assert.equal(run('after.join()'),'3,0,6');
});

test('Aster Chain releases four physical pods, restores a moving pod and keeps independent partial loads',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();
 let wreck=world.find(e=>e.name==='Aster Chain');flight.pos=V.add(wreck.pos,[0,145,0]);const intact=wreckContactMesh(wreck);
 observeContact(wreck,'Visual identification');openDawnStores(wreck,wreck.pos);const empty=wreckContactMesh(wreck);
 let pods=world.filter(e=>e.trainBay!==undefined),first=pods[0];const start=first.pos.slice();updateWalkerPods(.46);
 const middle=first.pos.slice();p=JSON.parse(JSON.stringify(p));spawnLocal(true);wreck=world.find(e=>e.name==='Aster Chain');pods=world.filter(e=>e.trainBay!==undefined);
 const resumed=dist(middle,pods[0].pos)<.001;updateWalkerPods(2);
 const distinct=pods.every((v,i)=>pods.every((q,j)=>i===j||dist(v.pos,q.pos)>30))&&pods.every(o=>isFreightCase(o)&&freightCaseMesh(o)===Models.trainPod(o.trainBay%2?1:-1));
 const late=dist(middle,pods[0].pos);p.cargo.Water=holdSize()-3;collectDawnStore(pods[3]);const label=pods[3].name;
 p.cargo={};collectDawnStore(pods[1]);p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 const left=world.filter(e=>e.trainBay!==undefined).map(e=>[e.trainBay,e.name]);wreck=world.find(e=>e.name==='Aster Chain');
 observeContact(wreck,'Visual identification');const note=Object.values(p.notebook).find(e=>e.name==='Aster Chain');
 for(const o of world.filter(e=>e.trainBay!==undefined))collectDawnStore(o);
 const saved=p.discovered[wreck.entry];p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 const final=world.find(e=>e.name==='Aster Chain');`);
 assert.ok(run('intact.p.length>empty.p.length&&resumed&&distinct&&dist(start,middle)>1&&late>5'));
 assert.equal(run('label'),'Engine Components × 1');
 assert.equal(run('JSON.stringify(left)'),JSON.stringify([[0,'Engine Components × 5'],[2,'Engine Components × 5'],[3,'Engine Components × 1']]));
 assert.ok(run('note.rackOpen&&saved&&final.salvaged&&!world.some(e=>e.trainBay!==undefined)&&p.cargo["Engine Components"]===16'));
});

test('Saffron fields separate barren stencils, mineable drift, detection and two-second oxygen recharges',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();
 flight.pos=[8679,0,-16587];for(let i=0;i<3;i++)updateEnvironment(.05);
 const rock=world.find(e=>e.outerRockCell&&e.kind==='rock'),ore=world.filter(e=>e.walkerDrifter&&e.ore>0);
 const size=walkerFields.length;flight.pos=walkerPockets[0].center.slice();updateEnvironment(.1);
 let gas=world.find(e=>e.walkerGas);flight.pos=V.add(gas.pos,[0,100,0]);p.shield=maxShield();p.hull=maxHull();
 const key=gas.walkerGas,shield=p.shield;explodeHazard(gas);const hit=p.shield;explodeHazard(gas);const single=p.shield===hit;
 p=JSON.parse(JSON.stringify(p));spawnLocal(true);flight.pos=V.add(walkerPockets[0].center,[0,0,0]);updateOuterWreckFields();
 gas=world.find(e=>e.walkerGas===key);const firstCooldown=gas.rechargeAt-p.walkerGasTime;flight.pos=[0,10000,0];updateEnvironment(2.01);
 const clear=!p.walkerGasTimers[key];`);
 assert.ok(run('size===9&&rock.ore===0&&ore.length>0&&ore.every(e=>e.good==="Silver"&&e.ore===1)'));
 assert.ok(run('gas.trigger===80&&gas.blastRange===200&&hit<shield&&single&&firstCooldown>1.99&&clear'));
});

test('Saffron cutters articulate on eight physical ore faces and keep their place across a save',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();
 const miners=world.filter(e=>e.walkerRig!=null),working=miners.filter(e=>e.cutterSeats),decks=world.filter(e=>e.walkerBuilding);
 const measurements=working.flatMap(e=>e.cutterSeats.map((seat,i)=>{
  const b=V.basis(e.yaw,e.pitch,e.roll),loaded=(5.5-e.walkerRig*.31-i*.42)/.16,arm=walkerArms(e,loaded,b)[i],loose=walkerArms(e,loaded+3.125,b)[i];
  const face=getE(e.walkerFaceId),axis=V.unit(V.sub(arm.tip,arm.root));
  const surface=orientedMeshContact(asteroidMesh(face),face.pos,asteroidBasis(face),face.scale,arm.root,axis,200);
  p.walkerGasTime=loaded;
  const a=lookAt(arm.root,arm.joint).basis,point=mountToWorld([2.45,0,24],arm.root,a,1),start=V.add(point,V.mul(a[1],5));
  const link=weaponRayContact(start,V.mul(a[1],-1),e,12);
  return [dist(arm.root,arm.joint),dist(arm.joint,arm.tip),Math.abs(surface.distance-dist(arm.root,arm.tip)),dist(loose.tip,arm.tip),link?.distance];
 }));
 const rig=miners[0],b=V.basis(rig.yaw),before=walkerArms(rig,p.walkerGasTime,b)[0].joint;
 p=JSON.parse(JSON.stringify(p));spawnLocal(true);const fresh=world.find(e=>e.walkerRig===0),after=walkerArms(fresh,p.walkerGasTime,b)[0].joint;
 const parked=miners.filter(e=>!e.cutterSeats).every(e=>dist(walkerArms(e,1,V.basis(e.yaw))[0].tip,walkerArms(e,6,V.basis(e.yaw))[0].tip)<.00001);`);
 assert.equal(run("DisplayNames.text('Marta Aster recorded the Aster Chain.')"),'Marta Yarrow recorded the Aster Chain.');
 assert.ok(run('miners.length===10&&working.length===8&&decks.length===11&&parked'));
 assert.ok(run('measurements.every(([a,b,d,stroke,link])=>Math.abs(a-54)<1e-5&&Math.abs(b-62)<1e-5&&d<.001&&stroke>2&&link<6)'));
 assert.ok(run('dist(before,after)<1e-6'));
});

test('Saffron crews identify their work and defend it from individual mounted barrels',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();
 const rig=world.find(e=>e.walkerRig===0),deck=world.find(e=>e.walkerPlatform),subjects=[rig,deck];
 const results=subjects.map(e=>{
  flight.pos=V.add(e.pos,[160,64,100]);focusId=e.id;scanTarget();hail();const hailText=radio.line,report=e.scanReport;hail();
  if(!p.log.some(t=>t.includes(walkerShift(e).lead))||radio.speaker!==walkerShift(e).speaker)throw Error('Missing crew lead');
  observeContact(e,'Installation scan');const book=Object.values(p.notebook).find(q=>q.name===e.name);
  const preview=notebookModel(book,renderer);preview.extra();
  const axis=V.unit(V.sub(e.pos,flight.pos)),hit=weaponRayContact(flight.pos,axis,e,300);
  applyProjectileImpact({who:'player',damage:1e6,ttl:1,col:'#fff',weaponKind:'pulse'},{entity:e,point:V.add(flight.pos,V.mul(axis,hit.distance))});
  for(let i=0;i<24;i++)updateDefenseBattery(e,flight,.1);
  const shots=bolts.filter(q=>q.source===e.id);
  return [report.weapons.length,report.weapons.map(w=>w.tier).join(''),!!report.activity,hailText,e.retaliating,e.health,shots.length,
   shots.every(q=>{const i=Number(q.mount.slice(1));return dist(q.pos,defenseBatteryPose(e,i).muzzle)<1.5&&walkerClearBore(e,i,V.unit(q.vel))})];
 });
 p=JSON.parse(JSON.stringify(p));spawnLocal(true);const angry=subjects.every(e=>world.find(q=>q.name===e.name).retaliating);`);
 assert.equal(run('JSON.stringify(results.map(row=>row.slice(0,2)))'),JSON.stringify([[10,'1111222233'],[7,'3333333']]));
 assert.ok(run("results.every(r=>r[2]&&r[3].length>20&&r[4]&&r[5]===10000&&r[6]>0&&r[7])&&angry"));
});

test('the Saffron commodity desk distinguishes ore on its shelves from offers for incoming freight',()=>{
 const run=game();run(`p.system='Omega-7';p.port='Freistadt Base';spawnLocal();
 const stock=()=>dealerStock('goods').map(i=>U.goods[i]).filter(g=>!g.expansion).map(g=>g.name).sort();
 const quote=name=>quoteAt(U.goods.find(g=>g.name===name));const guild=stock(),prices=[quote('Cobalt'),quote('Silver'),quote('Copper')];
 const silver=U.goods.findIndex(g=>g.name==='Silver');mode='station';lastPortTab='market';refreshCounter=()=>{};
 counter.stock='dealer';counter.type='goods';counter.selected.goods=silver;counter.qty=4;const opening=p.credits;
 checkout('transact');const purchased=[opening-p.credits,p.cargo.Silver,p.basis.Silver];
 p.port='Briesen Mining Facility';const east=stock(),eastern=quote('Silver').sell;counter.stock='dealer';counter.selected.goods=silver;counter.qty=1;checkout('transact');
 const hidden=p.cargo.Silver;counter.stock='hold';counter.selected.goods=silver;counter.qty=3;checkout('transact');
 const settlement=p.credits;const nativeDefault=quote('Boron').sell,minerOffer=CommodityMarkets.price('Omega-7','Union Copper Two','Mining Machinery');
 `);
 assert.equal(run('JSON.stringify(guild)'),JSON.stringify(['Cobalt','Consumer Goods','Copper','Engine Components','Food Rations','H-Fuel','Oxygen','Pharmaceuticals','Silver','Water']));
 assert.equal(run('JSON.stringify(prices)'),JSON.stringify([{buy:120,sell:120},{buy:140,sell:140},{buy:80,sell:80}]));
 assert.equal(run('JSON.stringify(purchased)'),JSON.stringify([560,4,140]));
 assert.equal(run('east.join()'),'Cobalt,Copper');
 assert.ok(run('hidden===4&&eastern===140&&p.cargo.Silver===1&&settlement===opening-140&&nativeDefault===120&&minerOffer===1000'));
});

test('native ports retain their specialist expansion cargo and distant prices form the published smuggling run',()=>{
 const run=game();run(`const good=U.goods.find(g=>g.name==='Cardamine'),malta=systemByName('Omicron Alpha'),hearth=systemByName('New York');
 const source=Regions.dealer(malta,'Malta').goods,dest=Regions.dealer(hearth,'Manhattan').goods;
 const regionalStock=U.goods.find(g=>g.expansion&&g.supply.includes(malta.house));
 const a=quoteAt(good,malta,'Malta'),b=quoteAt(good,hearth,'Manhattan');
 const legacy=U.goods.find(g=>g.artifact);
 const other=quoteAt(legacy,hearth,'Manhattan');
 `);
 assert.ok(run('source.includes(U.goods.indexOf(good))&&!dest.includes(U.goods.indexOf(good))&&source.includes(U.goods.indexOf(regionalStock))'));
 assert.ok(run('a.buy===300&&b.sell===1500&&Number.isFinite(other.sell)&&other.sell>0'));
});

test('all four Saffron mobile counters require a freight coupling and stock the ore they actually cut',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();
 const mines=world.filter(guildMoor),medium=U.ships.find(h=>h.registry==='Sounder'),large=U.ships.find(h=>h.registry==='Anvil Expedition');
 const gaps=mines.map(e=>dist(walkerMoorFrame(e,medium).mouth,walkerMoorFrame(e,large).mouth));
 const ordinary=U.ships.slice(0,31).every((h,i)=>{p.ship=i;return !dockingAllowed(mines[0])});
 p.ship=0;maneuver('dock',mines[0]);const rejected=!flight.auto&&!flight.sequence&&mode==='flight';
 p.ship=U.ships.indexOf(medium);const stock=mines.map(e=>{p.port=e.name;return dealerStock('goods').map(i=>U.goods[i].name).join()});
 const eligible=dockingAllowed(mines[0]);mines[0].retaliating=true;const hostile=!dockingAllowed(mines[0]);
 const fits=U.ships.filter(h=>h.mooring).every(h=>{
  const socket=freightSocket(h),mesh=shipMesh(h.model),start=V.add(V.mul(socket.seat,1/pilotHullScale),[0,0,.5]);
  return Math.abs(meshContact(mesh,start,[0,0,-1],1)?.distance-.5)<.0001&&socket.length>=2;
 });`);
 assert.ok(run('mines.length===4&&gaps.every(n=>Math.abs(n-40)<1e-7)&&ordinary&&rejected&&eligible&&hostile&&fits'));
 assert.equal(run('stock.join()'),'Silver,Copper,Copper,Silver');
});

test('freight jaws release in place before a moored ship backs out and turns away from the neighbouring coupling',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();const rig=world.find(e=>e.walkerRig===1);
 const trials=['Sounder','Anvil Expedition'].map(registry=>{
  p.ship=U.ships.findIndex(h=>h.registry===registry);p.port=rig.name;mode='station';
  const b=walkerMoorFrame(rig),side=ship().mooring==='large'?1:-1,socket=freightSocket(ship());
  renderWalkerTransfer(rig,0);
  const tip=mountToWorld(V.add(socket.seat,[0,0,socket.length]),flight.pos,flight.direction,1);
  const latch=walkerJawClosure(rig,side),other=walkerJawClosure(rig,-side);
  const points=[];visitWalkerJaws(rig,{mesh(key,build,pos,k,axes){if(key!=='freight jaw '+side)return;
   const length=Math.hypot((side<0?3:4.6)-.18,1.24);
   const end=mountToWorld([0,0,length],pos,axes,k);
   points.push([dist(end,V.add(b.mouth,V.mul(b.axis,1.24))),orientedMeshContact(build(),pos,axes,k,V.add(end,V.mul(axes[2],1)),V.mul(axes[2],-1),2)?.distance]);
  }},b.basis);
  stationTransition('launch',rig,()=>{});
  const s=flight.sequence;let inward=true,withdraw=true,turnsOutboard=false,previous=0;
  for(let i=0;i<=100;i++){
   const q=i/100;s.t=q*s.duration;approachPose(s,q);const metres=V.dot(V.sub(flight.pos,b.inside),b.axis);
   if(s.t<=freightLatchTime)inward&&=dist(flight.pos,b.inside)<.0001&&V.dot(flight.direction[2],b.axis)<-.9999;
   if(metres<15)inward&&=V.dot(flight.direction[2],b.axis)<-.9999;
   if(metres>.01)withdraw&&=walkerJawClosure(rig,side)===0;
   withdraw&&=metres>=previous-.0001;previous=metres;
   turnsOutboard||=side*V.dot(flight.direction[2],b.basis[0])>.98;
  }
  const result=[dist(tip,b.mouth),latch,other,points.length,points.every(([rad,hit])=>Math.abs(rad-.98)<.0001&&hit<1.01),inward,withdraw,turnsOutboard,dist(flight.pos,b.exit),V.dot(flight.vel,b.axis)];
  finishApproach();return result;
 });`);
 assert.ok(run('trials.every(([gap,latch,other,count,jaws,inward,withdraw,turn,out,speed])=>gap<.0001&&latch===1&&other===0&&count===8&&jaws&&inward&&withdraw&&turn&&out<.0001&&Math.abs(speed-35)<.0001)'),run('JSON.stringify(trials)'));
});

test('both Saffron freight doglegs carry an equipped six-gun courier to the correct fold after taking on cargo',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;p.rep['Red Hessians']=35;spawnLocal();enterFlight();
 const crosses=walkerPacketRoutes.map((route,k)=>{
  const hub=laneRoutePort('Freistadt Base'),fold=laneRoutePort(route.fold),leg=route.segments[0],pos=V.mix(leg[0],leg[1],.12);
  const e=walkerPacket(route,k,pos,0,false);flight.pos=V.add(pos,[65,8,30]);scanShip(e);
  const load=Object.entries(e.cargo)[0],fit=e.scanReport.weapons.map(g=>U.guns[g.index].registry);
  let dock=false,turned=false,mid=0;const trace=[];
  for(let i=0;i<16000&&!e.dead;i++){
   if(!updateNpcPort(e,.12))flyWalkerPacket(e,.12);if(e.docked)dock=true;
   if(!turned&&e.packetOutbound){turned=true;trace.push(Object.keys(e.cargo)[0])}
   if(e.packetLeg===1&&e.packetOutbound)mid++;
  }
  return [route.id,load,fit.join(','),e.scanReport.magazines,dock,turned,mid,e.dead||false,dist(e.pos,fold.pos),trace[0],e.pos,e.packetLeg];
 });`);
 assert.ok(run("crosses.every(([id,load,fit,stores,dock,turn,mid,dead,range,name])=>load[1]<=45&&walkerPacketGoods.includes(load[0])&&fit==='Natterturn,Natterturn,Natterturn,RoterBlitz,RoterBlitz,RoterBlitz'&&stores.includes('20 ×')&&dock&&turn&&mid>2&&dead&&Math.abs(range-25)<.01&&CommodityMarkets.stock('Omega-7','Freistadt Base').includes(name))"),run('JSON.stringify(crosses)'));
});

test('a Saffron packet retains its filed destination, spent defensive stores and live mine across a flight save',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();const route=walkerPacketRoutes[0];
 flight.pos=V.mix(...route.segments[0],.45);updateWalkerPackets(29.9);const before=world.filter(e=>e.walkerPacket).length;updateWalkerPackets(.11);
 let packet=world.find(e=>e.walkerPacket);const slot=packet.packetSlot;packet.yaw=packet.pitch=packet.roll=0;flight.pos=V.add(packet.pos,[0,0,-100]);
 packet.mineDelay=0;layPatrolMine(packet,.1,'mooring');scanShip(packet);const html=scanReportBody(packet);
 const cargo=JSON.stringify(packet.cargo),here=packet.pos.slice();saveWalkerPackets();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 packet=world.find(e=>e.packetSlot===slot);const mine=world.find(e=>e.packetMine),same=dist(here,packet.pos)<.001&&JSON.stringify(packet.cargo)===cargo;
 const readable=html.includes('Ammunition aboard')&&html.includes('19 × Mooring mine')&&html.includes('Declared destination');
 `);
 assert.ok(run("before===0&&same&&readable&&packet.mineStock===19&&packet.scanReport.destination==='Freistadt Base'&&mine.ownerId===packet.id"));
});

test('the Saffron terminals have twelve separate covered receiving bays with open corridors and working pressure doors',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();const ports=world.filter(e=>e.saffronTerminal);
 const measurements=ports.map(port=>{
  const spec=saffronHarbors[port.saffronTerminal-1];
  const clear=spec.berths.map((_,i)=>{
   const b=saffronBayFrame(port,i),from=V.add(b.mouth,V.mul(b.axis,28)),inward=V.mul(b.axis,-1);
   const before=berthSurface(port,from,inward,145)?.distance;
   reserveShutters(port,2,i);worldClock+=1.4;
   const open=berthSurface(port,from,inward,145)?.distance;
   const next=(i+1)%spec.berths.length,other=shutterOpening(port,next);
   worldClock+=5;
   return [before,open,other,dist(from,b.inside)];
  });
  observeContact(port,'Arrival');const entry=Object.values(p.notebook).find(e=>e.name===port.name),book=notebookModel(entry,renderer);book.extra();
  return [spec.berths.length,spec.moors.filter(m=>m.type==='medium').length,spec.moors.filter(m=>m.type==='large').length,clear,entry.saffronTerminal];
 });
 const amber=ports.find(e=>e.saffronTerminal===3),pose=t=>{const parts=[];visitSaffronTerminal(amber,{mesh:(k,build,pos,size,b)=>{if(k.includes('ore cart')||k.includes('dish'))parts.push([k,pos,b])}},t);return parts};
 const first=pose(5),later=pose(15);p.walkerGasTime=15;p=JSON.parse(JSON.stringify(p));spawnLocal(true);const resumed=pose(p.walkerGasTime);
 `);
 assert.equal(run('JSON.stringify(measurements.map(x=>x.slice(0,3)))'),JSON.stringify([[8,4,1],[2,1,1],[2,1,1]]));
 assert.ok(run('measurements.every(([n,m,l,clear,id])=>id&&clear.every(([closed,open,other,pad])=>closed>26&&closed<32&&open>pad+15&&other===0))'),run('JSON.stringify(measurements)'));
 assert.ok(run('dist(first[1][1],later[1][1])>1&&dist(first[0][2][0],later[0][2][0])>.1&&JSON.stringify(later)===JSON.stringify(resumed)'));
});

test('two ships receive independent Saffron bays and an older in-flight save keeps its original port geometry',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();const port=laneRoutePort('Freistadt Base');
 const a=saffronBayFrame(port,2),b=saffronBayFrame(port,6);
 flight.pos=a.exit.slice();maneuver('dock',port);const assigned=saffronBaySlot(port);
 const packet=walkerPacket(walkerPacketRoutes[0],3,b.exit.slice(),-1,false);queueNpcBerth(packet,port,true);
 const npcBay=packet.harborBay,phase=packet.npcPort.phase,thirdBerthFree=!portCorridorBusy(port,{harborBay:3});
 stationTransition('dock',port,()=>{});const route=flight.sequence.berthRoute;
 const foe=walkerPacket(walkerPacketRoutes[1],4,a.exit.slice(),-1,false);const alternate=assignSaffronBay(port,foe);
 reserveShutters(port,4,assigned);worldClock+=1.4;const lit=shutterOpening(port,assigned);
 p.saffronTerminalChart=0;p.loc={pos:a.inside.slice()};p.port=null;flight.sequence=null;spawnLocal(true);
 const legacy=!laneRoutePort('Freistadt Base').saffronTerminal;p.loc=null;spawnLocal();const upgraded=laneRoutePort('Freistadt Base').saffronTerminal;
 `);
 assert.ok(run("assigned===2&&npcBay===6&&phase==='approach'&&thirdBerthFree&&route.frame.slot===2&&alternate!==2&&alternate!==6&&lit===1&&legacy&&upgraded===1"),run('JSON.stringify([assigned,npcBay,phase,thirdBerthFree,route.frame.slot,alternate,lit,legacy,upgraded])'));
});

test('the two guild weigh trains transfer physical holds at both ends and resume on the loading jaws',()=>{
 for(const route of [0,1]){
  const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();p.claimTraffic={next:1,wait:{}};
  const route=${route},run=claimRuns[route],mineral=route?'Copper':'Silver';
  let train=createClaimTrain(route,0,0,run.center.slice(),true);
  const measurements=[],seen=new Set();
  let reloads=0,claimed=false,largeFree=false,originalBayFree=false,fullOre=0,partial=0;
  for(let i=0;i<6000&&train.haulTrip<2;i++){
   worldClock+=.12;flyClaimTrain(train,.12);
   const s=train.claimVisit;if(!s)continue;
   const event=train.haulTrip+'/'+s.phase,port=claimFreightPort(train);
   if(s.phase==='unload'||s.phase==='load'){
    const b=claimFreightFrame(port,s.slot,train),socket=freightSocket(train);
    const tip=mountToWorld(V.add(socket.seat,[0,0,socket.length]),train.pos,V.basis(train.yaw,train.pitch,train.roll),1);
    measurements.push(dist(tip,b.mouth));
    if(train.toFace){
     p.ship=U.ships.findIndex(h=>h.registry==='Sounder');claimed=portCorridorBusy(port);
     p.ship=U.ships.findIndex(h=>h.registry==='Anvil Expedition');largeFree=!portCorridorBusy(port);
    }else originalBayFree=!portCorridorBusy(port);
    if(!seen.has(event)&&s.age>3){
     seen.add(event);
     if(train.toFace&&s.phase==='load'){partial=train.cargo[mineral];fullOre=s.outgoing.quantity}
     const saved=JSON.stringify([s,train.cargo]);saveClaimTraffic();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
     train=world.find(e=>e.claimTrain);if(saved!==JSON.stringify([train.claimVisit,train.cargo]))throw Error('Cargo or coupling changed on reload');
     reloads++;
    }
   }
  }
  flight.pos=V.add(train.pos,[0,93,0]);scanShip(train);
  const mounts=npcWeaponMounts(train),seats=mounts.map(m=>npcSocket(train,m,V.basis()).anchor.join('/'));
  const report=train.scanReport,book=Object.values(p.notebook),yard=dropShipEquipment(train,0);
  `);
  assert.ok(run('train.haulTrip===2&&partial>0&&partial<fullOre&&reloads===4&&claimed&&largeFree&&originalBayFree'));
  assert.ok(run('measurements.length>100&&measurements.every(n=>n<.00001)&&!train.cargo[mineral]&&Object.values(train.cargo)[0]>0'));
  assert.ok(run("new Set(seats).size===6&&report.weapons.every(w=>w.range===1200&&w.rate===2)&&book.some(e=>e.claimTrain)&&book.some(e=>e.name==='Foundry carriage turret')&&yard===null"));
 }
});

test('double weigh trains queue for a shared jaw and their fighter escorts retain ammunition and mine ownership',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();flight.pos=claimRuns[0].center.slice();
 const state=p.claimTraffic={next:0,wait:{}},roll=Math.random;
 Math.random=()=>.8;spawnClaimFormation(0,state,1);const refused=state.next===0;spawnClaimFormation(0,state,0);Math.random=roll;
 const trains=world.filter(e=>e.claimTrain),guards=world.filter(e=>e.claimEscort),rig=claimFreightPort(trains[0]);
 const b=claimFreightFrame(rig,0,trains[0]);
 trains[0].pos=b.exit.slice();flyClaimTrain(trains[0],.1);
 trains[1].pos=b.exit.slice();flyClaimTrain(trains[1],.1);
 const queued=trains[0].claimVisit.slot===0&&!trains[1].claimVisit&&freeClaimMoor(rig,trains[1])===null;
 const guard=guards[0];guard.retaliating=true;guard.yaw=0;guard.pitch=0;guard.roll=0;
 flight.pos=V.sub(guard.pos,[0,0,90]);guard.mineDelay=0;layPatrolMine(guard,.1,'mooring');scanShip(guard);
 const scanned=guard.scanReport.weapons.map(w=>U.guns[w.index].registry),magazines=guard.scanReport.magazines;
 const slot=guard.haulSlot;saveClaimTraffic();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 const restored=world.find(e=>e.claimEscort&&e.haulSlot===slot),mine=world.find(e=>e.claimMine);
 `);
 assert.ok(run('refused&&trains.length===2&&guards.length===3&&queued'));
 assert.ok(run("scanned.join()===Array(3).fill('Vampire 2').join()&&magazines.includes('19')&&restored.mineStock===19&&restored.missileStock===20&&restored.disruptorStock===5&&restored.cmStock===20&&mine.ownerId===restored.id"));
});

test('guild freight passes the outlaw post peacefully and its escorts defend the train when attacked',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();p.claimTraffic={next:3,wait:{}};
 const train=createClaimTrain(0,0,0,[0,2500,0],true),wing=createClaimEscort(0,1,0,[150,2500,0],0);
 const packet=walkerPacket(walkerPacketRoutes[0],3,[0,2500,390],0,false);
 const neutral=!isHostile(train)&&!claimOpponent(train);
 packet.faction='Corsairs';const rival=claimOpponent(wing)===packet;packet.dead=true;
 train.yaw=train.pitch=train.roll=0;flight.pos=V.add(train.pos,[0,250,400]);hurt(train,1,1,'laser');
 const axes=V.unit(V.sub(flight.pos,train.pos));for(let i=0;i<40;i++){
  advanceNpcWeapons(train,.05);updateNpcEquipment(train,axes,.05,flight);fireNpcGuns(train,axes,null,true,flight.pos,.05);
 }
 const shots=bolts.filter(b=>b.source===train.id),large=npcWeaponMounts(train);
 const armed=shots.every(b=>large.some(m=>m.key===b.mount)&&b.weaponIndex===train.gunIndex);
 `);
 assert.ok(run('neutral&&rival&&isHostile(train)&&isHostile(wing)&&shots.length>=2&&armed'),run('JSON.stringify([neutral,rival,isHostile(train),isHostile(wing),shots.length,armed])'));
});

test('corporate freight lines exchange local mine exports and enter the Stuttgart ring perpendicular to its face',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();p.claimTraffic={next:4,wait:{}};
 const gate=laneRoutePort('gate:Stuttgart'),axis=V.basis(gate.yaw)[2],outcomes=[];
 for(const route of [2,3]){
  const line=claimRuns[route],mine=laneRoutePort(line.port),exports=CommodityMarkets.stock(p.system,mine.name);
  const hauler=createClaimTrain(route,route,route,line.center.slice(),true),allowed=Object.keys(hauler.cargo).every(n=>line.goods.includes(n));
  const guard=createClaimEscort(route,route+7,route,V.add(hauler.pos,[90,24,-140]),0);
  const guardFit=npcWeaponMounts(guard).map(m=>U.guns[m.index].registry).join(),gun=U.guns[guard.gunIndex],weapons=npcWeaponMounts(hauler).length;
  let crossed=false,departedCargo=false,previous=-500,atGate=0;
  for(let i=0;i<11000&&!hauler.dead;i++){
   worldClock+=.12;flyClaimTrain(hauler,.12);
   if(!hauler.toFace)departedCargo=Object.keys(hauler.cargo).every(n=>exports.includes(n));
   if(hauler.claimPassage?.age>2.5){
    const delta=V.sub(hauler.pos,gate.pos),along=V.dot(delta,axis);
    if(V.len(V.sub(delta,V.mul(axis,along)))>.001||V.dot(V.basis(hauler.yaw,hauler.pitch,hauler.roll)[2],axis)<.99999)throw Error('Freight missed the gate bore');
    crossed||=previous<0&&along>=0;previous=along;atGate++;
   }
  }
  outcomes.push([allowed,departedCargo,guardFit,guard.shieldType,guard.missileStock,guard.disruptorStock,weapons,crossed,hauler.dead,atGate,gun.name]);
 }`);
 assert.ok(run("outcomes.every(([goods,loaded,fit,shield,missiles,wasps,guns,crossed,departed,samples])=>goods&&loaded&&fit===Array(4).fill('Adv. Flashpoint').join()&&shield==='Graviton'&&missiles===0&&wasps===5&&guns===6&&crossed&&departed&&samples>35)"),run('JSON.stringify(outcomes)'));
});

test('the entire armored transport fits into each mine vault and leaves with its own nine turrets and escorts',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();p.claimTraffic={next:0,wait:{}};
 const stock=claimRuns.slice(2).every(r=>r.goods.every(n=>U.goods.some(g=>g.name===n))),checks=[];
 for(const route of [2,3]){
  const mine=laneRoutePort(claimRuns[route].port);
  for(const slot of [0,1]){
   const ship=createClaimTrain(route,slot,0,claimRuns[route].center.slice(),true,true),b=claimFreightFrame(mine,slot,ship);
   ship.pos=b.exit.slice();ship.yaw=Math.atan2(-b.axis[0],-b.axis[2]);ship.pitch=ship.roll=0;ship.vel=[0,0,0];
   beginClaimTransfer(ship,mine,slot);const fixed=npcWeaponMounts(ship).map(m=>U.guns[m.index].registry);
   for(let i=0;i<150&&ship.claimVisit.phase==='dock';i++){worldClock+=.1;advanceClaimTransfer(ship,mine,.1)}
   const hull=contactTree(vesselHullMesh(ship)),front=hull.hi[2]*ship.scale,rear=-hull.lo[2]*ship.scale;
   const hadClearance=ship.harborBay===slot&&saffronBayOccupied(mine,slot,flight)&&!claimMoorOwner(mine,slot);
   const rays=[];
   for(const x of [-15,0,15])for(const y of [-6,6]){
    const from=mountToWorld([x,y,6],b.mouth,b.basis,1);
    rays.push(berthSurface(mine,from,V.mul(b.axis,-1),125)?.distance||Infinity);
   }
   const occupied=dist(ship.pos,b.mouth),room=Math.min(...rays)-6;
   checks.push([room-occupied-front,occupied-rear,hadClearance,fixed.join(),ship.health,ship.shield]);
   ship.dead=true;worldClock+=35;
  }
 }
 const roll=Math.random;Math.random=()=>.99;flight.pos=claimRuns[2].center.slice();spawnClaimFormation(2,p.claimTraffic,0,true);Math.random=roll;
 const flotilla=world.filter(e=>!e.dead&&e.haulGroup===0),bond=flotilla.find(e=>e.claimArmored);
 flight.pos=V.add(bond.pos,[0,140,0]);scanShip(bond);const library=Object.values(p.notebook).find(e=>e.claimArmored);
 notebookModel(library,renderer).extra();`);
 assert.ok(run('stock&&checks.every(([front,rear,held,guns,hull,shield])=>front>1&&rear>1&&held&&guns===[...Array(6).fill("Adv. Starbeam Turret"),...Array(3).fill("Starbeam Turret")].join()&&hull>400&&shield===0)'),run('JSON.stringify(checks)'));
 assert.ok(run("flotilla.length===4&&bond.scanReport.ship==='Armored transport'&&!!library"));
});

test('a restored bond carrier keeps the opening of its assigned pressure doors and the load lamps stay mounted to the hull',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();p.claimTraffic={next:1,wait:{}};
 let bond=createClaimTrain(3,0,0,claimRuns[3].center.slice(),true,true),port=claimFreightPort(bond);
 const bay=claimFreightFrame(port,1,bond);bond.pos=bay.exit.slice();beginClaimTransfer(bond,port,1);worldClock+=.67;advanceClaimTransfer(bond,port,.67);
 const open=shutterOpening(port,1);saveClaimTraffic();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 bond=world.find(e=>e.claimArmored);port=claimFreightPort(bond);
 const resumed=shutterOpening(port,1),other=shutterOpening(port,0);
 const types=[bond,createClaimTrain(2,1,1,claimRuns[2].center.slice(),true)].map(e=>{
  const geom=shipMesh(e.model),marks=manifestPanelSeats(e);
  const gap=marks.map(m=>{const ray=m.basis[2],from=V.add(m.foot,V.mul(ray,.5));return Math.abs(meshContact(geom,from,V.mul(ray,-1),1).distance-.5)});
  const lamps=()=>{let n=0;visitFreightPanels(e,{mesh(){},glow(){n++}});return n};
  e.claimVisit={phase:'unload',age:6,duration:8};const low=lamps();e.claimVisit={phase:'load',age:9,duration:10};return [marks.length,gap,low,lamps()];
 });`);
 assert.ok(run('open>.3&&open<.7&&Math.abs(open-resumed)<.0001&&other===0'));
 assert.ok(run('types.every(([n,gap,low,high])=>n===4&&gap.every(d=>d<1e-6)&&low>0&&high>low)'),run('JSON.stringify(types)'));
});

test('freight captains triangulate Five Bells, remember the identification and keep their own prerecorded voices after a reload',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();p.claimTraffic={next:9,wait:{}};
 let sal=createClaimTrain(0,0,0,claimRuns[0].center.slice(),true),second=createClaimTrain(0,1,0,V.add(sal.pos,[300,0,0]),true);
 let nell=createClaimTrain(2,2,2,claimRuns[2].center.slice(),true,true),dara=createClaimEscort(3,3,3,claimRuns[3].center.slice(),0);
 const call=e=>{flight.pos=V.add(e.pos,[0,60,36]);focusId=e.id;hail();return [radio.speaker,radio.line]};
 const intros=[sal,nell,dara].map(call),shared=[call(sal),call(dara)];
 let fix=world.find(e=>e.freightSearch&&!e.dead);const visible=chartContactVisible(fix)&&plotLocalCourse(fix);
 const partial=freightCorrespondence({claimTrain:true}),scan=scanShip(dara)&&dara.scanReport.pilot;
 saveClaimTraffic();p=JSON.parse(JSON.stringify(p));spawnLocal(true);fix=world.find(e=>e.freightSearch);
 sal=world.find(e=>e.freightCrew==='guild');nell=world.find(e=>e.freightCrew==='assay');dara=world.find(e=>e.freightCrew==='guard');
 const wreck=world.find(e=>e.walkerWreck&&e.burialSerial===1);flight.pos=fix.pos.slice();focusId=fix.id;flight.notebookCheck=0;updateNotebookSightings();
 const retired=fix.dead&&focusId===wreck.id&&knowsFiveBells(),answers=[sal,nell,dara].map(call),number=p.log.length;call(sal);
 const archive=freightCorrespondence(Object.values(p.notebook).find(e=>e.walkerWreck&&e.name==='Five Bells'));
 const takes=Object.values(freightCrews).flatMap(({speaker,...lines})=>Object.values(lines).map(line=>VoiceBank.clips[VoiceBank.key(line,speaker)]));
 const finalState=JSON.parse(JSON.stringify(p.claimStory));
 `);
 assert.ok(run("!second.freightCrew&&visible&&scan==='Dara Ahn'&&partial.includes('Sal Paredes')&&partial.includes('Dara Ahn')&&!partial.includes('Nell Armitage')&&retired"));
 assert.ok(run("answers.every(([speaker,line])=>Object.values(freightCrews).some(c=>c.speaker===speaker&&c.answer===line))&&archive.includes('close this ledger')&&p.log.length===number&&['guild','assay','guard'].every(k=>finalState[k].answered)"));
 for(const path of run('takes'))assert.ok(path&&fs.existsSync(path),String(path));
});

test('a pilot who already identified Five Bells can tell the family without recreating a search or surrendering the silver',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();const wreck=world.find(e=>e.walkerWreck&&e.burialSerial===1);
 observeContact(wreck,'Visual identification');const cargoBefore=JSON.stringify(p.cargo),credits=p.credits;
 const sal=createClaimTrain(1,0,0,claimRuns[1].center.slice(),true);focusId=sal.id;hail();hail();
 const reply=radio.line,note=freightCorrespondence({claimTrain:true});placeFreightSearch();`);
 assert.ok(run("reply===freightCrews.guild.answer&&p.claimStory.guild.answered&&!p.claimStory.fix&&!world.some(e=>e.freightSearch)&&p.credits===credits&&JSON.stringify(p.cargo)===cargoBefore&&note.includes('Sal Paredes')"));
});

test('the Saffron patrol chart has fifty full cylinders, repeated return legs and two reversible open beats',()=>{
 const run=game();run(`const routes=saffronPatrolRoutes;
 const count=routes.reduce((sum,r)=>sum+r.zones.length,0),visits=routes.reduce((sum,r)=>sum+r.legs.length,0);
 const joins=routes.flatMap(r=>r.legs.slice(1).map((l,i)=>dist(l[0],r.legs[i][1])));
 const loops=routes.filter(r=>r.closed).map(r=>dist(r.legs.at(-1)[1],r.legs[0][0]));
 const bounds=routes.every(r=>r.legs.every(line=>{
  const mid=V.mix(...line,.5),axis=V.unit(V.sub(line[1],line[0]));
  return insideSaffronLeg(line,V.add(mid,[0,749,0]))&&!insideSaffronLeg(line,V.add(mid,[0,751,0]))&&!insideSaffronLeg(line,V.add(line[1],axis));
 }));
 const open=routes.filter(r=>!r.closed).map(r=>r.zones[0][3]).sort((a,b)=>a-b);
 `);
 assert.ok(run('count===50&&visits===52&&routes.length===12&&Math.max(...joins)<151&&Math.max(...loops)<670&&bounds'));
 assert.equal(run('open.join()'),'8329,31354');
});

test('Saffron patrols use fitted fighter hulls, faction-specific magazines and the actual hostile industrial fleets',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();
 const patrol=(key,fleet,place,group)=>{const r=saffronRouteByKey.get(key);return createSaffronPatroller(r,fleet,group+place,group,place,0,false,[31000+place*80,150,21000]);};
 const assay=patrol('kruger2','assay',0,0),miner=patrol('img3','guild',0,10),hunter=patrol('bounty1','hunter',0,20);
 const red=patrol('hessians3','hessian',0,30),wing=patrol('hessians3','hessian',1,30),corsair=patrol('hessians3','corsair',0,40);
 const scans=[assay,miner,hunter,red,wing,corsair].map(e=>{flight.pos=V.add(e.pos,[0,24,-52]);scanShip(e);return [e.scanReport.weapons.length,e.mineStock,e.scanReport.magazines,e.scanReport.destination]});
 const valid=[assay,miner,hunter,red,wing,corsair].every(e=>npcWeaponMounts(e).every(m=>m.index>=0)&&!e.freightCrew&&!e.claimEscort);
 const before=[npcOpponent(assay),npcOpponent(miner),npcOpponent(hunter),npcOpponent(corsair)].map(e=>e?.faction);
 recordAggression(red);
 const kit=e=>npcWeaponMounts(e).map(m=>U.guns[m.index].registry).join('/');
 `);
 assert.ok(run('valid&&scans.every(r=>r[2].length&&r[3].includes("leg 1/"))'));
 assert.equal(run('scans.map(row=>row[0]).join()'),'4,3,6,6,6,6');
 assert.equal(run('scans.map(row=>row[1]).join()'),'20,20,5,20,20,5');
 assert.ok(run(`kit(wing)==='RoterBlitz/Natter Zwei/Natter Zwei/Natter Zwei/Natter Zwei/Natter Zwei'&&kit(red).split('Natterturn').length===4&&kit(corsair).split('Angelito Mk III').length===5`));
 assert.ok(run("before[0]==='Red Hessians'&&before[1]==='Corsairs'&&['Red Hessians','Corsairs'].includes(before[2])&&before[3]&&wing.retaliating&&!assay.retaliating"));
});

test('Saffron patrol pilots reverse at their far endpoint and keep group, fittings, magazines and mine ownership on reload',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;spawnLocal();enterFlight();p.saffronPatrols={next:7,wait:{hessians5:41}};
 const route=saffronRouteByKey.get('hessians5'),line=route.legs[0];
 let red=createSaffronPatroller(route,'hessian',5,5,0,0,false,line[1].slice());
 let wing=createSaffronPatroller(route,'hessian',6,5,1,0,false,V.add(red.pos,[80,0,-110]));
 flySaffronPatrol(red,.06);flySaffronPatrol(wing,.06);
 red.mineStock=12;red.disruptorStock=2;red.fittingHealth={'2':0};red.shield-=42;red.weaponBank={energy:34};red.vel=[11,12,13];
 const mine=Hardware.mine.find(m=>m.id==='mooring');patrolMine(mine,V.add(red.pos,[0,12,0]),[0,0,4],16,3,5,'saffron');
 const pos=red.pos.slice();saveSaffronPatrols();p=JSON.parse(JSON.stringify(p));spawnLocal(true);
 red=world.find(e=>e.patrolSlot===5);wing=world.find(e=>e.patrolSlot===6);const restoredMine=world.find(e=>e.saffronMine);
 `);
 assert.ok(run('red.patrolReverse&&wing.patrolReverse&&red.patrolGroup===wing.patrolGroup&&red.patrolPlace===0&&red.patrolLeg===0&&dist(pos,red.pos)<.001'));
 assert.ok(run("red.mineStock===12&&red.disruptorStock===2&&red.fittingHealth['2']===0&&red.weaponBank.energy===34&&red.shield===red.maxShield-42&&red.vel.join()==='11,12,13'&&restoredMine.ownerId===red.id&&p.saffronPatrols.wait.hessians5===41"));
});

test('Saffron patrols draw either faction on the shared circuit, observe the patrol population limit and shoot their rivals',()=>{
 const run=game();run(`p.system='Omega-7';p.port=null;p.rep['Red Hessians']=60;spawnLocal();enterFlight();
 const mixed=saffronRouteByKey.get('hessians3'),state=p.saffronPatrols={next:0,wait:{}},base=[-12000,1800,5000];
 flight.pos=V.mix(...mixed.legs[0],.5);const savedRandom=Math.random;
 const pick=roll=>{Math.random=()=>roll;spawnSaffronPatrol(mixed,0,state,[]);const group=world.filter(e=>e.saffronPatrol&&!e.dead);
  const fleet=group[0]?.patrolFleet,count=group.length;spawnSaffronPatrol(mixed,0,state,group);
  const unchanged=world.filter(e=>e.saffronPatrol&&!e.dead).length===count;group.forEach(e=>e.dead=true);return [fleet,count,unchanged]};
 const groups=[pick(.12),pick(.84)];Math.random=savedRandom;
 flight.pos=V.add(base,[500,100,0]);flight.throttle=0;
 const red=createSaffronPatroller(saffronRouteByKey.get('hessians5'),'hessian',50,50,0,0,false,base.slice());
 const blue=createSaffronPatroller(saffronRouteByKey.get('kruger2'),'assay',51,51,0,0,false,V.add(base,[0,0,340]));
 red.yaw=0;blue.yaw=Math.PI;red.pitch=blue.pitch=0;red.vel=blue.vel=[0,0,0];
 const before=blue.shield,mounts=new Set();
 for(let t=0;t<400&&blue.shield>=before;t++){updateFlight(.05);for(const b of bolts)if(b.source===red.id)mounts.add(b.mount);}
 const hit=blue.shield<before;blue.dead=true;p.rep['Red Hessians']=-65;
 flight.pos=V.add(red.pos,V.mul(V.basis(red.yaw,red.pitch)[2],200));flight.vel=[0,0,0];const pilotShield=p.shield;
 for(let t=0;t<500&&p.shield>=pilotShield;t++)updateFlight(.05);
 `);
 assert.equal(run('JSON.stringify(groups)'),JSON.stringify([['corsair',3,true],['hessian',4,true]]));
 assert.ok(run('hit&&mounts.size>0&&p.shield<pilotShield'));
});

test('dosimeter measures actual shielded hull loss per minute at different flight rates',()=>{
 const run=game();
 for(const hz of [30,60,144]){
  for(const charge of [0,.5,1]){
   const result=run(`(()=>{
    world=[];hazardZones=[{name:'Test belt',kind:'radiation',r:4000,pos:[0,0,0],dose:2.64}];
    flight.pos=[0,0,0];p.hull=maxHull();p.shield=maxShield()*${charge};
    const start=p.hull,reading=radiationReading(environmentAt(flight.pos));
    for(let i=0;i<${hz};i++)updateEnvironment(1/${hz});
    return [start-p.hull,reading.loss,reading.band,radiationRate(reading.loss)];
   })()`);
   assert.ok(Math.abs(result[0]-2.64*(1-.45*charge))<1e-8);
   assert.ok(Math.abs(result[1]-result[0])<1e-8);assert.equal(result[2],2);
   assert.equal(result[3],String(Math.round(result[0]*60)));
  }
 }
});

test('radiation caution rearms at stronger fields and independently of a shield alarm',()=>{
 const run=game();run(`
 p.system='Omega-11';spawnLocal();world=[];
 const tone=[];sound=name=>tone.push(name);const messages=[];notify=s=>messages.push(s);
 const visit=(dose,extra={})=>{environment={radiation:dose,labels:[],...extra};radiationAlarm(radiationReading());return cockpitLamps()[2]};
 visit(.18);pressCockpitLamp('caution');const first=flight.cautionAcknowledged;
 visit(.18);const held=flight.cautionAcknowledged;
 visit(2.64);const hotter=!flight.cautionAcknowledged;
 pressCockpitLamp('caution');p.shield=0;cockpitLamps();const low=!flight.cautionAcknowledged;
 pressCockpitLamp('caution');visit(.00012,{radiationShadow:true});const sheltered=flight.cautionAcknowledged;
 const shadow=radiationReport(radiationReading());p.shield=maxShield();const clear=!visit(0)&&!flight.cautionAcknowledged;
 visit(.18);const renewed=!flight.cautionAcknowledged;visit(0,{stellarDamage:10000});const lethal=radiationReading();
 `);
 assert.ok(run('first&&held&&hotter&&low&&sheltered&&clear&&renewed'));
 assert.equal(run('shadow'),'PLANET SHADOW · <0.1 hull/min');
 assert.equal(run('lethal.band===3&&lethal.loss===10000&&lethal.label==="STELLAR HEAT"'),true);
 assert.equal(run('tone.length'),3);assert.ok(run('messages.some(s=>s.includes("Shields low"))'));
});

test('Rift-11 excavator cuts the actual rotated lava face and keeps its shift and assay story on reload',()=>{
 const run=game(true);run(`p.system='Omega-11';p.port=null;spawnLocal();enterFlight();
 const rig=world.find(e=>e.furnaceMiner),face=getE(rig.walkerFaceId),basis=V.basis(rig.yaw);
 const errors=rig.cutterSeats.map((seat,i)=>{
  const t=(40.5-rig.walkerRig*.31-i*.42)/.16,arm=walkerArms(rig,t,basis)[i];
  const axis=V.unit(V.sub(arm.tip,arm.root)),hit=orientedMeshContact(asteroidMesh(face),face.pos,asteroidBasis(face),face.scale,arm.root,axis,200);
  return Math.abs(dist(arm.root,arm.tip)-hit.distance);
 });
 flight.pos=V.add(rig.pos,[0,90,45]);updateEnvironment(2);const phase=miningClock(rig);
 focusId=rig.id;scanTarget();const report=rig.scanReport,record=Object.values(p.notebook).find(e=>e.name===rig.name);
 hailWalkerRig(rig);const first=radio.line;hailWalkerRig(rig);const second=radio.line;
 const before=walkerArms(rig,phase,basis)[0].joint;
 angerWalkerRig(rig);save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('free');
 const next=world.find(e=>e.furnaceMiner),after=walkerArms(next,miningClock(next),basis)[0].joint;
 `);
 assert.ok(run('errors.length===2&&errors.every(n=>n<.01)'));
 assert.ok(run('report.weapons.length===10&&report.activity.includes("Diamond")&&record.furnaceMiner'));
 assert.ok(run('first===furnaceShiftRadio.diamond&&second===furnaceShiftRadio.lead&&p.walkerHails[next.name]===2&&p.walkerLeads[next.name]&&next.retaliating'));
 assert.ok(run('dist(before,after)<1e-8&&miningClock(next)===2'));
 assert.ok(run("Object.entries(furnaceShiftRadio).every(([k,line])=>k==='speaker'||VoiceBank.clips[VoiceBank.key(line,furnaceShiftRadio.speaker)])"));
});
test('the station screen protects the launch corridor and both Rift-11 planetary volumes clear the registered flying sites',()=>{
 const run=game();run(`p.system='Omega-11';p.port='Solarius Station';spawnLocal();const port=laneRoutePort(p.port),b=berthFrame(port);
 const inside=radiationReading(environmentAt(flight.pos)),outside=radiationReading(environmentAt(V.add(b.exit,V.mul(b.axis,700))));
 const worlds=world.filter(e=>e.kind==='planet'),sites=world.filter(e=>!worlds.includes(e)&&['wreck','traffic','gate','hole','station'].includes(e.kind));
 const radius=worlds.every(planet=>sites.every(e=>dist(planet.pos,e.pos)>planet.r+e.r));`);
 assert.ok(run('inside.loss===0&&inside.label==="LAUNCH SCREEN"&&outside.loss>0'));
 assert.ok(run('worlds.length===2&&dist(worlds[0].pos,worlds[1].pos)>worlds[0].r+worlds[1].r&&radius'));
});

test('three independent Rift-11 fragment watches share accurate firing, collision and notebook geometry',()=>{
 const run=game();run(`p.system='Omega-11';p.port=null;p.rep['Red Hessians']=25;spawnLocal();enterFlight();
 const guards=world.filter(e=>e.furnaceWatch),results=guards.map(e=>{
  const fort=Landmarks.furnaceWatch(e.furnaceWatch),b=V.basis(e.yaw),seat=defenseMount(e,0);
  const hit=weaponRayContact(V.add(seat.anchor,[0,18,0]),[0,-1,0],e,30);
  const safe=!isHostile(e);focusId=e.id;flight.pos=V.add(seat.anchor,[0,125,0]);scanTarget();hail();maneuver('formation',e);
  const clear=shelfCanTrain(e,seat.anchor,[0,1,0]),blocked=!shelfCanTrain(e,seat.anchor,[0,-1,0]);
  return {name:e.name,x:e.pos,angle:e.yaw,safe,clear,blocked,hit:hit?.distance,count:e.scanReport.weapons.length,
   rate:e.scanReport.weapons[0].rate,range:e.scanReport.weapons[0].range,call:radio.line,auto:flight.auto};
 });
 const shapes=guards.map(e=>contactTree(Landmarks.furnaceWatch(e.furnaceWatch).skin).radius);
 p.rep['Red Hessians']=-70;world=guards.slice();const fort=guards[0],base=defenseMount(fort,0);
 flight.pos=V.add(base.anchor,[0,250,0]);flight.vel=[0,0,0];const shots=[];
 for(let j=0;j<190;j++){simTime+=.02;const prev=bolts.length;updateDefenseBattery(fort,flight,.02);if(bolts.length>prev)shots.push(simTime);}
 const samples=bolts.map(b=>[b.mount,b.ttl,V.len(b.vel),b.damage]);
 const speedTest=trackBatteryAxis([0,0,1],[1,0,0],V.basis(),.1,Math.PI/2);
 `);
 assert.ok(run('results.length===3&&results.every((r,i)=>r.safe&&r.clear&&r.blocked&&r.hit>=0&&r.hit<22&&r.auto==null&&r.count===1&&r.rate===2&&r.range===1100&&r.call===furnaceWatchPosts[i].call&&dist(r.x,furnacePoint(furnaceWatchPosts[i].fix))<1e-8)'));
 assert.equal(run('new Set(shapes).size'),3);assert.equal(run('Object.values(p.notebook).filter(e=>e.furnaceWatch).length'),3);
 assert.ok(run('shots.length>=4&&shots.slice(1).every((t,i)=>t-shots[i]>=.5-1e-8&&t-shots[i]<.53)'));
 assert.ok(run("samples.every(([m,ttl,v,d])=>m==='t0'&&Math.abs(ttl-.9)<1e-8&&Math.abs(v-1222.2)<1e-6&&d===13.18)"));
 assert.ok(run('Math.abs(Math.acos(speedTest[2])-Math.PI*.05)<1e-8'));
});
test('destroying one fragment watch leaves the other crews on station through export and reload',()=>{
 const run=game(true);run(`p.system='Omega-11';p.port=null;p.rep['Red Hessians']=35;spawnLocal();enterFlight();
 const [first,second,third]=world.filter(e=>e.furnaceWatch);
 hurt(first,45,0,'kinetic');hurt(second,1e6,0,'kinetic');
 const before=first.health;save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('free');
 const guards=world.filter(e=>e.furnaceWatch);
 `);
 assert.ok(run('guards.length===2&&guards.find(e=>e.name===first.name).health===before&&!guards.some(e=>e.name===second.name)&&guards.find(e=>e.name===third.name).health===third.maxHealth'));
});
test('fragment watch shutters seal on an approaching enemy and uncover the quarters after it clears the post',()=>{
 const run=game();run(`p.system='Omega-11';p.port=null;spawnLocal();enterFlight();
 const e=world.find(q=>q.furnaceWatch===1),b=V.basis(e.yaw);world=[e];p.rep['Red Hessians']=-70;
 flight.pos=V.add(e.pos,[0,400,0]);e.fire=99;
 function shutterHeight(){
  let height;visitFurnaceWatch(e,{mesh:(key,build,pos)=>{if(key.endsWith(' shutters'))height=pos[1]}},b,simTime);
  return height;
 }
 const open=shutterHeight();for(let i=0;i<25;i++)updateLocalWorld(.02);const moving=shutterHeight();
 for(let i=0;i<60;i++)updateLocalWorld(.02);const closed=shutterHeight();
 flight.pos=V.add(e.pos,[0,2200,0]);for(let i=0;i<90;i++)updateLocalWorld(.02);
 const again=shutterHeight();`);
 assert.ok(run('open>moving&&moving>closed&&Math.abs(open-closed-2.3)<1e-7&&open===again'));
});

test('Rift-11 charts all thirteen combat paths with original translated cylinders and repeated traversals',()=>{
 const run=game();run(`const routes=furnaceRoutes,visits=routes.flatMap(r=>r.legs);
 const joins=routes.flatMap(r=>r.legs.slice(1).map((line,i)=>dist(line[0],r.legs[i][1])));
 const loops=routes.filter(r=>r.closed).map(r=>dist(r.legs.at(-1)[1],r.legs[0][0]));
 const source=routes.find(r=>r.key==='bw04/bounty2'),start=source.legs[0],end=source.legs.at(-1);
 const mid=V.mix(...start,.5),open=routes.filter(r=>!r.closed).map(r=>r.key);
 `);
 assert.equal(run('routes.length'),13);assert.equal(run('visits.length'),55);
 assert.equal(run('routes.reduce((sum,r)=>sum+r.zones.length,0)'),51);
 assert.ok(run('dist(mid,furnacePoint([-16875,0,-13368]))<.001&&Math.abs(dist(...start)-5988)<.001'));
 assert.ok(run('dist(start[0],end[1])<.001&&dist(start[1],end[0])<.001&&Math.max(...joins)<151&&Math.max(...loops)<750'));
 assert.equal(run('open.join()'),'bw04/hessians8,bw04/daumann2');
 assert.ok(run('insideSaffronLeg(start,V.add(mid,[0,749,0]))&&!insideSaffronLeg(start,V.add(mid,[0,751,0]))'));
});

test('Rift-11 leaders and wings fly and expose their own fitted hull, turret and magazines on scan',()=>{
 const run=game();run(`p.system='Omega-11';p.port=null;spawnLocal();enterFlight();
 const pilot=(fleet,place)=>{const route=furnaceRoutes.find(r=>r.fleet===fleet);
  return createSaffronPatroller(route,fleet,place,0,place,0,false,V.mix(...route.legs[0],.5))};
 const crews=['hunter','hessian','corsair','furnace'].flatMap(fleet=>[pilot(fleet,0),pilot(fleet,1)]);
 const hulls=crews.map(e=>U.ships[e.hullIndex].registry),kits=crews.map(e=>npcWeaponMounts(e).map(m=>U.guns[m.index].registry));
 const scans=crews.map(e=>{flight.pos=V.add(e.pos,[0,30,20]);scanShip(e);return e.scanReport});
 const company=crews.at(-2),wing=crews.at(-1);`);
 assert.equal(run('hulls.join()'),'Hammerhead,Barracuda,Stiletto,Stiletto,Centurion,Centurion,Falcon,Hawk');
 assert.equal(run('kits[0].join()'),'Reaver Mk I,Reaver Mk I,Winchester Mk II,Winchester Mk II,Reaver Mk I,Reaver Mk I,Gunslinger Mk I Turret');
 assert.ok(run("kits[1].at(-1)==='Gunslinger Mk I Turret'&&kits[2].at(-1)==='Natter Turret'&&kits[2].join()===kits[3].join()&&kits[4].at(-1)==='Angelito Mk I Turret'"));
 assert.ok(run("scans.every((s,i)=>s.weapons.length===kits[i].length&&s.destination.includes('leg 1/'))&&company.disruptorStock===0&&company.disruptorIndex===null&&wing.disruptorStock===5"));
 assert.equal(run('kits[6].join()'),'Heavy Flashpoint,Heavy Flashpoint,Heavy Flashpoint,Heavy Flashpoint,Adv. Flashpoint');
});

test('Rift-11 patrol encounters respect local capacity and survive export in their own system only',()=>{
 const run=game(true);run(`p.system='Omega-11';p.port=null;spawnLocal();enterFlight();
 const r=furnaceRouteByKey.get('bw04/bounty2');flight.pos=V.mix(...r.legs[0],.57);
 const rand=Math.random;Math.random=()=>.1;const state=p.saffronPatrols={system:p.system,next:0,wait:{}};
 updateSaffronPatrols(.1);const wait=state.wait[r.key],before=world.filter(e=>e.saffronPatrol).length;
 spawnSaffronPatrol(r,0,state,[{saffronPatrol:'bw04/corsairs1'},{saffronPatrol:'bw04/corsairs1'}]);
 const group=world.filter(e=>e.saffronPatrol),lead=group[0];spawnSaffronPatrol(r,0,state,group);
 Math.random=rand;lead.cmStock=7;lead.mineStock=2;lead.disruptorStock=1;lead.fittingHealth={t0:0};
 flight.pos=V.add(lead.pos,[30,20,10]);focusId=lead.id;scanShip(lead);maneuver('formation',lead);save();
 const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('free');const restored=world.find(e=>e.patrolSlot===lead.patrolSlot);
 const followed=flight.auto===restored.id&&flight.autoMode==='formation';p.system='Omega-7';p.port=null;spawnLocal(true);
 `);
 assert.ok(run('wait>89&&before===0&&group.length===2&&state.next===2&&restored.scanned&&followed'));
 assert.ok(run("restored.cmStock===7&&restored.mineStock===2&&restored.disruptorStock===1&&!npcWeaponMounts(restored).some(m=>m.turret)&&!p.saffronPatrols&&!world.some(e=>e.saffronPatrol)"));
});

test('the five Rift-11 packet runs connect the outlaw base to five distinct folds through ten trade cylinders',()=>{
 const run=game();run(`p.system='Omega-11';p.port=null;spawnLocal();enterFlight();
 const paths=localPacketRoutes(),hub=laneRoutePort('Freital Base');
 const result=paths.map(route=>{const lines=route.segments,fold=laneRoutePort(route.fold);
  const adj=lines.slice(1).map((line,i)=>dist(lines[i][1],line[0]));
  const goods=Array.from({length:70},(_,slot)=>Object.keys(walkerPacketManifest(slot,true,route))[0]);
  return [route.fold,lines.length,dist(hub.pos,lines[0][0]),dist(fold.pos,lines.at(-1)[1]),Math.max(0,...adj),goods];
 });`);
 assert.equal(run('new Set(result.map(r=>r[0])).size'),5);assert.equal(run('result.map(r=>r[1]).join()'),'1,1,1,3,4');
 assert.ok(run("result.every(r=>r[2]<450&&r[3]<500&&r[4]<160&&r[5].every(g=>walkerPacketGoods.includes(g)&&CommodityMarkets.stock('Omega-11','Freital Base').includes(g)))"));
});

test('a Rift-11 trader exchanges physical cargo, releases formation and crosses perpendicular to the fold after a save',()=>{
 const run=game(true);run(`p.system='Omega-11';p.port=null;p.rep['Red Hessians']=65;spawnLocal();enterFlight();
 const route=furnacePackets[1],hub=laneRoutePort(route.hub),fold=laneRoutePort(route.fold),bay=berthFrame(hub);
 p.walkerTraffic={system:p.system,next:9,wait:{}};
 let e=walkerPacket(route,8,bay.exit.slice(),-1,false),docked=false;
 const stock=JSON.stringify(e.cargo);flight.pos=V.add(e.pos,[45,6,-32]);scanShip(e);maneuver('formation',e);save();
 let data=JSON.stringify(p);readStore=()=>JSON.parse(data);startPilot('free');e=world.find(q=>q.packetSlot===8);
 const follow=flight.auto===e.id&&e.scanned&&JSON.stringify(e.cargo)===stock&&e.scanReport.weapons.length===7;
 for(let i=0;i<1700&&!e.packetOutbound;i++){if(!updateNpcPort(e,.08))flyWalkerPacket(e,.08);if(e.docked)docked=true}
 const cleared=flight.auto!==e.id,outgoingName=Object.keys(e.cargo)[0];
 for(let i=0;i<6500&&!e.packetPassage;i++)flyWalkerPacket(e,.12);
 const halfway=e.packetPassage&&e.packetPassage.align>0;
 flyWalkerPacket(e,.2);save();data=JSON.stringify(p);startPilot('free');e=world.find(q=>q.packetSlot===8);
 const remaining=e.packetPassage?.align;for(let i=0;i<200&&!e.dead;i++)flyWalkerPacket(e,.05);
 const gate=laneRoutePort(route.fold),axis=V.basis(gate.yaw,gate.pitch,gate.roll)[2],face=V.basis(e.yaw,e.pitch)[2];
 const offset=V.sub(e.pos,gate.pos),aligned=Math.abs(V.dot(axis,face))>.99999&&V.len(V.cross(offset,axis))<.001;
 `);
 assert.ok(run("follow&&docked&&cleared&&halfway&&remaining>.79&&remaining<.81&&e.dead&&aligned&&Math.abs(V.len(offset)-25)<.001&&CommodityMarkets.stock('Omega-11','Freital Base').includes(outgoingName)"));
});

test('Diamond dispatch uses three original trade cylinders, two receiving bays and both registered mooring classes',()=>{
 const run=game();run(`p.system='Omega-11';p.port=null;spawnLocal();enterFlight();
 const route=diamondDispatch,lines=route.legs,port=laneRoutePort(route.port),gate=laneRoutePort('gate:Stuttgart');
 const spec=saffronHarbors[port.saffronTerminal-1],bayA=saffronBayFrame(port,0),bayB=saffronBayFrame(port,1);
 const stock=CommodityMarkets.stock(p.system,port.name);
 const at=V.mix(...lines[1],.5);flight.pos=at.slice();const rand=Math.random;Math.random=()=>.1;
 const state=p.claimTraffic={system:p.system,next:0,wait:{}};spawnClaimFormation(diamondRun,state,4,false,1);const blocked=state.next===0;
 spawnClaimFormation(diamondRun,state,0,false,1);Math.random=rand;
 const train=world.find(e=>e.claimTrain),escort=world.find(e=>e.claimEscort);
 const points=route.legs.map(line=>insideSaffronLeg(line,V.mix(...line,.5)));`);
 assert.ok(run("spec===diamondHarbor&&spec.berths.length===2&&spec.moors.map(m=>m.type).join()==='medium,large'&&V.dot(bayA.axis,bayB.axis)<-.9999"));
 assert.ok(run('dist(port.pos,lines[0][0])<500&&dist(gate.pos,lines[2][1])<1000&&points.every(Boolean)&&lines.length===3'));
 assert.ok(run("stock.join()==='Diamonds'&&blocked&&train.claimLeg===1&&train.largeTrain&&!escort&&U.ships[train.hullIndex]&&train.faction==='Daumann Heavy Construction'"));
});

test('the long train adds a third pair of full-size pods, extended drive mounts and four navigation lights',()=>{
 const run=game();run(`p.system='Omega-11';p.port=null;spawnLocal();enterFlight();
 const port=laneRoutePort(diamondDispatch.port),a=createClaimTrain(diamondRun,1,1,[400,0,0],true,false,false),
 b=createClaimTrain(diamondRun,2,2,[400,0,200],true,false,true),armor=createClaimTrain(diamondRun,3,3,[400,100,0],true,true);
 const hulls=[a,b].map(e=>shipMesh(e.model)),bounds=hulls.map(m=>contactTree(m));
 const driver=createClaimEscort(diamondRun,4,2,[400,60,0],0,true),cadet=createClaimEscort(diamondRun,5,2,[450,60,0],1,false);
 const scan=[a,b,armor,driver,cadet].map(e=>{flight.pos=V.add(e.pos,[0,36,40]);scanShip(e);return e.scanReport});
 for(const e of [a,b])observeContact(e,'Visual identification');
 const logs=Object.values(p.notebook).filter(e=>e.claimTrain&&e.claimRoute===diamondRun&&!e.claimArmored);
 const frame=claimFreightFrame(port,0,b),seat=freightSocket(b);
 const expected=mountToWorld([0,0,seat.reach],frame.inside,V.basis(Math.atan2(-frame.axis[0],-frame.axis[2])),1);`);
 assert.equal(run('hulls.map(h=>h.podSeats.length).join()'),'4,6');assert.equal(run('hulls.map(h=>h.runningLights.length).join()'),'15,19');
 assert.ok(run('bounds[1].lo[2]<bounds[0].lo[2]-1.1&&hulls[1].exhaust.every(e=>e.z< -3)&&dist(expected,frame.mouth)<2&&logs.length===2'));
 assert.ok(run("scan.map(s=>s.weapons.length).join()==='6,6,9,5,4'&&U.ships[driver.hullIndex].registry==='Falcon'&&U.ships[cadet.hullIndex].registry==='Hawk'"));
});

test('diamond freight preserves a partial transfer and the actual train type on export',()=>{
 const run=game(true);run(`p.system='Omega-11';p.port=null;spawnLocal();enterFlight();
 const port=laneRoutePort(diamondDispatch.port),state=p.claimTraffic={system:p.system,next:7,wait:{4:18}};
 const train=createClaimTrain(diamondRun,6,6,[640,35,0],true,false,true),b=claimFreightFrame(port,0,train);
 train.pos=b.exit.slice();train.claimLeg=-1;flyClaimTrain(train,.1);
 for(let i=0;i<300&&!(train.claimVisit?.phase==='load'&&train.claimVisit.age>2);i++)flyClaimTrain(train,.12);
 const partial=train.cargo.Diamonds,age=train.claimVisit.age,goal=train.claimVisit.outgoing.quantity;
 save();const data=JSON.stringify(p);readStore=()=>JSON.parse(data);startPilot('free');const fresh=world.find(e=>e.haulSlot===6);
 const exact=fresh.claimLeg===-1&&fresh.largeTrain&&Models.names[fresh.model]==='Large Train'&&fresh.claimVisit.age===age&&fresh.cargo.Diamonds===partial;
 for(let i=0;i<300&&!fresh.haulTrip;i++)flyClaimTrain(fresh,.12);
 const departed=fresh.haulTrip===1&&fresh.claimLeg===0&&!fresh.toFace&&fresh.cargo.Diamonds===goal;
 p.system='Omega-7';spawnLocal(true);`);
 assert.ok(run('partial>0&&partial<goal&&exact&&departed&&!p.claimTraffic&&!world.some(e=>e.claimTrain)'));
});

test('each diamond freight type flies three inbound cylinders, trades its hold at Solarius and leaves through the gate',()=>{
 for(const [armored,large,inbound] of [[false,true,'Pharmaceuticals'],[false,false,'Pharmaceuticals'],[true,false,'Mining Machinery']]){
  const run=game();run(`p.system='Omega-11';p.port=null;spawnLocal();enterFlight();
  const gate=laneRoutePort('gate:Stuttgart');p.claimTraffic={system:p.system,next:1,wait:{}};
  const hauler=createClaimTrain(diamondRun,0,0,V.mix(...diamondDispatch.legs[2],.9),true,${armored},${large});hauler.claimLeg=2;
  const arrived={...hauler.cargo},phases=[];let clear=Infinity,stalled=0,longest=0,left=null,last=hauler.pos.slice(),time=0;
  for(let i=0;i<4000&&!hauler.dead;i++){
   worldClock+=.12;time+=.12;flyClaimTrain(hauler,.12);flight.pos=V.add(hauler.pos,[0,300,0]);
   clear=Math.min(clear,dist(hauler.pos,furnaceSun.lethalCenter)-furnaceSun.lethalRadius);
   const phase=hauler.claimVisit?hauler.claimVisit.phase:hauler.claimPassage?'gate':'leg '+hauler.claimLeg+(hauler.toFace?' in':' out');
   if(phase!==phases.at(-1))phases.push(phase);
   stalled=dist(hauler.pos,last)<.01&&!hauler.claimVisit?stalled+.12:0;longest=Math.max(longest,stalled);last=hauler.pos.slice();
   if(hauler.haulTrip&&!left)left={...hauler.cargo};
  }`);
  assert.equal(run('phases.join()'),'leg 2 in,leg 1 in,leg 0 in,leg -1 in,dock,unload,load,release,leg 0 out,leg 1 out,leg 2 out,leg 3 out,gate');
  assert.ok(run(`hauler.dead&&dist(hauler.pos,gate.pos)<125&&clear>145&&longest<1&&time<260&&arrived['${inbound}']>0&&left.Diamonds===arrived['${inbound}']&&Object.keys(left).length===1`));
 }
});

const furnaceAreaSetup=`p.system='Omega-11';p.port=null;spawnLocal();enterFlight();
 const zone=key=>furnaceAreas.find(a=>a.key===key);
 const stand=area=>{for(let i=0;i<4000;i++){const r=seeded(area.key+i),reach=Array.isArray(area.size)?Math.max(area.size[0],area.size[2]):area.size;
  const pos=V.add(area.center,[(r()-.5)*2*reach,0,(r()-.5)*2*reach]);
  if(furnaceAreaAt(pos)===area&&dist(pos,furnaceSun.lethalCenter)>furnaceSun.lethalRadius+1500&&!world.some(e=>!e.dead&&dist(e.pos,pos)<(e.r||0)+900))return pos}throw Error('No clear fix in '+area.key)};`;

test('fourteen Rift-11 population volumes keep their retail shapes, priority and encounter weights',()=>{
 const run=game();run(furnaceAreaSetup+`
 const base=laneRoutePort('Freital Base'),quay=laneRoutePort('Solarius Station'),gate=laneRoutePort('gate:Stuttgart');
 const belt=zone('NordostRiemen'),long=V.add(belt.center,V.mul(belt.basis[2],12900)),wide=V.add(belt.center,V.mul(belt.basis[0],7100));
 const weights=furnaceAreas.map(a=>a.encounters.reduce((sum,e)=>sum+e[1],0));
 const kinds=new Set(furnaceAreas.flatMap(a=>a.encounters.map(e=>e[0])));`);
 assert.equal(run('furnaceAreas.length'),14);
 assert.equal(run("furnaceAreas.map(a=>a.sort).sort((a,b)=>a-b).join()"),'1,2,3,4,5,6,7,8,9,10,11,12,13,50');
 assert.equal(run("furnaceAreas.slice(0,8).every(a=>a.port)&&furnaceAreas.slice(8).map(a=>a.key).join()"),'NordwestRiemen,SudwestRiemen,WestRiemen,NordostRiemen,Riemen_Von_Rohe,ambient');
 assert.equal(run("[base,quay,gate].map(port=>furnaceAreaAt(port.pos).key).join()"),'freital,solarius,stuttgart_gate');
 assert.ok(run("insideFurnaceArea(belt,long)&&!insideFurnaceArea(belt,wide)&&insideFurnaceArea(belt,V.add(belt.center,[0,1990,0]))&&!insideFurnaceArea(belt,V.add(belt.center,[0,2010,0]))"));
 assert.ok(run("weights.every(w=>w>.38&&w<=1)&&Math.abs(zone('NordostRiemen').encounters.reduce((sum,e)=>sum+e[1],0)-.63)<1e-9&&Math.abs(zone('Riemen_Von_Rohe').encounters[2][1]-.73)<1e-9&&kinds.size===10"));
 assert.ok(run("dist(zone('ambient').center,furnacePoint([-9459,0,-7355]))<.001&&furnaceAreaAt(V.add(furnaceSun.lethalCenter,[16500,0,0])).key==='Riemen_Von_Rohe'"));
});

test('Rift-11 area flights take their size, hull and guns from the volume level and keep to a beat outside the furnace',()=>{
 const run=game();run(furnaceAreaSetup+`
 const rand=Math.random,state=p.saffronPatrols={system:p.system,next:0,wait:{}},made={},sizes={};
 const meet=(key,kind,fleet,roll)=>{const area=zone(key);flight.pos=stand(area);world=world.filter(e=>!e.saffronPatrol);
  let n=0;Math.random=()=>n++===0?roll:rand();const group=spawnFurnaceWanderers(area,kind,fleet,state,[]);Math.random=rand;return group};
 for(const [key,kind,fleet] of [['ambient','scout','hessian'],['ambient','hunterScout','hunter'],['Riemen_Von_Rohe','scavenger','hessian'],
  ['omega41_hole','defend','corsair'],['stuttgart_gate','hunterDefend','hunter'],['stuttgart_gate','assault','hessian'],
  ['dresden_hole','hunterAssault','hunter'],['WestRiemen','hunterAssault','hunter'],['solarius','defend','furnace']]){
  sizes[key+'/'+kind]=[meet(key,kind,fleet,0).length,(made[key+'/'+kind]=meet(key,kind,fleet,.999)).length].join('-');
 }
 const hull=e=>U.ships[e.hullIndex].registry,guns=e=>npcWeaponMounts(e).map(m=>U.guns[m.index].registry).join();
 const watch=made['omega41_hole/defend'],raid=made['stuttgart_gate/assault'],sweep=made['dresden_hole/hunterAssault'],belt=made['WestRiemen/hunterAssault'];
 const picker=made['Riemen_Von_Rohe/scavenger'][0],route=currentPatrolRoute(picker.saffronPatrol);
 flight.pos=V.add(picker.pos,[0,30,20]);scanShip(picker);
 let clear=Infinity,stray=0,legs=new Set(),anchor=picker.pos.slice();
 for(let i=0;i<3000;i++){worldClock+=.1;simTime+=.1;flySaffronPatrol(picker,.1);flight.pos=V.add(picker.pos,[0,400,0]);
  clear=Math.min(clear,dist(picker.pos,furnaceSun.lethalCenter)-furnaceSun.lethalRadius);stray=Math.max(stray,dist(picker.pos,anchor));legs.add(picker.patrolLeg)}`);
 assert.deepEqual(run('JSON.stringify(sizes)'),JSON.stringify({'ambient/scout':'1-2','ambient/hunterScout':'1-1','Riemen_Von_Rohe/scavenger':'1-1','omega41_hole/defend':'2-3',
  'stuttgart_gate/hunterDefend':'1-2','stuttgart_gate/assault':'3-4','dresden_hole/hunterAssault':'2-3','WestRiemen/hunterAssault':'2-3','solarius/defend':'2-3'}));
 assert.ok(run("guns(watch[0]).startsWith('Salamanca 1,Salamanca 1,Angelito Mk III')&&watch[0].maxShield>watch[1].maxShield&&guns(watch[1]).startsWith('Angelito Mk III,Angelito Mk III,Angelito Mk III,Angelito Mk III,Angelito Mk II')"));
 assert.ok(run("guns(raid[0]).startsWith('Natterturn')&&guns(raid[1]).startsWith('RoterBlitz,Natter Zwei')&&raid.every(e=>guns(e).endsWith('Natter Turret'))"));
 assert.equal(run("[...sweep,...belt,...made['stuttgart_gate/hunterDefend'],...made['solarius/defend']].map(hull).join()"),
  'Hammerhead,Hammerhead,Hammerhead,Hammerhead,Barracuda,Barracuda,Barracuda,Barracuda,Falcon,Hawk,Hawk');
 assert.ok(run("made['ambient/scout'].every(e=>guns(e)===guns(made['ambient/scout'][0]))&&picker.scanReport.destination==='furnace rim'&&picker.scanReport.activity==='Working the wreck field'&&picker.personality==='merchant'"));
 assert.ok(run('route.legs.length===4&&route.legs.every(([a,b],i)=>dist(b,route.legs[(i+1)%4][0])<.001&&segmentGap(a,b,furnaceSun.lethalCenter)>furnaceSun.lethalRadius+259)'));
 assert.ok(run('clear>100&&stray<6500&&legs.size>=3'),run('[clear,stray,legs.size].join()'));
});

test('Rift-11 area encounters obey repopulation, relief, capacity and legality, call the surveyed freight and survive export',()=>{
 const run=game(true);run(furnaceAreaSetup+`
 const rand=Math.random,fold=zone('omega5_hole'),quayArea=zone('solarius'),gateArea=zone('stuttgart_gate');
 const clearShips=()=>{world=world.filter(e=>!isFlightVessel(e))};
 const rolled=(area,roll,near=[])=>{let n=0;Math.random=()=>n++===0?roll:rand();const out=rollFurnaceArea(area,p.saffronPatrols,near);Math.random=rand;return out};
 clearShips();flight.pos=stand(fold);const state=p.saffronPatrols={system:p.system,next:0,wait:{}};
 Math.random=()=>.999;updateFurnaceAreas(.1);const first=state.wait['area/omega5_hole'];updateFurnaceAreas(10);const reset=state.wait['area/omega5_hole'],quiet=!world.some(isFlightVessel);Math.random=rand;
 const watch=rolled(fold,.1),sweep=rolled(fold,.22),courier=rolled(fold,.3),none=rolled(fold,.7);
 const full=rolled(fold,.1,[{},{},{}]).length;
 clearShips();flight.pos=stand(quayArea);const train=rolled(quayArea,.25),carrier=rolled(quayArea,.33);
 clearShips();const base=zone('freital');flight.pos=stand(base);const lawmen=Array(4).fill({faction:'Bounty Hunters Guild'}),outlaws=Array(4).fill({faction:'Red Hessians'});
 const pair=(area,roll,near)=>{let n=0;Math.random=()=>n++===0?roll:n===3?0:rand();const out=rollFurnaceArea(area,p.saffronPatrols,near);Math.random=rand;return out};
 const gateOpen=pair(base,.3,outlaws).length,gateShut=pair(base,.3,lawmen).length,crowded=pair(gateArea,.1,lawmen).length;
 clearShips();flight.pos=stand(fold);const kept=rolled(fold,.1),lead=kept[0],mail=rolled(zone('omega41_hole'),.3)[0]||null;
 flight.pos=stand(zone('omega41_hole'));let n=0;Math.random=()=>n++===0?.3:n===2?0:rand();const corsairMail=rollFurnaceArea(zone('omega41_hole'),state,[])[0];Math.random=rand;
 lead.mineStock=3;const key=lead.saffronPatrol,beat=JSON.stringify(currentPatrolRoute(key).legs);flight.pos=V.add(lead.pos,[40,30,20]);
 save();const stored=JSON.stringify(p);furnaceAreaBeats.clear();readStore=()=>JSON.parse(stored);startPilot('free');
 const again=world.find(e=>e.patrolSlot===lead.patrolSlot&&e.saffronPatrol===key),post=world.find(e=>e.walkerPacket&&e.packetSlot===corsairMail.packetSlot);
 const same=again&&again.mineStock===3&&JSON.stringify(currentPatrolRoute(key).legs)===beat&&U.ships[again.hullIndex].registry==='Stiletto';
 const mailKept=post&&post.faction==='Corsairs'&&U.ships[post.hullIndex].registry==='Centurion';
 p.system='Omega-7';p.port=null;spawnLocal(true);`);
 assert.ok(run("Math.abs(first-9.9)<1e-9&&Math.abs(reset-10)<1e-9&&quiet&&none.length===0&&full===0"),run('[first,reset,quiet,none.length,full].join()'));
 assert.ok(run("watch.length>=2&&watch.every(e=>e.faction==='Red Hessians'&&e.saffronPatrol.startsWith('bw04/area/omega5_hole/defend/'))&&sweep.every(e=>e.faction==='Bounty Hunters Guild')&&sweep.length>=2"));
 assert.ok(run("courier.length===1&&courier[0].walkerPacket==='bw04/hessians2'&&train.length>=1&&train[0].claimTrain&&!train[0].claimArmored&&carrier.some(e=>e.claimArmored)&&carrier.filter(e=>e.claimEscort).length>=1"));
 assert.ok(run("gateOpen===2&&gateShut===0&&crowded===0&&corsairMail.faction==='Corsairs'&&corsairMail.walkerPacket==='bw04/hessians1'"),run("[gateOpen,gateShut,crowded,corsairMail&&corsairMail.faction,corsairMail&&corsairMail.walkerPacket].join()"));
 assert.ok(run("same&&mailKept&&!p.saffronPatrols&&!world.some(e=>e.saffronPatrol)"));
});
