import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function hotel(ending='send',storage=new Map()){
 const {run}=game({storage});
 run(`p=newPilot('free');p.system='Cortez';p.port='Curacao';p.hullRegistry=845;
 p.anchorBreakfast=${JSON.stringify(ending)};p.credits=150000;
 mountViewer=()=>{};renderPortVista=()=>{};spawnLocal();stationPage('concourse');
 const act=doAction,bar=()=>act('dock:bar'),talk=id=>act('talkresident:'+id),bell=id=>act('anchorbell:'+id);
 const leave=()=>act('residentleave'),seats=()=>residentVisit().regulars;
 const cycle=check=>{
  for(let i=0;i<75;i++){
   const person=seats().find(check);if(person)return person;
   act('dock:market');bar();
  }
  throw Error('No guest');
 };
 bar()`);
 return run;
}
test('night shift lines have individual takes and replay keeps Paz at the other chair',()=>{
 const run=hotel();
 run(`const nightKeys=anchorRoom.people.flatMap(person=>{
  const {thanks,...porter}=anchorBellLines;
  return [person.intro,person.returning,...person.rumors.map(([id])=>anchorRoom.lines[id]),
   ...Object.values(person.missionReplies||{}),...Object.values(anchorWatchLines[person.id]||{}),...Object.values(person.bribeLines||{}),...Object.values(person.receipts||{}),
   ...(person.id==='paz'?Object.values(porter):[person.cover,thanks])]
   .map(line=>VoiceBank.key(line,person.name));
 })`);
 assert.equal(run('new Set(nightKeys).size'),74);
 assert.ok(run('nightKeys.every(key=>VoiceBank.clips[key])'));
 run(`talk('paz');bell('asked');
 const relief=cycle(s=>s.id==='min');talk(relief.id);bell(relief.id);
 const takes=residentDialogue(anchorRoom.byId.get(relief.id),relief)`);
 assert.ok(run("takes.some(t=>t.speaker==='Paz Orren'&&t.line===anchorBellLines.hot)"));
});
test('night shifts mix local staff, pilots and freight crews and preserve the other desks',()=>{
 const run=hotel();
 assert.ok(run("new Set(quietOccupants().map(q=>q.id)).size===4&&quietOccupants()[0].id==='paz'"));
 assert.ok(run("ui.innerHTML.includes('Juniper Anchor')&&ui.innerHTML.includes('Survey broker')&&brokerOffers().length===5"));
 run("const shift=JSON.stringify(seats());act('dock:news');act('dock:dispatch');bar();act('round')");
 assert.ok(run("shift===JSON.stringify(seats())&&p.credits===149910"));
 run("act('reconcile:Gateway%20Shipping')");
 assert.equal(run("factionStanding('Gateway Shipping')"),60);
 run("const oldJobs=terminalJobs().map(q=>q.terminalZone.id);const q=cycle(r=>r.offer?.kind==='mission');const job=q.offer.job");
 assert.ok(run("!oldJobs.includes(job.terminalZone.id)&&job.barPatron.base==='Curacao'"));
 run("p.rep[job.employer]=0;talk(q.id);act('residentaccept:'+q.id)");
 assert.ok(run("p.mission?.def?.key===job.key&&p.mission.def.barPatron.id===q.id"));
});

