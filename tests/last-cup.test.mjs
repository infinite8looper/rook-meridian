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
 const reopen=()=>{startPilot('classic');stationPage('bar')};`);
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
  r("lairAction('pocket');until('cupHome');reopen()");
  assert.ok(r("!p.wardOrder.cup.route&&ui.innerHTML.includes('lair:pocket')"));
  r(`lairAction('${choice}');lairAction('pocket');until('offer');lairAction('later');reopen()`);
  assert.equal(r('p.wardOrder.cup.route'),route);
  assert.ok(r("!lairLines('offer').includes('cupHome')"));
  r("until('offer');lairAction('sign');until('aboard');next()");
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
