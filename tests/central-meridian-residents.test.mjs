import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

const slate='Battleship Platte',cobalt='Trenton Outpost';
function at(port,storage=new Map(),seed=807){
 const {run}=game({storage});
 run(`p=newPilot('free');p.port=${JSON.stringify(port)};p.hullRegistry=${seed};p.credits=15000;
 p.rep['Bounty Hunters Guild']=60;spawnLocal(true);mountViewer=()=>{};renderPortVista=()=>{};stationPage('concourse');`);
 return run;
}
test('the battleship and merchant headquarters keep their own people, chairs, report offices and mission issuers',()=>{
 for(const [port,source,seats,issuers] of [[slate,'li01_03_base',6,5],[cobalt,'li01_06_base',5,4]]){
  const run=at(port);
  run(`doAction('dock:bar');const room=residentRoom(),data=meridianBarSurvey.find(r=>r.id==='${source}')`);
  assert.equal(run('data.placements.length'),seats);
  assert.equal(run('room.people.filter(q=>q.misn).length'),issuers);
  assert.equal(run('new Set(quietOccupants().map(q=>q.seat)).size===4 && room.people.length===8 && quietOccupants()[0].id.includes("fix_bartender")'),true);
  assert.equal(run('room.people.every(q=>q.faction&&q.intro&&q.rumors.every(([id])=>room.lines[id])&&q.bribes?.every(Boolean)!==false)'),true);
  assert.equal(run('new Set(room.people.flatMap(q=>q.rumors.map(r=>r[0]))).size'),65);
  assert.equal(run('Object.values(room.reports).every(([sys,name])=>systemByName(sys).ports.some(p=>p.name===name))'),true);
  assert.equal(run("new Set(room.people.map(q=>q.name)).size===8&&Object.keys(room.seats).length===1+data.placements.length"),true);
 }
});
test('Nera’s paid wreck clue persists through a cold Continue and leaves the first actual sighting to the pilot',()=>{
 const storage=new Map(),run=at(slate,storage);
 run("doAction('dock:bar');doAction('talkresident:li0103_bounty_002_f');");
 assert.equal(run("ui.innerHTML.includes('Stern Reckoning wreck')&&ui.innerHTML.includes('7,000 cr')"),true);
 const cold=game({storage}).run;cold("mountViewer=()=>{};renderPortVista=()=>{};doAction('slot:free');const w=world.find(e=>e.sternReckoning),prior=p.gunOwned.length;doAction('residentaccept:li0103_bounty_002_f');doAction('residentaccept:li0103_bounty_002_f')");
 assert.equal(cold('p.credits===8000&&p.residentMapFlags[w.name]===3&&p.localDiscoveries[locationKey(w)].bearingOnly===true'),true);
 assert.equal(cold("Object.keys(p.residentMapFlags).length===1&&!p.notebook[JSON.stringify(['wreck',[p.system,w.name]])]&&!p.discovered[w.entry]&&p.gunOwned.length===prior"),true);
 cold("doAction('launch');finishApproach();flight.pos=V.add(w.pos,[25,0,0]);updateEnvironment(0);updateDiscoveries()");
 assert.equal(cold("!p.localDiscoveries[locationKey(w)].bearingOnly&&p.notebook[JSON.stringify(['wreck',[p.system,w.name]])].sternReckoning"),true);
});
test('two prices buy the same natural passage once; the fleet smuggling rumor discloses only the source base and system',()=>{
 const run=at(slate,new Map(),731);
 run("for(let i=0;i<28;i++){doAction('dock:bar');if(i!==27)doAction('dock:concourse')}const offers=quietOccupants().filter(q=>q.offer?.id===252610);");
 assert.deepEqual(JSON.parse(run('JSON.stringify(offers.map(q=>q.offer.price).sort((a,b)=>a-b))')),[10000,11000]);
 run("doAction('talkresident:'+offers[0].id);doAction('residentaccept:'+offers[0].id);const hole=world.find(q=>q.kind==='hole'&&q.destination==='Texas');");
 assert.equal(run("p.credits===5000&&p.residentMapFlags[passageKey('Texas','New York')]===3&&p.residentMapFlags.Texas===3&&p.residentMapFlags['New York']===1&&p.knownPassages[passageKey('Texas','New York')]&&p.localDiscoveries[locationKey(hole)]&&offers.every(q=>q.offer===null)"),true);
 run("quietReveal(131305);const note=p.notebook[JSON.stringify(['station',['New York','Buffalo Base']])]");
 assert.equal(run("p.residentMapFlags['Buffalo Base']===1&&!note.marketReport"),true);
});
test('the merchant counter remains available to cold pilots, restores its visit, and merchant representatives can issue an ordinary contract',()=>{
 const storage=new Map(),run=at(cobalt,storage);
 run("const r0=residentRoom();for(const person of r0.people)p.rep[person.faction]=-1;doAction('dock:bar');const regular=residentVisit().regulars[0];doAction('talkresident:'+regular.id);");
 assert.equal(run("residentVisit().reply===residentReplies.coldFirst"),true);
 run("doAction('talkresident:'+residentVisit().counter.id);");
 assert.equal(run("residentVisit().reply!==residentReplies.coldFirst&&residentVisit().selected==='li0106_fix_bartender'"),true);
 const cold=game({storage}).run;cold("mountViewer=()=>{};renderPortVista=()=>{};doAction('slot:free');const venue=residentRoom();for(const person of venue.people)p.rep[person.faction]=0;let issuer;for(let i=0;i<100&&!issuer;i++){doAction('dock:concourse');doAction('dock:bar');issuer=quietOccupants().find(q=>q.offer?.kind==='mission')}const job=issuer.offer.job;doAction('talkresident:'+issuer.id);doAction('residentaccept:'+issuer.id);");
 assert.equal(cold("issuer.id.startsWith('li0106_universal_')&&p.mission.def.key===job.key&&job.barPatron.base==='Trenton Outpost'"),true);
});
test('a surveyed fighter has its two missing fins, seven equipment lots, authentic field and persistent partial claims',()=>{
 const storage=new Map(),run=at(slate,storage);
 run("const w=world.find(q=>q.sternReckoning),lots=dawnManifest(w),z=hazardZones.find(q=>q.name==='Badlands hunter field');");
 assert.equal(run("strippedWreck(w)==='fins'&&w.model===U.ships.find(s=>s.registry==='Piranha').model&&dist(w.pos,chartJumpHolePoint([-4870,-1000,39426]))<1e-8"),true);
 assert.deepEqual(JSON.parse(run('JSON.stringify(lots.map(q=>[q.name,q.count]))')),[
  ...Array(4).fill(['Long Draw Mk I',1]),['Long Draw Mk I Turret',1],['Spangle dispenser',1],['Spangle decoy',20]]);
 assert.equal(run("zoneDepth(z,V.add(z.pos,[2000,0,0]))===0&&zoneDepth(z,V.add(z.pos,[1700,0,0]))===.5&&environmentAt(z.pos).radiation===.6&&environmentAt(z.pos).sensorRange===shipContactRange*.6"),true);
 run("damageDawnStores(w,w.pos,retailGunDamage(9).damage);");
 assert.equal(run("!graveState(w).open&&world.every(q=>q.burialSlot===undefined)"),true);
 run("damageDawnStores(w,w.pos,retailGunDamage(1).damage);const cans=world.filter(q=>q.outerWreck&&q.kind==='salvage');collectDawnStore(cans[1]);save();");
 assert.equal(run("cans.length===7&&graveState(w).claimed===2&&!w.salvaged"),true);
 const cold=game({storage}).run;cold("mountViewer=()=>{};renderPortVista=()=>{};doAction('slot:free');const wreck=world.find(q=>q.sternReckoning);");
 assert.equal(cold("graveState(wreck).claimed===2&&world.filter(q=>q.outerWreck&&q.kind==='salvage').length===6&&!world.find(q=>q.burialSlot===1)"),true);
});
test('a previously airborne pilot keeps the old hull until a clean arrival; an emptied former scrap wreck stays exhausted',()=>{
 const {run}=game();
 run("p=newPilot('free');p.port=null;p.loc={pos:[38,29,-915]};p.discovered={'New York/Stern Reckoning':true};spawnLocal(true);const old=world.find(q=>q.name==='Stern Reckoning');");
 assert.equal(run("!old.sternReckoning&&dist(old.pos,flight.pos)<2&&old.salvaged&&!p.sternReckoningSurvey"),true);
 run("p.port='Trenton Outpost';spawnLocal(true);const moved=world.find(q=>q.sternReckoning);damageDawnStores(moved,moved.pos,999);");
 assert.equal(run("moved.salvaged&&!graveState(moved)?.open&&world.filter(q=>q.kind==='salvage'&&q.burialSerial===1).length===0&&world.some(q=>q.name==='Flintlock'&&q.model===27)"),true);
});
