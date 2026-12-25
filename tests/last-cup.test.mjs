import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function mess(){
 const {run}=game({storage:new Map()});
 run(`mountViewer=()=>{};renderPortVista=()=>{};ui.querySelector=()=>null;
 p=newPilot('classic');Object.assign(p,{chapter:11,rank:19,system:'New York',port:ferryName,
  wardRecorder:'Vigil',downriverBoats:{escaped:[0,2,1],lost:[]}});
 stationFerry(p.system);spawnLocal();stationPage('bar');
 const next=()=>lairAction('next');
 const until=key=>{for(let i=0;i<28&&lairLine(lairRoom())!==key;i++)next();return lairLine(lairRoom())};
 const reopen=()=>{startPilot('classic');stationPage('bar')};stationPage('wardVisit')`);
 return run;
}

test('the coffee chit comes from the families, telephone desk or clinic according to the recorded return',()=>{
 const r=mess();
 for(let mask=0;mask<8;mask++){
  const escaped=[2,0,1].filter(i=>mask&(1<<i)),lost=[1,2,0].filter(i=>!escaped.includes(i));
  assert.equal(r(`p.downriverBoats=${JSON.stringify({escaped,lost})};messCupSource()`),mask===7?'cupHome':'cupWatch');
 }
 r(`p.downriverBoats={escaped:[0,2],lost:[1],linnet:{outcome:'missing'}};p.downriverDesk={dispatch:[1,2,3]}`);
 assert.equal(r("messCupSource()"),'cupWatch');
 assert.equal(r("p.downriverDesk.answer='Rochester Base';messCupSource()"),'cupFound');
 assert.equal(r("p.downriverBoats.escaped.push(1);messCupSource()"),undefined);
 assert.equal(r("delete p.downriverBoats;messCupSource()"),undefined);
 assert.ok(r("!lairLines('offer').some(k=>k.startsWith('cup'))"));
});

test('an unanswered search cannot turn into a clinic report on an already issued ticket',()=>{
 const r=mess();
 r(`p.downriverBoats={escaped:[0,2],lost:[1],linnet:{outcome:'missing'}};until('cupWatch')`);
 assert.match(r('ui.innerHTML'),/Passenger enquiries/);
 r("p.downriverDesk={answer:'Rochester Base'};save();reopen()");
 assert.match(r('ui.innerHTML'),/Passenger enquiries/);
 assert.doesNotMatch(r('wardOrderLog()'),/Silver Harbor clinic/);
});

for(const [choice,route,reply] of [['next','desk','cupDesk'],['pocket','pocket','cupPocket']]){
 test('Ward remembers the '+route+' ticket across the dealer, signing and Juniper handover',()=>{
  const r=mess();
  r("lairAction('pocket');until('cupHome');startPilot('classic')");
  assert.equal(r("lastPortTab"),'lair');
  assert.match(r('independentBrief()'),/phone desk.*Ward/);
  assert.ok(r("!p.wardOrder.cup.route&&ui.innerHTML.includes('lair:pocket')"));
  r(`lairAction('${choice}');lairAction('pocket');stationPage('lair');until('offer');lairAction('later');startPilot('classic')`);
  assert.ok(r("!p.lairVisit&&lastPortTab==='concourse'"));
  r("stationPage('lair')");
  assert.equal(r('p.wardOrder.cup.route'),route);
  assert.ok(r("!lairLines('offer').includes('cupHome')"));
  r("until('offer');lairAction('sign');startPilot('classic')");
  assert.ok(r("lastPortTab==='lair'&&lairLine('offer')==='signed'"));
  assert.match(r('assignmentText()'),/recovery plan/);
  r("until('aboard');next();startPilot('classic')");
  assert.ok(r("!p.lairVisit&&lastPortTab==='concourse'"));
  assert.ok(r("inLairPocket()&&p.wardOrder.condition&&!p.wardOrder.cup.delivered"));
  assert.doesNotMatch(r('wardOrderLog()'),/Ward at the sling/);
  // Isolate the destination scene with the same order in the pilot record.
  r(`p.system='Omicron Minor';p.port='Toledo';p.cellCustody='Juniper receiving';
   Object.assign(p.mission,{system:p.system,step:3,lairLine:'shift',colonyWing:true});
   spawnLocal();stationPage('lair');next();reopen()`);
  assert.equal(r("lairLine('pad')"),reply);
  assert.ok(r("p.wardOrder.cup.delivered&&p.cellCustody==='Juniper receiving'"));
  assert.ok(r(`wardOrderLog().includes(lairTalk['${reply}'][1])`));
  r("next();next();reopen()");
  assert.ok(r("lairRoom()==='lab'&&p.cellCustody==='Senet'"));
  assert.equal(r('p.wardOrder.cup.route'),route);
 });
}

for(const [key,command,prompt] of [['negative','turn',/Let Rowan file the print/],['recorder','cue1',/Mark this voice/]]){
 test('Continue restores the '+key+' evidence and respects leaving the laboratory',()=>{
  const r=mess();
  r(`p.system='Omicron Minor';p.port='Toledo';p.cellCustody='Senet';p.lairReading='${key}'==='negative'?'print':'tape';
   p.mission={source:'story',index:11,system:p.system,step:4,lairRevision:1,lairLine:'${key}'};
   spawnLocal();stationPage('lair');lairAction('${command}');startPilot('classic')`);
  assert.ok(r("lastPortTab==='lair'&&p.lairVisit==='lab'"));
  assert.match(r("assignmentText()"),prompt);
  assert.match(r("ui.innerHTML"),key==='negative'?/data-action="lair:crew"/:/data-action="lair:file"/);
  if(key==='negative')assert.match(r("ui.innerHTML"),/brass lamp/);
  assert.equal(r(key==='negative'?'p.mission.readerTurn':'p.mission.readerCue'),1);
  r("lairAction('"+(key==='negative'?'turn':'cue0')+"');startPilot('classic')");
  assert.match(r("assignmentText()"),key==='negative'?/Set the print/:/Let Ivers mark her voice/);
  assert.match(r("ui.innerHTML"),key==='negative'?/data-action="lair:file"/:/data-action="lair:crew"/);
  r("stationPage('concourse');startPilot('classic')");
  assert.ok(r("lastPortTab==='concourse'&&!p.lairVisit"));
  assert.match(r("assignmentText()"),/Join Senet at the reader/);
 });
}
