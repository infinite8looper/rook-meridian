import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function outerFlight(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,mission:{
  source:'story',index:12,step:6,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,
  sphereWing:{orrel:{},kade:{},ward:{},otto:{},'sortie2-1':{health:210}}}});
  spawnLocal();enterFlight();updateSphereFlight(.02);
  const r=()=>expeditionState().outerFlight, tick=dt=>updateSphereFlight(dt),
   lose=i=>hurt(expeditionShip('feed'+i),1e5), ward=()=>expeditionShip('ward'),
   moon=()=>{expeditionShip('otto').pos=outerMoonFix.slice();tick(.02)},
   center=()=>{expeditionShip('kade').pos=[0,3499,0];tick(.02)},
   reload=()=>{save();startPilot('classic')},lines=()=>[...r().heard,...r().calls],
   near=(a,b)=>Math.abs(a-b)<1e-8;`);
 return run;
}

test('the last well recording replaces the preceding one and keeps the entry available',()=>{
 const run=outerFlight();
 run(`const record=()=>expeditionState().sphereRecord;
  const start=expeditionState().outerCheckpoint;moon();center();
  lose(2);tick(.01);lose(0);tick(.01);reload();`);
 assert.equal(run('record().count'),2);
 assert.ok(run("!record().pilot.mission.expeditionState.sphereRecord&&!record().pilot.mission.expeditionState.outerCheckpoint"));
 run("mode='dead';deathPage()");
 assert.match(run('ui.innerHTML'),/2 of 4 generators down.*Retry from the sphere gate/);
 run('retrySphereProgress()');
 assert.ok(run("!expeditionShip('feed2')&&!expeditionShip('feed0')&&expeditionShip('feed1')&&record().count===2"));
 run("mode='dead';respawn()");
 assert.ok(run("mode==='flight'&&dist(flight.pos,start.loc.pos)<1&&expeditionShip('feed2')&&!record()"));
});

test('outer generators retain the damaged fraction of the former hull scale exactly once',()=>{
 const run=outerFlight();
 assert.deepEqual(Array.from(run("expeditionShips().filter(e=>e.feedIndex!=null).map(e=>e.health)")),[7500,7500,7500,7500]);
 run(`lose(0);hurt(expeditionShip('feed1'),3000);reload();`);
 assert.equal(run("expeditionShip('feed1').health"),4500);
 run(`const old=JSON.parse(localStorage.getItem('sirius.pilot.3.classic'));
  delete old.mission.expeditionState.outerFlight.generatorHull;
  for(const [role,record] of Object.entries(old.mission.expeditionState.ships)){
   if(/^feed[0-3]$/.test(role))record.health=role==='feed1'?167.5:670;
  }
  localStorage.setItem('sirius.pilot.3.classic',JSON.stringify(old));startPilot('classic');`);
 assert.equal(run("expeditionShip('feed1').health"),1875);
 run('reload()');
 assert.ok(run("!expeditionShip('feed0')&&expeditionShip('feed1').health===1875&&expeditionShip('feed2').health===7500"));
});

test('a wall turret acquires at 1320 m, opens fire below 1100 m and keeps its own clock on reload',()=>{
 const run=outerFlight();
 run(`const tower=()=>expeditionShip('outerBattery0'),t=tower();t.pos=[0,9000,0];
  const {b}=defenseMount(t,0),direction=V.unit(V.add(b[2],V.mul(b[1],2)));
  t.batteries=[direction];const p0=defenseBatteryPose(t,0).muzzle;
  const place=d=>{flight.pos=V.add(p0,V.mul(direction,d));flight.vel=[0,0,0]};
  const fire=n=>{for(let j=0;j<n;j++)moveOuterActor(tower(),expeditionState(),.02)};
  const shots=()=>bolts.filter(q=>q.source===tower().id);
  place(1300);fire(100);const acquired=t.sphereGunnery.slots[0].target==='pilot',noFire=shots().length===0;
  const before=JSON.stringify(t.sphereGunnery);reload();const restored=JSON.stringify(tower().sphereGunnery);
  place(1000);fire(480);const indoors=shots(),first=indoors[0];`);
 assert.ok(run('acquired&&noFire&&before===restored'));
 assert.ok(run('indoors.length>=6&&indoors.length<=23'));
 assert.ok(run('first.gunSpec.munitionHull===176.699997&&Math.abs(first.shieldDamage-176.699997*.075)<1e-6'));
 assert.ok(run('Math.abs(V.len(first.vel)-1509.400024)<1e-6&&first.ttl===2.65'));
 run(`const count=shots().length;flight.pos=V.sub(tower().pos,V.mul(b[1],750));fire(200)`);
 assert.ok(run('!tower().sphereGunnery.slots[0].target&&shots().length===count'),'behind the mounting plane');
});

test('an incoming wall bolt resumes over the same remaining distance and hits the pilot once',()=>{
 const run=outerFlight();
 run(`const tower=()=>expeditionShip('outerBattery0'),e=tower();e.pos=[0,9000,0];
  const post=defenseMount(e,0),axis=V.unit(V.add(post.b[2],V.mul(post.b[1],2)));
  e.batteries=[axis];const bore=defenseBatteryPose(e,0);
  flight.pos=V.add(bore.muzzle,V.mul(axis,860));flight.vel=[0,0,0];p.shield=200;
  for(let j=0;j<500&&!bolts.length;j++)moveOuterActor(e,expeditionState(),.02);
  const first=bolts.find(b=>b.emitterRole===e.expeditionRole);
  updateProjectile(first,.093);const position=first.pos.slice(),velocity=first.vel.slice(),owner=first.damageOwner;
  reload();const resumed=bolts.find(b=>b.emitterRole===e.expeditionRole),shield=p.shield;
  const matches=resumed.age===.093&&dist(position,resumed.pos)===0&&dist(velocity,resumed.vel)===0&&
   resumed.damageOwner===owner&&resumed.source===tower().id&&resumed.gunSpec===sphereTowerGuns.wall;
  updateProjectile(resumed,.6);const loss=shield-p.shield,expected=sphereTowerGuns.wall.shieldDamage*pilotDamageGain()*pilotIncomingFireScale(resumed)*shieldFactor(hardwareSpec('shield').technology,resumed.weaponKind);reload();`);
 assert.ok(run('matches&&near(loss,expected)'));
 assert.equal(run('bolts.filter(b=>b.emitterRole).length'),0);
});

test('a direct hit can disarm the slanted wall gun while the unlabeled plinth stays in place',()=>{
 const run=outerFlight();
 run(`const tower=()=>expeditionShip('outerBattery0'),gunPose=()=>defenseBatteryPose(tower(),0);
  const src=V.add(gunPose().muzzle,V.mul(gunPose().axis,12)),axis=V.mul(gunPose().axis,-1);
  const hit=()=>weaponRayContact(src,axis,tower(),120),shoot=d=>{const contact=hit();
   resolveProjectileContact({who:'player',damage:d,shieldDamage:d*.5,weaponKind:'laser'},
     {entity:tower(),mount:contact.mount,point:V.add(src,V.mul(axis,contact.distance))})};
  const identified=hit()?.mount?.key;shoot(2000);reload();const damaged=tower().fittingHealth.t0;
  shoot(damaged);const gunGone=hit()?.mount==null;
  const oldHull=tower().health;hurt(tower(),1e7);reload();`);
 assert.equal(run('identified'),'t0');
 assert.equal(run('damaged'),50580*.15-2000);
 assert.ok(run("gunGone&&tower().fittingHealth.t0===0&&tower().health===oldHull&&!sensorVisible(tower())"));
});

test('old damage to a wall turret stays on its gun and a destroyed tower returns with an empty seat',()=>{
 const run=outerFlight();
 run(`save();const old=JSON.parse(localStorage.getItem('sirius.pilot.3.classic')),state=old.mission.expeditionState;
  delete state.outerFlight.permanentPlatforms;state.lost.push('outerBattery0');delete state.ships.outerBattery0;
  state.ships.outerBattery1.health=315;
  localStorage.setItem('sirius.pilot.3.classic',JSON.stringify(old));startPilot('classic');
  const condition=()=>[0,1].map(i=>{const e=expeditionShip('outerBattery'+i);return [e.health,e.fittingHealth.t0]});
  const original=JSON.stringify(condition());reload();`);
 assert.equal(run('JSON.stringify(condition())'),run('original'));
 assert.ok(run('condition()[0][0]===outerTowerHull&&condition()[0][1]===0&&condition()[1][1]===50580*.15/2'));
});

test('a first watched loss before Kade locates the lock skips her assignment and still lets her arrive',()=>{
 const run=outerFlight();
 run(`moon();lose(2);`);
 assert.ok(run("obj()?.feedIndex!=null&&obj().feedIndex!==2"));
 run("reload();center()");
 assert.ok(run("obj()?.feedIndex!=null&&obj().feedIndex!==2"));
 assert.ok(run("r().earlyStrike&&r().centre&&!r().feedsMarked&&lines().includes('outerOne')&&!lines().includes('outerLock')&&!lines().includes('outerAssign')"));
 assert.equal(run('sphereOrders()[1]'),'1 / 4 generators disabled · All four open the sphere');
 run(`ward().health=.1*ward().maxHealth;p.hull=31;const kade=expeditionShip('kade');kade.health=.6*kade.maxHealth;
  const foe=expeditionShip('outer0-0');foe.health=73;
  lose(1);const topped=kade.health===kade.maxHealth&&foe.health===73&&p.hull===31;reload();`);
 assert.ok(run("topped&&near(ward().health,.85*ward().maxHealth)&&lines().filter(k=>k==='outerTwo').length===1"));
 run(`ward().health=17;lose(3);const unchanged=ward().health===17;lose(0);reload();`);
 assert.ok(run("unchanged&&near(ward().health,17+.75*ward().maxHealth)&&lines().filter(k=>k==='outerDrop').length===1&&!expeditionShip('sortie2-0')"));
 assert.equal(run('sphereOrders()[1]'),'Entrance shield draining');
});

test('the moon encounter fields twelve D13 fighters with three independent guns and four single-use hull kits',()=>{
 const run=outerFlight();
 run(`moon();const guards=()=>expeditionShips().filter(q=>q.outerGuard!=null),leader=()=>expeditionShip('outer0-0'),e=leader();
  e.yaw=e.roll=e.pitch=0;e.vel=[0,0,0];flight.pos=V.add(e.pos,[0,0,275]);flight.vel=[0,0,0];scanShip(e);
  const ready=()=>{advanceNpcWeapons(e,.02);updateSphereInterceptor(e,.02);fireCombatSalvo(e,flight.pos,null,.02)};
  ready();const first=bolts.filter(b=>b.source===e.id);const control=e.weaponBank.guard;
  const ranges=control.range>=462&&control.range<858,clocks=control.slots.every(k=>k.burst>=1&&k.burst<3&&k.rest>=.5&&k.rest<1.5);
  control.slots[1].phase=-1.3;for(let n=0;n<18;n++)ready();
  const follow=bolts.filter(b=>b.source===e.id).slice(3).map(b=>b.mount);
  const health=e.maxHealth;e.health=.2*health+.001;updateSphereInterceptor(e,.1);const high=e.guardBots===4&&!control.repairing;
  e.health=.2*health;updateSphereInterceptor(e,.02);updateSphereInterceptor(e,.19);const waiting=e.health===.2*health&&e.guardBots===4;
  const prior=JSON.stringify(control.slots);reload();const resumed=leader(),clockMatch=JSON.stringify(resumed.weaponBank.guard.slots)===prior;
  updateSphereInterceptor(resumed,.01);const healed=resumed.health===.35*health&&resumed.guardBots===3;
  resumed.health=1;updateSphereInterceptor(resumed,1.49);const resting=resumed.health===1&&resumed.guardBots===3;
  updateSphereInterceptor(resumed,.02);updateSphereInterceptor(resumed,.02);updateSphereInterceptor(resumed,.2);reload();`);
 assert.ok(run("guards().length===12&&guards().every(q=>q.pilotLevel===13&&npcWeaponMounts(q).length===3&&q.shield===0&&q.missileStock===0)"));
 assert.ok(run("first.length===3&&new Set(first.map(b=>b.mount)).size===3&&first.every(b=>b.damage===232.300003*.15&&b.ttl===.8&&Math.abs(V.len(b.vel)-750)<1e-8)"));
 assert.deepEqual(Array.from(run('follow')),['0','2']);
 assert.ok(run('ranges&&clocks&&high&&waiting&&clockMatch&&healed&&resting'));
 assert.ok(run("leader().guardBots===2&&leader().health===1+.15*health&&leader().scanReport.magazines==='7 shield batteries · 2 repair nanobots'"));
});

test('a pre-refit moon guard preserves its hull fraction and known loadout on repeated reloads',()=>{
 const run=outerFlight();
 run(`moon();const guard=()=>expeditionShip('outer1-0');flight.pos=V.add(guard().pos,[0,0,200]);scanShip(guard());save();
  const old=JSON.parse(localStorage.getItem('sirius.pilot.3.classic')),state=old.mission.expeditionState;
  delete state.outerFlight.guardHull;const before=state.ships['outer1-0'];before.health=110;delete before.guardBots;
  before.scanReport.activity=undefined;before.scanReport.weapons=[{name:'Ghost Current'}];
  localStorage.setItem('sirius.pilot.3.classic',JSON.stringify(old));startPilot('classic');reload();`);
 assert.ok(run("near(guard().health,guard().maxHealth*.4)&&guard().guardBots===4&&guard().scanReport.weapons.length===3&&guard().scanReport.activity.endsWith('D13')"));
});

test('the total on entry opens the lock even when an earlier loss was outside the moon watchers',()=>{
 const run=outerFlight();
 run(`lose(0);reload();moon();ward().health=12;lose(1);`);
 assert.ok(run("r().moonLosses===1&&r().disabled===2&&ward().health===12&&lines().includes('outerOne')&&!lines().includes('outerTwo')"));
 run(`lose(3);const healed=ward().health===12+.75*ward().maxHealth;ward().health=60;lose(2);tick(2);reload();`);
 assert.ok(run("healed&&ward().health===60&&lines().includes('outerThree')&&!lines().includes('outerDrop')&&!lines().includes('outerDoor')&&sphereObjective().name.includes('airlock')"));
 run('tick(2.99)');assert.ok(run("world.some(e=>e.spherePart==='outerDome')"));
 run('tick(.02)');assert.ok(run("expeditionState().phase==='cross'&&!world.some(e=>e.spherePart==='outerDome')"));
});

test('a briefing already started plays through and older saved losses are settled only once',()=>{
 const run=outerFlight();
 run(`moon();center();lose(0);lose(1);delete r().moonLosses;ward().health=110;
  reload();tick(.03);const paid=ward().health===110;
  // An older save may record a gun hit before its next polling step.
  r().disabled=2;expeditionState().lost.push('feed2');reload();tick(.03);
  const count=lines().filter(k=>k==='outerThree').length;reload();tick(.03);`);
 assert.ok(run("paid&&!r().earlyStrike&&r().disabled===3&&count===1&&lines().filter(k=>k==='outerThree').length===1&&lines().includes('outerAssign')"));
 run("r().heard.push('outerAssign');tick(.02)");
 assert.ok(run("r().feedsMarked&&sphereObjective().feedIndex===3"));
});

test('the patrols arriving after all four losses leave an already open airlock usable',()=>{
 const run=outerFlight();
 run(`for(let i=0;i<4;i++)lose(i);tick(5.01);moon();reload();tick(.02);`);
 assert.ok(run("expeditionState().phase==='cross'&&r().moonLosses===4&&!lines().some(k=>['outerOne','outerTwo','outerDrop'].includes(k))&&!world.some(e=>e.spherePart==='outerDome')"));
 run(`const guard=expeditionShip('outer0-0');flight.pos=V.add(guard.pos,[0,120,0]);
  outerVictim(guard,expeditionState());tick(1.01);`);
 assert.ok(run("outerVictim(guard,expeditionState())===flight"));
});

test('the pilot can request docking during the five-second discharge, cancel, and return after scouting the opening',()=>{
 const run=outerFlight();
 run(`const lock=()=>world.find(e=>e.spherePart==='outerAirlock'),clear=()=>pilotControlState('dock',lock(),'manual').available;
  const blocked=!clear();for(let i=0;i<4;i++)lose(i);const canQueue=clear();
  flight.pos=[40,330,20];focusId=lock().id;pilotCommand('dock');const queued=r().dockRequested&&!r().lock;
  keyFlight('Escape',{});startPilot('classic');const cancelled=!r().dockRequested;
  focusId=lock().id;pilotCommand('dock');pilotCommand('dock');startPilot('classic');tick(5.02);const flewThroughMarker=expeditionState().aligned&&!r().lock&&!r().dockRequested;
  flight.pos=[0,900,950];focusId=lock().id;pilotCommand('dock');const approach=r().dockRequested&&flight.auto!=null;
  flight.pos=[0,330,0];tick(.01);const automatic=!!r().lock;reload();`);
 assert.ok(run('blocked&&canQueue&&queued&&cancelled&&flewThroughMarker&&approach&&automatic&&!!r().lock'));
});

test('saved early docking clearance starts the alignment only after the entrance shield has fallen',()=>{
 const run=outerFlight();
 run(`flight.pos=[45,320,30];for(let i=0;i<4;i++)lose(i);
  const lock=world.find(e=>e.spherePart==='outerAirlock');focusId=lock.id;pilotCommand('dock');tick(3);reload();
  tick(1.99);const waiting=!!r().dockRequested&&!r().lock&&world.some(e=>e.spherePart==='outerDome');
  tick(.02);const started=!!r().lock&&!world.some(e=>e.spherePart==='outerDome');
  for(let i=0;i<165&&expeditionLeg()==='sphereBarrier';i++)tick(.05);`);
 assert.ok(run("waiting&&started&&expeditionLeg()==='sphereCity'"));
});

test('Kade gives the pilot four voiced airlock warnings only after twenty-second intervals of insufficient progress',()=>{
 const run=outerFlight();
 run(`const state=()=>r().dockReminder;
  for(let i=0;i<4;i++)lose(i);flight.pos=[0,1600,0];tick(.01);
  const poll=seconds=>{r().clock+=seconds;return updateOuterDockReminder(r())};
  const finishLine=()=>{radio.time=0;return poll(.01)};
  radio=null;poll(19.99);const early=state().calls.length===0;
  poll(.02);const first=radio?.flightOrder==='ridgeCross'&&!state().heard.length;
  reload();radio=null;poll(.01);const replay=radio?.flightOrder==='ridgeCross'&&!state().heard.length;
  finishLine();poll(20);const second=radio?.flightOrder==='run';finishLine();reload();
  radio=null;poll(20);const third=radio?.flightOrder==='outerReply';finishLine();
  poll(20);const fourth=radio?.flightOrder==='ridgeCross'&&state().heard.length===3;
  const failed=finishLine();`);
 assert.ok(run("early&&first&&replay&&second&&third&&fourth&&failed&&r().cutAt==null&&expeditionShip('feed0').health===7500"));
});

test('airlock reminders reset on approach, suppress formation calls and stay off after reaching the door',()=>{
 const run=outerFlight();
 run(`for(let i=0;i<4;i++)lose(i);const poll=seconds=>{r().clock+=seconds;return updateOuterDockReminder(r())};
  flight.pos=[0,4000,0];poll(0);radio=null;poll(20);radio.time=0;poll(.01);
  flight.pos=[0,3100,0];poll(20);const progress=!r().dockReminder.heard.length&&r().dockReminder.checkAt==null;
  poll(.01);flight.auto=expeditionShip('kade').id;flight.autoMode='formation';poll(20);
  const grouped=!r().dockReminder.calls.length;flight.auto=null;flight.autoMode=null;
  flight.pos=[0,1500,0];poll(20);const inside=r().dockReminder.checkAt==null;
  flight.pos=[0,200,0];poll(.01);reload();flight.pos=[0,4000,0];poll(120);`);
 assert.ok(run('progress&&grouped&&inside&&r().dockReminderOff&&!r().dockReminder'));
});

test('generator feedback follows real hits on one circuit, including a slow recharging lance',()=>{
 const run=outerFlight();
 run(`prefs.difficulty='Normal';
  const feed=i=>expeditionShip('feed'+i);
  const tap=(i=0,pilot=true)=>hurt(feed(i),1,0,'energy',pilot);
  const pulse=(dt,i=0)=>{tick(dt);tap(i)};
  tap();pulse(1);pulse(2);`);
 // One second to the first recharge, then two more. The area under
 // the three second ramp is 1.5 s at full charge, regardless of cadence.
 assert.ok(run('near(feed(0).health,7500-3-225)&&near(outerFeedHeat(0),1)'));
 run('reload();const left=feed(0).health;tap();tap();tap()');
 assert.ok(run('near(outerFeedHeat(0),1)&&near(feed(0).health,left-3)'));
 run('pulse(2.5)');
 assert.ok(run('near(feed(0).health,left-4-375)'));
 run('tap(1,false)');
 assert.ok(run('outerFeedHeat(1)===0&&outerFeedHeat(0)===1'));
 run('tap(1)');
 assert.ok(run('outerFeedHeat(0)===0&&outerFeedHeat(1)===0&&feed(1).health===7498'));
 run('pulse(3,1);const waiting=feed(1).health;tick(6)');
 assert.ok(run('outerFeedHeat(1)===0&&feed(1).health===waiting'));
 run('tap(1)');
 assert.ok(run('feed(1).health===waiting-1&&outerFeedHeat(1)===0'));
});
test('the four well lights follow surviving generators and the shield drains before opening',()=>{
 const run=outerFlight();
 run(`const plate=world.find(e=>e.spherePart==='sphereShell'),dome=world.find(e=>e.spherePart==='outerDome');
  const material=part=>{let mat;drawSpherePart(part,{gl:true,mesh:(k,m,p,r,b,v)=>mat=v},r().clock);return mat};
  const wells=()=>material(plate).feeds.join();
  const hit=i=>hurt(expeditionShip('feed'+i),1,0,'energy');
  hit(1);tick(3);hit(1);`);
 assert.equal(run('wells()'),'1,2,1,1');
 assert.equal(run('material(dome).charge'),1);
 run('lose(1);lose(3)');
 assert.equal(run('wells()'),'1,0,1,0');
 run('lose(0);lose(2);tick(2.5)');
 assert.equal(run('wells()'),'0,0,0,0');
 assert.ok(run('near(material(dome).charge,.5)'));
});
