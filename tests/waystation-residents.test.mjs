import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(storage=new Map()){
 const {run}=game({storage});
 run(`p=newPilot('free');p.port='Newark Station';p.hullRegistry=807;p.credits=15000;
 p.rep['Bounty Hunters Guild']=60;spawnLocal(true);mountViewer=()=>{};renderPortVista=()=>{};
 stationPage('concourse');doAction('dock:bar');`);
 return run;
}
function findOffer(run,id){
 return run(`(()=>{for(let i=0;i<120;i++){
  const seller=quietOccupants().find(q=>q.offer?.id===${id});
  if(seller){doAction('talkresident:'+seller.id);return seller.id}
  doAction('dock:concourse');doAction('dock:bar');
 }})()`);
}
test('every line at Milo’s counter resolves to his own installed recording',()=>{
 const run=visit();
 const takes=JSON.parse(run(`JSON.stringify((()=>{
  const room=residentRoom(),bartender=room.people[0],speaker=bartender.name;
  const lines=[bartender.intro,residentReplies.returning,residentReplies.shortPayment,
   ...bartender.rumors.map(([id])=>room.lines[id]),
   ...bartender.bribes.flatMap(faction=>[bartender.bribeLines[faction],residentReplies.introduction(faction)])];
  return lines.map(line=>{const key=VoiceBank.key(line,speaker);return [key,VoiceBank.clips[key]]});
 })())`));
 assert.equal(new Set(takes.map(([key])=>key)).size,55);
 for(const [key,clip] of takes){
  const hash=createHash('sha256').update(key).digest('hex').slice(0,20);
  assert.equal(clip,'assets/voices/'+hash+'.mp3',key);
  assert.ok(existsSync(clip),clip);
 }
});
test('Waystation Nine seats four of its thirteen named regulars beside the bartender and offers its surveyed conversations',()=>{
 const run=visit();
 run('const r=residentRoom(),tips=r.people.flatMap(q=>q.knowledge||[])');
 assert.equal(run('r.people.length===14&&new Set(r.people.map(q=>q.name)).size===14&&Object.keys(r.seats).length===8'),true);
 assert.equal(run('new Set(quietOccupants().map(q=>q.seat)).size'),5);
 assert.deepEqual(JSON.parse(run('JSON.stringify(r.weights.map(q=>q[1]))')),[6,6,6,6,6,46,6,6,12]);
 assert.equal(run('r.people.filter(q=>q.misn).length===6&&r.people.filter(q=>q.misn).every(q=>q.misn[0]===0&&q.misn[1]===.112387)'),true);
 assert.equal(run('r.people.filter(q=>q.bribes?.length).length===10&&r.people.filter(q=>q.knowledge?.length).length===8'),true);
 assert.equal(run('new Set(tips.map(([id])=>id)).size===11&&tips.every(([id])=>r.reports[id]||r.fixes[id])'),true);
 assert.equal(run('new Set(r.people.flatMap(q=>q.rumors.map(row=>row[0]))).size'),99);
 assert.equal(run('r.people.every(q=>q.faction&&q.intro&&q.bribes?.every(Boolean)!==false&&q.rumors.every(([id])=>r.lines[id]))'),true);
 assert.equal(run('Object.values(r.reports).every(([system,name])=>systemByName(system).ports.some(port=>port.name===name))'),true);
});
test('a cargo underwriter can issue a personal job and a freight agent can sell a real station directory',()=>{
 const jobs=visit();
 jobs(`for(const person of residentRoom().people)p.rep[person.faction]=0;
 let agent;
 for(let i=0;i<120&&!agent;i++){
  doAction('dock:concourse');doAction('dock:bar');
  agent=quietOccupants().find(q=>q.id.includes('_interspace_')&&q.offer?.kind==='mission');
 }
 const job=agent.offer.job;doAction('talkresident:'+agent.id);doAction('residentaccept:'+agent.id);`);
 assert.equal(jobs("p.mission.def.key===job.key&&job.barPatron.id===agent.id&&job.barPatron.base==='Newark Station'"),true);
 const quotes=visit();
 quotes("for(const person of residentRoom().people)p.rep[person.faction]=60");
 const who=findOffer(quotes,253672);
 assert.equal(who,'li0108_gateway_001_m');
 quotes(`doAction('residentaccept:${who}');`);
 assert.equal(quotes(`p.credits===14500&&p.notebook[JSON.stringify(['station',['Colorado','Pueblo Station']])].marketReport`),true);
});
test('a Waystation tracker sells the real Red Mesa passage and saves the pilot both approaches',()=>{
 const storage=new Map(),run=visit(storage),id=findOffer(run,252609);
 assert.equal(id,'li0108_bounty_002_m');
 assert.equal(run("ui.innerHTML.includes('Red Mesa passage')&&ui.innerHTML.includes('5,000 cr')"),true);
 run(`doAction('residentaccept:${id}');doAction('residentaccept:${id}');`);
 const cold=game({storage}).run;
 cold("mountViewer=()=>{};renderPortVista=()=>{};doAction('slot:free');const key=passageKey('New York','Colorado'),hole=world.find(q=>q.kind==='hole'&&q.destination==='Colorado')");
 assert.equal(cold("p.credits===10000&&p.residentHeard[252609]&&p.residentMapFlags.Colorado===3&&p.knownSystems.includes('Colorado')&&p.knownPassages[key]&&p.localDiscoveries[locationKey(hole)]!=null"),true);
});
test('the lost-watch fix costs one payment and gives bearings without surveying or looting the three hulls',()=>{
 const storage=new Map(),run=visit(storage),id=findOffer(run,253670);
 assert.equal(id,'li0108_bounty_001_m');
 assert.equal(run("ui.innerHTML.includes('4,500 cr')&&ui.innerHTML.includes('Lost watch flight')"),true);
 const cold=game({storage}).run;
 cold(`mountViewer=()=>{};renderPortVista=()=>{};doAction('slot:free');const prior=p.gunOwned.length;
 doAction('residentaccept:${id}');doAction('residentaccept:${id}');`);
 assert.equal(cold('p.credits===10500&&p.residentHeard[253670]&&p.gunOwned.length===prior'),true);
 assert.equal(cold(`sableWatchWreckNames.every(n=>{const w=world.find(q=>q.kind==='wreck'&&q.name===n);
  return w&&p.residentMapFlags[n]===3&&p.localDiscoveries[locationKey(w)]?.bearingOnly&&!p.discovered[w.entry]&&!p.notebook[JSON.stringify(['wreck',[p.system,n]])]})`),true);
});
