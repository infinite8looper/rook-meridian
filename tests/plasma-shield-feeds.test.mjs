import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

const setup=`p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Beta',port:null,mission:{
 source:'story',index:11,step:1,n:0,system:'Omicron Beta',lairRevision:1,lairChart:1}});
 spawnLocal();enterFlight();
 const st=()=>lairState(),rw=()=>st().plasmaWatch,feed=i=>expeditionShip('feed'+i),wing=()=>expeditionShip('ward');
 rw().foldAt=1;cellPhase('approach');buildLairFlight();`;

test('three distinct shield feeds become hostile during the briefing and vulnerable and marked on its completion',()=>{
 const {run}=game({startFree:false});run(setup);
 assert.equal(run("lairFoes('feed').filter(e=>e.health===7500&&!missionMarked(e)&&!isHostile(e)).length"),3);
 assert.ok(run(`[[-2192.955078,4.630565,-2871.300537],[-2213.182617,-4.630980,391.699799],[672.110107,-4.630738,-1494.661133]]
  .every((fix,i)=>dist(plasmaPoint(...fix),feed(i).pos)<1e-9)`));
 // The authored solar's local +Z directions from the three normalized source quaternions.
 assert.ok(run(`[[-.374606,-.927184],[-.382683,.923880],[.992546,-.121869]]
  .every(([x,z],i)=>dist(V.basis(feed(i).yaw,0)[2],[x,0,z])<.000003)`));
 run("rw().contactAt=rw().clock;rw().heard.push('pulse');feed(0).shield=0;hurt(feed(0),37);");
 assert.ok(run("isHostile(feed(0))&&!missionMarked(feed(0))&&feed(0).health===7500"));
 run("rw().revealAt=rw().clock;rw().calls=['dropTop'];radio=null;updatePlasmaApproach(st(),.02);");
 assert.ok(run("st().phase==='approach'&&!missionMarked(feed(1))"));
 run("radio.time=0;updatePlasmaApproach(st(),.02);updatePlasmaApproach(st(),.02);hurt(feed(0),37)");
 assert.ok(run("st().phase==='feeds'&&lairFoes('feed').every(missionMarked)&&feed(0).health===7463"));
});

test('protected escorts take damage to the ordered floor, receive additive hull repairs once per loss and keep them through Continue',()=>{
 const {run}=game({startFree:false});run(setup);
 run("const k=()=>expeditionShip('kade');rw().contactAt=0;wing().shield=23;wing().health=wing().maxHealth*.32;hurt(wing(),1e5,0,'gun',false)");
 assert.ok(run("Math.abs(wing().health/wing().maxHealth-.32)<1e-10&&wing().shield===23"));
 run("rw().revealAt=0;cellPhase('feeds');hurt(wing(),1e5,0,'gun',false);k().health=k().maxHealth*.5;const beforeShield=k().shield;");
 assert.ok(run("Math.abs(wing().health/wing().maxHealth-.01)<1e-10&&wing().shield===wing().maxShield*.01"));
 run("hurt(feed(1),1e5);save();startPilot('classic');");
 assert.ok(run("!feed(1)&&Math.abs(wing().health/wing().maxHealth-.91)<1e-10&&k().health===k().maxHealth&&k().shield===beforeShield&&missionMarked(feed(2))"));
 run("hurt(feed(0),1e5);hurt(feed(2),1e5);updateLairFlight(.02);const opened=rw().shieldsDown;save();startPilot('classic')");
 assert.ok(run("st().phase==='climb'&&rw().shieldsDown===opened&&!lairFoes('feed').length&&wing().health===wing().maxHealth"));
});

test('first Continue migrates remaining feed fractions once and an expired aperture retries with fresh hardware',()=>{
 const {run}=game({startFree:false});run(setup);
 run("cellPhase('feeds');hurt(feed(0),1e5);save();const slot=slotKey('classic'),record=JSON.parse(localStorage.getItem(slot));const old=record.mission.expeditionState;delete old.plasmaWatch.surveyedFeeds;old.ships.feed1.health=121.25;old.ships.feed2.health=485;localStorage.setItem(slot,JSON.stringify(record));startPilot('classic');");
 assert.ok(run("!feed(0)&&feed(1).health===1875&&feed(2).health===7500"));
 run("mountViewer=()=>{};save();startPilot('classic');st().timeLeft=.01;updateLairFlight(.05);");
 assert.ok(run("p.port===ferryName&&mode==='station'&&!st().lost.includes('feed0')&&rw().foldAt==null&&st().timeLeft===600"));
 run('finishLaunch()');
 run("rw().foldAt=1;cellPhase('approach');buildLairFlight()");
 assert.ok(run("lairFoes('feed').length===3&&lairFoes('feed').every(e=>e.health===7500&&!missionMarked(e))"));
});

