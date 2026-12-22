import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function hollow(slot='free',chapter=13){
 const {run,context,updateFlightHud}=game();
 context.refreshOrders=updateFlightHud;
 run(`mountViewer=()=>{};renderPortVista=()=>{};p=newPilot('${slot}');
 Object.assign(p,{chapter:${chapter},system:'Omicron Theta',port:'Freeport 9',thetaPatrolChart:1,hullRegistry:3});
 p.visited.push(p.system);spawnLocal();stationPage('bar');
 const act=k=>doAction('glass:'+k),desk=()=>{stationPage('bar');doAction('talkresident:'+quietResidents[0].id);act('ask')};
 const hull=i=>orderHull(orderTracks[i]);
 const helm=()=>{refreshOrders();const b=$('#pump-helm');return b.hidden?null:b.dataset.action};
 const press=()=>{const a=helm();if(a)doAction(a)};
 const nearHull=(i,d)=>{const e=hull(i);focusId=e.id;flight.pos=V.add(e.pos,[d,0,0]);flight.vel=[0,0,0];flight.throttle=0};
 const bearing=i=>p.localDiscoveries[locationKey(hull(i))]?.bearingOnly;
 const scan=(i,d)=>{const e=hull(i);focusId=e.id;flight.pos=V.add(e.pos,[d,0,0]);scanTarget()};
 const resume=()=>{save();startPilot(p.slot)};
 const takeoff=()=>{doAction('launch');finishApproach()};
 const home=()=>{dockAt(laneRoutePort('Freeport 9'));desk()};
 const salvage=()=>JSON.stringify(orderTracks.map(t=>orderHull(t)&&dawnManifest(orderHull(t))));
 const before=salvage(),funds=p.credits;`);
 return run;
}
test('Last orders needs the bartender, both wrecks and a free pilot or a finished campaign',()=>{
 const run=hollow('classic',12);
 run("desk();act('take')");
 assert.ok(run("!p.lastOrders&&!orderNav()&&!orderLog()"));
 const open=hollow();
 open("act('take');act('ask');act('take')");
 assert.ok(open("!p.lastOrders&&!orderLog()"));
 open("desk();hull(0).dead=true;act('take')");
 assert.ok(open('!p.lastOrders'));
});
for(const [slot,first,time,after] of [['free',0,'dawn','harvest'],['classic',1,'close','night']]){
 test('Last orders · '+slot+' surveys, misalignment and the next shift at '+time,()=>{
  const run=hollow(slot);
  run(`const first=${first},last=1-first;desk();act('take');act('close');act('early')`);
  assert.ok(run('bearing(0)&&bearing(1)&&!p.lastOrders.ending&&p.lastOrders.trim===0&&!p.mission'));
  run("takeoff();scan(first,651)");
  assert.ok(run('orderMissing().length===2'));
  run("scan(first,650);resume()");
  assert.ok(run("!bearing(first)&&bearing(last)&&orderRoute().join()===orderTracks[last].key+',bar'&&orderScore(p.lastOrders).length===9"));
  run("home();act('set');act('close')");
  assert.ok(run("!p.lastOrders.mixed&&!p.lastOrders.ending&&orderNav().includes('Repairs')"));
  assert.ok(run(`orderNotes().includes(orderTracks[first].name+' track for Oren')&&
   orderMixer(p.lastOrders).includes('data-track="'+orderTracks[first].key+'"')&&!orderMixer(p.lastOrders).includes('glass:set')`));
  run("takeoff()");
  run("scan(last,480);act('set')");
  assert.ok(run("!p.lastOrders.mixed&&orderRoute().join()==='bar'&&salvage()===before"));
  run("home();act('set');act('dawn');act('early');act('early');resume();desk()");
  assert.ok(run("p.lastOrders.trim===-2&&!p.lastOrders.mixed&&!p.lastOrders.ending"));
  run("act('early');act('early');act('set')");
  assert.ok(run("orderMixer(p.lastOrders).includes('Try Later.')&&!p.lastOrders.mixed"));
  run("act('late')");
  assert.ok(run("orderMixer(p.lastOrders).includes('One chime.')"));
  run("act('set');act('late')");
  assert.ok(run("orderStage()==='ready'&&p.lastOrders.trim===-3&&orderScore(p.lastOrders).length===16"));
  run(`act('${time}');act('dawn');act('close');resume();desk()`);
  assert.ok(run(`orderStage()==='${time}'&&!p.lastOrders.encore&&!orderNav()&&p.credits===funds&&!p.mission`));
  run("takeoff();home();resume();desk()");
  assert.ok(run(`orderStage()==='${after}'&&availablePortReports().filter(r=>r.id.startsWith('glass-')).map(r=>r.id).join()==='glass-${time}'`));
  assert.ok(run("pilotAddresses().people.some(q=>q.person.name==='Oren Pell'&&q.note===orderNotes())"));
 });
}
test('every strip stays on the dial, only one shift synchronizes the chimes, and all replies have clips',()=>{
 const run=hollow();
 assert.ok(run("Object.values(lastOrdersLines).every(line=>VoiceBank.clips[VoiceBank.key(line,'Oren Pell')])"));
 for(let i=-4;i<=4;i++){
  const events=run(`orderScore({east:true,south:true,trim:${i}})`);
  assert.ok(events.every(e=>e.at>=0&&e.at<27*.4));
  assert.equal(new Set(events.filter(e=>e.signal).map(e=>e.at)).size,i===-3?1:2);
 }
});