test('every Silver Anchor employer remembers open and closed work, even after a cold reception',()=>{
 const run=hotel();
 for(const id of ['min','nel','dev']){
  run(`cycle(s=>s.id==='${id}')`);
  for(const result of ['active','success','failed','abandoned']){
   const heard=run(`(()=>{
    const id='${id}',person=anchorRoom.byId.get(id),result='${result}';
    const job={title:'Night shift',barPatron:{base:p.port,id}};
    residentMissionOutcome(job,result);
    p.rep[person.faction]=-1;talk(id);leave();
    const memory=p.residentHistory.Curacao[id];
    if(memory.pendingResult!==result)return false;
    p.rep[person.faction]=0;talk(id);
    const reply=residentVisit().reply,expected=person.missionReplies[result];
    const lines=residentDialogue(person,seats().find(s=>s.id===id));
    leave();talk(id);
    const repeat=residentVisit().reply===expected;leave();
    return reply===expected&&lines.includes(expected)&&repeat===(result==='active');
   })()`);
   assert.ok(heard,id+' · '+result);
  }
 }
});
test('reports check current knowledge on entry and again at payment',()=>{
 const run=hotel();
 run(`const q=cycle(r=>r.offer?.kind==='knowledge'),id=q.offer.id,person=anchorRoom.byId.get(q.id);
 const station=anchorRoom.reports[id],price=q.offer.price;
 const known=JSON.stringify(['planet',station]);talk(q.id);
 p.notebook[known]={landed:true};act('residentaccept:'+q.id);`);
 assert.ok(run("p.credits===150000&&!q.offer&&!p.residentHeard?.[id]"));
 assert.ok(run("quietAssignOffer(person,()=>0,'old')?.kind!=='knowledge'"));
 run("delete p.notebook[known];q.offer=quietAssignOffer(person,()=>0,'new');act('residentaccept:'+q.id);act('residentaccept:'+q.id)");
 assert.ok(run("p.credits===150000-price&&p.residentHeard[id]&&p.notebook[known].marketReport"));
});

test('a guest can cover a shift only in person and with their consent',()=>{
 const storage=new Map(),run=hotel('post',storage);
 run("talk('paz');bell('asked');const q=seats()[0],f=anchorRoom.byId.get(q.id).faction;p.rep[f]=-1;talk(q.id);bell(q.id)");
 assert.ok(run("p.anchorBell==='asked'&&!ui.innerHTML.includes('anchorbell:'+q.id)"));
 run("p.rep[f]=0;talk(q.id);bell('rook');bell(seats()[1].id)");
 assert.equal(run("p.anchorBell"),'asked');
 run("bell(q.id);bell(q.id)");
 assert.ok(run("p.anchorBell===q.id&&p.credits===150000&&ui.innerHTML.includes('taste like hot')"));
 const cold=game({storage}).run;
 cold("mountViewer=()=>{};renderPortVista=()=>{};doAction('slot:free');const id=p.anchorBell");
 assert.ok(cold("residentVisit().selected===id&&ui.innerHTML.includes('taste like hot')&&breakfastLog().includes(anchorRelief())"));
 cold("doAction('residentleave');doAction('talkresident:'+id)");
 assert.ok(cold("!ui.innerHTML.includes('taste like hot')&&ui.innerHTML.includes('my next shift')"));
 cold("doAction('residentleave');doAction('talkresident:paz');doAction('anchorbell:rook')");
 assert.equal(cold('p.anchorBell'),run('p.anchorBell'));
});
test('Rook can take the bell without approval and carry the news back to Ilan',()=>{
 const run=hotel();
 run("talk('paz');bell('rook');act('breakfast:roster')");
 assert.ok(run("!p.anchorTold&&p.anchorBell==='rook'&&ui.innerHTML.includes('lost bag')"));
 run("p.system='New York';p.port='Manhattan';spawnLocal();stationPage('concourse');bar()");
 assert.match(run('ui.innerHTML'),/I took the bell for Paz/);
 run("act('breakfast:roster');act('breakfast:roster');save();startPilot('free')");
 assert.ok(run("p.anchorTold&&p.anchorBreakfast==='send'&&breakfastLog().includes('duty roster')&&ui.innerHTML.includes('Sundays')"));
});
test('an unfinished order reveals neither the chair nor the roster',()=>{
 for(const state of [null,'fix','slip']){
  const run=hotel(state);
  run("talk('paz');bell('rook');bell('asked')");
  assert.ok(run("!p.anchorBell&&!ui.innerHTML.includes('anchorbell:')&&!anchorBellNote()"));
 }
});

