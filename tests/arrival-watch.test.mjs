import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function passage(from='Kyushu',kind='gate',standing=-90){
 const {run}=game();
 run(`
  Math.random=seeded('watch');arrive('${from}');
  const notices=[];
  notify=text=>notices.push(text);
  const rival='${kind==='gate'?'Bounty Hunters Guild':'Outcasts'}';
  p.rep[rival]=${standing};
  const prior=p.system,depart=world.find(e=>e.kind==='${kind}'&&e.destination==='Tau-29');
  flight.pos=V.add(depart.pos,[0,0,10]);transitStart(depart);
  while(transit&&transit.passagePhase!=='in')updateTransit(transit.duration-transit.age);
  const outbound=()=>passageObservation(depart,prior),entry=()=>passageObservation(transit.e);
  const reports=()=>watchReport(entry()),resume=()=>{save();doAction('slot:'+p.slot)};
 `);
 assert.equal(run('transit?.passagePhase'),'in');
 return run;
}

for(const [from,kind,n,stop] of [
 ['Tau-31','hole',2,'Shinkaku Station'],['Tau-23','hole',3,'Tau-29 I'],
 ['Kyushu','gate',2,'Nago Station'],['Tau-31','gate',2,'Freeport 6']
]){
 test(from+' '+kind+' records the actual arrival once and offers a chart order from the release point',()=>{
  const run=passage(from,kind);
  assert.equal(run('arrivalWatchCount(reports())'),n);
  assert.ok(run('dist(flight.pos,transit.end)>1500&&receivingObservation(outbound())===entry()'));
  run('notices.length=0;updateTransit(1.45)');
  assert.equal(run('notices.length'),0);
  run('updateTransit(.1);updateTransit(.1)');
  assert.equal(run("notices.filter(q=>q.includes('Nav map')).length"),1);
  run(`const snapshot=JSON.stringify(reports());
   resume();doAction('map');
   const offer=ui.innerHTML.match(/<section class="arrival-watch">.*?<\\/section>/)?.[0];
   const command=offer?.match(/data-action="(lanedock:\\d+)"/)?.[1];`);
  assert.ok(run('command&&page==="map"&&snapshot===JSON.stringify(reports())'));
  assert.match(run('offer'),kind==='hole'?/Castaways/:/Warrant Guild/);
  assert.doesNotMatch(run('offer'),/Outcasts|Bounty Hunters Guild/);
  run('doAction(command);resume()');
  assert.equal(run('transit.arrivalOrder?.target.name'),stop);
  assert.ok(run("arrivalWatchPanel().includes('Queued')&&!flight.auto&&!flight.localCourse"));
  run("pilotCommand('manual');resume()");
  assert.ok(run("!transit.arrivalOrder&&arrivalWatchPanel().includes('After exit')"));
 });
}

test('a previous arrival stays distinct from current standing at the departure gate',()=>{
 const run=passage();
 run(`p.rep[rival]=20;resume();const note=watchNotebook(outbound());
   const gate=transit.e.name;updateTransit(transit.duration-transit.age);
   arrive(prior);const link=world.find(e=>e.kind===depart.kind&&e.name===depart.name);`);
 assert.match(run('note'),/Last arrival · Drift-29.*2 hostile/);
 assert.match(run('watchAtDestination(link)'),/2 hostile/);
 assert.doesNotMatch(run('watchAtDestination(link)'),/Hostile now/);
 assert.match(run('p.rep[rival]=-90;watchAtDestination(link)'),/Hostile now.*Warrant Guild/);
 assert.equal(run("watchAtDestination(world.find(e=>e.kind==='hole'))"),'');
});

test('only identified traffic at the release is recorded and a quiet visit replaces old warnings',()=>{
 const run=passage();
 run(`const contact=world.find(e=>e.faction===rival&&isFlightVessel(e));
  flight.pos=transit.end.slice();
  const synthetic=props=>({...contact,pos:flight.pos.slice(),...props});
  world=[transit.e,synthetic({dead:true}),synthetic({docked:true}),synthetic({cloak:1}),
   synthetic({foundryWreck:true}),synthetic({pos:V.add(flight.pos,[0,shipContactRange+500,0])})];
  const observe=()=>recordArrivalWatch(transit.e,depart,prior);
  observe();`);
 assert.ok(run('reports().length===0&&!arrivalWatchPanel()'));
 assert.match(run('watchNotebook(outbound())'),/No identified ships/);
 run(`world.push(synthetic({pos:V.add(flight.pos,[0,110,0])}));
  const readAt=environmentAt;
  environmentAt=pos=>pos===flight.pos?{sensorRange:100}:readAt(pos);
  observe();`);
 assert.equal(run('reports().length'),0);
 assert.equal(run('environmentAt=readAt;observe();arrivalWatchCount(reports())'),1);
});

test('peaceful arrivals, active missions and invalid old records cannot offer an exit',()=>{
 const run=passage('Kyushu','gate',20);
 assert.ok(run("reports().length&&!arrivalWatchPanel()"));
 assert.ok(run(`[null,'missing',{},[null],[{faction:'x',count:1,hostile:2}]].every(value=>{
  entry().arrivalWatch=value;
  return !watchNotebook(outbound())&&!arrivalWatchPanel();
 })`));
 run(`entry().arrivalWatch=[{faction:rival,count:1,hostile:1}];p.mission={}`);
 assert.equal(run('arrivalWatchPanel()'),'');
 assert.equal(run('recordArrivalWatch(transit.e,depart,prior)'),undefined);
});

test('a formation warning precedes the choice and denied ports are removed',()=>{
 const run=passage();
 assert.match(run('p.ternPost={rejoin:true};arrivalWatchPanel()'),/Leaves Tern formation/);
 assert.match(run('delete p.ternPost;p.asterTraffic={rejoin:0};arrivalWatchPanel()'),/Leaves convoy formation/);
 assert.match(run('dockingAllowed=()=>false;arrivalWatchPanel()'),/No eligible ports/);
});

for(const [from,kind] of [['Kyushu','gate'],['Tau-31','hole']]){
 test('return through the receiving '+kind+' keeps a real approach across Continue',()=>{
  const run=passage(from,kind);
  run(`updateTransit(1.65);doAction('map');
   const panel=arrivalWatchPanel();
   const backCommand=panel.match(/data-action="(contactdock:\\d+)"/)?.[1];`);
  assert.match(run('panel'),/Turning back.*After exit · Return to/);
  assert.equal(run('backCommand'),run("'contactdock:'+transit.e.id"));
  assert.ok(run("doAction(backCommand);resume();transit.arrivalOrder.kind==='contactdock'&&!flight.auto"));
  assert.ok(run(`const receiving=transit.e,end=transit.end;
   updateTransit(transit.duration-transit.age);
   !transit&&p.system==='Tau-29'&&flight.autoMode==='dock'&&flight.auto===receiving.id&&dist(flight.pos,end)<1`));
 });
}

test('the patrol warning counts hostile craft and a closed passage cannot offer a return',()=>{
 const run=passage();
 assert.doesNotMatch(run("arrivalWatchPanel()"),/Heavy patrol/);
 assert.match(run("entry().arrivalWatch=[{faction:rival,count:8,hostile:5}];arrivalWatchPanel()"),/Heavy patrol/);
 assert.doesNotMatch(run("concordGateRestriction=()=>true;arrivalWatchPanel()"),/Return to/);
});
