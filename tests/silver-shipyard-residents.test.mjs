import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(registry=807,storage=new Map()){
 const {run}=game({storage});
 run(`p=newPilot('free');p.port='Norfolk Shipyard';p.hullRegistry=${registry};p.credits=18000;
 p.rep['Bounty Hunters Guild']=p.rep['Universal Shipping']=60;spawnLocal(true);mountViewer=()=>{};renderPortVista=()=>{};stationPage('concourse');doAction('dock:bar')`);
 return run;
}

test('the Navy launch mess uses five low seats across two tables, individual gates and source-priced sales',()=>{
 const run=visit();run("const room=residentRoom(),people=room.people,rows=people.flatMap(q=>q.knowledge||[]),seats=quietOccupants()");
 assert.equal(run("room.id==='li01_07_base'&&room.density===6&&people.length===15&&seats.length===6&&new Set(seats.map(q=>q.seat)).size===6"),true);
 assert.deepEqual(JSON.parse(run("JSON.stringify(seats.slice(1).map(q=>q.seat).sort())")),['mTable4/01','mTable4/02','mTable5/01','mTable5/02','mTable5/03']);
 assert.equal(run("room.weights[0][0]==='Liberty Navy'&&room.weights[0][1]===40&&room.weights.find(([f])=>f==='Bounty Hunters Guild')[1]===12&&room.weights.filter(([,w])=>w===6).length===8"),true);
 assert.equal(run("people.filter(q=>q.bribes).length===10&&people.filter(q=>q.knowledge).length===6&&people.filter(q=>q.misn).length===6&&people.filter(q=>q.misn).every(q=>q.misn[0]===.0821&&q.misn[1]===.205129)&&people.every(q=>q.rumors.every(([id])=>room.lines[id]))"),true);
 assert.equal(run("new Set(people.flatMap(q=>q.rumors.map(([id])=>id))).size===93&&rows.length===11&&rows.every(([id])=>room.fixes[id]||room.reports[id])&&Object.values(room.reports).every(([s,n])=>systemByName(s).ports.some(q=>q.name===n))"),true);
 run("doAction('dock:dispatch');doAction('dock:bar')");
 assert.equal(run("JSON.stringify(quietOccupants())===JSON.stringify(seats)"),true);
});

test('a cold paid merchant fix grants one chart bearing and leaves the Guild’s separately numbered account eligible',()=>{
 const store=new Map(),run=visit(807,store);
 run("const id='li0107_universal_001_m';doAction('talkresident:'+id)");
 assert.equal(run("quietOccupants().find(s=>s.id===id).offer.price"),4000);
 const cold=game({storage:store}).run;
 cold("mountViewer=()=>{};renderPortVista=()=>{};doAction('slot:free');const id=residentVisit().selected;doAction('residentaccept:'+id);doAction('residentaccept:'+id)");
 assert.equal(cold("p.credits===14000&&p.residentHeard[253669]&&!p.residentHeard[253664]&&p.residentMapFlags['Stern Reckoning']===3&&Object.values(p.localDiscoveries).find(e=>e.name==='Stern Reckoning').bearingOnly"),true);
 assert.equal(cold("Object.values(p.notebook).some(q=>q.name==='Stern Reckoning')"),false);
 cold("const room=residentRoom(),one=room.byId.get('li0107_bounty_001_m'),merchant=room.byId.get(id),roll=seeded('Guild fighter bearing');const draws=who=>Array.from({length:80},(_,i)=>quietAssignOffer(who,roll,'alternate-'+i)?.id)");
 assert.equal(cold("draws(one).includes(253664)&&!draws(merchant).includes(253669)"),true);
 const hunter=visit(814);
 hunter("const seat=quietOccupants().find(q=>q.offer?.id===253664);doAction('talkresident:'+seat.id);doAction('residentaccept:'+seat.id)");
 assert.equal(hunter("p.credits===12000&&p.residentMapFlags['Stern Reckoning']===3"),true);
});

test('a different hunter sells exactly the three Sable Watch hulls and their actual holds remain sealed',()=>{
 const run=visit(851);run("const s=quietOccupants().find(q=>q.offer?.id===253665);doAction('talkresident:'+s.id);doAction('residentaccept:'+s.id)");
 assert.equal(run("s.id==='li0107_bounty_002_m'&&p.credits===13000&&sableWatchWreckNames.every(name=>p.residentMapFlags[name]===3&&Object.values(p.localDiscoveries).some(q=>q.name===name&&q.bearingOnly))"),true);
 assert.equal(run("p.residentMapFlags['Stern Reckoning']||world.some(e=>e.sableWatch&&graveState(e)?.open)"),false);
});
