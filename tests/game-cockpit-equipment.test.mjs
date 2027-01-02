import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';
import {npcPortFixture} from './helpers/flight-fixtures.mjs';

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
   return JSON.stringify({tier:npcCombatTier(e),model:e.model,hull:e.health,shield:e.shield,guns,cap:npcHullSpec(e).weaponClass});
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
  // A hull and its fittings are drawn from the entity number. Keep raider 653, a
  // Dagger, whatever else the Greenwater chart holds.
  spawnClock=1e6;entityId=652;let en=makeEnemy([0,0,450]);en.retaliating=true;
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
 const shot=bolts.length===1&&flight.mountFired['1']===simTime&&!('0' in flight.mountFired)&&flight.energy===energy-pilotGunPowerPercent(U.guns[0],ship());
 simTime+=2;keys.add('Backquote');keyFlight('Digit1',{});const second=bolts.length===2;
 keys.clear();transit={};simTime+=2;keyFlight('Numpad1',{});transit=null;
 keyFlight('Digit1',{shiftKey:true});`);
 assert.equal(run("shot&&second&&bolts.length===2&&weaponEnabled('0')&&!weaponEnabled('1')"),true);
});

test('the Cleveland Bay clears nearby cargo while the Broadback has a clear view from its drive housing',()=>{
 const run=game();run(`const checkKeel=model=>{
 const yaw=-5*Math.PI/6,slot=3,socket=turretSocket(model,slot);
 const initial={yaw,pitch:0,axis:[Math.sin(yaw),0,Math.cos(yaw)]};
 const clips=state=>turretHullMask(model,slot,pilotHullScale,worldWeaponAxis(state.axis,socket.basis),.76);
 const raised=clearTurretBarrel(initial,model,slot,pilotHullScale);
 if(clips(raised)||raised.yaw!==yaw)return 'blocked';
 if(clips(initial))return raised.pitch<0?'lowered':'wrong direction';
 return raised.pitch===0?'clear':'unexpected motion';
 };`);
 assert.equal(run('checkKeel(10)'),'lowered');
 assert.equal(run('checkKeel(7)'),'clear');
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
  const short=U.guns.findIndex(g=>g.name==='Parting Saw'),long=U.guns.findIndex(g=>g.registry==='Masterthief 1');
  Object.assign(e,{model:0,yaw:0,pitch:0,fire:0,gunIndex:short,gunLoadout:[short,long],gunSlots:2,turretSlots:0});
  Math.random=()=>.8;flight.pos=[0,0,(U.guns[short].range+U.guns[long].range)/2];fireCombatSalvo(e,flight.pos,null,.025);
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
  const expectedOverflow=5;shot.damage=(pilotGunStrength(0)+expectedOverflow)/(pilotDamageGain()*pilotIncomingFireScale(shot))-shot.damage;
  const second=projectileImpact(shot,from,to);applyProjectileImpact(shot,second);
  const survivors=[];visitPlayerEquipment(flight,{fitting(name){survivors.push(name)},mesh(){}});
  firePrimary('0');const emptyFire=bolts.length;firePrimary('1');`);
 assert.equal(run('protectedGun'),true);assert.equal(run('first.mount.key'),'0');
 assert.ok(run('wear>0&&fullHull===100&&shown.includes("% integrity")'));
 assert.equal(run('p.gunStock[0]'),1);assert.deepEqual([...run('p.mounts')],[null,0]);
 assert.ok(run('!survivors.includes("Gun 1")&&survivors.includes("Gun 2")'));
 assert.equal(run('emptyFire'),0);assert.equal(run('bolts.length'),1);
 assert.ok(Math.abs(run('p.hull-(fullHull-expectedOverflow)'))<1e-6);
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

test('the home screen names a touch screen instead of a mouse and keyboard on a phone',()=>{
 const run=game();
 assert.equal(run('inputStatusLabel()'),'MOUSE + KEYBOARD');
 // A laptop with a touch panel still has a fine primary pointer.
 run(`navigator.maxTouchPoints=10;globalThis.matchMedia=query=>({matches:false})`);
 assert.equal(run('inputStatusLabel()'),'MOUSE + KEYBOARD');
 run(`navigator.maxTouchPoints=5;globalThis.matchMedia=query=>({matches:query==='(pointer:coarse)'})`);
 assert.equal(run('inputStatusLabel()'),'TOUCH SCREEN');
});

test('motion access denial leaves touch steering available',async()=>{
 const run=game();
 await run(`globalThis.DeviceMotionEvent={requestPermission:async()=>'denied'};toggleMotionHelm()`);
 assert.equal(run('motionHelm.mode'),'off');assert.equal(run('tiltActive()'),false);
});

