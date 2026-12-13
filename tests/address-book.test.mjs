import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function hotel(storage=new Map()){
 const {run}=game({storage});
 run(`mountViewer=()=>{};renderPortVista=()=>{};p=newPilot('free');p.system='Cortez';p.port='Curacao';
 p.visited=['New York','Cortez'];p.credits=40000;spawnLocal();stationPage('bar');`);
 return run;
}
test('a round counts once per landing even after Continue and a change of room',()=>{
 const storage=new Map(),run=hotel(storage);
 run("const rep=factionStanding(portOwner(p.port));for(let i=0;i<17;i++)doAction('round')");
 assert.ok(run("p.credits===39910&&factionStanding(portOwner(p.port))===rep+2"));
 const cold=game({storage}).run;
 cold(`mountViewer=()=>{};renderPortVista=()=>{};doAction('slot:free');
 doAction('dock:market');doAction('dock:bar');doAction('round')`);
 assert.ok(cold("boughtRound()&&p.credits===39910&&barRoundButton().includes('disabled')"));
 cold("launch();finishApproach();doAction('round')");
 assert.ok(cold("!p.roundAt&&p.credits===39910"));
 cold("p.port='Curacao';stationPage('bar');doAction('round')");
 assert.equal(cold('p.credits'),39820);
});
test('the log only names people met and distinguishes landing from second-hand reports',()=>{
 const run=hotel();
 run(`quietReveal('anchorPort');const leads=()=>pilotAddresses().introductions;
 const people=()=>pilotAddresses().people.map(r=>r.person.name);
 doAction('log');doAction('addresses');`);
 assert.ok(run("page==='addresses'&&!people().length&&!ui.innerHTML.includes('Paz Orren')"));
 assert.ok(run("leads().get('Gateway Shipping').some(r=>r.location.name==='Curacao')"));
 assert.ok(run("![...leads().values()].flat().some(r=>r.location.name==='Los Angeles')"));
 run("doAction('back');doAction('back');doAction('talkresident:paz');doAction('log');doAction('addresses')");
 assert.equal(run("people().join()"),'Paz Orren');
 run(`const chartAction='addressmap:'+encodeURIComponent(pilotAddresses().people[0].location.key);
 routeEnd='New York';doAction(chartAction);`);
 assert.ok(run("chart.level==='local'&&page==='map'&&chartSelectedContact().name==='Curacao'&&routeEnd==='New York'"));
 run(`doAction('back');doAction('addressview:brokers');doAction('back');doAction('back');
 p.port='Manhattan';p.system='New York';spawnLocal();stationPage('bar');doAction('log');doAction('addresses');doAction(chartAction)`);
 assert.ok(run("page==='map'&&chart.level==='sector'&&mapChoice==='Cortez'&&routeEnd==='New York'"));
 run("p=newPilot('free');p.port=null");
 assert.ok(run("!people().length&&!leads().size"));
});
test('a personal introduction enters the address book only after a friendly conversation',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};renderPortVista=()=>{};p=newPilot('free');p.hullRegistry=114;p.port='Manhattan';
 p.rep={'Liberty Rogues':-60,Outcasts:-45,Junkers:-1};spawnLocal(true);stationPage('concourse');doAction('dock:bar');
 const dell=quietOccupants().find(q=>q.id==='li0101_junkers_001_m');
 const lead=()=>pilotAddresses().introductions.get('Liberty Rogues')?.find(q=>q.person?.id===dell.id);
 doAction('talkresident:'+dell.id)`);
 assert.ok(run("!lead()&&dell.offer.kind==='bribe'"));
 run("p.rep.Junkers=0;doAction('talkresident:'+dell.id);doAction('talkresident:'+dell.id);save();startPilot('free')");
 assert.ok(run("lead()&&pilotAddresses().introductions.get('Liberty Rogues').length===1"));
});
