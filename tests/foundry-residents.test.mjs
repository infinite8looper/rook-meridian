import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function room(slot='free',storage=new Map()){
 const {run}=game({storage});
 run(`p=newPilot('${slot}');p.port='Pittsburgh';p.hullRegistry=731;spawnLocal(true);
 mountViewer=()=>{};renderPortVista=()=>{};p.credits=12000;
 function visitFoundry(where){doAction('dock:'+where)}
 function findLocal(check){for(let n=0;n<150;n++){visitFoundry('bar');const actor=quietOccupants().find(check);if(actor)return actor;visitFoundry('concourse')}throw Error('Offer unavailable')}
 `);
 return run;
}
test('Foundry admits two general standing positions, holds four reserved table seats out of the pool and retains source rumor exceptions',()=>{
 const run=room();run("visitFoundry('bar');const venue=residentRoom();const survey=meridianBarSurvey[0];");
 assert.equal(run("survey.density===4&&Object.keys(survey.seats).length===7&&venue.people.length===11&&quietOccupants().length===3"),true);
 assert.deepEqual(JSON.parse(run('JSON.stringify(survey.placements)')),['Zg/NPC/mFloor2/01/A/Stand','Zg/NPC/mFloor2/02/A/Stand']);
 assert.deepEqual(JSON.parse(run('JSON.stringify(venue.seats.counter)')),[-6.490998,-4.60336,-.629689,-.776847]);
 assert.equal(run("venue.people.filter(p=>p.misn?.[1]===.112387).length===7&&venue.people.every(p=>p.faction&&(p.bribes||[]).every(Boolean))"),true);
 assert.equal(run("venue.people.every(p=>p.rumors.every(([id])=>venue.lines[id]))&&Object.values(venue.reports).every(([s,b])=>systemByName(s).ports.some(q=>q.name===b))"),true);
 assert.equal(run("new Set(venue.people.flatMap(q=>q.rumors.filter(r=>r[0]===393429).map(r=>r[3]))).size"),2);
});
test('a foreman can offer a real personal job and the shared terminal keeps its reserved original objective',()=>{
 const run=room();
 run(`for(const p0 of foundryRoom().people)p.rep[p0.faction]=0;const foreman=findLocal(q=>q.id.includes('deepspace')&&q.offer?.kind==='mission');
 const job=foreman.offer.job;doAction('talkresident:'+foreman.id);
 visitFoundry('dispatch');const noOverlap=terminalJobs().every(q=>q.terminalZone.id!==job.terminalZone.id);visitFoundry('bar');
 doAction('residentaccept:'+foreman.id);`);
 assert.equal(run("noOverlap&&p.mission.def.key===job.key&&p.mission.def.barPatron.base==='Pittsburgh'&&p.residentHistory.Pittsburgh[foreman.id].pendingResult==='active'"),true);
});
test('paid Foundry reports and their own prices survive a closed client, with cold refusal limited to regulars',()=>{
 const store=new Map(),run=room('free',store);
 run(`for(const x of foundryRoom().people)p.rep[x.faction]=60;const seller=findLocal(q=>q.offer?.kind==='knowledge');
 doAction('talkresident:'+seller.id);const quote=seller.offer;save();`);
 const expected=JSON.parse(run('JSON.stringify({id:seller.id,offer:quote,port:foundryBaseReports[quote.id][1]})'));
 const cold=game({storage:store}).run;
 cold("mountViewer=()=>{};renderPortVista=()=>{};doAction('slot:free');const person=quietOccupants().find(q=>q.id===residentVisit().selected);");
 assert.equal(cold('person.id'),expected.id);assert.deepEqual(JSON.parse(cold('JSON.stringify(person.offer)')),expected.offer);
 cold("doAction('residentaccept:'+person.id);doAction('residentaccept:'+person.id)");
 assert.equal(cold('p.credits'),12000-expected.offer.price);
 assert.equal(cold(`p.residentMapFlags[${JSON.stringify(expected.port)}]`),31);
 cold("for(const local of foundryRoom().people)p.rep[local.faction]=-1;const r0=residentVisit().regulars[0];doAction('talkresident:'+r0.id);");
 assert.equal(cold("quietCanTalk(foundryRoom().byId.get(r0.id))"),false);
 cold("doAction('talkresident:'+residentVisit().counter.id);");
 assert.equal(cold("quietCanTalk(foundryRoom().people[0])&&!residentVisit().reply.includes('trust')"),true);
});
test('a Foundry bar visit during the convoy landing keeps Ward’s pad choice live through Continue and launch',()=>{
 const storage=new Map(),run=room('classic',storage);
 run("p.foundryReturnSurvey=1;p.mission={source:'story',index:0,step:5,n:0,system:p.system,foundryRevision:6};progressStage();visitFoundry('concourse');");
 assert.equal(run("wardOnPad()&&hearthRumorStage()===3&&ui.innerHTML.includes('wardreply:')"),true);
 run("visitFoundry('bar');const who=residentVisit().regulars[0];doAction('talkresident:'+who.id);");
 const cold=game({storage}).run;cold("mountViewer=()=>{};renderPortVista=()=>{};doAction('slot:classic')");
 assert.equal(cold("lastPortTab==='bar'&&wardOnPad()&&quietOccupants().some(q=>q.id===residentVisit().selected)"),true);
 cold("doAction('launch');");assert.equal(cold("lastPortTab==='concourse'&&wardOnPad()&&!p.wardReply"),true);
 cold("doAction('wardreply:warn');doAction('launch');finishApproach();");
 assert.equal(cold("mode==='flight'&&p.wardReply==='warn'&&p.mission.step===6&&hearthRumorStage()===4&&!p.regionalBar"),true);
});
test('the first rescue and patrol rumors circulate only at the corresponding stages and people',()=>{
 const run=room('classic');
 run(`const ids=[393438,393442,393571,393572],local=foundryRoom().people.find(q=>q.id==='li0102_bounty_001_f');
 p.rep[local.faction]=60;
 function eligible(){
  return ids.filter(id=>{
   const row=local.rumors.find(r=>r[0]===id);if(!row)return false;
   return quietAssignOffer({faction:local.faction,rumors:[row]},()=>0,'eligibility')?.id===id;
  });
 }
 p.mission={source:'story',index:0,step:6,landingBrief:'alder'};`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(eligible())')),[393438]);
 run("p.chapter=1;p.mission=null;p.ashbyInvited=false;");
 assert.deepEqual(JSON.parse(run('JSON.stringify(eligible())')),[393438,393571,393572]);
 run("p.ashbyInvited=true");
 assert.deepEqual(JSON.parse(run('JSON.stringify(eligible())')),[393442,393571,393572]);
 run("p.chapter=2;p.mission=null;p.willardInvited=false;");
 assert.deepEqual(JSON.parse(run('JSON.stringify(eligible())')),[]);
});
