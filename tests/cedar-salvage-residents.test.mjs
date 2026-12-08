import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function bar(registry=806,storage=new Map()){
 const {run}=game({storage});
 run(`p=newPilot('free');p.port='Rochester Base';p.hullRegistry=${registry};p.credits=15000;
 p.rep.Junkers=p.rep['Liberty Rogues']=60;spawnLocal(true);mountViewer=()=>{};renderPortVista=()=>{};stationPage('concourse');doAction('dock:bar')`);
 return run;
}
test('four Cedar occupants draw from six physical places and retain their original jobs, brokers and information prices',()=>{
 const run=bar();
 run("const room=residentRoom(),crew=room.people,rows=crew.flatMap(q=>q.knowledge||[]),seats=quietOccupants()");
 assert.deepEqual(JSON.parse(run("JSON.stringify(room.weights)")),[['Junkers',77],['Liberty Rogues',23]]);
 assert.equal(run("seats.length===4&&seats[0].seat==='counter'&&new Set(seats.map(q=>q.seat)).size===4&&Object.keys(room.seats).filter(k=>k.startsWith('mTable4/')).length===5&&'mFloor1/01' in room.seats"),true);
 assert.equal(run("crew.length===7&&crew.slice(1).every(person=>person.misn[0]===.112387&&person.misn[1]===.351002)&&crew.filter(q=>q.bribes).length===3&&crew.filter(q=>q.bribes).every(q=>q.bribes.length===3&&q.bribes.every(Boolean))"),true);
 assert.deepEqual(JSON.parse(run("JSON.stringify(crew.filter(q=>q.bribes).map(q=>q.bribes))")),[['Liberty Police, Inc.','ALG Waste Disposal','Junkers'],['Junkers','Liberty Rogues','Outcasts'],['Junkers','Liberty Rogues','Outcasts']]);
 assert.equal(run("new Set(crew.flatMap(q=>q.rumors.map(([id])=>id))).size===54&&crew.every(q=>q.rumors.every(([id])=>room.lines[id]))"),true);
 assert.equal(run("rows.length===14&&rows.every(([id])=>room.fixes[id]||room.reports[id])&&Object.values(room.reports).every(([s,n])=>systemByName(s).ports.some(q=>q.name===n))"),true);
 assert.deepEqual(JSON.parse(run("JSON.stringify(crew.slice(1).map(q=>q.knowledge.map(([id,price,rank])=>[id,price,rank])))")),[
 [[252609,4000,2],[253717,5000,2]],[[253718,3000,2],[253719,6000,2]],[[252610,5000,2],[253720,8000,2]],[[252609,4000,2],[253721,4000,2]],[[253722,3000,3],[253723,6500,3],[252609,4000,2]],[[253724,3500,3],[253725,6000,3],[252614,5000,3]]
 ]);
});
test('Cedar broker marks a remote passage once and a cold pilot finds its physical shared pair from Colorado',()=>{
 const storage=new Map(),run=bar(806,storage);
 run("const seller='li0113_rogues_002_m';doAction('talkresident:'+seller)");
 assert.equal(run("quietOccupants().find(q=>q.id===seller).offer.id"),252614);
 const cold=game({storage}).run;cold("mountViewer=()=>{};renderPortVista=()=>{};doAction('slot:free');const seller=p.regionalBar.selected;doAction('residentaccept:'+seller);doAction('residentaccept:'+seller)");
 assert.equal(cold("p.credits===10000&&p.residentMapFlags.Colorado===1&&p.residentMapFlags.Galileo===3&&p.residentMapFlags['Colorado|Galileo']===3&&p.knownPassages['Colorado|Galileo']&&!p.knownPassages['Galileo|New York']"),true);
 assert.equal(cold("p.knownSystems.includes('Colorado')&&p.knownSystems.includes('Galileo')&&!Object.values(p.localDiscoveries||{}).some(q=>q.system==='New York'&&q.destination==='Galileo')"),true);
 cold("p.port=null;p.system='Colorado';spawnLocal();const hole=world.find(e=>e.kind==='hole'&&e.destination==='Galileo')");
 assert.equal(cold("!!hole&&locationKnown(hole)&&chartContactVisible(hole)"),true);
});
test('a rumor records its named chart fix at level one and the separately priced directory adds market information',()=>{
 const run=bar(836);
 run("quietReveal(132600);const targetKey=JSON.stringify(['station',['Galileo','Padua Base']])");
 assert.equal(run("p.residentMapFlags.Galileo===1&&p.residentMapFlags['Padua Base']===1&&!p.residentMapFlags['Leiden Base']&&!p.notebook[targetKey].marketReport&&p.credits===15000"),true);
 run("const id='li0113_junkers_003_m';doAction('talkresident:'+id);doAction('residentaccept:'+id)");
 assert.equal(run("p.credits===7000&&p.residentMapFlags['Padua Base']===31&&p.notebook[targetKey].marketReport&&p.notebook[targetKey].sector==='C6'"),true);
});
test('a resident issues his own assignment, while an unfriendly visitor can speak only to the fixed steward',()=>{
 const run=bar(836),restricted=bar(836);
 run("const len='li0113_junkers_002_m';doAction('talkresident:'+len);doAction('residentaccept:'+len)");
 assert.equal(run("p.mission.def.barPatron.id===len&&p.mission.def.barPatron.base==='Rochester Base'&&p.mission.def.employer==='Junkers'"),true);
 restricted("p.rep.Junkers=p.rep['Liberty Rogues']=-60;const crew=residentRoom().people;const blocked=quietOccupants().find(q=>q.offer?.id===253720);doAction('talkresident:'+blocked.id);doAction('residentaccept:'+blocked.id)");
 assert.equal(restricted("quietCanTalk(crew[0])&&crew.slice(1).every(q=>!quietCanTalk(q))&&p.credits===15000&&!p.residentHeard?.[253720]"),true);
});