test('the home screen offers fullscreen only where the browser has it and names touch input on a touch screen',()=>{
 const run=game();
 run("showHome()");
 assert.ok(!run("ui.innerHTML").includes('data-action="full"'),'no fullscreen control without a fullscreen API (iPhone Safari)');
 assert.ok(run("ui.innerHTML").includes('MOUSE + KEYBOARD'));
 run("openPage('options')");assert.ok(!run("ui.innerHTML").includes('data-action="full"'));
 run("document.documentElement.webkitRequestFullscreen=()=>{};navigator.maxTouchPoints=5;globalThis.matchMedia=query=>({matches:query==='(pointer:coarse)'});showHome()");
 assert.ok(run("ui.innerHTML").includes('data-action="full"'));
 assert.ok(run("ui.innerHTML").includes('>TOUCH SCREEN</span>'));assert.ok(!run("ui.innerHTML").includes('MOUSE + KEYBOARD'));
 run("openPage('options')");assert.ok(run("ui.innerHTML").includes('data-action="full"'));
});

test('connecting and disconnecting a gamepad updates only the home input label',()=>{
 const run=game();
 run(`showHome();let gp={id:'test pad',connected:true,axes:[],buttons:[]};navigator.getGamepads=()=>[gp];pollPad(0)`);
 assert.equal(run("$('#inputstatus').textContent"),'CONTROLLER CONNECTED');
 assert.match(run('ui.innerHTML'),/id="inputstatus">[^<]*<\/span>[^<]*<button[^>]+data-action="about"/);
 run('gp.connected=false;pollPad(1)');
 assert.equal(run("$('#inputstatus').textContent"),'MOUSE + KEYBOARD');
});