test('an expired watch restores paid stores and the flight deck, without renewing salvage rolls',()=>{
 const {run}=game({startFree:false});
 run(setup.split('spawnLocal();')[0]+`
  mountViewer=()=>{};p.port=ferryName;p.credits=5000;p.bats=0;
  stationFerry(p.system);spawnLocal();stationPage('concourse');
  equipAction('supply','bats');const paid=p.credits,stock=p.bats;finishLaunch();
  const depart=lairState().deckPilot;
  p.bats=0;p.credits+=90;p.mission.phantomReceipts=['shell/guard'];
  save();startPilot('classic');
  lairState().timeLeft=.02;updateLairFlight(.05);
 `);
 assert.ok(run("stock>0&&paid<5000&&depart.port===ferryName&&!depart.mission.expeditionState.deckPilot"));
 assert.ok(run("mode==='station'&&p.port===ferryName&&!p.loc&&p.credits===paid&&p.bats===stock"));
 run("startPilot('classic')");
 assert.ok(run("p.mission.phantomReceipts.includes('shell/guard')&&p.port===ferryName&&!lairState().deckPilot"));
 assert.match(run("ui.innerHTML"),/The next ten minutes/);
 run("equipAction('supply','bats');finishLaunch()");
 assert.ok(run("lairState().deckPilot.bats>stock&&lairState().timeLeft===600&&lairState().phase==='start'"));
});

test('a pre-survey campaign stays on its saved compact generator circuit',()=>{
 const {run}=game({startFree:false});run(setup.replace(',lairChart:1','').split('rw().foldAt=')[0]);
 run("cellPhase('feeds');feed(2).shield=0;hurt(feed(2),100);save();startPilot('classic')");
 assert.ok(run("!st().plasmaWatch&&feed(2).maxHealth===485&&feed(2).health===385&&!missionMarked(feed(2))"));
});

test('a firsthand scan and its saved notebook show an unarmed installation',()=>{
 const {run}=game({startFree:false});run(setup);
 run("const e=feed(1);flight.pos=V.add(e.pos,[0,130,0]);focusId=e.id;scanTarget();const entry=Object.values(p.notebook).find(q=>q.plasmaFeed);");
 assert.ok(run("e.scanReport.ship===e.name&&e.scanReport.role==='Shield generator'&&e.scanReport.weapons.length===0&&npcWeaponMounts(e,true).length===0&&e.scanReport.capacitor===null&&e.scanReport.shield===0&&Object.keys(e.scanReport.cargo).length===0"));
 assert.ok(run("entry.type==='installation'&&notebookModel(entry).mesh===lairFeedMesh(e)"));
 run("save();const read=JSON.parse(localStorage.getItem(slotKey('classic')));Object.assign(read.mission.expeditionState.ships.feed1.scanReport,{ship:'Waylark',weapons:[{name:'Brawley Mk I'}],capacitor:100});localStorage.setItem(slotKey('classic'),JSON.stringify(read));startPilot('classic');");
 assert.ok(run("feed(1).scanReport.ship===feed(1).name&&feed(1).scanReport.weapons.length===0&&feed(1).scanReport.capacitor===null"));
});

function lostFlight(){
 const {run}=game({storage:new Map(),startFree:false});
 run(setup.split('spawnLocal();')[0]+`
  mountViewer=()=>{};p.port=ferryName;p.credits=5100;p.bats=3;p.bots=4;
  p.wardOrder={guarantee:true,cup:{route:'pocket',source:'cupHome'}};
  stationFerry(p.system);spawnLocal();stationPage('concourse');finishLaunch();
  const run=lairState();run.timeLeft=175.5;run.lost.push('feed0');run.phase='feeds';
  p.credits-=500;p.bats=1;p.bots=2;p.mission.phantomReceipts=['shell/guard'];
  const lose=()=>takeHit(1e6,'pulse');
 `);
 return run;
}