test('a planet report and a view of the surface share one notebook page in either order',()=>{
 const run=hotel();
 run(`const {anchorPort:id,anchorMinor:other}=anchorRoom.reports;
 const globe=target=>p.notebook[JSON.stringify(['planet',target])];
 const station=target=>JSON.stringify(['station',target]);
 for(const target of [id,other])delete p.notebook[JSON.stringify(['planet',target])];
 quietReveal('anchorPort');`);
 assert.ok(run("globe(id).marketReport&&globe(id).model===undefined"));
 run(`p.system='California';p.port='Los Angeles';spawnLocal();
 observeContact(world.find(q=>q.name===id[1]),'Landing clearance');
 observeContact(world.find(q=>q.name===other[1]),'Visual identification');
 const texture=globe(other).texture;
 hearthResidentReveal('anchorMinor',anchorRoom.reports);`);
 assert.ok(run("globe(id).landed&&globe(id).model!==undefined&&globe(id).marketReport&&!p.notebook[station(id)]"));
 assert.ok(run("globe(other).model!==undefined&&globe(other).marketReport&&globe(other).texture===texture"));
 run(`delete globe(id).marketReport;
 p.notebook[station(id)]={type:'station',id,system:id[0],name:id[1],marketReport:true};
 notebookChoice=station(id);notebookReconcile();notebookReconcile()`);
 assert.ok(run("p.notebook[notebookChoice]===globe(id)&&!p.notebook[station(id)]&&globe(id).landed&&globe(id).marketReport&&globe(id).model!==undefined"));
});

test('a refusal never substitutes for an introduction',()=>{
 const run=hotel();
 run(`const q=cycle(r=>r.id==='dev'),person=anchorRoom.byId.get(q.id);
 p.rep[person.faction]=-1;talk(q.id);
 p.rep[person.faction]=0;talk(q.id)`);
 assert.ok(run("ui.innerHTML.includes(person.intro)"));
 run("talk('paz');bell('asked');talk(q.id);bell(q.id);leave();p.rep[person.faction]=-1;talk(q.id)");
 assert.ok(run("residentVisit().reply===residentReplies.coldReturn&&!ui.innerHTML.includes('next shift')"));
});

