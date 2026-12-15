import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';
import {courierFlight} from '../scripts/play/rift-courier.mjs';

function office(){
 const {run}=game();
 run(`mountViewer=renderPortVista=renderWorld=overlayFlight=resizeOverlay=()=>{};
  Math.random=seeded('post');arrive('Omega-7');
  const hub=laneRoutePort(letterOffices[0].port);
  dockAt(hub);
  const act=k=>doAction('box27:'+k),bar=()=>doAction('dock:bar');
  const reload=()=>{save();doAction('slot:'+p.slot);bar()};
  const trusted=()=>{p.rep['Red Hessians']=80;p.rep['Independent Miners Guild']=65};
  bar();`);
 return run;
}
test('both offices respect campaign progress, the active job and local standing',()=>{
 const run=office();
 assert.match(run("letterDesk('bar')"),/Ask about Bess/);
 run("p.slot='classic';p.chapter=12;act('ask')");
 assert.ok(run("!p.box27&&!letterDesk('bar')"));
 run("p.chapter=13;p.mission={};act('ask')");
 assert.ok(run("!p.box27&&!letterDesk('bar')"));
 run("p.mission=null;act('ask');act('book')");
 assert.ok(run("p.box27.phase==='watch'&&p.box27.booking==null"));
 assert.match(run("letterDesk('bar')"),/flagged/);
 run("trusted();act('book');act('book');reload()");
 assert.equal(run("p.box27.booking"),0);
 run("act('cancel');reload()");
 assert.ok(run("p.box27.booking==null&&!p.box27.watch"));
});

function accompany(run){
 run(`for(let i=0;i<100&&leader();i++)flyWalkerPacket(leader(),dt);
  transitStart(fold);
  while(transit)updateTransit(transit.duration-transit.age);
  const courier=leader(),pier=laneRoutePort(packetRoute(courier).hub);
  const land=()=>{flight.pos=V.add(pier.pos,[50,0,0]);courier.pos=pier.pos.slice();confirmCourierBerth(courier,pier)};
  scanShip(courier)`);
}

test('a saved, witnessed crossing can be shown after asking about Bess',()=>{
 const run=courierFlight('rill');
 accompany(run);
 assert.ok(run('!earlierLetter(1)'));
 run("land();dockAt(pier);reload();doAction('dock:bar');doAction('box27:ask')");
 assert.match(run("letterDesk('bar')"),/Show my signed delivery/);
 run("doAction('box27:proof');doAction('box27:listen');reload();doAction('dock:bar')");
 assert.ok(run("p.box27.heard&&p.box27.proof.ship===courier.name&&p.box27.phase==='receipt'"));
 run(`const funds=p.credits;doAction('box27:lamps');doAction('box27:keys');doAction('box27:book')`);
 assert.ok(run("p.credits===funds+1500&&p.box27.plan==='lamps'&&p.box27.booking==null"));
 run("p.cargo={Water:holdSize()};doAction('box27:buy')");
 assert.ok(run("letterLoad(p.box27).due===2&&p.credits===funds+1500"));
});

test('a reused registry cannot join two scans from different loads',()=>{
 const run=courierFlight('crowfoot');
 run("p.box27={phase:'watch'};delete ship0.packetSeal");
 accompany(run);
 run('land()');
 assert.ok(run("bill().arrival&&!bill().departure&&bill().berthed&&!earlierLetter(0)&&p.box27.phase==='watch'"));
});

test('a courier inside the fold displaces other nearby flights in the log',()=>{
 const run=courierFlight('rill');
 run(`p.box27={phase:'watch',watch:{slot:ship0.packetSlot,system:p.system,name:ship0.name}};
  departRiftPacket(ship0,fold);pilotCommand('manual');ageRiftPackets(.1);
  walkerPacket(route,8,origin,route.segments.length,true);`);
 assert.ok(run('!letterShip(0)&&pendingLetter(0).home.name===ship0.name'));
 assert.match(run('letterLog()'),/Follow through fold/);
 run('ageRiftPackets(45)');
 assert.ok(run('!pendingLetter(0)&&letterShip(0)?.packetSlot===8'));
});

for(const aboard of [false,true])test('reply requires parts across the fold · aboard '+aboard,()=>{
 const run=courierFlight('crowfoot');
 run("p.box27={phase:'return',plan:'keys',proof:{to:1},since:0}");
 if(aboard)run("p.cargo={'Consumer Goods':3}");
 accompany(run);
 run("p.cargo={'Consumer Goods':3};land()");
 assert.equal(run('p.box27.phase'),aboard?'install':'return');
 if(!aboard)return;
 run(`dockAt(pier);reload();doAction('dock:bar');const funds=p.credits;
  doAction('box27:install');doAction('box27:install');reload()`);
 assert.ok(run("p.box27.phase==='open'&&p.credits===funds+5600&&!p.cargo['Consumer Goods']"));
});

for(const plan of ['keys','lamps'])test(plan+' leaves only one claim per port after opening',()=>{
 const run=office();
 run(`const funds=p.credits;
  p.box27={phase:'open',plan:'${plan}',waiting:{},proof:{to:1},openedAt:7};
  const bag=seal=>witnessLetterBag({type:'vessel',name:'Crowfoot freight '+seal},
   {from:letterOffices[1].port,to:hub.name,seal,departure:'3 × Water',arrival:'3 × Water',berthed:true},{cargo:{Water:3}});
  bag(7);`);
 assert.ok(run('!p.box27.waiting[0]'));
 run("bag(8);bag(9);reload()");
 assert.equal(run('p.box27.waiting[0].seal'),8);
 if(plan==='keys'){
  run("p.cargo={Water:holdSize()};act('claim')");
  assert.ok(run('p.box27.waiting[0]'));
  run('p.cargo={}');
 }
 run("act('claim');act('claim');reload()");
 assert.ok(run("!p.box27.waiting[0]"));
 assert.ok(run(plan==='keys'?"p.cargo['Luxury Consumer Goods']===1&&p.credits===funds":"p.credits===funds+900"));
});

test('Slate offers the local introduction at actual standing and never charges for reading terms',()=>{
 const run=office();
 run(`act('ask');const group='Red Hessians',cost=reconciliationCost(group),before=p.credits;
  const buttonKey='reconcile:'+encodeURIComponent(group)`);
 assert.match(run("letterDesk('bar')"),/Ash Legion.*-45.*above -40.*100,000 cr.*Review broker terms/s);
 assert.ok(run('ui.innerHTML.includes(buttonKey)&&before<cost'));
 assert.match(run('brokerBody()'),/standing with Ash Legion/);
 run(`act('broker');doAction(buttonKey)`);
 assert.ok(run('p.credits===before&&letterBlocker()===group'));
 run('p.credits=cost;doAction(buttonKey);reload()');
 assert.ok(run("p.credits===0&&factionStanding(group)===60&&!letterBlocker()&&letterDesk('bar').includes('Book Rill Post')"));
});