test('the player keeps its heads fixed, turns the correct disc and lights only the active channel',()=>{
 const run=hollow();
 run(`const draws=[];let now=100;globalThis.performance={now:()=>now};
  const rigged=glassDeckModel({mesh:(name,m,pos,size,axes)=>draws.push({name,pos,axes})});
  p.lastOrders={east:true,trim:0};counter.view=rigged;orderTransport('play');
  const deckFrame=t=>{draws.length=0;now=t;rigged.extra()};
  deckFrame(100);const start=JSON.stringify(draws);
  deckFrame(710);`);
 assert.ok(run("rigged.rig.phase>0&&start!==JSON.stringify(draws)"));
 assert.ok(run("draws.some(d=>d.name===glassDeckId+'-3'&&d.pos[0]>0)&&!draws.some(d=>d.name===glassDeckId+'-4')"));
 assert.equal(run("draws.at(-1).axes[2][0]"),0);
 run("orderTransport('stop');const stopped=rigged.rig.phase;deckFrame(2100)");
 assert.ok(run("rigged.rig.phase===stopped&&draws.length===2"));
 assert.ok(run(`[0,1,2,3,4].every(i=>{
 const m=Landmarks.glassDeck(i);return m.p.length===m.c.length&&m.p.length===m.n.length&&m.p.length===m.e.length*3&&
 m.p.every(Number.isFinite)&&m.n.every((x,i)=>i%3||Math.abs(Math.hypot(x,m.n[i+1],m.n[i+2])-1)<1e-6)})`));
});

test('bringing Oren the first track leaves a signed Guild job, its pay and the counter offer intact',()=>{
 const run=hollow();
 run(`p.rep['Bounty Hunters Guild']=40;
 let patron;
 for(let i=0;i<100&&!patron;i++){
  stationPage('concourse');stationPage('bar');
  patron=quietOccupants().find(q=>q.offer?.kind==='mission');
 }
 const contract=patron.offer.job;
 doAction('talkresident:'+patron.id);doAction('residentaccept:'+patron.id);
 const offer=JSON.stringify(p.quietBar.counter);
 desk();act('take');act('back');resume();`);
 assert.ok(run("JSON.stringify(p.quietBar.counter)===offer&&p.mission.def.key===contract.key"));
 run("takeoff();scan(0,600);resume()");
 assert.ok(run("p.lastOrders.east&&!p.lastOrders.south&&p.mission.def.key===contract.key&&p.mission.def.reward===contract.reward&&p.credits===funds"));
 assert.equal(run("p.residentHistory['Freeport 9'][patron.id].missionResult"),'active');
});

