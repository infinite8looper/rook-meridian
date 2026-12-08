import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {basename} from 'node:path';
import {createHash} from 'node:crypto';
import {game} from '../scripts/play/seed-chapter.mjs';

test('every resident introduction and assigned rumor has a shipped take from that person’s reference voice',()=>{
 const {run}=game();
 const people=run("quietResidents.map(p=>({name:p.name,clips:[p.intro,...p.rumors.map(([id])=>quietRumorLines[id])].map(line=>VoiceBank.clips[VoiceBank.key(line,p.name)])}))");
 const recipes=JSON.parse(readFileSync('assets/voice-takes.json','utf8'));
 const references=new Set();
 for(const {name,clips} of people){
  const slug=name.toLowerCase().replaceAll(' ','-');
  const reference=readFileSync('docs/voice-auditions/supporting-cast/'+slug+'.mp3');
  const hash=createHash('sha256').update(reference).digest('hex');
  references.add(hash);
  for(const clip of clips){
   assert.ok(clip,name+' has an unrecorded line');
   const recipe=recipes[basename(clip)];
   assert.equal(recipe.speaker,name);
   assert.equal(recipe.reference_sha256,hash);
   assert.ok(readFileSync(clip).length>1000);
  }
 }
 assert.equal(references.size,people.length);
});

