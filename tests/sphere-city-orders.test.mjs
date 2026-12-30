import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function enterCity(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Major',port:null,folioMounted:true,mission:{
  source:'story',index:12,step:7,n:0,system:'Omicron Major',evacRevision:1,sphereRevision:1,insideWall:true,sphereWing:{}}});
  spawnLocal();enterFlight();
  const r=()=>expeditionState().innerFlight,crystal=i=>expeditionShip('crystal'+i);
  const tick=dt=>{updateSphereFlight(dt);updateRadio(dt)};
  const until=predicate=>{for(let i=0;i<300&&!predicate();i++)tick(1);if(!predicate())throw Error('Radio timeout')};
  const cross=()=>{flight.pos=V.add(innerCity,[0,8500,0]);tick(.02)};
  const marks=()=>world.filter(innerSupplyMarked).map(e=>e.innerCrystal);
  const fire=i=>hurt(crystal(i),1e6),reload=()=>{save();startPilot('classic')};
  const hasLine=key=>r().heard.includes(key)||r().calls.includes(key);
  updateSphereFlight(.01);`);
 return run;
}

test('the flight recorder offers the earned city position and the original airlock on successive losses',()=>{
 const run=enterCity();
 run(`const record=()=>expeditionState().sphereRecord;
  const first=expeditionState().innerCheckpoint;
  until(()=>r().bearing);cross();until(()=>expeditionState().phase==='feeds');`);
 assert.equal(run('record().count'),0);
 run('p.bots=3;p.bats=2;p.hull=71;p.projectorIntegrity=0;fire(4);tick(.02);reload()');
 assert.equal(run('record().count'),1);
 assert.deepEqual(Array.from(run("Object.keys(record().pilot.mission.expeditionState).filter(k=>k.endsWith('Checkpoint')||k==='sphereRecord')")),[]);
 run("p.bots=1;p.hull=0;mode='dead';deathPage()");
 assert.match(run('ui.innerHTML'),/After the first crystal.*Projector offline.*Retry from the receiving airlock/);
 run('retrySphereProgress()');
 assert.ok(run("mode==='flight'&&!crystal(4)&&crystal(1)&&p.hull===71&&p.bots===3&&p.bats===2&&!projectorOnline()"));
 run("p.hull=0;mode='dead';respawn()");
 assert.ok(run("mode==='flight'&&p.hull===first.hull&&crystal(4)&&!record()&&dist(flight.pos,first.loc.pos)<1"));
});

test('crossing the city perimeter arms a one-minute timer, then Kade gives five marks before the attack objective',()=>{
 const run=enterCity();
 run(`until(()=>r().bearing);flight.pos=V.add(innerCity,[0,9000,0]);tick(.02);const boundaryHeld=r().near==null;
  flight.pos=V.add(innerCity,[0,8999.99,0]);tick(.02);flight.pos=innerInlet.slice();
  tick(24);reload();tick(35.9);const early=marks().length;focusId=expeditionShip('ward').id;
  tick(.11);const waiting=sphereOrders()[0],contact=target().name;`);
 assert.ok(run('boundaryHeld'));assert.equal(run('early'),0);
 assert.equal(run('marks().length'),5);
 assert.ok(run("waiting.includes('Stay mobile')&&waiting.includes('Ward')&&contact===expeditionShip('ward').name&&!r().heard.includes('innerFive')"));
 run(`until(()=>expeditionState().phase==='feeds');const kept=target()===expeditionShip('ward');
  fire(4);tick(.02);reload();`);
 assert.ok(run("kept&&marks().length===4&&!marks().includes(4)&&sphereOrders()[1]==='1 / 2 broken · Two drop the city shield'"));
 run("focusId=expeditionShip('ward').id;const assigned=obj().innerCrystal;fire(assigned);tick(.02);const keptAtOpening=target()===expeditionShip('ward');reload()");
 assert.ok(run("keptAtOpening&&target()===expeditionShip('ward')&&!marks().length&&r().opened!=null&&expeditionState().phase==='commit'"));
});

test('a kill during the countdown cancels its five markers without preventing a second direct hit',()=>{
 const run=enterCity();
 run(`until(()=>r().bearing);cross();tick(25);fire(1);reload();tick(61);`);
 assert.ok(run("r().first&&r().briefingCancelled&&!marks().length&&!hasLine('innerFive')&&innerObjective(expeditionState()).spherePart==='sphereCity'"));
 assert.match(run('sphereOrders()[0]'),/one more city power crystal/);
 run('fire(0);tick(.1)');
 assert.ok(run("r().opened!=null&&!world.some(e=>e.spherePart==='cityField')"));
});

test('the automatic high arc reveals the streets and shield before assigning crystal targets, including on reload',()=>{
 const run=enterCity();
 run(`until(()=>r().bearing);
  const city=innerObjective(expeditionState());
  flight.auto=city.id;flight.autoMode='goto';cross();
  const orbit=cityHoldingCourse(city),called=r().city;
  until(()=>r().heard.includes('innerStreets'));reload();
  until(()=>expeditionState().phase==='feeds');
  const heard=r().heard.filter(key=>['innerStreets','innerGlass','innerBusy','innerFive'].includes(key));`);
 assert.ok(run('orbit&&called&&r().clock-r().near>=60'));
 assert.deepEqual(Array.from(run('heard')),['innerStreets','innerGlass','innerBusy','innerFive']);
});

test('a pilot who receives targets from outside the city does not get the first-sight calls after moving in',()=>{
 const run=enterCity();
 run(`until(()=>r().bearing);cross();flight.pos=innerInlet.slice();
  until(()=>expeditionState().phase==='feeds');reload();
  flight.pos=V.add(innerCity,[0,7000,0]);tick(.05);`);
 assert.ok(run("!hasLine('innerStreets')&&!hasLine('innerGlass')"));
});

test('older perimeter saves drop the late exchange unless Kade already started it',()=>{
 const run=enterCity();
 run(`r().marked=true;r().city=true;
  r().calls=['innerCover','innerStreets','innerGlass'];reload();
  const late=r().calls.slice();
  r().calls=['innerStreets','innerGlass'];reload();`);
 assert.deepEqual(Array.from(run('late')),['innerCover']);
 assert.deepEqual(Array.from(run('r().calls')),['innerStreets','innerGlass']);
});

test('attacking from outside the perimeter leaves the timer available on the first approach',()=>{
 const run=enterCity();
 run(`until(()=>r().bearing);fire(3);reload();cross();tick(60.05);`);
 assert.ok(run("r().first&&!r().briefingCancelled&&marks().length===4&&hasLine('innerFirst')&&hasLine('innerFive')"));
});

test('a loss before the two-second breakout can open the field but does not replay Ward’s first-loss call',()=>{
 const run=enterCity();
 run('fire(4);tick(2);reload()');
 assert.ok(run("r().lossesAtBriefing===1&&!hasLine('innerFirst')"));
 run('fire(1);tick(.02)');
 assert.ok(run("r().opened!=null&&hasLine('innerFirst')&&hasLine('innerSecond')"));
});


test('original city saves retain the hull fraction once on restore and when retrying an older checkpoint',()=>{
 const run=enterCity();
 run(`const panels=()=>expeditionShips().filter(e=>e.cityGun!=null);
  const maxima=()=>expeditionShips().filter(e=>e.innerCrystal!=null).every(e=>e.maxHealth===11250)
   &&panels().length===15&&panels().every(e=>e.maxHealth===22500);
  const wingHealth=expeditionShip('kade').health;
  save();const key='sirius.pilot.3.classic',old=JSON.parse(localStorage.getItem(key));
  function legacy(record){
   const state=record.mission.expeditionState;delete state.innerFlight.solarHull;
   for(const [role,ship] of Object.entries(state.ships)){
    if(role.startsWith('crystal'))ship.health=920;
    if(role.startsWith('cityGun'))ship.health=1500;
   }
   state.ships.crystal2.health=230;state.ships.cityGun10.health=1200;delete state.ships.crystal3.health;
  }
  const oldState=old.mission.expeditionState;legacy(old);legacy(oldState.innerCheckpoint);
  oldState.lost.push('cityGun4');delete oldState.ships.cityGun4;
  localStorage.setItem(key,JSON.stringify(old));startPilot('classic');
  const readings=()=>[crystal(2).health,expeditionShip('cityGun10').health,expeditionShip('kade').health];
  const before=JSON.stringify(readings()),expected=JSON.stringify([2812.5,18000,wingHealth]);
  const intact=crystal(1).health===11250&&crystal(3).health===11250&&expeditionShip('cityGun12').health===22500&&!expeditionShip('cityGun4');
  reload();const once=JSON.stringify(readings())===before;retryExpeditionFlight('innerCheckpoint');`);
 assert.ok(run('before===expected&&intact&&once&&maxima()&&JSON.stringify(readings())===expected'));
 run('reload()');assert.ok(run('JSON.stringify(readings())===expected'));
});

test('an older pilot can leave the city loss screen, fit a gun on Night Ferry and fly the gate again',()=>{
 const run=enterCity();
 run("mountViewer=()=>{};p.hull=0;mode='dead';deathPage()");
 assert.match(run('ui.innerHTML'),/Return to Night Ferry to refit/);
 run("doAction('spheredeck');reload()");
 assert.ok(run("atSphereDeck()&&mode==='station'&&p.hull>0&&!p.mission.insideWall&&!p.mission.sphereWing"));
 run("p.credits=20000;stationPage('concourse');const offer=outboundGunCheck()");
 assert.match(run('ui.innerHTML'),/Last stop.*Check supplies.*checkgun:/);
 run("doAction('checkgun:'+offer.index);doAction('transact');doAction('fit:add')");
 assert.match(run('ui.innerHTML'),/Return to flight orders/);
 run("doAction('dock:concourse');const paid=p.credits;finishLaunch();updateEvacuationFlight(.1);reload()");
 assert.ok(run("expeditionState().gateSortie&&p.mission.sphereDeck.mounts[1]===offer.index&&p.credits===paid"));
 run("doAction('spheredeck')");
 assert.equal(run('mode'),'flight');
 run("p.credits+=700;p.bots=0;p.hull=0;mode='dead';deathPage();doAction('spheredeck')");
 assert.ok(run("atSphereDeck()&&p.credits===paid&&p.mounts[1]===offer.index&&!p.mission.sphereDeck"));
 run("finishLaunch();updateEvacuationFlight(.1);save()");
 assert.ok(run("!p.mission.sphereDeck.mission.expeditionState&&!p.mission.sphereDeck.mission.sphereDeck&&JSON.stringify(p).length<1000000"));
});
