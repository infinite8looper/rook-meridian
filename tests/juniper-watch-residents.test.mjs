import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function bar(registry=919,storage=new Map()){
 const {run}=game({storage});
 run(`p=newPilot('free');p.port='Fort Bush';p.hullRegistry=${registry};p.credits=15000;
 p.rep['Bounty Hunters Guild']=p.rep['Universal Shipping']=60;spawnLocal(true);
 mountViewer=()=>{};renderPortVista=()=>{};stationPage('concourse');doAction('dock:bar');`);
 return run;
}

test('the Juniper watch-house draws five regulars into its six table seats and one aisle beside a fixed steward',()=>{
 const run=bar();
 run("const room=residentRoom(),all=room.people,table=quietOccupants(),rows=all.flatMap(person=>person.knowledge||[])");
 assert.equal(run("room.id"),'li01_11_base');
 assert.equal(run("room.people.length"),15);
 assert.equal(run("room.seats.counter.length"),4);
 assert.equal(run("Object.keys(room.seats).filter(q=>q.startsWith('mTable4/')).length"),6);
 assert.equal(run("table.length===6&&new Set(table.map(q=>q.seat)).size===6&&table[0].seat==='counter'&&table.slice(1).every(q=>q.seat in room.seats)"),true);
 assert.equal(run("room.weights.find(([f])=>f==='Liberty Police, Inc.')[1]===40&&room.weights.find(([f])=>f==='Bounty Hunters Guild')[1]===12&&room.weights.filter(([,w])=>w===6).length===8"),true);
 assert.equal(run("all.filter(q=>q.misn).length===6&&all.filter(q=>q.misn).every(q=>q.misn[0]===0&&q.misn[1]===.112387)"),true);
 assert.equal(run("all.filter(q=>q.knowledge?.length).length===9&&all.filter(q=>q.bribes?.length).length===11&&rows.length===20"),true);
 assert.equal(run("new Set(all.flatMap(q=>q.rumors.map(([id])=>id))).size===96&&all.every(q=>q.rumors.every(([id])=>room.lines[id])&&q.bribes?.some(f=>!f)!==true)"),true);
 assert.equal(run("rows.every(([id])=>room.reports[id]||room.fixes[id])&&Object.values(room.reports).every(([sys,name])=>systemByName(sys).ports.some(q=>q.name===name))"),true);
 run("doAction('dock:news');doAction('dock:bar')");
 assert.equal(run("JSON.stringify(table)===JSON.stringify(quietOccupants())"),true);
});

test('Jan’s Foundry directory survives a cold purchase, costs 300 credits once and leaves the pilot docked at Juniper',()=>{
 const storage=new Map(),run=bar(919,storage);
 run("doAction('talkresident:li0111_universal_001_m')");
 assert.equal(run("quietOccupants().find(q=>q.id===residentVisit().selected).offer.id"),253707);
 const cold=game({storage}).run;
 cold("mountViewer=()=>{};renderPortVista=()=>{};doAction('slot:free');const seller=p.regionalBar.selected;doAction('residentaccept:'+seller);doAction('residentaccept:'+seller)");
 assert.equal(cold('p.credits'),14700);
 assert.equal(cold('p.port'),'Fort Bush');
 assert.equal(cold("p.residentMapFlags.Pittsburgh===31&&p.residentMapFlags['New York']===1&&p.notebook[JSON.stringify(['station',['New York','Pittsburgh']])].marketReport"),true);
 assert.equal(cold("!!p.residentHeard[253705]"),false);
});

test('the tracker sells the real Red Mesa hole while police contracts and introductions use the selected resident',()=>{
 const tracker=bar(909);
 tracker("doAction('talkresident:li0111_bounty_001_m');doAction('residentaccept:li0111_bounty_001_m');const h=world.find(e=>e.kind==='hole'&&e.destination==='Colorado')");
 assert.equal(tracker("p.credits===10000&&p.residentMapFlags.Colorado===3&&p.knownPassages[passageKey('New York','Colorado')]&&!!p.localDiscoveries[locationKey(h)]"),true);
 const officer=bar();
 officer("const q=quietOccupants().find(q=>q.id.includes('_lpolice_')&&q.offer?.kind==='mission');doAction('talkresident:'+q.id);doAction('residentaccept:'+q.id)");
 assert.equal(officer("p.mission.def.barPatron.id===q.id&&p.mission.def.barPatron.base==='Fort Bush'"),true);
 const broker=bar();broker("const q=quietOccupants()[0],before=p.credits=250000,offer=q.offer;doAction('talkresident:'+q.id);doAction('residentaccept:'+q.id)");
 assert.equal(broker("offer.kind==='bribe'&&p.credits===before-offer.price&&factionStanding(offer.faction)===60"),true);
});

test('Juniper and Waystation share the purchased hole, while a police rumor records only its own lead',()=>{
 const run=bar(909);
 run(`doAction('talkresident:li0111_bounty_001_m');doAction('residentaccept:li0111_bounty_001_m');
 p.port='Newark Station';stationPage('concourse');doAction('dock:bar');
 const nico=residentRoom().byId.get('li0108_bounty_002_m'),roll=seeded('same Red Mesa chart');
 const resold=Array.from({length:40},(_,i)=>quietAssignOffer(nico,roll,'repeat/'+i)).some(o=>o?.id===252609);
 p.port='Fort Bush';p.rep['Liberty Police, Inc.']=50;stationPage('concourse');let speaker;
 for(let i=0;i<70&&!speaker;i++){
  doAction('dock:bar');speaker=quietOccupants().find(q=>q.id.includes('_lpolice_')&&q.offer?.kind==='rumor'&&q.offer.id>=131667&&q.offer.id<=131672);
  if(!speaker)doAction('dock:concourse');
 }
 doAction('talkresident:'+speaker.id);`);
 assert.equal(run('resold'),false);
 assert.equal(run('p.credits===10000&&p.residentHeard[speaker.offer.id]&&residentVisit().reply===juniperWatchLines[speaker.offer.id]'),true);
});