function dock(){
 const {run}=game();
 run(`mountViewer=()=>{};renderPortVista=()=>{};p=newPilot('free');p.system='Omicron Theta';p.port='Freeport 9';p.hullRegistry=4829;
 p.credits=200000;p.rep.Zoners=-10;p.rep.Corsairs=0;p.rep['Red Hessians']=-20;p.rep['Bounty Hunters Guild']=40;spawnLocal(true);stationPage('concourse');
 const meet=ref=>doAction('talkresident:'+ref.id),accept=ref=>doAction('residentaccept:'+ref.id);
 function visitUntil(kind,who){for(let i=0;i<400;i++){stationPage('bar');const r=p.quietBar.regulars.find(q=>q.offer?.kind===kind&&(!who||q.id===who));if(r)return r;stationPage('concourse')}throw Error('no '+kind)}
 const roles=()=>quietOccupants().map(row=>[row.id,row.seat,row.offer]);
 const reopen=()=>{doAction('pause');doAction('home');doAction('slot:free')};`);
 return run;
}
test('the real dock retains its counter, draws three residents into five separate seats, and retains the physical room through terminals and Continue',()=>{
 const run=dock();
 const initial=run("JSON.stringify(p.quietBar.counter)");
 run("stationPage('bar');const beforeBar=JSON.stringify(roles());meet(p.quietBar.regulars[0]);const beforeTalk=p.quietBar.selected;doAction('log');doAction('back');doAction('dock:dispatch');doAction('dock:news');doAction('dock:bar');");
 assert.equal(run("JSON.stringify(roles())===beforeBar&&p.quietBar.entries===1"),true);
 assert.equal(run("new Set(roles().map(q=>q[0])).size===4&&new Set(roles().map(q=>q[1])).size===4"),true);
 run('reopen()');
 assert.equal(run("lastPortTab==='bar'&&p.quietBar.selected===beforeTalk&&JSON.stringify(roles())===beforeBar"),true);
 run("stationPage('concourse');stationPage('bar')");
 assert.equal(run("JSON.stringify(p.quietBar.counter)"),initial);
 assert.equal(run("p.quietBar.entries"),2);
 assert.notEqual(run("JSON.stringify(roles())"),run("beforeBar"));
 run("enterFlight();");
 assert.equal(run('p.quietBar'),undefined);
});
test('strict attitude and target thresholds, relative category weights and distinct personal offers',()=>{
 const run=dock();
 run(`const hunter=quietResidents[1],barTender=quietResidents[0];let huntStand=v=>p.rep[quietGuild]=v;const pick=t=>quietAssignOffer(hunter,()=>t,'edge');
 const record=()=>[.375,.375+1/32768,.625,.625+1/32768,.8125,.8125+1/32768].map(r=>pick(r)?.kind||null);`);
 assert.deepEqual(JSON.parse(run("JSON.stringify(record().slice(1))")),['bribe','bribe','knowledge','knowledge','rumor']);
 assert.equal(run("huntStand(-.001);quietCanTalk(hunter)"),false);assert.equal(run('huntStand(0);quietCanTalk(hunter)'),true);
 assert.equal(run("p.rep[quietHost]=-90;quietCanTalk(barTender)"),true);
 assert.equal(run("huntStand(39.999);pick(.999)?.kind"),'bribe');
 assert.equal(run("huntStand(40);pick(.999)?.kind"),'rumor');
 assert.equal(run("huntStand(60);p.rep[quietHost]=60;pick(.6)?.kind"),'knowledge');
 assert.equal(run("huntStand(59.999);quietAssignOffer(hunter,()=>.47,'edge')?.kind"),'bribe');
 assert.equal(run("quietResidents[6].misn===undefined&&quietResidents[3].misn===undefined&&quietResidents[2].rumors.filter(([id])=>id===134319).length===2&&quietResidents[5].rumors.every(([id])=>id!==133212)"),true);
});
test('cold bartender offers a physical quote, money changes only on acceptance, and a different table cannot invoke it',()=>{
 const run=dock();run("stationPage('bar');const teller=p.quietBar.counter,quote=teller.offer;");
 assert.equal(run("quote.kind"),'bribe');
 run('meet(p.quietBar.regulars[0]);accept(teller)');assert.equal(run('p.credits'),200000);
 run('meet(teller);p.credits=quote.price-1;accept(teller)');assert.equal(run('teller.offer===quote&&p.credits===quote.price-1'),true);
 run('p.credits=quote.price+240;accept(teller);accept(teller)');
 assert.equal(run('teller.offer===null&&p.credits===240&&Math.abs(factionStanding(quote.faction)-60)<1e-5'),true);
});
test('hearing a shared rumor clears matching offers in the same room and retains graded map knowledge through a 50,000 credit coordinate purchase',()=>{
 const run=dock();
 run(`p.rep.Zoners=60;p.rep[quietGuild]=60;stationPage('bar');const people=quietOccupants();
 people[1].id=quietResidents[1].id;people[1].offer={kind:'rumor',id:133203};
 people[2].id=quietResidents[2].id;people[2].offer={kind:'rumor',id:133203};meet(people[1]);`);
 assert.equal(run("people[2].offer===null&&p.residentHeard[133203]&&!p.residentHeard[252714]&&p.residentMapFlags[passageKey(p.system,'Omicron Gamma')]===1"),true);
 run("const tip=visitUntil('knowledge');meet(tip);const seller=tip.id,savedCost=tip.offer.price;reopen();const quote2=quietOccupants().find(q=>q.id===seller);accept(quote2);");
 assert.equal(run("savedCost===50000&&p.credits===150000&&p.residentHeard[252714]&&p.residentMapFlags[passageKey(p.system,'Omicron Gamma')]===3&&knownPassage(p.system,'Omicron Gamma')"),true);
 assert.equal(run("p.visited.includes('Omicron Gamma')"),false);
 assert.equal(run("quietResidents.filter(r=>r.tip).every(r=>quietAssignOffer(r,()=>.999,'used')?.kind!=='knowledge')"),true);
});
test('a physically seated Guild hunter issues a real mission that remains signed after a menu Continue',()=>{
 const run=dock();
 run(`const ref=visitUntil('mission'),job=ref.offer.job,other=quietOccupants().find(q=>q!==ref);
 meet(other);accept(ref);const before=p.mission;meet(ref);accept(ref);reopen();`);
 assert.equal(run("before===null&&p.mission.def.key===job.key&&p.mission.def.barPatron.id===ref.id"),true);
 assert.equal(run("p.residentHistory['Freeport 9'][ref.id].missionResult"),'active');
 assert.equal(run("quietResidentJobZones().includes(job.terminalZone.id)"),false);
});