const crossingShip=`
 world=[];hazardZones=[];flight.pos=[0,0,0];flight.vel=[0,0,0];flight.throttle=0;
 flight.direction=V.basis();flight.yaw=flight.pitch=flight.roll=flight.controlBank=0;
 const bogey=makeEnemy([0,0,160]);focusId=bogey.id;flight.consolePage='Combat';
 updateLocalWorld=()=>{};updateEnvironment(0);
 const advance=n=>{for(let i=0;i<n;i++){simTime+=1/120;updateFlight(1/120)}};
`;
test('Track follows one moving contact through a close pass and releases on command',()=>{
 const run=game();run(crossingShip);
 assert.equal(run("approachLabel(target())"),'Track');
 run("consoleCommand('track');advance(4);bogey.pos=[0,0,-180];advance(300)");
 assert.ok(run("flight.auto===bogey.id&&flight.autoMode==='track'&&flight.direction[2][2]<-.9"));
 assert.ok(run("!flight.cruise&&!flight.charge&&bolts.length===0&&approachLabel(target())==='Release'"));
 run("pilotCommand('goto')");
 assert.equal(run('currentManeuver()'),'manual');
 run("maneuver('goto',bogey);advance(1)");
 assert.equal(run('flight.autoMode'),'goto');
});
test('manual cruise takes over from Track without losing the new charge',()=>{
 const run=game();run(crossingShip+"pilotCommand('goto');advance(2);toggleCruise();advance(2)");
 assert.ok(run("flight.auto==null&&flight.autoMode==null&&flight.charge>0"));
});
test('only a held trigger can use the inner silhouette on a crossing pass',()=>{
 const run=game();
 run('const settled=(d,e)=>consoleBearingReady([0,0,1],V.unit([.02,0,1]),d,e)');
 assert.ok(run("settled(150,{r:8})&&!settled(250,{r:8})&&!settled(150,{r:8,trackedGun:0})"));
 assert.ok(run("!settled(150,null)&&!consoleBearingReady([0,0,1],V.unit([.05,0,1]),30,{r:8})"));
 assert.ok(run("touchShot={};!settled(150,{r:8})"));
});
test('a new mark, lost return or destroyed fighter cannot redirect Track',()=>{
 for(const lost of ["focusId=makeEnemy([10,0,200]).id","bogey.cloak=1","bogey.dead=true"]){
  const run=game();run(crossingShip+"pilotCommand('goto');advance(1)");
  assert.equal(run('flight.autoMode'),'track');
  run(lost+";advance(2)");
  assert.ok(run("flight.auto==null&&!flight.cruise&&!flight.charge&&currentManeuver()==='manual'"),lost);
 }
});
test('a held console trigger waits for a selected hostile to return from behind instead of firing dead ahead',()=>{
 const run=game();run(crossingShip+`
  bogey.pos=[0,0,-180];beginConsoleHold(42,'KeyJ');advance(100);
 `);
 assert.ok(run("consoleHeld('KeyJ')&&!flight.mountFired?.[0]&&bolts.length===0"));
 run("bogey.pos=[0,0,170];advance(120)");
 assert.ok(run("flight.mountFired?.[0]>0"));
 run("const last=flight.mountFired[0];focusId=null;advance(90)");
 assert.ok(run("consoleHeld('KeyJ')&&flight.mountFired[0]===last"));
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
 run(`p.cargo[g]--;updateFieldSurvey(.25);flight.pos=V.add(cartridge.pos,[0,0,650]);collect(true);
  updateSalvageTractor(.65);const firstTow=cartridge.tractor.haul,position=cartridge.pos.slice();save();
  p=JSON.parse(JSON.stringify(p));buildStage(false)`);
 assert.ok(run("firstTow>0&&firstTow<1&&obj().tractor.haul===firstTow&&dist(obj().pos,position)<.01&&!p.mission.fieldSurvey.recorder"));
 run(`flight.pos=V.add(position,[0,0,2200]);updateSalvageTractor(.1);updateFieldSurvey(2.5);save();
  p=JSON.parse(JSON.stringify(p));buildStage(false)`);
 assert.ok(run('!obj().tractor&&dist(obj().pos,position)>10&&dist(obj().pos,position)<25'));
 run(`flight.pos=V.add(obj().pos,[0,0,650]);collect(true);updateSalvageTractor(2);p=JSON.parse(JSON.stringify(p));buildStage(false)`);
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

test('a failed projector has its own visible repair path even with an intact hull',()=>{
 const run=game();
 run(`AudioDeck.unlock=()=>{};mountViewer=()=>{};p.hull=maxHull();p.projectorIntegrity=0;p.credits=300;
  mode='station';p.port=sys().base;stationPage('concourse');`);
 assert.ok(run("ui.innerHTML.includes('Repair HUD')&&ui.innerHTML.includes('HUD will launch on backup power')"));
 run("doAction('service')");
 assert.ok(run("ui.innerHTML.includes('Projector offline')&&supplies().repair[1]===120"));
 run("doAction('supply:repair')");
 assert.ok(run("projectorOnline()&&p.credits===180&&!ui.innerHTML.includes('holo-warning')&&!stationTabs().includes('Repair HUD')"));
});

test('projector failure relights the caution lamp through an acknowledged shield warning',()=>{
 const run=game();
 run(`p.shield=0;pressCockpitLamp('caution');p.projectorIntegrity=.15;cockpitLamps()`);
 assert.ok(run('flight.cautionAcknowledged'));
 run('p.projectorIntegrity=0');
 assert.ok(run('cockpitLamps()[2]&&!flight.cautionAcknowledged'));
 run("let warning;notify=text=>warning=text;p.shield=maxShield();flight.energy=100;pressCockpitLamp('caution')");
 assert.ok(run("cockpitLamps()[2]&&flight.cautionAcknowledged&&warning.includes('Holo restarting · backup power')"));
 run("p.projectorIntegrity=1");
 assert.ok(run("!cockpitLamps()[2]&&!flight.cautionAcknowledged"));
});

test('the spare projector restores sights first and never restarts its timer under sustained hits',()=>{
 const run=game();
 run(`mode='flight';p.projectorIntegrity=.08;flight.projectorLaunchAt=simTime-.7;
  p.hull=maxHull();p.shield=0;takeHit(maxHull()*.14);
  const recovery=flight.projectorRestoreAt;
 `);
 assert.ok(run('projectorIntegrity()===0&&!projectorOnline()&&recovery===simTime+1.65'));
 run('simTime+=1.6;takeHit(1)');
 assert.ok(run('!projectorOnline()&&recovery===flight.projectorRestoreAt'));
 run('simTime=recovery+.18');
 assert.ok(run('projectorOnline()&&projectorIgnition().labels>0&&projectorIgnition().wires===0'));
 run('simTime=recovery+.55;takeHit(1)');
 assert.ok(run('projectorIgnition().labels===1&&projectorIgnition().wires>0'));
 run('simTime=recovery+.86;takeHit(1)');
 assert.ok(run('projectorOnline()&&projectorIgnition()===null&&projectorIntegrity()===0'));
 run("mode='station'");
 assert.ok(run("!projectorOnline()&&stationTabs().includes('Repair HUD')"));
});

test('a damaged launch boots all stages on backup power and a previously blind pilot can resume',()=>{
 const run=game();
 run("p.projectorIntegrity=0;mode='approach';startLaunchSeat(0)");
 assert.ok(run('projectorOnline()&&!projectorIgnition().labels'));
 assert.ok(run('simTime+=3;projectorIgnition().labels>0&&!projectorIgnition().wires'));
 assert.ok(run('simTime+=1;projectorIgnition().wires>0'));
 run("mode='flight';delete flight.projectorRestoreAt;flight.projectorLaunchAt=null;updateFlight(.016)");
 assert.ok(run('projectorOnline()&&projectorIgnition()===null'));
});