test('the flight recorder offers a paid recovery with the same clock and progress',()=>{
 const r=lostFlight();
 r('lose()');
 assert.ok(r("mode==='dead'&&page==='loss'"));
 for(const label of ['2:56 to collapse','1 of 3','Recover ship','Restart from Night Ferry','still in the chamber'])assert.ok(r('ui.innerHTML').includes(label),label);
 r("doAction('respawn');doAction('lairdeck')");
 assert.ok(r("mode==='flight'&&!p.port&&p.credits===4350&&p.hull===maxHull()&&p.shield===maxShield()"));
 assert.ok(r("p.bats===1&&p.bots===2&&lairState().lost.includes('feed0')&&lairState().timeLeft===175.5"));
});

test('a recorded upper lock supersedes paid recovery and shows the actual pickup and time rollback',()=>{
 const r=lostFlight();
 r(`run.phase='passage';run.timeLeft=236.39;
    run.coreCheckpoint=JSON.parse(JSON.stringify(p));run.timeLeft=140;
    p.credits-=300;p.mission.cellTaken=true;p.cellCustody='Rook';run.phase='keel';lose()`);
 const screen=r('ui.innerHTML');
 for(const label of ['3:57 to collapse','Retry from the upper lock','Collect it again','4,600 cr'])assert.ok(screen.includes(label),label);
 assert.doesNotMatch(screen,/Recover ship|cell stays with you/);
 r("doAction('respawn')");
 assert.ok(r("mode==='flight'&&lairState().phase==='passage'&&lairState().timeLeft===236.39&&p.credits===4600&&!p.cellCustody"));
});

test('a voluntary departure retry rewinds cell custody, preserves the ticket and credits only the deck stores',()=>{
 const r=lostFlight();
 r("p.mission.cellTaken=true;p.cellCustody='Rook';run.phase='keel';lose()");
 assert.match(r('ui.innerHTML'),/cell stays with you/);
 r("doAction('lairdeck')");
 assert.ok(r("mode==='station'&&p.port===ferryName&&p.mission.deckRetry&&!p.mission.apertureLost"));
 assert.ok(r("p.bats===3&&p.bots===4&&p.credits===5100&&!p.cellCustody&&!p.mission.cellTaken"));
 assert.match(r("ui.innerHTML"),/Your place on the line/);
 r("startPilot('classic')");
 for(const label of ['Cell recovered before loss','2:56 to collapse','Left aboard · 2 bots · 1','Ready now','Visit equipment dealer'])assert.ok(r('ui.innerHTML').includes(label),label);
 r("finishLaunch()");
 assert.ok(r("lairState().timeLeft===600&&!lairState().lost.length&&p.wardOrder.cup.route==='pocket'"));
 assert.ok(r("p.mission.phantomReceipts.includes('shell/guard')"));
});

test('a missing or foreign deck record cannot replace a pilot on recovery',()=>{
 const r=lostFlight();
 r("run.deckPilot.system='New York';lose();doAction('lairdeck')");
 assert.ok(r("mode==='dead'&&!ui.innerHTML.includes('lairdeck')"));
 r("delete run.deckPilot;deathPage();doAction('lairdeck')");
 assert.ok(r("mode==='dead'&&!ui.innerHTML.includes('lairdeck')"));
});

test('the Night Ferry work order leads to a firing test before spending credits',()=>{
 const r=lostFlight();
 r("lose();doAction('lairdeck')");
 assert.match(r('ui.innerHTML'),/data-action="armtab:guns"[^>]*>Visit equipment dealer/);
 r("const loadout=()=>JSON.stringify([p.credits,p.mounts,p.weaponStandby,p.gunStock]),before=loadout();doAction('armtab:guns')");
 assert.ok(r("lastPortTab==='outfit'&&counter.type==='gun'"));
 r("doAction('stock:hold');doAction('pickware:'+p.gun)");
 assert.match(r('ui.innerHTML'),/20 s firing test/);
 assert.ok(r('before===loadout()'));
});
