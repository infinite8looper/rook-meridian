import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function hearth(slot='free',storage=new Map()){
 const {run}=game({storage});
 run(`mountViewer=()=>{};renderPortVista=()=>{};p=newPilot('${slot}');p.hullRegistry=4829;
 p.system='New York';p.port='Manhattan';p.credits=90000;spawnLocal(true);
 const go=a=>doAction(a);
 const pub=()=>doAction('dock:bar');
 const regular=pred=>quietOccupants().find(pred);
 function look(pred){
  for(let n=0;n<220;n++){pub();const person=regular(pred);if(person)return person;go('dock:concourse')}
  throw Error('No eligible resident offer');
 }
 const meet=row=>go('talkresident:'+row.id),sign=row=>go('residentaccept:'+row.id);`);
 return run;
}
test('the five surveyed places fill without trader-only pilots, and all 23 reports and 132 rumors resolve',()=>{
 const run=hearth();
 run("pub();const people=quietOccupants();");
 assert.equal(run("people.length===6&&new Set(people.map(q=>q.seat)).size===6&&hearthResidents.length===19&&hearthResidents[0].id==='li0101_fix_bartender'"),true);
 assert.equal(run("hearthResidents.some(q=>q.id.includes('cryer')||q.id.includes('synth'))"),false);
 assert.equal(run("hearthResidents.filter(q=>q.misn?.[1]===.112387).length"),9);
 assert.equal(run("hearthResidents.filter(q=>q.bribes).length"),10);
 assert.equal(run("hearthRumorById.size===132&&[...hearthRumorById.keys()].every(id=>hearthResidentLines[id])"),true);
 assert.equal(run("hearthResidents.flatMap(q=>q.knowledge||[]).length"),23);
 assert.equal(run("Object.values(hearthBaseReports).every(([s,b])=>systemByName(s)?.ports.some(q=>q.name===b))"),true);
 assert.equal(run("hearthBarFactionWeights.reduce((v,row)=>v+row[1],0)"),92);
});
test('the first meeting reserves its three places, preserves the authored counter and resumes both conversations on Continue',()=>{
 const storage=new Map(),run=hearth('classic',storage);
 run("beginHearthRecruitment();go('hearth:residents');const visit=residentVisit();const me=quietOccupants()[0];meet(me);const ageBefore=hearthBarVisit.age;renderHearthBar(1);");
 assert.equal(run("hearthBarVisit.age===ageBefore"),true);
 assert.equal(run("quietOccupants().length===2&&quietOccupants().every(q=>['floor3-02','table3-02'].includes(q.seat)&&!q.offer?.job)&&!ui.innerHTML.includes('data-action=\"launch\"')"),true);
 const cold=game({storage}).run;
 cold("mountViewer=()=>{};renderPortVista=()=>{};doAction('slot:classic');");
 assert.equal(cold("p.recruitment.patrons&&lastPortTab==='bar'&&residentVisit().selected===quietOccupants()[0].id&&ui.innerHTML.includes(residentVisit().reply)"),true);
 cold("doAction('hearth:residents-back');doAction('hearth:next');doAction('hearth:next');doAction('dock:outfit');doAction('dock:bar');doAction('hearth:residents');");
 assert.equal(cold("quietOccupants().length===4&&quietOccupants().every(q=>!['table3-01','floor3-01'].includes(q.seat))"),true);
 cold("doAction('hearth:residents-back');doAction('hearth:next');doAction('hearth:skip');doAction('hearth:ship');doAction('dock:outfit');doAction('hearth:skip');doAction('hearth:next');doAction('hearth:accept');");
 assert.equal(cold("p.mission.source==='story'&&p.mission.index===0&&!p.recruitment"),true);
});
test('a paid personal report preserves its actual directory and price across a fresh game instance',()=>{
 const storage=new Map(),run=hearth('free',storage);
 run(`for(const q of hearthResidents)p.rep[q.faction]=60;
 const merchant=look(q=>q.offer?.kind==='knowledge');meet(merchant);`);
 const member=run('merchant.id'),quote=JSON.parse(run('JSON.stringify(merchant.offer)')),port=run('hearthBaseReports[merchant.offer.id][1]');
 const cold=game({storage}).run;
 cold("mountViewer=()=>{};renderPortVista=()=>{};doAction('slot:free');");
 assert.equal(cold('residentVisit().selected'),member);
 assert.deepEqual(JSON.parse(cold('JSON.stringify(quietOccupants().find(q=>q.id===residentVisit().selected).offer)')),quote);
 cold(`doAction('residentaccept:'+residentVisit().selected);doAction('residentaccept:'+residentVisit().selected)`);
 assert.equal(cold('p.credits'),90000-quote.price);
 assert.equal(cold(`p.residentMapFlags[${JSON.stringify(port)}]===31&&p.residentHeard[${quote.id}]&&Object.values(p.notebook).some(q=>q.name===${JSON.stringify(port)}&&q.marketReport&&!q.landed)`),true);
});
test('a cold regular refuses, counter still serves, and a seated officer signs an individual job',()=>{
 const run=hearth();
 run(`for(const q of hearthResidents)p.rep[q.faction]=-1;pub();const cold=residentVisit().regulars[0];meet(cold);`);
 assert.match(run('residentVisit().reply'),/trust/);
 run("meet(residentVisit().counter)");
 assert.equal(run('quietCanTalk(hearthResidents[0])&&!residentVisit().reply.includes("trust")'),true);
 run(`for(const q of hearthResidents)p.rep[q.faction]=0;const officer=look(q=>q.offer?.kind==='mission');meet(officer);const job=officer.offer.job;sign(officer);`);
 assert.equal(run("p.mission.def.key===job.key&&p.mission.def.barPatron.id===officer.id&&p.mission.def.barPatron.base==='Manhattan'"),true);
});
test('early colony reports use both ends of the live chapter window, the limited weight, and chart-only Rochester',()=>{
 const run=hearth('classic');
 run(`beginHearthRecruitment();const author=hearthResidents.find(q=>q.rumors.some(r=>r[0]===393427));p.rep[author.faction]=60;
 const scarce=author.rumors.find(r=>r[0]===393427),ordinary=author.rumors.find(r=>r[2]===0&&r[3]===42);
 const probe={...author,bribes:[],knowledge:[],misn:null,rumors:[scarce,ordinary]};
 const pick=(d)=>quietAssignOffer(probe,()=>d,'stages').id;`);
 assert.equal(run('hearthRumorStage()'),1);
 assert.equal(run('pick(.78)'),393427);
 run("delete p.recruitment;p.chapter=1;p.ashbyInvited=false");
 assert.equal(run('pick(0)'),run('ordinary[0]'));
 run("hearthResidentReveal(131208)");
 assert.equal(run("p.residentMapFlags['Rochester Base']===1&&Object.values(p.notebook).some(q=>q.name==='Rochester Base'&&!q.marketReport)"),true);
});

test('meeting someone who has news displays the greeting before the rumor only the first time',()=>{
 const run=hearth();
 run(`for(const q of hearthResidents)p.rep[q.faction]=60;const local=look(q=>q.offer?.kind==='rumor');meet(local);
 const greeting=hearthResidentRoom.byId.get(local.id).intro,report=hearthResidentLines[local.offer.id];`);
 assert.equal(run("residentVisit().greeting===greeting&&residentVisit().reply===report&&ui.innerHTML.indexOf(greeting)<ui.innerHTML.indexOf(report)"),true);
 run("go('residentleave');meet(local)");
 assert.equal(run("!residentVisit().greeting&&!ui.innerHTML.includes(greeting)&&residentVisit().reply===report"),true);
});