test('all five introductions can come from the night shift and only the selected speaker gets a receipt',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};renderPortVista=()=>{};p=newPilot('free');
 Object.assign(p,{system:'Cortez',port:'Curacao',credits:250000,hullRegistry:845});
 spawnLocal();stationPage('bar');
 const reachable=new Set();
 for(const person of anchorRoom.people){
  if(!person.bribes)continue;
  for(const target of person.bribes){
   if(!person.bribeLines[target]||!person.receipts[target])throw Error(person.name);
   for(let n=0;n<80;n++){
    const offer=quietAssignOffer(person,seeded('introduction/'+n),person.id+n);
    if(offer?.kind==='bribe')reachable.add(offer.faction);
   }
  }
 }
 const clerk=anchorRoom.byId.get('paz'),f=clerk.faction;
 const leads=()=>pilotAddresses().introductions.get(f).filter(l=>l.person);
 const speak=()=>doAction('talkresident:paz'),pay=()=>doAction('residentaccept:paz');
 pay();`);
 assert.ok(run('reachable.size===5&&brokerOffers().every(f=>reachable.has(f))'));
 assert.ok(run('!leads().length&&p.credits===250000&&!introductionReceipt(f)'));
 run('speak()');
 assert.ok(run('leads().length===1&&leads()[0].person===clerk&&ui.innerHTML.includes(clerk.bribeLines[f])'));
 run("doAction('residentaccept:min');pay();pay()");
 assert.ok(run("p.credits===190000&&factionStanding(f)===60&&introductionReceipt(f).source==='Paz Orren'"));
 assert.ok(run("residentVisit().reply===clerk.receipts[f]&&!ui.innerHTML.includes('residentaccept:paz')"));
 run("doAction('residentleave');doAction('reconcile:'+encodeURIComponent(f))");
 assert.ok(run("p.credits===190000&&introductionReceipt(f).source==='Paz Orren'"));
});

test('a broker warns of new hostilities and preserves the reserved assignment and lift bell',()=>{
 const run=hotel('post');
 run(`const employer='Orbital Spa and Cruise';
 p.rep.Gaians=-30;p.rep.Corsairs=-85;
 const session=JSON.stringify(p),cost=reconciliationCost(employer);
 const terms=introductionTerms(employer,cost),desk=brokerBody();`);
 assert.ok(run("session===JSON.stringify(p)&&terms.includes('Would become hostile · Gaians')&&desk.includes(terms)"));
 run(`talk('paz');bell('rook');const q=cycle(r=>r.offer?.kind==='mission');
 const signed=q.offer.job;p.rep[signed.employer]=0;talk('paz');const beforeJob=JSON.stringify(signed);
 const expected=reputationChanges(employer,60-factionStanding(employer));act('residentaccept:paz');`);
 assert.ok(run("expected.every(r=>factionStanding(r.name)===r.after)&&factionDisposition(factionStanding('Gaians'))==='Hostile'"));
 assert.ok(run("beforeJob===JSON.stringify(q.offer.job)&&p.anchorBreakfast==='post'&&p.anchorBell==='rook'"));
 run("talk(q.id);act('residentaccept:'+q.id);act('residentaccept:paz')");
 assert.ok(run("p.mission.def.key===signed.key&&p.credits===90000&&mode==='approach'"));
});

test('the public desk can settle a previously heard quote without charging twice on Continue',()=>{
 const storage=new Map(),run=hotel('send',storage);
 run(`talk('paz');const f=anchorRoom.people[0].faction;leave();
 act('reconcile:'+encodeURIComponent(f));talk('paz');act('residentaccept:paz');`);
 assert.ok(run("p.credits===90000&&introductionReceipt(f).source==='Bar broker'"));
 const cold=game({storage}).run;
 cold("mountViewer=()=>{};renderPortVista=()=>{};doAction('slot:free');doAction('residentaccept:paz')");
 assert.ok(cold("p.credits===90000&&!ui.innerHTML.includes('residentaccept:paz')&&p.residentHistory.Curacao.paz.introductions.length===1"));
});

test('the hotel keeps an invitation from paid Guild work when a later offer goes wrong',()=>{
 const run=hotel();
 run(`const job={barPatron:{id:'nel',base:'Curacao'},title:'A shift'};
 for(const result of ['active','abandoned','failed'])residentMissionOutcome(job,result);`);
 assert.equal(run('anchorWatchLog()'),'');
 run("residentMissionOutcome({...job,barPatron:{base:'Curacao',id:'min'}},'success')");
 assert.equal(run('anchorWatchLog()'),'');
 run("residentMissionOutcome(job,'success');delete p.residentHistory.Curacao.nel.harborWatch");
 assert.match(run('anchorWatchLog()'),/Nel Saal/);
 run("residentMissionOutcome(job,'active');residentMissionOutcome(job,'failed')");
 assert.equal(run("anchorWatchStage('nel')"),'start');
 assert.equal(run("anchorWatchStage('dev')"),undefined);
 run(`const guild=anchorRoom.byId.get('nel').faction;
  const w=k=>act('anchorwatch:'+k);
  cycle(q=>q.id==='nel');p.rep[guild]=-1;talk('nel');w('lights');`);
 assert.ok(run("!p.harborWatch&&!ui.innerHTML.includes('The early boat')"));
 run("p.rep[guild]=0;talk('nel');w('clock');w('print');w('book')");
 assert.ok(run("!p.harborWatch&&ui.innerHTML.includes('anchorwatch:lights')"));
});

for(const claim of ['book','cash'])test('The early boat · '+claim+' survives the missed prints, new shifts and Continue',()=>{
 const run=hotel(null);
 run(`const person='${claim}'==='book'?'dev':'nel';
 const who=id=>{cycle(q=>q.id===id);talk(id)};
 const w=k=>act('anchorwatch:'+k);
 residentMissionOutcome({barPatron:{base:'Curacao',id:person},title:'Paid watch'},'success');
 who(person);const offers=JSON.stringify(seats());
 w(person==='nel'?'lights':'clock');`);
 assert.ok(run("JSON.stringify(seats())===offers&&!ui.innerHTML.includes('anchorwatch:print')"));
 run("if(person==='dev'){who('nel');w('lights')}else{who('dev');w('clock');who('nel')}");
 run("if(person==='dev')p.harborWatch.miss='WEST';save();startPilot('free')");
 assert.ok(run("ui.innerHTML.includes('anchorwatch:print')&&!ui.innerHTML.includes('anchorwatch:EAST')"));
 run("w('SOUTH');w('cash')");
 assert.ok(run("!p.harborWatch.proof&&!p.harborWatch.claim"));
 run("w('print');w('book')");
 assert.match(run("ui.innerHTML"),/EAST · 04:12 local/);
 assert.ok(run("p.harborWatch.proof&&!p.harborWatch.claim&&!p.harborWatch.miss"));
 run("who('dev');w('"+claim+"');w('"+(claim==='cash'?'book':'cash')+"');act('dock:market');bar();save();startPilot('free')");
 assert.equal(run('p.harborWatch.claim'),claim);
 run("enterFlight();p.port='Curacao';spawnLocal();stationPage('concourse');bar();who('nel')");
 assert.equal(run('p.harborWatch.claim'),claim==='cash'?'cash':'settled');
 assert.ok(run("!anchorWatchLog()&&!p.mission&&p.credits===150000&&ui.innerHTML.includes(anchorWatchLines.nel[p.harborWatch.claim])"));
});

test('the porter can page an absent witness without rerolling the room or its jobs',()=>{
 const run=hotel();
 run(`const absent=id=>!seats().some(row=>row.id===id);
  for(let i=0;i<50&&!absent('dev');i++){act('dock:market');bar()}
  const pageDev=()=>act('anchorwatch:page-dev'),before=JSON.stringify(seats());
  pageDev();`);
 assert.ok(run("absent('dev')&&!residentVisit().selected"));
 run(`residentMissionOutcome({barPatron:{base:'Curacao',id:'dev'},title:'The run'},'success');
  p.rep[anchorRoom.byId.get('dev').faction]=-1;pageDev();act('anchorwatch:clock');`);
 assert.ok(run("residentVisit().reply===residentReplies.coldFirst&&!p.harborWatch"));
 run("leave();p.rep[anchorRoom.byId.get('dev').faction]=0;pageDev();act('anchorwatch:clock');save();startPilot('free')");
 assert.ok(run("p.harborWatch.clock&&ui.innerHTML.includes(anchorWatchLines.dev.clock)&&!ui.innerHTML.includes('residentaccept:dev')"));
 assert.ok(run("quietOccupants().length===5&&new Set(quietOccupants().map(r=>r.seat)).size===5&&before===JSON.stringify(seats())"));
 run("act('anchorwatch:page-nel');act('residentaccept:dev')");
 assert.ok(run("!p.mission&&residentVisit().selected==='dev'&&before===JSON.stringify(seats())"));
 run("leave();act('anchorwatch:page-paz')");
 assert.ok(run("!residentVisit().paged&&quietOccupants().length===4&&before===JSON.stringify(seats())"));
 run("pageDev();act('dock:market');bar()");
 assert.ok(run("!residentVisit().paged&&!residentVisit().selected&&quietOccupants().length===4"));
});