test('both recorder bearings work directly from launch, including a change of plan and a cold load',()=>{
 const run=hollow('classic');
 run("desk();act('take')");
 assert.equal(run('p.launchTarget'),'Gannet Survey');
 run("act('launch/south');resume();takeoff()");
 assert.ok(run("target()===hull(1)&&helm().endsWith('/south')&&independentBrief().includes('650 m')"));
 run("press()");
 assert.ok(run("flight.auto===hull(1).id&&!helm()"));
 run("manualFlight();nearHull(1,650);resume()");
 assert.match(run('helm()'),/\/scan$/);
 run("const stale=helm();nearHull(1,651);doAction(stale)");
 assert.ok(run("!p.lastOrders.south"));
 run("nearHull(0,610);doAction(stale)");
 assert.ok(run("!p.lastOrders.east"));
 run("nearHull(1,640);press();resume()");
 assert.ok(run("p.lastOrders.south&&helm().endsWith('/east')&&salvage()===before"));
 run("press();manualFlight();nearHull(0,200);press();resume()");
 assert.ok(run("p.lastOrders.east&&helm().endsWith('/bar')&&independentBrief().includes('Oren')"));
 run("press()");
 assert.ok(run("target()===laneRoutePort('Freeport 9')&&flight.autoMode==='dock'"));
 run("dockAt(laneRoutePort('Freeport 9'));resume()");
 assert.match(run("ui.innerHTML"),/Both tracks saved/);
 run("act('visit')");
 assert.ok(run("ordersAtBar()&&residentVisit().glasses&&ui.innerHTML.includes('glass:set')"));
 run("act('early');act('early');act('early');act('set');act('dawn');stationPage('concourse')");
 assert.equal(run("orderLanding()"),'');
});

test('the recorder course respects a chosen target, diverts for repairs and can resume from the concourse',()=>{
 const run=hollow();
 run("p.launchTarget='Freeport 9';desk();act('take')");
 assert.equal(run('p.launchTarget'),'Freeport 9');
 run("act('launch/east');takeoff();nearHull(0,270);press();const south=helm();p.hull=maxHull()*.4;doAction(south)");
 assert.ok(run("!flight.auto&&helm().endsWith('/bar')&&independentBrief().includes('Hull low')"));
 run("press();dockAt(laneRoutePort('Freeport 9'));resume()");
 assert.ok(run("ui.innerHTML.includes('glass:launch/south')&&!ui.innerHTML.includes('glass:launch/east')"));
 run("act('launch/east');act('launch/south');takeoff()");
 assert.ok(run("target()===hull(1)&&helm().endsWith('/south')"));
 run("focusId=laneRoutePort('Freeport 9').id");
 assert.ok(run("!orderFlightGuide()"));
});

for(const [ending,keys,report] of [['dawn',[1,3,4,2],'glass-band'],['close',[2,2,1,1],'glass-watch']]){
 test('Pell’s '+ending+' return lesson survives a missed cue and a cold restore',()=>{
  const run=hollow('classic');
  run(`p.lastOrders={ending:'${ending}',east:true,south:true,mixed:true,trim:-3,arrival:p.quietBarArrivals};
    const played=[];sound=(key,detail)=>{if(key==='glass-song')played.push(detail.events)};
    act('tap/1');takeoff();dockAt(laneRoutePort('Freeport 9'));stationPage('concourse')`);
  assert.ok(run("orderLanding().includes('glass:visit')&&!p.lastOrders.lesson&&!p.lastOrders.taught"));
  run("act('visit');act('phrase');act('tap/4');act('tap/0')");
  assert.ok(run("played[0].length===5&&played[0][0].signal&&p.lastOrders.missed===4&&!p.lastOrders.lesson"));
  for(const [i,n] of keys.entries()){
   if(i===2){
    run("resume();stationPage('concourse');act('visit')");
    assert.ok(run('residentVisit().glasses&&p.lastOrders.lesson===2'));
   }
   run("act('tap/"+n+"')");
   assert.equal(run('p.lastOrders.lesson'),i+1);
  }
  run("act('tap/1');act('phrase');resume();stationPage('concourse')");
  assert.ok(run(`p.lastOrders.taught&&p.lastOrders.lesson===4&&!p.lastOrders.missed&&p.lastOrders.ending==='${ending}'&&
    !orderLanding()&&played.at(-1).length===16&&availablePortReports().some(r=>r.id==='${report}')&&
    p.log.filter(line=>line.includes(orderNotes())).length===1&&p.credits===funds&&!p.mission`));
 });
}
